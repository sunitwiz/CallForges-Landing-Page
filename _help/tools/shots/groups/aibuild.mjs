// The AI voice agents collection, by the way a user builds one: the guided setup step by step, the
// templates, Build with AI, the editor's own features (variables, caller history, advanced settings,
// the Review step), a published agent's draft, and what to read after calls.
import { snapShot } from './_snap.mjs'
const PAGE_BG = 'rgb(244, 244, 247)'
const TOP = { css: '[data-h3=top]' }
const T = (t) => ({ css: `[data-h3=${t}]` })
const tl = (n, spec, gap = 4) => ({ n, spec, gap, at: 'tlo', force: true })
const MODAL = { bound: TOP, boundPad: { t: 16, r: 16, b: 16, l: 16 }, fillX: true, fillY: true, pad: 0, keep: TOP, keepPad: 0, blankColor: PAGE_BG }

async function topDialog(page) {
  await page.evaluate((bg) => {
    document.querySelectorAll('[data-h3=top]').forEach((e) => e.removeAttribute('data-h3'))
    const ds = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')]
    ds[ds.length - 1].setAttribute('data-h3', 'top')
    for (const e of document.querySelectorAll('[data-slot=dialog-overlay],[data-slot=alert-dialog-overlay],[data-slot=sheet-overlay],[data-slot=modal-frame-overlay]')) {
      Object.assign(e.style, { background: bg, backdropFilter: 'none' })
    }
  }, PAGE_BG)
}
async function waitText(a, page, re, ms = 25000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await page.evaluate((r) => new RegExp(r).test(document.body.innerText), re)) return
    await a.sleep(300)
  }
  throw new Error('waited for ' + re)
}
// The smallest element under `scope` whose text holds every one of `needs` becomes [data-h3=<tag>].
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
// The guided setup, opened from the AI agents page with the Electrical industry picked.
async function openSetup(a, page) {
  await a.nav('/ai-agents', 1500)
  await waitText(a, page, 'Set up an AI receptionist')
  await a.click({ t: 'Set up an AI receptionist', has: true, sel: 'main button' }, 1800)
  await waitText(a, page, 'What does your business do')
}
// Lets the dialog grow to its whole content, so a long step shows in one picture.
async function unclip(page) {
  await page.evaluate(() => {
    const d = document.querySelector('[data-h3=top]')
    const free = (e) => Object.assign(e.style, { maxHeight: 'none', height: 'auto', overflow: 'visible' })
    for (const e of d.querySelectorAll('*')) {
      const oy = getComputedStyle(e).overflowY
      if (oy !== 'auto' && oy !== 'scroll') continue
      for (let p = e; p && p !== d; p = p.parentElement) free(p)
    }
    free(d)
  })
  await new Promise((r) => setTimeout(r, 400))
}
async function fill(a, page, css, text) {
  await page.evaluate((css) => {
    const el = document.querySelector(css)
    el.focus()
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, '')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, css)
  await page.keyboard.type(text, { delay: 15 })
  await a.sleep(300)
}

// The smallest element under `scope` that holds every one of `inc` and none of `exc` becomes [data-h3=<tag>].
async function tagFn(page, tag, inc, exc = [], scope = 'body', withSel = null) {
  await page.evaluate((tag, inc, exc, scope, withSel) => {
    const lo = (x) => x.toLowerCase()
    const els = [...document.querySelectorAll(`${scope} *`)].filter((e) => {
      const t = lo(e.innerText || '')
      return e.getBoundingClientRect().width > 0 && inc.every((n) => t.includes(lo(n))) && !exc.some((n) => t.includes(lo(n))) && (!withSel || e.querySelector(withSel))
    })
    if (!els.length) throw new Error('no element holds ' + inc.join(' + '))
    const area = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height }
    els.sort((x, y) => area(x) - area(y))
    els[0].setAttribute('data-h3', tag)
  }, tag, inc, exc, scope, withSel)
}
// The newest popover, menu or dialog becomes [data-h3=<tag>].
async function tagPop(page, tag) {
  await page.evaluate((tag) => {
    const ps = [...document.querySelectorAll('[data-slot=popover-content],[role=menu],[role=listbox],[role=dialog]')]
    if (!ps.length) throw new Error('no popover')
    ps[ps.length - 1].setAttribute('data-h3', tag)
  }, tag)
}
async function editor(a, page, path, text) {
  await a.nav(path, 1500)
  await waitText(a, page, text)
  await a.sleep(500)
}
const MAIN = { css: 'main' }
const M = (n, spec) => ({ n, spec, gap: 4 })
const cont = (a) => a.click({ t: 'Continue', sel: '[role=dialog] button' }, 1400)
const BTN = (t) => ({ t, sel: '[data-h3=top] button' })

