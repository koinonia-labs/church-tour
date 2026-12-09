/*
 * 예임 GO 2장 · 사라진 성탄 별  (공개를 막아 둠: hidden. game.html#ch2 로만 열린다)
 * 12월 25일 성탄 발표회를 앞두고, 연극팀 팀장 바울의 베들레헴 별이 다섯 조각으로 부서졌다.
 * 네 조각은 교회 곳곳에서 찾고, 마지막 조각은 3층 구석에 혼자 앉은 처음 온 아이가 쥐고 있다.
 * 조각을 달라고 하지 않고 "같이 가자" 고 하면, 아이가 무대에서 직접 마지막 조각을 끼운다.
 * 트리 꼭대기 조각은 1장에서 하준이와 친해져 받은 종이비행기(keep 아이템)가 있어야 떨어뜨릴 수 있다.
 * 형식은 README 의 "장 만들기" 를 보세요.
 */
(function () {
  var PAUL = { hair: "#2b2b2b", shirt: "#8b1e2d", pants: "#2c3446" };
  var KID = { hair: "#5a3a22", shirt: "#9aa3ad", pants: "#3b4252", kid: true };
  var ZION = { hair: "#3b2a20", shirt: "#7fb3d5", kid: true };
  var HAJUN = { hair: "#1c1c1c", shirt: "#222228", pants: "#2c3446", shoes: "#d32f2f", accent: "#e53935", kid: true };
  // 시온이: 조각을 직접 주지 않고, 3층 창가에서 반짝이는 걸 봤다고 알려 준다 (조각을 쥔 사람은 처음 온 아이 하나뿐).
  // 3층에 있다가 새 친구와 함께 무대로 옮겨 간다. 무대에서 듣게 되면 대사가 달라야 해서 ZION_STAGE 를 따로 둔다 (일 이름은 같다)
  var ZION_HINT = ["반짝반짝하는 창문 밑이에요. 저는 키가 작아서 손이 안 닿았어요."];
  var ZION_STAGE = [{ after: "talk:paul", emit: "star:zion",
    say: ["새 친구랑 같이 왔어요! 제가 먼저 인사했어요.", "아 참, 별조각이요? 아까 3층 카페 창가에서 뭔가 반짝이는 걸 봤어요."].concat(ZION_HINT),
    then: ["새 친구랑 같이 왔어요!", "제가 먼저 인사했더니 살짝 웃었어요!"] }];
  var ZION_ACTS = [{ after: "talk:paul", emit: "star:zion",
    say: ["별조각이요? 아! 아까 3층 카페 창가에서 뭔가 반짝이는 걸 봤어요."].concat(ZION_HINT),
    done: ["근데요, 3층 구석에 처음 온 아이가 혼자 앉아 있어요.", "제가 먼저 인사해 볼게요. 같이 가 줄래요?"],
    then: ["제가 먼저 인사했더니 살짝 웃었어요!"] }];

  var MYEONGGI = { hair: "#2b2b2b", shirt: "#2e7d4f", pants: "#2c3446" };
  // 엔딩 "마지막 리허설": 무대 위 자리(x)와 차례. 1장·2장에서 만난 사람과 물건(종이비행기, 탁구공, 별)이 다 돌아온다
  var ENDING_CAST = {
    zion: { look: ZION, x: 34 }, hajun: { look: HAJUN, x: 54 }, kid: { look: KID, x: 74 }, myeonggi: { look: MYEONGGI, x: 96 },
  };
  var ENDING = [
    { who: "바울", fx: "dark", say: ["자, 불 끄고… 별 켜 주세요!", "성탄 연극, 처음부터 갑니다. 큐!"] },
    { in: "zion", who: "천사 시온", say: ["무서워하지 마세요! 보라, 내가…", "……", "(시온이가 무대 옆 바울을 쳐다봐요)"] },
    { who: "바울", say: ["(작게) 큰… 기쁨의… 좋은 소식…"] },
    { who: "천사 시온", say: ["아! 큰 기쁨의 좋은 소식을 전하노라!", "(객석에서 웃음이 터져요)"] },
    { in: "hajun", who: "목자 하준", say: ["목자들이 왔어요! 별을 따라서…", "슝!"] },
    { fx: "plane", who: "", say: ["종이비행기가 별에 톡! 별이 기우뚱 기울었어요.", "모두: 어어어…"] },
    { who: "목자 하준", say: ["…비행기는 대본에 없었어요."] },
    { in: "kid", fx: "fix", who: "", say: ["새 친구가 발돋움해서 별을 바로 세워요.", "별이 아까보다 더 밝게 반짝여요!"] },
    { who: "바울", say: ["오… 오히려 더 좋은데요?"] },
    { in: "myeonggi", who: "동방박사 신명기", say: ["황금과 유향과 몰약을 드립니다.", "그리고 이건… 제 마음의 선물, 탁구공입니다."] },
    { fx: "ball", who: "", say: ["통, 통, 통…", "바울이 이마를 짚어요."] },
    { fx: "bow", who: "", say: ["다 같이 나란히 서서 인사해요.", "(객석 뒤에서 목사님이 박수를 쳐요) 짝짝짝!"] },
  ];

  (window.TOUR.game.chapters = window.TOUR.game.chapters || []).push({
    id: "ch2",
    hidden: true,   // 공개를 막아 둠 (사용자 요청 2026-12-03): 장 목록에 안 나온다. game.html#ch2 로만. 열 때 이 줄만 지운다
    chapter: "2장",
    title: "사라진 성탄 별",
    subtitle: "성탄 발표회 전까지 별조각을 찾아 주세요",
    theme: "christmas",   // 창문에 성탄 장식과 꼬마전구
    // 배경 음악: config.js 의 bgm.songs 에 있는 곡 이름, 또는 곡을 바로 적기
    bgm: ["기쁘다 구주 오셨네",
      // STILLE NACHT, Franz Xaver Gruber 1818 (public domain). 가락과 간단한 반주를 이 프로젝트에서 옮겨 적음
      { title: "고요한 밤 거룩한 밤", tempo: 84, parts: [
        "G4:1.5 A4:0.5 G4:1 E4:3 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:0.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:0.5 D4:1 C4:6",
        "E4:3 E4:3 E4:3 E4:3 D4:3 D4:3 E4:3 E4:3 F4:3 F4:3 E4:3 E4:3 F4:3 F4:3 E4:3 E4:3 D4:3 D4:3 E4:3 G4:3 E4:3 D4:3 E4:6",
        "C3:3 C3:3 C3:3 C3:3 G2:3 G2:3 C3:3 C3:3 F2:3 F2:3 C3:3 C3:3 F2:3 F2:3 C3:3 C3:3 G2:3 G2:3 C3:3 C3:3 C3:3 G2:3 C3:6",
      ] }],
    start: { map: "1f", x: 6, y: 5, dir: "up" },
    intro: ["12월, 예임교회에 성탄 장식이 걸렸어요.", "25일 성탄 발표회를 앞두고 연극팀에 큰일이 생겼대요…"],
    items: {
      star: { name: "별조각", desc: "베들레헴 별의 조각. 모을수록 별이 채워져요. 맨 위 조각은 아직 없어요", icon: "star", frame: "starframe", total: 4, doneText: "별조각 네 개를 모두 찾았어요!" },
    },
    quests: [
      { text: "4층 본당 무대에서 연극팀 바울을 만나 보세요", until: "talk:paul" },
      { text: "교회 곳곳에 흩어진 별조각 네 개를 찾아 주세요", until: "all:star" },
      { text: "3층 구석에 혼자 앉은 아이에게 가 보세요", until: "go:newkid" },
      { text: "무대의 바울과 별조각을 맞춰 보세요", until: "star:lit" },
      { text: "무대 조명을 맞춰 주세요", until: "light:ok" },
      { text: "본당 의자에 앉아 마지막 리허설을 지켜봐 주세요", until: "show:ok" },
    ],
    doneText: "2장 완료!",
    invite: {
      title: "성탄 발표회에 초대합니다",
      lines: [
        "일시: 12월 25일 성탄 예배 뒤 오후",
        "장소: 서울특별시 광진구 용마산로 171, 4층 예임교회 본당",
        { text: "문의: 인스타그램 @yesim_christian", url: "https://www.instagram.com/yesim_christian/" },
      ],
      note: "연극팀이 준비한 성탄 연극과 찬양이 있어요. 처음 오시는 분도 편하게 오세요.",
      map: "https://map.naver.com/p/search/%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C%20%EA%B4%91%EC%A7%84%EA%B5%AC%20%EC%9A%A9%EB%A7%88%EC%82%B0%EB%A1%9C%20171",
    },
    cafeNeed: ["메리 크리스마스! 성탄 시즌 음료를 준비하고 있어요.", "발표회 날 카페에도 들러 주세요!"],
    finds: [
      // 3층 카페 창가: 시온이가 알려 준 뒤에 보인다
      { map: "3f", x: 14, y: 10, item: "star", after: "star:zion", say: ["창가를 살펴봤어요.", "창문 밑에 반짝이는 별조각이 떨어져 있어요!"] },
      // 4층 교회 입구 큰 트리 꼭대기: 1장에서 받은 종이비행기로 맞혀 떨어뜨린다. 바울에게 사정을 들은 뒤에야 보인다
      { map: "4f", x: 4, y: 18, item: "star", after: "talk:paul", need: "plane", game: "planeshot", emit: "star:tree",
        needSay: ["트리 꼭대기에 별조각이 걸려 있어요!", "너무 높아서 손이 안 닿아요. 뭔가 날려서 맞히면 좋을 텐데…"],
        say: ["트리 꼭대기에 별조각이 걸려 있어요!", "하준이가 준 종이비행기로 맞혀 볼까요?"] },
      // 5층 연습실: 거울에 비친 테이블 밑 (거울을 본 뒤에야 보인다)
      { map: "5f", x: 8, y: 2, item: "star", after: "look:mirror", say: ["테이블 밑을 들여다봤어요.", "거울에 비쳤던 그 반짝이는 것, 별조각이에요!"] },
    ],
    // 살펴보는 칸: 거울(반짝임), 3장 복선인 본당의 열린 창문
    spots: [
      // 엔딩: 본당 의자 아무 데나 앉으면 마지막 리허설 (game/scene.js). 끝나면 바울이 작은 조명(3장에서 씀)과 초대장
      { map: "4f", tile: "h", after: "light:ok", before: "show:ok", emit: "show:ok", game: "scene", get: "light",
        say: ["객석 의자에 앉았어요.", "본당 불이 하나둘 꺼져요…"],
        gameOpt: { cast: ENDING_CAST, steps: ENDING },
        who: "바울", invite: true,
        done: ["(바울이 무대에서 내려와요)", "…네, 실수투성이였죠. 그래도 이상하게 제일 좋았어요.", "별을 찾아 주고, 새 친구까지 데려와 줘서 고마워요.",
          "아, 이건 리허설 때 쓰던 작은 조명이에요. 고마워서 드리는 선물이에요.", "어두운 곳에서 켜면 바로 앞이 환해져요. 언젠가 쓸 일이 있을 거예요.",
          "진짜 무대는 12월 25일 성탄 예배 뒤 오후, 여기 본당이에요.", "꼭 와 주세요. 초대장을 드릴게요!"] },
      { map: "5f", x: 8, y: 0, after: "talk:paul", sparkle: true, emit: "look:mirror",
        say: ["커다란 거울에 내 모습이 비쳐요.", "어? 거울 속, 내 뒤쪽 테이블 밑에 뭔가 반짝여요!"] },
      { map: "4f", x: 18, y: 10, after: "show:ok", sparkle: true, emit: "look:window",
        say: ["본당 창문이 살짝 열려 있어요. 찬 바람이 솔솔 들어와요.", "바람이 무대 쪽, 목사님 옆 상자까지 불어요."] },
    ],
    people: [
      // 1층
      { map: "1f", type: "person", id: "greeter", x: 8, y: 4, dir: "left", name: "안내 청년", look: { hair: "#4a3020", shirt: "#4f8a3c", style: "bob" },
        say: ["메리 크리스마스! 예임교회에 오신 걸 환영해요.", "그런데 연극팀 바울 형제의 별이 부서져서 난리래요.", "엘리베이터를 타고 4층 본당 무대로 가 보세요."],
        sayAt: { "done": ["성탄 발표회에서 만나요!"] } },
      // 4층 본당: 무대 양옆 트리, 바울, 목사님, (나중에) 새 친구와 시온이, 켜진 별
      { map: "4f", type: "sign", sprite: "tree", x: 1, y: 2, say: ["반짝이는 성탄 트리예요."] },
      { map: "4f", type: "sign", sprite: "tree", x: 20, y: 2, say: ["반짝이는 성탄 트리예요."] },
      // 무대 위 빈 별 틀. 별을 맞추면 켜진 별로 바뀐다 (모은 조각은 가방의 별 그림에서 보인다)
      { map: "4f", type: "sign", sprite: "starframe0", x: 11, y: 1, show: { before: "star:lit" },
        say: ["베들레헴 별을 달 빈 틀이에요.", "부서진 조각을 다 모아 오면 여기서 맞춰요."] },
      { map: "4f", type: "sign", sprite: "bigstar", x: 11, y: 1, show: { after: "star:lit" }, say: ["다시 빛나는 베들레헴 별이에요.", "맨 위 조각은 새 친구가 끼웠어요."] },
      { map: "4f", type: "person", id: "paul", x: 11, y: 4, dir: "down", name: "바울", look: PAUL, invite: true,
        say: ["아, 큰일 났어요! 저는 연극팀 팀장 바울이에요.", "발표회 무대에 달 베들레헴 별이 다섯 조각으로 부서져 버렸어요.", "조각들이 교회 여기저기로 흩어졌나 봐요. 12월 25일 발표회 전까지 꼭 찾아야 해요!", "같이 찾아 주실래요? 네 조각을 모아 주세요."],
        // 처음 온 아이를 먼저 데려왔으면 "누가 주워 갔대요" 가 어색하므로 다른 말을 한다
        sayIf: [{ after: "light:ok", before: "show:ok", say: ["객석 아무 의자에나 앉아서 봐 주세요!", "앉으면 바로 시작할게요."] },
          { after: "go:newkid", before: "all:star", say: ["새 친구가 마지막 조각을 가져왔어요!", "이제 나머지 네 조각만 찾으면 돼요. 3층, 4층, 5층 구석구석 살펴봐 주세요. 높은 곳도요!"] }],
        sayAt: {
          "1": ["별조각은 네 개만 찾아 주세요. 마지막 하나는… 누가 주워 갔대요.", "3층, 4층, 5층 구석구석 살펴봐 주세요. 높은 곳도요!"],
          "2": ["네 조각 다 모았네요! 그런데 맨 위 조각 하나가 없어요.", "3층 구석에 처음 온 아이가 반짝이는 걸 들고 있었대요."],
          "done": ["발표회 날 꼭 만나요!", "새 친구도 연극에 같이 나오기로 했어요."],
        },
        acts: [
          { after: ["all:star", "go:newkid"], emit: "star:lit", game: "starpuzzle", drop: "star", chain: true,   // 무대에 단 조각은 가방에서 빠짐. 이어서 조명 맞추기
            say: ["네 조각을 다 모았네요! 새 친구도 와 주었고요.", "자, 같이 별을 맞춰 봐요!"],
            gameOpt: { helper: { name: "새 친구", look: KID, say: ["…마지막 조각, 제가 끼워도 돼요?"] }, lit: ["별이 반짝 켜졌어요!", "새 친구가 끼운 맨 위 조각이 가장 밝게 빛나요."] },
            done: ["와… 별이 다시 빛나요!", "이제 리허설만 남았어요. 이어서 무대 조명도 맞춰 볼까요?"] },
          { after: "star:lit", emit: "light:ok", game: "stagelight",
            say: ["조명이 켜지는 차례를 잘 보고 똑같이 눌러 주세요!"],
            gameOpt: { actors: [PAUL, KID, ZION], done: ["조명이 모두 켜졌어요!"] },
            done: ["완벽해요! 그럼… 마지막으로 처음부터 한 번만 맞춰 볼게요.", "객석 아무 의자에나 앉아서 봐 주세요. 앉으면 바로 시작할게요!"] },
        ] },
      { map: "4f", type: "person", id: "newkid", x: 13, y: 4, dir: "down", name: "새 친구", look: KID, show: { after: "go:newkid" },
        say: ["여기 무대, 생각보다 크네요.", "…저도 연극에 나와도 돼요?"],
        sayAt: { "done": ["다음 주일에도 와도 돼요?", "이제 아는 사람이 생겼으니까요."] } },
      { map: "4f", type: "person", id: "zion", x: 14, y: 4, dir: "down", name: "시온", look: ZION, show: { after: "go:newkid" }, acts: ZION_STAGE,
        say: ["새 친구랑 같이 왔어요!"] },
      { map: "4f", type: "person", id: "pastor", x: 8, y: 3, dir: "down", name: "목사님", look: { hair: "#3b3b3b", shirt: "#1f2a44" },
        say: ["메리 크리스마스! 성탄의 기쁨이 함께하길 축복합니다.", "발표회 준비가 한창이네요."],
        // 3장 복선: 초대장을 받을 즈음 목사님 옆에 새해 말씀 카드 상자, 살짝 열린 본당 창문
        sayAt: { "done": ["발표회 준비를 도와주셨다고요? 고마워요.", "아, 옆에 이 상자요? 새해 말씀 카드와 표어예요.", "송구영신예배 때 보여 줄게요. 아직 비밀이에요!", "그런데 창문이 열려 있었나… 바람에 날아가면 큰일인데요."] } },
      { map: "4f", type: "sign", sprite: "cardbox", x: 9, y: 3, show: { after: "show:ok" },
        say: ["뚜껑이 덮인 작은 상자예요. '새해 말씀 카드' 라고 적혀 있어요.", "틈으로 카드 끝이 살짝 보여요. 목사님이 아직 비밀이래요."] },
      // 4층 교회 입구: 큰 트리 (꼭대기에 별조각), 하준이, 안내 집사님
      // 바울을 만나기 전에는 꼭대기에 뭔가 걸린 것만 보인다 (안내 집사님 말과 맞춤). 조각을 떨어뜨린 뒤에는 그냥 트리
      { map: "4f", type: "sign", sprite: "tree", x: 4, y: 18, show: { before: "star:tree" }, say: ["본당 입구의 커다란 성탄 트리예요.", "꼭대기에 뭔가 반짝이는 게 걸려 있어요. 뭘까요?"] },
      { map: "4f", type: "sign", sprite: "tree", x: 4, y: 18, show: { after: "star:tree" }, say: ["본당 입구의 커다란 성탄 트리예요."] },
      { map: "4f", type: "person", id: "hajun", x: 3, y: 20, dir: "up", name: "하준", look: HAJUN,
        say: ["종이비행기면 충분할 것 같은데…"],
        // 트리 꼭대기 조각을 비행기로 떨어뜨린 뒤에는 다른 말을 한다
        acts: [{ after: "star:tree", emit: "cheer:hajun",
          say: ["와, 봤어요! 종이비행기가 꼭대기에 딱 맞았어요!", "거봐요, 종이비행기면 충분하다고 했잖아요."],
          then: ["그 비행기, 제가 접어 준 거 맞죠?", "발표회 날에도 하나 접어 올게요!"] }] },
      { map: "4f", type: "person", id: "guide", x: 10, y: 20, dir: "down", name: "안내 집사님", look: { hair: "#6b6b6b", shirt: "#2f6f4f" },
        say: ["메리 크리스마스! 성탄 발표회 준비로 다들 바빠요.", "입구 트리 예쁘죠? 그런데 꼭대기에 뭔가 걸려 있네요…"],
        sayAt: { "done": ["발표회 날 입구에서 기다릴게요!"] } },
      // 3층
      { map: "3f", type: "person", id: "barista", x: 4, y: 1, dir: "down", name: "바리스타", look: { hair: "#3b2a20", shirt: "#1f2a44", style: "tail" },
        say: ["메리 크리스마스! 예:ON 카페입니다.", "성탄 시즌 음료를 준비하고 있어요."] },
      { map: "3f", type: "person", id: "zion", x: 3, y: 12, dir: "down", name: "시온", look: ZION, show: { before: "go:newkid" }, acts: ZION_ACTS,
        say: ["메리 크리스마스! 저 시온이에요.", "성경책 찾아 주셨던 거 아직 기억해요!"] },
      { map: "3f", type: "person", id: "friend", x: 10, y: 8, dir: "left", name: "교회 친구", look: { hair: "#8a5a2b", shirt: "#c0392b", style: "long", skirt: true },
        say: ["3층에도 성탄 장식을 했어요!", "구석에 처음 온 아이가 혼자 앉아 있던데… 누가 말 걸어 주면 좋겠어요."],
        sayIf: [{ after: "go:newkid", say: ["아까 구석에 있던 아이, 같이 무대에 갔다면서요?", "잘됐어요! 저도 발표회 때 인사해야겠어요."] }] },
      { map: "3f", type: "person", id: "newkid", x: 12, y: 13, dir: "left", name: "처음 온 아이", look: KID, show: { before: "go:newkid" },
        say: ["……", "(아이가 혼자 앉아 무언가를 꼭 쥐고 있어요.)"],
        acts: [{ after: "talk:paul", emit: "go:newkid", leave: { to: { x: 4, y: 17 }, with: ["zion"] },   // 시온이와 함께 3층 문 밖으로 걸어 나간다
          say: ["…이거요? 아까 계단에서 주웠어요. 반짝여서요.", "…나는 여기 아는 사람이 없어서요."],
          choose: { q: "뭐라고 할까요?", options: [
            { label: "같이 무대에 가요!", ok: true, say: ["…정말요? 같이 가도 돼요?", "(아이가 조각을 꼭 쥐고 일어나요.)"] },
            { label: "그 조각, 저 줄래요?", say: ["……", "(아이가 조각을 등 뒤로 숨겼어요. 다른 말을 해 볼까요?)"] },
          ] },
          done: ["(시온이가 달려와 아이 손을 잡아요)", "시온: 같이 가자! 무대 어딘지 내가 알아!", "…무대에서 기다릴게요."] }] },
      // 5층: 골방 음악작업실의 찬양팀 리더, 탁구 치는 신명기
      { map: "5f", type: "person", id: "band", x: 2, y: 2, dir: "up", name: "찬양팀 리더", look: { hair: "#5a3a22", shirt: "#3a6fb5" },
        say: ["찬양팀 리더예요. 여기는 제 음악작업실이에요.", "요즘 성탄 발표회 곡을 다듬고 있어요."],
        // 캐럴 맞히기: 이 장의 배경 음악 두 곡을 한 소절씩. 가락은 저작권이 끝난 곡만
        acts: [{ after: "talk:paul", emit: "star:band", get: "star", game: "carolquiz",
          say: ["별조각이요? 악보 사이에서 반짝이는 걸 본 것 같은데…", "찾는 동안 문제 하나 낼게요. 제가 들려주는 캐럴을 맞혀 보세요!"],
          gameOpt: { look: { hair: "#5a3a22", shirt: "#3a6fb5" },
            questions: [
              { answer: "고요한 밤 거룩한 밤", options: ["고요한 밤 거룩한 밤", "기쁘다 구주 오셨네", "저 들 밖에 한밤중에"], tempo: 96,
                notes: "G4:1.5 A4:0.5 G4:1 E4:3 G4:1.5 A4:0.5 G4:1 E4:3" },
              { answer: "기쁘다 구주 오셨네", options: ["기쁘다 구주 오셨네", "저 들 밖에 한밤중에", "천사 찬송하기를"], tempo: 104,
                notes: "C5:1 B4:0.75 A4:0.25 G4:1.5 F4:0.5 E4:1 D4:1 C4:1.5" },
            ],
            done: ["두 곡 다 맞혔어요! 귀가 좋으시네요.", "(찬양팀 리더가 악보 더미를 뒤적여요…)"] },
          done: ["찾았다! 악보 사이에 끼어 있었네요.", "발표회 때 이 곡들 다 같이 불러요!"],
          then: ["발표회 때 새로 만든 곡도 꼭 들어 주세요!"] }] },
      { map: "5f", type: "person", id: "myeonggi", x: 18, y: 4, dir: "left", name: "신명기", look: { hair: "#2b2b2b", shirt: "#2e7d4f", pants: "#2c3446" },
        say: ["(탁구공을 혼자 튕기고 있어요) 통, 통, 통…", "요즘은 상대가 없어서 혼자 연습해요.", "송구영신예배 날, 예배 기다리면서 한 판 붙어요! 그때까지 실력 키워 둘게요."] },
    ],
  });
})();
