# How it looks (sections 0-11)

If the repository has its own design rules (such as `docs/DESIGN.md`), those win there; this file fills the gaps.

## 0. The ten things that make it his

1. **One material.** Translucent frosted surfaces with a hairline edge and at most one soft shadow.
2. **A world underneath.** Glass floats over a brand-colour mesh with grain. Working canvases add dot / ruled / graph paper.
3. **Squircle corners everywhere.** Circles only for people, status dots and round icon buttons.
4. **Chrome recedes, state gets colour.** The interface is paper and ink; colour means something.
5. **A friendly geometric sans with light headings.** Big text is weight 400-600, pulled slightly tighter, never 900.
6. **Pills act, cards hold.** Buttons and chips are pills; surfaces are large-radius cards.
7. **Things feel pressable.** Dip on press, lift barely on hover, labels crossfade in place.
8. **Real objects, not icons in boxes.** A ticket has a tear line, a countdown has split flaps, a demo actually works.
9. **Delight with a job.** A few personal touches (pixel pets, a heart cursor theme, a bouncing-shapes loader).
10. **Plain, concrete words.** "Lunch is served in Hall B", never "Elevate your experience".

## 1. One feel, two blueprints

**Always:** roomy, soft, glass over brand colours. 44px controls, 15-16px body, 22px cards, generous space.
Dense is not the goal anywhere; a tool earns room by hiding rare options, not by shrinking things.

| What you're building | Take its structure from |
|---|---|
| Landing page, public pages, dashboards | **Bento/Evento** (section 4) |
| Editors and tools | **SIMBLIP** (section 4), dressed in the same roomy glass |

## Fonts: always all three, as an option

Every site ships **Figtree**, **Plus Jakarta Sans** and **JetBrains Mono**, and a visible font choice (in settings or
the style panel, beside light/dark) that switches the whole interface between them. Figtree is the default; remember
the choice. Code and expressions stay in JetBrains Mono whatever is picked. Never Inter, Roboto or Arial.

```tsx
import { Figtree, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", preload: false });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", preload: false });
// all three .variable classes on <html>
```

```css
:root                { --font-ui: var(--font-figtree); }
[data-font="jakarta"] { --font-ui: var(--font-jakarta); }
[data-font="mono"]    { --font-ui: var(--font-mono); }
body { font-family: var(--font-ui), system-ui, sans-serif; }
```

Check layouts with mono selected: it is the widest, so labels must wrap, not clip.

## 2. Tokens

Components use tokens only: no raw hex, no raw spacing. Tint with
`color-mix(in oklch, var(--accent) 18%, var(--card))` so every theme keeps working.

### Shared

```css
@supports (corner-shape: squircle) { *, ::before, ::after { corner-shape: var(--corner-shape, squircle); } }
/* add `corner-shape: round` next to every border-radius: 50% and on switch tracks */

:root {
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 24px; --s-6: 32px; --s-7: 48px; --s-8: 72px;
  --tap: 44px; --r-1: 8px; --r-2: 12px;
}
```

### Surfaces, ink and motion

```css
:root {
  --card-r: 22px;
  --gap: clamp(10px, 1vw, 16px);
  --ease: cubic-bezier(0.65, 0, 0.35, 1);
  --ease-soft: cubic-bezier(0.45, 0, 0.25, 1);
  --d-fast: 200ms; --d: 320ms; --d-slow: 480ms;
  --shadow-lift: 0 12px 30px -12px oklch(20% 0 0 / 0.18);
  --shadow-soft: 0 6px 18px -10px oklch(20% 0 0 / 0.14);
  --shadow-float: 0 18px 50px -18px oklch(20% 0 0 / 0.28);
  --ok: #17803f; --warn: #a15c00; --bad: #c4282d;
}
[data-mode="light"] {
  --ground: #ffffff;
  --card: oklch(100% 0 0 / 0.72);
  --soft: oklch(0% 0 0 / 0.05); --soft-2: oklch(0% 0 0 / 0.09);
  --ink: #0d0d0d; --ink-2: #45464a; --ink-3: #5f6167;
  --line: oklch(0% 0 0 / 0.08);
  --hover-mix: oklch(0% 0 0 / 0.045);
}
[data-mode="dark"] {
  --ground: #0b0c0f;
  --card: oklch(17% 0.005 260 / 0.58);
  --soft: oklch(100% 0 0 / 0.08); --soft-2: oklch(100% 0 0 / 0.14);
  --ink: #f6f6f4; --ink-2: #c9cacd; --ink-3: #a2a4a9;
  --line: oklch(100% 0 0 / 0.12);
  --hover-mix: oklch(100% 0 0 / 0.05);
  --ok: #5fd28f; --warn: #ffb547; --bad: #ff7a70;
}
```

