# Fitness Coaching App — Design System (`design.md`)

> Derived from 6 core mobile screens (Home Dashboard, Activity Analytics, Food Library, Edit Exercise + Destructive Sheet, Assign Program + Success Sheet, and Workout Type Wizard). Designed **Dark-First** with a WCAG-accessible **Light Mode** counterpart that preserves the brand's kinetic electric-lime identity.

---

## 1. Design Philosophy & Visual Direction

- **Aesthetic**: *Kinetic Athletic Precision* — obsidian dark surfaces paired with high-voltage electric lime (`#C7FF00`), italic display numerals for forward momentum, and ultra-clean bento card geometry.
- **Hierarchy**: Flat, border-defined surfaces in Dark Mode (`#000000` canvas → `#141414` cards → `#1F1F1F` elevated sheets/wells) paired with soft-neutral layered surfaces in Light Mode (`#F5F5F7` canvas → `#FFFFFF` cards → `#F2F2F7` inset wells).
- **Signature Motifs**:
  1. **Electric Lime (`#C7FF00`)** as the unmistakable primary brand and active-state signal.
  2. **Bold Italic Numerals** for KPIs, dates, and growth percentages (conveys speed and athletic energy).
  3. **Pill-First Controls** (`9999px` radius) for CTAs, chips, filter pills, and segmented toggles contrasted against generous `16px–20px` rounded cards.
  4. **Floating Detached Bottom Sheets** (`28px` radius, inset from screen edges with a subtle drag handle) for high-focus confirmations and completion states.

---

## 2. Color System (Dark Mode & Light Mode)

### Crucial Light-Mode Contrast Rule for Electric Lime
`#C7FF00` achieves **17.9:1** contrast on `#000000`, but only **1.17:1** on `#FFFFFF` (illegible for text, icons, or chart lines).  
To preserve brand identity *and* meet WCAG AA/AAA accessibility in Light Mode:
- **Keep `#C7FF00` for solid fills** (primary buttons, selected pills, selected wizard cards, FABs) paired with `#09090B` dark ink (~17:1 contrast).
- **Use Deep Volt (`#4F6D00` / `#5C7F00`) for lime text, standalone icons, and chart strokes** on light surfaces (≥ 5.4:1 contrast on `#FFFFFF`).

### 2.1 Surfaces & Backgrounds

| Token | Role | Dark Mode | Light Mode | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | App background | `#000000` | `#F5F5F7` | Main scrollable screen canvas (Home, Analytics, Library) |
| `--bg-canvas-pure` | Wizard / Form canvas | `#000000` | `#FFFFFF` | High-focus form & wizard screens (`Edit exercise`, `Which workout type?`) |
| `--surface-card` | Primary card | `#141414` | `#FFFFFF` | Bento cards, chart containers, meal card content, inputs |
| `--surface-card-outlined` | Outlined list card | `#0A0A0A` | `#FFFFFF` | Unselected wizard option cards (`Full body`, `Glute focus`) |
| `--surface-elevated` | Elevated container | `#1F1F1F` | `#FFFFFF` | Floating bottom sheets, popovers (add shadow in Light Mode) |
| `--surface-well` | Inset media / control well | `#1F1F1F` | `#F0F0F3` | Circular back/close buttons, meal photo panel, toggle track |
| `--surface-scrim` | Modal backdrop | `rgba(0, 0, 0, 0.60)` | `rgba(9, 9, 11, 0.40)` | Dimmed overlay behind floating bottom sheets |

### 2.2 Borders & Dividers

| Token | Role | Dark Mode | Light Mode | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--border-subtle` | Card & input border | `#212121` | `#E5E5EA` | Standard `1px` card stroke, list dividers, search bar |
| `--border-strong` | Outlined card / focus | `#2E2E2E` | `#D1D1D6` | Unselected wizard cards, active input focus ring |
| `--border-handle` | Sheet grab handle | `#474747` | `#C7C7CC` | `36px × 4px` pill handle inside floating sheets |

### 2.3 Text & Iconography (Ink)

