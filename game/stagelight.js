// 예임 GO · 미니게임: 무대조명 맞추기 (2장)
// 조명 세 개가 켜지는 차례를 보고 같은 차례로 누른다. 왼쪽·가운데·오른쪽 = ◀ ▲ ▶ (또는 그 조명을 누름). A 는 다시 보기
// game.html 이 game/ 의 파일을 차례로 불러옵니다. 파일끼리는 전역 변수와 함수로 이어집니다
"use strict";

MINI.stagelight = {
  title: "무대조명 맞추기", tag: "리허설",
  X: [32, 64, 96], COL: ["#ffd27a", "#ff9fb2", "#9fd0ff"], NOTE: [72, 76, 79],
  ROUNDS: [3, 4],
  start: function (B) { B.round = 0; this.newRound(B); },
  newRound: function (B) {
    var n = this.ROUNDS[B.round], seq = [];
    for (var i = 0; i < n; i++) seq.push(Math.floor(Math.random() * 3));
    B.seq = seq; this.show(B);
  },
  show: function (B) {
    var self = this;
    B.mode = "show"; B.k = 0; B.info = "조명이 켜지는 차례를 잘 보세요 (" + (B.round + 1) + "/" + this.ROUNDS.length + ")"; bHud();
    B.seq.forEach(function (i, j) {
      setTimeout(function () { if (B.mode === "show") self.flash(B, i); }, 500 + j * 650);
    });
    setTimeout(function () { if (B.mode !== "show") return; B.mode = "input"; B.info = "같은 차례로 눌러요: ◀ ▲ ▶"; bHud(); }, 500 + B.seq.length * 650);
  },
  flash: function (B, i) {
    B.lit = i; B.litT = performance.now();
    var a = audio(); if (a) beep(this.NOTE[i], a.currentTime, 0.25, "pulse", 0.07);
  },
  pick: function (B, i) {
    if (B.mode !== "input") return;
    this.flash(B, i);
    var self = this;
    if (B.seq[B.k] !== i) {
      B.mode = "oops"; B.info = "앗, 다시 한 번 볼게요"; bHud(); bumpSound();
      return setTimeout(function () { self.show(B); }, 900);
    }
    B.k++;
    if (B.k < B.seq.length) return;
    B.mode = "wait"; ding();
    if (B.round + 1 < this.ROUNDS.length) {
      B.info = "좋아요! 이번엔 하나 더"; bHud();
      return setTimeout(function () { B.round++; self.newRound(B); }, 900);
    }
    B.mode = "done"; B.doneT = performance.now(); B.info = ""; bHud(); fanfare();
    setTimeout(function () { talk("", B.opt.done || ["조명이 모두 켜졌어요!"], function () { endMini(true); }); }, reduce ? 0 : 900);
  },
  dir: function (d, B) { this.pick(B, d === "left" ? 0 : d === "right" ? 2 : 1); },
  a: function (B) { if (B.mode === "input" && B.k === 0) this.show(B); },
  tap: function (x, y, B) { this.pick(B, x < 48 ? 0 : x < 80 ? 1 : 2); },
  draw: function (g, now, B) {
    var self = this;
    bRoom(g);
    g.fillStyle = "#e6bcac"; g.fillRect(0, 46, 128, 26);   // 무대 바닥
    g.fillStyle = "#d3a594"; g.fillRect(0, 46, 128, 1);
    // 무대 위 사람들 (gameOpt.actors)
    (B.opt.actors || []).forEach(function (look, i) { g.drawImage(personImg(look, "down", 0), 0, 0, 16, 16, 18 + i * 32, 26, 32, 32); });
    this.X.forEach(function (x, i) {
      var on = B.mode === "done" || (B.lit === i && now - B.litT < 420);
      if (on) {
        g.fillStyle = self.COL[i]; g.globalAlpha = 0.45;
        dotPoly(g, [[x - 3, 10], [x + 3, 10], [x + 14, 66], [x - 14, 66]]);
        g.globalAlpha = 1;
      }
      // 조명 기구
      g.fillStyle = "#2a2420"; g.fillRect(x - 6, 3, 12, 8);
      g.fillStyle = on ? self.COL[i] : "#555a61"; g.fillRect(x - 4, 9, 8, 3);
      // 아래 화살표 표시 ◀ ▲ ▶
      g.fillStyle = "#6b4426";
      for (var k = 0; k < 4; k++) {
        if (i === 0) g.fillRect(x - 2 + k, 66 - k, 1, 1 + 2 * k);   // ◀
        if (i === 1) g.fillRect(x - k, 63 + k, 1 + 2 * k, 1);       // ▲
        if (i === 2) g.fillRect(x + 2 - k, 66 - k, 1, 1 + 2 * k);   // ▶
      }
    });
    if (B.mode === "done" && !reduce && (now / 250 | 0) % 2) { g.fillStyle = "#fffbe6"; [[20, 20], [108, 24], [64, 18]].forEach(function (p) { g.fillRect(p[0], p[1] - 2, 1, 5); g.fillRect(p[0] - 2, p[1], 5, 1); }); }
  }
};
