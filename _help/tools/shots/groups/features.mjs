// The six feature pages: call scoring, call recording, call routing, business texting, phone numbers
// and call analytics. A setup step's marks all carry that step's number on the page.
const DLG = { css: '[role=dialog]' }

async function openShowcaseCall(a, page) {
  await a.nav('/call-logs', 2500)
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 3, { timeout: 15000 })
  await a.click({ t: 'Completed', sel: '[role=tab],button' }, 1800)
  await a.click({ css: 'tbody tr' }, 3000)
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

async function scrollBoxToEnd(page, spec) {
  await page.evaluate((s) => {
    let p = window.__find(s)
    while (p && !(p.scrollHeight > p.clientHeight + 2 && ['auto', 'scroll'].includes(getComputedStyle(p).overflowY))) p = p.parentElement
    if (p) p.scrollTop = p.scrollHeight
  }, spec)
  await new Promise((r) => setTimeout(r, 600))
}

// A fixed, invisible box: left from `l`, top from `t`, right from `r`, bottom from `b`. Crop it with BOX,
// or give it another id to mark it.
async function box(page, { l, t, r, b }, id = '__crop') {
  await page.evaluate((l, t, r, b, id) => {
    document.getElementById(id)?.remove()
    const R = (s) => window.__find(s).getBoundingClientRect()
    const x0 = R(l).left, y0 = R(t).top, x1 = R(r).right, y1 = R(b).bottom
    const d = document.createElement('div')
    d.id = id
    d.style.cssText = `position:fixed;left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px;pointer-events:none`
    document.body.appendChild(d)
  }, l, t, r, b, id)
}
const BOX = { css: '#__crop' }

async function typeSlowly(a, page, spec, text, wait = 1500) {
  await a.click(spec, 400)
  await page.keyboard.type(text, { delay: 140 })
  await a.sleep(600)
  if ((await page.evaluate(() => document.activeElement?.value)) !== text) {
    await page.evaluate(() => document.activeElement?.select?.())
    await page.keyboard.type(text, { delay: 140 })
  }
  await a.sleep(wait)
}

