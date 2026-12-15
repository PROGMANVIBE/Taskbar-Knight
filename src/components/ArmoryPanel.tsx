import React, { useEffect, useRef, useState } from 'react';
import { Hammer, Sparkles } from 'lucide-react';
import {
  ARMOR_TIERS,
  getArmorDefense,
  getArmorHpMultiplier,
  getGearDropProbabilities,
  getSwordDamageMultiplier,
  MAX_FORGE_LEVEL,
  SWORD_TIERS,
} from '../game/gameData';
import { LiveSimulationState } from '../game/idleEngine';
import {
  HeroAnimState,
  renderHeroPreviewCanvas,
  renderSwordPreviewCanvas,
} from '../game/pixelSpriteEngine';

interface ArmoryPanelProps {
  sim: LiveSimulationState;
  onEquipArmor: (tier: number) => void;
  onEquipSword: (tier: number) => void;
  onSacrificeDuplicate: (kind: 'armor' | 'sword', tier: number, all?: boolean) => void;
  onToggleAutoFuse: () => void;
}

const ANIM_MODES: { id: HeroAnimState; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk', label: 'Walk' },
  { id: 'attack', label: 'Attack' },
  { id: 'open_chest', label: 'Chest' },
  { id: 'death', label: 'Death' },
];

// Single shared RAF loop for all SwordThumb canvases (prevents 30 concurrent RAF timers)
const swordThumbRegistry = new Map<HTMLCanvasElement, { tier: number; forgeLevel: number }>();
let sharedThumbRaf = 0;

function runSharedThumbLoop(now: number) {
  if (swordThumbRegistry.size === 0) {
    sharedThumbRaf = 0;
    return;
  }
  const t = now / 1000;
  for (const [canvas, cfg] of swordThumbRegistry.entries()) {
    renderSwordPreviewCanvas(canvas, cfg.tier, t, cfg.forgeLevel);
  }
  sharedThumbRaf = requestAnimationFrame(runSharedThumbLoop);
}

const SwordThumb: React.FC<{ tier: number; forgeLevel: number }> = ({
  tier,
  forgeLevel,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    swordThumbRegistry.set(canvas, { tier, forgeLevel });
    if (!sharedThumbRaf) {
      sharedThumbRaf = requestAnimationFrame(runSharedThumbLoop);
    }
    return () => {
      swordThumbRegistry.delete(canvas);
      if (swordThumbRegistry.size === 0 && sharedThumbRaf) {
        cancelAnimationFrame(sharedThumbRaf);
        sharedThumbRaf = 0;
      }
    };
  }, [tier, forgeLevel]);

  return (
    <canvas
      ref={ref}
      width={68}
      height={36}
      className="pixelated shrink-0 bg-[#0E1218] rounded border border-white/[0.06]"
    />
  );
};

