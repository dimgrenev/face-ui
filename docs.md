# Face UI — agent guide

Build with `@userface/face-ui-react`. Read the constitution (1–2) before composing UI; consult the reference (3–4) on demand.

Generated sources define props, defaults and token values:

| Question | Source |
| --- | --- |
| Props, types, defaults, keyboard, ARIA | `<Name>/<Name>.json`, generated from the JSDoc in `<Name>/<Name>.tsx` |
| Token names and values | `design-system/generated/token-manifest.json` |
| Status, category, related components | `component-registry.json` |
| Removed or renamed API | `MIGRATION.md` and `migrations.json` |

## 1. Rules

### 1.1 Imports

Import `@userface/face-ui-react` and load `assets/styles/index.css` once; no provider required. Optional hosts: `/overlay-provider`; metadata: `/gallery/meta`. `Overlay`, `Toggle`, `Sidebar` are legacy `/compat` exports. Choose current components in 1.4.

### 1.2 Text owns visible copy

Visible copy belongs to a control's content prop or `Text`, never bare `<p>`, `<span>`, `<h1>`–`<h6>`, `<label>` or layout text nodes.

- `variant` sets presentation: `body` (default), `muted`, `heading`, `h1`–`h6`, `label`, `kbd`, `code`, `markdown`, `blockquote`. `as` sets the element; keep heading order. `size` (`xs`–`xl`) overrides the variant's size.
- App UI keeps the defaults, so text aligns with controls.
- Editorial and landing copy: `heightMode="content" inset="none" membrane={false}`.
- Inside an inline parent: `as="span" membrane={false}`.
- Controls own text: pass `Button` children, `Input label`, `Checkbox label` or `Modal title` without a `Text` wrapper.

```tsx
<Text variant="h2">Billing</Text>
<Text variant="muted" size="sm">Invoices are sent on the 1st.</Text>
<Text as="p" heightMode="content" inset="none" membrane={false}>Long-form paragraph.</Text>
```

### 1.3 Geometry

- Each component's membrane (`--uf-membrane`, 1px) owns its boundary and adjacent spacing. Never add inter-component margins or negative offsets.
- Separate groups with `gap` on a flex or grid container, using `--uf-spacing-*` tokens.
- Set `membrane={false}` only where a parent boundary already owns the spacing; it removes the box and keeps identity, state and focus.
- Single-line controls are 32px plus two 1px membranes: 34px. Labelled fields are taller; align their control bodies.
- Use `icon`/`iconPosition` slots, never icon margins. Icon/label spacing includes Tile button insets and membranes.
- Width comes from `fullWidth` where the contract offers it, otherwise from `style.width`.
- CSS size: unitless values mean pixels.

### 1.4 Choosing a component

| Need | Use | Not |
| --- | --- | --- |
| Any visible copy | `Text` | bare HTML text |
| Prose from a Markdown string | `Markdown` | hand-written HTML |
| Code sample or log | `Code` | `<pre>` |
| A glyph inside a control | `Icon` | inline `<svg>` |
| Grouped content surface | `Card` | a styled `div` |
| Toolbar or header row | `Bar` | an ad hoc flex row |
| A line between sections | `Separator` | `<hr>`, borders |
| Status label or count | `Badge` | coloured `Text` |
| Row with icon, meta and actions | `Tile` | `Button` with custom children |
| Action | `Button` | `<button>`, a clickable `div` |
| Text or number entry | `Input` (`multiline` for long text) | `<input>`, `<textarea>` |
| One value from a list | `Select` | `Menu` |
| Two to five options in one strip | `SegmentedControl` | `Tabs` |
| Options that each need a visible row | `Radio` | `Select` |
| Independent on/off inside a form | `Checkbox` | `Switcher` |
| Setting that applies immediately | `Switcher` | `Checkbox` |
| Number on a scale | `Slider` | `Input type="number"` |
| Score | `Rating` | stars in `Text` |
| Date, time or period field | `Date` | `Input type="date"` |
| Always-visible month grid | `Calendar` | `Date` |
| Files | `Upload` | `<input type="file">` |
| Switching sibling panels | `Tabs` | `SegmentedControl` |
| Collapsible sections | `Accordion` | `Tile` plus state |
| Location in a hierarchy | `Breadcrumb` | `Text` with slashes |
| Paged results | `Pagination` | two `Button`s |
| Multi-step flow | `Steps` | `Tabs` |
| Product navigation at the top | `Navigation` | a `Bar` of links |
| Product navigation at the side | `Panel` | `Tree` |
| Hierarchy that expands | `Tree` | `Accordion` |
| Sections of the current document | `Toc` | `Tree`, `Navigation` |
| Non-interactive hint | `Tooltip` | `Popover` |
| Small interactive surface | `Popover` | `Tooltip` |
| List of actions | `Menu` | `Select` |
| Search over commands | `Command` | `Menu` |
| Focused task or inspection | `Modal` | `Popover` |
| Transient notice | `Toast` through `useToast()` | `Modal`, `alert()` |
| Task completion | `Progress` | `Meter` |
| Known measurement, such as a quota | `Meter` | `Progress` |
| Loading placeholder | `Skeleton` | a spinner in content |
| Person or entity | `Avatar` | `Media` |
| Image, video or audio | `Media` | `<img>`, `<video>` |
| Rotating showcase | `Carousel` | a scroller |
| Tabular data | `Table` | a grid of `Card` |
| A region that scrolls | `Scroll` | an `overflow: auto` wrapper |
| Existing `Overlay` code | `Tooltip`, `Popover` | `Overlay` |
| Existing `Toggle` code | `SegmentedControl` | `Toggle` |
| Existing `Sidebar` code | `Panel` | `Sidebar` |