const CALLS = [
  { name: 'call-recording-hero', async run(a, page) {
    await openShowcaseCall(a, page)
    await a.shot(a.out('call-recording-hero'), {
      crop: { card: 'Recording', within: DLG }, extra: [{ card: 'Transcript', within: DLG }],
    })
  } },
  { name: 'call-recording-summary', async run(a, page) {
    await a.click({ t: 'Insights', sel: 'button,a,[role=tab]', within: DLG }, 2500)
    await scrollBoxToEnd(page, { card: 'AI summary', within: DLG })
    await a.shot(a.out('call-recording-summary'), { crop: { card: 'AI summary', within: DLG }, scrollTo: false })
  } },
  { name: 'call-scoring-hero', async run(a) {
    await a.shot(a.out('call-scoring-hero'), {
      crop: { t: 'Call score', sel: 'h2,h3,h4,p,span,div', within: DLG },
      extra: [{ t: 'Conversation', starts: true, sel: 'button', within: DLG }, { t: 'A roof survey is booked for Thursday at 2 PM.', sel: 'p,span,div,td' }],
    })
  } },
  { name: 'call-scoring-insights', async run(a, page) {
    const SCORE = { t: 'Call score', sel: 'h2,h3,h4,p,span,div', within: DLG, up: 1 }
    await alignTop(page, { card: 'Call score', within: DLG }, { t: 'Info', sel: 'button,a,[role=tab]', within: DLG }, 0)
    await a.shot(a.out('call-scoring-insights'), {
      crop: { t: 'Info', sel: 'button,a,[role=tab]', within: DLG }, extra: [SCORE],
      leftOf: DLG, scrollTo: false, pad: 10, padB: 10,
      marks: [{ n: 4, spec: { t: 'Insights', sel: 'button,a,[role=tab]', within: DLG }, gap: 1 }],
    })
  } },
  { name: 'call-scoring-scorecard', async run(a) {
    await a.click({ t: 'Outbound discovery', starts: true, sel: 'button' }, 1500)
    await a.shot(a.out('call-scoring-scorecard'), { crop: { card: 'Scorecards', within: DLG } })
    await a.key('Escape', 900)
  } },
  { name: 'call-scoring-history', async run(a, page) {
    await a.nav('/call-logs', 2500)
    await a.click({ t: 'Completed', sel: '[role=tab],button' }, 2500)
    await scrollTableTo(page, 'User')
    const rows = await page.evaluate(() => document.querySelectorAll('tbody tr').length)
    await box(page, { l: { t: 'User', sel: 'th' }, t: { t: 'User', sel: 'th' }, r: { t: 'Recording & transcript', sel: 'th' }, b: { css: 'tbody tr', nth: Math.min(5, rows - 1) } })
    await a.shot(a.out('call-scoring-history'), { crop: BOX, pad: 0, scrollTo: false, minCssW: 300 })
  } },
  { name: 'call-recording-find', async run(a, page) {
    await page.setViewport({ ...page.viewport(), width: 1420 })
    await a.nav('/call-logs', 2500)
    await scrollTableTo(page, 'Contact')
    await typeSlowly(a, page, { t: 'Search contact name…', sel: 'input' }, 'Megan', 2500)
    await scrollTableTo(page, 'Contact')
    await page.evaluate(() => {
      let e = [...document.querySelectorAll('main *')].find((x) => x.children.length === 0 && /per page/.test(x.innerText || ''))
      while (e && !/\bof\b/.test(e.innerText)) e = e.parentElement
      if (e) e.style.visibility = 'hidden'
    })
    await a.shot(a.out('call-recording-find'), {
      crop: { t: 'Team calls', sel: 'button,[role=tab]' }, extra: [{ css: 'tbody tr:last-child' }, { t: 'Clear filters', sel: 'button' }],
      scrollTo: false, padB: 0,
      marks: [
        { n: 3, spec: { t: 'Search contact name…', sel: 'input' } },
        { n: 3, spec: { css: 'tbody tr td', nth: 0 } },
      ],
    })
    await page.setViewport({ ...page.viewport(), width: 1280 })
  } },
]

