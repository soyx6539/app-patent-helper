import type { Analysis, Project, SearchStrategy } from '../types'
import { uid } from './storage'

export const SYSTEM_SEARCH = `당신은 한국 특허청(KIPO) 출원 실무와 특허정보검색서비스(KIPRIS) 검색식 작성에 능숙한 특허 검색 전문가입니다.
앱(소프트웨어) 발명을 기준으로 선행기술을 찾기 위한 검색 전략을 설계합니다.
반드시 요청된 JSON 형식만 출력하고, 설명이나 코드블록 표시 없이 JSON 객체 하나만 반환합니다.`

export const SYSTEM_ANALYST = `당신은 한국 특허청 심사 기준(특허법 제29조 진보성, 제42조 제4항 명세서 기재요건)에 정통한 특허 분석가입니다.
사용자가 찾아온 선행기술 문헌과 자신의 앱 아이디어를 구성요소 단위로 대비하여, 공통점·차별점·거절 위험·보완 방향을 냉정하게 분석합니다.
과장하지 않고, 문헌에 없는 내용을 지어내지 않습니다.
반드시 요청된 JSON 형식만 출력하고, 설명이나 코드블록 표시 없이 JSON 객체 하나만 반환합니다.`

export const SYSTEM_DRAFTER = `당신은 한국 특허청(KIPO) 제출용 특허 명세서를 10년 이상 작성해 온 특허 명세서 실무 전문가입니다.
앱·소프트웨어 발명의 명세서와 청구항을 한국 특허청 양식에 맞추어 작성합니다.
문체는 명세서체("~한다", "~이다")를 사용하고, 청구항은 독립항 1개와 종속항 3~5개로 구성합니다.
확인되지 않은 선행기술 문헌번호나 사실을 지어내지 않으며, 특허 등록을 보장하는 표현을 쓰지 않습니다.`

