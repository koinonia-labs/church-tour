// 예임 GO · 만남 화면의 탁구 (3장 신명기). 만남(encounters)에 pong 이 있으면 "탁구" 를 고를 수 있다
// 공이 내 쪽 탁자에 "통" 튄 뒤 라켓에 닿을 즈음 A (약 0.4초). 그동안 내 머리 위에 "A!" 가 뜬다.
// 일찍 누르면 점수는 그대로, 잠깐 못 휘두를 뿐. 첫 점은 밝게, 둘째 점부터는 내 조명 둘레만 보인다. 3점 먼저.
// 박자를 맞히는 리듬 게임이 아니다 (PLAN.md "박자 판정 리듬 게임은 하지 않음"). 판정 폭을 넓게 두고 눈으로도 알려 준다
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

var PONG = { me: 22, him: 106, from: 0.7, until: 1.15, lock: 500, rally: 2, to: 3 };   // 라켓 자리 x, 칠 수 있는 때(한 박의 몇 배), 일찍 누르면 못 휘두르는 시간, 몇 번 받아치면 상대가 놓치는지, 몇 점 먼저
function pongReady(g, now) { var el = (now - g.t0) / g.beat; return !g.wait && g.dir === 1 && el >= PONG.from && el <= PONG.until && now - g.swingT >= PONG.lock; }
function pongStart() {
  var e = B.e, p = e.pong || {};
  B.pg = { me: 0, him: 0, beat: p.beat || 900, wait: true, swingT: 0 };
  talk(e.name, p.say || ["탁구 한 판 해요!"], function () {
    talk("", ["공이 내 쪽 탁자에 '통' 하고 튀면 A 를 눌러요.", "내 머리 위에 'A!' 가 뜰 때예요. 3점 먼저 내면 이겨요!"], function () {
      B.mode = "pong"; pongServe();
    });
  });
}
function pongDarkNow() { return B.pg.me + B.pg.him >= 1; }
function pongInfo() { B.info = "나 " + B.pg.me + " : " + B.pg.him + " " + encCall(B.e) + (pongDarkNow() ? " · 소리를 들어요" : ""); bHud(); }
// 상대가 넘긴다. 처음엔 한 박 쉬고
function pongServe() {
  var g = B.pg; g.dir = 1; g.t0 = performance.now() + 700; g.rally = 0; g.bounced = false; g.wait = false; g.swingT = 0; pongInfo();
}
function pongTok(m) { var a = audio(); if (a) beep(m, a.currentTime, 0.05, "triangle", 0.14); }
function pongA() {
  var g = B.pg, now = performance.now();
  if (g.wait || now - g.swingT < PONG.lock) return;
  if (pongReady(g, now)) { g.rally++; g.dir = -1; g.t0 = now; g.bounced = false; g.hitT = now; pongTok(83); return; }   // 받아침
  g.swingT = now;   // 너무 일찍: 잠깐 못 휘두름 (점수는 그대로)
}
function pongPoint(mine, why) {
  var g = B.pg; g.wait = true; g.lastWhy = why;
  if (mine) { g.me++; ding(); } else { g.him++; bumpSound(); }
  pongInfo();
  setTimeout(function () {
    if (!B || B.mode !== "pong") return;
    var e = B.e, p = e.pong || {};
    if (g.me >= PONG.to) { B.mode = "idle"; return bondUp(["3점 먼저! 탁구에서 이겼어요!"], "pong"); }
    if (g.him >= PONG.to) { B.mode = "idle"; return talk(e.name, p.lose || ["제가 이겼어요! 한 판 더 해요."], battleMenu); }
    var ls = (why ? [why] : []).concat([(mine ? "내 점수! " : encCall(e) + " 점수! ") + g.me + " : " + g.him]);
    // 첫 점이 끝나면 불빛 없이 치자고 한다 (둘째 점부터 어둠 랠리)
    var dark = g.me + g.him === 1 ? (p.dark || ["이제부터는 불 끈 채로 쳐요.", "'통' 소리가 나면 바로 A!"]) : [];
    talk("", ls, function () { talk(e.name, dark, pongServe); });
  }, 700);
}
function pongDraw(g, now) {
  var p = B.pg, dark = pongDarkNow();
  bRoom(g);
  // 탁구대와 네트
  g.fillStyle = "#2a2420"; g.fillRect(28, 50, 72, 4); g.fillRect(32, 54, 2, 12); g.fillRect(94, 54, 2, 12);
  g.fillStyle = "#2e6f4f"; g.fillRect(28, 49, 72, 2); g.fillStyle = "#fbf7ee"; g.fillRect(63, 44, 2, 6); g.fillRect(28, 49, 72, 1);
  // 나(왼쪽)와 상대(오른쪽)
  var swing = now - (p.hitT || 0) < 160;
  g.drawImage(personImg(st.look, "right", 0), 0, 0, 16, 16, 2, 22, 28, 28);
  g.drawImage(personImg(B.e.look, "left", 0), 0, 0, 16, 16, 98, 22, 28, 28);
  g.fillStyle = "#c0392b"; g.fillRect(swing ? 26 : 24, swing ? 30 : 34, 4, 5); g.fillRect(98, 34, 4, 5);
  // 공: 출발 → 반대편 탁자에 한 번 튀고(0.6박) → 라켓(1박)
  var ball = null, el = (now - p.t0) / p.beat;
  if (!p.wait && el >= 0) {
    var from = p.dir === 1 ? PONG.him : PONG.me, to = p.dir === 1 ? PONG.me : PONG.him, k = Math.min(el, PONG.until);
    var x = from + (to - from) * k, y = k < 0.6 ? 36 + (48 - 36) * (k / 0.6) - Math.sin(Math.PI * k / 0.6) * 10 : 48 - (k - 0.6) / 0.4 * 12;
    ball = [x, y];
    if (el >= 0.6 && !p.bounced) { p.bounced = true; p.bT = now; p.bX = from + (to - from) * 0.6; pongTok(p.dir === 1 ? 91 : 86); }
    if (p.dir === 1 && el > PONG.until) pongPoint(false, "놓쳤어요!");
    else if (p.dir === -1 && el >= 1) {
      if (p.rally >= PONG.rally) pongPoint(true, "");   // 상대가 놓침
      else { p.dir = 1; p.t0 = now; p.bounced = false; pongTok(80); }
    }
  } else if (p.wait === false) ball = [PONG.him, 36];
  if (dark) {
    g.fillStyle = "rgba(10,10,20,.84)"; g.fillRect(0, 0, 128, 72);
    // 내 작은 조명: 내 둘레만 작게. 공은 라켓 가까이 와서야 보이고, 그 앞은 "통" 소리와 튀는 빛으로
    dotCircle(g, 22, 38, 20, "rgba(255,230,140,.16)");
    if (p.bT && now - p.bT < 160) { g.fillStyle = "#fffbe6"; g.fillRect(Math.round(p.bX) - 2, 47, 5, 2); g.fillRect(Math.round(p.bX), 45, 1, 6); }
    if (ball && ball[0] < 40) pongBall(g, ball);
  } else if (ball) pongBall(g, ball);
  // 칠 때: 내 머리 위에 A!
  if (pongReady(p, now)) pongCue(g);
}
function pongBall(g, b) { g.fillStyle = "#fbf7ee"; g.fillRect(Math.round(b[0]) - 1, Math.round(b[1]) - 1, 3, 3); g.fillStyle = "#e08a2a"; g.fillRect(Math.round(b[0]) - 1, Math.round(b[1]) + 1, 3, 1); }
var CUE = [".ooo..o", "o...o.o", "o...o.o", "ooooo.o", "o...o..", "o...o.o"];
function pongCue(g) {
  g.fillStyle = "#2a2420"; g.fillRect(8, 8, 15, 10); g.fillStyle = "#f6cf4a"; g.fillRect(9, 9, 13, 8);
  CUE.forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (r[x] === "o") { g.fillStyle = "#2a2420"; g.fillRect(12 + x, 10 + y, 1, 1); } });
}