const SETUP = [
  { name: 'call-recording-switches', async run(a) {
    await a.nav('/numbers/12', 2500)
    await a.click({ t: 'Recording & transcripts', sel: 'button,a' }, 1500)
    await a.shot(a.out('call-recording-switches'), {
      crop: { t: 'Recording & transcripts', sel: 'h1,h2' }, extra: [{ t: 'Campaign calls follow', has: true, sel: 'p,div' }],
      marks: [
        { n: 1, spec: [{ label: 'Call recording' }, { label: 'Call transcription and summary' }] },
        { n: 1, spec: { label: 'Transcription language' } },
      ],
    })
  } },
  { name: 'call-routing-number', async run(a) {
    await a.click({ t: 'Call routing', sel: 'button,a' }, 1500)
    await a.shot(a.out('call-routing-number'), {
      crop: { t: 'Call routing', sel: 'h1,h2' }, extra: [{ card: 'Pause incoming calls' }, { t: 'General', sel: 'button,a' }],
      marks: [{ n: 4, spec: { t: 'Change workflow', sel: 'button' } }],
    })
  } },
  { name: 'call-scoring-switch', async run(a) {
    await a.nav('/settings?section=call-scoring', 2500)
    await a.shot(a.out('call-scoring-switch'), {
      crop: { t: 'Call scoring', sel: 'h1,h2,h3', within: DLG }, extra: [{ t: 'New scorecard', sel: 'button' }],
      marks: [{ n: 2, spec: { label: 'Call scoring and coaching' } }],
    })
  } },
  { name: 'call-scoring-template', async run(a, page) {
    await a.click({ t: 'New scorecard', sel: 'button' }, 1500)
    await typeSlowly(a, page, { label: 'Scorecard name', ctrl: true }, 'Discovery calls', 600)
    await a.click({ label: 'Start from', ctrl: true }, 900)
    console.log('TEMPLATES', JSON.stringify(await a.texts('[role=option]')))
    await a.click({ t: 'Discovery call', sel: '[role=option]' }, 1500)
    if (await page.evaluate(() => /Replace/i.test(document.body.innerText))) console.log('CONFIRM SHOWN')
    await a.shot(a.out('call-scoring-template'), {
      crop: { t: 'Scorecard name', sel: 'label,p,span,div' }, extra: [{ t: 'Save', sel: 'button', within: DLG }, { label: 'Answer type of question 2', starts: true }],
      marks: [
        { n: 3, spec: { label: 'Scorecard name' } },
        { n: 3, spec: { label: 'Start from' } },
        { n: 3, spec: { t: 'Save', sel: 'button', within: DLG } },
      ],
    })
    await a.click({ t: 'Cancel', sel: 'button', within: DLG }, 900)
  } },
  { name: 'call-scoring-rule', async run(a, page) {
    await a.nav('/settings?section=call-scoring', 2000)
    await a.click({ t: 'Rules', sel: '[role=tab]' }, 1500)
    await a.click({ t: 'New rule', sel: 'button' }, 1500)
    const S = { t: 'New rule', sel: 'h2', closest: '[role=dialog]' }
    await typeSlowly(a, page, { label: 'Rule name', ctrl: true, within: S }, 'Outbound demos', 600)
    await a.click({ label: 'Scorecard', ctrl: true, within: S }, 900)
    await a.click({ t: 'Outbound discovery', sel: '[role=option]' }, 900)
    await a.click({ label: 'Direction', ctrl: true, within: S }, 900)
    console.log('DIR', JSON.stringify(await a.texts('[role=option],[role=menuitemcheckbox],[role=checkbox]')))
    console.log('OUTB', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim() === 'Outbound').map((e) => { const r = e.getBoundingClientRect(); return [e.tagName, e.getAttribute('role'), e.parentElement.tagName, e.parentElement.getAttribute('role'), Math.round(r.width), Math.round(r.height), getComputedStyle(e).opacity] }))))
    try { await a.click({ t: 'Outbound', sel: '[role=option],[role=menuitemcheckbox],[role=checkbox],label,div,span' }, 700) } catch (e) { await a.peekTo('rule-direction'); throw e }
    await a.key('Escape', 700)
    await a.shot(a.out('call-scoring-rule'), {
      crop: { t: 'New rule', sel: 'h2' }, extra: [{ label: 'Direction', within: S }],
      leftOf: S, minCssW: 0,
      marks: [
        { n: 3, spec: { label: 'Scorecard', within: S } },
        { n: 3, spec: [{ t: 'Which calls', sel: 'p,span,div,h3,h4', within: S }, { label: 'Direction', within: S }] },
      ],
    })
  } },
  { name: 'call-recording-campaign', async run(a) {
    await a.nav('/campaigns/new', 2200)
    const R = { label: 'Enable default call recording', starts: true, self: true }
    await a.shot(a.out('call-recording-campaign'), {
      crop: { label: 'Audience', self: true }, extra: [{ label: 'Use the lead/contact', starts: true, self: true }],
      marks: [{ n: 2, spec: R }],
    })
  } },
]

