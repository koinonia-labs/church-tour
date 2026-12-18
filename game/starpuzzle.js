// 예임 GO · 미니게임: 별조각 맞추기 (2장)
// 별의 뾰족한 끝 다섯 개 중 네 개를 내가 끼우고, 맨 위 마지막 조각은 도와주는 사람(gameOpt.helper)이 끼운다.
// 조각 끝이 가리키는 쪽을 보고 맞는 자리를 고른다: 방향 버튼(또는 화면을 눌러)으로 자리를 고르고 A 로 끼운다
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

MINI.starpuzzle = {
  title: "별조각 맞추기", tag: "베들레헴 별",
  CX: 64, CY: 35, R1: 27, R2: 11,
  pt: function (k, r) { var a = -Math.PI / 2 + k * Math.PI / 5; return [this.CX + r * Math.cos(a), this.CY + r * Math.sin(a)]; },
  // 자리 i 의 세모: 안쪽 꼭짓점, 바깥 끝, 안쪽 꼭짓점
  tri: function (i) { return [this.pt(2 * i - 1, this.R2), this.pt(2 * i, this.R1), this.pt(2 * i + 1, this.R2)]; },
  start: function (B) {
    var q = [1, 2, 3, 4];
    for (var i = q.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = q[i]; q[i] = q[j]; q[j] = t; }
    B.queue = q; B.placed = {}; B.sel = q[0] === 1 ? 2 : 1; B.mode = "pick";
    B.info = "조각 끝이 가리키는 쪽 자리를 골라 A 로 끼워요";
    bHud();
  },
  empty: function (B) { return [1, 2, 3, 4].filter(function (i) { return !B.placed[i]; }); },
  dir: function (d, B) {
    if (B.mode !== "pick") return;
    var e = this.empty(B), k = e.indexOf(B.sel);
    // 왼쪽·위 는 시계 반대, 오른쪽·아래 는 시계 방향
    k = (k + (d === "left" || d === "up" ? -1 : 1) + e.length) % e.length;
    B.sel = e[k]; blip();
  },
  a: function (B) { if (B.mode === "pick") this.place(B, B.sel); },
  tap: function (x, y, B) {
    if (B.mode !== "pick") return;
    var self = this, best = null, bd = 1e9;
    this.empty(B).forEach(function (i) { var c = self.mid(i), d = (c[0] - x) * (c[0] - x) + (c[1] - y) * (c[1] - y); if (d < bd) { bd = d; best = i; } });
    if (best == null || bd > 400) return;
    B.sel = best; this.place(B, best);
  },
  mid: function (i) { var t = this.tri(i); return [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3]; },
  place: function (B, i) {
    var want = B.queue[0];
    if (i !== want) { bumpSound(); B.info = "모양이 안 맞아요. 조각 끝이 가리키는 쪽을 보세요"; bHud(); return; }
    B.placed[i] = true; B.queue.shift(); ding();
    if (B.queue.length) { B.sel = this.empty(B)[0]; B.info = "딱 맞았어요! 다음 조각 (" + (4 - B.queue.length) + "/4)"; bHud(); return; }
    // 네 개를 다 끼우면, 맨 위 조각은 도와주는 사람이 끼운다
    B.mode = "wait"; B.info = ""; bHud();
    var h = B.opt.helper || {};
    talk(h.name || "", h.say || ["마지막 조각이에요."], function () {
      B.mode = "kid"; B.kidT = performance.now();
      setTimeout(function () {
        B.placed[0] = true; B.mode = "lit"; B.litT = performance.now(); fanfare();
        setTimeout(function () { talk("", B.opt.lit || ["별이 반짝 켜졌어요!"], function () { endMini(true); }); }, reduce ? 0 : 900);
      }, reduce ? 0 : 700);
    });
  },
  // 세모 조각을 도트로 칠한다 (art.js dotPoly)
  fillTri: function (g, t, color) { dotPoly(g, t, color); },
  draw: function (g, now, B) {
    var self = this;
    bRoom(g);
    var lit = B.mode === "lit", glow = lit && !reduce ? 0.5 + 0.5 * Math.sin((now - B.litT) / 150) : 1;
    if (lit) dotCircle(g, this.CX, this.CY, 34, "rgba(255,230,140," + (0.25 + 0.2 * glow) + ")");
    // 별 빈자리 (테두리) 와 끼운 조각
    var outline = starPts(this.CX, this.CY, this.R1 + 1, this.R2 + 0.6);
    dotPoly(g, outline, "#e6dcc6");
    for (var i = 0; i < 5; i++) {
      var t = this.tri(i);
      if (B.placed[i]) this.fillTri(g, t, lit ? "#ffe27a" : "#f6cf4a");
    }
    // 가운데: 다 맞추면 노랗게
    var mid = []; for (var k = 0; k < 5; k++) mid.push(this.pt(2 * k + 1, this.R2));
    dotPoly(g, mid, lit ? "#ffe27a" : "#d6c9b0");
    dotEdge(g, outline, "#2a2420");   // 한 화소 테두리는 조각을 칠한 뒤에 (조각이 선을 덮지 않게)
    // 고르는 자리: 놋쇠색으로 깜빡
    if (B.mode === "pick" && (reduce || (now / 300 | 0) % 2)) {
      this.fillTri(g, this.tri(B.sel), "rgba(224,173,78,.75)");
    }
    // 지금 끼울 조각: 왼쪽 아래에 같은 방향으로
    if (B.mode === "pick" && B.queue.length) {
      var w = B.queue[0], c = this.mid(w), tt = this.tri(w).map(function (p) { return [p[0] - c[0] + 16, p[1] - c[1] + 56]; });
      g.fillStyle = "#2a2420"; g.fillRect(4, 44, 24, 24); g.fillStyle = "#fbf7ee"; g.fillRect(5, 45, 22, 22);
      this.fillTri(g, tt, "#f6cf4a");
    }
    // 도와주는 사람 (오른쪽 아래) 과 날아가는 마지막 조각
    var h = B.opt.helper;
    if (h && h.look && (B.mode === "wait" || B.mode === "kid" || B.mode === "lit")) {
      g.drawImage(personImg(h.look, "left", 0), 0, 0, 16, 16, 94, 30, 32, 32);   // 사람은 정수배(2배)로만 키운다
      if (B.mode === "kid") {
        var k2 = Math.min(1, (now - B.kidT) / 650), top = this.mid(0), sx = 106, sy = 44;
        var tt2 = this.tri(0).map(function (p) { return [p[0] - top[0] + sx + (top[0] - sx) * k2, p[1] - top[1] + sy + (top[1] - sy) * k2]; });
        self.fillTri(g, tt2, "#f6cf4a");
      }
    }
  }
};
