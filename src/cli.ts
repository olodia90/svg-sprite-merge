import { writeFile } from "node:fs/promises";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { loadIcons, SpriteError } from "./svg.ts";
import { renderIndex, renderSprite, type SpriteOptions } from "./sprite.ts";

export interface CliOptions {
  inputDir: string;
  outFile: string;
  prefix: string;
  index: boolean;
  help: boolean;
}

const USAGE = [
  "usage: sprite <icons-dir> [--out sprite.svg] [--prefix name] [--no-index]",
  "",
  "Reads every .svg file in the directory and writes one symbol sprite.",
  "The JSONL index goes to stdout unless --no-index is passed.",
].join("\n");

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    inputDir: "",
    outFile: "sprite.svg",
    prefix: "",
    index: true,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--out" || arg === "-o") {
      const value = argv[i + 1];
      if (!value) {
        throw new SpriteError("--out requires a path");
      }
      options.outFile = value;
      i += 1;
    } else if (arg === "--prefix") {
      const value = argv[i + 1];
      if (!value) {
        throw new SpriteError("--prefix requires a value");
      }
      options.prefix = value;
      i += 1;
    } else if (arg === "--no-index") {
      options.index = false;
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg.startsWith("-")) {
      throw new SpriteError(`unknown flag ${arg}`);
    } else if (options.inputDir === "") {
      options.inputDir = arg;
    } else {
      throw new SpriteError(`unexpected argument ${arg}`);
    }
  }
  return options;
}

export async function run(options: CliOptions): Promise<number> {
  if (options.help) {
    process.stdout.write(USAGE + "\n");
    return 0;
  }
  if (options.inputDir === "") {
    throw new SpriteError("an icons directory is required");
  }
  const icons = await loadIcons(options.inputDir);
  if (icons.length === 0) {
    throw new SpriteError(`no .svg files found in ${options.inputDir}`);
  }
  const spriteOptions: SpriteOptions = { prefix: options.prefix };
  await writeFile(options.outFile, renderSprite(icons, spriteOptions), "utf8");
  if (options.index) {
    process.stdout.write(renderIndex(icons, spriteOptions) + "\n");
  }
  return 0;
}

const entry = process.argv[1];
const isMain = entry !== undefined && import.meta.url === pathToFileURL(entry).href;

if (isMain) {
  try {
    process.exitCode = await run(parseArgs(process.argv.slice(2)));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`sprite: ${message}\n`);
    process.exitCode = 2;
  }
}
