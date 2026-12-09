'use strict';
// hyper-devdeck play strip: a thin bar under the terminals with two scenes.
//   chase:  a pixel cat chases a rat back and forth (sometimes into a mouse hole).
//   spider: a spider drops on its thread to snatch marching ants.
//   snake: a snake that plays itself. Click it to steer with the arrow keys or
//          WASD; Esc, any other key, a click elsewhere or leaving the window
//          hands the keyboard back to the terminal.
//
// Wired up from index.js through exports.decorateHyper. Options (config.devdeck):
//   play: 'chase' | 'spider' | 'snake' | false   (default 'chase'; false hides the strip)
//   playHeight: px                    (default 46)
//
// The scene logic is plain functions on plain objects (no DOM), so it can be
// tested in Node; see exports._internal.

const PX = 3;            // CSS px per sprite pixel
const CELL = 2;          // snake cell size in sprite pixels
const FPS = 12;
const SNAKE_EVERY = 1;   // snake moves every N frames (autopilot)
const MANUAL_EVERY = 2;  // ...and a bit slower when you steer
const STORE_KEY = 'devdeck.play';
const SCENES = ['chase', 'spider', 'snake'];

const COLORS = {
  k: '#f78c6c', // cat (Bunker orange)
  d: '#c96a4f', // cat shade
  E: '#fff3d6', // cat eye
  p: '#ff79c6', // pink: nose, rat ears/tail
  r: '#a9b1cd', // rat
  e: '#21222c', // rat eye
  h: '#05080b', // mouse hole
  w: '#f8f8f2', // ! and ?
  o: '#2a3a4c', // mouse hole rim
  a: '#e96379', // ant
  s: '#b5abdb', // spider
};

// Sprites face right; '.' is transparent.
const SPRITES = {
  catRunA: [
    '................',
    '.............k.k',
    'k...........kkkk',
    '.k..........kEkk',
    '..kkkkkkkkkkkkkp',
    '..kdkkdkkdkkkk..',
    '..kkkkkkkkkkk...',
    '.kk.........kk..',
    'k.............k.',
  ],
  catRunB: [
    '................',
    '.............k.k',
    '............kkkk',
    'k...........kEkk',
    '.kkkkkkkkkkkkkkp',
    '..kdkkdkkdkkkk..',
    '...kkkkkkkkkk...',
    '....kk...kk.....',
    '....k.....k.....',
  ],
  catSitA: [
    '......k.k.',
    '......kkkk',
    '......kEkE',
    '......kkkp',
    '.....kkkk.',
    '....kdkkk.',
    '....kkdkk.',
    'k...kkkkk.',
    '.kkkkkkkk.',
    '....kk.kk.',
  ],
  catSitB: [
    '......k.k.',
    '......kkkk',
    '......kEkE',
    '......kkkp',
    '.....kkkk.',
    '....kdkkk.',
    'k...kkdkk.',
    'k...kkkkk.',
    '.kkkkkkkk.',
    '....kk.kk.',
  ],
  ratA: [
    '......p...',
    '...rrrrr..',
    '.prrrrrer.',
    'p..rrrrrrp',
    '...r...r..',
  ],
  ratB: [
    '......p...',
    '...rrrrr..',
    'pprrrrrer.',
    '...rrrrrrp',
    '....r.r...',
  ],
  hole: [
    '.oooo.',
    'ohhhho',
    'ohhhho',
    'ohhhho',
  ],
  bang: ['w', 'w', 'w', '.', 'w'],
  antA: [
    '.a.aa',
    'aaaaa',
    'a.a.a',
  ],
  antB: [
    '.a.aa',
    'aaaaa',
    '.a.a.',
  ],
  spiderA: [
    's.sss.s',
    '.sEsEs.',
    's.sss.s',
    '.s...s.',
  ],
  spiderB: [
    '..sss..',
    'ssEsEss',
    '..sss..',
    's.s.s.s',
  ],
  what: ['ww.', '..w', '.w.', '...', '.w.'],
};

function spriteWidth(name) { return SPRITES[name][0].length; }

