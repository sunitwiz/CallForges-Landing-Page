// The Contacts and lists collection: /contacts, a contact's page, New contact, Log a call, the Do Not Call list,
// /lists, a list's page, New list, the campaign's Audience and the CSV import.
import { fileURLToPath } from 'node:url'
import { snapShot } from './_snap.mjs'

const MAIN = { css: 'main' }
const TOP = { css: '[data-h3=top]' }
const PAGE_BG = 'rgb(244, 244, 247)'
const LEADS_CSV = fileURLToPath(new URL('../data/spring-leads.csv', import.meta.url))
const DNC_CSV = fileURLToPath(new URL('../data/dnc-numbers.csv', import.meta.url))
const T = (t) => ({ css: `[data-h3=${t}]` })
const DIALOG = { bound: TOP, boundPad: { t: 16, r: 16, b: 16, l: 16 }, fillX: true, fillY: true, pad: 0, keep: TOP, keepPad: 0, blankColor: PAGE_BG }
const tl = (n, spec, gap = 4) => ({ n, spec, gap, at: 'tlo', force: true })

// The dialog or sheet on top becomes [data-h3=top], shown on a plain page background.
async function topDialog(page) {
  await page.evaluate((bg) => {
    const ds = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')]
    ds[ds.length - 1].setAttribute('data-h3', 'top')
    for (const e of document.querySelectorAll('[data-slot=dialog-overlay],[data-slot=sheet-overlay],[data-slot=alert-dialog-overlay]')) {
      Object.assign(e.style, { background: bg, backdropFilter: 'none' })
    }
  }, PAGE_BG)
}

// Inside `scope`, each label's field gets data-h3f="<label>" on its input and data-h3c="<label>" on its box.
async function tagFields(page, scope) {
  await page.evaluate((scope) => {
    for (const l of document.querySelectorAll(`${scope} label`)) {
      const name = l.textContent.replace('*', '').replace('(optional)', '').trim()
      const box = l.parentElement
      const input = (l.htmlFor && document.getElementById(l.htmlFor)) || box.querySelector('input,textarea,button[role=combobox]')
      box.setAttribute('data-h3c', name)
      if (input) input.setAttribute('data-h3f', name)
    }
  }, scope)
}

// The bordered card around the first element in `scope` whose own text is `text` becomes [data-h3=<tag>].
async function tagCard(page, text, tag, scope = 'main') {
  await page.evaluate((text, tag, scope) => {
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === text)
    let p = [...document.querySelectorAll(`${scope} *`)].find(own)
    const boxed = (e) => { const cs = getComputedStyle(e); return parseFloat(cs.borderTopWidth) > 0 && parseFloat(cs.borderTopLeftRadius) > 0 }
    while (p && !boxed(p)) p = p.parentElement
    p.setAttribute('data-h3', tag)
  }, text, tag, scope)
}

// The first element in `scope` whose own text is `text`, `up` parents higher, becomes [data-h3=<tag>].
async function tagText(page, text, tag, { scope = 'main', up = 0, nth = 0 } = {}) {
  await page.evaluate((text, tag, scope, up, nth) => {
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === text)
    let p = [...document.querySelectorAll(`${scope} *`)].filter(own)[nth]
    for (let i = 0; i < up; i++) p = p.parentElement
    p.setAttribute('data-h3', tag)
  }, text, tag, scope, up, nth)
}

// The button in the rail card titled `title` (Lists, Campaigns) that opens its Add popover.
async function railAdd(a, page, title) {
  await tagCard(page, title, 'rail')
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('[data-h3=rail] button')].find((e) => /Add$/.test(e.innerText.trim()))
    b.setAttribute('data-h3', 'railadd')
  })
  await page.click('[data-h3=railadd]')
  await a.sleep(1000)
  await page.evaluate(() => {
    const ps = [...document.querySelectorAll('[data-radix-popper-content-wrapper]')]
    ps[ps.length - 1].setAttribute('data-h3', 'pop')
  })
}

