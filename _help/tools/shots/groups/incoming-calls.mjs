import { snapShot } from './_snap.mjs'

const PANEL = { t: 'Close step', minW: 300, minH: 400 }
const H2 = (t) => ({ t, sel: 'h2', within: PANEL })
const DLG = { css: '[role=dialog]' }

const waitText = (page, t) =>
  page.waitForFunction((s) => document.body.innerText.includes(s), { timeout: 20000 }, t)

async function openTemplate(a, page, name) {
  await a.nav('/workflows/new', 1000)
  await waitText(page, name)
  await a.click({ t: name, starts: true }, 600)
  await a.click('Use template', 2200)
}

async function openStep(a, page, title) {
  await page.evaluate((t) => {
    const leaves = [...document.querySelectorAll('main *, body *')].filter(
      (e) => e.children.length === 0 && e.innerText && e.innerText.trim() === t,
    )
    leaves[leaves.length - 1].click()
  }, title)
  await a.sleep(1200)
}

async function openSettings(a, page, section, heading) {
  await a.nav('/settings?section=' + section, 1000)
  await waitText(page, heading)
  await a.sleep(800)
}

async function openNumberTab(a, page, tab) {
  await a.nav('/numbers/12', 1000)
  await waitText(page, 'Recording & transcripts')
  await a.sleep(600)
  await a.click({ t: tab, sel: '[role=tab],button' }, 1200)
}

