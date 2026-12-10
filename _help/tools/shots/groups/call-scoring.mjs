// The Call scoring and coaching collection: the switch, scorecards, rules, a call's score and a
// scorecard filled in on a call. Every shot uses mock mode's showcase call (id 55018).
const DLG = { css: '[role=dialog]' }
const CALL = '/call-logs?call=id:55018'

async function setStorage(page, key, value) {
  await page.evaluate((k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch {} }, key, value)
}

async function typeSlowly(a, page, spec, text, wait = 1200) {
  await a.click(spec, 400)
  await page.keyboard.type(text, { delay: 60 })
  await a.sleep(wait)
}

async function scrollTableTo(page, header) {
  await page.evaluate((h) => {
    const th = [...document.querySelectorAll('th')].find((e) => e.innerText.trim() === h)
    let box = th.parentElement
    while (box && !(box.scrollWidth > box.clientWidth + 2 && getComputedStyle(box).overflowX !== 'visible')) box = box.parentElement
    if (box) box.scrollLeft = th.getBoundingClientRect().left - box.getBoundingClientRect().left + box.scrollLeft - 1
  }, header)
  await new Promise((r) => setTimeout(r, 500))
}

async function box(page, { l, t, r, b }) {
  await page.evaluate((l, t, r, b) => {
    document.getElementById('__crop')?.remove()
    const R = (s) => window.__find(s).getBoundingClientRect()
    const x0 = R(l).left, y0 = R(t).top, x1 = R(r).right, y1 = R(b).bottom
    const d = document.createElement('div')
    d.id = '__crop'
    d.style.cssText = `position:fixed;left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px;pointer-events:none`
    document.body.appendChild(d)
  }, l, t, r, b)
}
const BOX = { css: '#__crop' }

// Scrolls the element `move` finds inside its scroll box so its top meets the top of `anchor`.
async function alignTop(page, move, anchor, offset = 0) {
  await page.evaluate((m, an, off) => {
    const e = window.__find(m)
    const target = window.__find(an).getBoundingClientRect().top + off
    let p = e.parentElement
    while (p && !(p.scrollHeight > p.clientHeight + 2 && ['auto', 'scroll'].includes(getComputedStyle(p).overflowY))) p = p.parentElement
    if (p) p.scrollTop += e.getBoundingClientRect().top - target
  }, move, anchor, offset)
  await new Promise((r) => setTimeout(r, 500))
}

async function openInsights(a) {
  await a.load(CALL, 4000)
  await a.click({ t: 'Insights', sel: 'button,a,[role=tab]', within: DLG }, 2500)
}

// The app's first render after sign-in can take a few seconds on a cold dev server.
const WARM = { name: 'warm', async run(a) { await a.load('/dashboard', 5000) } }

