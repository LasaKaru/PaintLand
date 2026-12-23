# Music in Inkroads

## What the game has now

- **Eight procedural radio stations** (Paper Kite FM, Harbour Hum, Midnight Ink, Serendib Beat, Baila Nights, 8-Bit Brush, Blue Hour Jazz, Monsoon Raga). They are generated live in Web Audio in each district's key and tempo, and the notes you pick up play along on the beat. They are original, owned by you, and need no licence.
- **A ninth station, Inkroads Studio (109.5)**, which plays **recorded audio files**: whatever is listed in `public/music/manifest.json`. It goes through the same music bus, so the music volume, the menu muffling and the radio on/off (T), next song (N) and station (B) keys all work. The credits screen lists every track with its artist and licence.
- **A 10-track soundtrack made with ElevenLabs Music** is in `public/music/` (2 minutes each, instrumental, WebM/Opus 80 kbps, levelled to −16 LUFS with a short fade at the end): *Inkroads (Main Theme)*, *Serendib Sunshine* (baila), *Misty Tea Hills* (sitar raga), *Lantern Lane* (koto lo-fi), *Rainy Paris Café* (jazz), *Wonders of the World* (orchestral), *City Skyline Nights* (synth-pop), *Green Countryside* (Celtic), *Monsoon Nights* (ambient piano) and *Perahera Night Parade* (festival drums and brass). The radio opens on Inkroads Studio; B tunes through the live stations. Before a commercial release, check that your ElevenLabs plan's terms cover commercial use of the music, and keep a note of the plan and dates with your licences.
- The station DJs' idents, the townsfolk's greetings and all the game's sound effects are recorded too (ElevenLabs text to speech and sound effects, `public/sfx/manifest.json`); see the *Recorded sound* row in the README.

## What "real music" needs (only you can do this)

For a premium Steam release, a human-made soundtrack makes a big difference. Options:

1. **Commission a composer** (recommended for a signature sound). Brief: gentle watercolour road trip; one theme per chapter (Sri Lankan hills and coast with rabana, baila and flute; City Lights with musette accordion and jazz; Skylines with lo-fi and city pop; Lantern Roads with koto and erhu), plus loops for Harbour Town. Ask for **stems or loop-able 2–3 minute pieces**, a **written licence** covering games, trailers, the store page and streaming, and the right to sell a soundtrack DLC on Steam.
2. **License tracks** from a library with clear game licensing (keep the licence PDFs). Avoid anything "free for personal use only".
3. **Sri Lankan musicians**: recording local artists for the Island Road Trip chapter would be a strong story for the press kit.

To add a track: put the file in `public/music/` (lower-case name with dashes; `.webm`, `.ogg`, `.opus`, `.mp3` or `.m4a`), then add it to the manifest:

```json
{ "title": "Tea Hills at Dawn", "artist": "Name of the musician", "license": "Commissioned for Inkroads, all rights HelaO2 (contract 2026-10)", "file": "music/tea-hills-at-dawn.ogg" }
```

The game refuses entries without a licence line or with files outside `music/`. `node tools/render-music.mjs` can still render tracks from the procedural engine (it needs `npx vite` running), but it **rewrites the manifest**: add the ElevenLabs tracks back afterwards if you use it.
