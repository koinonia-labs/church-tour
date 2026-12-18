// 예임 GO · 만남 화면: 아이가 튀어나오면 골든벨, 종이비행기, 친해지기
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

/* ---------- 만남: 길을 가다 아이가 튀어나오면, 퀴즈와 종이비행기로 친해지기 (config 의 encounters) ---------- */
var ENC = G.encounters || [], B = null, bctx = $("bCv").getContext("2d");
onChapter.push(function () { ENC = G.encounters || []; });
function encById(id) { return ENC.filter(function (e) { return e.id === id; })[0]; }
function encCall(e) { return e.call || e.name; }
// 한 번 만난 아이는 stay 자리에 서 있고, 말을 걸면 다시 놀 수 있다
function placeEncounters() {
  ENC.forEach(function (e) {
    var s = e.stay, m = s && maps[s.map];
    if (!m || !st.ev["enc:" + e.id] || m.objs.some(function (o) { return o.id === e.id; })) return;
    m.objs.push({ type: "person", id: e.id, x: s.x, y: s.y, dir: s.dir || "down", name: e.name, look: e.look, battle: e.id, say: e.sayAfter || ["또 만나요!"] });
  });
}
function checkEncounter() {
  for (var i = 0; i < ENC.length; i++) {
    var e = ENC[i];
    if (st.ev["enc:" + e.id] || (e.after && !st.ev[e.after]) || !inBox(e.zone, P.map, P.x, P.y)) continue;
    st.ev["enc:" + e.id] = true; save();
    return startBattle(e, true);
  }
}
// 만남·미니게임 화면(128x72)도 도트 한 칸을 실제 화소 정수배로 (view.js resize 와 같은 까닭). 테두리와 왼쪽 자리도 화소에 맞춘다
function bFit() {
  var c = $("bCv"), box = $("battle");
  if (box.hidden) return;
  var dpr = window.devicePixelRatio || 1, cs = getComputedStyle(box);
  var avail = Math.min(520, box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) - 8;   // 테두리 4px 양쪽
  var dot = Math.max(1, Math.floor(avail * dpr / 128)), w = 128 * dot / dpr;
  // 테두리는 자리를 차지하지 않는 그림자로 (4px 가 2.625배 화면에서 10.5화소처럼 끊겨 캔버스를 반 화소 밀지 않게)
  c.style.border = "0"; c.style.borderRadius = "8px"; c.style.boxShadow = "0 0 0 4px var(--cocoa)"; c.style.margin = "4px 0";
  c.style.width = w + "px"; c.style.height = 72 * dot / dpr + "px";
  c.style.alignSelf = "flex-start"; c.style.marginLeft = "0px";
  var left = box.getBoundingClientRect().left + (box.clientWidth - w) / 2, top = c.getBoundingClientRect().top;
  c.style.marginLeft = (Math.round(left * dpr) / dpr - c.getBoundingClientRect().left) + "px";
  c.style.marginTop = 4 + (Math.round(top * dpr) / dpr - top) + "px";
}
window.addEventListener("resize", bFit);
function startBattle(e, first) {
  held = []; busyUntil = performance.now() + 5000;   // 번쩍이는 동안 움직이지 않게
  B = { e: e, mode: "idle", t0: 0, info: "" };
  jingle();
  function go() {
    $("cv").classList.remove("flash"); busyUntil = 0;
    $("bTag").textContent = e.tag || ""; $("bName").textContent = e.name;
    $("battle").hidden = false; bFit(); B.t0 = performance.now(); bHud(); chipSwap(BATTLE_BGM);
    talk("", [first ? (e.appear || "앗! " + encCall(e) + "가 튀어나왔다!") : encCall(e) + "와 다시 놀아요!"], function () {
      talk(e.name, first ? (e.intro || []) : [], battleMenu);
    });
  }
  if (reduce) return go();
  $("cv").classList.add("flash"); setTimeout(go, 620);
}
function bHud() {
  if (B.mini) { $("bInfo").textContent = B.info || ""; return; }   // 미니게임(game/mini.js)에는 친해지기 칸이 없다
  var n = st.bond[B.e.id] || 0, max = B.e.hearts || 3, h = $("bHeart"); h.textContent = "";
  for (var i = 0; i < max; i++) { var c = document.createElement("i"); if (i < n) c.className = "on"; h.appendChild(c); }
  $("bBond").setAttribute("aria-label", "친해지기 " + n + "/" + max);
  $("bInfo").textContent = B.info || "";
}
function battleMenu() {
  if (!B || B.mini) return;
  var e = B.e, items = [];
  B.mode = "idle"; B.info = ""; bHud();
  if (e.quiz && e.quiz.length) items.push({ label: "성경 골든벨", pick: quiz });
  if (e.plane) items.push({ label: "종이비행기", pick: planeStart });
  if (e.pong) items.push({ label: "탁구", pick: pongStart });   // game/pingpong.js
  items.push({ label: "인사하기", pick: greet });
  items.push({ label: "다음에 놀자", pick: function () { talk(e.name, e.later || ["또 놀아요!"], closeBattle); } });
  openMenu("무엇을 할까요?", items);
}
function closeBattle() { $("battle").hidden = true; B = null; chipSwap(CHIP); placeEncounters(); save(); busyUntil = performance.now() + 200; }
// 친해지기 한 칸. 다 차면 친구가 되고 선물을 준다
// must: "pong" 처럼 적으면 그 놀이를 한 번은 이겨야 마지막 칸이 채워진다 (how: 무엇으로 친해졌는지)
function bondUp(ls, how) {
  var e = B.e, max = e.hearts || 3;
  if (how) st.bond[e.id + ":" + how] = 1;
  if (e.must && !st.bond[e.id + ":" + e.must] && (st.bond[e.id] || 0) >= max - 1) {
    save(); ding();
    return talk("", ls.concat(e.mustSay || ["마지막 한 칸은 다른 놀이로 채워야 해요."]), battleMenu);
  }
  st.bond[e.id] = Math.min(max, (st.bond[e.id] || 0) + 1); save(); bHud(); ding();
  if (st.bond[e.id] < max) return talk("", ls.concat([encCall(e) + "와 조금 더 친해졌어요!"]), battleMenu);
  talk("", ls.concat([encCall(e) + "와 친구가 되었어요!"]), function () {
    talk(e.name, e.win || ["우리 이제 친구예요!"], function () {
      emit("friend:" + e.id);
      if (e.reward && ITEMS[e.reward]) { addItem(e.reward); toast(ITEMS[e.reward].name + " 을(를) 받았어요!", e.reward); }
      fanfare(); closeBattle();
    });
  });
}
function greet() {
  var e = B.e;
  if (st.bond[e.id + ":hi"]) return talk(e.name, e.greetAgain || ["벌써 인사했잖아요! 다른 거 해요."], battleMenu);
  st.bond[e.id + ":hi"] = 1;
  talk(e.name, e.greet || ["안녕하세요!"], function () { bondUp([]); });
}
// 성경 골든벨: quiz 의 a 첫 번째가 정답. 보기는 섞어서 보여준다
function quiz() {
  var e = B.e, k = (st.bond[e.id + ":q"] || 0) % e.quiz.length, Q = e.quiz[k], right = Q.a[0];
  st.bond[e.id + ":q"] = k + 1;
  var opts = Q.a.slice(); for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
  talk(e.name, ["성경 골든벨! 문제 나갑니다."], function () {
    B.info = "성경 골든벨 " + (k + 1) + "번 문제"; bHud();
    var items = opts.map(function (a) { return { label: a, pick: function () {
      if (a === right) return bondUp(["딩동댕! 정답이에요."].concat(Q.why ? [Q.why] : []));
      bumpSound(); talk(e.name, ["땡! 정답은 '" + right + "' 예요.", "괜찮아요, 다른 문제도 있어요!"], battleMenu);
    } }; });
    items.noEsc = true;
    openMenu(Q.q, items);
  });
}
// 종이비행기: A 를 세 번 눌러 접고, 움직이는 막대가 초록색에 올 때 A 로 날린다. 아이 기록보다 멀리 가면 이긴다
var PX0 = 30, PXM = 4.7;   // 던지는 곳, 1m 당 칸 수
function planeStart() {
  var e = B.e, r = e.plane.record || [10, 14];
  B.hj = r[0] + Math.round(Math.random() * (r[1] - r[0])); B.mine = null; B.folds = 0;
  talk(e.name, e.plane.say || ["종이비행기 멀리 날리기 해요!"], function () {
    talk(e.name, ["제 기록은 " + B.hj + "m 예요. 이겨 볼래요?"], function () {
      B.mode = "fold"; B.info = "A 를 세 번 눌러 종이를 접어요 (0/3)"; bHud();
    });
  });
}
function needle() { var p = ((performance.now() - B.aimT) / 900) % 2; return p < 1 ? p : 2 - p; }
function battleA() {
  if (B.mini) return B.mini.a && B.mini.a(B);
  if (B.mode === "pong") return pongA();
  if (B.mode === "fold") {
    B.folds++; blip();
    if (B.folds < 3) B.info = "A 를 세 번 눌러 종이를 접어요 (" + B.folds + "/3)";
    else { B.mode = "aim"; B.aimT = performance.now(); B.info = "막대가 초록색에 올 때 A 를 눌러 날려요!"; }
    return bHud();
  }
  if (B.mode === "aim") {
    var s = needle();
    B.mine = Math.round(3 + 17 * Math.max(0, 1 - Math.abs(s - 0.8) / 0.3));
    B.mode = "fly"; B.flyT = performance.now(); B.info = ""; bHud(); whoosh();
    return;
  }
  if (B.mode === "idle") battleMenu();
}
function landed() {
  var e = B.e;
  B.mode = "land"; B.info = "나 " + B.mine + "m · " + encCall(e) + " " + B.hj + "m"; bHud();
  setTimeout(function () {
    if (!B) return;
    if (B.mine > B.hj) return bondUp(["와! 종이비행기가 " + B.mine + "m 날아갔어요!"]);
    bumpSound();
    talk(e.name, [B.mine === B.hj ? "똑같아요! 한 번 더 해요." : "아깝다! 제가 이겼어요.", "막대가 초록색 한가운데 올 때 누르면 멀리 날아가요."], battleMenu);
  }, 600);
}
var PLANE = ["oo........", "owoo......", "owwwoo....", "owwwwwwoo.", "oggoo.....", "oo........"];
function bRows(rows, x, y, col) {
  rows.forEach(function (r, yy) { for (var xx = 0; xx < r.length; xx++) if (r[xx] !== ".") { bctx.fillStyle = r[xx] === "o" ? "#2a2420" : r[xx] === "g" ? "#9aa3ad" : col || "#fbf7ee"; bctx.fillRect(x + xx, y + yy, 1, 1); } });
}
function bFlag(d, col) {
  var x = Math.round(PX0 + d * PXM);
  bctx.fillStyle = "#2a2420"; bctx.fillRect(x, 54, 1, 10); bctx.fillStyle = col; bctx.fillRect(x + 1, 54, 5, 3);
}
// 만남 화면과 미니게임의 바탕: 벽과 바닥
function bRoom(g) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#efe6d4"; g.fillRect(0, 0, 128, 72);
  g.fillStyle = "#a2937b"; g.fillRect(0, 0, 128, 3);
  g.fillStyle = "#d6c9b0"; g.fillRect(0, 40, 128, 6);
  g.fillStyle = "#dcd6c8"; g.fillRect(0, 46, 128, 26);
  g.fillStyle = "#cdc6b5"; g.fillRect(0, 46, 128, 1); for (var x = 0; x < 128; x += 16) g.fillRect(x, 47, 1, 25);
}
function bDraw() {
  if (B.mini) return B.mini.draw(bctx, performance.now(), B);
  if (B.mode === "pong") return pongDraw(bctx, performance.now());
  var g = bctx, now = performance.now(), e = B.e;
  bRoom(g);
  var plane = B.mode === "fold" || B.mode === "aim" || B.mode === "fly" || B.mode === "land";
  if (plane) for (var m = 5; m <= 20; m += 5) { g.fillStyle = "#b8ad97"; g.fillRect(Math.round(PX0 + m * PXM), 66, 1, 4); }
  if (plane && B.hj) bFlag(B.hj, "#e53935");
  // 나(왼쪽)와 아이(오른쪽, 오른쪽에서 걸어 들어온다)
  var slide = reduce ? 0 : Math.max(0, 1 - (now - B.t0) / 450), bob = reduce ? 0 : (now / 400 | 0) % 2;
  g.fillStyle = "rgba(0,0,0,.15)"; g.fillRect(12, 49, 20, 3); g.fillRect(96 + Math.round(slide * 60), 49, 20, 3);
  g.drawImage(personImg(st.look, "right", 0), 0, 0, 16, 16, 6, 18, 32, 32);
  g.drawImage(personImg(e.look, "left", slide > 0 && (now / 120 | 0) % 2 ? 1 : 0), 0, 0, 16, 16, 90 + Math.round(slide * 60), 18 - (slide ? 0 : bob), 32, 32);
  if (B.mode === "fold") {
    var f = B.folds;
    if (f === 0) { g.fillStyle = "#2a2420"; g.fillRect(33, 31, 8, 8); g.fillStyle = "#fbf7ee"; g.fillRect(34, 32, 6, 6); }
    else if (f === 1) bRows(["o.......", "owo.....", "owwwo...", "owwwwwo.", "oooooooo"], 33, 32);
    else bRows(PLANE, 33, 32);
  }
  if (B.mode === "aim") {
    bRows(PLANE, 33, 32);
    var s = needle();
    g.fillStyle = "#2a2420"; g.fillRect(23, 6, 82, 8);
    g.fillStyle = "#fbf7ee"; g.fillRect(24, 7, 80, 6);
    g.fillStyle = "#f0c040"; g.fillRect(24 + 80 * 0.6, 7, 80 * 0.4, 6);
    g.fillStyle = "#4caf50"; g.fillRect(24 + 80 * 0.72, 7, 80 * 0.16, 6);
    g.fillStyle = "#2a2420"; g.fillRect(Math.round(23 + 80 * s), 4, 2, 12);
  }
  if (B.mode === "fly" || B.mode === "land") {
    var t = Math.min(1, (now - B.flyT) / 1300), dx = B.mine * PXM;
    var px = PX0 + dx * t, py = 32 + (58 - 32) * t - 22 * Math.sin(Math.PI * t);
    bRows(PLANE, Math.round(px), Math.round(py));
    if (t >= 1) { bFlag(B.mine, "#2f5fae"); if (B.mode === "fly") landed(); }
  }
}