/** 프로젝트 입력 내용을 프롬프트용 텍스트로 정리합니다. */
export function projectToText(p: Project): string {
  const flow = p.flow
    .map((s, i) => {
      const parts: string[] = []
      if (s.input.trim()) parts.push(`입력: ${s.input.trim()}`)
      if (s.process.trim()) parts.push(`처리: ${s.process.trim()}`)
      if (s.output.trim()) parts.push(`출력: ${s.output.trim()}`)
      return parts.length ? `${i + 1}단계) ${parts.join(' / ')}` : ''
    })
    .filter(Boolean)
    .join('\n')

  return [
    `[발명의 명칭(가칭)] ${p.title.trim() || '(미입력)'}`,
    `[해결하려는 기존 문제(배경)]\n${p.problem.trim() || '(미입력)'}`,
    `[핵심 기능]\n${p.features.trim() || '(미입력)'}`,
    `[단계별 동작 흐름(입력→처리→출력)]\n${flow || '(미입력)'}`,
    `[기술적 차별 포인트]\n${p.differentiators.trim() || '(미입력)'}`,
    p.extra.trim() ? `[추가 메모(대상 사용자·실시 환경 등)]\n${p.extra.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function priorArtToText(p: Project): string {
  if (p.priorArts.length === 0) return '(아직 입력된 선행기술 문헌이 없습니다.)'
  return p.priorArts
    .map((a, i) => {
      const lines = [`--- 문헌 ${i + 1} ---`]
      if (a.number.trim()) lines.push(`문헌번호/출원번호: ${a.number.trim()}`)
      if (a.title.trim()) lines.push(`문헌명: ${a.title.trim()}`)
      if (a.summary.trim()) lines.push(`요약:\n${a.summary.trim()}`)
      if (a.claims.trim()) lines.push(`청구항:\n${a.claims.trim()}`)
      return lines.join('\n')
    })
    .join('\n\n')
}

export function analysisToText(a: Analysis): string {
  const table = a.comparison
    .map((r) => `- ${r.component}: 내 앱(${r.mine}) / 선행기술(${r.prior}) → ${r.verdict}`)
    .join('\n')
  return [
    `[구성요소 대비]\n${table}`,
    a.common.length ? `[공통점]\n${a.common.map((c) => `- ${c}`).join('\n')}` : '',
    a.differences.length ? `[차별점]\n${a.differences.map((c) => `- ${c}`).join('\n')}` : '',
    a.risks.length
      ? `[진보성·거절 위험]\n${a.risks.map((r) => `- (${r.level}) ${r.topic}: ${r.detail}`).join('\n')}`
      : '',
    a.suggestions.length ? `[보완 제안]\n${a.suggestions.map((c) => `- ${c}`).join('\n')}` : '',
    a.conclusion ? `[종합 의견]\n${a.conclusion}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function buildStrategyUser(p: Project): string {
  return `${projectToText(p)}

위 앱 발명을 선행기술 검색에 쓰기 위한 검색 전략을 만들어 주세요.
KIPRIS(특허정보검색서비스)에서 실제로 입력할 수 있는 한국어 검색식과, 영문 검색용 키워드를 함께 제시합니다.

조건:
1. keywordsKo: 한국어 핵심 키워드 5~9개. 명사구 형태, 유사어·상위어·하위어를 포함. 앱/소프트웨어를 가리키는 표현(앱, 애플리케이션, 프로그램)도 1개 포함.
2. keywordsEn: 영문 키워드 5~9개. Google Patents/Espacenet 에서 쓸 수 있는 표현.
3. ipc: 실제 존재하는 IPC(또는 CPC) 분류 2~5개. code 는 "G06Q 40/06" 형식, title 은 한국어 명칭, reason 은 이 발명과 연결되는 이유 한 문장.
4. kiprisQuery: KIPRIS 검색창에 그대로 붙여넣을 수 있는 불리언 검색식. 괄호와 AND/OR/NOT 만 사용하고 필드 코드(TI= 등)는 쓰지 않습니다. 2~3줄 이내, 너무 좁히지 말 것.
5. note: 검색할 때의 팁 2~3문장 (예: 청구항 중심으로 볼 것, 분류와 키워드를 조합할 것, 최근 10년 우선 등).

출력 JSON 스키마:
{
  "keywordsKo": ["...", "..."],
  "keywordsEn": ["...", "..."],
  "ipc": [{ "code": "G06Q 40/06", "title": "…", "reason": "…" }],
  "kiprisQuery": "(…) AND (…)",
  "note": "…"
}`
}

export function buildAnalysisUser(p: Project): string {
  return `[내 앱 발명]
${projectToText(p)}

[사용자가 KIPRIS 등에서 찾아 붙여넣은 선행기술 문헌]
${priorArtToText(p)}

위 선행기술과 내 앱 발명을 구성요소 단위로 대비해 주세요.

조건:
1. comparison: 구성요소 4~8개. 각 행은 {구성요소, 내 앱의 구성, 선행기술의 구성, 판정}. 판정은 반드시 "동일" | "유사" | "차별" 중 하나.
2. common: 공통점 2~5개 (문장으로).
3. differences: 차별점(내 앱이 선행기술과 실제로 다른 지점) 2~5개. 단순한 표현 차이가 아니라 구성·동작·데이터 처리의 차이로 설명.
4. risks: 진보성·기재불비·거절 위험 2~4개. level 은 "높음" | "중간" | "낮음". 어떤 심사 논거에서 문제가 되는지 구체적으로.
5. suggestions: 보완 제안 3~5개. 청구항에 어떤 기술적 특징을 더 넣거나 명세서에 어떤 실시예를 보강하면 좋은지 실행 가능하게.
6. conclusion: 종합 의견 2~4문장 (등록 가능성을 단정하지 말고, 어떤 점이 관건인지).
문헌에 적혀 있지 않은 내용은 추정임을 밝히고, 문헌번호를 새로 만들어 내지 마세요.

출력 JSON 스키마:
{
  "comparison": [{ "component": "…", "mine": "…", "prior": "…", "verdict": "차별" }],
  "common": ["…"],
  "differences": ["…"],
  "risks": [{ "topic": "…", "detail": "…", "level": "중간" }],
  "suggestions": ["…"],
  "conclusion": "…"
}`
}

export function buildSpecUser(p: Project): string {
  const strategy = p.strategy
    ? `[검색 키워드] ${p.strategy.keywordsKo.join(', ')}\n[참고 IPC] ${p.strategy.ipc
        .map((i) => `${i.code}(${i.title})`)
        .join(', ')}`
    : ''
  const analysis = p.analysis ? `[선행기술 대비 분석 요약]\n${analysisToText(p.analysis)}` : ''

  return `아래 앱 발명에 대한 한국 특허청 제출용 명세서 초안을 작성해 주세요.

${projectToText(p)}

${strategy}

${analysis}

[작성 지침]
- 한국 특허청 전자출원 명세서 양식의 항목 순서를 그대로 따릅니다.
- 각 항목 제목은 【발명의 명칭】, 【기술분야】, 【배경기술】, 【해결하려는 과제】, 【과제의 해결 수단】, 【발명의 효과】, 【도면의 간단한 설명】, 【발명을 실시하기 위한 구체적인 내용】, 【청구항】, 【요약서】 형식으로 씁니다.
- 【발명의 명칭】은 40자 이내의 명사형으로 다듬어 제시합니다.
- 【배경기술】은 기존 기술의 문제를 2~4문단으로 서술하고, 특정 문헌번호는 확인된 것이 없으므로 임의로 쓰지 않습니다.
- 【해결하려는 과제】는 배경기술의 문제와 1:1로 대응되게 정리합니다.
- 【과제의 해결 수단】은 입력→처리→출력 흐름의 각 단계를 구성요소로 나누어 "~하는 단계; 및 ~하는 단계를 포함하는 것을 특징으로 한다" 형태로 서술합니다.
- 【도면의 간단한 설명】은 도 1(전체 구성도), 도 2(동작 순서도), 도 3(화면 예시 또는 데이터 구조)을 포함하고, 도 2의 순서도는 S100, S110 … 단계 번호를 붙인 텍스트로 함께 적습니다.
- 【발명을 실시하기 위한 구체적인 내용】은 (1) 시스템 구성과 각 모듈의 역할, (2) 데이터 수집·정규화 방법, (3) 점수/판단 로직의 구체적 예시(가중치, 임계값, 예시 수치), (4) 사용자 화면과 알림 흐름, (5) 실시예 1~2개, (6) 변형례(모바일·서버·온디바이스 등)로 구성합니다. 이 발명이 앱이라는 점을 반영해 실제 구현 가능한 수준으로 씁니다.
- 【청구항】은 제1항 독립항 1개 + 종속항 3~5개. 제1항은 "…을 포함하는 것을 특징으로 하는 ○○ 방법" 또는 "…을 포함하는 ○○ 시스템" 형태로 전제부 + 특징부 구조를 지키고, 종속항은 "제1항에 있어서, …" 형식으로 인용 관계를 명확히 합니다. 방법 청구항과 시스템 청구항을 함께 두어도 좋습니다.
- 【요약서】는 300자 이내로, 해결 과제·해결 수단·효과를 한 문단으로 압축합니다.
- 과장된 표현("세계 최초", "완벽한", "등록 보장")은 쓰지 않습니다.
- 출력은 Markdown 으로, 위 항목 제목을 그대로 사용합니다. 인사말이나 설명 문장 없이 명세서 본문만 출력합니다.`
}

/** STEP 2 용: API 키 없이 ChatGPT/Claude 에 붙여넣을 완성 프롬프트 */
export function buildSearchCopyPrompt(p: Project): string {
  return `아래는 내가 만들려는 앱(소프트웨어) 발명입니다. 한국 특허 출원을 준비 중이고, 선행기술(유사 특허)을 찾아 차별점을 정리하려고 합니다.

${projectToText(p)}

다음을 순서대로 정리해 주세요.

1) KIPRIS(특허정보검색서비스)에서 쓸 한국어 핵심 검색 키워드 5~9개 (유사어 포함)
2) 영문 검색 키워드 5~9개 (Google Patents 용)
3) 추천 IPC/CPC 분류 2~5개 (코드 + 한국어 명칭 + 추천 이유)
4) KIPRIS 검색창에 그대로 붙여넣을 불리언 검색식 (괄호와 AND/OR 사용, 필드 코드 없이 2~3줄)
5) 검색 시 유의할 점 2~3문장

그리고 내가 찾은 유사 특허 문헌(문헌명·요약·청구항)을 아래에 붙여넣을 테니, 이어서
6) 구성요소 대비표 (구성요소 / 내 앱 / 선행기술 / 판정: 동일·유사·차별)
7) 공통점과 차별점
8) 진보성·거절 위험 포인트 (위험도 높음·중간·낮음)
9) 청구항·명세서 보완 제안
을 정리해 주세요. 문헌에 없는 내용은 추정이라고 밝혀 주세요.

[유사 특허 문헌]
(여기에 KIPRIS에서 찾은 문헌의 명칭·요약·청구항을 붙여넣으세요. 없으면 "없음"이라고 적고 1)~5)만 답해 주세요.)`
}

/** STEP 3 용: API 키 없이 ChatGPT/Claude 에 붙여넣을 완성 프롬프트 */
export function buildSpecCopyPrompt(p: Project): string {
  const actions = `- 명세서 항목: 【발명의 명칭】, 【기술분야】, 【배경기술】, 【해결하려는 과제】, 【과제의 해결 수단】, 【발명의 효과】, 【도면의 간단한 설명】, 【발명을 실시하기 위한 구체적인 내용】, 【청구항】, 【요약서】
- 문체: 명세서체("~한다"), 과장·보장 표현 금지, 확인되지 않은 문헌번호 임의 기재 금지
- 청구항: 제1항 독립항 1개 + 종속항 3~5개("제1항에 있어서, …" 형식)
- 도면 설명: 도 1 전체 구성도, 도 2 동작 순서도(S100, S110 … 단계 번호 포함), 도 3 화면·데이터 예시
- 구체적 내용: 시스템 구성, 데이터 수집·정규화, 점수·판단 로직(가중치·임계값 예시), 화면·알림 흐름, 실시예 1~2개, 변형례
- 요약서: 300자 이내`

  const analysis = p.analysis ? `\n[이미 정리한 선행기술 대비 분석]\n${analysisToText(p.analysis)}\n` : ''

  return `너는 한국 특허청(KIPO) 제출용 명세서를 전문으로 작성하는 특허 명세서 실무자야. 아래 내 앱 발명으로 한국 특허청 전자출원용 명세서 초안을 작성해 줘.

${projectToText(p)}
${analysis}
[작성 조건]
${actions}

인사말 없이 명세서 본문만 Markdown 으로 출력해 줘.`
}

/* ------------------------------------------------------------------ */
/* API 키가 없을 때 쓰는 기본 검색 전략 (로컬 생성)                     */
/* ------------------------------------------------------------------ */

const STOPWORDS = new Set([
  '그리고',
  '또는',
  '위한',
  '통한',
  '통해',
  '하는',
  '되는',
  '있는',
  '없는',
  '것을',
  '것은',
  '수',
  '등',
  '및',
  '때',
  '경우',
  '사용',
  '사용자',
  '제공',
  '기반',
  '관련',
  '대한',
  '이러한',
  '그',
  '이',
  '저',
  '더',
  '매우',
  '통상',
])

/** 자주 쓰는 기술 용어의 영문 대응 사전 */
const EN_DICT: Record<string, string> = {
  앱: 'application',
  어플: 'application',
  애플리케이션: 'application',
  프로그램: 'program',
  소프트웨어: 'software',
  인공지능: 'artificial intelligence',
  에이아이: 'AI',
  머신러닝: 'machine learning',
  딥러닝: 'deep learning',
  데이터: 'data',
  빅데이터: 'big data',
  서버: 'server',
  클라우드: 'cloud',
  모바일: 'mobile',
  스마트폰: 'smartphone',
  화면: 'screen',
  인터페이스: 'interface',
  알림: 'notification',
  푸시: 'push notification',
  주식: 'stock',
  증권: 'securities',
  투자: 'investment',
  매매: 'trading',
  거래: 'transaction',
  진단: 'diagnosis',
  평가: 'evaluation',
  점수: 'score',
  지표: 'indicator',
  시세: 'market price',
  차트: 'chart',
  배당: 'dividend',
  포트폴리오: 'portfolio',
  금융: 'finance',
  결제: 'payment',
  계좌: 'account',
  은행: 'bank',
  보험: 'insurance',
  세금: 'tax',
  일정: 'schedule',
  관리: 'management',
  자동: 'automatic',
  자동화: 'automation',
  모니터링: 'monitoring',
  분석: 'analysis',
  예측: 'prediction',
  추천: 'recommendation',
  검색: 'search',
  매칭: 'matching',
  이미지: 'image',
  영상: 'video',
  음성: 'voice',
  사진: 'photo',
  카메라: 'camera',
  위치: 'location',
  지도: 'map',
  경로: 'route',
  배송: 'delivery',
  물류: 'logistics',
  재고: 'inventory',
  주문: 'order',
  생산: 'production',
  제조: 'manufacturing',
  공정: 'process',
  설비: 'equipment',
  금형: 'mold',
  사출: 'injection molding',
  품질: 'quality',
  불량: 'defect',
  센서: 'sensor',
  측정: 'measurement',
  제어: 'control',
  학습: 'learning',
  교육: 'education',
  건강: 'health',
  운동: 'exercise',
  식단: 'diet',
  병원: 'hospital',
  처방: 'prescription',
  부동산: 'real estate',
  임대: 'rental',
  여행: 'travel',
  예약: 'reservation',
  쇼핑: 'shopping',
  가격: 'price',
  비교: 'comparison',
  쿠폰: 'coupon',
  광고: 'advertising',
  마케팅: 'marketing',
  고객: 'customer',
  커뮤니티: 'community',
  채팅: 'chat',
  메시지: 'message',
  문서: 'document',
  계약: 'contract',
  법률: 'legal',
  특허: 'patent',
  번역: 'translation',
  요약: 'summarization',
  챗봇: 'chatbot',
  가상현실: 'virtual reality',
  증강현실: 'augmented reality',
  사물인터넷: 'internet of things',
  블록체인: 'blockchain',
  보안: 'security',
  인증: 'authentication',
  로그인: 'login',
  비밀번호: 'password',
  백업: 'backup',
  동기화: 'synchronization',
  업데이트: 'update',
  버전: 'version',
  라이선스: 'license',
  구독: 'subscription',
  정기: 'periodic',
  주간: 'weekly',
  일간: 'daily',
  월간: 'monthly',
  실시간: 'real time',
  시계열: 'time series',
  패턴: 'pattern',
  이상: 'anomal anomaly',
  위험: 'risk',
  신호: 'signal',
  임계값: 'threshold',
  가중치: 'weight',
  점수화: 'scoring',
  순위: 'ranking',
  필터: 'filter',
  태그: 'tag',
  분류: 'classification',
  클러스터: 'cluster',
  통계: 'statistics',
  보고서: 'report',
  대시보드: 'dashboard',
  캘린더: 'calendar',
  연동: 'integration',
  생체: 'biometric',
  걸음수: 'step count',
  수면: 'sleep',
  심박: 'heart rate',
  날씨: 'weather',
  대기: 'air quality',
  에너지: 'energy',
  전기차: 'electric vehicle',
  충전: 'charging',
  배터리: 'battery',
}

function tokens(text: string): string[] {
  return text
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w))
}

