/* ================= config — yahi badlo ================= */
const CONFIG = {
  name: "Khushi",
  from: "Mitthu",
  date: "26/12",
  subtitle: "you make ordinary days feel like celebrations",
  reasons: [
    "The way you laugh — it makes everything feel okay.",
    "How you remember the tiniest things about people.",
    "Your 'I'm fine' face — I can always tell.",
    "How you turn boring days into core memories.",
    "Just being you. That's the whole reason."
  ],
  photos: [
    { emoji: "🍜", bg: "linear-gradient(160deg,#ffd9a0,#f7a17c 60%,#e07a86)", cap: "that rainy-day maggi" },
    { emoji: "🌙", bg: "linear-gradient(160deg,#9fb6ff,#7f8fe0 55%,#5a5fb0)", cap: "the long drive home" },
    { emoji: "🍦", bg: "linear-gradient(160deg,#ffe3ef,#ffb1cd 55%,#f78bb0)", cap: "one more scoop, always" }
  ],
  letter: [
    "Dear {name} \u2665",
    "Every year I try to find the",
    "perfect words, and every year I",
    "fall short. So here is the honest",
    "version: you make my ordinary",
    "days feel worth remembering.",
    "Happy birthday, my favourite",
    "person. \u2665",
    "",
    "\u2014 with all my love,",
    "by {from} \u2661"
  ]
};

const T = s => s.replace(/\{name\}/g, CONFIG.name).replace(/\{from\}/g, CONFIG.from).replace(/\{date\}/g, CONFIG.date);

/* ================= scenes ================= */
const ORDER = ["cover","surprise","tree","cake","name","reasons","year","envelope","letter","thread","finale"];
const THEME = { cake:"dark", thread:"dark", finale:"dark" };
let current = "cover";
let stack = [];
let soundOn = true;

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

function show(id, back = false){
  if(id === current) return;
  const from = $("#s-" + current);
  const to = $("#s-" + id);
  if(!to) return;
  if(!back) stack.push(current);
  if(from) from.classList.remove("active");
  to.classList.remove("active");
  void to.offsetWidth;
  to.classList.add("active");
  to.scrollTop = 0;
  current = id;
  syncChrome();
  sfx.page();
  if(ENTER[id]) ENTER[id](to);
}
function goBack(){
  const prev = stack.pop();
  if(prev) show(prev, true);
}
function syncChrome(){
  const app = $("#app");
  app.dataset.theme = THEME[current] || "light";
  $("#backBtn").classList.toggle("hidden", stack.length === 0);
  const dots = $("#dots");
  dots.innerHTML = ORDER.map(o => `<i class="${o === current ? "on" : ""}"></i>`).join("");
  dots.style.display = ORDER.indexOf(current) >= 0 && current !== "cover" ? "flex" : "none";
}

