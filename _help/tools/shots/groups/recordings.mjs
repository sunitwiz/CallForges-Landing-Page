// The Recordings and transcripts collection: a number's switches, a campaign's switch, Record on a
// live call, a call's recording, transcript and summary, sharing, and why a call has none.
// Mock mode's showcase call is 55018 (recorded and transcribed), 55012 is recorded only, 55004 is
// from a number that does not record. Number 14 records nothing, number 13 records only.
const DLG = { css: '[role=dialog]' }
const ALERT = { css: '[role=alertdialog]' }
const AGREE = { css: '[role=alertdialog] button[role=checkbox]' }
const PANEL = { t: 'Logs', sel: 'button', minW: 280, minH: 420 }
const DIAL = { t: 'Dial', sel: 'button,a', within: { css: 'main' } }

async function setStorage(page, key, value) {
  await page.evaluate((k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch {} }, key, value)
}

// Places the crop box at page coordinates worked out in the page by `compute`, which gets
// `find(spec)` (a rect) and `clear(y, dir)` (y moved up or down until no line of text straddles it).
async function place(page, compute, arg) {
  await page.evaluate((src, arg) => {
    const find = (s) => window.__find(s).getBoundingClientRect()
    const lines = []
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.textContent.trim() || n.parentElement.closest('#__marks')) continue
      const r = document.createRange()
      r.selectNodeContents(n)
      lines.push(...r.getClientRects())
    }
    for (const e of document.querySelectorAll('svg,input,textarea,[role=switch],[role=combobox],button')) {
      const cs = getComputedStyle(e)
      if (e.tagName === 'BUTTON' && parseFloat(cs.borderTopWidth) === 0 && cs.backgroundColor === 'rgba(0, 0, 0, 0)') continue
      lines.push(e.getBoundingClientRect())
    }
    const live = lines.filter((r) => r.width > 0 && r.height > 0 && r.height < 80)
    const clear = (y, dir) => {
      for (let i = 0; i < 200 && live.some((r) => r.top - 1 < y && r.bottom + 1 > y); i++) y += dir
      return y
    }
    const [x0, y0, x1, y1] = new Function('find', 'clear', 'arg', src)(find, clear, arg)
    document.getElementById('__crop')?.remove()
    const d = document.createElement('div')
    d.id = '__crop'
    d.style.cssText = `position:fixed;left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px;pointer-events:none`
    document.body.appendChild(d)
  }, compute.toString().replace(/^[^{]*{/, '').replace(/}$/, ''), arg)
}
const BOX = { css: '#__crop' }

// Scrolls the element `spec` finds to the top of its scroll box, leaving `room` above it.
async function scrollNear(page, spec, room = 40) {
  await page.evaluate((s, room) => {
    const e = window.__find(s)
    e.scrollIntoView({ block: 'start' })
    let p = e.parentElement
    while (p && !(p.scrollHeight > p.clientHeight + 2 && ['auto', 'scroll'].includes(getComputedStyle(p).overflowY))) p = p.parentElement
    if (p) p.scrollTop = Math.max(0, p.scrollTop - room)
  }, spec, room)
  await new Promise((r) => setTimeout(r, 500))
}

// A number's settings page: from its rail to its header's last button, down to below `arg`.
function numberPage() {
  const rail = find({ t: 'General', sel: 'button,a' })
  const more = find({ t: 'More actions for this number', sel: 'button' })
  const b = find(arg)
  return [Math.max(rail.left - 14, find({ css: 'main' }).left + 1), 1, more.right + 14, clear(b.bottom + 16, 1)]
}

async function dialAndConnect(a, page) {
  await a.nav('/dashboard', 1500)
  await a.click(DIAL, 1200)
  await a.type({ t: 'Enter number', sel: 'input' }, '2125550100', 500)
  await page.evaluate(() => { window.__base = 0 })
  await a.dialClick({ t: 'Call', sel: 'button', within: PANEL }, 1100)
  await page.evaluate(() => { window.__base = 0.999 })
  await a.sleep(3000)
}

// Moves the badges of the marks numbered in `ns` to the middle of their outline's left side, for a
// control with labels just above both of its top corners.
async function badgeLeft(page, ns) {
  await page.evaluate((ns) => {
    if (!window.__markOrig) window.__markOrig = window.__mark
    window.__mark = (marks) => {
      window.__markOrig(marks)
      const layer = document.getElementById('__marks')
      marks.forEach((m, i) => {
        if (!ns.includes(m.n)) return
        const r = layer.children[i].getBoundingClientRect(), b = layer.children[marks.length + i]
        b.style.left = `${r.left - 25}px`
        b.style.top = `${r.top + r.height / 2 - 11}px`
      })
    }
  }, ns)
}

