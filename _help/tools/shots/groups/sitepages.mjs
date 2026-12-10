// Screenshots for the /ai-agent, /parallel-dialer, /power-dialer and /mcp pages. Run: node run.mjs sitepages
const STRIP = { t: 'End session', sel: 'button', minW: 700 }
const WIDGET = { css: '.fixed.right-6.bottom-6' }
const DLG = { css: '[role=dialog]' }
const BOX = { css: '#__crop' }
const BAR = { t: 'Open campaign', sel: 'button,a', minW: 1000 }

async function waitFor(a, page, re, ms = 25000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await page.evaluate((s) => new RegExp(s).test(document.body.innerText), re)) return
    await a.sleep(250)
  }
  throw new Error('page never showed ' + re)
}

async function widgetSays(a, page, word, ms = 25000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await page.evaluate((w) => (document.querySelector('.fixed.right-6.bottom-6')?.innerText || '').includes(w), word)) return
    await a.sleep(200)
  }
  throw new Error('call widget never said ' + word)
}

// The simulated carrier draws each call's outcome from Math.random: a seeded draw under 0.4 makes every
// call answer and talk for 15 to 39 seconds, so the live screens hold still long enough to capture.
async function answerEveryCall(page) {
  await page.evaluateOnNewDocument(() => {
    let s = 7
    Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s / 4294967296) * 0.4 }
  })
}

// When a lead answers, the app opens their contact page with the call card on top of it.
async function onContactPage(a, page, ms = 30000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(() => location.pathname.startsWith('/contacts/') && document.body.innerText.includes('Properties'))) return
    await a.sleep(250)
  }
  throw new Error('the contact page never opened')
}

// The session bar's counts refresh on the campaign's 8 s poll; wait until they include the answered call.
async function barCountsTheCall(a, page, ms = 20000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(() => /\b[1-9]\d* connected/.test(document.querySelector('[data-testid=session-top-bar]')?.innerText || ''))) return
    await a.sleep(250)
  }
  throw new Error('the session bar never counted the call')
}

