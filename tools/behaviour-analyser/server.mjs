// Local server for the Behaviour Analyser. Serves index.html and proxies one chunk of
// video frames at a time to Claude. Binds to 127.0.0.1 only. The API key is read from the
// environment (ANTHROPIC_API_KEY, or an `ant auth login` profile) and never reaches the browser.
//
//   node server.mjs            real Claude calls (needs credentials)
//   node server.mjs --mock     canned suggestions, nothing leaves this computer
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 5177;
const MODEL = process.env.BA_MODEL || 'claude-opus-5-5';
const MOCK = process.argv.includes('--mock') || process.env.MOCK === '1';
const MAX_BODY = 30 * 1024 * 1024;
const MAX_FRAMES = 40;

const client = MOCK ? null : new Anthropic(); // zero-arg: env key or `ant auth login` profile

const SYSTEM = `You assist a behaviour clinician who is reviewing a short video snippet. You are shown still frames sampled at a fixed interval, each labelled with its time in seconds.

Report only what is directly visible in the frames. Describe observable actions, not intent, diagnosis or cause. Match observations against the supplied behaviour definitions and use the exact behaviour names given. If a behaviour is ambiguous, partly out of frame, or the frames are too sparse to tell, lower the confidence or leave it out - a missed suggestion costs the clinician less than a false one. Frames are sampled, so anything shorter than the interval can be missed; do not claim to have seen continuous movement.

For "duration" behaviours give start and end times covering the frames in which it is visible. For "event" behaviours give the time of the frame where it is visible and set end equal to start. Give confidence as a number from 0 to 1. Add a short "evidence" phrase describing what you can see. If something clearly happened just before or just after (a demand, a person approaching, an object removed), put it in antecedent / consequence; otherwise leave them empty. The clinician reviews every suggestion before it is used.`;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['observations'],
  properties: {
    observations: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['behaviour', 'start', 'end', 'confidence', 'evidence', 'antecedent', 'consequence'],
        properties: {
          behaviour: { type: 'string' },
          start: { type: 'number' },
          end: { type: 'number' },
          confidence: { type: 'number', description: 'Confidence from 0 to 1 (e.g. 0.7), not a percentage' },
          evidence: { type: 'string' },
          antecedent: { type: 'string' },
          consequence: { type: 'string' },
        },
      },
    },
  },
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function send(res, status, obj) {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function mockObservations(frames, defs) {
  // Deterministic canned output: first event-type behaviour in the middle, first duration across the 2nd quarter.
  const t0 = frames[0].t, t1 = frames.at(-1).t, span = t1 - t0;
  const ev = defs.find((d) => d.type === 'event'), du = defs.find((d) => d.type === 'duration');
  const out = [];
  if (ev) out.push({ behaviour: ev.name, start: +(t0 + span / 2).toFixed(2), end: +(t0 + span / 2).toFixed(2), confidence: 0.6, evidence: '[MOCK] canned example', antecedent: '[MOCK] example antecedent', consequence: '' });
  if (du) out.push({ behaviour: du.name, start: +(t0 + span * 0.25).toFixed(2), end: +(t0 + span * 0.5).toFixed(2), confidence: 0.4, evidence: '[MOCK] canned example', antecedent: '', consequence: '' });
  return out;
}

async function analyse(body) {
  const { frames, defs, context } = JSON.parse(body);
  if (!Array.isArray(frames) || !frames.length || frames.length > MAX_FRAMES) throw Object.assign(new Error('Bad frame count'), { status: 400 });
  if (!Array.isArray(defs) || !defs.length) throw Object.assign(new Error('No behaviours defined'), { status: 400 });
  for (const f of frames) {
    if (typeof f.t !== 'number' || typeof f.data !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(f.data)) throw Object.assign(new Error('Bad frame'), { status: 400 });
  }
  if (MOCK) return { observations: mockObservations(frames, defs), mock: true };

  const defText = defs.map((d) => `- "${d.name}" [${d.type}]: ${d.definition?.trim() || '(no written definition - use the name)'}`).join('\n');
  const content = [{ type: 'text', text: `Behaviour definitions:\n${defText}\n\n${context ? `Clinician context: ${String(context).slice(0, 500)}\n\n` : ''}Frames follow, sampled every ${frames.length > 1 ? (frames[1].t - frames[0].t).toFixed(2) : '?'} s.` }];
  for (const f of frames) {
    content.push({ type: 'text', text: `t = ${f.t.toFixed(2)} s` });
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: f.data } });
  }

  const msg = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 8000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
    system: SYSTEM,
    messages: [{ role: 'user', content }],
  });

  if (msg.stop_reason === 'refusal') {
    throw Object.assign(new Error(`The model declined this chunk (${msg.stop_details?.category ?? 'policy'}).`), { status: 422 });
  }
  if (msg.stop_reason === 'max_tokens') throw Object.assign(new Error('Response was cut off - try fewer frames per chunk.'), { status: 502 });
  const text = msg.content.find((b) => b.type === 'text')?.text;
  if (!text) throw Object.assign(new Error('Empty response'), { status: 502 });
  return JSON.parse(text);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(fs.readFileSync(path.join(here, 'index.html')));
    }
    if (req.method === 'GET' && url.pathname === '/api/status') {
      return send(res, 200, { ok: true, mock: MOCK, model: MOCK ? 'mock' : MODEL });
    }
    if (req.method === 'POST' && url.pathname === '/api/analyse') {
      // Only accept requests addressed to this computer (blocks DNS rebinding), and only from this page.
      if (!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host || '')) return send(res, 403, { error: 'Forbidden' });
      // Same-origin only: refuse requests from other websites in the user's browser.
      const origin = req.headers.origin;
      if (origin && origin !== `http://${req.headers.host}`) return send(res, 403, { error: 'Forbidden' });
      return send(res, 200, await analyse(await readBody(req)));
    }
    send(res, 404, { error: 'Not found' });
  } catch (e) {
    let status = e.status || 500, msg = e.message || 'Server error';
    if (e instanceof Anthropic.AuthenticationError) { status = 401; msg = 'No valid Claude credentials. Run `ant auth login` or set ANTHROPIC_API_KEY, then restart the server.'; }
    else if (e instanceof Anthropic.RateLimitError) { status = 429; msg = 'Rate limited - wait a moment and retry.'; }
    else if (e instanceof Anthropic.APIError) { status = 502; msg = `Claude API error ${e.status}: ${e.message}`; }
    else if (e instanceof SyntaxError) { status = 502; msg = 'Could not read the response.'; }
    send(res, status, { error: msg });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Behaviour Analyser: http://127.0.0.1:${PORT}  (${MOCK ? 'MOCK mode - nothing is sent to Claude' : 'model ' + MODEL})`);
});
