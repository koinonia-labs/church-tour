# 0004 호스팅: GitHub Pages 유지

- 상태: 결정 (2026-12-01). 옮기게 되면 아래 기준대로.

## 지금
- https://hhong0326.github.io/church-tour/ (저장소 hhong0326/church-tour, main 에 push 하면 1~2분 뒤 반영)
- 사이트 전체 약 22MB, 사진 8.5MB, 가장 큰 파일 1.1MB. 한 사람이 다 둘러봐도 10MB 안팎.

## 비교 (2026-12 기준, 한도는 기억한 값이라 옮길 때 다시 확인)
| | GitHub Pages | Vercel Hobby | Cloudflare Pages |
|---|---|---|---|
| 주소 이름 | 아이디 고정, 저장소 이름만 | 비어 있으면 자유 (`이름.vercel.app`) | 프로젝트 만들 때 (`이름.pages.dev`) |
| 한 달 전송량 | 약 100GB 권장 | 약 100GB | 제한 없음 |
| 사진 캐시 설정 | 못 바꿈 (10분) | 바꿈 | 바꿈 |
| 함께하기 서버와 | 따로 | 따로 | 같은 Cloudflare 계정 |

## 결정
- 사양으로는 셋 다 충분해서 옮길 이유가 없다. 지금은 GitHub Pages 그대로.
- 주소 이름을 바꾸고 싶어지면 **Cloudflare Pages** (전송량 제한 없음, 함께하기 서버와 한 계정). 짧은 이름이 꼭 필요하면 도메인을 사서 연결.

## 옮길 때 할 일
1. 옛 주소(GitHub Pages)는 끄지 않는다. 이미 돌린 초대 링크와 카카오톡 미리보기가 계속 열려야 한다.
2. `server/wrangler.toml` 의 `ALLOWED_ORIGINS` 에 새 주소를 넣고 다시 배포 (0001).
3. `game.html`, `index.html` 의 `og:image`, `og:url` 을 새 주소로.
4. **게임 저장은 주소(도메인)마다 따로다.** 진행, 가방, 모습은 브라우저 localStorage 라 새 주소에서는 처음부터 시작한다. 1장 축제 전에 옮기거나, 옮긴 뒤 옛 주소에 "새 주소로 가면 처음부터예요" 안내를 둔다.
5. GitHub 계정을 새로 만들지 않는다 (무료 개인 계정은 한 사람에 하나). GitHub 안에서 이름을 바꾸려면 무료 Organization(`교회이름.github.io`)에 저장소를 새로 만든다. 저장소를 옮기면(transfer) 옛 Pages 주소는 따라오지 않고 끊긴다.
