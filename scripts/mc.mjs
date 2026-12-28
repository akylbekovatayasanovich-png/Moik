#!/usr/bin/env node
// Minecraft Animation CLI: one entry point, the same on Windows, macOS and Linux (no shell scripts).
//   node mc.mjs install --app <claude|codex|antigravity|gemini|opencode|cursor|agents>   copy this skill into that app's skills folder
//   node mc.mjs setup                     private Python (numpy, Pillow) + three.js + a headless Chrome for rendering (prints "All set")
//   node mc.mjs doctor                    what is there and what is missing, engine by engine
//   node mc.mjs selftest                  sound + a few real frames from each engine this computer can run (prints SELFTEST OK)
//   node mc.mjs new    <project> [--engine three|cpp|blender] [--example portrait|bridge|straight-down|last-harvest] [--story file.json]
//   node mc.mjs brief  <project>          BRIEF.md from story.json (story table, sound syncs, cast, look, engine rules)
//   node mc.mjs sound  <project>          the soundtrack from story.json, made in code -> assets/audio/mix.wav + cues.json
//   node mc.mjs stills <project> <1.5,8,22.3|f36,f190> [--width 640] [--samples 2]   test frames -> checks/*.jpg + checks/sheet.jpg
//   node mc.mjs render <project> [--width 1920] [--samples N] [--frames 0-47]          the film -> out/final.mp4 (+ RENDER_SECONDS.txt)
//   node mc.mjs check  <project>          length, size, sound, empty frames -> out/CHECK.md + out/sheet.jpg
//   node mc.mjs skin   <flat-views.png> <name> <project|folder> [--boxes boxes.json]   a 64x64 skin from front|side|back pixel views
//   node mc.mjs blender <project> <script.py> [-- args]   run a Python script in Blender (background), from the project folder
// Engines: three (three.js in a headless Chrome: Windows, macOS, Linux), cpp (C++ + Metal: macOS only), blender (Blender 5.x: all).
// Tools live in ~/.minecraft-animation (MC_HOME): venv/, three/node_modules, chrome/. Overrides: MC_PY, MC_FFMPEG_DIR, MC_CHROME, MC_BLENDER.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, readdirSync, statSync, writeFileSync, cpSync, renameSync, realpathSync, createReadStream } from 'node:fs';
import { join, resolve, dirname, basename, delimiter, extname, sep } from 'node:path';
import { homedir, platform, cpus } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createRequire } from 'node:module';

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL = dirname(HERE);
const NAME = 'minecraft-animation';
const WIN = platform() === 'win32';
const MAC = platform() === 'darwin';
const HOME = homedir();
const ROOT = !WIN && typeof process.getuid === 'function' && process.getuid() === 0;
const DATA = process.env.MC_HOME || join(HOME, '.minecraft-animation');
const VENV = join(DATA, 'venv');
const PY_PACKAGES = ['numpy', 'pillow'];
const THREE_DEPS = { three: '0.187.0', 'puppeteer-core': '26.3.0' };   // puppeteer-core brings @puppeteer/browsers (downloads the headless Chrome)
const FPS = 24, LENGTH = 30, FRAMES = FPS * LENGTH;
const EXAMPLES = {
  portrait: { engines: ['three'], skins: { lime: 'hero', gus: 'mentor' } },
  bridge: { engines: ['three'], skins: { lime: 'hero', gus: 'mentor' } },
  'straight-down': { engines: ['three', 'cpp'], skins: { milo: 'hero', gus: 'mentor' } },
  'last-harvest': { engines: ['blender'], skins: { ember: 'hero', bram: 'farmer', captain: 'captain', raider: 'raider' } },
};
const exe = (n) => n + (WIN ? '.exe' : '');
const say = (...a) => console.log(...a);
const die = (m, code = 1) => { console.error(m); process.exit(code); };

