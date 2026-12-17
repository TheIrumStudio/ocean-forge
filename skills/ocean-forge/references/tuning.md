# Fit and tune a hull

Use the options after `npm run build --`. Fit options apply only with `--model`.

| Flag | Default | Meaning |
| --- | --- | --- |
| `--model` | Haemu 07 | Local GLB path relative to the working directory |
| `--bow` | +x | Direction of bow in exported Y-up coordinates. Use +x, -x, +z or -z |
| `--length` | 52 | Length in meters, 24 to 60. Rescales all dimensions uniformly |
| `--draft` | .16 | Submerged fraction of total model height from 0 to .8 |
| `--weather` | day | Initial preset, day, dusk or storm |
| `--waves` | 1 | Displacement multiplier from .25 to 1.5 |
| `--wake` | 1 | Hull waves, froth and spray gain from 0 to 1.5 |
| `--motion` | 1 | Heave, pitch and roll gain from 0 to 1.5 |

## Fit in calm water

- Use an upright static GLB 2.0 with one embedded buffer, opaque base-color materials and triangle meshes. Omit textures, extensions, compressed geometry, skins, morphs, animations, external references and scene props. The shader ignores custom vertex colors. Apply negative scales in the modeling tool before export.
- Set `--waves=.25 --motion=0 --wake=0` and drag to a side view. The ship moves along world +X. If its bow points into the stern wake after restoring spray, reverse the axis sign. Excessive beam often means the wrong axis. Maximum fitted width is 28 m and height is 30 m.
- The bounds include masts, antennas and propellers. For a 20 m overall height and a keel 3 m below the waterline, use `--draft=.15`. Increase the fraction to sink the hull. If a detached object shifts the center, remove it from the export.
- Restore waves and motion before spray. Ten samples of the large wave band drive the ship. The tapered bow is an approximation. For a catamaran or a blunt bow, reduce wake or adapt `bow` in `src/sea.js`. A zero wake leaves natural whitecaps and travel enabled.

## Edit the scene

Paths are relative to the site copy. `src/fit.js` bakes mesh transforms. `src/ship.js` handles lighting and reflections. `src/app.js` owns camera presets, weather and motion. If you change the FFT tile sizes in `src/app.js`, match the UV scales in `src/sea.js` and test cases in `tools/verify.mjs`.

Rebuild after changes. Space pauses, H hides controls, R resets the view and P shows display update frequency and internal resolution. Storm includes flashes unless reduced motion is enabled.