const SETTINGS = [
  WARM,
  { name: 'turn-on-call-scoring-switch', async run(a) {
    await a.nav('/settings?section=call-scoring', 2500)
    await a.shot(a.out('turn-on-call-scoring-switch'), {
      crop: { t: 'Call scoring', sel: 'h1,h2,h3', within: DLG },
      extra: [{ t: 'Call settings', sel: 'p,span,div,h3,h4', within: DLG }, { t: 'Rules', sel: '[role=tab]' }],
      marks: [
        { n: 1, spec: { t: 'Call scoring', sel: 'button,a', within: DLG } },
        { n: 2, spec: { label: 'Call scoring and coaching', ctrl: true } },
      ],
    })
  } },
  { name: 'create-a-scorecard-new', async run(a, page) {
    await a.nav('/settings?section=call-scoring', 2000)
    await a.click({ t: 'New scorecard', sel: 'button' }, 1500)
    await typeSlowly(a, page, { label: 'Scorecard name', ctrl: true }, 'Solar discovery', 600)
    await a.click({ label: 'Start from', ctrl: true }, 900)
    await a.click({ t: 'Discovery call', sel: '[role=option]' }, 1500)
    await box(page, {
      l: { t: 'Scorecards', sel: 'h2,h3,h4,p,span,div', within: DLG, up: 1 },
      t: { t: 'Scorecards', sel: 'h2,h3,h4,p,span,div', within: DLG, up: 1 },
      r: { t: 'Scorecards', sel: 'h2,h3,h4,p,span,div', within: DLG, up: 1 },
      b: { label: 'What good looks like', starts: true, ctrl: true },
    })
    await a.shot(a.out('create-a-scorecard-new'), {
      crop: BOX, scrollTo: false,
      marks: [
        { n: 1, spec: { label: 'Scorecard name' } },
        { n: 2, spec: { label: 'Start from' } },
        { n: 3, spec: [{ label: 'Question 1', ctrl: true }, { label: 'Answer type of question 1', ctrl: true }] },
        { n: 4, spec: { t: 'Save', sel: 'button', within: DLG } },
      ],
    })
  } },
  { name: 'scorecard-templates-list', async run(a) {
    await a.click({ label: 'Start from', ctrl: true }, 1100)
    await a.shot(a.out('scorecard-templates-list'), {
      crop: { css: '[role=listbox]' }, extra: [{ label: 'Start from' }], scrollTo: false, minCssW: 420,
      marks: [{ n: 1, spec: { css: '[role=listbox]' } }],
    })
    await a.key('Escape', 600)
    await a.click({ t: 'Cancel', sel: 'button', within: DLG }, 900)
  } },
  { name: 'create-a-scorecard-actions', async run(a) {
    await a.nav('/settings?section=call-scoring', 2000)
    await a.click({ t: 'Actions for Follow-up calls', sel: 'button' }, 900)
    await a.shot(a.out('create-a-scorecard-actions'), {
      crop: { t: 'Scorecards', sel: 'h2,h3,h4,p,span,div', within: DLG, up: 1 },
      extra: [{ css: '[role=menu]' }], scrollTo: false, padB: 0,
      marks: [
        { n: 1, spec: { t: 'Edit Commercial projects', sel: 'button,a', within: DLG } },
        { n: 2, spec: { css: '[role=menu]' } },
      ],
    })
    await a.key('Escape', 600)
  } },
  { name: 'score-calls-automatically-with-rules-list', async run(a) {
    await a.nav('/settings?section=call-scoring', 2000)
    await a.click({ t: 'Rules', sel: '[role=tab]' }, 1500)
    await a.shot(a.out('score-calls-automatically-with-rules-list'), {
      crop: { css: 'table', within: DLG },
      extra: [{ t: 'New rule', sel: 'button' }, { t: 'Choose which calls AI scores', has: true, sel: 'p', within: DLG }],
      marks: [
        { n: 1, spec: { t: 'New rule', sel: 'button' } },
        { n: 2, spec: { t: 'Outbound · over 1 min', sel: 'td,span,div', textRect: true } },
        { n: 3, spec: { css: 'tbody [role=switch]', nth: 0 } },
      ],
    })
  } },
  { name: 'score-calls-automatically-with-rules-new', async run(a, page) {
    await a.click({ t: 'New rule', sel: 'button' }, 1500)
    const S = { t: 'New rule', sel: 'h2', closest: '[role=dialog]' }
    await typeSlowly(a, page, { label: 'Rule name', ctrl: true, within: S }, 'Commercial outbound calls', 600)
    await a.click({ label: 'Scorecard', ctrl: true, within: S }, 900)
    await a.click({ t: 'Commercial projects', sel: '[role=option]' }, 900)
    await a.click({ label: 'Direction', ctrl: true, within: S }, 900)
    await a.click({ t: 'Outbound', sel: '[role=option],[role=menuitemcheckbox],[role=checkbox],label,div,span' }, 700)
    await a.key('Escape', 700)
    await a.shot(a.out('score-calls-automatically-with-rules-new'), {
      crop: S, scrollTo: false, pad: 0, minCssW: 560,
      marks: [
        { n: 1, spec: { label: 'Rule name', within: S } },
        { n: 2, spec: { label: 'Scorecard', within: S } },
        { n: 3, spec: [{ t: 'Which calls', sel: 'p,span,div,h3,h4', within: S }, { label: 'Call length', within: S }] },
        { n: 4, spec: { t: 'Save', sel: 'button', within: S } },
      ],
    })
  } },
]

