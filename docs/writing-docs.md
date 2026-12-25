# Writing documentation

Every function is documented, and each source module gets its own Markdown page.

## The rules

- Every function, method, class, interface, type alias and interface property has a doc comment.
- Functions describe each parameter with `@param name - description` and the result with
  `@returns`. Note thrown errors with `@throws`.
- Types come from TypeScript; don't repeat them in the comment (`@param {number} x` is rejected).
- Each file starts with a comment ending in `@module` describing what the file is for.
- Inline callbacks (`items.map((x) => ...)`) don't need comments; named arrow functions do.

ESLint (`eslint-plugin-jsdoc`) enforces these, so `npm run lint` fails on a missing comment.

## How the pages are generated

`npm run docs` runs TypeDoc with the Markdown plugin. It reads every file in each package's `src/`
(tests excluded) and writes one page per module to `docs/api/<package>/`. Only exported symbols
appear, so helpers are exported from their own module even when the package's `index.ts` doesn't
re-export them.

`npm run check` regenerates the pages; commit them with the code change so they never drift.

## Hand-written docs

Guides, specifications and design notes live in `docs/` next to this file. Link new ones from
[`docs/README.md`](README.md).
