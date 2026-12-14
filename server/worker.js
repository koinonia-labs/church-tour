/*
 * 도트 게임 "함께하기" 서버 (Cloudflare Workers + Durable Objects)
 *
 * 하는 일: 같은 방(room)에 접속한 사람들끼리 캐릭터 위치, 정해진 인사(이모트 번호), 짧은 한마디(40자),
 *          종이비행기 기록(숫자 하나, 3층 방)을 주고받는다. 최고 기록은 지금 접속한 사람들 것만 본다 (저장하지 않음).
 * 하지 않는 일: 이름, 로그인, 저장, 대화 기록. 한마디는 그 순간 접속한 사람에게만 전하고 버린다.
 *
 * 주소: wss://<워커 주소>/room/<방 이름>
 *       https://<워커 주소>/status  관리용 status.html 이 비밀번호와 함께 물으면 방마다 지금 인원 수, 최근 방문 수를 준다
 *       (인원은 숫자만, IP·위치는 내보내지 않음. 방문 수는 Cloudflare Web Analytics 에서 그때 읽어 오고 저장하지 않음)
 * 게임(game.html)은 config.js 의 game.multi.server 에 이 워커 주소를 적으면 연결한다.
 */
import { DurableObject } from "cloudflare:workers";
import { BAD_WORDS } from "./badwords.js";

const MAX_PEOPLE = 60;          // 한 방 최대 인원
// 방을 가짜 접속으로 채우지 못하게 (docs/adr/0003, 레드팀 2번)
// 교회 와이파이처럼 여러 사람이 주소 하나를 같이 쓰는 경우가 있어 너무 낮추지 않는다
const MAX_PER_IP = 8;           // 같은 IP 에서 한 방에 동시에 들어올 수 있는 수
const READY_MS = 10 * 1000;     // 접속하고 이 안에 위치를 한 번도 안 보내면 끊는다 (게임은 접속하자마자 보냄)
const IDLE_MS = 2 * 60 * 1000;  // 이만큼 아무 메시지가 없으면 끊는다 (게임은 서 있어도 2초마다 위치를 보냄)
const SWEEP_MS = 10 * 1000;     // 위 둘을 살피는 간격 (사람이 있을 때만 알람을 건다)
const BURST = 10, PER_SEC = 20; // 위치는 한 번에 10개까지, 그 뒤로는 1초에 20개까지만 받는다
const MIN_EMO_MS = 1000;        // 인사는 1초에 한 번
const MIN_CHAT_MS = 2000;       // 한마디는 2초에 한 번
const MAX_CHAT = 40;            // 한마디 최대 글자 수
const MIN_PLANE_MS = 3000;      // 종이비행기 기록은 3초에 한 번
const MAX_PLANE = 20;           // 게임에서 나올 수 있는 가장 먼 거리(m)
// 거친 말은 가린다 (badwords.js 목록. 완벽하지 않음, 필요하면 그 파일에 더 적기)
// status.html 비밀번호: 같은 IP 에서 10분에 5번 틀리면 그 10분 동안은 맞아도 막는다 (4자리 숫자 하나씩 넣어 보기 막기)
const MAX_FAILS = 5, FAIL_WINDOW_MS = 10 * 60 * 1000;
const VISIT_DAYS = 7;           // status.html 에 보여 줄 방문 수 기간 (날짜는 한국 시간)
const DIRS = ["up", "down", "left", "right"];
const COLOR = /^#[0-9a-fA-F]{6}$/;
const STYLES = ["short", "bob", "long", "tail"];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // 허용한 사이트에서만 접속 (wrangler.toml 의 ALLOWED_ORIGINS, 쉼표로 여러 개)
    const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const origin = request.headers.get("Origin") || "";
    const okOrigin = !allowed.length || allowed.includes(origin);
    // 관리용 status.html: 비밀번호(STATUS_PASSWORD)가 맞을 때만 방마다 지금 인원과 방문 수를 준다
    if (url.pathname === "/status" && request.method === "POST") return status(request, env, origin && okOrigin ? origin : "");
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9_-]{1,32})$/);
    if (!m) return new Response("church-tour room server", { status: 200 });
    if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket only", { status: 426 });
    if (!okOrigin) return new Response("Forbidden", { status: 403 });
    const stub = env.ROOM.get(env.ROOM.idFromName(m[1]));
    return stub.fetch(request);
  },
};

