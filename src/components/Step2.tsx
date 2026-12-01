import { useMemo, useState } from 'react'
import type { Analysis, Project, Settings } from '../types'
import { ApiError, chat, parseJsonLoose } from '../lib/api'
import { analysisSummary, levelStyle, normalizeAnalysis, verdictStyle } from '../lib/analysis'
import { copyText } from '../lib/export'
import { KIPRIS_SEARCH_URL, englishQuery, googlePatentsUrl, koreanQuery } from '../lib/kipris'
import {
  SYSTEM_ANALYST,
  SYSTEM_SEARCH,
  analysisToText,
  buildAnalysisUser,
  buildLocalStrategy,
  buildSearchCopyPrompt,
  buildStrategyUser,
  normalizeStrategy,
} from '../lib/prompts'
import { newPriorArt } from '../lib/storage'
import { CopyButton, InlineError, Spinner } from './ui'
import { IconChevron, IconExternal, IconLightbulb, IconSparkle } from './icons'
import type { ToastTone } from './ui'

interface Props {
  project: Project
  settings: Settings
  onChange: (patch: Partial<Project>) => void
  onNext: () => void
  onOpenSettings: () => void
  notify: (message: string, tone?: ToastTone) => void
}

export default function Step2({ project, settings, onChange, onNext, onOpenSettings, notify }: Props) {
  const hasKey = settings.apiKey.trim().length > 0
  const [strategyLoading, setStrategyLoading] = useState(false)
  const [strategyError, setStrategyError] = useState<string | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [showPrompt, setShowPrompt] = useState(false)
  const [openDocs, setOpenDocs] = useState<Record<string, boolean>>({})

  const strategy = project.strategy
  const analysis = project.analysis
  const summary = useMemo(() => (analysis ? analysisSummary(analysis) : null), [analysis])
  const priorArtReady = project.priorArts.some(
    (a) => a.title.trim() || a.summary.trim() || a.claims.trim() || a.number.trim(),
  )

  const generateStrategy = async () => {
    setStrategyError(null)
    const fallback = buildLocalStrategy(project)
    if (!hasKey) {
      onChange({ strategy: fallback })
      notify('API 키 없이 기본 검색식과 키워드를 만들었습니다. KIPRIS 검색창에 붙여넣어 사용하세요.', 'info')
      return
    }
    setStrategyLoading(true)
    try {
      const raw = await chat({
        apiKey: settings.apiKey,
        model: settings.model,
        system: SYSTEM_SEARCH,
        user: buildStrategyUser(project),
        json: true,
        temperature: 0.3,
      })
      const parsed = parseJsonLoose<Record<string, unknown>>(raw)
      onChange({ strategy: normalizeStrategy(parsed, fallback) })
      notify('AI가 검색 키워드·IPC·KIPRIS 검색식을 만들었습니다.')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '검색 전략 생성 중 알 수 없는 오류가 발생했습니다.'
      setStrategyError(`${message} 키 없이 기본 검색식을 쓰려면 아래 [기본 검색식 만들기]를 눌러 주세요.`)
    } finally {
      setStrategyLoading(false)
    }
  }

  const useLocalStrategy = () => {
    setStrategyError(null)
    onChange({ strategy: buildLocalStrategy(project) })
    notify('기본 검색식을 만들었습니다.', 'info')
  }

  const analyze = async () => {
    setAnalysisError(null)
    if (!priorArtReady) {
      setAnalysisError('먼저 KIPRIS에서 찾은 유사 특허의 명칭·요약·청구항을 하나 이상 붙여넣어 주세요.')
      return
    }
    if (!hasKey) {
      setShowPrompt(true)
      notify('API 키가 없어 복사용 프롬프트를 열었습니다. ChatGPT·Claude에 붙여넣어 분석해 보세요.', 'info')
      return
    }
    setAnalysisLoading(true)
    try {
      const raw = await chat({
        apiKey: settings.apiKey,
        model: settings.model,
        system: SYSTEM_ANALYST,
        user: buildAnalysisUser(project),
        json: true,
        temperature: 0.35,
      })
      const parsed = normalizeAnalysis(parseJsonLoose<unknown>(raw))
      if (!parsed) throw new Error('분석 결과를 읽지 못했습니다. 다시 시도해 주세요.')
      onChange({ analysis: parsed })
      notify('차별점 분석을 완료했습니다.')
    } catch (err) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : '분석 중 알 수 없는 오류가 발생했습니다.'
      setAnalysisError(message)
    } finally {
      setAnalysisLoading(false)
    }
  }

  const openKipris = () => {
    const win = window.open(KIPRIS_SEARCH_URL, '_blank', 'noopener,noreferrer')
    void copyText(strategy?.kiprisQuery ?? '').then((ok) => {
      if (ok) notify('검색식을 복사했습니다. 열린 KIPRIS 검색창에 붙여넣고 검색하세요.', 'info')
      else notify('KIPRIS를 새 창으로 열었습니다. 검색식을 복사해 붙여넣어 주세요.', 'info')
    })
    if (!win) notify('팝업이 차단되었습니다. 브라우저의 팝업 허용 후 다시 시도해 주세요.', 'err')
  }

  const copyPromptText = buildSearchCopyPrompt(project)
  const koQuery = strategy ? koreanQuery(strategy.keywordsKo) : ''

  const updatePriorArt = (id: string, patch: Partial<{ number: string; title: string; summary: string; claims: string }>) => {
    onChange({ priorArts: project.priorArts.map((a) => (a.id === id ? { ...a, ...patch } : a)) })
  }

  const addPriorArt = () => {
    const doc = newPriorArt()
    onChange({ priorArts: [...project.priorArts, doc] })
    setOpenDocs((prev) => ({ ...prev, [doc.id]: true }))
  }

  const removePriorArt = (id: string) => {
    onChange({ priorArts: project.priorArts.filter((a) => a.id !== id) })
  }

  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">STEP 2. 선행기술 검색 &amp; 차별점 분석</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          먼저 검색 전략(키워드·IPC·KIPRIS 검색식)을 만들고, KIPRIS에서 찾은 유사 특허를 붙여넣으면 내 앱과의
          공통점·차별점·거절 위험을 분석합니다.
        </p>
      </header>

      {/* 1. 검색 전략 */}
      <section className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="section-title">1) 검색 전략 만들기</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              국문·영문 키워드, 추천 IPC 분류, KIPRIS 검색식을 자동으로 만듭니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {strategy && (
              <button type="button" className="btn-ghost" onClick={useLocalStrategy} disabled={strategyLoading}>
                기본 검색식으로 초기화
              </button>
            )}
            <button type="button" className="btn-primary" onClick={generateStrategy} disabled={strategyLoading}>
              {strategyLoading ? <Spinner /> : <IconSparkle />}
              {strategyLoading ? '만드는 중…' : hasKey ? (strategy ? 'AI로 다시 만들기' : 'AI로 검색 전략 만들기') : '기본 검색식 만들기'}
            </button>
          </div>
        </div>

        <div className="px-5 py-4">
          {!hasKey && (
            <p className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-950/60 dark:text-slate-400">
              <span>API 키가 없으면 앱이 만든 기본 검색식을 제공합니다.</span>
              <button type="button" className="font-semibold text-brand-600 underline underline-offset-2" onClick={onOpenSettings}>
                AI 키 연결하면 더 정확해집니다 →
              </button>
            </p>
          )}

          <InlineError message={strategyError} />

          {!strategy ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">아직 검색 전략이 없습니다.</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                위 버튼을 누르면 앱 이름과 핵심 기능에서 키워드를 뽑아 검색식을 만들어 드립니다.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    strategy.generatedBy === 'ai'
                      ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/60 dark:text-brand-200'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {strategy.generatedBy === 'ai' ? 'AI 생성' : '앱 기본 생성'}
                </span>
                <span>
                  {new Date(strategy.generatedAt).toLocaleString('ko-KR', {
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">핵심 검색 키워드</h4>
                  <CopyButton
                    className="btn-ghost px-2 py-1 text-xs"
                    label="전체 복사"
                    text={[...strategy.keywordsKo, ...strategy.keywordsEn].join(', ')}
                    onCopied={(ok) => notify(ok ? '키워드를 복사했습니다.' : '복사하지 못했습니다.', ok ? 'ok' : 'err')}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold text-slate-400">국문</span>
                    {strategy.keywordsKo.map((k) => (
                      <button
                        key={`ko-${k}`}
                        type="button"
                        className="chip transition hover:border-brand-300 hover:bg-brand-50 dark:hover:border-brand-700 dark:hover:bg-brand-950/40"
                        title="클릭하면 복사됩니다"
                        onClick={() => void copyText(k).then((ok) => ok && notify(`"${k}" 복사됨`, 'ok'))}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold text-slate-400">영문</span>
                    {strategy.keywordsEn.map((k) => (
                      <button
                        key={`en-${k}`}
                        type="button"
                        className="chip transition hover:border-brand-300 hover:bg-brand-50 dark:hover:border-brand-700 dark:hover:bg-brand-950/40"
                        title="클릭하면 복사됩니다"
                        onClick={() => void copyText(k).then((ok) => ok && notify(`"${k}" 복사됨`, 'ok'))}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">추천 IPC 분류</h4>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {strategy.ipc.map((ipc) => (
                    <li
                      key={ipc.code}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-950/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-brand-700 dark:text-brand-300">{ipc.code}</span>
                        <CopyButton
                          className="btn-ghost px-1.5 py-0.5 text-[11px]"
                          label="복사"
                          text={ipc.code}
                          onCopied={(ok) => notify(ok ? `${ipc.code} 복사됨` : '복사하지 못했습니다.', ok ? 'ok' : 'err')}
                        />
                      </div>
                      {ipc.title && <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">{ipc.title}</p>}
                      {ipc.reason && <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{ipc.reason}</p>}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">KIPRIS 검색식</h4>
                  <div className="flex flex-wrap gap-1.5">
                    <CopyButton
                      className="btn-secondary px-2.5 py-1 text-xs"
                      label="검색식 복사"
                      text={strategy.kiprisQuery}
                      onCopied={(ok) => notify(ok ? '검색식을 복사했습니다.' : '복사하지 못했습니다.', ok ? 'ok' : 'err')}
                    />
                    <button type="button" className="btn-primary px-2.5 py-1 text-xs" onClick={openKipris}>
                      KIPRIS 열고 검색하기 <IconExternal />
                    </button>
                    <a
                      className="btn-secondary px-2.5 py-1 text-xs"
                      href={googlePatentsUrl(englishQuery(strategy.keywordsEn))}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      Google Patents <IconExternal />
                    </a>
                  </div>
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-slate-900 px-4 py-3 text-[12.5px] leading-relaxed text-slate-100 dark:bg-black/60">
                  <code>{strategy.kiprisQuery}</code>
                </pre>
                {koQuery && (
                  <p className="field-hint">
                    KIPRIS에서 결과가 너무 적으면 키워드를 넓혀 보세요. (국문 키워드 OR 조합: {koQuery})
                  </p>
                )}
                {strategy.note && (
                  <p className="mt-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    <IconLightbulb className="mr-1 inline h-3.5 w-3.5 align-[-2px]" /> {strategy.note}
                  </p>
                )}
                <p className="field-hint">
                  KIPRIS는 검색어를 주소에 담을 수 없어, 위 버튼을 누르면 검색식이 클립보드에 복사되고 KIPRIS 검색
                  화면이 새 창으로 열립니다. 검색창에 붙여넣고 Enter를 누르세요.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. 선행기술 입력 */}
      <section className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="section-title">2) 유사 특허 붙여넣기</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              KIPRIS 검색 결과에서 유사한 문헌의 명칭·요약·청구항을 복사해 붙여넣으세요. 여러 건도 됩니다.
            </p>
          </div>
          <button type="button" className="btn-secondary" onClick={addPriorArt}>
            + 문헌 추가
          </button>
        </div>

        <div className="space-y-3 px-5 py-4">
          {project.priorArts.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">아직 붙여넣은 문헌이 없습니다.</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                [문헌 추가]를 눌러 KIPRIS에서 본 유사 특허를 적어 주세요. 분석 없이도 명세서 초안은 만들 수 있습니다.
              </p>
            </div>
          )}

          {project.priorArts.map((doc, idx) => {
            const open = openDocs[doc.id] ?? true
            return (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40"
              >
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <button
                    type="button"
                    className="flex flex-1 items-center gap-2 text-left text-sm font-semibold text-slate-700 dark:text-slate-200"
                    onClick={() => setOpenDocs((prev) => ({ ...prev, [doc.id]: !open }))}
                    aria-expanded={open}
                  >
                    <span className="text-slate-400" aria-hidden>
                      <IconChevron className={`h-3.5 w-3.5 transition ${open ? 'rotate-90' : ''}`} />
                    </span>
                    문헌 {idx + 1}
                    {doc.title.trim() && (
                      <span className="truncate font-normal text-slate-500 dark:text-slate-400">· {doc.title.trim()}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-white hover:text-rose-600 dark:hover:bg-slate-800"
                    onClick={() => removePriorArt(doc.id)}
                  >
                    삭제
                  </button>
                </div>
                {open && (
                  <div className="grid gap-3 border-t border-slate-200 px-3.5 py-3 dark:border-slate-800 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        문헌번호 / 출원번호
                      </label>
                      <input
                        className="input-base py-2 text-[13px]"
                        placeholder="예) 10-2020-0123456"
                        value={doc.number}
                        onChange={(e) => updatePriorArt(doc.id, { number: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">문헌명</label>
                      <input
                        className="input-base py-2 text-[13px]"
                        placeholder="예) 주식 투자 시점 알림 서비스 시스템"
                        value={doc.title}
                        onChange={(e) => updatePriorArt(doc.id, { title: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">요약</label>
                      <textarea
                        className="input-base min-h-[76px] resize-y text-[13px]"
                        rows={3}
                        placeholder="KIPRIS 요약·초록을 그대로 붙여넣으세요."
                        value={doc.summary}
                        onChange={(e) => updatePriorArt(doc.id, { summary: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        청구항 <span className="font-normal text-slate-400">(가장 중요)</span>
                      </label>
                      <textarea
                        className="input-base min-h-[96px] resize-y text-[13px]"
                        rows={4}
                        placeholder="독립항 중심으로 붙여넣으세요. 없으면 비워 두어도 됩니다."
                        value={doc.claims}
                        onChange={(e) => updatePriorArt(doc.id, { claims: e.target.value })}
                      />
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {project.priorArts.length === 0 && (
            <button type="button" className="btn-ghost text-xs" onClick={addPriorArt}>
              + 첫 문헌 추가하기
            </button>
          )}
        </div>
      </section>

      {/* 3. 분석 */}
      <section className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="section-title">3) 차별점 · 진보성 분석</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              구성요소 대비표, 공통점·차별점, 거절 위험, 보완 제안을 정리합니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setShowPrompt((v) => !v)
                if (!showPrompt) notify('복사용 프롬프트를 열었습니다.', 'info')
              }}
            >
              {showPrompt ? '프롬프트 닫기' : '프롬프트 복사'}
            </button>
            <button type="button" className="btn-primary" onClick={analyze} disabled={analysisLoading}>
              {analysisLoading ? <Spinner /> : <IconSparkle />}
              {analysisLoading ? '분석 중…' : analysis ? 'AI로 다시 분석' : 'AI로 분석하기'}
            </button>
          </div>
        </div>

        <div className="px-5 py-4">
          <InlineError message={analysisError} />

          {showPrompt && (
            <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50/50 p-4 dark:border-brand-900 dark:bg-brand-950/30">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-brand-900 dark:text-brand-100">ChatGPT·Claude에 붙여넣을 프롬프트</h4>
                <div className="flex flex-wrap gap-1.5">
                  <CopyButton
                    className="btn-primary px-2.5 py-1 text-xs"
                    label="프롬프트 복사"
                    text={copyPromptText}
                    onCopied={(ok) =>
                      notify(ok ? '프롬프트를 복사했습니다. ChatGPT에 붙여넣으세요.' : '복사하지 못했습니다.', ok ? 'ok' : 'err')
                    }
                  />
                  <a
                    className="btn-secondary px-2.5 py-1 text-xs"
                    href="https://chatgpt.com/"
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    ChatGPT 열기 <IconExternal />
                  </a>
                </div>
              </div>
              <p className="mb-2 text-xs leading-relaxed text-brand-900/80 dark:text-brand-200/80">
                내 앱 정보와 붙여넣은 선행기술이 모두 포함된 프롬프트입니다. 대화창에 붙여넣고, 이어서 유사 특허 문헌을
                덧붙이면 됩니다.
              </p>
              <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-lg bg-white/80 p-3 font-mono text-[11.5px] leading-relaxed text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
                {copyPromptText}
              </pre>
            </div>
          )}

          {!analysis ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">아직 분석 결과가 없습니다.</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {priorArtReady
                  ? '문헌이 준비되었습니다. [AI로 분석하기]를 눌러 주세요.'
                  : '문헌을 하나 이상 입력하면 분석할 수 있습니다. (API 키가 없으면 프롬프트를 복사해 ChatGPT에서 분석)'}
              </p>
            </div>
          ) : (
            <AnalysisView
              analysis={analysis}
              summary={summary}
              onCopy={() => notify('분석 결과를 복사했습니다.', 'ok')}
            />
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          분석은 참고용입니다. 최종 판단과 출원은 변리사 검토를 거치는 것을 권합니다.
        </p>
        <button type="button" className="btn-primary" onClick={onNext}>
          STEP 3. 명세서 초안 만들기 →
        </button>
      </div>
    </div>
  )
}

function AnalysisView({
  analysis,
  summary,
  onCopy,
}: {
  analysis: Analysis
  summary: { same: number; similar: number; diff: number; topRisk: string | null } | null
  onCopy: () => void
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {summary && (
          <>
            <span className="chip">대비 항목 {analysis.comparison.length}개</span>
            <span className="chip text-rose-700 dark:text-rose-300">동일 {summary.same}</span>
            <span className="chip text-amber-700 dark:text-amber-300">유사 {summary.similar}</span>
            <span className="chip text-emerald-700 dark:text-emerald-300">차별 {summary.diff}</span>
          </>
        )}
        <span className="ml-auto text-[11px] text-slate-400">
          {new Date(analysis.generatedAt).toLocaleString('ko-KR')}
        </span>
        <CopyButton className="btn-secondary px-2.5 py-1 text-xs" label="결과 복사" text={analysisToText(analysis)} onCopied={(ok) => ok && onCopy()} />
      </div>

      {analysis.comparison.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">구성요소 대비표</h4>
          {/* 모바일: 카드형 대비표 */}
          <ul className="space-y-2 sm:hidden">
            {analysis.comparison.map((row, i) => (
              <li
                key={`m-${row.component}-${i}`}
                className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">{row.component}</span>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${verdictStyle(row.verdict)}`}
                  >
                    {row.verdict}
                  </span>
                </div>
                <dl className="mt-2 space-y-1 text-[12.5px] leading-relaxed">
                  <div className="flex gap-1.5">
                    <dt className="shrink-0 font-semibold text-slate-400">내 앱</dt>
                    <dd className="text-slate-600 dark:text-slate-400">{row.mine}</dd>
                  </div>
                  <div className="flex gap-1.5">
                    <dt className="shrink-0 font-semibold text-slate-400">선행</dt>
                    <dd className="text-slate-600 dark:text-slate-400">{row.prior}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 sm:block">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs dark:bg-slate-800/60">
                  <th className="border-b border-slate-200 px-3 py-2 font-semibold dark:border-slate-700">구성요소</th>
                  <th className="border-b border-slate-200 px-3 py-2 font-semibold dark:border-slate-700">내 앱</th>
                  <th className="border-b border-slate-200 px-3 py-2 font-semibold dark:border-slate-700">선행기술</th>
                  <th className="border-b border-slate-200 px-3 py-2 font-semibold dark:border-slate-700">판정</th>
                </tr>
              </thead>
              <tbody>
                {analysis.comparison.map((row, i) => (
                  <tr key={`${row.component}-${i}`} className="align-top">
                    <td className="border-b border-slate-100 px-3 py-2.5 font-medium text-slate-800 dark:border-slate-800 dark:text-slate-200">
                      {row.component}
                    </td>
                    <td className="border-b border-slate-100 px-3 py-2.5 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                      {row.mine}
                    </td>
                    <td className="border-b border-slate-100 px-3 py-2.5 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                      {row.prior}
                    </td>
                    <td className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
                      <span
                        className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${verdictStyle(row.verdict)}`}
                      >
                        {row.verdict}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {analysis.common.length > 0 && (
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">공통점</h4>
            <ul className="list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
              {analysis.common.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
        )}
        {analysis.differences.length > 0 && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/20">
            <h4 className="mb-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">차별점</h4>
            <ul className="list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed text-emerald-900/90 dark:text-emerald-200/90">
              {analysis.differences.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {analysis.risks.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">진보성 · 거절 위험</h4>
          <ul className="space-y-2">
            {analysis.risks.map((r, i) => (
              <li key={i} className="rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${levelStyle(r.level)}`}>{r.level}</span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{r.topic}</span>
                </div>
                {r.detail && <p className="mt-1 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">{r.detail}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.suggestions.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">보완 제안</h4>
          <ol className="list-decimal space-y-1.5 pl-5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
            {analysis.suggestions.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
      )}

      {analysis.conclusion && (
        <div className="rounded-xl bg-slate-50 px-4 py-3.5 dark:bg-slate-950/60">
          <h4 className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-300">종합 의견</h4>
          <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">{analysis.conclusion}</p>
        </div>
      )}
    </div>
  )
}
