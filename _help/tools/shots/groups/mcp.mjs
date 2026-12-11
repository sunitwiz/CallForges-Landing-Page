// The AI tools (MCP) collection: Settings → MCP access (the server URLs, keys and connected apps), the
// consent page, a key's dialogs, a text an AI tool sent in the Inbox, the MCP tab of Activity and the
// role editor's AI tools (MCP) category.
import { snapShot } from './_snap.mjs'

const PAGE_BG = 'rgb(244, 244, 247)'
const SET_PANE = { css: '[data-h3=setpane]' }
const TOP = { css: '[data-h3=top]' }
const PANE = { css: '[data-h3=pane]' }
const T = (t) => ({ css: `[data-h3=${t}]` })
const DIALOG = { bound: TOP, boundPad: { t: 16, r: 16, b: 16, l: 16 }, fillX: true, fillY: true, pad: 0, keep: TOP, keepPad: 0, blankColor: PAGE_BG }
const tl = (n, spec, gap = 4) => ({ n, spec, gap, at: 'tlo', force: true })

// The dialog on top becomes [data-h3=top], shown on a plain page background.
async function topDialog(page) {
  await page.evaluate((bg) => {
    const ds = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')]
    ds[ds.length - 1].setAttribute('data-h3', 'top')
    for (const e of document.querySelectorAll('[data-slot=dialog-overlay],[data-slot=alert-dialog-overlay]')) {
      Object.assign(e.style, { background: bg, backdropFilter: 'none' })
    }
  }, PAGE_BG)
}

// The first element in `scope` whose own text is `text`, raised until it also holds `until` (a selector),
// becomes [data-h3=<tag>].
async function tagUntil(page, text, tag, until, scope = 'body') {
  await page.evaluate((text, tag, until, scope) => {
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === text)
    let p = [...document.querySelectorAll(`${scope} *`)].find(own)
    while (p && !p.querySelector(until)) p = p.parentElement
    p.setAttribute('data-h3', tag)
  }, text, tag, until, scope)
}

