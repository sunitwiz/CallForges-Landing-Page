// A crop that never cuts text: the box holds `parts` and every mark, stays inside `bound`, and each edge
// moves off any line of text, icon or control it would slice. Badges move to a corner that covers no text.
// Problems left over (an outline across text, a badge on text, a cut at an edge) print as QA lines.

const PAGE = () => {
  if (window.__snapReady) return
  window.__snapReady = true
  const onTop = (el, r) => {
    const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2
    if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return false
    const top = document.elementFromPoint(cx, cy)
    return !!top && (top === el || el.contains(top) || top.contains(el))
  }
  const atoms = (withButtons = true) => {
    const out = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue
      const p = n.parentElement
      if (!p || p.closest('#__marks,#__marks2,#__crop,#__blank')) continue
      const cs = getComputedStyle(p)
      if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue
      const pr = p.getBoundingClientRect()
      if (pr.width < 2 || pr.height < 2) continue
      const range = document.createRange()
      range.selectNodeContents(n)
      for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1 && onTop(p, r)) out.push({ x: r.left, y: r.top, x2: r.right, y2: r.bottom, t: n.textContent.trim().slice(0, 30), el: p })
    }
    for (const e of document.querySelectorAll(withButtons ? 'input,textarea,select,button,svg,img,[role=switch],[role=checkbox]' : 'input,textarea,select,svg,img,[role=switch],[role=checkbox]')) {
      if (e.closest('#__marks,#__marks2,#__crop,#__blank')) continue
      if (e.tagName === 'svg' && e.parentElement?.closest('svg')) continue
      const r = e.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) continue
      const cs = getComputedStyle(e)
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05) continue
      if (!onTop(e, r)) continue
      out.push({ x: r.left, y: r.top, x2: r.right, y2: r.bottom, t: '<' + e.tagName.toLowerCase() + '>', el: e })
    }
    return out
  }
  const vis = (a, clip) => ({ x: Math.max(a.x, clip.x), y: Math.max(a.y, clip.y), x2: Math.min(a.x2, clip.x2), y2: Math.min(a.y2, clip.y2) })
  window.__atoms = atoms
  window.__snapBox = (box, bound, maxGrow) => {
    const all = atoms().map((a) => vis(a, bound)).filter((a) => a.x2 - a.x > 1 && a.y2 - a.y > 1)
    const limit = { x: Math.max(bound.x, box.x - maxGrow), y: Math.max(bound.y, box.y - maxGrow), x2: Math.min(bound.x2, box.x2 + maxGrow), y2: Math.min(bound.y2, box.y2 + maxGrow) }
    for (let round = 0; round < 30; round++) {
      let moved = false
      for (const a of all) {
        const inX = a.x2 > box.x && a.x < box.x2, inY = a.y2 > box.y && a.y < box.y2
        if (!inX || !inY) continue
        if (a.y < box.y) { if (a.y - 3 >= limit.y) box.y = a.y - 3; else box.y = a.y2 + 2; moved = true }
        if (a.y2 > box.y2) { if (a.y2 + 3 <= limit.y2) box.y2 = a.y2 + 3; else box.y2 = a.y - 2; moved = true }
        if (a.x < box.x) { if (a.x - 3 >= limit.x) box.x = a.x - 3; else box.x = a.x2 + 2; moved = true }
        if (a.x2 > box.x2) { if (a.x2 + 3 <= limit.x2) box.x2 = a.x2 + 3; else box.x2 = a.x - 2; moved = true }
      }
      if (!moved) break
    }
    return box
  }
  window.__blank = (B, keeps, fixed) => {
    document.getElementById('__blank')?.remove()
    const xs = [...new Set([B.x, B.x2, ...keeps.flatMap((k) => [k.x, k.x2])])].filter((v) => v >= B.x && v <= B.x2).sort((m, n) => m - n)
    const ys = [...new Set([B.y, B.y2, ...keeps.flatMap((k) => [k.y, k.y2])])].filter((v) => v >= B.y && v <= B.y2).sort((m, n) => m - n)
    const cells = []
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
      const c = { x: xs[i], y: ys[j], x2: xs[i + 1], y2: ys[j + 1] }
      const cx = (c.x + c.x2) / 2, cy = (c.y + c.y2) / 2
      if (c.x2 - c.x < 0.5 || c.y2 - c.y < 0.5 || keeps.some((k) => cx > k.x && cx < k.x2 && cy > k.y && cy < k.y2)) continue
      const alpha = (b) => {
        if (!b || b === 'transparent') return 0
        const m = b.match(/\/\s*([\d.]+)(%?)\s*\)$/) || b.match(/^rgba\(.*,\s*([\d.]+)()\)$/)
        return m ? Number(m[1]) / (m[2] ? 100 : 1) : 1
      }
      const stack = document.elementsFromPoint(cx, cy).filter((e) => !e.closest('#__blank,#__marks,#__crop'))
      const holds = (e) => { const r = e.getBoundingClientRect(); return r.left <= c.x + 0.5 && r.right >= c.x2 - 0.5 && r.top <= c.y + 0.5 && r.bottom >= c.y2 - 0.5 }
      const layers = []
      for (const e of [...stack.filter(holds), document.documentElement]) {
        const b = getComputedStyle(e).backgroundColor, al = alpha(b)
        if (al <= 0) continue
        layers.push(b)
        if (al >= 1) break
      }
      if (!layers.length || alpha(layers[layers.length - 1]) < 1) layers.push('#ffffff')
      const bg = fixed || layers.slice(0, -1).map((b) => `linear-gradient(${b},${b})`).concat(layers[layers.length - 1]).join(',')
      cells.push({ ...c, bg })
    }
    const layer = document.createElement('div')
    layer.id = '__blank'
    for (const c of cells) {
      const d = document.createElement('div')
      d.style.cssText = `position:fixed;left:${c.x}px;top:${c.y}px;width:${c.x2 - c.x}px;height:${c.y2 - c.y}px;background:${c.bg};z-index:2147483000`
      layer.appendChild(d)
    }
    document.body.appendChild(layer)
    return { cells: cells.map((c) => c.bg) }
  }
  window.__placeBadges = (box, prefs = [], forces = []) => {
    const layer = document.getElementById('__marks')
    if (!layer) return []
    const kids = [...layer.children]
    const outlines = kids.slice(0, kids.length / 2), badges = kids.slice(kids.length / 2)
    const all = atoms(false)
    const glyphs = all.map((a) => (/^<(input|textarea|select)/.test(a.t) ? { ...a, y: a.y + 6, y2: a.y2 - 6 } : a.t.startsWith('<') ? a : { ...a, y: a.y + 3, y2: a.y2 - 3 }))
    const hit = (r) => glyphs.filter((a) => Math.min(a.x2, r.x2) - Math.max(a.x, r.x) > 0.5 && Math.min(a.y2, r.y2) - Math.max(a.y, r.y) > 0.5)
    const ring = (r) => ({ x: r.x - 2, y: r.y - 2, x2: r.x2 + 2, y2: r.y2 + 2 })
    const qa = [], placed = []
    const clash = (r) => placed.filter((p) => Math.min(p.x2, r.x2) - Math.max(p.x, r.x) > -3 && Math.min(p.y2, r.y2) - Math.max(p.y, r.y) > -3).length
    badges.forEach((b, i) => {
      const o = outlines[i].getBoundingClientRect(), R = 12
      const named = { tl: [o.left, o.top], tlo: [o.left - 6, o.top - 6], tr: [o.right, o.top], bl: [o.left, o.bottom], br: [o.right, o.bottom], left: [o.left - R - 4, o.top + o.height / 2], right: [o.right + R + 4, o.top + o.height / 2], top: [o.left + o.width / 2, o.top], bottom: [o.left + o.width / 2, o.bottom], topr: [o.left + o.width * 0.75, o.top], topl: [o.left + o.width * 0.25, o.top], below: [o.left + o.width / 2, o.bottom + R + 3], above: [o.left + o.width / 2, o.top - R - 3] }
      const order = forces[i] && prefs[i] ? [prefs[i]] : [...(prefs[i] ? [prefs[i]] : []), 'tl', 'tr', 'bl', 'br', 'left', 'right', 'top', 'topr', 'topl', 'bottom', 'below', 'above']
      const spots = order.map((k) => named[k])
      let best = null
      for (const [cx, cy] of spots) {
        const r = { x: cx - R, y: cy - R, x2: cx + R, y2: cy + R }
        if (r.x < box.x || r.y < box.y || r.x2 > box.x2 || r.y2 > box.y2) continue
        const n = hit(ring(r)).length + 10 * clash(r)
        if (window.__snapdbg) qa.push(`dbg badge ${b.textContent} spot ${cx.toFixed(0)},${cy.toFixed(0)} n=${n} ${hit(ring(r)).map((a) => a.t.slice(0, 20)).join('|')}`)
        if (!best || n < best.n) best = { r, n }
        if (n === 0) break
      }
      if (!best) { qa.push(`badge ${b.textContent}: no spot inside the crop`); return }
      placed.push(best.r)
      b.style.left = best.r.x + 'px'
      b.style.top = best.r.y + 'px'
      if (best.n) qa.push(`badge ${b.textContent} covers: ${hit(ring(best.r)).map((a) => a.t).join(' | ')}${best.n >= 10 ? ' (and another badge)' : ''}`)
    })
    outlines.forEach((ol, i) => {
      const o = ol.getBoundingClientRect(), S = 3
      const bands = [{ x: o.left, y: o.top, x2: o.right, y2: o.top + S }, { x: o.left, y: o.bottom - S, x2: o.right, y2: o.bottom }, { x: o.left, y: o.top, x2: o.left + S, y2: o.bottom }, { x: o.right - S, y: o.top, x2: o.right, y2: o.bottom }]
      const crossed = new Set()
      for (const band of bands) for (const a of hit(band)) if (!a.t.startsWith('<svg')) crossed.add(a.t)
      if (crossed.size) qa.push(`outline ${badges[i].textContent} crosses: ${[...crossed].join(' | ')}`)
    })
    return qa
  }
}

