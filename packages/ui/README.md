# @duskit/ui

[![Duskit CI](https://github.com/dusk-network/duskit/actions/workflows/ci.yml/badge.svg)](https://github.com/dusk-network/duskit/actions/workflows/ci.yml)
[![NPM version](https://img.shields.io/npm/v/@duskit/ui.svg)](https://www.npmjs.com/package/@duskit/ui)

Svelte components and JS utilities to build a Dusk web application.

## TOC

- [Dev environment](#dev-environment)
- [Installation and usage](#installation-and-usage)
- [NPM scripts](#npm-scripts)

## Dev environment

The dev environment assumes that you have at least Node.js v24 installed.

This package is part of the [Duskit](https://github.com/dusk-network/duskit/) monorepo.
Please refer to the [main README](../../README.md) for monorepo usage, changeset management and installation of dependencies.

<p align="right"><a href="#toc">[back to TOC]</a></p>

## Installation and usage

Install it with your favourite package manager, together with its styles:

```bash
npm install @duskit/ui @duskit/css --save
```

### Peer Requirements

- **Svelte:** `^5.19.0`. The components are written with runes, snippets, and `ClassValue` class arrays.
- **`@duskit/css`:** `^3.0.0`. The components consume its "Layer 3" design tokens and import the class primitives they are built on (`@duskit/css/primitives/button.css` and the like) by themselves. Your application has to provide the tokens, by importing `@duskit/css/main.css`, or `@duskit/css/tokens.css` and the category contracts if it brings its own base styles.
- **`@testing-library/svelte` (optional):** only needed by the `@duskit/ui/test-helpers` entry point.

### Usage

Import the components you need in your Svelte files:

```svelte
<script>
  import { Button } from "@duskit/ui";
</script>

<Button text="Hi there" onclick={() => console.log("clicked")} />
```

The JS utilities have their own entry points, which don't load any component:

| Entry point                 | Content                                                                  |
| --------------------------- | ------------------------------------------------------------------------ |
| `@duskit/ui/date`           | `getRelativeTimeString`, `getRelativeTimeUnit` and `unixTsToDate`        |
| `@duskit/ui/encoding`       | conversions between bytes, base64, hexadecimal and UTF-8 strings         |
| `@duskit/ui/error`          | `getErrorFrom`                                                           |
| `@duskit/ui/http`           | `HttpTransport` and `failureToRejection`                                 |
| `@duskit/ui/icons`          | the Dusk logo as a SVG path                                              |
| `@duskit/ui/math`           | `lerp`                                                                   |
| `@duskit/ui/promise`        | `rejectAfter` and `resolveAfter`                                         |
| `@duskit/ui/string`         | `makeClassName` and `randomUUID`                                         |
| `@duskit/ui/svelte-actions` | the `outsideClick` action                                                |
| `@duskit/ui/svelte-stores`  | data, polling data and persisted stores, `onStoreChange`                 |
| `@duskit/ui/test-helpers`   | render helpers for `@testing-library/svelte`, snippet builders and mocks |

The package is published with `svelte-package`: the `dist` folder contains the components as plain Svelte files, the utilities as JS modules and the type definitions generated from the sources. Vite and Vitest setups that use `@sveltejs/vite-plugin-svelte` compile the components without additional configuration.

Tests running in JSDOM need what JSDOM doesn't implement: `window.matchMedia` for Svelte's motion utilities, and the `IntersectionObserver` and `ResizeObserver` used by some components. `@duskit/ui/test-helpers` exports an `IntersectionObserverMock`.

<p align="right"><a href="#toc">[back to TOC]</a></p>

## NPM scripts

- `npm run build` - builds the package in the `dist` folder
- `npm run checks` - runs all health checks (formatting, linting, type checking, tests, build)
- `npm run clean` - removes the `coverage`, `dist` and `node_modules` folders
- `npm run format` - fixes the formatting in all files
- `npm run format:check` - performs the formatting check
- `npm run lint` - performs the linting checks (code and styles)
- `npm run lint:code` - performs the linting checks for the code only
- `npm run lint:fix` - fixes, where possible, linting errors
- `npm run lint:styles` - performs the linting checks for the styles only
- `npm run test` - runs the test suite
- `npm run test:coverage` - runs the test suite and generates the code coverage report in the `coverage` folder
- `npm run test:watch` - runs the test suite in watch mode
- `npm run typecheck` - runs the type checker
- `npm run typecheck:watch` - runs the type checker in watch mode

<p align="right"><a href="#toc">[back to TOC]</a></p>
