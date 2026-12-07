// Local server for the Behaviour Analyser. Serves index.html and proxies one chunk of
// video frames at a time to Claude. Binds to 127.0.0.1 only. The API key is read from the
// environment (ANTHROPIC_API_KEY, or an `ant auth login` profile) and never reaches the browser.
//
//   node server.mjs            real Claude calls (needs credentials)
//   node server.mjs --mock     canned suggestions, nothing leaves this computer
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { handleStore, DATA_DIR } from './store.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 5177;
const MODEL = process.env.BA_MODEL || 'claude-opus-5-5';
const MOCK = process.argv.includes('--mock') || process.env.MOCK === '1';
const MAX_BODY = 30 * 1024 * 1024;
const MAX_FRAMES = 40;
const WHISPER = process.env.BA_WHISPER || 'Xenova/whisper-base'; // multilingual; BA_WHISPER=Xenova/whisper-small is more accurate
const WHISPER_LANG = process.env.BA_LANG || undefined;           // e.g. 'english'; default is auto-detect
const MAX_HTML_BYTES = 48 * 1024 * 1024;
const MAX_AUDIO_BYTES = 64 * 1024 * 1024;                          // 16 kHz mono float32, about 16 minutes

const client = MOCK ? null : new Anthropic(); // zero-arg: env key or `ant auth login` profile

const SYSTEM = `You assist a behaviour clinician who is reviewing a short video snippet. You are shown still frames sampled at a fixed interval, each labelled with its time in seconds.

Report only what is directly visible in the frames. Describe observable actions, not intent, diagnosis or cause. Match observations against the supplied behaviour definitions and use the exact behaviour names given. If a behaviour is ambiguous, partly out of frame, or the frames are too sparse to tell, lower the confidence or leave it out - a missed suggestion costs the clinician less than a false one. Frames are sampled, so anything shorter than the interval can be missed; do not claim to have seen continuous movement.

For "duration" behaviours give start and end times covering the frames in which it is visible. For "event" behaviours give the time of the frame where it is visible and set end equal to start. Give confidence as a number from 0 to 1. Add a short "evidence" phrase describing what you can see. If something clearly happened just before or just after (a demand, a person approaching, an object removed), put it in antecedent / consequence; otherwise leave them empty. You may also be given audio information measured on the clinician's computer: loudness per frame interval (dBFS, with the clip's typical and maximum level) and an automatic speech transcript. Loudness only shows volume, not content: a loud moment alone is not evidence of aggression or distress. The transcript is machine-generated and can be wrong, especially for children's speech, accents, overlapping voices and background noise. Use audio only to support or lower confidence in what the frames show, say in "evidence" when a suggestion rests on audio, and never invent speech that is not in the transcript.
The clinician reviews every suggestion before it is used.`;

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

const DRAFT_SYSTEM = `You help a behaviour clinician draft two short pieces of wording for a report, which the clinician will review and edit before anyone sees it.

You are given summary facts only (counts, rates, durations, what staff wrote down before/after behaviours, and optional questionnaire scores). Use only those facts. Do not invent events, causes, diagnoses, names, ages or settings. Do not say why a behaviour happens as if it were known; the questionnaire is one person's rating and a short video cannot show everything, so use careful wording such as "may", "seems", "worth exploring". Never give medical, medication or legal advice. Refer to the individual as "the person" (never "child", "he" or "she") because age, relationship and gender are not given.

Write in Australian English, in plain language. For "parent" audience: warm, respectful, no jargon, no blame, short sentences. For "staff" audience: practical and concise, using behavioural terms where helpful.

"summary": 3 to 5 sentences describing what was recorded and any pattern that stands out (busiest period, most frequent behaviour, common before/after).
"next_steps": 3 to 6 short lines, each on its own line without bullets or numbers, offering sensible next steps for the team to consider that follow from the facts (for example gather more observations in other settings, review what happens before and after the most common behaviour, teach and reward an alternative way to ask for a break or attention when the data point that way, check for pain or discomfort if the physical group is high). Frame them as options for the clinician to confirm, and make the last line a reminder to review progress with the clinician.`;

const DRAFT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'next_steps'],
  properties: { summary: { type: 'string' }, next_steps: { type: 'string' } },
};

