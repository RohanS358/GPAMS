# Principles, craft and audit (sections 12-16)

## 12. Principles to design by

From practical.ui (Bogdan Petrescu), put as rules.

| Principle | Do | Check |
|---|---|---|
| **Intuitive navigation** | usable with almost no guidance; a clear nav bar, calls to action where they apply, hints inline | go through the screen; anything confusing or unnecessary is simplified or removed |
| **Simplify to clarify** | one clear next step per context | can a first-time visitor say what to do in 5 seconds? |
| **Minimalism that is fast** | light and swift; content and function first | no background video, no tooltip that repeats a label, no carousel hiding content |
| **The person is in control** | expect interruption: save drafts, let them finish later; menus open on click, not hover; offer pages or "Show more" over endless scroll | close the tab mid-form and come back: is the work there? |
| **Universal design** | clear language, large targets, captions or subtitles for audio and video; what helps a few helps everyone | keyboard only, 200% zoom, sound off: still works? |
| **Microinteractions** | a small animation or sound that confirms and makes dull tasks pleasant | every one answers "what just happened?"; sound has a mute and is never the only signal |
| **Old rules, new tools** | keep established patterns; adopt a trend only when it serves the person | would this still make sense in five years? |

## 13. Craft: 20 terms, each one checkable

| Term | Rule | Check |
|---|---|---|
| Kerning | leave it on (`font-kerning: normal`) | look at AV, To, Wa in headlines |
| Tracking | 0 for body; slightly negative only on large display; positive on small caps meta | no tightened small text |
| Leading | body 1.5, headings 1.02-1.25 | wrapped headings neither collide nor float apart |
| Line length | prose 45-75 characters (`max-width: 65ch`) | widest screen too |
| x-height | judge fonts by it: the same px looks bigger in one face | recheck sizes after switching font |
| Widow | `text-wrap: balance` on headings, `pretty` on paragraphs | no lone last word |
| Optical centre | nudge play icons, arrows and caps until they look centred | zoom into round buttons |
| Tabular numbers | `font-variant-numeric: tabular-nums` on timers, prices, tables | digits don't jiggle |
| OKLCH | mix hovers and tints in OKLCH so every hue changes evenly | compare hover on light and dark tints |
| Safe area | `viewport-fit=cover` + `env(safe-area-inset-*)` | docks clear the home bar |
| Touch target | 44px; 24px absolute floor | run `audit.js` |
| Affordance | pressable looks pressable, draggable looks grabbable | find the controls without hovering |
| Layout shift | reserve space for images, QR, fonts, scrollbars (`scrollbar-gutter: stable`) | nothing jumps while loading or opening |
| Optimistic update | show the result at once, sync behind, roll back with a message and Undo on failure | throttle the network and press |
| Progressive disclosure | common things visible, rare ones one step away; a closed fold shows its value | count what is on screen at first |
| Combobox | long lists get type-to-filter with arrow keys and Enter | no 30-item scroll to pick one thing |
| Stagger | list items enter 40ms apart, once | not replayed on every re-render |
| Origin-aware animation | menus and popovers grow from their trigger (`transform-origin`) | open one near each screen edge |
| Interruptible animation | transitions or springs for anything a person can reverse, not keyframes | double-click an opening panel |
| Shared element transition | a card grows into its detail view (View Transitions API, `view-transition-name`), fading where unsupported | you can see where the new view came from |

## 14. Signs it was made by AI

Check every screen against all twenty. **Never** = remove. **Limit** = part of this style, allowed only as described;
beyond that it is the tell.

| # | Sign | Rule here |
|---|---|---|
| 1 | Pills and tags | **Limit:** pills are for things you press and live status. No decorative tags or badge above a headline. |
| 2 | Italic words for flair | **Never.** |
| 3 | Instrument Serif | **Never.** The three fonts only. |
| 4 | Tight letter spacing | **Limit:** large display and the logo only. |
| 5 | Over-detailed fake UI | **Limit:** a demo works or is a simple picture; no dozens of tiny fake labels. |
| 6 | Dividers everywhere | **Limit:** space first; hairlines only between settings sections or in long lists. |
| 7 | Too many shades and opacities | **Limit:** only the tokens: `--ink`, `--ink-2`, `--ink-3`, `--soft`, `--soft-2`, `--line`. |
| 8 | Borders on every container | **Limit:** the outer glass surface gets the hairline; nothing inside it does. |
| 9 | Over-detailed diagrams | **Never:** one idea per diagram. |
| 10 | Text that says it twice | **Never:** no subtitle restating the title, no status shown as both text and pill. |
| 11 | Code-style breadcrumbs | **Never** (`~/home/section`). |
| 12 | Numbered sections | **Never** as decoration; numbers only for steps done in order. |
| 13 | Eyebrow labels | **Never** above a heading. |
| 14 | Dithering | **Never.** |
| 15 | ASCII art | **Never.** |
| 16 | Squircles | **Limit:** this style keeps them: one radius family, concentric. |
| 17 | Mono everywhere | **Limit:** code and values, or the whole UI only when the person picks the mono font. |
| 18 | All-caps subtitles | **Never.** Caps only on tiny data labels (ticket field, day divider). |
| 19 | Gradient backgrounds | **Limit:** only the backdrop mesh in the brand's real colours, with grain. |
| 20 | Titles ending in a period | **Never.** |