### 1.5 Layers

- `Tooltip` informs, `Popover` holds interactive content, `Menu` runs actions, `Select` chooses a value, `Command` searches, `Modal` holds a named task.
- Keep `surface="auto"` on `Select`, `Date`, `Menu`, `Command`, `Navigation` and `Panel`: contextual on wide screens, a sheet or dialog below 900px.
- Pass one real trigger element; a custom trigger forwards `ref` and props, and a string renders as a `Button`.
- Escape/outside press dismiss only the top layer. Modals trap and restore focus, making the background inert.
- Set `data-theme`/overrides on `html`; portals cannot inherit subtree themes.
- Name every dialog and floating surface with `title`, `aria-label` or `aria-labelledby`.

### 1.6 Before shipping

- [ ] All copy goes through 1.2; heading levels are in order.
- [ ] Components chosen by meaning (1.4); no compat names; no raw `<button>`, `<input>`, `<select>`.
- [ ] No margins between components; gaps use spacing tokens.
- [ ] Icon-only controls and unlabelled fields have `aria-label`.
- [ ] Overlays keep `surface="auto"` and work at 360px wide.
- [ ] The console shows no `Face UI <Component>: invalid …` report (2.8).

## 2. API conventions

Contracts take precedence over these shared rules; report contradictions as library bugs.

### 2.1 State

- State is `x` (controlled), `defaultX` (read on mount), `onXChange({ x })` (user proposals). Names: `value`, `checked`, `files`, `open`, `expanded`, `collapsed`, `search`, `page`, `step`, `index`, `viewDate`, `sort`, `selectedRows`.
- Parent updates, reset and normalization never call `onXChange`. Refused proposals leave the accepted value unchanged.
- `null` is a value (nothing selected), not a switch to uncontrolled mode.
- `disabled`/`readOnly` block users, not parent updates.
- The end of a gesture is `onXCommit({ x })`, alongside the live `onXChange`.

### 2.2 Collections and selection

- `items` contains `{ value, label, disabled?, icon?, textValue? }`, groups `{ type: 'group', label, items }` or dividers `{ type: 'separator' }`. Nested children use `items`.
- Keys are strings, including `''`; missing or duplicate values are dropped. Input arrays are `readonly`; callbacks receive fresh arrays.
- `multiple` switches the shape of the value: `string | null` becomes `string[]`. There is no `selectionMode` or `type`.
- Display items (`Breadcrumb`, `Steps`) use optional `key`; definitions (`columns`, `presets`) use `id`. `Id` suffixes denote DOM ids, e.g. `panelId`.

### 2.3 Names

- Use native ARIA (`aria-label`, `aria-labelledby`, `aria-describedby`, `aria-expanded`, `aria-busy`), never camelCase aliases.
- `align`, `iconPosition`, `placement`, `labelPosition` use logical `start`/`end`. `chevron="down" | "end"` mirrors in RTL. Only anchored floating surfaces have physical `side`.
- One name per concept: no aliases or deprecated synonyms. Removed names are in `MIGRATION.md`.

### 2.4 Content and strings

- `children` is main content. `content` is a second region for trigger children (`Tooltip`, `Popover`) or panel-owning items.
- A surface names its regions `title`, `description` and `footer`. A label is made of `label`, `meta`, `icon` with `iconPosition`, and `actions`.
- Internal control strings (close, clear, next page, remove) use one `labels` object with shared keys. Caller copy (`label`, `placeholder`, `title`, `description`) uses separate props without English defaults; empty strings never erase accessible names.
- JSON face documents address components with slot descriptors `{ "__componentName__": "Name", ...props }`.

### 2.5 Fields

Fields (`Input`, `Select`, `Date`, `Radio`, `Rating`, `Slider`, `SegmentedControl`, `Upload`) share anatomy and `label`, `description`, `error`, `labelPosition`. Naming priority: `aria-labelledby`, `aria-label`, visible `label`. `error` marks invalidity without a live region; `required` adds a marker. `Checkbox`/`Switcher` labels name individual options; group them in `<fieldset>`.

### 2.6 Forms

