/**
 * Taskbar Knight 2.0 — 100px Procedural Pixel Art & Animation Engine
 * Zero external assets: renders multi-layer 20-biome parallax scenery,
 * detailed knight sprites across 10 Armor Plates (+0..+50 forge gleam),
 * 30 Swords + animated shader/particle auras, piercing Mana Special Waves,
 * 82 escalating enemies, projectiles, and loot chests.
 */

import {
  ARMOR_TIERS,
  ArmorTier,
  BiomeDef,
  EnemyDef,
  SWORD_TIERS,
  SwordTier,
} from './gameData';

export type HeroAnimState = 'idle' | 'walk' | 'attack' | 'open_chest' | 'death';

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

// ============================================================================
// 100PX ENVIRONMENT: PARALLAX SILHOUETTES + 16PX GROUND STRIP + BIOME PROPS
// ============================================================================

export function drawBiomeGroundAndProps(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  biome: BiomeDef,
  scrollOffset: number,
  stageSeed: number,
  time: number
) {
  const groundH = 16;
  const groundTop = height - groundH;

  // Subtle biome mist hug along lower 26px (upper transparent sky stays clean & click-through)
  const grad = ctx.createLinearGradient(0, groundTop - 26, 0, groundTop);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, biome.ambientGlow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, groundTop - 26, width, 26);

  // Far parallax biome silhouettes (hills, pyramids, peaks, gears, astral rings)
  const farSpacing = 120;
  const farOffset = scrollOffset * 0.22;
  const farCount = Math.ceil(width / farSpacing) + 2;
  const farBase = Math.floor(farOffset / farSpacing);
  const farFrac = farOffset % farSpacing;

  for (let i = -1; i < farCount; i++) {
    const slot = farBase + i;
    const h = Math.abs(Math.sin((slot + stageSeed * 19) * 37.719) * 9182.3) % 1;
    const sx = Math.floor(i * farSpacing - farFrac);
    const sh = 18 + Math.floor(h * 18);

    ctx.fillStyle = biome.silhouetteColor;
    if (biome.id === 'sunscorched_desert' || biome.id === 'gilded_temple') {
      // Stepped pixel pyramids / sun ziggurats
      for (let step = 0; step < 5; step++) {
        const sw = 44 - step * 8;
        ctx.fillRect(sx + step * 4, groundTop - (step + 1) * 5, sw, 5);
      }
      if (biome.id === 'gilded_temple') {
        ctx.fillRect(sx + 18, groundTop - 30, 8, 5);
      }
    } else if (biome.id === 'clockwork_citadel' || biome.id === 'chrono_foundry') {
      // Rotating distant silhouette cogs & spires
      ctx.fillRect(sx + 16, groundTop - sh - 12, 12, sh + 12);
      ctx.fillRect(sx + 12, groundTop - sh - 8, 20, 6);
      ctx.save();
      ctx.translate(sx + 22, groundTop - sh - 12);
      ctx.rotate(time * (slot % 2 === 0 ? 0.55 : -0.55));
      ctx.fillRect(-10, -2, 20, 4);
      ctx.fillRect(-2, -10, 4, 20);
      ctx.restore();
    } else if (
      biome.id === 'frozen_tundra' ||
      biome.id === 'volcanic_caverns' ||
      biome.id === 'crystal_caverns'
    ) {
      // Jagged peaks / crystalline spires
      for (let step = 0; step < 6; step++) {
        const pw = 52 - step * 8;
        ctx.fillRect(sx + step * 4, groundTop - (step + 1) * 6, pw, 6);
      }
    } else if (
      biome.id === 'astral_plane' ||
      biome.id === 'void_sanctum' ||
      biome.id === 'starforge_core'
    ) {
      // Floating monoliths / forge pylons
      const bob = Math.round(Math.sin(time * 1.6 + slot) * 3);
      ctx.fillRect(sx + 20, groundTop - sh - 14 + bob, 10, sh);
      ctx.fillRect(sx + 23, groundTop - sh - 18 + bob, 4, 4);
    } else if (biome.id === 'fungal_marsh') {
      // Giant distant mushroom silhouettes
      ctx.fillRect(sx + 24, groundTop - sh + 6, 8, sh - 6);
      ctx.fillRect(sx + 10, groundTop - sh, 36, 8);
      ctx.fillRect(sx + 16, groundTop - sh - 6, 24, 6);
    } else if (biome.id === 'stormspire_sky') {
      // Floating sky islands with tapered undersides
      const bob = Math.round(Math.sin(time * 1.3 + slot) * 2.5);
      ctx.fillRect(sx + 8, groundTop - sh - 10 + bob, 46, 8);
      ctx.fillRect(sx + 14, groundTop - sh - 2 + bob, 34, 5);
      ctx.fillRect(sx + 22, groundTop - sh + 3 + bob, 18, 4);
    } else if (biome.id === 'bloodmoon_keep') {
      // Gothic castle towers & battlements
      ctx.fillRect(sx + 12, groundTop - sh - 14, 14, sh + 14);
      ctx.fillRect(sx + 34, groundTop - sh - 8, 12, sh + 8);
      ctx.fillRect(sx + 24, groundTop - sh + 4, 12, sh - 4);
      ctx.fillRect(sx + 14, groundTop - sh - 20, 10, 6);
      ctx.fillRect(sx + 17, groundTop - sh - 25, 4, 5);
    } else if (biome.id === 'jade_highlands') {
      // Tiered pagoda roofs & misty bamboo ridges
      ctx.fillRect(sx + 16, groundTop - sh, 28, sh);
      ctx.fillRect(sx + 10, groundTop - sh - 4, 40, 4);
      ctx.fillRect(sx + 18, groundTop - sh - 12, 24, 8);
      ctx.fillRect(sx + 14, groundTop - sh - 15, 32, 3);
      ctx.fillRect(sx + 25, groundTop - sh - 21, 10, 6);
    } else if (biome.id === 'eclipse_throne') {
      // Colossal silhouetted eclipse rings & throne spires
      ctx.fillRect(sx + 18, groundTop - sh - 10, 10, sh + 10);
      ctx.fillRect(sx + 40, groundTop - sh - 4, 8, sh + 4);
      ctx.save();
      ctx.strokeStyle = biome.silhouetteColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx + 32, groundTop - sh - 18, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      // Layered rolling pixel ridges
      ctx.fillRect(sx, groundTop - sh, 64, sh);
      ctx.fillRect(sx + 10, groundTop - sh - 6, 44, 6);
      ctx.fillRect(sx + 20, groundTop - sh - 10, 24, 4);
    }
  }

  // Midground procedural props (trees, coral, ruins, torches, gears, rocks, bushes)
  const spacing = 64;
  const count = Math.ceil(width / spacing) + 2;
  const baseIdx = Math.floor(scrollOffset / spacing);
  const frac = scrollOffset % spacing;

  for (let i = -1; i < count; i++) {
    const worldSlot = baseIdx + i;
    const hash = Math.abs(Math.sin((worldSlot + stageSeed * 31) * 12.9898) * 43758.5453) % 1;
    const propX = Math.floor(i * spacing - frac + (hash * 24 - 12));
    if (propX < -40 || propX > width + 40) continue;

    if (hash < 0.38) {
      drawBiomeLandmark(ctx, propX, groundTop, biome, hash, time);
    } else if (hash < 0.68) {
      drawPixelBush(ctx, propX, groundTop, biome, hash);
    } else if (hash < 0.9) {
      drawPixelRock(ctx, propX, groundTop, biome, hash);
    }
  }

  // 16px Layered Textured Ground Strip along the bottom edge
  px(ctx, 0, groundTop, width, 3, biome.topColor);
  px(ctx, 0, groundTop + 3, width, 5, biome.midColor);
  px(ctx, 0, groundTop + 8, width, 8, biome.deepColor);

  // Surface details: tufts, cobbles, lava cracks, snow crystals, astral dust
  const tileW = 14;
  const tileCount = Math.ceil(width / tileW) + 2;
  const tileStart = Math.floor(scrollOffset / tileW);
  const tileFrac = scrollOffset % tileW;

  for (let i = 0; i < tileCount; i++) {
    const t = tileStart + i;
    const h = Math.abs(Math.sin((t + stageSeed * 17) * 78.233) * 12345.67) % 1;
    const gx = Math.floor(i * tileW - tileFrac);
    if (h > 0.4) {
      px(ctx, gx + 2, groundTop - 2, 2, 2, biome.accentColor);
      px(ctx, gx + 5, groundTop - 1, 4, 2, biome.topColor);
    }
    if (h > 0.55) {
      px(ctx, gx + 3, groundTop + 9, 5, 3, biome.midColor);
      px(ctx, gx + 9, groundTop + 11, 3, 2, biome.rockColor);
    }
    if (biome.id === 'volcanic_caverns' && h > 0.72) {
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 4 + t);
      px(ctx, gx + 2, groundTop + 10, 6, 2, '#FF7043');
      ctx.globalAlpha = 1;
    } else if (biome.id === 'frozen_tundra' && h > 0.65) {
      const snowY = groundTop - 10 - Math.floor((time * 18 + t * 13) % 36);
      px(ctx, gx + 4, snowY, 2, 2, 'rgba(240, 249, 255, 0.75)');
    } else if (
      (biome.id === 'astral_plane' ||
        biome.id === 'void_sanctum' ||
        biome.id === 'crystal_caverns' ||
        biome.id === 'chrono_foundry') &&
      h > 0.68
    ) {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 3 + t);
      px(ctx, gx + 2, groundTop - 8 - Math.floor(h * 18), 2, 2, biome.accentColor);
      ctx.globalAlpha = 1;
    } else if ((biome.id === 'coral_abyss' || biome.id === 'plague_bog') && h > 0.74) {
      const bubbleY = groundTop - 6 - Math.floor((time * 14 + t * 11) % 34);
      px(
        ctx,
        gx + 3,
        bubbleY,
        2,
        2,
        biome.id === 'plague_bog' ? 'rgba(163, 230, 53, 0.78)' : 'rgba(94, 234, 212, 0.7)'
      );
    } else if (biome.id === 'fungal_marsh' && h > 0.66) {
      const sporeY = groundTop - 6 - Math.floor((time * 10 + t * 17) % 30);
      ctx.globalAlpha = 0.6 + 0.35 * Math.sin(time * 3.5 + t);
      px(ctx, gx + 3, sporeY, 2, 2, '#5EEAD4');
      ctx.globalAlpha = 1;
    } else if (biome.id === 'stormspire_sky' && h > 0.76) {
      if (Math.sin(time * 16 + t * 5) > 0.78) {
        px(ctx, gx + 4, groundTop - 28, 2, 14, '#E0F2FE');
        px(ctx, gx + 6, groundTop - 16, 2, 10, '#38BDF8');
      }
    } else if ((biome.id === 'gilded_temple' || biome.id === 'starforge_core') && h > 0.7) {
      const sparkY = groundTop - 5 - Math.floor((time * 22 + t * 9) % 34);
      ctx.globalAlpha = 0.55 + 0.4 * Math.sin(time * 5 + t);
      px(ctx, gx + 4, sparkY, 2, 2, biome.accentColor);
      ctx.globalAlpha = 1;
    } else if ((biome.id === 'bloodmoon_keep' || biome.id === 'eclipse_throne') && h > 0.7) {
      const moteY = groundTop - 8 - Math.floor((time * 14 + t * 15) % 34);
      ctx.globalAlpha = 0.5 + 0.45 * Math.sin(time * 4 + t);
      px(
        ctx,
        gx + 3,
        moteY,
        2,
        2,
        biome.id === 'bloodmoon_keep' ? '#FB7185' : t % 2 === 0 ? '#FBBF24' : '#F472B6'
      );
      ctx.globalAlpha = 1;
    } else if (biome.id === 'jade_highlands' && h > 0.72) {
      const leafX = gx + Math.round(Math.sin(time * 2.5 + t) * 4);
      const leafY = groundTop - 32 + Math.floor((time * 12 + t * 11) % 28);
      px(ctx, leafX, leafY, 3, 2, '#6EE7B7');
    }
  }
}

function drawBiomeLandmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  biome: BiomeDef,
  seed: number,
  time: number
) {
  const h = 28 + Math.floor(seed * 18);
  if (biome.id === 'sunscorched_desert') {
    // Sandstone pillar / palm
    px(ctx, x + 5, groundY - h + 6, 6, h - 6, biome.rockColor);
    px(ctx, x + 4, groundY - h + 4, 8, 3, biome.rockHighlight);
    px(ctx, x + 6, groundY - h + 10, 4, 2, biome.accentColor);
    return;
  }
  if (biome.id === 'coral_abyss') {
    // Glowing branching coral fan
    px(ctx, x + 5, groundY - h + 10, 4, h - 10, biome.treeLeaf);
    px(ctx, x + 1, groundY - h + 12, 4, 8, biome.treeLeaf);
    px(ctx, x + 9, groundY - h + 8, 4, 10, biome.treeLeaf);
    px(ctx, x + 2, groundY - h + 10, 3, 2, biome.accentColor);
    px(ctx, x + 9, groundY - h + 6, 3, 2, biome.accentColor);
    return;
  }
  if (biome.id === 'clockwork_citadel') {
    // Brass lamp-pillar with glowing cyan/amber core
    px(ctx, x + 5, groundY - h + 6, 4, h - 6, biome.treeTrunk);
    px(ctx, x + 3, groundY - h + 4, 8, 5, biome.topColor);
    const pulse = Math.sin(time * 4 + seed * 8) > 0 ? '#FEF08A' : biome.accentColor;
    px(ctx, x + 5, groundY - h + 5, 4, 3, pulse);
    return;
  }
  if (biome.id === 'astral_plane' || biome.id === 'void_sanctum') {
    const bob = Math.round(Math.sin(time * 2.5 + seed * 10) * 2.5);
    px(ctx, x + 4, groundY - h + bob, 6, h - 6, biome.treeTrunk);
    px(ctx, x + 6, groundY - h - 4 + bob, 2, 4, biome.accentColor);
    px(ctx, x + 6, groundY - h + 6 + bob, 2, 8, biome.accentColor);
    return;
  }
  if (biome.id === 'volcanic_caverns') {
    px(ctx, x + 3, groundY - h + 6, 8, h - 6, biome.treeTrunk);
    px(ctx, x + 5, groundY - h + 2, 4, 6, biome.rockColor);
    px(ctx, x + 6, groundY - h - 1, 2, 4, biome.accentColor);
    return;
  }
  if (biome.id === 'fungal_marsh') {
    // Bioluminescent giant toadstool
    px(ctx, x + 6, groundY - h + 10, 4, h - 10, biome.treeTrunk);
    px(ctx, x, groundY - h + 6, 16, 6, biome.treeLeaf);
    px(ctx, x + 3, groundY - h + 2, 10, 4, biome.treeLeaf);
    px(ctx, x + 3, groundY - h + 7, 3, 2, biome.accentColor);
    px(ctx, x + 10, groundY - h + 6, 3, 2, biome.accentColor);
    return;
  }
  if (biome.id === 'crystal_caverns') {
    // Faceted glowing crystal cluster
    px(ctx, x + 5, groundY - h + 4, 5, h - 4, biome.treeLeaf);
    px(ctx, x + 7, groundY - h, 2, 6, biome.accentColor);
    px(ctx, x + 1, groundY - h + 14, 4, h - 14, biome.rockColor);
    px(ctx, x + 10, groundY - h + 12, 4, h - 12, biome.rockHighlight);
    return;
  }
  if (biome.id === 'stormspire_sky') {
    // Lightning rod spire with crackling arc
    px(ctx, x + 6, groundY - h + 4, 4, h - 4, biome.rockColor);
    px(ctx, x + 4, groundY - h + 10, 8, 3, biome.rockHighlight);
    px(ctx, x + 7, groundY - h - 2, 2, 6, biome.accentColor);
    if (Math.sin(time * 9 + seed * 12) > 0.2) {
      px(ctx, x + 3, groundY - h + 1, 10, 2, '#E0F2FE');
    }
    return;
  }
  if (biome.id === 'plague_bog') {
    // Gnarled dead swamp tree with dripping toxic moss
    px(ctx, x + 6, groundY - h + 6, 4, h - 6, biome.treeTrunk);
    px(ctx, x + 1, groundY - h + 8, 6, 3, biome.treeTrunk);
    px(ctx, x + 9, groundY - h + 12, 6, 3, biome.treeTrunk);
    px(ctx, x + 2, groundY - h + 11, 2, 6, biome.accentColor);
    px(ctx, x + 12, groundY - h + 15, 2, 5, biome.accentColor);
    return;
  }
  if (biome.id === 'gilded_temple') {
    // Solar obelisk with glowing sun disc
    px(ctx, x + 4, groundY - h + 6, 8, h - 6, biome.rockColor);
    px(ctx, x + 3, groundY - h + 4, 10, 3, biome.topColor);
    px(ctx, x + 5, groundY - h - 3, 6, 6, biome.accentColor);
    px(ctx, x + 7, groundY - h - 1, 2, 2, '#FFFFFF');
    return;
  }
  if (biome.id === 'bloodmoon_keep') {
    // Iron gothic candelabra / crimson brazier
    px(ctx, x + 6, groundY - h + 8, 4, h - 8, biome.treeTrunk);
    px(ctx, x + 2, groundY - h + 6, 12, 4, biome.rockColor);
    const flicker = Math.sin(time * 8 + seed * 9) > 0 ? 2 : 0;
    px(ctx, x + 4, groundY - h + 1 - flicker, 8, 5 + flicker, biome.accentColor);
    px(ctx, x + 6, groundY - h + 3, 4, 3, '#FEF08A');
    return;
  }
  if (biome.id === 'jade_highlands') {
    // Tall segmented bamboo stalks + crimson lantern
    px(ctx, x + 3, groundY - h, 3, h, biome.treeLeaf);
    px(ctx, x + 9, groundY - h + 6, 3, h - 6, biome.topColor);
    px(ctx, x + 3, groundY - Math.floor(h * 0.5), 3, 1, biome.accentColor);
    px(ctx, x + 9, groundY - Math.floor(h * 0.35), 3, 1, biome.accentColor);
    px(ctx, x + 12, groundY - h + 10, 4, 5, '#F43F5E');
    px(ctx, x + 13, groundY - h + 11, 2, 3, '#FEF08A');
    return;
  }
  if (biome.id === 'chrono_foundry') {
    // Floating hourglass pylon
    const bob = Math.round(Math.sin(time * 2.4 + seed * 9) * 2);
    px(ctx, x + 5, groundY - h + 8, 6, h - 8, biome.treeTrunk);
    px(ctx, x + 3, groundY - h + 2 + bob, 10, 2, biome.topColor);
    px(ctx, x + 5, groundY - h + 4 + bob, 6, 4, biome.accentColor);
    px(ctx, x + 3, groundY - h + 8 + bob, 10, 2, biome.topColor);
    return;
  }
  if (biome.id === 'starforge_core') {
    // Molten plasma anvil & rising star arc
    px(ctx, x + 3, groundY - h + 12, 10, h - 12, biome.rockColor);
    px(ctx, x + 1, groundY - h + 10, 14, 4, biome.rockHighlight);
    const pulse = Math.sin(time * 6 + seed * 8) > 0 ? '#FEF08A' : biome.accentColor;
    px(ctx, x + 5, groundY - h + 4, 6, 6, pulse);
    return;
  }
  if (biome.id === 'eclipse_throne') {
    // Sovereign eclipse ring pillar
    const bob = Math.round(Math.sin(time * 2.2 + seed * 7) * 2);
    px(ctx, x + 5, groundY - h + 10, 6, h - 10, biome.treeTrunk);
    px(ctx, x + 3, groundY - h + bob, 10, 10, '#09090B');
    px(ctx, x + 2, groundY - h - 1 + bob, 12, 2, biome.accentColor);
    px(ctx, x + 2, groundY - h + 9 + bob, 12, 2, biome.accentColor);
    return;
  }
  // Tall layered pixel tree (Grasslands, Dark Forest, Undead, Frozen Tundra)
  px(ctx, x + 6, groundY - 16, 4, 16, biome.treeTrunk);
  px(ctx, x, groundY - h + 10, 16, 10, biome.treeLeaf);
  px(ctx, x + 2, groundY - h + 4, 12, 7, biome.treeLeaf);
  px(ctx, x + 4, groundY - h, 8, 5, biome.accentColor);
}

function drawPixelBush(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  biome: BiomeDef,
  seed: number
) {
  const w = seed > 0.5 ? 14 : 10;
  px(ctx, x, groundY - 6, w, 6, biome.treeLeaf);
  px(ctx, x + 2, groundY - 9, w - 4, 3, biome.topColor);
  px(ctx, x + 3, groundY - 8, 3, 2, biome.accentColor);
}

function drawPixelRock(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  biome: BiomeDef,
  seed: number
) {
  const w = seed > 0.78 ? 14 : 9;
  px(ctx, x, groundY - 7, w, 7, biome.rockColor);
  px(ctx, x + 2, groundY - 10, w - 4, 3, biome.rockHighlight);
}

// ============================================================================
// 30-TIER SWORD PIXEL MODEL + PARTICLE/SHADER AURA RENDERER
// ============================================================================

