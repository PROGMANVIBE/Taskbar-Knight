import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Crown,
  Infinity as InfinityIcon,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { bnFormat, bnGte, bnPow } from '../game/bigNumber';
import {
  APEX_SKILL_ID,
  BASE_SKILL_COUNT,
  BASE_SKILL_NODES,
  getApexSkillShardBulkCostBn,
  getSkillPointBulkCostBn,
  getSkillPointDiscountFactor,
  PrimaryWingId,
  SKILL_BRANCH_META,
  SKILL_NODES,
  SkillBranchId,
  SkillNodeDef,
} from '../game/gameData';
import {
  getSafeApexShardLevel,
  getSafeApexSpLevel,
  getTotalApexSkillLevel,
  getUnlockedBaseSkillCount,
  getWingUnlockCounts,
  isApexSkillUnlocked,
  LiveSimulationState,
  SkillLockStatus,
} from '../game/idleEngine';

interface SkillTreePanelProps {
  sim: LiveSimulationState;
  canUnlock: (nodeId: string) => boolean;
  getLockStatus: (nodeId: string) => SkillLockStatus;
  onUnlock: (nodeId: string) => void;
  onBuySkillPoints: (count: number) => void;
  onUpgradeApexShards: (count: number) => void;
  onUpgradeApexSp: (count: number | 'max') => void;
  onRespec: () => void;
}

const X_UNIT = 176;
const Y_UNIT = 104;
const CARD_W = 158;
const CARD_H = 58;
const PAD_X = 140;
const PAD_Y = 86;
const MIN_COL = -7.5;
const MAX_COL = 7.5;
const MAX_ROW = 21;

const WORLD_W = Math.round((MAX_COL - MIN_COL) * X_UNIT + PAD_X * 2);
const WORLD_H = Math.round(MAX_ROW * Y_UNIT + PAD_Y * 2 + 160);

function getNodePos(node: SkillNodeDef): { x: number; y: number } {
  return {
    x: PAD_X + (node.col - MIN_COL) * X_UNIT,
    y: PAD_Y + node.row * Y_UNIT,
  };
}

function getBranchAccent(branch: SkillBranchId): string {
  if (branch === 'root') return '#D99B26';
  return SKILL_BRANCH_META[branch]?.accent ?? '#D99B26';
}

