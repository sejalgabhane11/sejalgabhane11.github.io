document.documentElement.classList.add("js");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Rotating roles ---------- */
const roles = ["UI/UX designer", "Java developer", "IoT tinkerer", "cyber security learner"];
const roleEl = document.getElementById("role");
let r = 0;
setInterval(() => {
  roleEl.classList.add("out");
  setTimeout(() => {
    r = (r + 1) % roles.length;
    roleEl.textContent = roles[r];
    roleEl.parentElement.classList.toggle("long", roles[r].length > 18);
    roleEl.classList.remove("out");
  }, 300);
}, 2600);

/* ---------- Particle network background ---------- */
const canvas = document.getElementById("bg");
const ctx = canvas.getContext("2d");
let W, H, pts = [];
const mouse = { x: -999, y: -999 };

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const count = Math.min(90, Math.floor((W * H) / 16000));
  pts = Array.from({ length: count }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4,
    s: Math.random() * 1.6 + .6
  }));
}
function frame() {
  ctx.clearRect(0, 0, W, H);
  for (const p of pts) {
    p.x += p.vx; p.y += p.vy;
    if (p.x < 0 || p.x > W) p.vx *= -1;
    if (p.y < 0 || p.y > H) p.vy *= -1;
    // gently push away from the cursor
    const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
    if (d < 120) { p.x += dx / d * 1.2; p.y += dy / d * 1.2; }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.s, 0, 6.283);
    ctx.fillStyle = "rgba(180,200,255,.8)";
    ctx.fill();
  }
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      if (d < 130) {
        ctx.strokeStyle = `rgba(130,160,255,${(1 - d / 130) * .35})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
      }
    }
  }
  requestAnimationFrame(frame);
}
resize();
addEventListener("resize", resize);
if (!reduce) frame();

/* ---------- Cursor glow ---------- */
const glow = document.getElementById("glow");
addEventListener("pointermove", (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
});
addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; });

/* ---------- Scroll reveal ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("show"); io.unobserve(en.target); }
  });
}, { threshold: .15 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

/* ---------- Timeline line fills as you scroll ---------- */
const tl = document.getElementById("timeline");
const fill = document.createElement("span");
fill.className = "fill";
tl.prepend(fill);
function updateFill() {
  const box = tl.getBoundingClientRect();
  const progress = Math.min(Math.max((innerHeight * .6 - box.top) / box.height, 0), 1);
  fill.style.height = progress * 100 + "%";
}
addEventListener("scroll", updateFill, { passive: true });
updateFill();

/* ---------- Tilt featured project scenes ---------- */
document.querySelectorAll(".feat").forEach((card) => {
  const scene = card.querySelector(".scene");
  card.addEventListener("pointermove", (e) => {
    const b = scene.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
    scene.style.setProperty("--ry", x * 14 + "deg");
    scene.style.setProperty("--rx", -y * 14 + "deg");
  });
  card.addEventListener("pointerleave", () => {
    scene.style.setProperty("--rx", "0deg"); scene.style.setProperty("--ry", "0deg");
  });
});

/* ---------- Door sounds (synthesised with the Web Audio API, no files needed) ---------- */
let actx, soundOn = true;
function audio() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === "suspended") actx.resume();
  return actx;
}
function burst(ctx, t, dur, type, freq, gain) {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(ctx.destination);
  s.start(t); s.stop(t + dur);
}
function creak(ctx, t, dur, f0, f1, gain) {
  const o = ctx.createOscillator(); o.type = "sawtooth";
  o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur);
  const lfo = ctx.createOscillator();
  lfo.frequency.setValueAtTime(14, t); lfo.frequency.linearRampToValueAtTime(30, t + dur);
  const lg = ctx.createGain(); lg.gain.value = 22;
  lfo.connect(lg).connect(o.frequency);
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 7;
  bp.frequency.setValueAtTime(650, t); bp.frequency.linearRampToValueAtTime(1300, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + dur * 0.15);
  g.gain.setValueAtTime(gain, t + dur * 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(bp).connect(g).connect(ctx.destination);
  o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur);
}
function thud(ctx, t) {
  const o = ctx.createOscillator(); o.type = "sine";
  o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.4);
  burst(ctx, t, 0.12, "lowpass", 900, 0.5);
  burst(ctx, t, 0.05, "highpass", 2500, 0.35);
}
function playDoor(opening) {
  if (!soundOn) return;
  const ctx = audio(), t = ctx.currentTime + 0.02;
  if (opening) {
    burst(ctx, t, 0.04, "highpass", 3000, 0.6);            // latch click
    burst(ctx, t + 0.03, 0.06, "bandpass", 1800, 0.4);
    creak(ctx, t + 0.08, 0.95, 170, 300, 0.12);            // hinge creak
    burst(ctx, t + 0.2, 0.9, "lowpass", 600, 0.05);        // air movement
  } else {
    creak(ctx, t, 0.7, 300, 170, 0.1);
    thud(ctx, t + 0.86);                                    // slam as the door shuts
  }
}
const sndBtn = document.getElementById("snd");
sndBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  sndBtn.textContent = soundOn ? "Sound on" : "Sound off";
  sndBtn.setAttribute("aria-pressed", soundOn);
});

/* ---------- Doors: build the leaf details, then open/close with sound ---------- */
document.querySelectorAll(".door").forEach((door) => {
  const front = door.querySelector(".front");
  ["panel p1", "panel p2", "hinge h1", "hinge h2", "knob"].forEach((cls) => {
    const i = document.createElement("i");
    i.className = cls;
    front.append(i);
  });
  const toggle = () => {
    const open = door.classList.toggle("open");
    door.setAttribute("aria-expanded", open);
    playDoor(open);
    if (!open) {
      setTimeout(() => {
        door.classList.add("slam");
        setTimeout(() => door.classList.remove("slam"), 300);
      }, 880);
    }
  };
  door.addEventListener("click", toggle);
  door.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
  });
});

/* ---------- Local time ---------- */
const clock = document.getElementById("clock");
const tick = () => {
  clock.textContent = "Local time " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};
tick(); setInterval(tick, 30000);

/* ---------- Mobile menu ---------- */
const burger = document.getElementById("burger");
const menu = document.getElementById("menu");
burger.addEventListener("click", () => {
  const show = menu.classList.toggle("show");
  burger.setAttribute("aria-expanded", show);
});
menu.addEventListener("click", () => menu.classList.remove("show"));

/* ---------- Contact form opens the visitor's email app ---------- */
const EMAIL = "sejalpgabhane@gmail.com";
document.getElementById("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const need = document.getElementById("need").value;
  const msg = document.getElementById("msg").value;
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(need)}&body=${encodeURIComponent(msg)}`;
  document.getElementById("note").textContent = "Your email app has opened. Press send there and I'll reply soon.";
});

