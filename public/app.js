/* app.js – Kemikollen. Granska kemiska påståenden i reklam, värdera källor och ta
   ställning i frågor om miljö och hälsa. Kemi åk 7–9 (Lgr22 KE.7-9.2.3).
   Each task has its own picture drawn in code on a canvas; Kotten is Skolappar's
   mascot (public/kotten/*.svg). No speech synthesis – only pre-recorded mp3 files
   through window.__rost. */
(function () {
'use strict';
const D = window.LF;
const $ = (s) => document.querySelector(s);

const S = { niva: 0, i: 0, stjarnor: [0, 0, 0], fel: 0, klar: false, ljud: true, ratt: false };

function tala(text) {
  if (!S.ljud || !text) return;
  if (window.__rost && window.__rost(text)) return;
  console.warn('saknar mp3:', text);
}
function skicka(ev, extra) {
  if (window.skolappar && window.skolappar.event) window.skolappar.event(ev, extra);
}

/* A new order every time a task is shown (Fisher–Yates); the buttons keep the
   answer's index in data.js, so the right one is still known. */
function blanda(lista) {
  const ut = lista.slice();
  for (let i = ut.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = ut[i]; ut[i] = ut[j]; ut[j] = t;
  }
  return ut;
}

/* ---------- Kotten: Skolappar's mascot, one picture per expression ---------- */
const KOTTEN = { hej: 'Kotten vinkar', granskar: 'Kotten granskar', godkand: 'Kotten nickar', jublar: 'Kotten jublar' };
Object.keys(KOTTEN).forEach(function (k) { const im = new Image(); im.src = 'kotten/' + k + '.svg'; });
function kotten(el, uttryck, hoppa) {
  const src = 'kotten/' + uttryck + '.svg';
  if (el.getAttribute('src') !== src) el.setAttribute('src', src);
  if (el.id !== 'kotte') el.setAttribute('alt', KOTTEN[uttryck]);
  if (hoppa) {
    el.classList.remove('hopp');
    void el.offsetWidth; /* restart the animation */
    el.classList.add('hopp');
  }
}

/* ---------- canvas ---------- */
/* Every picture is drawn in a 400 × 280 box, scaled to fit the scene. Kotten stands in the
   scene's bottom-right corner, and the picture is fitted into the space beside or above it. */
const VW = 400, VH = 280;
const BAKGRUND = { reklam: '#F7EFE2', kalla: '#EEF3F2', risk: '#F5EFE3' };
let duk, ctx, scen, kotte;
let skala = 1; /* CSS px per unit of the 400 × 280 box */

function layout() {
  if (!scen || !ctx) return;
  const w = scen.clientWidth, h = scen.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
  if (duk.width !== bw) duk.width = bw;
  if (duk.height !== bh) duk.height = bh;
  /* Kotten: as big as the scene allows, at least 72 px */
  const ks = Math.round(Math.min(h - 8, Math.max(72, Math.min(h * 0.62, w * 0.24, 190))));
  kotte.style.width = ks + 'px';
  kotte.style.height = ks + 'px';
  /* Kotten beside the picture (wide scenes) or below it (tall scenes), whichever lets
     the picture be bigger */
  const fri = w - ks * 0.9, friH = h - ks * 0.9;
  const sBredvid = Math.min(fri / VW, h / VH), sUnder = Math.min(w / VW, friH / VH);
  let s, ox, oy;
  if (sUnder > sBredvid) {
    s = sUnder;
    ox = (w - VW * s) / 2;
    oy = Math.max(0, (friH - VH * s) / 2);
  } else {
    s = sBredvid;
    ox = Math.max(0, Math.min((w - VW * s) / 2, fri - VW * s));
    oy = (h - VH * s) / 2;
  }
  skala = s;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = BAKGRUND[niva().scen] || '#F7EFE2';
  ctx.fillRect(0, 0, w, h);
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const sc = SCENER[uppgift().bild];
  if (sc) sc.rita();
}

/* ---------- drawing helpers (in the 400 × 280 box) ---------- */
const INK = '#2C2A26';
function fyll(f) { ctx.fillStyle = f; ctx.fill(); }
function linje(f, b) { ctx.strokeStyle = f; ctx.lineWidth = b || 2; ctx.stroke(); }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function cirkel(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function streck(x1, y1, x2, y2, f, b) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); linje(f, b); }

/* text that shrinks until it fits maxW */
function text(t, x, y, storlek, farg, maxW, justering) {
  let s = storlek;
  ctx.font = '700 ' + s + 'px system-ui, sans-serif';
  while (maxW && s > 9 && ctx.measureText(t).width > maxW) {
    s -= 1;
    ctx.font = '700 ' + s + 'px system-ui, sans-serif';
  }
  ctx.fillStyle = farg || INK;
  ctx.textAlign = justering || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t, x, y);
}

/* a label on a light card, centred at (x, y) */
function etikett(t, x, y, maxW) {
  /* at least 13 CSS px when the picture is drawn small (a phone) */
  const fs = klamp(13 / skala, 17, 22);
  ctx.font = '700 ' + fs + 'px system-ui, sans-serif';
  const bredd = Math.min((maxW || 130) * (fs > 17 ? 1.12 : 1), ctx.measureText(t).width + 16);
  const hojd = fs + 9;
  rr(x - bredd / 2, y - hojd / 2, bredd, hojd, hojd / 2); fyll('#FFFDF7'); linje('#C9BBA2', 1.5);
  text(t, x, y + 1, fs, '#3E4A42', bredd - 10);
}

function klamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

/* speech bubble whose tail points at the speaker (tx, ty); outlines drawn first and
   wide, fills on top, so the tail and the bubble share one outline */