| Token | Role | Dark Mode | Light Mode | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--text-primary` | Primary ink | `#FFFFFF` | `#09090B` | Headings, KPI numerals, card titles, active input values |
| `--text-secondary` | Secondary ink | `#A1A1A1` | `#52525B` | Card labels (`Programs`), subtitles, descriptions, unselected chips |
| `--text-muted` | Tertiary / metadata | `#6B6B6B` | `#71717A` | Timestamps (`5d`, `1w`), `You` tags, chart axis (`Week 1`), placeholders |
| `--text-on-accent` | Ink on Electric Lime | `#000000` | `#09090B` | Text & icons inside `#C7FF00` buttons, pills, FABs, selected cards |
| `--text-on-accent-muted` | Subtitle on Lime | `rgba(0, 0, 0, 0.68)` | `rgba(9, 9, 11, 0.70)` | Subtitle text inside selected wizard cards (`Best fit: Upper / Lower`) |
| `--text-on-danger` | Ink on Danger fill | `#FFFFFF` | `#FFFFFF` | Text inside `#FF5555` / `#E53935` destructive buttons |

### 2.4 Brand Accent Tokens

| Token | Role | Dark Mode | Light Mode | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--accent-primary` | Primary brand fill | `#C7FF00` | `#C7FF00` | Primary CTAs, active chips, FAB, selected wizard card, active tab thumb |
| `--accent-primary-pressed` | Pressed brand fill | `#B2E600` | `#B5EB00` | Active/pressed state for `#C7FF00` surfaces |
| `--accent-ink` | Accent text & icons | `#C7FF00` | `#4F6D00` | Category labels (`Breakfast`), `+100%`, `31 days`, `2 activities`, icons on cards |
| `--accent-stroke` | Chart lines & bars | `#C7FF00` | `#658A00` | Activity bars, spline chart strokes, step progress segments |
| `--accent-tint` | Soft accent surface | `rgba(199, 255, 0, 0.14)` | `rgba(199, 255, 0, 0.24)` | Area chart gradient top, subtle accent pill tint (`▶ Preview`) |
| `--accent-dim` | Inactive/dimmed lime | `#5B7500` | `#A3BF3B` | Dimmed accent elements under modal scrims or secondary progress |

### 2.5 Semantic & Nutrition Macro Colors

| Token | Role | Dark Mode | Light Mode | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--status-danger` | Destructive / alert | `#FF5555` | `#DC2626` | Delete button, warning triangle, notification bell dot, `Delete exercise` text |
| `--status-success` | Success / brand dot | `#85E13A` | `#16A34A` | `Program assigned` checkmark circle, `My brand` color indicator |
| `--macro-calories` | Energy / kcal icon | `#C7FF00` | `#658A00` | Flame icon beside calorie count |
| `--macro-protein` | Protein icon | `#38BDF8` | `#0284C7` | Lightning bolt icon (`31g`) |
| `--macro-carbs` | Carbs icon | `#C7FF00` | `#658A00` | Wheat icon (`48g`) |
| `--macro-fat` | Fat icon | `#F59E0B` | `#D97706` | Droplet icon (`4g`) |
| `--badge-food` | Food log avatar badge | `#FFA755` | `#EA580C` | Circular utensil badge on client avatars |
| `--badge-habit` | Habit log avatar badge | `#C084FC` | `#9333EA` | Circular sprout badge on client avatars |
| `--chart-inactive` | Inactive data point | `#383838` | `#D4D4D8` | Inactive 30-day dots, `Ended` legend dot, baseline stroke |

---

## 3. Typography

### Font Family
- **Primary UI & Display**: `Inter`, `SF Pro Display` (iOS), `Roboto` (Android), `system-ui, sans-serif`.
- **Numeric Style**: Enable `font-variant-numeric: tabular-nums` for KPI counters, dates, and macro counts.
- **Signature Italic Rule**: Use **Bold Italic (`700 italic`)** specifically for hero KPI numerals (`6`, `0`, `+99`, `25`), growth deltas (`+100%`), and bottom-nav labels (`Home`, `Feed`, `Chat`, `Account`). Keep body copy, titles, and buttons upright.

### Type Scale

