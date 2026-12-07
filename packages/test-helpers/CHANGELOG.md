# @duskit/test-helpers

## 0.3.0

### Minor Changes

- [#390](https://github.com/dusk-network/duskit/pull/390) [`d9e3a2a`](https://github.com/dusk-network/duskit/commit/d9e3a2a4d975880ad8d818bb44d7ce947a022127) Thanks [@HDauven](https://github.com/HDauven)! - Require Svelte 5.

## 0.2.2

### Patch Changes

- [#333](https://github.com/dusk-network/duskit/pull/333) [`06863a3`](https://github.com/dusk-network/duskit/commit/06863a35d066e6bc3c086c39b364c3b5e64419df) Thanks [@ascartabelli](https://github.com/ascartabelli)! - chore: update dependencies

## 0.2.1

### Patch Changes

- [#312](https://github.com/dusk-network/duskit/pull/312) [`7747e96`](https://github.com/dusk-network/duskit/commit/7747e96a8805573cf08ed450cd97908730fe959e) Thanks [@ascartabelli](https://github.com/ascartabelli)! - chore(license): relicense to MIT

- [#315](https://github.com/dusk-network/duskit/pull/315) [`181ad7a`](https://github.com/dusk-network/duskit/commit/181ad7a384d92d240426ae284333fc497a92099e) Thanks [@ascartabelli](https://github.com/ascartabelli)! - fix(test-helpers): add `scrollMargin` to `IntersectionObserverMock` to comply with updated `lib.dom.d.ts` definition

## 0.2.0

### Minor Changes

- [#212](https://github.com/dusk-network/duskit/pull/212) [`e5443b4`](https://github.com/dusk-network/duskit/commit/e5443b4070ee6dabf569c2cbbe21d10e9bab5cc8) Thanks [@HDauven](https://github.com/HDauven)! - Improve Svelte 5 compatibility and CI stability after dependency upgrades.

  For `@duskit/components`, this tightens QR code error handling, aligns tests with current runtime behavior, and updates test coverage globs to avoid non-source files being included.

  For `@duskit/svelte-stores`, this publishes the peer dependency compatibility updates introduced in this upgrade cycle.

  For `@duskit/test-helpers`, `IntersectionObserverMock` now uses an event-driven trigger model (`trigger`/`reset`) instead of relying on mutable shared instance lists.

## 0.1.0

### Minor Changes

- [#193](https://github.com/dusk-network/duskit/pull/193) [`9c1cf4a`](https://github.com/dusk-network/duskit/commit/9c1cf4ad1a16110f05de8b7623e2304343a080f7) Thanks [@ascartabelli](https://github.com/ascartabelli)! - Change `svelte` to a peer dependency in packages using it

## 0.0.2

### Patch Changes

- [#161](https://github.com/dusk-network/duskit/pull/161) [`46e8739`](https://github.com/dusk-network/duskit/commit/46e8739499f451a7d8caf69b9126e5e0e632ddde) Thanks [@ascartabelli](https://github.com/ascartabelli)! - Fixed `@testing-library/svelte` not being a peer dependency in `@duskit/test-helpers`

## 0.0.1

### Patch Changes

- [#143](https://github.com/dusk-network/duskit/pull/143) [`624cc71`](https://github.com/dusk-network/duskit/commit/624cc716df63e3595e203232d6208c99115add0e) Thanks [@ascartabelli](https://github.com/ascartabelli)! - Specify which files should be packed in every package
