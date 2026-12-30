# DESIGN.md: Maskeroo

Read this before writing or changing any UI in the website, web tool, extension, or company console. If a request conflicts with this file, say so and ask.

## 1. Product identity

- **What it is:** A client-side privacy layer that detects and masks private data before you send a prompt to AI, and restores the original values locally in the answer. For people who handle client details, logs, or records.
- **What it is not:** A security dashboard, a bloated compliance suite, an "AI-powered" SaaS landing page, or a hacker terminal. No shields, padlocks, robots, or sparkles.
- **Emotional target:** Surgical, fast, quiet, keyboard-first.
- **The one memorable idea:** *Precision redaction.* Raw PII gets a subtle semantic highlight; masked values become atomic monospace keycaps (`[EMAIL_1]`) with keyboard hints (`⌘⇧R`) and zero visual clutter.
- **Logo:** A heavy filled `[M]`. The square brackets are taller than the M. Place it beside the name, as the favicon, on the extension, and on the chat-box badge. No shield, lock, orange guard mark, or double brackets.

## 2. Color

**Dark mode is the signature primary experience** (Linear and Raycast precision minimalism), with an equally crisp light mode that follows `prefers-color-scheme`.

| Token | Dark (Primary) | Light | Use |
| :--- | :--- | :--- | :--- |
| `--bg` | `#09090B` | `#FAFAFA` | Primary page and workspace canvas |
| `--surface` | `#121214` | `#FFFFFF` | Inputs, split panes, side panel, tables |
| `--surface-elevated` | `rgba(24, 24, 27, 0.88)` | `rgba(255, 255, 255, 0.88)` | Floating extension popovers (pair with `backdrop-filter: blur(12px)`) |
| `--surface-subtle` | `#18181B` | `#F4F4F5` | Hover rows, `<kbd>` keycaps, inactive segments |
| `--line` | `#27272A` | `#E4E4E7` | Primary 1px hairline borders and dividers |
| `--control-line` | `#3F3F46` | `#D4D4D8` | Input borders, secondary button borders |
| `--muted` | `#71717A` | `#71717A` | Hints, shortcuts, secondary metadata |
| `--text-secondary` | `#A1A1AA` | `#52525B` | Descriptions, table headers, labels |
| `--text` | `#FAFAFA` | `#09090B` | Primary headings, active copy |
| `--action` | `#FAFAFA` | `#18181B` | Primary button fill |
| `--on-action` | `#09090B` | `#FAFAFA` | Primary button text |
| `--focus` | `#5E6AD2` | `#2563EB` | Focus ring only |

### Surgical Semantic Tokens (PII & Status Only)

Never use bright colors for decoration. Reserve color strictly to distinguish detected entity categories and restored states:

| Token | Dark | Light | Use |
| :--- | :--- | :--- | :--- |
| `--pii-secret-text` | `#F87171` | `#DC2626` | API keys, SSNs, credentials (Text) |
| `--pii-secret-bg` | `rgba(239, 68, 68, 0.12)` | `rgba(239, 68, 68, 0.10)` | API keys, SSNs, credentials (Fill) |
| `--pii-secret-border` | `rgba(239, 68, 68, 0.28)` | `rgba(239, 68, 68, 0.25)` | API keys, SSNs, credentials (1px Border) |
| `--pii-identity-text` | `#FBBF24` | `#D97706` | Names, emails, phone numbers (Text) |
| `--pii-identity-bg` | `rgba(245, 158, 11, 0.12)` | `rgba(245, 158, 11, 0.10)` | Names, emails, phone numbers (Fill) |
| `--pii-identity-border` | `rgba(245, 158, 11, 0.28)` | `rgba(245, 158, 11, 0.25)` | Names, emails, phone numbers (1px Border) |
| `--pii-org-text` | `#60A5FA` | `#2563EB` | Companies, addresses, IPs (Text) |
| `--pii-org-bg` | `rgba(59, 130, 246, 0.12)` | `rgba(59, 130, 246, 0.10)` | Companies, addresses, IPs (Fill) |
| `--pii-org-border` | `rgba(59, 130, 246, 0.28)` | `rgba(59, 130, 246, 0.25)` | Companies, addresses, IPs (1px Border) |
| `--ok` | `#34D399` | `#059669` | Restored text underline and local-ready indicator |

