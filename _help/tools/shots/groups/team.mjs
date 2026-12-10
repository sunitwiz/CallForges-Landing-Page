// The Team and permissions collection: invites, roles, custom roles, users, teams, ownership and workspaces.
const SET = { css: '[role=dialog]' }
const DLG = { t: 'Invite to workspace', sel: 'h2,h3,div', closest: '[role=dialog]' }
const ALERT = { css: '[role=alertdialog]' }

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
// The sidebar's workspace switcher: the workspace's initials, its name and the signed-in user.
const SWITCHER = { t: 'SS Summit Solar Alexander Morgan', sel: 'button' }

const waitText = (page, text) =>
  page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 20000 }, text)

async function section(a, page, id, text) {
  await a.nav('/dashboard', 2000)
  await a.nav(`/settings?section=${id}`, 2500)
  await waitText(page, text)
  await a.sleep(600)
}

// The settings pane to the right of the settings nav: its heading down to the bottom of the modal.
const PANE_L = (title) => ({ t: title, sel: 'h1,h2,h3', within: SET })

async function editUser(a, page, name) {
  await section(a, page, 'team', 'Invite user')
  await a.click({ t: `Actions for ${name}` }, 900)
  await a.click({ t: 'Edit user', sel: '[role=menuitem]' }, 1500)
  await waitText(page, 'Basic information')
}