// ── Chase ───────────────────────────────────────────────────────────────────
// The cat chases the rat across the strip, both run off the edge, and they come
// back the other way. Every third lap the rat dives into a mouse hole instead:
// the cat sits and wonders (?), then gives up and wanders off.

function newChase(width, rand = Math.random) {
  const s = { w: width, t: 0, dir: 1, lap: 0, phase: 'run', timer: 0, jump: 0, ratBoost: 0, rand };
  startLap(s);
  return s;
}

function holeLap(s) { return s.lap % 3 === 2; }
function holeX(s) { return s.dir > 0 ? s.w - 7 : 1; }

function startLap(s) {
  s.phase = 'run';
  s.jump = 0;
  s.ratBoost = 0;
  if (s.dir > 0) { s.rat = -10; s.cat = -40; } else { s.rat = s.w; s.cat = s.w + 30; }
}

function offscreen(s, x, width) { return s.dir > 0 ? x > s.w + 2 : x + width < -2; }

function stepChase(s) {
  s.t += 1;
  const ratW = spriteWidth('ratA');
  const catW = spriteWidth('catRunA');
  if (s.phase === 'run') {
    const ratSpeed = s.ratBoost > 0 ? 2.2 : 1.4;
    s.ratBoost = Math.max(0, s.ratBoost - 1);
    s.rat += s.dir * ratSpeed;
    s.cat += s.dir * (1.2 + 0.5 * Math.sin(s.t / 7));
    const gap = (s.rat - s.cat) * s.dir;
    if (s.jump === 0 && gap < 16 && s.rand() < 0.25) { s.jump = 8; s.ratBoost = 6; }
    if (s.jump > 0) { s.jump -= 1; s.cat += s.dir * 0.8; }
    if ((s.rat - s.cat) * s.dir < catW - 2) s.cat = s.rat - s.dir * (catW - 2); // never overtake
    if (holeLap(s)) {
      const inHole = s.dir > 0 ? s.rat + ratW >= holeX(s) + 5 : s.rat <= holeX(s) + 1;
      if (inHole) { s.phase = 'wait'; s.timer = 0; s.jump = 0; }
    } else if (offscreen(s, s.cat, catW)) {
      s.phase = 'gap'; s.timer = 10;
    }
  } else if (s.phase === 'wait') {
    // run up to the hole, then sit for a while
    const stop = s.dir > 0 ? holeX(s) - 12 : holeX(s) + 7;
    if ((stop - s.cat) * s.dir > 0.5) s.cat += s.dir * Math.min(1.4, Math.abs(stop - s.cat));
    else if (++s.timer > 28) s.phase = 'leave';
  } else if (s.phase === 'leave') {
    s.cat += s.dir * 0.9;
    if (offscreen(s, s.cat, catW)) { s.phase = 'gap'; s.timer = 10; }
  } else if (s.phase === 'gap') {
    if (--s.timer <= 0) { s.dir = -s.dir; s.lap += 1; startLap(s); }
  }
  return s;
}

// What to draw for a chase frame: [{sprite, x, y, flip}] in sprite pixels.
function chaseSprites(s, height) {
  const ground = height - 1;
  const out = [];
  const flip = s.dir < 0;
  const leg = Math.floor(s.t / 2) % 2 === 0;
  if (holeLap(s) && s.phase !== 'gap') out.push({ sprite: 'hole', x: holeX(s), y: ground - 4 });
  if (s.phase === 'run') {
    out.push({ sprite: leg ? 'ratA' : 'ratB', x: Math.round(s.rat), y: ground - 5, flip });
  }
  const sitting = s.phase === 'wait' && s.timer > 0;
  if (sitting) {
    const cx = Math.round(s.cat);
    out.push({ sprite: Math.floor(s.t / 4) % 2 === 0 ? 'catSitA' : 'catSitB', x: cx, y: ground - 10, flip });
    out.push({ sprite: 'what', x: flip ? cx - 4 : cx + 11, y: Math.max(0, ground - 12) });
  } else if (s.phase !== 'gap') {
    const lift = s.jump > 0 ? Math.round(Math.sin((s.jump / 8) * Math.PI) * 2) : 0;
    out.push({ sprite: leg || s.jump ? 'catRunA' : 'catRunB', x: Math.round(s.cat), y: ground - 9 - lift, flip });
  }
  return out;
}