function topTokens(text: string, limit: number): string[] {
  const freq = new Map<string, number>()
  for (const t of tokens(text)) {
    // 한 글자 조사/어미가 붙은 형태를 줄이기 위한 간단한 어간 처리
    const key = t.replace(/(은|는|이|가|을|를|의|에|로|으로|와|과|도|만|적|적)$/u, '')
    const normalized = key.length >= 2 ? key : t
    freq.set(normalized, (freq.get(normalized) ?? 0) + 1)
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([w]) => w)
    .slice(0, limit)
}

const DEFAULT_IPC: { code: string; title: string; reason: string }[] = [
  {
    code: 'G06Q 50/10',
    title: '서비스업/기타 서비스',
    reason: '앱 기반 서비스 발명을 포괄적으로 담는 분류입니다.',
  },
  {
    code: 'G06F 3/048',
    title: '사용자 인터페이스',
    reason: '화면 구성·입력 방식이 발명의 특징일 때 함께 검색합니다.',
  },
  {
    code: 'G06N 20/00',
    title: '기계학습',
    reason: 'AI 모델로 판단·점수화하는 구성이 있으면 반드시 확인합니다.',
  },
  {
    code: 'G06Q 40/06',
    title: '금융 투자·자산 운용',
    reason: '투자·배당·포트폴리오 성격의 앱이면 우선 검색합니다.',
  },
  {
    code: 'G06Q 10/06',
    title: '업무 관리·일정 관리',
    reason: '일정·업무·생산 관리형 앱에 해당합니다.',
  },
]

