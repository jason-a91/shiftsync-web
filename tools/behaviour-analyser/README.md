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
3. Frames go to Claude in chunks with your behaviour names and written definitions, plus audio loudness and the speech transcript (see below). Suggestions come back
   as `AI` rows in the log with a confidence and what the model says it saw.
4. Suggestions do **not** count in the summary, timeline totals or CSV until you accept them (✓).
   Reject with ✕. The CSV has a `source` column (`manual` / `ai-accepted`).

Write a clear operational definition for each behaviour (Behaviour definitions panel). It is sent with every
request and is the biggest factor in suggestion quality.

## Charts and downloads

- **Charts card:** count per behaviour, time spent (% of window), behaviour by interval (with motion and
  audio rows for comparison), and antecedents/consequences coloured by behaviour. They cover the analysis
  window and count only manual and accepted entries.
- **Downloads:** every chart has a PNG button (2x resolution), the timeline has its own PNG button, and
  **Download report** saves one HTML file with the summary table, all charts and the log. Reports contain no
  video or frames, and pending AI suggestions are never included.

## Education report (parents / carers or staff)

In the Charts card, choose an audience, optionally type a name or ID and your own clinician summary and
next steps, then **Download education report**. It is a single printable HTML file with: an at-a-glance
summary, the timeline and every chart (each with a plain-language "how to read this"), a section for each
behaviour (what was counted, how often, when, what usually came before and after), a glossary and a
"please keep in mind" note. The staff version adds the summary table and full log.

- The video's file name is never printed, in the text or the chart images. Only the name or ID you type.
- **Draft with AI:** *Draft summary and next steps with AI* writes the clinician summary and next steps from summary
  figures only (counts, rates, durations, the before/after notes staff typed, QABF totals, and an optional note).
  It first shows the exact text that will be sent, which you can edit, and sends nothing until you press
  *Send to Claude*. No video, pictures, file name or the name/ID field is included, but notes you typed in the
  log are, so remove anything identifying. The drafts land in the two boxes highlighted in amber until you edit
  them. They are a starting point for you to review and change. It needs the AI server (not mock mode, for real text).
- Only your own codes and accepted AI suggestions are included. By default it contains no video or pictures.
- The at-a-glance sentences are descriptive counts only. Interpretation and next steps are your words.
- It is confidential clinical information: store and share it as you would any client record.
- **PDF:** use **Download education report (PDF)** (or **Data report (PDF)**). The local server renders it with the
  Edge or Chrome already installed on this computer (nothing is uploaded; set `BA_BROWSER` to a browser path if
  none is found). Without the server, it opens the print view so you can choose Save as PDF.
- **Still pictures (optional, off by default):** tick *Include still pictures from the video*. Each behaviour gets
  1 to 3 stills taken at moments it was recorded, with the time stamped on them. *Zoom in* crops to the area
  that moved most around that moment (falls back to the whole frame). The pictures are made on this computer
  and go only into the file you download, never to Claude. They show the person and surroundings and are not
  blurred, so you are asked to confirm each time and the report's notes change to say it contains pictures.

## Function of behaviour (QABF)

