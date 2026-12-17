#!/usr/bin/env node
// /brand check: measures a brand folder against the rules a brand designer would check by hand.
//   node check.mjs <brand-dir>          writes <brand-dir>/check/report.md and report.json
// Exit 0 clean (warnings allowed), 1 a FAIL remains, 2 could not run.
// It measures what can be measured (contrast, distance from competitors' colours, outlines, node
// counts, whether the favicon survives 16 px). Taste is not measured here: that is the eye review.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { args, contrast, deltaE, die, dumpDom, hexToRgb, hueName, oklch, readJson } from "./lib.mjs";

const a = args(process.argv.slice(2), ["no-pixels"]);
const dir = a._[0];
if (!dir || !existsSync(join(dir, "brand.json"))) die("usage: node check.mjs <brand-dir>   (the folder with brand.json)");
let b;
try { b = readJson(join(dir, "brand.json")); } catch (e) { die(`brand.json is not valid JSON: ${e.message}`); }

const out = [];
const add = (level, area, msg) => out.push({ level, area, msg });
const fail = (area, msg) => add("FAIL", area, msg);
const warn = (area, msg) => add("WARN", area, msg);
const pass = (area, msg) => add("PASS", area, msg);
const words = (s) => String(s || "").trim().split(/\s+/).filter(Boolean);
const has = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === "string" ? v.trim().length > 0 && !/\[\[.*\]\]/.test(v) : v != null);

// ---------------------------------------------------------------- strategy
const s = b.strategy || {};
for (const k of ["audience", "category", "onliness", "idea"]) if (!has(s[k])) fail("strategy", `strategy.${k} is empty.`);
if (has(s.onliness) && !/\bonly\b|\bsolo\b|\bunic[oa]\b|\bseul[e]?\b|\beinzig|\búnic[oa]\b/i.test(s.onliness)) fail("strategy", 'strategy.onliness must be an "only" sentence: "The only <category> that <difference>".');
if (has(s.idea)) {
  const n = words(s.idea).length;
  if (n > 12) fail("strategy", `the idea is ${n} words. One idea fits in 12.`);
  else pass("strategy", `one idea, ${n} words: "${s.idea}"`);
}
const comps = s.competitors || [];
if (comps.length < 3) fail("strategy", `name at least 3 real competitors with the colour each one uses (found ${comps.length}). You cannot be distinct from nobody.`);
if (!Array.isArray(s.personality) || s.personality.length !== 3) fail("strategy", "strategy.personality is exactly 3 traits, each written as \"this, not that\".");
else if (s.personality.some((p) => !/,\s*not\b|\bnot\b|\bnon\b|\bpas\b|\bnicht\b|\bno\b/i.test(p))) warn("strategy", 'write each personality trait as a tension: "warm, not cute". A bare adjective fits every company.');
if (!has(s.proof)) warn("strategy", "strategy.proof is empty: list the real facts the idea stands on, or say there are none yet.");

// Words that fit every company, so they say nothing about this one.
const EMPTY = ["innovative", "innovation", "seamless", "seamlessly", "cutting-edge", "world-class", "best-in-class", "next-generation", "next-gen", "revolutionary", "revolutionize", "game-changing", "game-changer", "unlock", "unleash", "elevate", "empower", "empowering", "synergy", "holistic", "bespoke solutions", "solutions", "passionate", "passion for", "leverage", "state-of-the-art", "one-stop", "trusted partner", "your journey", "reimagine", "reimagined", "redefine", "redefining", "effortless", "effortlessly", "tailored", "curated", "delight", "supercharge", "transformative"];
const scan = (label, text) => {
  const t = ` ${String(text || "").toLowerCase()} `;
  const hits = EMPTY.filter((w) => new RegExp(`[^a-z]${w.replace(/[-]/g, "[- ]")}[^a-z]`).test(t));
  if (hits.length) fail("voice", `${label} uses words any company could use: ${hits.join(", ")}. Say the specific thing.`);
  if (/—/.test(String(text || ""))) warn("voice", `${label} has an em dash. Use a full stop or a comma.`);
};
scan("the idea", s.idea); scan("the onliness sentence", s.onliness); scan("the promise", s.promise);

