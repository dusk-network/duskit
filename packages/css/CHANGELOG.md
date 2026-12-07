# @duskit/css

## 2.1.0

### Minor Changes

- [#392](https://github.com/dusk-network/duskit/pull/392) [`7b2c97e`](https://github.com/dusk-network/duskit/commit/7b2c97e46a834f569ef1c9321e993827832450b6) Thanks [@HDauven](https://github.com/HDauven)! - Add `tokens.css` and `fonts.css` entry points, and set the small heading weight to 500, a weight Söhne ships.

## 2.0.0

### Major Changes

- [#390](https://github.com/dusk-network/duskit/pull/390) [`d9e3a2a`](https://github.com/dusk-network/duskit/commit/d9e3a2a4d975880ad8d818bb44d7ce947a022127) Thanks [@HDauven](https://github.com/HDauven)! - Make the calm look the default light and dark theme, with pill-shaped buttons; the colour primitives are now the calm palette.

## 1.1.0

### Minor Changes

- [#381](https://github.com/dusk-network/duskit/pull/381) [`2bf999f`](https://github.com/dusk-network/duskit/commit/2bf999f5f7763f190958a318ffa6eb39615e5923) Thanks [@HDauven](https://github.com/HDauven)! - Add inverse surface tokens and use them for neutral tooltip presentation. Tooltip status variants have been removed; use a feedback component when status color communicates meaning.

## 1.0.0

### Major Changes

- [#334](https://github.com/dusk-network/duskit/pull/334) [`ce7c9d3`](https://github.com/dusk-network/duskit/commit/ce7c9d334bf1a69c095a78422419b5f70774c7a6) Thanks [@ascartabelli](https://github.com/ascartabelli)! - refactor(css / components)!: stabilize token contracts, layout mechanics and component anatomy
  - **BREAKING CHANGE**: renamed icon size contracts in `display.css` as they weren't following the naming rules
  - tweaked icon sizing
  - made icon sizes follow the optical scale instead of the macro one
  - tweaked headings scale
  - added fluid typography for all headings
  - added new contracts in `display.css` for headings
  - tweaked paddings of interactive components
  - tweaked sizes of toggle indicators
  - added missing contracts for main background and text colors in `layout.css`
  - tweaked text size of headings and titles in `layout.css`
  - added contracts for boundary colours in `layout.css`

## 0.4.0

### Minor Changes

- [#329](https://github.com/dusk-network/duskit/pull/329) [`d774107`](https://github.com/dusk-network/duskit/commit/d7741073e51d1f84e2eda748dd09499c24d3b766) Thanks [@ascartabelli](https://github.com/ascartabelli)! - Added missing contracts for table's striped colours in `display.css`

### Patch Changes

- [#331](https://github.com/dusk-network/duskit/pull/331) [`6e2f280`](https://github.com/dusk-network/duskit/commit/6e2f280a7e92fe7cf1648b1243873200e9562121) Thanks [@ascartabelli](https://github.com/ascartabelli)! - Updated the `--interactive-action-naked-bg-hover-color` contract to use a non-transparent colour.

- [#324](https://github.com/dusk-network/duskit/pull/324) [`2115865`](https://github.com/dusk-network/duskit/commit/21158658564ac28b40bcf77854b3e59ef82e230f) Thanks [@ascartabelli](https://github.com/ascartabelli)! - fix(css): fixed `base.css` using a non-existent token

- [#326](https://github.com/dusk-network/duskit/pull/326) [`4272efa`](https://github.com/dusk-network/duskit/commit/4272efa2fd1db42e8f7e3821bdd34a799ff1cbaa) Thanks [@ascartabelli](https://github.com/ascartabelli)! - fix(css): fixed feedback padding tokens not following naming conventions

- [#333](https://github.com/dusk-network/duskit/pull/333) [`06863a3`](https://github.com/dusk-network/duskit/commit/06863a35d066e6bc3c086c39b364c3b5e64419df) Thanks [@ascartabelli](https://github.com/ascartabelli)! - chore: update dependencies

## 0.3.0

### Minor Changes

- [#312](https://github.com/dusk-network/duskit/pull/312) [`0055357`](https://github.com/dusk-network/duskit/commit/00553577f3c21320d912d62fa98df59986a264e8) Thanks [@ascartabelli](https://github.com/ascartabelli)! - refactor(css)!: **BREAKING CHANGE** introduce the new design tokens and CSS architecture

### Patch Changes

- [#312](https://github.com/dusk-network/duskit/pull/312) [`7747e96`](https://github.com/dusk-network/duskit/commit/7747e96a8805573cf08ed450cd97908730fe959e) Thanks [@ascartabelli](https://github.com/ascartabelli)! - chore(license): relicense to MIT

## 0.2.0

### Minor Changes

- [#279](https://github.com/dusk-network/duskit/pull/279) [`23bdb1c`](https://github.com/dusk-network/duskit/commit/23bdb1cd32e1b1352d1806c311b6aba4f18e3a28) Thanks [@ascartabelli](https://github.com/ascartabelli)! - fix(components): improve visual clarity of `Checkbox`'s checked state

## 0.1.0

### Minor Changes

- [#250](https://github.com/dusk-network/duskit/pull/250) [`cd337a1`](https://github.com/dusk-network/duskit/commit/cd337a10569e775e814129e84b349141827a96c1) Thanks [@ascartabelli](https://github.com/ascartabelli)! - refactor(components)!: **BREAKING CHANGE** - standardize class name modifier syntax across components

  `Badge`:
  - added `info` variant to match the usual `StatusType` values (in addition to `neutral`)
  - fixed missing double dash as modifier value separator for variants in CSS classes

  `Banner`:
  - removed type `BannerVariant` as it was a duplicate of `StatusType`
  - removed `--banner-<status>-color` CSS variables in favor of standard status colors variables
  - added `variant` modifier name in CSS classes
  - removed `banner__icon--<variant>` CSS classes
  - fixed icons not getting the desired status color

  `Button`:
  - renamed the `active` prop to `pressed` to comply with WAI-ARIA 'Toggle Button' patterns (`aria-pressed`).
    This terminology also distinguishes a persistent toggled state from the temporary CSS `:active` state.
  - renamed the CSS class `dusk-button--active` to `dusk-button--pressed`

  `Card`:
  - fixed missing double dash as modifier value separator for gaps in CSS classes

  `ErrorAlert`:
  - fixed gaps in CSS classes to follow BEM conventions

  `ProgressBar`:
  - added a `size` prop and the related CSS class `dusk-progress-bar--size--${size}`

  `Suspense`:
  - fixed gaps in CSS classes to follow BEM conventions

  `Switch`:
  - added CSS class names for `active` and `disabled` statuses
  - updated styles to use the new BEM class names instead of attribute selectors
  - renamed the `active` prop to `checked` to better align with native HTML checkbox standards and the `aria-checked` attribute

  `Tabs`:
  - renamed CSS class `dusk-tab-item__selected` to `dusk-tab-item--selected` to follow BEM conventions
  - removed `hidden` attribute for scroll buttons in favor of `dusk-tab-scroll-button--hidden` CSS class name

  `Toast`:
  - added CSS class `dusk-toast__item--type--${type}` to the list item
  - removed CSS class `dusk-toast__item-icon-wrapper--${type}` from the icon wrapper

  `Tooltip`:
  - removed CSS class `dusk-tooltip-${place}` in favor of `dusk-tooltip--place--${place}`
  - removed CSS class `dusk-tooltip-${type}` in favor of `dusk-tooltip--type--${type}`

### Patch Changes

- [#249](https://github.com/dusk-network/duskit/pull/249) [`a2a9c8c`](https://github.com/dusk-network/duskit/commit/a2a9c8c9c6c19ca1e4744789ed17066ed9dc142c) Thanks [@ascartabelli](https://github.com/ascartabelli)! - refactor(components)!: **BREAKING CHANGE** - remove `onSurface` prop from all components

- [#253](https://github.com/dusk-network/duskit/pull/253) [`de33c31`](https://github.com/dusk-network/duskit/commit/de33c3166fe8cdcb9468bec82f635b9c3e72a79d) Thanks [@ascartabelli](https://github.com/ascartabelli)! - feat(components): add the `ContentSwitch` component

## 0.0.1

### Patch Changes

- [#167](https://github.com/dusk-network/duskit/pull/167) [`e812369`](https://github.com/dusk-network/duskit/commit/e8123691f1fc225622bf0fba70857b97d95d52b6) Thanks [@ascartabelli](https://github.com/ascartabelli)! - Update `Button` story to allow changing all props

- [#170](https://github.com/dusk-network/duskit/pull/170) [`d977a84`](https://github.com/dusk-network/duskit/commit/d977a844711df3a244358ca0a23efb253445544b) Thanks [@ascartabelli](https://github.com/ascartabelli)! - Add missing `clean` script in `@duskit/css`
