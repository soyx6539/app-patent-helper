import { useMemo, useState } from 'react'
import type { Project, Settings } from '../types'
import { ApiError, chat } from '../lib/api'
import { downloadFile, formatDateTime, safeFileName, todayStamp } from '../lib/export'
import { markdownToWordHtml, renderMarkdown } from '../lib/markdown'
import { SYSTEM_DRAFTER, buildSpecCopyPrompt, buildSpecUser } from '../lib/prompts'
import { CopyButton, InlineError, Spinner } from './ui'
import { IconCheck, IconChevron, IconExternal, IconSparkle, IconWarning } from './icons'
import type { ToastTone } from './ui'

interface Props {
  project: Project
  settings: Settings
  onChange: (patch: Partial<Project>) => void
  onOpenSettings: () => void
  notify: (message: string, tone?: ToastTone) => void
}

const SECTIONS = [
  '발명의 명칭',
  '기술분야',
  '배경기술',
  '해결하려는 과제',
  '과제의 해결 수단',
  '발명의 효과',
  '도면의 간단한 설명',
  '발명을 실시하기 위한 구체적인 내용',
  '청구항 (독립항 1 + 종속항 3~5)',
  '요약서',
]

export default function Step3({ project, settings, onChange, onOpenSettings, notify }: Props) {
  const hasKey = settings.apiKey.trim().length > 0
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mode, setMode] = useState<'preview' | 'edit' | 'source'>('preview')
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')

  const spec = project.spec ?? ''
  const html = useMemo(() => (spec ? renderMarkdown(spec) : ''), [spec])
  const baseName = safeFileName(project.title || '특허명세서')
  const promptText = buildSpecCopyPrompt(project)

  const generate = async () => {
    setError(null)
    if (!hasKey) {
      onOpenSettings()
      return
    }
    if (!project.title.trim() && !project.features.trim()) {
      setError('STEP 1에서 발명의 명칭과 핵심 기능을 먼저 입력해 주세요.')
      return
    }
    setLoading(true)
    try {
      const text = await chat({
        apiKey: settings.apiKey,
        model: settings.model,
        system: SYSTEM_DRAFTER,
        user: buildSpecUser(project),
        temperature: 0.45,
      })
      onChange({ spec: text, specAt: new Date().toISOString(), specModel: settings.model })
      setMode('preview')
      notify('명세서 초안을 생성했습니다. 아래에서 다운로드할 수 있습니다.')
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : '명세서 생성 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const importPasted = () => {
    if (!pasteText.trim()) {
      notify('붙여넣은 내용이 없습니다.', 'err')
      return
    }
    onChange({ spec: pasteText.trim(), specAt: new Date().toISOString(), specModel: '외부 도구에서 붙여넣음' })
    setMode('preview')
    setPasteOpen(false)
    notify('붙여넣은 초안을 명세서로 저장했습니다.')
  }

  const exportMd = () => {
    downloadFile(`${baseName}_특허명세서_초안_${todayStamp()}.md`, spec, 'text/markdown')
    notify('Markdown 파일을 내려받았습니다.')
  }

  const exportDoc = () => {
    downloadFile(
      `${baseName}_특허명세서_초안_${todayStamp()}.doc`,
      markdownToWordHtml(spec, `${project.title || '특허명세서'} 초안`),
      'application/msword',
    )
    notify('Word 문서(.doc)를 내려받았습니다. MS Word·한컴오피스에서 열 수 있습니다.')
  }

  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">STEP 3. 특허 명세서 &amp; 청구항 초안</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          한국 특허청 양식의 10개 항목으로 초안을 만듭니다. 결과는 복사하거나 Markdown·Word 문서로 내려받아 변리사
          검토에 바로 쓸 수 있습니다.
        </p>
      </header>

      {/* 생성 컨트롤 */}
      <section className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="section-title">명세서 초안 생성</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              STEP 1 입력 내용{project.strategy || project.analysis ? ' + 검색 전략' : ''}
              {project.analysis ? ' + 차별점 분석' : ''}을 바탕으로 작성합니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton
              className="btn-secondary"
              label="프롬프트 복사"
              text={promptText}
              onCopied={(ok) =>
                notify(ok ? '프롬프트를 복사했습니다. ChatGPT·Claude에 붙여넣으세요.' : '복사하지 못했습니다.', ok ? 'ok' : 'err')
              }
            />
            <button type="button" className="btn-primary" onClick={generate} disabled={loading}>
              {loading ? <Spinner /> : <IconSparkle />}
              {loading ? '작성 중… (1~2분)' : hasKey ? 'AI로 명세서 초안 만들기' : 'API 키 연결하고 만들기'}
            </button>
          </div>
        </div>

        <div className="px-5 py-4">
          {loading && (
            <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-sm text-brand-900 dark:border-brand-900 dark:bg-brand-950/30 dark:text-brand-200">
              <div className="flex items-center gap-2 font-semibold">
                <Spinner />
                명세서를 작성하고 있습니다. 항목이 많아 1~2분 정도 걸릴 수 있습니다.
              </div>
              <p className="mt-1 text-xs opacity-80">창을 닫지 말고 기다려 주세요. 완료되면 자동으로 저장됩니다.</p>
            </div>
          )}

          <InlineError message={error} />

          {!hasKey && !spec && (
            <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4 dark:border-brand-900 dark:bg-brand-950/30">
              <h4 className="text-sm font-bold text-brand-900 dark:text-brand-100">API 키 없이도 명세서를 만들 수 있습니다</h4>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-brand-900/85 dark:text-brand-200/85">
                <li>[프롬프트 복사]를 누릅니다. (STEP 1·2 내용이 모두 들어 있습니다)</li>
                <li>ChatGPT·Claude 대화창에 붙여넣고 실행합니다.</li>
                <li>받은 초안을 아래 [다른 곳에서 만든 초안 붙여넣기]에 넣으면, 이 앱에서 Word·Markdown으로 내려받고 보관할 수 있습니다.</li>
              </ol>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton
                  className="btn-primary"
                  label="프롬프트 복사"
                  text={promptText}
                  onCopied={(ok) =>
                    notify(ok ? '프롬프트를 복사했습니다. ChatGPT에 붙여넣으세요.' : '복사하지 못했습니다.', ok ? 'ok' : 'err')
                  }
                />
                <a className="btn-secondary" href="https://chatgpt.com/" target="_blank" rel="noreferrer noopener">
                  ChatGPT 열기 <IconExternal />
                </a>
                <a className="btn-secondary" href="https://claude.ai/new" target="_blank" rel="noreferrer noopener">
                  Claude 열기 <IconExternal />
                </a>
              </div>
              <p className="mt-2 text-[11px] text-brand-900/70 dark:text-brand-200/70">
                더 편하게 쓰려면 [API 설정]에서 OpenAI 키를 연결하세요. 키는 이 브라우저에만 저장됩니다.
              </p>
            </div>
          )}

          {/* 항목 미리보기 */}
          {!spec && (
            <div className={`${hasKey ? '' : 'mt-4'} rounded-xl border border-slate-200 p-4 dark:border-slate-800`}>
              <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">생성될 항목</h4>
              <ul className="grid gap-1.5 text-[13px] text-slate-600 dark:text-slate-400 sm:grid-cols-2">
                {SECTIONS.map((s) => (
                  <li key={s} className="flex items-start gap-1.5">
                    <span className="mt-1 text-brand-500" aria-hidden>
                      <IconCheck className="h-3.5 w-3.5" />
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 붙여넣기 */}
          <div className="mt-4">
            <button type="button" className="btn-ghost px-0 text-xs font-semibold" onClick={() => setPasteOpen((v) => !v)}>
              <IconChevron className={`h-3.5 w-3.5 transition ${pasteOpen ? 'rotate-90' : ''}`} /> 다른 곳에서 만든 초안
              붙여넣기
            </button>
            {pasteOpen && (
              <div className="mt-2">
                <textarea
                  className="input-base min-h-[160px] resize-y font-mono text-[12.5px]"
                  rows={8}
                  placeholder="ChatGPT·Claude·한글 문서에서 만든 명세서 초안을 그대로 붙여넣으세요. (Markdown 또는 일반 텍스트)"
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                />
                <div className="mt-2 flex justify-end">
                  <button type="button" className="btn-primary" onClick={importPasted}>
                    이 내용을 명세서로 저장
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 결과 */}
      {spec && (
        <section className="surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700" role="tablist">
                {(
                  [
                    ['preview', '미리보기'],
                    ['edit', '편집'],
                    ['source', 'Markdown'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={mode === key}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                      mode === key
                        ? 'bg-brand-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                    onClick={() => setMode(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-slate-400">
                {spec.split(/\s+/).length.toLocaleString()}단어
                {project.specAt ? ` · ${formatDateTime(project.specAt)}` : ''}
                {project.specModel ? ` · ${project.specModel}` : ''}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <CopyButton
                className="btn-secondary px-2.5 py-1.5 text-xs"
                label="전체 복사"
                text={spec}
                onCopied={(ok) => notify(ok ? '명세서 전체를 복사했습니다.' : '복사하지 못했습니다.', ok ? 'ok' : 'err')}
              />
              <button type="button" className="btn-secondary px-2.5 py-1.5 text-xs" onClick={exportMd}>
                .md 저장
              </button>
              <button type="button" className="btn-secondary px-2.5 py-1.5 text-xs" onClick={exportDoc}>
                .doc 저장
              </button>
              <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => window.print()}>
                인쇄
              </button>
            </div>
          </div>

          <div className="max-h-[72vh] overflow-y-auto px-5 py-5 sm:px-7">
            {mode === 'preview' && <div className="md-body" dangerouslySetInnerHTML={{ __html: html }} />}
            {mode === 'edit' && (
              <>
                <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                  문장을 직접 고치면 자동 저장됩니다. 오른쪽 [미리보기]에서 결과를 확인하세요.
                </p>
                <textarea
                  className="input-base min-h-[60vh] resize-y font-mono text-[12.5px] leading-relaxed"
                  value={spec}
                  onChange={(e) => onChange({ spec: e.target.value })}
                />
              </>
            )}
            {mode === 'source' && (
              <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl bg-slate-900 p-4 font-mono text-[12px] leading-relaxed text-slate-100 dark:bg-black/60">
                {spec}
              </pre>
            )}
          </div>
        </section>
      )}

      {spec && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <IconWarning className="mr-1 inline h-3.5 w-3.5 align-[-2px]" /> 이 초안은 AI가 작성한 참고 자료입니다. 출원 전 변리사 검토를 권하며, 선행기술 조사 결과와 청구항 범위는
          반드시 직접 확인하세요. 특허 등록 여부를 보장하지 않습니다.
        </div>
      )}
    </div>
  )
}
