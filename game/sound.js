// 예임 GO · 소리: 게임기 느낌 배경 음악과 효과음
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

/* ---------- 소리: 게임기 느낌의 배경 음악 (config.js 의 bgm 곡을 사각파로) ---------- */
var actx = null, out = null;
function audio() {
  try {
    if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); out = actx.createGain(); out.gain.value = 0.5; out.connect(actx.destination); }
    if (actx.state === "suspended") actx.resume();
  } catch (e) { actx = null; }
  return actx;
}
var pulse = null;
function pulseWave() {
  if (pulse) return pulse;
  var n = 32, re = new Float32Array(n), im = new Float32Array(n), d = 0.25;   // 25% 폭 사각파
  for (var i = 1; i < n; i++) { re[i] = Math.sin(2 * Math.PI * i * d) / (i * Math.PI); im[i] = (1 - Math.cos(2 * Math.PI * i * d)) / (i * Math.PI); }
  return (pulse = actx.createPeriodicWave(re, im));
}
function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function beep(m, when, len, kind, vol, dest) {
  var o = actx.createOscillator(), g = actx.createGain();
  if (kind === "pulse") o.setPeriodicWave(pulseWave()); else o.type = kind;
  o.frequency.value = hz(m);
  g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(vol, when + 0.008);
  g.gain.setValueAtTime(vol * 0.8, when + len * 0.7); g.gain.linearRampToValueAtTime(0.0001, when + len);
  o.connect(g); g.connect(dest || out); o.start(when); o.stop(when + len + 0.02);
}
function blip() { var a = audio(); if (a) beep(84, a.currentTime, 0.05, "pulse", 0.05); }
var lastBump = -1;
function bumpSound() {   // 벽에 부딪히는 소리. 계속 밀고 있으면 0.3초에 한 번만
  var a = audio(); if (!a || a.currentTime - lastBump < 0.3) return;
  lastBump = a.currentTime; beep(40, a.currentTime, 0.08, "square", 0.05);
}
function stepsSound() { var a = audio(); if (!a) return; [55, 52, 55, 52].forEach(function (m, i) { beep(m, a.currentTime + i * 0.07, 0.05, "triangle", 0.12); }); }
function ding() { var a = audio(); if (!a) return; beep(88, a.currentTime, 0.5, "sine", 0.12); beep(84, a.currentTime + 0.25, 0.8, "sine", 0.12); }
function fanfare() { var a = audio(); if (!a) return; [72, 76, 79, 84].forEach(function (m, i) { beep(m, a.currentTime + i * 0.09, i === 3 ? 0.35 : 0.08, "pulse", 0.08); }); }

// 성탄 느낌 (장의 bgmBells): 멜로디 한 옥타브 위 종소리(글로켄슈필처럼 맑게 울리다 사라짐), 박마다 징글스틱(썰매 방울)
function bell(m, when, dest) {
  [[1, 0.075, 1.0], [2.76, 0.025, 0.4], [5.4, 0.01, 0.15]].forEach(function (p) {   // 기본음 + 종 특유의 어긋난 배음
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = "sine"; o.frequency.value = hz(m) * p[0];
    g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(p[1], when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + p[2]);
    o.connect(g); g.connect(dest || out); o.start(when); o.stop(when + p[2] + 0.02);
  });
}
var noiseBuf = null;
function sleigh(when, dest) {
  // 징글스틱을 한 번 흔들면 방울 여러 개가 조금씩 어긋나 "찰랑" 한다: 잡음 세 번 + 높은 쇳소리 몇 개
  if (!noiseBuf) { noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.2, actx.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  var v = 0.17 + Math.random() * 0.04;   // 손으로 흔드는 것처럼 세기를 조금씩 다르게
  [0, 0.022, 0.047].forEach(function (dt, k) {
    var s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = when + dt + Math.random() * 0.006;
    s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = 6500; f.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * [1, 0.7, 0.45][k], t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    s.connect(f); f.connect(g); g.connect(dest || out); s.start(t, Math.random() * 0.08); s.stop(t + 0.1);
  });
  [5200, 6600, 8100, 9400].forEach(function (fq) {
    var o = actx.createOscillator(), g = actx.createGain(), t = when + Math.random() * 0.03;
    o.type = "sine"; o.frequency.value = fq * (0.97 + Math.random() * 0.06);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.012, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + 0.17);
  });
}
function jingle() { var a = audio(); if (!a) return; [64, 67, 71, 76, 74, 79].forEach(function (m, i) { beep(m, a.currentTime + i * 0.08, i === 5 ? 0.3 : 0.07, "pulse", 0.07); }); }
function whoosh() { var a = audio(); if (!a) return; for (var i = 0; i < 6; i++) beep(86 - i * 3, a.currentTime + i * 0.05, 0.05, "triangle", 0.06); }