| Style Token | Size / Line-Height | Weight & Style | Tracking | Example Usage |
| :--- | :--- | :--- | :--- | :--- |
| `display-kpi` | `28px / 32px` | `700 Italic` | `-0.02em` | Bento card counters (`6`, `+99`), Calendar date (`25`) |
| `display-kpi-sm` | `22px / 26px` | `700 Italic` | `-0.02em` | Analytics mini-card numbers (`2`, `6`, `0`), `+100%` |
| `heading-screen` | `24px / 30px` | `700 Regular` | `-0.02em` | Screen titles (`Food library`, `Activity`, `Which workout type?`) |
| `heading-section` | `18px / 24px` | `600 Regular` | `-0.01em` | Modal titles (`Delete exercise?`, `Program assigned`), editable title (`ASAAA`) |
| `title-card` | `15px / 20px` | `600 Regular` | `-0.01em` | Meal titles, chart headers (`Client activity`), workout option titles |
| `body-regular` | `14px / 20px` | `400 Regular` | `0em` | Input text, client names, empty state (`Your day is clear`) |
| `body-strong` | `14px / 20px` | `600 Regular` | `0em` | Primary pill CTA text (`Next`, `Done`, `Delete`), active pills |
| `label-section` | `13px / 18px` | `600 Regular` | `0em` | Group headers (`Splits`, `Focus`, `Category`, `Notes`), `121 Meals` |
| `caption` | `12px / 16px` | `400–500 Regular` | `0.01em` | Subtitles, macro values (`31g`), `vs last month`, `Logged food` |
| `micro-label` | `11px / 14px` | `600 Regular` | `0.04em` | Uppercase metadata (`STARTS`, `ENDS`), `Breakfast` tag, `Week 1` |
| `nav-label` | `11px / 14px` | `500 Italic` | `0em` | Bottom tab bar labels (`Home`, `Feed`, `Chat`, `Account`) |

---

## 4. Spacing, Layout & Grid

Base unit: **`4px`** (standard rhythm in multiples of `4px` and `8px`).

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--space-1` | `4px` | Micro gaps (icon-to-macro value, dot spacing) |
| `--space-2` | `8px` | Chip row gaps, inline icon-to-label spacing, mini-card grid gutter |
| `--space-3` | `12px` | Bento grid gutter (`image.png`), vertical stack between cards |
| `--space-4` | `16px` | Standard screen horizontal padding, internal card padding |
| `--space-5` | `20px` | Section separation, bottom sheet internal padding |
| `--space-6` | `24px` | Major vertical rhythm (header to content, sheet icon to title) |

### Screen Layout Rules
- **Horizontal Screen Margin**: `16px` on mobile (`360px–430px` viewports).
- **Bento Grid (Home)**: 2 equal columns, `12px` gap.
- **Analytics KPI Strip**: 4 equal columns (or horizontally scrollable on `< 360px`), `8px` gap.
- **Bottom Safe Area**: Reserve `72px` + system inset for screens with the Bottom Navigation Bar; reserve `84px` for screens with a sticky bottom CTA (`Next`) or FAB.

---

## 5. Border Radius & Elevation

### Border Radii

| Token | Value | Components |
| :--- | :--- | :--- |
| `--radius-sm` | `10px` | Center `+` nav button, small square badges |
| `--radius-md` | `12px` | Text inputs, search bar, textarea |
| `--radius-lg` | `16px` | Meal cards, wizard option cards, analytics mini-KPI cards |
| `--radius-xl` | `20px` | Home bento cards, chart cards, review summary card |
| `--radius-sheet` | `28px` | Floating bottom sheets (all 4 corners rounded) |
| `--radius-pill` | `9999px` | Primary/destructive CTAs, chips, filter pills, circular icon buttons, FAB |

### Elevation Strategy
- **Dark Mode**: **Zero drop shadows** on standard cards. Depth is communicated strictly through tonal steps (`#000000` → `#141414` → `#1F1F1F`) and crisp `1px` borders (`#212121` / `#2E2E2E`).
- **Light Mode**: Combine subtle `1px solid #E5E5EA` borders with whisper-light elevation shadows:
  - `--shadow-card`: `0 1px 2px rgba(0, 0, 0, 0.04), 0 1px 3px rgba(0, 0, 0, 0.02)`
  - `--shadow-fab`: `0 4px 14px rgba(0, 0, 0, 0.14)`
  - `--shadow-sheet`: `0 16px 40px rgba(0, 0, 0, 0.14), 0 2px 8px rgba(0, 0, 0, 0.06)`

---

## 6. Component Library Specifications

### 6.1 Top App Bar
- **Height**: `56px`, horizontal padding `16px`.
- **Dashboard Variant** (`image.png`): Left `32px` circular avatar + `My Space` (`15px` medium) + down chevron; right `24px` notification bell with `8px` `--status-danger` dot top-right.
- **Sub-Screen Variant** (`image_2–6`): Left `40px` circular back (`<`) or close (`×`) button (`--surface-well` fill, `--text-primary` icon), `12px` gap, `heading-screen` title. Optional right `40px` circular confirm button (`--accent-primary` fill, `--text-on-accent` checkmark).

