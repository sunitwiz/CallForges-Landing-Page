---
name: callforges-seo
description: SEO and AEO for callforges.com. Covers what is already done, how to check Google Search Console and Bing, how pages get indexed, the results log and the backlog of what to do next. AEO means getting ChatGPT and other AI assistants to find and quote us. Use whenever someone asks about SEO, rankings, indexing, Search Console, Bing, IndexNow, llms.txt, AI search, "how is our SEO", "what can we do extra", or picks the next SEO task.
---

# CallForges SEO and AEO

The goal is the blog's goal (`blog-instructions/README.md` section 2): sales teams find callforges.com, in Google, Bing
or an AI assistant, and start a free trial.

This file holds four things:
- what is done;
- how to check;
- the numbers over time;
- the backlog.

Writing posts is the `callforges-blog` skill. Picking topics is `_blog/plan.md` → "Priority", which comes from Search
Console.

## 1. Rules

- **Search Console and Bing Webmaster Tools are on the owner's Google account.**
  - Only an agent working in the owner's Chrome (Claude in Chrome) can open them.
  - Reading them is fine.
  - Ask the owner before any submit there: Request indexing, sitemap submit, removals, settings.
- **Never edit these by hand:**
  - `llms.txt`, `llms-full.txt` and the `/help` and `/blog` lines of `sitemap.xml`. `python3 _help/build.py` writes them.
  - The IndexNow key file `213dd4b49a3b908b1abc29b31e1773cd.txt`. Never rename or delete it.
