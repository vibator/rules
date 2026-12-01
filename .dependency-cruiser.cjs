/**
 * Architecture boundaries. Each folder under `src/` is a domain:
 *   src/browser   - the `browser` namespace and its rules.
 *   src/markdown  - the `markdown` namespace and its rules.
 *   src/text      - the plain-text rules.
 *   src/tsdoc     - the TSDoc analyses and their rule.
 * Run with `npm run arch`.
 *
 * @type {import('dependency-cruiser').IConfiguration}
 */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "Circular dependencies make the graph hard to reason about.",
      from: {},
      to: { circular: true },
    },
    {
      name: "domains-are-independent",
      severity: "error",
      comment:
        "A project loads one domain without the others, so a domain imports " +
        "no other domain.",
      from: { path: "^src/([^/]+)/" },
      to: { path: "^src/[^/]+/", pathNot: "^src/$1/" },
    },
    {
      name: "rules-are-leaves",
      severity: "error",
      comment:
        "A rule module is imported by the entry of its domain and by its " +
        "test, nothing else.",
      from: { pathNot: "(/index|\\.test)\\.ts$" },
      to: { path: "^src/[^/]+/rules/" },
    },
    {
      name: "typescript-stays-in-tsdoc",
      severity: "error",
      comment:
        "`typescript` is an optional peer. Only the TSDoc domain imports it, " +
        "so a project that loads another domain does not install it.",
      from: { path: "^src/", pathNot: "^src/tsdoc/" },
      to: { path: "^node_modules/typescript/" },
    },
    {
      name: "browser-packages-stay-in-browser",
      severity: "error",
      comment:
        "`playwright` and `axe-core` are optional peers. Only the browser " +
        "domain imports them, so a project that loads another domain does " +
        "not install them.",
      from: { path: "^src/", pathNot: "^src/browser/" },
      to: { path: "^node_modules/(playwright|playwright-core|axe-core)/" },
    },
    {
      name: "text-needs-no-package",
      severity: "error",
      comment: "The text domain imports no package beyond vibator and zod.",
      from: { path: "^src/text/", pathNot: "\\.test\\.ts$" },
      to: {
        path: "^node_modules/",
        pathNot: "^node_modules/(vibator|zod)/",
      },
    },
    {
      name: "no-test-deps-in-src",
      severity: "error",
      comment: "Production code must not import test files.",
      from: { pathNot: "\\.test\\.ts$" },
      to: { path: "\\.test\\.ts$" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: true,
    exclude: {
      path: "^dist/|^coverage/",
    },
  },
};
