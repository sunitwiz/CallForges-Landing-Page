import { snapShot } from './_snap.mjs'

const MAIN = { css: 'main' }
const DLG = { css: '[role=dialog]' }
const NAME = {
  attio: 'Attio', hubspot: 'HubSpot', pipedrive: 'Pipedrive', highlevel: 'HighLevel', clio: 'Clio',
  freshsales: 'Freshsales', instantly: 'Instantly', activecampaign: 'ActiveCampaign', capsule: 'Capsule',
}
const MARKED = new Set(['freshsales', 'instantly', 'activecampaign', 'capsule'])
const TAB = { connection: 'connection', contacts: 'contacts', 'map-users': 'users', activity: 'activity' }

const MARKS = {
  contacts: [
    { n: 1, spec: [{ css: 'main input[placeholder^="Search"]' }, { t: 'All lists', sel: 'button,[role=combobox]' }] },
    { n: 2, spec: { css: 'main tbody [role=checkbox]' } },
    { n: 3, spec: [{ t: 'Import selected', sel: 'button' }, { t: 'Import all', sel: 'button' }] },
  ],
  'map-users': [
    { n: 1, spec: { t: 'Auto-map by e-mail', has: true, sel: 'button' } },
    { n: 2, spec: { t: 'Not mapped', has: true, sel: 'button,[role=combobox]' } },
    { n: 3, spec: { t: 'Save mappings', sel: 'button' } },
  ],
}

// Map one user whose e-mail the CRM knows, so Save mappings is live in the shot.
async function mapOneUser(a, page) {
  const count = await page.evaluate(() => [...document.querySelectorAll('main button,main [role=combobox]')].filter((b) => /^Not mapped/.test(b.innerText.trim())).length)
  for (let i = 0; i < count; i++) {
    const email = await page.evaluate((i) => {
      const b = [...document.querySelectorAll('main button,main [role=combobox]')].filter((x) => /^Not mapped/.test(x.innerText.trim()))[i]
      b.setAttribute('data-h3-sel', '1')
      let row = b
      while (row && !/@/.test(row.innerText)) row = row.parentElement
      return (row?.innerText.match(/[\w.+-]+@[\w.-]+/) || [''])[0]
    }, i)
    await page.click('[data-h3-sel="1"]')
    await a.sleep(700)
    const hit = await page.evaluate((email) => {
      const o = [...document.querySelectorAll('[role=option]')].find((x) => email && x.innerText.includes(email))
      if (o) o.setAttribute('data-h3-opt', '1')
      return !!o
    }, email)
    await page.evaluate(() => document.querySelector('[data-h3-sel]')?.removeAttribute('data-h3-sel'))
    if (hit) { await page.click('[data-h3-opt="1"]'); await a.sleep(900); return }
    await a.key('Escape', 500)
  }
  throw new Error('no user to map')
}

// The Activity table scrolls sideways under a sticky Actions column. Size the page so the
// columns through Outcome show in full and the next one starts under the sticky column.
async function fitActivity(a, page) {
  const need = await page.evaluate(() => {
    const t = document.querySelector('main table')
    const ths = [...t.querySelectorAll('thead th')]
    const upTo = ths.findIndex((th) => th.innerText.trim().startsWith('Outcome'))
    const sum = ths.slice(0, upTo + 1).reduce((n, th) => n + th.getBoundingClientRect().width, 0)
    const actions = ths[ths.length - 1].getBoundingClientRect().width
    const main = document.querySelector('main').getBoundingClientRect()
    return Math.ceil(sum + actions + (main.width - t.parentElement.clientWidth) + main.left)
  })
  const vp = page.viewport()
  await page.setViewport({ ...vp, width: need })
  await a.sleep(900)
}

// Widens the window until the Contacts table scrolls no more, so the sticky last column hides no cell.
async function fitContacts(a, page) {
  const extra = await page.evaluate(() => {
    let w = document.querySelector('main table').parentElement
    while (w && getComputedStyle(w).overflowX === 'visible') w = w.parentElement
    return w ? w.scrollWidth - w.clientWidth : 0
  })
  if (extra <= 0) return
  await page.setViewport({ ...page.viewport(), width: page.viewport().width + extra + 8 })
  await a.sleep(900)
}

