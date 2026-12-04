/* ==========================================================================
   projects.js — 사이트의 "내용"을 모두 모아 둔 데이터 파일
   --------------------------------------------------------------------------
   ✔ 이 파일만 고치면 이름, 소개, 작품, 프로필, 연락처가 바뀝니다.
   ✔ 디자인/동작 코드(style.css, script.js)는 건드리지 않아도 됩니다.
   ✔ 글자는 반드시 따옴표("...") 안에 쓰고, 항목 사이에는 쉼표(,)를 넣으세요.
   ✔ 이미지/영상 경로는 항상 "assets/..." 처럼 상대 경로로 적으세요.
      (맨 앞에 "/" 를 붙이면 GitHub Pages에서 이미지가 안 보일 수 있어요.)
   ========================================================================== */

const ARCHIVE = {

  /* ------------------------------------------------------------------
     1) 기본 정보 — HOME 화면의 큰 이름과 소개 문구
     ------------------------------------------------------------------ */
  owner: {
    nameLines: ["YOUR", "NAME"],          // 큰 이름. 한 줄에 하나씩 (예: ["MINJI", "KIM"])
    initials: "Y.N",                      // 왼쪽 위 작은 로고
    tagline: "CREATIVE ARCHIVE",          // 또는 "PERSONAL ARCHIVE"
    intro: "A personal archive of images, motion and experiments — collected while finding my place in visual culture.",
    introKo: "장르를 미리 정하지 않고, 보고 만들고 실험한 것들을 기록하는 개인 디지털 아카이브.",
    field: "UNDEFINED (YET)",             // 관심 직무가 정해지면 바꿔 보세요
    location: "SEOUL, KR",
    year: "2026",
  },

  /* ------------------------------------------------------------------
     2) 카테고리 — 하단 필터 버튼
     · "ALL"은 자동으로 맨 앞에 붙으니 여기엔 적지 않아요.
     · 새 카테고리를 추가하려면 { id: "3D" } 처럼 한 줄 추가하고,
       작품의 category 값을 같은 id로 적으면 끝!
     ------------------------------------------------------------------ */
  categories: [
    { id: "GRAPHIC" },
    { id: "AI" },
    { id: "MEDIA" },
    { id: "PERSONAL" },
  ],

  /* ------------------------------------------------------------------
     3) 작품 목록 — 하단 캐러셀과 상세 화면에 쓰이는 데이터
     · id       : 작품 번호 (3자리 추천, 겹치지 않게)
     · category : 위 categories 의 id 중 하나
     · file     : 짧은 파일명 (영문 소문자 + 언더바 추천)
     · thumb    : 캐러셀 썸네일 이미지 (생략하면 media 첫 번째 이미지 사용)
     · media    : 상세 화면 갤러리. 여러 개 넣으면 좌우로 넘겨볼 수 있어요.
                  이미지 → { type: "image", src: "...", alt: "설명" }
                  영상   → { type: "video", src: "...mp4", poster: "...jpg", alt: "설명" }
     · 아래 작품들은 모두 "임시 데이터"입니다. 내 작품으로 바꿔 주세요.
     ------------------------------------------------------------------ */
  projects: [
    {
      id: "001", category: "AI", file: "synthetic_sunrise",
      title: "Synthetic Sunrise", year: "2026",
      tools: ["Midjourney", "Photoshop"],
      intent: "이 작품을 만든 이유와 전달하고 싶었던 메시지를 2~3문장으로 적어 주세요. (임시 텍스트)",
      process: [
        "01 — 아이디어 스케치 또는 레퍼런스 수집 과정을 적어 주세요.",
        "02 — 프롬프트 설계, 생성, 선별 과정을 적어 주세요.",
        "03 — 후보정 및 최종 편집 과정을 적어 주세요.",
      ],
      media: [
        { type: "image", src: "assets/images/001-1.svg", alt: "작품 001 메인 이미지 (임시)" },
        { type: "image", src: "assets/images/001-2.svg", alt: "작품 001 디테일 (임시)" },
        { type: "image", src: "assets/images/001-3.svg", alt: "작품 001 과정 이미지 (임시)" },
      ],
    },
    {
      id: "002", category: "GRAPHIC", file: "poster_series_a",
      title: "Poster Series A", year: "2026",
      tools: ["Illustrator", "InDesign"],
      intent: "포스터 시리즈의 주제와 타이포그래피 선택 이유를 적어 주세요. (임시 텍스트)",
      process: ["01 — 그리드 설계", "02 — 타이포그래피 실험", "03 — 인쇄 및 테스트"],
      media: [
        { type: "image", src: "assets/images/002-1.svg", alt: "포스터 A (임시)" },
        { type: "image", src: "assets/images/002-2.svg", alt: "포스터 B (임시)" },
      ],
    },
    {
      id: "003", category: "MEDIA", file: "signal_noise_loop",
      title: "Signal / Noise", year: "2025",
      tools: ["After Effects", "Premiere Pro"],
      intent: "영상 작품은 이렇게 video 타입으로 넣을 수 있어요. 제작 의도를 적어 주세요. (임시 텍스트)",
      process: ["01 — 스토리보드", "02 — 모션 테스트", "03 — 편집 및 사운드"],
      thumb: "assets/images/003-poster.jpg",
      media: [
        { type: "video", src: "assets/videos/003-motion.mp4", poster: "assets/images/003-poster.jpg", alt: "모션 루프 영상 (임시)" },
        { type: "image", src: "assets/images/003-1.svg", alt: "스틸 컷 (임시)" },
      ],
    },
    {
      id: "004", category: "PERSONAL", file: "letter_study",
      title: "Letterform Study", year: "2025",
      tools: ["Glyphs", "Procreate"],
      intent: "개인 작업은 과제가 아니어도 괜찮아요. 왜 만들었는지 편하게 적어 주세요. (임시 텍스트)",
      process: ["01 — 손 스케치", "02 — 디지털 드로잉"],
      media: [
        { type: "image", src: "assets/images/004-1.svg", alt: "레터 스터디 (임시)" },
        { type: "image", src: "assets/images/004-2.svg", alt: "패턴 스터디 (임시)" },
      ],
    },
    {
      id: "005", category: "GRAPHIC", file: "identity_system",
      title: "Identity System", year: "2025",
      tools: ["Illustrator", "Figma"],
      intent: "브랜드 아이덴티티 작업이라면 브랜드의 성격과 디자인 방향을 적어 주세요. (임시 텍스트)",
      process: ["01 — 리서치", "02 — 로고 및 그래픽 모티프", "03 — 적용 목업"],
      media: [
        { type: "image", src: "assets/images/005-1.svg", alt: "아이덴티티 1 (임시)" },
        { type: "image", src: "assets/images/005-2.svg", alt: "아이덴티티 2 (임시)" },
        { type: "image", src: "assets/images/005-3.svg", alt: "아이덴티티 3 (임시)" },
      ],
    },
    {
      id: "006", category: "AI", file: "latent_grid",
      title: "Latent Grid", year: "2026",
      tools: ["Stable Diffusion", "Photoshop"],
      intent: "AI 도구를 어떤 방식으로 활용했고, 내가 직접 판단한 부분은 무엇인지 적어 주세요. (임시 텍스트)",
      process: ["01 — 콘셉트", "02 — 생성 및 선별", "03 — 편집"],
      media: [
        { type: "image", src: "assets/images/006-1.svg", alt: "그리드 이미지 (임시)" },
        { type: "image", src: "assets/images/006-2.svg", alt: "링 이미지 (임시)" },
      ],
    },
    {
      id: "007", category: "MEDIA", file: "stage_visual",
      title: "Stage Visual Test", year: "2025",
      tools: ["TouchDesigner", "After Effects"],
      intent: "공연·무대 영상 같은 엔터테인먼트 작업도 이 카테고리에 넣을 수 있어요. (임시 텍스트)",
      process: ["01 — 무드보드", "02 — 실시간 비주얼 테스트"],
      media: [
        { type: "image", src: "assets/images/007-1.svg", alt: "무대 비주얼 1 (임시)" },
        { type: "image", src: "assets/images/007-2.svg", alt: "무대 비주얼 2 (임시)" },
      ],
    },
    {
      id: "008", category: "GRAPHIC", file: "album_concept",
      title: "Album Art Concept", year: "2026",
      tools: ["Photoshop", "Illustrator"],
      intent: "가상의 앨범 아트워크 등 개인 콘셉트 작업이라면 그렇다고 밝혀 주세요. (임시 텍스트)",
      process: ["01 — 키 비주얼", "02 — 타이포그래피", "03 — 패키지 목업"],
      media: [
        { type: "image", src: "assets/images/008-1.svg", alt: "앨범 아트 (임시)" },
        { type: "image", src: "assets/images/008-2.svg", alt: "앨범 뒷면 (임시)" },
      ],
    },
    {
      id: "009", category: "PERSONAL", file: "daily_archive",
      title: "Daily Archive", year: "2024",
      tools: ["Camera", "Lightroom"],
      intent: "사진, 스크랩, 드로잉처럼 매일 기록한 것들도 아카이브가 됩니다. (임시 텍스트)",
      process: ["01 — 수집", "02 — 분류"],
      media: [{ type: "image", src: "assets/images/009-1.svg", alt: "기록 이미지 (임시)" }],
    },
    {
      id: "010", category: "AI", file: "prompt_atlas",
      title: "Prompt Atlas", year: "2026",
      tools: ["ChatGPT", "Midjourney", "Figma"],
      intent: "작업 설명을 적어 주세요. (임시 텍스트)",
      process: ["01 — 아이디어", "02 — 제작"],
      media: [
        { type: "image", src: "assets/images/010-1.svg", alt: "작품 010 (임시)" },
        { type: "image", src: "assets/images/010-2.svg", alt: "작품 010 디테일 (임시)" },
      ],
    },
    {
      id: "011", category: "MEDIA", file: "motion_title",
      title: "Motion Title", year: "2025",
      tools: ["After Effects", "Cinema 4D"],
      intent: "작업 설명을 적어 주세요. (임시 텍스트)",
      process: ["01 — 스타일 프레임", "02 — 애니메이션"],
      media: [
        { type: "image", src: "assets/images/011-1.svg", alt: "모션 스틸 1 (임시)" },
        { type: "image", src: "assets/images/011-2.svg", alt: "모션 스틸 2 (임시)" },
      ],
    },
    {
      id: "012", category: "GRAPHIC", file: "editorial_layout",
      title: "Editorial Layout", year: "2024",
      tools: ["InDesign"],
      intent: "작업 설명을 적어 주세요. (임시 텍스트)",
      process: ["01 — 그리드", "02 — 조판"],
      media: [
        { type: "image", src: "assets/images/012-1.svg", alt: "편집 디자인 1 (임시)" },
        { type: "image", src: "assets/images/012-2.svg", alt: "편집 디자인 2 (임시)" },
      ],
    },
  ],

  /* ------------------------------------------------------------------
     4) ABOUT 페이지 — 모두 임시 텍스트입니다. 내 정보로 바꿔 주세요.
     ------------------------------------------------------------------ */
  profile: {
    photo: "assets/images/profile.svg",
    photoAlt: "프로필 사진 (임시)",
    statement: "Hello — I collect, make and test visual things. This archive is where they live while I find out what kind of designer I want to become.",
    statementKo: "여기에 2~3문장의 자기소개를 적어 주세요. 어떤 것에 끌리고, 무엇을 만들고 싶은지 솔직하게 써도 좋아요.",
    data: [                              // 프로필 "데이터 파일" 표
      ["NAME", "YOUR NAME / 이름"],
      ["MAJOR", "전공을 입력하세요"],
      ["SCHOOL", "학교명을 입력하세요"],
      ["BASED IN", "SEOUL, KR"],
      ["STATUS", "STUDENT — OPEN TO OPPORTUNITIES"],
    ],
    interests: ["Entertainment Design", "Album Art", "Motion Graphics", "AI Image", "Typography", "Stage Visual", "Branding", "Editorial"],
    philosophy: "Keep it quiet until it moves.",
    philosophyKo: "나만의 디자인 철학을 한두 문장으로 적어 주세요. (임시 텍스트)",
    tools: [                             // 사용 가능한 프로그램 — 실제로 다룰 수 있는 것만 남기세요
      { group: "GRAPHIC", items: ["Photoshop", "Illustrator", "InDesign"] },
      { group: "MOTION", items: ["After Effects", "Premiere Pro"] },
      { group: "UI / 3D", items: ["Figma", "Blender"] },
      { group: "AI", items: ["Midjourney", "Stable Diffusion"] },
    ],
    activities: [                        // 프로젝트 및 활동 경험 — 실제 경험으로 바꿔 주세요
      { year: "20XX", title: "프로젝트 또는 활동명을 입력하세요", type: "수업 프로젝트", role: "역할" },
      { year: "20XX", title: "프로젝트 또는 활동명을 입력하세요", type: "동아리 / 팀 작업", role: "역할" },
      { year: "20XX", title: "프로젝트 또는 활동명을 입력하세요", type: "개인 프로젝트", role: "역할" },
    ],
  },

  /* ------------------------------------------------------------------
     5) CONTACT 페이지 — 링크를 추가하려면 한 줄 복사해서 붙여넣기!
     ------------------------------------------------------------------ */
  contacts: [
    { label: "EMAIL", value: "your.email@example.com", href: "mailto:your.email@example.com", copy: true },
    { label: "INSTAGRAM", value: "@your_handle", href: "https://instagram.com/" },
    { label: "GITHUB", value: "github.com/your-id", href: "https://github.com/" },
    // { label: "BEHANCE", value: "behance.net/your-id", href: "https://behance.net/" },
  ],
};
