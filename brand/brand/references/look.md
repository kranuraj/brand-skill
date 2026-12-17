# The look: what the two deliverables are

Read this before step 3 and again before step 5. The standard is the brand board a good studio posts when it launches an identity, and the guidelines deck it hands the client. Both are built from 16:9 tiles, 1600 x 900.

## What every identity at this standard has

1. **A symbol that stands alone.** An asterisk cut from two strokes, speed lines for a writing app, a pixel letter for a security company, a running bird, a ghost drawn in one line, a fruit built from circles. It works as the avatar and the app icon, it is cut into patterns, and it sits beside a wordmark in a face with character.
2. **A brand world.** Something beyond logo and flat colour that fills surfaces and is recognised with the logo covered. Each identity has one, taken from its idea:
   - grain gradients in the palette, as swatches, plates and backgrounds;
   - a pattern cut from the mark's own shapes (its lines, its cells, its curves), dense and full-bleed;
   - old paintings or photographs in the brand's colours, with square windows of brand colour laid over them;
   - posterised two- or three-colour pictures of the brand's subject;
   - one illustrated subject in a flat, confident style (only with an image tool, never hand-coded);
   - handwriting or marker marks over plain type.
   One world per brand. It appears on the cover, behind the logo on one plate, and in at least two applications.
3. **Colour with range.** One brand colour that owns the identity, ink, ground, and two to four companions that have jobs. Shown as tall bars sized by how much each is used, with a row of tints beneath.
4. **Type shown large.** The family name, the alphabet, and letters big enough to see the face's character.
5. **Applications that are scenes.** Not a screenshot floating on white: each tile is composed, full-bleed, on a brand ground.

## The board (`board.png`)

Six tiles in two columns, or nine in three, on a dark neutral mat with even gaps. No captions, no explanations: the work speaks. The order tells a story:

| Tile | What it is |
|---|---|
| 1 | The logo lockup, centred on the ground, with air around it |
| 2 | The brand world at full strength: the key visual, with or without the wordmark over it |
| 3 | The symbol alone, large, on the brand colour |
| 4–5 | The brand in use: a site hero, a social profile with header and avatar, a poster, a phone screen set on a colour ground, a tag or a bag |
| 6 | The palette as tall bars (generated) |
| 7–9 | For nine: the pattern, a second application, typography |

`guide.mjs` makes the lockup, symbol, construction, palette, typography and scaling tiles from the files. You make the visuals and the applications. Set the order in `brand.json` → `board.tiles` (keys: `lockup`, `symbol`, `construction`, `palette`, `type`, `scale`, `element`, `visual0…`, `app0…`), and the mat in `board.mat`.

## Tiles you make

Each is one HTML file in `tiles/`, exactly 1600 x 900, `body{margin:0;width:1600px;height:900px;overflow:hidden}`. Link `../tokens.css` for the fonts and colour variables. Use the real logo files (`<img src="../logo/mono.svg">`, or inline the SVG to colour it).

Composition rules, taken from the references:
- **Full-bleed and few elements.** One subject per tile. A ground (brand colour, a companion, the key visual), one main thing, at most one supporting line.
- **Big.** The main thing takes 40 to 70 percent of the tile. Headlines in applications are 80 to 140 px.
- **A phone or a card sits inside the tile**, on a colour ground, centred or cropped by the edge, never a bare screenshot stretched to fill.
- **Grounds alternate** across the board: light, strong, dark, colour. Two neighbouring tiles never share a ground.
- **Real interface and real context**: a social profile has the header, the avatar, the name, the bio and the buttons; a site hero has the nav, the headline, the button; a dashboard has the brand's own data words.
- **Colour windows**: when a picture is used, the brand's colours sit on it as flat rectangles (multiply or screen), the same device every time.
- No drop shadows under floating cards, no fake 3D, no stock mockups, no emoji, no rounded-card-in-a-card.

Typical applications by business: software (site hero, dashboard or main screen, app icon on a home screen, social profile, launch poster); food and retail (bag, cup or label flat, menu or price board, shop sign, poster, social profile); trades (van side, invoice or quote, yard sign, social profile, uniform flat); services (site hero, proposal cover, business card flat, social profile, event poster).

## The guidelines (`guidelines.pdf`)

`guide.mjs` builds it: 16:9 pages, a small mark top-left, a short title, a note in small type, a large framed panel, and a page foot. Cover (the key visual with "Brand Guidelines" set large), the idea, primary logo, symbol with its construction, logo scaling, colour palette, colour in use, typography, the fifth element, brand imagery, voice, the words, in use, files. The notes come from `brand.json`, so write those fields as you would want a client to read them: short, specific, no filler.

## Before you call it done

Open `board.png`. Cover the names. Ask:
- Would this sit beside the references without looking like the cheap one?
- Is there a tile someone would screenshot?
- Do the tiles look like one brand, and not like six templates?
- Is any tile mostly empty, or mostly small text? Rebuild it bigger.