async function tabShot(a, page, p, view) {
  await a.nav(`/integrations/${p}?tab=${TAB[view]}`, 2500)
  if (MARKED.has(p) && view === 'map-users') await mapOneUser(a, page)
  if (MARKED.has(p) && view === 'contacts') { await page.click('main tbody [role=checkbox]'); await a.sleep(700) }
  await page.evaluate(() => {
    const nav = document.querySelector('main nav[aria-label$=" integration"]')
    const pane = nav.nextElementSibling.firstElementChild
    pane.lastElementChild.setAttribute('data-h3', 'end')
  })
  if (view === 'activity') await fitActivity(a, page)
  if (view === 'contacts') await fitContacts(a, page)
  await page.mouse.move(page.viewport().width - 10, 4)
  await a.sleep(300)
  const head = { t: NAME[p], sel: 'h2', closest: '.border-b' }
  const file = view === 'contacts' && p === 'clio' ? 'clio-contacts-tab' : `${p}-${view}`
  await snapShot(a, page, a.out(file), {
    bound: MAIN, fillX: true, startAt: { spec: head, gap: 0 },
    parts: [{ t: NAME[p], sel: 'h2' }, { css: '[data-h3=end]' }],
    marks: MARKED.has(p) ? MARKS[view] ?? [] : [],
  })
  if (view === 'activity' || view === 'contacts') await page.setViewport({ ...page.viewport(), width: 1220 })
}

const KEY = {
  activecampaign: { url: 'https://summitsolar.api-us1.com', field: 'API URL', hint: 'In ActiveCampaign, open Settings' },
  freshsales: { url: 'summitsolar.myfreshworks.com', field: 'Freshsales address', hint: 'In Freshsales, click your profile' },
}

// The Connect dialog with the account address and a key typed, from a disconnected integration.
async function keyShot(a, page, p) {
  await a.nav(`/integrations/${p}`, 2500)
  await a.click({ t: 'Disconnect', sel: 'main button' }, 1200)
  await a.click({ t: 'Disconnect', sel: '[role=dialog] button,[role=alertdialog] button' }, 1500)
  await a.click({ t: 'Connect', sel: 'main button' }, 1500)
  await a.type({ css: '#crm-account-url' }, KEY[p].url, 300)
  await a.type({ css: '#crm-access-token' }, 'ac7f19e2b04d58c3a1', 600)
  await page.evaluate(() => {
    for (const e of document.querySelectorAll('[data-slot=dialog-overlay]')) Object.assign(e.style, { background: 'rgb(244, 244, 247)', backdropFilter: 'none' })
  })
  await snapShot(a, page, a.out(`${p}-key`), {
    bound: DLG, boundPad: { t: 16, r: 16, b: 16, l: 16 }, fillX: true, fillY: true, pad: 0,
    marks: [
      { n: 3, spec: [{ t: KEY[p].field, sel: '[role=dialog] label' }, { t: KEY[p].hint, has: true, sel: '[role=dialog] p' }] },
      { n: 4, spec: { t: 'Connect with key', sel: '[role=dialog] button' } },
    ],
  })
}

const shots = (views) => Object.keys(NAME).flatMap((p) => views.map((view) => ({
  name: view === 'contacts' && p === 'clio' ? 'clio-contacts-tab' : `${p}-${view}`,
  async run(a, page) { await tabShot(a, page, p, view) },
})))

export const sessions = [
  { opts: { width: 1100, height: 1300 }, shots: [
    ...shots(['connection', 'map-users']),
    ...Object.keys(KEY).map((p) => ({ name: `${p}-key`, async run(a, page) { await keyShot(a, page, p) } })),
  ] },
  { opts: { width: 1220, height: 1500 }, shots: [
    ...shots(['contacts', 'activity']),
    { name: 'highlevel-confirm', async run(a, page) {
      await a.nav('/integrations/highlevel?install=mock-install', 2500)
      await page.evaluate(() => {
        for (const e of document.querySelectorAll('[data-slot=dialog-overlay]')) Object.assign(e.style, { background: 'rgb(244, 244, 247)', backdropFilter: 'none' })
      })
      await snapShot(a, page, a.out('highlevel-confirm'), {
        bound: DLG, boundPad: { t: 16, r: 16, b: 16, l: 16 }, fillX: true, fillY: true, pad: 0,
      })
    } },
  ] },
]
