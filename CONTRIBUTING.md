# Contributing

Contributions are always welcome, no matter how large or small!

We want this community to be friendly and respectful to each other. Please follow it in all your interactions with the project. Before contributing, please read the [code of conduct](./CODE_OF_CONDUCT.md).

## Before You Start

### Important Guidelines

HeroUI Native follows a **strict design system** based on our Figma designs and roadmap. To ensure consistency and quality:

**No Unauthorized Changes**: Do NOT:

- Add new variants to existing components without discussion
- Change component designs or visual appearance
- Modify existing component behavior or API
- Add features that aren't in our design specifications

### How to Propose Changes

If you want to suggest significant changes or new features:

1. **GitHub Discussions** (Preferred): Start a discussion in [GitHub Discussions](https://github.com/heroui-inc/heroui/discussions)
   - Use for: Feature proposals, API changes, new component ideas
   - Include: Use cases, examples, and rationale

2. **Community Channels**: Join our [Discord](https://discord.gg/9b6yyZKmH4) for informal discussions

3. **GitHub Issues**: Use for reporting bugs or problems with existing functionality

### What We're Looking For

The best contributions are:

- **Bug fixes** for existing issues
- **Documentation improvements**
- **Test coverage improvements**
- **Performance optimizations** (without changing behavior)
- **Accessibility improvements**

## Development workflow

This project is a monorepo managed using [Bun workspaces](https://bun.com/docs/install/workspaces). It contains the following packages:

```
packages/
├── react-native/        heroui-native, the React Native library (published to npm)
└── nitro-ui/            heroui-nitro, the same components for NitroUI
    ├── modules/         its local Nitro modules: sheet, teleport, toast
    ├── patches/         bun patches for NitroUI packages (see PATCHES.md)
    └── vendor/          vendored uniwind build with the NitroUI entry point
apps/
├── react-native/        Expo example app for heroui-native
└── nitro-ui/            NitroUI example app for heroui-nitro
```

To get started with the project, install [Bun](https://bun.com) (the version is pinned in `packageManager` in the root `package.json`) and run `bun install` in the root directory to install the required dependencies for each package:

```sh
bun install
```

> Since the project relies on Bun workspaces, you cannot use [`npm`](https://github.com/npm/cli) or Yarn for development.

The [example app](/apps/react-native/) demonstrates usage of the library. You need to run it to test any changes you make.

It is configured to use the local version of the library, so any changes you make to the library's source code will be reflected in the example app. Changes to the library's JavaScript code will be reflected in the example app without a rebuild, but native code changes will require a rebuild of the example app.

You can use various commands from the root directory to work with the project.

To start the packager:

```sh
bun run example start
```

To run the example app on Android:

```sh
bun run example android
```

To run the example app on iOS:

```sh
bun run example ios
```

To confirm that the app is running with the new architecture, you can check the Metro logs for a message like this:

```sh
Running "HerouiNativeExample" with {"fabric":true,"initialProps":{"concurrentRoot":true},"rootTag":1}
```

Note the `"fabric":true` and `"concurrentRoot":true` properties.

To run the example app on Web:

```sh
bun run example web
```

Make sure your code passes TypeScript and ESLint. Run the following to verify:

```sh
bun run typecheck
bun run lint
```

To fix formatting errors, run the following:

```sh
bun run lint --fix
```

Remember to add tests for your change if possible. Run the unit tests by:

```sh
bun run test
```

### Commit message convention

We follow the [conventional commits specification](https://www.conventionalcommits.org/en) for our commit messages:

- `fix`: bug fixes, e.g. fix crash due to deprecated method.
- `feat`: new features, e.g. add new method to the module.
- `refactor`: code refactor, e.g. migrate from class components to hooks.
- `docs`: changes into documentation, e.g. add usage example for the module..
- `test`: adding or updating tests, e.g. add integration tests using detox.
- `chore`: tooling changes, e.g. change CI config.

Our pre-commit hooks verify that your commit message matches this format when committing.

### Linting and tests

[ESLint](https://eslint.org/), [Prettier](https://prettier.io/), [TypeScript](https://www.typescriptlang.org/)

We use [TypeScript](https://www.typescriptlang.org/) for type checking, [ESLint](https://eslint.org/) with [Prettier](https://prettier.io/) for linting and formatting the code, and [Jest](https://jestjs.io/) for testing.

Our pre-commit hooks verify that the linter and tests pass when committing.

### Writing tests

- **Every bug fix comes with a test that reproduces the bug.** Every new feature is tested and documented.
- **Keep tests next to the code** in a `__tests__` folder of the component or primitive, e.g. `packages/react-native/src/components/accordion/__tests__/accordion.list.test.tsx`. `__tests__` folders are excluded from the build and from the published package; a test file outside one would ship.
- **Use the shared helpers** from `packages/react-native/test-utils` (imported as `test-utils`) instead of copying them: `createRenderCounter` and `createCommitCounter` with `<Committed>` (which components re-rendered), `renderStrict` and `renderModes`, `pressByTestId`, `countSubscribers`.
- **Run behaviour that depends on effects in both render modes** with `describe.each(renderModes)`. In StrictMode React renders twice and runs effects as mount → cleanup → mount in development; subscriptions and imperative handles must not break or duplicate.
- **Check for leaks** in components that subscribe to a store: after unmount (or removing an item), `countSubscribers(signal)` must be back to zero.
- **Type-test public APIs** with [`expect-type`](https://github.com/mmkal/expect-type) in a `*.types.test.ts` file (see `packages/react-native/src/components/accordion/__tests__/accordion.types.test.ts`). `bun run typecheck` checks the assertions; use type-only imports so Jest does not load native modules.

### Publishing to npm

We use [bumpp](https://github.com/antfu/bumpp) to make it easier to publish new versions. It handles common tasks like bumping version based on semver, creating tags and releases etc.

To publish new versions, run the following:

```sh
bun run release
```

### Scripts

The `package.json` file contains various scripts for common tasks:

- `bun install`: setup project by installing dependencies.
- `bun run typecheck`: type-check files with TypeScript.
- `bun run lint`: lint files with ESLint.
- `bun run test`: run unit tests with Jest.
- `bun run example start`: start the Metro server for the example app.
- `bun run example android`: run the example app on Android.
- `bun run example ios`: run the example app on iOS.
- `bun run nitro-ui start`: start the dev server for the NitroUI example app.
- `bun run typecheck:nitro-ui`: type-check the NitroUI packages and app.

## Component Engineering Design System

When adding new components to HeroUI Native, follow our standardized component engineering process to ensure consistency and quality across the library.

### Component Structure

All components must follow these architectural patterns:

1. **Compound Component Pattern**: Components should use compound composition with a Root component and optional sub-components
2. **File Organization**: Each component requires specific files in a strict order
3. **Styling**: Use NativeWind v4 with tailwind-variants for all styling
4. **Animations**: Use react-native-reanimated for animations when needed
5. **API Compatibility**: Component structure and API must align with the latest HeroUI web version where possible

### Required Files for New Components

When creating a new component, you must create these files in the following order:

#### 1. `[component].types.ts`

- Define all TypeScript interfaces and types
- Include comprehensive JSDoc comments for all props
- Export all public types

#### 2. `[component].constants.ts`

- Use SCREAMING_SNAKE_CASE for constant names
- Include animation constants if applicable
- Define display names for debugging

#### 3. `[component].styles.ts`

- Use tailwind-variants for variant definitions
- Define all style variants (size, color, etc.)
- Use StyleSheet only for native-specific properties

#### 4. `[component].utils.ts` (if needed)

- Include calculation functions
- Add formatting utilities
- Create validation helpers

#### 5. `[component].tsx`

- Implement the main component logic
- Use compound component pattern
- Include proper ref forwarding
- Add context provider if needed

#### 6. `index.ts`

- Export all public APIs
- Ensure tree-shaking optimization

### Component Implementation Checklist

Before submitting a component:

- [ ] All types defined with JSDoc documentation
- [ ] Constants properly extracted and named
- [ ] Styles use tailwind-variants pattern
- [ ] Component follows compound pattern
- [ ] Proper ref forwarding implemented
- [ ] Context pattern used when needed
- [ ] Component exported from `packages/react-native/src/index.tsx`
- [ ] Example screen created in `apps/react-native/src/app/(home)/components/`
- [ ] Navigation link added alphabetically in example app
- [ ] All variants and features working correctly
- [ ] TypeScript checks pass (`bun run typecheck`)
- [ ] Linting passes (`bun run lint`)

### Example Implementation

For detailed implementation guidance and templates, refer to the `.workflows/add-component/` directory which contains:

- Complete implementation templates
- Quality standard documentation
- Example patterns and best practices

### Sending a pull request

> **Working on your first pull request?** You can learn how from this _free_ series: [How to Contribute to an Open Source Project on GitHub](https://app.egghead.io/playlists/how-to-contribute-to-an-open-source-project-on-github).

#### Before Opening a PR

1. **Ensure alignment**: Your PR should:
   - Fix an existing issue OR
   - Implement a feature from our roadmap OR
   - Have been discussed and approved in GitHub Discussions

2. **Do NOT open PRs for**:
   - New component variants not in our design system
   - Visual/design changes without prior approval
   - Breaking API changes without discussion
   - Features not aligned with our roadmap

#### PR Requirements

When you're sending a pull request:

- Prefer small pull requests focused on one change
- Verify that linters and tests are passing
- Review the documentation to make sure it looks good
- Follow the pull request template when opening a pull request
- Include issue number or discussion link in PR description
- For pull requests that change the API or implementation, you MUST discuss with maintainers first in GitHub Discussions

#### PR Review Process

PRs that don't follow these guidelines may be closed without review. We appreciate your understanding as we maintain consistency and quality in the library.