## 15. Mistakes already made (don't repeat them)

From real audits of SIMBLIP and Bento/Evento; full reports in `audits/`, open one only if needed.

**Layout**
| What went wrong | Cause | Do instead |
|---|---|---|
| Phone page 1239px wide (also a 379px card page) | `grid-template-columns: 1fr` has an `auto` minimum | `minmax(0, 1fr)`, `min-width: 0` |
| Header rows spread 200px apart on short pages | spare grid height shared between rows | `grid-template-rows: auto 1fr` |
| 9 working tools squeezed into 370px while 7 got the wide pane | width chosen per section by hand | decide by job: tools wide, looks keep the preview large |
| Narrow desktop window clipped the toolbar off-screen | condensing keyed on touch, not width | respond to width, whatever the input |
| Dock didn't fit a phone once buttons grew to 44px | sized with mouse targets | measure at touch size; icons with `aria-label` under 480px |
| Pixel pets walked over buttons on phones | decoration not given way | floating decoration hides on small screens and while typing |
| Status bar wrapped to three lines | nothing allowed to truncate or hide | truncate names, drop minor counts |

**Navigation**
| What went wrong | Cause | Do instead |
|---|---|---|
| "Admin" heading appeared twice | group was a label on its first item | groups are data; print the label where the group changes |
| 13 to 20 items in one flat list | no sub-structure | group by job, 6 or so groups |
| Current tab off-screen in a sideways nav | strip never scrolled | scroll the current tab into view |
| Links vanished on phones | `display: none` with no replacement | every hidden control has a phone home |
| Reload always landed on Overview | section not in the URL | put view state in the URL |
| A button opened the old section | target not updated after a move | after moving something, grep every link to it |
| "Not set up" with no way to set it up | dead end | error and empty states link to the fix |

**Hierarchy and words**
| What went wrong | Do instead |
|---|---|
| Save state shown as text and pill; same card in two places | say and place everything once |
| One long panel mixing content with rare settings | content first, then folds; a fold with something set opens itself |
| 5 unlabelled icon buttons per card | one labelled primary plus a "more" menu with words |
| Folded groups looked like empty headings | every fold has a chevron |
| "Homepage" for what was visit statistics | name things for what they show |
| Several tools stacked in one scroll, setup at the bottom | tabs, each findable |

**Accessibility**
| What went wrong | Do instead |
|---|---|
| 103 of 189 controls under 24px | grow the hit area, keep the visual size |
| Muted text at 70% opacity read 2.37:1 | never fade `muted` further for prose |
| Accents tuned as fills failed as text (1.75-2.4:1) | every accent passes 4.5:1; check all theme × accent pairs by script |
| Hover-revealed buttons invisible to keyboard | `:focus-visible` reveals them too |
| Hover highlight stuck on phones | hover styles only under `@media (hover: hover)` |
| Pinch zoom disabled to stop iOS input zoom | 16px inputs; never disable zoom |

**Motion and speed**
| What went wrong | Do instead |
|---|---|
| 400ms anticipation curve on every hover flickered | short plain ease-out for fills |
| `transition: all` | name the properties |
| Command palette animated on every Ctrl+K | frequent keyboard actions are instant |
| Animating width/height made sidebars stutter | transform and opacity; or `grid-template-rows` for folds |
| Frosted blur on 24 tiles cost 170ms a frame | blur only where something sharp is behind |
| Blur disappeared from the build | never hand-write the `-webkit-` pair |

**Code**
| What went wrong | Do instead |
|---|---|
| `useEffect(() => el.scrollIntoView())` crashed (it now returns a promise) | braces, so effects return nothing by accident |
| A fix for one page broke the layout of short ones | after a layout change, measure every section |

## 16. How to audit

Run this on request, and on your own screens before calling them done.

1. Open the real page. Check **1440, 1200, 768, 375 and 360px** (touch on phone widths), light and dark, all three fonts.
2. At each width run [audit.js](audit.js) in the page. It reports sideways scroll, small and unnamed controls, tiny
   text, duplicate ids, repeated headings, titles with periods and `transition: all`. It can't judge the rest.
3. By hand: keyboard-only walk, reduced motion, slow network, long names, empty and error states, contrast.
4. Go through sections 12-15.
5. Report a score out of 4 for **copy, visuals, colour, type, spacing, experience**, then findings: priority, evidence
   (a number or a `file:line`), **root cause**, fix.
6. Mark each ✅ fixed · ➖ fine as is · ⏭ left, with the reason. Say plainly what you did **not** check.
7. Fix the cause shared by many findings first, then re-measure. A new mistake worth remembering gets a row in section 15.