const SETUP = [
  { name: 'set-up-an-ai-receptionist-industry', async run(a, page) {
    await openSetup(a, page)
    await a.click({ t: 'Electrical', has: true, sel: '[role=dialog] button,[role=dialog] [role=radio],[role=dialog] label' }, 700)
    await a.sleep(1300); await waitText(a, page, 'Draft saved').catch(() => {})
    await topDialog(page)
    await unclip(page)
    await tagHas(page, 'tiles', ['Plumbing', 'Auto repair', 'Other'], { scope: '[data-h3=top]' })
    await snapShot(a, page, a.out('set-up-an-ai-receptionist-industry'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('tiles')), M(2, BTN('Continue'))],
    })
  } },
  { name: 'set-up-an-ai-receptionist-work', async run(a, page) {
    await cont(a)
    await a.click({ css: '#setup-flag-serves-both' }, 600)
    await a.sleep(1300); await waitText(a, page, 'Draft saved').catch(() => {})
    await topDialog(page)
    await unclip(page)
    await tagHas(page, 'who', ['Who do you work for?', 'Homes and businesses'], { scope: '[data-h3=top]', boxed: true })
    await snapShot(a, page, a.out('set-up-an-ai-receptionist-work'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('who')), M(2, BTN('Continue'))],
    })
  } },
  { name: 'set-up-an-ai-receptionist-business', async run(a, page) {
    await cont(a)
    await a.type({ css: '#ai-agent-setup-website' }, 'summitsolar.com', 300)
    await a.click({ t: 'Read my website', has: true, sel: '[role=dialog] button' }, 800)
    await waitText(a, page, 'We filled in')
    await fill(a, page, '#ai-agent-setup-area', 'Austin and Travis County')
    await fill(a, page, '#ai-agent-setup-description', 'Solar panels, batteries and EV chargers for homes and businesses in Central Texas.')
    await page.evaluate(() => document.activeElement?.blur())
    await a.sleep(1300); await waitText(a, page, 'Draft saved').catch(() => {})
    await topDialog(page)
    await unclip(page)
    await tagHas(page, 'site', ['Website address', 'Read my website'], { scope: '[data-h3=top]', withSel: 'input' })
    await tagHas(page, 'about', ['Business name', 'About your business'], { scope: '[data-h3=top]', withSel: 'textarea' })
    await tagHas(page, 'topics', ['What callers ask you about', 'Add your own'], { scope: '[data-h3=top]' })
    await snapShot(a, page, a.out('set-up-an-ai-receptionist-business'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('site')), M(2, T('about')), M(3, T('topics'))],
    })
  } },
  { name: 'set-up-an-ai-receptionist-hours', async run(a, page) {
    await cont(a)
    await a.click({ css: '#setup-hours-weekdays' }, 700)
    await a.sleep(1300); await waitText(a, page, 'Draft saved').catch(() => {})
    await topDialog(page)
    await unclip(page)
    await tagHas(page, 'hours', ['Your opening hours', 'No set hours'], { scope: '[data-h3=top]' })
    await tagHas(page, 'closed', ['When you are closed', 'Urgent calls only'], { scope: '[data-h3=top]' })
    await snapShot(a, page, a.out('set-up-an-ai-receptionist-hours'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('hours')), M(2, T('closed'))],
    })
  } },
  { name: 'set-up-an-ai-receptionist-urgent', async run(a, page) {
    await cont(a)
    await a.click({ t: 'Pick a user, a team or a number', has: true, sel: '[role=dialog] button,[role=dialog] [role=combobox]' }, 900)
    await a.click({ t: 'Emily Carter', has: true, sel: '[role=option],[cmdk-item],button' }, 900)
    if (await page.evaluate(() => !!document.querySelector('[role=listbox],[cmdk-root]'))) await page.mouse.click(700, 140)
    await a.sleep(400)
    await a.sleep(1300); await waitText(a, page, 'Draft saved').catch(() => {})
    await topDialog(page)
    await unclip(page)
    await tagHas(page, 'urgent', ['What counts as urgent', 'Add your own'], { scope: '[data-h3=top]' })
    await tagHas(page, 'whourgent', ['Who takes urgent calls', 'Emily Carter'], { scope: '[data-h3=top]' })
    await snapShot(a, page, a.out('set-up-an-ai-receptionist-urgent'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('urgent')), M(2, T('whourgent'))],
    })
  } },
  { name: 'set-up-an-ai-receptionist-review', async run(a, page) {
    await cont(a)
    await waitText(a, page, 'Check each part')
    await a.sleep(1300); await waitText(a, page, 'Draft saved').catch(() => {})
    await topDialog(page)
    await unclip(page)
    await page.evaluate(() => [...document.querySelectorAll('[data-h3=top] button')].find((b) => b.innerText.trim() === 'Show').setAttribute('data-h3', 'qtoggle'))
    await a.click(T('qtoggle'), 800)
    await unclip(page)
    await tagHas(page, 'voice', ['Voice and greeting', 'Chosen for you'], { scope: '[data-h3=top]', withSel: 'button' })
    await snapShot(a, page, a.out('set-up-an-ai-receptionist-review'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, BTN('Change')), M(2, T('qtoggle')), M(3, T('voice')), M(4, BTN('Create agent'))],
    })
  } },
  { name: 'set-up-an-ai-receptionist-created', async run(a, page) {
    await a.click(BTN('Create agent'), 3000)
    await waitText(a, page, 'Ready to publish')
    await tagHas(page, 'ready', ['Your agent', 'Ready to publish', 'After the call'], { scope: 'main', boxed: true })
    await snapShot(a, page, a.out('set-up-an-ai-receptionist-created'), {
      parts: [{ css: 'main' }], pad: 0,
      stopAt: { spec: { t: 'Test call', sel: 'main button' }, gap: 0 },
      marks: [M(1, T('ready')), M(2, { t: 'Test', sel: 'header button,main button' }), M(3, { t: 'Publish', sel: 'header button,main button' })],
    })
  } },
]

