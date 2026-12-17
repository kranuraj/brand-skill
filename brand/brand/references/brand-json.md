# brand.json: the one file everything is built from

`guide.mjs` builds the guidelines and tokens from it, `check.mjs` measures it. Paths are relative to the brand folder. Write real values; an unknown is asked for, not filled with a guess.

```json
{
  "name": "Halden",
  "descriptor": "Boiler repair and heating",
  "place": "Leeds",
  "lang": "en",
  "strategy": {
    "audience": "Homeowners in north Leeds whose heating has just failed",
    "category": "boiler repair",
    "competitors": [
      { "name": "Real Competitor Ltd", "colour": "#0a4fa3", "look": "navy, flame icon, stock van photo", "source": "https://…" }
    ],
    "onliness": "The only boiler repair in Leeds that gives a fixed price on the phone before anyone drives out.",
    "idea": "The price before the van.",
    "personality": ["exact, not cold", "plain-spoken, not blunt", "calm, not slow"],
    "proof": ["Fixed-price list published on the site (given by the owner)"],
    "promise": "You know the price before we leave the yard."
  },
  "logo": {
    "type": "symbol+wordmark",
    "idea": "A price tag's slot, and the name beside it: the price comes first.",
    "symbolIdea": "A rounded tag with one slot cut through it, built on a 64 grid from a rectangle and a subtracted bar, strokes equal to the H's stem.",
    "custom": "H crossbar redrawn as the same slot; tracking -12",
    "files": { "primary": "logo/primary.svg", "mono": "logo/mono.svg", "reversed": "logo/reversed.svg", "favicon": "logo/favicon.svg", "symbol": "logo/symbol.svg" },
    "clearspace": "the height of the H on every side",
    "minSize": 72,
    "never": ["stretch it", "put it on a photo without the plate", "recolour single letters"]
  },
  "colour": {
    "palette": [
      { "name": "Signal", "hex": "#e8ff3a", "role": "brand", "share": 20, "use": "plates, the van side, the price" },
      { "name": "Soot", "hex": "#16181a", "role": "ink", "share": 25 },
      { "name": "Paper", "hex": "#f4f5f2", "role": "ground", "share": 50 },
      { "name": "Pipe", "hex": "#8b9296", "role": "support", "share": 5, "use": "rules and small print" }
    ],
    "pairs": [
      { "fg": "#16181a", "bg": "#f4f5f2", "use": "text" },
      { "fg": "#16181a", "bg": "#e8ff3a", "use": "text" },
      { "fg": "#f4f5f2", "bg": "#16181a", "use": "text" }
    ]
  },
  "type": {
    "display": { "family": "Archivo", "weight": 800, "licence": "OFL-1.1", "files": ["fonts/archivo-800.ttf"], "why": "" },
    "text": { "family": "Archivo", "weight": 400, "licence": "OFL-1.1", "files": ["fonts/archivo-400.ttf"] }
  },
  "element": { "name": "The price slot", "what": "Every price sits in the slot shape from the H.", "rule": "One slot per surface, always holding a number, never empty, never decorative.", "file": "element/slot.png" },
  "voice": {
    "tagline": "The price before the van.",
    "principles": [
      { "we": "Exact", "not": "Vague or salesy", "example": "Boiler not firing: £96 fixed, today before 6." }
    ],
    "lines": { "headline": "…", "about": "…", "button": "…", "closed": "…", "phone": "…" },
    "words": { "use": ["fixed price", "today"], "never": ["solutions", "from £"] }
  },
  "imagery": {
    "idea": "Posterised pictures of Leeds terraces in Signal and Soot, with one Signal window over the boiler flue.",
    "rule": "Three flat colours, one window per picture, the window always holds the price or the logo.",
    "ramps": ["deep"],
    "sources": [ { "title": "…", "credit": "… public domain (CC0).", "url": "https://…", "licence": "CC0" } ]
  },
  "visuals": [
    { "name": "Key visual", "file": "tiles/key.html" },
    { "name": "Pattern", "file": "tiles/pattern.png" }
  ],
  "applications": [
    { "name": "Van side", "file": "tiles/van.html" },
    { "name": "Social profile", "file": "tiles/profile.html" }
  ],
  "board": { "columns": 2, "mat": "#2f2f2f", "tiles": ["lockup", "visual0", "symbol", "app0", "app1", "palette"] },
  "review": {
    "blind": { "asked": "…", "answers": "…", "matched": true },
    "accepted": ["WARN text and why it stays"]
  },
  "assumed": ["What you decided because nobody told you"]
}
```

Every visual and application is a 1600 x 900 tile: an `.html` file (rendered by `guide.mjs` to a `.png` beside it) or a `.png` made by `visual.mjs`. Board tile keys: `lockup`, `symbol`, `construction`, `palette`, `type`, `scale`, `element`, `visual0…`, `app0…`.

Roles in `colour.palette`: exactly one `brand`, one `ink`, one `ground`; the rest `accent` or `support`, eight colours at most. `share` values add up to 100. `pairs[].use` is `text` (needs 4.5:1), `large` or `ui` (3:1). `logo.type` is `symbol+wordmark` (the standard), `monogram`, `emblem` or `wordmark`; `files.symbol` is required for all but `wordmark`, which needs `logo.whyNoSymbol`. In `mono.svg` use `currentColor` so one file works in any single colour.