Rules:
- Color is never the sole signal. Every token pill pairs color with uppercase bracketed monospace text (`[EMAIL_1]`).
- No radial neon gradients, ambient glows, or colorful marketing sections.
- Use `backdrop-filter: blur(12px)` only on floating extension popovers over host AI chat interfaces, never on marketing bands.

## 3. Typography

- **Geist Sans** for all UI copy, headings, labels, and prose.
- **Geist Mono** for redacted tokens, pasted prompt text, entity counters, logs, and `<kbd>` shortcuts.
- **Self-host the font files** with their license. Zero external font CDN requests.

| Role | Size / line (px) | Weight | Tracking | Mobile |
| :--- | :--- | :--- | :--- | :--- |
| Hero headline | 56 / 60 | 600 | -0.04em | 36 / 40 |
| Section heading | 40 / 48 | 600 | -0.03em | 28 / 34 |
| Sub-heading | 20 / 28 | 600 | -0.02em | 18 / 24 |
| Hero paragraph | 18 / 28 | 400 | -0.01em | 16 / 24 |
| Body | 15 / 24 | 400 | 0 | same |
| App controls, tables | 13 / 20 | 400 or 500 | 0 | same |
| Tokens and `<kbd>` | 12 / 16 | 500 | 0 | same |
| Metadata | 12 / 16 | 500 | 0 | same |

- No other font sizes.
- Prose is 60 to 68 characters per line.
- Headlines: 8 words or fewer, sentence case, one color, tight tracking, no stranded last word.
- All counters, scan times (`0.4ms`), and table numbers use `font-variant-numeric: tabular-nums`.

## 4. Layout and spacing

- **Spacing steps:** `4, 8, 12, 16, 24, 32, 48, 64, 96, 120`. Nothing between.
- **Distance shows grouping:** `8px` inside a unit, `16px` between items, `32px` between groups, `96px` between sections (`64px` mobile).
- A heading has at least twice as much space above it as below.
- **Site:** 12 columns, `24px` gutters, max `1160px`, `24px` side margins. Tablet 6 columns, mobile 4.
- **Alignment:** Left-aligned. Every block starts on a clean hairline grid line.
- **Surfaces:** One continuous dark/light canvas separated by `1px solid var(--line)` hairline dividers. Use a bordered surface (`--surface`) only for the live interactive redaction workbench, floating extension popovers, tables, and the extension videos. No alternating color bands.
- **Radius:** `4px` for inline token pills and `<kbd>` keycaps, `6px` for buttons and inputs, `8px` for workbench panes and floating panels. Pill radius only for primary header/closing CTAs on the marketing site if needed.
- **Shadow:** Reserved strictly for floating extension popovers over host AI chat sites: `0 12px 32px -4px rgba(0, 0, 0, 0.5), 0 0 0 1px var(--line)`.
- **Header:** `56px` height. `[M]` and name left, at most 3 links, one crisp action button right.
- **Buttons:** `36px` height (`44px` touch target on mobile). One primary and at most one secondary action per view.

### Home page (Hero = Interactive Workbench)

The live redaction workbench is the hero. No static marketing screenshots, no video, no signup walls in the hero. Headline in columns 1–7, concise value statement in columns 8–12, and the unified split-pane workbench spanning all 12 columns. Headline and workbench are visible without scrolling at `1440x900` and `390x844`, pre-loaded with realistic sample data.

```text
[M] Maskeroo                         How it works   Benchmarks   [ Add to Chrome ]

Hide private details before you ask AI.
Your text stays in local browser memory.

+--------------------------------------+--------------------------------------+
| RAW PROMPT               2 detected  | SAFE OUTPUT              0.4ms local |
|                                      |                                      |
| Send the Q3 invoice to Priya at      | Send the Q3 invoice to [PERSON_1] at |
| priya@acme.com before Friday.        | [EMAIL_1] before Friday.             |
|                                      |                                      |
| [⌘⇧R] Hide all                       | [ Copy safe text ]   [ ⌘C ]          |
+--------------------------------------+--------------------------------------+
```

Below the hero workbench, in this exact order:
1. **Round-trip proof:** Interactive 3-step trace with real-looking sample data (Masked Prompt -> AI Response with `[TOKENS]` -> Locally Restored Output with subtle emerald dashed underlines).
2. **In your AI chat:** Two muted looping videos of the real extension on ChatGPT. See **Extension videos** below.
3. **Detection matrix:** Plain hairline table of supported entity types, detection method (Regex / Local NER), what it catches vs. misses, and published benchmark latency.
4. **Local verification:** How to inspect network traffic to verify zero server calls.
5. **Quiet footer.**