function parseTimed(str) {
  var SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  return String(str || "").trim().split(/\s+/).map(function (tok) {
    var m = /^(?:([A-G])(#|b)?(-?\d)|R):([\d.]+)$/.exec(tok);
    if (!m) return null;
    return [m[1] ? 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) : null, +m[4]];
  }).filter(Boolean);
}
function chipSong(x) {
  var parts = (x.parts || []).map(parseTimed).filter(function (p) { return p.length; }), ev = [], len = 0;
  parts.forEach(function (p, pi) {
    var t = 0;
    p.forEach(function (n) { if (n[0] != null) ev.push({ t: t, m: n[0], d: n[1], v: pi, n: parts.length }); t += n[1]; });
    len = Math.max(len, t);
  });
  ev.sort(function (a, b) { return a.t - b.t; });
  return { spb: 60 / ((x.tempo || 90) * 1.12), ev: ev, len: len, gap: x.gap == null ? 2 : x.gap };
}
// 평소 음악: 장에 bgm 이 있으면 그 곡들 (곡 이름이면 config.js 의 bgm.songs, 없으면 songs(따라 치기) 에서 찾고, 곡이면 그대로), 없으면 bgm.songs 전부
function chapterSongs() {
  var bg = (T.bgm && T.bgm.songs) || [], all = bg.concat(T.songs || []), list = CH && CH.bgm ? CH.bgm.map(function (s) {
    return typeof s === "string" ? all.filter(function (x) { return x.title === s; })[0] : s;
  }).filter(Boolean) : bg;
  return list.map(chipSong).filter(function (x) { return x.ev.length; }).map(function (sg) {
    // 장의 bgmBells: 박마다 썰매 방울 (v: -1). 종소리는 chipPump 에서 멜로디에 얹는다
    if (CH && CH.bgmBells) { for (var t = 0; t < sg.len; t++) sg.ev.push({ t: t, m: 0, d: 0.25, v: -1, n: 0 }); sg.ev.sort(function (a, b) { return a.t - b.t; }); sg.bells = true; }
    return sg;
  });
}
var CHIP = chapterSongs();
onChapter.push(function () { var was = chip.list === CHIP; CHIP = chapterSongs(); if (was) chipSwap(CHIP); });
// 만남 화면 음악 (game.battleBgm). 없으면 평소 음악을 그대로 둔다
var BATTLE_BGM = G.battleBgm ? [chipSong(G.battleBgm)].filter(function (x) { return x.ev.length; }) : [];
var chip = { list: CHIP, on: false, gain: null, song: 0, i: 0, start: 0, timer: null, paused: false };
function chipPump() {
  if (!chip.on || !actx) return;
  var until = actx.currentTime + 1;
  for (var guard = 0; guard < 4; guard++) {
    var sg = chip.list[chip.song];
    while (chip.i < sg.ev.length) {
      var e = sg.ev[chip.i], when = chip.start + e.t * sg.spb;
      if (when > until) return;
      if (when > actx.currentTime - 0.05) {
        var len = e.d * sg.spb * 0.88, w = Math.max(when, actx.currentTime);
        if (e.v === -1) { sleigh(w, chip.gain); chip.i++; continue; }                   // 썰매 방울 (bgmBells)
        if (e.v === 0) { beep(e.m, w, len, "pulse", 0.07, chip.gain); if (sg.bells) bell(e.m + 12, w, chip.gain); }   // 멜로디 (+종소리)
        else if (e.v === e.n - 1) beep(e.m, w, len, "triangle", 0.13, chip.gain);      // 베이스
        else if (e.v === 1) beep(e.m, w, len * 0.6, "square", 0.018, chip.gain);       // 화음 하나만 작게
      }
      chip.i++;
    }
    chip.start += (sg.len + sg.gap) * sg.spb; chip.song = (chip.song + 1) % chip.list.length; chip.i = 0;
  }
}
function chipStart() {
  var a = audio(); if (!a || chip.on || !CHIP.length) return;
  chip.on = true; chip.gain = a.createGain(); chip.gain.gain.value = 1; chip.gain.connect(out);
  chip.start = a.currentTime + 0.3; chip.i = 0;
  chipPump(); chip.timer = setInterval(chipPump, 250); soundBtn();
}
// 다른 곡 목록으로 바꾼다 (만남 화면 ↔ 평소). 음악을 꺼 둔 사람에게는 목록만 바꿔 둔다
function chipSwap(list) {
  if (!list.length || chip.list === list) return;
  chip.list = list; chip.song = 0; chip.i = 0;
  if (!chip.on || !actx) return;
  var g = chip.gain; g.gain.setTargetAtTime(0.0001, actx.currentTime, 0.05); setTimeout(function () { g.disconnect(); }, 600);
  chip.gain = actx.createGain(); chip.gain.connect(out); chip.start = actx.currentTime + 0.12; chipPump();
}
function chipStop() {
  if (!chip.on) return;
  chip.on = false; clearInterval(chip.timer);
  var g = chip.gain; g.gain.setTargetAtTime(0.0001, actx.currentTime, 0.08); setTimeout(function () { g.disconnect(); }, 800);
  soundBtn();
}
function chipPause(p) {
  // 투어 창(악기, 카페, 사진)을 여는 동안은 게임 음악을 멈춘다
  if (p) { chip.paused = chip.on; chipStop(); } else if (chip.paused) { chip.paused = false; chipStart(); }
}
function pref(v) { try { if (v === undefined) return localStorage.getItem("tour.gamebgm"); localStorage.setItem("tour.gamebgm", v); } catch (e) { return null; } }
function soundBtn() {
  var b = $("soundBtn");
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>' + (chip.on
    ? '<path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
    : '<path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>');
  b.setAttribute("aria-label", chip.on ? "음악 끄기" : "음악 켜기");
  b.hidden = !CHIP.length;
}
$("soundBtn").addEventListener("click", function () { if (chip.on) { chipStop(); pref("off"); } else { chipStart(); pref("on"); } });
document.addEventListener("visibilitychange", function () { if (actx) { if (document.hidden) actx.suspend(); else actx.resume(); } });
