// 예임 GO · 걷기, 살펴보기, 대화, 엘리베이터, 카페, 미션, 가방, 위쪽 표시, 투어 띄우기, 초대장
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

/* ---------- 움직이기 ---------- */
var held = [], last = 0, busyUntil = 0;
function busy() {
  return !$("dialog").hidden || !$("menu").hidden || !$("bag").hidden || !$("overlay").hidden || !$("inviteV").hidden ||
    !$("title").hidden || !$("battle").hidden || !$("chat").hidden || performance.now() < busyUntil;
}
// 본당 의자(h)에 앉기: 의자 칸으로 올라가 무대 쪽을 본다 (3장 새 친구 가족처럼). 방향 버튼을 누르면 앉기 전 자리로 일어난다
// 장의 sitAfter 일이 있으면 그 뒤부터 (1장: 성경책을 찾은 뒤. 그 전에는 의자를 살펴보기만)
function canSit() { return !G.sitAfter || !!st.ev[G.sitAfter]; }
function sitDown(x, y) { P.sit = { x: P.x, y: P.y }; P.x = P.fx = x; P.y = P.fy = y; P.dir = "up"; P.moving = false; blip(); netPos(); save(); }
function standUp(d) { P.x = P.fx = P.sit.x; P.y = P.fy = P.sit.y; P.sit = null; P.dir = d; P.moving = false; netPos(); save(); }
function tryMove(d) {
  if (P.sit) return standUp(d);
  P.dir = d;
  var m = maps[P.map], nx = P.x + DX[d], ny = P.y + DY[d];
  // 어두운 곳: 비출 것(need, 예: 바울의 작은 조명)이 없으면 들어가지 못한다
  var dk = walkable(m, nx, ny) && darkAt(P.map, nx, ny);
  if (dk && dk.need && !has(dk.need) && !darkAt(P.map, P.x, P.y)) { held = []; return talk("", dk.needSay || ["너무 어두워서 들어갈 수 없어요."], null); }
  if (walkable(m, nx, ny)) { P.fx = P.x; P.fy = P.y; P.x = nx; P.y = ny; P.moving = true; P.t = 0; P.step ^= 1; return; }
  if (tileAt(m, nx, ny) === "E") { held = []; elevatorMenu(); return; }
  bumpSound();
}
function arrived() {
  var m = maps[P.map];
  // 아직 준비 중인 곳(예: 1층 바깥 문, 1장의 5층 계단)에 들어서면 안내만 하고 한 칸 물러선다. 계단보다 먼저 본다
  var z = (G.soon || []).filter(function (s) { return inBox(s, P.map, P.x, P.y); })[0];
  if (z) { held = []; updateHud(); return talk("", z.say || ["여기는 지금 준비 중이에요."], function () { P.x = P.fx; P.y = P.fy; P.dir = BACK[P.dir]; save(); }); }
  var stp = tileAt(m, P.x, P.y) === "s" && stairsAt(m, P.x, P.y);
  if (stp && maps[stp.sx.to]) return useStairs(stp.sx);
  updateHud(); netPos(); save();
  // 어두운 곳에 처음 들어서면 한마디 (예: 작은 조명을 켰어요)
  // door 가 있으면 그 칸(통로)을 지날 때, 없으면 어두운 칸에 들어설 때. 그때부터 조명이 켜진다
  var dk = (G.dark || []).filter(function (d) {
    return d.emit && !st.ev[d.emit] && !(d.until && st.ev[d.until]) && (!d.need || has(d.need)) && inBox(d.door || d, P.map, P.x, P.y);
  })[0];
  if (dk) { held = []; emit(dk.emit); save(); return talk("", dk.say || [], checkEncounter); }
  // 사람이 불러 세우기 (acts 의 call): 할 일이 열린 뒤 그 구역에 들어서면 그 사람이 먼저 불러 세운다 (예: 3장 하준이의 종이 독수리)
  var cl = callAt();
  if (cl) { held = []; return callStop(cl.o, cl.a); }
  checkEncounter();
}
function callAt() {
  var hit = null;
  maps[P.map].objs.forEach(function (o) {
    if (hit || o.type !== "person" || !o.acts || !visible(o)) return;
    var a = o.acts.filter(actReady)[0];
    if (a && a.call && inBox(merged({ map: P.map }, a.call), P.map, P.x, P.y)) hit = { o: o, a: a };
  });
  return hit;
}
function callStop(o, a) {
  o.home = { x: o.x, y: o.y, dir: o.dir };   // 다 끝나면 돌아갈 자리
  // 서로 마주 본다
  var dx = P.x - o.x, dy = P.y - o.y;
  o.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  P.dir = BACK[o.dir];
  blip();
  // 첫마디로 부르고, 내 앞까지 뛰어와서 나머지 말을 한다 (2장 시온이·새 친구처럼 걸어서). 다 끝나면 제자리로 돌아간다
  var say = a.call.say || ["저기요! 잠깐만요!"], name = nameOf(o);
  talk(name, say.slice(0, 1), function () {
    comeTo(o, function () {
      var go = function () { runAct(o, a); };
      if (say.length > 1) talk(name, say.slice(1), go); else go();
    });
  });
}
// 사람이 내 앞 칸까지 걸어온다. 오는 동안은 움직이지 않는다
function comeTo(o, cb) {
  var m = maps[P.map], path = walkPath(m, o.x, o.y, P.x, P.y);
  if (!path || path.length <= 2) { o.home = null; return cb(); }   // 길이 없거나 이미 옆이면 그대로
  path.pop();
  busyUntil = performance.now() + 60000;
  o.leaving = true;   // 걷는 모습(view.js)과 길 찾기에서 비켜 주기
  walkers.push({ o: o, path: path, t: 0, k: 0, ms: STEP_MS * 0.7, done: function () {
    var dx = P.x - o.x, dy = P.y - o.y;
    o.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    P.dir = BACK[o.dir]; busyUntil = 0; cb();
  } });
}
// 할 일을 마친 뒤 제자리로 걸어서 돌아간다 (comeTo 로 왔던 사람)
function goHome(o) {
  var h = o.home; if (!h) return;
  var path = walkPath(maps[P.map], Math.round(o.x), Math.round(o.y), h.x, h.y);
  o.home = null;
  if (!path || path.length < 2) return;
  o.leaving = true;
  walkers.push({ o: o, path: path, t: 0, k: 0, done: function () { o.dir = h.dir; } });
}
function useStairs(sx) {
  held = []; busyUntil = performance.now() + 500;
  $("cv").classList.add("fade"); stepsSound();
  setTimeout(function () {
    warp(sx.to, sx.x, sx.y, sx.dir || "down");
    $("cv").classList.remove("fade");
    if (sx.label) toast(sx.label);
  }, reduce ? 0 : 350);
}
function warp(map, x, y, dir) {
  P.map = map; P.x = x; P.y = y; P.dir = dir; P.moving = false;
  updateHud(); netPos(); save(); emit("map:" + map);
}
function tick() {
  var now = performance.now(), dt = Math.min(250, now - (last || now)); last = now;
  if (P.moving) {
    P.t += dt / stepMs();
    if (P.t >= 1) { P.moving = false; P.t = 0; arrived(); }
  }
  if (!P.moving && held.length && !busy()) tryMove(held[held.length - 1]);
  // 다른 사람 위치는 받은 곳으로 부드럽게 따라간다
  Object.keys(others).forEach(function (id) {
    var o = others[id], sp = dt / (STEP_MS * 0.6);   // 빨리 걷는 사람(종이 독수리)도 뒤처져 보이지 않게 넉넉히
    o.dx += Math.max(-sp, Math.min(sp, o.x - o.dx)); o.dy += Math.max(-sp, Math.min(sp, o.y - o.dy));
  });
  walkStep(dt);
  draw();
  if (B && !$("battle").hidden) bDraw();   // 번쩍이는 동안(아직 시작 전)은 그리지 않는다
}
// 사람이 걸어서 나가기 (acts 의 leave). 한 칸씩 길을 따라 걷고, 다 걸으면 사라진다 (show 조건대로)
var walkers = [];
function leaveTo(o, to) {
  var m = maps[P.map], path = walkPath(m, o.x, o.y, to.x, to.y);
  if (!path) return;
  o.leaving = true; walkers.push({ o: o, path: path, t: 0, k: 0, hold: true });   // 대사가 끝나면 걷기 시작 (go)
}
function walkPath(m, sx, sy, tx, ty) {
  var prev = {}, q = [[sx, sy]], key = function (x, y) { return x + "," + y; };
  prev[key(sx, sy)] = null;
  while (q.length) {
    var c = q.shift();
    if (c[0] === tx && c[1] === ty) { var out = []; for (var p = c; p; p = prev[key(p[0], p[1])]) out.unshift(p); return out; }
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      var nx = c[0] + d[0], ny = c[1] + d[1], k = key(nx, ny);
      if (k in prev || nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || SOLID.indexOf(tileAt(m, nx, ny)) >= 0) return;
      var ob = objAt(m, nx, ny); if (ob && !ob.leaving) return;
      prev[k] = c; q.push([nx, ny]);
    });
  }
  return null;
}
function walkStep(dt) {
  walkers = walkers.filter(function (w) {
    if (w.hold) return true;
    var a = w.path[w.k], b = w.path[w.k + 1];
    var end = function (p) { w.o.leaving = false; w.o.x = p[0]; w.o.y = p[1]; if (w.done) w.done(); return false; };
    if (!b) return end(a);
    w.t += dt / (w.ms || STEP_MS * 1.3);
    if (w.t >= 1) { w.t = 0; w.k++; a = b; b = w.path[w.k + 1]; if (!b) return end(a); }
    w.o.dir = b[0] > a[0] ? "right" : b[0] < a[0] ? "left" : b[1] > a[1] ? "down" : "up";
    w.o.x = a[0] + (b[0] - a[0]) * w.t; w.o.y = a[1] + (b[1] - a[1]) * w.t; w.o.walking = true;
    return true;
  });
}
function frame() { tick(); requestAnimationFrame(frame); }
// 화면 갱신이 멈추거나 느려지는 브라우저(일부 인앱 브라우저 등)에서도 걸음이 멈추지 않도록 시간으로 한 번 더 돌린다
var ready = false;   // 모든 파일을 불러온 뒤(main.js 끝)에야 돌린다
setInterval(function () { if (ready && performance.now() - last > 120) tick(); }, 60);