// The whole live call widget, with a narrow margin around it; the page behind it is hidden so no
// half line of it shows in the margin.
function widgetBox() {
  let w = window.__find({ t: 'Live call', sel: 'span,div' })
  while (w.parentElement && getComputedStyle(w).position !== 'fixed') w = w.parentElement
  document.querySelector('main').style.visibility = 'hidden'
  w.style.visibility = 'visible'
  const r = w.getBoundingClientRect()
  return [r.left - 10, r.top - 10, Math.min(innerWidth - 1, r.right + 10), r.bottom + 10]
}

// Clicking Record scrolls the widget's body; this puts it back at the top, as the call opens, and
// names the tile's circle for its mark.
async function settleWidget(page) {
  await page.evaluate(() => {
    const rec = window.__find({ t: 'Record', sel: 'button' })
    rec.firstElementChild.id = '__rec'
    for (let p = rec.parentElement; p; p = p.parentElement) if (p.scrollTop) p.scrollTop = 0
  })
  await new Promise((r) => setTimeout(r, 500))
}

const WARM = { name: 'warm', async run(a) { await a.load('/dashboard', 5000) } }

const NUMBERS = [
  { name: 'warm', async run(a, page) {
    page.on('dialog', (d) => d.accept().catch(() => {}))
    await a.load('/dashboard', 5000)
  } },
  { name: 'turn-on-call-recording-switch', async run(a, page) {
    await a.load('/numbers/14?section=recording', 3000)
    await a.click({ label: 'Call recording', ctrl: true }, 900)
    await place(page, numberPage, { t: 'Campaign calls follow', has: true, sel: 'p' })
    await a.shot(a.out('turn-on-call-recording-switch'), {
      crop: BOX, pad: 0, scrollTo: false, leftOf: { css: 'main' },
      marks: [
        { n: 1, gap: -4, spec: { t: 'Recording & transcripts', sel: 'button,a' } },
        { n: 2, spec: { label: 'Call recording', ctrl: true } },
        { n: 3, spec: { t: 'Save changes', sel: 'button' } },
      ],
    })
  } },
  { name: 'turn-on-transcripts-and-ai-summaries-consent', async run(a) {
    await a.load('/numbers/13?section=recording', 3000)
    await a.click({ label: 'Call transcription and summary', ctrl: true }, 1200)
    await a.click(AGREE, 500)
    await a.shot(a.out('turn-on-transcripts-and-ai-summaries-consent'), {
      crop: ALERT, extra: [{ t: 'Recording & transcripts', sel: 'h1,h2' }], scrollTo: false, maxCss: 820,
      marks: [
        { n: 1, gap: 4, spec: AGREE },
        { n: 2, spec: { t: 'I agree, turn on', sel: 'button', within: ALERT } },
      ],
    })
  } },
  { name: 'turn-on-transcripts-and-ai-summaries-language', async run(a, page) {
    await a.click({ t: 'I agree, turn on', sel: 'button', within: ALERT }, 1200)
    await a.click({ label: 'Transcription language', ctrl: true }, 1100)
    await place(page, function () {
      const rail = find({ t: 'General', sel: 'button,a' })
      const more = find({ t: 'More actions for this number', sel: 'button' })
      const list = document.querySelector('[role=listbox]').getBoundingClientRect()
      const card = window.__find({ label: 'Call recording', ctrl: true }).closest('.rounded-xl').getBoundingClientRect()
      return [Math.max(rail.left - 14, find({ css: 'main' }).left + 1), 1, more.right + 14, Math.max(list.bottom, card.bottom) + 16]
    })
    await a.shot(a.out('turn-on-transcripts-and-ai-summaries-language'), {
      crop: BOX, pad: 0, scrollTo: false,
      marks: [
        { n: 1, spec: { label: 'Call transcription and summary', ctrl: true } },
        { n: 2, spec: { css: '[role=listbox]' } },
        { n: 3, spec: { t: 'Save changes', sel: 'button' } },
      ],
    })
    await a.key('Escape', 500)
  } },
  { name: 'record-campaign-calls-checkbox', async run(a) {
    await a.load('/campaigns/new', 3000)
    await a.shot(a.out('record-campaign-calls-checkbox'), {
      crop: { label: 'Audience', self: true }, extra: [{ label: 'Use the lead/contact', starts: true, self: true }],
      marks: [{ n: 1, spec: { label: 'Enable default call recording', starts: true, self: true } }],
    })
  } },
]

