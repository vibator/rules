# TSDoc domain

This document is the reference of the TSDoc domain: the rule that checks the
documentation of TypeScript declarations, as `@vibator/rules/tsdoc` provides
it. The domain adds no namespace. It needs the `typescript` package.

## Reference

- [tsdoc-coverage](#tsdoc-coverage): The options of the rule.
- [Declarations](#declarations): What the rule checks.
- [Tags](#tags): When a tag is due.
- [Findings](#findings): What the rule reports.

---

## tsdoc-coverage

Every function carries a TSDoc block, with `@param` and `@returns`.

| Option          | Default                                                                       | Description                                                    |
| --------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------- |
| files           | `["src/**/*.{ts,tsx,mts,cts}", "!**/*.test.*", "!**/*.spec.*", "!**/*.d.ts"]` | The globs of the TypeScript files the rule reads.              |
| maxCommentLines | Unset                                                                         | The longest run of consecutive own-line `//` comments allowed. |

The rule reads the syntax tree from `vibator.ts.parse`. It needs no `tsconfig`.
It honors ignore markers at file and line level. It has no fix.

## Declarations

| Declaration                                                                      | Check                                             |
| -------------------------------------------------------------------------------- | ------------------------------------------------- |
| Top-level function declaration                                                   | A TSDoc block with its [tags](#tags).             |
| Top-level variable statement bound to an arrow function or a function expression | The same, with the block on the statement.        |
| Method, constructor, getter, and setter of a top-level class                     | The same, reported as `Class.member`.             |
| Property, method signature, and enum member, at any depth                        | No `//` comment in place of a TSDoc block.        |
| Run of own-line `//` comments, anywhere in the file                              | No longer than `maxCommentLines`, when it is set. |

The rule does not check nested functions, object literal methods, or type
aliases.

## Tags

| Tag      | Due                                                                                                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| @param   | One per parameter. A named parameter takes the tag of its name. A destructured parameter takes the next unclaimed tag. A `this` parameter takes none.                                             |
| @returns | When the return type is neither `void`, `never`, `Promise<void>`, an assertion, nor a type predicate. Without a return type, when the body returns a value. A getter owes none. `@return` counts. |

## Findings

One diagnostic per finding, on the line of the declaration. The message reads
`<symbol>: <problem>`.

| Problem                                                       | Cause                                                             |
| ------------------------------------------------------------- | ----------------------------------------------------------------- |
| needs a TSDoc block                                           | The declaration has no TSDoc block and no comment.                |
| replace the `//` comment with a TSDoc block                   | The declaration has a comment that is not a TSDoc block.          |
| missing @param for "name"                                     | No `@param` tag names the parameter.                              |
| missing @param for the destructured parameter                 | No unclaimed `@param` tag is left for it.                         |
| missing @returns                                              | The function returns a value and has no `@returns` tag.           |
| document the member with TSDoc, not a `//` comment            | A member has a `//` comment above it and no TSDoc block.          |
| N-line `//` block exceeds M; move it into the enclosing TSDoc | A run of own-line `//` comments is longer than `maxCommentLines`. |
