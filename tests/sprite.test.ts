import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { parseArgs } from "../src/cli.ts";
import { indexEntry, renderIndex, renderSprite, renderSymbol } from "../src/sprite.ts";
import { loadIcons, parseSvg, readAttr, slugFromPath, SpriteError } from "../src/svg.ts";

const SAMPLE =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0h16v16H0z"/></svg>';

test("readAttr returns the first matching attribute", () => {
  assert.equal(readAttr('viewBox="0 0 16 16" width="16"', "viewBox"), "0 0 16 16");
  assert.equal(readAttr("width='8'", "width"), "8");
  assert.equal(readAttr("width='8'", "height"), null);
});

test("slugFromPath lowercases and strips separators", () => {
  assert.equal(slugFromPath("/tmp/Arrow Left.svg"), "arrow-left");
  assert.equal(slugFromPath("icons/user.svg"), "user");
});

test("parseSvg extracts viewBox and inner markup", () => {
  const icon = parseSvg(SAMPLE, "square");
  assert.equal(icon.viewBox, "0 0 16 16");
  assert.equal(icon.name, "square");
  assert.ok(icon.body.startsWith("<path"));
});

test("parseSvg falls back to a default viewBox", () => {
  const icon = parseSvg("<svg><rect width='4' height='4'/></svg>", "block");
  assert.equal(icon.viewBox, "0 0 24 24");
});

test("parseSvg rejects files without an svg element", () => {
  assert.throws(() => parseSvg("<div></div>", "broken"), SpriteError);
});

test("renderSymbol wraps the body in a symbol", () => {
  const icon = parseSvg(SAMPLE, "square");
  const markup = renderSymbol(icon, { prefix: "ui" });
  assert.match(markup, /<symbol id="ui-square" viewBox="0 0 16 16">/);
  assert.ok(markup.includes("<path"));
});

test("renderSprite emits one symbol per icon", () => {
  const icons = [parseSvg(SAMPLE, "a"), parseSvg(SAMPLE, "b")];
  const sprite = renderSprite(icons, { prefix: "" });
  assert.equal(sprite.match(/<symbol /g)?.length, 2);
  assert.ok(sprite.endsWith("</svg>\n"));
});

test("renderIndex writes one JSON line per icon", () => {
  const icon = parseSvg(SAMPLE, "square");
  const lines = renderIndex([icon], { prefix: "ui" }).split("\n");
  assert.equal(lines.length, 1);
  assert.deepEqual(JSON.parse(lines[0]), indexEntry(icon, { prefix: "ui" }));
});

test("parseArgs collects flags and the input directory", () => {
  const options = parseArgs(["icons/", "--out", "dist.svg", "--prefix", "ui", "--no-index"]);
  assert.equal(options.inputDir, "icons/");
  assert.equal(options.outFile, "dist.svg");
  assert.equal(options.prefix, "ui");
  assert.equal(options.index, false);
});

test("parseArgs rejects unknown flags", () => {
  assert.throws(() => parseArgs(["--nope"]), SpriteError);
});

test("loadIcons reads a directory in sorted order", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "sprite-"));
  try {
    await writeFile(path.join(dir, "b.svg"), SAMPLE, "utf8");
    await writeFile(path.join(dir, "a.svg"), SAMPLE, "utf8");
    await writeFile(path.join(dir, "notes.txt"), "skip", "utf8");
    const icons = await loadIcons(dir);
    assert.deepEqual(icons.map((icon) => icon.name), ["a", "b"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