function bubbla(x, y, w, h, farg, tx, ty, kant) {
  const r = Math.min(18, h * 0.3);
  let svans = null;
  if (tx != null) {
    let bx, by, lodrat;
    if (ty > y + h) { by = y + h - 3; bx = klamp(tx, x + r + 12, x + w - r - 12); lodrat = false; }
    else if (ty < y) { by = y + 3; bx = klamp(tx, x + r + 12, x + w - r - 12); lodrat = false; }
    else if (tx < x) { bx = x + 3; by = klamp(ty, y + r + 8, y + h - r - 8); lodrat = true; }
    else { bx = x + w - 3; by = klamp(ty, y + r + 8, y + h - r - 8); lodrat = true; }
    const len = Math.hypot(tx - bx, ty - by) || 1;
    const L = Math.min(len - 6, 42);
    const ax = bx + (tx - bx) / len * L, ay = by + (ty - by) / len * L;
    svans = lodrat ? [bx, by - 9, ax, ay, bx, by + 9] : [bx - 9, by, ax, ay, bx + 9, by];
  }
  function form(tjock) {
    ctx.lineWidth = tjock;
    if (svans) {
      ctx.beginPath(); ctx.moveTo(svans[0], svans[1]); ctx.lineTo(svans[2], svans[3]); ctx.lineTo(svans[4], svans[5]); ctx.closePath();
      if (tjock) ctx.stroke(); else ctx.fill();
    }
    rr(x, y, w, h, r);
    if (tjock) ctx.stroke(); else ctx.fill();
  }
  ctx.strokeStyle = kant || 'rgba(60,50,40,.35)';
  form(4);
  ctx.fillStyle = farg;
  form(0);
}

/* thought bubble: a cloud with small circles leading down to (tx, ty) */
function tanke(x, y, w, h, tx, ty) {
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = 'rgba(60,50,40,.35)'; ctx.lineWidth = 2;
  rr(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
  const bx = x + w / 2, by = y + h;
  [0.35, 0.65].forEach(function (f, k) {
    cirkel(bx + (tx - bx) * f, by + (ty - by) * f, 6 - k * 2); ctx.fill(); ctx.stroke();
  });
}

/* a person: x = centre, y = feet, h = height. opts: hy (skin), har (hair), anon, arg, rock (lab coat) */
function person(x, y, h, troja, opts) {
  opts = opts || {};
  const hr = h * 0.13, hy = y - h + hr;
  const kropp = opts.rock ? '#FFFFFF' : troja;
  /* legs */
  rr(x - h * 0.13, y - h * 0.33, h * 0.11, h * 0.33, h * 0.04); fyll('#4B5563');
  rr(x + h * 0.02, y - h * 0.33, h * 0.11, h * 0.33, h * 0.04); fyll('#4B5563');
  /* arms */
  const arm = opts.arm || 'ner';
  ctx.lineCap = 'round';
  streck(x - h * 0.17, y - h * 0.66, x - h * 0.27, arm === 'upp' ? y - h * 0.86 : y - h * 0.42, kropp, h * 0.08);
  streck(x + h * 0.17, y - h * 0.66, arm === 'fram' ? x + h * 0.38 : x + h * 0.27, arm === 'fram' ? y - h * 0.58 : y - h * 0.42, kropp, h * 0.08);
  /* body */
  rr(x - h * 0.19, y - h * 0.72, h * 0.38, h * 0.44, h * 0.09); fyll(kropp);
  if (opts.rock) { linje('#C9C2B2', 1.5); streck(x, y - h * 0.70, x, y - h * 0.30, '#C9C2B2', 1.5); }
  /* head */
  if (opts.anon) {
    cirkel(x, hy, hr); fyll('#A9A399');
    text('?', x, hy + 1, hr * 1.4, '#FFFDF7');
    return;
  }
  cirkel(x, hy, hr); fyll(opts.hy || '#EBC29C');
  ctx.beginPath(); ctx.arc(x, hy - hr * 0.15, hr * 1.02, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); fyll(opts.har || '#5B3A22');
  cirkel(x - hr * 0.38, hy + hr * 0.12, hr * 0.12); fyll(INK);
  cirkel(x + hr * 0.38, hy + hr * 0.12, hr * 0.12); fyll(INK);
  if (opts.arg) {
    streck(x - hr * 0.62, hy - hr * 0.22, x - hr * 0.2, hy - hr * 0.05, INK, 1.8);
    streck(x + hr * 0.62, hy - hr * 0.22, x + hr * 0.2, hy - hr * 0.05, INK, 1.8);
    ctx.beginPath(); ctx.arc(x, hy + hr * 0.75, hr * 0.32, Math.PI * 1.15, Math.PI * 1.85);
  } else {
    ctx.beginPath(); ctx.arc(x, hy + hr * 0.30, hr * 0.32, Math.PI * 0.2, Math.PI * 0.8);
  }
  linje(INK, 1.8);
}

/* a drop shape that lies in a pan: rounder, bottom at y */
function klick(x, y, r, farg) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2.2);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 1.2, x + r * 1.1, y, x, y);
  ctx.bezierCurveTo(x - r * 1.1, y, x - r * 0.9, y - r * 1.2, x, y - r * 2.2);
  ctx.closePath(); fyll(farg); linje('rgba(40,60,70,.35)', 1);
}

function forstoringsglas(x, y, r, farg) {
  cirkel(x, y, r); fyll('rgba(255,255,255,.45)'); linje(farg || '#A6532F', 5);
  streck(x + r * 0.72, y + r * 0.72, x + r * 1.45, y + r * 1.45, farg || '#A6532F', 7);
}

function bock(x, y, s, farg) {
  ctx.beginPath(); ctx.moveTo(x - s * 0.5, y); ctx.lineTo(x - s * 0.12, y + s * 0.4); ctx.lineTo(x + s * 0.55, y - s * 0.45);
  linje(farg || '#2F8A57', s * 0.22);
}
function kryss(x, y, s, farg) {
  streck(x - s * 0.42, y - s * 0.42, x + s * 0.42, y + s * 0.42, farg || '#C9453D', s * 0.22);
  streck(x + s * 0.42, y - s * 0.42, x - s * 0.42, y + s * 0.42, farg || '#C9453D', s * 0.22);
}
function pil(x1, y1, x2, y2, farg) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  streck(x1, y1, x2, y2, farg, 3);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 11 * Math.cos(a - 0.45), y2 - 11 * Math.sin(a - 0.45));
  ctx.lineTo(x2 - 11 * Math.cos(a + 0.45), y2 - 11 * Math.sin(a + 0.45));
  ctx.closePath(); fyll(farg);
}

/* bar chart inside a box */
function diagram(x, y, w, h, farger) {
  streck(x, y + h, x + w, y + h, '#9AA48C', 2);
  const hojd = [0.45, 0.72, 0.6, 0.9];
  hojd.forEach(function (v, k) {
    rr(x + w * (0.06 + k * 0.24), y + h - h * v, w * 0.17, h * v, 2); fyll((farger || [])[k] || (k === 3 ? '#A6532F' : '#8FB7A0'));
  });
}