// ------------------------------------------------------------------ finding tools
function which(name) {
  for (const d of (process.env.PATH || '').split(delimiter)) {
    if (!d) continue;
    for (const n of WIN ? [name + '.exe', name + '.cmd', name] : [name]) {
      const p = join(d.replace(/^"|"$/g, ''), n);
      try { if (statSync(p).isFile()) return p; } catch { /* not here */ }
    }
  }
  return null;
}
function subdirs(dir) { try { return readdirSync(dir).map((n) => join(dir, n)).filter((p) => statSync(p).isDirectory()); } catch { return []; } }
function ffDirs() {
  const d = [];
  if (process.env.MC_FFMPEG_DIR) d.push(process.env.MC_FFMPEG_DIR);
  d.push(join(DATA, 'bin'));
  if (WIN) {
    const la = process.env.LOCALAPPDATA || join(HOME, 'AppData', 'Local');
    d.push(join(la, 'Microsoft', 'WinGet', 'Links'));
    for (const pkg of subdirs(join(la, 'Microsoft', 'WinGet', 'Packages')).filter((p) => /ffmpeg/i.test(basename(p))))
      for (const b of subdirs(pkg)) d.push(join(b, 'bin'));
    d.push('C:\\ffmpeg\\bin', join(process.env.ProgramFiles || 'C:\\Program Files', 'ffmpeg', 'bin'),
      join(process.env.ProgramData || 'C:\\ProgramData', 'chocolatey', 'bin'), join(HOME, 'scoop', 'shims'));
  } else d.push('/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/snap/bin', join(HOME, '.local', 'bin'));
  return d;
}
function ffbin(name, quiet = false) {
  const onPath = which(name);
  if (onPath) return onPath;
  for (const d of ffDirs()) { const p = join(d, exe(name)); if (existsSync(p)) return p; }
  if (quiet) return null;
  die(`${name} not found. Install it: ${hint('ffmpeg')}  (then open a NEW terminal), or run setup (it falls back to a private copy)`);
}
function hint(what) {
  const h = {
    ffmpeg: WIN ? 'winget install Gyan.FFmpeg' : MAC ? 'brew install ffmpeg' : `${ROOT ? '' : 'sudo '}apt-get install -y ffmpeg`,
    python: WIN ? 'winget install Python.Python.3.12' : MAC ? 'brew install python@3.12  (or the installer from python.org)' : `${ROOT ? '' : 'sudo '}apt-get install -y python3 python3-venv`,
    node: WIN ? 'winget install OpenJS.NodeJS.LTS' : MAC ? 'brew install node' : `${ROOT ? '' : 'sudo '}apt-get install -y nodejs npm`,
    blender: WIN ? 'winget install BlenderFoundation.Blender   (or blender.org/download, 5.2 LTS)'
      : MAC ? 'download Blender 5.2 LTS from https://www.blender.org/download/lts/ and drag it into Applications'
        : 'download Blender 5.2 LTS from https://www.blender.org/download/lts/ (or: sudo snap install blender --classic)',
    clang: 'xcode-select --install   (Apple Command Line Tools: clang++ and the Metal framework)',
  };
  return h[what];
}
const venvPython = () => join(VENV, WIN ? 'Scripts' : 'bin', exe('python'));
function python(quiet = false) {
  if (process.env.MC_PY && existsSync(process.env.MC_PY)) return process.env.MC_PY;
  if (existsSync(venvPython())) return venvPython();
  if (quiet) return null;
  die(`No Minecraft Animation Python yet: run  node "${join(HERE, 'mc.mjs')}" setup`);
}
function basePython() {
  const cands = WIN
    ? [['py', '-3.12'], ['py', '-3.11'], ['py', '-3.13'], ['py', '-3.10'], ['py', '-3'], ['python'], ['python3']]
    : [['python3.12'], ['python3.11'], ['python3.13'], ['python3.10'], ['python3'], ['/usr/bin/python3'], ['python'], ['python3.9']];
  if (WIN) { const la = process.env.LOCALAPPDATA || join(HOME, 'AppData', 'Local'); for (const v of ['312', '311', '313', '310']) for (const b of [join(la, 'Programs', 'Python'), process.env.ProgramFiles || 'C:\\Program Files']) cands.push([join(b, `Python${v}`, 'python.exe')]); }
  else for (const b of ['/opt/homebrew/bin', '/usr/local/bin', join(HOME, '.local', 'bin')]) for (const v of ['3.12', '3.11', '3.13', '3.10']) cands.push([`${b}/python${v}`]);
  for (const c of cands) {
    const r = spawnSync(c[0], [...c.slice(1), '-c', 'import sys, venv; print(sys.version_info[0], sys.version_info[1])'], { encoding: 'utf8' });
    if (r.error || r.status !== 0) continue;
    const [maj, min] = (r.stdout || '').trim().split(' ').map(Number);
    if (maj === 3 && min >= 9 && min <= 14) return c;
  }
  return null;
}
// npm without npm.cmd / npx.cmd (Windows can't spawn .cmd files without a shell): run npm-cli.js with this node
function npmCli() {
  const cands = [join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    join(dirname(process.execPath), '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    '/opt/homebrew/lib/node_modules/npm/bin/npm-cli.js', '/usr/local/lib/node_modules/npm/bin/npm-cli.js', '/usr/lib/node_modules/npm/bin/npm-cli.js',
    '/usr/share/nodejs/npm/bin/npm-cli.js'];
  for (const c of cands) if (existsSync(c)) return c;
  const n = which('npm'); if (n) { try { const r = realpathSync(n); const p = join(dirname(r), '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'); if (existsSync(p)) return p; if (r.endsWith('npm-cli.js')) return r; } catch { /* */ } }
  return null;
}
const THREE_DIR = join(DATA, 'three');
const threeReady = () => [...Object.keys(THREE_DEPS), '@puppeteer/browsers'].every((d) => existsSync(join(THREE_DIR, 'node_modules', ...d.split('/'), 'package.json')));
function findFile(dir, test, depth = 6) {
  if (depth < 0) return null;
  let names; try { names = readdirSync(dir); } catch { return null; }
  for (const n of names) { const p = join(dir, n); try { const s = statSync(p); if (s.isFile() && test(n, p)) return p; } catch { /* */ } }
  for (const n of names) { const p = join(dir, n); try { if (statSync(p).isDirectory()) { const f = findFile(p, test, depth - 1); if (f) return f; } } catch { /* */ } }
  return null;
}
function findChrome() {
  if (process.env.MC_CHROME && existsSync(process.env.MC_CHROME)) return { path: process.env.MC_CHROME, shell: /headless-shell/i.test(process.env.MC_CHROME) };
  const own = findFile(join(DATA, 'chrome'), (n) => n === exe('chrome-headless-shell'));
  if (own) return { path: own, shell: true };
  // fallback: an installed Chrome or Edge, started in its new headless mode (never touches the user's profile)
  const c = WIN
    ? [join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(process.env.LOCALAPPDATA || join(HOME, 'AppData', 'Local'), 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe')]
    : MAC ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', join(HOME, 'Applications', 'Google Chrome.app', 'Contents', 'MacOS', 'Google Chrome'),
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium']
      : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge'];
  for (const p of c) if (existsSync(p)) return { path: p, shell: false };
  return null;
}
function findBlender() {
  const c = [process.env.MC_BLENDER, '/Applications/Blender.app/Contents/MacOS/Blender', join(HOME, 'Applications', 'Blender.app', 'Contents', 'MacOS', 'Blender'),
    which('blender'), '/snap/bin/blender'];
  if (WIN) for (const pf of [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean)) {
    const root = join(pf, 'Blender Foundation');
    if (existsSync(root)) for (const d of readdirSync(root).sort().reverse()) c.push(join(root, d, 'blender.exe'));
  }
  if (WIN) { const la = process.env.LOCALAPPDATA || join(HOME, 'AppData', 'Local'); const st = join(la, 'Microsoft', 'WindowsApps', 'blender.exe'); c.push(st); }
  for (const p of c) if (p && existsSync(p)) return p;
  return null;
}
function blenderVersion(bl) {
  const r = spawnSync(bl, ['-b', '--factory-startup', '--version'], { encoding: 'utf8', timeout: 120e3 });
  const m = (r.stdout || '').match(/Blender (\d+)\.(\d+)/); return m ? [Number(m[1]), Number(m[2])] : null;
}
function clang() { if (!MAC) return null; return which('clang++') || (existsSync('/usr/bin/clang++') ? '/usr/bin/clang++' : null); }
function clangWorks(cx) { if (!cx) return false; const r = spawnSync(cx, ['--version'], { encoding: 'utf8', timeout: 60e3 }); return r.status === 0 && /clang/i.test(r.stdout || ''); }

// ------------------------------------------------------------------ running things
function toolEnv(extra = {}) {
  const env = { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8', MC_SKILL: SKILL, MC_HOME: DATA, MC_NODE: process.execPath, ...extra };
  const ffm = ffbin('ffmpeg', true), ffp = ffbin('ffprobe', true);
  if (ffm) env.MC_FFMPEG = ffm; if (ffp) env.MC_FFPROBE = ffp;
  const dirs = [ffm, ffp].filter(Boolean).map((p) => dirname(p)).filter((d, i, a) => a.indexOf(d) === i);
  const keys = Object.keys(env).filter((k) => k.toUpperCase() === 'PATH');
  const key = keys[0] || 'PATH'; const old = keys.length ? env[key] : '';
  for (const k of keys) delete env[k];
  env[key] = [...dirs, old].filter(Boolean).join(delimiter);
  return env;
}
function killTree(pid) {
  if (!pid) return;
  if (WIN) spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
  else { try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ } }
}
function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: opts.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit', shell: false, encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
  if (r.error && r.error.code === 'ETIMEDOUT') { killTree(r.pid); if (!opts.allowFail) die(`${basename(cmd)} took too long and was stopped`); return r; }
  if (r.error) { if (opts.allowFail) return r; die(`could not start ${cmd}: ${r.error.message}`); }
  if (r.status !== 0 && !opts.allowFail) {
    console.error(`${basename(cmd)} failed (exit ${r.status})`); if (opts.capture) console.error((r.stderr || '') + (r.stdout || ''));
    process.exit(r.status || 1);
  }
  return r;
}
function py(script, args, opts = {}) { return run(python(), ['-X', 'utf8', '-I', join(HERE, script), ...args], { env: toolEnv(), ...opts }); }
function opt(name, def) { const i = process.argv.indexOf(`--${name}`); return i > 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def; }
const flag = (name) => process.argv.includes(`--${name}`);
function positional() {
  const a = process.argv.slice(3), out = [];
  const valued = new Set(['--app', '--engine', '--example', '--story', '--width', '--samples', '--frames', '--boxes']);
  for (let i = 0; i < a.length; i++) { if (a[i] === '--') break; if (valued.has(a[i])) { i++; continue; } if (a[i].startsWith('--')) continue; out.push(a[i]); }
  return out;
}
const readJSON = (f) => JSON.parse(readFileSync(f, 'utf8'));
const writeJSON = (f, o) => writeFileSync(f, JSON.stringify(o, null, 1) + '\n', 'utf8');
function project(p, what) {
  if (!p) die(`${what} needs a project folder: node mc.mjs ${what} <project> ...`);
  const P = resolve(p); if (!existsSync(join(P, 'project.json'))) die(`${P} is not a Minecraft Animation project (no project.json): make one with  node mc.mjs new ${p}`);
  return [P, readJSON(join(P, 'project.json'))];
}

// ------------------------------------------------------------------ setup / doctor
function check() {
  const rows = []; const nodeMajor = parseInt(process.versions.node.split('.')[0], 10);
  rows.push(['node 18+', nodeMajor >= 18, `node ${process.version}`, hint('node'), 'core']);
  const fm = ffbin('ffmpeg', true);
  rows.push(['ffmpeg', !!fm, fm || '', `${hint('ffmpeg')}  (or run setup: it falls back to a private ffmpeg)`, 'core']);
  const p = python(true); let ok = false, msg = 'not made yet (setup makes it)';
  if (p) { const r = spawnSync(p, ['-X', 'utf8', '-c', 'import numpy, PIL; print("ok")'], { encoding: 'utf8' }); ok = (r.stdout || '').trim().endsWith('ok'); msg = ok ? p : `${p}: packages missing (run setup)`; }
  rows.push(['python + numpy + Pillow', ok, msg, 'node mc.mjs setup', 'core']);
  rows.push(['three.js engine: node packages', threeReady(), threeReady() ? join(THREE_DIR, 'node_modules') : '', 'node mc.mjs setup  (needs the internet once, about 40 MB)', 'three']);
  const ch = findChrome();
  rows.push(['three.js engine: headless Chrome', !!ch, ch ? ch.path + (ch.shell ? '' : '  (your installed browser, new headless mode)') : '', 'node mc.mjs setup  (downloads chrome-headless-shell, about 100 MB)', 'three']);
  if (MAC) { const cx = clang(); const good = clangWorks(cx); rows.push(['C++ engine (Metal): clang++', good, good ? cx : '', hint('clang'), 'cpp']); }
  else rows.push(['C++ engine', true, 'macOS only (it draws with Apple Metal): use three or blender here', '', 'cpp-skip']);
  const bl = findBlender(); let bv = null; if (bl) bv = blenderVersion(bl);
  const bOk = !!bl && !!bv && bv[0] >= 4;
  rows.push(['Blender engine: Blender 4.2+ (5.2 LTS best)', bOk, bl ? `${bl}${bv ? ' (' + bv.join('.') + ')' : ' (does not start)'}` : 'not installed (optional: only for --engine blender)', hint('blender'), 'blender']);
  rows.push(['skill files', existsSync(join(SKILL, 'kit', 'skins', 'faces.json')) && existsSync(join(SKILL, 'reference', 'three', 'film.js')), SKILL, 'the skill folder is incomplete: install it again', 'core']);
  return rows;
}
function printRows(rows) {
  for (const [n, ok, info, fix, kind] of rows) {
    const optional = kind === 'blender' || kind === 'cpp-skip';
    console.log(`  ${ok ? 'OK     ' : optional ? 'OPTION ' : 'MISSING'} ${n}${info ? '  ' + info : ''}${ok || !fix ? '' : `\n          ${optional ? 'to use it' : 'fix'}: ${fix}`}`);
  }
  return rows.filter((r) => !['blender', 'cpp-skip'].includes(r[4])).every((r) => r[1]);
}
function setup() {
  const t0 = Date.now();
  say(`Minecraft Animation setup (${platform()}, tools in ${DATA})`); mkdirSync(DATA, { recursive: true });
  // 1. private Python with numpy + Pillow (sound, skins, checks)
  const pr = check().find((r) => r[0].startsWith('python'));
  if (!pr[1]) {
    if (!existsSync(venvPython())) {
      const base = basePython();
      if (!base) { printRows(check()); die(`  MISSING python 3.9-3.14\n          fix: ${hint('python')}`); }
      say(`  making a private Python in ${VENV} (from ${base.join(' ')})`); run(base[0], [...base.slice(1), '-m', 'venv', VENV]);
    }
    say(`  installing ${PY_PACKAGES.join(', ')}`);
    run(venvPython(), ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', '--upgrade', 'pip'], { timeout: 1800e3, allowFail: true });
    run(venvPython(), ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', ...PY_PACKAGES], { timeout: 1800e3 });
  }
  // 2. ffmpeg: the system one, else a private copy
  if (!ffbin('ffmpeg', true)) {
    say(`  no ffmpeg on this computer (best: ${hint('ffmpeg')}); installing a private copy (imageio-ffmpeg, about 30 MB)`);
    run(venvPython(), ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', 'imageio-ffmpeg'], { timeout: 1800e3 });
    const r = run(venvPython(), ['-X', 'utf8', '-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { capture: true });
    const src = r.stdout.trim().split('\n').pop(); mkdirSync(join(DATA, 'bin'), { recursive: true });
    const dst = join(DATA, 'bin', exe('ffmpeg')); cpSync(src, dst); if (!WIN) spawnSync('chmod', ['+x', dst]);
  }
  // 3. three.js engine: node packages in ~/.minecraft-animation/three, and a headless Chrome of its own
  if (!threeReady()) {
    const npm = npmCli(); if (!npm) die(`  npm not found next to node (${process.execPath}). Reinstall Node with npm: ${hint('node')}`);
    mkdirSync(THREE_DIR, { recursive: true });
    if (!existsSync(join(THREE_DIR, 'package.json'))) writeJSON(join(THREE_DIR, 'package.json'), { name: 'minecraft-animation-three', private: true, type: 'module' });
    say(`  installing ${Object.entries(THREE_DEPS).map(([k, v]) => k + '@' + v).join(', ')} (about 40 MB)`);
    run(process.execPath, [npm, 'install', '--no-audit', '--no-fund', '--loglevel', 'error', '--prefix', THREE_DIR, ...Object.entries(THREE_DEPS).map(([k, v]) => `${k}@${v}`)],
      { cwd: THREE_DIR, timeout: 1800e3, env: { ...process.env, PUPPETEER_SKIP_DOWNLOAD: '1' } });
  }
  if (!findFile(join(DATA, 'chrome'), (n) => n === exe('chrome-headless-shell')) && !process.env.MC_CHROME) {
    const pj = join(THREE_DIR, 'node_modules', '@puppeteer', 'browsers', 'package.json');
    const bin = readJSON(pj).bin; const cli = join(dirname(pj), typeof bin === 'string' ? bin : Object.values(bin)[0]);
    say('  downloading chrome-headless-shell for rendering (about 100 MB, once; your own Chrome is never touched)');
    const r = run(process.execPath, [cli, 'install', 'chrome-headless-shell@stable', '--path', join(DATA, 'chrome')], { timeout: 1800e3, allowFail: true });
    if (r.status !== 0) say('  could not download chrome-headless-shell: the installed Chrome or Edge will be used instead (if there is one)');
  }
  const ok = printRows(check());
  say(ok ? `All set  (${Math.round((Date.now() - t0) / 1000)} s)` : 'Fix the MISSING lines, then run setup again.'); process.exit(ok ? 0 : 1);
}

// ------------------------------------------------------------------ projects
function engineDefault() { return 'three'; }   // three.js runs everywhere; cpp (Mac) and blender are chosen on purpose
function copyKit(P, renames = {}) {
  const A = join(P, 'assets'); mkdirSync(A, { recursive: true });
  for (const d of ['blocks', 'items', 'concepts', 'views', 'worlds']) cpSync(join(SKILL, 'kit', d), join(A, d), { recursive: true });
  mkdirSync(join(A, 'skins'), { recursive: true });
  const faces = readJSON(join(SKILL, 'kit', 'skins', 'faces.json')), outFaces = {};
  for (const f of readdirSync(join(SKILL, 'kit', 'skins')).filter((n) => n.endsWith('.png'))) {
    const id = f.slice(0, -4);   // an example's code knows its cast by role (hero, mentor...): those get a second copy under that name
    for (const to of [id, renames[id]].filter(Boolean)) { cpSync(join(SKILL, 'kit', 'skins', f), join(A, 'skins', to + '.png')); if (faces[id]) outFaces[to] = faces[id]; }
  }
  writeJSON(join(A, 'skins', 'faces.json'), outFaces);
}
function newProject() {
  const pos = positional(); if (!pos[0]) die('usage: node mc.mjs new <project> [--engine three|cpp|blender] [--example portrait|bridge|straight-down|last-harvest] [--story file.json]');
  const P = resolve(pos[0]); const example = opt('example'); const story = opt('story');
  if (example && !EXAMPLES[example]) die(`unknown example "${example}": ${Object.keys(EXAMPLES).join(', ')}`);
  let engine = opt('engine') || (example ? EXAMPLES[example].engines[0] : engineDefault());
  if (!['three', 'cpp', 'blender'].includes(engine)) die('--engine is three, cpp or blender');
  if (engine === 'cpp' && !MAC) die('the C++ engine draws with Apple Metal and only runs on a Mac: use --engine three (or blender) here');
  if (example && !EXAMPLES[example].engines.includes(engine)) die(`the ${example} example exists in: ${EXAMPLES[example].engines.join(', ')}`);
  if (existsSync(P) && readdirSync(P).length && !flag('force')) die(`${P} already exists and is not empty (add --force to fill it anyway)`);
  mkdirSync(join(P, 'out'), { recursive: true }); mkdirSync(join(P, 'checks'), { recursive: true });
  copyKit(P, example ? EXAMPLES[example].skins : {});
  const storyFile = join(P, 'story.json');
  if (example) cpSync(join(SKILL, 'examples', `${example}.story.json`), storyFile);
  else if (story) cpSync(resolve(story), storyFile);
  else if (!existsSync(storyFile)) cpSync(join(SKILL, 'examples', 'template.story.json'), storyFile);
  if (example) {
    const ref = join(SKILL, 'reference', engine);
    for (const f of readdirSync(ref)) if (!['NOTES.md'].includes(f)) cpSync(join(ref, f), join(P, f), { recursive: true });
    cpSync(join(ref, 'NOTES.md'), join(P, 'REFERENCE_NOTES.md'));
  }
  if (example === 'bridge') cpSync(join(SKILL,'examples','bridge'),join(P,'assets','voice'),{recursive:true});
  writeJSON(join(P, 'project.json'), { engine, example: example || null, fps: FPS, length: Number(readJSON(storyFile).length || LENGTH), width: 1920, height: 1080, made_with: `${NAME} skill`, created: new Date().toISOString() });
  say(`${P}\n  engine: ${engine}${example ? `, example: ${example} (its real code is in the folder: it renders as is)` : ''}`);
  if (!example) say(`  next: write story.json (see ${join(SKILL, 'reference', 'STORY.md')}), then  node mc.mjs brief "${P}"  and  node mc.mjs sound "${P}"`);
  else say(`  next: node mc.mjs sound "${P}"   then   node mc.mjs stills "${P}" ${example === "portrait" ? "0,1,2.6,3.2,4.45" : "1,8,15"} --width 640`);
}
function brief() { const [P] = project(positional()[0], 'brief'); py('brief.py', [P, SKILL]); }
function sound() {
  const [P] = project(positional()[0], 'sound');
  if (!existsSync(join(P, 'story.json'))) die(`no story.json in ${P}`);
  py('sound.py', [P]);
}

// ------------------------------------------------------------------ rendering: one contract per engine
//   three:   index.html?w=W&samples=S exposes window.frame(n) -> base64 JPEG (or window.failed = error text)
//   cpp:     ./film W SAMPLES all|N [N ...] writes raw RGBA frames (W x W*9/16) to stdout; build.cmd in project.json (default: the reference's)
//   blender: render.py renders frames/####.jpg (1-based) for "-- <first> <last> [width]"; film.py/bake.py build the .blend
function filmFrames(P) {   // the film's length comes from story.json (30 s unless the story says otherwise)
  for (const f of ['story.json', 'project.json']) { try { const L = Number(readJSON(join(P, f)).length); if (L > 0) return Math.round(L * FPS); } catch { /* */ } }
  return FRAMES;
}
const parseFrames = (s, total = FRAMES) => String(s).split(',').filter(Boolean).flatMap((x) => {
  x = x.trim(); if (/^f?\d+-f?\d+$/.test(x)) { const [a, b] = x.replace(/f/g, '').split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }
  return [x.startsWith('f') ? Number(x.slice(1)) : Math.round(Number(x) * FPS)];
}).filter((n) => Number.isFinite(n) && n >= 0 && n < total);
function ffEncode(P, out, inputArgs, audio = true, frames = FRAMES) {
  const ff = ffbin('ffmpeg'); const mix = join(P, 'assets', 'audio', 'mix.wav');
  const args = ['-hide_banner', '-loglevel', 'error', '-y', ...inputArgs];
  if (audio && existsSync(mix)) args.push('-i', mix, '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '320k');
  args.push('-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-threads', '4', '-movflags', '+faststart', '-t', String(frames / FPS), out);
  return spawn(ff, args, { stdio: ['pipe', 'inherit', 'inherit'] });
}
function serve(P) {
  const mime = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.wav': 'audio/wav', '.glsl': 'text/plain', '.wasm': 'application/wasm', '.css': 'text/css' };
  const server = createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let base = P, rel = url;
    if (url.startsWith('/node_modules/') && !existsSync(join(P, 'node_modules'))) { base = join(THREE_DIR, 'node_modules'); rel = url.slice('/node_modules'.length); }
    const file = resolve(base, '.' + rel); const type = mime[extname(file).toLowerCase()];
    if (!type || !(file + sep).startsWith(resolve(base) + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }); createReadStream(file).pipe(res);
  });
  server.listen(0, '127.0.0.1'); return server;
}
async function threeFrames(P, frames, width, samples, onFrame) {
  if (!threeReady()) die('the three.js engine is not set up: run  node mc.mjs setup');
  const ch = findChrome(); if (!ch) die('no headless Chrome: run  node mc.mjs setup  (or install Google Chrome / Microsoft Edge)');
  const req = createRequire(join(THREE_DIR, 'package.json'));
  const puppeteer = (await import(pathToFileURL(req.resolve('puppeteer-core')).href)).default;
  const server = serve(P); await once(server, 'listening');
  // Mac: Metal; Windows: Direct3D 11; Linux: Chrome picks (MC_ANGLE=vulkan|gl to force). No GPU at all (a cloud box):
  // --enable-unsafe-swiftshader lets WebGL fall back to the CPU (slow, but it renders).
  const angle = process.env.MC_ANGLE || (MAC ? 'metal' : WIN ? 'd3d11' : '');
  const args = [...(angle ? [`--use-angle=${angle}`] : []), '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-background-networking',
    '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-extensions', '--no-first-run', '--mute-audio'];
  if (!WIN && !MAC && ROOT) args.push('--no-sandbox');
  if (process.env.MC_CHROME_ARGS) args.push(...process.env.MC_CHROME_ARGS.split(' ').filter(Boolean));
  let browser;
  const profile = join(DATA, 'chrome-profile'); mkdirSync(profile, { recursive: true });
  try {
    browser = await puppeteer.launch({ executablePath: ch.path, headless: ch.shell ? 'shell' : true, args, userDataDir: profile, protocolTimeout: 600e3 });
    const page = await browser.newPage();
    page.on('console', (m) => { const t = m.text(); if (!/^\[\.WebGL|GPU stall/.test(t)) console.log('  page:', t); });
    page.on('pageerror', (e) => console.error('  page error:', e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?w=${width}&samples=${samples}`);
    await page.waitForFunction(() => window.frame || window.failed, { timeout: 180e3 });
    const err = await page.evaluate(() => window.failed); if (err) throw new Error(err);
    for (let i = 0; i < frames.length; i++) {
      const b64 = await page.evaluate((n) => window.frame(n), frames[i]);
      const bytes = Buffer.from(b64, 'base64'); if (bytes.length < 500) throw new Error('empty frame ' + frames[i]);
      await onFrame(frames[i], bytes, i);
    }
  } finally { await browser?.close().catch(() => {}); server.close(); }
}
function cppBuild(P, pj) {
  if (!MAC) die('the C++ engine draws with Apple Metal: macOS only');
  const cx = clang(); if (!clangWorks(cx)) die(`clang++ not found: ${hint('clang')}`);
  const cmd = pj.build || [cx, '-std=c++20', '-O3', '-ffast-math', '-fwrapv', '-fobjc-arc', '-Wno-c++11-narrowing', '-Wno-deprecated-anon-enum-enum-conversion',
    'main.cpp', 'metal.mm', '-framework', 'Foundation', '-framework', 'Metal', '-framework', 'CoreGraphics', '-framework', 'ImageIO', '-o', 'film'];
  mkdirSync(join(P, 'tmp'), { recursive: true });
  say('  building the C++ film (clang++)'); run(cmd[0], cmd.slice(1), { cwd: P, env: { ...process.env, TMPDIR: join(P, 'tmp') } });
}
async function cppFrames(P, frames, width, samples, all, onFrame) {   // all = the program's own 'all' (its 720 frames)
  const h = Math.round(width * 9 / 16); const size = width * h * 4;
  const child = spawn(join(P, 'film'), [String(width), String(samples), ...(all ? ['all'] : frames.map(String))], { cwd: P, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, TMPDIR: join(P, 'tmp') } });
  let buf = Buffer.alloc(0), k = 0;
  for await (const chunk of child.stdout) {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= size) { const fr = buf.subarray(0, size); buf = buf.subarray(size); await onFrame(all ? k : frames[k], Buffer.from(fr), k); k++; }
  }
  const [code] = child.exitCode !== null ? [child.exitCode] : await once(child, 'close');
  if (code) die(`the film program failed (exit ${code})`);
  if (k !== frames.length) die(`the film program wrote ${k} frames, expected ${frames.length}`);
}
function blenderRun(P, script, args = []) {
  const bl = findBlender(); if (!bl) die(`Blender not found: ${hint('blender')}  (or set MC_BLENDER to its path)`);
  run(bl, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', script, '--', ...args], { cwd: P, env: toolEnv({ MC_PROJECT: P }) });
}
function rgbaToJpg(rgba, width, file) {
  const h = Math.round(width * 9 / 16);
  run(ffbin('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', `${width}x${h}`, '-i', '-', '-frames:v', '1', '-q:v', '2', file], { input: rgba, stdio: ['pipe', 'inherit', 'inherit'] });
}
async function stills() {
  const pos = positional(); const [P, pj] = project(pos[0], 'stills');
  const total = filmFrames(P); const frames = parseFrames(pos[1] || '1,5,10,15,20,25,29', total); if (!frames.length) die(`which frames? e.g. 1.5,8,22 (seconds) or f36,f190 (frame numbers, 0-${total - 1})`);
  const width = Number(opt('width', 640)), samples = Number(opt('samples', 2)); const C = join(P, 'checks'); mkdirSync(C, { recursive: true });
  const name = (n) => join(C, `f${String(n).padStart(3, '0')}.jpg`); const t0 = Date.now();
  if (pj.engine === 'three') await threeFrames(P, frames, width, samples, (n, bytes) => writeFileSync(name(n), bytes));
  else if (pj.engine === 'cpp') { if (!flag('nobuild')) cppBuild(P, pj); await cppFrames(P, frames, width, samples, false, (n, rgba) => rgbaToJpg(rgba, width, name(n))); }
  else {
    const script = existsSync(join(P, 'render.py')) ? join(P, 'render.py') : die('a Blender project renders through its own render.py (see reference/blender/render.py)');
    for (const n of frames) {
      blenderRun(P, script, [String(n + 1), String(n + 1), String(width)]);
      const f = join(P, 'frames', `${String(n + 1).padStart(4, '0')}.jpg`); if (!existsSync(f)) die(`render.py did not write ${f}`);
      cpSync(f, name(n));
    }
  }
  py('check.py', [P, '--sheet', ...frames.map((n) => name(n))]);
  say(`${frames.length} stills in ${C} (${((Date.now() - t0) / 1000).toFixed(1)} s): look at checks/sheet.jpg`);
}
async function render() {
  const pos = positional(); const [P, pj] = project(pos[0], 'render');
  const width = Number(opt('width', 1920)), samples = Number(opt('samples', pj.engine === 'three' ? 14 : 8));
  const total = filmFrames(P); const part = opt('frames'); const frames = part ? parseFrames(part, total) : Array.from({ length: total }, (_, i) => i);
  const out = join(P, 'out', part ? 'part.mp4' : 'final.mp4'); mkdirSync(join(P, 'out'), { recursive: true });
  if (!existsSync(join(P, 'assets', 'audio', 'mix.wav'))) say('  (no assets/audio/mix.wav yet: run  node mc.mjs sound  first; rendering without sound)');
  const t0 = performance.now(); let ff;
  const tick = (i) => { if (i % FPS === 0 || i === frames.length - 1) say(`  frame ${i + 1}/${frames.length}  ${((performance.now() - t0) / 1000).toFixed(1)} s`); };
  if (pj.engine === 'three') {
    ff = ffEncode(P, out, ['-f', 'image2pipe', '-framerate', String(FPS), '-vcodec', 'mjpeg', '-i', 'pipe:0'], !part, frames.length);
    await threeFrames(P, frames, width, samples, async (n, bytes, i) => { if (!ff.stdin.write(bytes)) await once(ff.stdin, 'drain'); tick(i); });
  } else if (pj.engine === 'cpp') {
    cppBuild(P, pj); const h = Math.round(width * 9 / 16);
    ff = ffEncode(P, out, ['-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', `${width}x${h}`, '-framerate', String(FPS), '-i', 'pipe:0'], !part, frames.length);
    await cppFrames(P, frames, width, samples, !part && total === FRAMES, async (n, rgba, i) => { if (!ff.stdin.write(rgba)) await once(ff.stdin, 'drain'); tick(i); });
  } else {
    const a = frames[0] + 1, b = frames[frames.length - 1] + 1;
    blenderRun(P, join(P, 'render.py'), [String(a), String(b), String(width)]);
    ff = ffEncode(P, out, ['-framerate', String(FPS), '-start_number', String(a), '-i', join(P, 'frames', '%04d.jpg')], !part, frames.length); ff.stdin.end();
  }
  ff.stdin.end(); const [code] = ff.exitCode !== null ? [ff.exitCode] : await once(ff, 'close'); if (code) die(`ffmpeg failed (${code})`);
  const secs = ((performance.now() - t0) / 1000).toFixed(1);
  if (!part) writeFileSync(join(P, 'out', 'RENDER_SECONDS.txt'), secs + '\n');
  say(`${out}  (${frames.length} frames, ${secs} s)${part ? '' : '\nnext: node mc.mjs check "' + P + '"'}`);
}

// ------------------------------------------------------------------ selftest
async function selftest() {
  const t0 = Date.now(); const T = join(DATA, 'selftest'); rmSync(T, { recursive: true, force: true }); mkdirSync(T, { recursive: true });
  say(`selftest in ${T}`); const res = []; const tool = process.execPath; const me = fileURLToPath(import.meta.url);
  const sub = (args, label) => { say(`- ${label}`); const r = spawnSync(tool, [me, ...args], { stdio: 'inherit', env: process.env }); return r.status === 0; };
  // sound + three (every computer)
  const P3 = join(T, 'three');
  let ok = sub(['new', P3, '--example', 'straight-down', '--engine', 'three'], 'a three.js project (the real Straight Down code)') && sub(['sound', P3], 'the soundtrack, made in code');
  const mix = join(P3, 'assets', 'audio', 'mix.wav');
  if (ok && (!existsSync(mix) || statSync(mix).size < 5e6)) { ok = false; console.error('  the soundtrack is missing or too short'); }
  res.push(['sound', ok]);
  let ok3 = ok && sub(['stills', P3, '1,9,23', '--width', '480', '--samples', '1'], 'three.js: 3 stills (headless Chrome + GPU)');
  if (ok3) ok3 = sub(['render', P3, '--frames', '0-23', '--width', '480', '--samples', '1'], 'three.js: 1 s of film through ffmpeg') && existsSync(join(P3, 'out', 'part.mp4'));
  if (ok3) ok3 = sub(['check', P3, '--part'], 'checking the frames are not empty');
  res.push(['three.js engine', ok3]);
  if (MAC && clangWorks(clang())) {
    const Pc = join(T, 'cpp'); let okc = sub(['new', Pc, '--example', 'straight-down', '--engine', 'cpp'], 'a C++ project (the real Straight Down code)');
    if (okc) okc = sub(['stills', Pc, '9,23', '--width', '480', '--samples', '1'], 'C++: build + 2 stills (Metal)');
    res.push(['C++ engine', okc]);
  } else res.push(['C++ engine', null, MAC ? 'no clang++ (xcode-select --install)' : 'macOS only']);
  const bl = findBlender();
  if (bl) { mkdirSync(join(T, 'blender'), { recursive: true }); const okb = sub(['blender-smoke', join(T, 'blender')], `Blender: one voxel frame (${bl})`); res.push(['Blender engine', okb]); }
  else res.push(['Blender engine', null, 'Blender not installed (optional)']);
  say('');
  for (const [n, s, why] of res) say(`  ${s === true ? 'OK     ' : s === false ? 'FAILED ' : 'skipped'} ${n}${why ? '  (' + why + ')' : ''}`);
  const good = res[0][1] === true && res.some((r, i) => i > 0 && r[1] === true) && !res.some((r) => r[1] === false);
  if (!good) die(`SELFTEST FAILED  (see the lines above; folder ${T})`);
  say(`SELFTEST OK  (${Math.round((Date.now() - t0) / 1000)} s; stills in ${join(P3, 'checks')})`);
}
function blenderSmoke() {
  const D = resolve(positional()[0]); mkdirSync(D, { recursive: true });
  const script = join(HERE, 'blender_smoke.py'); const bl = findBlender(); if (!bl) die('no Blender');
  run(bl, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', script, '--', D, join(SKILL, 'kit')], { env: toolEnv() });
  const f = join(D, 'smoke.jpg'); if (!existsSync(f) || statSync(f).size < 3000) die('Blender did not render the test frame');
  say(`  ${f}`);
}

// ------------------------------------------------------------------ install into an agent's personal skills folder
const APPS = {
  claude: ['.claude', 'skills'], codex: ['.agents', 'skills'], antigravity: ['.agents', 'skills'], agents: ['.agents', 'skills'],
  gemini: ['.gemini', 'skills'], opencode: ['.config', 'opencode', 'skills'], cursor: ['.cursor', 'skills'],
};
function install() {
  const app = (opt('app') || '').toLowerCase();
  if (!APPS[app]) {
    say(`usage: node mc.mjs install --app <app>   (copies this skill folder into that app's personal skills folder)`);
    for (const [k, v] of Object.entries(APPS)) say(`  ${k.padEnd(12)} ${join(HOME, ...v, NAME)}`);
    say('  (codex, antigravity and agents share ~/.agents/skills, which Codex, Antigravity, Gemini CLI, OpenCode and Cursor all read)');
    process.exit(1);
  }
  const target = join(HOME, ...APPS[app], NAME);
  const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };
  if (existsSync(target) && real(target) === real(SKILL)) { say(`${target}\nInstalled (already running from there)`); return; }
  const d = new Date(), z = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`;
  if (existsSync(target)) {   // an old copy goes OUT of every skills folder (a copy left inside one loads as a second skill)
    const bdir = join(HOME, 'skill-backups'); mkdirSync(bdir, { recursive: true });
    let b = join(bdir, `${NAME}-${stamp}`); for (let k = 2; existsSync(b); k++) b = join(bdir, `${NAME}-${stamp}-${k}`);
    try { renameSync(target, b); } catch { cpSync(target, b, { recursive: true }); rmSync(target, { recursive: true, force: true }); }
    say(`old copy moved to ${b}`);
  }
  mkdirSync(dirname(target), { recursive: true });
  cpSync(SKILL, target, { recursive: true, filter: (s) => !/(__pycache__|\.DS_Store|\.pyc$)/.test(s) });
  if (!existsSync(join(target, 'SKILL.md'))) die('copy failed: no SKILL.md in ' + target);
  say(`${target}\nInstalled. Next: node "${join(target, 'scripts', 'mc.mjs')}" setup   then   selftest. Start a new ${app} session so the skill loads.`);
}

// ------------------------------------------------------------------ main
const cmd = process.argv[2];
try {
  if (cmd === 'install') install();
  else if (cmd === 'setup') setup();
  else if (cmd === 'doctor') { const ok = printRows(check()); say(ok ? `All set (default engine here: ${engineDefault()})` : 'Run  node mc.mjs setup'); }
  else if (cmd === 'selftest') await selftest();
  else if (cmd === 'new') newProject();
  else if (cmd === 'brief') brief();
  else if (cmd === 'sound') sound();
  else if (cmd === 'stills') await stills();
  else if (cmd === 'render') await render();
  else if (cmd === 'check') { const [P] = project(positional()[0], 'check'); py('check.py', [P, ...(flag('part') ? ['--part'] : [])]); }
  else if (cmd === 'skin') { const p = positional(); if (p.length < 3) die('usage: node mc.mjs skin <flat-views.png> <name> <project|folder> [--boxes boxes.json]'); py('skin.py', [resolve(p[0]), p[1], resolve(p[2]), ...(opt('boxes') ? ['--boxes', resolve(opt('boxes'))] : [])]); }
  else if (cmd === 'blender') { const p = positional(); const [P] = project(p[0], 'blender'); const i = process.argv.indexOf('--'); blenderRun(P, resolve(P, p[1]), i > 0 ? process.argv.slice(i + 1) : []); }
  else if (cmd === 'blender-smoke') blenderSmoke();
  else say(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 17).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
} catch (e) { die(`${cmd}: ${e && e.message ? e.message : e}`); }