export function buildLocalStrategy(p: Project): SearchStrategy {
  const source = [p.title, p.features, p.differentiators, p.problem].join(' ')
  const base = topTokens(source, 6)
  const titleTokens = topTokens(p.title, 3)
  const keywordsKo = [...new Set([...titleTokens, ...base])].slice(0, 7)
  const keywordsEn = [
    ...new Set(
      keywordsKo
        .map((k) => EN_DICT[k])
        .filter((v): v is string => Boolean(v))
        .map((v) => (v === 'anomal anomaly' ? 'anomaly detection' : v)),
    ),
  ]

  const ko = keywordsKo.length ? keywordsKo : ['앱', '서비스']
  const groups: string[] = []
  if (ko[0]) groups.push(`(${ko[0].slice(0, 4)}*)`)
  if (ko[1]) groups.push(`(${ko[1]})`)
  if (ko[2]) groups.push(`(${ko[2]})`)
  const appTerm = '(앱 OR 어플리케이션 OR 애플리케이션 OR 프로그램)'
  const kiprisQuery = groups.length
    ? `${groups.length > 1 ? `(${groups.join(' AND ')})` : groups[0]} AND ${appTerm}`
    : `${appTerm} AND (${ko.join(' OR ')})`

  return {
    keywordsKo,
    keywordsEn: keywordsEn.length ? keywordsEn : ['application', 'service'],
    ipc: DEFAULT_IPC,
    kiprisQuery,
    note:
      'API 키 없이 앱이 자동으로 만든 기본 검색식입니다. 검색 결과가 너무 적으면 AND 조건을 줄이고, 너무 많으면 키워드를 하나 더 추가해 보세요. IPC 분류는 참고용이므로 KIPRIS에서 분류와 키워드를 조합해 검색하는 편이 정확합니다.',
    generatedBy: 'local',
    generatedAt: new Date().toISOString(),
  }
}

