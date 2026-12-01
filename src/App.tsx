import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Project, Settings, StepKey } from './types'
import {
  loadActiveId,
  loadProjects,
  loadSettings,
  createProject,
  saveActiveId,
  saveProjects,
  saveSettings,
  isProjectEmpty,
} from './lib/storage'
import { formatDateTime } from './lib/export'
import { exampleProject } from './data/example'
import Step1 from './components/Step1'
import Step2 from './components/Step2'
import Step3 from './components/Step3'
import ApiSettings from './components/ApiSettings'
import { KeyBadge, Toast, type ToastState, type ToastTone } from './components/ui'
import { IconCheck, IconClose, IconGear, IconLightbulb, IconMenu, IconMoon, IconSun } from './components/icons'

const STEP_META: { key: StepKey; short: string; title: string; desc: string; doneKey: 'step1' | 'step2' | 'step3' }[] = [
  { key: 1, short: '아이디어', title: '내 앱 아이디어 입력', desc: '명칭 · 문제 · 기능 · 동작 흐름', doneKey: 'step1' },
  { key: 2, short: '선행기술', title: '선행기술 검색 · 차별점', desc: '키워드 · IPC · KIPRIS · 대비 분석', doneKey: 'step2' },
  { key: 3, short: '명세서', title: '명세서 · 청구항 초안', desc: '10개 항목 작성 · 내보내기', doneKey: 'step3' },
]