/* hazard pictogram: red diamond with an exclamation mark */
function faromarkning(x, y, s) {
  ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath();
  fyll('#FFFFFF'); linje('#C9453D', s * 0.16);
  text('!', x, y + 1, s * 1.15, INK);
}

/* ---------- things ---------- */
/* phone with a post, returns the screen's box */
function telefon(x, y, w, h) {
  rr(x, y, w, h, 18); fyll('#3B3833');
  const sx = x + 7, sy = y + 16, sw = w - 14, sh = h - 32;
  rr(sx, sy, sw, sh, 10); fyll('#FFFDF7');
  cirkel(sx + 16, sy + 16, 9); fyll('#DCE6CF');
  rr(sx + 30, sy + 10, sw * 0.5, 6, 3); fyll('#C9C2B2');
  rr(sx + 30, sy + 20, sw * 0.32, 5, 3); fyll('#C9C2B2');
  /* likes under the picture */
  const ly = sy + sh - 24;
  ctx.beginPath();
  const hx = sx + 16, hy = ly + 2;
  ctx.moveTo(hx, hy + 6); ctx.bezierCurveTo(hx - 10, hy - 2, hx - 4, hy - 9, hx, hy - 3);
  ctx.bezierCurveTo(hx + 4, hy - 9, hx + 10, hy - 2, hx, hy + 6); fyll('#D2553F');
  rr(sx + 30, ly - 3, sw * 0.5, 6, 3); fyll('#C9C2B2');
  rr(sx + 30, ly + 8, sw * 0.34, 5, 3); fyll('#C9C2B2');
  return { x: sx, y: sy + 34, w: sw, h: sh - 66 };
}

/* bottle: cx = centre, by = bottom */
function flaska(cx, by, w, h, farg, lock) {
  rr(cx - w * 0.17, by - h - 12, w * 0.34, 16, 4); fyll(lock || '#6E96A8');
  rr(cx - w * 0.24, by - h + 2, w * 0.48, 14, 5); fyll(farg);
  rr(cx - w / 2, by - h + 12, w, h - 12, w * 0.22); fyll(farg);
  rr(cx - w * 0.36, by - h * 0.62, w * 0.72, h * 0.36, 5); fyll('#FFFDF7');
  rr(cx - w * 0.24, by - h * 0.53, w * 0.48, 4, 2); fyll('#7C8F5A');
  rr(cx - w * 0.18, by - h * 0.43, w * 0.36, 3, 2); fyll('#B9B09C');
}
function paket(cx, by, w, h) {
  rr(cx - w / 2, by - h, w, h, 6); fyll('#E7C98A');
  ctx.beginPath(); ctx.moveTo(cx - w / 2, by - h + 14); ctx.lineTo(cx + w / 2, by - h + 14); linje('#C9A462', 2);
  /* a leaf */
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.22, by - h * 0.25);
  ctx.quadraticCurveTo(cx - w * 0.26, by - h * 0.72, cx + w * 0.24, by - h * 0.72);
  ctx.quadraticCurveTo(cx + w * 0.2, by - h * 0.25, cx - w * 0.22, by - h * 0.25);
  fyll('#6E9F57');
  streck(cx - w * 0.22, by - h * 0.25, cx + w * 0.12, by - h * 0.6, '#4F7F3E', 2);
}
function sprayflaska(cx, by, w, h) {
  rr(cx - w / 2, by - h * 0.72, w, h * 0.72, 10); fyll('#7FB3D5');
  rr(cx - w * 0.3, by - h * 0.86, w * 0.6, h * 0.16, 4); fyll('#3F6E8C');
  ctx.beginPath(); ctx.moveTo(cx - w * 0.3, by - h * 0.86); ctx.lineTo(cx - w * 0.62, by - h * 0.95); ctx.lineTo(cx - w * 0.62, by - h); ctx.lineTo(cx + w * 0.3, by - h); ctx.lineTo(cx + w * 0.3, by - h * 0.86); ctx.closePath(); fyll('#3F6E8C');
  rr(cx + w * 0.04, by - h * 0.86, w * 0.12, h * 0.12, 3); fyll('#2E5068');
  rr(cx - w * 0.36, by - h * 0.5, w * 0.72, h * 0.26, 4); fyll('#FFFDF7');
  /* sparkle: it cleans */
  if (w > 30) text('✦', cx - w * 0.9, by - h * 0.95, 14, '#7FB3D5');
}
function tub(cx, by, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, by - h); ctx.lineTo(cx + w / 2, by - h);
  ctx.lineTo(cx + w * 0.38, by - 14); ctx.lineTo(cx - w * 0.38, by - 14); ctx.closePath(); fyll('#E3A6A0');
  rr(cx - w * 0.52, by - h - 5, w * 1.04, 8, 2); fyll('#C77E77');
  rr(cx - w * 0.2, by - 15, w * 0.4, 15, 3); fyll('#FFFFFF'); linje('#C9C2B2', 1.5);
  rr(cx - w * 0.3, by - h * 0.7, w * 0.6, h * 0.3, 4); fyll('#FFFDF7');
}
function burk(cx, by, w, h) {
  rr(cx - w / 2, by - h + 14, w, h - 14, 10); fyll('#E8D2A8');
  rr(cx - w * 0.54, by - h, w * 1.08, 18, 5); fyll('#A6532F');
  rr(cx - w * 0.38, by - h * 0.62, w * 0.76, h * 0.36, 5); fyll('#FFFDF7');
  rr(cx - w * 0.26, by - h * 0.52, w * 0.52, 4, 2); fyll('#A6532F');
}