const LIVE = [
  { name: 'pause-or-start-recording-during-a-call-pause', async run(a, page) {
    await a.load('/dashboard', 4000)
    await setStorage(page, 'pd.mockRec', 'recording')
    await setStorage(page, 'pd.mockRecConsent', 'yes')
    await dialAndConnect(a, page)
    await a.click({ t: 'Record', sel: 'button' }, 1500)
    await settleWidget(page)
    await badgeLeft(page, [1, 2])
    await place(page, widgetBox)
    await a.shot(a.out('pause-or-start-recording-during-a-call-pause'), {
      crop: BOX, pad: 0, minCssW: 0, scrollTo: false,
      marks: [
        { n: 1, gap: 2, spec: { css: '#__rec' } },
        { n: 2, gap: 2, spec: { css: '[data-testid=live-call-recording]' } },
      ],
    })
  } },
]

const CONSENT = [
  { name: 'pause-or-start-recording-during-a-call-consent', async run(a, page) {
    await a.load('/dashboard', 4000)
    await setStorage(page, 'pd.mockRec', 'off')
    await setStorage(page, 'pd.mockRecConsent', 'no')
    await dialAndConnect(a, page)
    await a.click({ t: 'Record', sel: 'button' }, 1500)
    await settleWidget(page)
    await place(page, widgetBox)
    await a.shot(a.out('pause-or-start-recording-during-a-call-consent'), {
      crop: BOX, pad: 0, minCssW: 0, scrollTo: false,
      marks: [{ n: 1, gap: 0, spec: { t: 'Confirm and record', sel: 'button' } }],
    })
    await setStorage(page, 'pd.mockRec', null)
    await setStorage(page, 'pd.mockRecConsent', null)
  } },
]

const CALLS = [
  WARM,
  { name: 'listen-to-a-recording-and-read-its-transcript-cards', async run(a, page) {
    await a.load('/call-logs?call=id:55018', 4000)
    await scrollNear(page, { card: 'Recording', within: DLG })
    await place(page, function () {
      const rec = window.__rect({ card: 'Recording', within: { css: '[role=dialog]' } })
      const walk = document.createTreeWalker(document.querySelector('[role=dialog]'), NodeFilter.SHOW_TEXT)
      let n = walk.nextNode()
      while (n && !n.textContent.includes('Thursday at 2 PM then')) n = walk.nextNode()
      const line = n.parentElement.getBoundingClientRect()
      return [rec.x - 18, rec.y - 18, rec.x + rec.w + 18, clear(line.bottom + 12, -1)]
    })
    await a.shot(a.out('listen-to-a-recording-and-read-its-transcript-cards'), {
      crop: BOX, pad: 0, scrollTo: false,
      marks: [
        { n: 1, spec: { t: 'Play recording', sel: 'button', within: DLG } },
        { n: 2, spec: { t: 'Search transcript…', sel: 'input', within: DLG } },
      ],
    })
  } },
  { name: 'generate-a-transcript-for-a-call-card', async run(a) {
    await a.load('/call-logs?call=id:55012', 4000)
    await a.shot(a.out('generate-a-transcript-for-a-call-card'), {
      crop: { card: 'Recording', within: DLG }, extra: [{ card: 'Transcript', within: DLG }],
      marks: [{ n: 1, spec: { t: 'Generate transcript', sel: 'button', within: DLG } }],
    })
  } },
  { name: 'generate-a-transcript-for-a-call-consent', async run(a) {
    await a.click({ t: 'Generate transcript', sel: 'button', within: DLG }, 1200)
    await a.click(AGREE, 500)
    await a.shot(a.out('generate-a-transcript-for-a-call-consent'), {
      crop: ALERT, extra: [{ card: 'Transcript', within: DLG }], scrollTo: false, maxCss: 820,
      marks: [
        { n: 1, gap: 4, spec: AGREE },
        { n: 2, spec: { t: 'I agree, transcribe', sel: 'button', within: ALERT } },
      ],
    })
    await a.click({ t: 'Cancel', sel: 'button', within: ALERT }, 700)
  } },
  { name: 'why-a-call-has-no-recording-or-transcript-notice', async run(a, page) {
    await a.load('/call-logs?call=id:55004', 4000)
    await scrollNear(page, { card: 'Recording', within: DLG })
    await place(page, function () {
      const rec = window.__rect({ card: 'Recording', within: { css: '[role=dialog]' } })
      const tr = window.__rect({ card: 'Transcript', within: { css: '[role=dialog]' } })
      return [rec.x - 24, rec.y - 15, rec.x + rec.w + 18, tr.y + tr.h + 14]
    })
    // Each mark sits 2 px inside its card, so the crop's room for a badge stops short of the card above.
    await page.evaluate(() => {
      for (const [id, title] of [['__m1', 'Recording'], ['__m2', 'Transcript']]) {
        const r = window.__rect({ card: title, within: { css: '[role=dialog]' } })
        const d = document.createElement('div')
        d.id = id
        d.style.cssText = `position:fixed;left:${r.x + 2}px;top:${r.y + 2}px;width:${r.w - 4}px;height:${r.h - 4}px;pointer-events:none`
        document.body.appendChild(d)
      }
    })
    await a.shot(a.out('why-a-call-has-no-recording-or-transcript-notice'), {
      crop: BOX, pad: 0, scrollTo: false,
      marks: [
        { n: 1, gap: 0, spec: { css: '#__m1' } },
        { n: 2, gap: 0, spec: { css: '#__m2' } },
      ],
    })
  } },
]

