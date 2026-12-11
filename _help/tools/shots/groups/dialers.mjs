// The Power dialer and Parallel dialer collections: a campaign's settings, its dial order, the call
// screens of both dialers, dispositions, voicemail detection and drops, progress and analysis, the two
// dialer types, the parallel lines, re-dials and a campaign nobody is dialing.
import { snapShot } from './_snap.mjs'

const PAGE_BG = 'rgb(244, 244, 247)'
const TOP = { css: '[data-h3=top]' }
const SET_PANE = { css: '[data-h3=setpane]' }
const T = (t) => ({ css: `[data-h3=${t}]` })
const tl = (n, spec, gap = 4) => ({ n, spec, gap, at: 'tlo', force: true })
const CARD = (title) => ({ card: title, within: TOP, cardSel: 'section' })
const ROW = (title) => ({ t: title, within: TOP, closest: '.py-4' })

async function topDialog(page) {
  await page.evaluate((bg) => {
    document.querySelectorAll('[data-h3=top]').forEach((e) => e.removeAttribute('data-h3'))
    const ds = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')]
    ds[ds.length - 1].setAttribute('data-h3', 'top')
    for (const e of document.querySelectorAll('[data-slot=dialog-overlay],[data-slot=alert-dialog-overlay],[data-slot=sheet-overlay]')) {
      Object.assign(e.style, { background: bg, backdropFilter: 'none' })
    }
  }, PAGE_BG)
}

// The first `sel` inside the dialog card titled `title` becomes [data-h3=<tag>].
async function tagIn(page, title, sel, tag) {
  await page.evaluate((title, sel, tag) => {
    const h = [...document.querySelectorAll('[data-h3=top] section h3')].find((e) => e.innerText.trim() === title)
    h.closest('section').querySelector(sel).setAttribute('data-h3', tag)
  }, title, sel, tag)
}

async function waitText(a, page, re, ms = 30000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await page.evaluate((r) => new RegExp(r).test(document.body.innerText), re)) return
    await a.sleep(300)
  }
  throw new Error('waited for ' + re)
}

async function settings(a, page, section, text) {
  await a.load('/dashboard', 2000)
  await a.load(`/settings?section=${section}`, 2500)
  await page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 20000 }, text)
  await page.evaluate(() => {
    const h = document.querySelector('[role=dialog] h2')
    h.closest('.overflow-y-auto').setAttribute('data-h3', 'setpane')
  })
  await page.mouse.move(4, 4)
  await a.sleep(400)
}

async function campaignSettings(a, page, id) {
  await a.load(`/campaigns/${id}`, 2500)
  await a.click({ t: 'Settings', sel: 'main button' }, 1500)
  await page.waitForFunction(() => document.body.innerText.includes('Calling window'), { timeout: 20000 })
  await topDialog(page)
  await page.mouse.move(4, 4)
  await a.sleep(300)
}

async function dial(a, page, id, base) {
  await a.load(`/campaigns/${id}`, 2500)
  await page.evaluate((b) => { window.__base = b }, base)
  await a.dialClick('Start Campaign', 600)
}


// The first element whose own text is `text`, raised until it is at least `minW` wide, becomes [data-h3=<tag>].
async function tagWide(page, text, tag, minW) {
  await page.evaluate((text, tag, minW) => {
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === text)
    let p = [...document.querySelectorAll('body *')].find(own)
    while (p && p.getBoundingClientRect().width < minW) p = p.parentElement
    p.setAttribute('data-h3', tag)
  }, text, tag, minW)
}

async function noToasts(page) {
  await page.evaluate(() => document.querySelectorAll('[data-sonner-toaster]').forEach((e) => e.remove()))
}

// The floating call panel becomes [data-h3=dock].
async function tagDock(page) {
  await page.waitForFunction(() => [...document.querySelectorAll('[role=dialog]')].some((d) => /Outgoing line/.test(d.innerText)), { timeout: 30000 })
  await page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].find((e) => /Outgoing line/.test(e.innerText))
    d.setAttribute('data-h3', 'dock')
  })
}

async function waitUrl(a, page, re, ms = 40000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await page.evaluate((r) => new RegExp(r).test(location.pathname), re)) return
    await a.sleep(250)
  }
  throw new Error('waited for url ' + re)
}