async function typeInto(page, css, text) {
  await page.click(css)
  await page.type(css, text, { delay: 15 })
}

async function contactsPage(a, page) {
  await a.load('/contacts', 2500)
  await page.waitForFunction(() => document.querySelectorAll('main tbody tr').length > 8, { timeout: 20000 })
  await page.evaluate(() => document.querySelectorAll('main tbody tr').forEach((r, i) => r.setAttribute('data-h3r', String(i + 1))))
  await page.mouse.move(page.viewport().width - 10, 4)
}

async function tickTwo(a, page) {
  await contactsPage(a, page)
  for (const i of [2, 3]) await page.click(`main tbody tr[data-h3r="${i}"] [role=checkbox]`)
  await a.sleep(700)
  await page.evaluate(() => {
    let p = [...document.querySelectorAll('main button')].find((b) => b.innerText.trim() === 'Add to DNC')
    while (p && !/2 selected/.test(p.innerText)) p = p.parentElement
    p.setAttribute('data-h3', 'bulk')
    while (p && !p.querySelector('table')) p = p.parentElement
    p.setAttribute('data-h3', 'card')
  })
}

async function contactPage(a, page, id) {
  await a.load(`/contacts/${id}`, 2500)
  await page.waitForFunction(() => document.body.innerText.includes('Properties'), { timeout: 20000 })
  await page.mouse.move(page.viewport().width - 10, 4)
}

async function uploadLeads(a, page) {
  await a.load('/campaigns/new', 2500)
  await a.click({ t: 'Upload leads', starts: true, sel: 'main button' }, 1200)
  const input = await page.$('[role=dialog] input[type=file]')
  await input.uploadFile(LEADS_CSV)
  await a.sleep(1500)
}

async function dncSettings(a, page) {
  await a.load('/settings?section=dnc', 2500)
  await page.waitForFunction(() => document.body.innerText.includes('Search by number') || !!document.querySelector('input[placeholder^="Search by number"]'), { timeout: 20000 })
  await a.sleep(600)
}

