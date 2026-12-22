# 요가를 좋아하는 해보소입니다.

## 배포 URL

[SUNBOSO 요가 홈페이지 바로가기](https://kilju0809-art.github.io/haeboso-yoga/)

요가를 좋아하는 해보소(SUNBOSO)를 소개하는 반응형 웹페이지입니다. 제공된 파스텔 요가 일러스트와 함께 일상 속 요가 이야기를 담았습니다. 순수 HTML, CSS, JavaScript로 만들었으며 실행에 외부 라이브러리가 필요하지 않습니다.

## 실행

`index.html`을 브라우저로 열거나 VS Code에서 폴더를 열고 Live Server로 실행합니다. Python이 설치되어 있다면 프로젝트 폴더에서 `python -m http.server 8000`을 실행한 뒤 `http://localhost:8000`에 접속할 수도 있습니다.

## 구성

```text
haeboso-yoga/
├── index.html
├── css/style.css
├── js/main.js
├── images/              # 요가 일러스트와 식물 일러스트
├── screenshots/         # 브라우저 화면
└── tests/browser_check.py
```

소개, 요가 연습, 프로젝트, 문의 섹션과 반응형 메뉴를 제공합니다. CSS는 모바일 우선으로 작성했고 768px과 1024px에서 레이아웃을 조정합니다. 테마는 시스템 설정을 먼저 확인하며 사용자가 전환한 값은 로컬스토리지에 저장됩니다.

## 화면과 코드 설계

### 시맨틱 HTML과 파일 역할

- `header`는 사이트 이름과 공통 메뉴를 묶고, `nav`는 섹션으로 이동하는 링크를 구분합니다.
- `main`은 페이지의 핵심 내용을 감싸고, `section`은 소개·연습·프로젝트·문의처럼 제목이 있는 주제를 나눕니다.
- `article`은 독립적으로 읽을 수 있는 연습 카드와 저장소 카드를 표현합니다. `footer`는 저작권과 보조 링크를 모읍니다.
- `index.html`은 문서 구조와 폼의 레이블을, `css/style.css`는 배치와 색상 및 반응형 스타일을, `js/main.js`는 이벤트·상태·API 요청을 담당합니다.

### 화면 크기와 레이아웃

| 화면 | 배치와 선택 이유 |
| --- | --- |
| 768px 미만 | 한 열 중심의 기본 배치와 접히는 메뉴를 사용합니다. 작은 화면에서 가로 스크롤을 줄이고 기본 콘텐츠를 먼저 표시합니다. |
| 768px 이상 | 메뉴 링크를 펼치고 소개·문의 영역과 연습 카드를 여러 열로 배치합니다. 넓어진 공간을 활용합니다. |
| 1024px 이상 | 콘텐츠 폭과 간격을 늘리고 소개 영역의 열 비율을 조정해 긴 화면에서도 읽기 쉽게 유지합니다. |

메뉴와 버튼처럼 한 방향으로 정렬하는 영역에는 Flexbox를 사용합니다. 소개·카드·문의처럼 행과 열을 함께 맞추는 영역에는 Grid를 사용합니다. 모바일 기본 규칙에 필요한 확장만 추가해 스타일 중복을 줄이고, 외부 프레임워크 없이 초기 화면을 구성합니다. 실제 속도 향상 수치는 별도 측정하지 않았습니다.

`--paper`, `--surface`, `--ink`는 배경·카드·본문 색에, `--line`은 경계선에 사용합니다. `--space`는 섹션 여백, `--serif`와 `--sans`는 제목과 본문 글꼴에 적용합니다. 다크 모드는 `[data-theme='dark']`에서 같은 변수를 재정의합니다.

### 이벤트와 상태

초기 테마는 저장된 사용자 선택을 우선 사용합니다. 저장값이 없거나 유효하지 않으면 시스템의 `prefers-color-scheme`을 확인하고, 다크 설정이 아니면 라이트 모드를 적용합니다.

HTML에 인라인 `onclick`을 쓰지 않고 `addEventListener`로 연결해 구조와 동작을 분리합니다. 필터 버튼은 API 응답에 따라 바뀌므로 부모의 클릭 리스너 하나에서 `closest()`로 버튼을 찾아 처리합니다. 새 버튼마다 리스너를 등록할 필요가 없습니다.

`STATE`는 테마, 메뉴 열림, 스크롤 위치, 프로젝트 목록·요청 번호·선택 언어·상태, 문의 상태를 관리합니다. 이벤트가 상태를 바꾸면 렌더 함수가 DOM과 접근성 속성을 갱신합니다.

- 테마 클릭 → `STATE.theme` 변경 → `data-theme` 적용 → 로컬스토리지 저장
- 메뉴 클릭 → `STATE.menuOpen` 변경 → 메뉴 클래스와 `aria-expanded` 갱신. 링크 선택, 메뉴 바깥 클릭, 포커스 이탈, Escape, 데스크톱 전환 시 닫힙니다. Escape는 메뉴 버튼으로 포커스를 돌립니다.
- GitHub 조회 → `loading` → 응답 검증 → `success` 또는 `empty`. 실패 시 `error`와 재시도 버튼을 표시합니다. 요청 번호로 오래된 응답의 화면 덮어쓰기를 막습니다.
- 저장소 배열 → `filter()`로 포크 제외 → 언어별 필터 → `map()`으로 카드 HTML 생성. 선택 버튼은 `aria-pressed`로 표시합니다.
- 문의 제출 → 이름·필수값·이메일 검증 → 오류 필드에 포커스 또는 전송. 이름은 한글·영어와 띄어쓰기로 2~50자를 입력하며 숫자와 특수문자 입력 시 즉시 안내합니다. 다른 필드는 한 번 검증한 뒤 입력할 때 다시 검사하고, 제출할 때는 모든 필드를 검사합니다. 전송 중 중복 제출을 막고 성공·실패를 표시합니다.

## 내 정보 설정

`js/main.js`의 `CONFIG.githubUsername`에 GitHub 아이디를, `CONFIG.formspreeId`에 Formspree 폼 ID를 설정했습니다. 공개 코드에는 수신 이메일 주소를 넣지 마세요.

GitHub 아이디는 페이지에서도 입력할 수 있습니다. 성공한 아이디는 해당 브라우저에 저장됩니다. GitHub API는 공개 저장소 중 포크를 제외한 최근 항목을 최대 12개 조회합니다. 요청 중, 성공, 오류 및 빈 목록을 각각 표시합니다. 인증 없는 요청에는 GitHub의 호출 제한이 적용됩니다.

프로젝트는 언어별 버튼으로 필터링할 수 있습니다. 첫 화면 제목은 타이핑 효과로 나타나며 동작 줄이기 설정에서는 즉시 표시됩니다.

03 프로젝트 영역의 ‘이 홈페이지 코드’에서 전체 저장소와 HTML, CSS, JavaScript, 이미지, 테스트, README를 바로 열 수 있습니다. GitHub API로 불러온 각 저장소 카드에도 코드 보기 링크를 표시합니다.

문의 폼은 이름, 이메일, 메시지를 검증하고 Formspree에 전달합니다. 폼 ID가 설정되기 전에는 전송을 중단하고 안내합니다. [Formspree](https://formspree.io/)에 로그인해 새 폼을 만들고 수신 이메일을 설정·확인하세요. Integration에서 `https://formspree.io/f/` 뒤의 ID를 복사해 `CONFIG.formspreeId`에 입력합니다. 로컬에서는 Live Server 또는 HTTP 서버로 실행하세요. [Formspree 설정 안내](https://help.formspree.io/articles/building-your-form/building-an-html-form/)를 참고하세요.

## 동작 흐름

- 테마 버튼 클릭 → 테마 상태 변경 → CSS 변수 적용 및 설정 저장
- GitHub 조회 → 로딩 상태 → API 응답에 따라 카드, 오류 또는 빈 목록 표시
- 폼 입력 및 제출 → 필드 검증 → Formspree 요청 → 성공 또는 오류 안내
- 언어 버튼 클릭 → 선택 언어 변경 → 프로젝트 목록 필터링
- 스크롤 60px 이상에서 헤더 스타일 변경, 300px 이상에서 맨 위 버튼 표시
- 요소가 20% 이상 보이면 등장 애니메이션 실행. 동작 줄이기 설정도 지원합니다.

## 화면

![데스크톱 첫 화면](screenshots/hero-preview.png)

[데스크톱 전체](screenshots/desktop.png) · [모바일](screenshots/mobile.png) · [다크 모드](screenshots/dark.png)

## 점검

Chrome과 Python Playwright가 설치된 환경에서 `python tests/browser_check.py`를 실행합니다. Chrome 경로가 다르면 `CHROME_PATH` 환경변수를 지정하세요. 점검은 테마 유지, 모바일 메뉴, 폼 검증 및 모의 GitHub 응답을 확인하고 스크린샷을 갱신합니다.

## GitHub Pages 배포

- 저장소 URL: [haeboso-yoga](https://github.com/kilju0809-art/haeboso-yoga)
- 배포 URL: [SUNBOSO 요가 홈페이지 바로가기](https://kilju0809-art.github.io/haeboso-yoga/)

GitHub Pages에서 `main` 브랜치의 루트 폴더를 공개 배포했습니다.