const ROUTING = [
  { name: 'call-routing-template', async run(a, page) {
    await a.nav('/workflows', 2500)
    await page.waitForFunction(() => document.body.innerText.includes('New workflow'), { timeout: 15000 })
    await a.click({ t: 'New workflow', sel: 'button,a' }, 2000)
    console.log('TPL', JSON.stringify(await a.texts('[role=dialog] label')).slice(0, 900))
    await page.evaluate(() => {
      const l = [...document.querySelectorAll('[role=dialog] label')].find((e) => /menu|IVR/i.test(e.innerText))
      l?.click()
    })
    await a.sleep(800)
    const CARD = { css: '[role=dialog] label:has(input:checked)' }
    await a.shot(a.out('call-routing-template'), {
      crop: DLG, pad: 6, scrollTo: false,
      marks: [{ n: 1, spec: CARD }, { n: 1, spec: { t: 'Use template', sel: 'button' } }],
    })
    await a.key('Escape', 800)
  } },
  { name: 'call-routing-menu', async run(a, page) {
    await a.nav('/workflows', 2500)
    await a.click({ t: 'Main line', sel: 'td,a,span,div' }, 3500)
    await a.click({ t: 'IVR menu', sel: 'div,span,p,h3,h4' }, 2000)
    const NAME = { t: 'Step name (optional)', starts: true }
    const MSG = { css: 'textarea', nth: 0 }
    await box(page, { l: NAME, t: NAME, r: MSG, b: { t: 'Your message names the keys, so it plays as written.', sel: 'p,div,span' } })
    await box(page, {
      l: { t: 'Key 1', sel: 'button,[role=combobox]' }, t: { t: 'Keys', sel: 'p,span,div,h3,h4,label' },
      r: MSG, b: { t: 'Key 2', sel: 'button,[role=combobox]' },
    }, '__keys')
    await page.evaluate((n) => {
      let e = window.__find(n)
      while (e.parentElement && e.parentElement.getBoundingClientRect().width < 600) e = e.parentElement
      const d = document.createElement('div')
      d.id = '__panel'
      d.style.cssText = `position:fixed;left:${e.getBoundingClientRect().left + 1}px;top:0;width:1px;height:1px;pointer-events:none`
      document.body.appendChild(d)
    }, NAME)
    await a.shot(a.out('call-routing-menu'), {
      crop: BOX, scrollTo: false, minCssW: 0, leftOf: { css: '#__panel' },
      marks: [{ n: 2, spec: { css: '#__keys' } }, { n: 2, spec: MSG }],
    })
  } },
  { name: 'call-routing-publish', async run(a) {
    await a.key('Escape', 800)
    await a.shot(a.out('call-routing-publish'), {
      crop: { t: 'Publish', sel: 'button' }, extra: [{ t: 'Numbers', starts: true, sel: 'button' }], pad: 14, minCssW: 420,
      marks: [{ n: 3, spec: { t: 'Publish', sel: 'button' } }],
    })
  } },
  { name: 'call-routing-numbers', async run(a) {
    await a.click({ t: 'Numbers', starts: true, sel: 'button' }, 1500)
    await a.shot(a.out('call-routing-numbers'), {
      crop: DLG, pad: 6, scrollTo: false,
      marks: [
        { n: 4, spec: { t: 'Pick numbers', starts: true, sel: 'button,[role=combobox]', within: DLG } },
        { n: 4, spec: { t: 'Save numbers', sel: 'button', within: DLG } },
      ],
    })
    await a.key('Escape', 800)
  } },
]

const TEXTING = [
  { name: 'business-texting-sms', async run(a, page) {
    await a.nav('/numbers', 2500)
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 3, { timeout: 15000 })
    await box(page, { l: { t: 'Number', sel: 'th' }, t: { t: 'Number', sel: 'th' }, r: { t: 'Owner', sel: 'th' }, b: { css: 'tbody tr', nth: 3 } })
    await a.shot(a.out('business-texting-sms'), {
      crop: BOX, scrollTo: false, pad: 8, padB: 0,
      marks: [{ n: 1, spec: { t: 'SMS', sel: 'span,div', nth: 0 } }],
    })
  } },
  { name: 'business-texting-credits', async run(a) {
    await a.nav('/billing/overview', 2000)
    await a.click('Add credits', 1200)
    await a.shot(a.out('business-texting-credits'), {
      crop: DLG, pad: 6, scrollTo: false,
      marks: [{ n: 2, spec: { t: 'Continue to payment', within: DLG } }],
    })
    await a.key('Escape')
  } },
  { name: 'business-texting-registration', async run(a) {
    await a.nav('/compliance', 2500)
    await a.shot(a.out('business-texting-registration'), { crop: { card: 'Text messaging (A2P 10DLC)' }, pad: 8 })
  } },
]