export const sessions = [{ opts: { height: 1300 }, shots: [
  { name: 'set-business-hours-for-incoming-calls-time-rule', async run(a, page) {
    await openTemplate(a, page, 'Business hours + voicemail')
    await openStep(a, page, 'Time rule')
    await snapShot(a, page, a.out('set-business-hours-for-incoming-calls-time-rule'), {
      bound: PANEL, fillX: true, parts: [H2('Time rule'), { card: 'At any other time', within: PANEL }],
      marks: [
        { n: 3, spec: { label: 'Time zone', within: PANEL } },
        { n: 4, spec: [{ t: 'Monday' }, { t: 'Sunday' }, { t: 'Branch 1 slot 1 from' }, { t: 'Branch 1 slot 1 to' }, { t: 'Add time slot' }] },
        { n: 5, spec: { t: 'Add new branch' } },
      ],
    })
  } },
  { name: 'route-calls-on-holidays-date-rule', async run(a, page) {
    await a.click({ t: 'Close step' }, 800)
    await a.click({ t: 'Add a step after Incoming call' }, 1000)
    await a.click({ t: 'Date rule', sel: 'button,[role=menuitem],[role=option],div,span' }, 1500)
    await a.click({ label: 'Special date', ctrl: true, within: PANEL }, 800)
    await a.click({ t: 'Christmas Day', starts: true, sel: '[role=option]' }, 4500)
    await snapShot(a, page, a.out('route-calls-on-holidays-date-rule'), {
      bound: PANEL, fillX: true, parts: [H2('Date rule'), { t: 'New special date' }],
      marks: [
        { n: 2, spec: { label: 'Special date', ctrl: true, within: PANEL } },
        { n: 3, spec: { t: 'New special date' } },
      ],
    })
  } },
  { name: 'route-calls-on-holidays-special-date', async run(a, page) {
    await a.click({ t: 'Edit Christmas Day' }, 1200)
    await page.evaluate(() => document.activeElement?.blur())
    await a.sleep(300)
    await a.shot(a.out('route-calls-on-holidays-special-date'), {
      crop: DLG, pad: 6, scrollTo: false,
      marks: [
        { n: 1, spec: { label: 'Name', within: DLG } },
        { n: 2, spec: { label: 'Time zone', within: DLG } },
        { n: 3, spec: [{ t: 'Range 1 first day' }, { t: 'Range 1 last day' }] },
        { n: 4, spec: { t: 'Add dates' } },
        { n: 5, spec: { t: 'Save date' } },
      ],
    })
    await a.click({ t: 'Cancel', within: DLG }, 800)
  } },
]}, { opts: { height: 1600 }, shots: [
  { name: 'set-up-a-phone-menu-keys', async run(a, page) {
    await openTemplate(a, page, 'Single-level IVR menu')
    await openStep(a, page, 'IVR menu')
    await snapShot(a, page, a.out('set-up-a-phone-menu-keys'), {
      bound: PANEL, fillX: true, parts: [H2('IVR menu'), { t: 'English (US)', sel: 'button,[role=combobox]', within: PANEL }],
      stopAt: { spec: { label: 'If the caller presses a wrong key', within: PANEL, starts: true, self: true } },
      marks: [
        { n: 2, spec: [{ t: 'Key', nth: 0, sel: 'button' }, { t: 'Remove key 2' }], at: 'topr' },
        { n: 3, spec: { t: 'Add key' } },
        { n: 4, spec: [{ label: 'Repeat the menu', self: true }, { css: '[role=switch]', within: PANEL }], gap: 3 },
        { n: 5, gap: 3, spec: [{ label: 'Menu message (optional)', within: PANEL, starts: true, self: true }, { t: 'English (US)', sel: 'button,[role=combobox]', within: PANEL, nth: 0 }] },
      ],
    })
  } },
  { name: 'set-up-a-phone-menu-no-key', async run(a, page) {
    await snapShot(a, page, a.out('set-up-a-phone-menu-no-key'), {
      bound: PANEL, fillX: true, parts: [{ label: 'If the caller presses a wrong key', within: PANEL, starts: true }, { label: 'Wait for a key', within: PANEL }],
      startAt: { spec: { label: 'If the caller presses a wrong key', within: PANEL, starts: true, self: true } },
      marks: [
        { n: 1, spec: { label: 'If the caller presses a wrong key', within: PANEL, starts: true }, at: 'topr' },
        { n: 2, spec: { label: 'If the caller presses nothing', within: PANEL, starts: true }, at: 'topr' },
        { n: 3, spec: { label: 'Wait for a key', within: PANEL } },
      ],
    })
  } },
]}, { opts: { height: 1300 }, shots: [
  { name: 'forward-calls-to-another-number-forward', async run(a, page) {
    await openTemplate(a, page, 'Business hours + forward')
    await openStep(a, page, 'Forward call')
    await a.type({ css: 'input', within: PANEL, nth: 1 }, '2125550147')
    await page.evaluate(() => document.activeElement?.blur())
    await a.sleep(600)
    await snapShot(a, page, a.out('forward-calls-to-another-number-forward'), {
      bound: PANEL, fillX: true, parts: [H2('Forward call'), { label: 'Ring for', within: PANEL }],
      marks: [
        { n: 2, spec: { label: 'Forward to', within: PANEL } },
        { n: 3, spec: { label: 'Ring for', within: PANEL } },
      ],
    })
  } },
  { name: 'voicemail-greetings-and-mailboxes-step', async run(a, page) {
    await a.click({ t: 'Close step' }, 800)
    await openStep(a, page, 'Voicemail')
    await snapShot(a, page, a.out('voicemail-greetings-and-mailboxes-step'), {
      bound: PANEL, fillX: true, parts: [H2('Voicemail'), { label: 'Mailbox', within: PANEL }],
      marks: [
        { n: 2, spec: [{ label: 'The mailbox owner’s greeting', within: PANEL, starts: true }, { label: 'A message for this step', within: PANEL, starts: true }], at: 'topr' },
        { n: 3, spec: { label: 'Mailbox', within: PANEL } },
      ],
    })
  } },
]}, { opts: { height: 1300 }, shots: [
  { name: 'voicemail-greetings-and-mailboxes-my-greeting', async run(a, page) {
    await openSettings(a, page, 'voicemail-greeting', '4 greetings in this workspace')
    await a.click({ t: 'More actions for Holiday hours' }, 800)
    await snapShot(a, page, a.out('voicemail-greetings-and-mailboxes-my-greeting'), {
      bound: DLG, parts: [{ t: 'Voicemail greeting', sel: 'h2' }, { t: 'Add greeting' }, { t: 'Main greeting', has: true, sel: 'tr' }, { css: '[role=menu]' }],
      marks: [
        { n: 1, spec: { t: 'Add greeting' } },
        { n: 2, spec: { t: 'Use this greeting', sel: '[role=menuitem]', textRect: true } },
        { n: 3, spec: { t: 'Main greeting', has: true, sel: 'td', textRect: true } },
      ],
    })
    await a.key('Escape', 400)
  } },
  { name: 'voicemail-greetings-and-mailboxes-number-greeting', async run(a, page) {
    await openNumberTab(a, page, 'Greetings')
    await a.click({ t: 'Custom text', sel: 'button' }, 800)
    await a.type({ css: 'main textarea' }, 'You have reached Summit Solar. Leave your name and number and we will call you back.')
    await page.evaluate(() => document.activeElement?.blur())
    await a.sleep(400)
    await snapShot(a, page, a.out('voicemail-greetings-and-mailboxes-number-greeting'), {
      bound: { css: 'main' }, parts: [{ t: 'Back to phone numbers' }, { t: 'Save changes', sel: 'button' }, { card: 'Voicemail greeting' }],
      marks: [
        { n: 1, spec: { t: 'Greetings', sel: '[role=tab],button' } },
        { n: 2, spec: { t: 'Custom text', sel: 'button', up: 1 }, gap: 1 },
        { n: 3, spec: { css: 'main textarea' }, gap: 1 },
        { n: 4, spec: { t: 'Save changes', sel: 'button' } },
      ],
    })
  } },
  { name: 'pause-incoming-calls-on-a-number-call-routing', async run(a, page) {
    await openNumberTab(a, page, 'Call routing')
    await a.shot(a.out('pause-incoming-calls-on-a-number-call-routing'), {
      crop: { t: 'Call routing', sel: 'h2' }, extra: [{ label: 'Pause incoming calls' }, { t: 'Nobody rings while this is on', starts: true, has: true, sel: 'p,div,span' }], scrollTo: false,
      marks: [
        { n: 2, spec: { t: 'Open workflow' } },
        { n: 3, spec: { t: 'Change workflow' } },
      ],
    })
  } },
  { name: 'pause-incoming-calls-on-a-number-paused', async run(a, page) {
    await a.click({ css: 'main [role=switch]' }, 1500)
    await snapShot(a, page, a.out('pause-incoming-calls-on-a-number-paused'), {
      bound: { t: 'Pause incoming calls', sel: 'label', closest: 'section' }, boundPad: { t: 12, r: 12, b: 12, l: 12 }, fillX: true, fillY: true, pad: 0,
      marks: [
        { n: 1, spec: { css: 'main [role=switch]' } },
      ],
    })
  } },
  { name: 'why-a-call-didnt-ring-you-availability', async run(a, page) {
    await a.nav('/dashboard', 1000)
    await waitText(page, 'Summit Solar')
    await a.sleep(800)
    await a.click({ t: 'Your availability: Available' }, 1000)
    await snapShot(a, page, a.out('why-a-call-didnt-ring-you-availability'), {
      bound: [{ css: '[role=menu]' }, { t: 'Your availability: Available' }], boundPad: { t: 16, r: 40, b: 8, l: 12 }, keep: [{ css: '[role=menu]' }, { t: 'Your availability: Available' }], keepPad: 0, blankColor: 'rgb(244, 244, 247)', fillX: true, fillY: true, pad: 0,
      marks: [
        { n: 1, spec: { t: 'Your availability: Available', textRect: true }, at: 'right', gap: 4 },
        { n: 2, spec: { t: 'Available', sel: '[role=menuitem],[role=menuitemradio]', textRect: true }, gap: 4 },
        { n: 3, spec: { t: 'Set working hours', sel: '[role=menuitem]', textRect: true }, gap: 4 },
      ],
    })
    await a.key('Escape', 400)
  } },
  { name: 'why-a-call-didnt-ring-you-working-hours', async run(a, page) {
    await openSettings(a, page, 'user-settings', 'Working hours')
    await a.click({ css: '[aria-label="Friday ends at"]' }, 700)
    await a.click({ t: '17:00', sel: '[role=option]' }, 700)
    await page.evaluate(() => {
      document.activeElement?.blur()
      const h = window.__find({ t: 'Working hours', sel: 'h3' })
      h.scrollIntoView({ block: 'start' })
      h.closest('.overflow-y-auto').scrollTop -= 16
    })
    await a.sleep(500)
    await snapShot(a, page, a.out('why-a-call-didnt-ring-you-working-hours'), {
      bound: DLG, parts: [{ t: 'Working hours', sel: 'h3' }, { t: 'Save working hours' }], stopAt: { spec: { t: 'Calling preferences', sel: 'h3' } },
      marks: [
        { n: 2, spec: [{ label: 'Always open' }, { label: 'Custom' }] },
        { n: 3, spec: [{ t: 'Monday', sel: 'button' }, { t: 'Sunday', sel: 'button' }] },
        { n: 4, spec: { t: 'Save working hours' } },
      ],
    })
  } },
  { name: 'why-a-call-didnt-ring-you-busy', async run(a, page) {
    await page.evaluate(() => {
      const h = window.__find({ t: 'Calling preferences', sel: 'h3' })
      h.scrollIntoView({ block: 'start' })
      h.closest('.overflow-y-auto').scrollTop -= 16
    })
    await a.sleep(500)
    await snapShot(a, page, a.out('why-a-call-didnt-ring-you-busy'), {
      bound: DLG, parts: [{ t: 'Calling preferences', sel: 'h3', closest: 'section' }],
      marks: [
        { n: 1, spec: { t: 'Allow incoming calls while busy', sel: 'button' } },
        { n: 2, spec: { t: 'Ring me during a live call', sel: 'button' } },
        { n: 3, spec: { t: 'Disabled', sel: 'button' } },
      ],
    })
  } },
  { name: 'missed-calls-and-voicemail-alerts-bell', async run(a, page) {
    await a.nav('/dashboard', 1000)
    await waitText(page, 'Summit Solar')
    await a.sleep(800)
    await a.click({ t: 'Notifications, 6 unread', starts: true }, 1200)
    await snapShot(a, page, a.out('missed-calls-and-voicemail-alerts-bell'), {
      bound: [DLG, { t: 'Notifications, 6 unread', starts: true, closest: 'button' }], boundPad: { l: 16, t: 16 }, keep: [DLG, { t: 'Notifications, 6 unread', starts: true, closest: 'button' }], keepPad: 0, blankColor: 'rgb(244, 244, 247)', fillX: true, fillY: true, pad: 0,
      marks: [
        { n: 1, spec: { t: 'Notifications, 6 unread', starts: true, textRect: true }, gap: 2, at: 'br' },
        { n: 2, spec: { t: 'Missed call from Christopher Hayes', starts: true, has: true, sel: 'button,a,li', textRect: true } },
        { n: 3, spec: { t: 'Unread', starts: true, sel: 'button,[role=tab]' } },
        { n: 4, spec: { t: 'Mark all as read' } },
      ],
    })
    await a.key('Escape', 400)
  } },
  { name: 'missed-calls-and-voicemail-alerts-settings', async run(a, page) {
    await openSettings(a, page, 'notifications', 'Browser pop-ups')
    await snapShot(a, page, a.out('missed-calls-and-voicemail-alerts-settings'), {
      bound: DLG, parts: [{ t: 'Notifications', sel: 'h2' }, { t: 'Browser pop-ups', sel: 'button', closest: '.group\\/card' }],
      marks: [
        { n: 1, spec: { t: 'Browser pop-ups', sel: 'button' } },
        { n: 2, spec: { t: 'Daily e-mail', sel: 'button' } },
      ],
    })
  } },
]}]