const EDIT = [
  { name: 'create-an-ai-agent-buttons', async run(a, page) {
    await editor(a, page, '/ai-agents', 'Set up an AI receptionist')
    await tagFn(page, 'head', ['AI agents', 'New agent', 'Set up an AI receptionist'], ['Created by'], 'main')
    await snapShot(a, page, a.out('create-an-ai-agent-buttons'), {
      parts: [T('head')], pad: 14,
      marks: [M(1, { t: 'Set up an AI receptionist', has: true, sel: 'main button' }), M(2, { t: 'New agent', has: true, sel: 'main button' })],
    })
  } },
  { name: 'start-an-ai-agent-from-a-template-picker', async run(a, page) {
    await editor(a, page, '/ai-agents/new', 'By industry')
    await tagFn(page, 'general', ['General', 'Receptionist', 'Start from scratch'], ['By industry', 'Search templates'], 'main')
    await tagFn(page, 'industry', ['By industry', 'Plumbing', 'Auto repair'], ['Start from scratch'], 'main')
    await snapShot(a, page, a.out('start-an-ai-agent-from-a-template-picker'), {
      parts: [{ css: 'main input[placeholder^="Search templates"]' }, T('general'), T('industry')], pad: 16,
      stopAt: { spec: { t: 'Electrical', has: true, sel: 'main button,main label,main [role=radio]' }, gap: 8 },
      marks: [M(1, { css: 'main input[placeholder^="Search templates"]' }), M(2, T('general'))],
    })
  } },
  { name: 'create-an-ai-agent-setup', async run(a, page) {
    await a.click({ t: 'Receptionist', has: true, sel: 'main button,main [role=radio],main label' }, 2000)
    await waitText(a, page, 'Describe your agent')
    await a.sleep(1200)
    await tagFn(page, 'card1', ['Set up an AI receptionist', 'Start setup'], ['Build with AI'], 'main')
    await tagFn(page, 'card2', ['Build with AI', 'Describe your agent'], ['Start setup'], 'main')
    await tagFn(page, 'general', ['General', 'Receptionist', 'Start from scratch'], ['By industry', 'Search templates'], 'main')
    await snapShot(a, page, a.out('create-an-ai-agent-setup'), {
      parts: [MAIN], pad: 0,
      stopAt: { spec: { t: 'By industry', sel: 'main h2,main h3,main h4,main p,main div' }, gap: 8 },
      marks: [M(1, T('card1')), M(2, T('card2')), M(3, T('general'))],
    })
  } },
  { name: 'build-an-ai-agent-with-ai-describe', async run(a, page) {
    await a.click({ t: 'Describe your agent', has: true, sel: 'main button' }, 1200)
    await a.click({ css: '[role=dialog] textarea' }, 200)
    await page.keyboard.type('Answer calls for Summit Solar, a solar installer in Austin. Answer questions about panels, batteries and EV chargers, take the details for a free quote, and pass anyone whose system has stopped working to our service team.', { delay: 5 })
    await a.sleep(400)
    await topDialog(page)
    await unclip(page)
    await tagFn(page, 'desc', ['Describe what this agent does'], ['Cancel'], '[data-h3=top]', 'textarea')
    await snapShot(a, page, a.out('build-an-ai-agent-with-ai-describe'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('desc')), M(2, BTN('Build'))],
    })
  } },
  { name: 'build-an-ai-agent-with-ai-result', async run(a, page) {
    await a.click(BTN('Build'), 400)
    await waitText(a, page, 'Use this')
    await a.sleep(600)
    await topDialog(page)
    await unclip(page)
    await tagFn(page, 'fields', ['Data fields', 'Job type'], ['Call flow instructions'], '[data-h3=top]')
    await tagFn(page, 'texts', ['Call flow instructions', 'Find out if the call'], ['Data fields'], '[data-h3=top]')
    await snapShot(a, page, a.out('build-an-ai-agent-with-ai-result'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('texts')), M(2, T('fields')), M(3, BTN('Use this'))],
    })
  } },
  { name: 'build-an-ai-agent-with-ai-improve', async run(a, page) {
    await a.click(BTN('Use this'), 1500)
    await a.click({ t: 'Behaviour', has: true, sel: 'main button,main a' }, 1500)
    await waitText(a, page, 'Call flow instructions')
    await tagFn(page, 'flow', ['Call flow instructions', 'Improve'], ['Agent role and personality'], 'main', 'textarea')
    await a.click({ t: 'Improve', has: true, sel: '[data-h3=flow] button' }, 900)
    await a.click({ css: '[data-slot=popover-content] input,[role=dialog] input' }, 200)
    await page.keyboard.type('Make it shorter', { delay: 15 })
    await a.click({ t: 'Improve', sel: '[data-slot=popover-content] button,[role=dialog] button' }, 300)
    await waitText(a, page, 'Keep mine')
    await a.sleep(500)
    await tagPop(page, 'pop')
    await snapShot(a, page, a.out('build-an-ai-agent-with-ai-improve'), {
      parts: [T('flow'), T('pop')], pad: 16,
      marks: [M(1, { t: 'Improve', has: true, sel: '[data-h3=flow] button' }), M(2, T('pop')), M(3, { t: 'Use this', sel: '[data-h3=pop] button' })],
    })
    await a.click({ t: 'Keep mine', sel: '[data-h3=pop] button' }, 600)
  } },
  { name: 'start-an-ai-agent-from-a-template-replace', async run(a, page) {
    await a.click({ t: 'Setup', has: true, sel: 'main button,main a' }, 1500)
    await waitText(a, page, 'By industry')
    await a.click({ t: 'Lead intake', has: true, sel: 'main button,main [role=radio],main label' }, 1200)
    await topDialog(page)
    await snapShot(a, page, a.out('start-an-ai-agent-from-a-template-replace'), {
      ...MODAL, parts: [TOP],
      marks: [],
    })
  } },
]