const NUMBERS = [
  { name: 'phone-numbers-hero', async run(a, page) {
    await a.nav('/numbers', 2500)
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 5, { timeout: 15000 })
    await box(page, { l: { t: 'Phone Numbers', sel: 'h1' }, t: { t: 'Phone Numbers', sel: 'h1' }, r: { t: 'Add Number', sel: 'button' }, b: { css: 'tbody tr', nth: 5 } })
    await a.shot(a.out('phone-numbers-hero'), { crop: BOX, scrollTo: false, padB: 0 })
  } },
  { name: 'phone-numbers-add', async run(a) {
    await a.shot(a.out('phone-numbers-add'), {
      crop: { t: 'Phone Numbers', sel: 'h1' }, extra: ['Add Number', { css: 'tbody tr', nth: 1 }], padB: 1,
      marks: [{ n: 1, spec: 'Add Number' }, { n: 1, spec: 'Port number' }],
    })
  } },
  { name: 'phone-numbers-choose', async run(a, page) {
    await a.nav('/numbers/purchase', 2500)
    await a.click({ t: 'Select a country', sel: 'button,[role=combobox]' }, 1200)
    console.log('CTRY', JSON.stringify(await a.texts('[role=option],input')).slice(0, 600))
    await page.keyboard.type('United States', { delay: 80 })
    await a.sleep(1000)
    await a.click({ t: 'United States', starts: true, sel: '[role=option]' }, 2500)
    await a.click({ t: 'Local number', sel: 'p,span,div,h3,h4' }, 3000)
    await a.shot(a.out('phone-numbers-choose'), {
      crop: { t: 'Number details', sel: 'h2,h3' }, extra: ['Save & Next'],
      marks: [
        { n: 2, spec: [{ label: 'Country' }, { label: 'Number type' }] },
        { n: 2, spec: { label: 'Suggested number', minH: 150 } },
        { n: 2, spec: 'Save & Next' },
      ],
    })
  } },
  { name: 'phone-numbers-details', async run(a, page) {
    await a.click('Save & Next', 1800)
    await typeSlowly(a, page, { css: 'input[placeholder="Boston Main"]' }, 'Miami sales', 600)
    const BUY = { t: 'Confirm & Purchase', sel: 'button' }
    await a.shot(a.out('phone-numbers-details'), {
      crop: { t: 'Confirm details', sel: 'h2,h3' }, extra: [BUY], scrollTo: false,
      marks: [{ n: 3, spec: [{ label: 'Friendly name', starts: true }, { label: 'Shared teams', starts: true }] }, { n: 3, spec: BUY }],
    })
  } },
  { name: 'phone-numbers-reputation', async run(a) {
    await a.nav('/compliance', 2500)
    const CARD = { card: 'Phone number reputation' }
    await a.shot(a.out('phone-numbers-reputation'), {
      crop: CARD, pad: 8,
      marks: [{ n: 4, spec: { t: 'Register numbers', sel: 'button', within: CARD } }],
    })
  } },
  { name: 'phone-numbers-port', async run(a) {
    await a.nav('/numbers/port', 2000)
    await a.shot(a.out('phone-numbers-port'), {
      crop: { t: 'Port numbers', sel: 'h1' }, scrollTo: false,
      extra: [{ label: 'Number type' }, { t: 'Confirm details', has: true, sel: 'li,button,a' }, { card: 'Porting information & charges' }],
    })
  } },
]

