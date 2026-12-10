// The Dashboard, analytics and Live collection: the Dashboard's tabs, Live, the wallboard, goals and the digest.
const DLG = { css: '[role=dialog]' }

// A fixed, invisible box: left from `l`, top from `t`, right from `r`, bottom from `b`. Crop it with BOX.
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

const waitText = (page, text) =>
  page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 20000 }, text)

async function tab(a, page, name, text) {
  await a.nav('/dashboard', 2500)
  await waitText(page, 'Calls placed')
  await a.click({ t: name, sel: '[role=tab]' }, 2500)
  if (text) await waitText(page, text)
  await page.evaluate(() => window.scrollTo(0, 0))
  await a.sleep(400)
}

// A dashboard tile: the label, lifted to its card.
const TILE = (label) => ({ card: label })

const DASHBOARD = [
  { name: 'read-the-dashboard-filters', async run(a, page) {
    await tab(a, page, 'Overview')
    await box(page, { l: { t: 'Dashboard', sel: 'h1' }, t: { t: 'Dashboard', sel: 'h1' }, r: { t: 'New campaign', sel: 'button,a' }, b: TILE('Calls placed') })
    await a.shot(a.out('read-the-dashboard-filters'), {
      crop: BOX, scrollTo: false,
      marks: [
        { n: 1, spec: { css: '[role=tablist]' } },
        { n: 2, spec: { t: 'Last 7 days', sel: 'button' } },
        { n: 3, spec: [{ t: 'Users', sel: 'button' }, { t: 'Numbers', sel: 'button' }] },
      ],
    })
  } },
  // After the run, trimmed to the popover's right and bottom edges: the top left 1452x1058 px.
  { name: 'read-the-dashboard-dates', async run(a) {
    await a.click({ t: 'Last 7 days', sel: 'button' }, 1200)
    await a.click({ t: 'Custom range', sel: 'button,[role=option],[role=menuitem],li' }, 900)
    await a.shot(a.out('read-the-dashboard-dates'), {
      crop: { t: 'Last 7 days', sel: 'button' }, extra: [{ t: 'Apply', sel: 'button' }, { css: '[role=tablist]' }, { css: '[data-radix-popper-content-wrapper]' }],
      scrollTo: false, pad: 0, padB: 12,
      marks: [
        { n: 1, spec: { t: 'Last 7 days', sel: 'button', nth: 0 } },
        { n: 2, spec: { t: 'Custom range', sel: 'button,[role=option],[role=menuitem],li' } },
        { n: 3, spec: { t: 'Apply', sel: 'button' } },
      ],
    })
    await a.key('Escape', 600)
  } },
  { name: 'dashboard-overview-tiles', async run(a, page) {
    await tab(a, page, 'Overview')
    await page.evaluate(() => document.activeElement?.blur())
    await box(page, { l: TILE('Calls placed'), t: { t: 'Last 7 days', sel: 'button' }, r: TILE('Voicemails'), b: { t: 'See calls', starts: true, sel: 'a,button' } })
    await a.shot(a.out('dashboard-overview-tiles'), {
      crop: BOX, scrollTo: false, padB: 26,
      marks: [
        { n: 1, spec: TILE('Answer rate') },
        { n: 2, spec: { t: 'See calls', starts: true, sel: 'a,button', nth: 0 } },
      ],
    })
  } },
  { name: 'dashboard-overview-analytics', async run(a, page) {
    await tab(a, page, 'Analytics', 'Calls over time')
    await box(page, { l: { css: '[role=tablist]' }, t: { css: '[role=tablist]' }, r: TILE('Talk time'), b: { card: 'Calls over time' } })
    await a.shot(a.out('dashboard-overview-analytics'), {
      crop: BOX, scrollTo: false,
      marks: [{ n: 1, spec: { t: 'Analytics', sel: '[role=tab]' } }],
    })
  } },
  { name: 'outbound-call-analytics-funnel', async run(a, page) {
    await tab(a, page, 'Outbound', 'From dial to outcome')
    const CARD = { card: 'From dial to outcome' }
    await a.scrollTo(CARD, 'center', 600)
    await a.shot(a.out('outbound-call-analytics-funnel'), {
      crop: CARD, scrollTo: false, pad: 10,
      marks: [
        { n: 1, spec: [{ t: 'All', sel: 'button,[role=tab],[role=radio]', within: CARD }, { t: 'Parallel', sel: 'button,[role=tab],[role=radio]', within: CARD }] },
        { n: 2, spec: { t: 'Where the dials ended', starts: true, sel: 'p,span,div,h3,h4', within: CARD } },
      ],
    })
  } },
  { name: 'inbound-call-analytics-missed', async run(a, page) {
    await tab(a, page, 'Inbound', 'Missed calls by reason')
    const MISSED = { card: 'Missed calls by reason' }
    await box(page, { l: TILE('Service level'), t: { t: 'Last 7 days', sel: 'button' }, r: TILE('Avg answer time'), b: MISSED })
    await a.shot(a.out('inbound-call-analytics-missed'), {
      crop: BOX, scrollTo: false,
      marks: [
        { n: 1, spec: TILE('Service level') },
        { n: 2, spec: { t: 'Missed calls by reason', sel: 'h2,h3,h4,p,span,div' } },
      ],
    })
  } },
  { name: 'sms-stats-messaging-tab', async run(a, page) {
    await tab(a, page, 'Messaging', 'Texts over time')
    await box(page, { l: { css: '[role=tablist]' }, t: { css: '[role=tablist]' }, r: TILE('Opted out'), b: TILE('Opted out') })
    await a.shot(a.out('sms-stats-messaging-tab'), {
      crop: BOX, scrollTo: false,
      marks: [{ n: 1, spec: { t: 'Messaging', sel: '[role=tab]' } }],
    })
  } },
]