/* ---------- 살펴보기 (A) ---------- */
function interact() {
  if (!$("dialog").hidden) return advance();
  if (!$("menu").hidden) return menuPick();
  if (!$("bag").hidden) { $("bag").hidden = true; return; }
  if (B && !$("battle").hidden) return battleA();
  if (busy() || P.moving) return;
  var fx = P.x + DX[P.dir], fy = P.y + DY[P.dir], m = maps[P.map], o = objAt(m, fx, fy), ch = tileAt(m, fx, fy);
  if (ch === "E") return elevatorMenu();
  // 살펴보는 칸 (장의 spots. 예: 거울에 비친 반짝임). 말을 하고 emit 일을 남긴다
  var sp = spotAt(P.map, fx, fy);
  if (sp && sp.tile && o && o.type === "person") sp = null;   // 의자에 앉은 사람에게는 말을 건다 (3장 새 친구 가족)
  // 숨겨진 물건 찾기. 물건 위(예: 트리 꼭대기)에 숨은 것도 먼저 찾는다
  var f = findAt(P.map, fx, fy);
  // 빈 의자: 숨은 물건이 없으면 앉는다. 의자 칸의 일(3장 기도, 송구영신예배)은 앉은 다음에 이어진다
  if (ch === "h" && !P.sit && !f && !o && canSit()) { sitDown(fx, fy); if (sp) return runSpot(sp); return; }
  if (sp) { blip(); return runSpot(sp); }
  if (f) {
    blip();
    if (f.need && !has(f.need)) return talk("", f.needSay || ["무언가가 더 있어야 할 것 같아요."], null);
    return talk("", f.say || ["무언가를 찾았어요!"], function () {
      if (f.game) return startMini(f.game, function () { gotFind(f); }, f.gameOpt);   // 미니게임을 이겨야 얻는 물건
      gotFind(f);
    });
  }
  if (o) { blip(); return useObject(o); }
  if (G.look && G.look[ch]) { blip(); talk("", [hintFor(fx, fy) || G.look[ch]], null); }
}
// 아직 찾지 않은 물건. after 일이 있어야 보인다 (예: 거울을 본 뒤에야 테이블 밑 조각이 보임)
function findAt(map, x, y) {
  return (G.finds || []).filter(function (f) {
    if (f.map !== map || f.x !== x || f.y !== y || st.found[findKey(f)] || KEEP.found[findKey(f)] || !evAll(f.after)) return false;
    return (ITEMS[f.item] || {}).total || (!has(f.item) && !st.ev["get:" + f.item]);
  })[0];
}
function gotFind(f) {
  st.found[findKey(f)] = true;
  if ((ITEMS[f.item] || {}).keep) { KEEP.found[findKey(f)] = true; saveKeep(); }   // 장을 넘는 물건은 다른 장에서 다시 나오지 않게
  addItem(f.item);
  if (f.emit) emit(f.emit);   // 찾은 일을 기억해 두면 사람 대사를 바꿀 수 있다 (예: 트리 조각을 얻은 뒤의 하준이)
  var it = ITEMS[f.item] || {}, n = st.counts[f.item] || 0;
  if (it.total) toast(n >= it.total ? (it.doneText || it.name + " 을(를) 모두 모았어요!") : it.name + " " + n + "/" + it.total, f.item);
  else toast(it.name + " 을(를) 얻었어요!", f.item);
  fanfare(); save();
  if (f.got) talk("", f.got, null);
}
// tile 이 있으면 그 글자의 칸 어디든 (예: 본당 의자 "h"). before 일이 있으면 더는 아님
function spotAt(map, x, y) {
  return (G.spots || []).filter(function (s) {
    var here = s.tile ? tileAt(maps[map], x, y) === s.tile : s.x === x && s.y === y;
    return s.map === map && here && evAll(s.after) && !(s.before && st.ev[s.before]);
  })[0];
}
// 살펴보는 칸: say → game(미니게임) → get, emit → done(who 의 말) → invite
function runSpot(sp) {
  function finish() {
    if (sp.get) { addItem(sp.get); toast((ITEMS[sp.get] || {}).name + " 을(를) 받았어요!", sp.get); fanfare(); }
    if (sp.emit) emit(sp.emit);
    save();
    talk(sp.who || "", sp.done || [], function () { if (sp.invite && st.q >= QUESTS.length) showInvite(); });
  }
  // games: [{ game, gameOpt }, ...] 이면 미니게임 여럿을 차례로 (3장: 송구영신 장면 → 표어 맞추기)
  var list = sp.games || (sp.game ? [{ game: sp.game, gameOpt: sp.gameOpt }] : []);
  function next(i) { if (i >= list.length) return finish(); startMini(list[i].game, function () { next(i + 1); }, list[i].gameOpt); }
  talk("", sp.say || [], function () { next(0); });
}
// 지금 찾아야 하는 물건이 이 층에 있으면, 살펴본 곳이 얼마나 가까운지 알려 준다 (finds 의 hint: [먼 곳, 가까운 곳, 바로 옆])
function hintFor(x, y) {
  var q = QUESTS[st.q]; if (!q) return "";
  var f = (G.finds || []).filter(function (f) { return f.hint && f.map === P.map && q.until === "get:" + f.item && !st.found[findKey(f)]; })[0];
  if (!f) return "";
  var d = Math.abs(f.x - x) + Math.abs(f.y - y);
  // {dir}: 물건이 살펴본 곳보다 위(무대 쪽)면 "앞", 아래면 "뒤", 같은 줄이면 "옆"
  var dir = f.y < y ? "앞" : f.y > y ? "뒤" : "옆";
  return (f.hint[d <= 2 ? 2 : d <= 5 ? 1 : 0] || "").replace(/\{dir\}/g, dir);
}
// nameIf: [{ after, name }] 어떤 일이 있은 뒤에는 이름표가 바뀐다 (예: 이름을 물어본 뒤 "새 친구" → "소망")
function nameOf(o) {
  var n = (o.nameIf || []).filter(function (x) { return evAll(x.after); })[0];
  if (n) o.name = n.name;
  return o.name || "";
}
// 할 일이 열렸나: after 일이 다 있었고, 아직 안 했고(emit), lack 물건이 없을 때만 (lack: 앞 장을 안 한 사람에게 그 장의 물건을 주는 할 일)
function actReady(a) { return evAll(a.after) && !(a.emit && st.ev[a.emit]) && !(a.lack && has(a.lack)); }
function useObject(o) {
  if (o.type === "person") {
    o.dir = BACK[P.dir]; nameOf(o);
    var en = o.battle && encById(o.battle);
    if (en && !st.ev["friend:" + en.id]) return talk(o.name || "", en.again || ["또 놀아 줄 거예요?"], function () { startBattle(en, false); });
    // 할 일(acts): after 일이 다 있었고 아직 안 한 것 중 첫 번째를 한다
    var act = (o.acts || []).filter(actReady)[0];
    if (act) return runAct(o, act);
    var done = st.q >= QUESTS.length, gv = o.give;
    if (gv && !st.given[o.id] && has(gv.need)) {
      return talk(o.name || "", o.sayGive || ["고마워요!"], function () {
        dropItem(gv.need); st.given[o.id] = true;
        if (gv.get) { addItem(gv.get); toast((ITEMS[gv.get] || {}).name + " 을(를) 받았어요!", gv.get); fanfare(); }
        emit("talk:" + o.id); save();
      });
    }
    // 할 일을 마친 뒤 다시 말을 걸면, 마지막으로 마친 할 일의 then 대사
    var then = (o.acts || []).filter(function (a) { return a.then && a.emit && st.ev[a.emit]; }).pop();
    // sayIf: 어떤 일이 있은 뒤(after), 다른 일이 있기 전(before)에만 하는 말. 미션 순서를 앞질렀을 때 어긋나는 대사를 바로잡는다
    var si = (o.sayIf || []).filter(function (s) { return evAll(s.after) && !(s.before && st.ev[s.before]); })[0];
    var lines = (si && si.say) || (o.sayAt && (done ? o.sayAt.done : o.sayAt[String(st.q)])) ||
      (then && then.then) || (gv && st.given[o.id] && o.sayAfter) || o.say || ["..."];
    return talk(o.name || "", lines, function () {
      emit("talk:" + o.id);
      if (o.invite && st.q >= QUESTS.length) showInvite();
    });
  }
  if (o.type === "sign") return talk("", o.say || [], null);
  return useThing(o);
}
// 사람의 할 일 하나: say → (고르기 choose 또는 미니게임 game) → get 아이템, emit 일 → done 대사 → (마지막이면 초대장)
function runAct(o, a) {
  function finish() {
    // leave: { to: {x, y}, with: [같이 나가는 사람 id] } 할 일을 마치면 걸어서 나간다 (예: 새 친구와 시온이가 3층 문 밖으로)
    if (a.leave) [o.id].concat(a.leave.with || []).forEach(function (id) {
      var who = maps[P.map].objs.filter(function (x) { return x.id === id && visible(x); })[0];
      if (who) leaveTo(who, a.leave.to);
    });
    if (a.drop) [].concat(a.drop).forEach(function (i) { dropItem(i); delete st.counts[i]; });   // 쓴 물건은 가방에서 뺀다 (예: 무대에 단 별조각, 돌려 드린 카드)
    if (a.get) { addItem(a.get); var it = ITEMS[a.get] || {}, n = st.counts[a.get] || 0; toast(it.total ? it.name + " " + n + "/" + it.total : it.name + " 을(를) 받았어요!", a.get); fanfare(); }
    if (a.emit) emit(a.emit);
    emit("talk:" + o.id); save();
    talk(nameOf(o), a.done || [], function () {
      walkers.forEach(function (w) { w.hold = false; });
      goHome(o);
      if (a.chain) { var nx = (o.acts || []).filter(actReady)[0]; if (nx) return runAct(o, nx); }   // chain: 다음 할 일로 바로 이어짐
      if (o.invite && st.q >= QUESTS.length) showInvite();
    });
  }
  talk(o.name || "", a.say || [], function () {
    if (a.choose) {
      var items = a.choose.options.map(function (op) { return { label: op.label, pick: function () { talk(o.name || "", op.say || [], op.ok ? finish : null); } }; });
      return openMenu(a.choose.q || "뭐라고 할까요?", items);
    }
    if (a.game) return startMini(a.game, finish, a.gameOpt);
    finish();
  });
}
// 악기, 카페 카운터
function useThing(o) {
  if (o.type === "inst") return openTour({ scene: o.scene || sceneHere(), open: "inst:" + o.id });
  if (o.type === "planeboard") return planeBoard(o);   // 종이비행기 기록 겨루기 (game/planefly.js)
  if (o.type === "cafe") {
    // 커피 쿠폰이 있으면 실제 교환권으로 바꾸는 카페 화면을, 이미 바꿨으면 교환권을 다시 보여준다
    if (st.ticket) return showTicket();
    if (has("coupon")) return talk("바리스타", ["커피 쿠폰이네요! 실제 음료 교환권으로 바꿔 드릴게요.", "드시고 싶은 음료를 골라 주세요."], cafeMenu);
    return talk("바리스타", G.cafeNeed || ["커피 쿠폰이 있으면 음료 교환권으로 바꿔 드려요.", "3층 어딘가에서 우는 아이를 도와주면 쿠폰을 받을지도 몰라요."], null);
  }
}

