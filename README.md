# svg-sprite-merge

Merges a directory of standalone SVG icons into one `<symbol>` sprite and
prints a JSONL index (id, viewBox, byte size) for downstream tooling.
Files are read in sorted order and symbol ids come from the file name.

node --experimental-strip-types src/cli.ts icons/ --out sprite.svg

Icons without a `viewBox` fall back to `0 0 24 24`, and duplicate ids abort
the run instead of silently overwriting an earlier symbol.

Run the tests with `node --experimental-strip-types --test tests/`.