// ── Spider ──────────────────────────────────────────────────────────────────
// Ants march along the ground; a spider walks along a web line at the top,
// drops on its thread onto an ant, and hauls it up.

const ANT_SPEED = 0.6;

function newSpider(width, rand = Math.random) {
  const ants = [];
  for (let x = 4; x < width; x += 14 + Math.floor(rand() * 10)) ants.push(x);
  return { w: width, t: 0, rand, ants, x: Math.floor(width / 2), target: Math.floor(width / 2), y: 0, phase: 'walk', timer: 0, caught: false, spawn: 0 };
}

const SPIDER_TOP = 1;
function spiderLand(height) { return height - 1 - 3 - 4; } // spider sits right on an ant

function stepSpider(s, height) {
  s.t += 1;
  const antW = spriteWidth('antA');
  s.ants = s.ants.map((x) => x + ANT_SPEED).filter((x) => x < s.w + 2);
  if (--s.spawn <= 0 && (!s.ants.length || Math.min(...s.ants) > 12)) {
    s.ants.push(-antW);
    s.spawn = 18 + Math.floor(s.rand() * 30);
  }
  const land = spiderLand(height);
  const under = () => s.ants.findIndex((x) => Math.abs(x + antW / 2 - (s.x + 3.5)) < 2.5);
  if (s.phase === 'walk') {
    if (Math.abs(s.target - s.x) <= 0.5) { s.x = s.target; s.phase = 'hang'; s.timer = 0; } else s.x += Math.sign(s.target - s.x) * 0.7;
  } else if (s.phase === 'hang') {
    // drop when an ant will be underneath by the time the spider lands
    const frames = (land - SPIDER_TOP) / 0.5;
    const lead = s.ants.some((x) => { const d = s.x + 3.5 - (x + antW / 2) - frames * ANT_SPEED; return d > -1 && d < 1; });
    s.timer += 1;
    if (lead) s.phase = 'drop';
    else if (s.timer > 90) { s.phase = 'walk'; s.target = 6 + Math.floor(s.rand() * Math.max(1, s.w - 16)); }
  } else if (s.phase === 'drop') {
    s.y += 0.5;
    if (s.y + SPIDER_TOP >= land) {
      const i = under();
      s.caught = i >= 0;
      if (s.caught) s.ants.splice(i, 1);
      s.phase = 'climb';
    }
  } else if (s.phase === 'climb') {
    s.y = Math.max(0, s.y - 0.35);
    if (s.y === 0) { s.phase = 'eat'; s.timer = s.caught ? 20 : 6; }
  } else if (s.phase === 'eat') {
    if (--s.timer <= 0) {
      s.caught = false;
      s.phase = 'walk';
      s.target = 6 + Math.floor(s.rand() * Math.max(1, s.w - 16));
    }
  }
  return s;
}

function spiderSprites(s, height) {
  const ground = height - 1;
  const leg = Math.floor(s.t / 3) % 2 === 0;
  const out = s.ants.map((x) => ({ sprite: leg ? 'antA' : 'antB', x: Math.round(x), y: ground - 3 }));
  const sy = SPIDER_TOP + Math.round(s.y);
  out.push({ thread: true, x: Math.round(s.x) + 3, y0: 0, y1: sy });
  out.push({ sprite: s.phase === 'walk' && leg ? 'spiderB' : 'spiderA', x: Math.round(s.x), y: sy });
  if (s.caught) out.push({ sprite: 'antA', x: Math.round(s.x) + 1, y: sy + 4 });
  if (s.phase === 'eat' && !s.caught) out.push({ sprite: 'what', x: Math.round(s.x) + 8, y: SPIDER_TOP });
  return out;
}

// ── Snake ───────────────────────────────────────────────────────────────────
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

function newSnake(cols, rows, rand = Math.random) {
  const y = Math.floor(rows / 2);
  const s = {
    cols, rows, rand, dir: 'right', queue: [], dead: 0, score: 0,
    body: [[3, y], [2, y], [1, y]], food: null,
  };
  placeFood(s);
  return s;
}

