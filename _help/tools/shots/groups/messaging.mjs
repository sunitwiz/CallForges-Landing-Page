// The SMS collection: the Inbox, a conversation, New message, the counter, the texting settings,
// saved replies, the Text messaging card and the SMS chip on Phone Numbers.
import { snapShot } from './_snap.mjs'

const MAIN = { css: 'main' }
const PANE = { css: '[data-h3=pane]' }
const SET_PANE = { css: '[data-h3=setpane]' }
const SIG = { css: '[data-h3=sig]' }

// Tag the inbox's right-hand pane (the open conversation or New message) as [data-h3=pane].
async function tagPane(page) {
  await page.evaluate(() => {
    let p = document.querySelector('main textarea[aria-label="Text"]')
    while (p && !/Today|New message/.test(p.innerText)) p = p.parentElement
    while (p.parentElement && p.parentElement.getBoundingClientRect().width - p.getBoundingClientRect().width < 4) p = p.parentElement
    p.setAttribute('data-h3', 'pane')
  })
}

// Tick a conversation's checkbox in the list by the contact's name or number.
async function tick(page, name) {
  await page.evaluate((n) => {
    const e = [...document.querySelectorAll('main span,main p,main div')].find((x) => x.innerText.trim() === n)
    let p = e
    while (p && !p.querySelector('[role=checkbox],input[type=checkbox]')) p = p.parentElement
    p.querySelector('[role=checkbox],input[type=checkbox]').setAttribute('data-h3-ck', n)
  }, name)
  await page.click(`[data-h3-ck="${name}"]`)
  await new Promise((r) => setTimeout(r, 500))
}

async function inbox(a, page) {
  await a.load('/messages', 2500)
  await page.waitForFunction(() => document.body.innerText.includes('Ryan Foster'), { timeout: 20000 })
  await page.mouse.move(page.viewport().width - 10, page.viewport().height - 10)
}

async function openConversation(a, page, name) {
  await inbox(a, page)
  await a.click({ t: name }, 1500)
  await tagPane(page)
  await page.mouse.move(page.viewport().width - 10, 4)
}

// Size the page so the table's columns through `upTo` show in full and the next one starts under
// the sticky Actions column.
async function fitColumns(a, page, upTo) {
  const need = await page.evaluate((upTo) => {
    const t = document.querySelector('main table')
    const ths = [...t.querySelectorAll('thead th')]
    const last = ths.findIndex((th) => th.innerText.trim().startsWith(upTo))
    const sum = ths.slice(0, last + 1).reduce((n, th) => n + th.getBoundingClientRect().width, 0)
    const actions = ths[ths.length - 1].getBoundingClientRect().width
    const main = document.querySelector('main').getBoundingClientRect()
    return Math.ceil(sum + actions + (main.width - t.parentElement.clientWidth) + main.left)
  }, upTo)
  await page.setViewport({ ...page.viewport(), width: need })
  await a.sleep(900)
}

async function settings(a, page, section, text) {
  await a.load(`/settings?section=${section}`, 2500)
  await page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 20000 }, text)
  await page.evaluate(() => {
    const h = document.querySelector('[role=dialog] h2')
    h.closest('.overflow-y-auto').setAttribute('data-h3', 'setpane')
  })
  await page.mouse.move(4, 4)
  await a.sleep(400)
}

const OVERLAY = () => {
  for (const e of document.querySelectorAll('[data-slot=dialog-overlay]')) Object.assign(e.style, { background: 'rgb(244, 244, 247)', backdropFilter: 'none' })
}

