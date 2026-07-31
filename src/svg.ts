import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

// Icons arrive as standalone files; only the inner markup is kept.
export interface IconFile {
  name: string;
  viewBox: string;
  body: string;
}

export class SpriteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpriteError";
  }
}

const OPEN_TAG = /<svg\b([^>]*)>/i;
const CLOSE_TAG = /<\/svg>\s*$/i;

export function readAttr(attrs: string, key: string): string | null {
  const match = new RegExp(`${key}=["']([^"']*)["']`, "i").exec(attrs);
  return match ? match[1] : null;
}

export function slugFromPath(file: string): string {
  const base = path.basename(file, ".svg").toLowerCase();
  const slug = base.replace(/[^a-z0-9_-]+/g, "-").replace(/^[-_]+|[-_]+$/g, "");
  if (slug.length === 0) {
    throw new SpriteError(`cannot derive a symbol id from ${file}`);
  }
  return slug;
}

export function parseSvg(source: string, name: string): IconFile {
  const open = OPEN_TAG.exec(source);
  const close = CLOSE_TAG.exec(source);
  if (!open || !close) {
    throw new SpriteError(`missing <svg> element in ${name}`);
  }
  const attrs = open[1] ?? "";
  const viewBox = readAttr(attrs, "viewBox") ?? "0 0 24 24";
  const start = (open.index ?? 0) + open[0].length;
  const end = close.index ?? source.length;
  const body = source.slice(start, end).replace(/<!--[\s\S]*?-->/g, "").trim();
  if (body.length === 0) {
    throw new SpriteError(`empty icon body in ${name}`);
  }
  return { name, viewBox, body };
}

export async function loadIcons(dir: string): Promise<IconFile[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".svg"))
    .map((entry) => path.join(dir, entry.name))
    .sort();
  const icons: IconFile[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const name = slugFromPath(file);
    if (seen.has(name)) {
      throw new SpriteError(`duplicate symbol id ${name} from ${file}`);
    }
    seen.add(name);
    const source = await readFile(file, "utf8");
    icons.push(parseSvg(source, name));
  }
  return icons;
}
