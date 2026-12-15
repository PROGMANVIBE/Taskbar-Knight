# Taskbar Knight

**Taskbar Knight** is a 100px-tall transparent Windows desktop idle RPG overlay and Godot 4.3+ project builder. Your knight marches along the bottom of your screen above the taskbar, automatically fighting waves of enemies, unleashing elemental mana specials, looting treasure chests, forging gear, and ascending for permanent meta-progression—all while you work or browse.

This repository includes both the playable React/TypeScript web simulation and a built-in Godot 4.3+ exporter that packages a standalone Windows desktop overlay project ready to run or build into `TaskbarKnight.exe`.

---

## Core Features

### Idle Combat & Biomes
- **Desktop Overlay Scale:** Runs in a compact 100px-tall strip along the bottom edge of the screen, expanding to 200px during gigantic boss encounters.
- **20 Biomes & 82 Enemies:** Battle across 20 distinct environments featuring regular mobs, ranged attackers, mini-bosses, and multi-strike gigantic bosses.
- **4 Core Attributes:** Scale your knight through **STR** (damage), **VIT** (health & defense), **DEX** (speed & critical chance), and **MNA** (mana pool, regen, and special waves).
- **Multi-Tier Over-Crit System:** Critical chance scales beyond 100%, rolling compound 2x, 3x, 5x+ critical strikes with escalating visual feedback.
- **Elemental Mana Specials:** Automatically casts piercing sword-element waves when mana fills.

### Gear, Chests & Forging
- **40 Equipment Pieces:** Collect **30 Swords** and **10 Armor Plates** exclusively from treasure chests with stage-weighted drop pools.
- **+50 Duplicate Forging:** Sacrifice spare gear duplicates to forge any sword or armor piece from `+0` up to `+50`, with rebalanced tier overlap so heavily forged gear remains competitive as you push into higher tiers.

### Progression & Prestige
- **168-Node Constellation Skill Web:** Spend Astral Shards across a persistent multi-wing skill constellation featuring Ultimate Wing Gates and an Apex skill.
- **Power-Scaled Ascension & 26 Relics:** Ascend to reset your run for permanent meta-currency, power-scaled starting stages, and 26 upgradeable Ascension Relics supporting `1x`, `5x`, `10x`, and `100x` bulk purchases.
- **Large Numbers & Offline Progress:** Custom `BigNum` math prevents 64-bit float overflow, paired with O(1) offline progression calculation, automatic local saving, and Base64 save string export/import.

---

## Project Structure

```text
src/
├── App.tsx                 # Main application shell, navigation, hotkeys, and simulation loop
├── components/
│   ├── TaskbarOverlayCanvas.tsx  # Live 100px/200px pixel-art combat canvas
│   ├── StageSummaryPanel.tsx     # Stage stats, run history, and progression telemetry
│   ├── SkillTreePanel.tsx        # Interactive 168-node constellation skill web
│   ├── ArmoryPanel.tsx           # Equipment inventory, +50 forging, relics, and save manager
│   └── GodotExporterPanel.tsx    # Source file viewer and Godot ZIP exporter
├── game/
│   ├── idleEngine.ts             # Decoupled core simulation engine, combat, and save v6 migration
│   ├── gameData.ts               # Data definitions for biomes, enemies, gear, skills, and relics
│   ├── bigNumber.ts              # Custom BigNum arithmetic and formatting
│   ├── pixelSpriteEngine.ts      # Procedural pixel sprite rendering
│   ├── giganticBossRenderer.ts   # Multi-part gigantic boss renderer
│   └── soundFx.ts                # Procedural Web Audio sound effects
└── godot/
    ├── godotProjectFiles.ts      # Godot 4.3+ project generator & ZIP bundler
    └── godotPopupWindowGd.ts     # Godot overlay popup window script generator
```

---

## Getting Started

### Prerequisites
- Node.js (v18 or newer recommended)

### Local Development
```bash
npm install
npm run dev
```

The app runs locally at `http://localhost:3000`.

### Scripts
- `npm run dev` — Start the Vite development server on port 3000
- `npm run build` — Build the production bundle to `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run TypeScript type-checking (`tsc --noEmit`)