// The nearest box (a border or a ring, with round corners) around the first element in `scope` whose own
// text is `text` becomes [data-h3=<tag>].
async function tagBox(page, text, tag, scope = 'body') {
  await page.evaluate((text, tag, scope) => {
    const boxed = (e) => {
      const cs = getComputedStyle(e)
      return (parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none') && parseFloat(cs.borderTopLeftRadius) > 0
    }
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === text)
    let p = [...document.querySelectorAll(`${scope} *`)].find(own)
    while (p && !boxed(p)) p = p.parentElement
    p.setAttribute('data-h3', tag)
  }, text, tag, scope)
}

// The switch beside the first element in `scope` whose own text is `text` becomes [data-h3=<tag>].
async function tagSwitch(page, text, tag, scope = 'body') {
  await page.evaluate((text, tag, scope) => {
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === text)
    let p = [...document.querySelectorAll(`${scope} *`)].find(own)
    while (p && !p.querySelector('[role=switch]')) p = p.parentElement
    p.querySelector('[role=switch]').setAttribute('data-h3', tag)
  }, text, tag, scope)
}

const DOCK = T('dock')

const SETTINGS_DIALOG = { bound: TOP, boundPad: { t: 16, r: 16, b: 16, l: 16 }, fillX: true, pad: 18, keep: TOP, keepPad: 0, blankColor: PAGE_BG }