const key = (x, y) => `${x},${y}`;

function placeFood(s) {
  const taken = new Set(s.body.map(([x, y]) => key(x, y)));
  const free = [];
  for (let y = 0; y < s.rows; y++) for (let x = 0; x < s.cols; x++) if (!taken.has(key(x, y))) free.push([x, y]);
  s.food = free.length ? free[Math.floor(s.rand() * free.length)] : null;
}

function opposite(a, b) { return DIRS[a][0] === -DIRS[b][0] && DIRS[a][1] === -DIRS[b][1]; }

function inside(s, x, y) { return x >= 0 && y >= 0 && x < s.cols && y < s.rows; }

// Cells reachable from (x, y) avoiding `blocked`, capped at `limit`.
function floodCount(s, x, y, blocked, limit) {
  const seen = new Set([key(x, y)]);
  const stack = [[x, y]];
  while (stack.length && seen.size < limit) {
    const [cx, cy] = stack.pop();
    for (const d of Object.values(DIRS)) {
      const nx = cx + d[0]; const ny = cy + d[1]; const k = key(nx, ny);
      if (inside(s, nx, ny) && !blocked.has(k) && !seen.has(k)) { seen.add(k); stack.push([nx, ny]); }
    }
  }
  return seen.size;
}

// First move of the shortest path to the food, or null.
function bfsDir(s, blocked) {
  const [hx, hy] = s.body[0];
  const start = key(hx, hy);
  const from = new Map([[start, null]]);
  const queue = [[hx, hy]];
  for (let i = 0; i < queue.length; i++) {
    const [cx, cy] = queue[i];
    if (s.food && cx === s.food[0] && cy === s.food[1]) {
      let k = key(cx, cy);
      let move = null;
      while (from.get(k)) { move = from.get(k); k = move.prev; }
      return move ? move.dir : null;
    }
    for (const [name, d] of Object.entries(DIRS)) {
      const nx = cx + d[0]; const ny = cy + d[1]; const k = key(nx, ny);
      if (inside(s, nx, ny) && !blocked.has(k) && !from.has(k)) {
        from.set(k, { prev: key(cx, cy), dir: name });
        queue.push([nx, ny]);
      }
    }
  }
  return null;
}

function autopilot(s) {
  // The tail moves away this tick, so it doesn't block.
  const blocked = new Set(s.body.slice(0, -1).map(([x, y]) => key(x, y)));
  const [hx, hy] = s.body[0];
  const need = s.body.length + 1;
  const options = Object.keys(DIRS).filter((d) => !opposite(d, s.dir)).map((d) => {
    const nx = hx + DIRS[d][0]; const ny = hy + DIRS[d][1];
    if (!inside(s, nx, ny) || blocked.has(key(nx, ny))) return null;
    const after = new Set(blocked); after.add(key(nx, ny));
    return { d, room: floodCount(s, nx, ny, after, need) };
  }).filter(Boolean);
  if (!options.length) return s.dir;
  const best = bfsDir(s, blocked);
  const safe = options.find((o) => o.d === best && o.room >= need);
  if (safe) return safe.d;
  options.sort((a, b) => b.room - a.room || (a.d === s.dir ? -1 : 1));
  return options[0].d;
}

// Queue a player's turn (ignored if it reverses into the neck).
function steer(s, dir) {
  const last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
  if (DIRS[dir] && dir !== last && !opposite(dir, last) && s.queue.length < 3) s.queue.push(dir);
}

function stepSnake(s, manual) {
  if (s.dead > 0) {
    s.dead -= 1;
    if (s.dead === 0) Object.assign(s, newSnake(s.cols, s.rows, s.rand), { best: s.best });
    return s;
  }
  if (manual) { if (s.queue.length) s.dir = s.queue.shift(); } else s.dir = autopilot(s);
  const [hx, hy] = s.body[0];
  const nx = hx + DIRS[s.dir][0]; const ny = hy + DIRS[s.dir][1];
  const eats = s.food && nx === s.food[0] && ny === s.food[1];
  const body = eats ? s.body : s.body.slice(0, -1);
  if (!inside(s, nx, ny) || body.some(([x, y]) => x === nx && y === ny)) {
    s.dead = 14;
    s.best = Math.max(s.best || 0, s.score);
    return s;
  }
  s.body = [[nx, ny], ...body];
  if (eats) { s.score += 1; s.best = Math.max(s.best || 0, s.score); placeFood(s); }
  return s;
}