export class Room extends DurableObject {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    // 인원 수: 위치를 한 번이라도 보낸(게임 화면에 보이는) 사람만 센다
    if (path === "/count") return Response.json({ n: this.people().filter((p) => p.ready).length });
    // 비밀번호 문지기 (방 이름 "gate:status" 하나만 이 일을 함). 틀린 횟수는 메모리에만 두고 저장하지 않는다
    if (path === "/gate") {
      const { ip, ok } = await request.json();
      const now = Date.now(), f = (this.fails ||= new Map());
      for (const [k, v] of f) if (now - v.at > FAIL_WINDOW_MS) f.delete(k);
      const mine = f.get(ip) || { n: 0, at: now };
      if (mine.n >= MAX_FAILS) return Response.json({ pass: false, blocked: true });
      if (ok) return Response.json({ pass: true });
      f.set(ip, { n: mine.n + 1, at: mine.at });
      return Response.json({ pass: false });
    }
    if (this.ctx.getWebSockets().length >= MAX_PEOPLE) return new Response("Room full", { status: 503 });
    // IP 는 이 방 안에서 수를 세는 데만 쓰고 다른 사람에게 보내거나 저장하지 않는다
    const ip = request.headers.get("CF-Connecting-IP") || "";
    if (ip && this.people().filter((p) => p.ip === ip).length >= MAX_PER_IP) return new Response("Too many", { status: 429 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    const now = Date.now();
    const me = { id: crypto.randomUUID().slice(0, 8), ip, x: 0, y: 0, dir: "down", look: {}, ready: false, tokens: BURST, at: now, joined: now, last: now, lastEmo: 0, lastChat: 0 };
    server.serializeAttachment(me);
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(now + SWEEP_MS);
    // 새로 온 사람에게 지금 있는 사람들을 알려 준다
    const others = this.people().filter((p) => p.ready && p.id !== me.id).map(publicOf);
    // best: 지금 이 방에 있는 사람들의 종이비행기 최고 기록
    const best = this.people().reduce((b, p) => Math.max(b, p.best || 0), 0);
    server.send(JSON.stringify({ t: "hello", id: me.id, others, best }));
    return new Response(null, { status: 101, webSocket: client });
  }

  // 위치를 안 보내는 접속, 오래 조용한 접속을 끊는다. 사람이 남아 있으면 다시 건다
  async alarm() {
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const p = ws.deserializeAttachment();
      if (!p) continue;
      if ((!p.ready && now - p.joined > READY_MS) || now - p.last > IDLE_MS) {
        this.leave(ws);
        try { ws.close(4000, "idle"); } catch (e) {}
      }
    }
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(now + SWEEP_MS);
  }

  people() {
    return this.ctx.getWebSockets().map((ws) => ws.deserializeAttachment()).filter(Boolean);
  }

  broadcast(from, msg) {
    const text = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === from) continue;
      try { ws.send(text); } catch (e) {}
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 300) return;
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    const me = ws.deserializeAttachment();
    if (!me) return;
    const now = Date.now();
    me.last = now;
    if (m.t === "pos") {
      me.tokens = Math.min(BURST, me.tokens + ((now - me.at) / 1000) * PER_SEC); me.at = now;
      if (me.tokens < 1) { ws.serializeAttachment(me); return; }
      me.tokens -= 1;
      const x = m.x | 0, y = m.y | 0;
      if (x < 0 || y < 0 || x > 200 || y > 200) { ws.serializeAttachment(me); return; }
      me.x = x; me.y = y; me.dir = DIRS.includes(m.dir) ? m.dir : "down";
      const look = m.look || {};
      me.look = { hair: COLOR.test(look.hair) ? look.hair : "#2b2b2b", shirt: COLOR.test(look.shirt) ? look.shirt : "#3a6fb5",
        style: STYLES.includes(look.style) ? look.style : "short", skirt: look.skirt === true };
      me.ready = true;
      ws.serializeAttachment(me);
      this.broadcast(ws, { t: "pos", ...publicOf(me) });
    } else if (m.t === "emo") {
      const e = m.e | 0;
      if (e < 0 || e > 9 || now - me.lastEmo < MIN_EMO_MS || !me.ready) return;
      me.lastEmo = now;
      ws.serializeAttachment(me);
      this.broadcast(ws, { t: "emo", id: me.id, e });
    } else if (m.t === "chat") {
      if (!me.ready || now - me.lastChat < MIN_CHAT_MS || typeof m.text !== "string") return;
      const text = cleanChat(m.text);
      if (!text) return;
      me.lastChat = now;
      ws.serializeAttachment(me);
      this.broadcast(ws, { t: "chat", id: me.id, text });
    } else if (m.t === "plane") {
      // 종이비행기를 날린 거리. 숫자만 받고, 게임에서 나올 수 없는 값은 버린다
      const d = m.d | 0;
      if (!me.ready || d < 1 || d > MAX_PLANE || now - (me.lastPlane || 0) < MIN_PLANE_MS) return;
      me.lastPlane = now; me.best = Math.max(me.best || 0, d);
      ws.serializeAttachment(me);
      this.broadcast(ws, { t: "plane", id: me.id, d });
    }
  }

  async webSocketClose(ws, code, reason) {
    this.leave(ws);
    try { ws.close(code, reason); } catch (e) {}
  }

  async webSocketError(ws) {
    this.leave(ws);
  }

  leave(ws) {
    const me = ws.deserializeAttachment();
    if (me && me.ready) this.broadcast(ws, { t: "leave", id: me.id });
  }
}

