import React, { useEffect, useRef } from 'react';
import { bnFormat, bnRatio } from '../game/bigNumber';
import {
  ARMOR_TIERS,
  getBiomeForStage,
  getCritTierVisual,
  SWORD_TIERS,
} from '../game/gameData';
import { drawGiganticBiomeBoss } from '../game/giganticBossRenderer';
import { getXpRequired, LiveSimulationState } from '../game/idleEngine';
import {
  drawBiomeGroundAndProps,
  drawHeroKnight,
  drawLootChest,
  drawManaSpecialWave,
  drawPixelEnemy,
  drawProjectile,
} from '../game/pixelSpriteEngine';

interface TaskbarOverlayCanvasProps {
  simRef: React.MutableRefObject<LiveSimulationState>;
  overlayHeight: 100 | 200;
  showPassthroughMask: boolean;
  onWidthChange: (w: number) => void;
  onOverlayClick: () => void;
}

/**
 * Renders the transparent Windows desktop overlay bar anchored flush directly above
 * the Windows 11 taskbar strip: 100px tall normally, expanding up to 200px tall
 * exclusively to accommodate Gigantic Biome Bosses every 10 stages.
 */
export const TaskbarOverlayCanvas: React.FC<TaskbarOverlayCanvasProps> = ({
  simRef,
  overlayHeight,
  showPassthroughMask,
  onWidthChange,
  onOverlayClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heightRef = useRef<100 | 200>(overlayHeight);
  heightRef.current = overlayHeight;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const w = Math.max(640, Math.floor(el.clientWidth));
      const h = heightRef.current;
      if (canvasRef.current && (canvasRef.current.width !== w || canvasRef.current.height !== h)) {
        canvasRef.current.width = w;
        canvasRef.current.height = h;
      }
      onWidthChange(w);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [onWidthChange, overlayHeight]);

  useEffect(() => {
    let rafId = 0;

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const targetH = heightRef.current;
        if (canvas.height !== targetH) {
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const st = simRef.current;
          const w = canvas.width;
          const h = canvas.height;
          const groundY = h - 16;
          const yOffset = h - 100; // 0 in 100px mode, +100 in 200px gigantic boss mode
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, w, h);

          // Subtle micro-shake when a Gigantic Boss lands a heavy blow
          const shakeX =
            st.bossImpactShake > 0
              ? Math.round(Math.sin(st.time * 95) * (st.bossImpactShake / 0.22) * 3)
              : 0;

          ctx.save();
          if (shakeX !== 0) {
            ctx.translate(shakeX, 0);
          }

          // Optional click-through mask visualizer mirroring Godot's window_set_mouse_passthrough()
          if (showPassthroughMask) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.fillRect(0, 0, w, groundY - 40);
            ctx.fillStyle = 'rgba(217, 155, 38, 0.24)';
            ctx.fillRect(0, groundY - 2, w, 18);
            ctx.strokeStyle = '#D99B26';
            ctx.lineWidth = 1;
            ctx.strokeRect(Math.floor(st.heroX - 6), groundY - 42, 42, 44);
            if (h === 200) {
              ctx.save();
              ctx.setLineDash([5, 4]);
              ctx.strokeStyle = 'rgba(240, 184, 73, 0.65)';
              ctx.beginPath();
              ctx.moveTo(0, 100.5);
              ctx.lineTo(w, 100.5);
              ctx.stroke();
              ctx.restore();
            }
          }

          const biome = getBiomeForStage(st.snapshot.stage);

          // 1. Multi-Layer Parallax Environment & 16px Textured Ground Strip (stays within bottom 100px)
          drawBiomeGroundAndProps(
            ctx,
            w,
            h,
            biome,
            st.scrollOffset,
            st.snapshot.stage,
            st.time
          );

          // 2. Loot Chests
          for (const chest of st.chests) {
            drawLootChest(ctx, chest.x, groundY, chest.isGilded, chest.opened, st.time);
          }

          // 3. Escalating Biome Enemies + Towering 200px Gigantic Biome Boss
          let aliveGiganticBoss = null as (typeof st.enemies)[number] | null;
          for (const enemy of st.enemies) {
            if (enemy.dead) continue;
            if (enemy.isGiganticBoss && enemy.giganticBossDef) {
              aliveGiganticBoss = enemy;
              const inDuel = enemy.x - st.heroX <= 64;
              const windupRatio =
                inDuel && enemy.attackCooldown <= 0.45
                  ? Math.max(0, Math.min(1, 1 - enemy.attackCooldown / 0.45))
                  : 0;
              drawGiganticBiomeBoss(
                ctx,
                enemy.x,
                groundY,
                enemy.giganticBossDef,
                st.time,
                enemy.hitFlashTimer > 0,
                windupRatio,
                enemy.bossAttackFlash ?? 0,
                bnRatio(enemy.hp, enemy.maxHp)
              );
              if (showPassthroughMask) {
                const bh = enemy.giganticBossDef.heightPx;
                ctx.strokeStyle = '#F0B849';
                ctx.lineWidth = 1;
                ctx.strokeRect(Math.floor(enemy.x - 66), Math.floor(groundY - bh), 132, bh);
              }
            } else {
              drawPixelEnemy(
                ctx,
                enemy.x,
                groundY,
                enemy.def,
                enemy.isMiniBoss,
                enemy.isBoss,
                st.time,
                enemy.hitFlashTimer > 0,
                bnRatio(enemy.hp, enemy.maxHp)
              );
            }
          }

          // 4. Ranged Enemy Projectiles
          for (const proj of st.projectiles) {
            drawProjectile(ctx, proj.x, proj.y + yOffset, proj.type, st.time);
          }

          // 5. Detailed Knight (10 Armor Plates + 30 Swords + Forge Glow)
          const armor = ARMOR_TIERS[st.snapshot.armorTier] ?? ARMOR_TIERS[0];
          const sword = SWORD_TIERS[st.snapshot.swordTier] ?? SWORD_TIERS[0];
          const armorLv = st.snapshot.armorInventory[st.snapshot.armorTier]?.level ?? 0;
          const swordLv = st.snapshot.swordInventory[st.snapshot.swordTier]?.level ?? 0;
          const shieldRatio =
            st.derived.maxShield.m > 0 ? bnRatio(st.heroShield, st.derived.maxShield) : 0;

          drawHeroKnight(
            ctx,
            st.heroX,
            groundY,
            armor,
            sword,
            st.heroAnim,
            st.heroAnimTime,
            st.time,
            shieldRatio,
            st.heroHitFlash > 0,
            1.65,
            armorLv,
            swordLv
          );

          // 6. Auto-Firing Sword-Element Mana Special Waves (visibly attenuate as they pierce)
          for (const wave of st.manaWaves) {
            drawManaSpecialWave(
              ctx,
              wave.x,
              groundY,
              wave.primaryColor,
              wave.secondaryColor,
              st.time,
              wave.currentPowerRatio
            );
          }

          // Hero Overhead Compact HP & Mana Gauges (clearly visible in bottom 100px space)
          const hpRatio = bnRatio(st.heroHp, st.derived.maxHp);
          const manaRatio = Math.max(0, Math.min(1, st.heroMana / Math.max(1, st.derived.maxMana)));
          const xpRatio = bnRatio(st.snapshot.xp, getXpRequired(st.snapshot.level));

          if (st.heroDeathTimer <= 0) {
            const hbX = Math.floor(st.heroX - 2);
            const hbY = groundY - 45;
            // HP bar
            ctx.fillStyle = 'rgba(14, 18, 24, 0.85)';
            ctx.fillRect(hbX, hbY, 26, 4);
            ctx.fillStyle = hpRatio > 0.35 ? '#10B981' : '#EF4444';
            ctx.fillRect(hbX + 1, hbY + 1, Math.max(1, Math.floor(24 * hpRatio)), 2);
            // Internal Mana Special Gauge directly below HP bar
            ctx.fillStyle = 'rgba(14, 18, 24, 0.85)';
            ctx.fillRect(hbX, hbY + 4, 26, 3);
            ctx.fillStyle = manaRatio > 0.85 ? '#7DD3FC' : '#38BDF8';
            ctx.fillRect(hbX + 1, hbY + 5, Math.floor(24 * manaRatio), 1);
          }

          // 7. Floating pixel combat numbers (Crit-Tier Color Ladder & Dynamic Scale)
          ctx.textBaseline = 'top';
          for (const ft of st.floatingTexts) {
            const tier = ft.critTier ?? 0;
            const vis = tier > 0 ? getCritTierVisual(tier, st.time) : null;
            const fontSize = vis ? vis.fontSize : 10;
            const drawColor = vis && vis.prismatic ? vis.color : ft.color;
            ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
            ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
            const tx = Math.floor(ft.x);
            const ty = Math.max(4, Math.floor(ft.y + yOffset));
            if (tier >= 2) {
              ctx.lineWidth = tier >= 4 ? 2.5 : 2;
              ctx.strokeStyle = '#07090E';
              ctx.strokeText(ft.text, tx, ty);
            } else {
              ctx.fillStyle = '#090C10';
              ctx.fillText(ft.text, tx + 1, ty + 1);
            }
            ctx.fillStyle = drawColor;
            ctx.fillText(ft.text, tx, ty);
          }
          ctx.globalAlpha = 1;

          ctx.restore(); // End micro-shake transform so HUD stays crisp

          // 8. Gigantic Biome Boss Health Bar HUD (top-center of the 200px sky, never overlapping the boss)
          if (aliveGiganticBoss && aliveGiganticBoss.giganticBossDef && h >= 180) {
            const bdef = aliveGiganticBoss.giganticBossDef;
            const bRatio = bnRatio(aliveGiganticBoss.hp, aliveGiganticBoss.maxHp);
            const barW = Math.min(420, Math.max(240, Math.floor(w * 0.44)));
            // Keep clear of the boss sprite positioned around w - 138
            const maxLeft = Math.max(12, Math.floor(aliveGiganticBoss.x - 86 - barW));
            const barX = Math.max(12, Math.min(Math.floor((w - barW) / 2), maxLeft));
            const barY = 10;

            ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
            ctx.fillRect(barX, barY, barW, 30);
            ctx.strokeStyle = bdef.glowColor;
            ctx.lineWidth = 1;
            ctx.strokeRect(barX + 0.5, barY + 0.5, barW - 1, 29);

            // Title & numerical HP readout (non-hue-only affordance)
            ctx.textBaseline = 'top';
            ctx.font = '700 10px "JetBrains Mono", monospace';
            const titleText = `STG ${st.snapshot.stage} BOSS · ${bdef.name.toUpperCase()} — ${bdef.title}`;
            const hpLabel = `${bnFormat(aliveGiganticBoss.hp, 1)} / ${bnFormat(aliveGiganticBoss.maxHp, 1)} (${Math.ceil(bRatio * 100)}%)`;
            const hpLabelW = ctx.measureText(hpLabel).width;

            ctx.fillStyle = bdef.accentColor;
            ctx.fillText(titleText, barX + 8, barY + 4, Math.max(80, barW - hpLabelW - 22));
            ctx.fillStyle = '#F8FAFC';
            ctx.fillText(hpLabel, barX + barW - hpLabelW - 8, barY + 4);

            // Boss HP fill bar
            const trackX = barX + 8;
            const trackY = barY + 18;
            const trackW = barW - 16;
            ctx.fillStyle = 'rgba(2, 6, 12, 0.9)';
            ctx.fillRect(trackX, trackY, trackW, 7);
            const fillW = Math.max(2, Math.floor(trackW * Math.max(0, Math.min(1, bRatio))));
            const hpGrad = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
            hpGrad.addColorStop(0, '#DC2626');
            hpGrad.addColorStop(0.65, bdef.glowColor);
            hpGrad.addColorStop(1, bdef.accentColor);
            ctx.fillStyle = hpGrad;
            ctx.fillRect(trackX, trackY, fillW, 7);
            // Subtle glossy top highlight
            ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.fillRect(trackX, trackY, fillW, 2);
          }

          // Stage progress 2px gold line along bottom edge
          const stagePct = Math.max(0, Math.min(1, st.heroX / Math.max(1, w - 28)));
          ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
          ctx.fillRect(0, h - 2, w, 2);
          ctx.fillStyle = biome.hudAccent;
          ctx.fillRect(0, h - 2, Math.floor(w * stagePct), 2);

          // Compact right-corner telemetry strip embedded cleanly into the 16px ground lip
          const hudText = `STG ${st.snapshot.stage} · ${biome.name.toUpperCase()} · LV ${st.snapshot.level} · HP ${bnFormat(st.heroHp, 0)} · MP ${Math.floor(manaRatio * 100)}% · XP ${Math.floor(xpRatio * 100)}%`;
          ctx.font = '600 10px "JetBrains Mono", monospace';
          const textW = ctx.measureText(hudText).width;
          ctx.fillStyle = 'rgba(14, 18, 24, 0.84)';
          ctx.fillRect(w - textW - 16, h - 15, textW + 12, 12);
          ctx.fillStyle = '#F1F5F9';
          ctx.fillText(hudText, w - textW - 10, h - 14);
        }
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [simRef, showPassthroughMask]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full select-none overflow-hidden ${
        overlayHeight === 200 ? 'h-[200px]' : 'h-[100px]'
      }`}
      title="Click the ground strip or knight to open Hero & Stage Summary"
    >
      <canvas
        ref={canvasRef}
        height={overlayHeight}
        onClick={onOverlayClick}
        className={`pixelated block w-full cursor-pointer ${
          overlayHeight === 200 ? 'h-[200px]' : 'h-[100px]'
        }`}
      />
      {showPassthroughMask && (
        <div className="pointer-events-none absolute top-1.5 left-2.5 flex items-center gap-3 text-[10px] font-mono text-sky-200 bg-[#0E1218]/85 px-2.5 py-0.5 border border-sky-400/35">
          <span>
            {overlayHeight === 200
              ? '200px Boss Expansion (100px Standard Limit Dashed)'
              : 'Upper Sky (100px Bar): Click-Through (mouse_passthrough excluded)'}
          </span>
          <span className="text-[#D99B26]">·</span>
          <span className="text-[#F0B849]">Gold Polygon: Interactive Ground, Hero &amp; Boss</span>
        </div>
      )}
    </div>
  );
};