- Form controls take native `name`, `form`, `required`, `disabled` and `autoFocus`, and submit through `FormData` — `Select`, `Date` and `SegmentedControl` included.
- `form.reset()` restores defaults silently. A `disabled` control, including one inside `<fieldset disabled>`, is left out of submission.
- The browser runs interactive validation; the component supplies the constraints and shows the message.

### 2.7 DOM ownership and events

- `ref`, `id`, `className`, `style` and native attributes target the control/semantic root, or overlay content, never the spacing wrapper.
- Native handlers retain their signature and run first; `preventDefault()` cancels built-in behavior. Semantic callbacks receive one details object.

### 2.8 Invalid input

- Invalid data never throws: fallback, numeric clamping (integers truncate), bad/duplicate-item removal (first wins), positional keys or mode projection. Development reports once: `Face UI <Component>: invalid <prop> <value>; <outcome>.` Production is silent.
- Empty text means absent. Numeric strings become pixels for CSS sizes (development report); numeric props fall back.
- Types are checked by TypeScript in code and by the contract validator in face documents.
- A report is a defect in your data: fix the document. Face UI's own scenarios render with zero reports.

### 2.9 Extending

Add a prop only for a new observable effect: no aliases, inert props or mutually cancelling switches. Prefer an existing native attribute or `style`. Record the decision in the prop's JSDoc, the contract source.

---

<!-- SEPARATOR:CONSTITUTION_END -->

## 3. Recipes

### 3.1 Settings screen

`Panel` sections, `Bar` header/actions, `Text` titles/help, `Input`/`Select`/`Switcher`/`Checkbox`/`Date` values, `Button` save/reset. Wrap fields in one `<form>` for native reset/validation.

### 3.2 Search and commands

Use `Command` for discovery, `Menu` for object actions, `Popover` for rich content. Keep responsive `surface="auto"` where supported.

### 3.3 Documentation page

`Toc` for the sections, `Text` for the hierarchy, `Markdown` for authored prose, `Code` for samples, `Table` for reference data, `Accordion` for the FAQ.

### 3.4 Data-heavy page

`Bar` for filters and actions, `Table` for the data, `Pagination` under it, `Modal` with `placement="end"` as an edge sheet for the row detail, `Skeleton` while the first page loads.

### 3.5 Landing page

`Text heightMode="content" inset="none" membrane={false}` for copy; `Card` blocks, `Media`/`Carousel` imagery, `Button` actions, `Code` install commands, `Accordion` FAQ.

### 3.6 Pill geometry

Rounded single-line controls keep ordinary content coordinates. Text-facing ends
add `--uf-pill-text-outset` (2px); icon-facing ends match the block inset, and
icon-only controls stay square. Membrane pairs extra padding with negative surface
margins, extending paint and its hit region beyond the nominal cell without
moving text/icons.

The shared inline-flow owner reserves neighbouring paint reach with a trailing
margin on the preceding item. At gap zero, mixed rounded/plain inline and flex
rows retain 2px visible clearance with 1px membranes. Wrapped rows keep their
nominal rail; vertical stacks need no inline reserve. Authored margins take
precedence. Composed fields declare their cell; nested controls own theirs.
The reserve never changes `--uf-membrane`.

Button outline, Badge and Tabs declare pills. Radius tokens also support
Button, Tile, Text, Input controls and Select triggers. `uf-rounded-full` rounds
the actual Input control or Select trigger, not its transparent root. Decorative
circles, avatars and switch tracks acquire no text padding.

Membrane observes text rectangles, content and resize. Wrapping removes extra
insets and uses `--uf-pill-multiline-radius` (default: root `--uf-radius`); widening
restores the pill. Neutral and proposed measurements share one update: if added
padding would wrap, ordinary geometry wins without oscillation. No string-length
or component-name exceptions. Native values/placeholders use their content box;
textarea rows use layout height. Clear controls retain native input/focus; ends
follow RTL. Corner detection uses layout units; line measurement compensates for
paint scale, including scaled canvases.

Align nominal cells without pill-specific compensation. Scroll viewports need
paint gutters outside that rail; Tabs owns its gutter in its header.

### 3.7 Product surfaces

Reuse the adapter and the `uf-pill` utility instead of adding another observer:

```tsx
import { Membrane } from '@userface/face-ui-react/assets/adapters/react/Membrane'

<Membrane as="div">
  <div className="uf-pill">Content rendered with Text</div>
</Membrane>
```

For nonstandard padding, set `--uf-pill-pad-start`/`--uf-pill-pad-end` in the
surface stylesheet. Own padding declarations must add
`--uf-pill-extra-start`/`--uf-pill-extra-end`; a pill marker alone does not adapt
a decorative container. Never cancel the reserve with a negative parent gap.
Membrane owns measurement properties/data attributes: customize public
outset/radius tokens instead. Explicit inline `borderRadius` remains an override.

## 4. Components

### Accordion

Stacked sections that open and close, several at a time by default.

```tsx
<Accordion
  defaultExpanded={['profile']}
  items={[
    { value: 'profile', label: 'Profile', icon: 'account', content: <Text>Identity.</Text> },
    { value: 'security', label: 'Security', content: <Text>Sessions.</Text> },
  ]}
  onExpandedChange={({ expanded }) => setOpen(expanded)}
/>
```