export default function App() {
  const [projects, setProjects] = useState<Project[]>(() => loadProjects())
  const [activeId, setActiveId] = useState<string | null>(() => loadActiveId())
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [step, setStep] = useState<StepKey>(1)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const notify = useCallback((message: string, tone: ToastTone = 'ok') => {
    setToast({ id: Date.now(), message, tone })
  }, [])

  useEffect(() => saveProjects(projects), [projects])
  useEffect(() => saveSettings(settings), [settings])
  useEffect(() => {
    if (activeId) saveActiveId(activeId)
  }, [activeId])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark')
  }, [settings.theme])

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeId) ?? projects[0] ?? null,
    [projects, activeId],
  )

  useEffect(() => {
    if (!activeId && projects.length > 0) setActiveId(projects[0].id)
  }, [activeId, projects])

  const updateProject = useCallback(
    (patch: Partial<Project>) => {
      if (!activeProject) return
      setProjects((prev) =>
        prev.map((p) => (p.id === activeProject.id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p)),
      )
    },
    [activeProject],
  )

  const createNew = () => {
    const p = createProject({ title: '' })
    setProjects((prev) => [p, ...prev])
    setActiveId(p.id)
    setStep(1)
    setDrawerOpen(false)
    notify('새 프로젝트를 만들었습니다. STEP 1부터 입력해 주세요.', 'info')
  }

  const loadExample = () => {
    const p = exampleProject()
    setProjects((prev) => [p, ...prev])
    setActiveId(p.id)
    setStep(1)
    setDrawerOpen(false)
    notify('예시(AI 주식 투자 진단 앱)를 불러왔습니다. STEP 2·3도 눌러 확인해 보세요.')
  }

  const deleteProject = (id: string) => {
    const target = projects.find((p) => p.id === id)
    const label = target?.title?.trim() || '제목 없는 프로젝트'
    if (!window.confirm(`"${label}" 프로젝트를 삭제할까요?\n입력한 내용과 명세서 초안이 함께 삭제되며 되돌릴 수 없습니다.`)) return
    const rest = projects.filter((p) => p.id !== id)
    setProjects(rest)
    if (activeId === id) setActiveId(rest[0]?.id ?? null)
    notify('프로젝트를 삭제했습니다.', 'info')
  }

  const stepDone: Record<'step1' | 'step2' | 'step3', boolean> = {
    step1: Boolean(activeProject?.title.trim() && activeProject?.features.trim()),
    step2: Boolean(activeProject?.strategy && activeProject?.analysis),
    step3: Boolean(activeProject?.spec),
  }

  const hasKey = settings.apiKey.trim().length > 0

  const projectList = (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-400">내 프로젝트</h2>
        <span className="text-[11px] text-slate-400">{projects.length}개</span>
      </div>
      <div className="mb-3 grid gap-1.5">
        <button type="button" className="btn-primary w-full" onClick={createNew}>
          + 새 프로젝트
        </button>
        <button type="button" className="btn-secondary w-full" onClick={loadExample}>
          예시 불러오기
        </button>
      </div>
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5">
        {projects.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            아직 프로젝트가 없습니다.
          </li>
        )}
        {projects.map((p) => {
          const active = p.id === activeProject?.id
          return (
            <li key={p.id}>
              <div
                className={`group flex items-start gap-1 rounded-xl px-2.5 py-2 transition ${
                  active
                    ? 'bg-brand-50 ring-1 ring-brand-200 dark:bg-brand-950/40 dark:ring-brand-900'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => {
                    setActiveId(p.id)
                    setDrawerOpen(false)
                  }}
                >
                  <span
                    className={`block truncate text-[13px] font-semibold ${
                      active ? 'text-brand-800 dark:text-brand-200' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {p.title.trim() || (isProjectEmpty(p) ? '새 프로젝트' : '제목 없는 발명')}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    {formatDateTime(p.updatedAt)}
                    {p.spec ? ' · 명세서' : p.analysis ? ' · 분석완료' : ''}
                  </span>
                </button>
                <button
                  type="button"
                  className="rounded-md p-1 text-slate-300 opacity-0 transition hover:bg-white hover:text-rose-600 focus:opacity-100 group-hover:opacity-100 dark:hover:bg-slate-800"
                  aria-label="프로젝트 삭제"
                  title="삭제"
                  onClick={() => deleteProject(p.id)}
                >
                  <IconClose className="h-3 w-3" />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
        입력 내용은 이 브라우저에 자동 저장됩니다. 브라우저 데이터를 지우면 함께 삭제되니, 완성된 명세서는 파일로
        내려받아 두세요.
      </div>
    </div>
  )

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85 print:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-lg text-white shadow-sm">
            <IconLightbulb className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              어플 특허 출원 보조도구
            </h1>
            <p className="hidden truncate text-[11px] text-slate-500 dark:text-slate-400 sm:block">
              아이디어 정리 → 선행기술 검색·차별점 → 명세서·청구항 초안
            </p>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <span className="hidden sm:inline-flex">
              <KeyBadge hasKey={hasKey} />
            </span>
            <button type="button" className="btn-secondary px-2.5 py-1.5 text-xs" onClick={() => setSettingsOpen(true)}>
              <IconGear />
              <span className="hidden sm:inline">API 설정</span>
            </button>
            <button
              type="button"
              className="btn-ghost px-2 py-1.5 text-base"
              onClick={() =>
                setSettings((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }))
              }
              aria-label={settings.theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
              title={settings.theme === 'dark' ? '라이트 모드' : '다크 모드'}
            >
              {settings.theme === 'dark' ? <IconSun className="h-5 w-5" /> : <IconMoon className="h-5 w-5" />}
            </button>
            <button
              type="button"
              className="btn-ghost px-2 py-1.5 text-base lg:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="프로젝트 목록 열기"
            >
              <IconMenu />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-5 sm:px-6 sm:py-7">
        <aside className="hidden w-64 shrink-0 lg:block print:hidden">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            {projectList}
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {!activeProject ? (
            <Welcome onCreate={createNew} onExample={loadExample} onOpenSettings={() => setSettingsOpen(true)} />
          ) : (
            <>
              {/* 모바일 프로젝트 바 */}
              <div className="mb-4 flex items-center gap-2 lg:hidden print:hidden">
                <select
                  className="input-base py-2 text-[13px]"
                  value={activeProject.id}
                  onChange={(e) => setActiveId(e.target.value)}
                  aria-label="프로젝트 선택"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title.trim() || '제목 없는 발명'}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn-primary shrink-0 px-3 py-2 text-xs" onClick={createNew}>
                  + 새로
                </button>
              </div>

              {/* 단계 이동 */}
              <nav aria-label="진행 단계" className="mb-5 print:hidden">
                <ol className="grid grid-cols-3 gap-2">
                  {STEP_META.map((s) => {
                    const active = step === s.key
                    const done = stepDone[s.doneKey]
                    return (
                      <li key={s.key}>
                        <button
                          type="button"
                          onClick={() => setStep(s.key)}
                          aria-current={active ? 'step' : undefined}
                          className={`flex h-full w-full flex-col gap-1 rounded-xl border px-3 py-2.5 text-left transition ${
                            active
                              ? 'border-brand-500 bg-white shadow-card ring-1 ring-brand-500/20 dark:border-brand-600 dark:bg-slate-900'
                              : 'border-slate-200 bg-white/60 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                active
                                  ? 'bg-brand-600 text-white'
                                  : done
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {done && !active ? <IconCheck className="h-3 w-3" /> : s.key}
                            </span>
                            <span
                              className={`truncate text-[12.5px] font-bold ${
                                active ? 'text-brand-800 dark:text-brand-200' : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <span className="hidden sm:inline">STEP {s.key}. </span>
                              {s.short}
                            </span>
                          </span>
                          <span className="hidden truncate text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                            {s.desc}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ol>
              </nav>

              <div key={activeProject.id}>
                {step === 1 && (
                  <Step1 project={activeProject} onChange={updateProject} onNext={() => setStep(2)} />
                )}
                {step === 2 && (
                  <Step2
                    project={activeProject}
                    settings={settings}
                    onChange={updateProject}
                    onNext={() => setStep(3)}
                    onOpenSettings={() => setSettingsOpen(true)}
                    notify={notify}
                  />
                )}
                {step === 3 && (
                  <Step3
                    project={activeProject}
                    settings={settings}
                    onChange={updateProject}
                    onOpenSettings={() => setSettingsOpen(true)}
                    notify={notify}
                  />
                )}
              </div>
            </>
          )}
        </main>
      </div>

      <footer className="mx-auto max-w-7xl px-4 pb-8 text-center text-[11px] leading-relaxed text-slate-400 sm:px-6 print:hidden">
        AI가 만든 초안은 참고 자료입니다. 출원 전 변리사 검토를 권합니다. · API 키와 프로젝트 데이터는 이 브라우저에만
        저장됩니다.
      </footer>

      {/* 모바일 프로젝트 서랍 */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            role="presentation"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col bg-white p-4 shadow-2xl dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">프로젝트</span>
              <button type="button" className="btn-ghost px-2 py-1" onClick={() => setDrawerOpen(false)} aria-label="닫기">
                <IconClose className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{projectList}</div>
          </div>
        </div>
      )}

      <ApiSettings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={setSettings}
        notify={notify}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}

function Welcome({
  onCreate,
  onExample,
  onOpenSettings,
}: {
  onCreate: () => void
  onExample: () => void
  onOpenSettings: () => void
}) {
  return (
    <div className="surface overflow-hidden">
      <div className="border-b border-slate-200 bg-gradient-to-br from-brand-50 via-white to-white px-6 py-10 dark:border-slate-800 dark:from-brand-950/40 dark:via-slate-900 dark:to-slate-900 sm:px-10">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-300">Patent Draft Assistant</p>
        <h2 className="mt-2 text-2xl font-extrabold leading-snug text-slate-900 dark:text-slate-50 sm:text-3xl">
          앱 아이디어를 특허 출원 서류로
          <br className="hidden sm:block" /> 한 화면에서 정리합니다
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          발명의 명칭과 기능을 적으면 선행기술 검색식과 차별점 분석을 만들고, 한국 특허청 양식의 명세서·청구항 초안까지
          작성합니다. 입력 내용은 이 브라우저에 자동 저장됩니다.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="btn-primary px-4 py-2.5" onClick={onCreate}>
            새 프로젝트 시작
          </button>
          <button type="button" className="btn-secondary px-4 py-2.5" onClick={onExample}>
            예시로 먼저 둘러보기
          </button>
        </div>
      </div>
      <div className="grid gap-4 px-6 py-6 sm:grid-cols-3 sm:px-10">
        {[
          {
            icon: '①',
            title: '아이디어 정리',
            desc: '발명의 명칭, 기존 문제, 핵심 기능, 입력→처리→출력 흐름을 차례로 정리합니다.',
          },
          {
            icon: '②',
            title: '선행기술 검색',
            desc: '국문·영문 키워드, IPC 분류, KIPRIS 검색식을 만들고 유사 특허와의 차별점을 분석합니다.',
          },
          {
            icon: '③',
            title: '명세서 초안',
            desc: '10개 항목 명세서와 독립항·종속항 청구항을 만들고 Word·Markdown으로 내려받습니다.',
          },
        ].map((c) => (
          <div key={c.title} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <span className="text-lg font-bold text-brand-600 dark:text-brand-300">{c.icon}</span>
            <h3 className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-200">{c.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{c.desc}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-6 py-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:px-10">
        <span>AI 기능을 쓰려면 OpenAI API 키가 필요합니다. (없어도 프롬프트 복사로 사용 가능)</span>
        <button type="button" className="font-semibold text-brand-600 underline underline-offset-2" onClick={onOpenSettings}>
          API 설정 →
        </button>
      </div>
    </div>
  )
}
