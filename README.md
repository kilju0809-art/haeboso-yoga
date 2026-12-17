# 요가를 좋아하는 해보소입니다.

요가를 좋아하는 해보소를 소개하는 반응형 웹페이지입니다. 제공된 파스텔 요가 일러스트와 함께 일상 속 요가 이야기를 담았습니다. 순수 HTML, CSS, JavaScript로 만들었으며 실행에 외부 라이브러리가 필요하지 않습니다.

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

## 내 정보 설정

`js/main.js`의 `CONFIG.githubUsername`에 GitHub 아이디를 설정했습니다. 문의 전송을 활성화하려면 FormSubmit에서 이메일을 인증하고 제공받은 임의 문자열을 `CONFIG.formSubmitId`에 입력하세요. 공개 코드에는 이메일 주소를 넣지 마세요.

GitHub 아이디는 페이지에서도 입력할 수 있습니다. 성공한 아이디는 해당 브라우저에 저장됩니다. GitHub API는 공개 저장소 중 포크를 제외한 최근 항목을 최대 12개 조회합니다. 요청 중, 성공, 오류 및 빈 목록을 각각 표시합니다. 인증 없는 요청에는 GitHub의 호출 제한이 적용됩니다.

프로젝트는 언어별 버튼으로 필터링할 수 있습니다. 첫 화면 제목은 타이핑 효과로 나타나며 동작 줄이기 설정에서는 즉시 표시됩니다.

문의 폼은 이름, 이메일, 메시지를 검증하고 FormSubmit AJAX로 전달합니다. 인증된 ID가 설정되기 전에는 전송을 중단하고 안내합니다. 로컬에서는 파일을 직접 여는 대신 Live Server 또는 HTTP 서버로 실행하세요. 자세한 내용은 [FormSubmit 안내](https://formsubmit.co/documentation)를 참고하세요.

## 동작 흐름

- 테마 버튼 클릭 → 테마 상태 변경 → CSS 변수 적용 및 설정 저장
- GitHub 조회 → 로딩 상태 → API 응답에 따라 카드, 오류 또는 빈 목록 표시
- 폼 입력 및 제출 → 필드 검증 → FormSubmit 요청 → 성공 또는 오류 안내
- 언어 버튼 클릭 → 선택 언어 변경 → 프로젝트 목록 필터링
- 스크롤 60px 이상에서 헤더 스타일 변경, 300px 이상에서 맨 위 버튼 표시
- 요소가 20% 이상 보이면 등장 애니메이션 실행. 동작 줄이기 설정도 지원합니다.

## 화면

![데스크톱 첫 화면](screenshots/hero-preview.png)

[데스크톱 전체](screenshots/desktop.png) · [모바일](screenshots/mobile.png) · [다크 모드](screenshots/dark.png)

## 점검

Chrome과 Python Playwright가 설치된 환경에서 `python tests/browser_check.py`를 실행합니다. Chrome 경로가 다르면 `CHROME_PATH` 환경변수를 지정하세요. 점검은 테마 유지, 모바일 메뉴, 폼 검증 및 모의 GitHub 응답을 확인하고 스크린샷을 갱신합니다.

## GitHub Pages 배포

이 폴더의 내용을 GitHub 저장소에 올린 후 저장소의 **Settings → Pages**에서 배포 브랜치와 폴더를 선택하세요. 배포가 끝나면 GitHub가 표시하는 주소를 아래 항목에 기록하세요.

- 저장소 URL: https://github.com/kilju0809-art/haeboso-yoga
- 배포 URL: 설정 전

현재 공개 배포는 진행하지 않았습니다.