const INBOX = [
  { name: 'get-started-with-sms-inbox', async run(a, page) {
    await inbox(a, page)
    await page.evaluate(() => {
      const s = document.querySelector('main input[aria-label="Search conversations"]')
      let p = s
      while (p && !p.innerText.includes('Ryan Foster')) p = p.parentElement
      const list = [...p.querySelectorAll('*')].find((e) => e.innerText?.startsWith('Conversations (') && e.innerText.includes('Ryan Foster') && e.getBoundingClientRect().width < 600)
      list.setAttribute('data-h3', 'list')
    })
    await snapShot(a, page, a.out('get-started-with-sms-inbox'), {
      fillX: true, fillY: true,
      marks: [
        { n: 1, spec: { css: 'aside a[href="/messages"]' }, gap: 2 },
        { n: 2, spec: { t: 'Sales', has: true, sel: 'main button' } },
        { n: 3, spec: { css: '[data-h3=list]' } },
      ],
    })
  } },
  { name: 'the-messaging-inbox-views', async run(a, page) {
    await inbox(a, page)
    await page.evaluate(() => {
      let p = document.querySelector('main input[aria-label="Search conversations"]')
      while (p && !p.innerText.includes('Clear filters')) p = p.parentElement
      p.setAttribute('data-h3', 'filters')
    })
    await snapShot(a, page, a.out('the-messaging-inbox-views'), {
      bound: MAIN, fillX: true,
      parts: [{ t: 'Inbox', sel: 'main h1' }, { t: 'Opted out', sel: 'main span,main div' }],
      marks: [
        { n: 1, spec: { css: 'main [role=group]' }, gap: 3 },
        { n: 2, spec: { css: '[data-h3=filters]' }, gap: 3 },
        { n: 3, spec: [{ t: '+1 (817) 555-0122', sel: 'main span,main div' }, { t: 'Opted out', sel: 'main span,main div' }], gap: 4 },
      ],
    })
  } },
  { name: 'the-messaging-inbox-bulk', async run(a, page) {
    await inbox(a, page)
    for (const n of ['Matthew Collins', 'Christopher Hayes', '+1 (312) 555-0188']) await tick(page, n)
    await page.evaluate(() => {
      const b = document.querySelector('main button[aria-label="Clear selection"]')
      let p = b
      while (p && !p.innerText.includes('Ryan Foster')) p = p.parentElement
      p.setAttribute('data-h3', 'list')
      let bar = b
      while (bar && !bar.querySelector('[aria-label^="More actions"]')) bar = bar.parentElement
      bar.setAttribute('data-h3', 'bar')
    })
    await page.mouse.move(page.viewport().width - 10, 4)
    await snapShot(a, page, a.out('the-messaging-inbox-bulk'), {
      bound: { css: '[data-h3=list]' }, boundPad: { t: 14, r: 14, b: 14, l: 14 }, fillX: true, fillY: true, pad: 0,
      marks: [
        { n: 1, spec: ['Matthew Collins', 'Christopher Hayes', '+1 (312) 555-0188'].map((n) => ({ css: `[data-h3-ck="${n}"]` })) },
        { n: 2, spec: [{ t: 'Close', sel: '[data-h3=bar] button' }, { css: '[data-h3=bar] [aria-label^="More actions"]' }] },
      ],
    })
  } },
]

const CONVERSATION = [
  { name: 'send-and-receive-sms-status', async run(a, page) {
    await openConversation(a, page, 'Lauren Price')
    await page.evaluate(() => {
      const st = [...document.querySelectorAll('[data-h3=pane] span,[data-h3=pane] div')].find((e) => e.innerText.trim() === 'Delivered')
      st.setAttribute('data-h3s', 'st')
      let line = st.parentElement
      while (line && !/\d:\d\d/.test(line.innerText)) line = line.parentElement
      const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT)
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!/^\d{1,2}:\d{2}\s?[AP]M$/.test(n.textContent.trim())) continue
        const w = document.createElement('span')
        w.setAttribute('data-h3s', 'tm')
        n.parentNode.insertBefore(w, n)
        w.appendChild(n)
        break
      }
    })
    await snapShot(a, page, a.out('send-and-receive-sms-status'), {
      bound: PANE, boundPad: { t: 16, r: 16, l: 16 }, fillX: true, startAt: { spec: PANE, gap: 16 },
      parts: [{ t: 'Call', sel: '[data-h3=pane] button' }, { t: 'The carrier couldn’t deliver', has: true, sel: '[data-h3=pane] p,[data-h3=pane] span,[data-h3=pane] div' }],
      marks: [
        { n: 1, spec: [{ css: '[data-h3s=tm]' }, { css: '[data-h3s=st]' }], gap: 1 },
        { n: 2, spec: { t: 'Try again', sel: '[data-h3=pane] button,[data-h3=pane] a' }, gap: 2, at: 'right', force: true },
      ],
    })
  } },
  { name: 'send-and-receive-sms-new', async run(a, page) {
    await inbox(a, page)
    await a.click({ t: 'New message', sel: 'main button' }, 1500)
    await a.click({ t: 'Add a name or number…', starts: true }, 1000)
    await page.keyboard.type('Daniel', { delay: 30 })
    await a.sleep(1200)
    await a.click({ t: 'Daniel Brooks', has: true, sel: '[role=option]' }, 1200)
    await tagPane(page)
    await a.type({ css: '[data-h3=pane] textarea[aria-label="Text"]' }, 'Hi Daniel, thanks for calling today. Your site survey is on Monday at 10 AM.', 600)
    await page.evaluate(() => document.activeElement?.blur())
    await page.mouse.move(page.viewport().width - 10, 4)
    await snapShot(a, page, a.out('send-and-receive-sms-new'), {
      bound: PANE, fillX: true, fillY: true, pad: 0,
      marks: [
        { n: 1, spec: { t: 'Daniel Brooks', sel: '[data-h3=pane] span', up: 1 }, gap: 4 },
        { n: 2, spec: { t: 'Sales', has: true, sel: '[data-h3=pane] button' }, gap: 4 },
        { n: 3, spec: { css: '[data-h3=pane] textarea[aria-label="Text"]' }, gap: 3, at: 'tl', force: true },
        { n: 4, spec: { t: 'Send', sel: '[data-h3=pane] button' }, gap: 4 },
      ],
    })
  } },
  { name: 'sms-length-and-sending-rules-counter', async run(a, page) {
    await openConversation(a, page, 'Matthew Collins')
    await a.type({ css: '[data-h3=pane] textarea[aria-label="Text"]' }, 'Hi Matthew, Friday at 9 AM works for your site survey. Please make sure our team can get into the attic. Reply here if you need to change the time again. Thanks!', 600)
    await page.mouse.move(page.viewport().width - 10, 4)
    await snapShot(a, page, a.out('sms-length-and-sending-rules-counter'), {
      bound: PANE, fillX: true,
      parts: [{ css: '[data-h3=pane] textarea[aria-label="Text"]' }, { t: 'Each text is charged from your credits', sel: '[data-h3=pane] p,[data-h3=pane] span,[data-h3=pane] div' }],
      marks: [{ n: 1, spec: { t: 'texts ·', has: true, sel: '[data-h3=pane] span,[data-h3=pane] p,[data-h3=pane] div' }, gap: 4 }],
    })
  } },
]

