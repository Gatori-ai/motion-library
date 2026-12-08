# Add a style

A style is one block of CSS variables. Every template reads its colours, fonts and shapes from these variables, so one block restyles every template in both sizes.

## Where it goes

1. List the style in `studio/studio.js`:

   ```js
   styles:[
     {id:'acme', name:'Acme', from:'acme.com', sw:['#0b1d17','#f5c542']}
   ],
   defaultStyle:'acme'
   ```

   `id` is lowercase with hyphens. `sw` is two swatches for the sidebar: the background and the accent.

2. Write its block in `studio/styles.css`:

   ```css
   .stage[data-style=acme]{ --bg:#0b1d17; --bgc:#0b1d17; --ink:#f4f1e8; ... }
   ```

3. Reload the page. Your style is first in the Style list.

4. Run `node bin/check.mjs --style acme` and fix what it finds.

## Where the values come from

Take every value from the brand's own code: the site's stylesheet, its CSS variables (`:root{--brand-...}`), or the design file. Open the page source, follow the `<link rel="stylesheet">` addresses, and search for the colours on buttons, headings and the page background. A screenshot shifts colours, so it is only for checking the result.

No site? Take the colours from their logo, a brand guide, or the colours and fonts they name, and pick the rest with them on the page.

If the site loads fonts from Google Fonts or another service, add the same `@import` at the top of `studio/styles.css`. For a variable font with an optical-size axis (Fraunces, Roboto Flex and others), import the weight axis only (`family=Fraunces:wght@400;600`): with `opsz`, the letters widen as the headline rule shrinks them, and headlines overshoot. A font that cannot be loaded on the web (a licensed desktop font) needs its closest free match; say which one you chose and why.

## The variables

The first group is required. The rest have defaults that suit most dark styles; a light style also needs `--panel` and `--panel-b`.

| Variable | What it sets | Default |
|---|---|---|
| `--bg` | The background. A colour or a gradient | required |
| `--bgc` | The background as one plain colour (living backgrounds and flat options use it) | required |
| `--ink` | Headlines and the strongest text | required |
| `--ink2` | Body text | required |
| `--mut` | Labels, captions, quiet text | required |
| `--acc` | The accent: highlighted words, bars, buttons, ticks | required |
| `--acc-ink` | Text that sits on the accent (button labels) | required |
| `--f-d` | Headline font | required |
| `--f-b` | Body font | required |
| `--f-l` | Label font (small caps lines, eyebrows) | the body font |
| `--w-d` | Headline weight | 600 |
| `--ds` | Headline size factor. Lower it for a wide font, raise it for a narrow one | 1 |
| `--bs` | Body size factor | 1 |
| `--lsz` | Label size factor | 1 |
| `--lh-d` | Headline line height | 1.08 |
| `--ls-d` | Headline letter spacing | -.01em |
| `--tt-d` | Headline case (`none` or `uppercase`) | none |
| `--tt-l`, `--ls-l`, `--w-l` | Label case, spacing and weight | none, .02em, 500 |
| `--rad` | Corner radius of pills and buttons | 999px |
| `--rad-box` | Corner radius of panels, cards and bars | 14px |
| `--panel`, `--panel-b` | Panel fill and panel border | faint white, which vanishes on a light background: set both for a light style (for example a few percent of the ink colour) |
| `--rule` | Lines and dividers. A colour or a gradient | the accent |
| `--mark-bg`, `--mark-rad` | The small brand mark on title cards | the accent, square |
| `--in` | Entrance animation: `rise` or `rot` (rise with a blur) | rise |
| `--dur`, `--ease` | Entrance length and easing | .7s |

## Beyond variables

A style can also restyle single elements, for example a gradient on the highlighted words:

```css
.stage[data-style=acme] .hl{background:linear-gradient(90deg,#f5c542,#ff8a5c);-webkit-background-clip:text;background-clip:text;color:transparent}
```

`.stage[data-style=acme]::before` draws a texture over the background: a faint grid (`background-image` of two thin linear gradients), paper grain (an SVG noise data URL), or dots (radial gradients), masked to fade where it should. Rules that should apply only in one size go inside `:where([data-size=wide]){ ... }` or `:where([data-size=vertical]){ ... }`.

## Done when

- `node bin/check.mjs --style <id>` passes in both sizes.
- The person has looked at the page in both sizes and says it looks like them.
