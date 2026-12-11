// App screenshots for blog posts, written to blog/img at 1600 px wide. Run: node run.mjs blog
// Each workflow is built in the mock app through its own services, published on one number, then opened
// in the editor with one step selected.
import { execFileSync } from 'node:child_process'
import { renameSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const BLOG_IMG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../blog/img')
const ZONE = 'America/New_York'

const tts = (text) => ({ type: 'tts', text, voice: 'woman', language: 'en-US' })
const ringTwo = (next) => ({ type: 'ring', config: { ringTo: 'users', targets: [{ kind: 'user', id: 1 }, { kind: 'user', id: 2 }], strategy: 'all', ringSec: 25 }, next })
const voicemail = (next) => ({ type: 'voicemail', config: {}, next })
// A time rule's first branch is the app's default (Mon to Fri, 9 to 5); `hours` stands for its key.
const timeRule = (next) => ({ type: 'time_rule', config: {}, next })
const sms = (smsBody) => ({ type: 'send_sms', config: { smsBody } })

// Scales a shot to 1600 px wide; one still over 400 KB goes down to a 256-colour palette, which UI text survives.
function finish(file) {
  execFileSync('sips', ['--resampleWidth', '1600', file], { stdio: 'ignore' })
  if (statSync(file).size < 400 * 1024) return
  const small = file.replace(/\.png$/, '.pal.png')
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', file, '-vf',
    'split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=none', small])
  renameSync(small, file)
}

async function blogShot(page, name) {
  await page.mouse.move(page.viewport().width - 4, page.viewport().height - 4)
  await new Promise((r) => setTimeout(r, 400))
  const file = `${BLOG_IMG}/${name}.png`
  await page.screenshot({ path: file })
  finish(file)
}

// Creates the workflow, saves its steps, publishes it and puts it on the number; returns its id.
async function buildFlow(a, page, name, nodes, numberId, specialDate) {
  await a.nav('/workflows', 1500)
  const id = await page.evaluate(async (name, nodes, numberId, specialDate, zone) => {
    const url = (file) =>
      performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(`/features/workflows/${file}.ts`)) ||
      `/src/features/workflows/${file}.ts`
    const { workflowsService } = await import(url('services/workflowsService'))
    const { defaultConfig } = await import(url('utils/defaults'))
    const { WORKFLOW_GRAPH_SCHEMA } = await import(url('types'))
    let dateId = null
    if (specialDate) {
      const { specialDatesService } = await import(url('services/specialDatesService'))
      dateId = (await specialDatesService.create(specialDate)).id
    }
    for (const node of Object.values(nodes)) {
      node.config = { ...defaultConfig(node.type, zone), ...node.config }
      if (node.type === 'date_rule') node.config.specialDateId = dateId
      if (node.type === 'time_rule' && node.next?.hours) {
        const { hours, ...rest } = node.next
        node.next = { [node.config.branches[0].key]: hours, ...rest }
      }
    }
    const flowGraph = { schema: WORKFLOW_GRAPH_SCHEMA, trigger: 'incoming_call', start: 'n1', nodes }
    const made = await workflowsService.create({ name, template: 'blank', timezone: 'America/New_York' })
    const saved = await workflowsService.save(made.id, { name, graph: flowGraph, expectedUpdatedAt: made.updatedAt })
    const live = await workflowsService.publish(made.id, { expectedUpdatedAt: saved.updatedAt })
    await workflowsService.bindNumbers(made.id, { numberIds: [numberId], expectedNumberIds: live.numbers?.map((n) => n.id) ?? [] })
    return made.id
  }, name, nodes, numberId, specialDate || null, ZONE)
  await a.nav(`/workflows/${id}`, 2500)
  await page.waitForFunction(() => document.body.innerText.includes('Published'), { timeout: 20000 })
  await a.click({ t: 'Fit workflow to screen' }, 1200)
  return id
}

// Clicks the last step card whose title is exactly `title` until its panel opens (the card's title and
// the panel's heading both show it); a click while another step is open may only close that one.
async function openStep(a, page, title) {
  const count = () => page.evaluate((t) => [...document.querySelectorAll('body *')].filter(
    (e) => e.children.length === 0 && e.innerText && e.innerText.trim() === t).length, title)
  for (let i = 0; i < 3 && (await count()) < 2; i++) {
    await page.evaluate((t) => {
      const leaves = [...document.querySelectorAll('body *')].filter(
        (e) => e.children.length === 0 && e.innerText && e.innerText.trim() === t,
      )
      leaves[leaves.length - 1].click()
    }, title)
    await a.sleep(1200)
  }
  if ((await count()) < 2) throw new Error(`the ${title} step never opened`)
  await a.click({ t: 'Fit workflow to screen' }, 1200)
}

const WIDE = { width: 1280, height: 810 }

