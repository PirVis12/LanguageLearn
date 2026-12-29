# Content

Everything here is loaded into the database when the app starts.

- `themes/`: one file per theme, with its lessons and words. Write `latin` with plain letters, such as `paal`: children read it easily, and the font misplaces marks like the one in `pāl`.
- `pictures/`: free photos (public domain, CC0 or CC BY), square. Write down source, author and licence in the theme file.
- `audio/`: one recording per word by a Sri Lankan Tamil speaker, named after the word's id, such as `rice.mp3`
- `approvals.json`: written by `./scripts/approve.sh`. Do not edit it by hand.

## Add a recording

1. Record the word, for example with Voice Memos, and save the file to the computer.
2. Convert it: `ffmpeg -i recording.m4a content/audio/rice.mp3`
3. Run `./scripts/approve.sh`, then restart the app.

A lesson is shown to children when at least three of its words are approved.