const CONTACT = [
  { name: 'add-and-edit-a-contact-new', async run(a, page) {
    await contactsPage(a, page)
    await a.click({ t: 'New contact', sel: 'main button' }, 1200)
    await topDialog(page)
    await tagFields(page, '[data-h3=top]')
    await typeInto(page, '[data-h3f="First name"]', 'Caroline')
    await typeInto(page, '[data-h3f="Last name"]', 'Bennett')
    await typeInto(page, '[data-h3f="Company"]', 'Harbor Dental')
    await typeInto(page, '[data-h3f="Role"]', 'Practice Manager')
    await typeInto(page, '[data-h3f="Email"]', 'caroline.bennett@harbordental.com')
    await typeInto(page, '[data-h3c="Primary phone"] input', '2135550164')
    await page.evaluate(() => document.activeElement?.blur())
    await a.sleep(400)
    await snapShot(a, page, a.out('add-and-edit-a-contact-new'), {
      ...DIALOG, fillY: false, pad: 16,
      parts: [{ t: 'New contact', sel: '[data-h3=top] h2' }, { css: '[data-h3c="Additional phones"]' }],
      stopAt: { spec: { css: '[data-h3c="LinkedIn URL"]' }, gap: 8 },
      marks: [tl(1, { css: '[data-h3c="Type"]' }), tl(2, [{ css: '[data-h3c="First name"]' }, { css: '[data-h3c="Last name"]' }]), tl(3, { css: '[data-h3c="Primary phone"]' })],
    })
  } },
  { name: 'add-and-edit-a-contact-properties', async run(a, page) {
    await contactPage(a, page, 1001)
    await tagCard(page, 'Properties', 'props')
    await tagText(page, 'Company', 'company', { scope: '[data-h3=props]', up: 1 })
    await tagText(page, 'Current role', 'role', { scope: '[data-h3=props]', up: 1 })
    await page.click('[data-h3=company] > :last-child')
    await a.sleep(600)
    await snapShot(a, page, a.out('add-and-edit-a-contact-properties'), {
      bound: T('props'), boundPad: { t: 18, r: 18, l: 18 }, fillX: true, pad: 18,
      parts: [{ t: 'Properties', sel: 'main *' }, T('role')],
      marks: [tl(1, T('company'))],
    })
  } },
  { name: 'the-contact-page-overview', async run(a, page) {
    await contactPage(a, page, 1001)
    await tagCard(page, 'Properties', 'props')
    await tagCard(page, 'Engagement', 'eng')
    await tagCard(page, 'What the AI agent knows', 'ai')
    await tagText(page, 'Calls', 'tabs', { up: 1 })
    await snapShot(a, page, a.out('the-contact-page-overview'), {
      bound: MAIN, fillX: true, pad: 18,
      parts: [{ t: 'Contacts', sel: 'main a,main button' }, { t: 'Created 16 Nov 2026 · Modified 16 Nov 2026', has: true, sel: 'main div,main p,main span' }],
      marks: [tl(1, [{ t: 'Call', sel: 'main button' }, { css: 'main button[aria-label="Delete contact"]' }, { t: 'Log a call', sel: 'main button' }]), tl(2, T('props')), tl(3, T('tabs')), tl(4, [T('eng'), T('ai')])],
    })
  } },
  { name: 'the-contact-page-activity', async run(a, page) {
    await contactPage(a, page, 1001)
    await a.click({ t: 'Activity', starts: true, sel: 'main button,main [role=tab]' }, 1200)
    await page.evaluate(() => {
      const f = document.querySelector('main input[placeholder^="Filter events"]')
      const types = [...document.querySelectorAll('main button')].find((b) => b.innerText.trim() === 'All types')
      let p = f
      while (p && !p.contains(types)) p = p.parentElement
      p.setAttribute('data-h3', 'filters')
      while (p && !(p.getBoundingClientRect().height > 300 && parseFloat(getComputedStyle(p).borderTopLeftRadius) > 0)) p = p.parentElement
      p.setAttribute('data-h3', 'feed')
      const w = p.getBoundingClientRect().width
      let r = [...p.querySelectorAll('*')].find((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === 'Inbound call'))
      while (r && r.getBoundingClientRect().width < w - 4) r = r.parentElement
      r.setAttribute('data-h3', 'event')
    })
    await snapShot(a, page, a.out('the-contact-page-activity'), {
      bound: T('feed'), boundPad: { t: 24, r: 24, b: 24, l: 24 }, fillX: true, fillY: true, pad: 0, keep: T('feed'), keepPad: 1,
      marks: [tl(1, T('filters')), tl(2, T('event'), 3)],
    })
  } },
  { name: 'log-a-call-made-outside-callforges-dialog', async run(a, page) {
    await contactPage(a, page, 1001)
    await a.click({ t: 'Log a call', sel: 'main button' }, 1200)
    await topDialog(page)
    await tagFields(page, '[data-h3=top]')
    await page.click('[data-h3c="Duration"] input')
    await page.keyboard.down('Meta'); await page.keyboard.press('a'); await page.keyboard.up('Meta')
    await page.keyboard.type('4')
    await page.evaluate(() => document.querySelectorAll('[data-h3c="Duration"] input')[1].setAttribute('data-h3', 'sec'))
    await page.click('[data-h3=sec]')
    await page.keyboard.down('Meta'); await page.keyboard.press('a'); await page.keyboard.up('Meta')
    await page.keyboard.type('35')
    await page.click('[data-h3f="Disposition"]')
    await a.sleep(600)
    await a.click({ t: 'Interested', sel: '[role=option]' }, 600)
    await typeInto(page, '[data-h3f="Notes"]', 'Called from my mobile. Wants a quote for 24 panels, call back Thursday.')
    await page.evaluate(() => document.activeElement?.blur())
    await a.sleep(400)
    await snapShot(a, page, a.out('log-a-call-made-outside-callforges-dialog'), {
      ...DIALOG,
      marks: [tl(1, [{ css: '[data-h3c="Direction"]' }, { css: '[data-h3c="Outcome"]' }]), tl(2, { css: '[data-h3c="Duration"]' }), tl(3, { css: '[data-h3c="Notes"]' })],
    })
  } },
  { name: 'log-a-call-made-outside-callforges-button', async run(a, page) {
    await contactPage(a, page, 1001)
    await tagCard(page, 'Christopher Hayes', 'profile')
    await snapShot(a, page, a.out('log-a-call-made-outside-callforges-button'), {
      bound: MAIN, pad: 18, parts: [T('profile')],
      marks: [tl(1, { t: 'Log a call', sel: 'main button' })],
    })
  } },
]