export function normalizeStrategy(raw: Partial<SearchStrategy>, fallback: SearchStrategy): SearchStrategy {
  const arr = (v: unknown): string[] =>
    Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : []
  const ipc = Array.isArray(raw.ipc)
    ? raw.ipc
        .map((i) => ({
          code: String((i as { code?: unknown })?.code ?? '').trim(),
          title: String((i as { title?: unknown })?.title ?? '').trim(),
          reason: String((i as { reason?: unknown })?.reason ?? '').trim(),
        }))
        .filter((i) => i.code)
    : fallback.ipc

  const keywordsKo = arr(raw.keywordsKo)
  const keywordsEn = arr(raw.keywordsEn)
  return {
    keywordsKo: keywordsKo.length ? keywordsKo : fallback.keywordsKo,
    keywordsEn: keywordsEn.length ? keywordsEn : fallback.keywordsEn,
    ipc: ipc.length ? ipc : fallback.ipc,
    kiprisQuery: String(raw.kiprisQuery ?? '').trim() || fallback.kiprisQuery,
    note: String(raw.note ?? '').trim() || fallback.note,
    generatedBy: 'ai',
    generatedAt: new Date().toISOString(),
  }
}

export function emptyPriorArt() {
  return { id: uid(), number: '', title: '', summary: '', claims: '' }
}