// ---------------------------------------------------------------- colour
const pal = b.colour?.palette || [];
const byRole = (r) => pal.filter((c) => c.role === r);
if (!pal.length) fail("colour", "colour.palette is empty.");
for (const c of pal) if (!hexToRgb(c.hex)) fail("colour", `"${c.name}" has no valid hex (${c.hex}).`);
const okPal = pal.filter((c) => hexToRgb(c.hex));
const main = byRole("brand")[0];
if (byRole("brand").length !== 1) fail("colour", `exactly one colour has role "brand" (found ${byRole("brand").length}). A brand owns one colour.`);
if (!byRole("ink").length || !byRole("ground").length) fail("colour", 'the palette needs one "ink" (text) and one "ground" (background).');
if (okPal.length > 8) fail("colour", `${okPal.length} colours. Eight is the ceiling: the brand colour, ink, ground and up to five with a job.`);
if (okPal.length < 4) warn("colour", `${okPal.length} colours. The identities this skill is measured against carry a second tier (two to four companions from colour.mjs) so imagery and applications have range.`);
const shares = okPal.map((c) => Number(c.share) || 0);
if (okPal.length && Math.abs(shares.reduce((x, y) => x + y, 0) - 100) > 1) warn("colour", `colour shares add up to ${shares.reduce((x, y) => x + y, 0)}, not 100. Say how much of a page each colour takes.`);
for (let i = 0; i < okPal.length; i++) for (let j = i + 1; j < okPal.length; j++) {
  const d = deltaE(okPal[i].hex, okPal[j].hex);
  if (d < 4) fail("colour", `"${okPal[i].name}" and "${okPal[j].name}" are the same colour to the eye (distance ${d.toFixed(1)}). Drop one.`);
}
if (main && hexToRgb(main.hex)) {
  const m = oklch(main.hex);
  const withCol = comps.filter((c) => hexToRgb(c.colour));
  if (comps.length && withCol.length < comps.length) warn("colour", "some competitors have no colour hex: read it from their site or sign.");
  let nearest = null;
  for (const c of withCol) {
    const d = deltaE(main.hex, c.colour);
    if (!nearest || d < nearest.d) nearest = { d, c };
  }
  if (nearest) {
    if (nearest.d < 8) fail("colour", `the brand colour ${main.hex} (${hueName(main.hex)}) is ${nearest.c.name}'s colour ${nearest.c.colour} (distance ${nearest.d.toFixed(1)}). Pick a colour nobody in the category owns.`);
    else if (nearest.d < 16 || (m.C > 0.04 && withCol.some((c) => oklch(c.colour).C > 0.04 && Math.min(Math.abs(oklch(c.colour).h - m.h), 360 - Math.abs(oklch(c.colour).h - m.h)) < 18))) warn("colour", `the brand colour ${main.hex} (${hueName(main.hex)}) sits close to ${nearest.c.name} (${nearest.c.colour}, distance ${nearest.d.toFixed(1)}). On a street or a results page they will read as one company.`);
    else pass("colour", `the brand colour ${main.hex} (${hueName(main.hex)}) is clear of all ${withCol.length} competitors (nearest: ${nearest.c.name}, distance ${nearest.d.toFixed(1)}).`);
  }
  if (m.C < 0.04 && !b.colour?.neutralOnPurpose) warn("colour", "the brand colour is a neutral. That can be right (set colour.neutralOnPurpose with the reason), but then the logo shape and the fifth element must carry all the recognition.");
  // The machine-made defaults.
  const ground = byRole("ground")[0];
  if (ground && hexToRgb(ground.hex)) {
    const g = oklch(ground.hex);
    const cream = g.L > 0.92 && g.C > 0.008 && g.C < 0.05 && g.h > 50 && g.h < 110;
    const terracotta = m.h > 25 && m.h < 65 && m.C > 0.09 && m.L > 0.5 && m.L < 0.78;
    if (cream && terracotta) fail("colour", "cream ground with an orange or terracotta brand colour is the default look of machine-made design. Choose from the category, not from habit.");
  }
  if (m.h > 265 && m.h < 310 && m.C > 0.12) warn("colour", "violet or indigo is the default colour of AI products and generated design. Keep it only if no competitor uses it and the strategy asks for it.");
}
const pairs = b.colour?.pairs || [];
if (!pairs.length) fail("colour", "colour.pairs is empty: list every text-on-background combination the brand allows.");
for (const p of pairs) {
  if (!hexToRgb(p.fg) || !hexToRgb(p.bg)) { fail("colour", `pair ${p.fg} on ${p.bg}: not valid hex.`); continue; }
  const r = contrast(p.fg, p.bg);
  const need = p.use === "text" ? 4.5 : 3;
  if (r < need) fail("colour", `${p.fg} on ${p.bg} for ${p.use || "large"}: contrast ${r.toFixed(2)}, needs ${need}.`);
  else pass("colour", `${p.fg} on ${p.bg} (${p.use || "large"}): ${r.toFixed(2)}`);
}