- `multiple={false}` keeps one section open, and only the first value of `expanded` shows.
- `collapsible={false}` leaves the last open trigger `aria-disabled` instead of closing it.
- Panels stay mounted while collapsed, so their controls keep local state; `item.region` exposes a complex panel as a landmark.

### Avatar

A person's image; initials/custom fallback while missing, pending or broken.

```tsx
<Avatar src={user.photo} name="Maya Chen" />
<Avatar name="Research assistant" fallback="AI" />
```

- `name` supplies accessibility and initials; `fallback` replaces only initials.
- `fallbackDelay` delays pending images only; missing/broken images fall back immediately.

### Badge

A status label or a count. It is not interactive: put actions in `Button` or `Tile`.

```tsx
<Badge tone="positive" variant="fill">Ready to deploy</Badge>
<Badge tone="warning">Quota almost used</Badge>
```

- Semantic `tone` and visual `variant` are independent.

### Bar

Sections in a row; children own keyboard behavior.

```tsx
<Bar>
  <Text truncate>Acme Workspace</Text>
  <Bar.Section align="end">
    <Button icon="plus" fullWidth={false}>Invite</Button>
  </Bar.Section>
</Bar>
```

- `Bar.Section align="end"` moves a section to the inline end; `grow` gives it the spare room.
- `orientation="vertical"` stacks sections; alignment follows the block axis.

### Breadcrumb

Root-to-current-page trail; its middle collapses into overflow.

```tsx
<Breadcrumb
  maxItems={4}
  items={[
    { label: 'Projects', href: '/projects' },
    { label: 'Dashboard' },
  ]}
/>
```

- `href` makes a link; only `onClick` makes a button; neither makes plain text. The last item is the current page.
- `maxItems` includes overflow (minimum 3); `null` shows the whole trail.
- Name the nav with `aria-label`; `labels.more` names the overflow button.

### Button

An action; one `accent` per action group.

```tsx
<Button variant="accent" icon="plus">Create workspace</Button>
```

`iconOnly` hides children visually; without children supply `aria-label`. `chevron` follows `aria-expanded`. `loading` disables activation, sets `aria-busy` and keeps the label beside a trailing Spinner; icon-only buttons replace their icon.

### Calendar

An always-visible month grid for a civil day or a range. It is not a form control.

```tsx
<Calendar
  selection="range"
  defaultValue={{ start: '2026-07-14', end: '2026-07-18' }}
  min="2026-07-01"
  locale="en-GB"
  weekStartsOn={1}
  aria-label="Booking dates"
  onValueChange={({ value }) => setRange(value)}
/>
```

- Values are timezone-independent `YYYY-MM-DD` strings. For submission, use `Date`.
- A range excludes `disabledDates` from the whole interval; `excludeDisabledDates={false}` constrains only its endpoints.
- `locale` formats and picks the first weekday; `labels` translates the navigation buttons.

### Card

A contained surface. Either fill its regions with props, or compose the parts.

```tsx
<Card title="API usage" description="This month"
  footer={<Button variant="outline" fullWidth={false}>View usage</Button>}>
  <Text>1.8M of 2M tokens used.</Text>
</Card>

<Card variant="plain" padding="none">
  <Card.Header><Card.Title>Settings</Card.Title></Card.Header>
  <Card.Content>…</Card.Content>
</Card>
```

- With `title`, `description` or `footer`, `children` fills content; otherwise it is free composition.
- `footerAlign` requires `footer`; compound composition uses `Card.Footer align`. Orphan `footerAlign` reports an error.
- `hoverable` only highlights the surface; it creates no action.

### Carousel

Slides shown one position at a time, with previous, next and indicators.

```tsx
<Carousel aria-label="Product tour" loop autoPlay autoPlayInterval={5000}>
  <Media src="/tour/overview.webp" alt="Workspace overview" height={320} />
  <Media src="/tour/analytics.webp" alt="Analytics" height={320} />
</Carousel>
```

- Each top-level child is a slide; `slidesPerView` divides the width between visible slides.
- `autoPlay` adds a rotation control and stops on keyboard focus or a user move; reduced motion disables it.
- Name the region with `aria-label`; `labels` translates the slide and control names.

### Checkbox

An independent, visibly labelled on/off option.

```tsx
<Checkbox label="I agree to the Terms of Service" name="terms" required />
<Checkbox label="Select all" checked={allChecked} onCheckedChange={({ checked }) => selectAll(checked)} />
```

- `checked="indeterminate"` means partial selection; it neither submits nor satisfies `required`.
- `value` is the string submitted while checked; it never controls the selection.
- Use `Switcher` for immediate settings; group checkboxes with `<fieldset>` and `<legend>`.

### Code

Source with optional title, line numbers, marked lines, copy and collapse.

