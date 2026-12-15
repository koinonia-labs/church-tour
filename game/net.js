// 예임 GO · 함께하기: 정해진 구역에서 다른 사람 위치, 인사, 말풍선
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

/* ---------- 함께하기: 정해진 구역(예: 4층 본당)에 있을 때만 서버에 연결해 서로의 위치를 본다 ----------
   서버 주소가 없거나 연결이 안 되면 조용히 혼자 하기로 동작한다. 이름, 채팅 없이 모습과 위치, 정해진 인사말만 오간다. */
var MULTI = G.multi || {}, net = { ws: null, inZone: false, zone: null, retry: 0, timer: null, me: null, best: 0 }, others = {}, myEmo = null;
// 구역: multi.zone (방 multi.room) 과 multi.zones 의 구역들 (구역마다 room). 구역을 옮기면 방을 바꿔 다시 연결한다
var ZONES = (MULTI.zone ? [MULTI.zone] : []).concat(MULTI.zones || []);
function netZone() {
  var z = MULTI.server ? ZONES.filter(function (b) { return inBox(b, P.map, P.x, P.y); })[0] || null : null;
  if (z === net.zone) return;
  netClose();
  net.zone = z; net.inZone = !!z; net.best = 0;
  if (z) netConnect();
  $("emotes").hidden = !z;
  if (z) { var w = "여기 있는 사람들에게 한마디"; $("chatIn").placeholder = (z.name || "") + "에 있는 사람들에게 한마디"; $("chatIn").setAttribute("aria-label", z.name ? z.name + "에 있는 사람들에게 할 말" : w); }
  else chatClose();
}
function netConnect() {
  if (net.ws || !net.inZone) return;
  var url = MULTI.server.replace(/\/$/, "") + "/room/" + encodeURIComponent(net.zone.room || MULTI.room || "main");
  var ws;
  try { ws = new WebSocket(url); } catch (e) { return netRetry(); }
  net.ws = ws;
  ws.onopen = function () { net.retry = 0; netPos(); };
  ws.onmessage = function (e) {
    var m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.t === "hello") { net.me = m.id; others = {}; (m.others || []).forEach(addOther); net.best = Math.max(net.best, m.best | 0); }
    // 다른 사람이 날린 종이비행기 기록: 머리 위에 잠깐 보이고, 이 방 최고 기록을 고친다
    else if (m.t === "plane" && others[m.id]) { var d = Math.max(0, Math.min(99, m.d | 0)); net.best = Math.max(net.best, d); others[m.id].emo = "✈ " + d + "m"; others[m.id].emoUntil = performance.now() + 3500; }
    else if (m.t === "pos") addOther(m);
    else if (m.t === "leave") delete others[m.id];
    else if (m.t === "emo" && others[m.id]) { others[m.id].emo = MULTI.emotes[m.e] || ""; others[m.id].emoUntil = performance.now() + 2500; }
    // 한마디(multi.chat)를 꺼 둔 게임은 다른 데서 보낸 한마디도 그리지 않는다 (서버는 누구나 보낼 수 있어서, 레드팀 1번)
    else if (m.t === "chat" && MULTI.chat && others[m.id] && typeof m.text === "string") { others[m.id].emo = m.text.slice(0, 40); others[m.id].emoUntil = performance.now() + chatMs(m.text); }
    updateCount();
  };
  ws.onclose = function () { net.ws = null; others = {}; updateCount(); if (net.inZone) netRetry(); };
  ws.onerror = function () { try { ws.close(); } catch (x) {} };
}
function netRetry() { clearTimeout(net.timer); net.retry = Math.min(net.retry + 1, 6); net.timer = setTimeout(netConnect, 1000 * Math.pow(2, net.retry)); }
function netClose() { clearTimeout(net.timer); if (net.ws) { var w = net.ws; net.ws = null; w.onclose = null; try { w.close(); } catch (e) {} } others = {}; updateCount(); }
function addOther(m) {
  if (!m || m.id === net.me) return;
  var o = others[m.id];
  if (!o) o = others[m.id] = { dx: m.x, dy: m.y };
  o.x = m.x; o.y = m.y; o.dir = m.dir || "down"; o.look = m.look || {};
}
function netSend(obj) { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(obj)); }
function netPos() { if (net.inZone) netSend({ t: "pos", x: P.x, y: P.y, dir: P.dir, look: st.look }); }
// 위치 메시지가 하나 빠지더라도(서버가 너무 잦은 메시지는 버림) 2초 안에 맞춰지도록 지금 위치를 다시 보낸다
setInterval(function () { if (net.inZone && !P.moving) netPos(); }, 2000);
function updateCount() {
  var n = Object.keys(others).length;
  $("place").title = n ? "함께 있는 사람 " + n + "명" : "";
  var a = $("area"), base = areaAt(maps[P.map], P.x, P.y);
  a.textContent = (base ? base.name : maps[P.map].name) + (net.inZone && n ? " · 함께 " + n + "명" : "");
}
(MULTI.emotes || []).forEach(function (text, i) {
  if (!text) return;   // "" 는 뺀 인사 (번호는 그대로 둔다)
  var b = document.createElement("button"); b.type = "button"; b.className = "pill"; b.textContent = text;
  b.addEventListener("click", function () {
    if (myEmo && performance.now() < myEmo.until - 1500) return;   // 너무 자주 못 보내게
    myEmo = { text: text, until: performance.now() + 2500 }; netSend({ t: "emo", e: i }); blip();
  });
  $("emotes").appendChild(b);
});
// 채팅 (multi.chat): 본당 안에서 짧은 한마디를 머리 위 말풍선으로. 기록은 남지 않는다
function chatMs(t) { return Math.min(8000, 3000 + String(t).length * 120); }
var lastChat = -1e9;
function chatClose() { $("chat").hidden = true; $("chatIn").blur(); busyUntil = performance.now() + 150; }
if (MULTI.chat) {
  var cb = document.createElement("button"); cb.type = "button"; cb.className = "pill primary"; cb.textContent = "말하기";
  cb.addEventListener("click", function () { held = []; $("chat").hidden = false; $("chatIn").focus(); });
  $("emotes").appendChild(cb);
}
$("chat").addEventListener("submit", function (e) {
  e.preventDefault();
  var t = $("chatIn").value.replace(/\s+/g, " ").trim().slice(0, 40), now = performance.now();
  if (!t) return chatClose();
  if (now - lastChat < 2000) return;   // 2초에 한 번
  lastChat = now; netSend({ t: "chat", text: t }); myEmo = { text: t, until: now + chatMs(t) }; blip();
  $("chatIn").value = ""; chatClose();
});
$("chatX").addEventListener("click", chatClose);