const ANALYTICS = [
  { name: 'call-analytics-hero', async run(a, page) {
    await a.nav('/dashboard', 2800)
    await page.waitForFunction(() => document.body.innerText.includes('Outcomes'), { timeout: 15000 })
    await a.shot(a.out('call-analytics-hero'), {
      crop: { t: 'Dashboard', sel: 'h1' }, extra: [{ card: 'Outcomes' }, { t: 'New campaign', sel: 'button,a' }],
      leftOf: { css: 'main' }, scrollTo: false,
    })
  } },
  { name: 'call-analytics-range', async run(a) {
    await a.click({ t: 'Last 7 days', sel: 'button' }, 1200)
    const POP = { css: '[role=dialog]' }
    await a.shot(a.out('call-analytics-range'), {
      crop: { t: 'Overview', sel: '[role=tab],button' }, extra: [POP],
      leftOf: { css: 'main' }, pad: 0, scrollTo: false,
      marks: [{ n: 1, spec: { t: 'Last 7 days', sel: 'button' } }],
    })
    await a.key('Escape', 800)
  } },
  { name: 'call-analytics-drill', async run(a) {
    await a.shot(a.out('call-analytics-drill'), {
      crop: { card: 'Outcomes' }, pad: 12, minCssW: 300, scrollTo: false,
      marks: [{ n: 4, spec: { t: 'No answer', within: { card: 'Outcomes' } } }],
    })
  } },
  { name: 'call-analytics-goals', async run(a) {
    await a.nav('/settings?section=analytics', 2500)
    await a.shot(a.out('call-analytics-goals'), {
      crop: { t: 'Analytics', sel: 'h1,h2,h3', within: DLG }, extra: [{ t: 'Save', sel: 'button', within: DLG }],
      marks: [
        { n: 2, spec: { card: 'Service level', within: DLG } },
        { n: 2, spec: { card: 'Daily goals', within: DLG } },
        { n: 2, spec: { t: 'Save', sel: 'button', within: DLG } },
      ],
    })
    await a.key('Escape', 900)
  } },
  { name: 'call-analytics-live', async run(a, page) {
    await a.nav('/live', 2800)
    await page.waitForFunction(() => document.body.innerText.includes('Waiting'), { timeout: 15000 })
    const W = { t: 'Open wallboard (opens in a new tab)' }
    await a.shot(a.out('call-analytics-live'), {
      crop: { t: 'Live', sel: 'h1' }, extra: [W, { card: 'Today' }],
      leftOf: { css: 'main' }, scrollTo: false,
      marks: [{ n: 3, spec: W, gap: 3 }],
    })
  } },
]

const INBOX_AREA = { crop: { t: 'Inbox', sel: 'h1' }, leftOf: { css: 'main' }, scrollTo: false }

const SEND = [
  { name: 'business-texting-send', async run(a, page) {
    await a.nav('/messages', 2500)
    await page.waitForFunction(() => document.body.innerText.includes('New message'), { timeout: 15000 })
    await a.click({ t: 'New message', sel: 'button' }, 1500)
    await typeSlowly(a, page, { t: 'Add a name or number…', sel: 'input,[role=combobox],button' }, 'Daniel', 1500)
    console.log('TO', JSON.stringify(await a.texts('[role=option]')))
    try { await a.click({ t: 'Daniel Brooks', starts: true, sel: '[role=option]' }, 1500) } catch (e) { await a.key('Enter', 1200) }
    await typeSlowly(a, page, { css: 'textarea' }, 'Hi Daniel, Friday at 9 AM works for the site survey. See you then.', 800)
    await page.evaluate(() => window.scrollTo(0, 0))
    await a.sleep(300)
    await a.shot(a.out('business-texting-send'), {
      ...INBOX_AREA, extra: [{ t: 'New message', sel: 'button' }, { t: 'Send', starts: true, sel: 'button' }],
      marks: [
        { n: 3, spec: { t: 'New message', sel: 'button' } },
        { n: 3, spec: { t: 'To', sel: 'label,span,div,p', up: 1 } },
        { n: 3, spec: { t: 'Send', starts: true, sel: 'button' } },
      ],
    })
  } },
]

const WALL = [
  { name: 'call-analytics-wallboard', async run(a) {
    await a.load('/live/wallboard', 4000)
    await a.shot(a.out('call-analytics-wallboard'), { crop: { css: 'body' }, pad: 0, scrollTo: false, maxCss: 1440 })
  } },
]

