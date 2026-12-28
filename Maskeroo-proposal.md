# Maskeroo: winning strategy, product and architecture

Proposal for the founder, 26 December 2026

## The plan in one page

- **Free for everyone:** hide private data in text, ask any AI, restore the answer. No account, no limits.
- **Paid for companies:** files, central control, rollout and support.
- **Open source:** the free product. **Closed:** the file engine and company features.
- **First buyer:** firms of 10 to 200 people that handle client data and have no large security team. Test this before building for bigger companies.
- **Order:** free web page, free extension, then five paying design partners, then the paid product.

This updates the earlier proposal: there is no individual Pro plan, and the file engine is now closed.

## Problem and users

People want AI help with real work, and real work contains names, numbers and secrets. Today they either paste it all, edit it by hand, or give up.

| User | Their job | What they need |
| --- | --- | --- |
| Professional (lawyer, accountant, consultant, recruiter) | Draft or analyze with client details | Hide names and IDs, get a usable answer |
| Developer or support agent | Debug logs and tickets | Hide keys, emails and IPs without breaking the log |
| Office or IT manager | Let staff use AI safely | Install once, set rules, show that it is in use |
| Security lead | Reduce leak risk | Verifiable behavior, policy, support |

## The free product

The promise: nothing extra to learn, and the answer is still useful.

### What it does

- Detects emails, phones, cards, bank numbers, national IDs, API keys, passwords, tokens and IP addresses.
- Hides your own list of names, clients and project words.
- Optionally finds unknown names and addresses with a model that runs on your device.
- Restores the real values in the AI's answer.
- Works as a web page and as a Chrome and Firefox extension on ChatGPT, Claude and Gemini.

### First use

1. Open the web page and paste.
2. Hidden items are highlighted. Click one to keep it, or select words to hide them.
3. Press **Copy safe text** and ask your AI.
4. Paste the answer back and copy the restored version.

### Daily use with the extension

1. You paste into an AI chat.
2. Nothing sensitive: the paste goes through with no popup.
3. Something sensitive: a small panel shows it. Enter hides and pastes. Escape cancels.
4. The side panel shows the answer with real values.

Typed text is checked again when you press send.

### Not in the free product

File uploads, shared rules, central settings and support agreements. Images, scans, mobile apps and desktop apps are out of the first year.

## The paid product

| Feature | Free | Business | Enterprise |
| --- | --- | --- | --- |
| Text hide and restore | Yes | Yes | Yes |
| Personal word list | Yes | Yes | Yes |
| Files: CSV, JSON, logs, DOCX, XLSX, PDF | No | Yes | Yes |
| Shared rules and word lists | No | Yes | Yes |
| Force-install and locked settings | No | Basic | Full |
| Block "paste anyway" or restore | No | No | Yes |
| Usage report with counts only | No | Basic | Full, with export |
| Single sign-on | No | No | Yes |
| Custom detectors and self-hosted console | No | No | Yes |
| Support | Community | Email | Agreed response times |

Some features arrive later. The roadmap shows when. Sell only what exists.

## Open source and getting paid

### Why can't a company just use the repository?

It can, for the free features, and that is intended. It cannot get the paid features there, because the paid code is not in the repository. It lives in a private one, under a commercial license.

| What a company might do | What happens | Your answer |
| --- | --- | --- |
| Use the free version at work | Legal, pays nothing | Good: staff learn it and the firm later needs files and control |
| Build file support and admin itself | Legal, pays nothing | Make buying cheaper than building and maintaining |
| Copy the paid build without a license | Breaches the license | Signed license keys and contract terms; some misuse will slip through |
| A rival forks the free code and sells it | Legal under Apache 2.0 | Keep the name protected, keep the paid code private, ship faster |

Companies pay for time saved and someone accountable: tested file handling, one-click rollout, updates when AI sites change, security answers, an invoice and support.

### What to open

| Open, Apache 2.0 | Closed, commercial |
| --- | --- |
| Detection engine, restore, web page, extension, benchmark | File engine, policy controls, admin console, licensing, custom detectors |

**Trade-off:** closed file code cannot be inspected by the public, although it touches sensitive data. Let customers verify that no file content leaves the device, and offer a source review under contract.

**Alternatives:** an AGPL license makes closed copies harder, but some companies avoid it, and it still allows free internal use. Some firms instead publish paid code in a separate folder under a commercial license, as this example license does. A private repository is simpler for you. Have a lawyer check the license and terms before launch.

## Technical plan

### Components

| Component | Built with | Open? |
| --- | --- | --- |
| core: detect, tokenize, restore | TypeScript, no browser code | Yes |
| web: installable page that works offline | Static site, Web Workers | Yes |
| extension | Manifest V3 | Yes |
| bench: synthetic test set and scoring | Node scripts | Yes |
| files: parsers and rewriters | TypeScript in a worker | No |
| policy and licensing | Signed JSON, browser managed storage | No |
| console (later) | Small web app and database | No |

