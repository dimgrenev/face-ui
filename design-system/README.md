# Face UI design system

The design system defines the geometry, type, color and motion used by Face UI and its consumers. It has one authored source for shared tokens and reproducible outputs.

## Token layers

| Layer | Responsibility | Floating surfaces |
| --- | --- | --- |
| Primitive | Raw palette, font metrics, spacing, radii and shadows | `--uf-color-white-10` |
| Theme | Light and dark mappings, font weights and elevation scale | `--uf-theme-bg-0` |
| Semantic | Meaning shared by components | `--uf-color-surface-floating` and `--uf-floating-surface-bg` |
| Component | Surface, content, geometry and interaction states | `--uf-tooltip-bg`, `--uf-dropdown-surface-bg`, `--uf-modal-surface-bg`, `--uf-toast-bg` |

### Modal scrim

The modal and responsive sheet share `--uf-overlay-backdrop-bg` via `--uf-color-scrim`. Both themes use 60% black. Dialog movement, opacity and backdrop dimming all follow the panel slide's `--uf-layout-motion` curve for 500 ms, with a fast start and a gradual stop. The shadow is painted with the dialog and follows its opacity. Entry runs once by default, including in portals. Reduced motion shortens both tracks to effectively zero.

### Neutral surfaces and fills

BG and FG have independent lengths. BG describes structural surfaces. BG 0–3 map to floating surfaces, the workspace, navigation and the code underlay. FG is a single scale of increasing contrast for everything drawn on top. A white layer lightens a dark surface. A black layer darkens a light surface.

| FG | Dark, white opacity | Light, black opacity | Use |
| --- | --- | --- | --- |
| 0 | 0% | 0% | Clear |
| 1–4 | 4 / 8 / 12 / 16% | 4 / 6 / 8 / 12% | Subtle control, hover, active, emphasis |
| 5–6 | 40 / 59% | 40 / 56% | Metadata, placeholder |
| 7–9 | 64 / 72 / 80% | 64 / 72 / 80% | Resting controls, secondary content, body |
| 10–12 | 82 / 84 / 88% | 82 / 84 / 88% | Foreground, high contrast, active labels |

Use roles such as `--uf-color-surface-control` and `--uf-type-control-hover-color`. The numbered scales belong to Theme. Semantic aliases have a single mapping across themes, rebound at each theme boundary. The generator rejects a theme switch in a semantic token.

Text and resting controls weigh 300 in dark and 400 in light. Emphasis adds 50 on the variable weight axis. On contrasting surfaces, interactive weights follow the opposite theme. An outline button inverts only while its background is filled. A bordered trigger retains the surrounding theme.

The same shadow scale serves both themes. Tooltips and toasts use elevation 2, menus use 3 and modals use 5.

## Source and outputs

- `source/*.jsonc`: canonical token records, including selector-specific variants. Geometry, motion and compatibility aliases are authored here too.
- `tokens/*.css`, `themes/default.css`: CSS generated from each record's `generatedPath`.
- `generated/token-manifest.json`: generated values, selectors and ownership for tooling.
- `generated/preview-metadata.json`: generated sheet descriptions and representative tokens.
- `assets/styles/component-tokens.css`: runtime component-specific tokens.
- `assets/styles/tokens.css`: generated runtime bundle of foundations and component tokens. The mono token uses the system font.
- CSS index files and utilities compose these outputs; they are not alternate token authorities.

```bash
pnpm tokens:sync   # regenerate authored outputs and runtime bundle
pnpm tokens:check  # fail on source/output drift
```

The generator rejects duplicate declarations for the same selector and token across all source files and output paths, including `:root` defaults in `assets/styles/component-tokens.css`. Default theme values are owned by `source/themes-default.jsonc`; geometry and typography contain only their distinct foundation tokens. Foundation z-index and motion aliases are also owned by their source files. The generator runs as part of `pnpm check`. Review source changes together with their generated diff. Updating only a CSS output is not a persistent edit.

## Control height

