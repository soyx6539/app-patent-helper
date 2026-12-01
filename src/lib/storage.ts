import type { FlowStep, PriorArt, Project, Settings } from '../types'
import { DEFAULT_MODEL } from '../types'

const PROJECTS_KEY = 'aph.projects.v1'
const ACTIVE_KEY = 'aph.activeProject.v1'
const SETTINGS_KEY = 'aph.settings.v1'

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function newFlowStep(partial: Partial<FlowStep> = {}): FlowStep {
  return { id: uid(), input: '', process: '', output: '', ...partial }
}

export function newPriorArt(partial: Partial<PriorArt> = {}): PriorArt {
  return { id: uid(), number: '', title: '', summary: '', claims: '', ...partial }
}

export function createProject(partial: Partial<Project> = {}): Project {
  const now = new Date().toISOString()
  return {
    id: uid(),
    title: '',
    problem: '',
    features: '',
    flow: [newFlowStep()],
    differentiators: '',
    extra: '',
    createdAt: now,
    updatedAt: now,
    priorArts: [],
    ...partial,
  }
}

export function defaultSettings(): Settings {
  return { apiKey: '', model: DEFAULT_MODEL, theme: 'light' }
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/** 저장된 프로젝트를 현재 타입에 맞게 보정합니다(구버전/손상 데이터 방어). */
function normalizeProject(input: unknown): Project | null {
  if (!input || typeof input !== 'object') return null
  const p = input as Partial<Project>
  if (!p.id) return null
  const base = createProject()
  const flow = Array.isArray(p.flow) && p.flow.length > 0
    ? p.flow.map((s) => ({ ...newFlowStep(), ...s, id: s?.id || uid() }))
    : base.flow
  return {
    ...base,
    ...p,
    flow,
    priorArts: Array.isArray(p.priorArts) ? p.priorArts.map((a) => ({ ...newPriorArt(), ...a })) : [],
    spec: typeof p.spec === 'string' ? p.spec : undefined,
  }
}

export function loadProjects(): Project[] {
  if (typeof localStorage === 'undefined') return []
  const raw = safeParse<unknown[]>(localStorage.getItem(PROJECTS_KEY), [])
  if (!Array.isArray(raw)) return []
  return raw.map(normalizeProject).filter((p): p is Project => p !== null)
}

export function saveProjects(projects: Project[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects))
  } catch (err) {
    console.warn('프로젝트 저장 실패', err)
  }
}

export function loadActiveId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY)
  } catch {
    return null
  }
}

export function saveActiveId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_KEY, id)
  } catch {
    /* noop */
  }
}

export function loadSettings(): Settings {
  const raw = safeParse<Partial<Settings>>(localStorage.getItem(SETTINGS_KEY), {})
  return { ...defaultSettings(), ...raw }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch (err) {
    console.warn('설정 저장 실패', err)
  }
}

export function maskKey(key: string): string {
  const trimmed = key.trim()
  if (!trimmed) return ''
  if (trimmed.length <= 10) return `${trimmed.slice(0, 2)}••••`
  return `${trimmed.slice(0, 6)}••••••${trimmed.slice(-4)}`
}

export function isProjectEmpty(p: Project): boolean {
  return !p.title.trim() && !p.problem.trim() && !p.features.trim() && !p.differentiators.trim()
}
