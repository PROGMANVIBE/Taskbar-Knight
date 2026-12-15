/**
 * Taskbar Knight 2.0 — 200px Gigantic Biome Titan Boss Renderer
 * Renders 10 bespoke, towering pixel-art biome bosses (168px–182px tall above groundY,
 * reaching up to the 200px overlay ceiling exclusively during every 10th-stage boss fight).
 */

import { GiganticBossDef } from './gameData';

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

export function drawGiganticBiomeBoss(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  groundY: number,
  def: GiganticBossDef,
  time: number,
  hitFlash: boolean,
  windupRatio: number,
  attackFlash: number,
  _hpRatio: number
) {
  const scale = 3; // 1 logical pixel = 3x3 screen pixels -> 56..60 logical units = 168..180px tall!
  const breath = Math.round(Math.sin(time * 2.4) * 1);
  const hoverOffset = def.hovering ? -5 + Math.round(Math.sin(time * 2.1) * 2.5) : 0;
  const hitRecoil = hitFlash ? 2 : 0;
  const windupLean = windupRatio > 0 ? -Math.round(windupRatio * 3) : 0;
  const slamLunge = attackFlash > 0 ? -Math.round((attackFlash / 0.34) * 4) : 0;

  const p = hitFlash ? '#FFFFFF' : def.primaryColor;
  const s = hitFlash ? '#F1F5F9' : def.secondaryColor;
  const a = hitFlash ? '#FFFFFF' : def.accentColor;
  const g = hitFlash ? '#FEF08A' : def.glowColor;
  const dark = hitFlash ? '#CBD5E1' : '#0B0E14';
  const bright = '#FFFFFF';

  ctx.save();
  ctx.translate(
    Math.floor(centerX + (hitRecoil + windupLean + slamLunge) * scale),
    Math.floor(groundY + hoverOffset * scale)
  );
  ctx.scale(scale, scale);

  // Subtle ground shadow / aura pool under the titan
  ctx.save();
  ctx.globalAlpha = 0.42;
  px(ctx, -18, -2 - hoverOffset, 36, 3, '#05070B');
  ctx.globalAlpha = 0.25 + 0.12 * Math.sin(time * 3.5);
  px(ctx, -16, -3 - hoverOffset, 32, 2, g);
  ctx.restore();

  // Ambient rising biome particles behind the titan
  for (let i = 0; i < 7; i++) {
    const phase = (time * 0.45 + i * 0.17) % 1;
    const mx = -18 + ((i * 11 + Math.floor(Math.sin(time + i) * 3)) % 36);
    const my = -6 - Math.floor(phase * 52);
    ctx.globalAlpha = (1 - phase) * 0.72;
    px(ctx, mx, my, 1, 1, i % 2 === 0 ? a : g);
  }
  ctx.globalAlpha = 1;

  // Telegraph attack wind-up charge glow on left (knight-facing) side
  if (windupRatio > 0.05) {
    ctx.save();
    ctx.globalAlpha = 0.25 + windupRatio * 0.55;
    const pulseR = 4 + Math.round(windupRatio * 5);
    px(ctx, -20 - Math.floor(pulseR / 2), -24 - Math.floor(pulseR / 2), pulseR, pulseR, a);
    px(ctx, -19, -23, 2, 2, bright);
    ctx.restore();
  }

  const armLift = windupRatio > 0 ? -Math.round(windupRatio * 7) : attackFlash > 0 ? 4 : 0;

  switch (def.id) {
    // 1. STAGE 10 — WHISPERING DARK FOREST: SYLVAN DREADWOOD (ANCIENT BRIAR COLOSSUS)
    case 'elder_briar_colossus': {
      // Gnarled root legs
      px(ctx, -14, -14, 7, 14, p);
      px(ctx, -17, -4, 4, 4, s);
      px(ctx, 5, -14, 7, 14, p);
      px(ctx, 11, -5, 5, 5, s);
      px(ctx, -6, -12, 12, 5, dark);

      // Colossal bark trunk & hollow emerald heart-core
      px(ctx, -13, -38 + breath, 26, 26, p);
      px(ctx, -10, -36 + breath, 4, 22, s);
      px(ctx, 6, -36 + breath, 5, 22, '#2F2018');
      px(ctx, -5, -31 + breath, 10, 12, dark);
      // Pulsing forest spirit core
      const corePulse = Math.sin(time * 4.5) > 0 ? bright : a;
      px(ctx, -3, -29 + breath, 6, 8, g);
      px(ctx, -2, -27 + breath, 4, 4, corePulse);

      // Mossy canopy shoulders
      px(ctx, -18, -42 + breath, 36, 7, s);
      px(ctx, -15, -45 + breath, 30, 5, '#2D6A4F');
      px(ctx, -12, -41 + breath, 4, 3, a);
      px(ctx, 8, -41 + breath, 5, 3, a);

      // Ancient bark head & glowing eyes
      px(ctx, -8, -50 + breath, 16, 11, p);
      px(ctx, -6, -47 + breath, 3, 2, a);
      px(ctx, 2, -47 + breath, 3, 2, a);
      px(ctx, -5, -47 + breath, 1, 1, bright);
      px(ctx, 3, -47 + breath, 1, 1, bright);
      px(ctx, -4, -43 + breath, 7, 2, dark);

      // Towering twisted briar antlers reaching -56 (~168px)
      px(ctx, -12, -55 + breath, 3, 7, p);
      px(ctx, -16, -56 + breath, 5, 3, p);
      px(ctx, -15, -54 + breath, 3, 2, a);
      px(ctx, 9, -55 + breath, 3, 7, p);
      px(ctx, 11, -56 + breath, 5, 3, p);
      px(ctx, 12, -54 + breath, 3, 2, a);
      px(ctx, -4, -56 + breath, 8, 4, s);
      px(ctx, -2, -57 + breath, 4, 2, a);

      // Massive left briar club arm (knight-facing) + right hanging vine arm
      px(ctx, -22, -34 + breath + armLift, 7, 18, p);
      px(ctx, -25, -24 + breath + armLift, 6, 11, s);
      px(ctx, -26, -22 + breath + armLift, 2, 3, a);
      px(ctx, -24, -15 + breath + armLift, 3, 2, a);
      // Right arm & swaying vines
      const vineSway = Math.round(Math.sin(time * 3) * 1.5);
      px(ctx, 13, -34 + breath, 6, 17, p);
      px(ctx, 16 + vineSway, -20 + breath, 2, 11, g);
      px(ctx, -16 - vineSway, -34 + breath, 2, 9, g);
      break;
    }

    // 2. STAGE 20 — UNDEAD WASTES: MARROWKING VAELOR (OSSUARY DREAD TITAN)
    case 'ossuary_dread_titan': {
      // Tattered crypt-lord robe & armored bone greaves
      px(ctx, -14, -15, 28, 15, s);
      px(ctx, -11, -14, 5, 14, p);
      px(ctx, 5, -14, 5, 14, p);
      px(ctx, -15, -4, 4, 4, dark);
      px(ctx, 11, -4, 4, 4, dark);

      // Massive exposed ribcage with burning necromantic soul furnace
      px(ctx, -12, -37 + breath, 24, 23, dark);
      px(ctx, -7, -33 + breath, 14, 15, s);
      px(ctx, -4, -30 + breath, 8, 9, g);
      px(ctx, -2, -28 + breath, 4, 5, a);
      // Bone ribs & spine
      px(ctx, -1, -37 + breath, 3, 22, p);
      for (let r = 0; r < 4; r++) {
        const ry = -34 + r * 5 + breath;
        px(ctx, -11, ry, 9, 2, p);
        px(ctx, 2, ry, 9, 2, p);
      }

      // Spiked bone pauldrons with violet soul flames
      px(ctx, -19, -41 + breath, 11, 7, p);
      px(ctx, 8, -41 + breath, 11, 7, p);
      px(ctx, -18, -45 + breath, 3, 4, a);
      px(ctx, 15, -45 + breath, 3, 4, a);

      // Towering horned skull & dread crown (-57 -> 171px)
      px(ctx, -8, -52 + breath, 16, 13, p);
      px(ctx, -6, -42 + breath, 12, 3, p);
      px(ctx, -5, -41 + breath, 2, 2, dark);
      px(ctx, -1, -41 + breath, 2, 2, dark);
      px(ctx, 3, -41 + breath, 2, 2, dark);
      // Hollow eye sockets with blazing violet fire
      px(ctx, -6, -48 + breath, 4, 3, dark);
      px(ctx, 2, -48 + breath, 4, 3, dark);
      px(ctx, -5, -47 + breath, 2, 2, a);
      px(ctx, 3, -47 + breath, 2, 2, a);
      px(ctx, -4, -47 + breath, 1, 1, bright);
      px(ctx, 4, -47 + breath, 1, 1, bright);
      // Obsidian & bone crown + curved horns
      px(ctx, -9, -54 + breath, 18, 3, dark);
      px(ctx, -8, -57 + breath, 3, 4, a);
      px(ctx, -1, -58 + breath, 3, 5, g);
      px(ctx, 6, -57 + breath, 3, 4, a);
      px(ctx, -13, -55 + breath, 4, 6, p);
      px(ctx, 9, -55 + breath, 4, 6, p);

      // Colossal Bone-Reaper Scythe on left side
      px(ctx, -20, -48 + breath + armLift, 3, 44, '#57534E');
      px(ctx, -27, -50 + breath + armLift, 11, 4, p);
      px(ctx, -30, -46 + breath + armLift, 6, 3, a);
      px(ctx, -31, -43 + breath + armLift, 3, 3, bright);
      // Right skeletal claw
      px(ctx, 14, -34 + breath, 5, 15, p);
      px(ctx, 15, -20 + breath, 4, 4, a);
      break;
    }

    // 3. STAGE 30 — SUNKEN CORAL ABYSS: CHARYBDIS PRIME (ABYSSAL CORAL KRAKEN)
    case 'abyssal_kraken_sovereign': {
      // Animated writhing tentacles sweeping along the seafloor
      const w1 = Math.round(Math.sin(time * 4) * 2);
      const w2 = Math.round(Math.cos(time * 3.5) * 2);
      // Front striking tentacle
      px(ctx, -24, -8 + armLift, 13, 5, p);
      px(ctx, -28, -13 + armLift + w1, 6, 8, p);
      px(ctx, -26, -11 + armLift + w1, 2, 2, a);
      px(ctx, -22, -6 + armLift, 2, 2, g);
      // Mid/back curling tentacles
      px(ctx, -15, -10, 8, 10, s);
      px(ctx, -5, -10, 10, 10, p);
      px(ctx, 6, -10, 10, 10, s);
      px(ctx, 14, -8 + w2, 10, 6, p);
      px(ctx, 21, -14 + w2, 4, 8, p);
      px(ctx, 17, -6 + w2, 2, 2, a);

      // Massive bulbous kraken torso & luminescent mantle
      px(ctx, -14, -39 + breath, 28, 30, p);
      px(ctx, -11, -37 + breath, 22, 24, s);
      px(ctx, -8, -33 + breath, 16, 16, p);
      // Glowing bioluminescent chevron patterns
      px(ctx, -6, -30 + breath, 12, 2, g);
      px(ctx, -4, -25 + breath, 8, 2, g);
      px(ctx, -3, -19 + breath, 6, 4, dark); // abyssal beak
      px(ctx, -2, -18 + breath, 4, 2, '#E2E8F0');

      // Four fierce glowing abyssal eyes
      px(ctx, -10, -34 + breath, 4, 3, a);
      px(ctx, 6, -34 + breath, 4, 3, a);
      px(ctx, -9, -33 + breath, 2, 1, bright);
      px(ctx, 7, -33 + breath, 2, 1, bright);
      px(ctx, -7, -29 + breath, 2, 2, g);
      px(ctx, 5, -29 + breath, 2, 2, g);

      // Towering bulbous kraken crown & jagged pink-coral reef spires (-58 -> 174px)
      px(ctx, -11, -50 + breath, 22, 13, p);
      px(ctx, -8, -54 + breath, 16, 6, s);
      // Branching bioluminescent coral crown
      px(ctx, -15, -55 + breath, 4, 11, a);
      px(ctx, -18, -57 + breath, 4, 4, a);
      px(ctx, -2, -59 + breath, 4, 10, a);
      px(ctx, -5, -56 + breath, 10, 3, g);
      px(ctx, 11, -55 + breath, 4, 11, a);
      px(ctx, 14, -58 + breath, 4, 5, a);
      break;
    }

    // 4. STAGE 40 — CLOCKWORK CITADEL: AETHELGARD MK-X (BRASS FOUNDRY BEHEMOTH)
    case 'chronogear_behemoth': {
      // Rotating brass gears mounted behind shoulders
      ctx.save();
      ctx.translate(10, -42 + breath);
      ctx.rotate(time * 1.4);
      px(ctx, -9, -2, 18, 4, p);
      px(ctx, -2, -9, 4, 18, p);
      px(ctx, -6, -6, 12, 12, s);
      px(ctx, -3, -3, 6, 6, a);
      ctx.restore();

      ctx.save();
      ctx.translate(-11, -40 + breath);
      ctx.rotate(-time * 1.8);
      px(ctx, -7, -2, 14, 4, p);
      px(ctx, -2, -7, 4, 14, p);
      px(ctx, -4, -4, 8, 8, s);
      ctx.restore();

      // Twin smokestacks + rising steam puffs (-59 -> 177px)
      px(ctx, -11, -56 + breath, 4, 12, s);
      px(ctx, 7, -56 + breath, 4, 12, s);
      const puffY = Math.floor((time * 7) % 6);
      ctx.globalAlpha = 0.7;
      px(ctx, -12, -59 - puffY, 5, 3, '#E2E8F0');
      px(ctx, 7, -58 - ((puffY + 3) % 6), 5, 3, '#CBD5E1');
      ctx.globalAlpha = 1;

      // Heavy hydraulic piston legs
      px(ctx, -13, -16, 9, 16, s);
      px(ctx, -11, -14, 5, 10, p);
      px(ctx, 4, -16, 9, 16, s);
      px(ctx, 6, -14, 5, 10, p);
      px(ctx, -15, -3, 12, 3, dark);
      px(ctx, 3, -3, 12, 3, dark);

      // Armored brass boiler chest + molten furnace grate
      px(ctx, -15, -40 + breath, 30, 25, p);
      px(ctx, -13, -38 + breath, 26, 21, s);
      px(ctx, -8, -34 + breath, 16, 13, '#F97316');
      px(ctx, -6, -32 + breath, 12, 9, a);
      // Iron grate bars across furnace
      px(ctx, -8, -30 + breath, 16, 2, dark);
      px(ctx, -8, -25 + breath, 16, 2, dark);
      px(ctx, -1, -34 + breath, 2, 13, dark);

      // Domed brass automaton head & glowing cyan optical lens
      px(ctx, -8, -51 + breath, 16, 11, p);
      px(ctx, -6, -54 + breath, 12, 4, s);
      px(ctx, -6, -47 + breath, 12, 4, dark);
      px(ctx, -4, -46 + breath, 8, 2, '#38BDF8');
      px(ctx, -2, -46 + breath, 3, 2, bright);

      // Oversized left piston siege-hammer arm
      px(ctx, -23, -36 + breath + armLift, 8, 18, p);
      px(ctx, -27, -23 + breath + armLift, 11, 10, s);
      px(ctx, -26, -21 + breath + armLift, 9, 3, a);
      // Right armored shield gauntlet
      px(ctx, 15, -35 + breath, 7, 17, p);
      px(ctx, 16, -22 + breath, 6, 7, s);
      break;
    }

    // 5. STAGE 50 — ASTRAL PLANE: AURELION (ASTRAL CONSTELLATION ARCHON)
    case 'celestial_seraph_archon': {
      // Rotating dual celestial constellation rings behind torso
      ctx.save();
      ctx.strokeStyle = a;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -31 + breath, 22, 9, Math.sin(time * 1.4) * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, -31 + breath, 19, 7, -Math.sin(time * 1.4) * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Six sweeping astral wings (left & right tiered feathers)
      const wingFlap = Math.round(Math.sin(time * 3.2) * 2);
      for (let tier = 0; tier < 3; tier++) {
        const wy = -46 + tier * 10 + breath + (tier === 0 ? -wingFlap : wingFlap);
        const ww = 16 - tier * 2;
        px(ctx, -10 - ww, wy, ww, 6, p);
        px(ctx, -9 - ww, wy + 1, ww - 2, 2, a);
        px(ctx, 10, wy, ww, 6, p);
        px(ctx, 11, wy + 1, ww - 2, 2, a);
      }

      // Radiant hovering star-robe & armored torso
      px(ctx, -9, -43 + breath, 18, 30, s);
      px(ctx, -7, -41 + breath, 14, 24, p);
      px(ctx, -4, -13 + breath, 8, 8, a);
      // Star-nebula core
      px(ctx, -3, -34 + breath, 6, 8, a);
      px(ctx, -2, -32 + breath, 4, 4, bright);

      // Sovereign astral helm & towering golden halo (-59 -> 177px)
      px(ctx, -6, -52 + breath, 12, 9, '#E0E7FF');
      px(ctx, -4, -49 + breath, 8, 3, s);
      px(ctx, -2, -48 + breath, 4, 1, bright);
      px(ctx, -9, -56 + breath, 18, 2, '#FDE047');
      px(ctx, -5, -59 + breath, 10, 2, bright);

      // Floating astral blade on left
      px(ctx, -22, -40 + breath + armLift, 3, 22, a);
      px(ctx, -21, -43 + breath + armLift, 1, 26, bright);
      break;
    }

    // 6. STAGE 60 — SHATTERED CRYSTAL CAVERNS: VESPERA (SHATTERED PRISM LEVIATHAN)
    case 'prismatic_geode_wyrm': {
      // Heavy faceted crystal legs
      px(ctx, -13, -15, 8, 15, s);
      px(ctx, -11, -13, 4, 11, p);
      px(ctx, 5, -15, 8, 15, s);
      px(ctx, 7, -13, 4, 11, p);

      // Jagged dorsal crystal spire crown rising to -59 (177px)
      px(ctx, -15, -49 + breath, 5, 16, p);
      px(ctx, -14, -52 + breath, 3, 5, a);
      px(ctx, -5, -57 + breath, 10, 20, p);
      px(ctx, -3, -60 + breath, 6, 7, a);
      px(ctx, -1, -60 + breath, 2, 4, bright);
      px(ctx, 10, -51 + breath, 6, 17, p);
      px(ctx, 12, -55 + breath, 3, 6, a);

      // Colossal crystalline torso & glowing diamond geode heart
      px(ctx, -14, -39 + breath, 28, 25, p);
      px(ctx, -11, -36 + breath, 22, 19, s);
      px(ctx, -6, -33 + breath, 12, 12, a);
      px(ctx, -3, -30 + breath, 6, 6, bright);
      // Facet highlights
      px(ctx, -13, -37 + breath, 3, 18, '#C084FC');
      px(ctx, 10, -37 + breath, 3, 18, a);

      // Crystalline helm-head & glowing diamond visor
      px(ctx, -7, -48 + breath, 14, 9, s);
      px(ctx, -5, -45 + breath, 10, 3, a);
      px(ctx, -3, -44 + breath, 6, 1, bright);

      // Floating orbiting prism shards & crushing crystal fist
      const orbY = Math.round(Math.sin(time * 4) * 3);
      px(ctx, -23, -33 + breath + armLift, 8, 17, p);
      px(ctx, -25, -24 + breath + armLift, 6, 9, a);
      px(ctx, -22, -48 + orbY, 4, 7, a);
      px(ctx, 16, -36 + breath, 7, 16, p);
      px(ctx, 20, -46 - orbY, 4, 7, '#E879F9');
      break;
    }

    // 7. STAGE 70 — BLIGHTED PLAGUE BOG: MALAKOR (BLIGHTMIRE HYDRA BEHEMOTH)
    case 'pestilence_hydra_sovereign': {
      // Bubbling toxic mire base
      px(ctx, -20, -6, 40, 6, s);
      px(ctx, -17, -4, 34, 2, g);

      // Massive bog-scale body with pulsing venomous pustules
      px(ctx, -15, -29 + breath, 30, 24, p);
      px(ctx, -12, -26 + breath, 24, 18, s);
      const pustuleGlow = Math.sin(time * 5) > 0 ? a : g;
      px(ctx, -9, -22 + breath, 5, 4, pustuleGlow);
      px(ctx, 3, -24 + breath, 6, 5, pustuleGlow);
      px(ctx, -2, -15 + breath, 5, 4, a);

      // Three swaying serpentine hydra necks & fanged heads (up to -58 -> 174px!)
      const swayL = Math.round(Math.sin(time * 3.1) * 2);
      const swayC = Math.round(Math.cos(time * 2.7) * 2);
      const swayR = Math.round(Math.sin(time * 3.5 + 1.5) * 2);

      // Left striking head (lunges with armLift)
      px(ctx, -16 + swayL, -46 + armLift, 6, 20, p);
      px(ctx, -23 + swayL, -50 + armLift, 11, 8, p);
      px(ctx, -24 + swayL, -45 + armLift, 7, 3, a); // acidic jaws
      px(ctx, -19 + swayL, -48 + armLift, 2, 2, bright);

      // Center towering apex head (-58)
      px(ctx, -3 + swayC, -52 + breath, 7, 25, p);
      px(ctx, -9 + swayC, -57 + breath, 13, 9, p);
      px(ctx, -5 + swayC, -59 + breath, 6, 3, a); // toxic crest
      px(ctx, -10 + swayC, -51 + breath, 8, 3, a);
      px(ctx, -6 + swayC, -55 + breath, 2, 2, '#FEF08A');

      // Right head
      px(ctx, 9 + swayR, -45 + breath, 6, 19, p);
      px(ctx, 7 + swayR, -50 + breath, 11, 8, p);
      px(ctx, 5 + swayR, -45 + breath, 6, 3, g);
      px(ctx, 9 + swayR, -48 + breath, 2, 2, a);

      // Dripping venom droplets
      const drip = Math.floor((time * 14) % 14);
      px(ctx, -21 + swayL, -42 + armLift + drip, 2, 3, a);
      px(ctx, -7 + swayC, -48 + ((drip + 6) % 14), 2, 3, g);
      break;
    }

    // 8. STAGE 80 — CRIMSON BLOODMOON KEEP: LORD CARMINE (BLOODMOON DREAD SOVEREIGN)
    case 'bloodmoon_nosferatu_lord': {
      // Giant glowing Crimson Bloodmoon halo behind the sovereign (-59 -> 177px)
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = '#9F1239';
      ctx.beginPath();
      ctx.arc(0, -42 + breath, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.arc(0, -42 + breath, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Enormous tattered gothic vampire bat wings
      const flap = Math.round(Math.sin(time * 2.8) * 2);
      px(ctx, -27, -45 + breath + flap, 17, 14, s);
      px(ctx, -29, -49 + breath + flap, 8, 5, p);
      px(ctx, -25, -31 + breath + flap, 4, 6, s);
      px(ctx, -17, -31 + breath + flap, 4, 5, s);
      px(ctx, 10, -45 + breath + flap, 17, 14, s);
      px(ctx, 21, -49 + breath + flap, 8, 5, p);
      px(ctx, 21, -31 + breath + flap, 4, 6, s);
      px(ctx, 13, -31 + breath + flap, 4, 5, s);

      // Tall aristocratic crimson cloak & obsidian armor
      px(ctx, -11, -38 + breath, 22, 35, s);
      px(ctx, -8, -36 + breath, 16, 26, p);
      px(ctx, -4, -34 + breath, 8, 12, '#0F172A');
      px(ctx, -2, -31 + breath, 4, 5, a); // ruby chest jewel

      // High-collared vampiric shoulders & pale crowned head
      px(ctx, -13, -44 + breath, 26, 7, p);
      px(ctx, -6, -52 + breath, 12, 10, '#F1F5F9');
      px(ctx, -5, -48 + breath, 3, 2, g);
      px(ctx, 2, -48 + breath, 3, 2, g);
      px(ctx, -4, -48 + breath, 1, 1, bright);
      px(ctx, 3, -48 + breath, 1, 1, bright);
      // Jagged crimson-gold sovereign crown (-58)
      px(ctx, -7, -55 + breath, 14, 3, '#FDE047');
      px(ctx, -7, -58 + breath, 2, 4, a);
      px(ctx, -1, -59 + breath, 2, 5, g);
      px(ctx, 5, -58 + breath, 2, 4, a);

      // Crimson claw & floating blood-orb weapon on left
      px(ctx, -18, -32 + breath + armLift, 7, 10, s);
      px(ctx, -23, -34 + breath + armLift, 6, 6, g);
      px(ctx, -21, -32 + breath + armLift, 2, 2, bright);
      break;
    }

    // 9. STAGE 90 — SHATTERED CHRONO FOUNDRY: CHRONOS PRIME (SHATTERED HOURGLASS COLOSSUS)
    case 'temporal_pendulum_colossus': {
      // Fractured Roman clock-face halo behind head (-60 -> 180px)
      ctx.save();
      ctx.strokeStyle = a;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -45 + breath, 14, 0, Math.PI * 2);
      ctx.stroke();
      // Rotating clock hands inside halo
      ctx.strokeStyle = bright;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -45 + breath);
      ctx.lineTo(Math.cos(time * 2) * 11, -45 + breath + Math.sin(time * 2) * 11);
      ctx.moveTo(0, -45 + breath);
      ctx.lineTo(Math.cos(time * 0.4) * 8, -45 + breath + Math.sin(time * 0.4) * 8);
      ctx.stroke();
      ctx.restore();

      // Swinging golden pendulum below floating hourglass body
      const pendX = Math.round(Math.sin(time * 2.6) * 10);
      px(ctx, pendX - 1, -14 + breath, 2, 11, p);
      px(ctx, pendX - 4, -7 + breath, 8, 6, g);
      px(ctx, pendX - 2, -5 + breath, 4, 2, bright);

      // Colossal Hourglass Torso with animated falling golden sands
      px(ctx, -14, -40 + breath, 28, 4, p); // top brass cap
      px(ctx, -11, -36 + breath, 22, 9, s);
      px(ctx, -8, -34 + breath, 16, 6, a); // top sand chamber
      px(ctx, -4, -27 + breath, 8, 5, p); // pinched waist
      px(ctx, -1, -26 + breath, 2, 11, bright); // falling sand stream
      px(ctx, -11, -22 + breath, 22, 9, s);
      px(ctx, -7, -18 + breath, 14, 5, g); // bottom sand mound
      px(ctx, -14, -14 + breath, 28, 4, p); // bottom brass base

      // Crowned Archon Visor Head
      px(ctx, -7, -51 + breath, 14, 11, s);
      px(ctx, -5, -48 + breath, 10, 3, a);
      px(ctx, -3, -47 + breath, 6, 1, bright);
      px(ctx, -5, -55 + breath, 10, 4, p);

      // Floating Clock-Hand Greatswords
      px(ctx, -23, -43 + breath + armLift, 4, 28, p);
      px(ctx, -22, -45 + breath + armLift, 2, 26, a);
      px(ctx, 18, -39 + breath, 4, 24, p);
      px(ctx, 19, -41 + breath, 2, 22, '#38BDF8');
      break;
    }

    // 10. STAGE 100 — ETERNAL ECLIPSE THRONE: SOL-UMBRA (ETERNAL ECLIPSE SOVEREIGN)
    case 'eclipse_omega_sovereign': {
      // Towering Solar Eclipse Corona Disc behind the sovereign (-60 -> 180px!)
      ctx.save();
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -40 + breath, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#07070C';
      ctx.beginPath();
      ctx.arc(0, -40 + breath, 16, 0, Math.PI * 2);
      ctx.fill();
      // Dual counter-rotating cosmic rings
      ctx.strokeStyle = a;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -34 + breath, 26, 9, Math.sin(time * 1.6) * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, -34 + breath, 23, 7, -Math.sin(time * 1.6) * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Regal obsidian-and-indigo sovereign armor & mantle
      px(ctx, -13, -39 + breath, 26, 33, s);
      px(ctx, -10, -37 + breath, 20, 27, p);
      // Golden eclipse filigree down chest
      px(ctx, -2, -36 + breath, 4, 24, g);
      px(ctx, -7, -31 + breath, 14, 3, a);
      px(ctx, -4, -32 + breath, 8, 5, '#07070C');
      px(ctx, -2, -31 + breath, 4, 3, bright);

      // Towering crowned obsidian sovereign helm
      px(ctx, -7, -51 + breath, 14, 12, '#07070C');
      px(ctx, -5, -47 + breath, 10, 3, a);
      px(ctx, -3, -46 + breath, 6, 1, bright);
      // Blazing five-point eclipse crown
      px(ctx, -9, -54 + breath, 18, 3, g);
      px(ctx, -9, -58 + breath, 2, 4, a);
      px(ctx, -4, -59 + breath, 2, 5, bright);
      px(ctx, 2, -59 + breath, 2, 5, bright);
      px(ctx, 7, -58 + breath, 2, 4, a);
      px(ctx, -1, -60 + breath, 2, 6, bright);

      // Colossal Umbral Eclipse Greatsword on left side
      px(ctx, -22, -50 + breath + armLift, 6, 44, '#09090B');
      px(ctx, -21, -49 + breath + armLift, 4, 42, s);
      px(ctx, -20, -48 + breath + armLift, 2, 40, a);
      px(ctx, -25, -20 + breath + armLift, 12, 3, g);
      break;
    }
  }

  // Heavy impact shockwave along the ground when the boss lands a strike!
  if (attackFlash > 0) {
    const progress = 1 - Math.min(1, attackFlash / 0.34);
    const waveX = -16 - Math.floor(progress * 22);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress);
    px(ctx, waveX, -12, 4, 12, a);
    px(ctx, waveX - 2, -8, 3, 8, bright);
    px(ctx, waveX - 5, -3, 12, 3, g);
    ctx.restore();
  }

  ctx.restore();
}
