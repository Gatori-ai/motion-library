# How the page works

For anyone changing the Motion Library itself. To use it, start with the README.

## Two sizes on one page

- **Frame.** Each template is drawn on a 1280x720 frame (wide) or a 720x1280 frame (vertical), then scaled to fit its card. `FW` and `FH` in the script hold the frame size. `data-size` on `<html>` says which size is showing; the **Video size** switch and `?size=vertical` in the address change it.
- **Layout CSS.** A rule both sizes use is written once. A rule that differs sits in a block under `:where([data-size=wide])` or `:where([data-size=vertical])`. `:where()` adds no specificity, so the size blocks never fight the style rules.
- **Templates.** The page ships none. `CLIPS` starts empty and takes everything in `window.ML_MORE`, which `studio/clips.js` fills. Each template is written for 16:9; its `v` field holds the 9:16 markup, name and description where the layout changes. With no templates, the page shows how to start.
- **Styles.** Every style comes from `studio/studio.js` (`window.ML_STUDIO.styles`, with `defaultStyle`), its CSS from `studio/styles.css`. With none, a neutral placeholder keeps the page drawable.

## 9:16 only

- **Safe zones.** Content sits inside 150px at the top, 72px at the sides and 270px at the bottom, clear of the Reels and TikTok buttons and caption. The **Safe zones** switch shades those areas. They are approximate.
- **Rows become columns.** Lists, comparisons, steps and timelines usually read top to bottom in 9:16, so most templates need their own `v` markup or a vertical layout block.
- **Talking head placements.** `PLACES` in the script holds seven: Bottom, blended (the default: the bottom half, its top fading into the page); Bottom, hard edge; Top, blended; Soft oval; Framed window; Circle; and Behind, tinted. Each sets how far the content shrinks toward the top (`--cs`) and moves down (`--cty`), and where the video sits. In 16:9 the talking head is a window on the right and the content shrinks to the left.
- **Placements board.** Above the grid, a board shows each placement on the first four templates in the bank that are not full-frame footage. A row can be marked Keep or Cut (kept under `place/<id>`) or used on every template.
- Labels and body text are a size larger than in 16:9.

## Both sizes

- **Headline rule.** `fitHeads()` runs on every headline when a template plays. An accent phrase (`.hl`) or a grouped phrase (`.nb`) never splits across lines. A headline shrinks to one line when 88% of its size fits; otherwise it breaks at the edge of a phrase, or into balanced lines. Videos run the same function.
- **Living backgrounds.** The engine is `assets/living/` (its own README). Each frame within 400px of the screen gets a canvas behind its content (`.lbg`), drawn 15 times a second while visible. The fade behind the text uses the template's text box. Full-frame footage templates get none.
- **Marks and notes** read `size/style/template`, for example `vertical/acme/title`, and are kept in the browser under `motion-library:v1`. **Copy picks** writes them out, starting with "Motion Library picks", with the options, the living background, and the Keep and Cut lists.
- **Footage.** `window.mlFootage(name)` returns the file for a footage slot: the person's own from `ML_STUDIO.footage`, or the sample in `footage/`. The samples are abstract loops and a silhouette, made with ffmpeg for this repo.

## Modes for the command line

- `index.html?export` writes every style, placement and template (markup for both sizes) as JSON into `<pre id="ml-export">`. `bin/templates.mjs` and `video/build.mjs` read it through headless Chrome (`bin/page.mjs`).
- `index.html?check&size=vertical&style=<id>` writes a layout report into `<pre id="ml-check">`. `bin/check.mjs` runs it with reduced motion, so each template shows its final frame. It reports text outside the frame, text in the 9:16 safe zones, and text that overlaps other text (comparing the letters' band, the middle 76% of each line box, so tight line heights pass). Elements inside `data-overlap-ok` are skipped.

## Building blocks in the page

The page's stylesheet holds only what every template shares: the frame and its padding per size (`.c`), type (`.d`, `.b`, `.l` with size variants), the accent (`.hl`, `.acc`), `.nb`, `.mark`, `.rule`, `.pill`, `.panel`, `.row`, `.tick`, the entrances (`.a`, `.a-draw`, `.a-drawy`, `.a-grow`, `.a-stroke`), footage pieces (`.vid`, `.scrim`, `.ov`), the talking-head window and placements, the sidebar options and the safe zones. Template layouts belong in `studio/clips.css`. Run `node bin/check.mjs` against a scratch studio before committing a change here.