/* ---------- Projects from GitHub ---------- */
const GITHUB_USER = "sejalgabhane11";
// Shown if GitHub can't be reached. Edit or add your own.
const fallbackProjects = [];
const grid = document.getElementById("projectGrid");

function pretty(name) { return name.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase()); }
/* animated "model" shown on each project card */
function modelFor(p) {
  const t = `${p.name} ${p.description || ""}`.toLowerCase().replace(/[-_]/g, " ");
  if (/chat|bot|ollama/.test(t)) return "chat";
  if (/login|auth|lock|shield|secure|password/.test(t)) return "shield";
  if (/\bai\b|\bml\b|upsc|gpt|neural|learning/.test(t)) return "neural";
  if (/stump|monitor|sensor|iot|camera|track|detect/.test(t)) return "radar";
  if (/streamlit|dashboard|chart|data|analy/.test(t)) return "chart";
  if (/html|css|javascript/i.test(p.language || "")) return "browser";
  return "cube";
}
function modelSVG(type) {
  const wrap = (cls, inner) => `<svg class="${cls}" viewBox="0 0 200 124" aria-hidden="true">${inner}</svg>`;
  if (type === "chat") return wrap("chat",
    '<rect class="b b1" x="18" y="14" width="104" height="32" rx="14"/><rect class="ln" x="34" y="27" width="56" height="6" rx="3"/>' +
    '<rect class="b b2" x="78" y="62" width="104" height="32" rx="14"/><g class="dots"><circle cx="110" cy="78" r="4"/><circle cx="130" cy="78" r="4"/><circle cx="150" cy="78" r="4"/></g>');
  if (type === "shield") return wrap("sh",
    '<circle class="ring" cx="100" cy="62" r="42"/><path class="shield" d="M100 12 L148 30 V62 C148 88 128 106 100 114 C72 106 52 88 52 62 V30 Z"/><path class="tick" d="M78 62 L95 78 L124 46"/>');
  if (type === "neural") {
    const L = [[30, [28, 62, 96]], [100, [16, 46, 78, 108]], [170, [40, 84]]];
    let lines = "", dots = "", n = 0;
    L.forEach(([x, ys], i) => {
      ys.forEach((y) => {
        if (L[i + 1]) L[i + 1][1].forEach((y2) => (lines += `<line x1="${x}" y1="${y}" x2="${L[i + 1][0]}" y2="${y2}"/>`));
        dots += `<circle cx="${x}" cy="${y}" r="5" style="animation-delay:${(n++ * 0.18).toFixed(2)}s"/>`;
      });
    });
    return wrap("net", lines + dots);
  }
  if (type === "radar") return wrap("radar",
    '<circle class="r" cx="100" cy="62" r="20"/><circle class="r" cx="100" cy="62" r="40"/><circle class="r" cx="100" cy="62" r="58"/>' +
    '<g class="sweep"><path d="M100 62 L100 4 A58 58 0 0 1 150 33 Z"/></g>' +
    '<circle class="blip" cx="130" cy="40" r="4"/><circle class="blip" cx="76" cy="84" r="4" style="animation-delay:1s"/><circle class="blip" cx="118" cy="92" r="4" style="animation-delay:2s"/>');
  if (type === "chart") return wrap("chart",
    '<rect x="30" y="20" width="22" height="90" rx="4"/><rect x="62" y="20" width="22" height="90" rx="4"/><rect x="94" y="20" width="22" height="90" rx="4"/><rect x="126" y="20" width="22" height="90" rx="4"/><rect x="158" y="20" width="22" height="90" rx="4"/>');
  if (type === "browser") return wrap("web",
    '<rect class="win" x="24" y="14" width="152" height="98" rx="10"/><line x1="24" y1="36" x2="176" y2="36"/>' +
    '<circle class="bar-d" cx="38" cy="25" r="3"/><circle class="bar-d" cx="50" cy="25" r="3"/><circle class="bar-d" cx="62" cy="25" r="3"/>' +
    '<rect class="sk" x="38" y="50" width="100" height="8" rx="4"/><rect class="sk" x="38" y="68" width="124" height="8" rx="4"/><rect class="sk" x="38" y="86" width="70" height="8" rx="4"/>');
  return '<div class="cube-wrap"><div class="cube"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>';
}

