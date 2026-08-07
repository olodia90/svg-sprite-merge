import type { IconFile } from "./svg.ts";

export interface SpriteOptions {
  prefix: string;
}

export interface IndexEntry {
  id: string;
  viewBox: string;
  bytes: number;
}

export function symbolId(icon: IconFile, options: SpriteOptions): string {
  return options.prefix ? options.prefix + "-" + icon.name : icon.name;
}

export function renderSymbol(icon: IconFile, options: SpriteOptions): string {
  const id = symbolId(icon, options);
  return [
    '  <symbol id="' + id + '" viewBox="' + icon.viewBox + '">',
    "    " + icon.body.split("\n").join("\n    "),
    "  </symbol>",
  ].join("\n");
}

export function renderSprite(icons: IconFile[], options: SpriteOptions): string {
  const head = '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
  const symbols = icons.map((icon) => renderSymbol(icon, options));
  return [head, ...symbols, "</svg>", ""].join("\n");
}

export function indexEntry(icon: IconFile, options: SpriteOptions): IndexEntry {
  return {
    id: symbolId(icon, options),
    viewBox: icon.viewBox,
    bytes: Buffer.byteLength(icon.body, "utf8"),
  };
}

export function renderIndex(icons: IconFile[], options: SpriteOptions): string {
  return icons.map((icon) => JSON.stringify(indexEntry(icon, options))).join("\n");
}
