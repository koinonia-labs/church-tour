// 예임 GO · 화면 크기와 그리기(draw)
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

/* ---------- 화면 크기 ---------- */
function resize() {
  var box = $("screen"), W = box.clientWidth, H = box.clientHeight;
  var want = W < 520 ? W / 11 : Math.min(48, W / 13);   // 폰 세로에서는 가로 11칸 안팎
  // 도트 한 칸이 화면의 실제 화소 몇 개인지를 정수로 맞춘다 (2.2배처럼 끊기면 칸마다 굵기가 달라 걸을 때 윤곽이 울렁인다)
  // 그래서 보이는 칸 수가 기기마다 조금 다르다 (390px 폰에서 11~12칸)
  var dpr = window.devicePixelRatio || 1, dot = Math.max(1, Math.floor(want * dpr / TS)), tile = dot * TS / dpr;
  VW = Math.max(9, Math.floor(W / tile)); VH = Math.max(7, Math.ceil(H / tile));
  cv.width = VW * TS; cv.height = VH * TS;
  // 가운데 두기도 실제 화소 단위로 (반 화소 어긋나면 다시 번진다)
  var cw = VW * TS * dot, ch = VH * TS * dot, left = Math.floor((W * dpr - cw) / 2) / dpr, top = Math.floor((H * dpr - ch) / 2) / dpr;
  [cv, $("bub")].forEach(function (el) {
    el.style.width = cw / dpr + "px"; el.style.height = ch / dpr + "px";
    el.style.left = left + "px"; el.style.top = top + "px"; el.style.transform = "none";
  });
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener("resize", resize);

/* ---------- 그리기 ---------- */
// 머리 위 말풍선 (함께 접속한 사람의 인사). 글자가 흐려지지 않게 도트 캔버스가 아니라 그 위에 보통 글자로 얹는다
var bubbles = {}, bubbleSeen = {};
function bubble(text, x, y, key) {
  bubbleSeen[key] = true;
  var el = bubbles[key];
  if (!el) { el = bubbles[key] = document.createElement("div"); el.className = "bb"; $("bub").appendChild(el); }
  if (el.textContent !== text) el.textContent = text;
  var k = cv.clientWidth / cv.width;
  el.style.left = Math.round((x + 8) * k) + "px"; el.style.top = Math.round((y - 1) * k) + "px";
}
function bubblesDone() {
  Object.keys(bubbles).forEach(function (key) { if (!bubbleSeen[key]) { bubbles[key].remove(); delete bubbles[key]; } });
  bubbleSeen = {};
}
function draw() {
  var m = maps[P.map], k = P.moving ? P.t : 1;
  var px = P.moving ? P.fx + (P.x - P.fx) * k : P.x, py = P.moving ? P.fy + (P.y - P.fy) * k : P.y;
  // 내 캐릭터를 가운데에 두되, 지도가 화면보다 크면 지도 밖이 덜 보이게
  var cx = px + 0.5 - VW / 2, cy = py + 0.5 - VH / 2;
  if (m.w <= VW) cx = (m.w - VW) / 2; else cx = Math.max(-0.5, Math.min(m.w - VW + 0.5, cx));
  // 위쪽은 표시(장소 이름, 미션)에 가리니 지도 맨 위(무대)가 그 아래로 보이도록 더 내려 준다
  if (m.h <= VH) cy = (m.h - VH) / 2; else cy = Math.max(-3, Math.min(m.h - VH + 0.5, cy));
  ctx.fillStyle = "#20242b"; ctx.fillRect(0, 0, cv.width, cv.height);
  var x0 = Math.floor(cx), y0 = Math.floor(cy), ox = Math.round((x0 - cx) * TS), oy = Math.round((y0 - cy) * TS);
  for (var y = 0; y <= VH + 1; y++) for (var x = 0; x <= VW + 1; x++) {
    var tx = x0 + x, ty = y0 + y;
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) continue;
    ctx.drawImage(tileImg(tileKey(m, tx, ty)), ox + x * TS, oy + y * TS);
  }
  m.stairs.forEach(function (s) { if (s.box) drawStairsSign(s, cx, cy); });
  // 모으는 물건(사탕 등)이 숨은 곳은 가끔 반짝인다. finds 에 see 가 있으면 그 아이템(예: 마음의 눈)을 가진 뒤에만 반짝인다
  var tw = performance.now() / 1000;
  // 장의 spots 중 sparkle 이 있는 곳(예: 거울)도 아직 안 봤으면 반짝인다. 키 큰 물건(트리) 위에 숨은 것은 꼭대기에서
  (G.finds || []).forEach(function (f, i) {
    if (f.map !== m.id || !(ITEMS[f.item] || {}).total || st.found[findKey(f)] || KEEP.found[findKey(f)] || !evAll(f.after) || (f.see && !has(f.see))) return;
    var tall = objAt(m, f.x, f.y), up = tall && TALL[tall.sprite] ? 1 : 0;
    sparkle(f.x, f.y - up, tw + i * 0.7);
  });
  (G.spots || []).forEach(function (s, i) {
    if (s.map === m.id && s.sparkle && evAll(s.after) && !(s.emit && st.ev[s.emit])) sparkle(s.x, s.y, tw + i * 0.9 + 0.3);
  });
  function sparkle(x, y, t) {
    if (reduce || (t % 2.4) > 0.5) return;
    var sx = Math.round((x - cx) * TS) + 11, sy = Math.round((y - cy) * TS) + 2;
    ctx.fillStyle = "#fffbe6"; ctx.fillRect(sx, sy - 2, 1, 5); ctx.fillRect(sx - 2, sy, 5, 1);
  }
  function at(wx, wy) { return [Math.round((wx - cx) * TS), Math.round((wy - cy) * TS)]; }
  function shadow(q) { ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(q[0] + 4, q[1] + 17, 8, 2); }
  // 아래쪽에 있는 것을 나중에 그려서 겹침이 자연스럽게
  var list = m.objs.filter(visible).map(function (o) { return { y: o.y, o: o }; });
  list.push({ y: py, me: true });
  if (net.inZone) Object.keys(others).forEach(function (id) { var o = others[id]; list.push({ y: o.dy, other: o, id: id }); });
  list.sort(function (a, b) { return a.y - b.y; });
  var now = performance.now();
  list.forEach(function (it) {
    if (it.me) {
      // 걷는 동안 반 칸은 다리를 벌린 그림. 위아래로 걸을 때는 한 걸음마다 좌우를 뒤집어 양발을 번갈아 낸다
      var p = at(px, py - 0.25), fr = P.moving && k < 0.5 ? 1 : 0;
      shadow(p);
      var img = personImg(st.look, P.dir, fr);
      if (fr && P.step && (P.dir === "up" || P.dir === "down")) {
        ctx.save(); ctx.translate(p[0] + 16, p[1]); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore();
      } else ctx.drawImage(img, p[0], p[1]);
      if (myEmo && now < myEmo.until) bubble(myEmo.text, p[0], p[1], "me");
      return;
    }
    if (it.other) {
      var ot = it.other, q0 = at(ot.dx, ot.dy - 0.25), mv = Math.abs(ot.dx - ot.x) + Math.abs(ot.dy - ot.y) > 0.05;
      shadow(q0);
      ctx.globalAlpha = 0.9;
      ctx.drawImage(personImg(ot.look, ot.dir, mv && (now / 120 | 0) % 2 ? 1 : 0), q0[0], q0[1]);
      ctx.globalAlpha = 1;
      if (ot.emo && now < ot.emoUntil) bubble(ot.emo, q0[0], q0[1], "o" + it.id);
      return;
    }
    var o = it.o, q = at(o.x, o.y);
    if (o.type === "person") {
      q = at(o.x, o.y - 0.25);
      shadow(q);
      ctx.drawImage(personImg(o.look, o.dir || "down", o.leaving && (now / 120 | 0) % 2 ? 1 : 0), q[0], q[1]);
      if (o.cry && !st.given[o.id] && (now / 400 | 0) % 2) { var ky = o.look && o.look.kid ? 2 : 0; ctx.fillStyle = "#5dade2"; ctx.fillRect(q[0] + 4, q[1] + 8 + ky, 1, 2); ctx.fillRect(q[0] + 11, q[1] + 9 + ky, 1, 2); }
      // 돌려받은 물건을 품에 안고 있다 (시온이의 파란 성경책)
      if (o.give && st.given[o.id] && itemImg(o.give.need)) ctx.drawImage(itemImg(o.give.need), 0, 0, 16, 16, q[0] + 5, q[1] + 9, 6, 6);
      if (questTarget(o)) drawBang(q, now);
    } else {
      var img2 = thingImg(o.type === "inst" ? (o.sprite || INST_THING[o.id] || "keys") : (o.sprite || o.type));
      if (img2) ctx.drawImage(img2, q[0], q[1] - (img2.height - TS));   // 키 큰 그림(트리)은 위 칸까지
      if (o.type === "cafe" && QUESTS[st.q] && QUESTS[st.q].until === "coupon" && has("coupon")) drawBang(q, now);
    }
  });
  // 어두운 곳: 칸마다 덮는다. 작은 조명(light)이 있으면 내 둘레만 보인다
  if ((G.dark || []).some(function (d) { return d.map === m.id; })) {
    var lampOn = function (d) { return has(d.need || "light") && (!d.emit || st.ev[d.emit]); };   // 통로를 지나며 켠 뒤부터
    for (var yy = 0; yy <= VH + 1; yy++) for (var xx = 0; xx <= VW + 1; xx++) {
      var tx2 = x0 + xx, ty2 = y0 + yy;
      var dz = darkAt(m.id, tx2, ty2); if (!dz) continue;
      var lamp = lampOn(dz) ? 2.2 : 0;
      var dd = Math.sqrt((tx2 - px) * (tx2 - px) + (ty2 - py) * (ty2 - py));
      var al = dd < lamp - 0.9 ? 0 : dd < lamp ? 0.5 : dd < lamp + 1 && lamp ? 0.8 : 0.94;
      if (al) { ctx.fillStyle = "rgba(10,10,20," + al + ")"; ctx.fillRect(ox + xx * TS, oy + yy * TS, TS, TS); }
    }
  }
  bubblesDone();
}
// 계단 위에 커다란 화살표 하나 (올라가면 ▲, 내려가면 ▼)
var ARROW = ["....o....", "...oxo...", "..oxxxo..", ".oxxxxxo.", "oxxxxxxxo", "oooxxxooo", "..oxxxo..", "..oxxxo..", "..ooooo.."];
function drawStairsSign(s, cx, cy) {
  var b = s.box, up = s.way !== "down", bob = reduce ? 0 : (performance.now() / 350 | 0) % 2;
  var px = Math.round(((b.x0 + b.x1 + 1) / 2 - cx) * TS) - 9, py = Math.round(((b.y0 + b.y1 + 1) / 2 - cy) * TS) - 9 + (up ? -bob : bob);
  ARROW.forEach(function (row, y) {
    var yy = up ? y : 8 - y;
    for (var x = 0; x < 9; x++) { var ch = row[x]; if (ch === ".") continue; ctx.fillStyle = ch === "o" ? "#2a2420" : (up ? "#fbf7ee" : "#f0c040"); ctx.fillRect(px + x * 2, py + yy * 2, 2, 2); }
  });
}
// 느낌표: 빨간색, 살짝 위아래로
function drawBang(q, now) {
  var bob = reduce ? 0 : (now / 300 | 0) % 2, x = q[0] + 6, y = q[1] - 10 + bob;
  ctx.fillStyle = "#2a2420"; ctx.fillRect(x, y, 4, 10);
  ctx.fillStyle = "#e53935"; ctx.fillRect(x + 1, y + 1, 2, 5); ctx.fillRect(x + 1, y + 7, 2, 2);
}
// 지금 미션에서 찾아가야 할 사람 머리 위에 느낌표
function questTarget(o) {
  var q = QUESTS[st.q]; if (!q) return false;
  if (q.until === "talk:" + o.id) return true;
  return !!(o.give && q.until === "get:" + o.give.get && has(o.give.need));
}
