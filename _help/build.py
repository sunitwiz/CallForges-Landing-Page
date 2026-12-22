"""Builds the help center (help.html, help/collections, help/articles) from _help/src/<provider>.html.

Run from anywhere: python3 _help/build.py. Screenshots are read from help/img/<provider>-<view>.png;
a section whose screenshot is missing is built without one. An article source places its own screenshot
with <figure data-shot="<name>.png">Caption.</figure>; the build fails if help/img/<name>.png is missing. fair-usage.html gives the site nav and
footer; the help pages add an "Ask AI" link to that nav, to /help#ask. The assistant lives in /help itself
(help/assistant.js): the question box, the conversation and the "Talk to a person" form, all in the page.
It also builds the blog (blog.html, blog/<slug>.html) from _blog/src/<slug>.html, with the plain site nav, and a
hub page per blog topic plus one by industry (blog/topics/<topic>.html)."""
import datetime
import html
import json
import os
import re
import struct
import subprocess
from html.parser import HTMLParser

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(REPO, '_help', 'src')
SHOTS = os.path.join(REPO, 'help', 'img')
UPDATED = '22 October 2026'
SITE = 'https://callforges.com'
ASSISTANT_LIVE = True

shell = open(os.path.join(REPO, 'fair-usage.html')).read()
body_top = shell[shell.index('<body>'):shell.index('<main id="main">')]
body_end = shell[shell.index('</main>') + len('</main>'):]


def absolutize(fragment):
    def fix(m):
        attr, val = m.group(1), m.group(2)
        if re.match(r'^(https?:|mailto:|tel:|#|/|data:)', val):
            return m.group(0)
        if val.startswith('./'):
            val = val[2:]
        return f'{attr}="/{val}"'
    return re.sub(r'\b(href|src)="([^"]*)"', fix, fragment)


SPARKLE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>'
NAV_ASK = f'''<a class="nav-ask" href="/help#ask" aria-label="Ask AI">{SPARKLE}<span>Ask AI</span></a>
'''
site_top = absolutize(body_top)
body_top = absolutize(body_top).replace('<a href="/help">Help</a>', '<a href="/help" aria-current="page">Help</a>')
links_end = body_top.index('</nav>', body_top.index('class="nav-links"')) + len('</nav>\n')
body_top = body_top[:links_end] + (NAV_ASK if ASSISTANT_LIVE else '') + body_top[links_end:]
body_end = absolutize(body_end)
home_end = body_end.replace('</body>', '<script src="/help/assistant.js" defer></script>\n</body>' if ASSISTANT_LIVE else '<script src="/help/search.js" defer></script>\n</body>')

ICON_CRM = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0b0d12" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7H6a3 3 0 0 0-3 3v0a3 3 0 0 0 3 3h3M15 7h3a3 3 0 0 1 3 3v0a3 3 0 0 1-3 3h-3M8 10h8"/></svg>'
def ico(d):
    return f'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0b0d12" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="{d}"/></svg>'


PHONE = 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2'
COLLECTIONS = [
    {'slug': 'getting-started', 'title': 'Getting started', 'icon': ico('M5 21V4M5 4h12l-2.5 4L17 12H5'),
     'desc': 'Start your free trial and make your first call.'},
    {'slug': 'making-calls', 'title': 'Making and receiving calls', 'icon': ico(PHONE),
     'desc': 'Place a call from the dialer, transfer a live call, and call from any web page with the Chrome extension.'},
    {'slug': 'power-dialer', 'title': 'Power dialer and campaigns', 'icon': ico('M13 2L4 14h7l-1 8 9-12h-7z'),
     'desc': 'Create a campaign and change its settings and leads, run it from the call screen, log outcomes, leave voicemail drops and track its results.'},
    {'slug': 'parallel-dialer', 'title': 'Parallel dialer', 'icon': ico('M12 3l9 5-9 5-9-5zM3 13l9 5 9-5'),
     'desc': 'Ring several leads at once and talk to the first who answers: choose the lines, re-dial cut leads, leave voicemail drops and see why a session paused.'},
    {'slug': 'incoming-calls', 'title': 'Incoming calls and workflows', 'icon': ico(PHONE + 'M15 3v6h6M21 3l-6 6'),
     'desc': 'Build a workflow, set business hours and holidays, add a phone menu, forward calls and set up voicemail, pause a number, and find out why a call didn\'t ring you.'},
    {'slug': 'phone-numbers', 'title': 'Phone numbers', 'icon': ico('M5 9h14M5 15h14M10 3L8 21M16 3l-2 18'),
     'desc': 'Buy or port a number, share it with your team, set its caller ID and call preferences, and delete it.'},
    {'slug': 'messaging', 'title': 'Messaging', 'icon': ico('M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM8 9h8M8 13h5'),
     'desc': 'Register for SMS in the US, send and receive SMS, and work your conversations in the Inbox.'},
    {'slug': 'ai-agents', 'title': 'AI voice agents', 'icon': ico('M12 8V4H8M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM2 14h1M21 14h1M9 13v2M15 13v2'),
     'desc': 'Set up an AI agent that answers your calls from a few questions, a template or your own words, give it your help docs, test it, put it on a number, and read its calls and minutes.'},
    {'slug': 'recordings-transcripts', 'title': 'Recordings and transcripts', 'icon': ico('M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2'),
     'desc': 'Turn on call recording and transcripts for a number or a campaign, pause a recording during a call, play, read, share or download it, and why a call has none.'},
    {'slug': 'call-scoring', 'title': 'Call scoring and coaching', 'icon': ico('M12 14l4-4M3.3 19a10 10 0 1 1 17.4 0'),
     'desc': 'Turn on AI call scoring, read a call\'s score and coaching, build scorecards from templates, and fill them in with rules or Analyze call.'},
    {'slug': 'contacts-lists', 'title': 'Contacts and lists', 'icon': ico('M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M20 8v6M23 11h-6'),
     'desc': 'Add, import, search and delete contacts, read a contact\'s page, log outside calls, build lists for campaigns and keep a Do Not Call list.'},
    {'slug': 'team', 'title': 'Team and permissions', 'icon': ico('M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'),
     'desc': 'Invite and remove users, choose what each role can do, build custom roles and teams, transfer ownership and switch workspace.'},
    {'slug': 'analytics', 'title': 'Dashboard, analytics and Live', 'icon': ico('M4 20V10M10 20V4M16 20v-7M22 20H2'),
     'desc': 'Read the Dashboard\'s tabs, number health and the team leaderboard, watch calls on Live and a TV wallboard, and set goals and the weekly digest.'},
    {'slug': 'billing', 'title': 'Billing and plans', 'icon': ico('M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM2 10h20M6 15h4'),
     'desc': 'Plans and seats, and adding credits for calls.'},
    {'slug': 'compliance', 'title': 'Compliance center', 'icon': ico('M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4'),
     'desc': 'Verify a number where a country asks, and register your business, caller ID name and numbers with US carriers.'},
    {'slug': 'crm-integrations', 'title': 'CRM integrations', 'icon': ICON_CRM,
     'desc': 'Connect Attio, HubSpot, Pipedrive, HighLevel, Clio, Freshsales, Instantly, ActiveCampaign, Capsule, Close, Jobber or lemlist to log every call on the right record, and Slack to post calls and texts to your team\'s channels.'},
    {'slug': 'ai-tools', 'title': 'Use CallForges from AI tools (MCP)', 'icon': ico('M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9zM19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z'),
     'desc': 'See what AI tools can do, connect Claude or ChatGPT, use an MCP key in Cursor, VS Code, Claude Code or n8n, send SMS from an AI tool, see what it changed, and who can use it.'},
    {'slug': 'account-settings', 'title': 'Account and settings', 'icon': ico('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4.6 9a8 8 0 0 1 1.8-3.1M9 4.4a8 8 0 0 1 6 0M17.6 5.9A8 8 0 0 1 19.4 9M20 12v0M19.4 15a8 8 0 0 1-1.8 3.1M15 19.6a8 8 0 0 1-6 0M6.4 18.1A8 8 0 0 1 4.6 15M4 12v0'),
     'desc': 'Your profile, sign-in, notifications and voicemail greeting.'},
]
ARTICLES = [
    {'p': 'attio', 'name': 'Attio', 'slug': 'attio-integration', 'collection': 'crm-integrations',
     'updated': '22 November 2026', 'iso': '2026-11-22',
     'listing': ("Listed in Attio's app marketplace", 'Install CallForges straight from Attio.', 'https://attio.com/apps/call-forges'),
     'desc': 'Connect Attio, map users, log calls as notes or Calls records, create people for unknown numbers, import people, log past calls and disconnect.'},
    {'p': 'hubspot', 'name': 'HubSpot', 'slug': 'hubspot-integration', 'collection': 'crm-integrations',
     'desc': 'Connect HubSpot, map users to owners, log calls as HubSpot calls or notes, create contacts for unknown numbers, import contacts, log past calls and disconnect.'},
    {'p': 'pipedrive', 'name': 'Pipedrive', 'slug': 'pipedrive-integration', 'collection': 'crm-integrations',
     'desc': 'Connect Pipedrive, map users, log calls as Call activities or notes, create people for unknown numbers, import people, log past calls and disconnect.'},
    {'p': 'highlevel', 'name': 'HighLevel', 'slug': 'highlevel-integration', 'collection': 'crm-integrations',
     'updated': '12 December 2026', 'iso': '2026-12-12',
     'listing': ('Listed in the HighLevel Marketplace', 'Install CallForges straight from HighLevel.', 'https://marketplace.gohighlevel.com/integration/6aee33ea48e8c98116e6f4e6'),
     'desc': 'Connect a HighLevel sub-account, map users, log calls in conversations or as notes, tag dispositions, import contacts, log past calls and disconnect.'},
    {'p': 'clio', 'name': 'Clio', 'slug': 'clio-integration', 'collection': 'crm-integrations',
     'updated': '7 November 2026', 'iso': '2026-11-07',
     'desc': 'Connect Clio Manage, map users, log calls as phone calls on contacts and matters, add time entries, log past calls and disconnect.'},
    {'p': 'freshsales', 'name': 'Freshsales', 'slug': 'freshsales-integration', 'collection': 'crm-integrations',
     'updated': '5 December 2026', 'iso': '2026-12-05',
     'desc': 'Connect Freshsales with its address and API key, map users, log calls as notes on contacts, import contacts, log past calls and disconnect.'},
    {'p': 'instantly', 'name': 'Instantly', 'slug': 'instantly-integration', 'collection': 'crm-integrations',
     'updated': '5 December 2026', 'iso': '2026-12-05',
     'desc': "Connect Instantly with an API key, map users, save each call as the lead's last call, import leads who replied, log past calls and disconnect."},
    {'p': 'activecampaign', 'name': 'ActiveCampaign', 'slug': 'activecampaign-integration', 'collection': 'crm-integrations',
     'updated': '12 December 2026', 'iso': '2026-12-12',
     'listing': ('Listed in the ActiveCampaign app marketplace', "See CallForges in ActiveCampaign's app marketplace.", 'https://www.activecampaign.com/apps/callforges-integration'),
     'desc': 'Connect ActiveCampaign with its API URL and key, map users, log calls as contact notes, import contacts, log past calls and disconnect.'},
    {'p': 'capsule', 'name': 'Capsule', 'slug': 'capsule-integration', 'collection': 'crm-integrations',
     'updated': '5 December 2026', 'iso': '2026-12-05',
     'desc': 'Connect Capsule, map users, log calls in History as Call activities or notes, create people for unknown numbers, import people, log past calls and disconnect.'},
    {'p': 'close', 'name': 'Close', 'slug': 'close-integration', 'collection': 'crm-integrations',
     'updated': '12 December 2026', 'iso': '2026-12-12',
     'desc': "Connect Close, map users, log calls as calls or notes on the contact's lead, create contacts for unknown numbers, import contacts, log past calls and disconnect."},
    {'p': 'jobber', 'name': 'Jobber', 'slug': 'jobber-integration', 'collection': 'crm-integrations',
     'updated': '12 December 2026', 'iso': '2026-12-12',
     'desc': 'Connect Jobber, map users, log calls as notes on clients, create clients for unknown numbers, import leads and clients, log past calls and disconnect.'},
    {'p': 'lemlist', 'name': 'lemlist', 'slug': 'lemlist-integration', 'collection': 'crm-integrations',
     'updated': '12 December 2026', 'iso': '2026-12-12',
     'desc': 'Connect lemlist with an API key, map users, log calls as lemlist calls on contacts, import contacts from lists and campaigns, log past calls and disconnect.'},
    {'p': 'slack', 'name': 'Slack', 'slug': 'slack-integration', 'collection': 'crm-integrations',
     'updated': '12 December 2026', 'iso': '2026-12-12',
     'desc': 'Connect Slack, add rules that post missed calls, voicemails, texts, call summaries and AI agent calls to your channels, fix a rule that stopped posting and disconnect.'},
]
for i, a in enumerate(ARTICLES):
    a.update(kind='crm', title=f'{a["name"]} integration', order=i + 1)
    a.setdefault('updated', UPDATED)
    a.setdefault('iso', '2026-10-22')


