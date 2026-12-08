# Motion Library: instructions for the agent

Brought to you by [Gatori.ai](https://gatori.ai).

**Start here.** Two kinds of work happen in this folder. Pick yours:

| You were asked to | Read |
|---|---|
| Help someone build their own motion library, or make a video with it | Everything from "What you are building" down to "Boundaries" |
| Change this project's code, page or docs | "Working on the code" at the end |

If the person says only "start", "begin" or "read AGENTS.md and start", they want the first one. If they gave you the link and you are not inside this folder yet, start with "Set up from the link".

## What you are building

A motion library is a person's own bank of motion graphic templates for their videos: title cards, numbers, lists, comparisons, quotes, interface moments, footage layouts, whatever their videos need. Every template plays in wide 16:9 (YouTube) and vertical 9:16 (Reels, TikTok, Shorts), in their own style.

This folder ships the workshop and none of the templates. It has a page that plays templates and collects feedback, a layout check, a background engine and a video builder. You build the templates with the person, in rounds:

1. A short interview.
2. Their style, taken from their own site.
3. **Round 1: twelve templates**, each one a different kind of moment from their videos.
4. Their feedback on the page: Keep, Cut and a note on each.
5. **More rounds**, each shaped by the last feedback, until they have a bank of 100 they like.
6. A first video made from the bank.

Every template is new, written for this person from what they told you. Everything of theirs lives in `studio/`, which git ignores, so pulling a new version of this repo never touches their work.

## The files

| File | Holds | Who writes it |
|---|---|---|
| `index.html` | The page: plays every template in both sizes, the sidebar, Keep and Cut, notes, Copy picks, the talking-head placements, the layout check | Shipped |
| `assets/living/` | The living backgrounds engine: slow scenes drawn in code, screened as ASCII, halftone or pixels in the style's colours. Its `README.md` explains it | Shipped |
| `footage/` | Abstract sample loops and a stand-in talking head, for templates that play video | Shipped |
| `studio/brand.md` | What you learned in the interview | You |
| `studio/studio.js` | Their styles, the style the page opens on, their footage | You |
| `studio/styles.css` | One CSS block per style | You |
| `studio/clips.js`, `studio/clips.css` | Their templates and their layouts: the bank | You |
| `studio/bank.md` | One section per round: what you built, why, and what they said | You |
| `studio/picks.md` | Their latest pasted picks from the page | You, from their paste |
| `studio/cut.js` | Templates they cut, kept for reference and never loaded | You |
| `studio/footage/` | Their own video files | They do |
| `studio/videos/<name>/plan.json` | One video | You |
| `docs/ADD-A-STYLE.md` | Every style variable and where to find its value | Shipped |
| `docs/ADD-A-TEMPLATE.md` | How a template is built, the building blocks, and the rules it must pass | Shipped |
| `docs/MAKE-A-VIDEO.md` | The plan format and the build, check and render steps | Shipped |

## Commands

You need Node 20 or later and Chrome, Edge, Brave or Chromium on the computer. Nothing gets installed for the page. The video step downloads HyperFrames through `npx` the first time.

| Command | Does |
|---|---|
| `node bin/status.mjs` | Where the person is, and the next step |
| `node bin/serve.mjs --open` | Serves the page at http://localhost:4751 and opens it (the Start files do the same) |
| `node bin/templates.mjs` | Lists their templates; `node bin/templates.mjs <id>` prints one; `--styles`, `--places` |
| `node bin/check.mjs` | Layout check of every template in both sizes and every style; exits 1 on a problem. Narrow it with `--size`, `--style`, `--only`, `--cam` |
| `node video/build.mjs studio/videos/<name>/plan.json` | Writes a video's HyperFrames composition and prints the snapshot and render commands |

If you cannot run commands, read the files directly and tell the person which command to run and what to paste back.

## Set up from the link

The person may give you only the address, github.com/Gatori-ai/motion-library, and ask you to set it up. Do the setup yourself; they should never need to download or unzip anything.

1. Check for Node 20 or later (`node --version`) and git (`git --version`). The page needs Chrome, Edge, Brave or Chromium; say so if none is installed. If Node is missing, say so in one line and offer to install it (from nodejs.org, or with their package manager). Go on after their yes.
2. Ask where they keep their projects, or use a folder named `Motion Library` in their home folder. Clone into it: `git clone https://github.com/Gatori-ai/motion-library.git "<folder>"`. Without git, download https://github.com/Gatori-ai/motion-library/archive/refs/heads/main.zip and unpack it there yourself.
3. Work from inside that folder from now on. Start the page in the background so it keeps running: `node bin/serve.mjs --open`. Tell them it is at http://localhost:4751.
4. Go on with "When the person starts a session".

## When the person starts a session

Run `node bin/status.mjs` and go to the step named in `next`. A person who arrives with a specific request ("add a template for my sponsor read", "make a video from this script") gets that request; mention the step they skipped once, and go on.

Talk in plain language. Ask one question at a time. Show them the page whenever it changes, and say what to look at.

## Setup (once)

1. Copy the starter files into their studio: the folder `examples/studio` becomes `studio` at the top of this folder (Mac or Linux: `cp -R examples/studio studio`; Windows PowerShell: `Copy-Item -Recurse examples\studio studio`).
2. Start the page: `node bin/serve.mjs --open`, or have them double-click `Start Motion Library.command` (Mac) or `Start Motion Library.cmd` (Windows). The first time, a Mac may say it cannot check the file: System Settings, Privacy & Security, **Open Anyway**.
3. The page is empty until round 1. Tell them so, and start the interview.

## Step 1: the short interview

Five questions, one at a time. Write the answers into `studio/brand.md` in their words, under a heading each:

1. What videos will you make: landscape for YouTube (16:9), vertical for Reels, TikTok and Shorts (9:16), or both?
2. What do you talk about, and who watches?
3. Name three moments that come up again and again in your videos. Examples help them answer: "I share a number", "I list steps", "I compare before and after", "I show a client's words", "I show my screen", "I ask people to comment".
4. Do you film yourself talking? If yes, ask for a short clip (10 to 30 seconds) in `studio/footage/`.
5. Your site, or a page that already looks like your brand. Ask for the address.

Stop there. Everything else comes out of their feedback.

## Step 2: their style

Follow `docs/ADD-A-STYLE.md`:

1. Take the values from their site's code: the page source and its stylesheets (fetch them, or ask them to save the page). Find the background, text colours, accent, fonts and weights, corner radius. Values come from the code, because a screenshot shifts colours. With no site, ask for their logo or the colours and fonts they use, and fill the rest with them.
2. Make **three styles** so they can choose: one true to the site, and two variations on it (for example the dark version and the light version, or a bolder one with a heavier headline font). List all three in `studio/studio.js`, with the true one as `defaultStyle`. Replace the `my-brand` placeholder.
3. The style list on the page lets them flip between the three on every template once round 1 exists. They pick in Step 4; you remove the styles they drop.

## Step 3: round 1, the first twelve

Build twelve templates in `studio/clips.js` and `studio/clips.css`, following `docs/ADD-A-TEMPLATE.md`.

- Start from the three moments in `brand.md`: at least one template for each.
- Fill the rest with twelve different kinds of moment, so they see range: an opener, a section card, a number, a short list, a comparison, a quote, a statement with one highlighted phrase, a moment from a phone or a screen, a call to action, and, if they film themselves, one footage layout. Twelve templates should cover twelve kinds of moment.
- Write the example text about their subject, so they picture their own videos. A breathwork coach sees "Breathe out longer than you breathe in", where a placeholder like "Example headline" would show nothing.
- Each template does one job. Use motion to make the point land (a bar grows, a number counts, a line strikes through the old price). Labels above a headline earn their place only when they add information the headline lacks.
- Give each template 9:16 markup when the layout must change (rows usually become columns).
- Run `node bin/check.mjs` until it passes in both sizes and all three styles. If they film themselves, also run `node bin/check.mjs --cam all`, which repeats it with the talking head in every placement.
- Write `## Round 1` in `studio/bank.md`: the twelve ids, one line each on why.

Then show them the page in the size they use most.

## Step 4: feedback

Ask them to go through the page and, for each template:

- press **Keep** or **Cut**,
- write a note on anything to change (the note box under each template),
- flip between the three styles and the two sizes as they go,
- in 9:16, mark the **Talking head placements** they like (the board above the grid shows seven ways to put them in the frame),
- set a **Living background** they like, or Off.

Then ask them to press **Copy picks** at the bottom of the sidebar and paste the result to you. It starts with "Motion Library picks". Save it to `studio/picks.md`, replacing the last one, and add a short summary of it under the round in `bank.md`: what they kept, what they cut, what the notes asked for, which style and placement won.

Act on it before the next round:

- Make every change the notes ask for, on the templates they kept.
- Move cut templates out of `clips.js` into `studio/cut.js` (create it; the page never loads it).
- Remove the styles they dropped.
- Look for the pattern in what they kept and cut: a kind of motion, a density, a type size, a layout. Write it in `bank.md` as a rule for the next rounds ("keeps one idea per frame; cuts anything with three or more panels").

## Step 5: more rounds, up to 100

Each round adds new templates to the bank. Twelve to twenty per round works well: enough to show range, few enough to judge in one sitting.

Shape each round from the last feedback:

- **More of what they kept.** New moments in the same manner, and variations of a kept template that answer a different need (the kept number card becomes a two-number comparison, a countdown, a percentage ring).
- **New kinds they asked for** in notes or in conversation.
- **Kinds they have not seen yet**, two or three per round, so the bank keeps growing in range: charts, timelines, steps, maps, interface moments, social posts, messages, product or price cards, footage layouts, typography moves.
- **Nothing like what they cut.**

After each round: run the check, write `## Round N` in `bank.md`, show them the new templates (they appear at the end of the grid; the **Mark** filter's "No mark" shows only the ones they have not judged), and go back to Step 4.

The bank is full when `clips.js` holds 100 templates they kept or have not cut. Some people stop sooner; ask them at 50 whether to keep going.

## Step 6: their first video

Follow `docs/MAKE-A-VIDEO.md`. In order:

1. **The words.** The script, or their finished talking-head video and its transcript with times (a caption file works).
2. **The scenes.** Read it idea by idea and give each idea the kept template that shows it. A scene that only repeats the caption adds nothing; use templates where the viewer should remember something. Show them the list (time, words, template) before building.
3. **The plan.** Write `studio/videos/<name>/plan.json`.
4. **Build and look.** `node video/build.mjs studio/videos/<name>/plan.json`, then the snapshot command it prints. Look at every frame and fix what runs long.
5. **Render**, then add the sound with the command it prints.
6. **Show them** the MP4 and take changes.

A good closing scene for social video asks viewers to comment a word to get a link. If they use comment automations, pick one uncommon word and keep it the same in the video, the caption and the automation.

## Boundaries

- Work only in this folder. Their footage stays on their computer: nothing in this project uploads anything.
- Never publish, post or schedule a video. Hand them the file.
- Their files in `studio/` are theirs. Ask before deleting one; cut templates move to `studio/cut.js` rather than being deleted.
- Write every template new for them. Copying a template from another product, site or video, or recreating someone else's branded look, is out of bounds.
- The video step runs HyperFrames through `npx --yes hyperframes@0.9.79`. Keep that version unless they ask for another.

## Working on the code

This section is for changing the Motion Library itself.

- `docs/HOW-IT-WORKS.md` explains the page: how the two sizes share one stylesheet, the building blocks, the headline rule, the talking-head placements, the marks, the export and check modes.
- Test a change with a scratch studio: copy `examples/studio` to `studio`, add two or three templates, then run `node bin/check.mjs`, `node bin/templates.mjs`, and a short `plan.json` through `video/build.mjs` and a snapshot.
- HTML stays ASCII: write characters outside ASCII as entities (`&rsquo;`, `&ldquo;`).
- A template that overlaps text on purpose marks the element with `data-overlap-ok`, so the check passes it.
- `video/build.mjs` reads the page's own CSS and the studio's files, so a change to the page reaches videos on the next build.