export async function snapShot(a, page, file, { parts = [], marks = [], bound, pad = 14, maxGrow = 40, fillX = false, fillY = false, boundPad = {}, keep, keepPad = 10, blankColor, startAt, stopAt }) {
  await page.evaluate(PAGE)
  if (process.env.SNAPDEBUG) await page.evaluate(() => { window.__snapdbg = 1 })
  const ms = []
  for (const m of marks) {
    const rs = []
    for (const sp of Array.isArray(m.spec) ? m.spec : [m.spec]) rs.push(await a.rect(sp))
    const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y))
    const x2 = Math.max(...rs.map((r) => r.x + r.w)), y2 = Math.max(...rs.map((r) => r.y + r.h))
    ms.push({ ...rs[0], x, y, w: x2 - x, h: y2 - y, n: m.n, at: m.at, force: m.force, gap: m.gap, text: rs.map((r) => r.text).join(' + ') })
  }
  if (process.env.SNAPDEBUG) console.log('MS', JSON.stringify(ms.map((m) => [m.n, Math.round(m.x), Math.round(m.y), Math.round(m.w), Math.round(m.h), m.gap])))
  const rects = []
  for (const p of parts) rects.push(await a.rect(p))
  for (const m of ms) { const g = (m.gap ?? 6) + 20; rects.push({ x: m.x - g, y: m.y - g, w: m.w + 2 * g, h: m.h + 2 * g }) }
  const vp = page.viewport()
  let B = { x: 0, y: 0, x2: vp.width, y2: vp.height }
  if (bound) {
    const bs = []
    for (const sp of Array.isArray(bound) ? bound : [bound]) bs.push(await a.rect(sp))
    const { t = 0, r = 0, b = 0, l = 0 } = boundPad
    B = { x: Math.max(0, Math.min(...bs.map((q) => q.x)) - l), y: Math.max(0, Math.min(...bs.map((q) => q.y)) - t), x2: Math.min(vp.width, Math.max(...bs.map((q) => q.x + q.w)) + r), y2: Math.min(vp.height, Math.max(...bs.map((q) => q.y + q.h)) + b) }
  }
  if (startAt) { const q = await a.rect(startAt.spec); B.y = Math.max(B.y, q.y - (startAt.gap ?? 22)) }
  if (stopAt) { const q = await a.rect(stopAt.spec); B.y2 = Math.min(B.y2, q.y - (stopAt.gap ?? 6)) }
  if (keep) {
    const ks = []
    for (const sp of Array.isArray(keep) ? keep : [keep]) { const q = await a.rect(sp); ks.push({ x: q.x - keepPad, y: q.y - keepPad, x2: q.x + q.w + keepPad, y2: q.y + q.h + keepPad }) }
    const dbg = await page.evaluate((bb, k, c) => window.__blank(bb, k, c), B, ks, blankColor || null)
    if (process.env.SNAPDEBUG) console.log('BLANK', JSON.stringify({ B, ...dbg }))
  }
  let box = {
    x: Math.max(B.x, Math.min(...rects.map((r) => r.x)) - pad), y: Math.max(B.y, Math.min(...rects.map((r) => r.y)) - pad),
    x2: Math.min(B.x2, Math.max(...rects.map((r) => r.x + r.w)) + pad), y2: Math.min(B.y2, Math.max(...rects.map((r) => r.y + r.h)) + pad),
  }
  if (fillX) { box.x = B.x; box.x2 = B.x2 }
  if (fillY) { box.y = B.y; box.y2 = B.y2 }
  box = await page.evaluate((b, bb, g) => window.__snapBox(b, bb, g), box, B, maxGrow)
  const qa = await page.evaluate((b, list) => {
    document.getElementById('__crop')?.remove()
    const d = document.createElement('div')
    d.id = '__crop'
    d.style.cssText = `position:fixed;left:${b.x}px;top:${b.y}px;width:${b.x2 - b.x}px;height:${b.y2 - b.y}px;pointer-events:none;z-index:-1`
    document.body.appendChild(d)
    window.__mark(list)
    const out = window.__placeBadges(b, list.map((m) => m.at), list.map((m) => m.force))
    const layer = document.getElementById('__marks')
    if (layer) layer.id = '__marks2'
    const seenInside = (t) => {
      const cx = (Math.max(t.x, b.x) + Math.min(t.x2, b.x2)) / 2, cy = (Math.max(t.y, b.y) + Math.min(t.y2, b.y2)) / 2
      const top = document.elementFromPoint(cx, cy)
      return !!top && (top === t.el || t.el.contains(top) || top.contains(t.el))
    }
    const pe = document.body.style.pointerEvents
    document.body.style.pointerEvents = 'auto'
    const cut = window.__atoms().filter((t) => t.x2 > b.x && t.x < b.x2 && t.y2 > b.y && t.y < b.y2 && (t.x < b.x - 0.5 || t.x2 > b.x2 + 0.5 || t.y < b.y - 0.5 || t.y2 > b.y2 + 0.5) && seenInside(t)).map((t) => t.t + (window.__snapdbg ? ` [${[t.x, t.y, t.x2, t.y2].map(Math.round)} in ${[b.x, b.y, b.x2, b.y2].map(Math.round)} ${t.el.className || ''} ${t.el.getAttribute('src') || ''}]` : ''))
    document.body.style.pointerEvents = pe
    if (cut.length) out.push('cut at an edge: ' + cut.slice(0, 8).join(' | '))
    for (const m of list) { const g = (m.gap ?? 6) + 2.5; if (m.x - g < b.x || m.y - g < b.y || m.x + m.w + g > b.x2 || m.y + m.h + g > b.y2) out.push(`outline ${m.n} runs past the crop`) }
    return out
  }, box, ms)
  await a.shot(file, { crop: { css: '#__crop' }, pad: 0, padB: 0, marks: [], scrollTo: false, minCssW: 0 })
  await page.evaluate(() => { for (const id of ['__crop', '__marks2', '__blank']) document.getElementById(id)?.remove() })
  for (const q of qa) console.log('QA', file.split('/').pop(), q)
}
