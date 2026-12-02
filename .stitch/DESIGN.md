# Design System: ZhiXing Studio (知行书房 · 阅读认知与行动工作台)

## 1. Visual Theme & Atmosphere
An editorial-grade personal reading cognition and action workbench inspired by Wang Yangming's philosophy of "Unity of Knowledge and Action" (知行合一). The visual atmosphere blends the quiet tactility of a contemporary architecture monograph with the precision of a modern knowledge studio — airy yet focused (Density 5/10), asymmetrically composed (Variance 7/10), with calm spring-physics micro-interactions (Motion 5/10). Surfaces feel like fine uncoated cotton paper and warm mineral stone rather than generic software chrome, creating an unmistakable aesthetic that rewards deep reading and photographs effortlessly for editorial sharing.

## 2. Color Palette & Roles
Strictly calibrated warm-stone neutral architecture with a single restrained signature accent (saturation below 65%, zero neon, zero pure black):

- **Warm Alabaster Canvas** (`#F7F5F0`) — Primary application background surface
- **Pure Cotton Surface** (`#FCFBF8`) — Elevated reading workspace and active cards
- **Soft Mineral Wash** (`#EFECE4`) — Secondary sidebar surface, quoted excerpt wells, and subtle input fills
- **Charcoal Ink** (`#1A1918`) — Primary display titles, body prose, and high-contrast ink elements (replaces pure black)
- **Stone Slate** (`#6E6A63`) — Secondary metadata, timestamps, book chapters, and helper captions
- **Hairline Limestone** (`#E2DDD2`) — 1px structural dividers, subtle card outlines, and axis rules
- **Terracotta Seal** (`#B44C3B`) — Single signature accent inspired by traditional vermilion seal ink; reserved exclusively for primary CTAs, active cognition weight emphasis, vertical quote accent bars, and active navigation indicators
- **Terracotta Mist** (`#F3E5E1`) — Subtle tinted surface for selected cognition pills and active highlight states
- **Sage Verification** (`#4E6E58`) — Muted semantic accent reserved strictly for "Action Completed / Feedback Verified" states

## 3. Typography Rules
Editorial contrast between literary warmth and analytical precision:

- **Editorial Display (Book Titles & Section Headlines):** `Instrument Serif` paired with `Noto Serif SC` — tight tracking (`-0.02em`), calm controlled scale (`24px`–`32px`), weight-driven hierarchy rather than oversized screaming headers. Used strictly for book titles, literary quotes, and editorial mastheads.
- **UI & Reading Body:** `Satoshi` paired with `PingFang SC` / `Noto Sans SC` — clean geometric humanism, relaxed reading line-height (`1.68`), max measure `65ch` for reflections and notes (`14px`–`15px`).
- **Analytical Data & Metadata:** `JetBrains Mono` — tabular numerals (`font-variant-numeric: tabular-nums`) exclusively for cognition trigger counts, percentage weights, timestamps, and feedback iteration markers (`12px`–`13px`).
- **Banned Fonts:** `Inter`, `Roboto`, `Times New Roman`, `Georgia`, `Garamond`.

## 4. Component Stylings
- **Buttons:** Flat architectural precision with tactile `-1px` active depression. Primary actions use **Terracotta Seal** (`#B44C3B`) fill with Warm Alabaster text and softly rounded corners (`10px`). Secondary actions use transparent ghost fills with `1px` **Hairline Limestone** (`#E2DDD2`) borders. Zero outer glow shadows.
- **Reading Note Entries (Excerpt + Reflection):** Avoid heavy boxed card clutter. Separate entries with generous vertical whitespace (`28px`) and `1px` top hairline rules. Book excerpts sit inside a **Soft Mineral Wash** (`#EFECE4`) inset block with a crisp `2px` **Terracotta Seal** left rule; user reflections sit directly below on open canvas with optional inline image thumbnails rounded to `10px`.
- **AI Cognition Visualization Panel:** Clean editorial data visualization — replaces chunky default progress bars with refined proportional weight bars (thin `6px` precision tracks with monospaced trigger counts and percentage callouts) and an interactive typographic word-cloud canvas using calibrated opacity and scale shifts in Charcoal Ink and Terracotta Seal.
- **ZhiXing Action & Feedback Card (3-Stage Progressive Flow):** Softly rounded container (`14px`) on **Pure Cotton Surface** (`#FCFBF8`) with whisper-soft warm shadow (`0 6px 24px rgba(26, 25, 24, 0.05)`). Structured into three visually distinct sequential bands: (1) User's Own Action Plan input first, (2) AI Blind-Spot Critique inset with subtle dashed hairline border, and (3) Real-World Feedback Log that updates the cognition status with a **Sage Verification** pill.
- **Inputs & Markdown Editor:** Label positioned cleanly above input; focus state transitions border to **Terracotta Seal** (`#B44C3B`) with a restrained `2px` **Terracotta Mist** focus ring. No floating placeholder labels.
- **Iconography:** Ultra-crisp `1.5px` stroke monochrome line icons (Lucide-style). Zero emojis anywhere in the interface.

## 5. Layout Principles
- **Asymmetric Three-Zone Desktop Workbench (1440px max-width):**
  1. **Left Book Spine Sidebar (`220px`, collapsible):** Minimal library list showing book covers/titles, cross-book Cognition Atlas link, and Action Tracker.
  2. **Center Editorial Stream (flexible ~52% width):** Focused book header, quick Markdown + image capture composer, and chronological "Excerpt + Reflection" stream with generous margins.
  3. **Right Cognition & Action Studio (`420px` sticky panel):** Top half switches smoothly between **Cognition Weight Map** and **Typographic Word Cloud**; bottom half houses the interactive **Think → AI Critique → Act & Feed Back** module.
- **Responsive Mobile Collapse (`< 768px`):** Collapses cleanly to a single-column reading and quick-capture experience with a compact top book switcher and a fixed bottom segmented switcher toggling between "Notes", "AI Insights", and "Action Loop". Minimum `44px` touch targets; zero horizontal overflow.

## 6. Motion & Interaction
- **Physics:** Weighty, calm spring transitions (`stiffness: 100, damping: 20`) — never linear, never bouncy-cartoonish.
- **Reveal & Feedback:** Staggered opacity + subtle `6px` upward translation when AI clustering renders cognitive weights; smooth cross-fade when toggling between Weight Ranking and Word Cloud. Hardware-accelerated `transform` and `opacity` only.

## 7. Anti-Patterns (Strictly Banned)
- No emojis anywhere in labels, tabs, tags, or headings
- No AI purple/blue neon gradients or glowing button shadows
- No `Inter` font or generic serif fonts (`Times New Roman`, `Georgia`)
- No pure `#000000` black or harsh `#FFFFFF` glare boxes with thick dark borders
- No generic 3-column equal-width SaaS marketing cards
- No fake fabricated telemetry metrics or `LABEL // 2025` cliché headers
- No overlapping text on images or cluttered multi-row toolbars