### 6.2 Bottom Navigation Bar
- **Height**: `64px` (+ safe area), background `--bg-canvas` (Dark: `#000000`, Light: `#FFFFFF` with `1px solid #E5E5EA` top border).
- **5 Slots**: `Home`, `Feed`, Center Quick-Add (`+`), `Chat`, `Account`.
- **Active State**: Icon & italic label in `--accent-ink` (Dark: `#C7FF00`, Light: `#4F6D00`; optionally add a `32px × 4px` `--accent-primary` pill indicator above icon in Light Mode).
- **Inactive State**: `--text-muted`.
- **Center Quick-Add**: `34px × 34px` rounded-square (`10px` radius) filled with `--text-secondary` in Dark Mode or `--text-primary` in Light Mode, with contrasting `+` glyph.

### 6.3 Bento KPI & Quick-Action Cards
- **Surface**: `--surface-card`, `1px solid --border-subtle`, `--radius-xl` (`20px`), padding `16px`.
- **Layout**:
  - Top row: Left `display-kpi` italic value (`6`, `0 views`, `+99`) or status dot (`My brand`); Right `24px` filled icon in `--accent-ink`.
  - Bottom row (min `28px` gap): Left `--text-secondary` label (`Programs`); Right `14px` chevron `>` in `--text-muted`.

### 6.4 Meal / Media Split Cards (`Food library`)
- **Surface**: `--surface-card`, `1px solid --border-subtle`, `--radius-lg` (`16px`), `overflow: hidden`, height `~118px`.
- **Left Panel (38% width)**: `--surface-well` background housing a centered circular overhead meal photo (`84px` diameter).
- **Right Panel (62% width, `12px 14px` padding)**:
  - Category tag (`Breakfast`) in `micro-label` `--accent-ink`.
  - Meal title in `title-card` `--text-primary` (single-line ellipsis or 2-line clamp).
  - Energy row: `--macro-calories` flame icon + `345 kcal` (`12px` `--text-primary`).
  - Macro row (`10px` gap): Protein (`--macro-protein` bolt), Carbs (`--macro-carbs` wheat), Fat (`--macro-fat` droplet) with `12px` `--text-secondary` values.

### 6.5 Selectable Option Cards (`Which workout type?`)
- **Unselected**: `--surface-card-outlined`, `1px solid --border-strong`, `--radius-lg` (`16px`), padding `16px`. Left `22px` icon in `--accent-ink`, right stacked title (`--text-primary`) + subtitle (`--text-secondary`).
- **Selected**: Solid `--accent-primary` (`#C7FF00`) fill, `0px` border, icon & title in `--text-on-accent`, subtitle in `--text-on-accent-muted`.

### 6.6 Buttons & FAB
- **Primary Pill CTA** (`Next`, `Done`): Full width, height `52px`, `--radius-pill`, `--accent-primary` fill, `--text-on-accent` `15px` semibold.
- **Destructive Pill CTA** (`Delete`): Full width, height `52px`, `--radius-pill`, `--status-danger` fill, `--text-on-danger` `15px` semibold.
- **Ghost Text Button** (`Cancel`, `Delete exercise`): Height `44px`, transparent fill, `--text-secondary` (Cancel) or `--status-danger` (Delete).
- **Floating Action Button (FAB)**: `56px × 56px` circle, `--accent-primary` fill, `--text-on-accent` `24px` `+` icon, `16px` margin from bottom-right (`--shadow-fab` in Light Mode).
- **Inline Quick-Add Button** (`Sunday 25` card): `32px × 32px` circle, `--text-primary` fill with `--bg-canvas-pure` `+` icon.

### 6.7 Chips, Filter Pills & View Switcher
- **Filter / Category Chips**: Height `36px`, horizontal padding `16px`, `--radius-pill`.
  - Unselected: `--surface-card`, `1px solid --border-subtle`, `--text-secondary`.
  - Selected: `--accent-primary` fill, no border, `--text-on-accent` semibold.
- **View Switcher (List / Grid)**: `--surface-well` pill track (`72px × 36px`, `3px` padding) with `30px` circular `--accent-primary` active thumb and `--text-on-accent` icon.

### 6.8 Inputs & Search Bar
- **Height**: `48px` (single-line) or `88px` min-height (multiline `Notes`).
- **Styling**: `--surface-card` fill, `1px solid --border-subtle`, `--radius-md` (`12px`), horizontal padding `14px`.
- **Placeholder**: `--text-muted`. **Focus**: `1.5px solid --accent-stroke`.

