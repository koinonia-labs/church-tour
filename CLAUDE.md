# 온라인 교회 투어

교회 사진으로 만드는 360도 가상 투어. 전도축제 초대 링크용이며 다른 교회도 쓰도록 공개하는 프로젝트.
무엇을 왜 만드는지, 남은 일과 범위는 `PLAN.md` 를 먼저 읽을 것. 홍보 계획은 `MARKETING.md`.
중요한 결정과 미뤄 둔 일은 `docs/adr/` 에 한 장씩 남긴다 (새 결정을 하면 기록을 더하고, 표의 상태를 고친다).
도트 게임 이야기는 장마다 `docs/story/chN.md` 에 남긴다. 특히 "바뀐 과정"(처음 안 → 사용자 의견 → 바꾼 이유)을 그때그때 더한다.
새 장을 기획하거나 사용자가 게임 아이디어·대사를 내면 `docs/story/guide.md`(기획 기본기와 점검표)에 비춰 보고, 걸리는 것은 묻지 않아도 먼저 짚고 대안을 권한다. 사용자는 기획을 배우는 중이라 놓친 것을 잡아 주길 바란다.
`PLAN.md` 11번의 "사용자에게 확인할 것"은 추측해서 채우지 말고 물어볼 것.

## 규칙
- 정적 파일만 쓴다. 빌드 도구, 프레임워크, npm 의존성, 서버, DB 를 추가하지 않는다.
  예외: 도트 게임의 "함께하기" 서버(`server/`, Cloudflare Worker). 위치, 인사, 짧은 한마디(채팅 말풍선), 종이비행기 기록(숫자 하나), 방마다 지금 인원 수(`status.html`)만 주고받고 저장하지 않는다. 없어도 게임이 동작해야 한다.
- `index.html` 은 모든 교회가 같이 쓰는 엔진이다. 특정 교회의 이름, 문구, 좌표, 사진 경로를 넣지 않는다.
  예외: 맨 위의 공유 미리보기(`og:`) 메타 태그. 미리보기 수집기는 JS 를 실행하지 않아 `config.js` 로 뺄 수 없다.
- 교회별 내용은 `config.js`, `chapters/`(도트 게임 장마다 사람·대사·미션), `photos/` 에만 둔다. 새 기능은 `config.js` 에서 켜고 끌 수 있게 만들고, 설정이 없어도 동작하는 기본값을 둔다.
- 소리는 Web Audio 로 합성한다. 음원 파일, 찬양 가사를 저장소에 넣지 않는다. 곡은 저작권이 끝난 것만 넣는다.
- 사진에 사람 얼굴이 보이면 올리기 전에 사용자에게 알린다.
- 화면 문구는 한국어, 처음 교회에 오는 사람이 읽는다고 생각하고 쓴다.
- 모바일 세로 화면(폭 390px)을 기준으로 먼저 확인한다.
- `config.js` 형식을 바꾸면 `README.md` 도 같이 고친다.

## 디자인 규약 (index.html, game.html. 도트 그림의 색은 예외)
- 색: 배경 남색 `--ink`, 주 색 놋쇠 `--brass` 한 계열(`--brass-light`, `--brass-ink`), 글자 종이색 `--paper`. 색은 `:root` 변수로만 쓴다.
- 카드, 테두리, 눌린 자리에 새 색을 만들지 않는다. 놋쇠를 옅게 겹친다(`--tint-1/2/3`, `--line`). 글자 위계는 불투명도 `--text-2/3/4`(70/45/30%).
- 글꼴: 제목 고운바탕(`--font-display`), 본문 고운돋움(`--font-body`). 사용자가 바탕체를 좋아하니 하나로 합치지 않는다. 도트 게임의 게임 이름(`series`)만 도트 글꼴 갈무리11 굵게(game.html `h1.logo`). 한국어는 `word-break: keep-all`, 제목 `text-wrap: balance`, 본문 `pretty`.
- 크기: 간격 4/8/12/16/24/32/40/48/64px, 글자 12/14/16/20/24/32px. 누르는 곳은 48px 이상.
- 아이콘: 이모지 대신 선 SVG(`ICON`). 닫기도 SVG.
- 움직임: `--ease`(cubic-bezier(0.22,1,0.36,1)), 색 300ms, 위치 500ms. transform 과 opacity 만 움직이고 `prefers-reduced-motion` 이면 끈다.
- 상태: 버튼마다 hover, active(살짝 작아짐), focus-visible. 그림자 대신 놋쇠 빛 `--glow`.
- 그라데이션은 사진 위 글자를 읽히게 하는 위아래 그늘과 악기 재질(줄, 지판)에만.
- 도트 게임 안의 창(대화, 고르기, 가방, 만남 화면)은 옛날 게임기 느낌으로 크림색 `--cream` + 고동색 `--cocoa` 두 가지만 쓴다. 옅은 색은 고동색을 겹친다(`--cocoa-2/3`, `--cocoa-tint`). 바깥 화면(위쪽 표시, 첫 화면, 조작 패드)은 투어와 같은 남색 + 놋쇠.
- 게임 위쪽 표시는 폭이 좁다: 장소 이름은 한 줄(넘치면 …), 버튼 글자는 짧게("사진 보기").

