import { snapShot } from './_snap.mjs'

const DLG = { css: '[role=dialog]' }
const PANEL = { t: 'Close step', minW: 300, minH: 400 }
export const sessions = [{ opts: { height: 1300 }, shots: [
  { name: 'build-a-call-workflow-create', async run(a, page) {
    await a.nav('/workflows/new', 2000)
    await a.click({ t: 'Business hours + voicemail', starts: true }, 600)
    await snapShot(a, page, a.out('build-a-call-workflow-create'), {
      bound: DLG, fillX: true, fillY: true,
      marks: [
        { n: 2, spec: { t: 'Business hours + voicemail', starts: true, minH: 100 } },
        { n: 3, spec: { t: 'Use template', within: DLG } },
      ],
    })
  } },
  { name: 'build-a-call-workflow-steps', async run(a, page) {
    await a.click('Use template', 2000)
    await a.click({ t: 'Fit workflow to screen' }, 1200)
    const r = await a.rect({ t: 'Add a step after Ring users or teams, Unanswered' })
    console.log('PLUS-Y', Math.round(r.y))
    await a.click({ t: 'Add a step after Ring users or teams, Unanswered' }, 1000)
    await page.evaluate(() => window.__find({ t: 'View more blocks' }).scrollIntoView({ block: 'nearest' }))
    await a.sleep(400)
    const MENU = { t: 'Search steps…', sel: 'input', closest: '[role=dialog]' }
    const PLUS = { t: 'Add a step after Ring users or teams, Unanswered' }
    await snapShot(a, page, a.out('build-a-call-workflow-steps'), {
      bound: [MENU, PLUS], boundPad: { b: 14 }, keep: [MENU, PLUS], keepPad: 6, fillX: true, fillY: true, pad: 0,
      marks: [
        { n: 1, spec: PLUS },
        { n: 2, spec: [{ t: 'Time rule', sel: 'button,[role=menuitem],[role=option]', within: MENU, textRect: true }, { t: 'Queue', sel: 'button,[role=menuitem],[role=option]', within: MENU, textRect: true }] },
        { n: 3, spec: { t: 'View more blocks', textRect: true } },
      ],
    })
    await a.key('Escape', 600)
  } },
  { name: 'build-a-call-workflow-ring', async run(a, page) {
    await a.click({ t: 'Ring users or teams', sel: 'div,span,p,h3,h4', nth: 0 }, 1200)
    await a.click({ label: 'Ring to', ctrl: true, within: PANEL }, 800)
    console.log('RINGTO', JSON.stringify(await a.texts('[role=option],[role=radio],[role=menuitem]')))
    await a.click({ t: 'Users', sel: '[role=option],[role=radio],[role=menuitem],button' }, 1000)
    await a.click({ t: 'Add users', sel: 'button,[role=combobox]', within: PANEL }, 900)
    await a.click({ t: 'Emily Carter' }, 400)
    await a.click({ t: 'Michael Bennett' }, 400)
    await a.click({ t: 'Done', sel: 'button', nth: 1 }, 900)
    await snapShot(a, page, a.out('build-a-call-workflow-ring'), {
      bound: PANEL, fillX: true, parts: [{ t: 'Ring users or teams', sel: 'h2', within: PANEL }, { label: 'Ring for', within: PANEL }],
      marks: [
        { n: 2, spec: { label: 'Ring to', within: PANEL } },
        { n: 3, spec: [{ label: 'Ringing order', within: PANEL, starts: true, self: true }, { t: 'One user at a time, top to bottom.', has: true, sel: 'p,div,span' }] },
        { n: 4, spec: { label: 'Ring for', within: PANEL } },
      ],
    })
  } },
]}, { opts: { width: 960 }, shots: [
  { name: 'build-a-call-workflow-publish', async run(a, page) {
    await a.nav('/workflows/new', 2000)
    await a.click({ t: 'Business hours + voicemail', starts: true }, 600)
    await a.click('Use template', 2000)
    await snapShot(a, page, a.out('build-a-call-workflow-publish'), {
      parts: [{ t: 'Save draft', sel: 'button', minW: 900 }, { t: '100%', has: true, sel: 'span,div,button' }], fillX: true, pad: 4,
      marks: [
        { n: 1, spec: { t: 'Save draft', sel: 'button', textRect: true }, at: 'below' },
        { n: 2, spec: { t: 'Publish', sel: 'button', textRect: true }, at: 'below' },
        { n: 3, spec: { t: 'Draft', sel: 'span,div' } },
      ],
    })
  } },
]}]