const SUMMARY = [
  WARM,
  { name: 'read-a-call-ai-summary-summary', async run(a, page) {
    await a.load('/call-logs?call=id:55018', 4000)
    await a.click({ t: 'Insights', sel: 'button,a,[role=tab]', within: DLG }, 2500)
    await a.scrollTo({ card: 'AI summary', within: DLG }, 'end', 600)
    await place(page, function () {
      const d = find({ css: '[role=dialog]' })
      const r = window.__rect({ card: 'AI summary', within: { css: '[role=dialog]' } })
      return [r.x - 18, r.y - 12, r.x + r.w + 18, Math.min(r.y + r.h + 16, d.bottom - 2)]
    })
    await a.shot(a.out('read-a-call-ai-summary-summary'), {
      crop: BOX, pad: 0, scrollTo: false,
      marks: [{ n: 1, gap: 8, spec: [
        { t: 'AI summary', sel: 'h2,h3,h4,p,div,span', within: DLG, textRect: true },
        { t: 'Christopher asked', starts: true, sel: 'p', within: DLG, textRect: true },
        { t: 'Next step:', starts: true, sel: 'p', within: DLG, textRect: true },
      ] }],
    })
  } },
]

const SHARING = [
  WARM,
  { name: 'share-or-download-a-recording-setting', async run(a) {
    await a.nav('/settings?section=dialer', 2500)
    await a.click({ label: 'Secured recording links', ctrl: true }, 1200)
    await a.shot(a.out('share-or-download-a-recording-setting'), {
      crop: ALERT, extra: [{ card: 'Secured recording links' }], scrollTo: false, leftOf: DLG, maxCss: 820,
      marks: [{ n: 1, spec: { t: 'Allow sharing', sel: 'button', within: ALERT } }],
    })
  } },
  { name: 'share-or-download-a-recording-share', async run(a, page) {
    await a.click({ t: 'Allow sharing', sel: 'button', within: ALERT }, 1500)
    await a.click('Close settings', 900)
    await a.nav('/call-logs', 2500)
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 3, { timeout: 15000 })
    await a.click({ t: 'Completed', sel: '[role=tab],button' }, 1800)
    await a.click({ css: 'tbody tr' }, 3000)
    await a.shot(a.out('share-or-download-a-recording-share'), {
      crop: { card: 'Recording', within: DLG },
      marks: [{ n: 1, spec: [{ t: 'Share', sel: 'button', within: DLG }, { t: 'Download', sel: 'button', within: DLG }] }],
    })
  } },
]

export const sessions = [
  { opts: { width: 1280, height: 1000 }, shots: NUMBERS },
  { opts: { width: 1280, height: 1000 }, shots: LIVE },
  { opts: { width: 1280, height: 1000 }, shots: CONSENT },
  { opts: { width: 1280, height: 1000 }, shots: CALLS },
  { opts: { width: 1280, height: 1000 }, shots: SUMMARY },
  { opts: { width: 1280, height: 1000 }, shots: SHARING },
]
