# 0001 정적 사이트, 서버는 "함께하기" 하나만

- 상태: 결정 (2026-11-27)

## 배경
다른 교회도 그대로 가져다 쓰는 공개 프로젝트라, 빌드나 서버 없이 파일만 올리면 동작해야 한다. 그런데 도트 게임에서 "본당에 같이 있는 사람이 보이는" 재미는 서버 없이는 안 된다.

## 결정
- 사이트(`index.html`, `game.html`, `game/`, `chapters/`, `config.js`, `photos/`)는 정적 파일만 쓴다. 빌드 도구, 프레임워크, npm 의존성, DB 없음.
- 예외는 `server/` 의 Cloudflare Worker 하나. 4층 본당(`game.multi.zone`) 안에 있을 때만 연결하고, 위치·인사·40자 한마디만 전달한다. **아무것도 저장하지 않는다.**
- 서버가 없거나 끊겨도 게임은 혼자 하는 모드로 동작한다.
- 2026-12-15 더함: 관리용 `status.html` 과 서버의 `/status`. 비밀번호(서버 비밀값 `STATUS_PASSWORD`, 저장소에 적지 않음)가 맞을 때만 방마다 지금 인원 수와 최근 7일 방문 수를 준다. 인원은 숫자만, IP·위치는 내보내지 않고 지나간 인원은 저장하지 않는다. 방문 수는 Cloudflare Web Analytics 가 쌓은 것을 읽기 전용 토큰(`CF_ANALYTICS_TOKEN`)으로 그때 읽어 올 뿐 서버는 저장하지 않는다. 틀린 비밀번호 횟수는 메모리에만 둔다 (같은 IP 10분에 5번).

## 운영 정보
- 주소: `wss://church-tour-room.yeim.workers.dev` (Cloudflare Workers 무료 요금제, Durable Object 방 하나)
- 계정: 사용자 본인의 Cloudflare 계정. 2026-11-27 맥미니에서 `npx wrangler login` 으로 사용자가 브라우저 승인, `workers.dev` 이름 `yeim` 등록, 이메일 인증 뒤 배포.
- 배포: `cd server && npx wrangler deploy`
- 접속 허용 주소: `server/wrangler.toml` 의 `ALLOWED_ORIGINS`. **사이트 주소를 바꾸면 여기에 새 주소를 넣고 다시 배포해야 한다.**
- 맥미니에서 상주하는 것은 없다. `localhost:8080` 은 작업 중 화면 확인용 시험 서버일 뿐.
