# Ocean Forge

[**Download the offline demo**](https://github.com/TheIrumStudio/ocean-forge/raw/refs/heads/main/docs/Ocean-Forge.html) · [ZIP](https://github.com/TheIrumStudio/ocean-forge/archive/refs/heads/main.zip)

Put a ship to sea in one offline HTML file. Drag around **Haemu 07**, watch spray lift from the bow, and switch from afternoon light to a squall. Bring a static GLB to try your own hull.

[한국어](README.ko.md) · [Codex skill](skills/ocean-forge/SKILL.md) · [Noncommercial license](LICENSE) · [Paid commercial use](COMMERCIAL.md)

![Haemu 07 at sea](docs/preview.jpg)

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

## Work with Codex

Copy [skills/ocean-forge](skills/ocean-forge/) into your project's `.agents/skills/` folder. Example request

> $ocean-forge Fit my ferry.glb to a 42 m hull, with the bow along -Z. Make a dusk preview with low spray and check the waterline from the side.

## Under the surface

Two seeded 128 × 128 inverse FFTs simulate wave bands over 184 m and 23 m tiles. Ten samples of the larger band drive heave, pitch and roll. The wake follows an approximate hull outline, scaled to the model. This is a visual effect with no hydrodynamic prediction or navigation support.

`npm test` rebuilds the example and checks the GLB, custom fit, wave energy, periodicity, half-float values, offline embedding and notices. Check rendering separately on your target hardware.

## Credits and use

Haemu 07 and Ocean Forge © 2026 The Irum Studio Co., Ltd. Free for [noncommercial use](LICENSE) under the stated conditions. Commercial work requires a [paid written license in advance](COMMERCIAL.md). Keep attribution, terms and a description of your changes when redistributing. [Three.js uses the MIT license](skills/ocean-forge/assets/site/THREE-LICENSE.txt).