const LIST = [
  { name: 'search-and-filter-contacts-toolbar', async run(a, page) {
    await contactsPage(a, page)
    await tagText(page, 'Type', 'f1', { scope: 'main button' })
    await snapShot(a, page, a.out('search-and-filter-contacts-toolbar'), {
      bound: MAIN, fillX: true, pad: 16,
      parts: [{ t: 'Contacts', sel: 'main h1' }, { css: 'main tbody tr[data-h3r="5"]' }],
      stopAt: { spec: { css: 'main tbody tr[data-h3r="6"]' }, gap: 0 },
      marks: [
        tl(1, { css: 'main input[placeholder^="Search by name"]' }),
        tl(2, [{ t: 'Type', sel: 'main button' }, { t: 'Last called: any time', has: true, sel: 'main button' }]),
        tl(3, { t: 'Do Not Call', sel: 'main span', nth: 0 }),
      ],
    })
  } },
  { name: 'search-and-filter-contacts-last-called', async run(a, page) {
    await contactsPage(a, page)
    await a.click({ t: 'Last called: any time', has: true, sel: 'main button' }, 1000)
    await page.evaluate(() => {
      const ps = [...document.querySelectorAll('[data-radix-popper-content-wrapper]')]
      const pop = ps[ps.length - 1]
      pop.setAttribute('data-h3', 'pop')
      const own = (e, t) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === t)
      const first = [...pop.querySelectorAll('*')].find((e) => own(e, 'Called today'))
      let col = first
      while (col && !col.innerText.includes('Custom range')) col = col.parentElement
      col.setAttribute('data-h3', 'presets')
    })
    await snapShot(a, page, a.out('search-and-filter-contacts-last-called'), {
      pad: 16, keep: [{ t: 'Last called: any time', has: true, sel: 'main button' }, T('pop')], keepPad: 0, blankColor: PAGE_BG,
      parts: [{ t: 'Last called: any time', has: true, sel: 'main button' }, T('pop')],
      marks: [tl(1, T('presets'), 3), tl(2, [{ t: 'From', sel: '[data-h3=pop] *' }, { t: 'Apply', sel: '[data-h3=pop] button' }], 3)],
    })
  } },
  { name: 'the-do-not-call-list-bulk', async run(a, page) {
    await tickTwo(a, page)
    await snapShot(a, page, a.out('the-do-not-call-list-bulk'), {
      bound: MAIN, fillX: true, pad: 14,
      parts: [T('bulk'), { css: 'main tbody tr[data-h3r="4"]' }],
      startAt: { spec: T('bulk'), gap: 20 }, stopAt: { spec: { css: 'main tbody tr[data-h3r="5"]' }, gap: 0 },
      keep: T('card'), keepPad: 0, blankColor: PAGE_BG,
      marks: [tl(1, [{ css: 'main tbody tr[data-h3r="2"] [role=checkbox]' }, { css: 'main tbody tr[data-h3r="3"] [role=checkbox]' }]), tl(2, [{ t: 'Add to DNC', sel: 'main button' }, { t: 'Remove from DNC', sel: 'main button' }])],
    })
  } },
  { name: 'delete-a-contact-bulk', async run(a, page) {
    await tickTwo(a, page)
    await snapShot(a, page, a.out('delete-a-contact-bulk'), {
      bound: MAIN, fillX: true, pad: 14,
      parts: [T('bulk'), { css: 'main tbody tr[data-h3r="4"]' }],
      startAt: { spec: T('bulk'), gap: 20 }, stopAt: { spec: { css: 'main tbody tr[data-h3r="5"]' }, gap: 0 },
      keep: T('card'), keepPad: 0, blankColor: PAGE_BG,
      marks: [tl(1, [{ css: 'main tbody tr[data-h3r="2"] [role=checkbox]' }, { css: 'main tbody tr[data-h3r="3"] [role=checkbox]' }]), tl(2, { t: 'Delete', sel: 'main button' })],
    })
  } },
  { name: 'delete-a-contact-confirm', async run(a, page) {
    await tickTwo(a, page)
    await a.click({ t: 'Delete', sel: 'main button' }, 1000)
    await topDialog(page)
    await snapShot(a, page, a.out('delete-a-contact-confirm'), { ...DIALOG, marks: [] })
  } },
]