### State accents (editors and tools)

```css
:root {
  --accent-blue: oklch(0.55 0.14 255);    /* selection, focus */
  --accent-violet: oklch(0.56 0.15 295);  /* AI */
  --accent-mint: oklch(0.535 0.1129 165); /* running, live */
  --accent-amber: oklch(0.55 0.1144 80);  /* values, variables */
  --accent-rose: oklch(0.57 0.16 15);     /* errors */
  --canvas-dot: oklch(0.86 0.01 90);
  --ease-strong: cubic-bezier(0.23, 1, 0.32, 1);
}
[data-mode="dark"] {
  --accent-blue: oklch(0.74 0.12 255); --accent-violet: oklch(0.7 0.13 295); --accent-mint: oklch(0.75 0.11 165);
  --accent-amber: oklch(0.8 0.12 80); --accent-rose: oklch(0.72 0.14 15); --canvas-dot: oklch(0.3 0.012 270);
}
```

`--accent` is the brand's (or the user's chosen) tint, used for links and the call to action. Every accent is also a
text colour, so each must reach 4.5:1 on the ground and on cards.

**Type scale** (×1.25): 12 · 13.5 · 15 · 18 · 22 · 28 · 36 · 48. Body line height 1.5, headings 1.02-1.25, prose ≤65ch.

### Themes

Offer more than light and dark when the product is personal. Name them like moods, and build each from real swatches
with paper chroma kept low (loud paper looks cheap at screen size). Background = `--ground`, primary = `--accent`,
and the theme's own colours feed the backdrop mesh.

| Theme | Background | Ink | Primary |
|---|---|---|---|
| sepia | `oklch(0.97 0.014 90)` | `oklch(0.32 0.03 45)` | `oklch(0.58 0.14 255)` |
| lily (baby pink, coral) | `oklch(0.975 0.014 20)` | `oklch(0.34 0.045 20)` | `oklch(0.72 0.13 25)` |
| sea (cream, teal) | `oklch(0.964 0.023 61.2)` | `oklch(0.32 0.06 195)` | `oklch(0.522 0.089 194.8)` |
| solarized | `oklch(0.974 0.026 90.1)` | `oklch(0.267 0.049 219.8)` | `oklch(0.615 0.139 244.9)` |
| im-just-a-girl | `oklch(0.975 0.016 340)` | `oklch(0.4 0.06 335)` | `oklch(0.68 0.15 335)` |
| dim | `oklch(0.245 0.016 265)` | `oklch(0.92 0.008 260)` | `oklch(0.68 0.14 255)` |
| midnight | `oklch(0.13 0.008 270)` | `oklch(0.92 0.005 95)` | `oklch(0.68 0.14 255)` |
| mountains | `oklch(0.22 0.014 190)` | `oklch(0.9 0.012 130)` | `oklch(0.68 0.09 155)` |
| diva | `oklch(0.13 0 0)` | `oklch(0.94 0.02 340)` | `oklch(0.624 0.174 1.1)` |
| contrast | `oklch(0.05 0 0)` | `oklch(0.99 0 0)` | `oklch(0.85 0.19 95)` |

