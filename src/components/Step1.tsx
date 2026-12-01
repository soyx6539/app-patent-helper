import type { Project } from '../types'
import { newFlowStep } from '../lib/storage'
import AutoTextarea from './AutoTextarea'

interface Props {
  project: Project
  onChange: (patch: Partial<Project>) => void
  onNext: () => void
}

const HINTS = {
  title: '앱이 하는 일을 한 문장으로. 예) "AI 기반 주식 진입 시점 진단 점수 제공 애플리케이션"',
  problem: '지금 시장에 있는 앱·서비스가 무엇을 못 해 주는지, 사용자가 어디서 불편한지 구체적으로 적을수록 명세서 배경기술이 좋아집니다.',
  features: '번호를 매겨 나열하면 청구항 구성요소로 나누기 쉽습니다. "무엇을(대상) 어떻게(처리) 해서 무엇을 준다(결과)" 형태로 적어 보세요.',
  differentiators: '비슷한 앱과 무엇이 다른지, 기술적으로 어떤 구성·동작이 새롭다고 보는지 적어 주세요. 청구항의 핵심 특징이 됩니다.',
}

export default function Step1({ project, onChange, onNext }: Props) {
  const updateFlow = (id: string, patch: Partial<{ input: string; process: string; output: string }>) => {
    onChange({ flow: project.flow.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
  }

  const addFlow = () => onChange({ flow: [...project.flow, newFlowStep()] })

  const removeFlow = (id: string) => {
    if (project.flow.length <= 1) {
      onChange({ flow: [newFlowStep()] })
      return
    }
    onChange({ flow: project.flow.filter((s) => s.id !== id) })
  }

  const filled = (v: string) => v.trim().length > 0
  const completed = [project.title, project.problem, project.features, project.differentiators].filter(filled).length

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">STEP 1. 내 앱 아이디어 입력</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            적어 주신 내용이 이후 검색 전략·차별점 분석·명세서 초안의 재료가 됩니다. 입력하는 즉시 자동 저장됩니다.
          </p>
        </div>
        <span className="chip">기본 항목 {completed}/4 입력됨</span>
      </header>

      {/* 발명의 명칭 */}
      <section className="surface p-5">
        <label className="field-label" htmlFor="title">
          발명의 명칭 <span className="text-brand-600">(가칭)</span>
        </label>
        <input
          id="title"
          className="input-base"
          placeholder="예) AI 기반 주식 진입 시점 진단 점수 제공 애플리케이션"
          value={project.title}
          maxLength={120}
          onChange={(e) => onChange({ title: e.target.value })}
        />
        <p className="field-hint">{HINTS.title}</p>
      </section>

      {/* 배경 */}
      <section className="surface p-5">
        <label className="field-label" htmlFor="problem">
          해결하려는 기존 문제 <span className="font-normal text-slate-400">(배경)</span>
        </label>
        <AutoTextarea
          id="problem"
          minHeight={132}
          className="input-base"
          rows={5}
          placeholder={`예)\n- 개인 투자자는 감정에 휘둘려 매수·매도 시점을 놓친다.\n- 기존 증권 앱은 시세와 차트만 보여 줄 뿐 진입 판단을 점수로 제시하지 않는다.\n- 유료 리딩은 근거가 없어 신뢰하기 어렵다.`}
          value={project.problem}
          onChange={(e) => onChange({ problem: e.target.value })}
        />
        <p className="field-hint">{HINTS.problem}</p>
      </section>

      {/* 핵심 기능 */}
      <section className="surface p-5">
        <label className="field-label" htmlFor="features">
          핵심 기능
        </label>
        <AutoTextarea
          id="features"
          minHeight={148}
          className="input-base"
          rows={6}
          placeholder={`예)\n1) 관심 종목의 시세·거래량·변동성 자동 수집\n2) 투자 성향별 가중치로 0~100점 진입 점수 산정\n3) 점수 근거를 항목별로 설명\n4) 위험 신호 감지 시 점수 상한 제한\n5) 기준 점수 초과 시 푸시 알림`}
          value={project.features}
          onChange={(e) => onChange({ features: e.target.value })}
        />
        <p className="field-hint">{HINTS.features}</p>
      </section>

      {/* 동작 흐름 */}
      <section className="surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="field-label mb-0">
              핵심 기능 및 단계별 동작 흐름 <span className="font-normal text-slate-400">(입력 → 처리 → 출력)</span>
            </h3>
            <p className="field-hint">
              한 단계에 입력·처리·출력 중 채우고 싶은 칸만 채워도 됩니다. 이 흐름이 명세서의 순서도(도 2)와 청구항
              단계 구성으로 이어집니다.
            </p>
          </div>
          <button type="button" className="btn-secondary shrink-0" onClick={addFlow}>
            + 단계 추가
          </button>
        </div>

        <ol className="mt-4 space-y-3">
          {project.flow.map((s, idx) => (
            <li
              key={s.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/40"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-brand-700 dark:text-brand-300">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-[11px] dark:bg-brand-900/60">
                    {idx + 1}
                  </span>
                  단계 {idx + 1}
                </span>
                <button
                  type="button"
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-white hover:text-rose-600 dark:hover:bg-slate-800"
                  onClick={() => removeFlow(s.id)}
                  aria-label={`단계 ${idx + 1} 삭제`}
                >
                  삭제
                </button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    입력
                  </label>
                  <AutoTextarea
                    minHeight={64}
                    className="input-base text-[13px]"
                    rows={2}
                    placeholder="사용자가 입력하는 값, 수집하는 데이터"
                    value={s.input}
                    onChange={(e) => updateFlow(s.id, { input: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    처리
                  </label>
                  <AutoTextarea
                    minHeight={64}
                    className="input-base text-[13px]"
                    rows={2}
                    placeholder="앱이 수행하는 계산·판단·변환"
                    value={s.process}
                    onChange={(e) => updateFlow(s.id, { process: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    출력
                  </label>
                  <AutoTextarea
                    minHeight={64}
                    className="input-base text-[13px]"
                    rows={2}
                    placeholder="화면에 보이는 결과, 저장·전송되는 값"
                    value={s.output}
                    onChange={(e) => updateFlow(s.id, { output: e.target.value })}
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 차별 포인트 */}
      <section className="surface p-5">
        <label className="field-label" htmlFor="diff">
          기술적 차별 포인트
        </label>
        <AutoTextarea
          id="diff"
          minHeight={120}
          className="input-base"
          rows={5}
          placeholder={`예)\n1) 투자 성향에 따라 가중치를 바꾸는 개인화 점수화 방식\n2) 위험 필터로 점수 상한을 제한하는 2단계 판정 구조\n3) 점수 근거를 항목별로 보여 주는 설명형 진단`}
          value={project.differentiators}
          onChange={(e) => onChange({ differentiators: e.target.value })}
        />
        <p className="field-hint">{HINTS.differentiators}</p>
      </section>

      {/* 추가 메모 */}
      <details className="surface p-5">
        <summary className="cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-300">
          추가 메모 <span className="font-normal text-slate-400">(선택 · 대상 사용자, 실시 환경, 참고 자료)</span>
        </summary>
        <AutoTextarea
          className="input-base mt-3"
          minHeight={88}
          rows={3}
          placeholder="예) 주 사용자는 30~50대 직장인, 안드로이드 앱 + 웹(PWA)으로 출시 예정"
          value={project.extra}
          onChange={(e) => onChange({ extra: e.target.value })}
        />
      </details>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {completed < 4
            ? '빈 항목이 있어도 다음 단계로 넘어갈 수 있지만, 채울수록 결과가 좋아집니다.'
            : '기본 항목이 모두 입력되었습니다. 다음은 선행기술 검색입니다.'}
        </p>
        <button type="button" className="btn-primary" onClick={onNext}>
          STEP 2. 선행기술 검색으로 →
        </button>
      </div>
    </div>
  )
}
