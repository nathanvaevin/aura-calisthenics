// The stills of the research experience (src/features/research): each world being sketched at its last stage, with
// each of the two characters, taken from the worlds as the app draws them. Run with the app running (npm run dev):
//   npm run research:stills            every world
//   npm run research:stills -- flow    some of them
// A test fails while a world has no still, so run this after a universe is added or its place changes.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const BASE = process.env.BASE ?? 'http://localhost:5173/'
const OUT = fileURLToPath(new URL('../public/research/', import.meta.url))
mkdirSync(OUT, { recursive: true })
const only = process.argv.slice(2)

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const context = await browser.newContext({ viewport: { width: 600, height: 800 }, deviceScaleFactor: 1 })
// Nothing is sent anywhere while stills are taken.
await context.route(/supabase\.co/, (r) => r.abort())
const page = await context.newPage()
const errors = []
page.on('console', (m) => { if (/THREE\.WebGLProgram|Shader Error|ERROR:/i.test(m.text())) errors.push(m.text().slice(0, 300)) })

await page.goto(`${BASE}why?still=list`)
const ids = JSON.parse(await page.locator('[data-world-ids]').innerText()).filter((id) => !only.length || only.includes(id))
for (const id of ids) {
  for (const c of ['female', 'male']) {
    await page.goto(`${BASE}why?still=${id}&c=${c}`)
    await page.waitForFunction(() => window.__player, null, { timeout: 30000 })
    await page.waitForTimeout(3800)
    await page.screenshot({ path: `${OUT}${id}-${c}.jpg`, type: 'jpeg', quality: 80 })
    console.log(`${id}-${c}.jpg`)
  }
}
await browser.close()
if (errors.length) { console.error([...new Set(errors)].join('\n')); process.exit(1) }
console.log(`${ids.length * 2} stills in public/research/`)
