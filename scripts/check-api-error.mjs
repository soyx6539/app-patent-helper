import { chromium } from 'playwright-core'

const URL = 'https://soyx6539.github.io/app-patent-helper/'
const b = await chromium.launch({
  executablePath: '/workspace/work/tools/chrome/chrome-headless-shell-linux64/chrome-headless-shell',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--hide-scrollbars'],
})
const page = await b.newPage({ viewport: { width: 1280, height: 900 }, locale: 'ko-KR' })
const errs = []
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message))

await page.goto(URL, { waitUntil: 'networkidle' })
// 잘못된 키를 넣고 브라우저→OpenAI 직접 호출 경로와 오류 처리를 확인합니다.
await page.getByRole('button', { name: 'API 설정', exact: true }).click()
await page.waitForSelector('#api-key')
await page.fill('#api-key', 'sk-invalid-key-for-error-path-test')
await page.getByRole('button', { name: '저장', exact: true }).click()

await page.getByRole('button', { name: '예시로 먼저 둘러보기' }).click()
await page.waitForSelector('text=STEP 1. 내 앱 아이디어 입력')
await page.locator('nav[aria-label="진행 단계"] button').nth(2).click()
await page.waitForSelector('text=【청구항】')
await page.getByRole('button', { name: 'AI로 명세서 초안 만들기' }).click()

const banner = await page
  .locator('text=API 키가 올바르지 않습니다')
  .first()
  .waitFor({ state: 'visible', timeout: 45000 })
  .then(() => true)
  .catch(() => false)
const bannerText = banner ? await page.locator('text=API 키가 올바르지 않습니다').first().innerText() : ''
console.log(JSON.stringify({ invalidKeyErrorShown: banner, bannerText, errs }, null, 2))
await b.close()
