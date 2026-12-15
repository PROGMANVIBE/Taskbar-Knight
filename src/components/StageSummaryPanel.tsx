import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  Sparkles,
  Unlock,
  Upload,
  Zap,
} from 'lucide-react';
import { bnFormat, bnGte, bnRatio } from '../game/bigNumber';
import {
  ARMOR_TIERS,
  ASCENSION_RELICS,
  AscensionRelicDef,
  BIOMES,
  getBiomeForStage,
  getCritTierVisual,
  getPendingAscensionSkillPoints,
  getRelicBulkCostBn,
  getRelicCostBn,
  GIGANTIC_BOSSES,
  isGiganticBossStage,
  RelicCategory,
  SWORD_TIERS,
} from '../game/gameData';
import {
  getPendingAstralShards,
  getXpRequired,
  LiveSimulationState,
} from '../game/idleEngine';
import { renderBiomePortraitCanvas } from '../game/pixelSpriteEngine';

interface StageSummaryPanelProps {
  sim: LiveSimulationState;
  canAscend: boolean;
  predictedStartStage: { startStage: number; anchorCap: number; bufferPct: number };
  onAllocateStat: (stat: 'str' | 'vit' | 'dex' | 'mna', amount: number | 'max') => void;
  onToggleLockStage: () => void;
  onSelectStage: (stage: number) => void;
  onJumpPreviewStage: (stage: number) => void;
  onAscend: () => void;
  onBuyRelic: (id: string, count?: number) => void;
  onToggleAutoAllocate: () => void;
  onToggleSafeStart: () => void;
  onExportSave: () => string;
  onImportSave: (encoded: string) => { ok: boolean; message: string };
  onHardReset: () => void;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export const StageSummaryPanel: React.FC<StageSummaryPanelProps> = ({
  sim,
  canAscend,
  predictedStartStage,
  onAllocateStat,
  onToggleLockStage,
  onSelectStage,
  onJumpPreviewStage,
  onAscend,
  onBuyRelic,
  onToggleAutoAllocate,
  onToggleSafeStart,
  onExportSave,
  onImportSave,
  onHardReset,
}) => {
  const [buyMult, setBuyMult] = useState<1 | 10 | 'max'>(1);
  const [subTab, setSubTab] = useState<'hero' | 'ascension' | 'save'>('hero');
  const [biomePage, setBiomePage] = useState<'1-10' | '11-20' | 'bosses'>(
    sim.snapshot.stage >= 51 ? '11-20' : '1-10'
  );
  const [relicFilter, setRelicFilter] = useState<'all' | RelicCategory>('all');
  const [confirmAscend, setConfirmAscend] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importText, setImportText] = useState('');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [copiedSave, setCopiedSave] = useState(false);

  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef(sim);
  simRef.current = sim;

  const snap = sim.snapshot;
  const d = sim.derived;
  const biome = getBiomeForStage(snap.stage);
  const predictedBiome = getBiomeForStage(predictedStartStage.startStage);
  const xpReq = getXpRequired(snap.level);
  const xpPct = Math.floor(bnRatio(snap.xp, xpReq) * 100);
  const hpPct = Math.floor(bnRatio(sim.heroHp, d.maxHp) * 100);
  const manaPct = Math.floor((sim.heroMana / Math.max(1, d.maxMana)) * 100);
  const pendingShards = getPendingAstralShards(snap.highestStage, d.shardMultiplierBn);
  const pendingSp = getPendingAscensionSkillPoints(snap.highestStage, snap.bestAscendedStage);
  const estClearSeconds = Math.round((sim.stageWidth / Math.max(0.5, d.walkSpeedPxPerSec)) * 1.18);

  const equippedArmor = ARMOR_TIERS[snap.armorTier] ?? ARMOR_TIERS[0];
  const equippedSword = SWORD_TIERS[snap.swordTier] ?? SWORD_TIERS[0];
  const armorForgeLv = snap.armorInventory[snap.armorTier]?.level ?? 0;
  const swordForgeLv = snap.swordInventory[snap.swordTier]?.level ?? 0;

  const hasAutoScribe = (snap.relics['auto_scribe'] ?? 0) >= 1;

