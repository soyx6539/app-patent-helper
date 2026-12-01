# 어플 특허 출원 보조도구 (App Patent Helper)

앱(소프트웨어) 아이디어를 **특허 출원 서류**로 정리해 주는 웹 애플리케이션입니다.
아이디어 입력 → 선행기술 검색 전략·차별점 분석 → 한국 특허청 양식의 명세서·청구항 초안 생성까지 한 화면에서 처리합니다.

- **바로 쓰기 (GitHub Pages)**: <https://soyx6539.github.io/app-patent-helper/>
- 저장소: <https://github.com/soyx6539/app-patent-helper> (공개 저장소, `gh-pages` 브랜치에서 배포 중)

> ⚠️ AI가 만든 초안은 참고 자료입니다. 출원 전 변리사 검토를 권합니다.

## 주요 기능

### STEP 1. 내 앱 아이디어 입력
- 발명의 명칭(가칭), 해결하려는 기존 문제(배경), 핵심 기능
- 단계별 동작 흐름(입력 → 처리 → 출력)을 단계별로 추가·수정
- 기술적 차별 포인트, 대상 사용자·실시 환경 메모
- 입력 즉시 브라우저 localStorage 에 자동 저장

### STEP 2. 선행기술 검색 & 차별점 분석
- **검색 전략 자동 생성**: 국문/영문 핵심 키워드, 추천 IPC 분류, KIPRIS 맞춤 검색식
- **KIPRIS 바로가기**: 검색식을 클립보드에 복사하고 KIPRIS 검색 화면을 엽니다.
  (KIPRIS는 검색어를 POST로 처리해 주소에 실을 수 없어, 붙여넣기 방식으로 안내합니다.)
- **Google Patents** 검색 링크(영문 키워드 OR 조합)
- KIPRIS에서 찾은 유사 특허(문헌번호/명칭/요약/청구항)를 여러 건 붙여넣기
- **차별점 분석**: 구성요소 대비표(동일·유사·차별), 공통점, 차별점, 진보성·거절 위험(높음/중간/낮음), 보완 제안, 종합 의견

### STEP 3. 특허 명세서 & 청구항 초안
한국 특허청 전자출원 명세서 항목 순서로 초안을 생성합니다.

1. 【발명의 명칭】 2. 【기술분야】 3. 【배경기술】 4. 【해결하려는 과제】 5. 【과제의 해결 수단】
6. 【발명의 효과】 7. 【도면의 간단한 설명】(도 2 순서도 S100~ 단계 포함) 8. 【발명을 실시하기 위한 구체적인 내용】
9. 【청구항】(독립항 제1항 + 종속항 3~5항) 10. 【요약서】

- 미리보기 / 편집 / Markdown 소스 보기
- **복사**, **`.md` 다운로드**, **`.doc`(MS Word·한컴오피스 호환) 다운로드**, 인쇄
- 다른 곳(ChatGPT·Claude)에서 만든 초안을 붙여넣어 저장 가능

### AI 연결 (선택)
- OpenAI API 키를 앱 화면의 **[API 설정]** 에서 직접 입력
- 모델 선택: `gpt-4o-mini`, `gpt-4o`, `gpt-4.1-mini`, `gpt-4.1`
- 키 입력 / 삭제 / 연결 테스트
- **API 키가 없어도 사용 가능**: 모든 AI 단계에 "복사용 프롬프트"가 있어 ChatGPT·Claude에 붙여넣어 쓸 수 있습니다.
- 예시 데이터(AI 주식 투자 진단 앱)에는 검색 전략·차별점 분석·명세서 초안이 미리 채워져 있어, 키 없이도 전체 화면을 확인할 수 있습니다.

## 개인정보·보안

- OpenAI API 키는 **이 브라우저의 localStorage 에만** 저장되며, 앱 서버로 전송되지 않습니다.
- AI 기능을 사용할 때 브라우저가 `https://api.openai.com/v1/chat/completions` 로 **직접** 요청합니다.
- 프로젝트 데이터도 브라우저에만 저장됩니다. 브라우저 데이터를 지우면 함께 삭제되므로, 완성된 명세서는 파일로 내려받아 보관하세요.
- 저장소·코드·`.env` 에는 어떤 비밀값도 포함되어 있지 않습니다.

## 기술 스택

- Vite 5 + React 18 + TypeScript + Tailwind CSS 3
- 상태/저장: React hooks + localStorage (서버 없음, 정적 사이트)
- 아이콘: 인라인 SVG (외부 아이콘 폰트 미사용)
- Markdown 렌더러: 자체 구현(HTML 이스케이프 처리)

## 개발

```bash
npm install
npm run dev        # 개발 서버 (http://localhost:5173)
npm run typecheck  # tsc --noEmit
npm run build      # 타입 검사 + 프로덕션 빌드 (dist/)
npm run preview    # 빌드 결과 미리보기 (http://localhost:4173)
```

### 검증 스크립트 (Playwright)

```bash
node scripts/verify.mjs
```

로컬 Chromium 으로 데스크톱/모바일 렌더링, 콘솔 오류 0건, 예시 불러오기, 단계 이동, 내보내기(.md/.doc),
localStorage 저장·복원, API 키 저장·삭제 등을 자동 확인하고 `work/shots/patent/` 에 스크린샷을 저장합니다.
(실행 환경에 Chromium 경로·LD_LIBRARY_PATH 설정이 필요합니다.)

## 배포

### GitHub Pages
이 저장소에는 `/app-patent-helper/` 기준으로 빌드한 정적 파일이 **`gh-pages` 브랜치**에 들어 있습니다.
저장소 Settings → Pages → Source: *Deploy from a branch* → Branch: `gh-pages` / `(root)` 로 지정하면
<https://soyx6539.github.io/app-patent-helper/> 에서 열립니다. (현재 이 설정으로 배포 중)

```bash
VITE_BASE_PATH=/app-patent-helper/ npm run build -- --outDir dist-pages
```

### Netlify Drop
`npm run build` 결과물(`dist/`) 폴더를 <https://app.netlify.com/drop> 에 끌어다 놓으면 바로 배포됩니다.
저장소 밖에서 바로 쓰려면 `downloads/특허출원보조도구-정적사이트.zip`(상대경로 빌드, 어느 경로에 올려도 동작)을 사용하세요.

## 폴더 구조

```
src/
  App.tsx                  # 레이아웃, 단계 이동, 프로젝트 관리
  components/
    Step1.tsx              # 아이디어 입력
    Step2.tsx              # 선행기술 검색·차별점 분석
    Step3.tsx              # 명세서 초안·내보내기
    ApiSettings.tsx        # OpenAI 키·모델 설정
    ui.tsx, icons.tsx      # 공통 UI·아이콘
    AutoTextarea.tsx       # 내용에 맞춰 늘어나는 입력창
  lib/
    api.ts                 # OpenAI 호출(브라우저 직접), 연결 테스트
    prompts.ts             # 검색·분석·명세서 프롬프트, 로컬 검색식 생성
    analysis.ts            # 분석 결과 정규화·스타일
    markdown.ts            # Markdown → HTML, Word(.doc) 변환
    kipris.ts              # KIPRIS·Google Patents 링크
    storage.ts             # localStorage 저장·복원
    export.ts              # 파일 다운로드·클립보드·파일명
  data/
    example.ts, exampleSpec.ts   # 예시 프로젝트
  types.ts
```
