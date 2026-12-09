// 예임 GO · 시작: 첫 화면, 장 고르기, 내 모습 고르기, 이어서 하기
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

/* ---------- 시작 ---------- */
var saved = null;
// 고른 장의 이름, 저장, 버튼을 첫 화면에 맞춘다
function showChapter(ch) {
  applyChapter(ch);
  saved = load();
  st = freshState();
  if (saved && saved.st) { st = saved.st; st.found = st.found || {}; st.counts = st.counts || {}; st.bond = st.bond || {}; st.ev = st.ev || {}; }
  joinKeep();
  // series(전체 이름)가 있으면 크게 쓰고, 이번 장 이름은 그 아래 작게
  var chapName = [G.chapter, G.title].filter(Boolean).join(" ");
  document.title = G.series ? G.series + (G.title ? " · " + G.title : "") : (G.title || "교회 탐험") + (T.church && T.church.name ? " · " + T.church.name : "");
  $("tTitle").textContent = G.series || G.title || "교회 탐험"; $("tSub").textContent = G.subtitle || "";
  $("tTitle").classList.toggle("logo", !!G.series);
  $("tChap").textContent = chapName; $("tChap").hidden = !(G.series && chapName) || CHAPTERS.length > 1;   // 장이 여럿이면 아래 장 목록이 이름을 보여 준다
  var cont = saved && saved.st && (saved.st.q > 0 || saved.st.items.length);
  $("startBtn").textContent = cont ? "이어서 하기" : "시작하기"; $("newBtn").hidden = !cont;
  Array.prototype.forEach.call($("chapBtns").children, function (b) {
    var c = chapterById(b.dataset.id), on = c === ch, ok = chapterDone(c);
    b.textContent = "";
    [["b", c.chapter || ""], ["span", c.title || c.id], ["i", ok ? "✓" : ""]].forEach(function (x) { var e = document.createElement(x[0]); e.textContent = x[1]; b.appendChild(e); });
    b.setAttribute("aria-label", [c.chapter, c.title].filter(Boolean).join(" ") + (ok ? ", 다 했어요" : ""));
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
  });
  drawTitleArt(); updateHud(); updateQuest(); updateBag();
}
// 장이 여럿이면 장 버튼 (다 한 장은 ✓)
if (CHAPTERS.length > 1) {
  CHAPTERS.forEach(function (ch) {
    var b = document.createElement("button"); b.type = "button"; b.dataset.id = ch.id;
    b.addEventListener("click", function () { if (CH !== ch) { blip(); showChapter(ch); } });
    $("chapBtns").appendChild(b);
  });
  $("chapBtns").hidden = false;
}
// 내 모습 바꾸기: 평소에는 접어 두고, 누르면 꾸미기 버튼이 펼쳐진다
$("lookToggle").addEventListener("click", function () {
  var open = $("lookBtns").hidden; $("lookBtns").hidden = !open;
  this.setAttribute("aria-expanded", open); this.textContent = open ? "모습 바꾸기 닫기" : "내 모습 바꾸기"; blip();
});
function drawTitleArt() { var art = $("titleArt").getContext("2d"); art.clearRect(0, 0, 16, 16); art.drawImage(personImg(st.look, "down", 0), 0, 0); }
// 내 모습 고르기: 머리 모양, 머리 색, 옷 색, 바지/치마를 하나씩 돌려 가며 바꾼다. 모든 장이 같은 모습
function nextOf(list, v) { return list[(Math.max(0, list.indexOf(v)) + 1) % list.length]; }
function lookSet(k, v) { st.look[k] = v; KEEP.look = st.look; saveKeep(); drawTitleArt(); blip(); }
$("styleBtn").addEventListener("click", function () { lookSet("style", nextOf(STYLES, st.look.style || "short")); });
$("hairBtn").addEventListener("click", function () { lookSet("hair", nextOf(HAIRS, st.look.hair)); });
$("shirtBtn").addEventListener("click", function () { lookSet("shirt", nextOf(SHIRTS, st.look.shirt)); });
$("skirtBtn").addEventListener("click", function () { lookSet("skirt", !st.look.skirt); });
function begin(fresh) {
  if (fresh) { var look = st.look; clearKeepFrom(CH); st = freshState(); st.look = look; joinKeep(); }   // 이 장과 뒤 장에서 받은 물건은 가방에서 비움
  else if (saved && saved.st) { rejoinKeep(CH); joinKeep(); }   // 뒤 장을 이어서 하면 그 장에서 받은 물건을 되살림
  if (!fresh && saved && maps[saved.map]) { P.map = saved.map; P.x = saved.x; P.y = saved.y; P.dir = saved.dir || "down"; }
  else { P.map = S0.map; P.x = S0.x; P.y = S0.y; P.dir = S0.dir || "down"; }
  P.sit = null;
  $("title").hidden = true; audio();
  if (pref() !== "off") chipStart(); else soundBtn();
  placeEncounters(); updateHud(); updateQuest(); updateBag(); save();
  if (fresh || !saved) talk("", G.intro || ["방향 버튼으로 걸어 다니고, 사람이나 물건 앞에서 A 를 눌러 보세요."], null);
}
// 게임 중에 첫 화면(장 고르기)으로 돌아가기. 지금 장의 진행은 저장해 두고, 끝난 장에는 ✓
function toTitle() { save(); held = []; showChapter(CH); $("title").hidden = false; }
$("startBtn").addEventListener("click", function () { begin(false); });
$("newBtn").addEventListener("click", function () { begin(true); });
showChapter(CH);
soundBtn(); resize();
ready = true;
requestAnimationFrame(frame);
if (/(^#|&)debug(&|$)/.test(location.hash)) window.GAME = { P: P, personImg: personImg, st: function () { return st; }, busy: busy, others: function () { return others; }, net: net,
  talk: talk, elevatorMenu: elevatorMenu, openBag: openBag, startBattle: startBattle, encById: encById, warp: warp, showInvite: showInvite, toast: toast,
  startMini: startMini, emit: emit, addItem: addItem, showChapter: showChapter, chapterById: chapterById, interact: interact };   // 자동 시험용