The **Function of behaviour (QABF)** card holds the 25-question Questions About Behavioral Function
(Paclawskyj et al., 2000) for each behaviour. A person who knows the individual well picks a behaviour, types
who is rating (optional) and answers each question X (doesn't apply), 0 (never), 1 (rarely), 2 (some) or
3 (often). The card scores the five groups (Attention, Escape, Non-social, Physical, Tangible; 5 questions each,
0 to 15) and draws a bar chart. Items marked X are left out of the total, and the card says when totals are
incomplete or not directly comparable. It deliberately gives no diagnostic cut-offs.

- Answers are saved with the video's session (browser storage, Save session JSON) and exported with **Export QABF (CSV)**.
- Both reports gain a section for each behaviour that has answers: the parent version has the bar chart and
  plain-language meanings, the staff version adds the full question table.
- It is an informant screening tool, not a diagnosis, and does not replace observation or a functional assessment.

## Client profiles

Pick or create a client in the header (needs the server). Everything for that client is then saved to a
profile on this computer, not in the browser, so it survives restarts, other ports and other browsers:

- **Behaviour definitions** belong to the client, so a behaviour means the same thing in every clip.
- **Coded clips**: each video you open for the client is saved with its entries and analysis window. Open it
  again from the **Client profile** card. Videos opened for a client are also copied into the profile
  (untick *Keep a copy* to save only the coding; then drop the original file again to keep working on it).
- **QABF ratings** belong to the client and behaviour. Add one rating per person (parent, teacher, clinician).
  Ratings are shown side by side and combined: each question is averaged across raters (X ignored) and the
  five questions in a group are then added up (max 15). It is a descriptive summary, not standard QABF scoring.
- **All clips together**: for each behaviour, the number of clips it appeared in, total count, minutes watched
  and rate, plus the most common antecedents and consequences across clips. This sits beside the QABF and in
  the reports and AI draft, so the ratings can be read against the observations.
- With *No client*, each video is still kept on its own in the browser, as before. Opening a video and then
  choosing a client offers to add that video and its coding (and QABF) to the client.
- Delete a clip or client from the profile card. Deleting is permanent and removes stored videos too.

- **Combined report:** in the Client profile card, tick the clips to include, choose the audience, and download
  the HTML or PDF. It pools the clips: total frequency and rate per behaviour, time share, a clip-by-clip heat
  map and trend lines, consistency across clips (how many clips each behaviour appeared in), the most common
  antecedents and consequences, and the accumulated QABF ratings for each behaviour with the observations from
  the selected clips beside them. The staff version adds the full figures table and QABF question table. Clips are
  labelled Clip 1, Clip 2… (in the order added, which may not be the order filmed); file names are never printed.
  Your own summary and next steps are saved per client. QABF ratings are client-wide, not per clip.

**Where the files are:** `%LOCALAPPDATA%\BehaviourAnalyser` on Windows (`~/.behaviour-analyser` elsewhere), outside
this repository, or the folder in `BA_DATA`. The server prints it at start-up. Files are **not encrypted**: protect
the computer (sign-in, BitLocker) as you would any client record, and back the folder up if you need to. Stored
videos are limited to 1500 MB each (`BA_MAX_CLIP_MB`). If two browser tabs edit the same client, the last save wins.
The client's name is only used inside the tool and to pre-fill the report's Name/ID box. It is never sent to Claude.

## Branding

The department logo (a redesigned vector version) is in `assets/logo.svg` (full lockup) and
`assets/logo-mark.svg` (head mark only). Both reports carry it as a letterhead with a confidentiality
footer, and the app header and browser tab use the mark. The files are embedded in `index.html` so reports
stay self-contained; if you change the logo files, the embedded copies in `index.html` (`LOGO_FULL`,
`LOGO_MARK`) need updating too.

## Built-in behaviours

Verbal and physical aggression, self-injury, property destruction, elopement, crying/distress, on-task
engagement, floor dropping (key 8), jumping (key 9), pacing (key 0) and task refusal (key R). Older saved
setups gain any newer behaviours once, without changing anything else. Replace the written definitions with your own. Brief behaviours
such as jumping can fall between frames at the default 1 s interval; use 0.5 s for these.

## Audio (loudness and speech)

- **Loudness row:** the page decodes the audio track in the browser and draws loudness over time. Red marks
  moments at least 12 dB above the clip's typical level. Loud is not the same as aggressive.
- **Speech transcript:** the server transcribes speech on this computer with Whisper (`Xenova/whisper-base`,
  multilingual, downloaded on first use and then cached). Set `BA_WHISPER=Xenova/whisper-small` for better
  accuracy, or `BA_LANG=english` to skip language detection. It is slower on long clips and is capped at
  about 15 minutes of audio. It can be wrong, especially with children's speech, accents and background noise.
- **What Claude receives:** per frame interval, the loudness (peak and mean dBFS), plus the transcript text
  if "Include speech transcript" is ticked. The audio itself is never sent. You can see the transcript before
  you send. Spoken words can identify people, and names are not removed.
- Turn off "Transcribe speech on this computer" to skip transcription. Loudness still works without the
  server (open `index.html` directly).

## Motion energy

Computed in the browser from frame-to-frame change; the video never leaves the computer. It shows when
something is happening, not what. Camera movement, people passing and lighting changes also register.

## Privacy and limits

- Manual coding and motion analysis keep everything local.
- AI suggestions send still frames of the footage to Claude (an external service). Only use consented or
  de-identified footage. Frames are downscaled to 512 px wide but **not** blurred.
- Frames are sampled, so events shorter than the interval can be missed; the model can also be wrong.
  Treat suggestions as prompts for the clinician to check, not as data.
