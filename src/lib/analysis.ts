import type { Analysis, ComparisonRow, RiskItem } from '../types'

const VERDICTS = ['동일', '유사', '차별']

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' && v.trim() ? v.trim() : fallback
}

/**
 * 모델이 돌려준 JSON 을 화면이 기대하는 형태로 보정합니다.
 * 형식이 조금 어긋나도 최대한 살려서 보여 주고, 완전히 비었으면 null 을 돌려줍니다.
 */
export function normalizeAnalysis(raw: unknown): Analysis | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>

  const comparisonRaw = Array.isArray(r.comparison) ? r.comparison : Array.isArray(r.table) ? r.table : []
  const comparison: ComparisonRow[] = comparisonRaw
    .map((row) => {
      const o = (row ?? {}) as Record<string, unknown>
      const component = asString(o.component ?? o.item ?? o['구성요소'])
      const mine = asString(o.mine ?? o.my ?? o['내 앱'] ?? o.application)
      const prior = asString(o.prior ?? o.priorArt ?? o['선행기술'] ?? o.existing)
      let verdict = asString(o.verdict ?? o.judgement ?? o['판정'])
      verdict = VERDICTS.find((v) => verdict.includes(v)) ?? (verdict || '유사')
      return { component, mine, prior, verdict }
    })
    .filter((row) => row.component || row.mine || row.prior)

  const stringList = (v: unknown): string[] =>
    Array.isArray(v)
      ? v
          .map((x) => (typeof x === 'string' ? x.trim() : typeof x === 'object' && x ? JSON.stringify(x) : ''))
          .filter(Boolean)
      : typeof v === 'string' && v.trim()
        ? v
            .split(/\n+/)
            .map((s) => s.replace(/^[-*•\d.)\s]+/, '').trim())
            .filter(Boolean)
        : []

  const risksRaw = Array.isArray(r.risks) ? r.risks : Array.isArray(r.risk) ? r.risk : []
  const risks: RiskItem[] = risksRaw
    .map((row) => {
      if (typeof row === 'string') return { topic: row, detail: '', level: '중간' }
      const o = (row ?? {}) as Record<string, unknown>
      const levelRaw = asString(o.level ?? o.risk ?? o['위험도'], '중간')
      const level = ['높음', '중간', '낮음'].find((l) => levelRaw.includes(l)) ?? '중간'
      return {
        topic: asString(o.topic ?? o.title ?? o['항목']),
        detail: asString(o.detail ?? o.description ?? o['내용']),
        level,
      }
    })
    .filter((x) => x.topic || x.detail)

  const analysis: Analysis = {
    comparison,
    common: stringList(r.common ?? r.commonalities ?? r['공통점']),
    differences: stringList(r.differences ?? r.differentiators ?? r['차별점']),
    risks,
    suggestions: stringList(r.suggestions ?? r.recommendations ?? r['보완 제안']),
    conclusion: asString(r.conclusion ?? r.summary ?? r['종합 의견']),
    generatedAt: new Date().toISOString(),
  }

  const hasContent =
    analysis.comparison.length > 0 ||
    analysis.common.length > 0 ||
    analysis.differences.length > 0 ||
    analysis.risks.length > 0 ||
    analysis.suggestions.length > 0 ||
    Boolean(analysis.conclusion)

  return hasContent ? analysis : null
}

export function verdictStyle(verdict: string): string {
  if (verdict === '동일') {
    return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900'
  }
  if (verdict === '차별') {
    return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-900'
  }
  return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900'
}

export function levelStyle(level: string): string {
  if (level === '높음') {
    return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
  }
  if (level === '낮음') {
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
  }
  return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
}

export function analysisSummary(a: Analysis): { same: number; similar: number; diff: number; topRisk: string | null } {
  const count = (v: string) => a.comparison.filter((r) => r.verdict === v).length
  const top = a.risks.find((r) => r.level === '높음') ?? a.risks[0]
  return {
    same: count('동일'),
    similar: count('유사'),
    diff: count('차별'),
    topRisk: top ? `${top.topic}` : null,
  }
}
