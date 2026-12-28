# "Prove it.": the launch film

GOAL: anyone who rents feels the row coming ("Prove it."), sees the year rewind to the day the stain was already there, and
wants to photograph their place before they unpack.

OUTPUT: HyperFrames, 1920 x 1080, 30 fps, 53.1 s. No voice. Every word is on screen, so it works muted.

## Why this shape

Learned from zapr's films and from launches on X (watched frame by frame on 27 Dec 2026):

- A study of 194 launch videos on X: strong hooks, surprise, changing pace and being different went with reach. Clear but flat
  videos died. Landscape beat vertical, title-card openings did worst, and the top quarter ran a median 56 s.
  https://hub.infinite.fast/research/launch-videos (correlations, not promises)
- Ollie (2M views) opens on a scene between people with chat bubbles over it. Moda (4.5M) puts its result in the first frame.
  Stickerbox (5.4M) shows one object doing one thing. So: open on a row, over the thing it's about, and keep one object throughout.
- From zapr: real screens only, one line of copy at a time, a dead-still title, a quiet line under it, everything on the music's
  bars, the opening over the track's quiet bars and the drop on the reveal, the picture turning into the mark at the end.

## Clock

"Dancing in Abuja", 104.00 BPM. A beat is 0.5769 s and a bar 2.3077 s. Track time 9.34 s (the drop) sits on bar 6.

| Bars | Film time | What happens | Words |
| --- | --- | --- | --- |
| 0-2.7 | 0.00 | The stain, full frame. Three messages land over it | "You damaged that wall. I'm keeping your deposit." / "It was like that when I moved in." / "Prove it." |
| 2.7-6 | 6.25 | One take: the year runs backwards. A tree, the furniture, days and nights, boxes, an empty room | the date, rolling from 27 December to 4 January |
| 6-8 | 13.85 | **The drop.** Move-in day, the stain ringed. The site's slider wipes across a year | "Same wall. Same stain." / "One year apart." |
| 8-11 | 18.46 | The frame shrinks into the first photo of the Living room card. Three more snaps, then the note | "Snap every room the day you move in." |
| 11-13 | 25.38 | The switch to Move-out. The page cools and each photo gets its match | "And again when you leave." |
| 13-15 | 30.00 | The green card grows into the world. The real PDF. Seal report | "One document that settles it." |
| 15-17 | 34.62 | The PDF drops into the check page: green. A changed copy: red | "Anyone can check it, free." / "Change one thing and it shows." |
| 17-20 | 39.23 | The track breaks. Back to "Prove it." The PDF is sent. The landlord types. Stops. Types. | none |
| 20-23 | 46.15 | **The lift.** Before and after shrink into the two halves of the mark | "Snap it before you unpack." / howifoundit.com |

## Look

- Ground: the room itself, then the app's own three: warm `#f8f5ef` (move-in), cool `#f1f4f7` (move-out), pine `#1f4a3a`.
- Type: Newsreader 430 for lines (96-132 px, -0.03em), Geist for everything else. Quiet lines Geist 400, 38 px.
- Colour: amber dot = moved in, blue dot = moved out, pine = sealed, red only on the changed file.
- One object runs through it all: the stain.

## Motion

Arrivals `expo.out` 10-18 f. Exits `power3.in` 5-8 f. Camera and floods `power2.inOut` 15-24 f. Titles land and hold still.
No bounce on the app. Sounds only on things you see happen: messages, the rewind, shutters, clicks, the seal.

## Honest

- The rooms are 3D renders, as on the site. The tenant's photos are the same four views on both days.
- The report, its PDF, the seal and both check results came out of the real app (practice key), then were rebuilt to animate.
- No promise that the deposit comes back. The site says we can't make a landlord pay, so the film ends on the landlord typing.
- Names, address and dates are made up.

## Banned

Logo or title-card opening; three cards in a row; a dark void; glow; "Introducing"; a deposit landing in a bank account;
WhatsApp's or Apple's chat look; feature lists; titles that move after landing.