async function draft(body) {
  const { audience, facts } = JSON.parse(body);
  if (audience !== 'parent' && audience !== 'staff') throw Object.assign(new Error('Bad audience'), { status: 400 });
  if (typeof facts !== 'string' || facts.length < 20 || facts.length > 24000) throw Object.assign(new Error('Bad facts'), { status: 400 });
  if (MOCK) return { summary: '[MOCK] Example summary drafted from the recorded counts. Edit freely.', next_steps: '[MOCK] Example next step one.\n[MOCK] Example next step two.\n[MOCK] Review progress with the clinician.', mock: true };
  const msg = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 3000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: DRAFT_SCHEMA } },
    system: DRAFT_SYSTEM,
    messages: [{ role: 'user', content: [{ type: 'text', text: `Audience: ${audience}\n\n${facts}` }] }],
  });
  if (msg.stop_reason === 'refusal') throw Object.assign(new Error(`The model declined this request (${msg.stop_details?.category ?? 'policy'}).`), { status: 422 });
  if (msg.stop_reason === 'max_tokens') throw Object.assign(new Error('Response was cut off - try again.'), { status: 502 });
  const text = msg.content.find((b) => b.type === 'text')?.text;
  if (!text) throw Object.assign(new Error('Empty response'), { status: 502 });
  return JSON.parse(text);
}