// ── Canvas drawing ──────────────────────────────────────────────────────────
function drawSprite(ctx, name, x, y, flip) {
  const rows = SPRITES[name];
  const w = rows[0].length;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < w; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      ctx.fillStyle = COLORS[ch];
      ctx.fillRect(x + (flip ? w - 1 - c : c), y + r, 1, 1);
    }
  }
}

function drawChase(ctx, s, w, h, colors) {
  ctx.fillStyle = colors.ground;
  for (let x = 0; x < w; x += 2) ctx.fillRect(x, h - 1, 1, 1);
  for (const item of chaseSprites(s, h)) drawSprite(ctx, item.sprite, item.x, item.y, item.flip);
}

function drawSpider(ctx, s, w, h, colors) {
  ctx.fillStyle = colors.ground;
  for (let x = 0; x < w; x += 2) ctx.fillRect(x, h - 1, 1, 1);
  ctx.fillStyle = colors.web;
  for (let x = 1; x < w; x += 3) ctx.fillRect(x, 0, 1, 1);
  for (const item of spiderSprites(s, h)) {
    if (item.thread) ctx.fillRect(item.x, item.y0, 1, item.y1 - item.y0);
    else drawSprite(ctx, item.sprite, item.x, item.y, item.flip);
  }
}

function drawSnake(ctx, s, colors, playing) {
  const ox = 0; const oy = 0;
  ctx.fillStyle = colors.grid;
  for (let y = 0; y < s.rows; y++) for (let x = 0; x < s.cols; x += 1) ctx.fillRect(ox + x * CELL, oy + y * CELL, 1, 1);
  if (s.food) {
    ctx.fillStyle = colors.food;
    ctx.fillRect(ox + s.food[0] * CELL, oy + s.food[1] * CELL, CELL, CELL);
  }
  const flash = s.dead > 0 && s.dead % 4 < 2;
  s.body.forEach(([x, y], i) => {
    ctx.globalAlpha = flash ? 0.25 : Math.max(0.35, 1 - i / (s.body.length + 6));
    ctx.fillStyle = i === 0 ? (playing ? colors.head : colors.snake) : colors.snake;
    ctx.fillRect(ox + x * CELL, oy + y * CELL, CELL, CELL);
  });
  ctx.globalAlpha = 1;
}

// ── React ───────────────────────────────────────────────────────────────────
function readScene(fallback) {
  try {
    const saved = window.localStorage.getItem(STORE_KEY);
    return SCENES.includes(saved) ? saved : fallback;
  } catch (e) { return fallback; }
}

function writeScene(scene) {
  try { window.localStorage.setItem(STORE_KEY, scene); } catch (e) { /* ignore */ }
}

function focusTerminal() {
  try { if (window.focusActiveTerm) window.focusActiveTerm(); } catch (e) { /* ignore */ }
}