### 6.9 Data Visualizations
1. **30-Day Activity Sparkline** (`image.png`):
   - Baseline of 30 evenly spaced `4px` circles in `--chart-inactive`.
   - Active days rise vertically as `5px`-wide pill-capped bars (`9999px` radius) in `--accent-stroke`.
2. **Mini 4-Bar KPI Sparkline** (`image_4.png`):
   - 4 slots (`4px` wide, `4px` gap): zero values render as `4px` `--chart-inactive` dots; positive values render as pill bars (`8px–18px` tall) in `--accent-stroke`.
3. **Smooth Spline Area Charts** (`image_4.png`):
   - Cardinal/monotone bezier curve, `2px` stroke in `--accent-stroke`.
   - Vertical linear gradient fill from `--accent-tint` (top) to `transparent` (bottom).
   - Comparison series (`Ended`): `1.5px` flat/smooth stroke in `--chart-inactive`.
   - X-axis labels (`Week 1`–`Week 4`): `11px` `--text-muted`, no gridlines.

### 6.10 Client Activity Rows & Avatar Micro-Badges
- **Row**: `12px` vertical padding, `1px solid --border-subtle` bottom divider (omitted on last item).
- **Avatar**: `38px` circle with an `18px` circular semantic badge anchored bottom-right (`2px` stroke matching `--surface-card` to create a clean cutout): `--badge-food` for meals, `--badge-habit` for habits.
- **Content**: Bold client name (`--text-primary`) + inline muted role/timestamp (`You · 5d` in `--text-muted`), secondary subtitle below (`--text-secondary`).

### 6.11 Step Progress Indicators
- **Segmented Linear Bar** (`Assign program`): Full width below header, `3px` height, `6px` gaps between segments, `--radius-pill`, filled in `--accent-stroke`, remaining in `--chart-inactive`.
- **Dot-Pill Stepper** (`Which workout type?`): Centered in header; completed = `6px` circle (`--accent-stroke`), current = `20px × 6px` pill (`--accent-stroke`), upcoming = `6px` circle (`--chart-inactive`).

### 6.12 Floating Bottom Sheets (Modals)
- **Container**: Detached floating card inset `16px` from left, right, and bottom edges; `--surface-elevated` fill, `--radius-sheet` (`28px`), padding `12px 20px 24px` (`--shadow-sheet` in Light Mode).
- **Anatomy**:
  1. Top grab handle (`36px × 4px`, `--border-handle`, centered).
  2. `44px` semantic icon (`--status-danger` warning triangle or `--status-success` solid check circle).
  3. Centered `heading-section` title + `14px` `--text-secondary` subtitle.
  4. Full-width pill CTA + optional ghost `Cancel` action below.

---

## 7. Screen-by-Screen Blueprint

| Screen | Reference | Canvas | Key Patterns |
| :--- | :--- | :--- | :--- |
| **Home ("My Space")** | `image.png` | `--bg-canvas` | Workspace header, 2×2 bento KPI grid, Today schedule card, 30-day bar sparkline, Clients progress feed, 2-col library cards, 5-tab bottom bar |
| **Edit Exercise + Delete Sheet** | `image_2.png` | `--bg-canvas-pure` | Dismiss/Confirm header, inline editable title, wrapping category chips, segmented media input + preview badge, notes textarea, floating destructive sheet |
| **Food Library** | `image_3.png` | `--bg-canvas` | Back header, primary segment pills, search bar, meal-type filter chips, count + filter/view toolbar, split photo meal cards, bottom-right FAB |
| **Activity Analytics** | `image_4.png` | `--bg-canvas` | Back header, timeframe pill, 4-col mini-KPI sparkline strip, 3 stacked spline area charts, Top active clients leaderboard |
| **Assign Program + Success Sheet** | `image_5.png` | `--bg-canvas` | Close header + 3-segment progress bar, review summary card with start/end date range & duration, client chip card, floating success sheet |
| **Workout Type Wizard** | `image_6.png` | `--bg-canvas-pure` | Back button + dot-pill stepper, large question title, solid-lime selected card, grouped outlined option cards (`Splits`, `Focus`, `Styles`), sticky `Next` CTA |

---

## 8. Implementation Tokens (CSS Variables)