const VARS = [
  { name: 'personalize-an-ai-agent-with-variables-manage', async run(a, page) {
    await editor(a, page, '/ai-agents/1/behaviour', 'Manage variables')
    await a.click({ t: 'Manage variables', has: true, sel: 'main button' }, 1200)
    await a.click({ t: 'Add variable', has: true, sel: '[role=dialog] button' }, 900)
    await a.click({ css: '#ai-agent-variable-0-name' }, 200)
    await page.keyboard.type('caller_name', { delay: 15 })
    await a.click({ css: '#ai-agent-variable-0-source' }, 800)
    await a.click({ t: 'First name', has: true, sel: '[role=option],[role=menuitem],[cmdk-item]' }, 800)
    await a.click({ css: '#ai-agent-variable-0-fallback' }, 200)
    await page.keyboard.type('there', { delay: 15 })
    await a.sleep(400)
    await topDialog(page)
    await unclip(page)
    await snapShot(a, page, a.out('personalize-an-ai-agent-with-variables-manage'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, { css: '#ai-agent-variable-0-name' }), M(2, { css: '#ai-agent-variable-0-source' }), M(3, { css: '#ai-agent-variable-0-fallback' }), M(4, BTN('Save'))],
    })
  } },
  { name: 'personalize-an-ai-agent-with-variables-menu', async run(a, page) {
    await a.click(BTN('Save'), 1200)
    await a.click({ t: 'What it says', has: true, sel: 'main button,main a' }, 1500)
    await waitText(a, page, 'Said first')
    await tagFn(page, 'says', ['Personalize', 'Improve'], ['Knowledge base'], 'main', 'textarea')
    await a.click({ t: 'Personalize', has: true, sel: '[data-h3=says] button' }, 900)
    await tagPop(page, 'pop')
    await snapShot(a, page, a.out('personalize-an-ai-agent-with-variables-menu'), {
      parts: [T('says'), T('pop')], pad: 16,
      marks: [M(1, { t: 'Personalize', has: true, sel: '[data-h3=says] button' }), M(2, { t: 'caller_name', has: true, sel: '[data-h3=pop] [role=menuitem],[data-h3=pop] button,[data-h3=pop] [cmdk-item]' })],
    })
  } },
]