const SHOTS = [
  { name: 'invite-users-send', async run(a, page) {
    await section(a, page, 'team', 'Invite user')
    await a.click('Invite user', 1200)
    await a.type({ label: 'Email addresses', ctrl: true, within: DLG }, 'james.walker@summitsolar.com', 300)
    await page.keyboard.press('Enter')
    await a.sleep(600)
    await a.shot(a.out('invite-users-send'), {
      crop: DLG, pad: 6, scrollTo: false,
      marks: [
        { n: 3, spec: { label: 'Email addresses', within: DLG } },
        { n: 4, spec: { label: 'Role', within: DLG } },
        { n: 5, spec: { t: 'Send invite', sel: 'button', within: DLG } },
      ],
    })
    await a.key('Escape', 800)
  } },
  { name: 'invite-users-manage', async run(a, page) {
    await section(a, page, 'team', 'Invite user')
    await a.click({ t: 'Invited', starts: true, sel: 'button,[role=tab],[role=radio]' }, 900)
    await a.click({ t: 'Actions for james@summitsolar.com' }, 900)
    await a.shot(a.out('invite-users-manage'), {
      crop: { t: 'Invited', starts: true, sel: 'button,[role=tab],[role=radio]' }, extra: [{ css: '[role=menu]' }, { t: 'Invite user', sel: 'button' }, { t: 'All', starts: true, sel: 'button,[role=tab],[role=radio]' }, { css: 'table' }], scrollTo: false,
      marks: [
        { n: 1, spec: { t: 'Invited', starts: true, sel: 'button,[role=tab],[role=radio]' } },
        { n: 2, spec: { t: 'Resend invite', sel: '[role=menuitem]' }, gap: 2 },
        { n: 3, spec: { t: 'Revoke invite', sel: '[role=menuitem]' }, gap: 2 },
      ],
    })
    await a.key('Escape', 400)
  } },
  // After the run, trimmed to the top 700 px so the next row's cut edge is gone.
  { name: 'user-roles-and-permissions-list', async run(a, page) {
    await section(a, page, 'roles', 'Create role')
    await box(page, { l: PANE_L('Roles & permissions'), t: PANE_L('Roles & permissions'), r: { t: 'Create role', sel: 'button' }, b: { css: 'table' } })
    await a.shot(a.out('user-roles-and-permissions-list'), {
      crop: BOX, scrollTo: false, extra: [{ css: 'table' }],
      marks: [
        { n: 1, spec: [{ css: '[role=dialog] tbody tr:nth-child(1) td:first-child' }, { css: '[role=dialog] tbody tr:nth-child(3) td:first-child' }] },
        { n: 2, spec: { t: 'Create role', sel: 'button' } },
      ],
    })
  } },
  // After the run, trimmed to the top 936 px so the next row's cut edge is gone.
  { name: 'create-a-custom-role-permissions', async run(a, page) {
    await section(a, page, 'roles', 'Create role')
    await a.click({ t: 'Create role', sel: 'button' }, 1800)
    await waitText(page, 'Configuration steps')
    await a.type({ css: 'input[placeholder="Role name"]' }, 'Team lead', 300)
    await a.click({ t: 'Live monitoring', starts: true, sel: 'button,[role=tab],li,a' }, 900)
    await a.click({ t: 'Select all', sel: 'button' }, 700)
    await box(page, { l: { css: 'input[placeholder="Role name"]', up: 2 }, t: { css: 'input[placeholder="Role name"]' }, r: { t: 'Save role', sel: 'button' }, b: { t: 'Select all', sel: 'button' } })
    await a.shot(a.out('create-a-custom-role-permissions'), {
      crop: BOX, scrollTo: false, pad: 6,
      extra: [{ t: 'Live monitoring', starts: true, sel: 'button,[role=tab],li,a' }, { t: 'Configuration steps', sel: 'p,div,span,h3,h4' }],
      marks: [
        { n: 1, spec: { css: 'input[placeholder="Role name"]' } },
        { n: 2, spec: { t: 'Live monitoring', starts: true, sel: 'button,[role=tab],li,a' } },
        { n: 3, spec: { t: 'Select all', sel: 'button' } },
        { n: 4, spec: { t: 'Save role', sel: 'button' } },
      ],
    })
  } },
  { name: 'create-a-custom-role-users', async run(a, page) {
    await a.click({ t: 'Assign users', sel: 'button,a,li,[role=tab]' }, 1500)
    await a.click({ t: 'Assign Sarah Mitchell' }, 600)
    await box(page, { l: { t: 'Configuration steps', sel: 'p,div,span,h3,h4' }, t: { css: 'input[placeholder="Role name"]' }, r: { t: 'Save role', sel: 'button' }, b: { t: 'Everyone you pick gets this role when you save.', sel: 'p,span,div' } })
    await a.shot(a.out('create-a-custom-role-users'), {
      crop: BOX, scrollTo: false, pad: 6,
      marks: [
        { n: 1, spec: { t: 'Assign users', sel: 'button,a,li,[role=tab]' } },
        { n: 2, spec: { t: 'Assign Sarah Mitchell', up: 1 } },
        { n: 3, spec: { t: 'Save role', sel: 'button' } },
      ],
    })
    await a.click({ t: 'Cancel', sel: 'button' }, 900)
  } },
  { name: 'change-a-users-role-details', async run(a, page) {
    await editUser(a, page, 'Michael Bennett')
    await page.evaluate(() => { const i = document.getElementById('member-first-name'); i.focus(); i.select() })
    await page.keyboard.type('Mike')
    await a.sleep(500)
    await box(page, { l: { t: 'Edit user', sel: 'h1,h2,h3,p,span,div' }, t: { t: 'Edit user', sel: 'h1,h2,h3,p,span,div' }, r: { t: 'Save changes', sel: 'button' }, b: { t: 'Their call logs and activity are shown in this zone.', sel: 'p,div' } })
    await a.shot(a.out('change-a-users-role-details'), {
      crop: BOX, scrollTo: false, pad: 6,
      marks: [
        { n: 1, spec: [{ label: 'First name', within: SET }, { label: 'Time zone', within: SET }] },
        { n: 2, spec: { t: 'Role', sel: 'button,a,li' } },
        { n: 3, spec: { t: 'Save changes', sel: 'button' } },
      ],
    })
  } },
  { name: 'change-a-users-role-role', async run(a, page) {
    await a.click({ t: 'Role', sel: 'button,a,li' }, 1200)
    await a.click({ t: 'Sales lead', sel: 'label' }, 700)
    await box(page, { l: { t: 'Basic information', sel: 'button,a,li' }, t: { t: 'Edit user', sel: 'h1,h2,h3,p,span,div' }, r: { t: 'Save changes', sel: 'button' }, b: { css: '[role=radiogroup]' } })
    await a.shot(a.out('change-a-users-role-role'), {
      crop: BOX, scrollTo: false, pad: 6,
      marks: [
        { n: 1, spec: { t: 'Sales lead', sel: 'label' } },
        { n: 2, spec: { t: 'Save changes', sel: 'button' } },
      ],
    })
  } },
  { name: 'remove-a-user-confirm', async run(a, page) {
    await editUser(a, page, 'Michael Bennett')
    await a.click({ t: 'Remove user', sel: 'button' }, 1000)
    await a.shot(a.out('remove-a-user-confirm'), {
      crop: ALERT, scrollTo: false, pad: 8,
      marks: [{ n: 1, spec: { t: 'Remove', sel: 'button', within: ALERT } }],
    })
    await a.key('Escape', 600)
  } },
  { name: 'create-a-team-dialog', async run(a, page) {
    await section(a, page, 'team', 'Invite user')
    await a.click({ t: 'Teams', sel: '[role=tab],button' }, 1200)
    await a.click({ t: 'Create team', sel: 'button' }, 1200)
    const D = { t: 'New team', sel: 'h2,h3', closest: '[role=dialog]' }
    await a.type({ label: 'Name', ctrl: true, within: D }, 'Pacific SDRs', 300)
    await a.click({ t: 'Include Michael Bennett', within: D }, 500)
    await a.click({ t: 'Include Sarah Mitchell', within: D }, 500)
    await a.shot(a.out('create-a-team-dialog'), {
      crop: D, scrollTo: false, pad: 8,
      marks: [
        { n: 2, spec: { label: 'Name', within: D } },
        { n: 3, spec: { label: 'Users', starts: true, within: D } },
        { n: 4, spec: { t: 'Create team', sel: 'button', within: D } },
      ],
    })
    await a.key('Escape', 600)
  } },
  { name: 'transfer-workspace-ownership-role', async run(a, page) {
    await editUser(a, page, 'Emily Carter')
    await a.click({ t: 'Role', sel: 'button,a,li' }, 1200)
    await box(page, { l: { t: 'Edit user', sel: 'h1,h2,h3,p,span,div' }, t: { t: 'Edit user', sel: 'h1,h2,h3,p,span,div' }, r: { t: 'Save changes', sel: 'button' }, b: { t: 'Transfer ownership', sel: 'button' } })
    await a.shot(a.out('transfer-workspace-ownership-role'), {
      crop: BOX, scrollTo: false, pad: 6,
      marks: [
        { n: 1, spec: { t: 'Role', sel: 'button,a,li' } },
        { n: 2, spec: { t: 'Transfer ownership', sel: 'button' } },
      ],
    })
  } },
  { name: 'transfer-workspace-ownership-confirm', async run(a, page) {
    await a.click({ t: 'Transfer ownership', sel: 'button' }, 1000)
    await a.shot(a.out('transfer-workspace-ownership-confirm'), {
      crop: ALERT, scrollTo: false, pad: 8,
      marks: [{ n: 4, spec: { t: 'Transfer ownership', sel: 'button', within: ALERT } }],
    })
    await a.key('Escape', 600)
  } },
  { name: 'switch-or-create-a-workspace-menu', async run(a, page) {
    await a.nav('/dashboard', 2500)
    await waitText(page, 'Calls placed')
    await a.click(SWITCHER, 1000)
    const POP = { css: '[data-radix-popper-content-wrapper]' }
    await a.shot(a.out('switch-or-create-a-workspace-menu'), {
      crop: POP, scrollTo: false, pad: 2, minCssW: 0,
      extra: [SWITCHER],
      marks: [
        { n: 1, spec: SWITCHER },
        { n: 2, spec: [{ t: 'SS Summit Solar', sel: 'button', within: POP }, { t: 'Summit Solar UK', has: true, sel: 'button', within: POP }] },
        { n: 3, spec: { t: 'Create workspace', starts: true, sel: 'button', within: POP } },
      ],
    })
  } },
  { name: 'switch-or-create-a-workspace-new', async run(a, page) {
    await a.click({ t: 'Create workspace', starts: true, sel: 'button', within: { css: '[data-radix-popper-content-wrapper]' } }, 1000)
    const D = { t: 'New workspace', sel: 'h2,h3', closest: '[role=dialog]' }
    await a.type({ css: '#workspace-name' }, 'Summit Solar Texas', 300)
    await a.shot(a.out('switch-or-create-a-workspace-new'), {
      crop: D, scrollTo: false, pad: 8,
      marks: [
        { n: 4, spec: [{ t: 'Name', sel: 'label', within: D }, { css: '#workspace-name' }] },
        { n: 5, spec: { t: 'Create workspace', sel: 'button', within: D } },
      ],
    })
    await a.key('Escape', 600)
  } },
]

const ROLES_LIST = SHOTS.filter((x) => x.name === 'user-roles-and-permissions-list')

// At 1440 px the roles table fits its card; at 1280 it scrolls sideways.
export const sessions = [
  { opts: { width: 1280, height: 1000 }, shots: SHOTS.filter((x) => !ROLES_LIST.includes(x)) },
  { opts: { width: 1440, height: 1000 }, shots: ROLES_LIST },
]