// Wide enough that the card shows each number in full.
const NUMBER_HEALTH = [
  { name: 'number-health-card', async run(a, page) {
    await tab(a, page, 'Outbound', 'Number health')
    const CARD = { card: 'Number health' }
    await a.scrollTo(CARD, 'center', 600)
    await a.shot(a.out('number-health-card'), {
      crop: CARD, scrollTo: false, pad: 10, leftOf: CARD,
      marks: [{ n: 1, spec: { t: 'May be labelled spam', sel: 'span,p,div' } }],
    })
  } },
]

// The leaderboard scrolls sideways inside its card; at 1350 px the card ends exactly after Avg handle.
const LEADERBOARD = [
  { name: 'team-leaderboard-export', async run(a, page) {
    await tab(a, page, 'Team', 'Leaderboard')
    await box(page, { l: TILE('Users dialing'), t: TILE('Users dialing'), r: TILE('On goal today'), b: { css: 'tbody tr:last-child' } })
    await a.shot(a.out('team-leaderboard-export'), {
      crop: BOX, scrollTo: false,
      marks: [
        { n: 1, spec: { t: 'Today’s goal', starts: true, sel: 'th' } },
        { n: 2, spec: { t: 'Export CSV', sel: 'button' } },
      ],
    })
  } },
]

const MEMBER = [
  { name: 'my-day-goals', async run(a, page) {
    await page.evaluate(() => localStorage.setItem('pd.mockRole', 'member'))
    await a.load('/dashboard', 3000)
    await waitText(page, 'Your best hour')
    const CARD = { card: 'My day' }
    await a.shot(a.out('my-day-goals'), {
      crop: CARD, scrollTo: false, pad: 10,
      marks: [
        { n: 1, spec: [{ t: 'Dials', sel: 'span', within: CARD, up: 2 }, { t: 'Positive outcomes', sel: 'span', within: CARD, up: 2 }] },
        { n: 2, spec: { t: 'missed calls to call back', has: true, sel: 'span', within: CARD, up: 1 } },
      ],
    })
  } },
]