const ADV = [
  { name: 'ai-agent-voice-and-language-model', async run(a, page) {
    await editor(a, page, '/ai-agents/1/behaviour', 'Manage variables')
    await tagFn(page, 'model', ['Harper model', 'Standard', 'Pro'], ['Voice', 'Languages'], 'main')
    await tagFn(page, 'prolock', ['Pro', 'Upgrade to Scale', 'Choose a plan'], ['Harper model'], '[data-h3=model]')
    await snapShot(a, page, a.out('ai-agent-voice-and-language-model'), {
      parts: [T('model')], pad: 16,
      marks: [M(1, { t: 'Standard', has: true, sel: '[data-h3=model] label,[data-h3=model] button,[data-h3=model] [role=radio]' }), M(2, T('prolock'))],
    })
  } },
  { name: 'ai-agent-voice-and-language-adjust', async run(a, page) {
    await tagFn(page, 'voice', ['Play sample', 'Change voice', 'Adjust voice'], ['The agent speaks and listens'], 'main')
    await a.click({ t: 'Adjust voice', has: true, sel: '[data-h3=voice] button' }, 900)
    await waitText(a, page, 'Quieter')
    await tagFn(page, 'pop', ['Adjust voice', 'Speed', 'Volume', 'Done'], ['Play sample'], 'body')
    await snapShot(a, page, a.out('ai-agent-voice-and-language-adjust'), {
      parts: [T('voice'), T('pop')], pad: 0, bound: [T('voice'), T('pop')], boundPad: { t: 16, r: 16, b: 16, l: 16 }, fillX: true, fillY: true,
      keep: [T('voice'), T('pop')], keepPad: 0, blankColor: PAGE_BG,
      marks: [M(1, { t: 'Adjust voice', has: true, sel: '[data-h3=voice] button' }), M(2, T('pop'))],
    })
    await page.keyboard.press('Escape'); await a.sleep(500)
  } },
  { name: 'ai-agent-advanced-settings-voice', async run(a, page) {
    await a.click({ t: 'Advanced settings', has: true, sel: 'main button' }, 1500)
    await topDialog(page)
    await unclip(page)
    await tagFn(page, 'nav', ['Voice and speech', 'Listening', 'Call handling', 'Safety and privacy', 'Premium'], ['Background sound'], '[data-h3=top]')
    await snapShot(a, page, a.out('ai-agent-advanced-settings-voice'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('nav')), M(2, BTN('Save'))],
    })
  } },
  { name: 'ai-agent-advanced-settings-call-handling', async run(a, page) {
    await a.click({ t: 'Call handling', sel: '[data-h3=top] button,[data-h3=top] a,[data-h3=top] [role=tab]' }, 1000)
    await unclip(page)
    await tagFn(page, 'maxlen', ['Maximum call duration', 'Up to 120'], ['Hang up after silence', 'Time zone'], '[data-h3=top]')
    await tagFn(page, 'history', ['Remember conversation history', 'earlier calls'], ['Time zone', 'Reply creativity'], '[data-h3=top]')
    await snapShot(a, page, a.out('ai-agent-advanced-settings-call-handling'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('maxlen')), M(2, T('history'))],
    })
  } },
  { name: 'ai-agent-advanced-settings-safety', async run(a, page) {
    await a.click({ t: 'Safety and privacy', sel: '[data-h3=top] button,[data-h3=top] a,[data-h3=top] [role=tab]' }, 1000)
    await unclip(page)
    await tagFn(page, 'topics', ['Topics the agent must never discuss', 'Harassment'], ['Remove personal data'], '[data-h3=top]')
    await tagFn(page, 'pii', ['Remove personal data', 'Social Security numbers'], ['Harassment'], '[data-h3=top]')
    await snapShot(a, page, a.out('ai-agent-advanced-settings-safety'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('topics')), M(2, T('pii'))],
    })
  } },
]

const ASK = [
  { name: 'ai-agent-questions-ask-past-calls', async run(a, page) {
    await editor(a, page, '/ai-agents/1/after-call', 'Data extraction')
    await a.click({ css: 'button[aria-label="More actions for Is it urgent?"]' }, 800)
    await a.click({ t: 'Ask past calls', has: true, sel: '[role=menuitem]' }, 1200)
    await topDialog(page)
    await unclip(page)
    await tagFn(page, 'price', ['answered the old wording', 'Charged per call'], ['Which calls'], '[data-h3=top]')
    await tagFn(page, 'range', ['Which calls', 'From', 'To'], ['Charged per call'], '[data-h3=top]')
    await page.evaluate(() => document.activeElement?.blur())
    await a.sleep(300)
    await snapShot(a, page, a.out('ai-agent-questions-ask-past-calls'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, T('price')), M(2, T('range')), M(3, { t: 'Ask 312 calls', sel: '[data-h3=top] button' })],
    })
  } },
  { name: 'ai-agent-questions-asking', async run(a, page) {
    await a.click({ t: 'Ask 312 calls', sel: '[data-h3=top] button' }, 1500)
    await waitText(a, page, 'done')
    await a.sleep(300)
    await tagFn(page, 'row', ['Is it urgent?', 'done'], ['Budget', 'Caller name'], 'main')
    await tagFn(page, 'rows', ['Data extraction', 'Each field is filled in', 'Is it urgent?'], ['Agent role and personality', 'Qualification'], 'main')
    await snapShot(a, page, a.out('ai-agent-questions-asking'), {
      parts: [{ t: 'Data extraction', has: true, sel: 'main h2,main h3' }, T('row')], pad: 16, bound: T('rows'), boundPad: { t: 0, r: 0, b: 0, l: 0 }, fillX: true,
      marks: [M(1, T('row'))],
    })
  } },
  { name: 'ai-agent-hand-offs-list', async run(a, page) {
    await editor(a, page, '/ai-agents/1/handoffs', 'Add hand-off')
    await page.evaluate(() => { for (const t of document.querySelectorAll('[data-sonner-toast],[data-sonner-toaster]')) t.remove() })
    await tagFn(page, 'table', ['Hand to a person', 'Add hand-off'], ['The agent can always do these'], 'main')
    await tagFn(page, 'always', ['The agent can always do these', 'Take a message'], ['Add hand-off'], 'main')
    await snapShot(a, page, a.out('ai-agent-hand-offs-list'), {
      parts: [MAIN], pad: 0,
      stopAt: { spec: { t: 'Back', sel: 'main button' }, gap: 8 },
      marks: [M(1, T('table')), M(2, { t: 'Add hand-off', has: true, sel: 'main button' }), M(3, T('always'))],
    })
  } },
]