function byggnad(cx, by, w, h) {
  const x = cx - w / 2, top = by - h * 0.74;
  rr(x, top, w, h * 0.74, 3); fyll('#E8DFD0'); linje('#B2A187', 2);
  ctx.beginPath(); ctx.moveTo(x - 8, top); ctx.lineTo(cx, by - h); ctx.lineTo(x + w + 8, top); ctx.closePath(); fyll('#B2A187');
  for (let k = 0; k < 4; k++) { rr(x + w * (0.1 + k * 0.22), top + 10, w * 0.1, h * 0.74 - 22, 3); fyll('#D6CBB6'); }
  rr(x - 4, by - 8, w + 8, 8, 2); fyll('#B2A187');
  rr(cx - w * 0.09, by - h * 0.3, w * 0.18, h * 0.3 - 8, 2); fyll('#8A6A3E');
  /* flag */
  streck(cx, by - h, cx, by - h - 26, '#6E6758', 2);
  ctx.beginPath(); ctx.moveTo(cx, by - h - 26); ctx.lineTo(cx + 22, by - h - 20); ctx.lineTo(cx, by - h - 14); ctx.closePath(); fyll('#3E6FA8');
}
function dokument(cx, by, w, h, medDiagram, rubrik) {
  const x = cx - w / 2, y = by - h;
  rr(x, y, w, h, 5); fyll('#FFFDF7'); linje('#B9AD96', 2);
  rr(x + w * 0.12, y + h * 0.09, w * 0.6, Math.max(4, h * 0.06), 3); fyll(rubrik || '#4F7A6A');
  for (let k = 0; k < 3; k++) { rr(x + w * 0.12, y + h * (0.22 + k * 0.09), w * (0.76 - k * 0.14), Math.max(3, h * 0.035), 2); fyll('#D8D2C4'); }
  if (medDiagram) diagram(x + w * 0.14, y + h * 0.55, w * 0.72, h * 0.34);
}
function bok(cx, by, w, h) {
  rr(cx - w / 2, by - h, w, h, 4); fyll('#4F7A6A');
  rr(cx - w / 2 + 8, by - h, 6, h, 1); fyll('#3C5E52');
  rr(cx - w * 0.22, by - h * 0.78, w * 0.56, h * 0.2, 3); fyll('#F2E6C9');
  rr(cx - w / 2 + 4, by - 8, w - 6, 6, 2); fyll('#FFFDF7');
  /* a flask on the cover */
  ctx.beginPath();
  const fx = cx + w * 0.06, fy = by - h * 0.18;
  ctx.moveTo(fx - 4, fy - 30); ctx.lineTo(fx + 4, fy - 30); ctx.lineTo(fx + 4, fy - 20); ctx.lineTo(fx + 14, fy); ctx.lineTo(fx - 14, fy); ctx.lineTo(fx - 4, fy - 20); ctx.closePath();
  fyll('#CFE3D8');
}
function butik(cx, by, w, h) {
  const x = cx - w / 2;
  rr(x, by - h * 0.7, w, h * 0.7, 3); fyll('#F2E6C9'); linje('#C9A87A', 2);
  for (let k = 0; k < 5; k++) {
    ctx.beginPath(); ctx.moveTo(x - 6 + k * (w + 12) / 5, by - h * 0.7);
    ctx.lineTo(x - 6 + (k + 1) * (w + 12) / 5, by - h * 0.7);
    ctx.lineTo(x - 6 + (k + 1) * (w + 12) / 5, by - h * 0.86);
    ctx.lineTo(x - 6 + k * (w + 12) / 5, by - h * 0.86); ctx.closePath();
    fyll(k % 2 ? '#FFFDF7' : '#D2553F');
  }
  rr(x - 6, by - h, w + 12, h * 0.15, 3); fyll('#B54A36');
  rr(x + w * 0.1, by - h * 0.56, w * 0.42, h * 0.3, 3); fyll('#CFE3EC');
  rr(x + w * 0.62, by - h * 0.5, w * 0.26, h * 0.5, 2); fyll('#8A6A3E');
  /* a price sign in the window */
  rr(x + w * 0.18, by - h * 0.5, w * 0.26, h * 0.16, 3); fyll('#E8B94A');
  text('%', x + w * 0.31, by - h * 0.42, h * 0.13, '#7A3A12');
}
function webbsida(cx, by, w, h) {
  const x = cx - w / 2, y = by - h;
  rr(x, y, w, h, 7); fyll('#FFFFFF'); linje('#9AA0A6', 2);
  rr(x, y, w, 16, [7, 7, 0, 0]); fyll('#D6DADF');
  [0, 1, 2].forEach(function (k) { cirkel(x + 9 + k * 9, y + 8, 3); fyll(['#E0796B', '#E8B94A', '#8FB7A0'][k]); });
  flaska(x + w * 0.3, by - 12, w * 0.24, h * 0.56, '#8FB7C9');
  /* price and a buy button */
  rr(x + w * 0.54, y + h * 0.36, w * 0.34, 7, 3); fyll('#C9C2B2');
  text('99 kr', x + w * 0.71, y + h * 0.55, 15, '#2C2A26', w * 0.4);
  rr(x + w * 0.54, y + h * 0.68, w * 0.36, 20, 8); fyll('#D2553F');
  /* cart on the button */
  const kx = x + w * 0.72, ky = y + h * 0.68 + 10;
  ctx.beginPath(); ctx.moveTo(kx - 9, ky - 5); ctx.lineTo(kx - 6, ky - 5); ctx.lineTo(kx - 3, ky + 3); ctx.lineTo(kx + 7, ky + 3); ctx.lineTo(kx + 9, ky - 3); ctx.lineTo(kx - 5, ky - 3);
  linje('#FFFFFF', 2);
}
function fabrik(cx, by, w, h) {
  const x = cx - w / 2;
  ctx.beginPath();
  ctx.moveTo(x, by); ctx.lineTo(x, by - h * 0.5);
  for (let k = 0; k < 3; k++) { ctx.lineTo(x + w * (k / 3 + 0.33), by - h * 0.72); ctx.lineTo(x + w * (k / 3 + 0.33), by - h * 0.5); }
  ctx.lineTo(x + w, by); ctx.closePath(); fyll('#C7B59A');
  rr(x + w * 0.08, by - h, w * 0.14, h * 0.55, 2); fyll('#9C8A70');
  cirkel(x + w * 0.2, by - h - 8, 8); fyll('rgba(160,160,160,.5)');
  cirkel(x + w * 0.32, by - h - 18, 11); fyll('rgba(160,160,160,.4)');
  for (let k = 0; k < 3; k++) { rr(x + w * (0.12 + k * 0.28), by - h * 0.36, w * 0.16, h * 0.16, 2); fyll('#F2E6C9'); }
}
function kolv(cx, by, s, farg) {
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.16, by - s); ctx.lineTo(cx + s * 0.16, by - s); ctx.lineTo(cx + s * 0.16, by - s * 0.6);
  ctx.lineTo(cx + s * 0.5, by - s * 0.06); ctx.quadraticCurveTo(cx + s * 0.52, by, cx + s * 0.44, by);
  ctx.lineTo(cx - s * 0.44, by); ctx.quadraticCurveTo(cx - s * 0.52, by, cx - s * 0.5, by - s * 0.06);
  ctx.lineTo(cx - s * 0.16, by - s * 0.6); ctx.closePath();
  fyll('#EEF4F6'); linje('#6E8A96', 2.5);
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.33, by - s * 0.3); ctx.lineTo(cx + s * 0.33, by - s * 0.3);
  ctx.lineTo(cx + s * 0.46, by - s * 0.06); ctx.quadraticCurveTo(cx + s * 0.47, by - 3, cx + s * 0.4, by - 3);
  ctx.lineTo(cx - s * 0.4, by - 3); ctx.quadraticCurveTo(cx - s * 0.47, by - 3, cx - s * 0.46, by - s * 0.06); ctx.closePath();
  fyll(farg || '#8FB7C9');
}
function mus(cx, by, s) {
  ctx.beginPath(); ctx.ellipse(cx, by - s * 0.32, s * 0.55, s * 0.32, 0, 0, Math.PI * 2); fyll('#B8B2AA');
  cirkel(cx + s * 0.5, by - s * 0.44, s * 0.24); fyll('#B8B2AA');
  cirkel(cx + s * 0.42, by - s * 0.7, s * 0.14); fyll('#D9A5A0');
  cirkel(cx + s * 0.6, by - s * 0.48, s * 0.04); fyll(INK);
  cirkel(cx + s * 0.75, by - s * 0.4, s * 0.05); fyll('#D9A5A0');
  ctx.beginPath(); ctx.moveTo(cx - s * 0.55, by - s * 0.3); ctx.quadraticCurveTo(cx - s * 0.95, by - s * 0.2, cx - s * 0.85, by - s * 0.6); linje('#D9A5A0', 2.5);
}
function svamp(cx, by, s) {
  rr(cx - s * 0.12, by - s * 0.6, s * 0.24, s * 0.6, s * 0.08); fyll('#F4EFE6');
  ctx.beginPath(); ctx.ellipse(cx, by - s * 0.6, s * 0.5, s * 0.36, 0, Math.PI, 0); ctx.closePath(); fyll('#D2412F');
  [[-0.25, -0.75], [0.05, -0.86], [0.28, -0.72], [-0.05, -0.68]].forEach(function (p) { cirkel(cx + s * p[0], by + s * p[1], s * 0.06); fyll('#FFFFFF'); });
}
function blad(cx, by, s) {
  streck(cx, by, cx, by - s, '#4F7F3E', 3);
  [[-1, 0.4], [1, 0.6], [-1, 0.85]].forEach(function (p) {
    ctx.beginPath();
    const y0 = by - s * p[1];
    ctx.moveTo(cx, y0);
    ctx.quadraticCurveTo(cx + p[0] * s * 0.2, y0 - s * 0.32, cx + p[0] * s * 0.5, y0 - s * 0.18);
    ctx.quadraticCurveTo(cx + p[0] * s * 0.3, y0 + s * 0.02, cx, y0);
    fyll('#6E9F57');
  });
}