`im-just-a-girl` also swaps the cursor for a small pink heart.

## 3. Transparency and surfaces

Write only the unprefixed `backdrop-filter`. Next's CSS transformer merges a hand-written `-webkit-` pair and keeps
whichever comes last, which can delete the blur.

```css
/* Page: tiles, cards, pill bars */
.card { background: var(--card); border: 1px solid var(--line); border-radius: var(--card-r);
        backdrop-filter: blur(16px) saturate(1.4); }

/* Floating menus, flyouts, editor toolbars: thinner and brighter, so the blur reads on a small surface */
.glass { background: color-mix(in oklch, color-mix(in oklch, var(--ground) 55%, white) 55%, transparent);
         backdrop-filter: blur(20px) saturate(180%); border: 1px solid var(--line); border-radius: var(--card-r);
         box-shadow: 0 8px 30px rgb(0 0 0 / 0.06); }
[data-mode="dark"] .glass { background: color-mix(in oklch, var(--ground) 62%, transparent); }

/* Physical chrome: a specular top edge */
.liquid-glass { background: linear-gradient(to bottom, color-mix(in oklch, var(--card) 72%, transparent),
                                                       color-mix(in oklch, var(--card) 52%, transparent));
  backdrop-filter: blur(200px) saturate(170%);
  box-shadow: inset 0 1px 0 color-mix(in oklch, white 55%, transparent),
              inset 0 -1px 0 color-mix(in oklch, black 2%, transparent), 0 12px 40px rgb(0 0 0 / 0.08); }

/* Content melting under floating chrome, instead of a divider */
.progressive-blur-top { position: absolute; inset: 0 0 auto 0; height: 120px; pointer-events: none;
  backdrop-filter: blur(16px); mask-image: linear-gradient(to bottom, black 30%, transparent); }
```

- Inside a glass surface, group with `--soft` fills, not more glass or more borders. Never a bordered box in a bordered box.
- Resting cards have a hairline and no shadow.
- Blur only where something sharp is behind it. Over a smooth gradient it is invisible and costs every frame: drop it
  and keep the translucent fill. On iOS Safari with many cards, use `color-mix(in oklch, var(--card) 45%, var(--ground))`.
- Solid, not glass: side panels full of form fields, and anything text must never show through.
- In editors the mesh stays quieter (opacity about 0.45) so the work is what stands out.
- Can be offered per card: a "how see-through" slider that fades fill, border and blur together.

### The world underneath

```css
.canvas-dots { background-image: radial-gradient(var(--canvas-dot) 1px, transparent 1px); background-size: 40px 40px; }
/* ruled: horizontal 1px lines every 40px. graph: both directions. Lines = muted-foreground at 16-22%. */
```

Page mesh: layer `radial-gradient(circle at P, colour 0, transparent 58%)` at `18% 22%`, `82% 18%`, `70% 82%`,
`22% 78%` using the **brand's real colours** (light mode: mix each 55% with white), drift it over ~28s, and lay SVG
`feTurbulence` grain on top (opacity 0.09, `mix-blend-mode: overlay`). Gradients belong to this backdrop and photo
covers (which get the same grain so they feel printed), never to buttons, panels or headline text.

## 4. Arrangement

- **Space groups first, then fill, border last.** Gap between groups ≥ 2× the gap inside them.
- Label 8px above its control, 24px below the previous one. Card padding ≥ its largest inner gap.
- Nested corners are concentric: inner radius = outer − padding.
- **Page shell:** sticky identity column on the left (`clamp(300px, 34vw, 440px)`: cover, logo overlapping it by half,
  name, short bio, chips, one big CTA, socials) and a bento grid on the right. Max width ~1320px. Stacks under 860px.
- **Bento:** 4 columns, row unit = half a cell, `grid-auto-flow: dense`, sizes vary by importance (1×1, 2×1, 2×2,
  full strip). Tiles are a glance and never scroll. A tile's title sits at the bottom (`margin-top: auto`), its icon in a
  soft rounded square at the top, its arrow top right. Slim tiles turn into a single row. 2 columns under 560px.