/* ---------- 대화창 ---------- */
var lines = [], li = 0, shown = 0, typing = null, after = null;
function talk(name, ls, done) {
  lines = ls.slice(); li = 0; after = done; held = [];
  if (!lines.length) { if (done) done(); return; }
  $("dName").textContent = name; $("dialog").hidden = false; type();
}
function type() {
  var full = lines[li] || ""; shown = 0; clearInterval(typing);
  $("dMore").hidden = true;
  if (reduce) { $("dText").textContent = full; $("dMore").hidden = false; return; }
  typing = setInterval(function () {
    shown++; $("dText").textContent = full.slice(0, shown);
    if (shown >= full.length) { clearInterval(typing); typing = null; $("dMore").hidden = false; }
  }, 28);
}
function advance() {
  if (typing) { clearInterval(typing); typing = null; $("dText").textContent = lines[li]; $("dMore").hidden = false; return; }
  blip(); li++;
  if (li < lines.length) return type();
  $("dialog").hidden = true; busyUntil = performance.now() + 150;
  var f = after; after = null; if (f) f();
}
$("dialog").addEventListener("click", advance);

/* ---------- 엘리베이터 ---------- */
var menuSel = 0, menuItems = [];
function elevatorMenu() {
  openMenu("몇 층으로 갈까요?", (G.elevator || []).filter(function (it) { return it.map !== P.map; }).concat([{ label: "그만두기" }]));
}
// 고르기 창 (엘리베이터 층, 카페 음료). 항목에 pick 함수가 있으면 고를 때 그 함수를 부른다
function openMenu(title, items) {
  var m = $("menu"); m.textContent = ""; held = [];
  var p = document.createElement("p"); p.textContent = title; m.appendChild(p);
  menuItems = items;
  menuItems.forEach(function (it, i) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = it.label + (it.soon ? " · 준비 중" : ""); b.setAttribute("role", "menuitem");
    if (it.soon) b.className = "soon";
    b.addEventListener("click", function () { menuSel = i; menuPick(); });
    m.appendChild(b);
  });
  menuSel = 0; markMenu(); m.hidden = false;
}
function markMenu() { Array.prototype.forEach.call($("menu").querySelectorAll("button"), function (b, i) { b.classList.toggle("sel", i === menuSel); }); }
function menuMove(d) { if (d === "up" || d === "down") { menuSel = (menuSel + (d === "up" ? -1 : 1) + menuItems.length) % menuItems.length; markMenu(); blip(); } }
function menuPick() {
  var it = menuItems[menuSel]; $("menu").hidden = true; busyUntil = performance.now() + 150;
  if (it && it.pick) return it.pick();
  if (it && it.soon) return talk("", it.soon === true ? [it.label + "은(는) 지금 준비 중이에요."] : it.soon, null);
  if (!it || !it.map) return;
  ding();
  $("cv").classList.add("fade");
  setTimeout(function () {
    warp(it.map, it.x, it.y, it.dir || "down");
    $("cv").classList.remove("fade");
    toast("띵! " + it.label + "입니다");
  }, reduce ? 0 : 450);
}