export const ArmoryPanel: React.FC<ArmoryPanelProps> = ({
  sim,
  onEquipArmor,
  onEquipSword,
  onSacrificeDuplicate,
  onToggleAutoFuse,
}) => {
  const [previewArmor, setPreviewArmor] = useState(sim.snapshot.armorTier);
  const [previewSword, setPreviewSword] = useState(sim.snapshot.swordTier);
  const [previewAnim, setPreviewAnim] = useState<HeroAnimState>('attack');
  const [tab, setTab] = useState<'armor' | 'swords'>('armor');
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const snap = sim.snapshot;
  const safePreviewArmor = Math.max(0, Math.min(ARMOR_TIERS.length - 1, previewArmor));
  const safePreviewSword = Math.max(0, Math.min(SWORD_TIERS.length - 1, previewSword));
  const armorSlot = snap.armorInventory[safePreviewArmor] ?? {
    owned: false,
    level: 0,
    duplicates: 0,
  };
  const swordSlot = snap.swordInventory[safePreviewSword] ?? {
    owned: false,
    level: 0,
    duplicates: 0,
  };

  useEffect(() => {
    let raf = 0;
    const render = (now: number) => {
      if (heroCanvasRef.current) {
        renderHeroPreviewCanvas(
          heroCanvasRef.current,
          safePreviewArmor,
          safePreviewSword,
          previewAnim,
          now / 1000,
          armorSlot.level,
          swordSlot.level
        );
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [safePreviewArmor, safePreviewSword, previewAnim, armorSlot.level, swordSlot.level]);

  const ownedArmors = ARMOR_TIERS.filter((a) => snap.armorInventory[a.tier]?.owned).length;
  const ownedSwords = SWORD_TIERS.filter((s) => snap.swordInventory[s.tier]?.owned).length;
  const armorDropOdds = getGearDropProbabilities('armor', snap.stage, sim.derived.lootLuckBonus);
  const swordDropOdds = getGearDropProbabilities('sword', snap.stage, sim.derived.lootLuckBonus);
  const activeArmorDef = ARMOR_TIERS[safePreviewArmor];
  const activeSwordDef = SWORD_TIERS[safePreviewSword];

  const formatDropOdds = (prob: number | undefined): string => {
    if (prob === undefined) return 'Locked';
    const pct = prob * 100;
    return pct >= 10 ? `${pct.toFixed(1)}%` : `${pct.toFixed(2)}%`;
  };

  return (
    <div className="flex flex-col h-full min-h-0 gap-4">
      {/* Top Strip: Forge Header & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch shrink-0">
        {/* Live Procedural Sprite & Forge Gleam Preview */}
        <div className="lg:col-span-5 bg-[#171D26] border border-white/[0.08] rounded-lg p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-[var(--font-display)] text-base font-semibold text-[#F1F5F9]">
                Armory &amp; Sacrifice Forge
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {activeArmorDef.name} +{armorSlot.level} · {activeSwordDef.name} +{swordSlot.level}
              </p>
            </div>
            <button
              onClick={onToggleAutoFuse}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                snap.autoFuseDuplicates
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/[0.1] bg-[#0E1218] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto-Fuse: {snap.autoFuseDuplicates ? 'On' : 'Off'}</span>
            </button>
          </div>

          <div className="my-3 flex items-center justify-center bg-[#0E1218] border border-white/[0.06] rounded-md py-3">
            <canvas
              ref={heroCanvasRef}
              width={216}
              height={108}
              className="pixelated"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {ANIM_MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setPreviewAnim(m.id)}
                  className={`px-2 py-1 text-[11px] rounded border transition-colors whitespace-nowrap ${
                    previewAnim === m.id
                      ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F0B849] font-medium'
                      : 'bg-[#0E1218] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
              Tier T +50 == Tier T+1 +15
            </span>
          </div>
        </div>

        {/* Chest Drop & Duplicate Sacrifice Rules Explainer */}
        <div className="lg:col-span-7 bg-[#171D26] border border-white/[0.08] rounded-lg p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-[var(--font-display)] text-base font-semibold text-[#F1F5F9]">
                Cumulative 5-Stage Loot Pool &amp; +50 Forging
              </h3>
              <div className="flex items-center gap-1 p-1 bg-[#0E1218] border border-white/[0.08] rounded-md">
                <button
                  onClick={() => setTab('armor')}
                  className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap ${
                    tab === 'armor'
                      ? 'bg-[#1E2633] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {ARMOR_TIERS.length} Armor Plates ({ownedArmors}/{ARMOR_TIERS.length})
                </button>
                <button
                  onClick={() => setTab('swords')}
                  className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap ${
                    tab === 'swords'
                      ? 'bg-[#1E2633] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {SWORD_TIERS.length} Swords ({ownedSwords}/{SWORD_TIERS.length})
                </button>
              </div>
            </div>
            <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
              Higher stages continuously expand the chest pool (up to{' '}
              <span className="text-[#F1F5F9] font-medium">Stage 45</span> for Armor,{' '}
              <span className="text-[#F1F5F9] font-medium">Stage 75</span> for{' '}
              <span className="text-amber-300 font-medium">Aeon Eclipse Greatsword</span>, and{' '}
              <span className="text-[#F1F5F9] font-medium">Stage 95</span> for{' '}
              <span className="text-[#F0B849] font-medium">Aeternum, Blade of Eternity</span>), while
              keeping all earlier rarities permanently in the pool with lower-tier weighting.
              Sacrifice duplicates up to <span className="font-mono text-[#F0B849]">+{MAX_FORGE_LEVEL}</span>{' '}
              so maxed gear overlaps 1–2 tiers ahead (<span className="font-mono text-[#F1F5F9]">Tier N +50 == Tier N+1 +15</span>).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono tabular-nums bg-[#0E131B] border border-white/[0.07] rounded-md p-3">
            <div>
              <div className="text-[#94A3B8] text-[11px]">Armor Overlap Formula</div>
              <div className="text-emerald-400 mt-0.5">HP × 1.015^(35T + L)</div>
            </div>
            <div>
              <div className="text-[#94A3B8] text-[11px]">Sword Overlap Formula</div>
              <div className="text-[#F0B849] mt-0.5">DMG × 1.010^(35T + L)</div>
            </div>
            <div>
              <div className="text-[#94A3B8] text-[11px]">
                Stage {snap.stage} Pool · Forge Boost
              </div>
              <div className="text-sky-400 mt-0.5">
                {armorDropOdds.size}/{ARMOR_TIERS.length} · {swordDropOdds.size}/{SWORD_TIERS.length}{' '}
                · {(sim.derived.forgeBonusMultiplier * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Scrollable Forge Grid: 10 Armor Plates OR 30 Swords */}
      <div className="flex-1 min-h-0 bg-[#171D26] border border-white/[0.08] rounded-lg p-4 flex flex-col">
        {tab === 'armor' ? (
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {ARMOR_TIERS.map((armor) => {
              const slot = snap.armorInventory[armor.tier] ?? {
                owned: false,
                level: 0,
                duplicates: 0,
              };
              const equipped = snap.armorTier === armor.tier;
              const inspecting = previewArmor === armor.tier;
              const effLv = slot.level * sim.derived.forgeBonusMultiplier;
              const hpMult = getArmorHpMultiplier(armor.tier, effLv);
              const def = getArmorDefense(armor.tier, effLv);
              const canSacrifice = slot.owned && slot.duplicates > 0 && slot.level < MAX_FORGE_LEVEL;

              return (
                <div
                  key={armor.tier}
                  onClick={() => setPreviewArmor(armor.tier)}
                  className={`p-3.5 rounded-md border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                    inspecting
                      ? 'bg-[#1E2633] border-[#D99B26]/75'
                      : 'bg-[#0E1218] border-white/[0.07] hover:border-white/20'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F1F5F9] truncate">
                        {armor.tier + 1}. {armor.name}{' '}
                        {slot.owned && (
                          <span className="font-mono text-[#F0B849]">+{slot.level}</span>
                        )}
                      </span>
                      <span className="flex items-center gap-1 shrink-0">
                        <span
                          className="w-3 h-3 rounded-sm border border-white/20"
                          style={{ backgroundColor: armor.primary }}
                        />
                        <span
                          className="w-3 h-3 rounded-sm border border-white/20"
                          style={{ backgroundColor: armor.secondary }}
                        />
                      </span>
                    </div>

                    <div className="text-[11px] font-mono text-[#94A3B8] mt-1 tabular-nums">
                      <span>+{def} DEF · {hpMult.toFixed(2)}x HP</span>
                      <span className="mx-1.5 text-white/20">·</span>
                      <span>Stg {armor.minDropStage}+</span>
                      {armorDropOdds.has(armor.tier) && (
                        <>
                          <span className="mx-1.5 text-white/20">·</span>
                          <span className="text-sky-300">
                            {formatDropOdds(armorDropOdds.get(armor.tier))}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Forge Level Bar (+0..+50) */}
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-[#090C11] rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#D99B26]"
                          style={{ width: `${(slot.level / MAX_FORGE_LEVEL) * 100}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-[#94A3B8] tabular-nums shrink-0">
                        {slot.level}/{MAX_FORGE_LEVEL} · Dupes: {slot.duplicates}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {canSacrifice ? (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSacrificeDuplicate('armor', armor.tier, false);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded bg-[#D99B26]/20 border border-[#D99B26]/65 text-[#F0B849] hover:bg-[#D99B26]/30 whitespace-nowrap"
                          >
                            <Hammer className="w-3 h-3" />
                            <span>Sacrifice (+1)</span>
                          </button>
                          {slot.duplicates > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSacrificeDuplicate('armor', armor.tier, true);
                              }}
                              className="px-2 py-1 text-[11px] font-mono rounded bg-[#1E2633] border border-white/[0.12] text-[#F1F5F9] hover:border-[#D99B26]"
                            >
                              All
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px] text-[#64748B]">
                          {!slot.owned
                            ? `Unlocks Stg ${armor.minDropStage}+`
                            : slot.level >= MAX_FORGE_LEVEL
                              ? `Max Forged (+${MAX_FORGE_LEVEL})`
                              : 'Need Duplicate'}
                        </span>
                      )}
                    </div>

                    {equipped ? (
                      <span className="text-[11px] font-semibold text-emerald-400">
                        Equipped
                      </span>
                    ) : slot.owned ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEquipArmor(armor.tier);
                          setPreviewArmor(armor.tier);
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-[#D99B26] text-[#0E1218] rounded hover:bg-[#F0B849] whitespace-nowrap"
                      >
                        Equip
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {SWORD_TIERS.map((sword) => {
              const slot = snap.swordInventory[sword.tier] ?? {
                owned: false,
                level: 0,
                duplicates: 0,
              };
              const equipped = snap.swordTier === sword.tier;
              const inspecting = previewSword === sword.tier;
              const effLv = slot.level * sim.derived.forgeBonusMultiplier;
              const dmgMult = getSwordDamageMultiplier(sword.tier, effLv);
              const canSacrifice = slot.owned && slot.duplicates > 0 && slot.level < MAX_FORGE_LEVEL;

              return (
                <div
                  key={sword.tier}
                  onClick={() => setPreviewSword(sword.tier)}
                  className={`p-3 rounded-md border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                    inspecting
                      ? 'bg-[#1E2633] border-[#D99B26]/75'
                      : 'bg-[#0E1218] border-white/[0.07] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <SwordThumb tier={sword.tier} forgeLevel={slot.level} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-[#F1F5F9] truncate">
                          {sword.tier + 1}. {sword.name}{' '}
                          {slot.owned && (
                            <span className="font-mono text-[#F0B849]">+{slot.level}</span>
                          )}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#94A3B8] mt-0.5 tabular-nums">
                        {dmgMult.toFixed(2)}x DMG · Stg {sword.minDropStage}+
                        {swordDropOdds.has(sword.tier) && (
                          <span className="text-sky-300">
                            {' '}
                            · {formatDropOdds(swordDropOdds.get(sword.tier))}
                          </span>
                        )}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-[#090C11] rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#D99B26]"
                            style={{ width: `${(slot.level / MAX_FORGE_LEVEL) * 100}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-[#94A3B8] tabular-nums shrink-0">
                          {slot.level}/{MAX_FORGE_LEVEL} · Dupes: {slot.duplicates}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {canSacrifice ? (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSacrificeDuplicate('sword', sword.tier, false);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded bg-[#D99B26]/20 border border-[#D99B26]/65 text-[#F0B849] hover:bg-[#D99B26]/30 whitespace-nowrap"
                          >
                            <Hammer className="w-3 h-3" />
                            <span>Sacrifice (+1)</span>
                          </button>
                          {slot.duplicates > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSacrificeDuplicate('sword', sword.tier, true);
                              }}
                              className="px-2 py-1 text-[11px] font-mono rounded bg-[#1E2633] border border-white/[0.12] text-[#F1F5F9] hover:border-[#D99B26]"
                            >
                              All
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px] text-[#64748B]">
                          {!slot.owned
                            ? `Chests Stg ${sword.minDropStage}+`
                            : slot.level >= MAX_FORGE_LEVEL
                              ? `Max Forged (+${MAX_FORGE_LEVEL})`
                              : 'Need Duplicate'}
                        </span>
                      )}
                    </div>

                    {equipped ? (
                      <span className="text-[11px] font-semibold text-emerald-400">
                        Equipped
                      </span>
                    ) : slot.owned ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEquipSword(sword.tier);
                          setPreviewSword(sword.tier);
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-[#D99B26] text-[#0E1218] rounded hover:bg-[#F0B849] whitespace-nowrap"
                      >
                        Equip
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