/* a balance: the heavier side goes down and the drops lie in the pans.
   vikt = [left, right] (any unit), innehall = [fn(px, py), fn(px, py)] drawing a pan's
   content with its bottom at py, etiketter = [left, right] */
function vag(cx, cy, arm, vikt, innehall, etiketter, bas) {
  const tilt = klamp((vikt[1] - vikt[0]) / Math.max(vikt[0], vikt[1]) * 0.2, -0.2, 0.2);
  const ex = Math.cos(tilt) * arm, ey = Math.sin(tilt) * arm;
  const fot = bas || cy + 150;
  /* stand */
  streck(cx, cy, cx, fot - 8, '#8A6A3E', 7);
  rr(cx - 46, fot - 10, 92, 12, 5); fyll('#8A6A3E');
  const pannor = [[cx - ex, cy - ey], [cx + ex, cy + ey]];
  pannor.forEach(function (p, k) {
    const px = p[0], py = p[1] + 64;
    /* strings */
    streck(p[0], p[1], px - 40, py, '#9C8C74', 1.8);
    streck(p[0], p[1], px + 40, py, '#9C8C74', 1.8);
    /* back of the pan, then the content, then the front */
    ctx.beginPath(); ctx.ellipse(px, py, 46, 8, 0, Math.PI, 0); fyll('#BFB29C');
    innehall[k](px, py + 3);
    ctx.beginPath(); ctx.ellipse(px, py, 46, 12, 0, 0, Math.PI); ctx.closePath(); fyll('#D9CDB6'); linje('#A99A80', 2);
    if (etiketter) etikett(etiketter[k], px, py + 34, 150);
  });
  /* beam on top of the strings */
  streck(pannor[0][0], pannor[0][1], pannor[1][0], pannor[1][1], '#8A6A3E', 7);
  cirkel(cx, cy, 8); fyll('#6E5330');
  /* pointer: shows which side is heavier */
  streck(cx, cy, cx + Math.sin(tilt) * 40, cy - Math.cos(tilt) * 40, '#A6532F', 3);
}

/* ---------- one picture per task ---------- */
function reklam(produkt, pastaende, farg, textfarg, extra) {
  const s = telefon(14, 12, 132, 256);
  produkt(s.x + s.w / 2, s.y + s.h - 8);
  bubbla(174, 18, 212, 74, farg, 146, 104);
  text(pastaende, 280, 56, 27, textfarg, 192);
  extra();
}
function tre(kalla, etiketter) {
  const xs = [70, 200, 330];
  streck(14, 222, 386, 222, '#C9BBA2', 3);
  kalla.forEach(function (fn, k) { fn(xs[k], 220); });
  etiketter.forEach(function (t, k) { etikett(t, xs[k], 250, 124); });
}
function anonymKommentar(cx, by, farg) {
  person(cx + 14, by, 82, '#9A958C', { anon: true });
  bubbla(cx - 54, by - 146, 100, 50, '#E2DED6', cx + 14, by - 72);
  rr(cx - 42, by - 133, 52, 7, 3); fyll('#8A8478');
  rr(cx - 42, by - 119, 36, 6, 3); fyll('#A9A399');
  text(farg || '!?', cx + 30, by - 122, 20, '#6E6758');
}