export const sessions = [
  { opts: WIDE, shots: [{ name: 'what-is-missed-call-text-back-workflow', async run(a, page) {
    await buildFlow(a, page, 'Missed call text back', {
      n1: ringTwo({ unanswered: 'n2' }),
      n2: voicemail({ next: 'n3' }),
      n3: sms('Hi {{first_name|there}}, sorry we missed your call. This is Summit Solar. We will call you back within the hour, or reply here with what you need. Reply STOP to opt out.'),
    }, 12)
    await openStep(a, page, 'Send SMS')
    await blogShot(page, 'what-is-missed-call-text-back-workflow')
  } }] },
  { opts: WIDE, shots: [{ name: 'google-review-text-after-calls-workflow', async run(a, page) {
    await buildFlow(a, page, 'Review request after calls', {
      n1: ringTwo({ answered: 'n2', unanswered: 'n4' }),
      n2: { type: 'schedule_rule', config: { delay: { amount: 2, unit: 'hours' } }, next: { next: 'n3' } },
      n3: sms('Hi {{first_name|there}}, thanks for calling Summit Solar today. If we helped, would you leave us a quick review? https://g.page/r/summit-solar-example/review Reply STOP to opt out.'),
      n4: voicemail(),
    }, 12)
    await openStep(a, page, 'Send SMS')
    await blogShot(page, 'google-review-text-after-calls-workflow')
  } }] },
  { opts: WIDE, shots: [
    { name: 'holiday-voicemail-greeting-date-rule', async run(a, page) {
      await buildFlow(a, page, 'Holiday hours', {
        n1: { type: 'date_rule', config: {}, next: { special: 'n2', other: 'n4' } },
        n2: { type: 'audio', config: { message: tts('Thanks for calling Summit Solar. We are closed for the holidays and back on Monday, January 4 at 9 a.m. Leave your name, number and what you need, and we will call you back that morning.') }, next: { next: 'n3' } },
        n3: voicemail(),
        n4: timeRule({ hours: 'n5', other: 'n7' }),
        n5: ringTwo({ unanswered: 'n6' }),
        n6: voicemail(),
        n7: voicemail(),
      }, 14, { name: 'Christmas and New Year', timezone: ZONE, ranges: [{ startDate: '2026-12-24', endDate: '2027-01-03', allDay: true, start: '', end: '' }] })
      await openStep(a, page, 'Date rule')
      await blogShot(page, 'holiday-voicemail-greeting-date-rule')
    } },
    { name: 'holiday-voicemail-greeting-message', async run(a, page) {
      await openStep(a, page, 'Audio message')
      await blogShot(page, 'holiday-voicemail-greeting-message')
    } },
  ] },
  { opts: WIDE, shots: [{ name: 'after-hours-answering-workflow', async run(a, page) {
    await buildFlow(a, page, 'After hours', {
      n1: timeRule({ hours: 'n2', other: 'n4' }),
      n2: ringTwo({ unanswered: 'n3' }),
      n3: voicemail(),
      n4: { type: 'ivr_menu', config: {
        message: tts('Thanks for calling Oakridge Realty. We are closed right now. For a burst pipe, a leak or no heat, press 1 to reach the person on call. For anything else, press 2 to leave a message and we will call you back in the morning.'),
        options: [{ key: 'o1', digit: '1', label: 'Emergency' }, { key: 'o2', digit: '2', label: 'Leave a message' }],
      }, next: { o1: 'n5', o2: 'n7', no_valid_key: 'n8' } },
      n5: { type: 'forward', config: { number: '+12125550147', ringSec: 30 }, next: { unanswered: 'n6' } },
      n6: voicemail(),
      n7: voicemail(),
      n8: voicemail(),
    }, 15)
    await openStep(a, page, 'IVR menu')
    await blogShot(page, 'after-hours-answering-workflow')
  } }] },
  { opts: WIDE, shots: [{ name: 'ai-voice-agent-workflow', async run(a, page) {
    await buildFlow(a, page, 'After hours', {
      n1: timeRule({ hours: 'n2', other: 'n4' }),
      n2: ringTwo({ unanswered: 'n3' }),
      n3: voicemail(),
      n4: { type: 'ai_agent', config: { aiAgentId: 1 } },
    }, 15)
    await openStep(a, page, 'AI agent')
    await blogShot(page, 'ai-voice-agent-workflow')
  } }] },
  { opts: { width: 1100, height: 1000 }, shots: [{ name: 'justcall-alternatives-parallel', async run(a, page) {
    await a.nav('/campaigns/3004', 1800)
    await a.dialClick('Start Campaign', 600)
    await page.waitForFunction(() => /RINGING[\s\S]*RINGING[\s\S]*RINGING/.test(document.body.innerText), { timeout: 25000 })
    await a.sleep(300)
    await a.shot(`${BLOG_IMG}/justcall-alternatives-parallel.png`, {
      crop: { t: 'End session', sel: 'button', minW: 700 }, extra: [{ t: 'leads remaining', has: true, sel: 'p,div,span' }],
      scrollTo: false, padT: 10, padB: 2, maxCss: 840,
    })
  } }] },
  { opts: { width: 1440, height: 1150 }, shots: [{ name: 'openphone-alternatives-inbox', async run(a, page) {
    await a.load('/messages', 2500)
    await page.waitForFunction(() => document.body.innerText.includes('Jessica Reed'), { timeout: 20000 })
    await a.click({ t: 'Jessica Reed' }, 1500)
    await page.mouse.move(page.viewport().width - 4, page.viewport().height - 4)
    await a.sleep(400)
    const box = await page.evaluate(() => {
      const r = document.querySelector('main').getBoundingClientRect()
      return { x: r.left, y: r.top, width: r.width, height: Math.min(r.height, innerHeight - r.top) }
    })
    const file = `${BLOG_IMG}/openphone-alternatives-inbox.png`
    await page.screenshot({ path: file, clip: box })
    finish(file)
  } }] },
]
