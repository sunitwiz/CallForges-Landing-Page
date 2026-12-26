# Blog merge plan (2026-12-22)

**New posts are paused** (owner, 2026-12-22) until this plan is done. Then at most one post a weekday, only for a search
Google already shows us (Priority rows), never in batches.

## Why

- 68 of the 129 posts published 21 Nov to 10 Dec had 0 Google impressions on 14 to 20 Dec. They are indexed, but
  Google stopped showing them one to three weeks after each went live.
- Google is not penalising the site: Search Console shows no manual action and no security issue (checked 2026-12-22).
  398 pages are indexed.
- The likely cause: 10 to 29 posts a day on a young site that few other sites link to (Google counts 13 links from
  outside, Bing 1). Many posts answer versions of one search, so they share what little strength the site has
  (README rule 13, "One search, one page").

## What changes

- 34 groups. In each, one post stays (the keeper). The others are merged into it, and each merged address
  redirects permanently to its keeper. 63 posts go, so 185 posts become 122.
- The other 88 posts stay as they are: each answers a search of its own.
- No external site links to any of the merged posts (Search Console Links report, 2026-12-22), so the redirects lose nothing.

## How one group is merged

1. **The keeper is rewritten** to answer every search the group answered: one H2 or FAQ question per search, in the
   searcher's words, with the best table, steps and facts from the merged posts. It keeps its slug and `date:` and
   gets `updated:`. The writing rules of the blog skill apply, both passes included.
2. **Every link to a merged post points at its keeper**: posts, "Read next:" lines, help articles, product pages,
   topic hubs, the glossary. `build.py` then rebuilds `llms.txt`, `llms-full.txt` and the sitemap.
3. **Redirects**: one `redir /blog/<merged> /blog/<keeper> permanent` line per merged post in `deploy/gcp/Caddyfile`
   (an app PR; it goes live by copying the Caddyfile and reloading Caddy, never `deploy.sh`).
4. **Order, so no address ever 404s or shows thin text**: push the rewritten keepers (merged posts still up), then
   the Caddy redirects, then push the removal of the merged posts' sources.
5. **Request indexing** for the keepers, about 10 a day, and log the results in `callforges-seo` §4.

Impressions in each line: 2 to 8 Dec → 14 to 20 Dec. The searches each AI agent group got in the last 3 months are in `_blog/merge-searches.md`.

## Voice agents: 12 groups, 29 posts merged

**Done 2026-12-26.** The keepers are rewritten, the 29 redirects are live, and the merged posts are removed (step 4): their sources, pages, covers and own figures are deleted, and every link points at the keeper.

| Group | Keeps | Merges in | Note |
|---|---|---|---|
| What an AI receptionist is | `what-is-an-ai-receptionist` (0 → 890) | `what-is-an-ai-voice-agent` (98 → 0), `can-ai-answer-phone-calls` (0 → 0), `ai-receptionist-multiple-calls-at-once` (0 → 0) | the voice agent post fell from 98 to 0 while this one rose from 0 to 890; one page can answer both "what is an AI receptionist" and "what is an AI voice agent" |
| AI receptionist cost, vs a person or a service | `ai-receptionist-vs-human-receptionist` (21 → 4) | `ai-receptionist-cost` (2 → 0), `ai-voice-agent-pricing` (5 → 0), `is-an-ai-receptionist-worth-it` (0 → 0), `ai-receptionist-vs-answering-service` (3 → 0) | Google shows the vs post for "ai receptionist cost" (22 impressions in 3 months against 2 for the cost post), so its address stays; "free" and "cheapest" stay separate |
| Setting up an AI receptionist | `how-to-set-up-an-ai-receptionist` (11 → 0) | `ai-receptionist-script` (1 → 0), `ai-receptionist-with-human-backup` (0 → 0) |  |
| AI receptionist from Claude or ChatGPT | `create-ai-receptionist-with-chatgpt` (0 → 4) | `create-ai-voice-agent-with-claude` (0 → 0), `manage-ai-receptionist-from-claude` (0 → 2), `mcp-voice-agent` (0 → 1), `ai-agent-knowledge-base-from-claude` (0 → 8) | five posts on one task: building and running the agent from an AI tool |
| When an AI receptionist goes wrong | `ai-receptionist-wrong-answers` (1 → 0) | `callers-hang-up-on-ai-receptionist` (0 → 0) |  |
| AI receptionist for trades | `ai-receptionist-for-plumbers` (0 → 43) | `ai-receptionist-for-electricians` (0 → 4), `ai-receptionist-for-hvac` (10 → 0), `ai-receptionist-for-roofers` (0 → 0) | the keeper is retitled for plumbers, HVAC, electricians and roofers; "tradies" (Australia) stays separate |
| AI receptionist for property management | `ai-receptionist-for-property-management` (0 → 1) | `ai-voice-agent-leasing-inquiries` (10 → 0) |  |
| AI receptionist for law firms | `best-ai-receptionist-for-law-firms` (2 → 149) | `ai-receptionist-for-law-firms` (0 → 2) | Google already shows only the best-of post for this search (84 impressions, 17 to 21 Dec) |
| Law firm intake and after-hours | `what-is-a-legal-intake-service` (12 → 265) | `after-hours-answering-law-firms` (41 → 0), `aba-rule-5-3-ai-receptionist` (0 → 3), `law-firm-caller-types` (0 → 1), `immigration-law-firm-multilingual-intake` (6 → 0) |  |
| Legal intake questions | `legal-intake-questions` (2 → 4) | `personal-injury-intake-questions` (2 → 0), `family-law-intake-questions` (0 → 2), `estate-planning-intake-questions` (0 → 2), `criminal-defense-intake-questions` (0 → 0) | one section per practice area |
| Calendar booking (coming soon) | `ai-receptionist-calendar-booking-setup` (0 → 9) | `ai-receptionist-that-books-appointments` (0 → 0) | two "coming soon" posts on one feature |
| AI receptionist and your other tools | `ai-receptionist-crm-integration` (1 → 8) | `ai-receptionist-slack` (0 → 0) |  |