### Extension videos

The site may include **two** videos, both in **In your AI chat**. The first shows paste, the found-details panel, and **Hide and paste**. The second shows ChatGPT answering with labels and the side panel restoring the real values.

- Record the real extension on ChatGPT. Use fake sample data only.
- No glow, 3D tilt, or fade stage.
- Frame: `1px` hairline, `8px` radius, full content width.
- Muted autoplay, loop, and `playsinline`, so the clips just play. If `prefers-reduced-motion` is set, do not autoplay; show controls instead.
- One sentence under each video saying what is happening.

Add a source link, company link, and plan comparison table only when they exist.
On mobile, the two workbench panes stack vertically with a `1px` hairline divider and a reachable copy button.

## 5. Components

Paths are proposed. Put shared primitives in `packages/ui/` and reuse across the web app, extension, and console.

| Component | Path | Rules |
| :--- | :--- | :--- |
| Tokens (CSS variables) | `packages/ui/tokens.css` | Single source of truth for colors, hairlines, spacing, and type |
| Button | `packages/ui/Button` | Primary (`36px`) and secondary (`1px` border) only. One primary per view. Supports inline `<kbd>` hint |
| Kbd | `packages/ui/Kbd` | Keycap: `--surface-subtle`, `1px` border, `2px` bottom border, `4px` radius, `11px` mono |
| TextPane | `packages/ui/TextPane` | Header bar (`36px` tall, `1px` bottom hairline) with visible label + live metric, editable body, preserves line breaks |
| Mark | `packages/ui/Mark` | Semantic tinted highlight + `1px` bottom border on raw PII. Click or `Enter` toggles mask/keep |
| Token | `packages/ui/Token` | Atomic monospace pill (`[EMAIL_1]`) with semantic border/fill. Same value shows the same token. Hover shows blurred original |
| FoundList | `packages/ui/FoundList` | Compact `36px` rows separated by `1px` hairlines (not cards). Category dot, raw value, token, keep toggle. Secrets first |
| PastePanel | `extension/src/panel` | Shadow DOM, `360px` wide, `--surface-elevated` with `12px` blur, anchored above chat input, never covers it |
| SidePanel | `extension/src/sidepanel` | Session mapping vault (`[TOKEN]` -> blurred original with eye-reveal) + clear session action. No marketing |
| Table | `packages/ui/Table` | Full-width hairline table for comparisons, benchmarks, and console data. Right-aligned tabular numerals |
| Notice | `packages/ui/Notice` | Inline `1px` bordered banner stating the exact problem and keyboard/click next step |

Every interactive component must implement default, hover, focus (`2px` `--focus` ring), active/pressed, disabled, loading, and error states where applicable.

### Extension behavior

- **On a supported AI chat page:** Show a small `[M]` badge in one fixed place: the top-right of the window, just below the host header. Same spot on every supported chat. Do not attach it to the host composer, send, mic, or attach buttons. Chrome asks for access to those sites when the extension is added. On first use, ask before reading the chat. Checking stays off until the person chooses **Start checking**. The badge stays visible so a missed paste or typed detail is still noticed.
- **Nothing found:** The badge stays, idle, with no label. Do not open a panel.
- **While typing:** Check the draft as it changes. When private details are found, the badge shows a small **Check** beside `[M]`. After a short pause, open the review panel without taking focus. Do not underline or restyle the host chat box.
- **Turn off:** The side panel and the badge can turn checking off. When it is off, paste and send are not held.
- **PII found on paste:** Pop open `PastePanel` (`360px`) above the AI chat textarea without covering the input:
  - Header: `2 private details found` + `Esc` keycap.
  - Rows: Compact list of detected items with category pills.
  - Footer: **Hide and paste** (`Enter` keycap, primary) and **Paste as is** (secondary).