### Data flow

1. The extension catches the paste, drop or send.
2. A worker runs pattern checks, the word list and, if installed, the local model.
3. Overlapping finds are merged; the longest, most sensitive one wins.
4. Each value gets a stable token such as `[PERSON_1]`.
5. The token map stays in browser session memory, separate for each conversation.
6. The safe text goes into the chat.
7. The side panel matches tokens in the answer and shows real values.

### Detection

- **Patterns with checks:** format plus checksum where one exists, to cut false alarms.
- **Word list:** exact and near matches for known names.
- **Local model:** Privacy Filter is the first candidate. It is optional because of its size. Test it on each language you sell in.
- **Secrets:** always treated as high risk. Do not offer to restore them by default.

### Files, in build order

| Order | Types | Output | Main difficulty |
| --- | --- | --- | --- |
| 1 | TXT, CSV, JSON, logs | Same format | Large files, keeping structure |
| 2 | DOCX, XLSX | Same format | Hidden text, comments, metadata, formulas |
| 3 | PDF with real text | Clean text or Markdown | A safe redacted PDF is much harder |
| Later | Scans and images | To be decided | Text recognition errors |

If a file or part of it cannot be read, block it and say why.

### Company control without a server

The first paid version needs no backend. IT force-installs the extension through Chrome or Edge management and pushes a policy: word lists, detectors, allowed actions and license key. The extension checks the license signature offline. Add a console only when buyers ask for reports, and send it counts, never text or values.

### Security and quality

- Request access to supported AI sites only. No third-party scripts.
- Never write restored values into the AI site's page by default.
- If scanning fails, hold the paste and say so.
- Run the benchmark on every release, and publish catch and false alarm rates by data type.
- Test each AI site daily with an automated check, since their pages change.
- Publish a way to report security problems.

**Known limits to tell buyers:** it does not cover desktop apps, phones, unsupported browsers or every possible secret. It reduces risk; it does not guarantee compliance.

## Business plan

### Price

| Plan | Test price | Terms |
| --- | --- | --- |
| Free | $0 | Anyone, including at work |
| Business | $5 per user per month | Billed yearly, self-serve, from 1 user |
| Enterprise | $8 per user per month | Billed yearly, from 100 users |

For comparison, a competitor's review reports Chrome Enterprise Premium at $6 per user per month, and another review lists Microsoft Purview Suite at $12 on top of a base license. Confirm both with the vendors. Buyers who already own these may not need you. Your case is easy setup, restore, and no platform lock-in.

### What the money could look like

| Scenario | Paid users | Yearly revenue at $5 |
| --- | --- | --- |
| 20 firms of 25 | 500 | $30,000 |
| 100 firms of 50 | 5,000 | $300,000 |

These are arithmetic examples, not forecasts.

### Go to market

1. **Free tool:** web page, store listings, pages for searches such as "remove names before ChatGPT".
2. **Trust:** open repository, published benchmark, short security paper.
3. **In-product path:** dropping a file or sharing a word list offers a company trial.
4. **Direct sales:** talk to 30 firms in one profession. Offer five a paid pilot.
5. **Partners:** later, IT service providers who manage many small firms.

### Before the first company sale

Register a business, and prepare terms of sale, a privacy policy, a data processing agreement, a security questionnaire answer sheet and a way to invoice. Larger buyers may ask for SOC 2; wait until a real deal needs it.

## Roadmap and gates

| Month | Ship | Gate to continue |
| --- | --- | --- |
| 0 | 15 user and 15 company interviews, name check, rival tests | 5 firms say files or control are worth paying for |
| 1 | Engine, benchmark, web page | Users finish a round trip unaided |
| 2 | Extension and open repository | 100 installs |
| 3 | Public launch | 500 installs, 100 weekly users |
| 4–5 | Text files, DOCX, XLSX, policy and license | 3 paid pilots |
| 6 | Business plan on sale, PDF text | 5 paying firms |
| 7–12 | Console, single sign-on, stricter controls, as buyers ask | 20 paying firms, most renewing or staying |

If a gate fails, change the audience or the offer before writing more code.

## Metrics, risks and team

**Watch:** weekly users, round trips completed (opt-in), four-week retention, reported misses, company trials, paid seats and renewals.

| Risk | Response |
| --- | --- |
| AI vendors add masking themselves | Work across all of them and add company control |
| Missed data causes harm | Show what was found, publish accuracy, limit liability in terms |
| Free is enough for companies | Keep files and control clearly paid; test this in interviews |
| Large vendors already cover the buyer | Sell to firms without those platforms |
| One builder is stretched | Delay the console, keep three AI sites, outsource the security review |

## The next two weeks

1. Check the Maskeroo name, domain and trademarks.
2. Test five rival tools on the same 20 samples and record every miss.
3. Run the interviews. Ask what they paste now, what they did last time, and who would pay.
4. Build the engine and the first 200 synthetic test cases.