const REVIEW = [
  { name: 'review-and-publish-an-ai-agent-problems', async run(a, page) {
    await editor(a, page, '/ai-agents/new', 'By industry')
    await a.click({ t: 'Start from scratch', has: true, sel: 'main button,main [role=radio],main label' }, 2000)
    await waitText(a, page, 'Describe your agent')
    await a.click({ t: 'Review & publish', has: true, sel: 'main button,main a' }, 1500)
    await waitText(a, page, 'to fix')
    await tagFn(page, 'card', ['Your agent', 'to fix', 'After the call'], ['Workflows and numbers', 'Test calls use'], 'main')
    await snapShot(a, page, a.out('review-and-publish-an-ai-agent-problems'), {
      parts: [MAIN], pad: 0,
      stopAt: { spec: { t: 'Test call', sel: 'main button' }, gap: 0 },
      marks: [M(1, { t: 'to fix', has: true, sel: '[data-h3=card] span,[data-h3=card] div' }), M(2, { t: 'Write the call flow instructions', has: true, sel: '[data-h3=card] a,[data-h3=card] button,[data-h3=card] li,[data-h3=card] p' })],
    })
  } },
  { name: 'review-and-publish-an-ai-agent-changes', async run(a, page) {
    await editor(a, page, '/ai-agents/2/review', 'Review & publish')
    await snapShot(a, page, a.out('review-and-publish-an-ai-agent-changes'), {
      parts: [MAIN], pad: 0,
      stopAt: { spec: { t: 'Test call', sel: 'main button' }, gap: 0 },
      marks: [M(1, { t: 'Changes not published', has: true, sel: 'main span,main div' }), M(2, { t: "doesn't speak", has: true, sel: 'main a,main button,main p,main li,main div' }), M(3, { t: 'Publish', sel: 'main button' })],
    })
  } },
  { name: 'review-and-publish-an-ai-agent-published', async run(a, page) {
    await editor(a, page, '/ai-agents/new', 'By industry')
    await a.click({ t: 'Receptionist', has: true, sel: 'main button,main [role=radio],main label' }, 2000)
    await waitText(a, page, 'Describe your agent')
    await a.click({ t: 'Review & publish', has: true, sel: 'main button,main a' }, 1500)
    await waitText(a, page, 'Ready to publish')
    await a.sleep(1200)
    await a.click({ t: 'Publish', sel: 'main button' }, 1500)
    if (await page.evaluate(() => !!document.querySelector('[role=alertdialog],[role=dialog]'))) await a.click({ t: 'Publish', sel: '[role=alertdialog] button,[role=dialog] button' }, 1500)
    await waitText(a, page, 'New calls use this version')
    await a.sleep(600)
    await tagFn(page, 'banner', ['Agent published', 'Use on a number'], ['Your agent'], 'main')
    await snapShot(a, page, a.out('review-and-publish-an-ai-agent-published'), {
      parts: [T('banner')], pad: 16,
      marks: [M(1, { t: 'Test call', has: true, sel: '[data-h3=banner] button,[data-h3=banner] a' }), M(2, { t: 'Use on a number', has: true, sel: '[data-h3=banner] button,[data-h3=banner] a' })],
    })
  } },
]

