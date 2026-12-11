import { snapShot } from './_snap.mjs'

const DLG = { css: '[role=dialog]' }
const MAIN = { css: 'main' }
const COL = { t: 'General', sel: 'h2', closest: '.min-w-0.flex-1' }

const waitText = (page, t) =>
  page.waitForFunction((s) => document.body.innerText.includes(s), { timeout: 20000 }, t)

async function pickCountry(a, page, name) {
  await a.click({ label: 'Country', ctrl: true }, 800)
  await page.keyboard.type(name, { delay: 30 })
  await a.sleep(600)
  await a.click({ t: name, sel: '[role=option]', has: true }, 1500)
}

export const sessions = [
  { opts: { height: 1100 }, shots: [
    { name: 'buy-a-phone-number-choose', async run(a, page) {
      await a.nav('/numbers/purchase', 2200)
      await pickCountry(a, page, 'United States')
      await a.click({ t: 'Local number', starts: true }, 1800)
      await snapShot(a, page, a.out('buy-a-phone-number-choose'), {
        bound: MAIN, parts: [{ t: 'Number details', sel: 'h2,h3' }, 'Save & Next'],
        marks: [
          { n: 2, spec: { label: 'Country' } },
          { n: 3, spec: { label: 'Number type' } },
          { n: 4, spec: [{ t: 'Region', sel: 'label,span,p,div', starts: true }, { t: 'Any area code', sel: 'button,[role=combobox]', has: true }] },
          { n: 5, spec: [{ t: 'Suggested number', sel: 'label,span,p,div,h3,h4' }, { t: 'Choose a different number', closest: '.rounded-xl,.rounded-2xl,[data-slot=card]' }] },
          { n: 6, spec: 'Save & Next' },
        ],
      })
    } },
    { name: 'buy-a-phone-number-details', async run(a, page) {
      await a.click('Save & Next', 1500)
      await snapShot(a, page, a.out('buy-a-phone-number-details'), {
        bound: MAIN, parts: [{ t: 'Confirm details', sel: 'h2,h3' }, { label: 'Shared teams', starts: true }],
        marks: [
          { n: 1, spec: { label: 'Friendly name', starts: true } },
          { n: 2, spec: { label: 'Owner' } },
          { n: 3, spec: { label: 'Share with users', starts: true } },
          { n: 4, spec: { label: 'Shared teams', starts: true } },
        ],
      })
    } },
    { name: 'buy-a-phone-number-buy', async run(a, page) {
      await a.click('Back', 1200)
      await a.click({ t: 'Toll-free number', starts: true }, 1500)
      await a.click('Save & Next', 1500)
      await snapShot(a, page, a.out('buy-a-phone-number-buy'), {
        bound: MAIN, parts: [{ t: 'Confirm details', sel: 'h2,h3' }, 'Continue to payment'],
        marks: [
          { n: 1, spec: [{ label: 'Pricing', self: true }, { t: '/ month', has: true, sel: 'span,div,dd,p' }] },
          { n: 2, spec: 'Continue to payment' },
        ],
      })
    } },
  ] },
  { opts: { height: 1100 }, shots: [
    { name: 'make-your-first-call-get-a-number', async run(a) {
      await a.nav('/numbers', 1800)
      await a.shot(a.out('make-your-first-call-get-a-number'), {
        crop: { t: 'Phone Numbers', sel: 'h1' }, extra: ['Add Number', { css: 'tbody tr', nth: 2 }], padB: 1,
        marks: [{ n: 1, spec: 'Add Number' }],
      })
    } },
  ] },
  { opts: { height: 1100 }, shots: [
    { name: 'port-your-number-wizard', async run(a, page) {
      await a.nav('/numbers/port', 2000)
      await waitText(page, 'Porting information')
      await snapShot(a, page, a.out('port-your-number-wizard'), {
        bound: { t: 'Number details', sel: 'h2,h3', closest: '.rounded-xl,.rounded-2xl,[data-slot=card],section' }, boundPad: { t: 12, r: 12, b: 12, l: 12 }, fillX: true, fillY: true, pad: 0,
        marks: [{ n: 1, spec: [{ label: 'Country' }, { label: 'Number type' }] }],
      })
    } },
    { name: 'port-your-number-on-request', async run(a, page) {
      await a.nav('/numbers/port', 2000)
      await pickCountry(a, page, 'United Kingdom')
      await a.click({ t: 'Submit request', sel: 'button,a' }, 1400)
      await snapShot(a, page, a.out('port-your-number-on-request'), {
        bound: DLG, fillX: true, fillY: true, pad: 0,
        marks: [
          { n: 2, spec: [{ label: 'Country', within: DLG }, { label: 'Numbers to port', within: DLG }], gap: 2 },
          { n: 3, spec: [{ label: 'Contact email', within: DLG }, { label: 'Files', starts: true, within: DLG }], gap: 2 },
          { n: 4, spec: { t: 'Submit request', within: DLG } },
        ],
      })
    } },
    { name: 'port-your-number-track', async run(a, page) {
      await a.key('Escape')
      await a.nav('/numbers?tab=porting', 1800)
      await snapShot(a, page, a.out('port-your-number-track'), {
        bound: MAIN, parts: [{ t: 'Phone Numbers', sel: 'h1' }, { css: 'tbody tr', nth: 3 }], stopAt: { spec: { css: 'tbody tr', nth: 4 }, gap: 0 },
        marks: [
          { n: 1, spec: { t: 'Porting', has: true, sel: '[role=tab]' } },
          { n: 2, spec: 'Continue', gap: 2 },
          { n: 3, spec: { t: 'View', nth: 0 }, gap: 2 },
        ],
      })
    } },
  ] },
  { opts: { height: 1300 }, shots: [
    { name: 'share-a-phone-number-general', async run(a, page) {
      await a.nav('/numbers/12', 1000)
      await waitText(page, 'Recording & transcripts')
      await a.sleep(1200)
      await snapShot(a, page, a.out('share-a-phone-number-general'), {
        bound: COL, boundPad: { l: -2 }, parts: [{ t: 'General', sel: 'h2' }, { t: 'Members of these teams can call from this number.', has: true, sel: 'p,span,div' }],
        marks: [
          { n: 2, spec: { label: 'Name' } },
          { n: 3, spec: { label: 'Owner' } },
          { n: 4, spec: { label: 'Share with users', starts: true } },
          { n: 5, spec: { label: 'Shared teams', starts: true }, at: 'tlo' },
        ],
      })
    } },
    { name: 'phone-number-call-settings-preferences', async run(a, page) {
      await snapShot(a, page, a.out('phone-number-call-settings-preferences'), {
        bound: COL, boundPad: { l: -2 }, stopAt: { spec: { t: 'About this number', sel: 'h3,h4,p,div,span' }, gap: 6 }, parts: [{ t: 'Call preferences', sel: 'h3,h4,p,div,span' }, { t: 'Who missed calls on this number are assigned to.', has: true, sel: 'p,span,div' }],
        marks: [
          { n: 1, spec: { label: 'Ring incoming calls for' } },
          { n: 2, spec: { label: 'Incoming call ringtone type' } },
          { n: 3, spec: { label: 'Outbound caller ID' } },
          { n: 4, spec: { label: 'Mask incoming caller ID' }, at: 'tlo' },
          { n: 5, spec: { label: 'Look up caller names' }, at: 'tlo' },
          { n: 6, spec: { label: 'Assign missed calls to' } },
        ],
      })
    } },
    { name: 'delete-a-phone-number-dialog', async run(a, page) {
      await a.nav('/numbers', 1000)
      await waitText(page, 'Capabilities')
      await a.sleep(1000)
      await a.click({ t: 'Actions for +1 (206) 555-0123' }, 800)
      await a.click({ t: 'Delete', sel: '[role=menuitem]' }, 1000)
      await page.evaluate(() => document.activeElement?.blur())
      await a.sleep(300)
      const D = { css: '[role=alertdialog],[role=dialog]' }
      await snapShot(a, page, a.out('delete-a-phone-number-dialog'), {
        bound: D, fillX: true, fillY: true, pad: 0,
        marks: [
          { n: 2, spec: { t: 'Open campaign', starts: true, within: D, up: 2 } },
          { n: 3, spec: { t: 'Delete', sel: 'button', within: D } },
        ],
      })
      await a.key('Escape')
    } },
    { name: 'pending-phone-numbers-tab', async run(a, page) {
      await a.nav('/numbers?tab=pending', 1000)
      await waitText(page, 'Requested by')
      await a.sleep(1000)
      await snapShot(a, page, a.out('pending-phone-numbers-tab'), {
        bound: MAIN, parts: [{ t: 'Phone Numbers', sel: 'h1' }, { css: 'tbody tr' }],
        marks: [
          { n: 1, spec: { t: 'Pending', has: true, sel: '[role=tab]' } },
          { n: 2, spec: { t: 'Draft', sel: 'span,div', within: { css: 'tbody tr' } } },
          { n: 3, spec: { t: 'Edit the Germany local draft', starts: true } },
        ],
      })
    } },
    { name: 'phone-numbers-list-columns', async run(a, page) {
      await a.nav('/numbers', 1000)
      await waitText(page, 'Capabilities')
      await a.sleep(1000)
      await snapShot(a, page, a.out('phone-numbers-list-columns'), {
        bound: MAIN, parts: [{ t: 'Phone Numbers', sel: 'h1' }, { css: 'tbody tr', nth: 3 }], stopAt: { spec: { css: 'tbody tr', nth: 4 }, gap: 0 },
        marks: [
          { n: 1, spec: [{ t: 'Active', has: true, sel: '[role=tab]' }, { t: 'Porting', has: true, sel: '[role=tab]' }] },
          { n: 2, spec: [{ t: 'Local', sel: 'button' }, { t: 'Team', sel: 'button' }] },
          { n: 3, spec: [{ css: 'tbody tr:nth-child(1) td:nth-child(2)' }, { css: 'tbody tr:nth-child(3) td:nth-child(2)' }] },
        ],
      })
    } },
  ] },
]
