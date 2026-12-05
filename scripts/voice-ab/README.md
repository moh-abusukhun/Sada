# Voice A/B (you run this)

A blind test of your cloned voice from **ElevenLabs** and **Cartesia** (decision 0002). It runs on your own computer with your own accounts. Your recordings go from your computer straight to the two providers. Nothing goes to GitHub or to the Sada proxy, and nothing leaves `voice-samples/`, which Git ignores.

## What you need

- Node.js 22.18 or newer (`node --version`).
- ffmpeg: on Windows, `winget install Gyan.FFmpeg`, then open a new terminal.
- An API key from each provider (the free or cheapest plan is usually enough; check that it allows instant voice cloning):
  - ElevenLabs: Profile → API keys.
  - Cartesia: play.cartesia.ai → API keys.
- Your recordings in `voice-samples/` at the top of the repository (they are there already on your PC).

## Steps (PowerShell, in the repository folder)

```powershell
$env:ELEVENLABS_API_KEY = "paste-your-elevenlabs-key"
$env:CARTESIA_API_KEY = "paste-your-cartesia-key"
node scripts/voice-ab/ab.mjs run
```

1. It asks you to type `my voice` to confirm the recordings are your own voice. Nothing is uploaded before that.
2. It prepares the recordings: mono, 44.1 kHz, gentle loudness levelling, no noise removal. Cartesia clones from one clip, so it also cuts 20 seconds from your longest recording.
3. It makes a test voice on each provider, then the same 6 Arabic lines from each. The lines are a visualisation line, an affirmation and a daydream line, each with and without diacritics.
4. Open `voice-samples/ab/listen.html` in your browser. Listen with headphones, comparing **X** and **Y** line by line. Don't open `key.json`, which says which is which.
5. Pick the one that sounds more like you:

   ```powershell
   node scripts/voice-ab/ab.mjs pick X    # or: pick Y
   ```

   It tells you which provider won and deletes the other test voice. It also prints the four steps to give the Sada proxy your voice: provider name, API key, voice id, deploy.

To stop without picking, run `node scripts/voice-ab/ab.mjs cleanup`. That deletes both test voices.

## Notes

- If neither clone sounds like you, the recordings may be too compressed. Re-record with iPhone Voice Memos set to Lossless and run it again (run `cleanup` first).
- If a provider returns an error, the script prints it. Paste it into the project chat and I'll adjust the request.
- Costs: cloning plus 12 short lines is a few hundred characters of speech on each provider.