export const SkillTreePanel: React.FC<SkillTreePanelProps> = ({
  sim,
  canUnlock,
  getLockStatus,
  onUnlock,
  onBuySkillPoints,
  onUpgradeApexShards,
  onUpgradeApexSp,
  onRespec,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [hoveredNode, setHoveredNode] = useState<SkillNodeDef | null>(null);
  const [zoom, setZoom] = useState<number>(0.72);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const nodeMap = useMemo(() => {
    const map = new Map<string, { node: SkillNodeDef; x: number; y: number }>();
    for (const node of SKILL_NODES) {
      const pos = getNodePos(node);
      map.set(node.id, { node, x: pos.x, y: pos.y });
    }
    return map;
  }, []);

  const edges = useMemo(() => {
    const list: Array<{
      key: string;
      fromId: string;
      toId: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      toBranch: SkillBranchId;
      isHybrid: boolean;
    }> = [];
    for (const node of SKILL_NODES) {
      const to = nodeMap.get(node.id);
      if (!to) continue;
      for (const pid of node.parentIds) {
        const from = nodeMap.get(pid);
        if (!from) continue;
        list.push({
          key: `${pid}->${node.id}`,
          fromId: pid,
          toId: node.id,
          x1: from.x,
          y1: from.y,
          x2: to.x,
          y2: to.y,
          toBranch: node.branch,
          isHybrid: node.branch === 'hybrid' || Boolean(node.isTradeoff),
        });
      }
    }
    return list;
  }, [nodeMap]);

  const focusWorldPoint = useCallback((worldX: number, worldY: number, nextZoom?: number) => {
    const vp = viewportRef.current;
    const z = nextZoom ?? zoom;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    setZoom(z);
    setPan({
      x: Math.round(rect.width / 2 - worldX * z),
      y: Math.round(rect.height / 2 - worldY * z),
    });
  }, [zoom]);

  // Center on the Origin & upper branching split on initial mount
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const rootPos = nodeMap.get('root_0');
    if (rootPos) {
      const initZoom = 0.72;
      setZoom(initZoom);
      setPan({
        x: Math.round(rect.width / 2 - rootPos.x * initZoom),
        y: Math.round(52 - rootPos.y * initZoom),
      });
    }
  }, [nodeMap]);

  const handleFitAll = () => {
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const fitZ = Math.max(
      0.24,
      Math.min(0.85, Math.min((rect.width - 24) / WORLD_W, (rect.height - 24) / WORLD_H))
    );
    setZoom(fitZ);
    setPan({
      x: Math.round((rect.width - WORLD_W * fitZ) / 2),
      y: Math.round((rect.height - WORLD_H * fitZ) / 2),
    });
  };

  const handleStepZoom = (delta: number) => {
    const vp = viewportRef.current;
    const nextZ = Math.max(0.24, Math.min(1.25, Number((zoom + delta).toFixed(2))));
    if (!vp) {
      setZoom(nextZ);
      return;
    }
    const rect = vp.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const worldX = (cx - pan.x) / zoom;
    const worldY = (cy - pan.y) / zoom;
    setZoom(nextZ);
    setPan({
      x: Math.round(cx - worldX * nextZ),
      y: Math.round(cy - worldY * nextZ),
    });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextZ = Math.max(0.24, Math.min(1.25, zoom * factor));
    const worldX = (mx - pan.x) / zoom;
    const worldY = (my - pan.y) / zoom;
    setZoom(nextZ);
    setPan({
      x: Math.round(mx - worldX * nextZ),
      y: Math.round(my - worldY * nextZ),
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragRef.current.moved = true;
    }
    setPan({
      x: dragRef.current.origPanX + dx,
      y: dragRef.current.origPanY + dy,
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const baseUnlockedCount = getUnlockedBaseSkillCount(sim.snapshot.unlockedSkills);
  const apexUnlocked = isApexSkillUnlocked(sim.snapshot);
  const apexTotalLv = getTotalApexSkillLevel(sim.snapshot);
  const apexShardLv = getSafeApexShardLevel(sim.snapshot);
  const apexSpLv = getSafeApexSpLevel(sim.snapshot);
  const totalOwnedPoints = baseUnlockedCount + apexSpLv + sim.snapshot.skillPoints;
  const firstMissingBaseNode = useMemo(
    () => BASE_SKILL_NODES.find((n) => !sim.snapshot.unlockedSkills[n.id]) ?? null,
    [sim.snapshot.unlockedSkills, baseUnlockedCount]
  );
  const ultimateCount = SKILL_NODES.filter(
    (n) => n.isUltimate && sim.snapshot.unlockedSkills[n.id]
  ).length;
  const wingCounts = getWingUnlockCounts(sim.snapshot.unlockedSkills);

  const awakeningLv = sim.snapshot.relics['skillful_awakening'] ?? 0;
  const spDiscountPct = Math.round((1 - getSkillPointDiscountFactor(awakeningLv)) * 100);
  const spCost1 = getSkillPointBulkCostBn(sim.snapshot.skillPointsPurchased, 1, awakeningLv);
  const spCost5 = getSkillPointBulkCostBn(sim.snapshot.skillPointsPurchased, 5, awakeningLv);
  const spCost10 = getSkillPointBulkCostBn(sim.snapshot.skillPointsPurchased, 10, awakeningLv);
  const canAfford1 = bnGte(sim.snapshot.astralShards, spCost1);
  const canAfford5 = bnGte(sim.snapshot.astralShards, spCost5);
  const canAfford10 = bnGte(sim.snapshot.astralShards, spCost10);
  const hoveredLock = hoveredNode ? getLockStatus(hoveredNode.id) : null;

  const jumpTargets: Array<{
    id: string;
    label: string;
    col: number;
    row: number;
    zoom: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'origin',
      label: 'Origin',
      col: 0,
      row: 1.5,
      zoom: 0.72,
      icon: <Compass className="w-3.5 h-3.5 text-[#F0B849]" />,
    },
    {
      id: 'juggernaut',
      label: 'Bastion',
      col: -6.5,
      row: 4.5,
      zoom: 0.74,
      icon: <Shield className="w-3.5 h-3.5 text-blue-400" />,
    },
    {
      id: 'berserker',
      label: 'Berserker',
      col: -2.0,
      row: 4.5,
      zoom: 0.74,
      icon: <Swords className="w-3.5 h-3.5 text-rose-400" />,
    },
    {
      id: 'fortune',
      label: 'Fortune',
      col: 2.0,
      row: 4.5,
      zoom: 0.74,
      icon: <Sparkles className="w-3.5 h-3.5 text-[#D99B26]" />,
    },
    {
      id: 'arcanist',
      label: 'Arcanist',
      col: 6.5,
      row: 4.5,
      zoom: 0.74,
      icon: <Zap className="w-3.5 h-3.5 text-sky-400" />,
    },
    {
      id: 'ultimates',
      label: 'Ultimates',
      col: 0,
      row: 18.8,
      zoom: 0.54,
      icon: <Crown className="w-3.5 h-3.5 text-[#FDE047]" />,
    },
    {
      id: 'apex',
      label: 'Apex ∞',
      col: 0,
      row: 20.6,
      zoom: 0.72,
      icon: <InfinityIcon className="w-3.5 h-3.5 text-[#FDE047]" />,
    },
  ];

  const wingHeaders: Array<{ branch: Exclude<SkillBranchId, 'root' | 'hybrid' | 'apex'>; col: number }> = [
    { branch: 'juggernaut', col: -6.5 },
    { branch: 'berserker', col: -2.0 },
    { branch: 'fortune', col: 2.0 },
    { branch: 'arcanist', col: 6.5 },
  ];

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-white/[0.08]">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#F1F5F9] tracking-wide">
            Grand Constellation Skill Web ({BASE_SKILL_COUNT} + ∞ Apex)
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
            <span>Available SP: </span>
            <span className="font-mono font-semibold text-[#F0B849]">
              {sim.snapshot.skillPoints}
            </span>
            <span className="mx-2 text-white/20">·</span>
            <span>Constellations: </span>
            <span className="font-mono text-[#F1F5F9]">
              {baseUnlockedCount} / {BASE_SKILL_COUNT}
            </span>
            <span className="mx-2 text-white/20">·</span>
            <span>Ultimates: </span>
            <span className="font-mono text-[#FDE047]">{ultimateCount} / 7</span>
            <span className="mx-2 text-white/20">·</span>
            <span>Omniscience: </span>
            <span className="font-mono text-[#FDE047]">
              {apexUnlocked ? `Lv ${apexTotalLv} (∞)` : `Locked`}
            </span>
            <span className="mx-2 text-white/20">·</span>
            <span className="text-emerald-400">Persists Across Ascensions</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Wing & Capstone Camera Jumpers */}
          <div className="flex items-center gap-1 p-1 bg-[#0E1218] border border-white/[0.08] rounded-md">
            {jumpTargets.map((jt) => (
              <button
                key={jt.id}
                type="button"
                onClick={() =>
                  focusWorldPoint(
                    PAD_X + (jt.col - MIN_COL) * X_UNIT,
                    PAD_Y + jt.row * Y_UNIT,
                    jt.zoom
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#CBD5E1] hover:text-[#F1F5F9] hover:bg-[#1E2633] rounded whitespace-nowrap transition-colors"
              >
                {jt.icon}
                <span>{jt.label}</span>
              </button>
            ))}
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 p-1 bg-[#0E1218] border border-white/[0.08] rounded-md">
            <button
              type="button"
              onClick={() => handleStepZoom(-0.12)}
              className="p-1 text-[#94A3B8] hover:text-white"
              title="Zoom out"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] text-[#CBD5E1] min-w-[38px] text-center tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => handleStepZoom(0.12)}
              className="p-1 text-[#94A3B8] hover:text-white"
              title="Zoom in"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitAll}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-[#CBD5E1] hover:text-[#F0B849] hover:bg-[#1E2633] rounded whitespace-nowrap"
              title="Fit entire skill web into view"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Fit</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onRespec}
            disabled={baseUnlockedCount === 0 && apexSpLv === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-white/[0.12] bg-[#1E2633] text-[#F1F5F9] hover:border-[#D99B26]/60 hover:text-[#F0B849] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Full Respec</span>
          </button>
        </div>
      </div>

      {/* Persistent Shard-to-Skill-Point Purchase Strip (Uncapped for Infinite Astral Omniscience) */}
      <div className="mt-2 px-4 py-2 bg-[#141A24] border border-[#D99B26]/30 rounded-md flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-mono text-[#CBD5E1] tabular-nums flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-[#F0B849] font-semibold">
            Astral Shards: {bnFormat(sim.snapshot.astralShards, 0)}
          </span>
          <span className="text-white/20">·</span>
          <span>
            Total Owned SP: {totalOwnedPoints}
          </span>
          {spDiscountPct > 0 && (
            <>
              <span className="text-white/20">·</span>
              <span className="text-emerald-400">Awakening Discount: -{spDiscountPct}%</span>
            </>
          )}
          <span className="text-white/20">·</span>
          <span className="text-[#94A3B8]">
            Ultimates: 12/wing (8+8 Hybrid) · Final ∞ Apex: All {BASE_SKILL_COUNT}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!canAfford1}
            onClick={() => onBuySkillPoints(1)}
            className="px-2.5 py-1 text-xs font-semibold font-mono rounded bg-[#D99B26] text-[#0E1218] hover:bg-[#F0B849] disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap tabular-nums"
          >
            +1 SP ({bnFormat(spCost1, 0)})
          </button>
          <button
            type="button"
            disabled={!canAfford5}
            onClick={() => onBuySkillPoints(5)}
            className="px-2.5 py-1 text-xs font-semibold font-mono rounded border border-[#D99B26]/60 bg-[#1E2633] text-[#F0B849] hover:bg-[#D99B26]/20 disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap tabular-nums"
          >
            +5 SP ({bnFormat(spCost5, 0)})
          </button>
          <button
            type="button"
            disabled={!canAfford10}
            onClick={() => onBuySkillPoints(10)}
            className="px-2.5 py-1 text-xs font-semibold font-mono rounded border border-[#D99B26]/40 bg-[#1E2633] text-[#CBD5E1] hover:text-[#F0B849] hover:bg-[#D99B26]/15 disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap tabular-nums"
          >
            +10 SP ({bnFormat(spCost10, 0)})
          </button>
        </div>
      </div>

      {/* Astral Omniscience Infinite Upgrade Dock (Active once all 167 base constellations are unlocked) */}
      {apexUnlocked && (
        <div className="mt-2 px-4 py-2.5 bg-gradient-to-r from-[#1D1A10] via-[#171926] to-[#141A24] border border-[#FDE047]/45 rounded-md flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-[#FDE047]">
                <InfinityIcon className="w-3.5 h-3.5" />
                Astral Omniscience · Lv {apexTotalLv}
              </span>
              <span className="text-white/20">·</span>
              <span className="text-[#CBD5E1]">
                Shard Lv {apexShardLv} + SP Lv {apexSpLv}
              </span>
              <span className="text-white/20">·</span>
              <span className="text-emerald-400">
                DMG/HP ×{bnFormat(bnPow(1.18, apexTotalLv), 2)} · XP/Shards ×
                {bnFormat(bnPow(1.15, apexTotalLv), 2)} · Crit +{apexTotalLv * 4}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* 4-Way Shard Bulk Bar (Same 1.55^Lv curve as Infinite Enhancements) */}
            <div className="grid grid-cols-4 rounded overflow-hidden border border-[#FDE047]/40 bg-[#18202C] divide-x divide-white/[0.1]">
              {([1, 5, 10, 100] as const).map((qty) => {
                const cost = getApexSkillShardBulkCostBn(apexShardLv, qty);
                const ok = bnGte(sim.snapshot.astralShards, cost);
                return (
                  <button
                    key={qty}
                    type="button"
                    disabled={!ok}
                    onClick={() => onUpgradeApexShards(qty)}
                    title={`Upgrade Astral Omniscience +${qty} for ${bnFormat(cost, 1)} Astral Shards`}
                    className="px-2 py-1 flex flex-col items-center leading-tight font-mono text-[10px] tabular-nums text-[#F1F5F9] hover:bg-[#FDE047]/15 hover:text-[#FDE047] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <span className="font-semibold">+{qty}</span>
                    <span className="text-[#94A3B8]">{bnFormat(cost, 0)}</span>
                  </button>
                );
              })}
            </div>

            {/* Multi-SP Investment Controls */}
            <div className="flex items-center rounded overflow-hidden border border-sky-400/40 bg-[#18202C] divide-x divide-white/[0.1]">
              {([1, 5, 10, 'max'] as const).map((qty) => {
                const disabled =
                  sim.snapshot.skillPoints <= 0 ||
                  (typeof qty === 'number' && sim.snapshot.skillPoints < qty);
                return (
                  <button
                    key={String(qty)}
                    type="button"
                    disabled={disabled}
                    onClick={() => onUpgradeApexSp(qty)}
                    title={
                      qty === 'max'
                        ? `Invest all ${sim.snapshot.skillPoints} SP into Astral Omniscience`
                        : `Invest +${qty} SP into Astral Omniscience`
                    }
                    className="px-2 py-1.5 font-mono text-[11px] font-semibold tabular-nums text-sky-300 hover:bg-sky-400/15 hover:text-sky-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    {qty === 'max' ? `Max SP (${sim.snapshot.skillPoints})` : `+${qty} SP`}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Live Node Inspector Strip */}
      <div className="mt-2 mb-2 px-4 py-2 bg-[#0E1218] border border-white/[0.08] rounded-md flex items-center justify-between gap-4 min-h-[46px]">
        {hoveredNode ? (
          <>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="font-mono font-semibold"
                  style={{ color: getBranchAccent(hoveredNode.branch) }}
                >
                  {hoveredNode.stratum === 0
                    ? 'Origin'
                    : hoveredNode.isInfiniteCapstone
                      ? `Infinite Apex · Lv ${apexTotalLv} (∞)`
                      : hoveredNode.isUltimate
                        ? 'Apex Ultimate · Row 20'
                        : `Stratum ${hoveredNode.stratum}`}
                </span>
                <span className="text-white/20">·</span>
                <span className="font-semibold text-[#F1F5F9]">{hoveredNode.name}</span>
                {hoveredNode.isTradeoff && (
                  <>
                    <span className="text-white/20">·</span>
                    <span className="font-mono text-[11px] text-purple-300 inline-flex items-center gap-1">
                      <Scale className="w-3 h-3" />
                      Trade-Off Pact
                    </span>
                  </>
                )}
                {hoveredNode.branch === 'hybrid' && !hoveredNode.isTradeoff && !hoveredNode.isUltimate && (
                  <>
                    <span className="text-white/20">·</span>
                    <span className="font-mono text-[11px] text-purple-300">Cross-Wing Bridge</span>
                  </>
                )}
                {hoveredLock && hoveredLock.allPreviousCheck && (
                  <>
                    <span className="text-white/20">·</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        hoveredLock.allPreviousCheck.met ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      Gate: {hoveredLock.allPreviousCheck.current}/{hoveredLock.allPreviousCheck.required} Constellations
                    </span>
                  </>
                )}
                {hoveredLock && hoveredLock.wingChecks.length > 0 && (
                  <>
                    <span className="text-white/20">·</span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {hoveredLock.wingChecks.map((wc, idx) => (
                        <span
                          key={wc.wing}
                          className={wc.met ? 'text-emerald-400' : 'text-amber-300'}
                        >
                          {idx > 0 ? ' & ' : 'Gate: '}
                          {SKILL_BRANCH_META[wc.wing].shortName} {wc.current}/{wc.required}
                        </span>
                      ))}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-[#94A3B8] truncate mt-0.5">{hoveredNode.summary}</p>
            </div>
            <span className="font-mono text-xs text-[#F0B849] whitespace-nowrap shrink-0 tabular-nums">
              {hoveredNode.formulaText}
            </span>
          </>
        ) : (
          <p className="text-xs text-[#94A3B8]">
            Purchase permanent Skill Points with Astral Shards above—your Constellation persists across every Ascension. Unlock all {BASE_SKILL_COUNT} nodes to awaken infinite Astral Omniscience at the bottom.
          </p>
        )}
      </div>

      {/* Interactive Pan-and-Zoom Gigantic Skill Web Viewport */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative flex-1 min-h-0 overflow-hidden rounded-lg border border-white/[0.08] bg-[#0B0F16] select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Subtle Dot Matrix Background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(148,163,184,0.45) 1px, transparent 1px)',
            backgroundSize: `${Math.max(14, Math.round(28 * zoom))}px ${Math.max(14, Math.round(28 * zoom))}px`,
            backgroundPosition: `${pan.x % 28}px ${pan.y % 28}px`,
          }}
        />

        {/* Transformed World Stage */}
        <div
          style={{
            width: WORLD_W,
            height: WORLD_H,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="relative will-change-transform"
        >
          {/* Directional Wing Column Guides */}
          {wingHeaders.map((wh) => {
            const meta = SKILL_BRANCH_META[wh.branch];
            const leftPx = PAD_X + (wh.col - MIN_COL) * X_UNIT - 240;
            const wingInvested = wingCounts[wh.branch as PrimaryWingId] ?? 0;
            const ultReady = wingInvested >= 12;
            return (
              <div
                key={wh.branch}
                style={{
                  left: leftPx,
                  top: 120,
                  width: 480,
                  height: WORLD_H - 180,
                  borderColor: `${meta.accent}22`,
                  background: `linear-gradient(180deg, ${meta.accent}09 0%, transparent 90%)`,
                }}
                className="pointer-events-none absolute rounded-xl border border-dashed"
              >
                <div
                  className="px-4 py-2 text-center font-[var(--font-display)] text-sm font-semibold tracking-wider uppercase"
                  style={{ color: meta.accent }}
                >
                  {meta.name}
                  <div className="font-sans text-[11px] font-normal normal-case text-[#94A3B8] mt-0.5">
                    {meta.subtitle}
                    <span className="mx-1.5 text-white/25">·</span>
                    <span
                      className={`font-mono tabular-nums ${
                        ultReady ? 'text-emerald-400 font-semibold' : 'text-[#CBD5E1]'
                      }`}
                    >
                      {wingInvested}/12 for Ultimate
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Ultimate Row Backdrop Banner (Row 19) */}
          <div
            style={{
              left: PAD_X - 96,
              top: PAD_Y + 19 * Y_UNIT - 54,
              width: WORLD_W - PAD_X * 2 + 192,
              height: 118,
            }}
            className="pointer-events-none absolute rounded-xl border border-[#D99B26]/35 bg-[#D99B26]/[0.05]"
          >
            <div className="text-center pt-1 font-[var(--font-display)] text-xs font-semibold tracking-[0.2em] uppercase text-[#F0B849]">
              Apex Ultimate Tier · Row 20
            </div>
          </div>

          {/* Infinite 168th Finale Backdrop Banner (Row 21) */}
          <div
            style={{
              left: PAD_X + (0 - MIN_COL) * X_UNIT - 290,
              top: PAD_Y + 21 * Y_UNIT - 74,
              width: 580,
              height: 210,
            }}
            className={`pointer-events-none absolute rounded-xl border ${
              apexUnlocked
                ? 'border-[#FDE047]/65 bg-[#FDE047]/[0.08] shadow-[0_0_32px_rgba(253,224,71,0.14)]'
                : 'border-[#FDE047]/25 bg-[#FDE047]/[0.03]'
            }`}
          >
            <div className="text-center pt-1.5 font-[var(--font-display)] text-xs font-semibold tracking-[0.22em] uppercase text-[#FDE047]">
              Infinite Constellation Finale · Requires All {BASE_SKILL_COUNT} Nodes
            </div>
          </div>

          {/* SVG Connection Web */}
          <svg
            width={WORLD_W}
            height={WORLD_H}
            className="pointer-events-none absolute inset-0"
          >
            {edges.map((edge) => {
              const fromUnlocked = Boolean(sim.snapshot.unlockedSkills[edge.fromId]);
              const toIsApex = edge.toId === APEX_SKILL_ID;
              const toUnlocked = toIsApex
                ? apexUnlocked && apexTotalLv > 0
                : Boolean(sim.snapshot.unlockedSkills[edge.toId]);
              const toUnlockable = toIsApex ? apexUnlocked : canUnlock(edge.toId);
              const bothActive = fromUnlocked && toUnlocked;
              const isNextStep = fromUnlocked && !toUnlocked && toUnlockable;
              const strokeColor = bothActive
                ? getBranchAccent(edge.toBranch)
                : isNextStep
                  ? '#F0B849'
                  : toIsApex
                    ? 'rgba(253, 224, 71, 0.24)'
                    : edge.isHybrid
                      ? 'rgba(192, 132, 252, 0.22)'
                      : 'rgba(148, 163, 184, 0.16)';

              return (
                <line
                  key={edge.key}
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke={strokeColor}
                  strokeWidth={bothActive ? 2.6 : isNextStep ? 2 : 1.3}
                  strokeDasharray={(edge.isHybrid || toIsApex) && !bothActive ? '5 4' : undefined}
                />
              );
            })}
          </svg>

          {/* All 167 Base Nodes + 168th Infinite Apex Finale */}
          {SKILL_NODES.map((node) => {
            const pos = nodeMap.get(node.id)!;
            const lock = getLockStatus(node.id);
            const unlocked = lock.unlocked;
            const unlockable = lock.canUnlock;
            const accent = getBranchAccent(node.branch);
            const isRoot = node.id === 'root_0';
            const isUlt = Boolean(node.isUltimate);
            const isApex = Boolean(node.isInfiniteCapstone);
            const isTradeoff = Boolean(node.isTradeoff);

            // Dedicated Interactive Infinite Apex Card (direct Shard bulk + multi-SP buttons inside the node!)
            if (isApex) {
              const w = 520;
              const h = 152;
              return (
                <div
                  key={node.id}
                  onMouseEnter={() => setHoveredNode(node)}
                  onPointerDown={(e) => e.stopPropagation()}
                  style={{
                    left: pos.x - w / 2,
                    top: pos.y - 38,
                    width: w,
                    minHeight: h,
                    borderColor: apexUnlocked ? '#FDE047' : 'rgba(253, 224, 71, 0.35)',
                  }}
                  className={`absolute rounded-lg border px-3.5 py-2.5 text-left flex flex-col justify-between gap-2 ${
                    apexUnlocked
                      ? 'bg-gradient-to-br from-[#2A2210] via-[#191E2D] to-[#131824] text-[#F1F5F9] shadow-[0_0_26px_rgba(253,224,71,0.22)]'
                      : 'bg-[#0D121B]/95 text-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-[var(--font-display)] text-sm font-bold text-[#FDE047] inline-flex items-center gap-1.5">
                      <InfinityIcon className="w-4 h-4 shrink-0" />
                      {node.name}
                    </span>
                    <span
                      className={`text-xs font-mono font-semibold uppercase tabular-nums ${
                        apexUnlocked ? 'text-[#FDE047]' : 'text-amber-300'
                      }`}
                    >
                      {apexUnlocked
                        ? `Lv ${apexTotalLv} / ∞ (Shard ${apexShardLv} · SP ${apexSpLv})`
                        : `Locked · ${baseUnlockedCount}/${BASE_SKILL_COUNT}`}
                    </span>
                  </div>

                  <div className="text-[11px] font-mono text-emerald-300/95 tabular-nums">
                    {apexTotalLv > 0
                      ? `Active: DMG/HP ×${bnFormat(bnPow(1.18, apexTotalLv), 2)} · XP/Shards ×${bnFormat(bnPow(1.15, apexTotalLv), 2)} · Crit +${apexTotalLv * 4}% · CD +${apexTotalLv * 25}% · Wave +${apexTotalLv * 22}%`
                      : node.formulaText}
                  </div>

                  {apexUnlocked ? (
                    <div className="space-y-1.5 pt-1 border-t border-white/[0.1]">
                      {/* 4-Way Shard Bulk Upgrade Bar */}
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono uppercase text-[#F0B849] w-14 shrink-0">
                          Shards
                        </span>
                        <div className="flex-1 grid grid-cols-4 rounded overflow-hidden border border-[#FDE047]/45 bg-[#121824] divide-x divide-white/[0.1]">
                          {([1, 5, 10, 100] as const).map((qty) => {
                            const cost = getApexSkillShardBulkCostBn(apexShardLv, qty);
                            const ok = bnGte(sim.snapshot.astralShards, cost);
                            return (
                              <button
                                key={qty}
                                type="button"
                                disabled={!ok}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpgradeApexShards(qty);
                                }}
                                className="py-1 px-1 flex flex-col items-center leading-tight font-mono text-[10px] tabular-nums text-[#F1F5F9] hover:bg-[#FDE047]/20 hover:text-[#FDE047] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              >
                                <span className="font-semibold">+{qty}</span>
                                <span className="text-[#94A3B8]">{bnFormat(cost, 0)}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Multi-SP Upgrade Bar */}
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono uppercase text-sky-300 w-14 shrink-0">
                          SP ({sim.snapshot.skillPoints})
                        </span>
                        <div className="flex-1 grid grid-cols-4 rounded overflow-hidden border border-sky-400/45 bg-[#121824] divide-x divide-white/[0.1]">
                          {([1, 5, 10, 'max'] as const).map((qty) => {
                            const disabled =
                              sim.snapshot.skillPoints <= 0 ||
                              (typeof qty === 'number' && sim.snapshot.skillPoints < qty);
                            return (
                              <button
                                key={String(qty)}
                                type="button"
                                disabled={disabled}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpgradeApexSp(qty);
                                }}
                                className="py-1.5 px-1 font-mono text-[10px] font-semibold tabular-nums text-sky-300 hover:bg-sky-400/20 hover:text-sky-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              >
                                {qty === 'max' ? `Max (${sim.snapshot.skillPoints})` : `+${qty} SP`}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/[0.08]">
                      <span className="text-[11px] font-mono text-amber-300/90">
                        Unlock the remaining {BASE_SKILL_COUNT - baseUnlockedCount} constellation
                        {BASE_SKILL_COUNT - baseUnlockedCount === 1 ? '' : 's'} above to awaken.
                      </span>
                      {firstMissingBaseNode && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const targetPos = nodeMap.get(firstMissingBaseNode.id);
                            if (targetPos) {
                              setHoveredNode(firstMissingBaseNode);
                              focusWorldPoint(targetPos.x, targetPos.y, 0.86);
                            }
                          }}
                          className="px-2.5 py-1 text-[11px] font-mono font-semibold rounded bg-[#D99B26]/20 border border-[#D99B26]/60 text-[#F0B849] hover:bg-[#D99B26]/30 whitespace-nowrap cursor-pointer"
                        >
                          Locate Missing
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            const w = isRoot ? 240 : isUlt ? 186 : CARD_W;
            const h = isRoot ? 68 : isUlt ? 68 : CARD_H;

            const ultGateBadge =
              isUlt && !unlocked && lock.wingChecks.length > 0
                ? lock.wingChecks.map((c) => `${c.current}/${c.required}`).join('·')
                : null;
            const ultGateBlocked =
              isUlt && !unlocked && lock.wingChecks.some((c) => !c.met);

            return (
              <button
                key={node.id}
                type="button"
                onMouseEnter={() => setHoveredNode(node)}
                onFocus={() => setHoveredNode(node)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragRef.current.moved) return;
                  if (unlockable) onUnlock(node.id);
                }}
                style={{
                  left: pos.x - w / 2,
                  top: pos.y - h / 2,
                  width: w,
                  height: h,
                  borderColor: unlocked
                    ? accent
                    : unlockable
                      ? isTradeoff
                        ? '#C084FC'
                        : '#F0B849'
                      : isUlt
                        ? 'rgba(217, 155, 38, 0.3)'
                        : isTradeoff
                          ? 'rgba(192, 132, 252, 0.24)'
                          : 'rgba(255, 255, 255, 0.08)',
                }}
                className={`absolute rounded-md border px-2.5 py-1.5 text-left transition-colors flex flex-col justify-between ${
                  unlocked
                    ? 'bg-[#1C2636] text-[#F1F5F9] shadow-[0_0_12px_rgba(0,0,0,0.45)]'
                    : unlockable
                      ? 'bg-[#121925] text-[#F1F5F9] hover:bg-[#1B2536] cursor-pointer'
                      : 'bg-[#0D121B]/90 text-[#64748B] cursor-default'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`font-semibold truncate inline-flex items-center gap-1 ${
                      isRoot || isUlt ? 'text-[12px]' : 'text-[11px]'
                    }`}
                  >
                    {node.name}
                  </span>
                  <span
                    className={`text-[9px] font-mono shrink-0 uppercase tabular-nums ${
                      unlocked
                        ? 'text-emerald-400'
                        : unlockable
                          ? 'text-[#F0B849]'
                          : ultGateBlocked
                            ? 'text-amber-300/85'
                            : isUlt
                              ? 'text-[#D99B26]/80'
                              : isTradeoff
                                ? 'text-purple-400/80'
                                : 'text-[#475569]'
                    }`}
                  >
                    {unlocked
                      ? 'On'
                      : unlockable
                        ? 'Buy'
                        : ultGateBadge
                          ? ultGateBadge
                          : isUlt
                            ? 'Ult'
                            : isTradeoff
                              ? 'Pact'
                              : `S${node.stratum}`}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-[#94A3B8] truncate tabular-nums">
                  {node.formulaText}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