const LISTS = [
  { name: 'create-a-list-and-add-contacts-new', async run(a, page) {
    await a.load('/lists', 2500)
    await a.click({ t: 'New list', sel: 'main button' }, 1200)
    await topDialog(page)
    await tagFields(page, '[data-h3=top]')
    await typeInto(page, '[data-h3f="Name"]', 'Spring roofing leads')
    await typeInto(page, '[data-h3f="Description"]', 'Homeowners who asked about solar with a new roof.')
    await tagText(page, 'Private', 'private', { scope: '[data-h3=top]', up: 2 })
    await page.evaluate(() => document.activeElement?.blur())
    await snapShot(a, page, a.out('create-a-list-and-add-contacts-new'), {
      ...DIALOG,
      marks: [tl(1, { css: '[data-h3c="Name"]' }), tl(2, T('private'))],
    })
  } },
  { name: 'create-a-list-and-add-contacts-list', async run(a, page) {
    await a.load('/lists/9', 2500)
    await page.waitForFunction(() => document.querySelectorAll('main tbody tr').length > 8, { timeout: 20000 })
    await page.evaluate(() => document.querySelectorAll('main tbody tr').forEach((r, i) => r.setAttribute('data-h3r', String(i + 1))))
    await page.mouse.move(page.viewport().width - 10, 4)
    await page.evaluate(() => {
      const add = [...document.querySelectorAll('main button')].find((b) => b.innerText.trim() === 'Add contacts')
      add.nextElementSibling?.setAttribute('data-h3', 'more')
    })
    await snapShot(a, page, a.out('create-a-list-and-add-contacts-list'), {
      bound: MAIN, fillX: true, pad: 16,
      parts: [{ t: 'Lists', sel: 'main a,main button' }, { css: 'main tbody tr[data-h3r="6"]' }],
      stopAt: { spec: { css: 'main tbody tr[data-h3r="7"]' }, gap: 0 },
      marks: [tl(1, [{ t: 'Edit', sel: 'main button' }, T('more')]), tl(2, { css: 'main input[placeholder^="Search contacts"]' })],
    })
  } },
  { name: 'create-a-list-and-add-contacts-sheet', async run(a, page) {
    await a.load('/lists/9', 2500)
    await a.click({ t: 'Add contacts', sel: 'main button' }, 1500)
    await topDialog(page)
    await page.evaluate(() => {
      const top = document.querySelector('[data-h3=top]')
      const own = (e, t) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === t)
      const all = [...top.querySelectorAll('*')].find((e) => own(e, 'All'))
      all.parentElement.setAttribute('data-h3', 'chips')
      const xs = [...top.querySelectorAll('button')].filter((b) => /^Remove /.test(b.getAttribute('aria-label') || ''))
      xs[0]?.setAttribute('data-h3', 'x1')
      const rowOf = (name, nth) => {
        let p = [...top.querySelectorAll('*')].filter((e) => own(e, name))[nth]
        while (p.parentElement && p.parentElement.getBoundingClientRect().height < 80) p = p.parentElement
        return p
      }
      rowOf('Daniel Brooks', 0).setAttribute('data-h3', 'row8')
      rowOf('Christopher Hayes', 1).setAttribute('data-h3', 'row9')
    })
    await snapShot(a, page, a.out('create-a-list-and-add-contacts-sheet'), {
      ...DIALOG, fillY: false, pad: 16,
      parts: [{ t: 'Warm Leads — Q3', sel: '[data-h3=top] *' }, T('row8')],
      stopAt: { spec: T('row9'), gap: 0 },
      marks: [tl(1, { css: '[data-h3=top] input[placeholder^="Add contacts"]' }), tl(2, T('x1'), 3)],
    })
  } },
  { name: 'create-a-list-and-add-contacts-rail', async run(a, page) {
    await contactPage(a, page, 1002)
    await railAdd(a, page, 'Lists')
    await snapShot(a, page, a.out('create-a-list-and-add-contacts-rail'), {
      pad: 16, keep: [T('rail'), T('pop')], keepPad: 0,
      parts: [T('rail'), T('pop')],
      marks: [tl(1, T('railadd'), 3), tl(2, { t: 'Create new list', has: true, sel: '[data-h3=pop] *' }, 3)],
    })
  } },
  { name: 'use-a-list-in-a-campaign-select', async run(a, page) {
    await a.load('/campaigns/new', 2500)
    await page.mouse.move(page.viewport().width - 10, 4)
    await a.click({ t: 'Select a list', starts: true, sel: 'main button' }, 900)
    await page.click('#list-select')
    await a.sleep(1000)
    await page.evaluate(() => {
      const ps = [...document.querySelectorAll('[data-radix-popper-content-wrapper]')]
      ps[ps.length - 1].setAttribute('data-h3', 'pop')
      const own = (e, t) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === t)
      const label = [...document.querySelectorAll('main *')].find((e) => own(e, 'Audience'))
      label.setAttribute('data-h3', 'audlabel')
      let f = document.getElementById('list-select')
      while (f && !f.querySelector('label')) f = f.parentElement
      f.setAttribute('data-h3', 'listfield')
    })
    const SEL = { t: 'Select a list', starts: true, sel: 'main button' }
    const UP = { t: 'Upload leads', starts: true, sel: 'main button' }
    await snapShot(a, page, a.out('use-a-list-in-a-campaign-select'), {
      bound: MAIN, pad: 26, keep: [SEL, UP, T('listfield'), T('pop')], keepPad: 2,
      parts: [SEL, T('pop'), UP],
      marks: [tl(1, SEL), tl(2, T('pop'), 3)],
    })
  } },
  { name: 'use-a-list-in-a-campaign-edit', async run(a, page) {
    await a.load('/campaigns/3002', 3000)
    await a.click({ t: 'Edit', sel: 'main button' }, 1500)
    await a.click({ t: 'Add a list', sel: '[role=dialog] button' }, 1000)
    await a.click({ t: 'Choose a list', starts: true, sel: '[role=dialog] button,[role=dialog] [role=combobox]' }, 1000)
    await a.click({ t: 'Warm Leads — Q3', has: true, sel: '[cmdk-item]' }, 1000)
    await topDialog(page)
    await page.evaluate(() => {
      const top = document.querySelector('[data-h3=top]')
      const own = (e, t) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === t)
      let p = [...top.querySelectorAll('*')].find((e) => own(e, 'Dial order'))
      while (p.parentElement && !/rounded/.test(p.className)) p = p.parentElement
      p.setAttribute('data-h3', 'order')
      const add = [...top.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Add list')
      let r = add
      while (r && !r.innerText.includes('Cancel')) r = r.parentElement
      r.setAttribute('data-h3', 'pickrow')
    })
    await snapShot(a, page, a.out('use-a-list-in-a-campaign-edit'), {
      ...DIALOG,
      stopAt: { spec: T('order'), gap: 4 },
      marks: [tl(1, [{ t: 'Add a list', sel: '[data-h3=top] button' }, { t: 'Pick contacts', sel: '[data-h3=top] button' }]), tl(2, [{ t: 'Warm Leads — Q3', has: true, sel: '[data-h3=pickrow] button,[data-h3=pickrow] [role=combobox]' }, { t: 'Add list', sel: '[data-h3=pickrow] button' }], 4)],
    })
  } },
]

