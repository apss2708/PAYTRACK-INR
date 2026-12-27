# Design System: PayTrack INR

**Source of truth** for the visual language. Tokens live in
`src/app/globals.css` (`:root`); components should consume tokens, not
one-off hex values. The server PDF (`src/lib/pdf/ReceiptPdf.tsx`) mirrors
this system in print form.

## 1. Visual Theme & Atmosphere

Warm, paper-like, and trustworthy — “ink on paper” for an Indian fintech
utility. A dark warm-charcoal **command rail** (controls) contrasts with a
bright paper **receipt stage** (the document). The receipt is styled as a
detachable pass: oversized amount, perforation line, verification stub.
Density is low and calm; this is a 30-second tool, not a dashboard.

## 2. Color Palette & Roles

| Descriptive name | Hex | Role |
| --- | --- | --- |
| Paper Cream | `#F7F1EA` (`--page-bg`) | Page background / stage behind the pass |
| Card Ivory | `#FFFAF2` (`--card`) | Light surfaces |
| Warm Ink | `#1C1917` (`--ink`) | Primary text; headings |
| Warm Charcoal Rail | `#211D19` (`--rail`) | Command rail background |
| Rail Ivory | `#F5EFE6` (`--rail-ink`) | Text on the rail |
| Rail Stone | `#A89F92` (`--rail-muted`) | Secondary text on the rail |
| Saffron Deep | `#C74E24` (`--accent`) | Primary actions, links (AA with white text) |
| Saffron Bright | `#E26A3B` (`--accent-bright`) | Decorative gradients/glow only — never text/buttons |
| Ember Hover | `#9A3D1E` (`--accent-strong`) | Hover/active state of primary actions |
| Deep Emerald | `#047857` | Success (AA) |
| Deep Amber | `#B45309` | Testnet/warning (AA) |
| Alert Red | `#B91C1C` | Errors/failed status |
| Sand Stroke | `#E6DAC9` (`--stroke`) | Borders on paper |

Contrast rules: body text ≥ 4.5:1, large text ≥ 3:1 (WCAG AA). Saffron
Bright is decorative only because white on `#E26A3B` fails AA.

## 3. Typography

| Role | Face | Usage |
| --- | --- | --- |
| Display | Fraunces (serif) | Hero headline, receipt network title, **amount** only |
| UI | IBM Plex Sans | Everything else: labels, buttons, card titles |
| Mono | IBM Plex Mono fallback stack | Account IDs, hashes, memo (via `font-mono`) |

- Amounts are always tabular-nums; INR uses `en-IN` grouping with 2
  fraction digits.
- Labels: 10–11px, uppercase, wide tracking, muted ink — never below 10px.
- Type scale follows an 8pt spacing rhythm (4/8/12/16/24/32/48).

## 4. Geometry, Elevation, Motion

- **Radius tiers:** 12px inputs/chips, 16px inner cards, 24px outer
  surfaces (rail, pass). Pills for toggles/badges/buttons-in-rows.
- **Elevation:** whisper-soft shadow on the rail; the pass has the deepest
  shadow (it is the document). Flat dashed separators inside the pass.
- **Motion:** 150ms hover/focus, 250ms panel/tab transitions, 350ms
  receipt entrance, 600ms INR count-up. All gated by
  `prefers-reduced-motion`. No scroll-jacking, no parallax — utility first.
- **Focus:** 2px saffron focus rings (`focus-visible`) everywhere
  interactive; never remove outlines without a replacement.

## 5. Component Architecture

- **Atoms:** Button (primary = Saffron Deep filled; secondary = outline;
  ghost icon = CopyButton), Input, Chip, SegmentedControl (sliding thumb),
  Badge, Skeleton.
- **Molecules:** CopyField (label + mono value + copy), TransferRow
  (identicon from → arrow → identicon to), StatPair (amount/timestamp),
  FxTicker (live dot + sparkline).
- **Organisms:** CommandRail (dark tabbed panel: Lookup / Accounts /
  Recent), TicketReceipt (the pass: amount hero, perforation, QR stub,
  purpose-on-pass), ReceiptActions.

## 6. Dark Theme

`[data-theme="dark"]` on `<html>` flips the paper tokens to warm charcoal
(page `#171310`, ink `#F3ECE1`, surface `#2A231C`, stroke `#453B2F`) and
brightens the accent for dark backgrounds. The command rail is already
dark in both themes. Choice persists in `localStorage` (`paytrack.theme`),
falls back to `prefers-color-scheme`, and is applied pre-paint by an
inline script in `app/layout.tsx` (no FOUC). Print and PDF always render
light — the QR code background intentionally stays white in both themes.

## 7. Layout Principles

- Desktop: sticky topbar, compact hero, `340px` rail + fluid stage;
  receipt max-width keeps lines scannable. Mobile (<1024px): single
  column rail-first, pass below; no horizontal overflow at 390px.
- The stage never shows a blank box: empty state is a ghost pass outline.
- Print/PDF: rail and actions hidden; technical details always expanded;
  PDF mirrors the pass (dark header band, big amount, stub with link).
