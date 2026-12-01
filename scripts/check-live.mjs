import { chromium } from 'playwright-core'

const URL = 'https://soyx6539.github.io/app-patent-helper/'
const b = await chromium.launch({
  executablePath: '/workspace/work/tools/chrome/chrome-headless-shell-linux64/chrome-headless-shell',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--hide-scrollbars'],
})
const page = await b.newPage({ viewport: { width: 1366, height: 900 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' })
const errs = []
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message))
page.on('requestfailed', (r) => errs.push('failed: ' + r.url()))

await page.goto(URL, { waitUntil: 'networkidle' })
const title = await page.title()
const heading = await page.getByRole('heading', { name: '어플 특허 출원 보조도구' }).first().isVisible()
await page.getByRole('button', { name: '예시로 먼저 둘러보기' }).click()
await page.waitForSelector('text=STEP 1. 내 앱 아이디어 입력')
const step1 = await page.locator('#title').inputValue()
await page.locator('nav[aria-label="진행 단계"] button').nth(1).click()
await page.waitForSelector('text=KIPRIS 검색식')
await page.locator('nav[aria-label="진행 단계"] button').nth(2).click()
await page.waitForSelector('text=【청구항】')
const specOk = await page.getByText('【청구항】').first().isVisible()

await page.locator('[role="status"]').first().waitFor({ state: 'detached', timeout: 6000 }).catch(() => {})
await page.addStyleTag({ content: '.sticky{position:static !important} *{animation:none !important; transition:none !important}' })
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: '/workspace/work/shots/patent/16-github-pages-live.png', fullPage: true })
console.log(JSON.stringify({ url: URL, title, heading, step1, specOk, errors: errs }, null, 2))
await b.close()