const CALLS = [
  WARM,
  { name: 'read-a-call-score-and-coaching-insights', async run(a, page) {
    await openInsights(a)
    await alignTop(page, { card: 'Call score', within: DLG }, { t: 'Info', sel: 'button,a,[role=tab]', within: DLG }, 0)
    await a.shot(a.out('read-a-call-score-and-coaching-insights'), {
      crop: { t: 'Info', sel: 'button,a,[role=tab]', within: DLG },
      extra: [{ t: 'What to try next', sel: 'p,span,div,h3,h4', within: DLG, up: 1 }],
      scrollTo: false,
      marks: [
        { n: 1, spec: { t: 'Insights', sel: 'button,a,[role=tab]', within: DLG } },
        { n: 2, spec: { t: 'Strong', sel: 'span,div,p', within: DLG, up: 1 } },
        { n: 3, spec: [{ t: 'What went well', sel: 'p,span,div,h3,h4', within: DLG, up: 1 }, { t: 'What to try next', sel: 'p,span,div,h3,h4', within: DLG, up: 1 }] },
      ],
    })
  } },
  { name: 'how-a-call-is-scored-sections', async run(a) {
    await a.shot(a.out('how-a-call-is-scored-sections'), {
      crop: { card: 'Call score', within: DLG },
      marks: [
        { n: 1, spec: { t: 'Strong', sel: 'span,div,p', within: DLG, up: 1 } },
        { n: 2, spec: [{ t: 'Conversation', sel: 'span,p,h3,h4,div', within: DLG, textRect: true }, { t: '90%', sel: 'span,p,div', within: DLG, nth: 0 }] },
        { n: 3, spec: [{ t: 'Customer experience', sel: 'span,p,h3,h4,div', within: DLG, textRect: true }, { t: '87%', sel: 'span,p,div', within: DLG, nth: 0 }] },
        { n: 4, spec: { t: 'Delivery', sel: 'span,p,h3,h4,div', within: DLG, textRect: true } },
      ],
    })
  } },
  { name: 'fill-in-a-scorecard-on-a-call-panel', async run(a) {
    await a.click({ t: 'Add scorecard', sel: 'button' }, 1500)
    await a.click({ t: 'Pick a scorecard', sel: 'button,[role=combobox]' }, 900)
    await a.click({ t: 'Commercial projects', sel: '[role=option]' }, 1500)
    const S = { t: 'Add scorecard', sel: 'h2', closest: '[role=dialog]' }
    await a.shot(a.out('fill-in-a-scorecard-on-a-call-panel'), {
      crop: S, scrollTo: false, pad: 0, minCssW: 560,
      marks: [
        { n: 1, spec: { label: 'Scorecard', within: S } },
        { n: 2, spec: { t: 'Analyze call', sel: 'button', within: S } },
        { n: 3, spec: { label: 'Overall rating', within: S } },
        { n: 4, spec: { t: 'Submit', sel: 'button', within: S } },
      ],
    })
  } },
  { name: 'fill-in-a-scorecard-on-a-call-analyzed', async run(a) {
    await a.click({ t: 'Analyze call', sel: 'button' }, 5000)
    const S = { t: 'Add scorecard', sel: 'h2', closest: '[role=dialog]' }
    await a.shot(a.out('fill-in-a-scorecard-on-a-call-analyzed'), {
      crop: { t: 'Add scorecard', sel: 'h2' }, scrollTo: false, minCssW: 560,
      marks: [
        { n: 1, spec: { t: 'Filled by AI', starts: true, sel: 'p,span,div', within: S, up: 1 } },
        { n: 2, spec: [{ t: 'Metrics', has: true, sel: 'label,legend,span,p,h3,h4', within: S }, { t: 'Not applicable', sel: 'label,span', within: S }] },
      ],
    })
    await a.click({ t: 'Cancel', sel: 'button', within: S }, 900)
  } },
  { name: 'read-a-call-score-and-coaching-history', async run(a, page) {
    await a.nav('/call-logs', 2500)
    await a.click({ t: 'Completed', sel: '[role=tab],button' }, 2500)
    await scrollTableTo(page, 'User')
    const rows = await page.evaluate(() => document.querySelectorAll('tbody tr').length)
    await box(page, { l: { t: 'User', sel: 'th' }, t: { t: 'User', sel: 'th' }, r: { t: 'Scorecard rating', sel: 'th' }, b: { css: 'tbody tr', nth: Math.min(5, rows - 1) } })
    await a.shot(a.out('read-a-call-score-and-coaching-history'), {
      crop: BOX, pad: 8, scrollTo: false, minCssW: 300,
      marks: [
        { n: 1, spec: { t: 'AI score', sel: 'th', textRect: true } },
        { n: 2, spec: { t: 'Scorecard rating', sel: 'th', textRect: true } },
      ],
    })
  } },
]

const NOTICE = [
  { name: 'why-a-call-has-no-score-notice', async run(a, page) {
    await setStorage(page, 'pd.mockCallScore', 'skipped:language')
    await a.load(CALL, 2500)
    await a.click({ t: 'Insights', sel: 'button,a,[role=tab]', within: DLG }, 2500)
    await a.shot(a.out('why-a-call-has-no-score-notice'), {
      crop: { card: 'Call score', within: DLG },
      marks: [{ n: 1, spec: { t: 'Scores are available for English calls only.', has: true, sel: 'p,span,div', within: DLG, textRect: true } }],
    })
    await setStorage(page, 'pd.mockCallScore', null)
  } },
  { name: 'call-scoring-plans-and-price-locked', async run(a, page) {
    await setStorage(page, 'pd.mockBillingPlan', 'starter')
    await a.load('/settings?section=call-scoring', 2500)
    await a.shot(a.out('call-scoring-plans-and-price-locked'), {
      crop: { t: 'Call scoring', sel: 'h1,h2,h3', within: DLG },
      extra: [{ card: 'Call scoring and coaching' }],
      marks: [{ n: 1, spec: { card: 'Call scoring and coaching' } }],
    })
    await setStorage(page, 'pd.mockBillingPlan', null)
  } },
]

export const sessions = [
  { opts: { width: 1280, height: 1000 }, shots: SETTINGS },
  { opts: { width: 1280, height: 1000 }, shots: CALLS },
  { opts: { width: 1280, height: 1000 }, shots: NOTICE },
]
