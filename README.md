# AETHER // Orbital Pulse

A luminous, zero-dependency neon physics arcade game built with HTML5 Canvas2D and procedural Web Audio — playable instantly in any modern browser on **phones, tablets, and desktops**.

**Live Demo:** https://raushansahani.github.io/aether-orbital-pulse/

## Features

- **Photon Dash & Bullet Time** — Hold to slow time, aim a trajectory vector, and release to shatter through waves of crystalline hunters.
- **Power-Ups** — Collect **SHD** (absorbs 1 hit with a shatter burst), **OVR** (5.5s golden Overdrive with unlimited dashes & `2x` score), and **NVA** (massive radial shockwave blast).
- **Singularity Chain Reactions** — Dash into golden Singularity wells to detonate entire swarms with shockwave rings, hitstop, warp streaks, and screen shake.
- **The Monolith Boss** — Every 5th wave introduces a rotating multi-core geometric boss.
- **Off-Screen Danger Indicators** — Subtle edge arrows warn of incoming enemies on both phones and desktops.
- **Share Score** — Challenge friends directly from the Game Over screen via native Share Sheet or one-tap copy.
- **Two Modes**:
  - **ARCADE** — Escalating waves with a live wave progress bar, rotating laser pylons, combos up to `x16`, persistent high scores.
  - **ZEN FLOW** — Relaxing endless sandbox where every shatter plays a harmonic F# minor pentatonic chord.
- **Mobile-First Design** — Safe-area aware layout, dynamic floating thumb-stick, dedicated `DASH` button, double-tap dash, haptic feedback (`navigator.vibrate`), and installable PWA manifest.
- **Procedural Web Audio** — Zero audio asset downloads; all sound effects, pentatonic chimes, and ambient drones are synthesized live.
- **Zero Build Step** — Pure HTML/CSS/JS ready for GitHub Pages out of the box.

## Controls

| Action | Desktop | Phone / Tablet |
| --- | --- | --- |
| Pilot Core | Mouse or `WASD` / Arrow Keys | Drag anywhere on screen |
| Slow Time & Aim | Hold Left-Click / `Space` / `Shift` | Hold the `DASH` button |
| Photon Dash | Release Click / `Space` | Release `DASH` or double-tap |
| Pause / Mute | `P` or `Esc` / `M` | Top-right HUD buttons |

## Run Locally

Just open `index.html` in any browser, or serve the folder with any static server:

```bash
npx serve .
```

## Deploy to GitHub Pages

This project includes `.github/workflows/pages.yml` configured to automatically deploy straight to GitHub Pages whenever pushed to the `main` branch.
