const D = { css: '[role=dialog]' }
const POP = { css: '[data-radix-popper-content-wrapper]' }
const DESCRIBE = 'Answer calls for Summit Solar, a solar panel installer. Book free site surveys and pass urgent faults to the on-call engineer.'

async function waitFor(a, page, re, ms = 20000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await page.evaluate((s) => new RegExp(s).test(document.body.innerText), re)) return true
    await a.sleep(300)
  }
  return false
}

async function go(a, page, path, text, wait = 800) {
  await a.nav(path, 1500)
  if (!(await waitFor(a, page, text, 25000))) throw new Error('page never showed ' + text)
  await a.sleep(wait)
}

export const sessions = [{ opts: { width: 1280 }, shots: [
  { name: 'get-started-with-ai-agents-list', async run(a, page) {
    await go(a, page, '/ai-agents', 'Set up an AI receptionist')
    await a.shot(a.out('get-started-with-ai-agents-list'), {
      crop: { t: 'AI agents', sel: 'h1' }, extra: [{ t: 'Mia', sel: 'td,a,span' }, { t: 'Set up an AI receptionist', has: true, sel: 'button' }],
      marks: [
        { n: 1, spec: { t: 'Set up an AI receptionist', has: true, sel: 'button' } },
        { n: 2, spec: { t: 'New agent', has: true, sel: 'button' } },
        { n: 3, spec: { t: 'Live', sel: 'span,div', nth: 0 } },
      ],
    })
  } },
  { name: 'create-an-ai-agent-guided-setup', async run(a, page) {
    await go(a, page, '/ai-agents', 'Set up an AI receptionist')
    await a.click({ t: 'Set up an AI receptionist', has: true, sel: 'button' }, 2000)
    await a.click({ t: 'Electrical', has: true }, 800)
    await a.shot(a.out('create-an-ai-agent-guided-setup'), {
      crop: D, scrollTo: false, pad: 36, minCssW: 0,
      marks: [
        { n: 1, spec: { t: 'Electrical', has: true } },
        { n: 2, spec: { t: 'Continue', sel: 'button', within: D } },
      ],
    })
    await a.key('Escape', 800)
  } },
  { name: 'create-an-ai-agent-template', async run(a) {
    await a.nav('/ai-agents/new', 2500)
    await a.shot(a.out('create-an-ai-agent-template'), {
      crop: { t: 'Setup', sel: 'h1,h2' }, extra: [{ t: 'Start from scratch' }], maxCss: 760, padB: 6,
      marks: [
        { n: 1, spec: [{ t: 'Receptionist' }, { t: 'Start from scratch' }] },
        { n: 2, spec: { t: 'Start setup', sel: 'button' } },
      ],
    })
  } },
  { name: 'create-an-ai-agent-build-with-ai', async run(a) {
    await a.nav('/ai-agents/1', 2500)
    await a.click({ t: 'Describe your agent', sel: 'button' }, 1200)
    await a.type({ css: '[role=dialog] textarea' }, DESCRIBE, 600)
    await a.shot(a.out('create-an-ai-agent-build-with-ai'), {
      crop: D, scrollTo: false, pad: 36, minCssW: 0,
      marks: [
        { n: 1, spec: { css: '[role=dialog] textarea' } },
        { n: 2, spec: { t: 'Build', sel: 'button', within: D } },
      ],
    })
    await a.key('Escape', 800)
  } },
  { name: 'ai-agent-greeting-and-instructions-greeting', async run(a) {
    await a.nav('/ai-agents/1/what-it-says', 2500)
    await a.shot(a.out('ai-agent-greeting-and-instructions-greeting'), {
      crop: { t: 'What it says', sel: 'h1,h2' }, extra: [{ t: '25 characters', has: true, sel: 'p,span,div' }],
      marks: [
        { n: 1, spec: { css: 'main textarea' } },
        { n: 2, spec: { css: 'main [role=switch]' } },
        { n: 3, spec: { t: 'Improve', has: true, sel: 'button' } },
      ],
    })
  } },
  { name: 'ai-agent-knowledge-base-pick', async run(a, page) {
    await go(a, page, '/ai-agents/1/what-it-says', 'Add or remove')
    await a.shot(a.out('ai-agent-knowledge-base-pick'), {
      crop: { t: 'The agent answers callers from what these hold.', sel: 'p,span,div' }, extra: [{ t: 'New knowledge base', has: true, sel: 'button,a' }, { t: 'Knowledge base (optional)', has: true, sel: 'h2,h3,h4,p,span,div,label' }],
      marks: [
        { n: 1, spec: { t: 'Add or remove', has: true, sel: 'button' } },
        { n: 2, spec: { t: 'New knowledge base', has: true, sel: 'button,a' } },
      ],
    })
  } },
]}, { opts: { width: 1280, height: 1500 }, shots: [
  { name: 'ai-agent-greeting-and-instructions-instructions', async run(a, page) {
    await go(a, page, '/ai-agents/1/behaviour', 'Call flow instructions')
    await a.click({ t: 'Improve', has: true, sel: 'main button', nth: 1 }, 1000)
    await a.type({ css: '[data-radix-popper-content-wrapper] input' }, 'Offer a free site survey', 400)
    await a.shot(a.out('ai-agent-greeting-and-instructions-instructions'), {
      crop: { card: 'Agent role and personality' }, extra: [{ card: 'Call flow instructions' }, POP], scrollTo: false,
      marks: [
        { n: 1, spec: { css: 'main textarea', nth: 0 } },
        { n: 2, spec: { css: 'main textarea', nth: 1 } },
        { n: 3, spec: POP },
      ],
    })
    await a.key('Escape', 600)
  } },
  { name: 'ai-agent-voice-and-language-voice', async run(a) {
    await a.nav('/ai-agents/1/behaviour', 2500)
    await a.shot(a.out('ai-agent-voice-and-language-voice'), {
      crop: { card: 'Voice' }, extra: [{ card: 'Language' }],
      marks: [
        { n: 1, spec: { t: 'Play sample', has: true, sel: 'button' } },
        { n: 2, spec: { t: 'Change voice', has: true, sel: 'button' } },
        { n: 3, spec: { t: 'English (US)', has: true, sel: 'button,[role=combobox]' } },
      ],
    })
  } },
  { name: 'ai-agent-questions-fields', async run(a, page) {
    await go(a, page, '/ai-agents/1/after-call', 'Data extraction')
    await a.shot(a.out('ai-agent-questions-fields'), {
      crop: { card: 'Qualification' }, extra: [{ card: 'Data extraction' }],
      marks: [
        { n: 1, spec: { css: 'main textarea' } },
        { n: 2, spec: { css: 'main table' } },
        { n: 3, spec: { t: 'Add field', has: true, sel: 'button' } },
      ],
    })
  } },
  { name: 'ai-agent-questions-add-field', async run(a, page) {
    await go(a, page, '/ai-agents/1/after-call', 'Data extraction')
    await a.click({ t: 'Add field', has: true, sel: 'button' }, 1200)
    await a.type({ label: 'Name', ctrl: true, within: D }, 'Has a home battery', 300)
    await a.type({ css: '[role=dialog] textarea' }, 'Yes if the caller already has a home battery.', 300)
    await a.peekTo('aiq-field')
    await a.shot(a.out('ai-agent-questions-add-field'), {
      crop: D, scrollTo: false, pad: 36, minCssW: 0,
      marks: [
        { n: 1, spec: { label: 'Name', within: D } },
        { n: 2, spec: { label: 'Type', within: D } },
        { n: 3, spec: { label: 'What to find out', starts: true, within: D } },
      ],
    })
    await a.key('Escape', 800)
  } },
  { name: 'ai-agent-hand-offs-add', async run(a, page) {
    await go(a, page, '/ai-agents/1/handoffs', 'Add hand-off')
    await a.click({ t: 'Add hand-off', has: true, sel: 'button' }, 1200)
    await a.type({ label: 'Name', ctrl: true, within: D }, 'Talk to sales', 200)
    await a.type({ label: 'When it’s used', ctrl: true, within: D }, 'The caller wants a quote for panels or a battery', 200)
    await a.type({ label: 'Says first', ctrl: true, within: D }, 'Let me connect you with our sales team.', 300)
    await a.shot(a.out('ai-agent-hand-offs-add'), {
      crop: D, scrollTo: false, pad: 36, minCssW: 0,
      marks: [
        { n: 1, spec: { label: 'Name', within: D } },
        { n: 2, spec: { label: 'Transfer to', within: D } },
        { n: 3, spec: [{ label: 'Ring for', within: D }, { label: 'If no one answers', within: D }] },
      ],
    })
    await a.key('Escape', 800)
  } },
]}, { opts: { width: 1280, height: 1500 }, shots: [
  { name: 'put-an-ai-agent-on-a-number-use-on-number', async run(a, page) {
    await go(a, page, '/ai-agents/1/review', 'New workflow')
    await a.click({ t: 'New workflow', has: true, sel: 'button' }, 1200)
    await a.click({ t: 'Choose numbers', has: true }, 900)
    await a.peekTo('aiq-numbers')
    await a.click({ t: '+1 (415) 555-0178', has: true, sel: '[role=option],[role=menuitemcheckbox],li,button' }, 700)
    await a.key('Escape', 500)
    await a.click({ t: 'After hours', sel: 'label,span,p,div', within: { css: '[role=radiogroup]' } }, 600)
    await a.shot(a.out('put-an-ai-agent-on-a-number-use-on-number'), {
      crop: { card: 'Workflows and numbers' },
      marks: [
        { n: 1, spec: { t: 'Choose numbers', has: true, sel: 'button,[role=combobox]' } },
        { n: 2, spec: { css: '[role=radiogroup]' } },
        { n: 3, spec: { t: 'Create workflow', sel: 'button' } },
      ],
    })
  } },
]}, { opts: { width: 1280, height: 860 }, shots: [
  { name: 'test-your-ai-agent-test-call', async run(a, page) {
    await go(a, page, '/ai-agents/1/review', 'Test call')
    await a.click({ t: 'Test', sel: 'button' }, 1500)
    await a.click({ t: 'Start test call', sel: 'button' }, 800)
    await waitFor(a, page, 'What’s your name', 30000)
    await a.sleep(800)
    await a.shot(a.out('test-your-ai-agent-test-call'), {
      crop: D, scrollTo: false, pad: 24, minCssW: 0,
      marks: [
        { n: 1, spec: { t: 'Live transcript', sel: 'p,span,div,h3,h4' } },
        { n: 2, spec: { t: 'Mute', has: true, sel: 'button' } },
        { n: 3, spec: { t: 'End call', has: true, sel: 'button' } },
      ],
    })
  } },
]}, { opts: { width: 1280, height: 1100 }, shots: [
  { name: 'ai-agent-knowledge-base-sources', async run(a, page) {
    await go(a, page, '/knowledge-bases/1', 'Add source')
    await a.click({ t: 'Add source', sel: 'button' }, 1000)
    const menu = { css: '[role=menu]' }
    await a.shot(a.out('ai-agent-knowledge-base-sources'), {
      crop: { t: 'Business FAQ', sel: 'h1,h2' }, extra: [menu, { t: 'Panel brochure.pdf', sel: 'td,div,span' }], scrollTo: false,
      marks: [
        { n: 1, spec: { t: 'Add source', sel: 'button' } },
        { n: 2, spec: menu },
      ],
    })
    await a.key('Escape', 600)
  } },
  { name: 'ai-agent-knowledge-base-new', async run(a, page) {
    await go(a, page, '/knowledge-bases', 'New knowledge base')
    await a.click({ t: 'New knowledge base', has: true, sel: 'button' }, 1500)
    await page.evaluate(() => { const i = document.querySelector('[role=dialog] input'); i.focus(); i.select() })
    await page.keyboard.type('Product guides')
    await waitFor(a, page, 'Amount due today', 15000)
    await a.sleep(1500)
    await a.shot(a.out('ai-agent-knowledge-base-new'), {
      crop: D, scrollTo: false, pad: 36, minCssW: 0,
      marks: [
        { n: 1, spec: { label: 'Name', within: D } },
        { n: 2, spec: { t: 'Pay and create', sel: 'button' } },
      ],
    })
    await a.key('Escape', 800)
  } },
  { name: 'ai-agent-minutes-and-billing-usage', async run(a, page) {
    await go(a, page, '/billing', 'Usage balance')
    await a.click({ t: 'Usage balance', has: true, sel: 'a,button' }, 2500)
    await a.shot(a.out('ai-agent-minutes-and-billing-usage'), {
      crop: { t: 'Usage balance', sel: 'h1' }, extra: [{ card: 'Included minutes' }, { t: 'Usage balance', has: true, sel: 'a,button' }], leftOf: { t: 'Your plan', sel: 'p,span,div,h2,h3' },
      marks: [
        { n: 1, spec: { card: 'AI agent minutes' } },
      ],
    })
  } },
]}, { opts: { width: 1440, height: 1000 }, shots: [
  { name: 'ai-agent-calls-and-summaries-list', async run(a, page) {
    await go(a, page, '/call-logs?view=voiceagent&range=any', 'Handed off: Emergency')
    await a.shot(a.out('ai-agent-calls-and-summaries-list'), {
      crop: { t: 'Call History', sel: 'h1' }, extra: [{ t: 'Handed off: Emergency', has: true, sel: 'span,div' }, { t: 'Dial', has: true, sel: 'button' }],
      marks: [
        { n: 1, spec: { t: 'AI agent calls', has: true, sel: 'button,[role=tab]' } },
        { n: 2, spec: [{ t: 'All', sel: 'button,[role=tab]' }, { t: 'Failed', sel: 'button,[role=tab]' }] },
        { n: 3, spec: { t: 'AI agent', sel: 'button' } },
      ],
    })
  } },
  { name: 'ai-agent-calls-and-summaries-call', async run(a, page) {
    await go(a, page, '/call-logs?view=voiceagent&range=any', 'Handed off: Emergency')
    await a.click({ t: 'Handed off: Emergency', has: true }, 3000)
    await a.peekTo('aiq-call')
    await a.shot(a.out('ai-agent-calls-and-summaries-call'), { crop: { card: 'AI conversation' }, extra: [{ card: 'Results' }] })
    await a.key('Escape', 800)
  } },
  { name: 'put-an-ai-agent-on-a-number-workflow-step', async run(a, page) {
    await go(a, page, '/workflows/1', 'At any other time', 1500)
    const h = (await page.evaluateHandle(() => { const b = [...document.querySelectorAll('button')].filter((e) => (e.getAttribute('aria-label') || e.innerText || '').trim() === 'More actions for Voicemail'); return b[b.length - 1] })).asElement()
    await h.hover(); await a.sleep(300); await h.click(); await a.sleep(900)
    await a.click({ t: 'Delete', has: true, sel: '[role=menuitem]' }, 1200)
    await a.click({ t: 'Add a step after Time rule, At any other time', sel: 'button' }, 1200)
    await a.click({ t: 'View more blocks', has: true }, 1200)
    await a.click({ t: 'AI agent Let one of your AI agents', starts: true }, 1500)
    await a.click({ label: 'AI agent', ctrl: true }, 900)
    await a.click({ t: 'Ava', has: true, sel: '[role=option]' }, 900)
    await a.click({ t: 'Fit workflow to screen', sel: 'button' }, 1200)
    await a.peekTo('aiq-wf')
    const node = { t: 'CALLFORGES AI', starts: true, sel: 'div' }
    await a.shot(a.out('put-an-ai-agent-on-a-number-workflow-step'), {
      crop: { t: 'Publish', sel: 'button' }, extra: [{ t: 'Main line', sel: 'span,h1,h2,p,div' }, { t: 'Done', sel: 'button' }], maxCss: 900, pad: 8, scrollTo: false,
      marks: [
        { n: 1, spec: node },
        { n: 2, spec: { label: 'AI agent' } },
        { n: 3, spec: { t: 'Publish', sel: 'button' } },
      ],
    })
  } },
]}]