function renderProjects(list) {
  if (!list.length) {
    document.getElementById("moreBlock").hidden = true;
    return;
  }
  grid.innerHTML = "";
  list.forEach((p) => {
    const a = document.createElement("a");
    a.className = "card reveal";
    a.href = p.homepage || p.html_url;
    a.target = "_blank"; a.rel = "noopener";
    const h = document.createElement("h3"); h.textContent = pretty(p.name);
    const d = document.createElement("p"); d.textContent = p.description || "View the code on GitHub.";
    const t = document.createElement("span"); t.className = "tag"; t.textContent = p.language || "Code";
    const m = document.createElement("div");
    m.className = "model";
    m.innerHTML = modelSVG(modelFor(p));
    a.append(m, h, d, t);
    a.addEventListener("pointermove", (e) => {
      const b = a.getBoundingClientRect();
      a.style.setProperty("--mx", e.clientX - b.left + "px");
      a.style.setProperty("--my", e.clientY - b.top + "px");
      const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      m.style.setProperty("--ry", x * 24 + "deg");
      m.style.setProperty("--rx", -y * 24 + "deg");
    });
    grid.append(a);
    io.observe(a);
  });
}
fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`)
  .then((res) => { if (!res.ok) throw new Error(res.status); return res.json(); })
  .then((repos) => {
    const own = repos.filter((p) => !p.fork && p.name.toLowerCase() !== GITHUB_USER);
    const featuredRes = [];
    document.querySelectorAll(".feat[data-match]").forEach((card) => {
      const re = new RegExp(card.dataset.match, "i");
      featuredRes.push(re);
      const repo = own.find((p) => re.test(p.name));
      if (repo) card.querySelector("a.repo").href = repo.html_url; // link to the real repo
    });
    renderProjects(own.filter((p) => !featuredRes.some((re) => re.test(p.name))).slice(0, 9));
  })
  .catch(() => renderProjects(fallbackProjects));

document.getElementById("year").textContent = new Date().getFullYear();


/* ---------- Dancing name: letters jump and sway when the cursor is near ---------- */
(function () {
  const el = document.getElementById("dance");
  if (!el) return;
  const text = el.textContent;
  el.textContent = "";
  const letters = [...text].map((c, i, arr) => {
    const s = document.createElement("span");
    s.className = "ch" + (c === " " ? " sp" : "");
    s.textContent = c === " " ? "\u00A0" : c;
    s.style.setProperty("--t", (i / (arr.length - 1)).toFixed(2));
    s.setAttribute("aria-hidden", "true");
    el.append(s);
    return s;
  });
  if (reduce) return;
  const RADIUS = 150;
  function dance(x, y) {
    const box = el.getBoundingClientRect();
    letters.forEach((s, i) => {
      const cx = box.left + s.offsetLeft + s.offsetWidth / 2;
      const cy = box.top + s.offsetTop + s.offsetHeight / 2;
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
      const f = Math.max(0, 1 - d / RADIUS);
      if (f === 0) { s.style.transform = ""; return; }
      const dir = i % 2 ? 1 : -1;               // neighbours swing opposite ways
      s.style.transform =
        `translateY(${-f * 34}px) rotate(${dir * f * 20}deg) scale(${1 + f * 0.3})`;
    });
  }
  addEventListener("pointermove", (e) => dance(e.clientX, e.clientY));
  addEventListener("pointerleave", () => letters.forEach((s) => (s.style.transform = "")));
  el.addEventListener("pointerleave", () => letters.forEach((s) => (s.style.transform = "")));
})();

/* ---------- Photo: black and white, colour only around the cursor ---------- */
(function () {
  const img = document.querySelector(".hero-photo");
  if (!img) return;
  const box = document.createElement("div");
  box.className = "photo";
  img.before(box);
  box.append(img);
  const colour = img.cloneNode();
  colour.className = "color";
  colour.alt = "";
  colour.setAttribute("aria-hidden", "true");
  box.append(colour);
  box.addEventListener("pointermove", (e) => {
    const b = box.getBoundingClientRect();
    box.style.setProperty("--mx", e.clientX - b.left + "px");
    box.style.setProperty("--my", e.clientY - b.top + "px");
  });
})();