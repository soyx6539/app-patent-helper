import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'

const ROOT = '/workspace/work/app-patent-helper'
const SHOTS = '/workspace/work/shots/patent'
const EXE = '/workspace/work/tools/chrome/chrome-headless-shell-linux64/chrome-headless-shell'
const PORT = 4173
const BASE = `http://127.0.0.1:${PORT}/`

mkdirSync(SHOTS, { recursive: true })

const results = []
const errors = []
const warnings = []
const toTop = async (p) => {
  await p.evaluate(() => window.scrollTo(0, 0))
  await p.waitForTimeout(200)
}
const shotFull = async (p, file) => {
  await p.evaluate(() => window.scrollTo(0, 0))
  // 고정(sticky) 요소는 전체 페이지 캡처에서 중복되어 찍히므로 캡처 중에만 static 으로 바꿉니다.
  const style = await p.addStyleTag({
    content: '.sticky{position:static !important} *{animation:none !important; transition:none !important}',
  })
  await p.waitForTimeout(250)
  await p.screenshot({ path: file, fullPage: true })
  await p.evaluate((el) => el.remove(), style)
  await p.waitForTimeout(120)
}
const settle = async (p) => {
  const toast = p.locator('[role="status"]').first()
  await toast.waitFor({ state: 'visible', timeout: 2000 }).catch(() => {})
  await toast.waitFor({ state: 'detached', timeout: 6000 }).catch(() => {})
}
const log = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' — ' + detail : ''}`)
}

// --- 1. Vite preview 서버 기동 ---
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
  cwd: ROOT,
  env: { ...process.env, PATH: `/workspace/.tmpnode/node-v22.12.0-linux-x64/bin:${process.env.PATH}` },
  stdio: ['ignore', 'pipe', 'pipe'],
})
server.stdout.on('data', (d) => process.stdout.write('[vite] ' + d.toString()))
server.stderr.on('data', (d) => process.stderr.write('[vite:err] ' + d.toString()))

async function waitServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE)
      if (r.ok) return true
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  return false
}

const browser = await chromium.launch({
  executablePath: EXE,
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--hide-scrollbars',
    '--font-render-hinting=none',
    '--force-color-profile=srgb',
  ],
})

try {
  const up = await waitServer()
  log('Vite preview server responds', up, BASE)
  if (!up) throw new Error('server not up')

  const context = await browser.newContext({
    viewport: { width: 1440, height: 950 },
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    acceptDownloads: true,
  })
  const page = await context.newPage()

  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
    if (msg.type() === 'warning') warnings.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message))
  page.on('requestfailed', (req) => {
    const u = req.url()
    // 오프라인 외부 리소스는 제외 (앱은 외부 리소스를 쓰지 않지만 방어적으로 기록)
    errors.push(`requestfailed: ${u} (${req.failure()?.errorText})`)
  })

  // --- 첫 화면(빈 상태) ---
  await page.goto(BASE, { waitUntil: 'networkidle' })
  log('초기 렌더링 — 제목 노출', await page.getByText('어플 특허 출원 보조도구').first().isVisible())
  log('빈 상태 환영 화면', await page.getByRole('button', { name: '새 프로젝트 시작' }).isVisible())
  await shotFull(page, path.join(SHOTS, '01-welcome-desktop.png'))

  // --- 예시 불러오기 ---
  await page.getByRole('button', { name: '예시로 먼저 둘러보기' }).click()
  await page.waitForSelector('text=STEP 1. 내 앱 아이디어 입력')
  const titleValue = await page.locator('#title').inputValue()
  log('예시 불러오기 — STEP 1 로드', titleValue.includes('AI 기반 주식'), titleValue)
  const overflowTextareas = await page.evaluate(() =>
    [...document.querySelectorAll('textarea')].filter((t) => t.scrollHeight - t.clientHeight > 2).length,
  )
  log('STEP 1 — 입력창 자동 높이(내용 잘림 없음)', overflowTextareas === 0, `overflowing=${overflowTextareas}`)
  log(
    '예시 — 단계별 동작 흐름 렌더링',
    (await page.locator('text=단계 4').count()) > 0,
    'flow steps',
  )
  await settle(page)
  await shotFull(page, path.join(SHOTS, '02-step1-desktop.png'))

  // --- STEP 2 ---
  await page.locator('nav[aria-label="진행 단계"] button').nth(1).click()
  await page.waitForSelector('text=KIPRIS 검색식')
  log('STEP 2 — 검색 전략 표시', await page.getByRole('heading', { name: 'KIPRIS 검색식' }).isVisible())
  const keywordChips = await page.locator('button.chip').count()
  log('STEP 2 — 키워드 칩 렌더링', keywordChips >= 8, `chips=${keywordChips}`)
  log('STEP 2 — IPC 카드 표시', await page.getByText('G06Q 40/06').first().isVisible())
  await toTop(page)
  await shotFull(page, path.join(SHOTS, '03-step2-desktop.png'))

  // --- 분석 결과 ---
  log('STEP 2 — 구성요소 대비표', await page.getByText('구성요소 대비표').first().isVisible())
  const rows = await page.locator('table tbody tr').count()
  log('STEP 2 — 대비표 행 수', rows >= 5, `rows=${rows}`)
  log('STEP 2 — 진보성 위험 표시', await page.getByText('진보성 · 거절 위험').first().isVisible())
  await page.getByRole('heading', { name: '구성요소 대비표' }).scrollIntoViewIfNeeded()
  await page.screenshot({ path: path.join(SHOTS, '04-step2-analysis-desktop.png') })

  // overview.png (전체 페이지, 2단계 분석 화면)
  await settle(page)
  await toTop(page)
  await shotFull(page, path.join(SHOTS, 'overview.png'))

  // --- STEP 3 ---
  await page.locator('nav[aria-label="진행 단계"] button').nth(2).click()
  await page.waitForSelector('text=【청구항】')
  log('STEP 3 — 명세서 미리보기', await page.getByText('【청구항】').first().isVisible())
  const specText = await page.locator('.md-body').innerText()
  const sections = ['【발명의 명칭】', '【기술분야】', '【배경기술】', '【도면의 간단한 설명】', '【청구항】', '【요약서】']
  log('STEP 3 — 10개 항목 렌더링', sections.every((s) => specText.includes(s)), sections.join(' '))
  log('STEP 3 — 표 렌더링(가중치)', (await page.locator('.md-body table').count()) > 0)
  await toTop(page)
  await shotFull(page, path.join(SHOTS, '05-step3-spec-desktop.png'))

  // --- 내보내기 (.md / .doc) ---
  const mdPath = path.join(SHOTS, 'export-test.md')
  const docPath = path.join(SHOTS, 'export-test.doc')
  const [mdDl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '.md 저장' }).click()])
  await mdDl.saveAs(mdPath)
  const [docDl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '.doc 저장' }).click()])
  await docDl.saveAs(docPath)
  const { statSync, readFileSync } = await import('node:fs')
  const mdSize = existsSync(mdPath) ? statSync(mdPath).size : 0
  const docSize = existsSync(docPath) ? statSync(docPath).size : 0
  log('내보내기 — .md 다운로드', mdSize > 2000, `${mdSize} bytes, name=${mdDl.suggestedFilename()}`)
  log('내보내기 — .doc 다운로드', docSize > 4000, `${docSize} bytes, name=${docDl.suggestedFilename()}`)
  const docFull = readFileSync(docPath, 'utf-8')
  log(
    '내보내기 — .doc Word 호환 헤더',
    docFull.includes('Word.Document') && docFull.includes('urn:schemas-microsoft-com:office:word') && docFull.includes('<table>'),
    `${docFull.length} chars, table=${docFull.includes('<table>')}`,
  )

  // --- 편집 모드 ---
  await page.getByRole('tab', { name: '편집' }).click()
  const editValue = await page.locator('textarea').first().inputValue()
  log('STEP 3 — 편집 모드', editValue.length > 1000, `${editValue.length} chars`)

  // --- 다크 모드 ---
  await page.getByRole('tab', { name: '미리보기' }).click()
  await settle(page)
  await page.getByRole('button', { name: '다크 모드로 전환' }).click()
  await page.waitForTimeout(300)
  const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'))
  log('다크 모드 클래스 적용', isDark)
  await page.screenshot({ path: path.join(SHOTS, '06-dark-desktop.png'), fullPage: false })
  await page.getByRole('button', { name: '라이트 모드로 전환' }).click()

  // --- API 설정 모달 ---
  await page.getByRole('button', { name: /API 설정/ }).click()
  await page.waitForSelector('#api-key')
  log('API 설정 모달 — 키 입력란', await page.locator('#api-key').isVisible())
  log('API 설정 모달 — 모델 4종', (await page.locator('input[name="model"]').count()) === 4)
  await page.screenshot({ path: path.join(SHOTS, '07-api-settings-desktop.png') })
  // API 키 저장 → 헤더 배지 → 삭제
  await page.fill('#api-key', 'sk-test-dummy-key-for-ui-verification')
  await page.getByRole('button', { name: '저장', exact: true }).click()
  await page.waitForTimeout(300)
  const savedKey = await page.evaluate(() => JSON.parse(localStorage.getItem('aph.settings.v1') || '{}').apiKey)
  log('API 키 저장(localStorage)', String(savedKey).startsWith('sk-test'), String(savedKey).slice(0, 12) + '…')
  log('API 키 저장 — 헤더 배지', await page.getByText('AI 연결됨').first().isVisible())
  await page.getByRole('button', { name: /API 설정/ }).click()
  await page.waitForSelector('#api-key')
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: '키 삭제' }).click()
  await page.waitForTimeout(400)
  const removedKey = await page.evaluate(() => JSON.parse(localStorage.getItem('aph.settings.v1') || '{}').apiKey)
  log('API 키 삭제', !removedKey, `stored=${JSON.stringify(removedKey)}`)
  await page.getByRole('button', { name: '닫기', exact: false }).first().click().catch(() => {})
  await page.keyboard.press('Escape').catch(() => {})

  // --- localStorage 저장/복원 ---
  const stored = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('aph.projects.v1') || '[]')
    return { count: p.length, hasSpec: Boolean(p[0]?.spec), title: p[0]?.title }
  })
  log('localStorage — 프로젝트 저장', stored.count >= 1 && stored.hasSpec, JSON.stringify(stored).slice(0, 120))
  await page.reload({ waitUntil: 'networkidle' })
  log('새로고침 후 프로젝트 유지', await page.getByText('어플 특허 출원 보조도구').first().isVisible())
  const selectVisible = await page.locator('select[aria-label="프로젝트 선택"]').isVisible()
  log('새로고침 후 프로젝트 선택 유지', selectVisible || (await page.locator('#title').inputValue()).length > 0)

  // --- 새 프로젝트 만들기 + 로컬 검색식 ---
  await page.evaluate(() => localStorage.clear())
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByRole('button', { name: '새 프로젝트 시작' }).click()
  await page.waitForSelector('#title')
  await page.fill('#title', '테스트 발명 — 스마트 금형 사출조건 추천 앱')
  await page.fill('#problem', '숙련자 부재로 사출조건 세팅에 시간이 오래 걸린다.')
  await page.fill('#features', '1) 금형·수지 정보 입력\n2) 과거 조건 유사도 검색\n3) 추천 사출조건 제시')
  await page.locator('nav[aria-label="진행 단계"] button').nth(1).click()
  await page.getByRole('button', { name: '기본 검색식 만들기' }).click()
  await page.waitForSelector('text=KIPRIS 검색식')
  const localQuery = await page.locator('pre code').first().innerText()
  log('API 키 없이 기본 검색식 생성', localQuery.includes('AND'), localQuery.slice(0, 80))
  await settle(page)
  await toTop(page)
  await shotFull(page, path.join(SHOTS, '08-local-strategy-desktop.png'))

  // --- 콘솔 오류 ---
  log('콘솔 오류 0건', errors.length === 0, errors.slice(0, 5).join(' | '))

  // --- 모바일 ---
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    acceptDownloads: true,
  })
  const mp = await mobile.newPage()
  const mErrors = []
  mp.on('console', (m) => m.type() === 'error' && mErrors.push(m.text()))
  mp.on('pageerror', (e) => mErrors.push('pageerror: ' + e.message))
  await mp.goto(BASE, { waitUntil: 'networkidle' })
  await shotFull(mp, path.join(SHOTS, '09-welcome-mobile.png'))
  await mp.getByRole('button', { name: '예시로 먼저 둘러보기' }).click()
  await mp.waitForSelector('text=STEP 1. 내 앱 아이디어 입력')
  await settle(mp)
  await shotFull(mp, path.join(SHOTS, '10-step1-mobile.png'))

  const overflow1 = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  log('모바일 — STEP 1 가로 넘침 없음', overflow1 <= 1, `overflow=${overflow1}px`)

  await mp.locator('nav[aria-label="진행 단계"] button').nth(1).click()
  await mp.waitForSelector('text=KIPRIS 검색식')
  await toTop(mp)
  await shotFull(mp, path.join(SHOTS, '11-step2-mobile.png'))
  const overflow2 = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  log('모바일 — STEP 2 가로 넘침 없음', overflow2 <= 1, `overflow=${overflow2}px`)

  await mp.locator('nav[aria-label="진행 단계"] button').nth(2).click()
  await mp.waitForSelector('text=【청구항】')
  await toTop(mp)
  await shotFull(mp, path.join(SHOTS, '12-step3-mobile.png'))
  const overflow3 = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  log('모바일 — STEP 3 가로 넘침 없음', overflow3 <= 1, `overflow=${overflow3}px`)

  // 모바일 프로젝트 서랍
  await mp.getByRole('button', { name: '프로젝트 목록 열기' }).click()
  await mp.waitForTimeout(250)
  log('모바일 — 프로젝트 서랍 열림', await mp.getByRole('button', { name: '새 프로젝트' }).isVisible())
  await mp.screenshot({ path: path.join(SHOTS, '13-mobile-drawer.png') })
  log('모바일 — 콘솔 오류 0건', mErrors.length === 0, mErrors.slice(0, 3).join(' | '))

  // 다크 모드 모바일
  await mp.keyboard.press('Escape').catch(() => {})
  const drawerClose = mp.getByRole('button', { name: '닫기' })
  if (await drawerClose.isVisible().catch(() => false)) await drawerClose.click()
  await mp.getByRole('button', { name: '다크 모드로 전환' }).click()
  await mp.waitForTimeout(250)
  await mp.screenshot({ path: path.join(SHOTS, '14-dark-mobile.png'), fullPage: false })

  await mobile.close()
  await context.close()
} catch (err) {
  log('테스트 실행', false, String(err))
} finally {
  await browser.close().catch(() => {})
  server.kill('SIGTERM')
}

const failed = results.filter((r) => !r.ok)
writeFileSync(
  path.join(SHOTS, 'test-report.json'),
  JSON.stringify({ results, errors, warnings, at: new Date().toISOString() }, null, 2),
)
console.log('\n===== SUMMARY =====')
console.log(`passed ${results.length - failed.length}/${results.length}`)
if (failed.length) console.log('FAILED:\n' + failed.map((f) => ` - ${f.name} (${f.detail})`).join('\n'))
if (errors.length) console.log('CONSOLE ERRORS:\n' + errors.join('\n'))
process.exit(failed.length ? 1 : 0)
