#!/usr/bin/env node
// Downloads an open-licence font (Fontsource: Google Fonts and others, static files per weight).
//   node font.mjs "Bricolage Grotesque" 700 400 --out <brand>/fonts
// Writes <id>-<weight>.ttf (for outlining the wordmark) and .woff2 (for the web), and records
// family, weight, files and licence in <out>/fonts.json. A font you have licensed yourself: copy
// the file into <brand>/fonts and add it to fonts.json by hand with its licence.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { args, die, slug } from "./lib.mjs";

const a = args();
const family = a._[0];
if (!family) die('usage: node font.mjs "<family>" <weight> [<weight>...] --out <brand>/fonts [--italic]');
const weights = a._.slice(1).map(Number).filter(Boolean);
const out = a.out || "fonts";
const style = a.italic ? "italic" : "normal";

const api = "https://api.fontsource.org/v1/fonts";
let meta;
let res = await fetch(`${api}/${slug(family)}`).catch((e) => die(`no network: ${e.message}`));
if (res.ok) meta = await res.json();
else {
  const list = await (await fetch(`${api}?family=${encodeURIComponent(family)}`)).json().catch(() => []);
  if (!list.length) die(`"${family}" is not on Fontsource. Check the spelling, or pick another family.`);
  meta = await (await fetch(`${api}/${list[0].id}`)).json();
}
if (!meta.variants) die(`"${family}" has no files on Fontsource.`);
const want = weights.length ? weights : [meta.weights.includes(400) ? 400 : meta.weights[0]];
mkdirSync(out, { recursive: true });
const indexPath = join(out, "fonts.json");
const index = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, "utf8")) : [];

for (const w of want) {
  if (!meta.weights.includes(w)) die(`${meta.family} has no weight ${w}. It has: ${meta.weights.join(", ")}`);
  const v = meta.variants[w]?.[style]?.latin?.url || meta.variants[w]?.[style]?.[meta.defSubset]?.url;
  if (!v) die(`${meta.family} ${w} ${style}: no latin file.`);
  const rec = { family: meta.family, id: meta.id, weight: w, style, licence: meta.license, source: meta.source || "fontsource" };
  for (const ext of ["ttf", "woff2"]) {
    const r = await fetch(v[ext]);
    if (!r.ok) die(`download failed: ${v[ext]}`);
    const name = `${meta.id}-${w}${style === "italic" ? "-italic" : ""}.${ext}`;
    writeFileSync(join(out, name), Buffer.from(await r.arrayBuffer()));
    rec[ext] = name;
  }
  const i = index.findIndex((x) => x.id === rec.id && x.weight === w && x.style === style);
  if (i >= 0) index[i] = rec; else index.push(rec);
  console.log(`${meta.family} ${w} ${style}: ${join(out, rec.ttf)} (${meta.license})`);
}
writeFileSync(indexPath, JSON.stringify(index, null, 2));
