# tree-sitter-wolfram

[![CI](https://github.com/grammar-grove/tree-sitter-wolfram/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-wolfram/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for Wolfram Language, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from [LumaKernel/tree-sitter-wolfram](https://github.com/LumaKernel/tree-sitter-wolfram) and detached from its fork network. Upstream changes are
merged in by hand; the [polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

## Scope

InputForm source as found in `.wl`, `.wls` and `.wlt` files. Operator precedence follows `Precedence[]`. A node of a
top level expression that is not inside brackets is named with a `_top` suffix, and a newline ends such an expression
only when it is complete.

## Limitations

- Linear syntax boxes (`\!\( \*SubscriptBox[...] \)`) give errors.
- Named characters are symbols only when listed (Greek, script, gothic, double-struck, formal and a few others), and
  operators only when listed (the logic, set and arithmetic operators and every `...Arrow`). Others are errors.
- `a ;; b ;; c` is two nested `span` nodes, not one with a step.
- Brackets nested more than 1024 deep are a parse error: the scanner state is limited to 1024 bytes.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # the extra checks CI runs
mise run lint
mise run format
```

Change `grammar.js` and add a case under `test/corpus/` for every fix. Never rewrite published history: downstream
pins commits by SHA.

## License

[MIT](LICENSE), with the upstream authors' copyright retained.