const LIVE = [
  { name: 'live-and-wallboard-floor', async run(a, page) {
    await a.nav('/live', 3000)
    await waitText(page, 'Dials answered')
    await a.sleep(1500)
    const W = { css: 'main a[target=_blank]' }
    const specs = { l: { css: 'main h1' }, t: { css: 'main h1' }, r: W, b: { card: 'Today' } }
    await box(page, specs)
    await a.shot(a.out('live-and-wallboard-floor'), {
      crop: BOX, scrollTo: false,
      marks: [
        { n: 1, spec: { t: 'live calls', has: true, sel: 'div', minW: 900 } },
        { n: 2, spec: { t: 'Emily Carter', sel: 'p,span,div', within: { css: 'main' }, minH: 140 } },
        { n: 3, spec: { card: 'Waiting' } },
        { n: 4, spec: W, gap: 2 },
      ],
    })
  } },
  { name: 'set-daily-goals-settings', async run(a, page) {
    await a.nav('/settings?section=analytics', 3000)
    await waitText(page, 'Goals per user')
    await a.sleep(800)
    await box(page, {
      l: { t: 'Analytics', sel: 'h1,h2,h3', within: DLG }, t: { t: 'Analytics', sel: 'h1,h2,h3', within: DLG },
      r: { t: 'Save', sel: 'button', within: DLG }, b: { t: 'Save', sel: 'button', within: DLG },
    })
    await a.shot(a.out('set-daily-goals-settings'), {
      crop: BOX, scrollTo: false, extra: [{ t: 'Service level', sel: 'h2,h3,h4,p,span,div', minH: 120, within: DLG }],
      marks: [
        { n: 1, spec: [{ label: 'Answer within', within: DLG }, { label: 'Target', within: DLG }] },
        { n: 2, spec: [{ label: 'Dials', within: DLG }, { label: 'Positive outcomes', within: DLG }] },
        { n: 3, spec: { t: 'Save', sel: 'button', within: DLG } },
      ],
    })
  } },
  { name: 'set-daily-goals-user', async run(a, page) {
    await a.scrollTo({ t: 'Goals per user', sel: 'h2,h3,h4,p,span,div', within: DLG }, 'start', 600)
    await a.click({ t: 'Add user goal', sel: 'button' }, 1500)
    const D = { css: '[role=dialog]', nth: 1 }
    await a.shot(a.out('set-daily-goals-user'), {
      crop: D, scrollTo: false, pad: 8,
      marks: [
        { n: 1, spec: { label: 'User', within: D } },
        { n: 2, spec: [{ label: 'Dials', starts: true, within: D }, { label: 'Positive outcomes', starts: true, within: D }] },
        { n: 3, spec: { t: 'Save goals', sel: 'button', within: D } },
      ],
    })
    await a.key('Escape', 800)
  } },
  { name: 'weekly-digest-email-setting', async run(a, page) {
    await a.nav('/settings?section=notifications', 3000)
    await waitText(page, 'Weekly digest e-mail')
    await a.sleep(600)
    await box(page, {
      l: { t: 'Notifications', sel: 'h1,h2,h3', within: DLG }, t: { t: 'Notifications', sel: 'h1,h2,h3', within: DLG },
      r: { t: 'Weekly digest e-mail', sel: 'p,span,div,label', minW: 700 }, b: { t: 'Weekly digest e-mail', sel: 'p,span,div,label', minH: 50 },
    })
    await a.shot(a.out('weekly-digest-email-setting'), {
      crop: BOX, scrollTo: false, padB: 22,
      marks: [{ n: 1, spec: { t: 'Weekly digest e-mail', sel: 'p,span,div,label', minH: 50 } }],
    })
  } },
]

const WALL = [
  { name: 'live-and-wallboard-tv', async run(a, page) {
    await a.load('/live/wallboard', 4000)
    await waitText(page, 'Race to today')
    await a.sleep(1500)
    await a.shot(a.out('live-and-wallboard-tv'), { crop: { css: 'body' }, pad: 0, scrollTo: false, maxCss: 800 })
  } },
]

export const sessions = [
  { opts: { width: 1280, height: 1000 }, shots: DASHBOARD },
  { opts: { width: 1600, height: 1000 }, shots: NUMBER_HEALTH },
  { opts: { width: 1350, height: 1000 }, shots: LEADERBOARD },
  { opts: { width: 1280, height: 1100 }, shots: LIVE },
  { opts: { width: 1100, height: 1000 }, shots: MEMBER },
  { opts: { width: 1600, height: 1000 }, shots: WALL },
]
