# Every function carries a TSDoc block, with @param and @returns

A finding means a declaration has no TSDoc block, a block lacks a `@param` or
`@returns` tag, or a member is documented with a `//` comment.

## Resolving a finding

- "needs a TSDoc block": write the block. State what the declaration does.
- "replace the `//` comment with a TSDoc block": move the words into a
  `/** ... */` block.
- "missing @param": add one tag per parameter, such as
  `@param file - The file to read.` A destructured parameter takes one tag.
- "missing @returns": state what comes back.
- "document the member with TSDoc, not a `//` comment": turn the comment above
  the property, method signature, or enum member into a `/** ... */` block.
- "`//` block exceeds": move the explanation into the TSDoc of the enclosing
  declaration.

## Why it is a rule

Editors, readers, and documentation tools read the contract of a declaration
from its TSDoc block. A `//` comment above the declaration reaches none of
them.

## What it checks

| Declaration                                 | Requirement                                            |
| ------------------------------------------- | ------------------------------------------------------ |
| Top-level function                          | A TSDoc block, `@param` per parameter, `@returns`.     |
| Top-level `const fn = () => {}`             | The same, on the statement.                            |
| Class method, constructor, and setter       | The same.                                              |
| Class getter                                | A TSDoc block. Its summary names the value.            |
| Property, method signature, and enum member | No `//` comment above it. A TSDoc block or no comment. |

`@returns` is due when the return type, or the body of a function without one,
shows a value. `void`, `never`, `Promise<void>`, assertion signatures, and type
predicates owe none. A `this` parameter owes no `@param`.

## Configuration

| Option          | Default                     | Description                                                    |
| --------------- | --------------------------- | -------------------------------------------------------------- |
| files           | The source under `src/`[^1] | The globs of the TypeScript files the rule reads.              |
| maxCommentLines | Unset                       | The longest run of consecutive own-line `//` comments allowed. |

[^1]: `src/**/*.{ts,tsx,mts,cts}`, without `**/*.test.*`, `**/*.spec.*`, and
    `**/*.d.ts`.

## Silencing

- Above the declaration: `// vibator-ignore tsdoc-coverage: <reason>`.
- For the whole file: `// vibator-ignore-file tsdoc-coverage: <reason>`.
- Generated code leaves the rule through a `!` glob in `files`.
