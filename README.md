# svg-sprite-merge

Merges a directory of standalone SVG icons into one `<symbol>` sprite and
prints a JSONL index (id, viewBox, byte size) for downstream tooling.
Files are sorted by name and symbol ids are derived from the file name.

node --experimental-strip-types src/cli.ts icons/ --out sprite.svg

Run the tests with `node --experimental-strip-types --test tests/`.