/* ================= audio (tiny synth) ================= */
let AC = null;
function ac(){
  if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} }
  if(AC && AC.state === "suspended") AC.resume();
  return AC;
}
function tone(freq, dur, type = "sine", vol = .12, when = 0, slide = 0){
  if(!soundOn) return;
  const c = ac(); if(!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  const t = c.currentTime + when;
  if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + .05);
}
function noise(dur, vol = .1, when = 0, hp = 800){
  if(!soundOn) return;
  const c = ac(); if(!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for(let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(c.currentTime + when);
}
const sfx = {
  page(){ tone(660, .18, "sine", .05, 0, 260); },
  click(){ tone(520, .07, "triangle", .07); },
  pop(){ noise(.22, .16, 0, 1400); tone(880, .1, "square", .05, 0, -500); tone(1400, .14, "sine", .05, .03, -700); },
  sparkle(){ [0,.07,.14,.21].forEach((w,i) => tone(880 + i * 220, .22, "sine", .07, w)); },
  blow(){ noise(.5, .14, 0, 300); tone(180, .4, "sawtooth", .04, 0, -120); },
  whoosh(){ noise(.4, .09, 0, 500); tone(300, .35, "sine", .05, 0, 400); },
  bell(){ tone(1046, .5, "sine", .08); tone(1568, .6, "sine", .05, .05); },
  tick(){ tone(1200, .03, "square", .02); }
};

/* ================= confetti / fx canvas ================= */
const fx = $("#fx");
const fctx = fx.getContext("2d");
let parts = [];
let fxRunning = false;
function sizeFx(){
  const r = $("#app").getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  fx.width = r.width * dpr; fx.height = r.height * dpr;
  fx.style.width = r.width + "px"; fx.style.height = r.height + "px";
  fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function burst(x, y, n = 26, colors = ["#e5628a","#f5b942","#7ec8b4","#a78bfa","#ff8fa3"], spread = 6.5, up = false){
  for(let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2;
    const v = Math.random() * spread + 1.4;
    parts.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: up ? -Math.abs(Math.sin(a) * v) - 2 : Math.sin(a) * v - 2,
      w: 5 + Math.random() * 7, h: 3 + Math.random() * 5,
      rot: Math.random() * 6.28, vr: (Math.random() - .5) * .4,
      c: colors[(Math.random() * colors.length) | 0],
      life: 1, dec: .011 + Math.random() * .012,
      round: Math.random() < .3
    });
  }
  startFx();
}
function rain(n = 60, colors = ["#e5628a","#f5b942","#ff8fa3","#a78bfa"]){
  const w = $("#app").clientWidth;
  for(let i = 0; i < n; i++){
    parts.push({
      x: Math.random() * w, y: -20 - Math.random() * 200,
      vx: (Math.random() - .5) * 2.4, vy: Math.random() * 3 + 2,
      w: 5 + Math.random() * 7, h: 3 + Math.random() * 5,
      rot: Math.random() * 6.28, vr: (Math.random() - .5) * .35,
      c: colors[(Math.random() * colors.length) | 0],
      life: 1.6, dec: .006 + Math.random() * .006,
      round: Math.random() < .25
    });
  }
  startFx();
}
function startFx(){ if(!fxRunning){ fxRunning = true; requestAnimationFrame(fxLoop); } }
function fxLoop(){
  const w = fx.clientWidth, h = fx.clientHeight;
  fctx.clearRect(0, 0, w, h);
  parts = parts.filter(p => p.life > 0 && p.y < h + 40);
  for(const p of parts){
    p.x += p.vx; p.y += p.vy; p.vy += .14; p.vx *= .99;
    p.rot += p.vr; p.life -= p.dec;
    fctx.save();
    fctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    fctx.translate(p.x, p.y); fctx.rotate(p.rot);
    fctx.fillStyle = p.c;
    if(p.round){ fctx.beginPath(); fctx.arc(0, 0, p.w / 2, 0, 6.3); fctx.fill(); }
    else fctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    fctx.restore();
  }
  if(parts.length){ requestAnimationFrame(fxLoop); }
  else { fxRunning = false; fctx.clearRect(0, 0, w, h); }
}
function centerBurst(n, colors, up){
  const r = $("#app").getBoundingClientRect();
  burst(r.width / 2, r.height * .5, n, colors, 7, up);
}
/* ================= helpers ================= */
function rng(seed){ return function(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
const el = (tag, cls, html) => { const e = document.createElement(tag); if(cls) e.className = cls; if(html != null) e.innerHTML = html; return e; };
const ENTER = {};

/* ================= 1. cover ================= */
$("#coverOpen").addEventListener("click", () => {
  const s = $("#s-cover");
  if(s.classList.contains("opening")) return;
  s.classList.add("opening");
  sfx.whoosh();
  centerBurst(20, ["#e5628a","#f5b942","#f7c9d4"]);
  setTimeout(() => show("surprise"), 900);
});

/* ================= 2. surprise ================= */
ENTER.surprise = () => {
  const box = $("#s-surprise .balloons");
  if(!box.children.length){
    const cols = ["#e5628a","#7ec8b4","#a78bfa","#f5b942","#5aa9e6","#f2748f"];
    for(let i = 0; i < 7; i++){
      const b = el("span", "b");
      b.style.left = (4 + i * 14 + Math.random() * 6) + "%";
      b.style.bottom = "-90px";
      b.style.animationDelay = (-Math.random() * 14) + "s";
      b.style.animationDuration = (12 + Math.random() * 7) + "s";
      b.innerHTML = `<svg viewBox="0 0 60 88" width="46"><ellipse cx="30" cy="30" rx="24" ry="29" fill="${cols[i % 6]}"/><ellipse cx="22" cy="20" rx="7" ry="9" fill="#fff" opacity=".38"/><path d="M30 59 l-5 7 h10 z" fill="${cols[i % 6]}"/><path d="M30 66 q-7 9 0 16 q7 7 0 14" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/></svg>`;
      box.appendChild(b);
    }
  }
  rain(70);
  sfx.bell();
};

/* ================= 3. tree ================= */
const treeCv = $("#treeCanvas");
const tctx = treeCv.getContext("2d");
let treeRAF = null, treeT0 = 0, treeHearts = [], treeBranches = [], petals = [];
function buildTree(){
  const R = rng(20261226);
  treeBranches = []; treeHearts = [];
  const W = 340, H = 340, cx = W / 2, base = H - 26;
  function grow(x, y, ang, len, w, depth, delay){
    const pts = [{x, y}];
    let a = ang, px = x, py = y;
    const steps = 5;
    for(let i = 0; i < steps; i++){
      a += (R() - .5) * .3;
      px += Math.cos(a) * (len / steps);
      py += Math.sin(a) * (len / steps);
      pts.push({x: px, y: py});
    }
    treeBranches.push({pts, w, delay});
    if(depth > 0){
      const n = depth > 3 ? 3 : 2;
      for(let i = 0; i < n; i++){
        const spread = (i - (n - 1) / 2) * (.55 + R() * .25) + (R() - .5) * .3;
        grow(px, py, a + spread, len * (.66 + R() * .12), w * .66, depth - 1, delay + .1);
      }
    } else {
      for(let i = 0; i < 3; i++){
        treeHearts.push({
          x: px + (R() - .5) * 34, y: py + (R() - .5) * 30,
          s: 6 + R() * 7, rot: (R() - .5) * 1.4,
          delay: 1.15 + R() * 1.5,
          c: ["#f2809b","#ef6a8c","#f7a2b6","#e8557e"][(R() * 4) | 0]
        });
      }
    }
  }
  grow(cx, base, -Math.PI / 2, 78, 13, 5, 0);
  // crown fill hearts inside a heart-shaped canopy
  for(let i = 0; i < 70; i++){
    const a = R() * Math.PI * 2, rr = Math.sqrt(R());
    const hx = cx + Math.cos(a) * rr * 96;
    const hy = 118 + Math.sin(a) * rr * 74;
    const nx = (hx - cx) / 100, ny = (hy - 118) / 78;
    if(nx * nx + ny * ny > 1) continue;
    treeHearts.push({
      x: hx, y: hy, s: 5.5 + R() * 7, rot: (R() - .5) * 1.5,
      delay: 1.3 + R() * 1.6,
      c: ["#f2809b","#ef6a8c","#f7a2b6","#e8557e","#fbb7c8"][(R() * 5) | 0]
    });
  }
  treeHearts.sort((a, b) => a.delay - b.delay);
}
function heartPath(ctx, x, y, s, rot){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-14, -1, -10, -13, 0, -7);
  ctx.bezierCurveTo(10, -13, 14, -1, 0, 9);
  ctx.closePath(); ctx.restore();
}
function drawTree(t){
  const W = 340, H = 340;
  tctx.clearRect(0, 0, W, H);
  // ground tufts
  tctx.strokeStyle = "#a9b98a"; tctx.lineWidth = 3; tctx.lineCap = "round";
  const R2 = rng(77);
  for(let i = 0; i < 16; i++){
    const gx = 18 + i * 20 + R2() * 8, gy = H - 12 + R2() * 8;
    tctx.beginPath(); tctx.moveTo(gx, gy);
    tctx.quadraticCurveTo(gx + 2, gy - 12, gx + 7, gy - 17);
    tctx.stroke();
  }
  // branches
  tctx.strokeStyle = "#7d5334"; tctx.lineCap = "round";
  for(const b of treeBranches){
    const p = Math.max(0, Math.min(1, (t - b.delay) / .55));
    if(p <= 0) continue;
    const n = Math.max(2, Math.ceil(b.pts.length * p));
    tctx.lineWidth = Math.max(1.2, b.w * (1 - .18 * (1 - p)));
    tctx.beginPath();
    tctx.moveTo(b.pts[0].x, b.pts[0].y);
    for(let i = 1; i < n; i++) tctx.lineTo(b.pts[i].x, b.pts[i].y);
    tctx.stroke();
  }
  // hearts
  for(const h of treeHearts){
    const p = (t - h.delay) / .5;
    if(p <= 0) continue;
    const k = p >= 1 ? 1 : 1 - Math.pow(1 - p, 3);
    const over = p < 1 ? 1 + Math.sin(Math.min(1, p) * Math.PI) * .35 : 1;
    tctx.globalAlpha = Math.min(1, p * 2.2);
    tctx.fillStyle = h.c;
    heartPath(tctx, h.x, h.y, h.s * k * over, h.rot);
    tctx.fill();
    tctx.globalAlpha = 1;
  }
  // falling petals
  for(const p of petals){
    tctx.globalAlpha = Math.max(0, Math.min(.9, p.life));
    tctx.fillStyle = p.c;
    heartPath(tctx, p.x, p.y, p.s, p.rot);
    tctx.fill();
    tctx.globalAlpha = 1;
  }
}
function treeLoop(ts){
  if(!treeT0) treeT0 = ts;
  const t = (ts - treeT0) / 1000;
  if(Math.random() < .05 && petals.length < 26){
    petals.push({ x: 40 + Math.random() * 260, y: -12, vx: (Math.random() - .5) * .6, vy: .5 + Math.random() * .7,
      s: 5 + Math.random() * 5, rot: Math.random() * 6.3, vr: (Math.random() - .5) * .06, life: 1,
      c: ["#f2809b","#f7a2b6","#ef6a8c"][(Math.random() * 3) | 0] });
  }
  petals = petals.filter(p => { p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= .004; return p.life > 0 && p.y < 340; });
  drawTree(t);
  if(t > 2.9 && !$("#treeCap").classList.contains("on")){
    $("#treeCap").classList.add("on");
    $("#treeBtn").classList.remove("hidden");
    sfx.sparkle();
    centerBurst(34, ["#ef6a8c","#f7a2b6","#f5b942"]);
  }
  if(current === "tree") treeRAF = requestAnimationFrame(treeLoop);
  else treeRAF = null;
}
function startTree(){
  if(treeRAF) cancelAnimationFrame(treeRAF);
  buildTree(); petals = []; treeT0 = 0;
  $("#treeCap").classList.remove("on");
  $("#treeBtn").classList.add("hidden");
  treeRAF = requestAnimationFrame(treeLoop);
}
ENTER.tree = startTree;
treeCv.addEventListener("click", () => { sfx.click(); startTree(); });

/* ================= 4. cake ================= */
$("#cakeHit").addEventListener("click", () => {
  const s = $("#s-cake");
  if(s.classList.contains("blown")) return;
  s.classList.add("blown");
  sfx.blow(); setTimeout(() => sfx.sparkle(), 500);
  centerBurst(46, ["#f5b942","#f7c9d4","#ef6a8c","#a78bfa"], true);
  $("#cakeBtn").classList.remove("hidden");
  $("#cakeBtn").classList.add("fade");
});
ENTER.cake = () => {
  $("#s-cake").classList.remove("blown");
  const b = $("#cakeBtn"); b.classList.add("hidden"); b.classList.remove("fade");
};

/* ================= 5. name balloons ================= */
const BAL_COLS = ["#e5628a","#f2a93b","#7ec8b4","#a78bfa","#f2748f","#5aa9e6"];
let balLeft = 6;
function buildBalloons(){
  const field = $("#balField");
  const row = $("#nameRow");
  const letters = CONFIG.name.toUpperCase().replace(/\s/g, "").split("");
  const pos = [[2,4],[19,30],[36,4],[53,30],[68,6],[78,30]];
  letters.forEach((ch, i) => {
    const [l, t] = pos[i % pos.length];
    const b = el("div", "bal");
    b.style.left = l + "%"; b.style.top = t + "%";
    b.style.animationDelay = (-i * .7) + "s";
    const c = BAL_COLS[i % BAL_COLS.length];
    b.dataset.i = i;
    b.innerHTML = `<svg viewBox="0 0 64 96"><ellipse cx="32" cy="32" rx="26" ry="32" fill="${c}"/><ellipse cx="23" cy="21" rx="8" ry="10" fill="#fff" opacity=".4"/><path d="M32 64 l-6 8 h12 z" fill="${c}"/><path d="M32 72 q-8 10 0 18 q8 8 0 15" stroke="${c}" stroke-width="2.5" fill="none" opacity=".8"/></svg><span class="ltr">${ch}</span>`;
    b.addEventListener("click", () => popBal(b));
    field.appendChild(b);
    const sp = el("span", null, ch);
    sp.style.color = c;
    row.appendChild(sp);
  });
  balLeft = letters.length;
}
function popBal(b){
  if(b.classList.contains("pop")) return;
  b.classList.add("pop");
  sfx.pop();
  const r = b.getBoundingClientRect(), a = $("#app").getBoundingClientRect();
  burst(r.left - a.left + r.width / 2, r.top - a.top + r.height / 3, 20, [BAL_COLS[+b.dataset.i % 6], "#ffffff", "#f5b942"], 7);
  const idx = +b.dataset.i;
  const sp = $("#nameRow").children[idx];
  if(sp) sp.classList.add("on");
  balLeft--;
  if(balLeft === 0){
    $("#balField").classList.add("collapsed");
    setTimeout(() => {
      $("#balDone").classList.add("on");
      $("#nameBtn").classList.remove("hidden");
      $("#nameBtn").classList.add("fade");
      rain(60); sfx.sparkle();
    }, 400);
  }
}
ENTER.name = () => {
  const field = $("#balField");
  if(!field.children.length) buildBalloons();
};
/* ================= 6. reasons ================= */
const ENV_COLS = ["#f6d9c4","#f7e6a8","#cfe8d5","#ddd3f2","#f8c9d4"];
function buildReasons(){
  const grid = $("#envGrid");
  CONFIG.reasons.forEach((r, i) => {
    const cell = el("div", "cell");
    cell.style.setProperty("--ec", ENV_COLS[i % 5]);
    cell.innerHTML = `
      <div class="env"><div class="flap"></div><span class="num">${i + 1}</span></div>
      <div class="note"><span class="pin">${["🌸","⭐","🍬","🎀","🍓"][i % 5]}</span><p>${T(r)}</p></div>`;
    cell.addEventListener("click", () => {
      const open = cell.classList.toggle("open");
      if(open){ sfx.pop(); const a = $("#app").getBoundingClientRect(); const rr = cell.getBoundingClientRect(); burst(rr.left - a.left + rr.width / 2, rr.top - a.top + 10, 14, ["#e5628a","#f5b942","#7ec8b4"], 5, true); }
      const n = grid.querySelectorAll(".cell.open").length;
      $("#reasonCount").textContent = n === CONFIG.reasons.length ? "all five opened \u2665" : n + " / " + CONFIG.reasons.length + " opened";
      if(n === CONFIG.reasons.length){ $("#reasonBtn").classList.add("fade"); sfx.sparkle(); }
    });
    grid.appendChild(cell);
  });
  $("#reasonCount").textContent = "0 / " + CONFIG.reasons.length + " opened";
}

/* ================= 7. year ================= */
let pileIdx = 0;
function buildPhotos(){
  const pile = $("#pile");
  CONFIG.photos.forEach((p, i) => {
    const card = el("div", "polaroid");
    card.dataset.i = i;
    card.innerHTML = `<div class="tape"></div><div class="pic" style="background:${p.bg}"><span>${p.emoji}</span></div><div class="cap">${p.cap}</div>`;
    pile.appendChild(card);
  });
}
function cyclePhoto(){
  const pile = $("#pile");
  const cards = Array.from(pile.children);
  if(cards.length < 2) return;
  const top = cards.find(c => c.dataset.i === "0") || cards[0];
  sfx.whoosh();
  top.classList.add("fly");
  setTimeout(() => {
    top.classList.remove("fly");
    pile.appendChild(top);
    Array.from(pile.children).forEach((c, i) => c.dataset.i = i);
    pileIdx = (pileIdx + 1) % pile.children.length;
    $("#yearCount").textContent = (pileIdx + 1) + " of " + pile.children.length + " memories";
  }, 520);
}
$("#pile").addEventListener("click", cyclePhoto);

/* ================= 8. sealed envelope ================= */
function openEnvelope(){
  const s = $("#s-envelope");
  if(s.classList.contains("opening")) return;
  s.classList.add("opening");
  sfx.whoosh();
  const a = $("#app").getBoundingClientRect();
  burst(a.width / 2, a.height * .5, 18, ["#e5628a","#f7c9d4","#f5b942"], 5, true);
  setTimeout(() => show("letter"), 1400);
}
$("#sealed").addEventListener("click", openEnvelope);
ENTER.envelope = () => {
  $("#s-envelope").classList.remove("opening");
};

/* ================= 9. letter ================= */
let typeTimer = null, typeLines = [];
function buildLetter(){
  const box = $("#letterText");
  box.innerHTML = "";
  typeLines = CONFIG.letter.map((raw, i) => {
    const line = el("div", "ln" + (i === 0 ? " first" : ""));
    line.dataset.full = T(raw);
    box.appendChild(line);
    return line;
  });
}
function finishLetter(){
  if(typeTimer){ clearInterval(typeTimer); typeTimer = null; }
  typeLines.forEach(l => { l.textContent = l.dataset.full; l.classList.add("done"); });
  $("#letterFoot").classList.add("on");
  $("#letterBtn").classList.remove("hidden");
  $("#skipHint").style.display = "none";
}
function typeLetter(){
  if(typeTimer) clearInterval(typeTimer);
  buildLetter();
  $("#letterFoot").classList.remove("on");
  $("#letterBtn").classList.add("hidden");
  $("#skipHint").style.display = "";
  let li = 0, ci = 0;
  const step = () => {
    if(li >= typeLines.length){
      clearInterval(typeTimer); typeTimer = null;
      $("#letterFoot").classList.add("on");
      $("#letterBtn").classList.remove("hidden");
      $("#letterBtn").classList.add("fade");
      $("#skipHint").style.display = "none";
      sfx.sparkle();
      return;
    }
    const line = typeLines[li];
    const full = line.dataset.full;
    if(ci <= full.length){
      line.innerHTML = full.slice(0, ci).replace(/</g, "&lt;") + (ci < full.length ? '<span class="caret"></span>' : "");
      if(ci === full.length) line.classList.add("done");
      ci++;
    } else { li++; ci = 0; return; }
  };
  typeTimer = setInterval(step, 46);
}
ENTER.letter = () => {
  setTimeout(typeLetter, 350);
};
$("#paper").addEventListener("click", () => {
  if(typeTimer) { finishLetter(); sfx.click(); }
});

/* ================= 10. one red thread (sewing) ================= */
const stCv = $("#stitchCanvas");
const sctx = stCv.getContext("2d");
let sewRAF = null, sewT0 = 0, sewSub = [], sewMaze = [], sewDone = false, sewTotal = 0;
const CX = 180, CY = 170, RF = 118;

function heartPoly(){
  const pts = [];
  for(let i = 0; i <= 260; i++){
    const t = i / 260 * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push([x, -y]);
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  pts.forEach(([x, y]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); });
  const tw = 152, sc = tw / (maxX - minX), cx = 180, cy = 198;
  return pts.map(([x, y]) => [cx + (x - (minX + maxX) / 2) * sc, cy + (y - (minY + maxY) / 2) * sc]);
}
function pointInPoly(x, y, poly){
  let inside = false;
  for(let i = 0, j = poly.length - 1; i < poly.length; j = i++){
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if(((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
let sewPoly = [];
function buildSew(){
  const heart = heartPoly();
  sewPoly = heart;
  const R = rng(31415);
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  heart.forEach(([x, y]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); });
  // serpentine stitch rows filling the heart
  sewSub = [];
  let flip = false;
  for(let y = minY + 1.5; y < maxY - 1; y += 5.4){
    let run = [];
    for(let k = 0; k <= 74; k++){
      const x = flip ? maxX - k * (maxX - minX) / 74 : minX + k * (maxX - minX) / 74;
      const yy = y + Math.sin(k * .55 + y * .17) * 1.1 + (R() - .5) * .8;
      if(pointInPoly(x, yy, heart)) run.push([x, yy]);
      else if(run.length){ sewSub.push(run); run = []; }
    }
    if(run.length) sewSub.push(run);
    flip = !flip;
  }
  sewTotal = sewSub.reduce((n, s) => n + s.length, 0);
  // maze-like outline squiggles around the fabric
  sewMaze = [];
  const Rm = rng(2718);
  for(let i = 0; i < 9; i++){
    const ang = i / 9 * Math.PI * 2 + Rm() * .5;
    let x = CX + Math.cos(ang) * (RF - 20), yy = CY + Math.sin(ang) * (RF - 20);
    let dx = Rm() < .5 ? 1 : -1, dy = 0;
    const pts = [[x, yy]];
    for(let s = 0; s < 60; s++){
      if(Rm() < .3){ const d = Rm(); dy = d < .34 ? 1 : d < .67 ? -1 : 0; dx = dy === 0 ? (d < .5 ? 1 : -1) : 0; }
      x += dx * 9; yy += dy * 9;
      if(Math.hypot(x - CX, yy - CY) > RF - 10) break;
      pts.push([x, yy]);
    }
    if(pts.length > 4) sewMaze.push(pts);
  }
}
function sizeStitch(){
  const r = $("#hoopScene").getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  stCv.width = Math.round(360 * dpr); stCv.height = Math.round(430 * dpr);
  sctx.setTransform(dpr * r.width / 360, 0, 0, dpr * r.width / 360, 0, 0);
  sctx.lineCap = "round"; sctx.lineJoin = "round";
}
function drawStitches(t){
  sctx.clearRect(0, 0, 400, 470);
  sctx.save();
  sctx.beginPath(); sctx.arc(CX, CY, RF, 0, 6.3); sctx.clip();
  // static maze squiggles
  sctx.strokeStyle = "rgba(197,43,62,.9)"; sctx.lineWidth = 1.7;
  for(const m of sewMaze){
    sctx.beginPath(); sctx.moveTo(m[0][0], m[0][1]);
    for(let i = 1; i < m.length; i++) sctx.lineTo(m[i][0], m[i][1]);
    sctx.stroke();
  }
  sctx.strokeStyle = "#c52b3e";
  // 1) outline first
  const oP = Math.min(1, t / 1.3);
  const oE = oP < .5 ? 2 * oP * oP : 1 - Math.pow(-2 * oP + 2, 2) / 2;
  if(oE > 0 && sewPoly.length){
    sctx.lineWidth = 2.7;
    const n = Math.max(2, Math.floor(oE * sewPoly.length));
    sctx.beginPath(); sctx.moveTo(sewPoly[0][0], sewPoly[0][1]);
    for(let i = 1; i < n; i++) sctx.lineTo(sewPoly[i][0], sewPoly[i][1]);
    if(oE >= 1) sctx.closePath();
    sctx.stroke();
  }
  // 2) then fill with stitches
  const fP = Math.max(0, Math.min(1, (t - 1.0) / 5.2));
  const fE = fP < .5 ? 2 * fP * fP : 1 - Math.pow(-2 * fP + 2, 2) / 2;
  let target = Math.floor(fE * sewTotal);
  let head = null, headDir = [1, 0];
  if(fE > 0){
    sctx.lineWidth = 2.3;
    for(const s of sewSub){
      if(target <= 0) break;
      sctx.beginPath(); sctx.moveTo(s[0][0], s[0][1]);
      const n = Math.min(s.length, target);
      for(let i = 1; i < n; i++) sctx.lineTo(s[i][0], s[i][1]);
      sctx.stroke();
      if(n > 0 && n < s.length){
        head = s[n - 1];
        const b = s[n];
        headDir = [b[0] - head[0], b[1] - head[1]];
      }
      target -= n;
    }
  }
  sctx.restore();
  // needle at the head of the thread
  if(fP > 0 && fP < 1 && head){
    const ang = Math.atan2(headDir[1], headDir[0]);
    sctx.save(); sctx.translate(head[0], head[1]); sctx.rotate(ang);
    sctx.strokeStyle = "#e8e8ee"; sctx.lineWidth = 2.2;
    sctx.beginPath(); sctx.moveTo(2, 0); sctx.lineTo(20, 0); sctx.stroke();
    sctx.fillStyle = "#cfd0d8";
    sctx.beginPath(); sctx.ellipse(4, 0, 3.5, 2, 0, 0, 6.3); sctx.fill();
    sctx.restore();
  }
  return fP;
}
function sewLoop(ts){
  if(!sewT0) sewT0 = ts;
  const t = (ts - sewT0) / 1000;
  const p = drawStitches(t);
  if(p >= 1 && !sewDone){
    sewDone = true;
    $("#sewNote").classList.add("on");
    $("#threadBtn").classList.remove("hidden");
    $("#threadBtn").classList.add("fade");
    sfx.bell();
    const a = $("#app").getBoundingClientRect();
    const h = $("#hoopScene").getBoundingClientRect();
    burst(h.left - a.left + h.width / 2, h.top - a.top + h.height * .45, 30, ["#ef6a8c","#f5b942","#f7c9d4"], 7, true);
  }
  if(current === "thread" && p < 1) sewRAF = requestAnimationFrame(sewLoop);
  else sewRAF = null;
}
function startSew(){
  if(sewRAF) cancelAnimationFrame(sewRAF);
  sewDone = false; sewT0 = 0;
  $("#sewNote").classList.remove("on");
  $("#threadBtn").classList.add("hidden");
  $("#threadBtn").classList.remove("fade");
  sizeStitch();
  buildSew();
  sewRAF = requestAnimationFrame(sewLoop);
}
ENTER.thread = () => setTimeout(startSew, 350);
$("#hoopScene").addEventListener("click", () => { sfx.click(); startSew(); });

/* ================= finale ================= */
ENTER.finale = () => { rain(70, ["#ef6a8c","#f5b942","#f7c9d4","#a78bfa"]); sfx.sparkle(); };
$("#replayBtn").addEventListener("click", () => {
  stack = [];
  show("cover");
});

/* ================= init ================= */
function fillText(){
  $("#coverHey").innerHTML = "hey " + CONFIG.name + " \u2665";
  $("#surName").textContent = "Happy birthday, " + CONFIG.name + "!";
  $("#treeName").textContent = "Happy Birthday, " + CONFIG.name + "!";
  $("#treeSub").textContent = CONFIG.subtitle;
  $("#balDone").textContent = "happy birthday, " + CONFIG.name + " !";
  $("#reasonsFor").textContent = "for " + CONFIG.name + "'s birthday";
  $("#sealedWhen").textContent = "don't open before " + CONFIG.date;
  $("#kicker").textContent = "One Red Thread";
  $("#labelName").textContent = "Happy birthday " + CONFIG.name + "!";
  $("#labelFrom").textContent = "one thread, from by " + CONFIG.from + " \u2665";
  $("#threadTitle").innerHTML = `From By ${CONFIG.from} \u{1F48C},<br>by <span class="hl2">hand</span>`;
  $("#sewNote").textContent = "\u2764\uFE0F sewn for " + CONFIG.name;
  $("#finaleName").innerHTML = `Happy<br><span class="pinkw">Birthday</span>,<br>${CONFIG.name} \u2665`;
  $("#finaleSig").textContent = "one red thread, from by " + CONFIG.from;
}
$("#backBtn").addEventListener("click", () => { sfx.click(); goBack(); });
$("#soundBtn").addEventListener("click", () => {
  soundOn = !soundOn;
  $("#soundBtn .ico").innerHTML = soundOn
    ? '<path d="M2 6h3l4-3v10L5 10H2z" fill="currentColor"/><path d="M11 5.5a4 4 0 0 1 0 5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
    : '<path d="M2 6h3l4-3v10L5 10H2z" fill="currentColor"/><path d="M11 6l4 4M15 6l-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
  if(soundOn) sfx.click();
});
window.addEventListener("resize", () => { sizeFx(); if(current === "thread"){ sizeStitch(); buildSew(); } });

function init(){
  sizeFx();
  fillText();
  buildReasons();
  buildPhotos();
  // cake stars
  const stars = $("#cakeStars");
  for(let i = 0; i < 20; i++){
    const s = el("i");
    s.style.left = (Math.random() * 100) + "%";
    s.style.top = (Math.random() * 70) + "%";
    s.style.animationDelay = (-Math.random() * 2.6) + "s";
    stars.appendChild(s);
  }
  // big surprise letters
  const sur = $("#bigSurprise");
  const surCols = ["#ef6a8c","#f2a93b","#7ec8b4","#a78bfa","#5aa9e6","#f2748f","#e8557e","#7ec8b4"];
  "SURPRISE".split("").forEach((ch, i) => {
    const b = el("b", null, ch);
    b.style.background = surCols[i % surCols.length];
    b.style.animationDelay = (i * .07) + "s";
    b.style.setProperty("--r", ((i % 2 ? 1 : -1) * (2 + (i * 3) % 5)) + "deg");
    sur.appendChild(b);
  });
  $("#yearCount").textContent = "1 of " + CONFIG.photos.length + " memories";
  // generic navigation buttons
  $$("[data-go]").forEach(b => b.addEventListener("click", () => { sfx.click(); show(b.dataset.go); }));
  $("#app").dataset.theme = "light";
  const hash = (location.hash || "").replace("#", "");
  if(hash && ORDER.includes(hash)){
    current = "cover";
    $("#s-cover").classList.add("active");
    show(hash);
  } else {
    $("#s-cover").classList.add("active");
  }
  syncChrome();
}
init();