function readBody(req, max = MAX_BODY, raw = false) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > max) { reject(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(raw ? Buffer.concat(chunks) : Buffer.concat(chunks).toString('utf8')));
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

// ---- PDF: render the report HTML with the locally installed Edge/Chrome (headless). Nothing leaves this computer.
function findBrowser() {
  const c = [
    process.env.BA_BROWSER,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google\\Chrome\\Application\\chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
  ].filter(Boolean);
  return c.find((f) => { try { return fs.statSync(f).isFile(); } catch { return false; } });
}

async function htmlToPdf(html) {
  const exe = findBrowser();
  if (!exe) throw Object.assign(new Error('No Edge or Chrome found to make the PDF. Use Print, then Save as PDF, instead (or set BA_BROWSER to the browser path).'), { status: 501 });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ba-pdf-'));
  try {
    const inp = path.join(dir, 'report.html'), out = path.join(dir, 'report.pdf');
    // Block every network or file load while rendering: the report is fully self-contained.
    const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">`;
    fs.writeFileSync(inp, html.includes('<head>') ? html.replace('<head>', '<head>' + csp) : csp + html);
    const url = 'file:///' + inp.replace(/\\/g, '/').replace(/^\//, '');
    const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--no-pdf-header-footer', '--print-to-pdf-no-header', `--user-data-dir=${path.join(dir, 'profile')}`, `--print-to-pdf=${out}`, '--virtual-time-budget=8000', url];
    await new Promise((resolve, reject) => {
      const child = spawn(exe, args, { stdio: 'ignore', windowsHide: true });
      const timer = setTimeout(() => { child.kill(); reject(Object.assign(new Error('PDF took too long'), { status: 504 })); }, 90000);
      child.on('error', (e) => { clearTimeout(timer); reject(e); });
      child.on('exit', () => { clearTimeout(timer); resolve(); });
    });
    // The launcher can exit before the PDF is written, so wait for the file to appear and stop growing.
    let last = -1;
    for (let i = 0; i < 240; i++) {
      const sz = fs.existsSync(out) ? fs.statSync(out).size : 0;
      if (sz > 500 && sz === last) break;
      last = sz;
      await new Promise((r) => setTimeout(r, 250));
    }
    if (!fs.existsSync(out) || fs.statSync(out).size < 500) throw Object.assign(new Error('The browser did not produce a PDF.'), { status: 502 });
    return fs.readFileSync(out);
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* browser may still hold its profile folder; the OS temp cleaner will remove it */ }
  }
}

let asrPromise = null;
function getAsr() {
  if (!asrPromise) {
    asrPromise = import('@huggingface/transformers')
      .then(({ pipeline }) => pipeline('automatic-speech-recognition', WHISPER, { dtype: 'q8' }))
      .catch((e) => { asrPromise = null; throw e; });
  }
  return asrPromise;
}

async function transcribe(buf) {
  if (buf.length < 4 || buf.length % 4) throw Object.assign(new Error('Bad audio'), { status: 400 });
  const pcm = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
  if (MOCK) return { chunks: [{ start: 3.5, end: 5.0, text: '[MOCK] example speech' }], mock: true };
  const asr = await getAsr();
  const out = await asr(pcm, { return_timestamps: true, chunk_length_s: 30, stride_length_s: 5, ...(WHISPER_LANG ? { language: WHISPER_LANG, task: 'transcribe' } : {}) });
  const chunks = (out.chunks || [])
    .map((c) => ({ start: c.timestamp?.[0] ?? 0, end: c.timestamp?.[1] ?? c.timestamp?.[0] ?? 0, text: String(c.text || '').trim() }))
    .filter((c) => c.text && !/^\[.*\]$|^\(.*\)$/.test(c.text)); // drop [BLANK_AUDIO] style tags
  return { chunks, model: WHISPER };
}

async function analyse(body) {
  const { frames, defs, context, audio, speech } = JSON.parse(body);
  if (!Array.isArray(frames) || !frames.length || frames.length > MAX_FRAMES) throw Object.assign(new Error('Bad frame count'), { status: 400 });
  if (!Array.isArray(defs) || !defs.length) throw Object.assign(new Error('No behaviours defined'), { status: 400 });
  for (const f of frames) {
    if (typeof f.t !== 'number' || typeof f.data !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(f.data)) throw Object.assign(new Error('Bad frame'), { status: 400 });
  }
  if (MOCK) return { observations: mockObservations(frames, defs), mock: true };

  const defText = defs.map((d) => `- "${d.name}" [${d.type}]: ${d.definition?.trim() || '(no written definition - use the name)'}`).join('\n');
  const rows = audio && Array.isArray(audio.rows) ? audio.rows.slice(0, 200) : [];
  const audioText = rows.length
    ? `Audio levels measured on this computer (dBFS; closer to 0 is louder). Clip typical level ${Number(audio.typical).toFixed(0)}, maximum ${Number(audio.max).toFixed(0)}. Per interval:\n` +
      rows.map((a) => `t=${Number(a.t).toFixed(1)}s peak ${Number(a.peak).toFixed(0)} mean ${Number(a.mean).toFixed(0)}`).join('\n')
    : '';
  const speechText = Array.isArray(speech) && speech.length
    ? 'Automatic speech transcript (may be wrong):\n' + speech.slice(0, 200).map((x) => `[${Number(x.start).toFixed(1)}-${Number(x.end).toFixed(1)}s] ${String(x.text).slice(0, 300)}`).join('\n')
    : (speech ? 'Automatic speech transcript: no speech detected in this section.' : '');
  const content = [{ type: 'text', text: `Behaviour definitions:\n${defText}\n\n${context ? `Clinician context: ${String(context).slice(0, 500)}\n\n` : ''}${audioText ? audioText + '\n\n' : ''}${speechText ? speechText + '\n\n' : ''}Frames follow, sampled every ${frames.length > 1 ? (frames[1].t - frames[0].t).toFixed(2) : '?'} s.` }];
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
    if (url.pathname.startsWith('/api/store/')) {
      // Client data: only this computer (blocks DNS rebinding), only this page (blocks other websites).
      if (!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host || '')) return send(res, 403, { error: 'Forbidden' });
      const origin = req.headers.origin;
      if (origin && origin !== `http://${req.headers.host}`) return send(res, 403, { error: 'Forbidden' });
      if (req.headers['sec-fetch-site'] === 'cross-site') return send(res, 403, { error: 'Forbidden' });
      if (await handleStore(req, res, url)) return;
    }
    if (req.method === 'GET' && url.pathname === '/api/status') {
      return send(res, 200, { ok: true, mock: MOCK, model: MOCK ? 'mock' : MODEL, whisper: MOCK ? 'mock' : WHISPER });
    }
    if (req.method === 'POST' && url.pathname === '/api/pdf') {
      if (!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host || '')) return send(res, 403, { error: 'Forbidden' });
      const origin = req.headers.origin;
      if (origin && origin !== `http://${req.headers.host}`) return send(res, 403, { error: 'Forbidden' });
      const pdf = await htmlToPdf(await readBody(req, MAX_HTML_BYTES));
      res.writeHead(200, { 'content-type': 'application/pdf', 'cache-control': 'no-store', 'content-length': pdf.length });
      return res.end(pdf);
    }
    if (req.method === 'POST' && url.pathname === '/api/transcribe') {
      if (!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host || '')) return send(res, 403, { error: 'Forbidden' });
      const origin = req.headers.origin;
      if (origin && origin !== `http://${req.headers.host}`) return send(res, 403, { error: 'Forbidden' });
      return send(res, 200, await transcribe(await readBody(req, MAX_AUDIO_BYTES, true)));
    }
    if (req.method === 'POST' && url.pathname === '/api/draft') {
      if (!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host || '')) return send(res, 403, { error: 'Forbidden' });
      const origin = req.headers.origin;
      if (origin && origin !== `http://${req.headers.host}`) return send(res, 403, { error: 'Forbidden' });
      return send(res, 200, await draft(await readBody(req, 200000)));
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
  console.log(`Client profiles are stored in: ${DATA_DIR}`);
  console.log(`Behaviour Analyser: http://127.0.0.1:${PORT}  (${MOCK ? 'MOCK mode - nothing is sent to Claude' : 'model ' + MODEL})`);
});
