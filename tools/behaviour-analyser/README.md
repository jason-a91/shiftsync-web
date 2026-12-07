# Behaviour Analyser

Browser tool for coding behaviour from a short video snippet: keyboard event/duration coding, ABC fields,
timeline, summary statistics, CSV export. Optional AI suggestions from Claude, plus an on-device motion timeline.

## Run it

**Manual coding and motion timeline only (no setup):** open `index.html` in Chrome or Edge.

**With AI suggestions:**

```powershell
cd tools/behaviour-analyser
npm install
ant auth login            # or: $env:ANTHROPIC_API_KEY = "..."
node server.mjs
```

Then open <http://127.0.0.1:5177>. The server binds to this computer only and keeps your credentials out
of the browser. Set `BA_MODEL` to use a different model (default `claude-opus-5-5`).

**Try the flow without sending anything anywhere:** `node server.mjs --mock` returns canned suggestions.

## How the AI step works

1. Pick the analysis window (Set start `[` / Set end `]`) and a frame interval, then **Prepare frames**.
2. Review the thumbnails of exactly what will be sent, tick the consent box, then **Send to Claude**.
   Consent is asked again for every run.
3. Frames go to Claude in chunks with your behaviour names and written definitions. Suggestions come back
   as `AI` rows in the log with a confidence and what the model says it saw.
4. Suggestions do **not** count in the summary, timeline totals or CSV until you accept them (✓).
   Reject with ✕. The CSV has a `source` column (`manual` / `ai-accepted`).

Write a clear operational definition for each behaviour (Behaviour definitions panel). It is sent with every
request and is the biggest factor in suggestion quality.

## Motion energy

Computed in the browser from frame-to-frame change; the video never leaves the computer. It shows when
something is happening, not what. Camera movement, people passing and lighting changes also register.

## Privacy and limits

- Manual coding and motion analysis keep everything local.
- AI suggestions send still frames of the footage to Claude (an external service). Only use consented or
  de-identified footage. Frames are downscaled to 512 px wide but **not** blurred.
- Frames are sampled, so events shorter than the interval can be missed; the model can also be wrong.
  Treat suggestions as prompts for the clinician to check, not as data.