def load_articles():
    folder = os.path.join(SRC, 'articles')
    if not os.path.isdir(folder):
        return
    for name in sorted(os.listdir(folder)):
        if not name.endswith('.html'):
            continue
        src = open(os.path.join(folder, name)).read()
        m = re.match(r'\s*<!--(.*?)-->', src, re.S)
        if not m:
            raise SystemExit(f'{name}: no metadata comment')
        meta = dict((k.strip(), v.strip()) for k, v in (ln.split(':', 1) for ln in m.group(1).strip().splitlines() if ':' in ln))
        for k in ('collection', 'title', 'desc', 'order'):
            if not meta.get(k):
                raise SystemExit(f'{name}: missing {k}')
        if meta['collection'] not in {c['slug'] for c in COLLECTIONS}:
            raise SystemExit(f'{name}: unknown collection {meta["collection"]}')
        lead = re.search(r'<p class="lead">(.*?)</p>', src, re.S)
        if not lead:
            raise SystemExit(f'{name}: no <p class="lead">')
        ARTICLES.append({'kind': 'page', 'slug': name[:-5], 'collection': meta['collection'], 'title': meta['title'],
                         'desc': meta['desc'], 'order': int(meta['order']),
                         'updated': meta.get('updated', '31 October 2026'), 'iso': meta.get('iso', '2026-10-31'),
                         'lead': lead.group(1).strip(), 'body': src[lead.end():]})


load_articles()
ARTICLES.sort(key=lambda a: ([c['slug'] for c in COLLECTIONS].index(a['collection']), a['order']))

SHOT_FOR_SECTION = {
    'connect': [('connect', '{n} before it is connected: click Connect.'), ('connection', 'The Connection tab after connecting {n}.')],
    'map-users': [('map-users', 'Map users: match each CallForges user to their {n} {m}.')],
    'logging': [('settings-workflow', 'Settings → Workflow: choose what each kind of call becomes in {n}.')],
    'unknown': [('settings-general', 'Settings → General: unknown numbers, Contacts and what each entry includes.')],
    'contacts': [('contacts', 'The Contacts tab: your {n} {r} with a phone number, ready to import.')],
    'past-calls': [('log-past-calls', 'Log past calls: pick how far back, then confirm.')],
    'activity': [('activity', 'Activity: what happened to each call in {n}.')],
    'disconnect': [('disconnect', 'The Disconnect confirmation.')],
}
MEMBER = {'attio': 'member', 'hubspot': 'owner', 'pipedrive': 'user', 'highlevel': 'user', 'clio': 'user',
          'freshsales': 'user', 'instantly': 'member', 'activecampaign': 'user', 'capsule': 'user',
          'close': 'user', 'jobber': 'user', 'lemlist': 'user'}
RECORDS = {'attio': 'people', 'hubspot': 'contacts', 'pipedrive': 'people', 'highlevel': 'contacts', 'clio': 'contacts',
           'freshsales': 'contacts', 'instantly': 'leads', 'activecampaign': 'contacts', 'capsule': 'people',
           'close': 'contacts', 'jobber': 'leads and clients', 'lemlist': 'contacts'}


def png_size(path):
    with open(path, 'rb') as f:
        head = f.read(24)
    return struct.unpack('>II', head[16:24])


def figure(name, text):
    w, h = png_size(os.path.join(SHOTS, name))
    return f'<figure><a href="/help/img/{name}" target="_blank" rel="noopener" title="Open full size"><img src="/help/img/{name}" alt="{html.escape(text)}" width="{w}" height="{h}" style="max-width:min(100%,{min(int(w) // 2, 680)}px)" loading="lazy" decoding="async"></a><figcaption>{html.escape(text)}</figcaption></figure>'


