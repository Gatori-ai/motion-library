# Living backgrounds

Slow, ambient backgrounds for slides and video templates. A scene is drawn in code, or taken from any picture, then screened in one of three looks and two or three colours:

- **ASCII**: the picture in a tint, with a fine grid of characters on top whose density follows the light. Think of a painted poster seen through a terminal.
- **Halftone**: a dot screen at 45 degrees on a grained ground, like a two-colour print. Think of an old newspaper photo printed in two inks.
- **Pixels**: square blocks with ordered dithering between six levels and a fine gap between blocks.

The colours come from the page: the background, the ink and the accent. Midtones take the accent, the strongest tones take the ink, and anything that glows (a sun, the moon, fireflies, an aurora) takes the accent in every style. On a dark ground the ink follows the light; on paper it follows the shadow, as print does.

The idea: the style lives in code, so any background, and any picture, can move gently. A background should match what the slide is about. The library is meant to keep growing, one scene at a time.

## Files

- `living-backgrounds.js`: the engine, every scene, the list of pictures, and the screen. No dependencies.
- `pictures/`: the library's pictures, one script each (`<id>.js` holds the picture as a data URL), loaded the first time a frame shows it. `pictures/PROMPTS.md` has each prompt and how the files were made.
- `gallery.html`: every scene at full strength, for building and judging scenes. The address sets the view: `gallery.html?pal=dark&mode=halftone&cell=9&size=vertical&cols=2&only=lake,sea`. Open it from a file address, or serve the repo folder first (`node bin/serve.mjs`).

The Motion Library (`../../index.html`) uses the same file through its Living backgrounds panel.

## Use it on a page

```html
<script src="assets/living/living-backgrounds.js"></script>
<script>
var r = LivingBG.create(canvas, {
  scene: 'lake', W: 1280, H: 720, q: 2,          // the frame in px, and 2 for a sharp screen
  mode: 'ascii', cell: 7, strength: .6, tint: true,
  bg: '#08070d', ink: '#f3f1f7', acc: '#b094f5',
  speed: 1, box: [.1, .3, .7, .7], quiet: .65   // fade the scene behind this text box (fractions)
});
function tick(now) { r.draw(now / 1000); requestAnimationFrame(tick); }
requestAnimationFrame(tick);
</script>
```

`r.set({...})` changes any option. `r.destroy()` removes the canvas. All renderers share one WebGL canvas, so a page can hold many.

A picture becomes a scene with `LivingBG.setImage('user', src, done)`, then `scene: 'user'`, plus `layer` (none, water, mist, snow, rain, stars, fireflies, embers), `water` (the water line, 0 to 1 from the top) and `focus` (where a wide picture is cut for 9:16, 0 to 1 across). From a file address Chrome only lets WebGL read a data URL, so pass the picture as one: the Motion Library reads the chosen file into a data URL and keeps it in the browser under `motion-library:image`.

## Pictures of your own

Pictures you make sit beside the scenes drawn in code. `pictures/PROMPTS.md` says how to make one and add it. Once added, use it like any scene (`scene: 'my-meadow'`); its moving layer, water line and crop come from its entry in `PICTURES`. There are two kinds:

- **Pictures** (`kind: 'scene'`): a full painted scene, screened the same way as a picture chosen on the page.
- **Pictures with open space** (`kind: 'ink'`): a black ink drawing on white with the imagery only at an edge (grasses along the bottom, branches hanging from the top, columns at both sides) and the rest empty, so text has room. The white ground always becomes the style's background: on a dark style the drawing flips to light lines.

A 16:9 picture in a 9:16 frame follows its `fit`: `cover` cuts it at `focus`; `bottom` and `top` keep the middle 65% of its width at that edge; `sides-bottom` and `sides-top` keep its two outer quarters at the frame's edges. On 16:9 every fit shows the whole picture.

Moving layers for any picture: water, mist, snow, rain, stars, fireflies, embers, wind sway (bends the picture from the edge it grows from), drift, birds, petals and falling water (streaks down the bright parts).

## Add a scene

1. Add an entry to `SCENES` in `living-backgrounds.js`: `{id, name, group: 'nature' or 'arch', desc, glsl}`. The `desc` shows on the panel's tile, so keep it under about 45 characters.
2. `glsl` defines `vec2 scene(vec2 p)` and returns `vec2(light, glow)`, both 0 to 1. `p.x` runs across the frame, centred on 0, from `-A()/2` to `A()/2`; `p.y` runs from 0 at the top to 1 at the bottom. Place things with `hw = A()*.5` so the scene still holds in 9:16, where `hw` is 0.28 instead of 0.89.
3. Use only `uT` (seconds) for movement. The camera drift is added for you. The same time must always give the same frame, so a HyperFrames port can seek.
4. Add the id to `MIX` so Mix deals it out, alternating nature and architecture.
5. Check it in `gallery.html` in all four colour sets, all three screens and both sizes.

GLSL here is WebGL 1: every number is a float written with a point (`2.` not `2`), loops have fixed bounds, and there is no `round` or `transpose`.

## The parts every scene can use

| Function | What it gives |
|---|---|
| `skyg(y, hy, top, hor)` | Sky light, brighter toward the horizon line `hy` |
| `sunv(p, c, r)` | A sun or moon: `.x` light to add, `.y` the disc for the glow channel |
| `cloud(p, y0, y1, scale, threshold)` | Drifting clouds between two heights |
| `ridgeY(x, base, amp, freq, seed)` | The top edge of a mountain range |
| `relief(p)` | Light across a rough surface (rock, turf, sand), about -1 to 1 |
| `pines(x, y, base, spacing, height, seed)` | A rank of pines: 1 inside a tree |
| `stars(p, density)` | Twinkling stars |
| `milky(p)` and `meteor(p)` | The Milky Way, and a falling star every nine seconds |
| `snow(p)`, `rain(p)` | Falling snow in three depths, slanted rain |
| `flies(p, y0, y1)`, `embers(p)` | Fireflies or rising embers: `.x` light, `.y` glow |
| `mist(p, y, width)` | A band of drifting mist |
| `birds(p)`, `petals(p)` | Six birds crossing the upper sky, petals falling and turning: 1 on a bird or petal |
| `seg(p, a, b)` | Distance from `p` to the segment from `a` to `b` |
| `noise`, `fbm`, `ridge`, `hash`, `hash2` | The noise everything above is built from |

A lake is a mirror: below the water line, sample the scene again at `hy - (p.y - hy)` with a small ripple in `x`, then darken it (`lake`, `aurora` and `arch` do this).

## Scenes

Nature: Mountain lake (`lake`), Open sea (`sea`), Pine forest (`forest`), Night sky (`night`), Dusk meadow (`meadow`), Rain on a lake (`rain`), Snowfall (`snow`), Desert dunes (`dunes`), Above the clouds (`clouds`), Aurora (`aurora`).

Ancient architecture: Temple on a sea cliff (`sounion`), Ruins under the stars (`ruins`), Ruined arch (`arch`).

Mix deals the scenes out in turn, with your pictures among them once you add them to `MIX`.