## 실행
```
python3 -m http.server 8000
```
- 투어: http://localhost:8000
- 좌표 찾기: http://localhost:8000/#edit (사진을 누르면 yaw, pitch 가 나온다)

## 코드 위치 (index.html 의 script 안)
- WebGL 파노라마, 시점: `draw`, `rayAt`, `project`, `clampView`
- 사진 불러오기, 임시 배경: `loadScene`, `setCover`, `placeholder`
- 표시(핫스팟): `buildSpots`, `act`, `go`
- 악기: `INST`, `openInst`, `renderKeys`, `renderDrums`, `renderStrings`
- 따라 치기: 곡 데이터 `songModel`, 코드 구간 `chordWindows`, 곡 버튼 `songRow`/`songsFor`, 건반은 `renderKeys` 안의 `follow`, 드럼 `drumSeq`, 각 `render*` 안의 `mark`/`advance`
- 따라 치기 반주: `playSpan`(구간 반주, 앞 구간 취소), `playVoice`(배경 음악과 같은 음색)
- 소리: `noteOn`(건반), `ksBuffer`/`pluck`(줄), `drum`
- 배경 음악: `parseTimed`, `bgmStart`, `bgmPump`(미리 예약), `bgmNote`, `bgmDuck`(악기 열 때 줄임)
- 카페: `openCafe`
- 다른 페이지에 넣기: `#embed` (`Q`, `notify`, `userClose`). game.html 이 iframe 으로 쓴다