export function drawPixelSword(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  sword: SwordTier,
  angleRad: number,
  time: number,
  scale = 1,
  showSmear = false,
  forgeLevel = 0
) {
  ctx.save();
  ctx.translate(Math.floor(originX), Math.floor(originY));
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  // Aura glow behind higher-tier or forged (+10..+50) swords
  if (sword.aura !== 'none' || forgeLevel >= 10) {
    const pulse = 0.55 + 0.35 * Math.sin(time * 7 + sword.tier);
    ctx.save();
    ctx.globalAlpha = pulse * (forgeLevel >= 50 ? 0.72 : forgeLevel >= 25 ? 0.55 : 0.42);
    const len =
      sword.shape === 'greatsword' ||
      sword.shape === 'godslayer' ||
      sword.shape === 'halberd' ||
      sword.shape === 'eclipse' ||
      sword.shape === 'eternity'
        ? 18
        : 12;
    px(
      ctx,
      2,
      -3,
      len,
      5,
      sword.aura === 'none' ? '#FDE047' : sword.auraColor
    );
    ctx.restore();
  }

  // Hilt & Pommel
  px(ctx, -3, -1, 3, 2, sword.hiltColor);
  px(ctx, -4, -1, 1, 2, sword.guardColor);

  // Crossguard
  if (
    sword.shape === 'seraphic' ||
    sword.shape === 'godslayer' ||
    sword.shape === 'eclipse' ||
    sword.shape === 'eternity'
  ) {
    px(ctx, 0, -4, 2, 8, sword.guardColor);
    px(ctx, -1, -3, 1, 6, sword.auraSecondary);
    if (sword.shape === 'eternity') {
      px(ctx, 1, -5, 2, 2, '#FFFFFF');
      px(ctx, 1, 3, 2, 2, '#FFFFFF');
    }
  } else if (sword.shape === 'katana') {
    px(ctx, 0, -2, 1, 4, sword.guardColor);
  } else {
    px(ctx, 0, -3, 2, 6, sword.guardColor);
  }

  // Blade geometry
  switch (sword.shape) {
    case 'short':
      px(ctx, 2, -1, 7, 2, sword.bladeColor);
      px(ctx, 2, -1, 6, 1, sword.edgeColor);
      px(ctx, 9, 0, 1, 1, sword.edgeColor);
      break;
    case 'curved':
      px(ctx, 2, -1, 6, 2, sword.bladeColor);
      px(ctx, 7, -2, 4, 2, sword.bladeColor);
      px(ctx, 2, -1, 5, 1, sword.edgeColor);
      px(ctx, 7, -2, 4, 1, sword.edgeColor);
      break;
    case 'katana':
      px(ctx, 1, -1, 10, 2, sword.bladeColor);
      px(ctx, 10, -2, 5, 2, sword.bladeColor);
      px(ctx, 1, -1, 9, 1, sword.edgeColor);
      px(ctx, 10, -2, 5, 1, sword.edgeColor);
      break;
    case 'halberd':
      px(ctx, 1, -1, 12, 2, sword.hiltColor);
      px(ctx, 10, -4, 5, 6, sword.bladeColor);
      px(ctx, 12, -4, 4, 2, sword.edgeColor);
      px(ctx, 15, -2, 3, 2, sword.edgeColor);
      break;
    case 'broad':
      px(ctx, 2, -2, 9, 3, sword.bladeColor);
      px(ctx, 2, -2, 8, 1, sword.edgeColor);
      px(ctx, 11, -1, 2, 1, sword.edgeColor);
      break;
    case 'greatsword':
      px(ctx, 2, -2, 12, 3, sword.bladeColor);
      px(ctx, 2, -2, 11, 1, sword.edgeColor);
      px(ctx, 14, -1, 2, 1, sword.edgeColor);
      break;
    case 'runic':
      px(ctx, 2, -2, 11, 3, sword.bladeColor);
      px(ctx, 2, -2, 10, 1, sword.edgeColor);
      px(ctx, 4, -1, 2, 1, sword.auraSecondary);
      px(ctx, 8, -1, 2, 1, sword.auraSecondary);
      px(ctx, 13, -1, 2, 1, sword.edgeColor);
      break;
    case 'cleaver':
      px(ctx, 2, -2, 10, 4, sword.bladeColor);
      px(ctx, 6, -3, 6, 1, sword.edgeColor);
      px(ctx, 12, -2, 2, 3, sword.edgeColor);
      break;
    case 'seraphic':
      px(ctx, 2, -2, 12, 3, sword.bladeColor);
      px(ctx, 2, -2, 12, 1, sword.edgeColor);
      px(ctx, 5, -3, 3, 1, sword.guardColor);
      px(ctx, 14, -1, 3, 1, '#FFFFFF');
      break;
    case 'godslayer':
      px(ctx, 2, -2, 14, 4, sword.bladeColor);
      px(ctx, 2, -2, 13, 1, sword.edgeColor);
      px(ctx, 5, -1, 3, 1, '#FFFFFF');
      px(ctx, 10, -1, 3, 1, sword.auraSecondary);
      px(ctx, 16, -1, 3, 2, '#FFFFFF');
      break;
    case 'eclipse':
      // Wide dark corona-forged greatsword with glowing golden eclipse ring in the core
      px(ctx, 2, -3, 15, 5, sword.bladeColor);
      px(ctx, 2, -3, 14, 1, sword.edgeColor);
      px(ctx, 2, 2, 14, 1, sword.auraColor);
      px(ctx, 5, -2, 4, 3, '#09090B');
      px(ctx, 6, -1, 2, 1, sword.auraSecondary);
      px(ctx, 11, -1, 4, 1, sword.edgeColor);
      px(ctx, 17, -2, 3, 3, sword.edgeColor);
      break;
    case 'eternity': {
      // Colossal twin-pronged luminous blade with floating prism tip
      const tipFloat = Math.round(Math.sin(time * 6) * 0.8);
      px(ctx, 2, -3, 13, 2, sword.bladeColor);
      px(ctx, 2, 1, 13, 2, sword.bladeColor);
      px(ctx, 2, -1, 11, 2, sword.auraSecondary);
      px(ctx, 2, -3, 12, 1, '#FFFFFF');
      px(ctx, 5, -1, 6, 2, '#FFFFFF');
      px(ctx, 16 + tipFloat, -2, 4, 4, '#FFFFFF');
      px(ctx, 17 + tipFloat, -1, 2, 2, sword.auraColor);
      break;
    }
  }

  // Animated aura particles along the blade
  if (sword.aura !== 'none' || forgeLevel >= 25) {
    const pCount =
      sword.aura === 'eternity'
        ? 9
        : sword.aura === 'astral_god' || forgeLevel >= 50
          ? 7
          : 4;
    for (let i = 0; i < pCount; i++) {
      const phase = (time * 3.5 + i * 1.7) % 1;
      const bx = 3 + ((i * 3.1 + Math.floor(time * 8)) % 14);
      if (sword.aura === 'fire' || sword.aura === 'astral_god' || sword.aura === 'eternity') {
        const by = -2 - phase * 6;
        ctx.globalAlpha = 1 - phase;
        px(ctx, bx, by, 1.5, 1.5, i % 2 === 0 ? sword.auraColor : sword.auraSecondary);
      }
      if (
        sword.aura === 'holy' ||
        sword.aura === 'astral_god' ||
        sword.aura === 'eternity' ||
        forgeLevel >= 25
      ) {
        const orbitAngle = time * (sword.aura === 'eternity' ? 5.2 : 4) + i * 1.3;
        const hx = 10 + Math.cos(orbitAngle) * (sword.aura === 'eternity' ? 7 : 5);
        const hy = Math.sin(orbitAngle) * (sword.aura === 'eternity' ? 4.5 : 3.5);
        ctx.globalAlpha = 0.9;
        px(
          ctx,
          hx,
          hy,
          1.5,
          1.5,
          sword.aura === 'eternity'
            ? i % 3 === 0
              ? '#FFFFFF'
              : i % 3 === 1
                ? '#FDE047'
                : '#38BDF8'
            : '#FEF08A'
        );
      }
      if (sword.aura === 'demonic' || sword.aura === 'void') {
        const wy = -1 + Math.sin(time * 6 + i * 2) * 4;
        ctx.globalAlpha = 0.8;
        px(ctx, bx, wy, 2, 1.5, i % 2 === 0 ? sword.auraColor : sword.auraSecondary);
      }
      if (sword.aura === 'lightning' || sword.aura === 'astral_god' || sword.aura === 'eternity') {
        if (Math.sin(time * 28 + i * 7) > 0.25) {
          ctx.globalAlpha = 0.95;
          px(ctx, bx, -3 + ((i * 3) % 5), 2, 1, '#FFFFFF');
          px(ctx, bx + 1, -2 + ((i * 2) % 4), 1, 2, sword.auraSecondary);
        }
      }
      if (sword.aura === 'frost' || sword.aura === 'rune' || sword.aura === 'venom') {
        const fy = -2 + Math.cos(time * 4 + i * 2) * 3;
        ctx.globalAlpha = 0.8;
        px(ctx, bx, fy, 1.5, 1.5, sword.auraColor);
      }
    }
    ctx.globalAlpha = 1;
  }

  // White/elemental slash smear arc during peak attack frames
  if (showSmear) {
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = sword.aura === 'none' ? '#FFFFFF' : sword.edgeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2, 0, 15, -1.25, 0.75);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

// ============================================================================
// DETAILED STOUT KNIGHT (SCALED FOR 100PX HEIGHT + 10 ARMOR PLATES + +10 AURA)
// ============================================================================

export function drawHeroKnight(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  armor: ArmorTier,
  sword: SwordTier,
  animState: HeroAnimState,
  animTime: number,
  time: number,
  shieldRatio = 0,
  hitFlash = false,
  scale = 1.65,
  armorForgeLevel = 0,
  swordForgeLevel = 0
) {
  ctx.save();
  ctx.translate(Math.floor(x), Math.floor(groundY));
  ctx.scale(scale, scale);

  let bobY = 0;
  let legOffsetL = 0;
  let legOffsetR = 0;
  let swordAngle = -0.55;
  let swordOx = 11;
  let swordOy = -9;
  let showSmear = false;
  let kneelOffset = 0;
  let collapseRot = 0;
  let alpha = 1;

  if (animState === 'idle') {
    const f = Math.floor(animTime * 5) % 4;
    bobY = f === 1 || f === 2 ? -1 : 0;
    swordAngle = -0.55 + (f === 2 ? 0.08 : 0);
  } else if (animState === 'walk') {
    const f = Math.floor(animTime * 9) % 6;
    bobY = f % 3 === 1 ? -1 : 0;
    const stride = [0, 2, 1, 0, -2, -1][f];
    legOffsetL = stride;
    legOffsetR = -stride;
    swordAngle = -0.45 + stride * 0.08;
  } else if (animState === 'attack') {
    const f = Math.floor(animTime * 12) % 5;
    const angles = [-1.9, -2.3, 0.35, 0.95, -0.3];
    swordAngle = angles[f];
    swordOx = f === 2 ? 13 : 11;
    swordOy = f === 1 ? -12 : -9;
    showSmear = f === 2 || f === 3;
    bobY = f === 2 ? 1 : 0;
  } else if (animState === 'open_chest') {
    const f = Math.floor(animTime * 6) % 4;
    kneelOffset = f >= 1 ? 3 : 1;
    swordAngle = -1.2;
    swordOx = 7;
    swordOy = -7 + kneelOffset;
  } else if (animState === 'death') {
    const f = Math.min(4, Math.floor(animTime * 5));
    collapseRot = -f * 0.35;
    kneelOffset = f * 2;
    alpha = Math.max(0.15, 1 - f * 0.2);
  }

  ctx.globalAlpha = alpha;

  // High-forged (+25..+50) Armor Halo Ring
  if (armorForgeLevel >= 25 && animState !== 'death') {
    ctx.save();
    const isMax = armorForgeLevel >= 50;
    ctx.globalAlpha = (isMax ? 0.42 : 0.24) + 0.16 * Math.sin(time * 5);
    ctx.strokeStyle = isMax ? '#FDE047' : armor.highlight;
    ctx.lineWidth = isMax ? 1.5 : 1;
    ctx.beginPath();
    ctx.arc(8, -11, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Recharging Energy Shield Halo
  if (shieldRatio > 0.01 && animState !== 'death') {
    ctx.save();
    ctx.strokeStyle = 'rgba(77, 240, 255, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(8, -10, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  if (collapseRot !== 0) {
    ctx.translate(6, -2);
    ctx.rotate(collapseRot);
    ctx.translate(-6, 2);
  }

  const p = hitFlash ? '#FFFFFF' : armor.primary;
  const s = hitFlash ? '#FEE2E2' : armor.secondary;
  const h = hitFlash ? '#FFFFFF' : armor.highlight;
  const cape = hitFlash ? '#FFFFFF' : armor.cape;

  // Multi-segment flowing cape
  const capeWave = Math.floor(Math.sin(time * 7) * 1.4);
  px(ctx, 0 + capeWave, -12 + bobY + kneelOffset, 4, 9 - Math.floor(kneelOffset / 2), cape);
  px(ctx, -2 + capeWave, -9 + bobY + kneelOffset, 3, 6 - Math.floor(kneelOffset / 2), cape);

  // Greaves & Sabatons
  px(ctx, 4 + legOffsetL, -5, 3, 5, s);
  px(ctx, 8 + legOffsetR, -5, 3, 5, p);
  px(ctx, 4 + legOffsetL, -1, 4, 1, '#0F172A');
  px(ctx, 8 + legOffsetR, -1, 4, 1, '#0F172A');

  // Detailed Breastplate / Cuirass
  px(ctx, 3, -12 + bobY + kneelOffset, 9, 8, p);
  px(ctx, 3, -12 + bobY + kneelOffset, 2, 8, s);
  px(ctx, 6, -11 + bobY + kneelOffset, 4, 3, h);
  // Chest Crest Emblem for higher tiers
  if (armor.tier >= 4) {
    px(ctx, 7, -10 + bobY + kneelOffset, 2, 2, armor.visor);
  }
  // Gilded Belt
  px(ctx, 3, -5 + bobY + kneelOffset, 9, 1, '#1E293B');
  px(ctx, 7, -5 + bobY + kneelOffset, 2, 1, '#D99B26');

  // Layered Pauldron
  px(ctx, 1, -13 + bobY + kneelOffset, 5, 4, h);
  px(ctx, 1, -11 + bobY + kneelOffset, 5, 2, s);
  if (armor.tier >= 6) {
    // Winged / Spiked Pauldron trim for Dragonscale/Clockwork/Void/Seraph
    px(ctx, 0, -14 + bobY + kneelOffset, 2, 2, armor.secondary);
  }

  // Helmet, Visor & Crest Plume
  px(ctx, 4, -19 + bobY + kneelOffset, 8, 7, p);
  px(ctx, 5, -19 + bobY + kneelOffset, 5, 2, h);
  px(ctx, 8, -16 + bobY + kneelOffset, 4, 2, armor.visor);
  if (armor.tier >= 4) {
    px(ctx, 9, -16 + bobY + kneelOffset, 2, 1, armor.visor);
  }
  // Flowing Crest Plume
  px(ctx, 5, -22 + bobY + kneelOffset, 5, 3, cape);
  px(ctx, 2 + capeWave, -21 + bobY + kneelOffset, 4, 2, cape);
  if (armor.tier === 9) {
    // Astral Seraph Crown Halo
    px(ctx, 4, -24 + bobY + kneelOffset, 8, 1, '#FDE047');
  }

  // Attached Sword at Hand Pivot
  drawPixelSword(
    ctx,
    swordOx,
    swordOy + bobY,
    sword,
    swordAngle,
    time,
    1,
    showSmear,
    swordForgeLevel
  );

  // Front Gauntlet over sword hilt
  px(ctx, swordOx - 1, swordOy - 1 + bobY, 3, 3, h);

  ctx.restore();
  ctx.restore();
}

// ============================================================================
// SINGLE-TARGET ARCANE SMITE VFX: BLADE TRAIL + SWORD-AURA THUNDERBOLT + BLAST
// ============================================================================

export function drawManaSmiteEffect(
  ctx: CanvasRenderingContext2D,
  heroX: number,
  targetX: number,
  impactY: number,
  groundY: number,
  primaryColor: string,
  secondaryColor: string,
  progress: number, // 0.0 (start) -> 1.0 (end)
  seed: number
) {
  const p = Math.max(0, Math.min(1, progress));
  ctx.save();

  // 1. KNIGHT BLADE TRAIL (Sweeping luminous slash arc right on the attack, p: 0.0 -> 0.58)
  if (p < 0.58) {
    const slashAlpha = Math.max(0, 1 - p / 0.58);
    const sx = Math.floor(heroX + 16);
    const sy = Math.floor(groundY - 19);
    ctx.save();
    ctx.translate(sx, sy);

    // Outer wide sword-aura slash arc
    ctx.globalAlpha = 0.52 * slashAlpha;
    px(ctx, -4, -18, 12, 4, primaryColor);
    px(ctx, 4, -14, 12, 5, primaryColor);
    px(ctx, 9, -9, 11, 16, primaryColor);
    px(ctx, 3, 7, 11, 5, primaryColor);
    px(ctx, -4, 11, 10, 4, primaryColor);

    // Mid-tone secondary crescent edge
    ctx.globalAlpha = 0.82 * slashAlpha;
    px(ctx, 2, -16, 8, 3, secondaryColor);
    px(ctx, 8, -12, 8, 5, secondaryColor);
    px(ctx, 12, -7, 7, 13, secondaryColor);
    px(ctx, 7, 6, 8, 4, secondaryColor);
    px(ctx, 1, 10, 7, 3, secondaryColor);

    // Crisp white-hot leading steel glint
    ctx.globalAlpha = 0.95 * slashAlpha;
    px(ctx, 11, -11, 4, 4, '#FFFFFF');
    px(ctx, 15, -7, 4, 12, '#FFFFFF');
    px(ctx, 10, 5, 4, 4, '#FFFFFF');

    ctx.restore();
  }

  // 2. RAINING THUNDERBOLT FROM SKY TO ENEMY (colored to equipped sword aura, p: 0.0 -> 0.68)
  if (p < 0.68) {
    const boltPhase = p / 0.68;
    // Fast strike-down over first 14%, then bright crackle & fade
    const strikeReach = Math.min(1, p / 0.11);
    const boltAlpha = boltPhase < 0.25 ? 1 : Math.max(0, 1 - (boltPhase - 0.25) / 0.75);
    const flicker = Math.sin(p * 75 + seed * 3) > -0.45 ? 1 : 0.62;

    const topY = 0;
    const endY = topY + (impactY - topY) * strikeReach;
    const segments = 9;
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const py = topY + (endY - topY) * t;
      const jitterScale = i === 0 ? 3 : i === segments ? 0 : 12;
      const hash = Math.sin(seed * 19.37 + i * 7.13 + Math.floor(p * 18) * 2.1);
      const pxPos = targetX + Math.round(hash * jitterScale);
      pts.push({ x: pxPos, y: py });
    }

    // Sky-entry storm flash at top of overlay
    ctx.globalAlpha = 0.55 * boltAlpha * flicker;
    px(ctx, Math.floor(targetX - 18), 0, 36, 5, primaryColor);
    ctx.globalAlpha = 0.75 * boltAlpha * flicker;
    px(ctx, Math.floor(targetX - 9), 0, 18, 3, secondaryColor);

    // Draw pixelated jagged bolt segments (outer glow -> aura body -> white core)
    const drawBoltPath = (width: number, color: string, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    };

    drawBoltPath(11, primaryColor, 0.32 * boltAlpha * flicker);
    drawBoltPath(6, primaryColor, 0.85 * boltAlpha * flicker);
    drawBoltPath(3.5, secondaryColor, 0.95 * boltAlpha * flicker);
    drawBoltPath(1.8, '#FFFFFF', 0.98 * boltAlpha * flicker);

    // Jagged lightning forks branching from mid-bolt
    if (strikeReach > 0.65) {
      for (let f = 0; f < 2; f++) {
        const originIdx = f === 0 ? 3 : 6;
        const origin = pts[originIdx];
        if (!origin) continue;
        const dir = f === 0 ? -1 : 1;
        const midX = origin.x + dir * (10 + (Math.abs(Math.sin(seed + f * 5)) * 7));
        const midY = origin.y + 10;
        const tipX = midX + dir * 8;
        const tipY = midY + 11;

        ctx.globalAlpha = 0.72 * boltAlpha * flicker;
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(midX, midY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.globalAlpha = 0.9 * boltAlpha * flicker;
        ctx.strokeStyle = secondaryColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(midX, midY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
      }
    }
  }

  // 3. ENEMY BLAST ANIMATION (Impact flash, expanding shockwave ring & flying pixel sparks)
  if (p >= 0.05) {
    const bp = Math.min(1, (p - 0.05) / 0.95);
    const blastAlpha = Math.max(0, 1 - bp);
    const ix = Math.floor(targetX);
    const iy = Math.floor(impactY);

    // Core impact flash burst (strongest right on touchdown)
    if (bp < 0.42) {
      const flashA = 1 - bp / 0.42;
      const coreR = Math.round(12 + bp * 26);
      ctx.globalAlpha = 0.55 * flashA;
      px(ctx, ix - coreR, iy - coreR, coreR * 2, coreR * 2, primaryColor);
      const innerR = Math.max(3, Math.round(coreR * 0.58));
      ctx.globalAlpha = 0.85 * flashA;
      px(ctx, ix - innerR, iy - innerR, innerR * 2, innerR * 2, secondaryColor);
      const whiteR = Math.max(2, Math.round(coreR * 0.34));
      ctx.globalAlpha = 0.96 * flashA;
      px(ctx, ix - whiteR, iy - whiteR, whiteR * 2, whiteR * 2, '#FFFFFF');
    }

    // Expanding octagonal/circular shockwave blast ring
    const ringR = 8 + bp * 32;
    ctx.globalAlpha = 0.78 * blastAlpha;
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = Math.max(1.5, 4.5 * (1 - bp * 0.65));
    ctx.beginPath();
    ctx.arc(ix, iy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.92 * blastAlpha;
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = Math.max(1, 2.2 * (1 - bp * 0.5));
    ctx.beginPath();
    ctx.arc(ix, iy, ringR * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    // Ground scorch shockwave along the turf beneath the blasted enemy
    const waveW = Math.round(16 + bp * 44);
    ctx.globalAlpha = 0.65 * blastAlpha;
    px(ctx, ix - Math.floor(waveW / 2), Math.floor(groundY - 3), waveW, 4, primaryColor);
    ctx.globalAlpha = 0.85 * blastAlpha;
    px(ctx, ix - Math.floor(waveW / 3), Math.floor(groundY - 2), Math.floor((waveW * 2) / 3), 2, '#FFFFFF');

    // Outward bursting pixel blast sparks & lightning debris
    for (let s = 0; s < 10; s++) {
      const ang = (s / 10) * Math.PI * 2 + (seed % 7) * 0.31;
      const spd = 16 + ((s * 13 + Math.floor(seed * 11)) % 22);
      const dist = 5 + bp * spd;
      const sx = Math.round(ix + Math.cos(ang) * dist);
      const sy = Math.round(iy + Math.sin(ang) * dist * 0.8 - bp * 10);
      const sz = s % 3 === 0 ? 3 : 2;
      ctx.globalAlpha = Math.min(1, blastAlpha * 1.2);
      const col = s % 3 === 0 ? '#FFFFFF' : s % 2 === 0 ? secondaryColor : primaryColor;
      px(ctx, sx - 1, sy - 1, sz, sz, col);
    }
  }

  ctx.restore();
}

// ============================================================================
// 82 PROCEDURAL BIOME-SPECIFIC ENEMY SPRITES (SCALED FOR 100PX BAR)
// ============================================================================

export function drawPixelEnemy(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  def: EnemyDef,
  isMiniBoss: boolean,
  isBoss: boolean,
  time: number,
  hitFlash: boolean,
  hpRatio: number
) {
  ctx.save();
  const hoverY = def.hovering ? -14 + Math.round(Math.sin(time * 4 + x * 0.05) * 4) : 0;
  const baseScale = 1.5;
  const scale = baseScale * (isBoss ? 1.32 : isMiniBoss ? 1.15 : 1);
  ctx.translate(Math.floor(x), Math.floor(groundY + hoverY));
  ctx.scale(scale, scale);

  const p = hitFlash ? '#FFFFFF' : def.primaryColor;
  const s = hitFlash ? '#FEE2E2' : def.secondaryColor;
  const a = hitFlash ? '#FFFFFF' : def.accentColor;
  const hop = !def.hovering ? Math.abs(Math.round(Math.sin(time * 5 + x) * 1.3)) : 0;
  const squish = Math.sin(time * 6 + x) > 0 ? 1 : 0;

  switch (def.id) {
    // ---- BIOME 1: EMERALD GRASSLANDS ----
    case 'rabbit':
      px(ctx, 3, -7 - hop, 7, 5, p);
      px(ctx, 2, -11 - hop, 2, 4, p);
      px(ctx, 5, -11 - hop, 2, 4, p);
      px(ctx, 3, -10 - hop, 1, 2, a);
      px(ctx, 9, -4 - hop, 2, 2, '#FFFFFF');
      px(ctx, 4, -6 - hop, 1, 1, '#111827');
      break;
    case 'meadow_slime':
      px(ctx, 2 - squish, -6 + squish - hop, 10 + squish * 2, 6 - squish, p);
      px(ctx, 4, -8 + squish - hop, 6, 3, p);
      px(ctx, 3, -2 - hop, 8, 2, s);
      px(ctx, 5, -7 + squish - hop, 2, 1, a);
      px(ctx, 4, -5 - hop, 1, 1, '#0F172A');
      px(ctx, 8, -5 - hop, 1, 1, '#0F172A');
      break;
    case 'boar':
      px(ctx, 2, -8 - hop, 11, 6, p);
      px(ctx, 2, -5 - hop, 11, 3, s);
      px(ctx, 0, -6 - hop, 3, 3, s);
      px(ctx, 0, -4 - hop, 2, 1, a);
      px(ctx, 3, -2, 2, 2, s);
      px(ctx, 10, -2, 2, 2, s);
      px(ctx, 3, -7 - hop, 1, 1, '#EF4444');
      break;
    case 'timber_wolf':
    case 'frost_wolf':
    case 'obsidian_hound':
      px(ctx, 3, -9 - hop, 10, 5, p);
      px(ctx, 0, -11 - hop, 5, 4, p);
      px(ctx, 1, -13 - hop, 1, 2, s);
      px(ctx, 3, -13 - hop, 1, 2, s);
      px(ctx, 12, -10 - hop, 3, 2, s); // tail
      px(ctx, 3, -4, 2, 4, s);
      px(ctx, 10, -4, 2, 4, s);
      px(ctx, 1, -10 - hop, 1, 1, a); // glowing eye
      if (def.id === 'obsidian_hound') {
        px(ctx, 5, -10 - hop, 5, 1, a); // magma spine
      }
      break;
    case 'bear':
    case 'frost_yeti':
      px(ctx, 2, -14 - hop, 13, 10, p);
      px(ctx, 1, -16 - hop, 6, 6, p);
      px(ctx, 2, -18 - hop, 2, 2, s);
      px(ctx, 5, -18 - hop, 2, 2, s);
      px(ctx, 0, -13 - hop, 3, 2, a);
      px(ctx, 3, -4, 3, 4, s);
      px(ctx, 11, -4, 3, 4, s);
      px(ctx, 2, -15 - hop, 1, 1, def.id === 'frost_yeti' ? '#38BDF8' : '#111827');
      break;

    // ---- BIOME 2: WHISPERING DARK FOREST ----
    case 'giant_spider':
      px(ctx, 5, -9 - hop, 8, 5, p);
      px(ctx, 2, -7 - hop, 4, 4, s);
      px(ctx, 2, -6 - hop, 1, 1, a);
      px(ctx, 4, -6 - hop, 1, 1, a);
      px(ctx, 0, -4, 2, 4, p);
      px(ctx, 4, -4, 1, 4, p);
      px(ctx, 8, -4, 1, 4, p);
      px(ctx, 12, -5, 2, 5, p);
      break;
    case 'rogue_archer':
      px(ctx, 4, -16, 6, 5, s);
      px(ctx, 5, -14, 4, 2, '#FDE68A');
      px(ctx, 4, -11, 6, 7, p);
      px(ctx, 0, -13, 2, 8, a);
      px(ctx, 1, -12, 2, 1, '#E2E8F0');
      px(ctx, 4, -4, 2, 4, s);
      px(ctx, 8, -4, 2, 4, s);
      break;
    case 'moss_treant':
      px(ctx, 3, -18, 10, 14, p);
      px(ctx, 1, -22, 14, 6, s);
      px(ctx, 3, -24, 10, 3, a);
      px(ctx, 0, -13, 3, 6, p);
      px(ctx, 13, -13, 3, 6, p);
      px(ctx, 5, -14, 2, 1, a);
      px(ctx, 9, -14, 2, 1, a);
      px(ctx, 3, -4, 3, 4, p);
      px(ctx, 10, -4, 3, 4, p);
      break;
    case 'dark_mage':
      px(ctx, 5, -20, 4, 4, p);
      px(ctx, 3, -16, 8, 2, p);
      px(ctx, 4, -14, 6, 10, s);
      px(ctx, 5, -13, 2, 1, a);
      px(ctx, 1, -15, 1, 12, '#78350F');
      px(ctx, 0, -17, 3, 3, a);
      break;

    // ---- BIOME 3: SUNSCORCHED DESERT RUINS ----
    case 'scarab_swarm':
      px(ctx, 3, -7 - hop, 9, 5, p);
      px(ctx, 5, -8 - hop, 5, 2, a);
      px(ctx, 1, -6 - hop, 2, 3, s);
      px(ctx, 4, -2, 2, 2, s);
      px(ctx, 9, -2, 2, 2, s);
      break;
    case 'sand_scorpion':
      px(ctx, 2, -7 - hop, 11, 5, p);
      px(ctx, 0, -8 - hop, 3, 3, a);
      px(ctx, 12, -13 - hop, 3, 8, s);
      px(ctx, 9, -15 - hop, 4, 2, a);
      px(ctx, 3, -2, 2, 2, s);
      px(ctx, 7, -2, 2, 2, s);
      px(ctx, 11, -2, 2, 2, s);
      break;
    case 'cursed_mummy':
      px(ctx, 4, -16, 6, 5, p);
      px(ctx, 4, -14, 6, 1, s);
      px(ctx, 5, -15, 1, 1, a);
      px(ctx, 8, -15, 1, 1, a);
      px(ctx, 4, -11, 6, 7, p);
      px(ctx, 4, -9, 6, 1, s);
      px(ctx, 4, -6, 6, 1, s);
      px(ctx, 0, -10, 4, 2, p);
      px(ctx, 1, -8, 1, 3, s);
      px(ctx, 4, -4, 2, 4, s);
      px(ctx, 8, -4, 2, 4, s);
      break;
    case 'anubis_jackal':
      px(ctx, 4, -22, 2, 4, p);
      px(ctx, 8, -22, 2, 4, p);
      px(ctx, 3, -18, 7, 4, p);
      px(ctx, 4, -17, 1, 1, a);
      px(ctx, 4, -14, 7, 2, s); // golden collar
      px(ctx, 4, -12, 7, 8, p);
      px(ctx, 4, -7, 7, 2, s);
      px(ctx, 0, -17, 2, 14, s); // spear shaft
      px(ctx, 0, -20, 2, 3, a);
      px(ctx, 4, -4, 2, 4, p);
      px(ctx, 9, -4, 2, 4, p);
      break;
    case 'rock_golem':
    case 'clockwork_sentinel':
      px(ctx, 1, -18, 15, 13, p);
      px(ctx, 3, -20, 11, 4, s);
      px(ctx, 4, -16, 2, 2, a);
      px(ctx, 8, -12, 4, 2, a);
      px(ctx, 2, -5, 4, 5, s);
      px(ctx, 11, -5, 4, 5, s);
      break;

    // ---- BIOME 4: UNDEAD WASTES ----
    case 'zombie':
      px(ctx, 4, -15, 6, 5, p);
      px(ctx, 4, -10, 6, 6, s);
      px(ctx, 0, -9, 5, 2, p);
      px(ctx, 4, -4, 2, 4, '#374151');
      px(ctx, 8, -4, 2, 4, '#374151');
      px(ctx, 5, -13, 1, 1, '#EF4444');
      break;
    case 'skeleton':
      px(ctx, 4, -16, 6, 5, p);
      px(ctx, 5, -14, 1, 1, a);
      px(ctx, 8, -14, 1, 1, a);
      px(ctx, 5, -11, 4, 6, s);
      px(ctx, 4, -10, 6, 1, p);
      px(ctx, 4, -8, 6, 1, p);
      px(ctx, 1, -11, 2, 7, '#CBD5E1');
      px(ctx, 5, -5, 1, 5, p);
      px(ctx, 8, -5, 1, 5, p);
      break;
    case 'wailing_wraith':
      px(ctx, 4, -20, 8, 6, s);
      px(ctx, 5, -18, 2, 2, a);
      px(ctx, 9, -18, 2, 2, a);
      px(ctx, 3, -14, 10, 10, p);
      px(ctx, 2, -4, 3, 3, s);
      px(ctx, 7, -4, 2, 4, s);
      px(ctx, 11, -4, 3, 2, s);
      break;
    case 'lich':
    case 'coral_leviathan':
      px(ctx, 5, -21, 7, 5, def.id === 'lich' ? '#E5E7EB' : p);
      px(ctx, 4, -22, 9, 2, a);
      px(ctx, 6, -19, 1, 1, a);
      px(ctx, 9, -19, 1, 1, a);
      px(ctx, 3, -16, 11, 13, p);
      px(ctx, 5, -14, 7, 9, s);
      px(ctx, 0, -16, 3, 3, a);
      break;

    // ---- BIOME 5: FROZEN TUNDRA PEAKS ----
    case 'ice_elemental':
      px(ctx, 5, -20, 6, 14, p);
      px(ctx, 3, -17, 10, 8, s);
      px(ctx, 6, -16, 4, 4, a);
      px(ctx, 0, -14 + squish * 2, 2, 5, a);
      px(ctx, 14, -16 - squish * 2, 2, 5, a);
      break;
    case 'snow_harpy':
      px(ctx, 5, -19, 6, 5, p);
      px(ctx, 3, -17, 2, 2, a); // beak
      px(ctx, 5, -14, 6, 8, s);
      px(ctx, 10, -20 + squish * 2, 7, 8, p); // wing
      px(ctx, 12, -18 + squish * 2, 5, 4, a);
      px(ctx, 5, -6, 2, 4, a);
      px(ctx, 9, -6, 2, 4, a);
      break;

    // ---- BIOME 6: SUNKEN CORAL ABYSS ----
    case 'reef_crab':
      px(ctx, 2, -9 - hop, 12, 6, p);
      px(ctx, 4, -10 - hop, 8, 2, s);
      px(ctx, 4, -12 - hop, 2, 2, a);
      px(ctx, 10, -12 - hop, 2, 2, a);
      px(ctx, 0, -11 - hop, 3, 4, p); // claw
      px(ctx, 13, -11 - hop, 3, 4, p); // claw
      px(ctx, 3, -3, 2, 3, s);
      px(ctx, 7, -3, 2, 3, s);
      px(ctx, 11, -3, 2, 3, s);
      break;
    case 'abyssal_jelly':
      px(ctx, 3, -19, 10, 7, p);
      px(ctx, 5, -21, 6, 3, a);
      px(ctx, 4, -12, 2, 8 + squish, s);
      px(ctx, 7, -12, 2, 9 - squish, a);
      px(ctx, 10, -12, 2, 8 + squish, s);
      break;
    case 'trench_naga':
      px(ctx, 4, -20, 6, 5, p);
      px(ctx, 6, -22, 4, 2, a); // crest fin
      px(ctx, 5, -18, 2, 1, a);
      px(ctx, 4, -15, 7, 8, s);
      px(ctx, 5, -7, 9, 4, p); // coiled tail
      px(ctx, 11, -5, 5, 3, s);
      px(ctx, 0, -19, 2, 15, a); // trident
      px(ctx, 0, -21, 3, 2, '#FFFFFF');
      break;

    // ---- BIOME 7: VOLCANIC CAVERNS ----
    case 'magma_imp':
      px(ctx, 4, -16, 7, 5, p);
      px(ctx, 4, -19, 2, 3, a);
      px(ctx, 9, -19, 2, 3, a);
      px(ctx, 5, -14, 2, 1, '#FFFFFF');
      px(ctx, 4, -11, 7, 6, s);
      px(ctx, 11, -15 + squish * 2, 4, 5, p);
      px(ctx, 1, -11, 3, 3, a);
      break;
    case 'horned_demon':
      px(ctx, 3, -21, 2, 4, a);
      px(ctx, 11, -21, 2, 4, a);
      px(ctx, 4, -18, 8, 6, p);
      px(ctx, 5, -16, 2, 1, '#FEF08A');
      px(ctx, 2, -12, 12, 8, p);
      px(ctx, 12, -16, 5, 8, s);
      px(ctx, 4, -4, 3, 4, s);
      px(ctx, 9, -4, 3, 4, s);
      break;
    case 'ancient_dragon':
      px(ctx, 6, -22, 12, 8, s);
      px(ctx, 8, -24, 9, 4, p);
      px(ctx, 0, -16, 7, 5, p);
      px(ctx, 2, -15, 2, 1, a);
      px(ctx, 5, -14, 12, 9, p);
      px(ctx, 6, -11, 10, 4, a);
      px(ctx, 16, -12, 5, 3, s);
      break;

    // ---- BIOME 8: CLOCKWORK CITADEL ----
    case 'brass_drone':
      px(ctx, 3, -15, 10, 8, p);
      px(ctx, 5, -13, 4, 4, s);
      px(ctx, 6, -12, 2, 2, a);
      px(ctx, 2 + squish * 2, -18, 12 - squish * 4, 2, s); // rotor
      px(ctx, 7, -17, 2, 2, p);
      break;
    case 'steam_automaton':
      px(ctx, 10, -23, 3, 6, s); // smokestack
      px(ctx, 10, -25 - squish, 4, 2, '#CBD5E1'); // steam puff
      px(ctx, 3, -18, 11, 13, p);
      px(ctx, 5, -15, 5, 4, a); // furnace grate
      px(ctx, 0, -14, 3, 7, s);
      px(ctx, 4, -5, 3, 5, s);
      px(ctx, 10, -5, 3, 5, s);
      break;
    case 'gear_knight':
      px(ctx, 10, -19 + squish, 5, 5, p); // back cog
      px(ctx, 4, -20, 7, 6, p);
      px(ctx, 4, -18, 4, 2, a);
      px(ctx, 3, -14, 9, 9, s);
      px(ctx, 5, -12, 5, 5, p);
      px(ctx, 0, -13, 4, 2, a); // lance
      px(ctx, 4, -5, 3, 5, p);
      px(ctx, 9, -5, 3, 5, p);
      break;

    // ---- BIOME 9: VOID RIFT SANCTUM ----
    case 'rift_shade':
      px(ctx, 4, -18, 7, 11, p);
      px(ctx, 5, -16, 2, 2, a);
      px(ctx, 8, -16, 2, 2, a);
      px(ctx, 1, -13 + squish, 3, 5, s);
      px(ctx, 11, -13 - squish, 3, 5, s);
      px(ctx, 5, -7, 2, 4, s);
      px(ctx, 8, -7, 2, 3, s);
      break;
    case 'void_eye':
      px(ctx, 2, -19, 12, 10, p);
      px(ctx, 4, -17, 8, 6, '#FFFFFF');
      px(ctx, 5, -16, 4, 4, a);
      px(ctx, 6, -15, 2, 2, s);
      px(ctx, 3, -9, 2, 5 + squish, s);
      px(ctx, 7, -9, 2, 6 - squish, p);
      px(ctx, 11, -9, 2, 5 + squish, s);
      break;
    case 'fallen_angel':
    case 'void_stalker':
      px(ctx, 10, -21, 7, 11, s);
      px(ctx, 12, -19, 6, 7, '#1E293B');
      px(ctx, 4, -19, 6, 5, '#E2E8F0');
      px(ctx, 4, -21, 6, 1, a);
      px(ctx, 3, -14, 8, 10, p);
      px(ctx, 0, -12, 4, 2, a);
      break;

    // ---- BIOME 10: ASTRAL PLANE ----
    case 'star_weaver':
      px(ctx, 4, -18, 8, 8, p);
      px(ctx, 6, -16, 4, 4, a);
      px(ctx, 0, -16 + squish * 2, 3, 3, '#FFFFFF');
      px(ctx, 13, -16 - squish * 2, 3, 3, '#FFFFFF');
      px(ctx, 2, -10, 2, 5, s);
      px(ctx, 12, -10, 2, 5, s);
      break;

    // ---- BIOME 11: BIOLUMINESCENT FUNGAL MARSH ----
    case 'spore_crawler':
      px(ctx, 2, -8 - hop, 11, 5, p);
      px(ctx, 3, -11 - hop, 9, 4, s);
      px(ctx, 4, -10 - hop, 2, 2, a);
      px(ctx, 9, -10 - hop, 2, 2, a);
      px(ctx, 2, -3, 2, 3, s);
      px(ctx, 6, -3, 2, 3, s);
      px(ctx, 11, -3, 2, 3, s);
      break;
    case 'mycelium_stalker':
      px(ctx, 3, -20, 10, 4, p);
      px(ctx, 5, -22, 6, 3, s);
      px(ctx, 5, -16, 6, 9, s);
      px(ctx, 6, -14, 1, 1, a);
      px(ctx, 9, -14, 1, 1, a);
      px(ctx, 1, -13, 4, 2, p);
      px(ctx, 0, -14, 2, 3, a);
      px(ctx, 5, -7, 2, 7, p);
      px(ctx, 9, -7, 2, 7, p);
      break;
    case 'toadstool_brute':
      px(ctx, 0, -20, 16, 6, p);
      px(ctx, 2, -23, 12, 4, p);
      px(ctx, 3, -21, 3, 2, a);
      px(ctx, 10, -20, 3, 2, a);
      px(ctx, 3, -14, 10, 9, s);
      px(ctx, 5, -12, 2, 2, a);
      px(ctx, 9, -12, 2, 2, a);
      px(ctx, 3, -5, 4, 5, p);
      px(ctx, 9, -5, 4, 5, p);
      break;
    case 'blight_myconid':
      px(ctx, 0, -23, 17, 7, p);
      px(ctx, 3, -26, 11, 4, s);
      px(ctx, 2, -22, 3, 2, a);
      px(ctx, 7, -24, 3, 2, a);
      px(ctx, 12, -21, 3, 2, a);
      px(ctx, 3, -16, 11, 11, s);
      px(ctx, 5, -13, 2, 2, '#FFFFFF');
      px(ctx, 10, -13, 2, 2, '#FFFFFF');
      px(ctx, 0, -14, 3, 7, a);
      px(ctx, 4, -5, 3, 5, p);
      px(ctx, 10, -5, 3, 5, p);
      break;

    // ---- BIOME 12: SHATTERED CRYSTAL CAVERNS ----
    case 'prism_mite':
      px(ctx, 3, -9 - hop, 9, 6, p);
      px(ctx, 5, -12 - hop, 5, 4, a);
      px(ctx, 2, -6 - hop, 2, 2, '#FFFFFF');
      px(ctx, 3, -3, 2, 3, s);
      px(ctx, 10, -3, 2, 3, s);
      break;
    case 'quartz_lancer':
      px(ctx, 5, -20, 6, 5, p);
      px(ctx, 6, -22, 4, 2, a);
      px(ctx, 4, -15, 8, 10, s);
      px(ctx, 6, -13, 4, 4, a);
      px(ctx, 0, -14, 6, 2, '#FFFFFF'); // crystal lance
      px(ctx, 4, -5, 3, 5, p);
      px(ctx, 9, -5, 3, 5, p);
      break;
    case 'amethyst_sentinel':
      px(ctx, 2, -21, 13, 15, p);
      px(ctx, 4, -24, 9, 4, a);
      px(ctx, 5, -17, 7, 4, s);
      px(ctx, 7, -16, 3, 2, '#FFFFFF');
      px(ctx, 0, -15, 3, 8, a);
      px(ctx, 14, -15, 3, 8, a);
      px(ctx, 3, -6, 4, 6, s);
      px(ctx, 10, -6, 4, 6, s);
      break;
    case 'crystal_hydra':
      // Three faceted serpent heads on crystal body
      px(ctx, 3, -12, 12, 9, p);
      px(ctx, 1, -20 - squish, 4, 9, s);
      px(ctx, 6, -23 + squish, 4, 12, p);
      px(ctx, 11, -19 - squish, 4, 8, s);
      px(ctx, 1, -21 - squish, 3, 2, a);
      px(ctx, 6, -24 + squish, 3, 2, '#FFFFFF');
      px(ctx, 11, -20 - squish, 3, 2, a);
      px(ctx, 4, -3, 3, 3, s);
      px(ctx, 11, -3, 3, 3, s);
      break;

    // ---- BIOME 13: STORMSPIRE CLOUDREACH ----
    case 'gale_hawk':
      px(ctx, 3, -16, 9, 5, p);
      px(ctx, 0, -15, 3, 2, a); // golden beak
      px(ctx, 5, -22 + squish * 3, 7, 7, s); // upper wing
      px(ctx, 6, -11 - squish * 2, 6, 5, a); // lower wing
      px(ctx, 12, -15, 4, 3, s); // tail feathers
      break;
    case 'tempest_valkyrie':
      px(ctx, 4, -21, 7, 5, '#E2E8F0');
      px(ctx, 3, -23, 2, 4, a); // winged helm
      px(ctx, 10, -23, 2, 4, a);
      px(ctx, 4, -16, 7, 10, p);
      px(ctx, 11, -19 + squish * 2, 6, 9, '#F8FAFC');
      px(ctx, 0, -16, 3, 12, a); // storm spear
      px(ctx, 5, -6, 2, 4, s);
      px(ctx, 8, -6, 2, 4, s);
      break;
    case 'thunder_djinn':
      px(ctx, 3, -22, 10, 7, p);
      px(ctx, 5, -24, 6, 3, a);
      px(ctx, 5, -19, 2, 2, '#FFFFFF');
      px(ctx, 9, -19, 2, 2, '#FFFFFF');
      px(ctx, 4, -15, 8, 7, s);
      px(ctx, 6 + squish, -8, 4, 6, a); // swirling storm tail
      px(ctx, 0, -16, 3, 4, a);
      break;
    case 'sky_leviathan':
      px(ctx, 1, -20, 15, 9, p);
      px(ctx, 3, -23, 10, 4, s);
      px(ctx, 0, -17, 3, 3, a);
      px(ctx, 4, -15, 10, 3, '#FFFFFF'); // lightning belly
      px(ctx, 14, -18 + squish * 2, 5, 5, a);
      break;

    // ---- BIOME 14: BLIGHTED PLAGUE BOG ----
    case 'mire_leech':
      px(ctx, 1, -6 - hop, 13, 5, p);
      px(ctx, 4, -8 - hop, 7, 3, s);
      px(ctx, 0, -5 - hop, 2, 3, a); // fang maw
      px(ctx, 5, -6 - hop, 2, 1, a);
      px(ctx, 9, -6 - hop, 2, 1, a);
      break;
    case 'plague_alchemist':
      px(ctx, 4, -20, 7, 5, s);
      px(ctx, 1, -18, 4, 2, '#E2E8F0'); // plague beak mask
      px(ctx, 5, -19, 2, 1, a);
      px(ctx, 3, -15, 9, 11, p);
      px(ctx, 0, -12, 3, 4, a); // glowing acid vial
      px(ctx, 4, -4, 3, 4, s);
      px(ctx, 9, -4, 3, 4, s);
      break;
    case 'bog_abomination':
      px(ctx, 1, -18, 14, 13, p);
      px(ctx, 3, -21, 8, 4, s);
      px(ctx, 4, -16, 2, 2, a);
      px(ctx, 9, -15, 2, 2, a);
      px(ctx, 0, -12, 3, 7, s);
      px(ctx, 14, -13, 3, 8, s);
      px(ctx, 3, -5, 4, 5, s);
      px(ctx, 10, -5, 4, 5, s);
      break;
    case 'rot_behemoth':
      px(ctx, 0, -22, 17, 16, p);
      px(ctx, 2, -25, 12, 4, s);
      px(ctx, 3, -20, 3, 2, a);
      px(ctx, 10, -20, 3, 2, a);
      px(ctx, 5, -14, 7, 4, a); // glowing toxic pustules
      px(ctx, 2, -6, 5, 6, s);
      px(ctx, 10, -6, 5, 6, s);
      break;

    // ---- BIOME 15: GILDED SUN TEMPLE ----
    case 'sun_acolyte':
      px(ctx, 4, -20, 6, 5, p);
      px(ctx, 3, -22, 8, 2, a); // solar diadem
      px(ctx, 5, -18, 2, 1, '#FFFFFF');
      px(ctx, 3, -15, 8, 11, s);
      px(ctx, 5, -13, 4, 8, p);
      px(ctx, 0, -17, 2, 13, a); // sun staff
      px(ctx, 0, -19, 3, 3, '#FFFFFF');
      break;
    case 'solar_charioteer':
      px(ctx, 4, -20, 6, 5, p);
      px(ctx, 5, -18, 3, 1, '#FFFFFF');
      px(ctx, 3, -15, 9, 8, s);
      px(ctx, 1, -8, 13, 5, p); // gilded chariot hull
      px(ctx, 3, -4, 4, 4, a); // wheel
      px(ctx, 10, -4, 4, 4, a);
      px(ctx, 0, -14, 4, 2, a); // lance
      break;
    case 'radiant_sphinx':
      px(ctx, 2, -13, 13, 9, p);
      px(ctx, 0, -20, 7, 8, s);
      px(ctx, 1, -22, 5, 2, a);
      px(ctx, 1, -18, 2, 1, '#FFFFFF');
      px(ctx, 7, -19 + squish * 2, 8, 6, a); // golden wings
      px(ctx, 2, -4, 3, 4, s);
      px(ctx, 11, -4, 3, 4, s);
      break;
    case 'helios_colossus':
      px(ctx, 2, -23, 13, 17, p);
      px(ctx, 4, -26, 9, 4, a); // radiant halo
      px(ctx, 5, -20, 7, 3, '#FFFFFF'); // visor beam
      px(ctx, 5, -14, 7, 5, a); // sun core
      px(ctx, 0, -18, 3, 11, s);
      px(ctx, 14, -18, 3, 11, s);
      px(ctx, 3, -6, 4, 6, s);
      px(ctx, 10, -6, 4, 6, s);
      break;

    // ---- BIOME 16: CRIMSON BLOODMOON KEEP ----
    case 'blood_bat':
      px(ctx, 5, -16, 6, 5, p);
      px(ctx, 6, -15, 1, 1, a);
      px(ctx, 9, -15, 1, 1, a);
      px(ctx, 0, -19 + squish * 3, 5, 6, s);
      px(ctx, 11, -19 + squish * 3, 5, 6, s);
      px(ctx, 6, -18, 1, 2, p);
      px(ctx, 9, -18, 1, 2, p);
      break;
    case 'vampire_duelist':
      px(ctx, 4, -20, 6, 5, '#F1F5F9');
      px(ctx, 4, -21, 6, 2, '#0F172A');
      px(ctx, 5, -18, 1, 1, a);
      px(ctx, 8, -18, 1, 1, a);
      px(ctx, 3, -15, 8, 10, p);
      px(ctx, 9, -16, 5, 10, s); // high collar cape
      px(ctx, 0, -12, 4, 1, '#FFFFFF'); // rapier
      px(ctx, 4, -5, 2, 5, '#0F172A');
      px(ctx, 8, -5, 2, 5, '#0F172A');
      break;
    case 'gargoyle_warden':
      px(ctx, 3, -20, 9, 6, p);
      px(ctx, 3, -23, 2, 3, s);
      px(ctx, 10, -23, 2, 3, s);
      px(ctx, 5, -18, 2, 1, a);
      px(ctx, 9, -18, 2, 1, a);
      px(ctx, 2, -14, 11, 9, p);
      px(ctx, 11, -20 + squish, 6, 9, s); // stone wing
      px(ctx, 3, -5, 3, 5, s);
      px(ctx, 9, -5, 3, 5, s);
      break;
    case 'scarlet_count':
      px(ctx, 4, -22, 7, 5, '#F8FAFC');
      px(ctx, 3, -24, 9, 2, a); // crimson crown
      px(ctx, 5, -20, 2, 1, a);
      px(ctx, 9, -20, 2, 1, a);
      px(ctx, 2, -17, 11, 12, p);
      px(ctx, 11, -20, 6, 14, s); // royal cloak
      px(ctx, 0, -15, 3, 4, a); // blood orb
      px(ctx, 4, -5, 3, 5, '#0F172A');
      px(ctx, 9, -5, 3, 5, '#0F172A');
      break;

    // ---- BIOME 17: EMERALD BAMBOO HIGHLANDS ----
    case 'jade_mantis':
      px(ctx, 4, -14 - hop, 9, 6, p);
      px(ctx, 2, -18 - hop, 5, 4, p);
      px(ctx, 3, -17 - hop, 2, 1, a);
      px(ctx, 0, -13 - hop, 4, 6, a); // scythe forelimbs
      px(ctx, 5, -8, 2, 8, s);
      px(ctx, 10, -8, 2, 8, s);
      break;
    case 'ronin_phantom':
      px(ctx, 1, -21, 13, 3, a); // wide kasa straw hat
      px(ctx, 4, -23, 7, 2, a);
      px(ctx, 4, -18, 7, 4, '#0F172A');
      px(ctx, 5, -17, 2, 1, '#FFFFFF');
      px(ctx, 3, -14, 9, 10, p);
      px(ctx, 0, -11, 5, 2, '#E2E8F0'); // katana
      px(ctx, 4, -4, 3, 4, s);
      px(ctx, 9, -4, 3, 4, s);
      break;
    case 'oni_warlord':
      px(ctx, 3, -24, 2, 4, '#FDE047'); // oni horns
      px(ctx, 11, -24, 2, 4, '#FDE047');
      px(ctx, 3, -20, 10, 6, p);
      px(ctx, 5, -18, 2, 1, a);
      px(ctx, 9, -18, 2, 1, a);
      px(ctx, 1, -14, 14, 9, s);
      px(ctx, 0, -18, 3, 12, '#78350F'); // iron kanabo club
      px(ctx, 3, -5, 4, 5, p);
      px(ctx, 9, -5, 4, 5, p);
      break;
    case 'celestial_kirin':
      px(ctx, 3, -14, 12, 8, p);
      px(ctx, 1, -21, 6, 7, p);
      px(ctx, 1, -25, 2, 4, a); // radiant antler
      px(ctx, 4, -24, 2, 3, a);
      px(ctx, 2, -19, 2, 1, '#FFFFFF');
      px(ctx, 6, -17, 7, 3, a); // emerald flame mane
      px(ctx, 4, -6, 2, 6, s);
      px(ctx, 11, -6, 2, 6, s);
      break;

    // ---- BIOME 18: SHATTERED CHRONO FOUNDRY ----
    case 'chrono_wisp':
      px(ctx, 4, -19, 8, 8, p);
      px(ctx, 6, -17, 4, 4, '#FFFFFF');
      px(ctx, 1, -16 + squish * 2, 2, 4, a);
      px(ctx, 13, -16 - squish * 2, 2, 4, a);
      px(ctx, 6, -11, 4, 4, s);
      break;
    case 'hourglass_warden':
      px(ctx, 3, -22, 10, 3, s); // top brass plate
      px(ctx, 4, -19, 8, 5, p);
      px(ctx, 6, -14, 4, 3, a); // flowing sands waist
      px(ctx, 4, -11, 8, 5, p);
      px(ctx, 3, -6, 10, 3, s); // bottom brass plate
      px(ctx, 0, -16, 3, 6, a);
      break;
    case 'paradox_knight':
      px(ctx, 4, -21, 8, 6, p);
      px(ctx, 4, -19, 5, 2, a);
      px(ctx, 3, -15, 10, 10, s);
      px(ctx, 5, -13, 6, 6, p);
      px(ctx, 0, -14, 4, 2, '#FFFFFF');
      px(ctx, 12, -18 + squish, 4, 7, a); // temporal afterimage
      px(ctx, 4, -5, 3, 5, p);
      px(ctx, 9, -5, 3, 5, p);
      break;
    case 'aeon_archon':
      ctx.strokeStyle = a;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(8, -15, 10, 0, Math.PI * 2);
      ctx.stroke();
      px(ctx, 4, -22, 8, 15, p);
      px(ctx, 6, -19, 4, 4, '#FFFFFF');
      px(ctx, 1, -17, 3, 8, s);
      px(ctx, 12, -17, 3, 8, s);
      break;

    // ---- BIOME 19: PRIMORDIAL STARFORGE ----
    case 'plasma_sprite':
      px(ctx, 4, -18, 8, 8, p);
      px(ctx, 6, -16, 4, 4, '#FFFFFF');
      px(ctx, 2, -20 + squish, 3, 3, a);
      px(ctx, 11, -13 - squish, 3, 3, a);
      break;
    case 'forge_valkyr':
      px(ctx, 4, -21, 7, 5, p);
      px(ctx, 5, -19, 4, 2, '#FFFFFF');
      px(ctx, 3, -16, 9, 10, s);
      px(ctx, 11, -20 + squish * 2, 6, 9, a); // solar wings
      px(ctx, 0, -17, 3, 13, a);
      px(ctx, 4, -6, 3, 6, p);
      px(ctx, 9, -6, 3, 6, p);
      break;
    case 'nebula_golem':
      px(ctx, 1, -21, 15, 15, p);
      px(ctx, 3, -24, 11, 4, s);
      px(ctx, 4, -18, 8, 5, a); // cosmic furnace core
      px(ctx, 6, -17, 4, 3, '#FFFFFF');
      px(ctx, 2, -6, 4, 6, s);
      px(ctx, 11, -6, 4, 6, s);
      break;
    case 'supernova_titan':
      ctx.strokeStyle = a;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(8, -15, 11, 0, Math.PI * 2);
      ctx.stroke();
      px(ctx, 2, -23, 13, 17, p);
      px(ctx, 4, -20, 9, 6, a);
      px(ctx, 6, -19, 5, 4, '#FFFFFF');
      px(ctx, 0, -19, 3, 11, s);
      px(ctx, 14, -19, 3, 11, s);
      px(ctx, 3, -6, 4, 6, s);
      px(ctx, 10, -6, 4, 6, s);
      break;

    // ---- BIOME 20: ETERNAL ECLIPSE THRONE ----
    case 'eclipse_herald':
      px(ctx, 4, -21, 8, 6, '#09090B');
      px(ctx, 3, -22, 10, 2, a); // corona halo
      px(ctx, 6, -19, 4, 2, '#FFFFFF');
      px(ctx, 3, -15, 10, 11, p);
      px(ctx, 0, -16, 3, 12, a);
      break;
    case 'umbral_seraph':
      px(ctx, 10, -23 + squish * 2, 8, 12, p); // six-wing silhouette
      px(ctx, 12, -21 + squish * 2, 6, 8, a);
      px(ctx, 4, -21, 7, 5, '#09090B');
      px(ctx, 5, -19, 3, 2, a);
      px(ctx, 3, -16, 8, 11, s);
      px(ctx, 0, -15, 4, 2, '#FFFFFF');
      break;
    case 'corona_executioner':
      px(ctx, 3, -22, 10, 6, p);
      px(ctx, 5, -20, 6, 2, a);
      px(ctx, 2, -16, 12, 11, s);
      px(ctx, 5, -14, 6, 6, '#09090B');
      px(ctx, 7, -12, 2, 2, a);
      px(ctx, 0, -21, 3, 16, a); // colossal executioner greatsword
      px(ctx, 3, -5, 4, 5, p);
      px(ctx, 9, -5, 4, 5, p);
      break;
    case 'eternal_monarch': {
      // Sovereign boss of the Eclipse Throne: orbiting twin corona rings + dark core + sovereign crown
      const ringA = time * 2.5;
      ctx.strokeStyle = a;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(8, -15, 12, 5, Math.sin(ringA) * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(8, -15, 10, 4, -Math.sin(ringA) * 0.45, 0, Math.PI * 2);
      ctx.stroke();

      px(ctx, 3, -23, 11, 17, s);
      px(ctx, 5, -21, 7, 13, '#09090B');
      px(ctx, 6, -18, 5, 3, a);
      px(ctx, 7, -17, 3, 1, '#FFFFFF');
      px(ctx, 4, -26, 9, 2, '#FDE047');
      px(ctx, 7, -28, 3, 2, '#FFFFFF');
      break;
    }

    default: {
      const ringAngle = time * 3;
      ctx.strokeStyle = a;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(8, -13, 10, 4, Math.sin(ringAngle) * 0.35, 0, Math.PI * 2);
      ctx.stroke();

      px(ctx, 4, -20, 8, 13, s);
      px(ctx, 5, -19, 6, 11, p);
      px(ctx, 6, -16, 4, 3, '#FFFFFF');
      px(ctx, 7, -15, 2, 1, a);
      if (def.id === 'astral_god') {
        px(ctx, 4, -23, 8, 2, '#FDE047');
        px(ctx, 7, -25, 2, 2, '#FFFFFF');
      }
      break;
    }
  }

  // Mini-Boss / Boss Crown
  if (isBoss || isMiniBoss) {
    const crownColor = isBoss ? '#F59E0B' : '#38BDF8';
    px(ctx, 4, -25, 7, 2, crownColor);
    px(ctx, 4, -27, 1, 2, crownColor);
    px(ctx, 7, -27, 1, 2, crownColor);
    px(ctx, 10, -27, 1, 2, crownColor);
  }

  ctx.restore();

  // Crisp enemy health bar above head
  const barW = isBoss ? 34 : isMiniBoss ? 26 : 20;
  const barX = Math.floor(x + 2);
  const barY = Math.floor(groundY + hoverY - (isBoss ? 52 : def.size === 24 ? 42 : 34));
  px(ctx, barX, barY, barW, 4, 'rgba(14, 18, 24, 0.88)');
  px(
    ctx,
    barX + 1,
    barY + 1,
    Math.max(1, Math.floor((barW - 2) * Math.max(0, Math.min(1, hpRatio)))),
    2,
    isBoss ? '#F59E0B' : '#EF4444'
  );
}

// ============================================================================
// LOOT CHEST & PROJECTILES (SCALED FOR 100PX BAR)
// ============================================================================

export function drawLootChest(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  isGilded: boolean,
  opened: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(Math.floor(x), Math.floor(groundY));
  ctx.scale(1.5, 1.5);

  const body = isGilded ? '#D99B26' : '#8C5327';
  const trim = isGilded ? '#FEF08A' : '#D99B26';
  const dark = isGilded ? '#78350F' : '#4E2A12';

  px(ctx, 0, -9, 12, 9, body);
  px(ctx, 0, -9, 12, 2, trim);
  px(ctx, 0, -5, 12, 1, dark);
  px(ctx, 5, -6, 2, 3, trim);

  if (opened) {
    px(ctx, 0, -13, 12, 3, dark);
    px(ctx, 1, -12, 10, 1, trim);
    const sparkleY = -14 - Math.floor((time * 12) % 6);
    px(ctx, 3, sparkleY, 2, 2, '#FEF08A');
    px(ctx, 8, sparkleY - 2, 1, 1, '#FFFFFF');
  } else if (Math.sin(time * 5 + x) > 0.5) {
    px(ctx, 9, -11, 2, 2, '#FEF08A');
  }

  ctx.restore();
}

export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: NonNullable<EnemyDef['projectileType']>,
  time: number
) {
  switch (type) {
    case 'arrow':
      px(ctx, x, y, 10, 2, '#D6B898');
      px(ctx, x, y - 1, 3, 4, '#E2E8F0');
      px(ctx, x + 8, y - 1, 3, 4, '#EF4444');
      break;
    case 'fireball':
    case 'dragonfire':
      px(ctx, x, y - 3, 7, 7, '#F97316');
      px(ctx, x + 1, y - 2, 4, 4, '#FEF08A');
      px(ctx, x + 7, y - 2 + Math.round(Math.sin(time * 20)), 4, 3, '#EF4444');
      break;
    case 'soulbolt':
      px(ctx, x, y - 2, 9, 4, '#10B981');
      px(ctx, x + 1, y - 1, 4, 2, '#D1FAE5');
      break;
    case 'spear':
      px(ctx, x, y, 12, 3, '#F43F5E');
      px(ctx, x, y - 1, 3, 5, '#FFE4E6');
      break;
    case 'celestial':
      px(ctx, x, y - 3, 7, 7, '#818CF8');
      px(ctx, x + 1, y - 2, 4, 4, '#FFFFFF');
      px(ctx, x + 7, y - 1, 5, 2, '#38BDF8');
      break;
  }
}

// ============================================================================
// PORTRAIT DIORAMA & ARMORY PREVIEW RENDERERS
// ============================================================================

export function renderBiomePortraitCanvas(
  canvas: HTMLCanvasElement,
  biome: BiomeDef,
  armorTier: number,
  swordTier: number,
  armorForgeLevel: number,
  swordForgeLevel: number,
  animState: HeroAnimState,
  time: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle biome sky gradient inside the portrait diorama
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, biome.hudGradientFrom);
  sky.addColorStop(1, biome.hudGradientTo);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawBiomeGroundAndProps(ctx, canvas.width, canvas.height, biome, time * 14, biome.minStage, time);

  const armor = ARMOR_TIERS[Math.max(0, Math.min(ARMOR_TIERS.length - 1, armorTier))];
  const sword = SWORD_TIERS[Math.max(0, Math.min(SWORD_TIERS.length - 1, swordTier))];

  drawHeroKnight(
    ctx,
    canvas.width / 2 - 22,
    canvas.height - 16,
    armor,
    sword,
    animState,
    time,
    time,
    armorTier >= 3 ? 0.5 : 0,
    false,
    2.6,
    armorForgeLevel,
    swordForgeLevel
  );
}

export function renderHeroPreviewCanvas(
  canvas: HTMLCanvasElement,
  armorTier: number,
  swordTier: number,
  animState: HeroAnimState,
  time: number,
  armorForgeLevel = 0,
  swordForgeLevel = 0
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const armor = ARMOR_TIERS[Math.max(0, Math.min(ARMOR_TIERS.length - 1, armorTier))];
  const sword = SWORD_TIERS[Math.max(0, Math.min(SWORD_TIERS.length - 1, swordTier))];

  px(ctx, 10, canvas.height - 14, canvas.width - 20, 4, '#242E3D');
  px(ctx, 14, canvas.height - 14, canvas.width - 28, 1, '#3B495E');

  drawHeroKnight(
    ctx,
    canvas.width / 2 - 22,
    canvas.height - 14,
    armor,
    sword,
    animState,
    time,
    time,
    armorTier >= 3 ? 0.5 : 0,
    false,
    3,
    armorForgeLevel,
    swordForgeLevel
  );
}

export function renderSwordPreviewCanvas(
  canvas: HTMLCanvasElement,
  swordTier: number,
  time: number,
  forgeLevel = 0
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sword = SWORD_TIERS[Math.max(0, Math.min(SWORD_TIERS.length - 1, swordTier))];

  drawPixelSword(ctx, 18, canvas.height / 2 + 4, sword, -0.35, time, 2.4, false, forgeLevel);
}