async function box(page, { l, t, r, b }) {
  const missing = await page.evaluate((all) => all.map((s, i) => (window.__find(s) ? '' : 'ltrb'[i])).join(''), [l, t, r, b])
  if (missing) throw new Error('box edge not found: ' + missing)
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

async function pickList(a, name) {
  await a.click({ t: 'Select a list', starts: true }, 900)
  await a.click({ label: 'List', ctrl: true }, 900)
  await a.click({ t: name, starts: true, sel: '[role=option]' }, 900)
}

const FORMS = [
  { name: 'power-dialer-setup', async run(a, page) {
    await a.nav('/campaigns/new', 1500)
    await waitFor(a, page, 'Dialer Type')
    await a.shot(a.out('power-dialer-setup'), {
      crop: { label: 'Dialer Type', self: true }, extra: [{ label: 'Cooldown duration between two calls' }], padT: 6,
      marks: [
        { n: 1, spec: [{ label: 'Dialer Type', self: true, textRect: true }, { t: 'Power Dialer', starts: true }] },
        { n: 2, spec: { label: 'Call Via' } },
        { n: 3, spec: { label: 'Cooldown duration between two calls' } },
      ],
    })
  } },
  { name: 'power-dialer-audience', async run(a, page) {
    await a.nav('/campaigns/new', 1500)
    await waitFor(a, page, 'Dialer Type')
    await pickList(a, 'Renewals Due')
    await a.shot(a.out('power-dialer-audience'), {
      crop: { label: 'Audience', self: true }, extra: ['Create Campaign'], padT: 4,
      marks: [
        { n: 1, spec: [{ label: 'Audience', self: true }, { t: 'Select a list', starts: true }, { t: 'Upload leads', starts: true }] },
        { n: 2, spec: [{ label: 'Active Days' }, { label: 'Start Time' }, { label: 'End Time' }], gap: 4 },
        { n: 3, spec: 'Create Campaign' },
      ],
    })
  } },
  { name: 'parallel-dialer-setup', async run(a, page) {
    await a.nav('/campaigns/new', 1500)
    await waitFor(a, page, 'Dialer Type')
    await a.click({ t: 'Parallel Dialer', starts: true }, 900)
    await a.shot(a.out('parallel-dialer-setup'), {
      crop: { label: 'Dialer Type', self: true }, extra: [{ label: 'Voicemail drop' }],
      marks: [
        { n: 1, spec: { t: 'Parallel Dialer', starts: true } },
        { n: 2, spec: { label: 'Number of parallel calls' } },
        { n: 3, spec: { label: 'Re-dial cancelled leads' } },
        { n: 4, spec: { label: 'Voicemail drop' } },
      ],
    })
  } },
]

const TALL_FORM = [
  { name: 'parallel-dialer-audience', async run(a, page) {
    await a.nav('/campaigns/new', 1500)
    await waitFor(a, page, 'Dialer Type')
    await a.click({ t: 'Parallel Dialer', starts: true }, 900)
    await pickList(a, 'Event Invitees')
    await page.mouse.move(2, 2)
    await page.evaluate(() => window.scrollBy(0, window.__find({ label: 'Call Via', self: true }).getBoundingClientRect().top - 34))
    await a.sleep(400)
    await a.shot(a.out('parallel-dialer-audience'), {
      crop: { label: 'Call Via', self: true }, extra: ['Create Campaign'], scrollTo: false, padT: 4,
      marks: [
        { n: 1, spec: { label: 'Call Via' } },
        { n: 2, spec: [{ label: 'Audience', self: true }, { t: 'Select a list', starts: true }, { t: 'Upload leads', starts: true }] },
        { n: 3, spec: 'Create Campaign' },
      ],
    })
  } },
]

const POWER = [
  { name: 'power-dialer-hero', async run(a, page) {
    await answerEveryCall(page)
    await a.load('/settings?section=dialer')
    await waitFor(a, page, 'Post-call details form')
    await a.click({ t: 'Post-call details form', sel: '[role=switch]' }, 900)
    await a.click('Close settings', 900)
    await a.nav('/campaigns/3002', 1800)
    await a.dialClick('Start Campaign', 600)
    await widgetSays(a, page, 'Connected')
    await onContactPage(a, page)
    await barCountsTheCall(a, page)
    await a.sleep(800)
    await box(page, { l: BAR, t: BAR, r: BAR, b: WIDGET })
    await a.shot(a.out('power-dialer-hero'), { crop: BOX, scrollTo: false, pad: 0, padB: 16, maxCss: 1200 })
  } },
  { name: 'power-dialer-call', async run(a, page) {
    await a.shot(a.out('power-dialer-call'), {
      crop: WIDGET, scrollTo: false, pad: 8, padT: 0, minCssW: 0,
      marks: [{ n: 1, spec: { t: 'Connected', has: true, sel: 'span,div,p', within: WIDGET }, gap: 2 }],
    })
  } },
  { name: 'power-dialer-wrap', async run(a, page) {
    await waitFor(a, page, 'Choose an outcome', 60000)
    await a.sleep(600)
    await a.click({ t: 'Skip', sel: 'button', within: DLG }, 1200)
    await waitFor(a, page, 'Next call in')
    await a.sleep(800)
    await a.shot(a.out('power-dialer-wrap'), {
      crop: STRIP, extra: [{ t: 'Renewal Follow-ups', sel: 'h1,h2' }, 'Log outcome'],
      marks: [
        { n: 1, spec: { t: 'Next call in', has: true, sel: 'button' }, gap: 3 },
        { n: 2, spec: { t: '+10s', has: true, sel: 'button' }, gap: 3 },
        { n: 3, spec: 'Log outcome' },
      ],
    })
  } },
]

const PARALLEL = [
  { name: 'parallel-dialer-hero', async run(a, page) {
    await a.nav('/campaigns/3004', 1800)
    await a.dialClick('Start Campaign', 600)
    await waitFor(a, page, 'Active batch')
    await waitFor(a, page, 'RINGING[\\s\\S]*RINGING[\\s\\S]*RINGING')
    await a.sleep(300)
    await a.shot(a.out('parallel-dialer-hero'), {
      crop: { t: 'Event Invites', sel: 'h1' }, extra: [STRIP, { t: 'to dial', has: true, sel: 'p,div,span', minH: 110 }], scrollTo: false,
    })
  } },
  { name: 'parallel-dialer-round', async run(a, page) {
    await a.shot(a.out('parallel-dialer-round'), {
      crop: STRIP, extra: [{ t: 'leads remaining', has: true, sel: 'p,div,span' }], scrollTo: false, padT: 10, padB: 2,
      marks: [
        { n: 1, spec: { t: '/3 lines', has: true, sel: 'span,div,button,p', minW: 90 } },
        { n: 2, spec: [{ t: 'Active batch', sel: 'h2,h3,h4,div,span,p' }, { t: 'leads remaining', has: true, sel: 'p,div,span' }] },
      ],
    })
  } },
]

const PARALLEL_CALL = [
  { name: 'parallel-dialer-connect', async run(a, page) {
    await a.nav('/campaigns/3004', 1800)
    await a.dialClick('Start Campaign', 600)
    await widgetSays(a, page, 'Connected', 40000)
    await onContactPage(a, page)
    await barCountsTheCall(a, page)
    await a.sleep(800)
    await box(page, { l: BAR, t: BAR, r: BAR, b: WIDGET })
    await a.shot(a.out('parallel-dialer-connect'), {
      crop: BOX, scrollTo: false, pad: 0, padB: 16, maxCss: 1200,
      marks: [
        { n: 1, spec: { t: 'Log a call', sel: 'button', minW: 280 } },
        { n: 2, spec: [{ t: 'DB', sel: 'div,span', within: WIDGET }, { t: 'Connected', has: true, sel: 'span,div,p', within: WIDGET, up: 1 }], gap: 4 },
      ],
    })
  } },
]

const PAUSE = [
  { name: 'parallel-dialer-pause', async run(a, page) {
    await a.nav('/campaigns/3004', 1800)
    await a.dialClick('Start Campaign', 600)
    await waitFor(a, page, 'Active batch')
    await a.click({ t: 'Pause', sel: 'button' }, 1000)
    await a.shot(a.out('parallel-dialer-pause'), {
      crop: DLG, extra: [STRIP], scrollTo: false,
      marks: [
        { n: 1, spec: { t: 'Pause now', within: DLG, minW: 250 } },
        { n: 2, spec: { t: 'Pause after this round', within: DLG, minW: 250 } },
      ],
    })
    await a.key('Escape')
  } },
]

const AGENTS = [
  { name: 'ai-agent-hero', async run(a, page) {
    await a.nav('/ai-agents', 1500)
    await waitFor(a, page, 'Set up an AI receptionist')
    await a.sleep(800)
    await a.shot(a.out('ai-agent-hero'), {
      crop: { t: 'AI agents', sel: 'h1' }, extra: [{ t: 'Set up an AI receptionist', has: true, sel: 'button' }, { t: 'Mia', sel: 'td,a,span' }, { t: 'per page', has: true, sel: 'button,span,div' }],
    })
  } },
]

const MCP = [
  { name: 'mcp-settings', async run(a, page) {
    await a.nav('/settings?section=mcp', 1500)
    await waitFor(a, page, 'Connected apps')
    await a.sleep(600)
    await box(page, { l: { t: 'MCP access', sel: 'button,a', within: DLG }, t: { t: 'MCP access', sel: 'h1,h2,h3', within: DLG }, r: { t: 'Create key', has: true, sel: 'button' }, b: { t: 'Disconnect', sel: 'button' } })
    await a.shot(a.out('mcp-settings'), {
      crop: BOX, scrollTo: false, pad: 18, maxCss: 1200, leftOf: DLG,
      marks: [
        { n: 1, spec: { t: 'MCP access', sel: 'button,a', within: DLG, textRect: true } },
        { n: 2, spec: { label: 'Server URL', starts: true } },
      ],
    })
  } },
  { name: 'mcp-consent', async run(a, page) {
    await a.nav('/oauth/consent?request=cfrq_demo', 1500)
    await waitFor(a, page, 'Approve')
    await a.sleep(600)
    await a.shot(a.out('mcp-consent'), {
      crop: { t: 'Approve', sel: 'button', minH: 600 }, extra: [{ t: 'CallForges', sel: 'span,div,p' }], scrollTo: false, pad: 28, minCssW: 0,
      marks: [
        { n: 1, spec: { label: 'Workspace' }, gap: 4 },
        { n: 2, spec: { t: 'Approve', sel: 'button' }, gap: 4 },
      ],
    })
  } },
]

export const sessions = [
  { opts: { width: 1280, height: 1100 }, shots: FORMS },
  { opts: { width: 1280, height: 1700 }, shots: TALL_FORM },
  { opts: { width: 1400, height: 1000 }, shots: POWER },
  { opts: { width: 1100, height: 1000 }, shots: PARALLEL },
  { opts: { width: 1400, height: 1000 }, shots: PARALLEL_CALL },
  { opts: { width: 1100, height: 1000 }, shots: PAUSE },
  { opts: { width: 1280, height: 1000 }, shots: AGENTS },
  { opts: { width: 1280, height: 1000 }, shots: MCP },
]