/* ---------- 카페: 게임 화면 안에서 음료를 고르고 쿠폰을 교환권으로 바꾼다 ---------- */
function cafeMenu() {
  var C = T.cafe || {}, menu = C.menu && C.menu.length ? C.menu : ["음료"];
  openMenu("어떤 음료로 할까요?", menu.map(function (d) {
    return { label: d, pick: function () {
      talk("바리스타", [d + " 로 할게요! 교환권을 드릴게요.", "교회에 오시면 카페에서 이 교환권을 보여 주세요."], function () {
        if (!has("coupon")) return;
        dropItem("coupon");
        st.ticket = { drink: String(d).slice(0, 20), at: Date.now() };
        updateBag(); save(); ding();
        emit("coupon"); showTicket();
      });
    } };
  }).concat([{ label: "다음에 할게요" }]));
}


/* ---------- 미션 ---------- */
// 일어난 일을 모두 기억해 두고, 지금 미션의 조건이 이미 일어났으면 바로 넘긴다 (순서를 앞질러 해도 막히지 않게)
function emit(ev) {
  st.ev[ev] = true;
  var moved = false;
  while (st.q < QUESTS.length && st.ev[QUESTS[st.q].until]) { st.q++; moved = true; }
  if (!moved) return;
  save(); updateQuest();
  toast(st.q < QUESTS.length ? "미션 완료! 다음 미션이 생겼어요" : (G.doneText || "미션 완료!"));
  fanfare();
}
function updateQuest() {
  var q = $("quest"); q.textContent = "";
  if (!QUESTS.length) { q.hidden = true; return; }
  var b = document.createElement("b"); b.textContent = st.q < QUESTS.length ? (st.q + 1) + "/" + QUESTS.length : "완료";
  q.appendChild(b); q.appendChild(document.createTextNode(st.q < QUESTS.length ? QUESTS[st.q].text : (G.doneText || "")));
}
var toastT = null;
function toast(msg, ico) { var t = $("toast"); t.textContent = ""; if (ico) t.appendChild(iconEl(ico, 48)); t.appendChild(document.createTextNode(msg)); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 1800); }