## 도트 게임 (game.html 은 화면 틀, 코드는 game/ 에 나눠 둠)
빌드 없이 `<script src>` 로 차례대로 불러오고, 파일끼리는 전역 변수와 함수로 이어진다. 새 파일은 game.html 아래쪽 목록에 순서를 지켜 넣는다(불러올 때 바로 실행되는 코드는 앞 파일 것만 쓸 수 있다).
`config.js` → `chapters/ch*.js`(장 내용) → `core.js`(설정, 공통 값) → `art.js`(도트 그림) → `world.js`(지도, 장, 상태, 저장) → `view.js`(그리기) → `play.js`(걷기, 대화, 미션, 가방, 투어 띄우기) → `battle.js`(만남) → `pingpong.js`(만남의 탁구) → `mini.js`(미니게임 틀) → `planeshot.js`·`starpuzzle.js`·`stagelight.js`·`carolquiz.js`·`scene.js`·`cardcatch.js`·`wordpuzzle.js`·`planefly.js` → `net.js`(함께하기) → `input.js`(조작) → `sound.js`(소리) → `main.js`(첫 화면, 장 고르기, 시작). 새 미니게임은 `game/` 에 파일 하나로 만든다.
- 장: `applyChapter`(장 내용을 G 에 합치고 사람을 지도에 놓음, `onChapter` 로 만남·음악 갱신), 저장 `saveKey`(장마다 `tour.game.ch1`), 장을 넘는 것 `KEEP`/`joinKeep`(모습, `keep: true` 아이템), 조건 `evAll`, 나오기 `visible`(show), 어두운 곳 `darkAt`(장의 dark, 막기는 `tryMove`, 그리기는 `draw` 끝), 공개 전 장 `hidden`(`CHAPTERS` 에서 뺌, `#ch3` 로만)
- 할 일과 살펴보기: 열린 할 일 고르기 `actReady`(after, emit, `lack` 없는 물건일 때만), `runAct`(acts: say → choose/game → get, emit → done, `chain` 다음 할 일, `leave` 걸어 나가기 `leaveTo`/`walkPath`/`walkStep`), `findAt`/`gotFind`(after, need, game), 불러 세우기 `callAt`/`callStop`(acts 의 `call`, arrived 에서, 앞까지 걸어오기 `comeTo`, 제자리로 `goHome`), `spotAt`/`runSpot`(거울 같은 칸, `tile` 로 의자 어디든, `games` 로 미니게임 여럿 차례로)
- 미니게임: `startMini`/`endMini`/`miniAgain`(mini.js, `#battle` 틀을 빌려 씀), `MINI.planeshot`, `MINI.starpuzzle`, `MINI.stagelight`, `MINI.carolquiz`(`flash` 로 번쩍이며 시작, 끝날 때 `end` 로 음악 되돌림), `MINI.scene`(엔딩 같은 짧은 장면, `worship` 무대와 카운트다운), `MINI.cardcatch`(날리는 카드 받기), `MINI.wordpuzzle`(표어 낱말 맞추기)
- 그림(art.js): `TILE`(바닥, 벽), `THING`(악기, 물건), `personImg`(사람 16x16 도트, `POSE`, 머리 모양 `HAIR`, 치마·아이)
- 지도, 움직임: `maps`, `stairsAt`(world.js), `walkable`, `tryMove`(play.js), `tick`, `draw`(view.js), 걸음 빠르기 `stepMs`(아이템 `speed`), 의자에 앉기 `sitDown`/`standUp`(`P.sit`, 장의 `sitAfter`), 숨은 곳 반짝임(view.js, finds 의 `see`)
- 살펴보기, 대화, 고르기 창: `interact`, `talk`/`advance`, `openMenu`/`menuPick` (엘리베이터 `elevatorMenu`, 카페 음료 `cafeMenu`)
- 미션, 아이템: `emit`(일어난 일 기억, 앞질러도 진행), `updateQuest`, `addItem`/`dropItem`, `useObject`(사람 give, 이름표 `nameOf`/nameIf, 카페는 `cafeMenu` 로 교환권), 가방 `openBag`(아이템 notes)
- 만남(battle.js, 아이가 튀어나오는 화면): `checkEncounter`(arrived 에서), `startBattle`, `battleMenu`, `quiz`(성경 골든벨), `planeStart`/`battleA`/`bDraw`(종이비행기), `pongStart`/`pongA`/`pongDraw`(탁구, pingpong.js), `bondUp`(친해지기, `must` 놀이를 이겨야 마지막 칸), `placeEncounters`
- 층 이동: `tryMove`(E 엘리베이터), `arrived`/`useStairs`(s 계단), `warp`
- 투어 화면 띄우기: `openTour`, `message` 수신 (coupon 이면 교환권 `st.ticket`)
- 종이비행기 기록 겨루기(planefly.js): `planeBoard`(지도의 planeboard 앞에서 A), `MINI.planefly`, 내 최고 기록 `KEEP.planeBest`, 방 최고 기록 `net.best`
- 함께하기(net.js): `netZone`(구역 안에서만 연결, `ZONES` 구역마다 방이 다름), `netConnect`/`netPos`/2초 재전송, `others`, 채팅 `#chat`(머리 위 말풍선, `chatMs`). 서버는 `server/worker.js`
- 소리(sound.js): `chipStart`/`chipPump`(bgm 을 사각파로), `chipSwap`(만남 화면 음악 `battleBgm` 으로 바꾸기), 성탄 장의 종소리·썰매 방울 `bell`/`sleigh`(장의 `bgmBells`), `blip`, `ding`, `fanfare`
