# Ocean Forge

[Work with AI](#work-with-ai) · [Skills and plugins](https://github.com/TheIrumStudio/creative-plugins) · [Gallery and prompts](https://theirumstudio.github.io/creative-plugins/) · [MCP Registry](https://registry.modelcontextprotocol.io/?q=irum-creative-mcp)

[**Open the live demo ↗**](https://theirumstudio.github.io/ocean-forge/) · [**Download the offline demo**](https://github.com/TheIrumStudio/ocean-forge/raw/refs/heads/main/docs/Ocean-Forge.html) · [ZIP](https://github.com/TheIrumStudio/ocean-forge/archive/refs/heads/main.zip)

Put a ship to sea in one offline HTML file. Drag around **Haemu 07**, watch spray lift from the bow, and switch from afternoon light to a squall. Bring a static GLB to try your own hull.

[한국어](README.ko.md) · [Codex skill](skills/ocean-forge/SKILL.md) · [Noncommercial license](LICENSE) · [Paid commercial use](COMMERCIAL.md)

<a href="https://theirumstudio.github.io/ocean-forge/"><img src="docs/preview.gif" alt="Haemu 07 at sea as the light changes from midday to dusk to a squall" width="100%"></a>

## Launch

With Node.js 22 and npm, run these commands from this repository.

```sh
npm ci
npm test
```

Open `dist/index.html` in a WebGL 2 browser. The file contains the mesh, shaders, runtime and notices. No server or API key is needed to view it. The controls are labeled in Korean.

| Input | Action |
| --- | --- |
| Drag, scroll or pinch | Orbit, zoom |
| 1 / 2 / 3 | Day / dusk / storm |
| C / R / O | Cycle five cameras / reset / auto-orbit |
| Space / H / F / P | Pause / hide controls / fullscreen / stats |

Reduced motion starts paused and suppresses lightning flashes. Storm mode otherwise includes flashes.

## Sail a different model

```sh
npm run build -- --model ./boat.glb --bow=+z --length=44 --draft=.17 --waves=.8 --wake=.6 --motion=.75 --weather=dusk
```

Open `custom/index.html`. The build embeds **your entire GLB**, including any metadata. Keep private exports local. Without `--model`, the build always uses Haemu and writes to `dist/index.html`. Each build replaces the corresponding HTML.

Use an upright Y-up GLB 2.0 with solid opaque materials and triangle meshes. Remove textures, animations, rigging, morphs, extensions, compression and external resources. Mesh transforms are baked and base material colors are shaded procedurally. The custom shader ignores vertex colors. See [fit and wave controls](skills/ocean-forge/references/tuning.md) for ranges and troubleshooting.


## Under the surface

Two seeded 128 × 128 inverse FFTs simulate wave bands over 184 m and 23 m tiles. Ten samples of the larger band drive heave, pitch and roll. The wake follows an approximate hull outline, scaled to the model. This is a visual effect with no hydrodynamic prediction or navigation support.

`npm test` rebuilds the example and checks the GLB, custom fit, wave energy, periodicity, half-float values, offline embedding and notices. Check rendering separately on your target hardware.

## Work with AI

Choose **one** setup for your assistant. Run commands in a terminal, reopen your agent, then paste a task below. The examples use local tools and need no paid model API in the scripts.

**Local tools**  Node.js 22, npm, WebGL 2. Visual approximation only.

### Install a plugin or skill

**Claude Code**

```sh
claude plugin marketplace add TheIrumStudio/creative-plugins
claude plugin install ocean-forge@theirumstudio
```

**Codex CLI**

```sh
codex plugin marketplace add TheIrumStudio/creative-plugins
codex plugin add ocean-forge@theirumstudio
```

Register the [studio marketplace](https://github.com/TheIrumStudio/creative-plugins) once per client. For the following clients, run the matching block only.

```sh
# Google Antigravity
agy plugin install https://github.com/TheIrumStudio/ocean-forge

# Gemini CLI
gemini extensions install https://github.com/TheIrumStudio/ocean-forge --ref=v1.1.0

# GitHub Copilot CLI
copilot plugin marketplace add TheIrumStudio/creative-plugins
copilot plugin install ocean-forge@theirumstudio

# Cursor / Agent Skills
npx skills add TheIrumStudio/ocean-forge --skill ocean-forge -a cursor
```

To choose a different agent or skill, run `npx skills add TheIrumStudio/ocean-forge`. Alternatively, copy a complete skill folder from [skills/](skills/) to the project’s `.agents/skills/` or `.claude/skills/` directory. Keep its license and assets.

### Give the agent a task

In Claude Code, use the slash command for the installed plugin. For Codex, use the dollar-prefixed skill name. In Gemini, Antigravity, Copilot or Cursor, ask for the skill by name and paste the task.

**[ocean-forge](skills/ocean-forge/SKILL.md)** · Claude Code `/ocean-forge:ocean-forge` · Codex `$ocean-forge`

> Build a dusk sailing scene with the included Haemu 07. Set waves to 0.8 and wake to 0.6. Test the waterline and return an offline HTML file.

**With your own input**

> Inspect ferry.glb before embedding. The bow points toward -Z and the ship is 42 m long. Check the draft from the side. Keep the HTML private.

For a chat assistant without local execution, attach the relevant SKILL.md or share its link and ask for a plan, file changes and commands. Ask it to label untested steps. A link alone cannot run your local tools.

[Browse all five skills and the optional read-only MCP guide](https://github.com/TheIrumStudio/creative-plugins). [Free for noncommercial use](LICENSE). [Paid written agreement required before commercial use](COMMERCIAL.md).

## Credits and use

Haemu 07 and Ocean Forge © 2026 The Irum Studio Co., Ltd. Free for [noncommercial use](LICENSE) under the stated conditions. Commercial work requires a [paid written license in advance](COMMERCIAL.md). Keep attribution, terms and a description of your changes when redistributing. [Three.js uses the MIT license](skills/ocean-forge/assets/site/THREE-LICENSE.txt).

Commercial license inquiries and optional use registration: [theirumstudio.com/license](https://theirumstudio.com/license/en/)