// A box is drawn with a border or a ring (a box shadow), and has round corners.
async function boxes(page) {
  await page.evaluate(() => {
    window.__boxed = (e) => {
      const cs = getComputedStyle(e)
      return (parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none') && parseFloat(cs.borderTopLeftRadius) > 0
    }
  })
}

// The bordered box around the first element in `scope` whose own text is `text` becomes [data-h3=<tag>].
async function tagBox(page, text, tag, scope = 'body') {
  await page.evaluate((text, tag, scope) => {
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === text)
    let p = [...document.querySelectorAll(`${scope} *`)].find(own)
    while (p && !window.__boxed(p)) p = p.parentElement
    p.setAttribute('data-h3', tag)
  }, text, tag, scope)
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

async function mcpAccess(a, page) {
  await settings(a, page, 'mcp', 'Connected apps')
  await page.waitForFunction(() => document.body.innerText.includes('ChatGPT'), { timeout: 20000 })
  await tagUntil(page, 'Server', 'server', 'code', '[data-h3=setpane]')
  await tagUntil(page, 'MCP keys', 'keys', 'table', '[data-h3=setpane]')
  await tagUntil(page, 'Connected apps', 'apps', 'table', '[data-h3=setpane]')
  await page.evaluate(() => {
    for (const t of ['server', 'keys', 'apps']) {
      const s = document.querySelector(`[data-h3=${t}]`)
      s.lastElementChild.setAttribute('data-h3b', t)
    }
  })
}

async function consent(a, page, request) {
  await a.load(`/oauth/consent?request=${request}`, 3000)
  await page.waitForFunction(() => document.body.innerText.includes('Approve'), { timeout: 20000 })
  await boxes(page)
  await page.evaluate(() => {
    let card = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Approve')
    while (card && !(card.innerText.includes('Workspace') && window.__boxed(card))) card = card.parentElement
    card.setAttribute('data-h3', 'card')
    const logo = [...document.querySelectorAll('body *')].find((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === 'CallForges'))
    logo.parentElement.setAttribute('data-h3', 'logo')
    let box = [...card.querySelectorAll('*')].find((e) => /^(Read & write|Read only)$/.test((e.textContent ?? '').trim()))
    while (box && !window.__boxed(box)) box = box.parentElement
    box.setAttribute('data-h3', 'access')
  })
  await page.mouse.move(4, 4)
}

async function keyDialog(a, page) {
  await mcpAccess(a, page)
  await a.click({ t: 'Create key', sel: '[data-h3=setpane] button' }, 1000)
  await topDialog(page)
  await page.type('[data-h3=top] input[name=keyName]', 'Office desktop', { delay: 15 })
  await a.click({ t: 'Read & write', has: true, sel: '[data-h3=top] label' }, 500)
  await page.evaluate(() => document.activeElement?.blur())
}

async function secretDialog(a, page) {
  await keyDialog(a, page)
  await a.click({ t: 'Create key', sel: '[data-h3=top] button[type=submit]' }, 1500)
  await page.waitForFunction(() => document.body.innerText.includes('Copy it now'), { timeout: 20000 })
  await page.evaluate(() => document.querySelectorAll('[data-h3=top]').forEach((e) => e.removeAttribute('data-h3')))
  await topDialog(page)
  await page.evaluate(() => {
    const code = document.querySelector('[data-h3=top] code')
    code.parentElement.setAttribute('data-h3', 'secret')
    const warn = [...document.querySelectorAll('[data-h3=top] p')].find((p) => p.innerText.includes('Copy it now'))
    warn.setAttribute('data-h3', 'warn')
    document.querySelector('[data-h3=top] [role=tablist]').setAttribute('data-h3', 'tabs')
  })
  await page.mouse.move(4, 4)
}

async function snippet(a, page, tab) {
  await secretDialog(a, page)
  await a.click({ t: tab, sel: '[data-h3=top] [role=tab]' }, 600)
  await page.evaluate(() => {
    const panel = document.querySelector('[data-h3=top] [role=tabpanel][data-state=active]')
    panel.setAttribute('data-h3', 'panel')
  })
  await page.mouse.move(4, 4)
}

const SETTINGS = [
  { name: 'what-ai-tools-can-do-in-callforges-mcp-access', async run(a, page) {
    await mcpAccess(a, page)
    await snapShot(a, page, a.out('what-ai-tools-can-do-in-callforges-mcp-access'), {
      bound: SET_PANE, fillX: true, pad: 18,
      parts: [{ t: 'MCP access', sel: '[data-h3=setpane] h2' }, { css: '[data-h3b=apps]' }],
      stopAt: { spec: { t: 'How to connect Claude.ai or ChatGPT', sel: '[data-h3=setpane] h3' }, gap: 20 },
      marks: [tl(1, T('server'), 8), tl(2, T('keys'), 8), tl(3, T('apps'), 8)],
    })
  } },
  { name: 'connect-claude-to-callforges-server-url', async run(a, page) {
    await mcpAccess(a, page)
    await snapShot(a, page, a.out('connect-claude-to-callforges-server-url'), {
      bound: SET_PANE, fillX: true, pad: 18,
      parts: [T('server')],
      marks: [tl(1, [{ t: 'https://api.callforges.com/mcp', sel: '[data-h3=setpane] code' }, { css: '[data-h3=setpane] button[aria-label="Copy server url"]' }], 4)],
    })
  } },
  { name: 'connect-claude-to-callforges-connected-apps', async run(a, page) {
    await mcpAccess(a, page)
    await snapShot(a, page, a.out('connect-claude-to-callforges-connected-apps'), {
      bound: SET_PANE, fillX: true, pad: 18,
      parts: [T('apps')],
      marks: [tl(1, { css: '[data-h3=setpane] button[aria-label="Disconnect Claude"]' }, 3)],
    })
  } },
  { name: 'connect-chatgpt-to-callforges-disconnect', async run(a, page) {
    await mcpAccess(a, page)
    await a.click({ css: '[data-h3=setpane] button[aria-label="Disconnect ChatGPT"]' }, 900)
    await topDialog(page)
    await page.mouse.move(4, 4)
    await snapShot(a, page, a.out('connect-chatgpt-to-callforges-disconnect'), {
      ...DIALOG, marks: [tl(1, { t: 'Disconnect', sel: '[data-h3=top] button' }, 3)],
    })
  } },
  { name: 'create-and-revoke-an-mcp-key-create', async run(a, page) {
    await keyDialog(a, page)
    await snapShot(a, page, a.out('create-and-revoke-an-mcp-key-create'), {
      ...DIALOG,
      marks: [
        tl(1, [{ t: 'Name', sel: '[data-h3=top] label' }, { css: '[data-h3=top] input[name=keyName]' }]),
        tl(2, { css: '[data-h3=top] fieldset' }),
        tl(3, [{ t: 'Expires', sel: '[data-h3=top] label' }, { css: '[data-h3=top] button[role=combobox]' }]),
      ],
    })
  } },
  { name: 'create-and-revoke-an-mcp-key-secret', async run(a, page) {
    await secretDialog(a, page)
    await snapShot(a, page, a.out('create-and-revoke-an-mcp-key-secret'), {
      ...DIALOG, marks: [tl(1, T('secret')), tl(2, [T('tabs'), { css: '[data-h3=top] [role=tabpanel][data-state=active]' }], 6)],
    })
  } },
  { name: 'use-an-mcp-key-in-cursor-vs-code-or-n8n-cursor', async run(a, page) {
    await snippet(a, page, 'Cursor')
    await snapShot(a, page, a.out('use-an-mcp-key-in-cursor-vs-code-or-n8n-cursor'), {
      ...DIALOG, marks: [tl(1, { t: 'Cursor', sel: '[data-h3=top] [role=tab]' }, 3), tl(2, T('panel'))],
    })
  } },
  { name: 'use-an-mcp-key-in-cursor-vs-code-or-n8n-vs-code', async run(a, page) {
    await snippet(a, page, 'VS Code')
    await snapShot(a, page, a.out('use-an-mcp-key-in-cursor-vs-code-or-n8n-vs-code'), {
      ...DIALOG, marks: [tl(1, { t: 'VS Code', sel: '[data-h3=top] [role=tab]' }, 3), tl(2, T('panel'))],
    })
  } },
  { name: 'create-and-revoke-an-mcp-key-revoke', async run(a, page) {
    await mcpAccess(a, page)
    await a.click({ css: '[data-h3=setpane] button[aria-label="Revoke key CI runner"]' }, 900)
    await topDialog(page)
    await page.mouse.move(4, 4)
    await snapShot(a, page, a.out('create-and-revoke-an-mcp-key-revoke'), {
      ...DIALOG, marks: [tl(1, { t: 'Revoke key', sel: '[data-h3=top] button' }, 3)],
    })
  } },
  { name: 'see-what-an-ai-tool-changed-activity', async run(a, page) {
    await settings(a, page, 'activity', 'Text sent')
    await a.click({ t: 'MCP', sel: '[data-h3=setpane] button,[data-h3=setpane] [role=tab],[data-h3=setpane] [role=radio]' }, 1200)
    await page.mouse.move(4, 4)
    await snapShot(a, page, a.out('see-what-an-ai-tool-changed-activity'), {
      bound: SET_PANE, fillX: true, fillY: true, pad: 18,
      parts: [{ t: 'Activity', sel: '[data-h3=setpane] h2' }, { t: 'Started logging past calls to HubSpot', starts: true, sel: '[data-h3=setpane] p,[data-h3=setpane] span,[data-h3=setpane] div' }],
      marks: [
        tl(1, { t: 'MCP', sel: '[data-h3=setpane] button,[data-h3=setpane] [role=tab],[data-h3=setpane] [role=radio]' }, 3),
        tl(2, [{ t: 'MCP', sel: '[data-h3=setpane] li span,[data-h3=setpane] [class*=border] span', nth: 0 }, { t: 'claude-code · key ‘Laptop’', sel: '[data-h3=setpane] span' }], 1),
      ],
      stopAt: { spec: { t: '3 contacts added to list “Q4 leads”', sel: '[data-h3=setpane] p,[data-h3=setpane] span,[data-h3=setpane] div' }, gap: 9 },
    })
  } },
  { name: 'who-can-use-ai-tools-mcp-role', async run(a, page) {
    await settings(a, page, 'roles', 'Create role')
    await a.click({ t: 'Create role', sel: 'button' }, 1500)
    await page.type('[role=dialog] input[placeholder="Role name"]', 'Team lead', { delay: 15 })
    await page.type('[role=dialog] input[placeholder^="Filter categories"]', 'AI', { delay: 15 })
    await a.sleep(500)
    await a.click({ t: 'AI tools (MCP)', has: true, sel: '[role=dialog] button,[role=dialog] [role=tab],[role=dialog] li' }, 800)
    await a.click({ t: 'Connect AI tools (MCP)', has: true, sel: '[role=dialog] label,[role=dialog] [role=checkbox]' }, 600)
    await boxes(page)
    await tagBox(page, 'Connect AI tools (MCP)', 'perm', '[role=dialog]')
    await page.evaluate(() => {
      const f = document.querySelector('[role=dialog] input[placeholder^="Filter categories"]')
      let p = f
      while (p && !p.innerText?.includes('Connect AI tools (MCP)')) p = p.parentElement
      p.setAttribute('data-h3', 'editor')
      document.activeElement?.blur()
    })
    await page.mouse.move(4, 4)
    await snapShot(a, page, a.out('who-can-use-ai-tools-mcp-role'), {
      bound: T('editor'), boundPad: { t: 30, r: 16, b: 16, l: 30 }, fillX: true, pad: 18,
      parts: [T('editor')],
      marks: [tl(1, { t: 'AI tools (MCP)', has: true, sel: '[data-h3=editor] button,[data-h3=editor] [role=tab],[data-h3=editor] li' }, 2), tl(2, T('perm'), 3)],
    })
  } },
]

const CONSENT = [
  { name: 'connect-claude-to-callforges-consent', async run(a, page) {
    await consent(a, page, 'cfrq_demo')
    await snapShot(a, page, a.out('connect-claude-to-callforges-consent'), {
      pad: 28, parts: [T('logo'), T('card')],
      marks: [tl(1, T('access')), tl(2, [{ t: 'Workspace', sel: '[data-h3=card] label' }, { css: '[data-h3=card] button[aria-label="Workspace"]' }]), tl(3, { t: 'Approve', sel: '[data-h3=card] button' }, 3)],
    })
  } },
  { name: 'connect-chatgpt-to-callforges-workspace', async run(a, page) {
    await consent(a, page, 'cfrq_chatgpt')
    await a.click({ css: '[data-h3=card] button[aria-label="Workspace"]' }, 900)
    await page.evaluate(() => document.querySelector('[data-slot=popover-content]')?.setAttribute('data-h3', 'pop'))
    await page.mouse.move(4, 4)
    await snapShot(a, page, a.out('connect-chatgpt-to-callforges-workspace'), {
      pad: 28, parts: [T('logo'), T('card'), T('pop')],
      marks: [tl(1, T('access')), tl(2, T('pop'))],
    })
  } },
]

const INBOX = [
  { name: 'send-an-sms-from-an-ai-tool-inbox', async run(a, page) {
    await a.load('/messages', 2500)
    await page.waitForFunction(() => document.body.innerText.includes('Matthew Collins'), { timeout: 20000 })
    await a.click({ t: 'Matthew Collins', sel: 'main span,main p,main div' }, 1500)
    await page.evaluate(() => {
      let p = document.querySelector('main textarea[aria-label="Text"]')
      while (p && !/Today/.test(p.innerText)) p = p.parentElement
      while (p.parentElement && p.parentElement.getBoundingClientRect().width - p.getBoundingClientRect().width < 4) p = p.parentElement
      p.setAttribute('data-h3', 'pane')
      const own = (e, t) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === t)
      const body = [...p.querySelectorAll('*')].find((e) => own(e, 'Sure, Matthew. Friday at 9am works. See you then.'))
      let b = body
      while (b && parseFloat(getComputedStyle(b).borderTopLeftRadius) === 0) b = b.parentElement
      b.setAttribute('data-h3', 'bubble')
      const sent = [...p.querySelectorAll('span')].find((e) => /through claude-code/.test(e.textContent) && e.children.length === 0)
      sent.closest('p').setAttribute('data-h3', 'meta')
    })
    await page.mouse.move(page.viewport().width - 10, 4)
    await snapShot(a, page, a.out('send-an-sms-from-an-ai-tool-inbox'), {
      bound: PANE, fillX: true, pad: 18,
      parts: [{ t: 'Today', sel: '[data-h3=pane] span,[data-h3=pane] div,[data-h3=pane] p' }, T('meta')],
      marks: [tl(1, [T('bubble'), T('meta')], 4)],
    })
  } },
]

export const sessions = [
  { opts: { width: 1440, height: 1100 }, shots: SETTINGS },
  { opts: { width: 1440, height: 1000 }, shots: CONSENT },
  { opts: { width: 1500, height: 900 }, shots: INBOX },
]
