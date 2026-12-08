# AGENTS.md

expr-calc is an interactive REPL calculator written in TypeScript for Node.js
26+. [README.md](README.md) describes its behavior and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) its architecture.

## Always

- Use American English.
- Ask if anything is unclear or you need specifics.
- Don't overcomplicate the program's behavior: implement what is needed now, and
  leave a `TODO` comment for more general behavior that may be needed later.
  **This does not apply to the architecture!**
- Keep the architecture maintainable and easy to extend, with good abstractions,
  even if that makes it more complex.

## Workflow

When writing code:

1. Write the code, with tests for it.
2. Lint and test the code (`npm run lint`, `npm run test:coverage`) until it
   passes, with 100% coverage. Do not modify previous tests (tests that existed
   before the current change); if one seems wrong, ask.
3. Update the documentation: `README.md` for behavior, `docs/ARCHITECTURE.md`
   for the structure and design of the code.
4. Run the formatter (`npm run format`).
5. Provide a summary of the changes.

Repeat that until the user is satisfied. After that, commit. Do not push.

## Conventions

- The code uses ES modules, and imports include the `.ts` extension. Import
  from parent folders through the `#/` alias for `src/` (or the `#tests/` alias
  for `tests/`), for example `import { foo } from "#/foo.ts";`, not with
  `../`. Relative imports (`./`) are for the same folder and below. The linter
  enforces this.
- Only erasable TypeScript syntax is allowed (no `enum`, `namespace` or
  parameter properties), because Node.js runs `src/` directly by stripping the
  types. There is no build step.
- `src/main.ts` is the entry point.

## Formatting

- A tab is 4 spaces. Prettier does all formatting. The cases of a `switch`
  have the same indentation as the `switch`, which Prettier has no option for,
  so a local plugin does it (`plugins/prettier-plugin-switch-case.js`).
- Imports are grouped, in this order: `node:` built-ins, packages, `#/` and
  `#tests/` imports, then relative imports, with no blank lines between them.
  Within a group, they are sorted by path, and the names in braces are sorted
  too, ignoring case. The linter enforces this: `npm run lint` sorts them, and
  `npm run check` fails if they aren't sorted.

## Code Quality

- TypeScript runs in strict mode with extra checks (see `tsconfig.json`), and
  ESLint uses typescript-eslint's strict, type-checked rules. Do not disable a
  check without asking.
- Write `while (true)` rather than `for (;;)` for a loop that ends only with a
  `break` or `return`. The linter enforces this.
- Export only what another module of `src/` or `tests/` imports. The linter
  enforces this, with the `no-unused-exports` rule of a local plugin
  (`plugins/eslint-plugin-local.ts`).
- Avoid commenting unless absolutely necessary.

## Tests

- Tests use Vitest. Import `describe`, `it`, `expect`, etc. from `vitest`.
- Tests live in `tests/`, in the same folders as the code they test:
  `src/foo/bar.ts` is tested by `tests/foo/bar.test.ts`. They import the code
  through the `#/` alias. The exception is the plugins, whose tests live next
  to them in `plugins/`, such as `plugins/eslint-plugin-local.test.ts`.
- Property-based tests, which check that something holds for many generated
  inputs, use fast-check (`import fc from "fast-check"`).
- A helper that more than one test file needs goes in `tests/helpers/` rather
  than being copied, and the tests import it through the `#tests/` alias, such
  as `#tests/helpers/input-error.ts`.

## Behavior

@README.md

## Architecture

@docs/ARCHITECTURE.md