`controlHeight` accepts numeric CSS pixel values from 20 through 64 in increments of 4. Face UI defaults to 32. Use `<FaceUiControlProvider controlHeight={28}>` to set the application default, including controls in React portals. An explicit `<Select controlHeight={36}>` sizes its trigger and options together. For a document default shared with standalone CSS, set `--uf-control-height` on `:root` after loading the library.

The height measures the painted single-line box. Membranes sit outside this box. The line height and icon size determine the padding. Nested actions fit inside their parent and multiline content can grow. Text with `inset="none"` keeps its natural line box.

## Consumption

```tsx
import '@userface/face-ui-react/assets/styles/index.css'
```

This is the complete component stylesheet, including tokens. For a token-only consumer use `@userface/face-ui-react/design-system/index.css` instead. Loading both is unnecessary for normal component use.

Set `data-theme="light"` or `data-theme="dark"` on the document element. The host owns its page background, font loading and document-level overrides. Portal content inherits from the document body, so a theme applied only to a local preview wrapper does not theme its body portals.

Local `data-theme` boundaries also support embedded previews. Color-dependent aliases must be declared at these boundaries in their canonical source variants: CSS inherits a custom property's already resolved value, so a root-only `var(...)` alias can retain the outer theme's text, border or surface color. Keep geometry and density declarations independent of these color boundaries. Verify both nested directions and the production CSS output.

```css
html {
  background: var(--uf-color-background);
  color: var(--uf-color-foreground);
  font-family: var(--uf-font-family-base);
}
.product-section {
  padding: var(--uf-content-inset);
  gap: var(--uf-control-gap);
}
```

Use the manifest to inspect actual token names and values. Do not copy an invented scale into documentation or infer that `md` has the same value as another design system.

## Geometry contract

| Responsibility                | Token                                                 | Default     |
| ----------------------------- | ----------------------------------------------------- | ----------- |
| Control body height           | `--uf-control-height`                                 | 32px        |
| Text inside a control         | `--uf-control-font-size` / `--uf-control-line-height` | 14px / 20px |
| Vertical control inset        | `--uf-control-pad-y`                                  | 6px         |
| Text edge unit                | `--uf-text-edge-inset`                                | 2px         |
| Text horizontal inset         | `--uf-control-pad-text`                               | 10px        |
| Icon size / icon-only control | `--uf-icon-size` / `--uf-icon-only-size`              | 20px / 32px |
| Outer membrane                | `--uf-membrane`                                       | 1px         |
| Content inset                 | `--uf-content-inset`                                  | 12px        |
| Resting interactive weight     | `--uf-interactive-weight`                             | 300 / 400   |

A default single-line control with a membrane occupies 34px externally. A membrane is not content padding or an arbitrary layout gap. Text wrapping, labels and descriptions may increase component height. `Membrane.tsx` is the only implementation of its interaction and outer-spacing boundary. The wrapper remains mounted when disabled and uses `display: contents`, preserving the inner control and its state; semantics and refs belong to the inner control.

Theme related geometry coherently: changing font size alone is not a density system. Keep line height plus vertical insets compatible with the control height, and keep icon-only controls aligned. State changes must not change text metrics. A 32px desktop control is not a universal target-size recommendation for every touch application.

## Typography, color and state

Text variants select semantic component tokens; an explicit size overrides a variant's size without changing its HTML meaning. `Text.as` controls semantics. Controls inherit the interactive type contract, while nested components retain their own type and consumer content retains its styles.

Use foreground/secondary/surface/border tokens according to meaning. Disabled styling is applied once at the owned root. Secondary text must remain readable in both themes; ghost controls do not reduce the entire label's opacity. State uses color, fill, outline and icon changes instead of shifting layout.

Focus indicators remain visible, including forced-colors mode. Reduced motion applies to transitions and loading indicators. Application-defined backgrounds, custom colors and overrides must be checked again for contrast.

## Changes and review

For each foundation change, inspect a mixed row of controls, text with headings, nested surfaces, light/dark themes, narrow viewports and focused/disabled/selected states. Validate computed geometry in a browser; matching token names alone does not establish alignment.

See [the composition contract](../docs.md) for forms, layers, state ownership and migration guidance.
