import sys, json, collections, datetime, re

PROBE = re.compile(r'\.env|\.git|\.aws|credentials|secret|\.ya?ml$|\.php|wp-|/admin|/api/|\.\./|\.\.%2f|\.sql|\.bak|config|\.json$', re.I)

bots = {
    'GPTBot': 'GPTBot (OpenAI training)',
    'OAI-SearchBot': 'OAI-SearchBot (ChatGPT search index)',
    'ChatGPT-User': 'ChatGPT-User (ChatGPT fetch for a user)',
    'PerplexityBot': 'PerplexityBot',
    'Perplexity-User': 'Perplexity-User',
    'ClaudeBot': 'ClaudeBot',
    'Claude-User': 'Claude-User',
    'Claude-SearchBot': 'Claude-SearchBot',
    'Google-Extended': 'Google-Extended',
    'Googlebot': 'Googlebot',
    'bingbot': 'Bingbot',
    'Applebot': 'Applebot',
    'meta-externalagent': 'Meta AI',
    'Amazonbot': 'Amazonbot',
    'DuckAssistBot': 'DuckAssistBot',
    'MistralAI-User': 'MistralAI-User',
}
refs = {
    'chatgpt.com': 'ChatGPT', 'chat.openai.com': 'ChatGPT', 'perplexity.ai': 'Perplexity',
    'gemini.google.com': 'Gemini', 'copilot.microsoft.com': 'Copilot', 'claude.ai': 'Claude',
    'bing.com': 'Bing', 'google.': 'Google', 'duckduckgo.com': 'DuckDuckGo', 'yahoo.': 'Yahoo',
    'linkedin.com': 'LinkedIn',
}
assets = ('.css', '.js', '.png', '.svg', '.ico', '.webp', '.jpg', '.woff2', '.json', '.txt', '.xml')

bot_day = collections.defaultdict(collections.Counter)
bot_paths = collections.defaultdict(collections.Counter)
ref_count = collections.Counter()
ref_paths = collections.defaultdict(collections.Counter)
first = last = None
n = 0
probes = 0
utm = collections.Counter()

for line in sys.stdin:
    i = line.find('{')
    if i < 0:
        continue
    try:
        e = json.loads(line[i:])
    except Exception:
        continue
    if not str(e.get('logger', '')).startswith('http.log.access'):
        continue
    r = e.get('request', {})
    h = r.get('headers', {})
    host = r.get('host', '')
    if 'callforges.com' not in host or host.startswith(('app.', 'api.')):
        continue
    n += 1
    ts = e.get('ts')
    d = datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime('%m-%d') if ts else '?'
    first = first or d
    last = d
    ua = ' '.join(h.get('User-Agent', ['']))
    ref = ' '.join(h.get('Referer', ['']))
    full = r.get('uri', '')
    uri = full.split('?')[0]
    if PROBE.search(uri):
        probes += 1
        continue
    m = re.search(r'utm_source=([A-Za-z0-9_.-]+)', full)
    if m:
        utm[m.group(1)] += 1
    matched = False
    for k, name in bots.items():
        if k.lower() in ua.lower():
            bot_day[name][d] += 1
            bot_paths[name][uri] += 1
            matched = True
            break
    ref_host = ref.split('/')[2] if ref.count('/') >= 2 else ''
    if matched or not ref_host or ref_host.endswith('callforges.com') or uri.endswith(assets):
        continue
    for k, name in refs.items():
        if k in ref:
            ref_count[name] += 1
            ref_paths[name][uri] += 1
            break

print('scanner requests dropped', probes)
print('visits tagged utm_source', dict(utm))
print('site requests', n, 'from', first, 'to', last, '(UTC dates)')
print('--- crawlers: total | per day')
for name, c in sorted(bot_day.items(), key=lambda x: -sum(x[1].values())):
    print(f'{name}: {sum(c.values())} | ' + ' '.join(f'{d}:{v}' for d, v in sorted(c.items())))
print('--- pages fetched by AI agents (top 8)')
for name in ['ChatGPT-User (ChatGPT fetch for a user)', 'OAI-SearchBot (ChatGPT search index)',
             'Perplexity-User', 'PerplexityBot', 'Claude-User', 'Claude-SearchBot',
             'MistralAI-User', 'DuckAssistBot']:
    if name in bot_paths:
        print(name, bot_paths[name].most_common(8))
print('--- visits referred by (pages only)')
for name, c in ref_count.most_common():
    print(name, c, ref_paths[name].most_common(5))