const SCENER = {
  /* Nivå 1 – orden i reklamen */
  schampo: {
    alt: 'En telefon visar reklam för ett schampo. Pratbubblan säger: 100 % kemikaliefri! Bredvid granskas innehållsförteckningen med ett förstoringsglas.',
    rita: function () {
      reklam(function (x, y) { flaska(x, y, 54, 118, '#8FB7C9'); }, '100 % kemikaliefri!', '#FFF3C4', '#7A5A12', function () {
        rr(196, 116, 168, 140, 10); fyll('#FFFFFF'); linje('#C9BBA2', 2);
        text('Innehåll', 280, 138, 19, '#3E4A42', 150);
        ['Vatten', 'Tvål', 'Doftämne', 'Salt'].forEach(function (t, k) {
          text(t, 218, 166 + k * 22, 15, '#6E6758', 120, 'left');
        });
        forstoringsglas(330, 196, 24);
      });
    }
  },
  naturligt: {
    alt: 'En telefon visar reklam för ett paket med ett grönt blad. Pratbubblan säger: Helt naturligt! Bredvid växer en grön växt och en röd flugsvamp i naturen.',
    rita: function () {
      reklam(function (x, y) { paket(x, y, 82, 110); }, 'Helt naturligt!', '#E3EFE6', '#3E5C46', function () {
        ctx.beginPath(); ctx.ellipse(282, 246, 104, 14, 0, 0, Math.PI * 2); fyll('#CFE0BF');
        blad(222, 246, 104);
        svamp(312, 248, 92);
        faromarkning(366, 142, 16);
      });
    }
  },
  effektivare: {
    alt: 'En telefon visar reklam för en sprayflaska. Pratbubblan säger: 50 % effektivare! Bredvid står ett stapeldiagram: en hög stapel för sprayen och en tom, streckad stapel med ett frågetecken – vad jämförs den med?',
    rita: function () {
      reklam(function (x, y) { sprayflaska(x, y, 50, 120); }, '50 % effektivare!', '#F6E2DA', '#8A3A22', function () {
        streck(206, 226, 370, 226, '#9AA48C', 3);
        streck(206, 226, 206, 112, '#9AA48C', 3);
        rr(232, 166, 52, 60, 4);
        ctx.setLineDash([7, 6]); linje('#A99A80', 3); ctx.setLineDash([]);
        text('?', 258, 194, 32, '#A6532F');
        rr(304, 118, 52, 108, 4); fyll('#7FB3D5');
        sprayflaska(330, 268, 20, 34);
        text('?', 258, 252, 24, '#A6532F');
      });
    }
  },
  experter: {
    alt: 'En telefon visar reklam för en tub. Pratbubblan säger: Testat av experter! Bredvid står två personer i vita rockar med frågetecken i stället för ansikten – ingen vet vilka de är.',
    rita: function () {
      reklam(function (x, y) { tub(x, y, 52, 118); }, 'Testat av experter!', '#EDE6F6', '#4E3D72', function () {
        person(240, 262, 140, '#FFFFFF', { anon: true, rock: true });
        person(326, 262, 132, '#FFFFFF', { anon: true, rock: true });
      });
    }
  },
  frifran: {
    alt: 'En telefon visar reklam för en burk. Pratbubblan säger: Fri från ämne X! Bredvid står en kolv märkt X med ett rött förbudstecken över.',
    rita: function () {
      reklam(function (x, y) { burk(x, y, 72, 104); }, 'Fri från ämne X!', '#FFF3C4', '#7A5A12', function () {
        kolv(282, 236, 100, '#B9D7C3');
        text('X', 282, 214, 26, '#3E4A42');
        cirkel(282, 186, 62); linje('#C9453D', 9);
        streck(238, 142, 326, 230, '#C9453D', 9);
      });
    }
  },

  /* Nivå 2 – källan */
  maten: {
    alt: 'Överst en tallrik mat med ett frågetecken. Nedanför tre källor: en myndighetsbyggnad, en anonym person som skriver i ett forum och en butik med reklamskylt.',
    rita: function () {
      ctx.beginPath(); ctx.ellipse(200, 40, 48, 14, 0, 0, Math.PI * 2); fyll('#FFFFFF'); linje('#C9BBA2', 2);
      cirkel(186, 33, 12); fyll('#E8B94A');
      cirkel(205, 31, 10); fyll('#7FAF5B');
      cirkel(220, 36, 8); fyll('#D2553F');
      cirkel(276, 36, 20); fyll('#FFFFFF'); linje('#C9BBA2', 2);
      text('?', 276, 37, 26, '#A6532F');
      tre([
        function (x, y) { byggnad(x, y, 92, 118); },
        function (x, y) { anonymKommentar(x, y); },
        function (x, y) { butik(x, y, 96, 112); }
      ], ['Myndighet', 'Forum', 'Annons']);
    }
  },
  saljare: {
    alt: 'Tre källor bredvid varandra: en webbutik som säljer en flaska för 99 kronor, en lärobok i kemi och en vetenskaplig tidskrift med ett stapeldiagram.',
    rita: function () {
      tre([
        function (x, y) { webbsida(x, y - 8, 118, 130); },
        function (x, y) { bok(x, y, 84, 120); },
        function (x, y) { dokument(x, y, 92, 134, true); }
      ], ['Säljarens sida', 'Lärobok', 'Tidskrift']);
      forstoringsglas(200, 46, 22);
    }
  },
  oversikt: {
    alt: 'I mitten en stor forskningsöversikt med ett diagram. Runt den ligger sex mindre studier, och pilar visar att översikten samlar dem.',
    rita: function () {
      const sma = [[48, 78], [48, 160], [48, 242], [352, 78], [352, 160], [352, 242]];
      sma.forEach(function (p, k) {
        dokument(p[0], p[1], 52, 66, false, k % 2 ? '#A6532F' : '#4F7A6A');
        pil(p[0] < 200 ? p[0] + 32 : p[0] - 32, p[1] - 33, p[0] < 200 ? 140 : 260, 60 + (p[1] - 78) * 0.55 + 20, '#9C8C74');
      });
      dokument(200, 228, 120, 196, true);
      etikett('Översikt', 200, 252, 140);
    }
  },
  moss: {
    alt: 'Till vänster en mus i en bur bredvid en stor flaska: hög dos. En pil med frågetecken leder till en människa till höger.',
    rita: function () {
      /* cage */
      rr(20, 96, 150, 120, 10); fyll('#FFFDF7');
      for (let k = 0; k < 8; k++) streck(32 + k * 18, 100, 32 + k * 18, 212, '#B9AD96', 2);
      rr(20, 96, 150, 120, 10); linje('#8A7B63', 3);
      mus(64, 210, 64);
      flaska(150, 212, 46, 96, '#D2553F', '#8A3A22');
      faromarkning(150, 160, 14);
      etikett('Möss: hög dos', 96, 248, 170);
      pil(186, 156, 262, 156, '#A6532F');
      bubbla(206, 86, 38, 38, '#FFFFFF');
      text('?', 225, 106, 26, '#A6532F');
      person(320, 232, 160, '#6E9FC8', { hy: '#C68B59', har: '#2C2A26' });
      etikett('Människa', 320, 248, 140);
    }
  },
  oense: {
    alt: 'Till vänster en myndighetsbyggnad med en pratbubbla med en grön bock. Till höger en anonym person med en pratbubbla med ett rött kryss. I mitten forskningsrapporter under ett förstoringsglas.',
    rita: function () {
      streck(14, 222, 386, 222, '#C9BBA2', 3);
      byggnad(70, 220, 92, 112);
      bubbla(30, 14, 84, 62, '#E4F3E8', 70, 106);
      bock(72, 46, 34);
      dokument(186, 216, 64, 92, true);
      dokument(214, 220, 64, 92, true, '#A6532F');
      forstoringsglas(214, 104, 24);
      person(330, 220, 118, '#9A958C', { anon: true });
      bubbla(288, 14, 84, 62, '#F6E2DA', 330, 116);
      kryss(330, 45, 32);
      etikett('Myndighet', 70, 250, 124);
      etikett('Forskning', 200, 250, 124);
      etikett('Anonym', 330, 250, 124);
    }
  },

  /* Nivå 3 – risken och ställningen */
  dos: {
    alt: 'En våg. I vänstra skålen ligger en liten droppe, liten dos. I högra skålen ligger många droppar, stor dos, och den sidan väger tyngst och har sjunkit. Bredvid står en flaska med en varningssymbol.',
    rita: function () {
      vag(206, 54, 122, [1, 7], [
        function (x, y) { klick(x, y, 9, '#6E96A8'); },
        function (x, y) {
          [-30, -10, 10, 30].forEach(function (d) { klick(x + d, y, 11, '#6E96A8'); });
          [-20, 0, 20].forEach(function (d) { klick(x + d, y - 18, 11, '#6E96A8'); });
          klick(x, y - 36, 11, '#6E96A8');
        }
      ], ['liten dos', 'stor dos'], 266);
      flaska(40, 262, 44, 92, '#D2553F', '#8A3A22');
      faromarkning(40, 214, 13);
    }
  },
  debatt: {
    alt: 'Två personer diskuterar en sjö. Den ena pratar om mätningar: ett diagram och ett provrör. Den andra har bara utropstecken i sin pratbubbla. Mellan dem en sjö med ett provrör i vattnet.',
    rita: function () {
      ctx.beginPath(); ctx.ellipse(200, 236, 88, 22, 0, 0, Math.PI * 2); fyll('#9CC7DC');
      ctx.beginPath(); ctx.ellipse(200, 232, 60, 10, 0, 0, Math.PI * 2); fyll('#B7D9E8');
      rr(222, 184, 14, 50, 6); fyll('#FFFFFF'); linje('#6E8A96', 2);
      rr(224, 212, 10, 20, 4); fyll('#7FAF5B');
      person(56, 266, 150, '#7FAF5B', { arm: 'fram' });
      person(346, 266, 150, '#E0A04A', { hy: '#C68B59', har: '#2C2A26' });
      bubbla(14, 12, 150, 92, '#E4F3E8', 56, 128);
      diagram(30, 28, 76, 60, ['#8FB7A0', '#8FB7A0', '#8FB7A0', '#2F8A57']);
      rr(124, 26, 16, 62, 7); fyll('#FFFFFF'); linje('#6E8A96', 2);
      rr(127, 58, 10, 28, 5); fyll('#7FAF5B');
      bubbla(236, 12, 150, 92, '#F6E2DA', 346, 128);
      text('!!!', 311, 58, 52, '#8A3A22');
    }
  },
  smakallor: {
    alt: 'En person säger: Det är ju lite! Bredvid står en våg. I vänstra skålen en enda liten droppe från en källa. I högra skålen många små droppar från många källor, och den sidan väger tyngst och har sjunkit.',
    rita: function () {
      person(50, 266, 138, '#6E9FC8');
      bubbla(10, 10, 150, 58, '#FFF3C4', 50, 146);
      text('Det är ju lite!', 85, 39, 22, '#7A5A12', 134);
      const farger = ['#8FB7C9', '#E0A04A', '#A9C4A0', '#D9A5A0', '#B7A6D6', '#8FB7C9', '#E0A04A', '#A9C4A0'];
      vag(252, 82, 88, [1, 8], [
        function (x, y) { klick(x, y, 8, '#8FB7C9'); },
        function (x, y) {
          [-30, -10, 10, 30].forEach(function (d, k) { klick(x + d, y, 8, farger[k]); });
          [-20, 0, 20].forEach(function (d, k) { klick(x + d, y - 15, 8, farger[k + 4]); });
          klick(x, y - 30, 8, farger[7]);
        }
      ], ['en källa', 'många källor'], 266);
    }
  },
  andrasig: {
    alt: 'En person i mitten funderar, med en tankebubbla med ett frågetecken. Till vänster en ny mätning med ett diagram. Till höger en arg person med en pratbubbla med utropstecken.',
    rita: function () {
      person(200, 262, 150, '#B7A6D6');
      tanke(150, 16, 100, 56, 200, 112);
      text('?', 200, 44, 36, '#6E5A9A');
      dokument(62, 230, 96, 132, true);
      etikett('Ny mätning', 62, 254, 130);
      person(340, 262, 140, '#D2553F', { arg: true, hy: '#C68B59', har: '#2C2A26', arm: 'upp' });
      bubbla(300, 30, 86, 54, '#F6E2DA', 340, 140);
      text('Grr!', 343, 57, 24, '#8A3A22');
    }
  },
  ansvar: {
    alt: 'I mitten en flaska med en varningssymbol. Till vänster fabriken som tillverkar den, till höger en myndighetsbyggnad, och framför flaskan en person som köper den.',
    rita: function () {
      streck(14, 222, 386, 222, '#C9BBA2', 3);
      fabrik(60, 220, 96, 108);
      byggnad(338, 220, 86, 112);
      flaska(214, 220, 58, 130, '#7FB3D5', '#3F6E8C');
      faromarkning(214, 156, 15);
      person(150, 220, 116, '#E0A04A', { arm: 'fram' });
      etikett('Tillverkare', 62, 250, 116);
      etikett('Köpare', 170, 250, 116);
      etikett('Myndighet', 336, 250, 116);
    }
  }
};

