# Make a picture for the backgrounds

Any image model works. A picture becomes a slow, screened background, so bold shapes and strong light and shadow read best; fine detail disappears in the screen.

## Two kinds

- **A full scene** (`kind: 'scene'`): a landscape or place that fills the frame. Ask for strong contrast, simple bold shapes, a wide composition, no people and no text.
- **A drawing with open space** (`kind: 'ink'`): black ink lines on pure white, with the imagery only at one edge (along the bottom, hanging from the top, or at both sides) and the rest empty, where the template's text sits. Ask for thick confident lines, a pure white ground and a large empty area.

Pick subjects that suit what the person talks about: a kitchen for a cook, a workshop for a maker, a coastline for a travel channel.

## Example prompts

> A lone lighthouse on a dark rocky headland at the right third of the frame, above a calm sea at dusk, a bright path of reflected light on the water, a clear glowing sky. Bold silhouette shapes, strong contrast, painterly matte landscape painting, no people, no text.

> Black ink line drawing on a pure white background: tall wild grasses and a few flowers along the bottom edge only, the top two thirds completely empty white space. Thick confident brush lines, no shading, no text.

## Add it

1. Generate it at 1792x1008 (or any 16:9 size).
2. Make it grey and 1280x720. With ImageMagick: `magick in.png -colorspace Gray -resize 1280x720^ -gravity center -extent 1280x720 -quality 82 out.jpg`. For an ink drawing, also push the paper to pure white and thicken the lines: add `-level 0%,88% -morphology Erode Disk:1.4` before `-quality`.
3. Write `pictures/<id>.js` with one line: `LivingBG.picture('<id>','data:image/jpeg;base64,<the file as base64>');` (on a Mac: `base64 -i out.jpg | tr -d '\n'`).
4. Add its entry to `PICTURES` in `../living-backgrounds.js` (the comment above the list shows the shape), and its id to `MIX` if Mix should deal it out.
5. Reload the page: it appears in the Living backgrounds panel.