- **Dashboard (Bento):** one row of totals across everything, then a list of cards. Each card shows its numbers as soft
  stat tiles; a number with a limit gets a thin bar, ink until 75%, amber "Getting close", red "Nearly full" at 90%.
  One solid action per card, quieter ones open in place under it, and a "Go to" row of text links into each section.
- **Public pages (Bento):** the page shell and bento grid above, phone-first, under one shared header and footer.
- **Editor / tool (SIMBLIP):** the canvas is the whole screen with dot or graph paper; sidebar, toolbar and inspector
  float over it as glass with 16-24px margins. Tools follow behaviour, selection shows in accent blue, running state in
  mint, values in amber and mono. Keyboard shortcuts and a Ctrl+K palette. Nothing on the canvas animates except the
  work itself. Settings panels are solid, with folds that show what is set. The live preview stays large.
- **Landing:** header → one sentence saying what it is, beside a working demo → real examples → every feature as a card
  with a small working picture of it → proof you can touch → how it works → price → one way in. Hero is asymmetric
  (`1.15fr / 0.85fr`), left aligned. One call to action repeats; every other link is quiet.
- **Floating bars:** a near-black pill dock at the bottom centre with the primary action inverted to white.
- **One primary action** per view. Destructive is red text, set apart, confirmed or undoable (an Undo pill beats "are
  you sure?").
- Design at 360px first. Side panels become bottom sheets under 600px. No sideways scrolling, ever.

## 5. Components

- **Button:** pill, 44px, weight 600, solid ink (accent on public pages). Secondary is a `--soft` fill with no border.
  Only crowded mouse-only toolbars may go to 36px.
- **Input:** `--soft` fill, transparent border; on focus ink border, ground background, `box-shadow: 0 0 0 4px oklch(50% 0 0 / .08)`.
  Label above; placeholder is only an example. 16px on touch.
- **Choose one of 2-5:** grey pill track, the chosen option raised in white. **Several:** chips, filled ink when on.
  **More settings:** a round + that turns into ×.
- **Nav tabs:** plain text, a 2px accent underline on the current one.
- **Section heading:** sentence case, 17-18px, weight 500, hairline above. Tiny uppercase tracked text
  (11-12px, 600, `0.06-0.12em`, muted) is only for meta labels: day dividers, ticket fields, menu groups.
- **Fold:** closed, it shows what is set, right-aligned and muted.
- **Focus:** 2px outline, offset 2px, always.
- **Scrollbars:** thin floating pill, transparent track.
- **Icons:** lucide, with a text label unless universally known.
- **Hit area:** the visible control may be small (a 28px swatch) while an `::after` reaches 44px.
- In a shadcn project, restyle through tokens to these sizes and radii; don't fork primitives.

## 6. Signature pieces

Reach for one or two per screen where the content really is that thing. All of them at once is a theme park.

- **Arrow in a circle:** 18px ring, arrow tilted 45°, straightens when the card or pill is hovered.
- **Ticket pass:** white card, QR stub behind a `2px dashed` line, half-circle notches cut with a `mask`, wide-tracked
  code. Coupons get a dashed inner outline and a ✂.
- **Stamp:** a verdict lands from `scale: 2.2; rotate: -4deg`.
- **Split-flap countdown:** faint see-through faces taking the card's colour, one soft seam.
- **Live dot:** 7px green with an expanding ring, and the word beside it.
- **Rotating word** in the headline, highlighted in the accent: "for your hackathon / workshop / tournament".
- **Device morph:** one live page changing between PC, laptop, tablet and phone frames.
- **Walkthrough:** a mini app window with a fake cursor and click ripple; pauses on hover.
- **Pixel pets:** pixelated sprites that talk in the page's own glass bubbles; hide while someone is typing.
- **Bounce loader:** shapes that change form, colour and arc on each hop.
- **Teaching marks:** a hand-drawn red loop that draws itself around the thing being explained; a half-height highlight
  under a defined term (`box-shadow: inset 0 -0.32em 0` of violet at 18%).

## 7. Type details

```css
body { font-kerning: normal; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }  /* body tracking stays 0 */
h1, h2, h3 { text-wrap: balance; }   p { text-wrap: pretty; }
.display { font-size: clamp(34px, 2.9vw, 48px); font-weight: 400; letter-spacing: -0.035em; line-height: 1.02; }
.hero-h1 { font-size: clamp(38px, 6vw, 68px); font-weight: 600; line-height: 1.05; }
.stat b  { font-size: 32px; font-weight: 400; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.logo    { font-weight: 600; letter-spacing: -0.045em; }
```

Weight carries hierarchy before size: 400 body, 500 labels and card titles, 600 headings and buttons. Nudge caps and
diagonal glyphs a fraction of a pixel for optical centring. Negative tracking is for text 28px and up (and the logo)
only; remove it when the mono font is picked.

## 8. Motion

Motion shows where something came from; it never decorates (the backdrop, pets and demos nobody waits on are the
exceptions).

- **Press:** `scale: 0.98`; large cards 0.995.
- **Timing:** `--d-fast` for feedback, `--d` for entering, `--d-slow` for big moves. Editor hovers use 160ms
  `--ease-strong` so a pointer sweeping a toolbar leaves no trail.
- **Hover:** links lift 1px with `--shadow-soft` and a faint `--hover-mix` wash; images scale 1.012. Barely.
  Guard with `@media (hover: hover)` so phones don't get stuck highlights.
- **Entrance:** `from { opacity: 0; translate: 0 14px; scale: .985 }`, staggered 40ms, once.
- **Label swap** (Copy → Copied): both stacked in one grid cell, crossfade with 6px travel, no width change.
- **Overlays:** fade + scale from 0.94 with 4px blur, from the thing that opened them.
- **Theme switch:** one view-transition crossfade of the whole page.
- **Springs** (framer-motion): default `420/26/0.9`, big sheets `300/24/1`, buttons `600/22/0.6`
  (stiffness/damping/mass). Calm variant: damping 34 / 32 / 30.
- Name the properties; never `transition: all`. Never bounce a colour fill. Don't animate frequent keyboard actions.
- Reduced motion: movement goes, spinners and live pulses stay.

## 9. Words

- Say what it is and what happens: "Create an account, confirm your email, pick a template. Your first event is free."
- Examples are specific and real-sounding (a hall, a time, a person's first name), never lorem ipsum or "Acme".
- Headings are short and plain: "Try it", "Questions", "From sign-up to event day".
- Show, don't claim: no invented statistics, testimonials or "trusted by" rows.
- State is always a word too: ✓ Valid, ! Already checked in.

## 10. Never (this is what reads as generic)

- Purple-blue gradient hero, gradient headline text, floating decorative blobs.
- Three identical icon + title + blurb cards in a row.
- Emoji as decoration, sparkle icons for "AI".
- Cramped 11-13px interfaces; Bootstrap or Material looks; stacked heavy shadows; glows.
- Square corners; boxes inside boxes; colour that means nothing; hover-only controls.
- Pill badge above the headline, "Elevate / Seamless / Unleash" copy, golden-ratio layouts for their own sake.

## 11. Before calling it done

1. All three fonts selectable and each checked; tokens only.
2. Roomy and soft, brand colours under the glass, blur only where it shows.
3. Light and dark checked; 4.5:1 text, 3:1 UI.
4. 360px, 768px, desktop: nothing cut off, no sideways scroll.
5. One primary action; targets 44px; focus visible.
6. Press, hover, loading and empty states exist; feedback appears where the person looked.
7. At least one signature piece that fits the content, and nothing from section 10.
8. Every visible mark has a job you can name.