function niva() { return D.nivaer[S.niva]; }
function uppgift() { return niva().uppgifter[S.i]; }

function visaPrickar() {
  const box = $('#prickar');
  box.innerHTML = '';
  niva().uppgifter.forEach(function (_, k) {
    const i = document.createElement('i');
    if (k < S.i || (k === S.i && S.klar)) i.className = 'gjord';
    else if (k === S.i) i.className = 'nu';
    box.appendChild(i);
  });
}

function startaBild(tyst) {
  const u = uppgift();
  S.fel = 0; S.klar = false; S.ratt = false;
  $('#fragText').textContent = u.q;
  $('#svarText').textContent = '';
  $('#svarText').className = '';
  $('#nastarad').hidden = true;
  kotten(kotte, 'granskar');
  const sc = SCENER[u.bild];
  if (sc) duk.setAttribute('aria-label', sc.alt);
  const rad = $('#svar');
  rad.innerHTML = '';
  blanda(u.svar.map(function (_, k) { return k; })).forEach(function (k) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'svar';
    b.dataset.k = String(k);
    b.textContent = u.svar[k];
    b.addEventListener('click', function () { tryck(k, b); });
    rad.appendChild(b);
  });
  visaPrickar();
  layout();
  if (!tyst) tala(u.q);
}