## Calling and dialers: 10 groups, 15 posts merged

| Group | Keeps | Merges in | Note |
|---|---|---|---|
| Auto dialer pricing | `auto-dialer-cost` (159 → 0) | `power-dialer-pricing` (14 → 0), `auto-dialer-software-buyers-guide` (1 → 0) | both pricing posts are at 0 now |
| Parallel dialer | `what-is-a-parallel-dialer` (87 → 67) | `parallel-dialer-for-outreach` (3 → 0), `parallel-dialer-burning-numbers` (0 → 0), `parallel-dialer-setup` (1 → 0) |  |
| Parallel dialer for insurance | `best-dialer-for-insurance-agents` (32 → 23) | `parallel-dialer-aged-insurance-leads` (0 → 0) |  |
| Dialer comparisons | `power-dialer-vs-parallel-dialer` (25 → 17) | `power-dialer-vs-predictive-dialer` (0 → 0) | the keeper covers power, parallel and predictive dialers |
| Power dialer | `what-is-a-power-dialer` (14 → 9) | `power-dialer-for-cold-calling` (0 → 3) |  |
| Connect rate | `what-is-connect-rate` (42 → 0) | `nobody-picks-up-anymore` (0 → 0), `answer-rate-dropped-suddenly` (0 → 0) |  |
| Calls from Claude or ChatGPT | `can-claude-make-phone-calls` (32 → 0) | `connect-claude-chatgpt-to-phone-system` (19 → 0), `power-dialer-campaign-with-claude` (5 → 0) |  |
| Call recording | `business-call-recording` (90 → 0) | `sales-call-recording` (6 → 0) |  |
| Speed to lead | `what-is-speed-to-lead` (0 → 4) | `why-web-leads-go-cold` (0 → 2) | the statistics post stays separate: it is the kind of page other sites cite |
| Call scoring | `ai-call-scoring` (0 → 48) | `call-scoring-rules` (0 → 2) |  |

## Numbers and texting: 8 groups, 11 posts merged

| Group | Keeps | Merges in | Note |
|---|---|---|---|
| Spam labels and number reputation | `phone-number-reputation` (1 → 92) | `check-if-number-flagged-as-spam` (0 → 3), `number-rotation-spam-labels` (0 → 0) |  |
| STIR/SHAKEN | `what-is-stir-shaken` (39 → 30) | `stir-shaken-verizon` (48 → 2) |  |
| Getting attestation level A | `register-business-with-carriers` (49 → 49) | `what-is-call-attestation` (39 → 0) |  |
| CNAM | `what-is-cnam` (151 → 62) | `cnam-registration` (34 → 0) |  |
| Number porting | `what-is-number-porting` (70 → 208) | `roofers-keep-your-business-number` (1 → 0) |  |
| 10DLC registration | `what-is-a2p-10dlc` (3 → 0) | `10dlc-registration-fees` (0 → 0), `10dlc-registration-form` (2 → 0), `10dlc-for-law-firms` (31 → 0) | "10DLC for agencies" stays separate |
| Business texting | `what-is-business-texting` (237 → 5) | `business-texting-setup-us` (0 → 6) |  |
| Choosing a texting service | `best-business-texting-service` (7 → 47) | `choose-a-business-texting-service` (0 → 4) |  |

## Call routing and workflows: 4 groups, 8 posts merged

| Group | Keeps | Merges in | Note |
|---|---|---|---|
| Call routing | `what-is-call-routing` (266 → 0) | `fix-wrong-person-ringing` (20 → 0), `call-routing-software-checklist` (0 → 0), `one-number-ring-multiple-phones` (14 → 1) | fell from 266 to 0, and no other page of ours took the search |
| Phone menus (IVR) | `what-is-an-ivr` (28 → 0) | `how-to-set-up-ivr` (8 → 0), `fix-your-phone-menu` (5 → 0) | "IVR system cost" stays separate: a cost search of its own |
| After-hours answering | `after-hours-answering` (0 → 0) | `send-after-hours-calls-to-ai-agent` (0 → 0) |  |
| Missed call text back | `set-up-missed-call-text-back` (1 → 33) | `what-is-missed-call-text-back` (1 → 1), `missed-call-text-back-contractors` (20 → 0) | UK and "is it legal" stay separate |

## Not decided here

- Whether a merged post's best title should replace the keeper's: decided per group when the keeper is rewritten,
  by the searches Search Console shows for the group.
- Posts that stay but still get 0 impressions: wait for the merge to settle (two to four weeks), then look again.
