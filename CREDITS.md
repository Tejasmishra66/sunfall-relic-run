# Credits

All optional 3D and texture downloads below are free and licensed CC0. Put the
files at the exact paths shown; the game logs a console error and keeps its
procedural placeholder if an asset is missing or cannot be loaded.

| In-game asset | Credit and license | Required local file |
| --- | --- | --- |
| Adventurer character and embedded run/shoot clips | Quaternius, [Poly Pizza](https://poly.pizza/m/ZwF0K7WBmu), CC0 1.0 | `public/assets/models/player.glb` |
| Palm tree | Quaternius, [Poly Pizza](https://poly.pizza/m/P0tgwyXBgr), CC0 1.0 | `public/assets/models/tree.glb` |
| Temple ruins | Quaternius, [Poly Pizza](https://poly.pizza/m/YrK9bureMV), CC0 1.0 | `public/assets/models/ruins.glb` |
| Rocks | Quaternius, [Poly Pizza](https://poly.pizza/m/Gl3pcrdnpW), CC0 1.0 | `public/assets/models/rocks.glb` |
| Stone path color texture | Poly Haven, [Stone Pathway](https://polyhaven.com/a/stone_pathway), CC0 | `public/assets/textures/stone_pathway_diff_1k.jpg` |

The animated Adventurer GLB is bundled at `public/assets/models/player.glb`.
Its embedded run clip plays while running; jump and slide use the game's
movement pose unless matching clips are supplied. Choose the GLB (binary glTF)
download for each optional Poly Pizza environment model, then rename it to the
filename in the table. On Poly Haven, download the 1K JPG color/diffuse map and
rename it as shown.

The interface typefaces are also open-license:

- DM Sans — SIL Open Font License 1.1. https://fonts.google.com/specimen/DM+Sans
- Playfair Display — SIL Open Font License 1.1. https://fonts.google.com/specimen/Playfair+Display

The fallback adventurer and rifle prop are original Three.js geometry created
in this project; they use no external model or texture.
