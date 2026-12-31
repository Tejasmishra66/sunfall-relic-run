# Sunfall: Relic Run

A browser-based, Three.js endless runner set on a jungle temple causeway at
sunset. Switch lanes, jump barriers, slide under beams, dodge walls, and collect
relics. The game includes a rigged runner, reusable track and object pools,
keyboard and touch controls, saved best score, and a low-graphics option.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`, then serve `dist/` with any
static web server.

## Controls

- **Left / Right** or **A / D**: change lanes
- **Up / W / Space**: jump
- **Down / S**: slide
- **P / Escape**: pause or resume
- **Touch**: swipe or use the on-screen controls

The rifle is currently a visual prop; enemy and firing gameplay are not yet
implemented.

## Optional environment assets

The player GLB is included at `public/assets/models/player.glb`. Optional
environment models and the stone texture are listed with source and license
details in [CREDITS.md](./CREDITS.md). The game uses procedural placeholders
and logs an error if one of those files is missing.