const POWER = [
  { name: 'change-campaign-settings-general', async run(a, page) {
    await campaignSettings(a, page, 3002)
    await tagIn(page, 'Caller number', 'button', 'callerpick')
    await snapShot(a, page, a.out('change-campaign-settings-general'), {
      ...SETTINGS_DIALOG,
      parts: [{ t: 'Campaign settings', sel: '[data-h3=top] h2' }, CARD('Caller number')],
      stopAt: { spec: CARD('Dialing behavior'), gap: 8 },
      marks: [
        tl(1, { label: 'Campaign name', within: TOP }, 6),
        tl(2, [T('callerpick'), { t: 'Manage numbers', within: TOP }], 6),
      ],
    })
  } },
  { name: 'change-campaign-settings-behavior', async run(a, page) {
    await campaignSettings(a, page, 3002)
    await snapShot(a, page, a.out('change-campaign-settings-behavior'), {
      ...SETTINGS_DIALOG, pad: 8,
      parts: [CARD('Dialing behavior')],
      startAt: { spec: CARD('Caller number'), gap: 8 },
      stopAt: { spec: CARD('Calling window'), gap: 8 },
      marks: [
        tl(1, [{ css: '[data-h3=top] .w-52', nth: 0 }, { css: '[data-h3=top] .w-52', nth: 2 }], 6),
        tl(2, { css: '[data-h3=top] #auto-advance' }, 6),
      ],
    })
  } },
  { name: 'change-campaign-settings-window', async run(a, page) {
    await campaignSettings(a, page, 3002)
    await tagIn(page, 'Calling window', '[role=switch]', 'cwswitch')
    await a.click(T('cwswitch'), 900)
    await page.mouse.move(4, 4)
    await snapShot(a, page, a.out('change-campaign-settings-window'), {
      ...SETTINGS_DIALOG, pad: 8,
      parts: [CARD('Calling window')],
      startAt: { spec: CARD('Dialing behavior'), gap: 8 },
      marks: [
        tl(1, [{ t: 'Follow calling window', within: TOP }, T('cwswitch')], 6),
        tl(2, [{ label: 'Active days', within: TOP }, { label: 'End time', within: TOP }], 6),
      ],
    })
  } },

  { name: 'edit-campaign-leads-pick', async run(a, page) {
    await a.load('/campaigns/3002', 2500)
    await a.click({ t: 'Edit', sel: 'main button' }, 1500)
    await a.click({ t: 'Pick contacts', sel: '[role=dialog] button' }, 1500)
    for (const n of ['Ashley Turner', 'Matthew Collins', 'Ryan Foster']) await a.click({ css: `[role=dialog] [aria-label="Select ${n}"]` }, 300)
    await page.evaluate(() => {
      const box = document.querySelector('[role=dialog] [aria-label="Select Ashley Turner"]')
      let row = box
      while (row.parentElement && row.parentElement.querySelectorAll('[aria-label^="Select "]').length === 1) row = row.parentElement
      row.parentElement.setAttribute('data-h3', 'pickrows')
      const st = document.createElement('style')
      st.textContent = '[data-h3=pickrows] > :nth-child(n+7) { display: none !important }'
      document.head.appendChild(st)
      document.querySelectorAll('[role=dialog] *').forEach((e) => { if (e.scrollTop) e.scrollTop = 0 })
    })
    await topDialog(page)
    await page.mouse.move(4, 4)
    await a.sleep(400)
    await snapShot(a, page, a.out('edit-campaign-leads-pick'), {
      ...SETTINGS_DIALOG, fillY: true,
      marks: [
        tl(1, [{ css: '[data-h3=top] [aria-label="Select Ashley Turner"]' }, { css: '[data-h3=top] [aria-label="Select Ryan Foster"]' }], 6),
        tl(2, { t: 'Add 3 leads', sel: '[data-h3=top] button' }, 4),
      ],
    })
  } },
  { name: 'edit-campaign-leads-dial-order', async run(a, page) {
    await a.load('/campaigns/3002', 2500)
    await a.click({ t: 'Edit', sel: 'main button' }, 1500)
    await a.click({ t: 'Pick contacts', sel: '[role=dialog] button' }, 1500)
    for (const n of ['Christopher Hayes', 'Ashley Turner', 'Matthew Collins', 'Ryan Foster', 'Megan Sullivan', 'Jessica Reed']) await a.click({ css: `[role=dialog] [aria-label="Select ${n}"]` }, 300)
    await a.click({ t: 'Add 6 leads', sel: '[role=dialog] button' }, 2500)
    await noToasts(page)
    await topDialog(page)
    await page.mouse.move(4, 4)
    await snapShot(a, page, a.out('edit-campaign-leads-dial-order'), {
      ...SETTINGS_DIALOG, fillY: true,
      marks: [
        tl(1, [{ t: 'Add a list', sel: '[data-h3=top] button' }, { t: 'Pick contacts', sel: '[data-h3=top] button' }], 4),
        tl(2, [{ css: '[data-h3=top] [aria-label="Drag Matthew Collins to a new place in the dial order"]' }, { css: '[data-h3=top] [aria-label="Move Matthew Collins down"]' }], 4),
        { n: 3, spec: { css: '[data-h3=top] [aria-label="Remove Matthew Collins from the campaign"]' }, gap: 4, at: 'right', force: true },
      ],
    })
  } },
  { name: 'campaign-call-dispositions-form', async run(a, page) {
    await settings(a, page, 'dialer', 'Call experience')
    await tagSwitch(page, 'Post-call details form', 'pcf', '[data-h3=setpane]')
    await tagSwitch(page, 'Make call disposition mandatory to log calls', 'mand', '[data-h3=setpane]')
    await a.click(T('pcf'), 700)
    await tagBox(page, 'Make call disposition mandatory to log calls', 'mandcard', '[data-h3=setpane]')
    await page.mouse.move(4, 4)
    await snapShot(a, page, a.out('campaign-call-dispositions-form'), {
      bound: SET_PANE, fillX: true, pad: 14,
      parts: [{ t: 'Call experience', within: SET_PANE }, T('mandcard')],
      stopAt: { spec: { t: 'Call insights', within: SET_PANE }, gap: 12 },
      marks: [tl(1, T('pcf'), 6), tl(2, T('mand'), 6)],
    })
  } },
  { name: 'campaign-call-dispositions-list', async run(a, page) {
    await settings(a, page, 'dispositions', 'Standardize call outcomes')
    await tagBox(page, 'Do Not Call', 'dncrow', '[data-h3=setpane]')
    await snapShot(a, page, a.out('campaign-call-dispositions-list'), {
      bound: SET_PANE, fillX: true, pad: 14,
      parts: [{ t: 'Call dispositions', sel: '[data-h3=setpane] h2' }, T('dncrow')],
      marks: [
        tl(1, [{ css: '[data-h3=setpane] input' }, { t: 'Add', sel: '[data-h3=setpane] button' }], 4),
        { n: 2, spec: [{ css: '[data-h3=setpane] [role=switch]', nth: 0 }, { t: 'Positive outcome', within: SET_PANE, nth: 0 }], gap: 3, at: 'above', force: true },
      ],
    })
  } },
  { name: 'detect-voicemail-on-campaign-calls-amd', async run(a, page) {
    await settings(a, page, 'dialer', 'Auto machine detection')
    await tagSwitch(page, 'Auto machine detection', 'amd', '[data-h3=setpane]')
    await snapShot(a, page, a.out('detect-voicemail-on-campaign-calls-amd'), {
      bound: SET_PANE, fillX: true, pad: 14,
      parts: [{ t: 'Dialer settings', sel: '[data-h3=setpane] h2' }, { t: 'Auto machine detection', within: SET_PANE, closest: '.py-3' }],
      stopAt: { spec: { t: 'Recording & transcripts', within: SET_PANE, closest: '.py-3' }, gap: 1 },
      marks: [tl(1, T('amd'), 6)],
    })
  } },
  { name: 'track-campaign-progress-analysis', async run(a, page) {
    await a.load('/campaigns/3003/analysis', 3000)
    await page.waitForFunction(() => document.body.innerText.includes('By user'), { timeout: 20000 })
    await tagBox(page, 'Total calls', 'tiles', 'main')
    await tagBox(page, 'Who dialled when', 'who', 'main')
    await tagBox(page, 'By user', 'byuser', 'main')
    await snapShot(a, page, a.out('track-campaign-progress-analysis'), {
      bound: { css: 'main' }, fillX: true, pad: 16,
      parts: [{ t: 'Analysis', sel: 'main h1,main h2,main p,main span' }, T('byuser')],
      marks: [tl(1, T('tiles'), 6), tl(2, T('who'), 6), tl(3, T('byuser'), 6)],
    })
  } },
  { name: 'track-campaign-progress-list', async run(a, page) {
    await a.load('/campaigns', 3000)
    await tagBox(page, 'Total campaigns', 'st1', 'main')
    await tagBox(page, 'Answer rate', 'st4', 'main')
    await snapShot(a, page, a.out('track-campaign-progress-list'), {
      bound: { css: 'main' }, fillX: true, pad: 16,
      parts: [{ t: 'Campaigns', sel: 'main h1' }, { t: 'Ended', sel: 'main button,main [role=tab]', has: true }],
      stopAt: { spec: { css: 'main table' }, gap: 12 },
      marks: [tl(1, [T('st1'), T('st4')], 6), tl(2, { t: 'All', sel: 'main button,main [role=tab]', has: true, up: 1 }, 6)],
    })
  } },
]