```css
/* ==========================================================================
   LIGHT MODE (Default / :root)
   ========================================================================== */
:root {
  /* Surfaces */
  --bg-canvas: #F5F5F7;
  --bg-canvas-pure: #FFFFFF;
  --surface-card: #FFFFFF;
  --surface-card-outlined: #FFFFFF;
  --surface-elevated: #FFFFFF;
  --surface-well: #F0F0F3;
  --surface-scrim: rgba(9, 9, 11, 0.40);

  /* Borders */
  --border-subtle: #E5E5EA;
  --border-strong: #D1D1D6;
  --border-handle: #C7C7CC;

  /* Ink / Text */
  --text-primary: #09090B;
  --text-secondary: #52525B;
  --text-muted: #71717A;
  --text-on-accent: #09090B;
  --text-on-accent-muted: rgba(9, 9, 11, 0.70);
  --text-on-danger: #FFFFFF;

  /* Brand Accent */
  --accent-primary: #C7FF00;
  --accent-primary-pressed: #B5EB00;
  --accent-ink: #4F6D00;
  --accent-stroke: #658A00;
  --accent-tint: rgba(199, 255, 0, 0.24);
  --accent-dim: #A3BF3B;

  /* Semantic & Macros */
  --status-danger: #DC2626;
  --status-success: #16A34A;
  --macro-calories: #658A00;
  --macro-protein: #0284C7;
  --macro-carbs: #658A00;
  --macro-fat: #D97706;
  --badge-food: #EA580C;
  --badge-habit: #9333EA;
  --chart-inactive: #D4D4D8;

  /* Elevation */
  --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.04), 0 1px 3px rgba(0, 0, 0, 0.02);
  --shadow-fab: 0 4px 14px rgba(0, 0, 0, 0.14);
  --shadow-sheet: 0 16px 40px rgba(0, 0, 0, 0.14), 0 2px 8px rgba(0, 0, 0, 0.06);

  /* Radii */
  --radius-sm: 10px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-sheet: 28px;
  --radius-pill: 9999px;
}

/* ==========================================================================
   DARK MODE (Signature Theme)
   ========================================================================== */
[data-theme="dark"] {
  /* Surfaces */
  --bg-canvas: #000000;
  --bg-canvas-pure: #000000;
  --surface-card: #141414;
  --surface-card-outlined: #0A0A0A;
  --surface-elevated: #1F1F1F;
  --surface-well: #1F1F1F;
  --surface-scrim: rgba(0, 0, 0, 0.60);

  /* Borders */
  --border-subtle: #212121;
  --border-strong: #2E2E2E;
  --border-handle: #474747;

  /* Ink / Text */
  --text-primary: #FFFFFF;
  --text-secondary: #A1A1A1;
  --text-muted: #6B6B6B;
  --text-on-accent: #000000;
  --text-on-accent-muted: rgba(0, 0, 0, 0.68);
  --text-on-danger: #FFFFFF;

  /* Brand Accent */
  --accent-primary: #C7FF00;
  --accent-primary-pressed: #B2E600;
  --accent-ink: #C7FF00;
  --accent-stroke: #C7FF00;
  --accent-tint: rgba(199, 255, 0, 0.14);
  --accent-dim: #5B7500;

  /* Semantic & Macros */
  --status-danger: #FF5555;
  --status-success: #85E13A;
  --macro-calories: #C7FF00;
  --macro-protein: #38BDF8;
  --macro-carbs: #C7FF00;
  --macro-fat: #F59E0B;
  --badge-food: #FFA755;
  --badge-habit: #C084FC;
  --chart-inactive: #383838;

  /* Elevation (tonal borders only) */
  --shadow-card: none;
  --shadow-fab: 0 4px 16px rgba(199, 255, 0, 0.20);
  --shadow-sheet: none;
}
```

---

## 9. Accessibility & Quality Checklist

- **Contrast**: Never render `--accent-primary` (`#C7FF00`) as text or thin strokes on Light Mode backgrounds; always use `--accent-ink` (`#4F6D00`, 5.8:1 on `#FFFFFF`) or `--accent-stroke` (`#658A00`).
- **Touch Targets**: All interactive icons (circular back/close buttons, notification bell, `+` quick-add, view toggle) must maintain a minimum `44px × 44px` hit target even when visually `32px–40px`.
- **Color Independence**: Macros (`kcal`, `g`), chart legends (`Active` / `Ended`), and status sheets always pair color with distinct iconography and text labels.
- **Motion**: Use `200ms cubic-bezier(0.2, 0.8, 0.2, 1)` for floating sheet entrances and `150ms ease-out` for chip/card selection transitions; respect `prefers-reduced-motion`.