/* ---------- 가방 ---------- */
function updateBag() {
  var n = st.items.length + (st.ticket ? 1 : 0);
  $("bagBtn").textContent = n ? "가방 " + n : "가방";
}
function openBag() {
  var b = $("bag"); b.textContent = ""; held = [];
  var h = document.createElement("h3"); h.textContent = "가방"; b.appendChild(h);
  function row(title, desc, onClick, ico) {
    var it = document.createElement("button"); it.type = "button"; it.className = "item";
    it.appendChild(iconEl(ico, 40));
    var tx = document.createElement("span"); it.appendChild(tx);
    var t = document.createElement("b"); t.textContent = title; tx.appendChild(t);
    var d = document.createElement("small"); d.textContent = desc; tx.appendChild(d);
    it.addEventListener("click", onClick); b.appendChild(it);
  }
  st.items.forEach(function (id) {
    var it = ITEMS[id] || { name: id, desc: "" };
    // notes: [{ after, text }] 그 일이 있은 뒤 설명 아래에 덧붙는 글 (3장: 말씀 카드 뒷면에서 모은 낱말)
    var notes = (it.notes || []).filter(function (n) { return evAll(n.after); }).map(function (n) { return n.text; });
    row(it.name + (it.total ? " " + (st.counts[id] || 0) + "/" + it.total : ""), (it.desc || "") + (notes.length ? "\n" + (it.notesTitle || "메모") + ": " + notes.join(" · ") : ""), function () {}, id);
  });
  if (st.ticket) row("음료 교환권 · " + st.ticket.drink, "눌러서 보기. 카페에서 이 화면을 보여주세요", function () { b.hidden = true; showTicket(); }, "ticket");
  if (!st.items.length && !st.ticket) { var p = document.createElement("p"); p.textContent = "아직 아무것도 없어요."; b.appendChild(p); }
  var c = document.createElement("button"); c.type = "button"; c.className = "pill"; c.textContent = "닫기";
  c.addEventListener("click", function () { b.hidden = true; busyUntil = performance.now() + 150; }); b.appendChild(c);
  b.hidden = false;
}
$("bagBtn").addEventListener("click", function () { if ($("bag").hidden) openBag(); else $("bag").hidden = true; });

