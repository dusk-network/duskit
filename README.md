# Duskit

[![Duskit CI](https://github.com/dusk-network/duskit/actions/workflows/ci.yml/badge.svg)](https://github.com/dusk-network/duskit/actions/workflows/ci.yml)
[![NPM version](https://img.shields.io/npm/v/@duskit/css.svg?label=%40duskit%2Fcss)](https://www.npmjs.com/package/@duskit/css)
[![NPM version](https://img.shields.io/npm/v/@duskit/ui.svg?label=%40duskit%2Fui)](https://www.npmjs.com/package/@duskit/ui)

Duskit (Dusk Kit) contains Svelte components and JS utilities that can help you quickly build a Dusk web app.

## TOC

- [Dev environment](#dev-environment)
  - [Installing dependencies](#installing-dependencies)
- [Packages](#packages)
- [NPM scripts](#npm-scripts)

## Dev environment

The dev environment assumes that you have at least Node.js v24 installed.

Duskit is a monorepo managed with [npm workspaces](https://docs.npmjs.com/cli/v10/using-npm/workspaces).

### Installing dependencies

Run `npm install` from the root folder to get the necessary dependencies for all packages in the monorepo.

All additional dependencies must be installed with the `--save-exact` flag.

To install an additional dependency for all packages in the monorepo use the `--workspaces` flag.
Example for a fictional dev dependency called "foo-bar":

```bash
npm install foo-bar --save-dev --save-exact --workspaces
```

To install the same additional dependency for a single package, like the `ui` one for example:

```bash
npm install foo-bar --save-dev --save-exact --workspace=packages/ui
```

Alternatively you can move to a package root and install the dependency from there as usual.
`npm` is smart enough to understand that the package is a workspace in a monorepo.

<p align="right"><a href="#toc">[back to TOC]</a></p>

## Packages

- [@duskit/css](packages/css/README.md): the design tokens, the base styles and the plain-CSS UI primitives
- [@duskit/ui](packages/ui/README.md): the Svelte components and the JS utilities, the latter under their own entry points (`@duskit/ui/http`, `@duskit/ui/svelte-stores` and so on)

<p align="right"><a href="#toc">[back to TOC]</a></p>

## NPM scripts

All [terminal commands](#npm-scripts) listed here assume that you are positioned in root folder of the repository.

The following commands act on all packages in the monorepo, where applicable, one package at a time.
If you want instead to run a command for a single package you can use the `--workspace` flag:

```bash
npm test --workspace=packages/ui
```

This executes tests only for the [@duskit/ui](packages/ui/README.md) package.

Alternatively you can move to the package's folder and run the appropriate command from there.
Refer to the package's README to see which commands are available.

**N.B.** the `changeset`, `release` and `version-packages` scripts are commands related to the whole monorepo and cannot be run from a single package.

- `npm run build` - builds the packages that are published compiled (`@duskit/ui`)
- `npm run changeset` - shows an interactive shell to [create][changeset-add] a new changeset entry
- `npm run checks` - runs all health checks (formatting, linting, type checking, tests, build)
- `npm run clean` - runs the `clean` script for all packages (currently removes all `coverage` and `node_modules` folders)
- `npm run format` - fixes the formatting in all files
- `npm run format:check` - performs the formatting check
- `npm run lint` - performs the linting check
- `npm run lint:fix` - fixes, where possible, linting errors
- `npm run release` - builds the packages and [publishes][changeset-publish] a new release
- `npm run test` - runs the test suite
- `npm run test:coverage` - runs the test suite and generates the code coverage report in the `coverage` folder of each package
- `npm run typecheck` - runs the type checker
- `npm run version` - [updates][changeset-version] versions and dependencies of packages and creates the changelogs

<p align="right"><a href="#toc">[back to TOC]</a></p>

[changeset-add]: https://github.com/changesets/changesets/blob/main/docs/command-line-options.md#add
[changeset-publish]: https://github.com/changesets/changesets/blob/main/docs/command-line-options.md#publish
[changeset-version]: https://github.com/changesets/changesets/blob/main/docs/command-line-options.md#version