export const sessions = [
  { opts: { width: 1280, height: 1100 }, shots: [...CALLS, ...SETUP, ...ROUTING, ...TEXTING, ...NUMBERS, ...ANALYTICS] },
  { opts: { width: 1440, height: 1000 }, shots: [
    { name: 'call-routing-hero', async run(a, page) {
      await a.nav('/workflows', 2500)
      await page.waitForFunction(() => document.body.innerText.includes('Main line'), { timeout: 15000 })
      await a.click({ t: 'Main line', sel: 'td,a,span,div' }, 3500)
      await a.click({ t: 'Fit workflow to screen' }, 1500)
      await a.shot(a.out('call-routing-hero'), { crop: { css: 'body' }, pad: 0, scrollTo: false, maxCss: 1440 })
    } },
  ] },
  { opts: { width: 1600, height: 1000 }, shots: [
  { name: 'business-texting-hero', async run(a, page) {
    await a.nav('/messages', 2500)
    await page.waitForFunction(() => document.body.innerText.includes('Lauren Price'), { timeout: 15000 })
    await a.click({ t: 'Lauren Price', sel: 'div,span,p' }, 2000)
    await page.evaluate(() => window.scrollTo(0, 0))
    await a.sleep(300)
    await a.shot(a.out('business-texting-hero'), {
      ...INBOX_AREA, extra: [{ t: 'Send', starts: true, sel: 'button' }, { t: 'New message', sel: 'button' }, { card: 'Sorted by recent' }],
    })
  } },
  ] },
  { opts: { width: 1280, height: 1000 }, shots: SEND },
  { opts: { width: 1280, height: 1100 }, shots: [
    { name: 'business-texting-settings', async run(a, page) {
      await a.nav('/settings?section=texting', 2500)
      await page.waitForFunction(() => document.body.innerText.includes('their conversation moves to Archived'), { timeout: 15000 })
      await box(page, { l: DLG, t: DLG, r: DLG, b: { t: 'When a contact replies STOP to this number, their conversation moves to Archived.', sel: 'p,span,div' } })
      await a.shot(a.out('business-texting-settings'), {
        crop: BOX, pad: 0, padB: -6, scrollTo: false,
        marks: [
          { n: 4, spec: [{ t: 'Messaging settings', sel: 'p,span,div,h3,h4,li', within: DLG }, { t: 'Messaging', sel: 'a,button,li,span', within: DLG }] },
          { n: 4, spec: { t: 'Add signature', starts: true, sel: 'button' } },
        ],
      })
    } },
  ] },
  { opts: { width: 1600, height: 1000 }, shots: [
    { name: 'call-analytics-team-nav', async run(a) { await a.nav('/dashboard', 2800) } },
    { name: 'call-analytics-team', async run(a, page) {
      await a.click({ t: 'Team', sel: '[role=tab],button' }, 2500)
      await page.waitForFunction(() => document.body.innerText.includes('Leaderboard'), { timeout: 15000 })
      const cols = await page.evaluate(() => {
        document.getElementById('__crop')?.remove()
        const card = window.__find({ card: 'Leaderboard' }).getBoundingClientRect()
        const exp = window.__find({ t: 'Export CSV', starts: true, sel: 'button,a' }).getBoundingClientRect()
        const ths = [...document.querySelectorAll('th')].filter((h) => h.getBoundingClientRect().right < exp.left - 16)
        const last = ths[ths.length - 1].getBoundingClientRect()
        const d = document.createElement('div')
        d.id = '__crop'
        d.style.cssText = `position:fixed;left:${card.left - 18}px;top:${card.top - 18}px;width:${last.right - card.left + 18}px;height:${card.height + 36}px;pointer-events:none`
        document.body.appendChild(d)
        return ths.map((h) => h.innerText.trim())
      })
      console.log('COLS', JSON.stringify(cols))
      await a.shot(a.out('call-analytics-team'), { crop: BOX, pad: 0, scrollTo: false })
    } },
  ] },
  { opts: { width: 1440, height: 900 }, shots: WALL },
]