const MORE = [
  { name: 'write-a-good-ai-agent-behaviour', async run(a, page) {
    await editor(a, page, '/ai-agents/1/behaviour', 'Call flow instructions')
    // Never empty a box: an empty box's greyed Improve crashes the editor (no TooltipProvider). Select all and type over it.
    await page.evaluate(() => { const t = document.querySelector('#ai-agent-personality'); t.focus(); t.select() })
    await page.keyboard.type('You are {{agent_name}}, who answers the phone for Summit Solar. Warm, calm and brief. One question at a time.', { delay: 2 })
    await page.evaluate(() => { const t = document.querySelector('#ai-agent-instructions'); t.focus(); t.select() })
    for (const line of ['What we do', 'We\'re Summit Solar. We install solar panels, batteries and EV chargers for homes and businesses in Austin and Travis County. Answer questions about us only from what is written here.', '', 'Questions to ask', '1. Ask if it\'s about a new system or one they already have.', '2. For a new system, ask for the property address and whether they want panels, a battery or a charger.', '3. Ask for their name and the best number to call back. Read the number back once.', '', 'Rules', 'Never quote a price or promise an install date; say the team will call back. If you don\'t know, say so and offer a callback. Never ask again what they already told you.']) {
      await page.keyboard.type(line, { delay: 1 })
      await page.keyboard.down('Shift'); await page.keyboard.press('Enter'); await page.keyboard.up('Shift')
    }
    await page.evaluate(() => { document.activeElement?.blur(); for (const t of document.querySelectorAll('main textarea')) { t.style.height = t.scrollHeight + 4 + 'px' } })
    await a.sleep(1500)
    await page.evaluate(() => {
      const card = (id, label, tag) => { let e = document.getElementById(id); while (e && !(e.innerText || '').includes(label)) e = e.parentElement; e.setAttribute('data-h3', tag) }
      card('ai-agent-personality', 'Agent role and personality', 'role')
      card('ai-agent-instructions', 'Call flow instructions', 'flow')
    })
    await snapShot(a, page, a.out('write-a-good-ai-agent-behaviour'), {
      parts: [T('role'), T('flow')], pad: 16,
      marks: [M(1, T('role')), M(2, T('flow'))],
    })
  } },
  { name: 'troubleshoot-an-ai-agent-workflows', async run(a, page) {
    await editor(a, page, '/ai-agents/1/review', 'Workflows and numbers')
    await tagFn(page, 'wf', ['Workflows and numbers', 'Main line'], ['Your agent'], 'main')
    await snapShot(a, page, a.out('troubleshoot-an-ai-agent-workflows'), {
      parts: [T('wf')], pad: 16,
      marks: [M(1, { t: 'When nobody answers', sel: '[data-h3=wf] span,[data-h3=wf] p,[data-h3=wf] div' }), M(2, { t: 'Draft', sel: '[data-h3=wf] span,[data-h3=wf] div' })],
    })
  } },
  { name: 'improve-an-ai-agent-after-its-live-note', async run(a, page) {
    await editor(a, page, '/contacts', 'Megan Sullivan')
    await a.click({ t: 'Megan Sullivan', sel: 'main a,main td,main button,main span' }, 2000)
    await waitText(a, page, 'What the AI agent knows')
    await a.click({ t: 'View details', has: true, sel: 'main button,main a' }, 1500)
    await topDialog(page)
    await unclip(page)
    await tagFn(page, 'notes', ['Notes from your team', 'Add a note'], ['Who they are'], '[data-h3=top]')
    await snapShot(a, page, a.out('improve-an-ai-agent-after-its-live-note'), {
      ...MODAL, parts: [TOP],
      marks: [M(1, { t: 'Recent calls', sel: '[data-h3=top] p,[data-h3=top] h3,[data-h3=top] h4,[data-h3=top] div,[data-h3=top] span' }), M(2, T('notes'))],
    })
  } },
]

// A business that fits each industry: its name, area, description, opening hours and who takes urgent calls.
const BIZ = {
  roofing: { name: 'Brightline Roofing' },
  real_estate: { name: 'Oakridge Realty' },
  plumbing: { name: 'Brightline Plumbing', area: 'Austin and Travis County', about: 'Leaks, drains, water heaters and new installs for homes and small businesses.', hours: 'six_days' },
  auto_repair: { name: 'Foster Auto Repair', area: 'Columbus and Franklin County', about: 'Servicing, brakes, diagnostics and repairs on most makes, with a free courtesy check.', hours: 'six_days', urgent: 'Michael Bennett' },
  law_firm: { name: 'Morgan & Hayes Law', area: 'Denver and the Front Range', about: 'A general practice firm for family, estate, real estate and small business matters.', hours: 'weekdays', urgent: 'Sarah Mitchell' },
  property_management: { name: 'Oakridge Realty', area: 'Phoenix and Scottsdale', about: 'Home sales, rentals and property management for owners and tenants.', hours: 'weekdays', urgent: 'James Walker' },
  insurance_agency: { name: 'Pinecrest Insurance', area: 'Raleigh and the Triangle', about: 'An independent agency for home, auto, life and business insurance.', hours: 'weekdays', urgent: 'Emily Carter' },
}

