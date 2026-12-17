---
name: ocean-forge
description: Build and tune standalone Three.js and WebGL 2 ocean previews with FFT waves, ship motion, wake and spray. Use for fitting a static boat GLB to a waterline, storm or dusk sailing scenes, 해양 시뮬레이션 시안, 선박 항적 and 실시간 바다.
---

# Ocean Forge

1. For a new preview, copy [assets/site](assets/site/) into a fresh work directory, preserving its model, licenses and lockfile. For this repository's own development, use the repository root instead. Work in the copy when the skill is installed.
2. Run `npm ci` with Node.js 22 and `npm test` for the baseline. Open `dist/index.html` in a WebGL 2 browser. For different lighting, try `npm run build -- --weather=dusk`. The next test resets the default build.
3. For a supplied vessel, check its axes, hull proportions and materials. Follow [tuning](references/tuning.md). Build with `npm run build -- --model ./boat.glb --bow=+x --length=48 --draft=.16`. The result goes to `custom/index.html`. Preserve prior exports if needed. A rejected input can leave a previous export in place.
4. Check the waterline from the side and the bow spray from above. Use C to cycle cameras and 1, 2, 3 to compare weather. Aft turbulence should follow the stern. On a narrow viewport, check the hull and controls independently. Note any untested browser or device. Report the command, output and any model conversions.

The generated file contains the entire source GLB. Keep private exports local. Preserve [license terms](LICENSE) and third-party notices in distributions. Commercial use requires a separate paid written agreement. This scene approximates ship motion for visual use.