  // Live animated pixel Knight Diorama inside the Living Biome Stone HUD
  useEffect(() => {
    if (subTab !== 'hero') return;
    let raf = 0;
    const render = (now: number) => {
      const canvas = portraitRef.current;
      if (canvas) {
        const cur = simRef.current;
        const b = getBiomeForStage(cur.snapshot.stage);
        const aLv = cur.snapshot.armorInventory[cur.snapshot.armorTier]?.level ?? 0;
        const sLv = cur.snapshot.swordInventory[cur.snapshot.swordTier]?.level ?? 0;
        renderBiomePortraitCanvas(
          canvas,
          b,
          cur.snapshot.armorTier,
          cur.snapshot.swordTier,
          aLv,
          sLv,
          cur.heroAnim === 'death' ? 'idle' : cur.heroAnim,
          now / 1000
        );
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [subTab]);

  const handleCopySave = () => {
    const encoded = onExportSave();
    navigator.clipboard?.writeText(encoded).catch(() => {});
    setImportText(encoded);
    setCopiedSave(true);
    setSaveFeedback('Copied Base64 save string to clipboard.');
    setTimeout(() => setCopiedSave(false), 2000);
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    const res = onImportSave(importText);
    setSaveFeedback(res.message);
  };

  const filteredRelics =
    relicFilter === 'all'
      ? ASCENSION_RELICS
      : ASCENSION_RELICS.filter((r) => r.category === relicFilter);

  const cappedRelics = filteredRelics.filter((r) => r.maxLevel !== null);
  const infiniteRelics = filteredRelics.filter((r) => r.maxLevel === null);

  const renderRelicCard = (relic: AscensionRelicDef) => {
    const lv = snap.relics[relic.id] ?? 0;
    const isInfinite = relic.maxLevel === null;
    const maxed = !isInfinite && lv >= (relic.maxLevel ?? 0);
    const costBn = getRelicCostBn(relic, lv);
    const canAfford = !maxed && bnGte(snap.astralShards, costBn);
    const isHighlighted =
      relic.id === 'chrono_accelerator' ||
      relic.id === 'auto_scribe' ||
      relic.id === 'stage_momentum';

    return (
      <div
        key={relic.id}
        className={`p-3.5 bg-[#0E131B]/90 border rounded-md flex flex-col justify-between gap-2.5 ${
          isHighlighted
            ? 'border-[#D99B26]/55'
            : isInfinite
              ? 'border-sky-400/25'
              : 'border-white/[0.08]'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#F1F5F9] inline-flex items-center gap-1.5">
              {relic.id === 'chrono_accelerator' && <Flame className="w-3.5 h-3.5 text-[#F0B849]" />}
              {isInfinite && <InfinityIcon className="w-3.5 h-3.5 text-sky-400" />}
              {relic.name}
            </span>
            <span className="font-mono text-xs text-[#F0B849] tabular-nums shrink-0">
              {isInfinite ? `Lv ${lv} / ∞` : `Lv ${lv}/${relic.maxLevel}`}
            </span>
          </div>
          <p className="text-[11px] text-[#94A3B8] mt-1">{relic.description}</p>
          <p className="text-[11px] font-mono text-emerald-400 mt-1.5">
            {relic.effectPerLevel}
          </p>

          {/* Inline Control for Royal Quartermaster (Auto-Stat Even Allocation) */}
          {relic.id === 'auto_scribe' && lv >= 1 && (
            <div className="mt-2 pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#CBD5E1]">Auto-Allocate Evenly</span>
              <button
                type="button"
                onClick={onToggleAutoAllocate}
                className={`px-2.5 py-0.5 text-[11px] font-mono rounded border ${
                  snap.autoAllocateStats
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/[0.12] bg-[#0B0F16] text-[#94A3B8]'
                }`}
              >
                {snap.autoAllocateStats ? 'Active' : 'Paused'}
              </button>
            </div>
          )}

          {/* Inline Control for Vanguard Waystone (Power-Scaled Start vs Stage 1 Reset) */}
          {relic.id === 'stage_momentum' && (
            <div className="mt-2 pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-[#CBD5E1] tabular-nums">
                Next Start: Stg {predictedStartStage.startStage} (-
                {Math.round(predictedStartStage.bufferPct * 100)}%)
              </span>
              <button
                type="button"
                onClick={onToggleSafeStart}
                title="Toggle between Power-Scaled Ascension Starting Stage and a classic Stage 1 reset."
                className={`px-2.5 py-0.5 text-[11px] font-mono rounded border whitespace-nowrap ${
                  snap.safeStartEnabled
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                }`}
              >
                {snap.safeStartEnabled ? 'Power-Scaled' : 'Stage 1'}
              </button>
            </div>
          )}
        </div>
        {isInfinite ? (
          <div className="grid grid-cols-4 rounded overflow-hidden border border-white/[0.12] bg-[#18202C] divide-x divide-white/[0.1]">
            {([1, 5, 10, 100] as const).map((qty) => {
              const bulkCost = getRelicBulkCostBn(relic, lv, qty);
              const affordable = bnGte(snap.astralShards, bulkCost);
              return (
                <button
                  key={qty}
                  type="button"
                  disabled={!affordable}
                  onClick={() => onBuyRelic(relic.id, qty)}
                  title={`Buy +${qty} ${relic.name} level${qty > 1 ? 's' : ''} for ${bnFormat(bulkCost, 1)} Astral Shards`}
                  className="py-1.5 px-1 flex flex-col items-center justify-center leading-tight hover:bg-[#D99B26]/15 hover:text-[#F0B849] text-[#F1F5F9] disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors font-mono tabular-nums"
                >
                  <span className="text-[11px] font-semibold">+{qty}</span>
                  <span className="text-[10px] text-[#94A3B8] mt-0.5 truncate max-w-full">
                    {bnFormat(bulkCost, 0)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            disabled={!canAfford}
            onClick={() => onBuyRelic(relic.id, 1)}
            className="w-full py-1.5 text-xs font-semibold rounded border border-white/[0.12] bg-[#18202C] text-[#F1F5F9] hover:border-[#D99B26] hover:text-[#F0B849] disabled:opacity-35 disabled:cursor-not-allowed transition-colors font-mono tabular-nums"
          >
            {maxed ? 'Max Level' : `Upgrade (${bnFormat(costBn, 0)} Shards)`}
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className="rounded-lg overflow-hidden flex flex-col h-full min-h-0 border transition-colors duration-300"
      style={{
        backgroundColor: biome.hudStoneTint,
        borderColor: `${biome.hudAccent}38`,
      }}
    >
      {/* Living Biome Atmospheric Header Bar */}
      <div
        className="px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3"
        style={{
          backgroundImage: `linear-gradient(90deg, ${biome.hudGradientFrom}, ${biome.hudGradientTo})`,
          borderColor: `${biome.hudAccent}30`,
        }}
      >
        <div className="flex items-center gap-1 p-1 bg-[#0B0F16]/80 border border-white/[0.1] rounded-md">
          <button
            type="button"
            onClick={() => setSubTab('hero')}
            className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'hero'
                ? 'bg-[#222D3D] text-[#F1F5F9]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            Knight &amp; Realm
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ascension')}
            className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'ascension'
                ? 'bg-[#222D3D] text-[#F0B849]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            Ascension · {ASCENSION_RELICS.length} Relics ({bnFormat(snap.astralShards, 0)})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('save')}
            className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'save'
                ? 'bg-[#222D3D] text-[#F1F5F9]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            Save &amp; Backup
          </button>
        </div>

        <div className="text-xs font-mono text-[#CBD5E1] tabular-nums">
          <span style={{ color: biome.hudAccent }} className="font-semibold">
            {biome.name}
          </span>
          <span className="mx-2 text-white/25">·</span>
          <span>Stage {snap.stage}</span>
          <span className="mx-2 text-white/25">·</span>
          <span>Max Speed {d.unlockedMaxSpeed}x</span>
          <span className="mx-2 text-white/25">·</span>
          <span>Est. Clear {formatDuration(estClearSeconds)}</span>
        </div>
      </div>

      {/* Main Living Stone Workbench Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-5">
        {subTab === 'hero' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Animated Knight Portrait Diorama + Vital/Mana Gauges + 4 Core Stats */}
            <div className="lg:col-span-7 space-y-5">
              {/* Knight Diorama & Vital Gauges Row */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                {/* Live Biome Pixel Diorama */}
                <div
                  className="sm:col-span-4 rounded-md overflow-hidden border flex flex-col justify-between bg-[#0E131B]"
                  style={{ borderColor: `${biome.hudAccent}40` }}
                >
                  <canvas
                    ref={portraitRef}
                    width={196}
                    height={108}
                    className="pixelated w-full h-[108px] block"
                  />
                  <div className="px-2.5 py-2 border-t border-white/[0.08] bg-[#0B0F16]/90 text-[11px]">
                    <div className="font-semibold text-[#F1F5F9] truncate">
                      {equippedArmor.name} +{armorForgeLv}
                    </div>
                    <div className="text-[#94A3B8] truncate">
                      {equippedSword.name} +{swordForgeLv}
                    </div>
                  </div>
                </div>

                {/* Living RPG Gauges (HP, Mana Special, Doubling XP) */}
                <div className="sm:col-span-8 flex flex-col justify-between gap-2.5 bg-[#0E131B]/80 border border-white/[0.08] rounded-md p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-[var(--font-display)] text-base font-semibold text-[#F1F5F9]">
                      Level {snap.level} Taskbar Knight
                    </h3>
                    <span className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                      DPS {bnFormat(d.dpsEstimate, 1)}/s
                    </span>
                  </div>

                  {/* HP & Shield Gauge */}
                  <div>
                    <div className="flex justify-between text-[11px] font-mono tabular-nums mb-1">
                      <span className="text-rose-300 font-medium">Vitality (HP)</span>
                      <span className="text-[#E2E8F0]">
                        {bnFormat(sim.heroHp, 0)} / {bnFormat(d.maxHp, 0)}
                        {d.maxShield.m > 0 ? ` (+${bnFormat(sim.heroShield, 0)} Shield)` : ''}
                      </span>
                    </div>
                    <div className="h-2 bg-[#090C11] rounded-sm overflow-hidden border border-white/[0.06]">
                      <div
                        className="h-full bg-rose-500 transition-all duration-150"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Internal Mana Gauge & Single-Target Arcane Smite */}
                  <div>
                    <div className="flex justify-between text-[11px] font-mono tabular-nums mb-1">
                      <span className="text-sky-300 font-medium inline-flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        Arcane Smite ({d.specialSmiteMultiplier.toFixed(1)}x Single Target)
                      </span>
                      <span className="text-[#E2E8F0]">
                        {Math.floor(sim.heroMana)} / {d.maxMana} ({d.manaRegenPerSec.toFixed(1)}/s)
                      </span>
                    </div>
                    <div className="h-2 bg-[#090C11] rounded-sm overflow-hidden border border-white/[0.06]">
                      <div
                        className="h-full bg-sky-400 transition-all duration-150"
                        style={{ width: `${manaPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Strict Doubling XP Gauge */}
                  <div>
                    <div className="flex justify-between text-[11px] font-mono tabular-nums mb-1">
                      <span className="text-emerald-300 font-medium">Experience (2x Curve)</span>
                      <span className="text-[#E2E8F0]">
                        {bnFormat(snap.xp, 1)} / {bnFormat(xpReq, 1)} ({xpPct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-[#090C11] rounded-sm overflow-hidden border border-white/[0.06]">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-150"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Core Attributes: STR, VIT, DEX, MNA */}
              <div className="pt-4 border-t border-white/[0.08]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h4 className="text-sm font-semibold text-[#F1F5F9]">
                      Core Attributes
                    </h4>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      Unspent Points:{' '}
                      <span className="font-mono font-semibold text-[#F0B849]">
                        {snap.statPoints}
                      </span>
                      <span className="mx-1.5 text-white/20">·</span>
                      <span>+2 on Level-Up &amp; Deathless Bonus on Stage Clear</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {hasAutoScribe && (
                      <button
                        type="button"
                        onClick={onToggleAutoAllocate}
                        className={`px-2.5 py-1 text-xs rounded border whitespace-nowrap ${
                          snap.autoAllocateStats
                            ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                            : 'border-white/[0.1] bg-[#0B0F16] text-[#94A3B8]'
                        }`}
                      >
                        Auto-Stat (Even): {snap.autoAllocateStats ? 'On' : 'Off'}
                      </button>
                    )}
                    <div className="flex items-center gap-1 p-0.5 bg-[#0B0F16] border border-white/[0.08] rounded">
                      {([1, 10, 'max'] as const).map((m) => (
                        <button
                          key={String(m)}
                          type="button"
                          onClick={() => setBuyMult(m)}
                          className={`px-2 py-0.5 text-[11px] font-mono rounded ${
                            buyMult === m
                              ? 'bg-[#D99B26] text-[#0E1218] font-semibold'
                              : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          {m === 'max' ? 'Max' : `${m}x`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      key: 'str' as const,
                      label: 'Strength (STR)',
                      val: snap.str,
                      accent: '#F87171',
                      desc: `Base Attack: ${bnFormat(d.damage, 1)}`,
                    },
                    {
                      key: 'vit' as const,
                      label: 'Health (VIT)',
                      val: snap.vit,
                      accent: '#34D399',
                      desc: `HP: ${bnFormat(d.maxHp, 0)} · Regen ${bnFormat(d.regenPerSec, 1)}/s`,
                    },
                    {
                      key: 'dex' as const,
                      label: 'Dexterity (DEX)',
                      val: snap.dex,
                      accent:
                        d.critChance >= 1
                          ? getCritTierVisual(Math.floor(d.critChance)).color
                          : '#FBBF24',
                      desc: (() => {
                        const pct = Math.round(d.critChance * 100);
                        const baseT = Math.floor(d.critChance);
                        const hasRem = d.critChance - baseT > 0.001;
                        const tierTag =
                          baseT >= 1
                            ? hasRem
                              ? `T${baseT}→T${baseT + 1}`
                              : `T${baseT}`
                            : 'T0→T1';
                        return `Swing ${d.attackSpeed.toFixed(2)}/s · Crit ${pct}% (${tierTag})`;
                      })(),
                    },
                    {
                      key: 'mna' as const,
                      label: 'Mana (MNA)',
                      val: snap.mna,
                      accent: '#38BDF8',
                      desc: `Smite DMG: ${bnFormat(d.specialSmiteDamage, 1)} (${d.manaRegenPerSec.toFixed(1)} MP/s)`,
                    },
                  ].map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center justify-between gap-2.5 px-3 py-2.5 bg-[#0E131B]/90 border border-white/[0.08] rounded-md"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#F1F5F9]">
                            {row.label}
                          </span>
                          <span
                            className="font-mono text-xs font-semibold tabular-nums"
                            style={{ color: row.accent }}
                          >
                            {row.val}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-[#94A3B8] truncate tabular-nums mt-0.5">
                          {row.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={snap.statPoints <= 0}
                        onClick={() => onAllocateStat(row.key, buyMult)}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded bg-[#1E2633] border border-white/[0.12] text-[#F1F5F9] hover:border-[#D99B26] hover:text-[#F0B849] disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                      >
                        +{buyMult === 'max' ? snap.statPoints : Math.min(snap.statPoints, buyMult)}
                      </button>
                    </div>
                  ))}
                </div>
                <p className="mt-2.5 text-[11px] font-mono text-[#94A3B8] tabular-nums">
                  <span>Over-Crit Tiers (100%+): </span>
                  <span className="text-[#FDE047]">1x Gold</span>
                  <span className="mx-1.5 text-white/20">·</span>
                  <span className="text-[#FB923C]">2x Orange</span>
                  <span className="mx-1.5 text-white/20">·</span>
                  <span className="text-[#F43F5E]">3x Crimson</span>
                  <span className="mx-1.5 text-white/20">·</span>
                  <span className="text-[#E879F9]">4x Magenta</span>
                  <span className="mx-1.5 text-white/20">·</span>
                  <span className="text-[#22D3EE]">5x Cyan</span>
                  <span className="mx-1.5 text-white/20">·</span>
                  <span className="text-purple-300">6x+ Prismatic</span>
                </p>
              </div>
            </div>

            {/* Right Column: Realm Lore, Stage Controls, 20-Biome Preview & Combat Log */}
            <div className="lg:col-span-5 space-y-4 lg:border-l lg:border-white/[0.08] lg:pl-6">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h4 className="text-sm font-semibold text-[#F1F5F9]">
                    Stage Progression
                  </h4>
                  <button
                    type="button"
                    onClick={onToggleLockStage}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border transition-colors whitespace-nowrap ${
                      snap.lockStage
                        ? 'border-[#D99B26] bg-[#D99B26]/15 text-[#F0B849]'
                        : 'border-white/[0.1] bg-[#0B0F16] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {snap.lockStage ? (
                      <Lock className="w-3 h-3" />
                    ) : (
                      <Unlock className="w-3 h-3" />
                    )}
                    <span>{snap.lockStage ? 'Farming Stage' : 'Auto-Advance'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#94A3B8] mb-2.5">{biome.hudDescription}</p>

                <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums bg-[#0E131B]/85 border border-white/[0.08] rounded-md p-3">
                  <div>
                    <div className="text-[#94A3B8] text-[11px]">Run Timer</div>
                    <div className="text-[#F1F5F9] mt-0.5">
                      {formatDuration(sim.stageElapsedSeconds)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#94A3B8] text-[11px]">Deathless Bonus</div>
                    <div
                      className={`mt-0.5 ${
                        sim.diedThisStage ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {sim.diedThisStage
                        ? 'Lost (Retried)'
                        : `Active (+${2 + (snap.relics['deathless_valor'] ?? 0)} Pts)`}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#94A3B8] text-[11px]">Highest Stage</div>
                    <div className="text-[#F1F5F9] mt-0.5">Stage {snap.highestStage}</div>
                  </div>
                  <div>
                    <div className="text-[#94A3B8] text-[11px]">Encounters / Chests</div>
                    <div className="text-[#F1F5F9] mt-0.5">
                      {isGiganticBossStage(snap.stage)
                        ? `10 Foes + 200px Boss · ${sim.stageChests} Chests`
                        : `11 Foes · ${sim.stageChests} Chests`}
                    </div>
                  </div>
                </div>

                {snap.highestStage > 1 && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#94A3B8]">Farm Previous Stage (Chest Bands):</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectStage(snap.stage - 1)}
                        disabled={snap.stage <= 1}
                        className="px-2 py-1 bg-[#0B0F16] border border-white/[0.1] rounded disabled:opacity-35"
                      >
                        Prev
                      </button>
                      <span className="font-mono text-[#F1F5F9] px-1.5 tabular-nums">
                        {snap.stage}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectStage(snap.stage + 1)}
                        disabled={snap.stage >= snap.highestStage}
                        className="px-2 py-1 bg-[#0B0F16] border border-white/[0.1] rounded disabled:opacity-35"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* All 20 Biomes & 10 Gigantic Bosses Showcase Warp (Stages 1-100) */}
              <div className="pt-3.5 border-t border-white/[0.08]">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4 className="text-xs font-semibold text-[#F1F5F9]">
                    {biomePage === 'bosses'
                      ? '10 Gigantic Biome Bosses (Every 10 Stages)'
                      : '20-Biome Realm Preview (Every 5 Stages)'}
                  </h4>
                  <div className="flex items-center gap-1 p-0.5 bg-[#0B0F16] border border-white/[0.08] rounded">
                    {(
                      [
                        { id: '1-10', label: 'Stg 1–50' },
                        { id: '11-20', label: 'Stg 51–100' },
                        { id: 'bosses', label: '10 Bosses' },
                      ] as const
                    ).map((pg) => (
                      <button
                        key={pg.id}
                        type="button"
                        onClick={() => setBiomePage(pg.id)}
                        className={`px-2 py-0.5 text-[10px] font-mono rounded whitespace-nowrap transition-colors ${
                          biomePage === pg.id
                            ? 'bg-[#222D3D] text-[#F0B849] font-semibold'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {pg.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {biomePage === 'bosses'
                    ? GIGANTIC_BOSSES.map((boss) => {
                        const active = snap.stage === boss.milestoneStage;
                        return (
                          <button
                            key={boss.id}
                            type="button"
                            onClick={() => onJumpPreviewStage(boss.milestoneStage)}
                            title={`Stage ${boss.milestoneStage}: ${boss.name}, ${boss.title} (${boss.heightPx}px Tall)`}
                            className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                              active
                                ? 'text-[#0E1218] font-semibold'
                                : 'bg-[#0B0F16]/90 border-white/[0.09] text-[#CBD5E1] hover:border-white/30'
                            }`}
                            style={
                              active
                                ? {
                                    backgroundColor: boss.accentColor,
                                    borderColor: boss.accentColor,
                                  }
                                : undefined
                            }
                          >
                            Stg {boss.milestoneStage} · {boss.name.split(' ')[0]}
                          </button>
                        );
                      })
                    : (biomePage === '1-10' ? BIOMES.slice(0, 10) : BIOMES.slice(10)).map((b) => {
                        const active = biome.id === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => onJumpPreviewStage(b.minStage)}
                            title={`${b.name} (Stages ${b.minStage}–${b.maxStage})`}
                            className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                              active
                                ? 'text-[#0E1218] font-semibold'
                                : 'bg-[#0B0F16]/90 border-white/[0.09] text-[#CBD5E1] hover:border-white/30'
                            }`}
                            style={
                              active
                                ? { backgroundColor: b.hudAccent, borderColor: b.hudAccent }
                                : undefined
                            }
                          >
                            Stg {b.minStage} · {b.name.split(' ')[0]}
                          </button>
                        );
                      })}
                </div>
              </div>

              {/* Recent Combat & Chest Log */}
              <div className="pt-3.5 border-t border-white/[0.08]">
                <h4 className="text-xs font-semibold text-[#F1F5F9] mb-1.5">
                  Chronicle Log
                </h4>
                <div className="space-y-1 max-h-28 overflow-y-auto text-[11px] font-mono text-[#94A3B8]">
                  {sim.eventLog.slice(0, 8).map((entry, idx) => (
                    <div key={idx} className="truncate">
                      {entry}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {subTab === 'ascension' && (
          <div className="space-y-5">
            {/* Ceremonial Astral Ascension Altar */}
            <div className="relative overflow-hidden p-5 sm:p-6 bg-gradient-to-b from-[#17141F] via-[#111521] to-[#0C1018] border border-[#D99B26]/35 rounded-lg space-y-5">
              {/* Subtle celestial crown glow backdrop */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_50%_0%,rgba(240,184,73,0.16),transparent_70%)]" />

              <div className="relative flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#FDE047]" />
                    <h3 className="font-[var(--font-display)] text-lg font-bold tracking-wide text-[#F8FAFC]">
                      Astral Ascension · {ASCENSION_RELICS.length} Relics
                    </h3>
                  </div>
                  <p className="text-xs text-[#94A3B8] max-w-2xl leading-relaxed">
                    Ascend at Stage 5+ to harvest{' '}
                    <span className="text-[#F0B849] font-medium">Astral Shards</span> for permanent
                    Relics. Pushing beyond your previous best ascended stage awards permanent{' '}
                    <span className="text-emerald-400 font-medium">Constellation Skill Points</span>{' '}
                    (+1 SP per new stage record).
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#CBD5E1] tabular-nums">
                    <span className="text-[#F0B849] font-semibold">
                      Vault: {bnFormat(snap.astralShards, 0)} Shards
                    </span>
                    <span className="text-white/20">·</span>
                    <span>
                      Best Ascended:{' '}
                      <strong className="text-sky-300">
                        {snap.bestAscendedStage > 0 ? `Stage ${snap.bestAscendedStage}` : 'None'}
                      </strong>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="text-emerald-300">
                      Next Start: Stage {predictedStartStage.startStage} ({predictedBiome.name})
                    </span>
                    <span className="text-white/20">·</span>
                    <span>Ascensions: {snap.ascensions}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onToggleSafeStart}
                  title="Toggle between Power-Scaled Starting Stage and classic Stage 1 reset on Ascension"
                  className={`px-3 py-1.5 text-xs font-mono rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    snap.safeStartEnabled
                      ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20'
                      : 'border-white/[0.12] bg-[#0B0F16] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {snap.safeStartEnabled
                    ? `Power-Scaled Start (Stg ${predictedStartStage.startStage})`
                    : 'Classic Stage 1 Start'}
                </button>
              </div>

              {/* Monumental Centerpiece Ascend Button */}
              <div className="relative pt-1">
                {!confirmAscend ? (
                  <button
                    type="button"
                    disabled={!canAscend}
                    onClick={() => setConfirmAscend(true)}
                    className={`group relative w-full min-h-[92px] px-7 py-5 rounded-lg border-2 transition-all duration-200 flex flex-col items-center justify-center text-center overflow-hidden ${
                      canAscend
                        ? 'cursor-pointer border-[#FEF08A]/85 bg-gradient-to-r from-[#8F5A0A] via-[#E2A528] to-[#8F5A0A] text-[#0B0E14] shadow-[0_0_34px_rgba(240,184,73,0.34),inset_0_1px_0_rgba(255,255,255,0.45)] hover:shadow-[0_0_52px_rgba(253,224,71,0.56),inset_0_1px_0_rgba(255,255,255,0.65)] hover:brightness-105 active:scale-[0.995]'
                        : 'cursor-not-allowed border-[#D99B26]/25 bg-gradient-to-b from-[#171C28] to-[#10141E] text-[#94A3B8]'
                    }`}
                  >
                    {canAscend && (
                      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(254,249,195,0.45),transparent_65%)] opacity-85 group-hover:opacity-100 transition-opacity" />
                    )}
                    <div className="relative flex items-center justify-center gap-3">
                      <Crown
                        className={`w-6 h-6 shrink-0 ${
                          canAscend ? 'text-[#0B0E14] drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]' : 'text-[#D99B26]/45'
                        }`}
                      />
                      <span
                        className={`font-[var(--font-display)] text-xl sm:text-2xl font-extrabold uppercase tracking-[0.14em] ${
                          canAscend ? 'text-[#090C11]' : 'text-[#CBD5E1]/75'
                        }`}
                      >
                        {canAscend
                          ? 'Ascend the Realm'
                          : pendingShards.m <= 0
                            ? 'Reach Stage 5 to Ascend'
                            : 'Clear 1 Stage to Ascend'}
                      </span>
                      <Crown
                        className={`w-6 h-6 shrink-0 ${
                          canAscend ? 'text-[#0B0E14] drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]' : 'text-[#D99B26]/45'
                        }`}
                      />
                    </div>

                    <div
                      className={`relative mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-xs sm:text-sm font-bold tabular-nums ${
                        canAscend ? 'text-[#141006]' : 'text-[#64748B]'
                      }`}
                    >
                      {canAscend ? (
                        <>
                          <span>+{bnFormat(pendingShards, 0)} Astral Shards</span>
                          <span className="opacity-45">✦</span>
                          {pendingSp > 0 ? (
                            <span className="px-2 py-0.5 rounded bg-[#090C11]/85 text-emerald-300 border border-emerald-400/50">
                              +{pendingSp} Skill Point{pendingSp > 1 ? 's' : ''} (New Stage{' '}
                              {snap.highestStage} Record!)
                            </span>
                          ) : (
                            <span className="font-semibold opacity-80">
                              0 New SP (Push past Stage {snap.bestAscendedStage} to earn SP)
                            </span>
                          )}
                        </>
                      ) : (
                        <span>
                          {pendingShards.m <= 0
                            ? `Currently Stage ${snap.highestStage} / 5 · Unlock Astral Shards & First +5 Skill Points at Stage 5`
                            : `Clear Stage ${snap.stage} to unlock this Ascension (+${bnFormat(pendingShards, 0)} Shards)`}
                        </span>
                      )}
                    </div>
                  </button>
                ) : (
                  <div className="w-full p-5 rounded-lg border-2 border-[#FDE047]/75 bg-gradient-to-r from-[#1E1418] via-[#26171C] to-[#1E1418] shadow-[0_0_32px_rgba(244,63,94,0.24)] flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-center sm:text-left">
                      <div className="font-[var(--font-display)] text-base font-bold uppercase tracking-wider text-[#FEF08A] flex items-center justify-center sm:justify-start gap-2">
                        <Crown className="w-4 h-4 text-[#FDE047]" />
                        <span>Seal Your Legend &amp; Ascend?</span>
                      </div>
                      <p className="text-xs font-mono text-[#E2E8F0] mt-1 tabular-nums">
                        Claim{' '}
                        <span className="text-[#F0B849] font-semibold">
                          +{bnFormat(pendingShards, 0)} Shards
                        </span>
                        {pendingSp > 0 ? (
                          <>
                            {' '}
                            and{' '}
                            <span className="text-emerald-300 font-semibold">
                              +{pendingSp} Skill Point{pendingSp > 1 ? 's' : ''}
                            </span>
                          </>
                        ) : (
                          ' (0 new SP — record unchanged)'
                        )}
                        . Deploy at Stage {predictedStartStage.startStage}.
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onAscend();
                          setConfirmAscend(false);
                        }}
                        className="px-6 py-3 text-sm font-extrabold uppercase tracking-wider rounded-md bg-gradient-to-r from-[#D99B26] via-[#FDE047] to-[#D99B26] text-[#090C11] hover:brightness-110 shadow-[0_0_20px_rgba(253,224,71,0.4)] transition-all whitespace-nowrap cursor-pointer"
                      >
                        Confirm Ascension
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAscend(false)}
                        className="px-4 py-3 text-xs font-semibold rounded-md border border-white/[0.15] bg-[#0E131B] text-[#CBD5E1] hover:text-white hover:border-white/30 whitespace-nowrap cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Category Filter */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#0B0F16] border border-white/[0.08] rounded-md">
                {(
                  [
                    { id: 'all', label: `All (${ASCENSION_RELICS.length})` },
                    { id: 'temporal', label: 'Speed & Automation' },
                    { id: 'offense', label: 'Offense & Mana' },
                    { id: 'survival', label: 'Survival' },
                    { id: 'economy', label: 'Economy & Forge' },
                  ] as { id: 'all' | RelicCategory; label: string }[]
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setRelicFilter(cat.id)}
                    className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                      relicFilter === cat.id
                        ? 'bg-[#222D3D] text-[#F1F5F9]'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
                {cappedRelics.length} Capped · {infiniteRelics.length} Infinite (∞)
              </span>
            </div>

            {/* Section 1 (FRONT): Capped Unlocks & Progression Milestones */}
            {cappedRelics.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F0B849]">
                    Core Unlocks &amp; Capped Milestones
                  </h4>
                  <span className="text-[11px] font-mono text-[#94A3B8]">
                    Speed, Auto-Stat, Power-Scaled Waystone &amp; Core Unlocks
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {cappedRelics.map((relic) => renderRelicCard(relic))}
                </div>
              </div>
            )}

            {/* Section 2 (BOTTOM): Infinite Late-Game Enhancements */}
            {infiniteRelics.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between border-b border-sky-400/25 pb-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-sky-300 inline-flex items-center gap-1.5">
                    <InfinityIcon className="w-3.5 h-3.5" />
                    Infinite Late-Game Enhancements (No Level Cap)
                  </h4>
                  <span className="text-[11px] font-mono text-[#94A3B8]">
                    4-Way Bulk Bar (+1 / +5 / +10 / +100) · Endlessly scalable
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {infiniteRelics.map((relic) => renderRelicCard(relic))}
                </div>
              </div>
            )}
          </div>
        )}

        {subTab === 'save' && (
          <div className="max-w-2xl space-y-4">
            <div>
              <h3 className="font-[var(--font-display)] text-base font-semibold text-[#F1F5F9]">
                Versioned Save v6 &amp; Base64 Backup
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1">
                Auto-saves locally every 30 seconds and calculates offline progression using timestamp deltas. Export or restore a Base64 string anytime.
              </p>
            </div>

            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={4}
              placeholder="Click Export Base64 or paste a saved string here to restore..."
              className="w-full bg-[#0B0F16] border border-white/[0.1] rounded-md p-3 font-mono text-xs text-[#CBD5E1] focus:outline-none focus:border-[#D99B26]"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopySave}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#D99B26] text-[#0E1218] hover:bg-[#F0B849] transition-colors whitespace-nowrap"
              >
                {copiedSave ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSave ? 'Copied' : 'Export Base64'}</span>
              </button>

              <button
                type="button"
                onClick={handleImport}
                disabled={!importText.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#1E2633] border border-white/[0.12] text-[#F1F5F9] hover:border-[#D99B26] disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Save</span>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="ml-auto px-3.5 py-2 text-xs font-medium rounded-md border border-rose-500/35 text-rose-400 hover:bg-rose-500/10 transition-colors whitespace-nowrap"
                >
                  Reset Progress
                </button>
              ) : (
                <div className="ml-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onHardReset();
                      setConfirmReset(false);
                      setSaveFeedback('Save reset to Stage 1.');
                    }}
                    className="px-3.5 py-2 text-xs font-semibold rounded-md bg-rose-600 text-white hover:bg-rose-500 whitespace-nowrap"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 text-xs rounded-md border border-white/[0.12] text-[#94A3B8]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {saveFeedback && (
              <p className="text-xs font-mono text-emerald-400">{saveFeedback}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
