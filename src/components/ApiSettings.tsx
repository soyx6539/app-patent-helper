import { useEffect, useState } from 'react'
import type { Settings } from '../types'
import { MODELS } from '../types'
import { ApiError, testConnection } from '../lib/api'
import { maskKey } from '../lib/storage'
import { InlineError, Modal, Spinner } from './ui'
import type { ToastTone } from './ui'

interface Props {
  open: boolean
  onClose: () => void
  settings: Settings
  onSave: (next: Settings) => void
  notify: (message: string, tone?: ToastTone) => void
}

export default function ApiSettings({ open, onClose, settings, onSave, notify }: Props) {
  const [apiKey, setApiKey] = useState(settings.apiKey)
  const [model, setModel] = useState(settings.model)
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)

  useEffect(() => {
    if (open) {
      setApiKey(settings.apiKey)
      setModel(settings.model)
      setShowKey(false)
      setTestResult(null)
    }
  }, [open, settings])

  const save = () => {
    onSave({ ...settings, apiKey: apiKey.trim(), model })
    notify(apiKey.trim() ? 'AI 설정을 저장했습니다.' : 'API 키를 삭제하고 AI 연결을 해제했습니다.', 'ok')
    onClose()
  }

  const removeKey = () => {
    if (!window.confirm('저장된 API 키를 이 브라우저에서 삭제할까요?')) return
    setApiKey('')
    setTestResult(null)
    onSave({ ...settings, apiKey: '', model })
    notify('API 키를 삭제했습니다.', 'info')
  }

  const runTest = async () => {
    setTestResult(null)
    if (!apiKey.trim()) {
      setTestResult({ ok: false, message: 'API 키를 먼저 입력해 주세요.' })
      return
    }
    setTesting(true)
    try {
      const message = await testConnection(apiKey.trim(), model)
      setTestResult({ ok: true, message })
    } catch (err) {
      const message = err instanceof ApiError || err instanceof Error ? err.message : '연결 테스트에 실패했습니다.'
      setTestResult({ ok: false, message })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title="API 설정"
      description="OpenAI API 키를 연결하면 검색 전략·차별점 분석·명세서 초안을 앱 안에서 바로 만들 수 있습니다."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="btn-danger px-3 py-1.5 text-xs"
            onClick={removeKey}
            disabled={!settings.apiKey}
            title={settings.apiKey ? '이 브라우저에 저장된 키 삭제' : '저장된 키가 없습니다'}
          >
            키 삭제
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>
              취소
            </button>
            <button type="button" className="btn-primary" onClick={save}>
              저장
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="field-label" htmlFor="api-key">
            OpenAI API 키
            {settings.apiKey && (
              <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                저장됨 · {maskKey(settings.apiKey)}
              </span>
            )}
          </label>
          <div className="flex gap-2">
            <input
              id="api-key"
              className="input-base font-mono text-[13px]"
              type={showKey ? 'text' : 'password'}
              placeholder="sk-..."
              autoComplete="off"
              spellCheck={false}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <button type="button" className="btn-secondary shrink-0 px-3" onClick={() => setShowKey((v) => !v)}>
              {showKey ? '숨기기' : '보기'}
            </button>
          </div>
          <p className="field-hint">
            <a
              className="font-semibold text-brand-600 underline underline-offset-2"
              href="https://platform.openai.com/api-keys"
              target="_blank"
              rel="noreferrer noopener"
            >
              platform.openai.com/api-keys
            </a>
            에서 발급할 수 있습니다.
          </p>
        </div>

        <div>
          <span className="field-label">모델 선택</span>
          <div className="space-y-2">
            {MODELS.map((m) => (
              <label
                key={m.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition ${
                  model === m.id
                    ? 'border-brand-500 bg-brand-50/60 dark:border-brand-600 dark:bg-brand-950/30'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40'
                }`}
              >
                <input
                  type="radio"
                  name="model"
                  className="mt-1 h-4 w-4 accent-brand-600"
                  value={m.id}
                  checked={model === m.id}
                  onChange={() => setModel(m.id)}
                />
                <span>
                  <span className="block font-mono text-sm font-semibold text-slate-800 dark:text-slate-200">{m.label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{m.note}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-950/60 dark:text-slate-400">
          <p className="font-semibold text-slate-700 dark:text-slate-300">키는 이 브라우저에만 저장됩니다</p>
          <p className="mt-1">
            입력한 키는 이 브라우저의 localStorage 에만 저장되고, 앱 서버로 전송되지 않습니다. AI 기능을 쓸 때 브라우저가
            OpenAI(api.openai.com)로 직접 요청합니다. 공용 PC에서는 사용 후 [키 삭제]를 눌러 주세요.
          </p>
          <p className="mt-1">
            OpenAI 사용료는 사용자 계정에 부과됩니다(모델·사용량에 따라 다름). 비용이 걱정되면 gpt-4o-mini 를 권합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-secondary" onClick={runTest} disabled={testing}>
            {testing && <Spinner />}
            {testing ? '확인 중…' : '연결 테스트'}
          </button>
          {testResult && (
            <span
              className={`text-xs font-semibold ${
                testResult.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {testResult.message}
            </span>
          )}
        </div>

        {testResult && !testResult.ok && <InlineError message={testResult.message} />}
      </div>
    </Modal>
  )
}
