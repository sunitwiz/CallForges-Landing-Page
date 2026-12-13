import { join } from 'node:path'
// Usage: node _help/tools/h1lines.mjs <base-url> <path>... with Playwright installed (PLAYWRIGHT_DIR = a folder whose node_modules has @playwright/test).
const EXT = process.env.PLAYWRIGHT_DIR || '.'
const { chromium } = await import(join(EXT, 'node_modules/@playwright/test/index.mjs'))
const base = process.argv[2]
const pages = process.argv.slice(3)
const browser = await chromium.launch({ channel: 'chromium', headless: true })
for (const width of [1280, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  for (const p of pages) {
    await page.goto(base + p, { waitUntil: 'load' })
    await page.evaluate(() => document.fonts.ready)
    const r = await page.evaluate(() => {
      const h = document.querySelector('h1'); if (!h) return null
      const cs = getComputedStyle(h); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.1
      const range = document.createRange(); range.selectNodeContents(h)
      const tops = new Set([...range.getClientRects()].map(r => Math.round(r.top)))
      return { lines: tops.size + "/" + Math.round(h.getBoundingClientRect().height / lh), size: cs.fontSize, text: h.textContent.trim() }
    })
    console.log(width, String(r?.lines).padStart(2), r?.size, p, '|', r?.text)
  }
  await page.close()
}
await browser.close()
