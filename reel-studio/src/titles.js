// The words on screen: two to four at a time, one of them big and in the speaker's colour. Plain on purpose, change it as you like.
const pop = (x) => x <= 0 ? 0 : 1 - Math.exp(-x * 17) * Math.cos(x * 20);
/** line = { say, big, start, dur }. Returns the groups with their times, longer words get more time */
export function groups(line) {
  const ws = line.say.split(/\s+/).filter(Boolean), big = (line.big || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), W = ws.map((w) => w.length + 2 + (/[.!?,…]$/.test(w) ? 3 : 0)), sum = W.reduce((a, b) => a + b, 0); let t = line.start; const out = []; let cur = [];
  ws.forEach((w, i) => { const isBig = !!big && w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === big; cur.push({ w, t, big: isBig }); t += W[i] / sum * line.dur; const left = ws.length - 1 - i; if (isBig && left > 0 && left < 3) return; if ((isBig && left > 2) || cur.length === 4 && left > 1 || /[.!?…]$/.test(w) || i === ws.length - 1) { out.push({ words: cur, from: cur[0].t, to: t }); cur = []; } }); return out;
}
export function drawTitles(g, w, h, lines, t, colorOf) {
  const now = lines.filter((l) => t >= l.start - .02).pop(); /* a new line wipes the old one */
  for (const l of now ? [now] : []) { const gs = l.groups, i = gs.findIndex((q, k) => t >= q.from - .02 && t < (gs[k + 1] ? gs[k + 1].from - .02 : q.to + .28)); if (i < 0) continue; const q = gs[i], u = w / 1080, col = colorOf(l.who), at = q.words.findIndex((x) => x.big), small = q.words.slice(0, at < 0 ? 9 : at), tail = at < 0 ? [] : q.words.slice(at + 1), big = q.words[at], y = h * .70;
    g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const put = (s, x, yy, px, fill, k) => { if (k <= 0) return; g.save(); g.font = `${px}px "Lilita One", sans-serif`; const ww = g.measureText(s).width; g.translate(x + ww / 2, yy - px * .35); g.scale(.6 + .4 * k, .6 + .4 * k); g.globalAlpha = Math.min(1, k * 1.5); g.shadowColor = 'rgba(6,8,24,.75)'; g.shadowBlur = px * .22; g.shadowOffsetY = px * .07; g.lineWidth = px * .13; g.strokeStyle = '#0c1024'; g.strokeText(s, -ww / 2, px * .35); g.shadowColor = 'transparent'; if (fill === 'big') { const r = g.createLinearGradient(0, -px * .4, 0, px * .38); r.addColorStop(0, '#fff'); r.addColorStop(.42, '#fff'); r.addColorStop(1, col); g.fillStyle = r; } else g.fillStyle = fill; g.fillText(s, -ww / 2, px * .35); g.restore(); };
    const row = (ws, y) => { if (!ws.length) return; let px = 74 * u; g.font = `${px}px "Lilita One", sans-serif`; const sp = px * .26, tot = () => ws.reduce((a, x) => a + g.measureText(x.w).width + sp, -sp); let W = tot(); if (W > w * .78) { px *= w * .78 / W; g.font = `${px}px "Lilita One", sans-serif`; W = tot(); } let x = (w - W) / 2; for (const s of ws) { put(s.w, x, y, px, '#fff', pop(t - s.t + .03)); g.font = `${px}px "Lilita One", sans-serif`; x += g.measureText(s.w).width + sp; } };
    row(small, y); row(tail, y + (small.length ? 262 : 96) * u);
    if (big) { const s = big.w.toUpperCase(); let bp = 168 * u; g.font = `${bp}px "Lilita One", sans-serif`; let bw = g.measureText(s).width; if (bw > w * .76) { bp *= w * .76 / bw; bw = w * .76; } put(s, (w - bw) / 2, y + (small.length ? bp * .98 : 0), bp, 'big', pop(t - big.t + .03)); }
    g.restore(); }
}