const DNC = [
  { name: 'the-do-not-call-list-settings', async run(a, page) {
    await dncSettings(a, page)
    await topDialog(page)
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll('[data-h3=top] tbody tr')]
      rows.forEach((r, i) => r.setAttribute('data-h3r', String(i + 1)))
      rows[rows.length - 1].setAttribute('data-h3r', 'last')
      const pager = [...document.querySelectorAll('[data-h3=top] *')].find((e) => e.children.length === 0 && /^1 to \d+ of \d+$/.test((e.textContent ?? '').trim()))
      pager.setAttribute('data-h3', 'pager')
      const more = document.querySelector('[data-h3=top] tbody tr[data-h3r="1"] td:last-child button')
      more?.setAttribute('data-h3', 'more')
    })
    await snapShot(a, page, a.out('the-do-not-call-list-settings'), {
      bound: TOP, pad: 18,
      parts: [{ t: 'Do Not Call list', sel: '[data-h3=top] h2,[data-h3=top] h3' }, { css: '[data-h3=top] tbody tr[data-h3r="last"]' }, { t: 'Add number', sel: '[data-h3=top] button' }],
      stopAt: { spec: T('pager'), gap: 6 },
      marks: [tl(1, [{ t: 'Upload CSV', sel: '[data-h3=top] button' }, { t: 'Add number', sel: '[data-h3=top] button' }], 3), tl(2, { css: '[data-h3=top] input[placeholder^="Search by number"]' }), tl(3, T('more'), 3)],
    })
  } },
  { name: 'the-do-not-call-list-add', async run(a, page) {
    await dncSettings(a, page)
    await a.click({ t: 'Add number', sel: 'button' }, 1000)
    await topDialog(page)
    await page.type('[data-h3=top] input[type=tel], [data-h3=top] input:not([type=hidden])', '3125550187', { delay: 15 })
    await page.evaluate(() => document.activeElement?.blur())
    await snapShot(a, page, a.out('the-do-not-call-list-add'), { ...DIALOG, marks: [] })
  } },
  { name: 'the-do-not-call-list-upload', async run(a, page) {
    await dncSettings(a, page)
    await a.click({ t: 'Upload CSV', sel: 'button' }, 1000)
    await topDialog(page)
    const input = await page.$('[data-h3=top] input[type=file]')
    await input.uploadFile(DNC_CSV)
    await a.sleep(1500)
    await tagText(page, 'dnc-numbers.csv', 'file', { scope: '[data-h3=top]', up: 2 })
    await tagText(page, 'Phone column', 'col', { scope: '[data-h3=top]', up: 1 })
    await snapShot(a, page, a.out('the-do-not-call-list-upload'), {
      ...DIALOG,
      marks: [tl(1, T('file')), tl(2, T('col'))],
    })
  } },
  { name: 'the-do-not-call-list-contact', async run(a, page) {
    await contactPage(a, page, 1004)
    await tagText(page, 'Phone numbers', 'phones', { up: 1 })
    await tagText(page, 'Do Not Call', 'dncrow', { up: 2, nth: 1 })
    await snapShot(a, page, a.out('the-do-not-call-list-contact'), {
      bound: MAIN, pad: 18, startAt: { spec: T('phones'), gap: 10 },
      parts: [T('phones'), T('dncrow')],
      marks: [tl(1, { t: 'On DNC list', has: true, sel: 'main span' }, 3), tl(2, T('dncrow'), 3)],
    })
  } },
]