const WIDGET = { css: '.fixed.right-6.bottom-6' }
const BAR = { css: '[data-testid=session-top-bar]' }
const STRIP = { t: 'End session', sel: 'button', minW: 700 }
const BOX = { css: '#__crop' }

// The simulated carrier draws each call's outcome from Math.random: a seeded draw under 0.4 makes every
// call answer and talk for 15 to 39 seconds, so the live screens hold still long enough to capture.
async function answerEveryCall(page) {
  await page.evaluateOnNewDocument(() => {
    let s = 7
    Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s / 4294967296) * 0.4 }
  })
}

async function waitFor(a, page, fn, arg, what, ms = 40000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn, arg)) return
    await a.sleep(250)
  }
  throw new Error('waited for ' + what)
}

const dockSays = (a, page, word, ms) => waitFor(a, page, (w) => (document.querySelector('.fixed.right-6.bottom-6')?.innerText || '').includes(w), word, 'the call panel to say ' + word, ms)
const onPath = (a, page, prefix, ms) => waitFor(a, page, (p) => location.pathname.startsWith(p), prefix, 'the page ' + prefix, ms)

// A fixed box from the left and top of one element to the right and bottom of others, for a crop that spans them.
async function spanBox(page, { l, t, r, b }) {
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

// The smallest element in `scope` whose text holds every one of `needs` (any case), raised to the nearest
// bordered box when `boxed`, becomes [data-h3=<tag>].
async function tagHas(page, tag, needs, { scope = 'body', withSel = null, boxed = false } = {}) {
  await page.evaluate((tag, needs, scope, withSel, boxed) => {
    const low = needs.map((n) => n.toLowerCase())
    const els = [...document.querySelectorAll(`${scope} *`)].filter((e) => {
      const t = (e.innerText || '').toLowerCase()
      const r = e.getBoundingClientRect()
      return r.width > 0 && low.every((n) => t.includes(n)) && (!withSel || e.querySelector(withSel))
    })
    if (!els.length) throw new Error('no element holds ' + needs.join(' + '))
    const area = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height }
    els.sort((x, y) => area(x) - area(y))
    let p = els[0]
    const isBox = (e) => { const cs = getComputedStyle(e); return (parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none') && parseFloat(cs.borderTopLeftRadius) > 0 }
    if (boxed) while (p && !isBox(p)) p = p.parentElement
    p.setAttribute('data-h3', tag)
  }, tag, needs, scope, withSel, boxed)
}

// The call panel's "Your connection" box fills from the voice SDK's samples, which a simulated call never
// sends: feed it the samples a clean line reports, through the same store the app reads.
async function cleanLine(page) {
  await page.evaluate(async () => {
    const m = await import('/src/voice/connectionQuality.ts')
    const legId = m.getConnectionQuality().legId ?? 'line'
    for (const [rtt, jitter] of [[41, 3], [38, 2], [44, 3], [40, 2], [39, 2]]) {
      m.recordConnectionSample(legId, { mos: 4.3, rtt, jitter, packetsLostFraction: 0 })
    }
  })
}

const barCounts = (a, page) => waitFor(a, page, () => /\b[1-9]\d* connected/.test(document.querySelector('[data-testid=session-top-bar]')?.innerText || ''), null, 'the bar to count the call', 15000)

const POWER_RING = [
  { name: 'power-dialer-call-screen-ringing', async run(a, page) {
    await a.load('/campaigns/3002', 2500)
    await page.evaluate((b) => { window.__base = b }, 0.6)
    await a.dialClick('Start Campaign', 600)
    await dockSays(a, page, 'Ringing', 20000)
    await a.sleep(1200)
    await page.mouse.move(4, 4)
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll('main [role=table] [role=row]')].slice(1)
      rows.slice(5).forEach((r) => { r.style.display = 'none' })
      const pagers = [...document.querySelectorAll('main *')].filter((e) => /per page/.test(e.innerText || '') && /\bof 12\b/.test(e.innerText || ''))
      if (pagers.length) pagers[pagers.length - 1].style.display = 'none'
    })
    await a.sleep(300)
    await tagHas(page, 'ringstat', ['Ringing', 'View profile'], { scope: '.fixed.right-6.bottom-6' })
    await tagHas(page, 'ringpill', ['Ringing'], { scope: 'main [role=table]' })
    await tagHas(page, 'strip', ['Power dialing', 'Pause'], { scope: 'main' })
    await tagHas(page, 'stripstat', ['Power dialing session'], { scope: '[data-h3=strip]' })
    await spanBox(page, { l: { css: 'main' }, t: { t: 'Renewal Follow-ups', sel: 'main h1' }, r: { css: 'main' }, b: WIDGET })
    await snapShot(a, page, a.out('power-dialer-call-screen-ringing'), {
      bound: BOX, boundPad: { t: 16, b: 12 }, fillX: true, fillY: true, pad: 0,
      marks: [
        tl(1, T('stripstat'), 4),
        { n: 2, spec: T('ringpill'), gap: 4, at: 'right', force: true },
        tl(3, T('ringstat'), 4),
        { n: 4, spec: { t: 'End', sel: 'button', within: WIDGET, has: true }, gap: 4, at: 'left', force: true },
      ],
    })
  } },
]