function createStrip(React, options) {
  const h = React.createElement;

  class Strip extends React.Component {
    constructor(props) {
      super(props);
      const o = options();
      this.state = { scene: readScene(SCENES.includes(o.play) ? o.play : 'chase'), playing: false, score: 0, best: 0 };
      this.canvasRef = React.createRef();
      this.frame = 0;
      this.chase = null;
      this.snake = null;
      this.tick = this.tick.bind(this);
      this.onKeyDown = this.onKeyDown.bind(this);
      this.stopPlaying = this.stopPlaying.bind(this);
      this.onDocDown = (e) => { if (this.state.playing && !this.root.contains(e.target)) this.stopPlaying(); };
      this.onBlur = () => { if (this.state.playing) this.stopPlaying(); };
    }

    componentDidMount() {
      document.body.classList.add('dd-play-on');
      window.dispatchEvent(new Event('resize'));
      document.addEventListener('mousedown', this.onDocDown, true);
      window.addEventListener('blur', this.onBlur);
      this.timer = setInterval(this.tick, 1000 / FPS);
    }

    componentWillUnmount() {
      clearInterval(this.timer);
      document.removeEventListener('mousedown', this.onDocDown, true);
      window.removeEventListener('blur', this.onBlur);
      document.body.classList.remove('dd-play-on');
      window.dispatchEvent(new Event('resize'));
    }

    setScene(scene) {
      if (scene === this.state.scene) return;
      writeScene(scene);
      this.stopPlaying();
      this.setState({ scene });
    }

    startPlaying() {
      if (this.state.scene !== 'snake') return;
      if (this.snake) { this.snake.queue = []; }
      this.setState({ playing: true });
      if (this.canvasRef.current) this.canvasRef.current.focus();
    }

    // Every way out of play mode ends here. If nothing else took focus (Esc,
    // ⌘ shortcuts, window blur, scene switch), give it back to the terminal so
    // keys never go to a dead canvas.
    stopPlaying() {
      if (!this.state.playing) return;
      this.setState({ playing: false });
      setTimeout(() => {
        const canvas = this.canvasRef.current;
        if (!canvas || document.activeElement === canvas || document.activeElement === document.body) focusTerminal();
      }, 0);
    }

    onKeyDown(e) {
      if (!this.state.playing) return;
      const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
      if (e.metaKey || e.ctrlKey || e.altKey) { this.stopPlaying(); return; } // let Hyper shortcuts through
      e.preventDefault();
      e.stopPropagation();
      const dir = map[e.key] || map[String(e.key).toLowerCase()];
      if (dir && this.snake) steer(this.snake, dir);
      else if (!['Shift', 'CapsLock'].includes(e.key)) this.stopPlaying();
    }

    // Size the canvas to its box; returns the sprite-pixel size or null.
    fit() {
      const canvas = this.canvasRef.current;
      if (!canvas || !canvas.offsetParent) return null;
      const dpr = window.devicePixelRatio || 1;
      const cw = canvas.clientWidth; const ch = canvas.clientHeight;
      if (!cw || !ch) return null;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      return { w: Math.floor(cw / PX), h: Math.floor(ch / PX), dpr };
    }

    tick() {
      if (document.hidden) return;
      try {
        const size = this.fit();
        if (!size) return;
        const ctx = this.canvasRef.current.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.setTransform(size.dpr * PX, 0, 0, size.dpr * PX, 0, 0);
        ctx.imageSmoothingEnabled = false;
        const colors = this.props.colors;
        this.frame += 1;
        if (this.state.scene === 'chase') {
          if (!this.chase || this.chase.w !== size.w) this.chase = newChase(size.w);
          stepChase(this.chase);
          drawChase(ctx, this.chase, size.w, size.h, colors);
        } else if (this.state.scene === 'spider') {
          if (!this.spider || this.spider.w !== size.w) this.spider = newSpider(size.w);
          stepSpider(this.spider, size.h);
          drawSpider(ctx, this.spider, size.w, size.h, colors);
        } else {
          const cols = Math.floor(size.w / CELL); const rows = Math.floor(size.h / CELL);
          if (!this.snake || this.snake.cols !== cols || this.snake.rows !== rows) {
            const best = this.snake ? this.snake.best : 0;
            this.snake = newSnake(cols, rows);
            this.snake.best = best;
          }
          const every = this.state.playing ? MANUAL_EVERY : SNAKE_EVERY;
          if (this.frame % every === 0) stepSnake(this.snake, this.state.playing);
          drawSnake(ctx, this.snake, colors, this.state.playing);
          const best = this.snake.best || 0;
          if (this.snake.score !== this.state.score || best !== this.state.best) this.setState({ score: this.snake.score, best });
        }
      } catch (e) {
        clearInterval(this.timer);
        console.error('[devdeck] play strip stopped', e);
      }
    }

    render() {
      const { scene, playing, score, best } = this.state;
      const tab = (name, label) => h('button', {
        className: `dd-play-tab${scene === name ? ' is-on' : ''}`,
        onMouseDown: (e) => e.preventDefault(), // don't steal focus from the terminal
        onClick: (e) => { e.stopPropagation(); this.setScene(name); },
      }, label);
      const hint = scene === 'snake'
        ? (playing ? `${score} · best ${best} · esc` : `${score} · best ${best} · click to play`)
        : '';
      return h('div', {
        className: `dd-play${playing ? ' is-playing' : ''}`,
        ref: (el) => { this.root = el; },
      },
        h('canvas', {
          ref: this.canvasRef,
          className: 'dd-play-canvas',
          tabIndex: -1,
          title: scene === 'snake' && !playing ? 'Click to steer the snake (arrows / WASD)' : '',
          onMouseDown: (e) => { e.preventDefault(); this.startPlaying(); },
          onKeyDown: this.onKeyDown,
          onBlur: () => { if (this.state.playing) this.stopPlaying(); },
        }),
        h('div', { className: 'dd-play-side' },
          h('span', { className: 'dd-play-hint' }, hint), // fixed width: the board must not resize
          tab('chase', 'cat'),
          tab('spider', 'spider'),
          tab('snake', 'snake')));
    }
  }

  // Keep a crash in the strip from touching the rest of Hyper.
  class SafeStrip extends React.Component {
    constructor(props) { super(props); this.state = { failed: false }; }
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidCatch(error) {
      console.error('[devdeck] play strip crashed', error);
      document.body.classList.remove('dd-play-on');
      window.dispatchEvent(new Event('resize'));
    }
    render() { return this.state.failed ? null : h(Strip, this.props); }
  }

  return SafeStrip;
}