/* ---------- 위쪽 표시 ---------- */
function sceneHere() { var a = areaAt(maps[P.map], P.x, P.y); return a && a.scene; }
function updateHud() {
  var m = maps[P.map], a = areaAt(m, P.x, P.y);
  $("area").textContent = a ? a.name : m.name;
  // 장이 여럿이면 교회 이름 자리에 지금 장 이름 (누르면 장 고르기)
  var many = CHAPTERS.length > 1, cn = [G.chapter, G.title].filter(Boolean).join(" ");
  $("church").textContent = many && cn ? cn + " ▾" : (T.church && T.church.name) || "";
  $("place").classList.toggle("chap", many);
  $("place").setAttribute("aria-label", many ? cn + ", " + $("area").textContent + ". 누르면 다른 장을 고릅니다" : $("area").textContent);
  $("photoBtn").hidden = !(a && a.scene && T.scenes && T.scenes[a.scene]);
  netZone();
}
$("place").addEventListener("click", function () { if (CHAPTERS.length > 1 && !busy()) toTitle(); });
$("photoBtn").addEventListener("click", function () { var s = sceneHere(); if (s) openTour({ scene: s }); });

/* ---------- 360도 사진, 악기, 카페는 투어 화면(index.html)을 그대로 띄운다 ---------- */
function openTour(o) {
  held = []; chipPause(true);
  $("frame").src = "index.html#embed&scene=" + encodeURIComponent(o.scene || "") + (o.open ? "&open=" + encodeURIComponent(o.open) : "");
  $("overlay").hidden = false; $("backBtn").hidden = !!o.open;
}
function closeTour() { $("overlay").hidden = true; $("frame").src = "about:blank"; chipPause(false); busyUntil = performance.now() + 200; }
$("backBtn").addEventListener("click", closeTour);
window.addEventListener("message", function (e) {
  if (e.source !== $("frame").contentWindow || !e.data || !e.data.tour) return;
  var t = e.data.tour;
  if (t === "close") { closeTour(); if (pendingTicket) { pendingTicket = false; showTicket(); } return; }
  if (t === "coupon" && has("coupon")) {
    // 카페 화면에서 음료를 고르면 쿠폰을 쓰고 교환권이 생긴다
    dropItem("coupon");
    st.ticket = { drink: String(e.data.detail || "음료").slice(0, 20), at: Date.now() };
    updateBag(); save(); pendingTicket = true;
  }
  emit(t);
});
var pendingTicket = false;