def shot_figures(sec, slug):
    def render(m):
        name, text = m.group(1), ' '.join(html.unescape(m.group(2)).split())
        if not os.path.exists(os.path.join(SHOTS, name)):
            raise SystemExit(f'{slug}: missing screenshot help/img/{name}')
        used_images.add(name)
        return figure(name, text)
    return re.sub(r'<figure data-shot="([^"]+)">(.*?)</figure>', render, sec, flags=re.S)


# Bing flags a <title> over 70 characters ("Title too long"), and Google cuts it at about 60. Keep the site name
# only while it fits: the long suffix, then the short one, then none (og:site_name still names CallForges).
TITLE_MAX = 70


def page_title(name, suffix):
    for s in (suffix, ' | CallForges', ''):
        if len(name + s) <= TITLE_MAX:
            return name + s
    return name


def head(title, desc, path, ld, image=None):
    url = SITE + path
    image = image or SITE + '/og-image.png?v=2'
    t, d = html.escape(title), html.escape(desc)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="theme-color" content="#0b0d12">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index, follow">
<meta property="og:type" content="article">
<meta property="og:site_name" content="CallForges">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="{image}">
<link rel="icon" href="/favicon.ico?v=2" sizes="32x32">
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<link rel="stylesheet" href="/site.css?v=5">
<link rel="stylesheet" href="/help/help.css?v=2">
<script type="application/ld+json">{json.dumps(ld, separators=(",", ":"))}</script>
</head>
'''


def crumbs(items):
    lis = ''.join(f'<li><a href="{u}">{html.escape(n)}</a></li>' if u else f'<li aria-current="page">{html.escape(n)}</li>' for n, u in items)
    return f'<nav class="help-crumbs" aria-label="Breadcrumb"><ol>{lis}</ol></nav>\n'


def breadcrumb_ld(items):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE + (u or '')} for i, (n, u) in enumerate(items)]}


def write(rel, text):
    path = os.path.join(REPO, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w').write(text)


STILL_HOME = '''<div class="stillhelp"><p><strong>Still need help?</strong>Write to us at hello@callforges.com and a person on our team will answer.</p><a class="btn btn-primary btn-sm" href="https://cal.com/callforges-team-0qqrr3/30min" target="_blank" rel="noopener">Book a call</a></div>
'''
STILL = '''<div class="stillhelp"><p><strong>Still need help?</strong>Ask our AI assistant. If it can't help, a person on our team will answer.</p><a class="btn btn-primary btn-sm" href="/help#ask">Ask AI</a></div>
'''
COLL = {c['slug']: c for c in COLLECTIONS}
IN_COLL = {c['slug']: [a for a in ARTICLES if a['collection'] == c['slug']] for c in COLLECTIONS}
LISTED = [c for c in COLLECTIONS if IN_COLL[c['slug']]]


def count(k):
    return f'{k} article' if k == 1 else f'{k} articles'


SUGGESTED = ['What does the free trial include?', 'How does the parallel dialer work?', 'How do I connect HubSpot?',
             'How much does CallForges cost?', 'How do I connect Attio?', 'How do I connect Pipedrive?',
             'Can I port my number to CallForges?', 'How do I buy a phone number?', 'How do I invite my team?',
             'How does the power dialer work?', 'Can I record my calls?', 'How do I transfer a call?',
             'How do I route incoming calls?', 'How are calls charged?']
SEND = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 14.5v-11M4.5 8L9 3.5 13.5 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
chips = ''.join(f'<li><button class="ask-chip" type="button">{html.escape(q)}</button></li>' for q in SUGGESTED[:4])
pool = html.escape(json.dumps(SUGGESTED))
ASK = f'''<section class="help-hero" id="ask" aria-labelledby="help-hero-h">
<div class="wrap ask">
<h1 id="help-hero-h">How can we help you?</h1>
<form class="ask-box" id="askForm">
{SPARKLE}
<input id="askInput" name="q" type="text" placeholder="Ask a question about CallForges…" aria-label="Ask a question about CallForges" autocomplete="off" maxlength="1000" enterkeyhint="send">
<button class="ask-send" type="submit" aria-label="Send">{SEND}</button>
</form>
<div class="ask-start" id="askStart">
<ul class="ask-chips" aria-label="Suggested questions" data-pool="{pool}">{chips}</ul>
</div>
<div class="ask-thread" id="askThread" aria-live="polite" aria-label="Conversation" hidden></div>
<form class="ask-person" id="askPerson" aria-labelledby="askPersonH" novalidate hidden>
<h2 id="askPersonH">Talk to a person</h2>
<p class="ask-person-lead">Leave your e-mail and a person from our team will write back.</p>
<div class="ask-row">
<div class="ask-field"><label for="askEmail">E-mail</label><input id="askEmail" name="email" type="email" autocomplete="email" placeholder="name@company.com" required><p class="ask-err" id="askEmailErr" hidden></p></div>
<div class="ask-field"><label for="askPhone">Phone <span>(optional)</span></label><input id="askPhone" name="phone" type="tel" autocomplete="tel" placeholder="+1 415 555 0134"><p class="ask-err" id="askPhoneErr" hidden></p></div>
</div>
<div class="ask-field"><label for="askQuestion">What do you need help with?</label><textarea id="askQuestion" name="question" rows="4" maxlength="2000" required></textarea><p class="ask-err" id="askQuestionErr" hidden></p></div>
<button class="btn btn-primary" type="submit">Send</button>
<p class="ask-err" id="askSendErr" role="alert" hidden></p>
</form>
</div>
</section>
'''

MAGNIFIER = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.5 12.5 16 16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
INDEX = json.dumps([{'t': a['title'], 'd': a['desc'], 'c': COLL[a['collection']]['title'], 'u': f'/help/articles/{a["slug"]}'} for a in ARTICLES],
                   ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
HERO = f'''<section class="help-hero" aria-labelledby="help-hero-h">
<div class="wrap ask">
<h1 id="help-hero-h">How can we help you?</h1>
<form class="ask-box" id="searchForm" role="search">
{MAGNIFIER}
<input id="searchInput" name="q" type="search" placeholder="Search help articles…" aria-label="Search help articles" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-controls="searchResults">
<button class="ask-send" type="submit" aria-label="Search">{SEND}</button>
</form>
<ul class="article-list search-results" id="searchResults" aria-label="Matching articles" hidden></ul>
<p class="search-empty" id="searchEmpty" role="status" hidden>No article matches that yet. <a href="mailto:hello@callforges.com">Email support</a> and a person will answer.</p>
<script type="application/json" id="helpIndex">{INDEX}</script>
</div>
</section>
'''

# /help
cards = ''.join(f'<a class="collection" href="/help/collections/{c["slug"]}"><span class="ico" aria-hidden="true">{c["icon"]}</span><h2>{c["title"]}</h2><p class="desc">{html.escape(c["desc"])}</p><span class="count">{count(len(IN_COLL[c["slug"]]))}</span></a>' for c in LISTED)
write('help.html', head('CallForges Help Center', 'Guides for CallForges: calls, the power and parallel dialers, phone numbers, workflows, your team, billing and CRM integrations.', '/help',
                        {'@context': 'https://schema.org', '@graph': [breadcrumb_ld([('Home', '/'), ('Help Center', '/help')])]})
      + body_top + '<main id="main">\n' + (ASK if ASSISTANT_LIVE else HERO) + '<div class="wrap help-home">\n'
      + f'<div class="collections">{cards}</div>\n'
      + STILL_HOME + '</div>\n</main>' + home_end)

# /help/collections/<slug>
def crm_icon(slug):
    crm = slug[:-len('-integration')] if slug.endswith('-integration') else ''
    if not crm or not os.path.exists(os.path.join(REPO, 'help', 'img', 'crm', f'{crm}.png')):
        return ''
    return f'<img class="art-icon" src="/help/img/crm/{crm}.png" alt="" width="32" height="32" loading="lazy" decoding="async">'

for c in LISTED:
    arts = IN_COLL[c['slug']]
    c_items = [('All collections', '/help'), (c['title'], None)]
    lis = ''.join(f'<li><a href="/help/articles/{a["slug"]}">{crm_icon(a["slug"])}<div><strong>{html.escape(a["title"])}</strong><span>{html.escape(a["desc"])}</span></div><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="#5f6677" stroke-width="1.6" stroke-linecap="round"/></svg></a></li>' for a in arts)
    write(f'help/collections/{c["slug"]}.html',
          head(page_title(c['title'], ' | CallForges Help Center'), c['desc'], f'/help/collections/{c["slug"]}',
               {'@context': 'https://schema.org', '@graph': [breadcrumb_ld([('Help Center', '/help'), (c['title'], f'/help/collections/{c["slug"]}')])]})
          + body_top + '<main id="main">\n' + '<div class="help-main">\n' + crumbs(c_items)
          + f'<div class="collection-head"><h1>{c["title"]}</h1><p>{c["desc"]} {count(len(arts))}.</p></div>\n'
          + f'<ul class="article-list">{lis}</ul>\n' + STILL + '</div>\n</main>' + body_end)

# articles
used_images = set()
ARROW = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="#5f6677" stroke-width="1.6" stroke-linecap="round"/></svg>'
SLUGS = {a['slug'] for a in ARTICLES}


STORE_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>'


def listing_card(listing):
    if not listing:
        return ''
    title, note, url = listing
    return (f'<a class="listing" href="{html.escape(url)}"><span class="listing-icon">{STORE_ICON}</span>'
            f'<span class="listing-text"><strong>{html.escape(title)}</strong><span>{html.escape(note)}</span></span>'
            f'<span class="listing-go">View listing{ARROW}</span></a>\n')


def crm_body(a):
    src = open(os.path.join(SRC, f'{a["p"]}.html')).read()
    lead = re.search(r'<p class="legal-meta">.*?</p>\s*<p>(.*?)</p>', src, re.S).group(1)
    return lead, src[src.index('<h2 id="before">'):src.index('<h2 id="help">')]


for a in ARTICLES:
    lead, body = crm_body(a) if a['kind'] == 'crm' else (a['lead'], a['body'])
    for ref in re.findall(r'href="/help/articles/([^"#]+)', body):
        if ref not in SLUGS:
            raise SystemExit(f'{a["slug"]}: links to missing article {ref}')
    sections = re.split(r'(?=<h2 id=")', body)
    out, toc = [], []
    for sec in sections:
        if not sec.strip():
            continue
        sid = re.match(r'<h2 id="([^"]+)">', sec).group(1)
        sec = re.sub(r'<h2 id="([^"]+)">\d+\. ', r'<h2 id="\1">', sec, count=1)
        title = re.search(r'<h2 id="[^"]+">(.*?)</h2>', sec).group(1)
        toc.append(f'<li><a href="#{sid}">{title}</a></li>')
        figs = ''
        for view, cap in (SHOT_FOR_SECTION.get(sid, []) if a['kind'] == 'crm' else []):
            name = f'{a["p"]}-{view}.png'
            shot = os.path.join(SHOTS, name)
            if os.path.exists(shot):
                used_images.add(name)
                figs += figure(name, cap.format(n=a['name'], m=MEMBER[a['p']], r=RECORDS[a['p']])) + '\n'
        out.append(shot_figures(sec, a['slug']).rstrip() + '\n' + figs)
    c = COLL[a['collection']]
    others = [o for o in IN_COLL[a['collection']] if o is not a][:6]
    rel = ''.join(f'<li><a href="/help/articles/{o["slug"]}">{html.escape(o["title"])}{ARROW}</a></li>' for o in others)
    related = f'<section class="related" aria-labelledby="related-h"><h2 id="related-h">Related articles</h2><ul>{rel}</ul></section>\n' if rel else ''
    path = f'/help/articles/{a["slug"]}'
    items = [('All collections', '/help'), (c['title'], f'/help/collections/{c["slug"]}'), (a['title'], None)]
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'TechArticle', 'headline': a['title'], 'description': a['desc'], 'dateModified': a['iso'],
         'author': {'@type': 'Organization', 'name': 'CallForges'}, 'publisher': {'@type': 'Organization', 'name': 'CallForges', 'logo': {'@type': 'ImageObject', 'url': SITE + '/logo.png'}}, 'mainEntityOfPage': SITE + path},
        breadcrumb_ld([('Help Center', '/help'), (c['title'], f'/help/collections/{c["slug"]}'), (a['title'], path)])]}
    toc_box = f'<nav class="toc" aria-label="In this article"><strong>In this article</strong><ol>{"".join(toc)}</ol></nav>\n' if len(toc) > 1 else ''
    page = (head(page_title(a['title'], ' | CallForges Help Center'), a['desc'], path, ld)
            + body_top + '<main id="main">\n' + '<div class="help-main">\n' + crumbs(items)
            + '<article class="article">\n'
            + f'<h1>{html.escape(a["title"])}</h1>\n<p class="lead">{lead}</p>\n'
            + f'<p class="byline"><img src="/callforge-mark.png" alt="" width="28" height="28">Written by CallForges Support · Updated {a["updated"]}</p>\n'
            + listing_card(a.get('listing'))
            + toc_box
            + absolutize(''.join(out))
            + '</article>\n' + related
            + STILL + '</div>\n</main>' + body_end)
    write(f'help/articles/{a["slug"]}.html', page)

# blog: /blog and /blog/<slug>
BLOG_SRC = os.path.join(REPO, '_blog', 'src')
BLOG_IMG = os.path.join(REPO, 'blog', 'img')
MONTHS = ('January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December')
POSTS = []
for name in sorted(os.listdir(BLOG_SRC)) if os.path.isdir(BLOG_SRC) else []:
    if not name.endswith('.html'):
        continue
    src = open(os.path.join(BLOG_SRC, name)).read()
    m = re.match(r'\s*<!--(.*?)-->', src, re.S)
    meta = dict((k.strip(), v.strip()) for k, v in (ln.split(':', 1) for ln in m.group(1).strip().splitlines() if ':' in ln)) if m else {}
    for k in ('title', 'desc', 'date'):
        if not meta.get(k):
            raise SystemExit(f'_blog/src/{name}: missing {k}')
    if len(meta['desc']) > 160:
        raise SystemExit(f'_blog/src/{name}: desc is longer than 160 characters')
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', meta['date']):
        raise SystemExit(f'_blog/src/{name}: date must be YYYY-MM-DD')
    upd = meta.get('updated', meta['date'])
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', upd) or upd < meta['date']:
        raise SystemExit(f'_blog/src/{name}: updated must be YYYY-MM-DD, on or after date')
    uy, umo, ud = upd.split('-')
    lead = re.search(r'<p class="lead">(.*?)</p>', src, re.S)
    if not lead:
        raise SystemExit(f'_blog/src/{name}: no <p class="lead">')
    y, mo, d = meta['date'].split('-')
    body = src[lead.end():]
    box = re.match(r'\s*(<div class="takeaways">.*?</div>)', body, re.S)
    cover = os.path.exists(os.path.join(BLOG_IMG, name[:-5] + '.png'))
    POSTS.append({'slug': name[:-5], 'title': meta['title'], 'desc': meta['desc'], 'iso': meta['date'], 'mod': upd,
                  'shown': f'{int(d)} {MONTHS[int(mo) - 1]} {y}', 'lead': lead.group(1).strip(),
                  'shown_mod': f'{int(ud)} {MONTHS[int(umo) - 1]} {uy}' if upd != meta['date'] else '',
                  'takeaways': box.group(1) if box else '',
                  'body': body[box.end():] if box else body,
                  'image': f'{SITE}/blog/img/{name[:-5]}.png' if cover else SITE + '/og-image.png?v=2'})


def first_committed(slug):
    try:
        out = subprocess.run(['git', 'log', '--diff-filter=A', '--format=%ct', '--', f'_blog/src/{slug}.html'],
                             cwd=REPO, capture_output=True, text=True).stdout.split()
    except OSError:
        out = []
    return int(out[-1]) if out else 1e11 + os.path.getmtime(os.path.join(BLOG_SRC, slug + '.html'))


POSTS.sort(key=lambda p: p['title'])
POSTS.sort(key=lambda p: first_committed(p['slug']), reverse=True)
POSTS.sort(key=lambda p: p['iso'], reverse=True)
POST_SLUGS = {p['slug'] for p in POSTS}
TRY = '''<div class="stillhelp"><p><strong>Try CallForges free for 14 days</strong>A free local number, 50 inbound and 50 outbound minutes. No card required to start.</p><a class="btn btn-primary btn-sm" href="https://app.callforges.com/signup">Start Free Trial</a></div>
'''
BLOG_DESC = 'Practical guides for sales teams that call: power and parallel dialers, caller ID, calling rules and more conversations per hour.'
PUBLISHER = {'@type': 'Organization', 'name': 'CallForges', 'logo': {'@type': 'ImageObject', 'url': SITE + '/logo.png'}}


def blog_figures(body, slug):
    def render(m):
        name, text = m.group(1), ' '.join(html.unescape(m.group(2)).split())
        if not os.path.exists(os.path.join(BLOG_IMG, name)):
            raise SystemExit(f'_blog/src/{slug}.html: missing image blog/img/{name}')
        if not text:
            raise SystemExit(f'_blog/src/{slug}.html: image {name} needs a caption')
        w, h = png_size(os.path.join(BLOG_IMG, name))
        cap = min(int(w) // 2, 480 if h > w else 680)
        return f'<figure><a href="/blog/img/{name}" target="_blank" rel="noopener" title="Open full size" style="display:block;cursor:zoom-in"><img src="/blog/img/{name}" alt="{html.escape(text)}" width="{w}" height="{h}" style="max-width:min(100%,{cap}px);margin-inline:auto" loading="lazy" decoding="async"></a><figcaption>{html.escape(text)}</figcaption></figure>'
    return re.sub(r'<figure data-img="([^"]+)">(.*?)</figure>', render, body, flags=re.S)


# The /blog topic of a post: its `category:` line, else its topic's Area in _blog/plan.md, else its `kicker:`.
BLOG_TOPICS = {'calling': 'Dialers and calling', 'voice agents': 'AI voice agents', 'sms': 'Texting', 'messaging': 'Texting',
               'workflows': 'Call routing', 'numbers': 'Numbers and caller ID', 'reliability': 'Numbers and caller ID'}

# One hub page per /blog topic, at /blog/topics/<topic id>, in this order on /blog. A topic without an entry here
# stops the build: write its h1, its meta description (160 characters at most) and an intro of 80 to 150 words.
BLOG_HUBS = {
    'Dialers and calling': {
        'h1': 'Dialers and outbound calling',
        'desc': 'Guides to dialers: how power, parallel and auto dialers work, how to set up a calling campaign, fixes for dropped calls, and what a dialer costs.',
        'intro': ("Dialing by hand means waiting: for the next number to ring, for a voicemail greeting to end, for a lead "
                  "who never picks up. A dialer gives that time back. A power dialer rings one contact after another and "
                  "dials the next the moment you hang up. A parallel dialer rings several contacts at once and puts you "
                  "through to the first person who answers. Which one suits you depends on your list, your team and how "
                  "many conversations you need in a day. Start with how each dialer works. Then set up campaigns, retries "
                  "and call recording in CallForges, fix dropped calls and burned numbers, see how law firms, "
                  "insurance agents and nonprofits use a dialer, and find out what one really costs before you buy.")},
    'Call routing': {
        'h1': 'Call routing, phone menus and missed calls',
        'desc': 'Guides to call routing: ring the right people, build a phone menu, text back missed calls, write voicemail greetings, and route calls by industry.',
        'intro': ("A call that rings the wrong phone, or nobody's, can cost you the customer. Call routing decides who "
                  "answers. In CallForges every number has its own workflow: ring users or teams in the order you choose, "
                  "follow your business hours, holidays and special dates, offer a phone menu, hold callers in a queue "
                  "with music, forward to a mobile, take a voicemail, or text the caller back when a call is missed. After "
                  "hours it can hand the call to the AI agent. These guides explain call routing, phone menus and missed "
                  "call text back, show how to set each one up, give you voicemail greetings to record today, and fix the "
                  "phone menu callers hate. Repair shops, dealerships, funeral homes and accounting firms each get a "
                  "setup of their own.")},
    'AI voice agents': {
        'h1': 'AI voice agents and AI receptionists',
        'desc': 'Guides to AI voice agents and AI receptionists: how they answer your calls, how to set one up, how to fix wrong answers, and what they cost.',
        'intro': ("Calls that come in at night, at the weekend or while the whole team is on the phone often go "
                  "unanswered, and the caller rings the next business on the list. An AI voice agent picks up those calls "
                  "in a natural voice, at any hour, in more than 30 languages. It answers only from the documents you give "
                  "it, tells callers it is an automated assistant, and hands the call to your team or books a callback "
                  "when it can't help. These guides explain what an AI receptionist is and when it should answer, walk "
                  "through setting one up in CallForges, and fix two common problems: wrong answers and "
                  "callers who hang up. Then they show how law firms, property managers and HVAC companies use one, and "
                  "what it costs.")},
    'Numbers and caller ID': {
        'h1': 'Phone numbers, caller ID and spam labels',
        'desc': 'Guides to caller ID and number trust: STIR/SHAKEN, call attestation, CNAM, spam labels, registering with the carriers, and keeping your number.',
        'intro': ("If your calls show up as spam, it doesn't matter how good your pitch is. Whether people pick up is "
                  "decided before the phone rings: the network checks who placed the call and signs it with an "
                  "attestation level, and the other person's carrier looks up the name to show and decides whether to warn "
                  "them. These guides explain STIR/SHAKEN, call attestation, CNAM and number reputation in plain words. "
                  "Then they show how to register your business and your caller ID name with the carriers in the "
                  "CallForges Compliance center, which is free, how to check whether a number is flagged, and what to do "
                  "when a new number gets labeled spam. Insurance agents, roofers and marketing agencies each get a guide "
                  "of their own.")},
    'Texting': {
        'h1': 'Business texting and SMS',
        'desc': 'Guides to business texting: two-way SMS, A2P 10DLC registration and its fees, fixes for blocked texts, texting abroad, and texting by industry.',
        'intro': ("A text from your business number is often the fastest way to reach a customer, and the easiest for them "
                  "to answer. Getting it delivered takes more setup than people expect. In the US, carriers block "
                  "business texts sent from numbers that are not registered for A2P 10DLC, so the first job is registering "
                  "your brand and campaign. Then comes the daily work: a shared inbox where the team sees who replied, "
                  "saved replies, signatures, out-of-hours replies, and STOP and START handled for you. These guides "
                  "explain two-way texting and 10DLC, walk through the registration form field by field, cover what "
                  "registration costs and how long it takes, fix the error that blocks unregistered numbers, and show how "
                  "to text customers abroad. Recruiters, property managers and law firms get guides of their own.")},
    'Alternatives': {
        'h1': 'Business phone system alternatives',
        'desc': 'Side-by-side looks at the phone systems and answering services teams switch from, with prices from each company\'s own pages, and our pick.',
        'intro': ("If you are reading this, your phone system has probably stopped fitting. The bill grew faster than the "
                  "team, the dialer you need costs extra, or you pay for an answering service on top of the phones. Each "
                  "guide here takes one product teams often move away from and puts it next to CallForges and the other "
                  "options worth a look. Prices, plans and limits come from each company's own public pages, linked so "
                  "you can check them yourself on the day you read. We make CallForges, so it comes first in every table, "
                  "and each guide says why we believe it is the better pick for a small team. Read the one for the system "
                  "you use today, then try CallForges free for 14 days on your own calls before you move a number.")},
    "Buyer's guide": {
        'h1': "Buyer's guides: the best dialers, phone systems and AI agents",
        'desc': 'Our picks for the best power dialer, business phone system, AI receptionist and AI voice agent for small teams, with every rival\'s prices linked.',
        'intro': ("Buying a phone system is easy to get wrong, because the price on the plan page leaves out what you add "
                  "later: a dialer, more numbers, more minutes, AI answering. Each buyer's guide here compares the options "
                  "for one job: a power dialer for cold calling, a dialer for insurance agents, a phone system for a small "
                  "business, an AI receptionist and an AI voice agent. Every fact about another product comes from that "
                  "company's own public page and is linked, so you can check it before you decide. We make CallForges, "
                  "so it is first on every list, and each guide explains why we believe it is the best choice for a small "
                  "team. Pick the guide for the job you need done, then try CallForges free for 14 days.")},
}
INDUSTRY_HUB = {
    'name': 'By industry', 'slug': 'industries',
    'h1': 'Calling and texting by industry',
    'desc': 'How law firms, insurance agents, contractors, property managers, dealerships and more call, text and answer the phone, one guide per market.',
    'intro': ("Every trade loses calls in its own way. A law firm misses the potential client who calls at nine at night. "
              "A roofer is on a ladder when the phone rings. A property manager answers the same tenant questions over "
              "and over, and an insurance agent's number gets labeled spam halfway through a lead list. These guides "
              "take one market at a time: how its people call and text, what goes wrong, the rules it works under, and "
              "how to set up CallForges for it with call routing, the dialer, texting and the AI voice agent. Find your "
              "industry below. If yours isn't listed yet, start with the guide closest to how your team works.")}
HUB_BANNED = re.compile(r'[\u2013\u2014]|\b(seamless|unlock|leverag|game-changer|revolutioni[sz]|robust|cutting-edge)', re.I)


def plan_tables():
    """From _blog/plan.md: each slug's Area and Kind (A to E) and, for a D post, its market. The Topics table
    gives all three; the Queue and Priority tables add the Kind of slugs it lacks (a Comparison is E)."""
    path = os.path.join(REPO, '_blog', 'plan.md')
    text = open(path).read() if os.path.exists(path) else ''
    tables = {name.strip(): body for name, _, body in (s.partition('\n') for s in re.split(r'^## ', text, flags=re.M)[1:])}
    areas, kinds, markets = {}, {}, {}
    for line in tables.get('Topics', '').splitlines():
        cols = [c.strip() for c in line.split('|')]
        if len(cols) < 10 or not cols[1].isdigit():
            continue
        for kind, cell in zip('ABCDE', cols[4:9]):
            market = re.search(r'\(([^)]+)\)', cell)
            for slug in re.findall(r'`([a-z0-9-]+)`', cell):
                areas[slug], kinds[slug] = cols[3], kind
                if kind == 'D' and market:
                    markets[slug] = market.group(1)
    for name in ('Queue', 'Priority'):
        head_cols = []
        for line in tables.get(name, '').splitlines():
            cols = [c.strip() for c in line.split('|')]
            if 'Kind' in cols and 'Slug' in cols:
                head_cols = cols
            elif head_cols and len(cols) == len(head_cols):
                kind = {'Comparison': 'E'}.get(cols[head_cols.index('Kind')], cols[head_cols.index('Kind')])
                for slug in re.findall(r'`([a-z0-9-]+)`', cols[head_cols.index('Slug')]):
                    if kind in HUB_KINDS:
                        kinds.setdefault(slug, kind)
    return areas, kinds, markets


def post_kind(p, meta):
    """The plan's Kind, else the post's own `kind:` line, else what the slug says: a comparison ("<X> alternatives",
    "best <X>", "<X> vs <Y>", README section 5) is E and a "what is" post is A. None when it can't be told."""
    kind = KINDS.get(p['slug']) or meta.get('kind', '').upper()
    if kind in HUB_KINDS:
        return kind
    if re.search(r'-alternatives$|^best-|-vs-', p['slug']):
        return 'E'
    return 'A' if p['slug'].startswith('what-is-') else None


HUB_KINDS = {'A': 'Start here', 'B': 'Set it up', 'C': 'Fix a problem', 'D': 'For your industry', 'E': 'Costs, rules and buying'}
AREAS, KINDS, MARKETS = plan_tables()
for p in POSTS:
    src = open(os.path.join(BLOG_SRC, p['slug'] + '.html')).read()
    meta = dict((k.strip(), v.strip()) for k, v in (ln.split(':', 1) for ln in src[:src.index('-->')].splitlines() if ':' in ln))
    key = meta.get('category') or AREAS.get(p['slug']) or meta.get('kicker') or ''
    p['topic'] = BLOG_TOPICS.get(key.lower(), key or 'Guides')
    p['topic_id'] = re.sub(r'[^a-z0-9]+', '-', p['topic'].lower().replace("'", '')).strip('-')
    p['kind'] = post_kind(p, meta)
    p['market'] = meta.get('market') or MARKETS.get(p['slug']) if p['kind'] == 'D' else None
    p['minutes'] = max(1, round(len(re.sub(r'<[^>]+>', ' ', p['body']).split()) / 220))
    p['cover'] = p['image'].replace(SITE, '')


def checked_hub(hub):
    for k in ('h1', 'desc', 'intro'):
        if not hub.get(k):
            raise SystemExit(f'blog topic "{hub["name"]}" has no hub {k}: add it to BLOG_HUBS in _help/build.py')
    words = len(hub['intro'].split())
    if not 80 <= words <= 150:
        raise SystemExit(f'blog hub "{hub["name"]}": the intro has {words} words, it needs 80 to 150')
    if len(hub['desc']) > 160:
        raise SystemExit(f'blog hub "{hub["name"]}": desc is longer than 160 characters')
    bad = HUB_BANNED.search(' '.join((hub['h1'], hub['desc'], hub['intro'])))
    if bad:
        raise SystemExit(f'blog hub "{hub["name"]}": "{bad.group(0)}" is not allowed (README section 6)')
    return hub


HUBS = []
TOPICS = {p['topic'] for p in POSTS}
for topic in [t for t in BLOG_HUBS if t in TOPICS] + sorted(TOPICS - set(BLOG_HUBS)):
    in_topic = [p for p in POSTS if p['topic'] == topic]
    groups = [(HUB_KINDS[k], [p for p in in_topic if p['kind'] == k]) for k in HUB_KINDS]
    HUBS.append(checked_hub({**BLOG_HUBS.get(topic, {}), 'name': topic, 'slug': in_topic[0]['topic_id'], 'posts': in_topic,
                             'groups': groups + [('More guides', [p for p in in_topic if not p['kind']])]}))
MARKET_POSTS = [p for p in POSTS if p['market']]
if MARKET_POSTS:
    HUBS.append(checked_hub({**INDUSTRY_HUB, 'posts': MARKET_POSTS,
                             'groups': [(m, [p for p in MARKET_POSTS if p['market'] == m]) for m in sorted({p['market'] for p in MARKET_POSTS})]}))
IN_HUB = {p['slug'] for h in HUBS for p in h['posts']}
no_hub = [p['slug'] for p in POSTS if p['slug'] not in IN_HUB]
no_market = [p['slug'] for p in POSTS if p['kind'] == 'D' and not p['market']]
if no_hub:
    print('WARNING: posts in no blog hub:', ', '.join(no_hub))
if no_market:
    print('WARNING: market posts (kind D) with no market, left off /blog/topics/industries:', ', '.join(no_market),
          '(give the post a `market:` line, or its plan row a market)')
print('blog hubs:', ', '.join(f'{h["slug"]} {len(h["posts"])}' for h in HUBS),
      '| kind unknown:', ', '.join(p['slug'] for p in POSTS if not p['kind']) or 'none')


def hub_list(posts):
    return '<ul class="article-list">' + ''.join(
        f'<li><a href="/blog/{p["slug"]}"><div><strong>{html.escape(p["title"])}</strong><span>{html.escape(p["desc"])}</span></div>{ARROW}</a></li>'
        for p in posts) + '</ul>'


def blog_meta(p):
    return f'<time datetime="{p["iso"]}">{p["shown"]}</time><span aria-hidden="true">·</span><span>{p["minutes"]} min read</span>'


def blog_card(p, featured):
    return (f'<li class="bc" data-topic="{p["topic_id"]}"{" data-featured hidden" if featured else ""}><a href="/blog/{p["slug"]}">'
            f'<img src="{p["cover"]}" alt="" width="1200" height="630" loading="lazy" decoding="async">'
            f'<div class="bc-body"><p class="b-topic">{html.escape(p["topic"])}</p><h3>{html.escape(p["title"])}</h3>'
            f'<p class="bc-desc">{html.escape(p["desc"])}</p><p class="b-meta">{blog_meta(p)}</p></div></a></li>')


BLOG_HERO = f'''<section class="bh" aria-labelledby="blog-h"><div class="wrap">
<p class="bh-kick">Guides for teams that call</p>
<h1 id="blog-h">The CallForges Blog</h1>
<p class="bh-lede">{BLOG_DESC}</p>
<div class="bh-cta"><a class="btn btn-primary" href="https://app.callforges.com/signup">Start Free Trial</a><span>14-day free trial · No card required</span></div>
</div></section>
'''
blog_list = ''
if POSTS:
    top = POSTS[0]
    topics = sorted({(p['topic'], p['topic_id']) for p in POSTS})
    chips = ''.join(f'<button type="button" data-topic="{i}" aria-pressed="false">{html.escape(t)}</button>' for t, i in topics)
    blog_list = (f'<section class="wrap bf-wrap" id="blogFeatured" aria-label="Latest post"><a class="bf" href="/blog/{top["slug"]}">'
                 f'<img src="{top["cover"]}" alt="" width="1200" height="630" decoding="async" fetchpriority="high">'
                 f'<div class="bf-body"><p class="b-topic">Latest · {html.escape(top["topic"])}</p><h2>{html.escape(top["title"])}</h2>'
                 f'<p class="bf-desc">{html.escape(top["desc"])}</p><p class="b-meta">{blog_meta(top)}</p></div></a></section>\n'
                 '<section class="wrap bl" aria-labelledby="blog-all-h"><h2 id="blog-all-h">Browse all posts</h2>\n'
                 f'<div class="bt" id="blogTopics" role="group" aria-label="Filter posts by topic" hidden><button type="button" data-topic="all" aria-pressed="true">All posts</button>{chips}</div>\n'
                 f'<ul class="bg" id="blogGrid">{"".join(blog_card(p, p is top) for p in POSTS)}</ul>\n'
                 '<p class="bl-status" id="blogStatus" role="status"></p>\n'
                 '<div class="bl-more"><button class="btn btn-ghost" type="button" id="blogMore" hidden>Show more posts</button></div>\n</section>\n')
HUB_NAV = ('<nav class="wrap hub-nav" aria-labelledby="blog-hubs-h"><h2 id="blog-hubs-h">Read by topic</h2><ul>'
           + ''.join(f'<li><a href="/blog/topics/{h["slug"]}">{html.escape(h["name"])} <span>{len(h["posts"])} posts</span></a></li>' for h in HUBS)
           + '</ul></nav>\n')
BLOG_CTA = '''<section class="wrap bcta-wrap"><div class="bcta"><div><h2>Try CallForges free for 14 days</h2><p>A free local number, 50 inbound and 50 outbound minutes. No card required to start.</p></div><a class="btn btn-primary" href="https://app.callforges.com/signup">Start Free Trial</a></div></section>
'''
write('blog.html', head('CallForges Blog', BLOG_DESC, '/blog',
                        {'@context': 'https://schema.org', '@graph': [
                            {'@type': 'Blog', 'name': 'CallForges Blog', 'url': SITE + '/blog', 'publisher': PUBLISHER,
                             'blogPost': [{'@type': 'BlogPosting', 'headline': p['title'], 'url': f'{SITE}/blog/{p["slug"]}', 'datePublished': p['iso']} for p in POSTS]},
                            breadcrumb_ld([('Home', '/'), ('Blog', '/blog')])]}).replace('</head>', '<link rel="stylesheet" href="/blog.css?v=3">\n</head>')
      + site_top + '<main id="main" class="blog-home">\n' + BLOG_HERO + HUB_NAV + blog_list + BLOG_CTA + '</main>'
      + body_end.replace('</body>', '<script src="/blog.js?v=1" defer></script>\n</body>'))

for p in POSTS:
    for ref in re.findall(r'href="/blog/([^"#]+)', p['body']):
        if ref not in POST_SLUGS:
            raise SystemExit(f'_blog/src/{p["slug"]}.html: links to missing post {ref}')
    for ref in re.findall(r'href="/help/articles/([^"#]+)', p['body']):
        if ref not in SLUGS:
            raise SystemExit(f'_blog/src/{p["slug"]}.html: links to missing help article {ref}')
    body = blog_figures(re.sub(r'(<table\b.*?</table>)', r'<div class="tbl">\1</div>', p['body'], flags=re.S), p['slug'])
    toc = ''.join(f'<li><a href="#{sid}">{t}</a></li>' for sid, t in re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body))
    others = [o for o in POSTS if o is not p][:3]
    rel = ''.join(f'<li><a href="/blog/{o["slug"]}">{html.escape(o["title"])}{ARROW}</a></li>' for o in others)
    related = f'<section class="related" aria-labelledby="related-h"><h2 id="related-h">More from the blog</h2><ul>{rel}</ul></section>\n' if rel else ''
    path = f'/blog/{p["slug"]}'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BlogPosting', 'headline': p['title'], 'description': p['desc'], 'datePublished': p['iso'], 'dateModified': p['mod'],
         'image': p['image'], 'author': {'@type': 'Organization', 'name': 'CallForges'}, 'publisher': PUBLISHER, 'mainEntityOfPage': SITE + path},
        breadcrumb_ld([('Blog', '/blog'), (p['title'], path)])]}
    write(f'blog/{p["slug"]}.html',
          head(page_title(p['title'], ' | CallForges'), p['desc'], path, ld, p['image'])
          + site_top + '<main id="main">\n' + '<div class="help-main">\n' + crumbs([('Blog', '/blog'), (p['title'], None)])
          + '<article class="article">\n'
          + f'<p class="post-topic"><a href="/blog/topics/{p["topic_id"]}">{html.escape(p["topic"])}</a></p>\n'
          + f'<h1>{html.escape(p["title"])}</h1>\n<p class="lead">{p["lead"]}</p>\n'
          + f'<p class="byline"><img src="/callforge-mark.png" alt="" width="28" height="28">CallForges team · {p["shown"]}{" · Updated " + p["shown_mod"] if p["shown_mod"] else ""}</p>\n'
          + (p['takeaways'] + '\n' if p['takeaways'] else '')
          + (f'<nav class="toc" aria-label="In this post"><strong>In this post</strong><ol>{toc}</ol></nav>\n' if toc else '')
          + absolutize(body).strip() + '\n'
          + '</article>\n' + related
          + TRY + '</div>\n</main>' + body_end)

HUB_DIR = os.path.join(REPO, 'blog', 'topics')
for name in os.listdir(HUB_DIR) if os.path.isdir(HUB_DIR) else []:
    if name.endswith('.html') and name[:-5] not in {h['slug'] for h in HUBS}:
        os.remove(os.path.join(HUB_DIR, name))
for h in HUBS:
    path = f'/blog/topics/{h["slug"]}'
    groups = ''.join(f'<section class="hub-group" aria-labelledby="{gid}"><h2 id="{gid}">{html.escape(name)}</h2>{hub_list(posts)}</section>\n'
                     for name, posts, gid in ((n, ps, re.sub(r'[^a-z0-9]+', '-', n.lower()).strip('-')) for n, ps in h['groups']) if posts)
    write(f'blog/topics/{h["slug"]}.html',
          head(page_title(h['h1'], ' | CallForges Blog'), h['desc'], path,
               {'@context': 'https://schema.org', '@graph': [breadcrumb_ld([('Blog', '/blog'), (h['name'], path)])]})
          + site_top + '<main id="main">\n' + '<div class="help-main">\n' + crumbs([('Blog', '/blog'), (h['name'], None)])
          + f'<div class="collection-head hub-head"><h1>{html.escape(h["h1"])}</h1><p>{html.escape(h["intro"])}</p></div>\n'
          + groups + TRY + '</div>\n</main>' + body_end)

TODAY = datetime.date.today().isoformat()


def git_lastmod(rel):
    """The day a top-level page last changed: today while it has uncommitted changes, else its last commit's date."""
    def git(*args):
        return subprocess.run(['git', *args, '--', rel], cwd=REPO, capture_output=True, text=True).stdout.strip()
    try:
        dirty, last = git('status', '--porcelain'), git('log', '-1', '--format=%cs')
    except OSError:
        return None
    return TODAY if dirty or not last else last


def true_lastmod(line):
    m = re.search(r'<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>', line)
    if not m:
        return line
    path = m.group(1)[len(SITE):].strip('/') or 'index'
    rel = path if path.endswith('.html') else path + '.html'
    day = git_lastmod(rel) if os.path.isfile(os.path.join(REPO, rel)) else None
    return line.replace(f'<lastmod>{m.group(2)}</lastmod>', f'<lastmod>{day}</lastmod>') if day else line


sm_path = os.path.join(REPO, 'sitemap.xml')
sm = [true_lastmod(ln) for ln in open(sm_path).read().splitlines() if 'callforges.com/help' not in ln and 'callforges.com/blog' not in ln]
urls = [f'  <url><loc>{SITE}/help</loc><lastmod>{max(a["iso"] for a in ARTICLES)}</lastmod><priority>0.6</priority></url>']
urls += [f'  <url><loc>{SITE}/help/collections/{c["slug"]}</loc><lastmod>{max(a["iso"] for a in IN_COLL[c["slug"]])}</lastmod><priority>0.5</priority></url>' for c in LISTED]
urls += [f'  <url><loc>{SITE}/help/articles/{a["slug"]}</loc><lastmod>{a["iso"]}</lastmod><priority>0.5</priority></url>' for a in ARTICLES]
urls += [f'  <url><loc>{SITE}/blog</loc><lastmod>{POSTS[0]["iso"]}</lastmod><priority>0.6</priority></url>'] if POSTS else []
urls += [f'  <url><loc>{SITE}/blog/topics/{h["slug"]}</loc><lastmod>{max(p["mod"] for p in h["posts"])}</lastmod><priority>0.6</priority></url>' for h in HUBS]
urls += [f'  <url><loc>{SITE}/blog/{p["slug"]}</loc><lastmod>{p["mod"]}</lastmod><priority>0.6</priority></url>' for p in POSTS]
end = sm.index('</urlset>')
open(sm_path, 'w').write('\n'.join(sm[:end] + urls + sm[end:]) + '\n')

LLM_PAGES = [('Product', 'index.html', '/'), ('Product', 'auto-dialer.html', '/auto-dialer'),
             ('Product', 'parallel-dialer.html', '/parallel-dialer'),
             ('Product', 'power-dialer.html', '/power-dialer'),
             ('Product', 'predictive-dialer.html', '/predictive-dialer'),
             ('Product', 'call-routing.html', '/call-routing'), ('Product', 'business-texting.html', '/business-texting'),
             ('Product', 'phone-numbers.html', '/phone-numbers'), ('Product', 'call-recording.html', '/call-recording'),
             ('Product', 'call-scoring.html', '/call-scoring'), ('Product', 'call-analytics.html', '/call-analytics'),
             ('Product', 'ai-agent.html', '/ai-agent'), ('Product', 'ai-phone-system.html', '/ai-phone-system'), ('Product', 'pricing.html', '/pricing'),
             ('Product', 'auto-dialer-cost-calculator.html', '/auto-dialer-cost-calculator'),
             ('Product', 'compare.html', '/compare'), ('Product', 'glossary.html', '/glossary'),
             ('Product', 'integrations.html', '/integrations'), ('Product', 'chrome-extension.html', '/chrome-extension'),
             ('Solutions', 'solutions/startups.html', '/solutions/startups'),
             ('Solutions', 'solutions/sales-teams.html', '/solutions/sales-teams'),
             ('Solutions', 'solutions/ai-teams.html', '/solutions/ai-teams'),
             ('Solutions', 'customers.html', '/customers'),
             ('For AI agents', 'mcp.html', '/mcp'), ('For AI agents', 'for-agents.html', '/for-agents'),
             ('Optional', 'contact.html', '/contact'), ('Optional', 'security.html', '/security'),
             ('Optional', 'reliability.html', '/reliability'),
             ('Optional', 'fair-usage.html', '/fair-usage'), ('Optional', 'terms.html', '/terms'),
             ('Optional', 'privacy.html', '/privacy')]
LLM_SUMMARY = ('CallForges is a cloud phone system for the sales and support teams of small and medium-sized businesses: local numbers in the US, UK, Canada and '
               'Australia, a power and parallel dialer, AI call notes, an AI receptionist (AI voice agent) with ready templates for nine industries, two-way SMS, call routing and '
               'CRM call logging. Every plan starts with a 14-day free trial.')
LLM_ABOUT = ('The app is at https://app.callforges.com (sign up at https://app.callforges.com/signup). Plans and prices: '
             f'{SITE}/pricing. Help center: {SITE}/help. The full text of this site: {SITE}/llms-full.txt. AI tools '
             f'can connect to a CallForges workspace through its MCP server: {SITE}/for-agents.')
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}


class PageText(HTMLParser):
    """A page's readable text as Markdown: headings, paragraphs, list items, table rows and code. Menus, buttons,
    scripts, pictures (the sample app is role="img") and anything aria-hidden are left out, and so is loose text."""
    BLOCKS = {'h1': '# ', 'h2': '## ', 'h3': '### ', 'h4': '#### ', 'p': '', 'li': '- ', 'summary': '### ',
              'dt': '', 'dd': '', 'blockquote': '> ', 'tr': '', 'figcaption': '', 'pre': ''}
    SKIP = {'script', 'style', 'svg', 'nav', 'button', 'template', 'noscript', 'form', 'select'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lines, self.buf, self.block, self.skip = [], [], None, 0

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            if tag == 'br' and self.block is not None:
                self.buf.append(' ' if self.block != 'pre' else '\n')
            return
        a = dict(attrs)
        if self.skip or tag in self.SKIP or a.get('aria-hidden') == 'true' or a.get('role') == 'img':
            self.skip += 1
            return
        if tag in self.BLOCKS and self.block is None:
            self.block, self.buf = tag, []
        elif tag in ('td', 'th') and self.block == 'tr':
            self.buf.append(' | ')
        elif tag == 'code' and self.block not in (None, 'pre'):
            self.buf.append('`')
        elif self.block not in (None, 'pre'):
            self.buf.append(' ')

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if self.skip:
            self.skip -= 1
            return
        if tag == 'code' and self.block not in (None, 'pre'):
            self.buf.append('`')
        if tag != self.block:
            return
        text = ''.join(self.buf)
        if tag == 'pre':
            self.lines.append('```\n' + text.strip('\n') + '\n```')
        else:
            text = re.sub(r'\(\s+', '(', re.sub(r'\s+([.,;:!?)])', r'\1', re.sub(r'\s+', ' ', text))).strip(' |')
            if text:
                self.lines.append(self.BLOCKS[tag] + text)
        self.block = None

    def handle_data(self, data):
        if not self.skip and self.block is not None:
            self.buf.append(data)


def page_text(path, start, stop, leave_out=None):
    src = open(os.path.join(REPO, path)).read()
    if leave_out:
        j = src.find(leave_out)
        if j < 0:
            raise SystemExit(f'llms-full.txt: {path} has no {leave_out}')
        src = src[:j] + src[src.index('<h2', j + len(leave_out)):]
    i = src.find(start)
    if i < 0:
        raise SystemExit(f'llms-full.txt: {path} has no {start}')
    parser = PageText()
    parser.feed(src[i:src.index(stop, i)])
    return '\n\n'.join(parser.lines)


def page_meta(path):
    src = open(os.path.join(REPO, path)).read()
    title = html.unescape(re.search(r'<title>(.*?)</title>', src, re.S).group(1)).strip()
    title = re.sub(r'^callforges\s*\|\s*|\s*\|\s*callforges$', '', title, flags=re.I)
    desc = re.search(r'<meta name="description" content="(.*?)">', src, re.S)
    return title, html.unescape(desc.group(1)) if desc else ''


def page_links(section):
    return '\n'.join(f'- [{t}]({SITE}{u}): {d}' for t, d, u in ((*page_meta(f), u) for s, f, u in LLM_PAGES if s == section))


llms = [f'# CallForges\n\n> {LLM_SUMMARY}\n\n{LLM_ABOUT}', '## Product\n\n' + page_links('Product'), '## Solutions\n\n' + page_links('Solutions'),
        '## For AI agents\n\n' + page_links('For AI agents')
        + '\n- [MCP server](https://api.callforges.com/mcp): the MCP endpoint for AI tools; setup is on the For AI agents page.',
        '## Help center\n\n' + '\n'.join(f'- [{a["title"]}]({SITE}/help/articles/{a["slug"]}): {a["desc"]}' for a in ARTICLES)]
llms += ['## Blog\n\n' + '\n'.join(f'- [{p["title"]}]({SITE}/blog/{p["slug"]}): {p["desc"]}' for p in POSTS)] if POSTS else []
llms += ['## Optional\n\n' + page_links('Optional')]
full = [f'# CallForges\n\n> {LLM_SUMMARY}\n\n{LLM_ABOUT}\n\nThis file holds the text of the website and the help center. '
        f'The blog posts are listed, with links, in {SITE}/llms.txt.']
LLM_LEAVE_OUT = {'privacy.html': '<h2 id="extension">'}
full += [f'URL: {SITE}{u}\n\n' + page_text(f, '<main', '</main>', LLM_LEAVE_OUT.get(f)) for s, f, u in LLM_PAGES]
full += [f'URL: {SITE}/help/articles/{a["slug"]}\n\n' + page_text(f'help/articles/{a["slug"]}.html', '<article', '</article>')
         for a in ARTICLES]
open(os.path.join(REPO, 'llms.txt'), 'w').write('\n\n'.join(llms) + '\n')
open(os.path.join(REPO, 'llms-full.txt'), 'w').write('\n\n---\n\n'.join(full) + '\n')

print('images used:', sorted(used_images))