const POWER_CALL = [
  { name: 'power-dialer-call-screen-connected', async run(a, page) {
    await answerEveryCall(page)
    await a.load('/campaigns/3002', 2500)
    await a.dialClick('Start Campaign', 300)
    await dockSays(a, page, 'Connected', 30000)
    await onPath(a, page, '/contacts/', 20000)
    await barCounts(a, page)
    await cleanLine(page)
    await a.sleep(1500)
    await page.mouse.move(4, 4)
    await tagHas(page, 'hdr', ['Log a call', 'Edit'], { scope: 'main', boxed: true })
    await tagHas(page, 'tiles', ['Connected', 'View profile'], { scope: '.fixed.right-6.bottom-6' })
    await spanBox(page, { l: BAR, t: BAR, r: BAR, b: WIDGET })
    await snapShot(a, page, a.out('power-dialer-call-screen-connected'), {
      bound: BOX, fillX: true, fillY: true, pad: 0, boundPad: { b: 12 },
      marks: [
        { n: 1, spec: { t: 'Open campaign', sel: 'button,a', within: BAR }, gap: 3, at: 'left', force: true },
        tl(2, T('hdr'), 4),
        { n: 3, spec: T('tiles'), gap: 4, at: 'tr', force: true },
        { n: 4, spec: { t: 'End', sel: 'button', within: WIDGET, has: true }, gap: 4, at: 'left', force: true },
      ],
    })
  } },
]