// From Your work through Your business, Opening hours and Urgent calls, with the industry's own business.
async function fillBusiness(a, page, key) {
  const biz = BIZ[key]
  await cont(a)
  await waitText(a, page, 'What callers ask you about')
  await fill(a, page, '#ai-agent-setup-businessName', biz.name)
  await fill(a, page, '#ai-agent-setup-area', biz.area)
  await fill(a, page, '#ai-agent-setup-description', biz.about)
  await page.evaluate(() => document.activeElement?.blur())
  await cont(a)
  await a.click({ css: `#setup-hours-${biz.hours}` }, 700)
  await cont(a)
  await waitText(a, page, 'What counts as urgent')
  if (!biz.urgent) return
  await a.click({ t: 'Pick a user, a team or a number', has: true, sel: '[role=dialog] button,[role=dialog] [role=combobox]' }, 900)
  await a.click({ t: biz.urgent, has: true, sel: '[role=option],[cmdk-item],button' }, 900)
  if (await page.evaluate(() => !!document.querySelector('[role=listbox],[cmdk-root]'))) await page.mouse.click(700, 140)
  await a.sleep(400)
}

// The greeting names the workspace, so each industry's workspace takes its business's name first (Settings → Company).
async function nameWorkspace(a, page, name) {
  await a.load('/settings?section=company', 2500)
  await fill(a, page, '#workspace-name', name)
  await a.click({ t: 'Save changes', sel: 'button' }, 1200)
  await waitText(a, page, 'Company details saved')
  await a.key('Escape')
  await a.sleep(500)
}

// One industry through the guided setup: its own "Your work" step, then the Review's urgent calls and questions.
function industry(key, slug, workShot, reviewShot) {
  const shots = [{ name: `${slug}-${workShot ? 'work' : 'open'}`, async run(a, page) {
    await nameWorkspace(a, page, BIZ[key].name)
    await a.nav(`/ai-agents?setup=1&industry=${key}`, 1500)
    await waitText(a, page, 'What does your business do')
    await cont(a)
    if (!workShot) return
    await a.sleep(1300); await waitText(a, page, 'Draft saved').catch(() => {})
    await topDialog(page)
    await unclip(page)
    await snapShot(a, page, a.out(`${slug}-work`), { ...MODAL, parts: [TOP], marks: [] })
  } }]
  if (reviewShot) shots.push({ name: `${slug}-${reviewShot}`, async run(a, page) {
    await fillBusiness(a, page, key)
    if (reviewShot === 'review') { await cont(a); await waitText(a, page, 'Check each part') }
    await a.sleep(1300); await waitText(a, page, 'Draft saved').catch(() => {})
    await topDialog(page)
    await unclip(page)
    if (reviewShot === 'review') {
      await page.evaluate(() => [...document.querySelectorAll('[data-h3=top] button')].find((b) => b.innerText.trim() === 'Show').setAttribute('data-h3', 'qtoggle'))
      await a.click(T('qtoggle'), 800)
      await unclip(page)
      await tagFn(page, 'urg', ['Urgent calls', 'kinds', 'Change'], ['Industry', 'Opening hours', 'Questions'], '[data-h3=top]')
      await tagFn(page, 'qs', ['Questions', 'You can change them in the editor'], ['Urgent calls', 'Voice and greeting'], '[data-h3=top]')
      await snapShot(a, page, a.out(`${slug}-review`), { ...MODAL, parts: [TOP], marks: [M(1, T('urg')), M(2, T('qs'))] })
    } else {
      await snapShot(a, page, a.out(`${slug}-urgent`), { ...MODAL, parts: [TOP], marks: [] })
    }
  } })
  return { opts: { width: 1280, height: 1400 }, shots }
}

export const sessions = [
  { opts: { width: 1280, height: 1400 }, shots: SETUP },
  { opts: { width: 1280, height: 1400 }, shots: EDIT },
  { opts: { width: 1280, height: 1400 }, shots: VARS },
  { opts: { width: 1280, height: 1400 }, shots: ADV },
  { opts: { width: 1280, height: 1400 }, shots: ASK },
  { opts: { width: 1280, height: 1400 }, shots: REVIEW },
  { opts: { width: 1280, height: 1400 }, shots: MORE },
  industry('roofing', 'ai-receptionist-for-home-services', true, null),
  industry('plumbing', 'ai-receptionist-for-home-services', false, 'urgent'),
  industry('auto_repair', 'ai-receptionist-for-auto-repair-shops', true, 'review'),
  industry('law_firm', 'ai-receptionist-for-law-firms', true, 'review'),
  industry('real_estate', 'ai-receptionist-for-real-estate-and-property-management', true, null),
  industry('property_management', 'ai-receptionist-for-real-estate-and-property-management', false, 'review'),
  industry('insurance_agency', 'ai-receptionist-for-insurance-agencies', true, 'review'),
]
