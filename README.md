<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-night.png">
    <img src="assets/banner.png" alt="Motion Library. Build your own bank of motion graphic templates. Brought to you by Gatori.ai" width="100%">
  </picture>
</p>

Motion Library helps you build your own bank of motion graphic templates for your videos, in your own style: title cards, numbers, lists, comparisons, quotes, phone and screen moments, footage layouts, whatever your videos need. Every template plays in wide 16:9 for YouTube and vertical 9:16 for Reels, TikTok and Shorts.

It ships the workshop, and your AI agent builds the templates with you. After a short interview it builds your first twelve in your colours and fonts. You mark each one Keep or Cut and write what to change, and it builds the next round from what you said. Round by round, you end up with a bank of 100 that look like you, and a first video made from them.

<p align="center"><img src="assets/preview.png" alt="The Motion Library page after round 1 for a sample breathwork coach: three sand, teal and sage styles in the sidebar and templates titled Breathe out longer than you breathe in and 02 The physiological sigh" width="100%"></p>
<p align="center"><sub>Round 1 for a made-up sample person, Maya Okafor, a breathwork coach. Yours starts from your own answers and your own site.</sub></p>

| If you are | Start with |
|---|---|
| A person who wants your own motion library | [Quick start](#quick-start) |
| An AI agent asked to help someone build one | [AGENTS.md](AGENTS.md) |
| An AI agent asked to change this project | [AGENTS.md, "Working on the code"](AGENTS.md#working-on-the-code) |

## Quick start

You need Node 20 or later (free at [nodejs.org](https://nodejs.org)) and Chrome, Edge, Brave or Chromium. Nothing else gets installed to use the page.

**Give your assistant the link.** Open Claude Code, Codex, Cursor or any AI assistant that can run commands, and say:

> Set up github.com/Gatori-ai/motion-library for me and start.

Your assistant puts the folder on your computer, checks for Node and a browser, and opens the page. Nothing to download or unzip.

It asks five questions (what videos you make, what you talk about, the moments that keep coming up, whether you film yourself, and where your brand lives), builds your style from your site, and puts your first twelve templates on the page.

**Open the page.** Ask your assistant to open it any time. It runs at http://localhost:4751.

## How the rounds work

1. **Interview and style.** Five questions, then three versions of your style taken from your site's code, so you can pick.
2. **Round 1: twelve templates**, one for each kind of moment in your videos, with example words about your own subject.
3. **Your feedback, on the page.** Keep or Cut under each template, a note on anything to change, the style and talking-head placement you like, then **Copy picks** and paste it to your agent.
4. **More rounds.** Each round makes your changes, drops what you cut, and adds twelve to twenty new templates shaped by what you kept. You stop at 100, or sooner.
5. **A video.** Give it a script or your talking-head video, and it builds the scenes from your bank and renders an MP4 with [HyperFrames](https://hyperframes.heygen.com).

## What is on the page

- **Two sizes** with one switch. In 9:16, text stays inside the area the phone's buttons and caption leave clear, and the **Safe zones** switch shows that area.
- **Your styles**, each one block of CSS variables that restyles every template.
- **Talking-head placements** for 9:16: seven ways to put you in the frame with the content, from a soft blend at the bottom to a small circle.
- **Living backgrounds** behind any template: slow scenes drawn in code (a mountain lake, a night sky, rain, aurora), pictures you add, or any picture you choose, screened as ASCII, halftone or pixels in your colours.
- **Keep, Cut and notes** under every template, and **Copy picks**, which writes your feedback out for your agent.

## Commands

| Command | Does |
|---|---|
| `node bin/status.mjs` | Where you are in the rounds, and the next step |
| `node bin/serve.mjs --open` | Serves the page at http://localhost:4751 and opens it |
| `node bin/templates.mjs` | Lists your templates; `node bin/templates.mjs <id>` prints one |
| `node bin/check.mjs` | Checks every template in every style and size for text off the frame, in the phone's safe zones, or overlapping |
| `node video/build.mjs studio/videos/<name>/plan.json` | Builds a video from a plan, ready to render |

## Your files

Everything that is yours goes in `studio/`: your styles, your templates, your feedback, your footage and your videos. Git ignores that folder, so you can pull a new version of the Motion Library without losing anything. Your footage never leaves your computer.

## Docs

- [Add a style](docs/ADD-A-STYLE.md): every variable and where to find its value on your site
- [Add a template](docs/ADD-A-TEMPLATE.md): the building blocks and the checks
- [Make a video](docs/MAKE-A-VIDEO.md): the plan, the build, snapshots and the render
- [Living backgrounds](assets/living/README.md): the scenes, the screens, and adding your own pictures
- [How the page works](docs/HOW-IT-WORKS.md): for changing the Motion Library itself

## License

MIT. See [LICENSE](LICENSE).

---

Brought to you by [Gatori.ai](https://gatori.ai).