const PARALLEL_CALL = [
  { name: 'parallel-dialer-call-screen-connected', async run(a, page) {
    await answerEveryCall(page)
    await a.load('/campaigns/3004', 2500)
    await a.click({ t: 'Settings', sel: 'main button' }, 1500)
    await a.click({ css: '#cancelled-redial-limit' }, 800)
    await a.click({ t: '2 times', sel: '[role=option]' }, 600)
    await a.click({ t: 'Save changes', sel: '[role=dialog] button' }, 1500)
    await a.dialClick('Start Campaign', 600)
    await onPath(a, page, '/contacts/', 40000)
    await dockSays(a, page, 'Connected', 10000)
    await barCounts(a, page)
    await cleanLine(page)
    await a.sleep(600)
    await page.mouse.move(4, 4)
    await tagHas(page, 'hdr', ['Log a call', 'Edit'], { scope: 'main', boxed: true })
    await tagHas(page, 'pstat', ['Connected', 'View profile'], { scope: '.fixed.right-6.bottom-6' })
    await spanBox(page, { l: BAR, t: BAR, r: BAR, b: WIDGET })
    await snapShot(a, page, a.out('parallel-dialer-call-screen-connected'), {
      bound: BOX, fillX: true, fillY: true, pad: 0, boundPad: { b: 12 },
      marks: [
        { n: 1, spec: { t: 'Open campaign', sel: 'button,a', within: BAR }, gap: 3, at: 'left', force: true },
        tl(2, T('hdr'), 4),
        tl(3, T('pstat'), 4),
        { n: 4, spec: { t: 'End', sel: 'button', within: WIDGET, has: true }, gap: 4, at: 'left', force: true },
      ],
    })
  } },
  { name: 'parallel-dialer-call-screen-wrap', async run(a, page) {
    await onPath(a, page, '/campaigns/', 70000)
    await waitFor(a, page, () => /Next call in/.test(document.body.innerText), null, 'the countdown', 20000)
    await a.sleep(800)
    await page.mouse.move(4, 4)
    await snapShot(a, page, a.out('parallel-dialer-call-screen-wrap'), {
      bound: { css: 'main' }, fillX: true, pad: 12,
      parts: [{ t: 'Event Invites', sel: 'main h1' }, STRIP, { t: 'Log outcome', sel: 'main button' }],
      stopAt: { spec: { t: 'to dial', has: true, sel: 'main p,main div,main span' }, gap: 30 },
      marks: [
        tl(1, { t: 'Wrapping up…', has: true, sel: 'main span,main div' }, 4),
        tl(2, [{ t: 'Next call in', has: true, sel: 'main button' }, { t: 'Extend', sel: 'main button', has: true }], 4),
        tl(3, { t: 'Log outcome', sel: 'main button' }, 4),
      ],
    })
  } },
  { name: 'track-campaign-progress-card', async run(a, page) {
    await page.mouse.move(4, 4)
    await tagHas(page, 'prog', ['to dial', 'Skipped', '%'], { scope: 'main', withSel: 'svg' })
    await tagHas(page, 'chips', ['Connected', 'Voicemail', 'Skipped'], { scope: '[data-h3=prog]' })
    await tagHas(page, 'todial', ['to dial', 'finished'], { scope: '[data-h3=prog]' })
    const cardBg = await page.evaluate(() => {
      let e = document.querySelector('[data-h3=prog]')
      while (e && getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)') e = e.parentElement
      return e ? getComputedStyle(e).backgroundColor : 'rgb(255, 255, 255)'
    })
    await snapShot(a, page, a.out('track-campaign-progress-card'), {
      bound: T('prog'), boundPad: { t: 30, r: 0, b: 28, l: 0 }, fillX: true, fillY: true, pad: 0,
      keep: T('prog'), keepPad: 0, blankColor: cardBg,
      marks: [{ n: 1, spec: { css: '[data-h3=prog] > svg' }, gap: 4, at: 'top', force: true }, { n: 2, spec: T('todial'), gap: 4, at: 'right', force: true }, { n: 3, spec: T('chips'), gap: 4, at: 'below', force: true }],
    })
  } },
  { name: 'parallel-dropped-calls-and-redials-leads', async run(a, page) {
    await waitFor(a, page, () => /re-dials? left/.test(document.querySelector('main')?.innerText || ''), null, 'a re-dials left note', 40000)
    await a.sleep(400)
    await page.mouse.move(4, 4)
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll('main [role=table] [role=row]')].slice(1)
      const first = rows.findIndex((r) => /re-dials? left/.test(r.innerText))
      rows.forEach((r, i) => { if (i < first - 1) r.style.display = 'none' })
      const st = document.createElement('style')
      st.textContent = 'main [role=table] [role=row] > :nth-child(n+8) { visibility: hidden !important }'
      document.head.appendChild(st)
    })
    await a.sleep(500)
    await tagHas(page, 'todial', ['to dial', 'waiting for a re-dial', 'finished'], { scope: 'main' })
    await tagHas(page, 'notecell', ['Cancelled', 're-dial', 'left'], { scope: 'main [role=table]' })
    await tagHas(page, 'pager', ['of 15', 'per page'], { scope: 'main' })
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll('main [role=table] [role=row]')].slice(1).filter((r) => r.style.display !== 'none')
      const last = rows[rows.length - 1]
      if (last) last.setAttribute('data-h3', 'lastrow')
    })
    await snapShot(a, page, a.out('parallel-dropped-calls-and-redials-leads'), {
      bound: { css: 'main' }, fillX: true, pad: 12,
      parts: [T('todial'), T('lastrow')],
      stopAt: { spec: T('pager'), gap: 0 },
      marks: [tl(1, T('todial'), 4), { n: 2, spec: T('notecell'), gap: 6, at: 'right', force: true }],
    })
  } },
]

