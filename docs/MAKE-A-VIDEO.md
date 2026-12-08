# Make a video

A video is one `plan.json`: the size, the style, the scenes in order with their words, and optionally a talking head, a living background and captions. `video/build.mjs` turns it into a [HyperFrames](https://hyperframes.heygen.com) composition, which renders to MP4 in headless Chrome. The composition carries the page's own CSS and template markup, so every scene looks exactly as it does on the page.

## 1. Plan the scenes from the words

Start from the script or the transcript of the finished talking-head video, with times.

Read it idea by idea and give each idea the kept template that shows it (`node bin/templates.mjs` lists the bank):

| They say | A kind of template that shows it |
|---|---|
| A number ("we doubled sign-ups") | a number card, a comparison, a chart |
| Steps or a list | a list, steps, a timeline |
| A change | a before and after |
| Someone else's words | a quote or testimonial |
| The topic of a section | an opener or section card |
| "Comment X and I'll send it" | a comment call to action |

A scene that only repeats the caption adds little. Put templates where the viewer should remember something. Each scene stays on screen until the next one starts, so pick the next template for the moment the words move on.

Write the plan as a table first and show it to the person:

```
0:00  "Ten minutes a day is all it takes"              stat-card: "10 minutes"
0:05  "Here's why just relax fails"                    open-title
0:09  "Drop your shoulders, two sighs, then speak"     three-steps
```

## 2. Write plan.json

Put it in `studio/videos/<name>/plan.json`. Paths inside it are relative to the plan.

```json
{
 "title": "Breath tips",
 "size": "vertical",
 "style": "breath-sand",
 "duration": 24.5,
 "fps": 30,
 "talkingHead": {"video": "../../footage/take-3.mp4", "place": "blend", "from": 0},
 "background": {"scene": "lake", "mode": "ascii", "strength": 0.6},
 "scenes": [
  {"start": 0, "template": "stat-card", "text": {">5<": ">10<", "data-to=\"5\"": "data-to=\"10\"", ">days<": ">minutes<", "Ten minutes a day. The free breath challenge starts Monday.": "A day is all it takes to start."}},
  {"start": 5, "template": "open-title", "text": {"Breathe out longer <span class=\"hl\">than you breathe in</span>": "Why <span class=\"hl\">just relax</span> fails"}},
  {"start": 9, "html": "<div class=\"c c-mine\">...any markup of your own...</div>"}
 ],
 "captions": [
  {"start": 0.2, "end": 2.8, "text": "Ten minutes a day is all it takes"}
 ]
}
```

| Field | Means |
|---|---|
| `size` | `wide` (1920x1080) or `vertical` (1080x1920) |
| `style` | A style id (`node bin/templates.mjs --styles`) |
| `duration` | Seconds. The last scene runs to here |
| `talkingHead` | Optional. `video` is their clip, `place` a 9:16 placement (`node bin/templates.mjs --places`; in 16:9 the window always sits on the right), `from` the second in the clip where the video starts |
| `background` | Optional, on by default with the Mountain lake scene. `null` turns it off. `scene` is a scene id from `assets/living/README.md` or a picture id from `assets/living/pictures/`; `mode` is `ascii`, `halftone` or `pixels` |
| `scenes` | In order of `start` (seconds). Each runs until the next starts. `template` is an id; `text` swaps the template's example text (left) for theirs (right); `html` replaces the markup entirely |
| `captions` | Optional lines with `start`, `end` and `text`, shown between the content and the talking head |

To see a template's exact words before swapping them, run `node bin/templates.mjs <id>`. Each key in `text` must appear in the markup; every copy of it is swapped. The build stops and names the key when it is missing. A counter keeps its number in two places: the `data-to="10000"` attribute it counts to and the `>10,000<` it shows.

## 3. Build and look

```
node video/build.mjs studio/videos/breath-tips/plan.json
cd studio/videos/breath-tips
npx --yes hyperframes@0.9.79 snapshot . --at 2.5,7,11.5
```

The build prints a snapshot command with one time per scene; add the moments you care about. Snapshots land in `.hyperframes/artifacts/snapshots/`, with a `contact-sheet.jpg` of all of them. Look at every frame: text that runs long, a scene that starts before the words it shows, a placement that covers the face.

`npx hyperframes@0.9.79 preview` opens the composition in a browser with a scrubber.

## 4. Render

```
npx --yes hyperframes@0.9.79 render --output renders/picture.mp4
```

The picture has no sound. With a talking head, add its sound (the build prints this line with the right paths):

```
ffmpeg -i renders/picture.mp4 -ss 0 -i assets/take-3.mp4 -map 0:v -map 1:a -c:v copy -c:a aac -shortest breath-tips.mp4
```

ffmpeg is free at [ffmpeg.org](https://ffmpeg.org). A voice-over recorded separately works the same way: give its file in place of the clip.

## How the page runs inside HyperFrames

Three things differ from the page, and the build handles them:

1. **Timing.** HyperFrames 0.9 seeks each CSS animation from the start of the clip it sits in. Each scene is one clip, so a template's own delays (`--t`) work as written inside it.
2. **Counters** follow the seek time; the page counts with the clock instead.
3. **The living background** draws from the seek time, so every frame of the render is the same on every run.

A scene's content fades out over its last 0.45 seconds, the template's own exit. The last scene holds to the end.
