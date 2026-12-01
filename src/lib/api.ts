const ENDPOINT = 'https://api.openai.com/v1/chat/completions'
const TIMEOUT_MS = 120_000

export class ApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export interface ChatOptions {
  apiKey: string
  model: string
  system: string
  user: string
  /** true 면 response_format=json_object 로 호출합니다. */
  json?: boolean
  temperature?: number
  maxTokens?: number
}

interface ChatChoice {
  message?: { content?: string | null }
}

interface ChatResponse {
  choices?: ChatChoice[]
  error?: { message?: string; type?: string; code?: string }
}

function friendlyError(status: number, detail: string): string {
  if (status === 401) return 'API 키가 올바르지 않습니다. [API 설정]에서 키를 다시 확인해 주세요.'
  if (status === 429) return '요청 한도 또는 결제 한도에 걸렸습니다. OpenAI 계정의 사용량·크레딧을 확인해 주세요.'
  if (status === 404) return '선택한 모델을 사용할 수 없습니다. [API 설정]에서 모델을 바꿔 주세요.'
  if (status >= 500) return 'OpenAI 서버에서 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
  return detail || `요청이 실패했습니다. (HTTP ${status})`
}

export async function chat(opts: ChatOptions): Promise<string> {
  const apiKey = opts.apiKey.trim()
  if (!apiKey) throw new ApiError('API 키가 설정되지 않았습니다.')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  let res: Response
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: opts.model,
        temperature: opts.temperature ?? 0.4,
        ...(opts.maxTokens ? { max_tokens: opts.maxTokens } : {}),
        ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: opts.system },
          { role: 'user', content: opts.user },
        ],
      }),
      signal: controller.signal,
    })
  } catch (err) {
    clearTimeout(timer)
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('응답이 너무 오래 걸려 요청을 중단했습니다. 다시 시도해 주세요.')
    }
    throw new ApiError(
      'OpenAI 서버에 연결하지 못했습니다. 인터넷 연결을 확인하고, 사내망·광고 차단 확장 프로그램이 api.openai.com 을 막고 있지 않은지 확인해 주세요.',
    )
  }
  clearTimeout(timer)

  const text = await res.text()
  let data: ChatResponse = {}
  try {
    data = text ? (JSON.parse(text) as ChatResponse) : {}
  } catch {
    /* JSON 이 아닌 응답 */
  }

  if (!res.ok) {
    throw new ApiError(friendlyError(res.status, data.error?.message || text.slice(0, 300)), res.status)
  }

  const content = data.choices?.[0]?.message?.content
  if (!content || !content.trim()) {
    throw new ApiError('모델이 빈 응답을 보냈습니다. 다시 시도해 주세요.')
  }
  return content.trim()
}

/** 연결 테스트: 아주 짧은 요청으로 키·모델·네트워크를 함께 확인합니다. */
export async function testConnection(apiKey: string, model: string): Promise<string> {
  const started = Date.now()
  await chat({
    apiKey,
    model,
    system: 'You are a helpful assistant.',
    user: 'Reply with exactly: OK',
    maxTokens: 5,
    temperature: 0,
  })
  const seconds = ((Date.now() - started) / 1000).toFixed(1)
  return `연결 성공 (${model}, ${seconds}초)`
}

/** 모델 응답에서 JSON 을 최대한 관대하게 꺼냅니다. */
export function parseJsonLoose<T>(raw: string): T {
  const cleaned = raw
    .replace(/^\uFEFF/, '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
  try {
    return JSON.parse(cleaned) as T
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T
    }
    throw new ApiError('모델 응답을 해석하지 못했습니다. 다시 한 번 생성해 주세요.')
  }
}
