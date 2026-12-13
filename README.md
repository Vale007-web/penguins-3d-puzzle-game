**Language:** [Italiano](README.it.md) | English

# Penguins!

A 2.5D reskin of 3d-puzzle-game-core built with **Three.js** and **Vite**, where players send animated penguins along a water current to hit color-matched targets on a 26x26 grid in a puzzle game inspired by Pixel Flow.

Set on a summer beach, the project prioritizes procedural generation, lightweight performance, and a 100% offline architecture. Players select animated penguins from the dock as they travel along a water current and shoot color-matched targets on a 26x26 grid, balancing limited ammo and five waiting slots.

The project reworks and extends mechanics shared with [3d-puzzle-game-core](https://github.com/vale007-web/3d-puzzle-game-core). For reused mechanics, architecture, and development history, see that project; this README documents the Penguins! reskin and its visual and gameplay additions.

<br>

## Previews

<table>
  <tr>
    <td><img src="screenshot/PlayMenu.png" width="220" alt="Preview 1" /></td>
    <td><img src="screenshot/Start.png" width="220" alt="Preview 2" /></td>
    <td><img src="screenshot/Playing.png" width="220" alt="Preview 3" /></td>
    <td><img src="screenshot/Bench.png" width="220" alt="Preview 4" /></td>
  </tr>
  <tr>
    <td><img src="screenshot/PauseMenu.png" width="220" alt="Preview 5" /></td>
    <td><img src="screenshot/PauseMenuSoundOff.png" width="220" alt="Preview 6" /></td>
    <td><img src="screenshot/Victory.png" width="220" alt="Preview 7" /></td>
    <td><img src="screenshot/GameOver.png" width="220" alt="Preview 8" /></td>
  </tr>
</table>

> **Playable Demo:** Try the live build in your browser → **[Play Penguins!](https://vale007-web.github.io/penguins-3d-puzzle-game/)**

<br>

## Contents

- [Previews](#previews)
- [Tech Stack & Tools](#tech-stack-tools)
- [Quick Start (Local Setup)](#quick-start-local-setup)
- [Rules & Win/Loss Conditions](#rules-winloss-conditions)
- [Key Features & Visual Style](#key-features-visual-style)
- [Development Methodology & AI Collaboration](#development-methodology-ai-collaboration)
- [Custom Assets & Procedural Generation](#custom-assets-procedural-generation)
- [Project Structure](#project-structure)
- [Legal Notice & Usage Rights](#legal-notice-usage-rights)

<br>

## Tech Stack & Tools

* **Engine / Graphics:** Native Three.js (WebGL)
* **Bundler & Build Tool:** Vite (ES Modules)
* **Language:** JavaScript (ES6+)
* **Architecture:** Modular game logic split across `main.js`, `scene.js`, `grid.js`, `stands.js`, `boxes.js`, `ui.js`, `audio.js`, `effects.js`, and `config.js`
* **3D Modeling:** Blender (custom low-poly modeling, UV mapping, and texturing exported to `.glb`)
* **Rendering:** GLTF/GLB for custom 3D models
* **Audio:** Web Audio API with synthesized sound effects (`penguin_click.wav`, `cube_break.wav`)
* **UI & Layout:** Responsive HTML5 / CSS3 overlays with modern flexbox and custom styling
* **Asset Pipeline:** Custom GLTF/GLB models and programmatic audio generation

<br>

## Quick Start (Local Setup)

To run the project locally, make sure **Node.js (LTS)** is installed, then run:

1. Install the dependencies:

   ```sh
   npm install
   ```

2. Start the development server:

   ```sh
   npm run dev
   ```

Open the Vite server URL shown in the terminal (for example, `http://localhost:5173/penguins-3d-puzzle-game/`) and click **"Tap to Play"** to start. For local development, use Vite; a static server such as Live Server does not replace npm module resolution.

<br><br>

## Rules & Win/Loss Conditions

### Victory State

* **Level Cleared:** Triggered immediately when all colored targets on the central 26x26 grid have been matched and cleared.

### Game Over Conditions

1. **Waiting Bench Full:** Triggered when a penguin completes its route while all 5 waiting slots are occupied.
2. **Out of Boxes:** Triggered when no usable boxes or projectiles remain before the grid is cleared.
3. **Color Deadlock:** Triggered when no remaining usable box has a color matching an exposed, reachable target on the grid.

<br><br>

## Key Features & Visual Style

* **Procedural Environment:** A curved sandy beach, a dynamic ocean plane with an inverted vertical color gradient (brighter and shallower near the beach, deeper blue toward the top), and a procedural sand platform for the penguins.
* **Dynamic Water Effects:** A custom water-current track with smooth alpha-gradient fades at both ends, plus bouncing, elongated splash particles aligned with the flow along its edges.
* **Interactive Gameplay:** Penguin projectile mechanics (snowballs fired accurately from beak level) target grid cubes and destroy them on impact with a particle burst and powdery mist.
* **Polished UI/UX Suite:**

  * **Start Screen ("Tap to Play"):** A polished startup overlay that complies with browser audio autoplay policies.
  * **Top UI Bar:** A responsive layout with an "Ocean Cleanup" header, dynamic progress bar, destroyed-cube counter, and pause button. Fluid CSS rules adapt it to ultra-tall mobile screens, such as foldable outer displays.
  * **Interactive Pause Menu:** Includes resume and restart buttons, an audio toggle with dynamic red/green states, and a sound-effects volume slider linked to the mute state.
  * **Themed Modals:** Rounded, card-style victory and defeat popups with vivid colored borders and bouncy action buttons.
* **Custom 3D Assets & Vegetation:** Includes a custom-modeled and textured tropical palm tree (`src/assets/models/palm.glb`) in the lower-left, framed by procedural low-poly gray stones in the lower-right.
* **Summer Lighting & Atmosphere:** Drifting golden summer-light particles (`THREE.Points`).

<br>

## Development Methodology & AI Collaboration

The project was developed using a highly optimized **Dual-AI collaboration** workflow combining **Gemini** and **GitHub Copilot**:

1. **Gemini (Strategy and Constraints):** Used as a collaborator for architecture and prompt engineering. Raw change requests were submitted to Gemini, which transformed them into precise, highly structured technical prompts with strict constraints and performance guardrails.
2. **GitHub Copilot (Implementation):** The optimized prompts generated by Gemini were then entered directly into Copilot in VS Code, which had the full project context and carried out precise code insertions and file changes. This maximized token efficiency and minimized iteration cycles.
3. **Manual Code Refinement and Tuning:** The author maintained hands-on oversight throughout the process, making direct edits, debugging, correcting logic, adjusting parameters, and polishing the result to ensure precision and visual quality.

<br>

## Custom Assets & Procedural Generation

* **3D Modeling (Blender):** The penguins, tropical palm tree, pier, snowball, and surfboards (`src/assets/models/...`) were personally modeled, UV-mapped, and textured in Blender by the author to create a unique, stylized low-poly aesthetic.
* **Audio Generation (Python):** Sound effects were programmatically synthesized and exported as `.wav` files using custom Python scripts, enabling lightweight, immediate offline playback through the Web Audio API.

<br>

## Project Structure

```
├── index.html          # HTML entry point and UI overlay container
├── package.json        # Dependencies and scripts
├── package-lock.json   # Locked npm dependency versions
├── vite.config.js      # Vite build configuration
├── public/
│   └── favicon.svg     # Site icon
└── src/
    ├── audio.js        # Sound effects
    ├── assets/
    │   ├── models/     # Custom 3D models in GLB format
    │   ├── sfx/        # Sound effects
    │   └── textures/   # Project textures
    ├── boxes.js        # Player boxes and color matching
    ├── config.js       # General configuration
    ├── effects.js      # Visual effects
    ├── grid.js         # Target grid and clearing logic
    ├── main.js         # Entry point and game loop synchronization
    ├── scene.js        # Three.js scene, camera, lighting, and render loop
    ├── stands.js       # Conveyor track, supports, and movement along curves
    ├── style.css       # General UI style
    └── ui.js           # Score, win/loss modal animations, and dynamic subtitles
```

<br>

## Legal Notice & Usage Rights

**© 2026 Valerio Galfano. All rights reserved.**

This project — including the source code, software architecture, 3D models, audio files, and textures contained in this repository — was created by the author, except for third-party libraries subject to their respective licenses. Gameplay is inspired by Pixel Flow, and the visual style of the author-made 3D penguin models is inspired by Fish of Fortune; all trademarks, names, and rights to the original intellectual properties belong to their respective owners. The project builds upon the modular architecture of 3d-puzzle-game-core.

- **Purpose:** This project was developed as a personal portfolio piece to showcase technical art, 3D web development, and interactive game logic to potential clients, recruiters, and evaluators.
- **Restrictions:** Unauthorized use, copying, redistribution, modification, public display, or commercial exploitation of any part of this repository's source code, architecture, 3D models, audio files, or textures is strictly prohibited without the author's prior express written authorization.