// options(): current config.devdeck merged with defaults; colors(): palette
exports.decorateHyper = (options, colors) => (Hyper, { React }) => {
  const h = React.createElement;
  const Strip = createStrip(React, options);
  return class extends React.Component {
    render() {
      if (options().play === false) return h(Hyper, this.props);
      const strip = h(Strip, { key: 'dd-play', colors: colors() });
      const own = this.props.customInnerChildren;
      return h(Hyper, Object.assign({}, this.props, {
        customInnerChildren: own ? [].concat(own, strip) : strip,
      }));
    }
  };
};

exports.buildPlayCSS = (o) => `
& { --dd-play-h: ${o.playHeight}px; }
body.dd-play-on & .terms_terms.terms_terms { bottom: var(--dd-play-h); }
.dd-play {
  position: absolute; left: 0; right: 0; bottom: 0; height: var(--dd-play-h);
  display: flex; align-items: stretch; gap: 10px; padding: 0 10px 0 12px;
  background: var(--dd-bg, #21222c); border-top: 1px solid var(--dd-border, #343746);
  border-bottom-right-radius: 5px; -webkit-user-select: none; -webkit-app-region: no-drag;
}
body.dd-on & .dd-play { left: var(--dd-w); }
.dd-play-canvas {
  flex: 1 1 auto; min-width: 0; height: calc(var(--dd-play-h) - 8px); margin-top: 4px;
  image-rendering: pixelated; outline: none; cursor: default;
}
.dd-play.is-playing .dd-play-canvas { box-shadow: inset 0 0 0 1px var(--dd-green, #50fa7b); border-radius: 3px; }
.dd-play-side {
  flex: 0 0 auto; display: flex; align-items: center; gap: 4px;
  font-family: var(--dd-mono, monospace); font-size: 10px; color: var(--dd-muted, #8995bb);
}
.dd-play-hint { flex: 0 0 auto; min-width: 31ch; margin-right: 6px; text-align: right; white-space: nowrap; }
.dd-play-tab {
  font: inherit; color: inherit; background: transparent; border: 1px solid transparent;
  border-radius: 5px; padding: 1px 6px; cursor: pointer;
}
.dd-play-tab:hover { color: var(--dd-fg, #f8f8f2); background: rgba(255,255,255,0.045); }
.dd-play-tab.is-on { color: var(--dd-fg, #f8f8f2); border-color: var(--dd-border, #343746); background: var(--dd-surface, #282a36); }
`;

exports._internal = {
  SPRITES, newChase, stepChase, chaseSprites, newSpider, stepSpider, spiderSprites, newSnake, stepSnake, steer, autopilot, placeFood,
};