```tsx
<Code title="request.ts" language="ts" showLineNumbers highlightedLines={[2, 3]}>{source}</Code>
<Code collapsedLines={3} defaultCollapsed>{buildLog}</Code>
```

- `children` is a plain string, copied verbatim. `language` only sets `language-*`; supply colours as `tokenizedLines`, one token array per line.
- `collapsed` visually hides lines after `collapsedLines`; assistive technology reads all. Name the toggle through `labels`, not `aria-expanded`.

### Command

A search field over a list of commands, in the page or in a dialog.

```tsx
<Command
  aria-label="Commands"
  placeholder="Ask or run a command…"
  items={[{ type: 'group', label: 'Create', items: [
    { value: 'agent', label: 'Create an agent', keywords: ['assistant'] },
  ] }]}
  onSelect={({ value }) => run(value)}
/>
```

- `surface="auto"` is a dialog below 900px, otherwise an inline list. Inline Command stays visible and ignores `open`.
- `keywords` widen what an item matches without being shown.
- `labels.empty` replaces the list when nothing matches.

### Date

A date/time/week/month/year form field with a picker.

```tsx
<Date label="Launch time" mode="datetime" timezone="UTC" name="launch"
  onValueChange={({ value }) => setLaunch(value)} />

<Date label="Reporting period" selection="range" surface="sheet" />
```

- `valueFormat` selects callback values: civil ISO strings (`iso`) or `Date` instants (`date`). Forms always submit civil ISO; ranges use `start`/`end`.
- `timezone` resolves instants and "today"; `locale` only formats.
- `labels` names the picker's own controls; `label`, `description` and `placeholder` stay field props.
- `membrane` applies to the trigger; the picker keeps its own spacing.

### Icon

20×20 glyph.

```tsx
<Icon name="check" aria-label="Verified" />
```

- `aria-label` or `title` names it; otherwise decorative.
- Unknown names report and render notdef; blanks render nothing.
- Controls own spacing.