const SETTINGS = [
  { name: 'sms-out-of-hours-reply-settings', async run(a, page) {
    await settings(a, page, 'texting', 'Out-of-hours reply')
    await page.click('[role=dialog] [role=switch][aria-label="Out-of-hours reply"]')
    await a.sleep(900)
    await a.type({ css: '[data-h3=setpane] textarea' }, 'Thanks for texting Summit Solar. We’re closed right now and will reply after 9 AM.', 600)
    await page.evaluate(() => {
      document.activeElement?.blur()
      const walker = document.createTreeWalker(document.querySelector('[data-h3=setpane]'), NodeFilter.SHOW_TEXT)
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim().startsWith('Opening hours:')) continue
        const w = document.createElement('span')
        w.setAttribute('data-h3s', 'hours')
        n.parentNode.insertBefore(w, n)
        w.appendChild(n)
        break
      }
    })
    await a.sleep(300)
    await snapShot(a, page, a.out('sms-out-of-hours-reply-settings'), {
      bound: SET_PANE, fillX: true,
      parts: [{ t: 'Out-of-hours reply', sel: '[data-h3=setpane] h3' }, { t: 'Archive the conversation when the contact opts out', sel: '[data-h3=setpane] p,[data-h3=setpane] span,[data-h3=setpane] div', closest: '[class*="group/card"]' }],
      marks: [
        { n: 1, spec: { t: 'Number:', starts: true, sel: '[data-h3=setpane] button' }, gap: 4 },
        { n: 2, spec: { css: '[data-h3=setpane] [role=switch][aria-label="Out-of-hours reply"]' }, gap: 4 },
        { n: 3, spec: { css: '[data-h3=setpane] textarea' }, gap: 1 },
        { n: 4, spec: [{ css: '[data-h3s=hours]' }, { t: 'Edit hours', sel: '[data-h3=setpane] button' }], gap: 1 },
      ],
    })
  } },
  { name: 'sms-opt-outs-stop-and-start-list', async run(a, page) {
    await settings(a, page, 'texting', 'View list')
    await a.click({ t: 'View list', sel: 'button' }, 1500)
    await page.evaluate(() => {
      const d = [...document.querySelectorAll('[role=dialog]')].find((e) => e.innerText.includes('Opted-out contacts'))
      d.setAttribute('data-h3', 'optouts')
    })
    await page.mouse.move(4, 4)
    await a.sleep(400)
    await snapShot(a, page, a.out('sms-opt-outs-stop-and-start-list'), {
      bound: { css: '[data-h3=optouts]' }, fillX: true, fillY: true, pad: 0,
      marks: [{ n: 1, spec: { css: '[data-h3=optouts] tbody' }, gap: 4 }],
    })
    await a.key('Escape')
  } },
  { name: 'sms-signatures-and-saved-replies-signature', async run(a, page) {
    await settings(a, page, 'texting', 'Add signature')
    await a.click({ t: 'Add signature', sel: '[role=dialog] button' }, 1200)
    await page.evaluate(() => {
      const d = [...document.querySelectorAll('[role=dialog]')].find((x) => x.querySelector('h2')?.innerText.trim() === 'Add signature')
      d.setAttribute('data-h3', 'sig')
    })
    await a.type({ css: '[data-h3=sig] input[placeholder^="e.g."]' }, 'Alexander', 300)
    await a.type({ css: '[data-h3=sig] textarea' }, 'Alexander Morgan, Summit Solar', 300)
    await a.click({ css: '[data-h3=sig] button[aria-label^="User:"]' }, 900)
    await a.click({ t: 'Alexander Morgan', has: true, sel: '[role=option]' }, 900)
    await page.evaluate(() => document.activeElement?.blur())
    await page.evaluate(OVERLAY)
    await page.mouse.move(4, 4)
    await a.sleep(500)
    await snapShot(a, page, a.out('sms-signatures-and-saved-replies-signature'), {
      bound: SIG, boundPad: { t: 16, r: 16, b: 16, l: 16 }, fillX: true, fillY: true, pad: 0,
      marks: [
        { n: 1, spec: { label: 'Name', within: SIG }, gap: 3 },
        { n: 2, spec: { label: 'Text', within: SIG }, gap: 3 },
        { n: 3, spec: [{ label: 'User', within: SIG }, { label: 'Number', within: SIG }], gap: 3 },
      ],
    })
  } },
  { name: 'sms-signatures-and-saved-replies-saved-replies', async run(a, page) {
    await settings(a, page, 'saved-replies', 'Running late')
    await snapShot(a, page, a.out('sms-signatures-and-saved-replies-saved-replies'), {
      bound: SET_PANE, fillX: true,
      parts: [{ t: 'Saved replies', sel: '[data-h3=setpane] h2' }, { t: '1 to 3 of 3', sel: '[data-h3=setpane] span,[data-h3=setpane] p,[data-h3=setpane] div' }],
      marks: [
        { n: 1, spec: { t: 'Running late', sel: '[data-h3=setpane] p,[data-h3=setpane] span,[data-h3=setpane] div,[data-h3=setpane] h3,[data-h3=setpane] h4', closest: '[class*="group/card"]' }, gap: 3, at: 'tl', force: true },
        { n: 2, spec: { t: 'Add saved reply', sel: '[data-h3=setpane] button' }, gap: 3 },
      ],
    })
  } },
]

