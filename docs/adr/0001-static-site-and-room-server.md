# 0001 정적 사이트, 서버는 "함께하기" 하나만

- 상태: 결정 (2026-11-27)

## 배경
다른 교회도 그대로 가져다 쓰는 공개 프로젝트라, 빌드나 서버 없이 파일만 올리면 동작해야 한다. 그런데 도트 게임에서 "본당에 같이 있는 사람이 보이는" 재미는 서버 없이는 안 된다.

## 결정
- 사이트(`index.html`, `game.html`, `game/`, `chapters/`, `config.js`, `photos/`)는 정적 파일만 쓴다. 빌드 도구, 프레임워크, npm 의존성, DB 없음.
- 예외는 `server/` 의 Cloudflare Worker 하나. 4층 본당(`game.multi.zone`) 안에 있을 때만 연결하고, 위치·인사·40자 한마디만 전달한다. **아무것도 저장하지 않는다.**
- 서버가 없거나 끊겨도 게임은 혼자 하는 모드로 동작한다.
- 2026-12-15 더함: 방마다 지금 인원 수만 알려 주는 `/count/<방>` (관리용 `status.html` 이 10초마다 읽음). 숫자 하나뿐이고 IP·위치는 내보내지 않으며, 지나간 인원을 저장하지 않는다. 방문 수(Cloudflare Web Analytics)는 아직 필요하지 않아 토큰을 비워 둠 (`config.js` 의 `analytics`).

## 운영 정보
- 주소: `wss://church-tour-room.yeim.workers.dev` (Cloudflare Workers 무료 요금제, Durable Object 방 하나)
- 계정: 사용자 본인의 Cloudflare 계정. 2026-11-27 맥미니에서 `npx wrangler login` 으로 사용자가 브라우저 승인, `workers.dev` 이름 `yeim` 등록, 이메일 인증 뒤 배포.
- 배포: `cd server && npx wrangler deploy`
- 접속 허용 주소: `server/wrangler.toml` 의 `ALLOWED_ORIGINS`. **사이트 주소를 바꾸면 여기에 새 주소를 넣고 다시 배포해야 한다.**
- 맥미니에서 상주하는 것은 없다. `localhost:8080` 은 작업 중 화면 확인용 시험 서버일 뿐.
