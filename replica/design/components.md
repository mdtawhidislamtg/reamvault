# Design System & Component Specs: DocScanner Suite

Derived by inspecting [recon.md](file:///root/doc-scanner-replica/replica/recon.md) and measuring the 8 reference screenshots in [replica/screens](file:///root/doc-scanner-replica/replica/screens) (`gp-01.png`–`gp-08.png`, `333x592` reference renders).

## Step 1 Measurements (Empirical Notes)

- **Measured Original Brand & Neutral Roles:**
  - Original brand accent: `#00aa9a` / `#1abcaa` (teal active indicator, CTA buttons, tab underline) with `#07494f` deep teal camera rail and `#ddf5f3` OCR highlight tint (`gp-03.png`–`gp-05.png`). **Replaced cleanly** with neutral placeholder `accent` `#2f5bea` (`accent-soft` `#eef2ff`, `camera-bg` `#0b1017`) until `/replica-brand`.
  - Original dark viewer action bar (`gp-03.png`): `#2a3a4a` slate bar with `#ffffff` icon+label pairs. Mapped to `surface-dark` (`#1e293b`) + `text-on-dark` (`#f8fafc`).
  - Original neutral scale (6 steps observed): `#ffffff` canvas, `#f7f7f7` control/bar surface, `#efefef`/`#e1e1e1` dividers, `#8b8b8b`/`#4d4d4d` muted labels, `#000000` primary text. Mapped to `bg`, `surface`, `border`, `border-input`, `text-muted`, `text`.
  - Original overlay transform handles (`gp-06.png`): blue vector rectangle `#3680f4` with circular corner drag handles. Mapped to `accent` token (`2px` stroke + `12px` circular handles with `24px`/`44px` hit target).
- **Typography Scale:** Clean geometric grotesque sans-serif (`Inter` on web, system `Roboto` / `Inter` on Android) + monospace (`JetBrains Mono`) for OCR indices/logs; snapped to `12 / 14 / 16 / 20 / 28 / 40` px.
- **Spacing & Radii:** Strict `4px` base grid (`0, 4, 8, 12, 16, 24, 32, 48, 64`). Radii: `sm 6px` (chips/tags), `md 10px` (buttons/inputs/cards), `lg 16px` (modals/bottom sheets/camera cards), `pill 999px` (FAB/search/badges).
- **Layout Metrics:** Web max content width `1280px`, sidebar `256px`, header height `56px`; mobile bottom nav `64px`, dark page action bar `60px`, breakpoints `640 / 768 / 1024 / 1280`.
- **Clean-Room Assets:** All icons use **Lucide** (MIT); all copy, empty states, and illustrations are authored fresh; **zero** crown/paywall badges or CamScanner watermarks exist anywhere in this system.

---

## Component Specifications

### Button
- **variants:** `primary`, `secondary`, `ghost`, `danger`, `dark-ghost` (for camera/viewer dark bars)
- **sizes:** `sm` (`32px`), `md` (`40px`), `lg` (`48px`)
- **states:** `default`, `hover`, `active` (scale `0.98` or tint shift), `focus-visible` (`2px` ring `focus-ring`, `2px` offset), `disabled` (50% opacity, `pointer-events: none`), `loading` (inline spinner, label preserved for screen readers)
- **tokens:** `primary`: `bg-accent text-on-accent hover:bg-accent-hover`; `secondary`: `bg-surface text-text border border-border-input`; `ghost`: `bg-transparent text-text hover:bg-surface-hover`; `danger`: `bg-danger text-on-accent`; `radius-md`, `text-sm` (`600` weight)
- **a11y:** Native `<button type="button|submit">`, `aria-busy="true"` while loading, `disabled` attribute (never clickable div), visible focus ring on keyboard navigation
- **used on:** all (`S01`–`S30`)

### IconButton
- **variants:** `ghost`, `surface`, `dark` (viewer/camera top bars), `fab` (primary circular camera trigger)
- **sizes:** `sm` (`32x32`), `md` (`40x40`, minimum `44x44` touch hit area on mobile), `fab` (`56x56` pill)
- **states:** `default`, `hover`, `active`, `focus-visible` (`2px` `focus-ring`), `disabled`, `loading`
- **tokens:** `radius-pill` (`fab`) or `radius-md`, `text` or `text-on-dark`, `bg-accent text-on-accent shadow-pop` (`fab`)
- **a11y:** Mandatory `aria-label` describing action (e.g., `"Toggle flash"`, `"Rotate page 90 degrees"`), decorative Lucide icon marked `aria-hidden="true"`
- **used on:** `S03`, `S04`, `S10`–`S20`, `S22`, `S29`

### Input & SearchInput & PasswordField
- **variants:** `text`, `search` (leading search icon + clear button), `password` (reveal/hide toggle)
- **sizes:** `sm` (`36px`), `md` (`40px`), `lg` (`48px`)
- **states:** `default`, `hover`, `focus` (`2px` `focus-ring` border), `filled`, `error` (`border-danger` + `text-danger` helper message), `disabled`, `read-only`
- **tokens:** `bg-bg text-text border border-border-input radius-md`, placeholder `text-text-muted`, error banner `bg-danger-soft text-danger`
- **a11y:** Explicit `<label for>` linked by id, `aria-invalid="true"` + `aria-describedby` pointing to error text on validation failure, clear button has `aria-label="Clear search"`
- **used on:** `S01`, `S02`, `S03`, `S04`, `S05`, `S08`, `S16`, `S18`, `S22`, `S27`, `S28`, `S29`

### SegmentedToggle (`Image | Text`, `Image | Word`)
- **variants:** `underline` (observed in `gp-03.png` `Image | Text`), `pill` (observed in `gp-05.png` `Image | Word`)
- **sizes:** `md` (`40px` height)
- **states:** `active` (bold label + `2px` `accent` indicator bar or elevated pill), `inactive` (`text-muted`), `focus-visible`, `disabled` (while OCR pending)
- **tokens:** `bg-bg border-b border-border` (`underline`) or `bg-surface p-1 radius-pill`, active label `text-accent-text` (`underline`) / `bg-surface-elevated text-text shadow-card` (`pill`)
- **a11y:** `role="tablist"`, tabs use `role="tab"`, `aria-selected`, `Left/Right Arrow` keyboard navigation between tabs, paired with `role="tabpanel"`
- **used on:** `S17`, `S18`, `S29`

### DocumentCard (List & Grid)
- **variants:** `grid` (thumbnail card), `list` (compact horizontal row), `shared` (collaborator avatar + role badge), `trash` (deletion timestamp + restore/purge actions)
- **sizes:** `grid` (`min-w-[160px]`), `list` (`min-h-[72px]`)
- **states:** `default`, `hover`, `selected` (checkbox + `2px` `accent` border + `bg-accent-soft`), `syncing` (spinner badge), `sync-error` (`warning` retry badge), `password-locked` (lock icon badge), `empty` (handled by `EmptyState`)
- **tokens:** `bg-surface-elevated border border-border radius-md shadow-card`, metadata `text-xs text-text-muted`, badges `bg-accent-soft text-accent-text`
- **a11y:** Entire card title is interactive link/button, multi-select checkbox uses real `<input type="checkbox">` with document title in `aria-label`, status badge announced via readable text (not color alone)
- **used on:** `S03`, `S04`, `S05`, `S06`, `S09`, `S28`

### FolderBreadcrumb & FolderTreeNode
- **variants:** `breadcrumb` (horizontal mobile/web trail), `tree` (collapsible web sidebar node)
- **sizes:** `md` (`36px` row height)
- **states:** `collapsed`, `expanded`, `active` (`bg-accent-soft text-accent-text`), `locked` (lock icon), `hover`, `focus-visible`, `drag-over` (dashed `accent` outline)
- **tokens:** `text-sm text-text`, active `bg-accent-soft text-accent-text radius-sm`, divider `text-text-muted`
- **a11y:** Breadcrumb wrapped in `<nav aria-label="Folder breadcrumb">`; tree uses `aria-expanded` on folder disclosure button and `Up/Down/Left/Right` arrow support
- **used on:** `S04`, `S06`, `S28`

### TagChip & TagPicker
- **variants:** `display` (color dot + label), `filter` (toggleable pill), `removable` (edit mode with `X` button)
- **sizes:** `sm` (`24px`), `md` (`32px`)
- **states:** `unselected`, `selected` (`bg-accent-soft border-accent text-accent-text`), `hover`, `focus-visible`, `disabled`, `empty` ("No tags yet — create one")
- **tokens:** `radius-pill`, `text-xs`, unselected `bg-surface border border-border text-text-muted`
- **a11y:** Filter chips expose `aria-pressed`; remove button has `aria-label="Remove tag {name}"`
- **used on:** `S04`, `S05`, `S16`, `S28`

### BottomNavigationBar
- **variants:** `mobile-4tab` (`Home`, `Files`, `Tools`, `Me`) with centered/elevated `Scan` FAB
- **sizes:** `height: 64px` (`--layout-bottom-nav-height`), FAB `56x56px`
- **states:** `active` (`text-accent-text` + filled/emphasized icon), `inactive` (`text-muted`), `badge` (sync/job count dot), `focus-visible`
- **tokens:** `bg-surface-elevated border-t border-border shadow-card`, FAB `bg-accent text-on-accent shadow-pop`
- **a11y:** Wrapped in `<nav aria-label="Primary">`, active destination uses `aria-current="page"`, each item has visible text label (never icon-only bottom nav)
- **used on:** `S03`, `S04`, `S07`, `S08`

### TopAppBar
- **variants:** `default` (back + title + action icons), `search` (embedded `SearchInput`), `selection` (count + `Select All` + batch actions), `dark-camera` (translucent `camera-bg` overlay with Close/Flash/HD/Menu)
- **sizes:** `height: 56px` (`--layout-header-height`)
- **states:** `default`, `scrolled` (`border-b border-border shadow-card`), `multi-select`, `dark-overlay`
- **tokens:** `bg-bg text-text` (light) or `bg-camera text-text-on-dark` (camera), action icons `40x40px`
- **a11y:** `<header>` landmark, primary title in `<h1>` or `<h2>`, back button always labeled `aria-label="Back"`
- **used on:** `S03`–`S25`, `S28`, `S29`

### BottomActionToolbar
- **variants:** `dark-viewer` (observed in `gp-03.png`: `Rotate`, `Markup`, `Word`, `Signature`, `Note`), `light-card` (observed in `gp-05.png`: `Identification range`, `Translate`, `Copy text`, `Export as Word`), `multi-select` (`Share`, `Move`, `Tag`, `Merge`, `Delete`)
- **sizes:** `height: 60px` (`--layout-action-toolbar-height`)
- **states:** `default`, `active` (selected editing tool highlighted in `accent`), `disabled`, `loading`
- **tokens:** `bg-surface-dark text-text-on-dark` (`dark-viewer`) or `bg-surface-elevated text-text border-t border-border shadow-pop` (`light-card`)
- **a11y:** `role="toolbar"`, each action is a `<button>` with icon (`18-20px`) + `12px` visible label, `aria-pressed` for toggle tools
- **used on:** `S16`, `S17`, `S18`, `S19`

### CameraQuadOverlay & CropLoupe
- **variants:** `live-camera` (viewfinder polygon detection), `manual-crop` (8-handle perspective quad + corner zoom loupe)
- **sizes:** responsive full-canvas overlay
- **states:** `auto-snapped` (solid `accent` border), `dragging-handle` (magnified corner loupe visible), `invalid-quad` (`danger` dashed border when polygon self-intersects), `processing`
- **tokens:** polygon stroke `2px` `accent` or `danger`, handle fill `on-accent` with `2px` `accent` ring (`28px` touch handle)
- **a11y:** On web/desktop and TalkBack/Switch Access, each of the 4 corner handles (`Top-Left`, `Top-Right`, `Bottom-Right`, `Bottom-Left`) is keyboard-focusable (`role="slider"` / arrow-key nudging in 1% increments) + `Auto-Fit` / `Full Image` one-tap buttons
- **used on:** `S10`, `S14`

### FilterCarousel & SliderControl
- **variants:** horizontal filter preset cards (`Original`, `Lighten`, `Magic Color`, `Grayscale`, `B&W`, `Eco`, `Remove Shadow`, `Enhance`), plus parameter slider drawer (`Brightness`, `Contrast`, `Detail`)
- **sizes:** thumbnail `64x80px`, slider track `4px` height, thumb `20x20px`
- **states:** `unselected`, `selected` (`2px` `accent` frame + slider icon indicator), `processing`, `disabled`
- **tokens:** `bg-surface-dark text-text-on-dark` (mobile dark bar) or `bg-surface text-text` (web), slider fill `bg-accent`
- **a11y:** Filter options behave as `role="radiogroup"` (`aria-checked`); sliders use native `<input type="range">` with visible numeric value + `aria-label`
- **used on:** `S15`

### InteractiveTransformBox
- **variants:** `signature` (observed in `gp-06.png`), `stamp`, `text-box`, `watermark`
- **sizes:** dynamic normalized bounds (`x_norm`, `y_norm`, `width_norm`, `height_norm`)
- **states:** `idle` (no chrome), `selected` (`2px` `accent` border + 4 corner handles + rotation handle + quick menu `Apply to All Pages` / `Delete`), `dragging`, `resizing`, `rotating`
- **tokens:** border `border-accent`, handles `bg-on-accent border-2 border-accent radius-pill`, context menu `bg-surface-elevated shadow-pop radius-md`
- **a11y:** Focusable overlay region (`tabindex="0"`) with arrow keys to nudge position, `+`/`-` keys to scale, `Delete`/`Backspace` to remove, and explicit context button for `Apply to All Pages`
- **used on:** `S19`, `S20`, `S29`

### Modal & BottomSheet
- **variants:** `center-modal` (observed in `gp-08.png`: `Set PDF Access Password`), `bottom-sheet` (observed in `gp-08.png`: Share / Export / More sheet), `confirm-danger` (permanent purge)
- **sizes:** modal `max-w-[440px]`, bottom sheet `max-h-[85vh]`
- **states:** `closed`, `open`, `loading` (submit disabled with spinner), `error` (inline validation banner)
- **tokens:** backdrop `rgba(11,16,23,0.55)`, panel `bg-surface-elevated radius-lg shadow-pop border border-border`
- **a11y:** `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, automatic focus move to first interactive field/close button, `Escape` closes, focus trapped inside while open, restores trigger focus on close
- **used on:** `S01`, `S06`, `S09`, `S16`, `S22`, `S24`, `S28`, `S29`

### Dropzone (Web Upload & Online PDF Tools)
- **variants:** `inline-dashboard` (`S28`), `tool-workspace` (`S30`)
- **sizes:** `min-h-[200px]` (`tool-workspace`), `min-h-[120px]` (`inline-dashboard`)
- **states:** `idle`, `drag-over` (`border-accent bg-accent-soft`), `uploading` (determinate progress bar + filename + cancel), `processing`, `error` (unsupported format or >40 MB Office limit), `disabled`
- **tokens:** dashed `2px` `border-border-input`, hover/drag `border-accent bg-accent-soft`, `radius-lg`
- **a11y:** Clicking or pressing `Enter`/`Space` triggers hidden `<input type="file">`; upload status and errors announced via `aria-live="polite"`
- **used on:** `S28`, `S30`

### Toast & ProgressBanner
- **variants:** `info`, `success`, `warning` (offline/conflict), `error` (with `Retry` button), `progress` (sync / batch OCR)
- **sizes:** `min-w-[280px] max-w-[440px]`, `radius-md`
- **states:** `entering`, `visible`, `dismissing`
- **tokens:** `info`/`progress`: `bg-surface-dark text-text-on-dark`; `success`: `bg-success-soft text-success border border-success`; `warning`: `bg-warning-soft text-warning border border-warning`; `danger`: `bg-danger-soft text-danger border border-danger`; `shadow-pop`
- **a11y:** `role="status"` (`aria-live="polite"`) for info/success; `role="alert"` (`aria-live="assertive"`) for errors; dismiss button `aria-label="Dismiss notification"`
- **used on:** all (`S01`–`S30`)

### EmptyState & Badge
- **variants:** `EmptyState` (`no-scans`, `empty-folder`, `zero-search`, `empty-trash`, `no-shared`); `Badge` (`neutral`, `accent`, `success`, `warning`, `danger`)
- **states:** `default`, `actionable` (primary CTA button e.g. `Scan your first document`)
- **tokens:** `EmptyState`: `bg-surface border border-border radius-lg p-8 text-center`; `Badge`: `radius-pill px-2.5 py-0.5 text-xs`
- **a11y:** Never convey status solely by badge color—always include text/icon; EmptyState heading uses semantic `<h2>`/`<h3>`
- **used on:** `S03`, `S04`, `S05`, `S06`, `S07`, `S09`, `S20`, `S28`
