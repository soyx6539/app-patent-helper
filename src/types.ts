export type StepKey = 1 | 2 | 3

/** 단계별 동작 흐름의 한 단계 (입력 → 처리 → 출력) */
export interface FlowStep {
  id: string
  input: string
  process: string
  output: string
}

/** 사용자가 KIPRIS 등에서 찾아 붙여넣은 유사 특허 문헌 */
export interface PriorArt {
  id: string
  number: string
  title: string
  summary: string
  claims: string
}

export interface IpcItem {
  code: string
  title: string
  reason: string
}

export interface SearchStrategy {
  keywordsKo: string[]
  keywordsEn: string[]
  ipc: IpcItem[]
  kiprisQuery: string
  note: string
  generatedBy: 'ai' | 'local'
  generatedAt: string
}

export interface ComparisonRow {
  component: string
  mine: string
  prior: string
  /** 동일 / 유사 / 차별 */
  verdict: string
}

export interface RiskItem {
  topic: string
  detail: string
  /** 높음 / 중간 / 낮음 */
  level: string
}

export interface Analysis {
  comparison: ComparisonRow[]
  common: string[]
  differences: string[]
  risks: RiskItem[]
  suggestions: string[]
  conclusion: string
  generatedAt: string
}

export interface Project {
  id: string
  title: string
  problem: string
  features: string
  flow: FlowStep[]
  differentiators: string
  extra: string
  createdAt: string
  updatedAt: string
  strategy?: SearchStrategy
  priorArts: PriorArt[]
  analysis?: Analysis
  spec?: string
  specAt?: string
  specModel?: string
}

export type ThemeMode = 'light' | 'dark'

export interface Settings {
  apiKey: string
  model: string
  theme: ThemeMode
}

export const MODELS: { id: string; label: string; note: string }[] = [
  { id: 'gpt-4o-mini', label: 'gpt-4o-mini', note: '빠르고 저렴 · 일상적인 초안에 적합' },
  { id: 'gpt-4o', label: 'gpt-4o', note: '균형 잡힌 품질 · 명세서 초안 추천' },
  { id: 'gpt-4.1-mini', label: 'gpt-4.1-mini', note: '최신 경량 모델 · 긴 입력 처리에 강함' },
  { id: 'gpt-4.1', label: 'gpt-4.1', note: '최신 고품질 모델 · 청구항 구성에 유리' },
]

export const DEFAULT_MODEL = 'gpt-4o-mini'