// The parallel-only settings of a campaign, with their menus open.
async function openPick(a, page, css) {
  await campaignSettings(a, page, 3004)
  await a.click({ css: `[data-h3=top] ${css}` }, 900)
  await page.mouse.move(4, 4)
  await a.sleep(300)
  await page.evaluate(() => {
    const l = document.querySelector('[role=listbox]')
    let w = l
    while (w.parentElement && w.parentElement !== document.body) w = w.parentElement
    w.setAttribute('data-h3', 'menu')
  })
}

const PARALLEL_SETTINGS = [
  { name: 'power-or-parallel-dialer-type', async run(a, page) {
    await a.load('/campaigns/new', 2500)
    await page.waitForFunction(() => document.body.innerText.includes('Dialer Type'), { timeout: 20000 })
    await page.mouse.move(4, 4)
    await tagHas(page, 'pcard', ['Dials one prospect'], { scope: 'main', boxed: true })
    await tagHas(page, 'qcard', ['Dials multiple prospects'], { scope: 'main', boxed: true })
    await snapShot(a, page, a.out('power-or-parallel-dialer-type'), {
      bound: { css: 'main' }, pad: 40,
      parts: [{ label: 'Dialer Type', self: true }, T('pcard'), T('qcard')],
      marks: [{ n: 1, spec: T('pcard'), gap: 4, at: 'left', force: true }, tl(2, T('qcard'), 4)],
    })
  } },
  { name: 'choose-parallel-lines-select', async run(a, page) {
    await openPick(a, page, '#settings-parallel-lines')
    await snapShot(a, page, a.out('choose-parallel-lines-select'), {
      ...SETTINGS_DIALOG, keep: [TOP, T('menu')], pad: 8,
      parts: [CARD('General'), T('menu')],
      marks: [tl(1, [{ css: '[data-h3=top] #settings-parallel-lines' }, T('menu')], 4)],
    })
  } },
  { name: 'parallel-dropped-calls-and-redials-setting', async run(a, page) {
    await openPick(a, page, '#cancelled-redial-limit')
    await tagHas(page, 'cwt', ['Calling window', 'Only dial during'], { scope: '[data-h3=top]' })
    await snapShot(a, page, a.out('parallel-dropped-calls-and-redials-setting'), {
      ...SETTINGS_DIALOG, keep: [TOP, T('menu')], pad: 8,
      stopAt: { spec: T('cwt'), gap: 4 },
      parts: [{ t: 'Re-dial cancelled leads', within: TOP, closest: '.py-4' }, T('menu')],
      marks: [tl(1, [{ css: '[data-h3=top] #cancelled-redial-limit' }, T('menu')], 4)],
    })
  } },
  { name: 'parallel-voicemail-drop-picker', async run(a, page) {
    await openPick(a, page, '[aria-label="Voicemail drop"]')
    await snapShot(a, page, a.out('parallel-voicemail-drop-picker'), {
      ...SETTINGS_DIALOG, bound: [TOP, T('menu')], keep: [TOP, T('menu')], pad: 8,
      parts: [{ t: 'Voicemail drop', within: TOP, closest: '.py-4' }, T('menu')],
      marks: [
        tl(1, { css: '[data-h3=top] [aria-label="Voicemail drop"]' }, 4),
        { n: 2, spec: { t: 'Plays only when answering-machine detection is', has: true, within: TOP, sel: 'p,div,span' }, gap: 4, at: 'left', force: true },
      ],
    })
  } },
  { name: 'detect-voicemail-on-campaign-calls-drops', async run(a, page) {
    await settings(a, page, 'voicemail-drops', 'Add voicemail drop')
    await snapShot(a, page, a.out('detect-voicemail-on-campaign-calls-drops'), {
      bound: SET_PANE, fillX: true, pad: 14,
      parts: [{ t: 'Voicemail drops', sel: '[data-h3=setpane] h2' }, { css: '[data-h3=setpane] table' }],
      marks: [
        tl(1, { t: 'Add voicemail drop', sel: '[data-h3=setpane] button', has: true }, 4),
        tl(2, { t: 'Your quote is ready', within: SET_PANE, closest: 'tr' }, 3),
      ],
    })
  } },
  { name: 'why-a-parallel-session-stops-not-dialing', async run(a, page) {
    await a.load('/campaigns/3003', 3000)
    await page.waitForFunction(() => /not dialing/i.test(document.querySelector('main')?.innerText || ''), { timeout: 20000 })
    await page.mouse.move(4, 4)
    await tagHas(page, 'nd', ['not dialing', 'Resume dialing'], { scope: 'main' })
    await tagHas(page, 'ndtext', ['Resume to pick up where it stopped'], { scope: 'main' })
    await tagHas(page, 'ndempty', ['No leads in the dial queue yet'], { scope: 'main' })
    await snapShot(a, page, a.out('why-a-parallel-session-stops-not-dialing'), {
      bound: { css: 'main' }, fillX: true, pad: 12,
      parts: [{ t: 'Cold Outreach Blitz', sel: 'main h1' }, T('nd')],
      stopAt: { spec: T('ndempty'), gap: -6 },
      marks: [
        tl(1, T('ndtext'), 4),
        tl(2, { t: 'Resume dialing', sel: 'main button', has: true }, 4),
      ],
    })
  } },
]

export const sessions = [
  { opts: { width: 1440, height: 1800 }, shots: POWER },
  { opts: { width: 1280, height: 900 }, shots: POWER_RING },
  { opts: { width: 1280, height: 900 }, shots: POWER_CALL },
  { opts: { width: 1280, height: 900 }, shots: PARALLEL_CALL },
  { opts: { width: 1440, height: 1800 }, shots: PARALLEL_SETTINGS },
]
