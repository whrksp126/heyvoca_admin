// GA4 이벤트 안내서 데이터 — 마케팅·기획 팀원이 "어떤 이벤트가 언제 찍히는지" 보는 용도.
// ⚠️ 실서비스 코드에서 GA 이벤트를 추가·변경·삭제하면 이 파일도 같이 고칠 것.
//   - 랜딩: heyvoca_landing/src/layouts/BaseLayout.astro, src/pages/go.astro
//   - 앱:   heyvoca_app/src/v2/lib/analytics.js (앱 1.2.0 네이티브 화면), src/handlers/nativeMessages.ts (setAnalyticsUserId)

export const UPDATED_AT = '2026-12-31';

export const STREAMS = [
  {
    key: 'web',
    label: '예전 웹 화면 (2026-12-30 종료 — 과거 기록만)',
    gaId: 'G-2E52ET68PR',
    desc: '1.2.0 출시로 웹 화면이 없어졌습니다. 새 이벤트는 더 쌓이지 않습니다. 과거 기록 조회 외에는 아래 "모바일 앱" 스트림을 보세요.',
    archived: true,
  },
  {
    key: 'landing',
    label: '랜딩 페이지 (heyvoca.com 소개 페이지)',
    gaId: 'G-42EKY2GYRV',
    desc: '앱 설치 전 소개 페이지와 유튜브 스마트 링크(/go) 클릭이 쌓입니다.',
  },
  {
    key: 'app',
    label: '모바일 앱 (Firebase Analytics, 앱 1.1.9 이상)',
    gaId: 'Firebase 연결 스트림 (iOS / Android)',
    desc: '설치·첫 실행·앱 열기·업데이트는 Firebase 가 자동 수집합니다. 앱 1.2.0부터는 화면 조회·가입·학습·구매 이벤트도 여기에 쌓입니다(이름은 서비스 스트림과 같게 맞춤). 광고 ID 는 수집하지 않습니다.',
  },
];

