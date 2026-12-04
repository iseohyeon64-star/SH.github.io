# CREATIVE ARCHIVE — 개인 포트폴리오 웹사이트

Digital Archive × Interactive Minimalism 콘셉트의 정적 웹사이트입니다.
HTML / CSS / JavaScript만 사용했고, 외부 라이브러리·백엔드·빌드 과정이 없어 GitHub Pages에 그대로 올리면 작동합니다.

```
portfolio/
├─ index.html      ← 화면의 뼈대 (거의 수정할 일 없음)
├─ style.css       ← 디자인 (맨 위 변수로 색상/폰트/속도 변경)
├─ script.js       ← 동작 (캐러셀, 전환 애니메이션 등)
├─ projects.js     ← ★ 내용 (이름, 작품, 프로필, 연락처) — 주로 이 파일만 수정
├─ README.md
└─ assets/
   ├─ images/      ← 작품 이미지, 프로필 사진
   ├─ videos/      ← 작품 영상 (mp4)
   └─ fonts/       ← 직접 쓸 폰트 파일 (선택)
```

---

## 1. 내 정보로 바꾸기 (projects.js)

| 바꾸고 싶은 것 | projects.js 위치 |
|---|---|
| 큰 이름, 로고 이니셜, 소개 문구 | `owner` |
| 카테고리 버튼 | `categories` |
| 작품 목록 | `projects` |
| ABOUT 페이지 | `profile` |
| CONTACT 링크 | `contacts` |

- 글자는 항상 `"따옴표"` 안에, 항목 사이에는 `,`(쉼표)를 넣어요.
- 저장 후 브라우저를 새로고침하면 바로 반영됩니다.
- 화면이 하얗게 나오면 대부분 쉼표나 따옴표가 빠진 경우예요. 브라우저에서 `F12` → Console 탭에 빨간 오류 줄 번호가 표시됩니다.
- 브라우저 탭에 표시되는 제목은 `index.html`의 `<title>` 줄에서 바꿔 주세요.

## 2. 이미지 · 영상 교체 방법

1. 이미지를 `assets/images/` 폴더에 넣어요. (예: `assets/images/poster-01.jpg`)
2. `projects.js`에서 해당 작품의 `media`를 수정해요.

```js
media: [
  { type: "image", src: "assets/images/poster-01.jpg", alt: "포스터 정면" },
  { type: "image", src: "assets/images/poster-02.jpg", alt: "포스터 디테일" },
  { type: "video", src: "assets/videos/teaser.mp4", poster: "assets/images/teaser-cover.jpg", alt: "티저 영상" },
],
thumb: "assets/images/poster-01-thumb.jpg",   // 선택: 캐러셀용 작은 이미지
```

3. 새 작품을 추가하려면 `{ id: "013", ... },` 블록 하나를 통째로 복사해서 붙여넣고 내용을 바꾸면 됩니다.
4. 임시 이미지(`001-1.svg` 등)는 다 교체한 뒤 지워도 됩니다.