// ---------------------------------------------------------------- type
const DEFAULT_FONTS = ["inter", "poppins", "montserrat", "roboto", "open sans", "lato", "arial", "helvetica", "nunito", "raleway", "playfair display", "dm sans", "space grotesk", "plus jakarta sans", "manrope", "outfit", "system-ui", "sf pro"];
const t = b.type || {};
for (const k of ["display", "text"]) {
  const f = t[k];
  if (!f || !has(f.family)) { fail("type", `type.${k}.family is empty.`); continue; }
  if (!has(f.licence)) fail("type", `type.${k} (${f.family}) has no licence recorded. A brand cannot ship on a font it has no right to use.`);
  if (k === "display" && DEFAULT_FONTS.includes(f.family.toLowerCase()) && !has(f.why)) warn("type", `${f.family} as the display face is what everyone gets by default. Keep it only with a written reason (type.display.why).`);
  for (const file of [].concat(f.files || [])) if (!existsSync(join(dir, file))) fail("type", `font file missing: ${file}`);
}
if (t.display && t.text && [t.display.family, t.text.family, t.accent?.family].filter(Boolean).length > 3) fail("type", "more than three families.");

// ---------------------------------------------------------------- logo
const L = b.logo || {};
const files = L.files || {};
if (!has(L.idea)) fail("logo", "logo.idea is empty: one sentence on what the mark is and why it is this company's.");
if (!["wordmark", "symbol+wordmark", "monogram", "emblem"].includes(L.type)) fail("logo", 'logo.type is one of: wordmark, symbol+wordmark, monogram, emblem.');
const required = ["primary", "mono", "reversed", "favicon"];
if (L.type !== "wordmark") required.push("symbol");
if (L.type === "wordmark" && !has(L.whyNoSymbol)) fail("logo", "a wordmark with no symbol needs logo.whyNoSymbol. The standard here is a mark that can stand alone (avatar, app icon, stamp, pattern); say why this brand is the exception, or draw one.");
const palHex = new Set(okPal.map((c) => c.hex.toLowerCase().replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3")));
const svgs = {};
const colourList = (svg) => [...new Set([...svg.matchAll(/(?:fill|stroke|stop-color)\s*[:=]\s*["']?\s*(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)/g)].map((m) => m[1].toLowerCase()).filter((c) => !["none", "currentcolor", "transparent", "inherit", "evenodd", "nonzero", "round", "butt", "square", "miter", "bevel"].includes(c)))];
const nodes = (svg) => [...svg.matchAll(/\sd\s*=\s*["']([^"']+)["']/g)].reduce((n, m) => n + (m[1].match(/[MLHVCSQTAZmlhvcsqtaz]/g) || []).length, 0) + (svg.match(/<(circle|rect|ellipse|line|polygon|polyline)\b/g) || []).length * 4;
for (const k of required) {
  const f = files[k];
  if (!has(f) || !existsSync(join(dir, f))) { fail("logo", `logo.files.${k} is missing${f ? ` (${f})` : ""}.`); continue; }
  const svg = readFileSync(join(dir, f), "utf8");
  svgs[k] = svg;
  if (!/viewBox\s*=/.test(svg)) fail("logo", `${f}: no viewBox, so it will not scale.`);
  if (/<text\b|<tspan\b/.test(svg)) fail("logo", `${f}: contains <text>. A logo is outlines (scripts/wordmark.mjs), or it changes on every machine without the font.`);
  if (/<image\b|data:image\/(png|jpe?g|webp)/.test(svg)) fail("logo", `${f}: contains a raster image. A logo is vector.`);
  if (/<filter\b|feGaussianBlur|drop-shadow|<mask\b.*<image/.test(svg)) fail("logo", `${f}: uses a filter or shadow. It will not print, stitch or engrave.`);
  if (/<foreignObject\b|<script\b/.test(svg)) fail("logo", `${f}: contains foreignObject or script.`);
  const cols = colourList(svg);
  if (k === "mono") {
    if (/Gradient\b/.test(svg)) fail("logo", `${f}: the one-colour version has a gradient.`);
    if (cols.length > 1) fail("logo", `${f}: the one-colour version uses ${cols.length} colours (${cols.join(", ")}).`);
    if (/opacity\s*[:=]\s*["']?0?\.\d/.test(svg)) fail("logo", `${f}: the one-colour version uses opacity for a second tone. One colour means one.`);
  } else {
    if (/Gradient\b/.test(svg) && k !== "favicon") warn("logo", `${f}: uses a gradient. It must also work flat; make sure nothing is lost in the one-colour version.`);
    const stray = cols.filter((c) => c.startsWith("#") && !palHex.has(c.replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3")));
    if (stray.length) fail("logo", `${f}: uses colours that are not in the palette: ${stray.join(", ")}.`);
  }
  if (/stroke-width/.test(svg) && !/vector-effect/.test(svg) && k !== "favicon") warn("logo", `${f}: has live strokes. Fine while working; for handover expand strokes to shapes so line weight cannot change.`);
}
if (svgs.symbol || (svgs.favicon && L.type !== "wordmark")) {
  const n = nodes(svgs.symbol || svgs.favicon);
  if (n > 140) fail("logo", `the symbol has ${n} points. That is an illustration, not a mark; a mark can be drawn from memory.`);
  else if (n > 70) warn("logo", `the symbol has ${n} points. Marks that last are simpler; check that every point earns its place.`);
  else pass("logo", `the symbol has ${n} points.`);
}
if (svgs.primary && svgs.mono && nodes(svgs.mono) < nodes(svgs.primary) * 0.5) warn("logo", "the one-colour version has far fewer points than the primary: something was dropped instead of redrawn.");
if (L.type && L.type !== "wordmark" && !has(L.symbolIdea)) fail("logo", "logo.symbolIdea is empty: one sentence on what the mark is, what it is built from, and why it is this company's.");
if (!has(L.minSize)) fail("logo", "logo.minSize is empty (the smallest width the primary logo may be used at, in px).");
if (!has(L.clearspace)) fail("logo", "logo.clearspace is empty (tie it to a part of the logo, for example the height of the first letter).");
if (!has(L.custom)) warn("logo", "logo.custom is empty: say what was drawn or changed by hand. A name typed in a font is not yet a logo.");

// ---------------------------------------------------------------- pixels (in Chrome)
if (!a["no-pixels"] && (svgs.favicon || svgs.mono)) {
  const tmp = mkdtempSync(join(tmpdir(), "brand-px-"));
  const page = join(tmp, "px.html");
  const enc = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg.replace(/currentColor/g, "#000")).toString("base64")}`;
  const items = Object.fromEntries(Object.entries({ favicon: svgs.favicon, mono: svgs.mono, primary: svgs.primary }).filter(([, v]) => v).map(([k, v]) => [k, enc(v)]));
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><pre id="out"></pre><script>
const items=${JSON.stringify(items)};const minW=${Number(L.minSize) || 0};
const load=(src)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error("svg did not load"));i.src=src;});
// ink map: a pixel is ink when it is opaque enough and differs from the corner colour
function ink(img,w,h){const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.drawImage(img,0,0,w,h);const d=x.getImageData(0,0,w,h).data;const bg=[d[0],d[1],d[2],d[3]];const m=new Uint8Array(w*h);let n=0;for(let i=0;i<w*h;i++){const a=d[i*4+3];const diff=Math.abs(d[i*4]-bg[0])+Math.abs(d[i*4+1]-bg[1])+Math.abs(d[i*4+2]-bg[2])+Math.abs(a-bg[3]);if(a>110&&(bg[3]<40||diff>90)){m[i]=1;n++;}}return{m,n,w,h,bgOpaque:bg[3]>200};}
function erode(o,r){const{m,w,h}=o;const e=new Uint8Array(w*h);let n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!m[y*w+x])continue;let keep=1;for(let dy=-r;dy<=r&&keep;dy++)for(let dx=-r;dx<=r;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h||!m[yy*w+xx]){keep=0;break;}}if(keep){e[y*w+x]=1;n++;}}return n;}
(async()=>{const r={};try{
 if(items.favicon){const i=await load(items.favicon);const big=ink(i,128,128);const small=ink(i,16,16);
  // background plate: when the favicon has its own ground, measure the shape on it instead
  r.favicon={coverage128:big.n/(128*128),coverage16:small.n/256,survive:big.n?erode(big,4)/big.n:0,plate:big.bgOpaque,ratio:i.naturalWidth/i.naturalHeight};}
 if(items.mono){const i=await load(items.mono);const w=512,h=Math.max(1,Math.round(512*i.naturalHeight/i.naturalWidth));const big=ink(i,w,h);r.mono={ink:big.n/(w*h),ratio:i.naturalWidth/i.naturalHeight};
  if(minW){const sw=Math.max(8,Math.round(minW)),sh=Math.max(4,Math.round(sw*i.naturalHeight/i.naturalWidth));const s4=ink(i,sw*4,sh*4);r.min={w:sw,h:sh,survive:s4.n?erode(s4,2)/s4.n:0};}}
}catch(e){r.error=String(e.message||e);}document.getElementById("out").textContent="PX="+JSON.stringify(r)+"=PX";})();
</script>`);
  let px = null;
  try {
    const m = dumpDom(page, { budget: 4000 }).match(/PX=(\{.*\})=PX/s);
    if (m) px = JSON.parse(m[1].replace(/&quot;/g, '"'));
  } catch {}
  rmSync(tmp, { recursive: true, force: true });
  if (!px || px.error) warn("pixels", `the render check did not run (${px?.error || "no browser output"}). Look at the test sheet yourself at 16 px.`);
  else {
    if (px.favicon) {
      const f = px.favicon;
      if (Math.abs(f.ratio - 1) > 0.02) fail("pixels", `the favicon is not square (ratio ${f.ratio.toFixed(2)}). Draw it in a square viewBox.`);
      if (f.plate) pass("pixels", "the favicon has its own ground plate.");
      if (f.coverage16 < 0.08) fail("pixels", `at 16 px the favicon is ${(f.coverage16 * 100).toFixed(0)}% ink: it disappears in a browser tab. Make the shape bigger and heavier.`);
      else if (!f.plate && f.coverage16 > 0.85) fail("pixels", "at 16 px the favicon is a filled block: no shape is left.");
      else if (f.survive < 0.3) fail("pixels", `the favicon's strokes are too thin: only ${(f.survive * 100).toFixed(0)}% of the shape is thicker than half a pixel at 16 px. Thicken it or simplify it for small sizes.`);
      else if (f.survive < 0.5) warn("pixels", `the favicon is thin at 16 px (${(f.survive * 100).toFixed(0)}% of the shape survives). Look at it in a tab.`);
      else pass("pixels", `the favicon holds at 16 px (${(f.coverage16 * 100).toFixed(0)}% ink, ${(f.survive * 100).toFixed(0)}% survives).`);
    }
    if (px.mono) {
      if (px.mono.ink < 0.02) fail("pixels", "the one-colour logo renders almost empty. Check its fills.");
      if (px.mono.ratio > 7) warn("pixels", `the logo is ${px.mono.ratio.toFixed(1)} times wider than tall. It will be tiny in a square avatar and on a phone header: a stacked or compact version is needed.`);
    }
    if (px.min) {
      if (px.min.survive < 0.18) fail("pixels", `at the stated minimum size (${px.min.w} px wide) the logo's strokes fall under half a pixel (${(px.min.survive * 100).toFixed(0)}% survives). Raise logo.minSize or thicken the mark.`);
      else pass("pixels", `the logo holds at its minimum size of ${px.min.w} px (${(px.min.survive * 100).toFixed(0)}% survives).`);
    }
  }
}

// ---------------------------------------------------------------- the fifth element, voice, applications
const el = b.element || {};
if (!has(el.name) || !has(el.rule)) fail("element", "element is empty. Beyond logo, colour and type the brand needs one more thing it owns (a shape, a pattern, a crop, a way of framing, a line style), with the rule for using it.");
const v = b.voice || {};
const pr = v.principles || [];
if (pr.length < 3) fail("voice", `voice.principles needs at least 3 (found ${pr.length}).`);
for (const p of pr) {
  if (!has(p.we) || !has(p.not) || !has(p.example)) fail("voice", `voice principle "${p.we || "?"}" needs "we", "not" and a real "example" line.`);
  scan(`voice example "${String(p.example).slice(0, 30)}"`, p.example);
}
if (has(v.tagline)) {
  if (words(v.tagline).length > 7) warn("voice", `the tagline is ${words(v.tagline).length} words. Seven is long.`);
  scan("the tagline", v.tagline);
}
for (const [k, line] of Object.entries(v.lines || {})) scan(`voice.lines.${k}`, line);
if (Object.keys(v.lines || {}).length < 4) fail("voice", "voice.lines needs at least 4 real lines written in the voice (headline, about, a button, an error or an out-of-office, a sign).");
if (!has(v.words?.never)) warn("voice", "voice.words.never is empty: name the words this brand never uses.");
const pngSize = (p) => { try { const d = readFileSync(p); return d.length > 24 && d.toString("ascii", 1, 4) === "PNG" ? { w: d.readUInt32BE(16), h: d.readUInt32BE(20) } : null; } catch { return null; } };
const vis = b.visuals || [];
if (vis.length < 2) fail("imagery", `the brand needs a world, not only a logo: at least 2 visuals (found ${vis.length}). A key visual (a grain gradient, treated artwork or photograph) and a pattern or second image, each a 1600x900 tile.`);
for (const x of vis) {
  if (!has(x.file) || !existsSync(join(dir, x.file))) { fail("imagery", `visual "${x.name}": file missing (${x.file}).`); continue; }
  const png = /\.html?$/i.test(x.file) ? x.png || x.file.replace(/\.html?$/i, ".png") : x.file;
  const sz = existsSync(join(dir, png)) ? pngSize(join(dir, png)) : null;
  if (!sz) fail("imagery", `visual "${x.name}": not rendered (${png}). Run guide.mjs.`);
  else if (Math.abs(sz.w / sz.h - 16 / 9) > 0.03) fail("imagery", `visual "${x.name}" is ${sz.w}x${sz.h}. Every tile is 16:9 (1600x900).`);
}
if (!has(b.imagery?.idea) || !has(b.imagery?.rule)) fail("imagery", "imagery.idea and imagery.rule are empty: say what the brand's pictures are and the rule that makes any new one belong.");
// any photograph or artwork used must have a named source and licence
const rasterUsed = [...vis, ...(b.applications || [])].some((x) => { try { return /\.(jpe?g|webp)\b/i.test(/\.html?$/i.test(x.file || "") ? readFileSync(join(dir, x.file), "utf8") : x.file || ""); } catch { return false; } }) || existsSync(join(dir, "imagery")) && readdirSync(join(dir, "imagery")).some((f) => /\.(jpe?g|webp)$/i.test(f));
if (rasterUsed && !(b.imagery?.sources || []).some((x) => has(x.licence) && (has(x.credit) || has(x.url)))) fail("imagery", "a photograph or artwork is used but imagery.sources names no source with a licence. Record the credit art.mjs printed, or the user's own file.");
const apps = b.applications || [];
if (apps.length < 4) fail("applications", `show the brand on at least 4 real things this business uses (found ${apps.length}).`);
for (const ap of apps) {
  if (!has(ap.file) || !existsSync(join(dir, ap.file))) fail("applications", `"${ap.name}": file missing (${ap.file}).`);
  else if (/\.html?$/.test(ap.file)) {
    const h = readFileSync(join(dir, ap.file), "utf8");
    if (/lorem ipsum/i.test(h)) fail("applications", `"${ap.name}" has lorem ipsum. Write the real words.`);
    scan(`application "${ap.name}"`, h.replace(/<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>|<[^>]+>/g, " "));
  }
  const apng = /\.html?$/i.test(ap.file || "") ? ap.png || ap.file.replace(/\.html?$/i, ".png") : ap.file;
  const asz = apng && existsSync(join(dir, apng)) ? pngSize(join(dir, apng)) : null;
  if (!asz) fail("applications", `"${ap.name}": not rendered (${apng || "no png"}). Run guide.mjs and look at it.`);
  else if (Math.abs(asz.w / asz.h - 16 / 9) > 0.03) fail("applications", `"${ap.name}" is ${asz.w}x${asz.h}. Every application is a 16:9 tile (1600x900): set the phone, the poster or the page inside the tile.`);
}
for (const f of ["board.png", "guidelines.pdf", "tokens.css"]) if (!existsSync(join(dir, f))) fail("handover", `${f} is missing. Run guide.mjs.`);
if (!has(b.review?.blind)) warn("review", "review.blind is empty: the blind test has not been recorded.");
else if (b.review.blind.matched === false) fail("review", "the blind test did not match the strategy, and no later test is recorded.");

// ---------------------------------------------------------------- report
const fails = out.filter((o) => o.level === "FAIL");
const warns = out.filter((o) => o.level === "WARN");
const passes = out.filter((o) => o.level === "PASS");
mkdirSync(join(dir, "check"), { recursive: true });
const md = [`# ${b.name || "Brand"}: check`, "", `**${fails.length} fail, ${warns.length} warn, ${passes.length} pass**`, "", ...["FAIL", "WARN", "PASS"].flatMap((lv) => {
  const rows = out.filter((o) => o.level === lv);
  return rows.length ? [`## ${lv}`, ...rows.map((o) => `- [${o.area}] ${o.msg}`), ""] : [];
})].join("\n");
writeFileSync(join(dir, "check", "report.md"), md);
writeFileSync(join(dir, "check", "report.json"), JSON.stringify({ name: b.name, fails: fails.length, warns: warns.length, passes: passes.length, results: out }, null, 2));
for (const o of [...fails, ...warns]) console.log(`${o.level} [${o.area}] ${o.msg}`);
console.log(`\n${fails.length} fail, ${warns.length} warn, ${passes.length} pass. Report: ${join(dir, "check", "report.md")}`);
process.exit(fails.length ? 1 : 0);
