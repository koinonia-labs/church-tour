// 예임 GO · 미니게임 틀을 빌린 짧은 장면 (2장 엔딩 "마지막 리허설")
// 무대 위에 사람들이 차례로 나와 대사를 하고, A 로 넘긴다. 내용은 장의 gameOpt 에 적는다:
//   cast: { 아이디: { name, look, x } }   무대 위 자리 x (0~128)
//   steps: [{ in: 아이디(나옴), who: 말하는 사람 이름, say: [대사], fx: 효과 }]
//   fx: "dark"(불 끄고 별만), "plane"(종이비행기가 별을 맞혀 기울어짐), "fix"(별을 바로 세우고 더 밝게),
//       "ball"(탁구공 통통), "bow"(모두 나란히, 반짝임), "count"(5, 4, 3, 2, 1 숫자와 소리), "newyear"(새해 불꽃),
//       "dove"(위에서 빛줄기가 내리고 흰 비둘기가 날아와 머문다. worship 무대에서)
//   stage: "worship" 이면 커튼과 별 대신 십자가 벽 (3장 송구영신예배). title, tag 로 위쪽 이름을 바꾼다. 단계의 wait 는 대사 전 기다림(ms)
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

MINI.scene = {
  title: "마지막 리허설", tag: "성탄극",
  start: function (B) {
    B.on = {}; B.k = -1; B.fx = {}; B.mode = "scene"; B.info = "";
    if (B.opt.title) $("bName").textContent = B.opt.title;
    if (B.opt.tag) $("bTag").textContent = B.opt.tag;
    bHud(); this.next(B);
  },
  next: function (B) {
    var self = this, steps = B.opt.steps || [];
    B.k++;
    if (B.k >= steps.length) return endMini(true);
    var s = steps[B.k], now = performance.now();
    [].concat(s.in || []).forEach(function (id) { B.on[id] = now; });   // 여럿이 함께 나올 수도 있다
    if (s.fx === "count") { B.fx.count = now; B.count = 5; B.mode = "count"; B.info = "A 를 눌러 다 같이 세어요!"; bHud(); return; }   // A 를 누를 때마다 5, 4, 3, 2, 1
    if (s.fx) { B.fx[s.fx] = now; this.sound(s.fx); }
    var wait = s.wait != null ? s.wait : s.fx === "plane" ? 900 : s.in ? 400 : 0;
    setTimeout(function () { if (B && B.mini === self) talk(s.who || "", s.say || [], function () { self.next(B); }); }, reduce ? 0 : wait);
  },
  // 카운트다운: 누를 때마다 숫자가 하나씩 줄고, 다 세면 다음으로
  a: function (B) {
    if (B.mode !== "count") return;
    var c = audio(); if (c) beep(72 + (5 - B.count) * 2, c.currentTime, 0.15, "pulse", 0.09);
    B.count--; B.countT = performance.now();
    if (B.count <= 0) { B.mode = "scene"; B.info = ""; bHud(); this.next(B); }
  },
  tap: function (x, y, B) { this.a(B); },
  sound: function (fx) {
    if (fx === "plane") whoosh();
    if (fx === "fix" || fx === "dove") ding();
    if (fx === "bow") fanfare();
    if (fx === "newyear") { fanfare(); var n = audio(); if (n) [0.4, 0.7, 1.1].forEach(function (t, i) { for (var j = 0; j < 5; j++) beep(96 - j * 2 - i, n.currentTime + t + j * 0.03, 0.04, "triangle", 0.05); }); }
    if (fx === "ball") { var a = audio(); if (a) [0, 0.35, 0.6, 0.78].forEach(function (t) { beep(91, a.currentTime + t, 0.04, "triangle", 0.12); }); }
  },
  // 사람들: 무대 자리 x 로 미끄러져 들어온다
  people: function (g, now, B) {
    var fx = B.fx, cast = B.opt.cast || {}, ids = Object.keys(cast).filter(function (id) { return B.on[id]; });
    ids.forEach(function (id, i) {
      var c = cast[id], t = Math.min(1, (now - B.on[id]) / 400), x = reduce ? c.x : c.x + (1 - t) * (c.x < 64 ? -30 : 30);
      var hop = (fx.bow || fx.newyear) && !reduce ? Math.abs(Math.sin((now - (fx.newyear || fx.bow)) / 220 + i)) * 2 : 0;
      var z = Object.keys(cast).length > 4 ? 1 : 2;   // 사람은 정수배로만: 넷까지는 2배, 더 많으면(3장 일곱 명) 겹치지 않게 1배. 발은 같은 높이(58)
      g.drawImage(personImg(c.look, "down", 0), 0, 0, 16, 16, Math.round(x) - 8 * z, 58 - 16 * z - Math.round(hop), 16 * z, 16 * z);
    });
  },
  // 송구영신예배: 십자가 벽, 강대상, 카운트다운 숫자, 새해 불꽃
  worship: function (g, now, B, dark) {
    var fx = B.fx;
    g.fillStyle = "#c9b48e"; g.fillRect(61, 6, 6, 26); g.fillRect(53, 12, 22, 5);   // 십자가
    g.fillStyle = "#d8c7a3"; g.fillRect(0, 46, 128, 26); g.fillStyle = "#c3b08a"; g.fillRect(0, 46, 128, 1);
    if (dark && !fx.newyear) { g.fillStyle = "rgba(20,16,30," + (0.55 * dark) + ")"; g.fillRect(0, 0, 128, 72); }
    this.people(g, now, B);
    // 빛줄기와 흰 비둘기: 왼쪽 위에서 날아와 십자가 곁에 머문다
    if (fx.dove) {
      var dt = now - fx.dove, k = reduce ? 1 : Math.min(1, dt / 1600), e = 1 - (1 - k) * (1 - k);
      g.fillStyle = "rgba(255,240,180," + (0.22 * e) + ")";
      dotPoly(g, [[58, 0], [70, 0], [104, 72], [24, 72]]);
      var dx = Math.round(8 + (82 - 8) * e), dy = Math.round(30 - 18 * e - Math.sin(e * Math.PI) * 6 + (reduce ? 0 : Math.sin(now / 400)));
      var up = !reduce && (now / 160 | 0) % 2;
      (up ? ["..ww.....", "..www.ww.", "wwwwwwwwy", ".wwwwww..", "..www...."] : [".........", "......ww.", "wwwwwwwwy", ".wwwwww..", "..wwww..."]).forEach(function (r, y) {
        for (var x = 0; x < r.length; x++) if (r[x] !== ".") { g.fillStyle = r[x] === "y" ? "#e08a2a" : "#fffbe6"; g.fillRect(dx + x, dy + y, 1, 1); }
      });
    }
    if (fx.count && !fx.newyear) {
      var n = B.count, pop = B.countT && now - B.countT < 120 && !reduce ? 1 : 0;   // 누른 순간 살짝 튄다
      if (B.mode === "count" && n >= 1) {
        g.font = "bold 24px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = "#2a2420"; g.fillText(String(n), 65, 23 - pop * 2); g.fillStyle = "#f6cf4a"; g.fillText(String(n), 64, 22 - pop * 2);
      }
    }
    if (fx.newyear) {
      var t = now - fx.newyear, cols = ["#f6cf4a", "#ff9fb2", "#9fd0ff", "#a5e3a0"];
      [[30, 14], [98, 12], [64, 6], [16, 30], [112, 30]].forEach(function (p, i) {
        var r = reduce ? 6 : ((t / 18 + i * 9) % 18);
        g.fillStyle = cols[i % 4];
        for (var a = 0; a < 8; a++) { var an = a * Math.PI / 4; g.fillRect(Math.round(p[0] + Math.cos(an) * r), Math.round(p[1] + Math.sin(an) * r), 2, 2); }
      });
    }
  },
  draw: function (g, now, B) {
    var fx = B.fx, dark = fx.dark ? Math.min(1, (now - fx.dark) / 600) : 0;
    bRoom(g);
    if (B.opt.stage === "worship") return this.worship(g, now, B, dark);
    g.fillStyle = "#8b2a2a"; g.fillRect(0, 3, 10, 43); g.fillRect(118, 3, 10, 43);   // 무대 커튼
    g.fillStyle = "#e6bcac"; g.fillRect(0, 46, 128, 26); g.fillStyle = "#d3a594"; g.fillRect(0, 46, 128, 1);
    if (dark) { g.fillStyle = "rgba(20,16,30," + (0.62 * dark) + ")"; g.fillRect(0, 0, 128, 72); }
    // 별: 비행기에 맞으면 기울고, 새 친구가 바로 세우면 더 밝게
    var tilt = 0, hit = fx.plane ? now - fx.plane - 600 : -1;
    if (hit >= 0 && !fx.fix) tilt = reduce ? 0.5 : 0.5 + Math.sin(hit / 120) * Math.max(0, 0.25 - hit / 4000);
    var bright = fx.fix ? 1 : 0;
    var star = thingImg("bigstar");
    if (dark || bright) {
      g.fillStyle = "rgba(255,230,140," + (0.18 + bright * 0.2) + ")";
      dotPoly(g, [[58, 18], [70, 18], [96, 66], [32, 66]]);
    }
    g.save(); g.translate(64, 14); g.rotate(tilt); g.drawImage(star, -10, -10, 20, 20); g.restore();
    if (bright && !reduce && (now / 260 | 0) % 2) { g.fillStyle = "#fffbe6"; [[50, 8], [78, 10], [64, 2]].forEach(function (p) { g.fillRect(p[0], p[1] - 2, 1, 5); g.fillRect(p[0] - 2, p[1], 5, 1); }); }
    // 사람들
    var cast = B.opt.cast || {}, ids = Object.keys(cast).filter(function (id) { return B.on[id]; });
    ids.forEach(function (id, i) {
      var c = cast[id], t = Math.min(1, (now - B.on[id]) / 400), x = reduce ? c.x : c.x + (1 - t) * (c.x < 64 ? -30 : 30);
      var hop = fx.bow && !reduce ? Math.abs(Math.sin((now - fx.bow) / 220 + i)) * 2 : 0;
      var z = Object.keys(cast).length > 4 ? 1 : 2;   // 사람은 정수배로만: 넷까지는 2배, 더 많으면(3장 일곱 명) 겹치지 않게 1배. 발은 같은 높이(58)
      g.drawImage(personImg(c.look, "down", 0), 0, 0, 16, 16, Math.round(x) - 8 * z, 58 - 16 * z - Math.round(hop), 16 * z, 16 * z);
    });
    // 종이비행기: 하준이 쪽에서 별까지
    if (fx.plane && cast.hajun) {
      var p = (now - fx.plane) / 600;
      if (p < 1) bRows(PLANE, Math.round(cast.hajun.x + (64 - cast.hajun.x) * p), Math.round(36 - 22 * p - Math.sin(p * Math.PI) * 8));
    }
    // 탁구공
    if (fx.ball && cast.myeonggi) {
      var bt = (now - fx.ball) / 1000;
      if (bt < 1.2) { var by = 56 - Math.abs(Math.sin(bt * 9)) * 12 * Math.max(0, 1 - bt); g.fillStyle = "#fbf7ee"; g.fillRect(cast.myeonggi.x + 12, Math.round(by), 3, 3); g.fillStyle = "#e08a2a"; g.fillRect(cast.myeonggi.x + 12, Math.round(by) + 2, 3, 1); }
    }
  }
};
