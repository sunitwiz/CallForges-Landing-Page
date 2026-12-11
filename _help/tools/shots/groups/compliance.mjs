import { snapShot } from './_snap.mjs'

const DLG = { css: '[role=dialog]' }
const MAIN = { css: 'main' }

const waitText = (page, t) =>
  page.waitForFunction((s) => document.body.innerText.includes(s), { timeout: 20000 }, t)

async function openCompliance(a, page) {
  await a.nav('/compliance', 1000)
  await waitText(page, 'Carrier registrations')
  await a.sleep(1200)
}

async function scrollTo(a, page, text) {
  await page.evaluate((t) => {
    const e = [...document.querySelectorAll('h2,h3,h4,p,span,div')].find((x) => x.innerText?.trim() === t)
    e?.scrollIntoView({ block: 'start' })
    window.scrollBy(0, -24)
    const m = document.querySelector('main')
    if (m && m.scrollHeight > m.clientHeight) m.scrollTop -= 24
  }, text)
  await a.sleep(600)
}

export const sessions = [
  { opts: { width: 1440, height: 1300 }, shots: [
    { name: 'compliance-center-overview', async run(a, page) {
      await openCompliance(a, page)
      await snapShot(a, page, a.out('compliance-center-overview'), {
        bound: MAIN, parts: [{ t: 'Compliance center', sel: 'h1' }, { t: 'Dial', sel: 'button,a' }, { card: 'Business profile' }], stopAt: { spec: { card: 'Text messaging (A2P 10DLC)' }, gap: 6 },
        marks: [
          { n: 1, spec: [{ t: 'Number verification', sel: 'h2', textRect: true }, { t: 'Some countries verify', starts: true, sel: 'p', textRect: true }], gap: 4 },
          { n: 2, spec: [{ t: 'Carrier registrations', sel: 'h2', textRect: true }, { t: 'US carriers trust', starts: true, sel: 'p', textRect: true }], gap: 4 },
        ],
      })
    } },
    { name: 'verify-a-number-for-another-country-list', async run(a, page) {
      await snapShot(a, page, a.out('verify-a-number-for-another-country-list'), {
        bound: MAIN, parts: [{ t: 'Number verification', sel: 'h2,h3' }, { css: 'tbody tr', nth: 1 }],
        marks: [
          { n: 1, spec: { t: 'Add number', sel: 'button,a' } },
          { n: 2, spec: { t: 'Approved', sel: 'span,div', within: { css: 'tbody tr', nth: 1 } } },
          { n: 3, spec: { t: 'More actions for Summit Solar UK', starts: true } },
        ],
      })
    } },
    { name: 'caller-verification-shaken-stir-card', async run(a, page) {
      await scrollTo(a, page, 'Caller verification (SHAKEN/STIR)')
      const CARD = { card: 'Caller verification (SHAKEN/STIR)' }
      await snapShot(a, page, a.out('caller-verification-shaken-stir-card'), {
        bound: CARD, boundPad: { t: 6, r: 12, b: 12, l: 12 }, fillX: true, fillY: true, pad: 0, stopAt: { spec: { css: 'tbody tr', nth: 3, within: CARD }, gap: 0 },
        marks: [
          { n: 1, spec: [{ t: 'Caller verification (SHAKEN/STIR)', sel: 'h2,h3,h4', textRect: true }, { t: 'Change in Settings', starts: true, sel: 'a,button', up: 1, textRect: true }], gap: 4 },
          { n: 2, spec: { t: 'Not verified', starts: true, sel: 'button,[role=tab]' } },
          { n: 3, spec: { t: 'Turn off', nth: 0 } },
        ],
      })
    } },
    { name: 'register-a-caller-id-name-dialog', async run(a, page) {
      await openCompliance(a, page)
      await a.click({ t: 'Register caller ID name' }, 1200)
      await a.click({ label: 'Display name', within: DLG, ctrl: true }, 300)
      await page.keyboard.type('SUMMIT SOLAR', { delay: 20 })
      await page.evaluate(() => document.activeElement?.blur())
      await a.sleep(400)
      await snapShot(a, page, a.out('register-a-caller-id-name-dialog'), {
        bound: DLG, fillX: true, fillY: true, pad: 0,
        marks: [
          { n: 2, spec: { label: 'Display name', within: DLG }, gap: 2 },
          { n: 3, spec: { label: 'Numbers', within: DLG }, gap: 2 },
          { n: 4, spec: { t: 'Submit for review', within: DLG }, gap: 2 },
        ],
      })
      await a.key('Escape')
    } },
    { name: 'register-phone-number-reputation-dialog', async run(a, page) {
      await openCompliance(a, page)
      await a.click({ t: 'Register numbers' }, 1200)
      await snapShot(a, page, a.out('register-phone-number-reputation-dialog'), {
        bound: DLG, fillX: true, fillY: true, pad: 0,
        marks: [
          { n: 2, spec: { label: 'Use case', within: DLG }, gap: 2 },
          { n: 3, spec: [{ label: 'Employees', within: DLG }, { label: 'Calls per business day', within: DLG }], gap: 2 },
          { n: 4, spec: { label: 'Numbers', within: DLG }, gap: 2 },
          { n: 5, spec: { t: 'Submit for review', within: DLG }, gap: 2 },
        ],
      })
      await a.key('Escape')
    } },
  ] },
  { opts: { width: 1440, height: 1100 }, shots: [
    { name: 'verify-a-number-for-another-country-who', async run(a, page) {
      await a.nav('/numbers?tab=pending', 1000)
      await waitText(page, 'Requested by')
      await a.sleep(800)
      await a.click({ t: 'Edit the Germany local draft', starts: true }, 2500)
      await a.click({ t: 'Who will use it', has: true, sel: 'button,li,a' }, 1500)
      await snapShot(a, page, a.out('verify-a-number-for-another-country-who'), {
        bound: MAIN, boundPad: { l: -1 }, fillX: true, parts: [{ t: 'Add Number', sel: 'h1,h2' }, 'Continue', { t: 'Review', has: true, sel: 'button,li,a' }],
        marks: [
          { n: 1, spec: [{ t: 'Number details', has: true, sel: 'button,li,a' }, { t: 'Review', has: true, sel: 'button,li,a' }] },
          { n: 2, spec: { label: 'Registered as' } },
          { n: 3, spec: 'Continue' },
        ],
      })
    } },
    { name: 'register-your-business-profile-general', async run(a, page) {
      await page.evaluate(() => localStorage.setItem('h3.bpDraft', '1'))
      await page.goto(page.url().replace(/\/numbers.*/, '/compliance'), { waitUntil: 'networkidle0' })
      await waitText(page, 'Carrier registrations')
      await a.sleep(1200)
      await a.click({ t: 'Continue', starts: true, sel: 'button,a' }, 2500)
      await snapShot(a, page, a.out('register-your-business-profile-general'), {
        bound: MAIN, boundPad: { l: -1 }, fillX: true, parts: [{ t: 'Business profile', sel: 'h1,h2' }, 'Next', { t: 'Review', has: true, sel: 'button,li,a' }],
        marks: [
          { n: 1, spec: [{ t: 'General information', has: true, sel: 'button,li,a' }, { t: 'Review', has: true, sel: 'button,li,a' }] },
          { n: 2, spec: [{ label: 'Legal business name' }, { label: 'ZIP code' }] },
          { n: 3, spec: { t: 'Next', sel: 'button' } },
        ],
      })
    } },
  ] },
]
