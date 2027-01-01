// Body moves. k = seconds since the move started. Arms: [swing (minus = forward), twist, out, elbow (minus = bend), elbow in/out].
// Legs: [swing (minus = forward), out, knee]. Everything in radians. A move only names what differs from standing.
const S = Math.sin, sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** fast out, soft landing with a little overshoot: good for hits and points */
const snap = (k, d = .16) => k <= 0 ? 0 : 1 - Math.exp(-k / d * 2.6) * Math.cos(k / d * 1.9);
const BASE = () => ({ up: 0, hips: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], armL: [.04, 0, .09, -.14, 0], armR: [.04, 0, .09, -.14, 0], legL: [0, .05, 0], legR: [0, .05, 0], wind: 0 });

const gait = (k, hz, leg, arm, lean, bob) => { const a = k * hz * 6.283, f = (q) => [-leg * S(a + q), .03, .12 + leg * 1.25 * Math.max(0, S(a + q - 1.9))]; return { up: -.06 + bob * Math.abs(S(a)), spine: [lean, .10 * S(a), 0], neck: [-lean * .7, -.08 * S(a), 0], legL: f(0), legR: f(Math.PI), armL: [arm * S(a), 0, .10, -.25 - arm * .5, 0], armR: [-arm * S(a), 0, .10, -.25 - arm * .5, 0], wind: lean * 2 }; };
export const MOVES = {
  hang: (k) => ({armL:[0,0,3.56,-.05,0],armR:[0,0,3.56,-.05,0],neck:[.04*S(4*k),.14*S(3*k),0],legL:[.03,.02,.03],legR:[-.03,.02,.04]}),
  wavehang: (k) => ({...MOVES.hang(k),armL:[-.25,0,2.05+.4*S(k*12),-.95,0],neck:[-.12,.16*S(k*3),.08]}),
  lift: (k) => ({...MOVES.hang(k),armL:[0,0,2.85,-.06,0],armR:[0,0,2.85,-.06,0]}),
  release: (k) => ({...MOVES.lift(k),armR:[-.3,0,2.85-2.5*sm(0,.5,k),-.35,0]}),
  stand: () => ({}),
  pockets: () => ({ spine: [-.05, 0, 0], neck: [.02, 0, 0], armL: [.20, 0, .20, -.52, -.34], armR: [.20, 0, .20, -.52, -.34], legL: [0, .09, 0], legR: [0, .09, 0] }),
  'arms-crossed': () => ({ spine: [-.05, 0, 0], neck: [.03, 0, 0], armL: [-1.32, 0, -.60, -.10, -1.02], armR: [-.78, 0, -.60, -.10, -1.02], legL: [0, .10, 0], legR: [0, .10, 0] }),
  walk: (k) => gait(k, .95, .50, .42, .04, .05),
  'cool-walk': (k) => { const g = gait(k, .78, .42, 0, -.04, .05); return { ...g, armL: [.20, 0, .20, -.52, -.34], armR: [.20, 0, .20, -.52, -.34], neck: [.10, 0, 0] }; },
  run: (k) => gait(k, 2.1, .95, 1.0, .30, .16),
  point: (k) => { const q = snap(k); return { spine: [0, -.28 * q, 0], neck: [0, .24 * q, 0], armL: [-1.38 * q, 0, .40 * q, -.05, 0], armR: [.10, 0, .14, -.5, -.2] }; },
  'finger-up': (k) => { const q = snap(k); return { armL: [-.90 * q, 0, .12, -1.75 * q, 0], neck: [-.03, 0, .06] }; },
  'raise-hand': (k) => { const q = snap(k, .22); return { armL: [-2.95 * q, 0, .10, -.10, 0], neck: [-.16 * q, 0, 0] }; },
  'hand-out': (k) => { const q = snap(k, .22); return { armL: [-1.45 * q, 0, .02, -.12, 0], spine: [.03, -.12 * q, 0], armR: [.20, 0, .20, -.52, -.34] }; },
  guard: (k) => ({ up: -.14 + .03 * S(k * 7), spine: [.14, -.30, 0], neck: [-.08, .28, 0], armL: [-.95, 0, .06, -1.45, -.25], armR: [-.72, 0, .06, -1.75, -.25], legL: [-.38, .10, .42], legR: [.30, .10, .30] }),
  punch: (k) => { const w = sm(0, .12, k) * (1 - sm(.12, .17, k)), q = snap(k - .12, .07) * (1 - .8 * sm(.40, .75, k)); return { up: -.12 - .08 * q, spine: [.10 + .12 * q, .50 * w - .62 * q, 0], neck: [-.1, -.35 * w + .5 * q, 0], armL: [-.95, 0, .04, -1.45, -.2], armR: [.9 * w - 1.62 * q, 0, .04, -1.3 * w - .05 - .8 * (1 - q) * (1 - w), 0], legL: [-.52 * q - .2, .08, .5 * q + .2], legR: [.5 * q + .1, .08, .12], wind: q }; },
  kick: (k) => { const q = snap(k - .10, .08) * (1 - sm(.45, .85, k)); return { up: .10 * q, spine: [-.45 * q, 0, 0], neck: [.3 * q, 0, 0], armL: [.5 * q, 0, .55 * q, -.5, 0], armR: [-.4 * q, 0, .55 * q, -.5, 0], legR: [-1.55 * q, 0, .9 * sm(0, .1, k) * (1 - q)], legL: [.12 * q, .05, .08], wind: q }; },
  dodge: (k) => { const q = snap(k, .12) * (1 - sm(.55, .95, k)); return { up: -.20 * q, hips: [0, 0, .22 * q], spine: [-.38 * q, .1 * q, .34 * q], neck: [.2 * q, 0, -.2 * q], armL: [.25, 0, .5 * q + .1, -.4, 0], armR: [-.3 * q, 0, .6 * q + .1, -.5, 0], legL: [-.3 * q, .22 * q + .05, .45 * q], legR: [.1 * q, .18 * q + .05, .3 * q], wind: q }; },
  hit: (k) => { const q = snap(k, .10); return { up: .25 * S(Math.min(1, k * 1.6) * 3.1416), hips: [-.62 * q, 0, 0], spine: [-.30 * q, 0, 0], neck: [.45 * q, 0, .1 * q], armL: [-1.55 * q, 0, .55 * q, -.25, 0], armR: [-1.35 * q, 0, .65 * q, -.25, 0], legL: [-.85 * q, .12, .45 * q], legR: [-.60 * q, .14, .7 * q], wind: 1 }; },
  fall: (k) => ({ hips: [-1.1 + .1 * S(k * 3), 0, .1 * S(k * 2)], spine: [-.2, 0, 0], neck: [.3, 0, 0], armL: [-2.2 + .3 * S(k * 8), 0, .7, -.3, 0], armR: [-2.0 - .3 * S(k * 8), 0, .7, -.3, 0], legL: [-.6 + .25 * S(k * 7), .15, .6], legR: [-.4 - .25 * S(k * 7), .15, .7], wind: 1.4 }),
  float: (k) => ({ up: .9 * sm(0, .9, k) + .08 * S(k * 2), spine: [-.06, 0, 0], neck: [.05, 0, 0], armL: [.08, 0, .42, -.2, 0], armR: [.08, 0, .42, -.2, 0], legL: [.10, .04, .25], legR: [-.18, .04, .55], wind: .8 }),
  kneel: (k) => { const q = sm(0, .45, k); return { up: -.98 * q, spine: [.28 * q, 0, 0], neck: [-.26 * q, 0, 0], legL: [-1.52 * q, .06, 1.50 * q], legR: [.12 * q, .06, 1.50 * q], armL: [-.75 * q, 0, .05, -.5 * q, 0], armR: [.05, 0, .12, -.15, 0] }; },
  laugh: (k) => ({ spine: [-.16 + .05 * S(k * 19), 0, .04 * S(k * 3)], neck: [-.28 + .05 * S(k * 19 + 1), 0, 0], armL: [-.55, 0, -.06, -1.55, -.9], armR: [.05, 0, .16, -.25, 0] }),
  shrug: (k) => { const q = snap(k, .2); return { neck: [0, 0, .14 * q], armL: [-.35 * q, 0, .42 * q, -1.15 * q, .7 * q], armR: [-.35 * q, 0, .42 * q, -1.15 * q, .7 * q] }; },
  'look-up': (k) => ({ spine: [-.10 * sm(0, .5, k), 0, 0], neck: [-.42 * sm(0, .5, k), 0, 0] }),
  'look-down': (k) => ({ spine: [.06, 0, 0], neck: [.38 * sm(0, .5, k), 0, 0] }),
  'turn-head': (k) => ({ neck: [0, .75 * sm(0, .35, k), 0] }),
  sneeze: (k) => { const a = sm(0, .55, k) * (1 - sm(.60, .66, k)), b = sm(.60, .66, k) * (1 - sm(.95, 1.4, k)); return { spine: [-.24 * a + .50 * b, 0, 0], neck: [-.36 * a + .40 * b, 0, 0], armL: [-1.1 * a - .5 * b, 0, .0, -1.7 * a, -.3 * a], armR: [.05 + .5 * b, 0, .12 + .2 * b, -.2, 0], wind: b }; },
  sit: () => ({ up: -.95, legL: [-1.52, .07, 1.50], legR: [-1.52, .07, 1.50], armL: [-.35, 0, .08, -.5, 0], armR: [-.35, 0, .08, -.5, 0] }),
  lie: () => ({ up: -1.5, hips: [-1.55, 0, 0], armL: [0, 0, .5, -.1, 0], armR: [0, 0, .5, -.1, 0], legL: [0, .12, .05], legR: [0, .12, .05] }),
  stomp: (k) => { const a = sm(0, .28, k) * (1 - sm(.30, .36, k)); return { up: .06 * a - .10 * sm(.30, .36, k), spine: [.05, 0, 0], legL: [-1.0 * a, .05, 1.1 * a], armL: [.2, 0, .2, -.5, -.3], armR: [.2, 0, .2, -.5, -.3] }; },
  wave: (k) => ({ armL: [-2.7, 0, .25, -.5, .45 * S(k * 9)], neck: [0, 0, .07] }),
};
export const pose = (name, k) => ({ ...BASE(), ...(MOVES[name] || MOVES.stand)(Math.max(0, k)) });
export const blend = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((v, i) => v + ((b[n][i] ?? 0) - v) * k) : a[n] + (b[n] - a[n]) * k]));