function startaNiva(nr, tyst) {
  S.niva = nr; S.i = 0;
  skicka('level', nr + 1);
  $('#nivaKnapp').textContent = niva().namn;
  $('#ruta').hidden = true;
  $('#stjarnText').textContent = S.stjarnor[nr];
  startaBild(tyst);
  if (!tyst) tala(niva().intro);
}

function tryck(k, b) {
  if (S.klar) return;
  const u = uppgift();
  if (k === u.ratt) {
    S.klar = true; S.ratt = true;
    if (S.fel === 0) {
      S.stjarnor[S.niva] += 1;
      $('#stjarnText').textContent = S.stjarnor[S.niva];
    }
    b.classList.add('ratt');
    $('#svarText').textContent = u.bra;
    $('#svarText').className = 'ratt';
    kotten(kotte, 'godkand', true);
    tala(u.bra);
    skicka('round_done', Math.round(((S.niva * 5 + S.i + 1) / D.ANTAL) * 100));
    visaPrickar();
    visaNasta();
    return;
  }
  S.fel += 1;
  b.classList.add('felval');
  setTimeout(function () { b.classList.remove('felval'); }, 600);
  if (S.fel === 1) {
    $('#svarText').textContent = niva().fel1;
    $('#svarText').className = '';
    tala(niva().fel1);
    return;
  }
  S.klar = true;
  $('#svarText').textContent = u.fel2;
  $('#svarText').className = '';
  tala(u.fel2);
  skicka('hint');
  Array.prototype.forEach.call(document.querySelectorAll('.svar'), function (x) { x.disabled = true; });
  const ratt = document.querySelector('.svar[data-k="' + u.ratt + '"]');
  if (ratt) ratt.classList.add('pulse');
  visaPrickar();
  visaNasta();
}

/* Nästa: rösten får läsa klart förklaringen tills eleven trycker. Ingen klocka går vidare.
   The new row makes the scene smaller; the ResizeObserver redraws it, and layout() runs
   here too so the picture is never left cut off. */
function visaNasta() {
  $('#nastarad').hidden = false;
  layout();
  $('#nasta').scrollIntoView({ block: 'nearest' });
}

function stegaVidare() {
  S.i += 1;
  if (S.i >= niva().uppgifter.length) return klartNiva();
  startaBild();
}

function klartNiva() {
  const sista = S.niva === D.nivaer.length - 1;
  $('#ruta').hidden = false;
  kotten($('#rutaKotte'), sista ? 'jublar' : 'godkand');
  $('#rutaText').textContent = sista ? D.FRASER.klar : D.FRASER.klarniva;
  $('#rutaSiffra').textContent =
    'Du har ' + S.stjarnor.reduce(function (a, b) { return a + b; }, 0) + ' av ' + D.ANTAL + ' stjärnor';
  $('#rutaKnapp').textContent = sista ? '↺' : '▶';
  tala(sista ? D.FRASER.klar : D.FRASER.klarniva);
}

function starta() {
  $('#startskarm').hidden = true;
  $('#hud').hidden = false;
  $('#spel').hidden = false;
  startaNiva(0);
  layout();
  tala(D.FRASER.start);
  skicka('round_start');
}

function init() {
  duk = $('#duk'); ctx = duk.getContext('2d'); scen = $('#scen'); kotte = $('#kotte');
  $('#spela').addEventListener('click', starta);
  $('#ljud').addEventListener('click', function () {
    S.ljud = !S.ljud;
    this.textContent = S.ljud ? '🔊' : '🔇';
    this.setAttribute('aria-pressed', S.ljud ? 'true' : 'false');
    this.setAttribute('aria-label', S.ljud ? 'Stäng av ljudet' : 'Sätt på ljudet');
    if (!S.ljud) { if (window.__rostStopp) window.__rostStopp(); skicka('sound_off'); }
  });
  $('#nasta').addEventListener('click', function () { if (S.klar) stegaVidare(); });
  $('#rutaKnapp').addEventListener('click', function () {
    const sista = S.niva === D.nivaer.length - 1;
    if (sista) {
      S.stjarnor = [0, 0, 0];
      startaNiva(0);
    } else {
      startaNiva(S.niva + 1);
    }
  });
  $('#nivaKnapp').addEventListener('click', function () {
    startaNiva((S.niva + 1) % D.nivaer.length);
  });
  /* redraw whenever the scene changes size – a new row below it, a turned tablet, a font */
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe(scen);
  window.addEventListener('resize', layout);
  window.__game = { S: S, startaNiva: startaNiva, tryck: tryck, niva: niva, uppgift: uppgift, layout: layout, SCENER: SCENER };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  layout();
}
document.addEventListener('DOMContentLoaded', init);
})();