function cleanChat(raw) {
  let t = Array.from(raw.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim()).slice(0, MAX_CHAT).join("");
  // 띄어쓰기는 지우지 않는다: "2시 발표"가 "시발"로 걸리지 않게. 띄어 쓴 욕은 목록에 따로 있다
  const plain = t.replace(/[.,_\-!?~*^]/g, "").replace(/\s+/g, " ").toLowerCase();
  if (BAD_WORDS.some((w) => plain.includes(w))) return "(바른 말 고운 말 ♡)";
  return t;
}

function publicOf(p) {
  return { id: p.id, x: p.x, y: p.y, dir: p.dir, look: p.look };
}

// ---------- 관리용 status.html ----------
async function status(request, env, cors) {
  const h = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  if (cors) h["Access-Control-Allow-Origin"] = cors;
  const out = (body, code = 200) => new Response(JSON.stringify(body), { status: code, headers: h });
  let q;
  try { q = JSON.parse(await request.text()); } catch (e) { return out({ error: "bad" }, 400); }
  if (!env.STATUS_PASSWORD) return out({ error: "off" }, 403);
  const ok = await same(String(q.pw || ""), String(env.STATUS_PASSWORD));
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const gate = await (await env.ROOM.get(env.ROOM.idFromName("gate:status")).fetch("https://room/gate", { method: "POST", body: JSON.stringify({ ip, ok }) })).json();
  if (gate.blocked) return out({ error: "wait" }, 429);
  if (!gate.pass) return out({ error: "pw" }, 401);
  const res = {};
  const rooms = (Array.isArray(q.rooms) ? q.rooms : []).filter((r) => /^[A-Za-z0-9_-]{1,32}$/.test(r)).slice(0, 8);
  if (rooms.length) {
    res.rooms = {};
    await Promise.all(rooms.map(async (r) => { res.rooms[r] = (await (await env.ROOM.get(env.ROOM.idFromName(r)).fetch("https://room/count")).json()).n; }));
  }
  if (q.visits) res.visits = await visits(env).catch((e) => ({ error: String(e.message || e).slice(0, 200) }));
  return out(res);
}

// 비밀번호 비교 (글자마다 걸리는 시간이 같게)
async function same(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}

// 최근 방문 수를 Cloudflare Web Analytics(GraphQL)에서 읽어 온다. 읽기 전용 토큰(CF_ANALYTICS_TOKEN), 계정 번호(CF_ACCOUNT_ID)
// 한국 시간 날짜별로 투어/게임 페이지 열림 수와 방문 수, 그리고 어디서 들어왔는지(refererHost) 많은 순
async function visits(env) {
  if (!env.CF_ANALYTICS_TOKEN || !env.CF_ACCOUNT_ID) return { error: "off" };
  const KST = 9 * 3600 * 1000, now = Date.now();
  const today = new Date(now + KST); today.setUTCHours(0, 0, 0, 0);
  const since = new Date(today.getTime() - (VISIT_DAYS - 1) * 86400000 - KST).toISOString();
  const query = `query($acc: String!, $since: Time!) { viewer { accounts(filter: { accountTag: $acc }) {
    byHour: rumPageloadEventsAdaptiveGroups(limit: 5000, filter: { datetime_geq: $since }) { count sum { visits } dimensions { datetimeHour requestPath } }
    byRef: rumPageloadEventsAdaptiveGroups(limit: 20, filter: { datetime_geq: $since }, orderBy: [sum_visits_DESC]) { sum { visits } dimensions { refererHost } }
  } } }`;
  const r = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.CF_ANALYTICS_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { acc: env.CF_ACCOUNT_ID, since } }),
  });
  const j = await r.json();
  if (j.errors && j.errors.length) throw new Error(j.errors.map((e) => e.message).join("; "));
  // 토큰은 맞지만 이 계정의 분석을 볼 권한이 없으면 accounts 가 비어 온다. 0 으로 보이지 않게 따로 알린다
  const acc = (((j.data || {}).viewer || {}).accounts || [])[0];
  if (!acc) return { error: "access" };
  const days = {};
  for (let i = 0; i < VISIT_DAYS; i++) {
    const d = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
    days[d] = { date: d, tour: 0, game: 0, visits: 0 };
  }
  for (const g of acc.byHour || []) {
    const d = new Date(new Date(g.dimensions.datetimeHour).getTime() + KST).toISOString().slice(0, 10);
    if (!days[d]) continue;
    const path = g.dimensions.requestPath || "";
    // game.html 과 장 바로가기(ch2.html…)는 게임, 나머지(첫 화면, index.html)는 투어
    if (/game|ch\d/.test(path)) days[d].game += g.count; else days[d].tour += g.count;
    days[d].visits += (g.sum || {}).visits || 0;
  }
  const refs = (acc.byRef || []).map((g) => ({ host: g.dimensions.refererHost || "", visits: (g.sum || {}).visits || 0 })).filter((x) => x.visits);
  return { days: Object.values(days), refs };
}
