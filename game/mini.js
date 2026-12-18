// 예임 GO · 미니게임 틀: 만남 화면(#battle)을 빌려 쓰는 가벼운 놀이
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

// 미니게임 하나는 MINI[이름] = { title, tag, start(B), a(B), dir(d, B), tap(x, y, B), draw(g, now, B) } 로 등록한다.
// 장의 finds 나 사람의 acts 에 game: "이름" (설정은 gameOpt) 을 적으면 열리고, 이기면 endMini(true) 로 상(아이템, 다음 일)을 받는다.
var MINI = {};
function startMini(id, onWin, opt) {
  var mg = MINI[id];
  if (!mg) { if (onWin) onWin(); return; }
  held = [];
  B = { mini: mg, mode: "", t0: performance.now(), info: "", win: onWin, opt: opt || {} };   // opt: 장에서 넘겨주는 설정 (gameOpt)
  function go() {
    $("cv").classList.remove("flash"); busyUntil = 0;
    $("bTag").textContent = mg.tag || "미니게임"; $("bName").textContent = mg.title || "";
    $("bBond").hidden = true; $("battle").hidden = false; bFit(); B.t0 = performance.now(); bHud();
    mg.start(B);
  }
  if (!mg.flash) return go();
  // flash: 만남 화면처럼 번쩍이며 넘어간다 (battle.js startBattle 과 같은 연출)
  busyUntil = performance.now() + 5000; jingle();
  if (reduce) return go();
  $("cv").classList.add("flash"); setTimeout(go, 620);
}
function endMini(win) {
  var w = B && B.win;
  if (B && B.mini && B.mini.end) B.mini.end(B);   // 미니게임이 바꿔 둔 것(음악 등)을 되돌린다
  $("battle").hidden = true; $("bBond").hidden = false; B = null;
  busyUntil = performance.now() + 200; save();
  if (win && w) w();
}
// 졌을 때: 다시 하기 / 그만두기
function miniAgain(lines, retry) {
  bumpSound();
  talk("", lines, function () {
    openMenu("어떻게 할까요?", [{ label: "다시 하기", pick: retry }, { label: "나중에 할게요", pick: function () { endMini(false); } }]);
  });
}
// 미니게임 화면을 눌렀을 때: 캔버스(128x72) 안의 좌표로 바꿔 넘긴다
$("bCv").addEventListener("pointerdown", function (e) {
  if (!B || !B.mini || !B.mini.tap || !$("dialog").hidden || !$("menu").hidden) return;
  var c = $("bCv"), r = c.getBoundingClientRect();
  var x = (e.clientX - r.left - c.clientLeft) / c.clientWidth * 128, y = (e.clientY - r.top - c.clientTop) / c.clientHeight * 72;
  e.preventDefault(); audio(); B.mini.tap(x, y, B);
});