// kind: auto(자동) | event(직접 심은 이벤트) | user(사용자 식별)
export const EVENTS = [
  // ───────── 서비스(웹) ─────────
  {
    stream: 'web', kind: 'auto', name: 'page_view', group: '화면 이동',
    when: '화면(주소)이 바뀔 때마다 1번.',
    where: '모든 화면 — 홈(/home), 단어장(/vocabulary-sheets), 사전(/dictionary), 서점(/book-store), 학습(/take-test), 학습 결과(/take-test/result), 마이(/mypage), 온보딩(/onboarding), 로그인(/login) 등',
    params: [
      { key: 'page_path', desc: '화면 주소 (예: /home)' },
    ],
    tip: '"페이지 및 화면" 보고서에서 화면별 조회수를 보면 됩니다.',
  },
  {
    stream: 'web', kind: 'auto', name: 'page_view (시트·팝업)', group: '화면 이동',
    when: '아래에서 올라오는 시트·전체 시트·팝업이 열릴 때. 닫히면 원래 화면 page_view 가 다시 1번 찍힘.',
    where: '모든 시트·팝업 — 주소가 "<원래 화면>/sheet/<시트 이름>" 형태 (예: /home/sheet/AddWordNewBottomSheet)',
    params: [
      { key: 'sheet_name', desc: '시트 이름 (개발 파일명)' },
      { key: 'sheet_type', desc: 'bottom(아래 시트) / full(전체 시트) / overlay(팝업)' },
    ],
    tip: '주소에 "/sheet/" 가 들어간 행만 필터하면 팝업·시트 사용량만 볼 수 있습니다.',
  },
  {
    stream: 'web', kind: 'event', name: 'sheet_close', group: '화면 이동',
    when: '시트·팝업이 닫힐 때.',
    where: '모든 시트·팝업',
    params: [
      { key: 'sheet_name', desc: '닫힌 시트 이름' },
      { key: 'sheet_type', desc: 'bottom / full / overlay' },
      { key: 'duration_ms', desc: '열려 있던 시간 (밀리초, 1000 = 1초)' },
    ],
  },
  {
    stream: 'web', kind: 'event', name: 'onboarding_start', group: '가입 퍼널',
    when: '온보딩(첫 방문 체험) 화면에 들어왔을 때.',
    where: '온보딩 (/onboarding)',
    params: [],
    tip: '가입 퍼널의 시작점. onboarding_start → study_start(is_guest) → sign_up 순으로 보면 이탈 구간이 보입니다.',
  },
  {
    stream: 'web', kind: 'event', name: 'sign_up', group: '가입 퍼널',
    when: '새 사용자가 가입을 마쳤을 때 (온보딩에서 한 체험 기록이 계정에 저장된 순간).',
    where: '온보딩 마지막 단계 로그인 직후, 또는 로그인 후 첫 화면(/) 진입 시',
    params: [
      { key: 'method', desc: '가입 수단 — google / apple' },
    ],
  },
  {
    stream: 'web', kind: 'event', name: 'onboarding_complete', group: '가입 퍼널',
    when: 'sign_up 과 항상 같이, 같은 순간에 찍힘.',
    where: 'sign_up 과 동일',
    params: [],
  },
  {
    stream: 'web', kind: 'event', name: 'login', group: '가입 퍼널',
    when: '구글 / 애플 로그인에 성공했을 때 (신규·기존 사용자 모두).',
    where: '로그인 화면 (/login), 온보딩 마지막 로그인 단계',
    params: [
      { key: 'method', desc: 'google / apple' },
    ],
  },
  {
    stream: 'web', kind: 'event', name: 'study_start', group: '학습',
    when: '학습(문제 풀기) 화면에 들어왔을 때.',
    where: '학습 (/take-test) — 홈 "오늘 할 일", 단어장 학습, 온보딩 체험 등',
    params: [
      { key: 'test_type', desc: '학습 종류 (예: today = 오늘 할 일)' },
      { key: 'is_guest', desc: 'true = 가입 전 체험 학습' },
      { key: 'is_placement', desc: 'true = 온보딩 수준 테스트' },
    ],
  },
  {
    stream: 'web', kind: 'event', name: 'study_complete', group: '학습',
    when: '로그인 사용자가 학습을 끝까지 마치고 결과가 저장됐을 때. (가입 전 체험은 안 찍힘)',
    where: '학습 결과 (/take-test/result)',
    params: [
      { key: 'correct_cnt', desc: '맞힌 문제 수' },
      { key: 'incorrect_cnt', desc: '틀린 문제 수' },
    ],
    tip: 'study_start 대비 study_complete 비율 = 학습 완주율.',
  },
  {
    stream: 'web', kind: 'event', name: 'word_add', group: '단어·단어장',
    when: '단어장에 단어를 새로 추가했을 때. (단어장 간 이동은 제외)',
    where: '단어장 "단어 추가" 시트, 사전 검색 결과, 학습 중 단어 말풍선',
    params: [
      { key: 'source', desc: 'direct = 단어장에서 직접 추가 / pick_plot = 사전 검색·단어 말풍선에서 "단어장에 담기" / word_sheet = 단어 시트에서 추가' },
    ],
  },
  {
    stream: 'web', kind: 'event', name: 'vocabook_create', group: '단어·단어장',
    when: '사용자가 빈 단어장을 직접 만들었을 때.',
    where: '단어장 (/vocabulary-sheets) — 새 단어장 만들기',
    params: [],
  },
  {
    stream: 'web', kind: 'event', name: 'bookstore_add', group: '단어·단어장',
    when: '서점의 단어장을 내 단어장으로 가져왔을 때.',
    where: '서점 (/book-store)',
    params: [
      { key: 'book_id', desc: '가져온 서점 단어장 번호 (어드민 "북스토어" 메뉴의 ID)' },
    ],
  },
  {
    stream: 'web', kind: 'event', name: 'purchase', group: '결제',
    when: '보석(인앱 결제) 구매가 성공하고 서버 확인까지 끝났을 때.',
    where: '상점 → 보석 구매 시트',
    params: [
      { key: 'value', desc: '결제 금액 (원)' },
      { key: 'currency', desc: '항상 KRW' },
      { key: 'transaction_id', desc: '구매 번호' },
      { key: 'items', desc: '상품 ID' },
    ],
    tip: 'GA "수익 창출" 보고서에 자동 반영됩니다.',
  },
  {
    stream: 'web', kind: 'user', name: 'user_id', group: '사용자 식별',
    when: '로그인하면 내부 사용자 번호를 연결, 로그아웃·탈퇴 시 해제. (이메일·닉네임은 보내지 않음)',
    where: '앱 전체 (로그인 상태가 바뀔 때)',
    params: [
      { key: 'user_id', desc: '헤이보카 내부 사용자 번호' },
      { key: 'platform (사용자 속성)', desc: 'app_ios / app_android / web' },
    ],
    tip: '같은 사람이 폰·PC 에서 쓰면 한 명으로 합쳐 집계됩니다.',
  },

  // ───────── 랜딩 ─────────
  {
    stream: 'landing', kind: 'auto', name: 'page_view', group: '방문',
    when: '랜딩 페이지를 열 때 (GA 기본 자동 수집).',
    where: '랜딩 전체 (홈, 개인정보처리방침 등)',
    params: [],
    tip: 'utm_source / utm_campaign 이 붙은 링크로 들어오면 "트래픽 획득" 보고서에서 유입 경로별로 나뉩니다.',
  },
  {
    stream: 'landing', kind: 'event', name: 'store_click', group: '설치 유도',
    when: '앱스토어 / 플레이스토어 다운로드 버튼을 눌렀을 때.',
    where: '랜딩 첫 화면 버튼, 상단 헤더 버튼, 맨 아래 다운로드 섹션 버튼',
    params: [
      { key: 'store', desc: 'app_store / play_store / web' },
      { key: 'location', desc: 'hero = 첫 화면 / header_get_app = 헤더 앱 받기(모바일) / download_cta = 맨 아래 다운로드 섹션' },
    ],
  },
  {
    stream: 'landing', kind: 'event', name: 'go_click', group: '설치 유도',
    when: '유튜브 등에 건 스마트 링크(/go?c=캠페인명)를 눌러 스토어로 넘어갈 때.',
    where: '/go 페이지 (자동으로 OS 에 맞는 스토어로 이동)',
    params: [
      { key: 'campaign', desc: '링크의 c= 값 (예: 영상 이름)' },
      { key: 'os', desc: '방문자 기기 OS' },
    ],
    tip: '스토어로 넘길 때 캠페인명을 같이 넘겨서, Play Console(utm_campaign)·App Store Connect(ct)에서도 설치 수를 캠페인별로 볼 수 있습니다.',
  },
  {
    stream: 'landing', kind: 'event', name: 'go_unsupported', group: '설치 유도',
    when: '스마트 링크를 눌렀는데 기기가 너무 오래돼(Android 7.1 미만) 설치 불가 안내가 떴을 때.',
    where: '/go 페이지',
    params: [
      { key: 'campaign', desc: '링크의 c= 값' },
      { key: 'os', desc: '방문자 기기 OS' },
    ],
  },

  // ───────── 앱 ─────────
  {
    stream: 'app', kind: 'auto', name: 'first_open / session_start / app_update 등', group: '자동 수집',
    when: 'Firebase 가 자동으로 수집 — 첫 실행, 앱 열기, 업데이트, 삭제(Android) 등.',
    where: '앱 전체',
    params: [],
    tip: '설치 수·재방문은 이 이벤트들로 봅니다.',
  },
  {
    stream: 'app', kind: 'event', name: 'screen_view', group: '화면 이동',
    when: '화면이 바뀔 때마다 1번 (앱 1.2.0 이상). 아래 시트·팝업은 세지 않음.',
    where: '홈·학습·로그인과 전체 화면(상점, 프로필, 단어 사전, 단어장, 사진으로 찾기, 설정, 보카 통계, 연속 학습, 고객지원)',
    params: [
      { key: 'screen_name', desc: '화면 이름 — /home, /take-test, /login, /book-store(상점), /mypage(프로필), /dictionary, /vocabulary-sheets(단어장), /ocr, /settings, /stats, /streak, /support' },
      { key: 'page_path', desc: 'screen_name 과 같은 값' },
    ],
    tip: '"페이지 및 화면" 보고서에서 서비스 스트림의 page_view 와 이어서 볼 수 있습니다.',
  },
  {
    stream: 'app', kind: 'event', name: 'sign_up', group: '가입 퍼널',
    when: '새 계정으로 처음 로그인했을 때 (가입일이 오늘인 계정이 로그인하면 기기당 한 번).',
    where: '로그인 화면',
    params: [
      { key: 'method', desc: 'google / apple' },
    ],
    tip: '앱 1.2.0에는 온보딩이 없어 onboarding_start·onboarding_complete 는 찍히지 않습니다.',
  },
  {
    stream: 'app', kind: 'event', name: 'login', group: '가입 퍼널',
    when: '구글 / 애플 로그인에 성공했을 때 (신규·기존 사용자 모두).',
    where: '로그인 화면',
    params: [
      { key: 'method', desc: 'google / apple' },
    ],
  },
  {
    stream: 'app', kind: 'event', name: 'home_study_tap', group: '학습',
    when: '홈 화면에서 학습 버튼(오늘 할 일 카드 · 복습하기 · 신규 단어 학습 · 실전 예문 학습)을 탭했을 때.',
    where: '홈 화면',
    params: [
      { key: 'mode', desc: 'review(복습) / plant(신규 단어 학습) / sentence(실전 예문 학습)' },
    ],
    tip: 'home_study_tap → study_start 비율이 낮으면 버튼을 눌렀지만 단어가 없어서 학습이 시작되지 않은 것입니다.',
  },
  {
    stream: 'app', kind: 'event', name: 'study_start', group: '학습',
    when: '학습을 새로 시작해 문제가 준비됐을 때. (하던 학습을 이어 할 때는 안 찍힘)',
    where: '학습 화면',
    params: [
      { key: 'test_type', desc: 'today = 단어 학습(복습) / plant = 새 단어 학습 / sentence = 실전 예문' },
      { key: 'word_cnt', desc: '이번에 학습할 단어 수' },
    ],
  },
  {
    stream: 'app', kind: 'event', name: 'study_complete', group: '학습',
    when: '학습을 끝까지 마치고 결과가 서버에 저장됐을 때.',
    where: '학습 결과 화면',
    params: [
      { key: 'test_type', desc: 'study_start 와 같음' },
      { key: 'question_cnt', desc: '채점한 문제 수' },
      { key: 'correct_cnt', desc: '맞힌 문제 수' },
      { key: 'incorrect_cnt', desc: '틀린 문제 수' },
    ],
    tip: 'study_start 대비 study_complete 비율 = 학습 완주율. study_abandon 도 함께 보면 이탈 구간이 보입니다.',
  },
  {
    stream: 'app', kind: 'event', name: 'study_abandon', group: '학습',
    when: '학습 중(문제 풀기 단계)에서 "학습 그만하기" 확인 시트가 열릴 때. (뒤로가기·홈 버튼으로 이탈 시도 시 항상 찍힘)',
    where: '학습 화면',
    params: [
      { key: 'test_type', desc: 'study_start 와 같음' },
      { key: 'answered_cnt', desc: '이탈 시점까지 답한 문제 수' },
    ],
    tip: 'answered_cnt 가 0이면 첫 문제도 보지 않고 나간 것. 낮을수록 초반 이탈. study_abandon / study_start = 이탈률.',
  },
  {
    stream: 'app', kind: 'event', name: 'first_study_complete', group: '학습',
    when: '가입 후 처음으로 학습을 끝까지 완료했을 때. 계정당 한 번만 찍힘.',
    where: '학습 결과 화면',
    params: [
      { key: 'test_type', desc: 'study_start 와 같음' },
    ],
    tip: 'sign_up → first_study_complete 전환율 = 신규 가입자 중 실제로 학습까지 한 비율. 가입 퍼널의 핵심 지표.',
  },
  {
    stream: 'app', kind: 'event', name: 'new_word_complete', group: '학습',
    when: '새 단어 학습을 마쳤을 때 study_complete 와 함께.',
    where: '학습 결과 화면',
    params: [
      { key: 'word_cnt', desc: '새로 익힌 단어 수' },
      { key: 'known_cnt', desc: '이미 알고 있던 단어 수' },
    ],
  },
  {
    stream: 'app', kind: 'event', name: 'bookstore_add', group: '단어·단어장',
    when: '상점의 단어장을 구매(무료 포함)해 내 단어장에 담았을 때.',
    where: '상점·단어장 상세의 구매 확인 시트',
    params: [
      { key: 'book_id', desc: '단어장 번호 (어드민 "북스토어" 메뉴의 ID)' },
    ],
  },
  {
    stream: 'app', kind: 'event', name: 'vocabook_create', group: '단어·단어장',
    when: '상점에서 빈 단어장을 만들었을 때.',
    where: '상점 구매 확인 시트',
    params: [],
  },
  {
    stream: 'app', kind: 'event', name: 'spend_virtual_currency', group: '결제',
    when: '보석을 써서 무언가를 샀을 때 (무료는 제외).',
    where: '상점, 단어장 상세, 연속 학습(보호권), 학습 중 힌트·콤보 방패 구매',
    params: [
      { key: 'virtual_currency_name', desc: '항상 gem' },
      { key: 'value', desc: '사용한 보석 수' },
      { key: 'item_name', desc: '아이템 이름(hint, combo 등) / 단어장은 book / 빈 단어장은 empty_book' },
    ],
  },
  {
    stream: 'app', kind: 'event', name: 'begin_checkout', group: '결제',
    when: '보석 상품을 눌러 스토어 결제를 시작했을 때.',
    where: '보석 충전 시트',
    params: [
      { key: 'value', desc: '결제 금액 (원)' },
      { key: 'currency', desc: '항상 KRW' },
      { key: 'items', desc: '상품 ID' },
    ],
  },
  {
    stream: 'app', kind: 'event', name: 'purchase', group: '결제',
    when: '보석 결제가 성공하고 서버 확인까지 끝났을 때. (결과가 오기 전에 시트를 닫으면 안 찍힘)',
    where: '보석 충전 시트',
    params: [
      { key: 'value', desc: '결제 금액 (원)' },
      { key: 'currency', desc: '항상 KRW' },
      { key: 'transaction_id', desc: '스토어 거래 번호' },
      { key: 'items', desc: '상품 ID' },
    ],
    tip: 'GA "수익 창출" 보고서에 자동 반영됩니다. begin_checkout 대비 purchase 비율 = 결제 성공률.',
  },
  {
    stream: 'app', kind: 'event', name: 'purchase_failed', group: '결제',
    when: '보석 결제가 취소되거나 실패했을 때.',
    where: '보석 충전 시트',
    params: [
      { key: 'item_id', desc: '상품 ID' },
      { key: 'reason', desc: 'cancelled = 사용자가 취소 / not_verified = 서버 확인 실패 / no_response = 앱 무응답 / 그 밖은 스토어 오류 코드' },
    ],
  },
  {
    stream: 'app', kind: 'event', name: 'gift_claim', group: '보상',
    when: '이번 주 선물 상자를 열어 보상을 받았을 때.',
    where: '홈, 연속 학습 화면',
    params: [
      { key: 'reward_type', desc: 'gem = 보석 / shield = 보호권' },
      { key: 'reward_amount', desc: '받은 개수' },
    ],
  },
  {
    stream: 'app', kind: 'user', name: 'user_id', group: '사용자 식별',
    when: '로그인하면 내부 사용자 번호를 연결, 로그아웃·탈퇴 시 해제 (앱 1.1.9 이상). 이메일·닉네임은 보내지 않음.',
    where: '앱 전체',
    params: [
      { key: 'user_id', desc: '헤이보카 내부 사용자 번호 (서비스 스트림과 같은 값)' },
      { key: 'platform (사용자 속성)', desc: 'app_ios / app_android (앱 1.2.0 이상)' },
    ],
  },
];