const IMPORT = [
  { name: 'import-contacts-from-a-csv-file-upload', async run(a, page) {
    await a.load('/campaigns/new', 2500)
    await page.mouse.move(page.viewport().width - 10, 4)
    await snapShot(a, page, a.out('import-contacts-from-a-csv-file-upload'), {
      bound: MAIN, pad: 26, blankColor: PAGE_BG, keepPad: 0,
      keep: [{ t: 'Select a list', starts: true, sel: 'main button' }, { t: 'Upload leads', starts: true, sel: 'main button' }],
      parts: [{ t: 'Select a list', starts: true, sel: 'main button' }, { t: 'Upload leads', starts: true, sel: 'main button' }],
      marks: [{ n: 1, spec: { t: 'Upload leads', starts: true, sel: 'main button' }, gap: 3, at: 'tlo', force: true }],
    })
  } },
  { name: 'import-contacts-from-a-csv-file-map', async run(a, page) {
    await uploadLeads(a, page)
    await topDialog(page)
    await snapShot(a, page, a.out('import-contacts-from-a-csv-file-map'), {
      ...DIALOG,
      marks: [
        tl(1, { t: 'Phone', has: true, sel: '[role=dialog] label', closest: 'div' }),
        tl(2, { t: 'valid rows', has: true, sel: '[role=dialog] p,[role=dialog] div,[role=dialog] span' }),
        tl(3, { t: 'Add to', sel: '[role=dialog] label', closest: 'div' }),
        tl(4, { t: 'Existing contacts', sel: '[role=dialog] label', closest: 'div' }),
      ],
    })
  } },
  { name: 'import-contacts-from-a-csv-file-done', async run(a, page) {
    await uploadLeads(a, page)
    await a.click({ t: 'Import', starts: true, sel: '[role=dialog] button' }, 2500)
    await topDialog(page)
    await page.evaluate(() => {
      const label = (t) => [...document.querySelectorAll('[role=dialog] *')].find((e) => e.children.length === 0 && e.textContent.trim() === t)
      label('New contacts').parentElement.setAttribute('data-h3', 'stat1')
      label('Skipped').parentElement.setAttribute('data-h3', 'stat3')
      const rows = label('Skipped rows')
      rows.setAttribute('data-h3', 'skiphead')
      rows.nextElementSibling?.setAttribute('data-h3', 'skiplist')
    })
    await snapShot(a, page, a.out('import-contacts-from-a-csv-file-done'), {
      ...DIALOG,
      marks: [tl(1, [T('stat1'), T('stat3')]), tl(2, [T('skiphead'), T('skiplist')])],
    })
  } },
]

const ALL = [...CONTACT, ...LIST, ...LISTS, ...DNC, ...IMPORT]
const WIDE = new Set(['search-and-filter-contacts-toolbar', 'the-do-not-call-list-bulk', 'delete-a-contact-bulk'])
const ONE_COLUMN = new Set(['the-do-not-call-list-contact'])

export const sessions = [
  { opts: { width: 1440, height: 1100 }, shots: ALL.filter((s) => !WIDE.has(s.name) && !ONE_COLUMN.has(s.name)) },
  { opts: { width: 1900, height: 1100 }, shots: ALL.filter((s) => WIDE.has(s.name)) },
  { opts: { width: 1000, height: 1100 }, shots: ALL.filter((s) => ONE_COLUMN.has(s.name)) },
]