`IconProvider renderer={ProductIcon}` also covers internal and portalled icons.
The host owns 20×20 sizing and accessibility; `null` restores built-ins.
See [README](README.md#application-icon-libraries).

### Input

Native text entry with a label, help, validation and optional clear action.

```tsx
<Input label="Work email" type="email" name="email" autoComplete="email" required
  description="Used for security alerts." placeholder="name@company.com" />

<Input label="System instruction" multiline maxLength={4000}
  value={prompt} onValueChange={({ value }) => setPrompt(value)} />
```

- `multiline` renders textarea; `type` and single-line constraints do not apply.
- `clearable` opts in to clearing a non-empty editable field; it aligns with the first line.
- Multiline starts at one control-height row and grows with wrapping and content. `rows` sets the minimum; `autoGrow={false}` fixes it.
- `placeholder` is a hint, never the accessible name: keep `label` or `aria-label`.

### Markdown

A Markdown string rendered as sanitized HTML.

```tsx
<Markdown linkTarget="_blank">{article}</Markdown>
```

- Output is always sanitized. `html` only widens the text/block tag allowlist; it never bypasses sanitization.
- `linkTarget`/`linkRel` affect absolute links; relative links, anchors and `mailto:` open in place.
- A standalone code sample belongs in `Code`, which offers copy, line numbers and collapse.

### Media

An image, video or audio source in a box, with fallback content when it fails.

```tsx
<Media src="/shots/dashboard.webp" alt="Analytics dashboard" height={320} objectFit="contain"
  fallback={<Text variant="muted">Screenshot unavailable</Text>} />

<Media type="video" src="/tour.mp4" controls poster="/tour.webp" playsInline />
```

- `alt=""` marks an image decorative; any other text stands in for it.
- `width`/`height` override box `style`; `objectFit` crops or letterboxes.
- `hidden` hides the box, fallback and outer spacing.
- Native attributes/ref reach `<img>`/`<video>`/`<audio>`; `children` supplies `<track>` elements.

### Menu

Actions from a trigger or pointer.

```tsx
<Menu items={[{ value: 'copy', label: 'Copy' }]} onSelect={({ value }) => run(value)}>
  <Button fullWidth={false}>Actions</Button>
</Menu>
```

- `children` is the trigger; a string becomes a `Button`.
- `href` uses native link behavior; `checked` makes a checkbox item.
- `openOn="context"` uses the pointer and ignores placement props.
- Lateral menus use `attachmentSelector` and `alignToOption` to face a visible row.

### Meter

A known measurement inside a bounded range, such as a quota.

```tsx
<Meter label="Storage used" value={82} tone="warning" showValue />
<Meter label="Context used" value={74} shape="circle" showValue />
```

- Use `Progress` for work being done and `Meter` for something being measured.
- `value` is bounded into `min..max`; `tone` is chosen by you and never follows the number.
- An unlabelled meter still needs `aria-label` or `aria-labelledby`.

### Modal

A dialog that takes over the page, centered or attached to an edge.

```tsx
<Modal title="Create project" description="Start from a blank workspace."
  trigger={<Button variant="accent" fullWidth={false}>New project</Button>}
  footer={<Button variant="accent" fullWidth={false} onClick={create}>Create</Button>}>
  <Text>Name, region and environment.</Text>
</Modal>

<Modal open={open} onOpenChange={({ open }) => setOpen(open)}
  placement="end" edge="flush" title="Customer details">…</Modal>
```

- `title` gives the dialog its accessible name; without one, name it with `aria-label`.
- `footer` buttons close nothing by themselves — close through `onOpenChange` or your own state.
- `closable={false}` disables close-button/Escape/backdrop dismissal. `portal={false}` is static preview without focus, key or page control.

### Navigation

The main links of a site or app in a bar, becoming a sheet on narrow screens.

```tsx
<Navigation
  aria-label="Main"
  value={section}
  onValueChange={({ value }) => setSection(value)}
  items={[
    { value: 'dashboard', label: 'Dashboard', href: '/' },
    { value: 'projects', label: 'Projects', items: [
      { value: 'active', label: 'Active', href: '/projects' },
    ] },
  ]}
/>
```

- An item with `items` is a dropdown button and its own `href` is ignored.
- `value` marks the current item `aria-current="page"`; an unknown value marks none.
- `surface="auto"` opens a sheet below 900px via `trigger` or a default icon button.

### Overlay

Compatibility adapter, exported only from `@userface/face-ui-react/compat`. Use `Tooltip` for a hint and `Popover` for interactive content.

### Pagination

Previous, next and numbered page buttons, plus a dialog for jumping to a page.

```tsx
<Pagination total={248} pageSize={20} page={page}
  onPageChange={({ page }) => setPage(page)} aria-label="Search results" />
```

- `total` and `pageSize` determine page count; no page-count prop. Pages beyond the end show the last.
- `siblingCount` sets flanking buttons; bar length stays stable near either end.
- Name the nav with `aria-label`; `labels` translates the buttons and the page picker.

### Panel

Side navigation: links in expandable groups, collapsing to a rail or a sheet.

```tsx
<Panel
  aria-label="Admin"
  value={page}
  onValueChange={({ value }) => setPage(value)}
  items={[
    { value: 'overview', label: 'Overview', icon: 'folder', href: '/overview' },
    { value: 'billing', label: 'Billing', icon: 'file', items: [
      { value: 'invoices', label: 'Invoices', href: '/invoices' },
    ] },
  ]}
/>
```

- `items` makes an expandable group; its own `href` is ignored.
- Expanded `width` overrides `style.width`; `collapsedWidth` sizes the rail. Sheets cannot collapse.
- `collapsible={false}` hides the rail toggle and leaves `collapsed` to the parent.

### Popover

A floating interactive surface anchored to a trigger; a click toggles it.

```tsx
<Popover content={<Text>Status is Active and owner is you.</Text>} side="bottom" align="start">
  <Button fullWidth={false}>Add filter</Button>
</Popover>
```

- Use `Tooltip` for hints. `Popover` allows controls and has no hover delays.
- `children`: one trigger forwarding `ref` and props, or a string rendered as `Button`.
- `side` flips for more room; `align` and content direction remain logical.

### Progress

Completion of a task, with a known or unknown amount of work.

```tsx
<Progress label="Uploading dataset" value={68} showValue />
<Progress label="Analyzing documents" value={null} />
```

- `value={null}` is an unknown amount: it is announced without a number and never shows one.
- Use `Meter` for a measurement such as storage — `Progress` is only for work in flight.
- `tone` is semantic and independent of the number.

### Radio

One choice among items that each need a visible row.

```tsx
<Radio
  label="Model quality"
  description="Higher quality answers take longer."
  name="model-quality"
  defaultValue="balanced"
  items={[
    { value: 'fast', label: 'Fast' },
    { value: 'balanced', label: 'Balanced' },
  ]}
/>
```

- Native group validation needs a non-empty `name`; give each independent group in a form its own.
- `value={null}`, or a value no item has, checks nothing.
- All four arrow keys move and select in either `orientation`; use `Select` when the list is long.

### Rating

A star scale for choosing a score, or for showing an average read-only.

```tsx
<Rating label="How helpful was this answer?" name="helpfulness" defaultValue={4}
  onValueChange={({ value }) => send(value)} />
<Rating label="4.2 average rating" value={4.2} readOnly />
```

- `readOnly` shows the exact fraction as a non-focusable meter, still submitted; `required` never blocks it.
- An editable rating rounds `value` to the nearest choice; `allowHalf` adds a half-star choice before each star.
- `required` needs a non-empty `name` to have any effect.

### Scroll

A framed box whose content scrolls natively.

```tsx
<Scroll height={180} aria-label="Recent activity">
  <Text heightMode="content">…</Text>
</Scroll>
```

- The box becomes a tab stop only when scrollable; name long content with `aria-label`.
- `orientation` picks the axes that scroll; overflow on the other axis is clipped.
- Without `height`, `style.height` or content sets the box height.

### SegmentedControl

Two to five choices: one radio choice or independently pressed options.

```tsx
<SegmentedControl aria-label="Dashboard view" defaultValue="table"
  items={[{ value: 'table', label: 'Table' }, { value: 'board', label: 'Board' }]}
  onValueChange={({ value }) => setView(value)} />

<SegmentedControl multiple aria-label="Channels" defaultValue={['email']} items={channels} />
```

- `multiple` changes `string | null` to `string[]`, submitting one FormData entry per pressed choice.
- Without `multiple` all four arrow keys move between choices in either orientation.
- Use `Tabs` when the choice switches sibling panels, and `Radio` when each option needs its own row.

### Select

Choose one value, or several with `multiple`.

```tsx
<Select label="Region" name="region" defaultValue="eu"
  items={[{ value: 'eu', label: 'Europe' }, { value: 'us', label: 'United States' }]} />

<Select label="Teams" multiple value={teams} items={allTeams} />
```

- `multiple` uses `string[]`, stays open and submits one entry per choice.
- Native form submission and reset support `name`, `form` and `required`.
- `iconOnly` hides the chevron. Set a `displayValue` icon and an `aria-label`.
- Select and Menu popovers fit content with a 160px minimum where space permits.
  `contentMinWidth` can raise the Select minimum.
- `membrane` applies to trigger and options; the layer keeps its own spacing.

`SelectTrigger`: the same trigger.

### Separator

A thin line between sections or between controls in a row.

```tsx
<Separator />
<Separator orientation="vertical" decorative={false} />
```

- Decorative and hidden from assistive technology by default; `decorative={false}` exposes a section break.
- `membrane` insets the line so its ends meet the visible edges of the neighbouring controls.
- Prefer spacing to show grouping; reach for a line only when spacing cannot.

### Skeleton

A pulsing placeholder in the shape of the content being loaded.

```tsx
<Skeleton shape="circle" width={40} />
<Skeleton shape="rect" height={160} />
```

- It is hidden from assistive technology: mark the loading region itself with `aria-busy`.
- `text` and `rect` fill their column by default: give a `width` inside a container sized by its content.
- A circle given only one dimension uses it for both.

### Slider

A number, or several ordered numbers, chosen on a scale.

```tsx
<Slider label="Creativity" name="creativity" defaultValue={62} max={100} showValue
  onValueCommit={({ value }) => save(value)} />

<Slider label="Monthly price" defaultValue={[40, 180]} max={250} step={10}
  labels={{ thumbs: ['Minimum price', 'Maximum price'] }} />
```

- A number gives one thumb; an array gives one per entry and returns a fresh sorted array.
- Dragging emits `onValueChange`; gesture end emits one `onValueCommit`.
- `crop` adds two independently edited boundaries on a second rail, with their own `cropRange` triple and `cropName`.

### Spinner

Fixed 20×20 loading arc: `<Spinner label="Loading preview" />`.

Inherits color. Omit `label` when the parent names loading; `title` adds a pointer hint. Reduced motion stops animation. Used by Button loading; use Progress for known percentages.

### Steps

Ordered wizard navigation with a persistent panel per step.

```tsx
<Steps
  step={step}
  onStepChange={({ step }) => setStep(step)}
  items={[
    { label: 'Workspace', content: <Text>Choose a name and region.</Text> },
    { label: 'Team', content: <Text>Invite collaborators.</Text> },
  ]}
/>
```

- `linear` permits current, earlier or next steps. Gate form validation yourself.
- Panels stay mounted, so the fields in an earlier step keep their state.
- A `step` past the last one shows the last; give items a `key` when the list reorders.

### Switcher

A binary setting that takes effect as soon as it is switched.

```tsx
<Switcher label="Auto save" defaultChecked name="auto-save" />
<Switcher label="Product analytics" checked={consent}
  onCheckedChange={({ checked }) => setConsent(checked)} />
```

- Use `Checkbox` inside a form that is submitted, and `Switcher` for a setting applied at once.
- `value` is the string submitted while on; it never controls the setting.
- The label wraps by default; `truncate` cuts it to one line instead.

### Table

A data table with sortable columns, row selection, row actions and sticky, resizable columns.

```tsx
<Table
  aria-label="Workspace members"
  rowKey="id"
  selectable
  columns={[
    { id: 'name', header: 'Member', sortable: true, truncate: true },
    { id: 'seats', header: 'Seats', align: 'end', render: ({ value }) => <Badge>{String(value)}</Badge> },
  ]}
  rows={members}
  onSortChange={({ sort }) => setSort(sort)}
/>
```

- Columns need unique `id`s and read `row[id]` unless `accessor` overrides it. Only `sortable` columns get header buttons.
- Non-text/non-number cells need `render`; dates and booleans otherwise show nothing.
- `rowKey` keys selection and identity; a row whose key is not text falls back to its position.

### Tabs

Tabs that switch sibling panels.

```tsx
<Tabs
  aria-label="Analytics views"
  defaultValue="overview"
  items={[
    { value: 'overview', label: 'Overview', content: <Text>Key metrics.</Text> },
    { value: 'funnels', label: 'Funnels', content: <Text>Conversion.</Text> },
  ]}
/>
```

- With `renderPanels={false}`, you own panels; each item requires `panelId`.
- `activationMode="manual"` selects on click, Space or Enter, not arrow navigation.
- Use `SegmentedControl` when the choice is a value rather than a panel; `actions` holds header controls outside the tablist.

### Text

Every visible string. `variant` selects typography; `as` selects semantics.

```tsx
<Text truncate revealOnHover>Long conversation title</Text>
```

- Keep heading order; labels use `htmlFor`. `heightMode="content" inset="none"` fits prose.
- `markdown` supplies rhythm; use `Markdown` to parse.
- `truncate` fades hidden ends; `overflowIndicator="ellipsis"` uses dots. `revealOnHover` reads on hover/focus, respecting reduced motion. Full text stays in the DOM.
- `uf-overflow-mask`: owner sets `data-uf-overflow-start`, `data-uf-overflow-end` and `data-uf-overflow-rtl`. `data-uf-overflow-axis="block"` fades vertically, sized by `--uf-overflow-block-fade-size`.

### Tile

A composed row: label, icon, meta and nested actions, with an optional primary action.

```tsx
<Tile icon="folder" meta="Healthy" tone="positive" active onClick={open}>Production API</Tile>

<Tile icon="folder" chevron="down" aria-expanded={open} onClick={toggle}
  actions={<Button icon="more" iconOnly aria-label="More" fullWidth={false} />}>
  Customer success
</Tile>
```

- `onClick`, `aria-expanded` or button role imply a primary action; `interactive={false}` makes a structural row.
- `actions` and `leading` controls own clicks and disabled state; presses never reach the row.
- `chevron` orients itself from `aria-expanded`; `actionVisibility` decides when the actions appear.

### Toast

A transient notification. `Toaster` shows, times and stacks them; `useToast()` raises them.

```tsx
<Toaster placement="bottom-center" />

const { toast, dismiss } = useToast()
toast({ title: 'Workspace saved', tone: 'positive', action: { label: 'View changes', onClick: open } })
```

- Mount one `Toaster` near the root: its fixed region is contained by any transformed ancestor. `createToastContext()` creates a surface's independent store.
- `toast()` returns an id; reusing that `id` updates the toast instead of stacking another.
- `duration: 0` keeps a toast until it is closed; hover and focus pause the timers.

### Toc

A table of contents: native links to the sections of the current document.

```tsx
<Toc
  value={current}
  onValueChange={({ value }) => setCurrent(value)}
  items={[
    { value: 'overview', label: 'Overview', level: 1 },
    { value: 'api-keys', label: 'API keys', level: 2 },
  ]}
/>
```

- Links to `#value` retain native scrolling, hash and middle-click behavior; `onSelect` receives the event.
- `level` nests an entry under the previous entry of a smaller level.
- `value` marks the current entry `aria-current="location"`; `line` moves or removes the rail.

### Toggle

Compatibility adapter, exported only from `@userface/face-ui-react/compat`. Use `SegmentedControl`, whose `multiple` replaces `type="multiple"`.

### Tooltip

A non-interactive hover/focus hint in the browser's top layer. Uses dropdown padding and Text membranes.

```tsx
<Tooltip content="Search workspace — Cmd K">
  <Button icon="search" iconOnly aria-label="Search" />
</Tooltip>
```

- Non-interactive content only; put controls in `Popover`.
- A tooltip is not an accessible name — an icon-only trigger still needs its own `aria-label`.
- `openDelay`/`closeDelay` use milliseconds; `side` flips for more room.

### Tree

Nested items that expand and collapse, with one item selected.

```tsx
<Tree
  aria-label="Repository files"
  variant="lines"
  defaultExpanded={['src']}
  value={selected}
  onValueChange={({ value }) => setSelected(value)}
  items={[{ value: 'src', label: 'src', icon: 'folder', items: [
    { value: 'app', label: 'App.tsx', icon: 'file', meta: 'M' },
  ] }]}
/>
```

- `items` defines a branch. Values must be unique tree-wide; duplicates are dropped.
- `disabled` excludes the entire subtree from selection, expansion and focus.
- Use `Panel` for product navigation, `Accordion` for a flat set of sections.

### Upload

A field that collects files picked from the system or dropped onto it, and lists them.

```tsx
<Upload label="Product images" description="PNG or JPEG, up to 5 MB each."
  accept="image/png,image/jpeg" multiple maxSize={5_242_880} maxFiles={8} name="images"
  onFilesChange={({ files }) => setFiles(files)}
  onReject={({ files }) => report(files)} />
```

- Uploading is your responsibility: submit the form or send files yourself; show each file's `progress`.
- `accept`, `maxSize` and `maxFiles` are UX, not validation: check them again on the server.
- Without `multiple` a new file replaces the one already listed.
