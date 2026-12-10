// 예임 GO · 지도(maps, 계단), 진행 상태와 저장
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

/* ---------- 지도 ---------- */
var maps = {};
Object.keys(G.maps).forEach(function (id) {
  var m = G.maps[id], w = 0;
  m.rows.forEach(function (r) { w = Math.max(w, r.length); });
  var objs = (m.objects || []).map(function (o) { var c = {}; Object.keys(o).forEach(function (k) { c[k] = o[k]; }); return c; });
  maps[id] = { id: id, name: m.name || id, rows: m.rows, w: w, h: m.rows.length, areas: m.areas || [], objs: objs };
  // 계단: stairs 하나 또는 여러 개(배열). 여러 개면 at: {x, y, w, h} 로 어느 s 칸이 어느 계단인지 적는다
  // 방향: way ("up"/"down"), 없으면 층 번호(예: 4f → 3f 는 내려감)로 짐작
  maps[id].stairs = (m.stairs ? [].concat(m.stairs) : []).map(function (sx) {
    var a = parseInt(id, 10), b = parseInt(sx.to, 10), bx = null;
    m.rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (r[x] === "s" && (!sx.at || inBox(sx.at, sx.at.map, x, y))) {
      if (!bx) bx = { x0: x, y0: y, x1: x, y1: y }; else { bx.x0 = Math.min(bx.x0, x); bx.y0 = Math.min(bx.y0, y); bx.x1 = Math.max(bx.x1, x); bx.y1 = Math.max(bx.y1, y); }
    } });
    return { sx: sx, way: sx.way || (a && b ? (b > a ? "up" : "down") : ""), box: bx };
  });
});
function stairsAt(m, x, y) {
  for (var i = 0; i < m.stairs.length; i++) { var b = m.stairs[i].box; if (b && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return m.stairs[i]; }
  return null;
}
function tileAt(m, x, y) { var r = m.rows[y]; return r && r[x] !== undefined ? r[x] : " "; }
function objAt(m, x, y) { for (var i = 0; i < m.objs.length; i++) { var o = m.objs[i]; if (o.x === x && o.y === y && visible(o)) return o; } return null; }
function walkable(m, x, y) { return SOLID.indexOf(tileAt(m, x, y)) < 0 && !objAt(m, x, y); }
function areaAt(m, x, y) {
  for (var i = 0; i < m.areas.length; i++) { var a = m.areas[i]; if (x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h) return a; }
  return null;
}
function inBox(b, map, x, y) { return b && b.map === map && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h; }

/* ---------- 장 (chapters/) ---------- */
// 장마다 사람, 대사, 미션, 아이템이 다르다. 지도와 악기, 안내판은 config.js 의 maps 를 모든 장이 같이 쓴다.
// chapters 가 없으면 game 설정 자체를 한 장으로 본다 (예전 config 형식도 그대로 동작)
var CH_KEYS = ["chapter", "title", "subtitle", "start", "intro", "quests", "doneText", "finds", "encounters", "spots", "theme", "invite", "cafeNeed", "dark", "sitAfter"];
var BASE = {};
CH_KEYS.concat(["items", "look", "soon"]).forEach(function (k) { BASE[k] = G[k]; });
// hidden: true 인 장은 아직 공개 전. 주소에 #ch3 처럼 그 장 이름을 적어야만 나온다 (시험용)
function hashTag(id) { return location.hash.slice(1).split("&").indexOf(id) >= 0; }
var CHAPTERS = G.chapters && G.chapters.length ? G.chapters.filter(function (c) { return !c.hidden || hashTag(c.id); }) : [{ id: "" }];
var BASE_OBJS = {};
Object.keys(maps).forEach(function (id) { BASE_OBJS[id] = maps[id].objs; });
var CH = null, onChapter = [];   // onChapter: 장이 바뀔 때 다시 읽을 것 (만남 목록, 배경 음악)
function copyObj(o) { var c = {}; Object.keys(o).forEach(function (k) { c[k] = o[k]; }); return c; }
function merged(a, b) { var c = {}; [a, b].forEach(function (o) { if (o) Object.keys(o).forEach(function (k) { c[k] = o[k]; }); }); return c; }
function chapterById(id) { return CHAPTERS.filter(function (c) { return c.id === id; })[0]; }
function applyChapter(ch) {
  CH = ch;
  CH_KEYS.forEach(function (k) { G[k] = ch[k] !== undefined ? ch[k] : BASE[k]; });
  G.items = merged(BASE.items, ch.items); G.look = merged(BASE.look, ch.look);
  G.soon = (BASE.soon || []).concat(ch.soon || []);   // 장마다 더 막을 곳 (예: 1장은 5층 계단)
  Object.keys(maps).forEach(function (id) {
    maps[id].objs = BASE_OBJS[id].map(copyObj).concat((ch.people || []).filter(function (p) { return p.map === id; }).map(copyObj));
  });
  S0 = G.start || { map: Object.keys(maps)[0], x: 1, y: 1, dir: "down" };
  QUESTS = G.quests || []; ITEMS = G.items || {};
  onChapter.forEach(function (f) { f(); });
}
// 처음 고를 장: 주소의 #ch2 처럼 적힌 장 → 마지막으로 한 장 → 첫 장
function firstChapter() {
  var tags = location.hash.slice(1).split("&"), last = null;
  for (var i = 0; i < tags.length; i++) if (chapterById(tags[i])) return chapterById(tags[i]);
  try { last = localStorage.getItem("tour.game.last"); } catch (e) {}
  return chapterById(last) || CHAPTERS[0];
}
// 일어난 일(이벤트)이 모두 있었는지. 하나("talk:paul") 또는 여러 개(["all:star", "go:newkid"])
function evAll(list) { return !list || [].concat(list).every(function (e) { return st.ev[e]; }); }
// 사람에 show: { after, before } 가 있으면 그 사이에만 나온다 (예: 새 친구가 3층에서 무대로 옮겨 감)
function visible(o) { var s = o.show; return !s || o.leaving || (evAll(s.after) && !(s.before && st.ev[s.before])); }
// 어두운 곳 (장의 dark: [{ map, x, y, w, h, until, need, needSay, say, emit }]). until 일이 있으면 불이 켜져 밝아진다
function darkAt(map, x, y) {
  return (G.dark || []).filter(function (d) { return inBox(d, map, x, y) && !(d.until && st.ev[d.until]); })[0];
}

/* ---------- 상태와 저장 (저장이 안 되는 브라우저에서도 동작) ---------- */
var S0 = null, P = { map: "", x: 0, y: 0, dir: "down", moving: false, fx: 0, fy: 0, t: 0, step: 0 };
var QUESTS = [], ITEMS = {};
applyChapter(firstChapter());
P.map = S0.map; P.x = S0.x; P.y = S0.y; P.dir = S0.dir || "down";
var st = freshState();
function freshState() { return { q: 0, items: [], ev: {}, given: {}, found: {}, counts: {}, bond: {}, ticket: null, look: { hair: HAIRS[0], shirt: SHIRTS[0] } }; }
// 장마다 따로 저장한다. 첫 장은 예전 저장(tour.game2)을 이어받는다
function saveKey(ch) { return (ch || CH).id ? "tour.game." + (ch || CH).id : "tour.game2"; }
function load(ch) {
  ch = ch || CH;
  try {
    var v = localStorage.getItem(saveKey(ch));
    if (!v && ch.id && ch === CHAPTERS[0]) v = localStorage.getItem("tour.game2");
    return JSON.parse(v || "null");
  } catch (e) { return null; }
}
function save() {
  try {
    localStorage.setItem(saveKey(), JSON.stringify({ st: st, map: P.map, x: P.sit ? P.sit.x : P.x, y: P.sit ? P.sit.y : P.y, dir: P.dir }));
    if (CH.id) localStorage.setItem("tour.game.last", CH.id);
  } catch (e) {}
}
function chapterDone(ch) { var s = load(ch), n = (ch.quests || []).length; return !!(n && s && s.st && s.st.q >= n); }
// 모든 장이 같이 쓰는 저장: 내 모습, 장을 넘어 이어지는 물건 (items 에 keep: true. 예: 1장에서 받은 종이비행기)
var KEEP = loadKeep();
function loadKeep() {
  var k = null;
  try { k = JSON.parse(localStorage.getItem("tour.game.keep") || "null"); } catch (e) {}
  if (!k) {
    // 처음이면 예전 저장에서 모습과 이어지는 물건을 가져온다
    k = { items: [] };
    try {
      var old = JSON.parse(localStorage.getItem("tour.game2") || "null");
      if (old && old.st) {
        k.look = old.st.look; k.counts = {}; k.found = {};
        (old.st.items || []).forEach(function (i) { if ((G.items[i] || {}).keep) { k.items.push(i); if (old.st.counts && old.st.counts[i]) k.counts[i] = old.st.counts[i]; } });
        Object.keys(old.st.found || {}).forEach(function (key) { k.found[key] = true; });
      }
    } catch (e) {}
  }
  k.items = k.items || []; k.counts = k.counts || {}; k.found = k.found || {};   // found: 이어지는 물건을 찾은 곳 (다시 나오지 않게)
  return k;
}
function saveKeep() { try { localStorage.setItem("tour.game.keep", JSON.stringify(KEEP)); } catch (e) {} }
// 장을 시작할 때 이어지는 물건을 가방에 넣고, 모습은 모든 장이 같게
function joinKeep() {
  KEEP.items.forEach(function (i) { if (ITEMS[i] && !has(i)) st.items.push(i); });
  // 여러 개 모으는 이어지는 물건(캔디)은 KEEP 의 개수가 맞는 값. 앞 장을 다시 해서 줄었으면 이 장 저장도 따라 줄인다
  Object.keys(ITEMS).forEach(function (i) {
    if (!ITEMS[i].keep || !ITEMS[i].total) return;
    st.counts[i] = KEEP.counts[i] || 0;
    if (!st.counts[i]) st.items = st.items.filter(function (x) { return x !== i; });
  });
  if (KEEP.look) st.look = KEEP.look; else { KEEP.look = st.look; saveKeep(); }
}
// 장을 처음부터 하면 그 장에서 받는 이어지는 물건도 비운다 (장의 finds, 사람의 acts·give, 만남의 reward 에서 받는 것)
function chapterGets(ch) {
  var out = {};
  (ch.finds || []).forEach(function (f) { out[f.item] = true; });
  (ch.people || []).forEach(function (p) {
    if (p.give && p.give.get) out[p.give.get] = true;
    (p.acts || []).forEach(function (a) { if (a.get && !a.lack) out[a.get] = true; });   // lack 할 일로 받는 것은 앞 장 물건이라 비우지 않는다
  });
  (ch.spots || []).forEach(function (sp) { if (sp.get) out[sp.get] = true; });   // 예: 2장 의자 → 바울의 작은 조명
  (ch.encounters || []).forEach(function (e) { if (e.reward) out[e.reward] = true; });
  return out;
}
// 여러 장에 걸쳐 모으는 것(예: 1장과 3장의 말랑 캔디)은 이 장에서 찾은 개수만 뺀다. 다른 장에서 모은 것은 남는다
function clearKeep(ch) {
  var gets = chapterGets(ch), here = {}, hid = {};
  (ch.finds || []).forEach(function (f) {
    hid[f.item] = true;
    if (KEEP.found[findKey(f)]) here[f.item] = (here[f.item] || 0) + 1;
    delete KEEP.found[findKey(f)];
  });
  Object.keys(gets).forEach(function (i) {
    var left = hid[i] && KEEP.counts[i] ? KEEP.counts[i] - (here[i] || 0) : 0;
    if (left > 0) { KEEP.counts[i] = left; return; }
    delete KEEP.counts[i]; KEEP.items = KEEP.items.filter(function (x) { return x !== i; });
  });
  saveKeep();
}
// 장을 처음부터 하면 그 장과 뒤 장에서 받는 이어지는 물건을 모두 비운다 (2장을 다시 하면 3장의 독수리도 아직 없다)
function clearKeepFrom(ch) {
  var all = G.chapters || [], at = all.indexOf(ch);
  (at < 0 ? [ch] : all.slice(at)).forEach(clearKeep);
}
// 뒤 장을 이어서 하면 그 장 저장에 남아 있는 이어지는 물건을 KEEP 에 다시 넣는다 (그 장에서 이미 받은 것이니까)
function rejoinKeep(ch) {
  var gets = chapterGets(ch), dirty = false;
  (ch.finds || []).forEach(function (f) {
    var k = findKey(f), it = ITEMS[f.item] || {};
    if (!it.keep || !st.found[k] || KEEP.found[k]) return;
    KEEP.found[k] = true; dirty = true;
    if (it.total) KEEP.counts[f.item] = (KEEP.counts[f.item] || 0) + 1;
    if (KEEP.items.indexOf(f.item) < 0) KEEP.items.push(f.item);
  });
  Object.keys(gets).forEach(function (i) {
    var it = ITEMS[i] || {};
    if (it.keep && !it.total && has(i) && KEEP.items.indexOf(i) < 0) { KEEP.items.push(i); dirty = true; }
  });
  if (dirty) saveKeep();
}
function has(item) { return st.items.indexOf(item) >= 0; }
function addItem(item) {
  var it = ITEMS[item] || {};
  if (!has(item)) st.items.push(item);
  if (it.total) st.counts[item] = (st.counts[item] || 0) + 1;   // 여러 개 모으는 아이템 (예: 사탕, 별조각)
  if (it.keep) { if (KEEP.items.indexOf(item) < 0) KEEP.items.push(item); if (it.total) KEEP.counts[item] = st.counts[item]; saveKeep(); }
  updateBag(); emit("get:" + item);
  if (it.total && st.counts[item] >= it.total) emit("all:" + item);
}
function findKey(f) { return f.map + ":" + f.x + "," + f.y; }
function dropItem(item) { st.items = st.items.filter(function (i) { return i !== item; }); updateBag(); }

var cv = $("cv"), ctx = cv.getContext("2d"), VW = 11, VH = 13;
var STEP_MS = 210;
// 한 칸 걷는 시간. 가진 아이템에 speed (예: 0.7) 가 있으면 그만큼 빨라진다 (3장 하준이의 종이 독수리). 기본 걸음은 그대로
function stepMs() {
  var k = 1;
  st.items.forEach(function (i) { var s = (ITEMS[i] || {}).speed; if (s && s < k) k = s; });
  return STEP_MS * k;
}