const PAGES = [
  { name: 'get-started-with-sms-capabilities', async run(a, page) {
    await a.load('/numbers', 2500)
    await fitColumns(a, page, 'Shared users')
    await page.mouse.move(page.viewport().width - 10, 4)
    await snapShot(a, page, a.out('get-started-with-sms-capabilities'), {
      bound: MAIN, fillX: true,
      parts: [{ t: 'Phone Numbers', sel: 'main h1' }, { css: 'main tbody tr:last-child' }],
      marks: [{ n: 1, spec: { t: 'SMS', sel: 'main tbody tr:first-child span,main tbody tr:first-child div' }, gap: 4 }],
    })
    await page.setViewport({ ...page.viewport(), width: 1500 })
  } },
  { name: 'register-for-sms-in-the-us-card', async run(a, page) {
    await page.setViewport({ ...page.viewport(), width: 1400 })
    await a.load('/compliance', 2500)
    await page.mouse.move(page.viewport().width - 10, 4)
    const CARD = { t: 'Text messaging (A2P 10DLC)', sel: 'main h3', closest: 'article' }
    await snapShot(a, page, a.out('register-for-sms-in-the-us-card'), {
      bound: CARD, boundPad: { t: 8, r: 8, b: 8, l: 8 }, fillX: true, fillY: true, pad: 0,
      marks: [
        { n: 1, spec: { t: 'Text messaging (A2P 10DLC)', sel: 'main h3' }, gap: 4 },
        { n: 2, spec: { t: 'Add campaign', sel: 'main button' }, gap: 4 },
      ],
    })
    await page.setViewport({ ...page.viewport(), width: 1100 })
  } },
]

export const sessions = [
  { opts: { width: 1500, height: 1100 }, shots: INBOX },
  { opts: { width: 1700, height: 860 }, shots: CONVERSATION },
  { opts: { width: 1500, height: 1100 }, shots: SETTINGS },
  { opts: { width: 1100, height: 1100 }, shots: PAGES },
]