/* ---------- 초대장, 교환권 ---------- */
function showCard(kind) {
  var inv = G.invite || T.invite || {}, C = T.cafe || {};   // 장마다 초대장이 다를 수 있다 (2장: 성탄 발표회)
  $("ticket").hidden = kind !== "ticket";
  if (kind === "ticket") {
    $("ivT").textContent = "음료 교환권"; $("ivLines").textContent = "";
    $("tkTitle").textContent = (C.title || "카페") + " · " + (C.couponTitle || "음료 한 잔");
    $("tkDrink").textContent = st.ticket.drink;
    $("tkChurch").textContent = (T.church && T.church.name) || "";
    $("tkNote").textContent = C.couponNote || "카페에서 이 화면을 보여주세요.";
    $("ivNote").textContent = "가방에서 언제든 다시 볼 수 있어요.";
    $("ivMap").hidden = true;
  } else {
    $("ivT").textContent = inv.title || ""; $("ivNote").textContent = inv.note || "";
    var ul = $("ivLines"); ul.textContent = "";
    (inv.lines || []).forEach(function (t) {
      var li2 = document.createElement("li");
      if (t && typeof t === "object") { var a = document.createElement(t.url ? "a" : "span"); a.textContent = t.text || t.url || ""; if (t.url) { a.href = t.url; a.target = "_blank"; a.rel = "noopener"; a.style.color = "inherit"; } li2.appendChild(a); }
      else li2.textContent = t;
      ul.appendChild(li2);
    });
    if (inv.map) { $("ivMap").href = inv.map; $("ivMap").hidden = false; }
  }
  $("inviteV").hidden = false; $("ivClose").focus();
}
function showInvite() { showCard("invite"); }
function showTicket() { if (st.ticket) showCard("ticket"); }
$("ivClose").addEventListener("click", function () { $("inviteV").hidden = true; busyUntil = performance.now() + 150; });