- **A new top-level page** goes into `LLM_PAGES` in `_help/build.py`, and into `sitemap.xml` by hand.
- **Every SEO change follows the site rules in `blog-instructions/README.md` section 6:**
  - no vendor names;
  - prices only from `pricing.html`;
  - only what is live;
  - CallForges the top pick in any comparison, and every comparison has **How we compared** (the criteria, each fact's source, the date checked) and **Who should pick another tool** (**When to pick each** in a vs post) (A10, 2026-12-03).
- **Put no personal data** in a URL, a form or an external tool.

## 2. What is done (keep this list current)

**Search engines**
- **Google Search Console** (domain property `sc-domain:callforges.com`):
  - sitemap submitted on 2026-10-01 and again on 2026-11-28;
  - indexing requested for `/`, `/for-agents.html` and the newest Priority posts.
- **Bing Webmaster Tools** (2026-11-28):
  - the sitemap was read (101 URLs);
  - 100 URLs submitted, which is Bing's daily limit;
  - `/` and `/pricing.html` show as indexed.
- **IndexNow** (Bing, Yandex, Seznam, Naver; ChatGPT search reads Bing):
  - `.github/workflows/indexnow.yml` runs `_help/indexnow.py` on every push to `main`;
  - it waits until callforges.com serves the push, then sends the changed pages;
  - running it by hand sends the whole sitemap. The first full send was 113 URLs.
  - since 2026-12-03 a changed page is sent only when its own text changed: its title, its description or the text in
    its `<main>`, leaving out what the build adds there (breadcrumbs, "More from the blog", "Related articles", the
    trial box). `python3 _help/indexnow.py --dry-run <before> <after>` prints the URLs and sends nothing. Over the
    footer-only commits fc11587 and fa448b9 it sends 0 (it sent about 115 each before); over 2112c81 it sends the
    retitled posts, the posts whose text names them, the topic hubs and `/glossary.html`.

**Content**
- **Blog:** 63 posts from 2026-11-18 to 2026-11-29 (2026-11-29: call routing, checking a spam flag, dropped calls; the parallel dialer posts and auto dialer pricing refreshed for their searches), topics from Search Console:
  - auto dialer cost
  - holiday and Christmas voicemail greetings
  - CNAM
  - missed call text back
  - Dialpad vs Aircall
  - 10DLC
  - STIR/SHAKEN
  - call attestation

  The Priority rows P1 to P18 are in `_blog/plan.md`.
- **Comparisons:**
  - 5 "alternatives" posts and 5 buyer's guides, CallForges the top pick in each, with How we compared and Who
    should pick another tool since 2026-12-03 (be13ebc, B13);
  - `compare.html` has a "Where CallForges wins" section.
- **Dialer product pages** (2026-12-03, research B1 #3): `/parallel-dialer` and `/power-dialer`, each with
  a definition, a fact table, 4 steps in the app's own labels, who it suits and FAQ. They are linked from
  `auto-dialer.html`, the homepage's dialer tab, every footer's Product list, `llms.txt` and the sitemap. Clean addresses
  since 2026-12-03 (be13ebc, B15); the `.html` forms 301 to them.
- **Hard facts at the top** (2026-12-03, B1 #2): `auto-dialer.html` has one fact line under its H1 (power one lead at
  a time, parallel up to 5, voicemail drop, from $15 a user billed annually, no seat minimum, 14-day trial).
  `ai-agent.html` says "AI voice agent and AI receptionist" in its title, H1 and description, with about $0.10 a minute
  and 30 minutes per user on Business.
- **Integrations named on the site** (2026-12-03, B1 #1) are exactly HubSpot, Pipedrive, Attio, HighLevel and Clio.
  Salesforce, Zoho, Slack, Zapier and Google Workspace came off `pricing.html` and `auto-dialer.html` and were put back
  the same day at the owner's word: they launch the week of 2026-12-03, so never remove them as unbuilt. Pricing also
  lists "AI tools through the MCP server" linking `/for-agents`. App PR #443 (Ask AI) was closed for the same reason.
- **Help center:** 23 articles plus the 3 CRM guides, on clean URLs (`/help/articles/<slug>`).
- **Trust:**
  - `reliability.html`;
  - status.callforges.com linked in every footer;
  - customer stories;
  - `security.html`.

**Technical**
- **Titles and descriptions:** "CallForges" is in every page title, and the descriptions on the key pages are short.
  On 2026-12-03 (2112c81, B3) 10 posts at positions 8 to 30 got titles that start with the searcher's words.
- **Tags:**
  - every page has canonical, Open Graph and Twitter tags;
  - each blog post has its own cover (`blog/img/<slug>.png`).
- **Structured data:**
  - Homepage: who it is for (small and medium businesses), the free trial, and `sameAs` for LinkedIn, G2 and Attio.
  - Each post: `BlogPosting` with `datePublished` and `dateModified`, plus `BreadcrumbList` and `Organization`.
  - `SoftwareApplication` with one `Offer` per plan (annual and monthly price per user per month) on `pricing.html`,
    `auto-dialer.html`, `ai-agent.html` and the two dialer pages (2026-12-03, B1 #6). No `AggregateRating`.
  - Organization on every top-level page has a one-sentence `description` and `alternateName: "Call Forges"`
    (2026-12-03).
- **Crawling:**
  - `robots.txt` allows every crawler and names the sitemap;
  - the sitemap rebuilds on every build;
  - since 2026-12-03 (B1 #4) each hand-kept top-level line's `<lastmod>` is its file's last commit date (today while
    the file has uncommitted changes), and `/help` and each collection take their newest article's date.
- **`/pricing` without `.html`** used to open the app's empty shell. App PR #428 fixed it, and ChatGPT had been saying
  we had no pricing page.

**AEO (AI assistants)**
- **`llms.txt` and `llms-full.txt`,** rebuilt by `_help/build.py`:
  - `llms.txt` lists the key pages, every help article and every post;
  - `llms-full.txt` holds the full text of the pages and help articles.
- **`/glossary`** (2026-12-03, 2112c81, B5): 34 calling and texting terms, each opening "<Term> is …" and linking
  its post, with `DefinedTermSet` JSON-LD; in `llms.txt`, the sitemap and every footer. Clean address since
  2026-12-03 (be13ebc, B15); `/glossary.html` 301s to it.
- **`/for-agents`** explains those files and connecting an AI tool through the MCP server. The "For AI agents"
  column in every footer links it.
- **AI visitors and crawlers** (2026-12-03, B1 #7): `aeo_log.py` in this folder reads Caddy's access log and counts
  AI crawlers per day, the pages they fetched, visits referred by ChatGPT, Perplexity, Gemini, Copilot and Claude,
  and `utm_source` tags. The owner runs it (§3). The research behind this round is `_blog/research/aeo-2026-12-03.md`.
- **ChatGPT, checked 2026-11-28:**
  - signed in, it reads our pages live (200);
  - logged out, it can't find us by name yet. That waits on OpenAI's crawler, and the Bing index helps.

## 3. How to check (owner's Chrome)

- **Performance:**
  `https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain:callforges.com&num_of_days=28`.
  - The totals and the query table are in the DOM. Read them with the JavaScript tool, not by paging:
    `[...document.querySelectorAll('table tbody tr')]`.
  - The Pages tab gives the same per page.
- **Indexing:** Pages → "View data about indexed pages".
  - Set rows per page to 100 and read the URLs with JavaScript.
  - This report runs about 5 days behind. For a fresh answer, inspect the URL.
- **URL inspection:**
  1. Click the top "Inspect any URL" box by its `find` ref. A coordinate click after a dialog misses it.
  2. Type the full URL and press Enter. Wait about 8 s.
  3. Check that the header shows that URL before reading the verdict.

  A hand-built `/inspect?id=` link gives a 404.
- **Request indexing (ask first):**
  - Click REQUEST INDEXING and wait about 40 s, then Dismiss.
  - The quota is about 10 a day and frees up through the day.
  - On "Quota exceeded", stop. Don't retry in a loop.
  - New posts usually get indexed through the sitemap within a day or two: all 10 posts of 2026-11-28 were indexed
    by 2026-11-29, 6 of them without a request.
- **`get_page_text` fails on Search Console** ("unparseable URL"). Use a screenshot or the JavaScript tool, and never
  put `location.href` in the output, because the tool blocks it.

- **Why pages aren't indexed (the Pages report's "Not indexed" box).** Run this whenever the owner asks, Google
  e-mails, or the weekly check shows "Not indexed" growing. Done first on 2026-12-16.
  1. Open `https://search.google.com/search-console/index?resource_id=sc-domain%3Acallforges.com`. Note the totals and
     the "Last update" date: the report runs about 5 days behind, though a reason's list can show newer crawl dates.
     Read the reasons with JavaScript: `[...document.querySelectorAll('table tbody tr')].map(r=>r.innerText.replace(/\s+/g,' '))`.
  2. Open one reason per call: click its row with JavaScript
     (`[...document.querySelectorAll('table tbody tr')].find(r=>r.innerText.startsWith('<reason>')).click()`), wait
     about 5 s in the next call, then read the URLs with their last-crawl dates from the rows that start with `http`.
     The DOM holds every row even when the pager says "1-10 of 64". Never call `history.back()` inside the
     JavaScript tool and never loop over several reasons in one call: the tool times out after 45 s or loses the page.
     Navigate to the report's address again instead.
  3. Group "Crawled - currently not indexed" by last-crawl date and by section (help article, blog post, page). A
     cluster on one or two dates means something went wrong on the site that day, not with the pages: check
     `README.md` rule 12 and the Live check runs for that date. On 2026-12-16, 61 of 64 had been crawled on 12 and 13
     December, the window when a Pages publish served 115 files empty.
  4. Inspect 2 or 3 of them (URL inspection above). "URL is on Google" means it has healed since the report's date:
     nothing to do. Still "not on Google" with a later crawl than the site problem: ask the owner, then request
     indexing for the most important ones (quota about 10 a day).
  5. The other reasons are normally expected. Report them, change nothing:

     | Reason | What it usually is | Action |
     |---|---|---|
     | Page with redirect | old `.html` addresses, `http://`, `www.`, `/login` and `/signup` sent to the app | none |
     | Duplicate without user-selected canonical | `app.callforges.com/login` and `/signup` with `?next=` | none (app pages) |
     | Soft 404 | app sign-up or forgot-password pages | none |
     | Not found (404) | `api.callforges.com/` | none |
     | Alternative page with proper canonical tag | a page reached by a second address | none |
     | Duplicate, Google chose different canonical than user | a page reached with a `?ref=` parameter or an old address | check that the page's own `canonical` is right; request indexing only on the owner's yes |
     | Discovered - currently not indexed | a page Google has not fetched yet | link it from more pages; wait |

     Anything else, or a site page (not the app or API) under a reason marked "none", is a finding: show it to the owner.
- **Daily figures:** open Performance, scroll to the table and click its DAYS tab with a screenshot click (a
  JavaScript click on the tab does nothing). Read the rows whose first cell is a date; compare the last 7 days with
  the 7 before. The newest 2 or 3 days are not in yet.
- **Generative AI report:**
  `https://search.google.com/search-console/performance/search-analytics/ai?resource_id=sc-domain%3Acallforges.com&num_of_days=28`.
  Read "Total clicks" and "Total impressions" from `document.body.innerText`.
- **Bing Webmaster** needs the owner signed in to Bing in their Chrome. If the page shows "Sign In", stop and ask
  the owner to sign in: never enter a password. Read each page with `document.body.innerText` after about 8 s:
  - Search Performance: `https://www.bing.com/webmasters/searchperf?siteUrl=https://callforges.com/` (clicks, impressions).
  - Site Explorer: `.../webmasters/siteexplorer?siteUrl=https://callforges.com/` ("Indexed", "Excluded" and how many
    URLs Bing knows at all).
  - Sitemaps: `.../webmasters/sitemaps?siteUrl=https://callforges.com/`, then click the sitemap's address for its
    details. "URLs discovered 0" with "The feed was empty" means Bing read it while it was empty: check the live
    sitemap's `<loc>` count with curl and, on the owner's yes, click Re-submit.
  - IndexNow: `.../webmasters/indexnow?siteUrl=https://callforges.com/` (URLs received per day).
  - AI Performance: `.../webmasters/aiperformance?siteUrl=https://callforges.com/` (Copilot citations).
  - URL Inspection: `.../webmasters/urlinspection?siteUrl=https://callforges.com/`, type the full URL in "Enter URL to
    inspect", click Inspect, wait about 10 s. It also lists SEO issues such as "Title too long".

- **AI visitors and crawlers: the owner runs `aeo_log.py`** (in this folder), from the landing repo's root:

  ```
  ! gcloud compute scp .claude/skills/callforges-seo/aeo_log.py callforges:/tmp/aeo_log.py --zone us-east1-b && gcloud compute ssh callforges --zone us-east1-b --command='cd /opt/callforges && sudo docker compose logs --no-log-prefix --no-color caddy | python3 /tmp/aeo_log.py; rm -f /tmp/aeo_log.py'
  ```

  It prints the crawler counts per day, the pages AI agents fetched and the visits each AI assistant referred.

## 4. Results log (add a row at each check)

| Date | Window | Impressions | Clicks | Avg position | Indexed (Pages report date) | Note |
|---|---|---|---|---|---|---|
| 2026-11-27 | 28 days | 518 | 11 | 42.7 | 70 (23 Nov) | before the Priority rows |
| 2026-11-29 | 28 days | 875 | 9 | 39.4 | 70 (23 Nov); all 10 posts of 11-28 "on Google" by inspection | P1 to P15 live; ranks not moved yet |
| 2026-12-01 | 28 days | 1,240 | 7 | 40.3 | 100 indexed, 25 not; 17 "Crawled, currently not indexed", among them 10 posts of 11-26 and 11-28 (inspection of `new-number-flagged-as-spam`: not on Google, last crawl 26 Nov) | impressions up 42% in 2 days; Google is slow to keep fresh posts: write distinct posts, link them from older ones |
| 2026-12-02 | 28 days | 1,680 | 7 | 38 | indexing requested (owner's yes) for power-dialer-pricing, cnam-registration, stir-shaken-verizon, 10dlc-for-law-firms, one-number-ring-multiple-phones, ivr-system-cost, what-is-business-texting, after-hours-answering-law-firms, campaign-retry-rules, sales-call-recording: all 10 accepted, no quota message; each said "No referring sitemaps detected" (Google last read the sitemap 28 Nov) | still to request: fix-your-phone-menu, the other 9 posts of 12-02, and the 11-26/11-28 posts left out of the index |
| 2026-12-02 (late) | 28 days | 1,680 | 7 | 38 | | impressions +35% since 12-01; P24 to P30 refreshes (searches at 8 to 35) and 3 queue posts (connect rate, number rotation, wrong person ringing) live |
| 2026-12-03 | 7 days to 11-30 vs the 7 before | 1,300 vs 345 | 2 vs 2 | 35.3 vs 48 | sitemap resubmitted; indexing requested for the 10 URLs of 12-02 (late) plus fix-your-phone-menu, quota hit on the 12th; all 10 industry posts of 12-02 already "on Google" | searches with impressions 81 → 262, in the top 10: 3 → 20, in the top 20: 16 → 51. Bing: 0 impressions, 0 Copilot citations (AI Performance); only 7 URLs indexed and no blog post (`what-is-a-parallel-dialer`: "Discovered but not crawled", 28 Nov) although IndexNow and the sitemap (115 URLs, read 30 Nov) both arrive. robots.txt allows all; bingbot and OAI-SearchBot get 200. Later the same day: Google's Generative AI report shows 76 impressions in 28 days (the homepage and holiday-voicemail-greeting 16 each); Perplexity and ChatGPT did not name CallForges for "best parallel dialer for a small sales team" (they named Kixie, CloudTalk, Orum, Nooks, Trellus, Salesfinity); Perplexity describes CallForges correctly when asked by name; Bing: 100 URLs submitted, Site Scan started; Brave: 9 URLs submitted |
| 2026-12-16 | 28 days | 9,650 | 28 | 37.3 | 269 indexed, 95 not (report of 11 Dec): 64 "Crawled, currently not indexed" (55 help articles, 5 help collections, /security, /privacy, 1 post, the status feed), 61 of them crawled 12 or 13 Dec while the site served empty files; inspected 12-16: power-or-parallel-dialer, connect-chatgpt-to-callforges and tcpa-basics (posted 12-14) all "on Google". The other 31 are expected (redirects, app login and sign-up pages, api.callforges.com) | 7 to 13 Dec vs 30 Nov to 6 Dec: 5,028 vs 3,418 impressions (+47%), 15 vs 9 clicks. 109 searches in the top 10, 232 in the top 20. Generative AI: 461 impressions, 8 clicks in 28 days (76 impressions on 12-03). Watch list: auto dialer cost 30.8 (14 on 11-29), auto dialer pricing 34.2 (17), what is cnam 22.3 (25), dialpad vs aircall 54.2 (70), parallel dialer 79.5 (81). Bing (read after the owner signed in): 0 clicks, 0 impressions to 13 Dec; 17 indexed, 3 excluded, 20 URLs known; the sitemap read on 14 Dec found 0 URLs ("The feed was empty", the blank window; live sitemap has 383); IndexNow received 1.3K URLs since 1 Dec; 0 Copilot citations; what-is-a-parallel-dialer now indexed, flagged "Title too long" (93 of 359 pages have a title over 70 characters). Root cause of both the 61 Google pages and Bing's empty sitemap: the 12 to 13 Dec publish that served 115 files empty (two pushes three minutes apart). Fixed 12-16: Validate fix started on "Crawled - currently not indexed"; Bing sitemap re-submitted; Live check now also runs daily; `page_title()` keeps every title at 70 or less (0 over); new-number-flagged-as-spam (left out since 26 Nov as a near-duplicate of phone-number-reputation and check-if-number-flagged-as-spam) rewritten around new numbers (indexing requested). Read again that evening: Bing sitemap "Success", 383 URLs discovered (0 before), Site Explorer still 17 indexed of 20 known; Google validation "Started" on 64; posts sent through Bing URL Submission on 9 Dec still not indexed, so Bing's gap is crawling, not discovery |
| 2026-12-17 | 17 Nov to 1 Dec vs 2 to 16 Dec | | | | Searches containing "auto dialer pric": before the calculator, only the post (44 impressions, position 23.3); after, the post 16 at 39.0 and the calculator 12 at 45.4 (Google still lists it at `/auto-dialer-cost-calculator.html`; the clean address is indexed, re-crawl requested 12-17) | Why "auto dialer cost" fell from 14 to 30.8 and "auto dialer pricing" from 17 to 34.2: the post was served in full during the 12-13 blank window, so not that. Our own calculator (live 12-02, "answer-first" 12-07) opened its description with the post's words ("Auto dialer pricing in the US") and its FAQ asked "How much does an auto dialer cost per month?", with no link to the post: two pages for one search. Fixed: the calculator now targets "auto dialer cost calculator" (title, description, lede, FAQ) and links the post twice as "auto dialer pricing"; the post is left as it is (five rewrites in three weeks; let it settle). Landing README rule 13 "One search, one page". Sweep found two more, checked in Search Console (28 days): missed call text back is not split (what-is 71 impressions at 69.9, set-up 4 at 75), left alone; "AI receptionist for law firms" is split three ways (post 38 at 87.0, best-ai-receptionist-for-law-firms 35 at 84.9, help article 31 at 75.2), so the five template help articles were renamed after their template on 12-17 (owner's yes): "Law firm AI agent template", "Auto repair AI agent template", "Insurance agency AI agent template", "Home services AI agent templates", "Real estate AI agent templates"; addresses unchanged, re-crawl requested. Expect: the post back near 15 to 20 within 2 to 4 weeks |
| 2026-12-22 | 28 days | 14,600 | 35 | 36.8 | 398 indexed, 51 not (report of 18 Dec). "Crawled - currently not indexed" 64 to 4: the 60 blank-crawled pages are back; validation shows "failed" only because 4 remain: an app sign-in link, /sitemap.xml, the status feed (none are pages for Google) and new-number-flagged-as-spam (last crawled 26 Nov, before the 12-16 rewrite; indexing requested again 12-22). "Duplicate without user-selected canonical" 14: all app.callforges.com login and sign-up links with ?next= | 14 to 20 Dec vs 7 to 13 Dec: 5,780 vs 5,060 impressions, 12 vs 11 clicks, position 34.3 vs 41.8 (21 Dec partial). Finding: 68 of the 129 posts published 21 Nov to 10 Dec have 0 impressions in 14 to 20 Dec (by publish window: 11 to 20 Nov 5 of 18 at 0; 21 to 30 Nov 32 of 45; 1 to 10 Dec 36 of 84; 11 to 20 Dec 5 of 38). They are indexed (URL inspection of auto-dialer-cost: on Google, crawled 13 Dec in full) but no longer shown; each stopped 1 to 3 weeks after going live (what-is-an-ai-voice-agent 6 Dec, auto-dialer-cost 8 Dec, what-is-call-routing and business-call-recording 11 to 12 Dec), so the 12-17 calculator diagnosis was only part of it. Text overlap with other pages is low (6 to 23%), so not near-duplicates. Likely cause: posts published 10 to 29 a day on a young site with 1 backlink; Google tests each new post for a week or two, then drops most. Total impressions grow only because new posts keep entering that test. Watch: "auto dialer pric" shows only the calculator (10 at 46.4, clean address now); "receptionist for law" shows only best-ai-receptionist-for-law-firms (84 at 86.8). Bing: 0 clicks, 1 impression in 3 months; 56 indexed (17 on 12-16), 5 excluded, 61 known; sitemap read 19 Dec, Success, 389 URLs; 0 Copilot citations. AEO files 200. Not a penalty: Manual actions and Security issues "No issues detected"; Google counts 13 links from other sites. Owner said yes: new posts paused, merge plan in `_blog/merge-plan.md` (35 groups, 62 posts into their keepers) |
| 2026-12-24 | 28 days | 18,100 | 44 | 35.5 | 399 indexed, 51 not (report of 21 Dec). "Crawled - currently not indexed" 3: /sitemap.xml, the status feed and new-number-flagged-as-spam (inspection: still not on Google, last crawl 26 Nov; the 12-22 request has not been fetched yet, not requested again). "Discovered - currently not indexed" 1: /help/collections/making-calls (200, in the sitemap, linked from /help and its 3 articles; indexing requested). Other reasons as expected (30 redirects, 14 app ?next= links, 1 soft 404, 1 API 404, 1 alternate) | 16 to 22 Dec vs 9 to 15 Dec: 7,411 vs 4,990 impressions (+49%), 18 vs 10 clicks. Top searches: ai receptionist 1,110 at 69.7, dialpad vs aircall 194, legal intake service 185 at 24.8, ai receptionist for law firms 165 at 82.5. The 12 merged AI agent posts went live 22 Dec 20:25 UTC (landing 9d241b8), so none of this window shows them yet; indexing requested for 9 of them plus the making-calls collection (10 in all; still to request: ai-receptionist-for-property-management, ai-receptionist-calendar-booking-setup, ai-receptionist-crm-integration). Google AI features: 8 clicks, 848 impressions; one click went to personal-injury-intake-questions, a merged post that the PR #538 redirect will send to legal-intake-questions. Bing: 67 indexed (56 on 12-22), 6 excluded; 0 clicks, 28 impressions; sitemap read 15 Dec, 383 URLs; IndexNow sent 16 URLs on 22 Dec; Copilot 3 citations. Live check green (push 22 Dec, daily 23 and 24 Dec). No new Priority rows: posts are paused until the merge plan is done |
| 2026-12-26 | 28 days | 20,600 | 50 | 35.2 | 399 indexed, 51 not (the same report of 21 Dec). /help/collections/making-calls is now on Google (requested 12-24). new-number-flagged-as-spam still "Crawled - currently not indexed", last crawl 26 Nov: its 12-16 refresh has not been crawled yet, so no new angle until Google reads it. Indexing requested for the last 3 keepers (ai-receptionist-for-property-management, ai-receptionist-calendar-booking-setup, ai-receptionist-crm-integration), all "on Google" before; all 12 keepers are now requested | 18 to 24 Dec vs 11 to 17 Dec: 8,340 vs 5,246 impressions (+59%), 20 vs 9 clicks. Top searches: ai receptionist 1,638 at 67.7, ai receptionist for law firms 197 at 78.4, legal intake service 188 at 24.9, dialpad vs aircall 185 at 49.9, which ai voice agent is best for small businesses 140 at 43.8; clicks from ai receptionist free trial, ivr system cost, click to call chrome extension (8.5) and ivr systems cost. Google AI features: 8 clicks, 903 impressions. Bing: 86 indexed (67 on 12-24), 8 excluded, 1 click, 68 impressions; sitemap read again 24 Dec with 389 URLs; Copilot 25 citations (3 on 12-24). Live check green (push 12-24, daily 12-25). No Priority rows: posts are paused |

The searches to watch, with their 2026-11-29 positions:

| Search | Position |
|---|---|
| auto dialer cost | 14 |
| auto dialer pricing | 17 |
| what is cnam | 25 |
| automatic dialer pricing | 37 |
| holiday voicemail greetings | 63 |
| power dialer vs parallel dialer | 67 |
| missed call text back | 70 |
| dialpad vs aircall | 70 |
| parallel dialer | 81 |
| best ai receptionist | 85 |
| call attestation | 92 |

A routine on 2026-12-15 compares them against the baseline in `_blog/plan.md`.

## 5. Backlog (brainstormed 2026-11-29; set the status when one moves)

The site is about two months old, and few other sites link to it. That's why good posts sit at positions 70 to 90.
Links from other sites (authority) are the biggest gap, and more posts alone won't close it.

### A. Authority: links and mentions from other sites

| # | Item | Who | Status |
|---|---|---|---|
| A1 | Software directories: Capterra, GetApp and Software Advice (one Gartner listing feeds all three), AlternativeTo, SaaSHub, SourceForge, Crozdesk. G2 is claimed (1 review): more reviews help. Owner, 2026-11-28: leave Crunchbase and Product Hunt | owner creates each account; the agent writes every listing's text | drafts ready 2026-11-29 in `~/Documents/CallForges.nosync/Listings/` (Gartner-Digital-Markets, AlternativeTo, SaaSHub, SourceForge); owner submits |
| A2 | CRM marketplace listings (HubSpot, Pipedrive, Attio, HighLevel, Clio) each link to callforges.com; ask each CRM to add us to its integrations or partners page | owner, with agent copy | todo |
| A3 | Get added to "best parallel dialer", "best power dialer" and "best AI receptionist" lists on other sites: find the ranking articles, then a short pitch to each author. These lists are what AI assistants quote | agent finds and drafts; owner sends | todo |
| A4 | Founder quotes for journalists (Qwoted, Featured, Help a B2B Writer): sales calling, spam labels, 10DLC | owner | todo |
| A5 | LinkedIn: share every post from the company page and the founder's profile, with the blog as the original (`blog-instructions/README.md` section 7) | owner, with agent drafts | owner, 2026-12-02: no LinkedIn posts for now; agents don't draft them |
| A6 | Honest answers on Reddit and Quora threads where a post is the real answer (r/sales, r/InsuranceAgent, r/smallbusiness), saying we make CallForges | owner | todo |
| A7 | A Wikidata item for CallForges, then add it to the homepage `sameAs` (Crunchbase and Product Hunt: the owner said leave them) | owner decides | idea |
| A8 | Our own data study, such as "best time to cold call: answer rates by hour", from anonymized totals across our call logs (no names, no numbers). Original numbers earn links from sales blogs and reporters | owner decides (customer data, totals only) | idea, 2026-12-02 |
| A9 | Bing support request (Help & Feedback → Raise a support request → Indexing Issues) with the "7 indexed, posts Discovered but not crawled" screenshots (`_blog/research/aeo-2026-12-03.md` B2 #1). Filed through Bing Webmaster's support assistant (Indexing → My site is not in index) with 4 sample posts (auto-dialer-cost, holiday-voicemail-greeting, send-international-sms, what-is-cnam); no ticket number shown, Bing's team replies by e-mail | owner | filed 2026-12-03, waiting for Bing's reply |
| A10 | Decide the comparison rule (comparisons say when another tool fits better) and the publishing pace (about 1 post a day suggested) (`_blog/research/aeo-2026-12-03.md` B2 #2) | owner decides | done 2026-12-03: every comparison has **How we compared** (the criteria, each fact's source, the date checked) and **Who should pick another tool** (**When to pick each** in a vs post), CallForges still the top pick; pace about 1 post a day (B12) |
| A11 | Reviews from real customers: G2 from 1 to 10 or more (its small-business auto dialer list needs 10), a new Trustpilot profile, Capterra (`_blog/research/aeo-2026-12-03.md` B2 #3, with A1) | owner | todo |
| A12 | Pitch the list authors in the research's section C with one line: a parallel dialer on every plan from $15 a user, no seat minimum, up to 5 lines (`_blog/research/aeo-2026-12-03.md` B2 #4, with A3) | owner sends; agent drafts | todo |
| A13 | Brave: submit `/`, pricing, auto-dialer, ai-agent and key posts at search.brave.com/submit-url (`_blog/research/aeo-2026-12-03.md` B2 #5) | owner | done 2026-12-03: 9 URLs; submit the two dialer pages next |
| A14 | TrustRadius listing, besides G2 and Capterra (`_blog/research/aeo-2026-12-03.md` B2 #6) | owner | todo |
| A15 | List the MCP server in ChatGPT's app directory and Claude's connectors directory (`_blog/research/aeo-2026-12-03.md` B2 #7) | owner | todo |
| A16 | Reddit and Quora (A6), YouTube (C4); LinkedIn stays paused (A5). These are the top cited domains (`_blog/research/aeo-2026-12-03.md` B2 #9) | owner | todo |
| A17 | Entity facts: legal name, country, founding year, and one identical 25-word description on G2, LinkedIn, Attio and every directory; the agent then adds them and each new listing to Organization's `sameAs` (`_blog/research/aeo-2026-12-03.md` B2 #10, with C5) | owner gives the facts; agent adds them | todo |

### B. On the site: the agent can do these alone

| # | Item | Status |
|---|---|---|
| B1 | Link the product pages to their posts. `index.html`, `auto-dialer.html`, `pricing.html`, `compare.html` and `ai-agent.html` link only to `/blog` today, never to a post. Add a "Learn more" block on each (parallel dialer, power dialer, auto dialer pricing, AI receptionist, CNAM and STIR/SHAKEN) | done 2026-11-29: a "From the blog" guides block on each of the five pages (`.guides` in `site.css`) |
| B2 | Topic hubs: one page per cluster (parallel dialing, missed call text back, caller ID and spam, 10DLC, AI receptionist) linking every post in it, plus topic filters on `/blog` | done 2026-12-02 (ccbbca7): 8 hubs at /blog/topics/, built by build.py |
| B3 | Titles and descriptions for searches at positions 8 to 30, to win the click (auto dialer cost 14, pricing 17, CNAM 25). The click rate is 1% | done 2026-12-03 (2112c81): 10 posts retitled with the searcher's words first, and `auto-dialer-cost` leads with "Auto dialer pricing" |
| B4 | Free tools that others link to and AI assistants quote: auto dialer cost calculator, voicemail greeting generator, US calling-hours checker by state, 10DLC registration checklist, caller ID setup checker | calculator done 2026-12-02 (ccbbca7): /auto-dialer-cost-calculator.html; the other tools still ideas |
| B5 | Glossary page: one-paragraph definitions (CNAM, attestation, 10DLC, AMD, abandonment rate, parallel and power dialing), each linking its post. AI assistants quote definitions | done 2026-12-03 (2112c81): `/glossary.html`, 34 terms with `DefinedTermSet` JSON-LD |
| B6 | "CallForges vs X" pages for buyers comparing two tools (Orum, Nooks, Kixie, CloudTalk, Aircall, Dialpad, Quo), under the comparison rules | todo |
| B7 | Industry pages (insurance, real estate, solar, law firms with Clio, home services): top-level pages, not posts | todo |
| B8 | Check the 5 "not indexed" pages in Search Console, and Core Web Vitals (the homepage globe script's weight) | todo |
| B9 | Every two weeks, refresh the posts at positions 8 to 30 (the callforges-blog skill §3b) | ongoing |
| B10 | Make sure help articles also answer searches. `/help/articles/sms-to-other-countries` ranks 21 for "send international sms" | todo |
| B11 | Area code pages for local numbers ("267 area code: get a local Philadelphia number"): cities, time zone, overlays, and local caller ID. Start with 20 big US area codes, each with real facts, and watch whether Google keeps them | idea, 2026-12-02 |
| B12 | Pace: about 1 new post a day, Monday to Friday (owner, 2026-12-03, A10; it was 3 or 4 after 20 went out on 12-01 and 12-02), plus refreshes of posts with impressions. Google left about 10 posts of 11-26 to 11-28 out of the index | rule |
| B13 | "How we compared" and "who should pick another tool" on the 12 self-promotional posts (6 best or why-us, 5 alternatives, 1 vs) (`_blog/research/aeo-2026-12-03.md` B1 #8) | done 2026-12-03 (be13ebc) |
| B14 | `/ai-receptionist` as its own top-level page, and "parallel dialer" and "power dialer" in the homepage title (`_blog/research/aeo-2026-12-03.md` B1 #3; on 2026-12-03 only the two dialer pages were built and `ai-agent.html` took the words "AI receptionist"; the homepage title took "Parallel Dialer, Power Dialer" in aa866fd) | `/ai-receptionist` waits for the voice agent launch (app `cross_collab.md` row 19.7, LP-7) |
| B15 | Switch `/parallel-dialer.html`, `/power-dialer.html` and `/glossary.html` to clean addresses (links, canonical, sitemap, `llms.txt`) once the app's Caddyfile lists them | done 2026-12-03 (be13ebc); the `.html` forms 301 |

### C. AEO and measurement

| # | Item | Who | Status |
|---|---|---|---|
| C1 | Monthly AI check: ask ChatGPT, Perplexity, Gemini and Claude "best parallel dialer for a small sales team", "best AI receptionist", "what is CNAM", and log whether CallForges is named or cited | agent | todo |
| C2 | Bing: read Webmaster's indexed count weekly. The 12 help articles that missed the first 100 went out through IndexNow. bing.com search shows the browser tool a CAPTCHA: never solve it, use Webmaster's URL Inspection | agent in owner's Chrome | ongoing |
| C3 | Know which posts bring sign-ups: a source tag on the blog's trial links, read by the app at sign-up. That needs an app change | owner decides | idea |
| C4 | Short product videos on YouTube (HyperFrames), each linked from its post. YouTube shows in Google results and is often cited by AI assistants | owner decides | idea |
| C5 | An about page with the people behind CallForges, for trust. The byline stays "CallForges team" | owner decides | idea |
| C6 | Search Console: confirm the site is "included in Search generative AI features" and read the Generative AI report weekly next to Bing's AI Performance (`_blog/research/aeo-2026-12-03.md` B2 #8, with C2) | owner | 76 AI impressions in 28 days on 2026-12-03 (§4); weekly read todo |

## 6. The routine: one status check, then fix what it finds

Run this whole list when the owner asks for "SEO status", "AEO status", "how is our SEO", or once a week. Every step's
exact addresses and JavaScript are in section 3. Report the figures, the findings and what was fixed; add one row to
section 4. The owner already said yes (2026-12-16) to every fix in the right-hand column marked **do**; the ones marked
**ask** wait for a yes in chat.

| Check | Where | What counts as a finding | Fix |
|---|---|---|---|
| Site served in full | the Live check runs (push and daily 04:30 UTC) | a red run, or a file served empty | **do**: republish (`gh api -X POST repos/sunitwiz/CallForges-Landing-Page/pages/builds`), then rerun the check; find which push caused it (README rule 12) |
| Google search, 28 days and 7 vs 7 days | Performance, Queries and DAYS tabs | impressions or clicks down week on week; a watched search falling | look for a site problem first (Live check, Pages report); searches at positions 8 to 30 go into `_blog/plan.md` Priority as refresh rows (**do**) |
| Not indexed | Pages report, each reason | "Crawled - currently not indexed" or "Discovered" growing; any site page (not the app or API) under another reason | group by crawl date. A cluster on one date is a site problem: fix it, then **do** "Validate fix" on that reason. A single page left out for weeks is a content problem, usually a near-duplicate of a sibling post: **do** give it its own angle and link the sibling instead of repeating it |
| Pages that should be in Google | URL inspection of the newest posts and any page above | "URL is not on Google" | **do** request indexing, about 10 a day, most important first; stop at "Quota exceeded" |
| Google AI features | Generative AI report | impressions falling | none directly; it follows search and the AEO items below |
| Bing | Search Performance, Site Explorer, Sitemaps, IndexNow, AI Performance | sitemap "URLs discovered 0" or "The feed was empty"; indexed count not growing; IndexNow not receiving | **do** Re-submit the sitemap once the live one is full; check `_help/indexnow.py` ran (the IndexNow workflow) |
| Bing SEO issues | URL inspection of a few pages | "Title too long" (over 70 characters) and similar | **do** fix at the source: `page_title()` in `_help/build.py` keeps every title at 70 or less; a page still over gets a shorter name, its cover remade and other posts' link text updated |
| AEO files | `https://callforges.com/llms.txt`, `/llms-full.txt`, `/for-agents` | not 200, or missing the newest posts and articles | **do** rebuild with `_help/build.py` and push |
| AI assistants (monthly) | ask ChatGPT, Perplexity, Gemini and Claude the buyer questions in the blog skill §5 | CallForges not named or cited | log it in section 4; the work is the backlog in section 5 (authority, listings, comparisons) |
| AI crawlers and referrals | `aeo_log.py` over the Caddy log (the owner runs it, section 3) | AI crawlers blocked or absent | **ask** before any server change |

**Ask first, always:** a change to the app or Caddy (app pull request), a new directory or listing submission,
removing a feature claim, and anything not in the table.

**Root cause, every time a finding comes from the site itself:** write what happened, when, why, and what now stops it,
as a dated line in section 4's row (example: 2026-12-16, 61 pages "Crawled, currently not indexed" and Bing's empty
sitemap read, both from the 12 to 13 December empty publish; stopped by the Live check on every push and once a day).

- **After each push of new or refreshed posts:** IndexNow runs by itself; request Google indexing for the changed posts
  (about 10 a day).
- **Keep section 2 and section 5 true:** when an item is done, move it into section 2 with its date.
