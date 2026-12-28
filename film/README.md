# "Prove it."

The launch film. `SPEC.md` is the brief, `REVIEW.md` is what was checked.

    npx hyperframes preview                                   # watch and edit
    npx hyperframes check --json                              # before any render
    npx hyperframes render -o renders/prove-it.mp4 -q delivery -w 2

- `index.html` places the scenes; each one is a file in `compositions/`. Times in their scripts are the film's own seconds.
- `scripts/mix.py` makes `assets/mix.mp3` from the music and effects. Run it again if a cue moves.
- `scene/render.sh <folder>` renders the rewind in Blender (228 frames, about half an hour, up to 10 GB of memory).
  Run one at a time, and nothing heavy beside it. `assets/rewind.mp4` is those frames at 30 fps.
