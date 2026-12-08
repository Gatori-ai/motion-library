# Add a template

A template is one entry in a list: an id, a name, a one-line description and its markup. The page plays it in every style and both sizes. Templates go in `studio/clips.js`, their layouts in `studio/clips.css`.

## The shape

```js
window.ML_MORE=(window.ML_MORE||[]).concat([
 {id:'testimonial', name:'Testimonial card', desc:'A client quote with their name and result.',
  html:'<div class="c c-testi">'+
        '<p class="d m a" style="--t:.3">They answered every <span class="hl">question</span> in a week.</p>'+
        '<div class="row a" style="--t:1.2"><span class="l">Example Name</span><span class="pill">+40% sales</span></div>'+
       '</div>',
  v:{html:'...markup for 9:16, only when the layout must change...'}}
]);
```

- `html` is the 16:9 markup, on a 1280x720 frame. `v.html` replaces it in 9:16 (720x1280); leave `v` out when the same markup works in both.
- `bleed:true` marks a template that fills the frame with footage. It gets no talking-head window and no living background.
- A template that plays video writes its tag with the footage slot's file: `'<div class="vid fill"><video muted loop playsinline preload="metadata" src="'+window.mlFootage('broll-a')+'"></video></div>'`. Slots `talk`, `broll-a`, `broll-b` and `broll-c` have samples in `footage/`; their own clips replace them through `footage` in `studio/studio.js`.
- The outer element is always `<div class="c c-<id>">`. The page fades `.c` out at the end of each loop, and videos use it to time each scene's exit.

## The building blocks

Reuse the page's classes so the template follows every style:

| Class | Is |
|---|---|
| `.d` | Display text in the headline font. `.m` is smaller, `.big` larger, `.xl` is for one big number |
| `.b` | Body text |
| `.l` | A label line |
| `.hl` | The accent phrase inside a headline. It never breaks across lines |
| `.nb` | A phrase that must stay together on one line |
| `.pill`, `.pill.ghost`, `.pill.lg` | Buttons and tags |
| `.panel`, `.panel.on` | A card, and the highlighted card |
| `.rule` | A short line under a headline |
| `.mark` | The style's small brand mark |
| `.row` | A horizontal group |
| `.count` | A number that counts up: `<span class="count" data-to="250" data-suf="%" data-at=".4">250%</span>`. Also `data-pre` (text before, such as `$`) and `data-dec` (decimal places). Times and dates do not count; write them as plain text |
| `.ov` | Text over footage: white with a shadow, whatever the style's ink colour |
| `.vid`, `.vid.fill`, `.scrim` | A video frame, a full-frame video, and a dark fade over the bottom of it for text |

## Animation

- `.a` enters with the style's entrance. `style="--t:.6"` delays it by 0.6 seconds.
- `.a-draw` grows from the left, `.a-drawy` and `.a-grow` from the bottom, `.a-stroke` draws an SVG path (give the path `pathLength="1"`).
- Order the entrances in reading order. Most templates have everything in place by 2.5 seconds, so a scene of 3 to 5 seconds in a video reads well.
- Your own `@keyframes` go in `studio/clips.css`. Run them under `.play` (`.play .my-thing{animation:...}`) so they start when the template plays.

## Layout

Write the layout in `studio/clips.css`, scoped to the template's class and the size:

```css
:where([data-size=wide]){ .c-testi{flex-direction:column;justify-content:center;gap:28px} }
:where([data-size=vertical]){ .c-testi{flex-direction:column;justify-content:center;gap:36px;text-align:center} }
```

Sizes are in frame pixels. In 9:16, keep text inside 150px at the top, 72px at the sides and 270px at the bottom: the phone's buttons and caption cover the rest. The **Safe zones** switch on the page shades those areas.

## The headline rule

The page fits every headline (`.d` inside `.c`) when it plays:

- A headline that fits on one line at 88% of its size or more shrinks to one line.
- A longer headline breaks at the edge of an `.hl` or `.nb` phrase when both parts then fit on a line each, or else into balanced lines.
- An `.hl` or `.nb` phrase never splits.

So wrap any words that belong together in `<span class="nb">`, and keep headlines to one idea. Big numbers (`.xl`, counters) keep their size.

## Check it

```
node bin/check.mjs --only testimonial
node bin/check.mjs --only testimonial --cam all     # if they film themselves
```

It loads the template in every style and both sizes and reports text outside the frame, text in the 9:16 safe zones, and text that overlaps other text. Fix and run again until it passes. Text that overlaps other text on purpose (a knockout word, two layers of one headline) gets `data-overlap-ok` on its element. A decorative glyph that may sit anywhere, even in the safe zones (a giant quote mark, a ghost number behind the content), gets `data-decor`, and the check skips it.

`--cam all` runs it again with the talking head in each 9:16 placement (`node bin/templates.mjs --places` lists them) and in the 16:9 window; a template can pass alone and fail once the content shrinks to make room.

Then open the page, find the template at the end of the grid, and look at it in the person's style in both sizes, with the talking head on in 9:16.

Markup stays ASCII: write curly quotes, dashes and accented letters as entities (`&rsquo;`, `&ldquo;`, `&eacute;`).

## Changing a template

Edit it in place in `studio/clips.js` and `studio/clips.css`, run the check, and note the change under the current round in `studio/bank.md`. For a variation, copy it under a new id and change the copy, so both stay in the bank.