- **Keyboard isolation:** `Enter` hides and pastes; `Escape` cancels/dismisses. Keys act only while the panel has focus.
- **Host isolation:** Do not restyle the host AI chat site. Overlays are the chat-box badge, the review panel, and the restore panel.
- **Re-hydration in AI replies:** Read the latest answer on the chat page. When it contains labels, the badge shows a small **Restore** beside `[M]`. One click shows the restored answer in Maskeroo's panel, with **Copy answer**. Do not write restored values into the AI site's page. The website still needs the answer pasted, because it cannot read another site.

### Company console

Left hairline rail navigation (`220px`), compact data tables, and rule toggles. No hero vanity numbers, donut charts, or welcome banners. Show a chart only when it directly answers an admin's question.

## 6. Motion

- **Zero bounce:** Never use spring or elastic curves. Use sharp mechanical deceleration: `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Durations:**
  - Hover / focus state changes: `100ms`
  - Extension popover entrance: `140ms` (fade + `translateY(4px)`)
  - Token swap (Raw text <-> `[TOKEN]`): `150ms`
- **Never:** Scroll-triggered reveals, parallax, looping pulses, simulated typing cursors, or confetti.
- With `prefers-reduced-motion`, all state changes execute instantaneously (`0ms`).

## 7. Words

| Use | Avoid |
| :--- | :--- |
| Hide and paste | Sanitize, Protect now |
| Copy safe text | Submit, Get started |
| 2 details hidden | Secured! |
| We couldn't check this text, so we didn't paste it. Try again. | Something went wrong |
| Your text stays on this device | Military-grade, bank-level, 100% secure |

No exclamation marks, emoji, "seamless", "effortless", "powerful", or "AI-powered". State exact mechanics and local latency instead of marketing claims. Make a privacy claim only when the build proves it.

## 8. Banned

- [ ] Emoji as icons (use Lucide icons, `1.5px` stroke, `14px` or `16px` only where functional)
- [ ] Ambient neon glows, radial gradient blobs, or decorative grid/dot backgrounds
- [ ] Three identical feature cards in a row
- [ ] Cards nested inside cards
- [ ] Marketing pill badges ("New", "Beta", "AI") without a real state
- [ ] All-caps eyebrow labels, decorative `01 / 02 / 03` numbering, or arrows added to button text
- [ ] Invented testimonials, logos, fake user counts, or unverified accuracy figures
- [ ] Stock photos or generated illustrations
- [ ] Centered hero followed by a feature card grid
- [ ] Framework default colors, radii, or shadows
- [ ] A label above every section heading
- [ ] Hype adjectives (`seamless`, `powerful`, `robust`, `revolutionize`)
- [ ] Large empty regions caused by underfilled grid columns
- [ ] Every section sharing the exact same silhouette

## 9. References

Borrow the discipline and craft, not the brand assets, layout, or copy.

| Product | Take this | Leave this |
| :--- | :--- | :--- |
| Linear | Obsidian surfaces, `1px` hairline borders, restrained semantic color, crisp typography | Project management metaphors |
| Raycast | Keyboard-first `<kbd>` ergonomics, floating translucent command panels, instant speed | Marketing promo grids and red glows |
| Vercel design guide | Proportional spacing rhythm, honest proof over decoration, tabular data | Vercel wordmark and triangle |
| Squoosh | Putting the live, working tool directly in the first viewport | Playful colors and shapes |

## 10. Build loop

Do not hand over the first render without auditing it.

1. Before coding, write the layout in five lines and name the one thing that leads.
2. Build **one screen** (the home hero workbench) and stop for review.
3. Screenshot and inspect at `1440px` and `390px`, in both Dark (primary) and Light modes.
4. Squint test: is the split workbench obviously the main thing? Is any space accidental? Do `1px` hairlines align cleanly?
5. Remove one thing that carries no functional meaning.
6. Fix the highest-impact visual flaw, screenshot again, and repeat until none is obvious.
7. Only after approval, build the next section using the exact same `packages/ui/` primitives.

## 11. Done means

- [ ] Works cleanly at `360px`, `768px`, and `1440px` in Dark and Light themes
- [ ] Every action works by keyboard with visible `<kbd>` hints and a `2px` `--focus` ring
- [ ] Text contrast is at least `4.5:1` and control/hairline borders are at least `3:1`
- [ ] Edge cases checked: long names, 50+ found items, empty, loading, and error states
- [ ] Zero network requests made from the tool while processing, masking, or restoring text
- [ ] Zero items from Section 8 appear in the build
- [ ] Screenshot reviewed by a person before merge