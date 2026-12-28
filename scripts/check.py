"""check.py: look at a Minecraft Animation film the way a person would, in numbers and one picture.

  python check.py <project>                 out/final.mp4 -> out/CHECK.md + out/sheet.jpg (24 frames, 1.25 s apart)
  python check.py <project> --part          out/part.mp4: right number of frames, none empty
  python check.py <project> --sheet a.jpg b.jpg ...   a labelled contact sheet of test stills -> checks/sheet.jpg

Flags: wrong size / fps / length, empty (near-black or flat) frames, frozen runs (the same picture for over 1 s),
missing or silent sound, loudness far from -15 LUFS, clipping. numpy + Pillow + ffmpeg only (MC_FFMPEG)."""
import json, os, re, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FPS, LENGTH = 24, 30.0
FF = os.environ.get("MC_FFMPEG") or "ffmpeg"


def font(size):
    for f in ("arial.ttf", "Arial.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf", "/Library/Fonts/Arial.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "C:/Windows/Fonts/arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            continue
    return ImageFont.load_default()


def sheet(images, labels, out, cols=4, w=480):
    ims = [Image.open(p).convert("RGB") for p in images]
    h = round(w * 9 / 16); rows = (len(ims) + cols - 1) // cols; pad = 6; F = font(18)
    S = Image.new("RGB", (cols * (w + pad) + pad, rows * (h + pad + 24) + pad), (18, 18, 20)); d = ImageDraw.Draw(S)
    for i, (im, lab) in enumerate(zip(ims, labels)):
        x = pad + (i % cols) * (w + pad); y = pad + (i // cols) * (h + pad + 24)
        S.paste(im.resize((w, h), Image.LANCZOS), (x, y + 24)); d.text((x + 2, y + 2), lab, fill=(235, 235, 235), font=F)
    S.save(out, quality=88); return out


def probe(f):
    r = subprocess.run([FF, "-hide_banner", "-i", str(f)], capture_output=True, text=True, encoding="utf-8", errors="replace")
    e = r.stderr; v = re.search(r"Video: (\w+).*?, (\d{2,5})x(\d{2,5}).*?([\d.]+) fps", e); a = re.search(r"Audio: (\w+).*?, (\d+) Hz, ([\w.()]+)", e)
    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", e)
    return {"vcodec": v and v.group(1), "w": v and int(v.group(2)), "h": v and int(v.group(3)), "fps": v and float(v.group(4)),
            "acodec": a and a.group(1), "rate": a and int(a.group(2)), "layout": a and a.group(3),
            "duration": d and int(d.group(1)) * 3600 + int(d.group(2)) * 60 + float(d.group(3))}


def frames(f, w=160):
    h = round(w * 9 / 16); n = w * h * 3
    p = subprocess.Popen([FF, "-v", "error", "-i", str(f), "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    p.wait()


def audio(f):
    r = subprocess.run([FF, "-v", "error", "-i", str(f), "-map", "0:a:0", "-ac", "2", "-ar", "48000", "-f", "f32le", "-"], capture_output=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2) if r.stdout else np.zeros((0, 2), np.float32)


def lufs(x, sr=48000):
    """Integrated loudness (ITU-R BS.1770 K-weighting with the -70/-10 gates), numpy only."""
    if len(x) < sr:
        return -99.0
    # the two BS.1770 K-weighting biquads (48 kHz), applied as their exact magnitude response in the frequency domain
    N = len(x); F = np.fft.rfft(x, axis=0); z = np.exp(-1j * 2 * np.pi * np.fft.rfftfreq(N))[:, None]
    def H(b, a): return (b[0] + b[1] * z + b[2] * z * z) / (a[0] + a[1] * z + a[2] * z * z)
    K = np.abs(H((1.53512485958697, -2.69169618940638, 1.19839281085285), (1.0, -1.69065929318241, 0.73248077421585)) *
               H((1.0, -2.0, 1.0), (1.0, -1.99004745483398, 0.99007225036621)))
    y = np.fft.irfft(F * K, N, axis=0)
    blk, hop = int(0.4 * sr), int(0.1 * sr)
    ms = np.array([np.mean(y[i:i + blk] ** 2, axis=0).sum() for i in range(0, N - blk, hop)])
    L = -0.691 + 10 * np.log10(ms + 1e-12); g = ms[L > -70]
    if not len(g):
        return -99.0
    rel = -0.691 + 10 * np.log10(g.mean()) - 10; g2 = ms[(L > -70) & (L > rel)]
    return float(-0.691 + 10 * np.log10(g2.mean())) if len(g2) else -99.0


def main():
    P = Path(sys.argv[1]).resolve(); args = sys.argv[2:]
    if "--sheet" in args:
        ims = [Path(a) for a in args[args.index("--sheet") + 1:]]
        labs = []
        for p in ims:
            m = re.search(r"f(\d+)", p.stem); n = int(m.group(1)) if m else 0; labs.append(f"f{n}  {n / FPS:.2f} s")
        print(sheet(ims, labs, P / "checks" / "sheet.jpg")); return
    part = "--part" in args
    global LENGTH
    try:
        LENGTH = float(json.loads((P / "story.json").read_text(encoding="utf-8")).get("length", LENGTH))
    except (OSError, ValueError):
        pass
    f = P / "out" / ("part.mp4" if part else "final.mp4")
    if not f.exists():
        sys.exit(f"no {f}")
    info = probe(f); bad, warn = [], []
    empty, frozen, prev, run, n = [], [], None, 0, 0
    keep = {round(i * LENGTH / 24 * FPS) for i in range(24)}; picks = {}
    for i, fr in enumerate(frames(f)):
        n += 1; m = fr.mean(); s = fr.std()
        if m < 4 or s < 2.0:
            empty.append(i)
        if prev is not None and np.abs(fr.astype(np.int16) - prev).mean() < 0.15:
            run += 1
            if run == FPS + 1:
                frozen.append(i - FPS)
        else:
            run = 0
        prev = fr.astype(np.int16)
        if not part and i in keep:
            picks[i] = True
    if part:
        if n < 2:
            bad.append(f"only {n} frames")
        if len(empty) > n // 2:
            bad.append(f"{len(empty)} of {n} frames are empty (black or flat)")
        print(f"{f.name}: {n} frames, {len(empty)} empty" + ("" if not bad else "  PROBLEM: " + "; ".join(bad)))
        sys.exit(1 if bad else 0)
    if (info["w"], info["h"]) != (1920, 1080):
        bad.append(f"size {info['w']}x{info['h']} (want 1920x1080)")
    if not info["fps"] or abs(info["fps"] - FPS) > 0.01:
        bad.append(f"{info['fps']} fps (want 24)")
    if abs(n - FPS * LENGTH) > 1:
        bad.append(f"{n} frames = {n / FPS:.2f} s (want {round(LENGTH * FPS)} = {LENGTH:.1f} s)")
    runs = []
    for i in empty:
        if runs and i == runs[-1][1] + 1:
            runs[-1][1] = i
        else:
            runs.append([i, i])
    long_empty = [r for r in runs if r[1] - r[0] >= 12]
    if long_empty:
        warn.append("empty-looking stretches (black or flat, fine only for a deliberate cut to black): " +
                    ", ".join(f"{a / FPS:.2f}-{(b + 1) / FPS:.2f} s" for a, b in long_empty))
    if frozen:
        warn.append("the picture does not move for over 1 s from: " + ", ".join(f"{a / FPS:.2f} s" for a in frozen))
    A = audio(f); loud = peak = None
    if not info["acodec"] or not len(A):
        bad.append("no sound (run  node mc.mjs sound  then render again)")
    else:
        peak = float(20 * np.log10(np.abs(A).max() + 1e-9)); loud = lufs(A.astype(np.float64))
        if np.abs(A).max() < 1e-3:
            bad.append("the sound is silent")
        if abs(len(A) / 48000 - LENGTH) > 0.05:
            bad.append(f"sound is {len(A) / 48000:.2f} s long (want {LENGTH:.1f})")
        if peak > -0.1:
            warn.append(f"sound peaks at {peak:.1f} dBFS (clipping?)")
        if loud < -19 or loud > -12:
            warn.append(f"loudness {loud:.1f} LUFS (the soundtrack is made at -15)")
    # contact sheet of the final: 24 frames, 1.25 s apart, full quality from the file
    tmp = P / "checks" / "_sheet"; tmp.mkdir(parents=True, exist_ok=True); ims, labs = [], []
    for k in sorted(keep):
        o = tmp / f"s{k:03d}.jpg"
        subprocess.run([FF, "-v", "error", "-y", "-ss", f"{k / FPS + 0.5 / FPS:.4f}", "-i", str(f), "-frames:v", "1", "-vf", "scale=480:-2", "-q:v", "3", str(o)])
        if o.exists():
            ims.append(o); labs.append(f"{k / FPS:.2f} s")
    sh = sheet(ims, labs, P / "out" / "sheet.jpg", cols=6, w=320) if ims else None
    for o in ims:
        o.unlink()
    try:
        tmp.rmdir()
    except OSError:
        pass
    cues = []
    cf = P / "assets" / "audio" / "cues.json"
    if cf.exists():
        cues = json.loads(cf.read_text(encoding="utf-8"))
    md = [f"# Check: {f.name}", "", f"- video: {info['vcodec']} {info['w']}x{info['h']} {info['fps']} fps, {n} frames ({n / FPS:.2f} s)",
          f"- sound: {info['acodec']} {info['rate']} Hz {info['layout']}" + (f", {loud:.1f} LUFS, peak {peak:.1f} dBFS" if loud is not None else ""),
          f"- contact sheet: {sh}" if sh else "- contact sheet: could not be made", ""]
    md += ["## Problems (fix before delivering)"] + ([f"- {b}" for b in bad] or ["- none"]) + [""]
    md += ["## Look at these"] + ([f"- {w}" for w in warn] or ["- nothing flagged"]) + [""]
    if cues:
        md += ["## Sound cues the picture must hit (check each in the film)"] + [f"- {c['t']:.2f} s (frame {round(c['t'] * FPS)}): {c['sound']}" for c in cues]
    (P / "out" / "CHECK.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(md[:8 + len(bad) + len(warn)]))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
