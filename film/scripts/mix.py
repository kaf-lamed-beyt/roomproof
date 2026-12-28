"""Makes assets/mix.mp3: the music, cut to the film, and the sounds of what happens on screen.

  Music   assets/music/dancing-in-abuja.mp3, 104.00 BPM, bar 2.3077 s. Its drop (9.34 s) lands on film 13.846, the move-in day.
          It breaks by itself on film 39.23, where the row comes back, and is faded into silence while the landlord types.
          Its second lift (55.49 s) lands on film 46.154, with the mark.

Run: python scripts/mix.py   (needs numpy and ffmpeg)
"""
import subprocess
from pathlib import Path
import numpy as np

ROOT, SR, DUR = Path(__file__).resolve().parent.parent, 48000, 53.08
A = ROOT / "assets"

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").reshape(-1, 2).copy()

out = np.zeros((int(DUR*SR), 2), "f4")
def put(clip, t, gain=1.0):
    i = int(t*SR); clip = clip[:max(0, len(out)-i)]; out[i:i+len(clip)] += clip*gain
def piece(src, a, b, fade_in, fade_out):
    c = src[int(a*SR):int(b*SR)].copy(); n, m = int(fade_in*SR), int(fade_out*SR)
    c[:n] *= np.linspace(0, 1, n)[:, None]**2; c[-m:] *= np.linspace(1, 0, m)[:, None]**1.5; return c

music = load(A/"music/dancing-in-abuja.mp3")
put(piece(music, 0.109, 36.6, .02, 1.3), 13.846-9.34+.109, .80)
put(piece(music, 54.34, 62.42, .5, 2.0), 46.154-1.15, .80)

sfx = {p.stem: load(p) for p in (A/"sfx").glob("*.mp3")}
def trim(name):  # start each sound where it can first be heard
    c = sfx[name]; loud = np.abs(c).max(1); return c[max(0, int(np.argmax(loud > loud.max()*.08))-96):]/loud.max()
rng = np.random.default_rng(4)
def shutter():  # two leaves of a phone shutter: a click, a breath of noise, a softer click
    n = int(.16*SR); t = np.arange(n)/SR; hiss = rng.normal(0, 1, n); hiss = np.convolve(hiss, [1, -.92], "same")
    env = np.exp(-t/.007)+.55*np.where(t > .062, np.exp(-(t-.062)/.011), 0); mono = hiss*env; return np.repeat((mono/np.abs(mono).max())[:, None], 2, 1).astype("f4")

for t, name, g in [
    (1.05, "pop", .42), (2.45, "pop", .36), (4.55, "pop", .5), (4.55, "impact-bass-1", .34),
    (6.2, "whoosh-cinematic", .3), (15.0, "whoosh-short", .2), (16.55, "whoosh-short", .13), (18.3, "whoosh-short", .22),
    (25.37, "click", .5), (25.42, "whoosh-short", .16), (28.8, "whoosh-short", .14), (30.25, "whoosh-short", .2),
    (32.29, "click", .5), (32.86, "impact-bass-1", .42), (34.7, "whoosh-short", .18), (35.55, "chime", .3), (38.08, "error", .34),
    (40.38, "pop", .5), (46.45, "whoosh-short", .24)]:
    put(trim(name), t, g)
r = trim("riser"); r = r[:int(7.0*SR)]; peak = int(np.argmax(np.convolve(np.abs(r).max(1), np.ones(2400)/2400, "same"))); put(r[:peak], max(0, 13.82-peak/SR), .2)
for t, g in [(13.84, .55), (18.2, .55), (19.62, .4), (20.19, .4), (20.77, .4), (26.54, .4), (27.69, .4), (28.27, .4), (28.85, .4)]: put(shutter(), t, g)
key = trim("key-press")
for i in range(22): put(key, 22.1+i*.08+rng.uniform(-.012, .012), rng.uniform(.10, .17))
for i in range(6): put(key, 37.42+i*.06, .2)

raw, wav = out.astype("<f4").tobytes(), str(A/"mix.tmp.wav")
def ff(args, **kw): return subprocess.run(["ffmpeg", "-hide_banner", "-y", *args], capture_output=True, check=True, **kw).stderr.decode()
ff(["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", wav], input=raw)
log = ff(["-i", wav, "-af", "ebur128", "-f", "null", "-"]); loud = float(log[log.rindex("I:")+2:].split()[0])
ff(["-i", wav, "-af", f"volume={-14-loud:.2f}dB,alimiter=limit=0.80:level=false:attack=2:release=60", "-c:a", "libmp3lame", "-b:a", "256k", str(A/"mix.mp3")])
Path(wav).unlink(); print(f"was {loud} LUFS, brought to about -14")
