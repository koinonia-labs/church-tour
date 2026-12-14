// 방문 수 세기 (Cloudflare Web Analytics, 쿠키 없음, 개인정보 안 모음)
// config.js 의 analytics.cloudflare 에 토큰이 있을 때만 켜진다. 비어 있으면 아무것도 하지 않는다.
// 게임 안에 띄운 투어(iframe, #embed)는 게임 방문과 겹치므로 세지 않는다.
(function () {
  var token = ((window.TOUR || {}).analytics || {}).cloudflare;
  if (!token || window.parent !== window) return;
  var s = document.createElement("script");
  s.defer = true;
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.setAttribute("data-cf-beacon", JSON.stringify({ token: token }));
  document.head.appendChild(s);
})();