**이미지 최적화 팁**
- 상세 이미지: 가로 1600~2000px, JPG 또는 WebP, 장당 500KB 이하 권장
- 썸네일(`thumb`): 가로 600px 정도 (가로:세로 4:3으로 잘려 보여요)
- 영상: mp4(H.264), 10MB 이하 권장. 대표 이미지(`poster`)도 함께 넣어 주세요.
- 무료 압축 도구: [Squoosh](https://squoosh.app)
- 썸네일과 갤러리 이미지는 화면에 가까워질 때 불러오도록(Lazy Loading) 이미 설정되어 있어요.

**⚠️ 경로 주의 (GitHub Pages에서 이미지가 안 보일 때)**
- 경로 앞에 `/`를 붙이지 마세요. `"assets/images/a.jpg"` ⭕ / `"/assets/images/a.jpg"` ❌
- GitHub Pages는 **대소문자를 구분**해요. `Poster.JPG` 와 `poster.jpg` 는 다른 파일입니다.
- 파일명은 영문 소문자, 숫자, `-`, `_` 만 쓰는 것을 추천해요. (한글·공백 ❌)

## 3. 디자인 바꾸기 (style.css 맨 위)

```css
--accent: #2340E8;        /* 포인트 컬러 — 이 값 하나로 전체 변경 */
--bg: #F2F0E9;            /* 배경색 */
--carousel-speed: 26;     /* 캐러셀 자동 이동 속도 (0이면 정지) */
--t-page: .7s;            /* 페이지 전환 속도 */
--flip-dur: 820;          /* 작품 확대 전환 시간 (ms) */
```

폰트는 `index.html`의 Google Fonts 링크와 `--f-display`, `--f-mono` 변수를 바꾸면 됩니다.
직접 받은 폰트 파일을 쓰려면 `assets/fonts/`에 넣고 `style.css`에 `@font-face`를 추가하세요.

새 카테고리 추가: `projects.js` → `categories`에 `{ id: "3D" },` 한 줄 추가 → 작품의 `category: "3D"`.

## 4. 내 컴퓨터에서 미리보기

`index.html`을 더블클릭해도 대부분 작동하지만, 영상·폰트까지 정확히 보려면 간단한 로컬 서버를 추천해요.
- VS Code를 쓴다면: 확장 프로그램 **Live Server** 설치 → `index.html` 우클릭 → *Open with Live Server*

## 5. GitHub Pages로 배포하기 (코딩 없이 웹에서)

1. [github.com](https://github.com) 로그인 → 오른쪽 위 **+** → **New repository**
2. Repository name 입력 (예: `portfolio`) → **Public** 선택 → **Create repository**
3. 새 저장소 화면에서 **uploading an existing file** 링크 클릭
4. `portfolio` 폴더 **안의 내용물**(index.html, style.css, script.js, projects.js, README.md, assets 폴더)을 전부 드래그해서 올리기
   - `index.html`이 저장소 맨 위(루트)에 있어야 해요. `portfolio/index.html`처럼 폴더째 올리면 안 됩니다.
   - 폴더 드래그는 Chrome/Edge에서 잘 작동해요.
5. 아래 **Commit changes** 클릭
6. 저장소의 **Settings** → 왼쪽 **Pages**
7. *Build and deployment* → Source: **Deploy from a branch** → Branch: **main**, 폴더 **/(root)** → **Save**
8. 1~3분 뒤 페이지 위쪽에 주소가 나타나요: `https://내아이디.github.io/portfolio/`

**주소를 `https://내아이디.github.io/` 로 쓰고 싶다면** 저장소 이름을 정확히 `내아이디.github.io`로 만드세요.

**수정 후 다시 올리기**: 저장소에서 파일 클릭 → 연필 아이콘(Edit)으로 직접 수정하거나, *Add file → Upload files*로 같은 이름의 파일을 덮어쓰면 1~2분 뒤 사이트에 반영됩니다. (반영이 안 보이면 `Ctrl+Shift+R`로 강력 새로고침)

## 6. 사이트 기능 요약

- 최초 접속 인트로 (클릭 / 아무 키로 건너뛰기, 같은 탭에서는 한 번만)
- 무한 순환 캐러셀: 자동 이동, 마우스 드래그, 트랙패드/휠, 모바일 스와이프, 관성, 조작 중 자동 정지
- 드래그와 클릭 구분 (6px 이상 움직이면 드래그)
- 카테고리 필터, 작품 번호 / 전체 개수 표시
- 썸네일 → 상세 이미지로 이어지는 확대 전환(FLIP), 텍스트 순차 등장
- 상세 화면 내부 갤러리 (버튼, ← → 키, 스와이프), 이전/다음 작품 이동
- ESC / CLOSE로 닫기, 브라우저 뒤로 가기 지원 (`#about`, `#contact`, `#work-003`)
- 키보드 탐색, 포커스 표시, 스크린리더 라벨, `prefers-reduced-motion` 지원
- 긴 이름도 화면 밖으로 넘치지 않도록 대형 글자 자동 맞춤
