/**
 * Taskbar Knight 2.0 — Core Decoupled Idle RPG Simulation Engine
 * - 4 Core Attributes: STR, VIT, DEX, MNA (Mana)
 * - Uncapped Multi-Tier Over-Crit System (100%+ rolls 2x, 3x, 5x+ compound crits)
 * - Auto-firing Sword-Element Mana Special Waves piercing all enemies ahead
 * - Chest-only 10 Armor Plates & 30 Swords across 20 Biomes (cumulative 5-stage weighted pool + +0..+50 forging)
 * - Rebalanced Overlap Math: Tier T at +50 == Tier T+1 at +15
 * - 168-Node Persistent Constellation Skill Web funded by Astral Shards with Ultimate Wing Gates
 * - 26 Ascension Relics with BigNum 1x/5x/10x/100x bulk upgrades & Power-Scaled Ascension Starts
 * - Versioned Save v6 with safe v1..v5 migration, Base64 backup & O(1) Offline Progress
 */

import {
  BigNum,
  bnAdd,
  bnFloor,
  bnFormat,
  bnFromNumber,
  bnGte,
  bnMul,
  bnMulNum,
  bnPow,
  bnRatio,
  bnSub,
  bnToNumber,
} from './bigNumber';
import {
  APEX_SKILL_ID,
  ARMOR_TIERS,
  ASCENSION_RELICS,
  BASE_SKILL_COUNT,
  BASE_SKILL_NODES,
  EnemyDef,
  formatCritDamageLabel,
  getApexSkillShardBulkCostBn,
  getArmorDefense,
  getArmorHpMultiplier,
  getBiomeForStage,
  getCritTierVisual,
  getEnemiesForStage,
  getGiganticBossForStage,
  getPendingAscensionSkillPoints,
  getRelicBulkCostBn,
  getSwordDamageMultiplier,
  GiganticBossDef,
  MAX_FORGE_LEVEL,
  PrimaryWingId,
  rollWeightedGearDrop,
  SKILL_NODES,
  SWORD_TIERS,
} from './gameData';
import { HeroAnimState } from './pixelSpriteEngine';
import { soundFx } from './soundFx';

export const SAVE_STORAGE_KEY = 'taskbar_knight_save_v1';
export const SAVE_VERSION = 6;

export interface GearInventorySlot {
  owned: boolean;
  level: number; // 0..50 (number of sacrificed duplicates)
  duplicates: number; // spare un-sacrificed copies from chests
}

export interface SkillLockStatus {
  unlocked: boolean;
  canUnlock: boolean;
  hasPoints: boolean;
  hasParent: boolean;
  wingChecks: Array<{ wing: PrimaryWingId; current: number; required: number; met: boolean }>;
  allPreviousCheck?: { current: number; required: number; met: boolean };
}

export interface ActiveEnemy {
  uid: number;
  def: EnemyDef;
  x: number;
  hp: BigNum;
  maxHp: BigNum;
  atk: BigNum;
  xpReward: BigNum;
  isMiniBoss: boolean;
  isBoss: boolean;
  isGiganticBoss?: boolean;
  giganticBossDef?: GiganticBossDef;
  bossStrikeCount?: number;
  bossAttackFlash?: number;
  attackCooldown: number;
  hitFlashTimer: number;
  dead: boolean;
}

export interface ActiveProjectile {
  uid: number;
  sourceUid?: number;
  x: number;
  y: number;
  vx: number;
  damage: BigNum;
  type: NonNullable<EnemyDef['projectileType']>;
}

export interface ActiveSmiteEffect {
  uid: number;
  heroX: number;
  targetX: number;
  impactYOffset: number; // Height above groundY for thunderbolt impact & blast center
  primaryColor: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
  seed: number;
  isEcho: boolean;
}

export interface ActiveChest {
  uid: number;
  x: number;
  isGilded: boolean;
  opened: boolean;
  openProgress: number;
  rewardLabel?: string;
}

export interface FloatingText {
  uid: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  critTier?: number;
}

export interface StageClearRecord {
  stage: number;
  clearSeconds: number;
  enemiesSlain: number;
  chestsOpened: number;
  deathless: boolean;
  bonusStatPoints: number;
  xpEarned: BigNum;
  timestamp: number;
}

export interface OfflineReport {
  elapsedSeconds: number;
  cappedSeconds: number;
  xpGained: BigNum;
  stagesCleared: number;
  enemiesSlain: number;
  chestsOpened: number;
}

export interface DerivedStats {
  damage: BigNum;
  maxHp: BigNum;
  maxShield: BigNum;
  maxMana: number;
  manaRegenPerSec: number;
  manaOnHit: number;
  specialSmiteMultiplier: number;
  specialSmiteDamage: BigNum;
  specialEchoChance: number;
  specialCritBonus: number;
  flatArmor: number;
  damageReduction: number;
  thornsPct: number;
  lifestealPct: number;
  regenPerSec: BigNum;
  attackSpeed: number;
  critChance: number;
  critDamage: number;
  bossDamageBonus: number;
  walkSpeedPxPerSec: number;
  furyPerHit: number;
  executeBonus: number;
  cleavePct: number;
  xpMultiplier: number;
  xpMultiplierBn: BigNum;
  chestRateMultiplier: number;
  lootLuckBonus: number;
  doubleCopyChance: number;
  forgeBonusMultiplier: number;
  fireProcPct: number;
  lightningProcPct: number;
  offlineYieldMultiplier: number;
  offlineCapHours: number;
  shardMultiplier: number;
  shardMultiplierBn: BigNum;
  doubleXpChance: number;
  unlockedMaxSpeed: number;
  hasImmortalBastion: boolean;
  hasCataclysmicRampage: boolean;
  hasMidasSingularity: boolean;
  hasAstralSupernova: boolean;
  dpsEstimate: BigNum;
}

export interface GameSnapshot {
  version: number;
  lastSavedTimestamp: number;
  // Hero progression
  level: number;
  xp: BigNum;
  statPoints: number;
  skillPoints: number;
  skillPointsPurchased: number; // Cumulative SP purchased with Astral Shards (persists across Ascensions)
  str: number;
  vit: number;
  dex: number;
  mna: number; // 4th Core Stat: Mana
  // Equipped Gear & Forge Inventories
  armorTier: number;
  swordTier: number;
  armorInventory: Record<number, GearInventorySlot>;
  swordInventory: Record<number, GearInventorySlot>;
  autoFuseDuplicates: boolean;
  // Persistent Grand Constellation Skill Web + Infinite 168th Apex Capstone
  unlockedSkills: Record<string, boolean>;
  apexSkillShardLevels: number; // Infinite ranks bought with Astral Shards (1.55^Lv, permanent across Respec)
  apexSkillSpLevels: number; // Infinite ranks bought with Skill Points (refunded on Respec)
  // Stage & run state
  stage: number;
  highestStage: number;
  bestAscendedStage: number; // All-time highest stage ever Ascended from (gates earning new SP)
  runStartStage: number; // Stage this Ascension run started on (guards against zero-clear Ascension spam)
  lockStage: boolean;
  autoAllocateStats: boolean;
  safeStartEnabled: boolean; // Power-Scaled Ascension Start (enabled) vs Stage 1 Reset (disabled)
  // Prestige / Ascension (26 upgrades: 15 capped front + 11 infinite bottom)
  ascensions: number;
  astralShards: BigNum;
  relics: Record<string, number>;
  // Lifetime counters
  totalKills: number;
  totalStagesCleared: number;
  totalChestsOpened: number;
  totalDeaths: number;
  totalSpecialsCast: number;
  bestClearSeconds: number | null;
}

export interface LiveSimulationState {
  snapshot: GameSnapshot;
  derived: DerivedStats;
  stageWidth: number;
  heroX: number;
  heroHp: BigNum;
  heroShield: BigNum;
  heroMana: number;
  heroAnim: HeroAnimState;
  heroAnimTime: number;
  heroAttackCooldown: number;
  heroHitFlash: number;
  heroDeathTimer: number;
  immortalBastionCd: number;
  furyStacks: number;
  hitCounter: number;
  frenzyTimer: number;
  meteorTimer: number;
  echoWaveQueueTimer: number;
  outOfCombatTimer: number;
  scrollOffset: number;
  stageElapsedSeconds: number;
  diedThisStage: boolean;
  consecutiveStageDeaths: number;
  stagesClearedThisRun: number;
  stageKills: number;
  stageChests: number;
  stageXpEarned: BigNum;
  enemies: ActiveEnemy[];
  projectiles: ActiveProjectile[];
  smiteEffects: ActiveSmiteEffect[];
  chests: ActiveChest[];
  floatingTexts: FloatingText[];
  lastClearRecord: StageClearRecord | null;
  pendingOfflineReport: OfflineReport | null;
  eventLog: string[];
  bossImpactShake: number;
  time: number;
}

export function getXpRequired(level: number): BigNum {
  return bnMulNum(bnPow(2, Math.max(0, level - 1)), 100);
}

/**
 * Reworked Enemy HP Curve:
 * Keeps Stages 1..10 approachable for the first Ascension, then accelerates
 * smoothly past Stage 10 so multi-tier Over-Crits (2x..5x+), +50 forging, and
 * persistent Constellation builds stay challenging and rewarding into deep endgame.
 */
export function getEnemyBaseHp(stage: number): BigNum {
  const s = Math.max(0, stage - 1);
  const base = bnMulNum(bnPow(1.46, s), 68);
  if (s <= 10) return base;
  const overCritScale = bnPow(1.018, Math.pow(s - 10, 1.42));
  return bnMul(base, overCritScale);
}

export function getEnemyBaseAtk(stage: number): BigNum {
  const s = Math.max(0, stage - 1);
  const base = bnMulNum(bnPow(1.35, s), 11.5);
  if (s <= 15) return base;
  return bnMul(base, bnPow(1.006, Math.pow(s - 15, 1.32)));
}

export function getEnemyBaseXp(stage: number): BigNum {
  const s = Math.max(0, stage - 1);
  const base = bnMulNum(bnPow(1.44, s), 22);
  if (s <= 10) return base;
  return bnMul(base, bnPow(1.008, Math.pow(s - 10, 1.35)));
}

export function getPendingAstralShards(
  highestStage: number,
  shardMultiplier: number | BigNum
): BigNum {
  if (highestStage < 5) return bnFromNumber(0);
  // Smooth polynomial progression with rewarding deep-stage scaling past Stage 20
  const s = highestStage - 4;
  const deep = Math.max(0, highestStage - 20);
  const baseShards =
    2 * s + 0.35 * s * s + 0.012 * s * s * s + (deep > 0 ? 0.00045 * Math.pow(deep, 4) : 0);
  if (typeof shardMultiplier === 'number') {
    return bnFloor(bnMulNum(bnFromNumber(baseShards), shardMultiplier));
  }
  return bnFloor(bnMulNum(shardMultiplier, baseShards));
}

export function rollCritTier(critChance: number, bonusTier = 0): number {
  const safe = Math.max(0, critChance);
  const baseTier = Math.floor(safe);
  const remainder = safe - baseTier;
  return baseTier + (Math.random() < remainder ? 1 : 0) + bonusTier;
}

export function getExpectedCritMultiplierBn(critChance: number, critDamage: number): BigNum {
  const safeChance = Math.max(0, critChance);
  const safeCd = Math.max(1, critDamage);
  const baseTier = Math.floor(safeChance);
  const rem = safeChance - baseTier;
  const lowMult = bnPow(safeCd, baseTier);
  if (rem <= 0) return lowMult;
  const highMult = bnPow(safeCd, baseTier + 1);
  return bnAdd(bnMulNum(lowMult, 1 - rem), bnMulNum(highMult, rem));
}

export function getWingUnlockCounts(
  unlockedSkills: Record<string, boolean>
): Record<PrimaryWingId, number> {
  const counts: Record<PrimaryWingId, number> = {
    juggernaut: 0,
    berserker: 0,
    fortune: 0,
    arcanist: 0,
  };
  for (const node of SKILL_NODES) {
    if (node.isUltimate || node.isInfiniteCapstone) continue;
    if (!unlockedSkills[node.id]) continue;
    if (
      node.branch === 'juggernaut' ||
      node.branch === 'berserker' ||
      node.branch === 'fortune' ||
      node.branch === 'arcanist'
    ) {
      counts[node.branch] += 1;
    }
  }
  return counts;
}

export function getUnlockedBaseSkillCount(unlockedSkills: Record<string, boolean>): number {
  let count = 0;
  for (const node of BASE_SKILL_NODES) {
    if (unlockedSkills[node.id]) count += 1;
  }
  return count;
}

export function isApexSkillUnlocked(snap: GameSnapshot): boolean {
  return getUnlockedBaseSkillCount(snap.unlockedSkills) >= BASE_SKILL_COUNT;
}

export function getSafeApexShardLevel(snap: GameSnapshot): number {
  return Number.isFinite(snap.apexSkillShardLevels)
    ? Math.max(0, Math.floor(snap.apexSkillShardLevels))
    : 0;
}

export function getSafeApexSpLevel(snap: GameSnapshot): number {
  return Number.isFinite(snap.apexSkillSpLevels)
    ? Math.max(0, Math.floor(snap.apexSkillSpLevels))
    : 0;
}

export function getTotalApexSkillLevel(snap: GameSnapshot): number {
  if (!isApexSkillUnlocked(snap)) return 0;
  return getSafeApexShardLevel(snap) + getSafeApexSpLevel(snap);
}

function canComfortablyClearStage(
  derived: DerivedStats,
  stage: number,
  waystoneLv: number
): boolean {
  const s = Math.max(1, Math.floor(stage));
  const clampedWaystone = Math.min(30, Math.max(0, waystoneLv));
  const killTimeBudget = 5.5 + clampedWaystone * 0.12; // 5.5s -> 9.1s back-and-forth combat pacing
  const killBudget = bnMulNum(derived.dpsEstimate, killTimeBudget);
  const enemyHp = getEnemyBaseHp(s);
  if (!bnGte(killBudget, enemyHp)) return false;

  const rawAtk = getEnemyBaseAtk(s);
  const afterArmor = bnSub(rawAtk, bnFromNumber(derived.flatArmor));
  const minChip = bnMulNum(rawAtk, 0.15);
  const baseTaken = bnGte(afterArmor, minChip) ? afterArmor : minChip;
  const effectiveHit = bnMulNum(baseTaken, 1 - derived.damageReduction);
  const hitsToSurvive = Math.max(3.5, 5.5 - clampedWaystone * 0.06); // 5.5 -> 3.7 hits
  const survivalPool = bnAdd(derived.maxHp, derived.maxShield);
  return bnGte(survivalPool, bnMulNum(effectiveHit, hitsToSurvive));
}

/**
 * Uncapped O(log S) Power-Scaled Starting Stage evaluator.
 * Uses exponential bracketing + binary search against real BigNum combat math
 * and anchors below prevHighestStage so strong Ascended knights jump near their
 * true challenge frontier without skipping past their best cleared stage.
 */
export function computePowerScaledStartStage(
  derived: DerivedStats,
  waystoneLv: number,
  prevHighestStage: number
): number {
  const clampedWaystone = Math.min(30, Math.max(0, waystoneLv));
  const bufferPct = Math.max(0.03, 0.12 - clampedWaystone * 0.003); // 12% -> 3%
  const buffer = prevHighestStage >= 10 ? Math.max(1, Math.floor(prevHighestStage * bufferPct)) : 1;
  const anchorCap = Math.max(1, Math.floor(prevHighestStage) - buffer);

  if (anchorCap <= 1) return 1;
  if (!canComfortablyClearStage(derived, 2, clampedWaystone)) return 1;
  if (canComfortablyClearStage(derived, anchorCap, clampedWaystone)) return anchorCap;

  // Exponential bracket to find upper failing bound in O(log S)
  let lo = 2;
  let hi = 4;
  while (hi < anchorCap && canComfortablyClearStage(derived, hi, clampedWaystone)) {
    lo = hi;
    hi = Math.min(anchorCap, hi * 2);
  }
  if (hi > anchorCap) hi = anchorCap;

  // Binary search within [lo, hi]
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (canComfortablyClearStage(derived, mid, clampedWaystone)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return Math.max(1, Math.min(anchorCap, lo));
}

/**
 * Pure forecast of where the hero will spawn on their next Ascension,
 * simulating fresh Lv.1 stats + starter forge + persistent Constellation & Relics.
 */
export function predictAscensionStartStage(
  snap: GameSnapshot,
  stageWidth = 1440
): { startStage: number; anchorCap: number; bufferPct: number } {
  const waystoneLv = snap.relics['stage_momentum'] ?? 0;
  const clampedWaystone = Math.min(30, Math.max(0, waystoneLv));
  const bufferPct = Math.max(0.03, 0.12 - clampedWaystone * 0.003);
  const buffer =
    snap.highestStage >= 10 ? Math.max(1, Math.floor(snap.highestStage * bufferPct)) : 1;
  const anchorCap = Math.max(1, Math.floor(snap.highestStage) - buffer);

  if (!snap.safeStartEnabled) {
    return { startStage: 1, anchorCap, bufferPct };
  }

  const starterForge = Math.min(MAX_FORGE_LEVEL, snap.relics['ancestral_blade'] ?? 0);
  const startStatPts = 4 + (snap.relics['prodigy_tome'] ?? 0) + waystoneLv * 4;
  let str = 2;
  let vit = 2;
  let dex = 2;
  let mna = 2;
  let remainingPts = startStatPts;

  if (snap.autoAllocateStats && (snap.relics['auto_scribe'] ?? 0) >= 1) {
    const perStat = Math.floor(remainingPts / 4);
    const rem = remainingPts % 4;
    str += perStat + (rem > 0 ? 1 : 0);
    vit += perStat + (rem > 1 ? 1 : 0);
    dex += perStat + (rem > 2 ? 1 : 0);
    mna += perStat;
    remainingPts = 0;
  }

  const simSnap: GameSnapshot = {
    ...snap,
    level: 1,
    xp: bnFromNumber(0),
    statPoints: remainingPts,
    str,
    vit,
    dex,
    mna,
    armorTier: 0,
    swordTier: 0,
    armorInventory: createInitialArmorInventory(starterForge),
    swordInventory: createInitialSwordInventory(starterForge),
  };

  const freshDerived = computeDerivedStats(simSnap, stageWidth);
  const startStage = computePowerScaledStartStage(freshDerived, waystoneLv, snap.highestStage);
  return { startStage, anchorCap, bufferPct };
}

function createInitialArmorInventory(starterForgeLv = 0): Record<number, GearInventorySlot> {
  const inv: Record<number, GearInventorySlot> = {};
  for (const a of ARMOR_TIERS) {
    inv[a.tier] = {
      owned: a.tier === 0,
      level: a.tier === 0 ? Math.min(MAX_FORGE_LEVEL, starterForgeLv) : 0,
      duplicates: 0,
    };
  }
  return inv;
}

function createInitialSwordInventory(starterForgeLv = 0): Record<number, GearInventorySlot> {
  const inv: Record<number, GearInventorySlot> = {};
  for (const s of SWORD_TIERS) {
    inv[s.tier] = {
      owned: s.tier === 0,
      level: s.tier === 0 ? Math.min(MAX_FORGE_LEVEL, starterForgeLv) : 0,
      duplicates: 0,
    };
  }
  return inv;
}

export function computeDerivedStats(
  snap: GameSnapshot,
  stageWidth = 1440
): DerivedStats {
  const r = (id: string) => snap.relics[id] ?? 0;

  const armorSlot = snap.armorInventory[snap.armorTier] ?? { owned: true, level: 0, duplicates: 0 };
  const swordSlot = snap.swordInventory[snap.swordTier] ?? { owned: true, level: 0, duplicates: 0 };

  const forgeBonusMultiplier = 1 + r('master_anvil') * 0.08 + r('auto_forge_scribe') * 0.06;
  const effectiveArmorLevel = armorSlot.level * forgeBonusMultiplier;
  const effectiveSwordLevel = swordSlot.level * forgeBonusMultiplier;

  let flatArmor = getArmorDefense(snap.armorTier, effectiveArmorLevel) + r('titans_bloodline') * 25;
  let damageReduction = 0;
  let thornsPct = r('thorns_eternity') * 0.25;
  let lifestealPct = r('lifesteal_pact') * 0.02;
  let shieldPctMaxHp = r('thorns_eternity') * 0.12;
  let maxHpPct = r('titans_bloodline') * 0.35;
  let regenPct = 0;
  let damagePct = 0;
  let critChance =
    0.06 + (SWORD_TIERS[snap.swordTier]?.critBonus ?? 0) + r('critical_singularity') * 0.02;
  let critDamage = 1.6 + r('critical_singularity') * 0.3;
  let attackSpeedPct = r('swiftness_aura') * 0.1;
  let moveSpeedPct = 0;
  let furyPerHit = 0;
  let executeBonus = 0;
  let cleavePct = 0;
  let xpPct = 0;
  let chestRatePct = r('gilded_fortune') * 0.12;
  let lootLuckBonus = r('gilded_fortune') * 0.18;
  let fireProcPct = 0;
  let lightningProcPct = 0;
  let offlineYieldPct = 0;
  let shardYieldPct = 0;
  let doubleXpChance = 0;

  // Mana & Single-Target Arcane Smite accumulators
  let maxManaPct = r('arcane_wellspring') * 0.3;
  let manaRegenPct = r('arcane_wellspring') * 0.25;
  let manaOnHit = r('aether_siphon') * 4;
  let specialDamagePct = r('overload_wave') * 0.22;
  let specialEchoChance = r('cosmic_echo') * 0.07;
  let specialCritBonus = 0;

  let hasImmortalBastion = false;
  let hasCataclysmicRampage = false;
  let hasMidasSingularity = false;
  let hasAstralSupernova = false;

  for (const node of SKILL_NODES) {
    if (node.isInfiniteCapstone) continue;
    if (!snap.unlockedSkills[node.id]) continue;
    const e = node.effect;
    if (e.flatArmor) flatArmor += e.flatArmor;
    if (e.damageReduction) damageReduction += e.damageReduction;
    if (e.thornsPct) thornsPct += e.thornsPct;
    if (e.lifestealPct) lifestealPct += e.lifestealPct;
    if (e.shieldPctMaxHp) shieldPctMaxHp += e.shieldPctMaxHp;
    if (e.maxHpPct) maxHpPct += e.maxHpPct;
    if (e.regenPct) regenPct += e.regenPct;
    if (e.damagePct) damagePct += e.damagePct;
    if (e.critChance) critChance += e.critChance;
    if (e.critDamage) critDamage += e.critDamage;
    if (e.attackSpeedPct) attackSpeedPct += e.attackSpeedPct;
    if (e.moveSpeedPct) moveSpeedPct += e.moveSpeedPct;
    if (e.furyPerHit) furyPerHit += e.furyPerHit;
    if (e.executeBonus) executeBonus += e.executeBonus;
    if (e.cleavePct) cleavePct += e.cleavePct;
    if (e.xpPct) xpPct += e.xpPct;
    if (e.chestRatePct) chestRatePct += e.chestRatePct;
    if (e.lootLuckPct) lootLuckBonus += e.lootLuckPct;
    if (e.fireProcPct) fireProcPct += e.fireProcPct;
    if (e.lightningProcPct) lightningProcPct += e.lightningProcPct;
    if (e.offlineYieldPct) offlineYieldPct += e.offlineYieldPct;
    if (e.shardYieldPct) shardYieldPct += e.shardYieldPct;
    if (e.doubleXpChance) doubleXpChance += e.doubleXpChance;
    if (e.maxManaPct) maxManaPct += e.maxManaPct;
    if (e.manaRegenPct) manaRegenPct += e.manaRegenPct;
    if (e.manaOnHit) manaOnHit += e.manaOnHit;
    if (e.specialDamagePct) specialDamagePct += e.specialDamagePct;
    if (e.specialEchoChance) specialEchoChance += e.specialEchoChance;
    if (e.specialCritBonus) specialCritBonus += e.specialCritBonus;
    if (e.ultimateId === 'immortal_bastion') hasImmortalBastion = true;
    if (e.ultimateId === 'cataclysmic_rampage') hasCataclysmicRampage = true;
    if (e.ultimateId === 'midas_singularity') hasMidasSingularity = true;
    if (e.ultimateId === 'astral_supernova') hasAstralSupernova = true;
  }

  // Infinite 168th Apex Constellation ("Astral Omniscience") — all-around scaling across every system
  const apexLv = getTotalApexSkillLevel(snap);
  if (apexLv > 0) {
    critChance += apexLv * 0.04;
    critDamage += apexLv * 0.25;
    attackSpeedPct += apexLv * 0.06;
    maxManaPct += apexLv * 0.18;
    manaRegenPct += apexLv * 0.18;
    specialDamagePct += apexLv * 0.18;
    flatArmor += apexLv * 25;
    shieldPctMaxHp += apexLv * 0.05;
    lootLuckBonus += apexLv * 0.1;
    chestRatePct += apexLv * 0.06;
    offlineYieldPct += apexLv * 0.15;
  }
  const apexPowerBn = apexLv > 0 ? bnPow(1.18, apexLv) : bnFromNumber(1);
  const apexEcoBn = apexLv > 0 ? bnPow(1.15, apexLv) : bnFromNumber(1);

  const swordMult = getSwordDamageMultiplier(snap.swordTier, effectiveSwordLevel);
  const armorHpMult = getArmorHpMultiplier(snap.armorTier, effectiveArmorLevel);
  // Infinite BigNum-safe exponential relic & apex multipliers
  const relicMightBn = bnMul(bnPow(1.35, r('astral_might')), apexPowerBn);
  const scholarBn = bnMul(bnPow(1.25, r('scholars_constellation')), apexEcoBn);
  const harvestBn = bnMul(bnPow(1.3, r('astral_harvest')), apexEcoBn);

  const safeDmgMult = Math.max(0.25, 1 + damagePct);
  const safeHpMult = Math.max(0.25, 1 + maxHpPct);
  const safeRegenMult = Math.max(0.2, 1 + regenPct);
  const safeAspdMult = Math.max(0.25, 1 + attackSpeedPct);
  const safeWalkMult = Math.max(0.3, 1 + moveSpeedPct + r('chrono_stride') * 0.12);

  const baseDamage = (6 + snap.str * 2.2 + Math.pow(snap.str, 1.15) * 0.35) * swordMult;
  const damage = bnMulNum(relicMightBn, baseDamage * safeDmgMult);

  const baseMaxHp = (80 + snap.vit * 22 + Math.pow(snap.vit, 1.14) * 2.0) * armorHpMult;
  const maxHp = bnMulNum(apexPowerBn, baseMaxHp * safeHpMult);
  const maxShield = bnMulNum(maxHp, Math.max(0, shieldPctMaxHp));

  const regenBaseRate = 0.038 + snap.vit * 0.0016;
  const regenPerSec = bnMulNum(maxHp, regenBaseRate * safeRegenMult);

  // Mana Core Stat Calculations (Balanced Single-Target Arcane Smite — logarithmic scaling prevents runaway 1-shots)
  const maxMana = Math.round(
    (50 + snap.mna * 12 + Math.pow(snap.mna, 1.12) * 1.5) * Math.max(0.25, 1 + maxManaPct)
  );
  const manaRegenPerSec = (3.8 + snap.mna * 0.55) * Math.max(0.25, 1 + manaRegenPct);
  const manaExcess = Math.max(0, maxMana - 50);
  const manaScaleBonus = Math.log2(1 + manaExcess / 45) * 0.45;
  const smitePctBonus = Math.log2(1 + Math.max(0, specialDamagePct) * 0.85) * 0.95;
  const specialSmiteMultiplier = Math.max(1.25, (1.65 + manaScaleBonus) * (1 + smitePctBonus));
  const specialSmiteDamage = bnMulNum(damage, specialSmiteMultiplier);

  // Raised cap to 30/s so infinite Swiftness Aura scales meaningfully into deep late game
  const attackSpeed = Math.min(30.0, (0.85 + snap.dex * 0.03) * safeAspdMult);
  // Uncapped Multi-Tier Over-Crit: 100%+ guarantees Tier 1 and rolls for Tier 2, Tier 3, ..., Tier N!
  const uncappedCrit = Math.max(0, critChance);
  const clampedDR = Math.max(0, Math.min(0.8, damageReduction));

  const baseWalk = (stageWidth / 660) * safeWalkMult;
  const walkSpeedPxPerSec = Math.min(stageWidth / 180, baseWalk);

  const xpMultiplierBn = bnMulNum(scholarBn, Math.max(0.25, 1 + xpPct));
  const shardMultiplierBn = bnMulNum(harvestBn, Math.max(0.25, 1 + shardYieldPct));

  // Expected DPS includes BigNum multi-tier Over-Crit scaling + single-target Arcane Smites
  const expectedCritBn = getExpectedCritMultiplierBn(uncappedCrit, critDamage);
  const expectedElemBonus =
    1 + Math.min(0.9, fireProcPct) * 0.6 + Math.min(0.9, lightningProcPct) * 0.75;
  const physicalDps = bnMulNum(bnMul(damage, expectedCritBn), attackSpeed * expectedElemBonus);

  const smiteCritExpectedBn = getExpectedCritMultiplierBn(
    uncappedCrit + specialCritBonus + (hasAstralSupernova ? 1 : 0),
    critDamage
  );
  const effectiveManaPerSec = manaRegenPerSec + manaOnHit * attackSpeed;
  const castsPerSec = effectiveManaPerSec / Math.max(10, maxMana);
  const specialDps = bnMulNum(
    bnMul(specialSmiteDamage, smiteCritExpectedBn),
    castsPerSec * (1 + Math.min(0.85, specialEchoChance))
  );
  const dpsEstimate = bnAdd(physicalDps, specialDps);

  return {
    damage,
    maxHp,
    maxShield,
    maxMana,
    manaRegenPerSec,
    manaOnHit,
    specialSmiteMultiplier,
    specialSmiteDamage,
    specialEchoChance: Math.min(0.85, specialEchoChance),
    specialCritBonus,
    flatArmor: Math.max(0, flatArmor),
    damageReduction: clampedDR,
    thornsPct: Math.max(0, thornsPct),
    lifestealPct: Math.max(0, lifestealPct),
    regenPerSec,
    attackSpeed,
    critChance: uncappedCrit,
    critDamage,
    bossDamageBonus: r('boss_hunter') * 0.25,
    walkSpeedPxPerSec,
    furyPerHit,
    executeBonus,
    cleavePct: Math.max(0, cleavePct),
    xpMultiplier: bnToNumber(xpMultiplierBn),
    xpMultiplierBn,
    chestRateMultiplier: Math.max(0.25, 1 + chestRatePct),
    lootLuckBonus,
    doubleCopyChance: Math.min(0.9, r('forge_catalyst') * 0.08),
    forgeBonusMultiplier,
    fireProcPct: Math.min(0.9, Math.max(0, fireProcPct)),
    lightningProcPct: Math.min(0.9, Math.max(0, lightningProcPct)),
    offlineYieldMultiplier: Math.max(0.25, 1 + offlineYieldPct + r('eternal_vault') * 0.25),
    offlineCapHours: 12 + r('eternal_vault') * 4,
    shardMultiplier: bnToNumber(shardMultiplierBn),
    shardMultiplierBn,
    doubleXpChance: Math.min(0.85, Math.max(0, doubleXpChance)),
    unlockedMaxSpeed: Math.min(100, 1 + r('chrono_accelerator')),
    hasImmortalBastion,
    hasCataclysmicRampage,
    hasMidasSingularity,
    hasAstralSupernova,
    dpsEstimate,
  };
}

export function createDefaultSnapshot(): GameSnapshot {
  return {
    version: SAVE_VERSION,
    lastSavedTimestamp: Date.now(),
    level: 1,
    xp: bnFromNumber(0),
    statPoints: 4,
    skillPoints: 1, // 1 starter point for Knight Awakening; earn more by Ascending past your previous record stage
    skillPointsPurchased: 0,
    str: 2,
    vit: 2,
    dex: 2,
    mna: 2,
    armorTier: 0,
    swordTier: 0,
    armorInventory: createInitialArmorInventory(0),
    swordInventory: createInitialSwordInventory(0),
    autoFuseDuplicates: false,
    unlockedSkills: {},
    apexSkillShardLevels: 0,
    apexSkillSpLevels: 0,
    stage: 1,
    highestStage: 1,
    bestAscendedStage: 0,
    runStartStage: 1,
    lockStage: false,
    autoAllocateStats: false,
    safeStartEnabled: true,
    ascensions: 0,
    astralShards: bnFromNumber(0),
    relics: {},
    totalKills: 0,
    totalStagesCleared: 0,
    totalChestsOpened: 0,
    totalDeaths: 0,
    totalSpecialsCast: 0,
    bestClearSeconds: null,
  };
}

export class TaskbarKnightEngine {
  public state: LiveSimulationState;
  private uidCounter = 1;
  private saveAccum = 0;

  constructor(stageWidth = 1440) {
    const loaded = this.loadFromStorage();
    const snapshot = loaded.snapshot;
    const derived = computeDerivedStats(snapshot, stageWidth);

    this.state = {
      snapshot,
      derived,
      stageWidth,
      heroX: 16,
      heroHp: { ...derived.maxHp },
      heroShield: { ...derived.maxShield },
      heroMana: Math.round(derived.maxMana * 0.2),
      heroAnim: 'walk',
      heroAnimTime: 0,
      heroAttackCooldown: 0,
      heroHitFlash: 0,
      heroDeathTimer: 0,
      immortalBastionCd: 0,
      furyStacks: 0,
      hitCounter: 0,
      frenzyTimer: 0,
      meteorTimer: 5,
      echoWaveQueueTimer: 0,
      outOfCombatTimer: 0,
      scrollOffset: 0,
      stageElapsedSeconds: 0,
      diedThisStage: false,
      consecutiveStageDeaths: 0,
      stagesClearedThisRun: 0,
      stageKills: 0,
      stageChests: 0,
      stageXpEarned: bnFromNumber(0),
      enemies: [],
      projectiles: [],
      smiteEffects: [],
      chests: [],
      floatingTexts: [],
      lastClearRecord: null,
      pendingOfflineReport: loaded.offlineReport,
      eventLog: [
        ...(loaded.autoAscendRefunded
          ? [
              'Celestial Auto-Ascension retired in v6 — refunded 50M Astral Shards to your vault!',
            ]
          : []),
        'Entered Stage ' + snapshot.stage + ' · ' + getBiomeForStage(snapshot.stage).name,
      ],
      bossImpactShake: 0,
      time: 0,
    };

    this.spawnStageEncounters();
  }

  private nextUid(): number {
    return this.uidCounter++;
  }

  private pushLog(msg: string) {
    this.state.eventLog = [msg, ...this.state.eventLog].slice(0, 28);
  }

  private pushFloat(x: number, y: number, text: string, color: string, critTier?: number) {
    this.state.floatingTexts.push({
      uid: this.nextUid(),
      x,
      y,
      text,
      color,
      life: critTier && critTier >= 2 ? 1.1 : 0.95,
      maxLife: critTier && critTier >= 2 ? 1.1 : 0.95,
      critTier,
    });
    if (this.state.floatingTexts.length > 34) {
      this.state.floatingTexts.shift();
    }
  }

  public recalculateStats(preserveHpRatio = true) {
    const prevRatio =
      this.state.derived.maxHp.m > 0
        ? Math.min(1, bnRatio(this.state.heroHp, this.state.derived.maxHp))
        : 1;
    this.state.derived = computeDerivedStats(this.state.snapshot, this.state.stageWidth);
    if (preserveHpRatio && this.state.heroDeathTimer <= 0) {
      this.state.heroHp = bnMulNum(this.state.derived.maxHp, Math.max(0.05, prevRatio));
    }
    if (bnGte(this.state.heroShield, this.state.derived.maxShield)) {
      this.state.heroShield = { ...this.state.derived.maxShield };
    }
    this.state.heroMana = Math.min(this.state.heroMana, this.state.derived.maxMana);
  }

  public setStageWidth(w: number) {
    if (Math.abs(w - this.state.stageWidth) < 20) return;
    const prevW = Math.max(1, this.state.stageWidth);
    const scale = w / prevW;
    this.state.stageWidth = w;
    this.state.heroX = Math.max(16, Math.min(w - 28, this.state.heroX * scale));
    for (const enemy of this.state.enemies) {
      const rightPad = enemy.isGiganticBoss ? 138 : 40;
      enemy.x = Math.max(48, Math.min(w - rightPad, Math.floor(enemy.x * scale)));
    }
    for (const chest of this.state.chests) {
      chest.x = Math.max(36, Math.min(w - 40, Math.floor(chest.x * scale)));
    }
    for (const proj of this.state.projectiles) {
      proj.x = Math.max(0, Math.min(w, proj.x * scale));
    }
    for (const smite of this.state.smiteEffects) {
      smite.heroX = Math.max(16, Math.min(w - 28, smite.heroX * scale));
      smite.targetX = Math.max(48, Math.min(w - 28, smite.targetX * scale));
    }
    this.recalculateStats(true);
  }

  public spawnStageEncounters() {
    const s = this.state.snapshot.stage;
    const w = this.state.stageWidth;
    const pool = getEnemiesForStage(s);
    const baseHp = getEnemyBaseHp(s);
    const baseAtk = getEnemyBaseAtk(s);
    const baseXp = getEnemyBaseXp(s);

    this.state.enemies = [];
    this.state.projectiles = [];
    this.state.smiteEffects = [];
    this.state.chests = [];
    this.state.heroX = 16;
    this.state.stageElapsedSeconds = 0;
    this.state.diedThisStage = false;
    this.state.stageKills = 0;
    this.state.stageChests = 0;
    this.state.stageXpEarned = bnFromNumber(0);
    this.state.furyStacks = 0;
    this.state.heroHp = { ...this.state.derived.maxHp };
    this.state.heroShield = { ...this.state.derived.maxShield };
    this.state.heroAnim = 'walk';
    this.state.heroDeathTimer = 0;

    // Denser, action-packed stage with 11 biome-specific enemies (+4 more than before)
    const giganticBoss = getGiganticBossForStage(s);
    const encounterCount = 11;
    const usableStart = 104;
    // Leave generous right-side room when a colossal 200px biome boss anchors the end of the stage
    const usableEnd = giganticBoss ? Math.max(380, w - 138) : Math.max(360, w - 70);
    const step = (usableEnd - usableStart) / (encounterCount - 1);
    const regularPool = pool.length > 1 ? pool.slice(0, pool.length - 1) : pool;

    for (let i = 0; i < encounterCount; i++) {
      const isMiniBoss = i === 5;
      const isBoss = i === encounterCount - 1;
      const isGigantic = isBoss && Boolean(giganticBoss);

      if (isGigantic && giganticBoss) {
        const templateDef = pool[pool.length - 1];
        const titanEnemyDef: EnemyDef = {
          ...templateDef,
          name: `${giganticBoss.name}, ${giganticBoss.title}`,
          ranged: false,
          rangePx: 64,
          hovering: giganticBoss.hovering,
          hpFactor: 1,
          atkFactor: 1,
          xpFactor: 1,
          attackInterval: giganticBoss.attackInterval,
          primaryColor: giganticBoss.primaryColor,
          secondaryColor: giganticBoss.secondaryColor,
          accentColor: giganticBoss.accentColor,
          size: 24,
        };
        const maxHp = bnMulNum(baseHp, giganticBoss.hpMultiplier);
        this.state.enemies.push({
          uid: this.nextUid(),
          def: titanEnemyDef,
          x: Math.floor(usableEnd),
          hp: { ...maxHp },
          maxHp,
          atk: bnMulNum(baseAtk, giganticBoss.atkMultiplier),
          xpReward: bnMulNum(baseXp, giganticBoss.xpMultiplier),
          isMiniBoss: false,
          isBoss: true,
          isGiganticBoss: true,
          giganticBossDef: giganticBoss,
          bossStrikeCount: 0,
          bossAttackFlash: 0,
          attackCooldown: 1.05,
          hitFlashTimer: 0,
          dead: false,
        });
        continue;
      }

      const def = isBoss
        ? pool[pool.length - 1]
        : isMiniBoss
          ? pool[Math.max(0, pool.length - 2)]
          : regularPool[(s * 3 + i) % regularPool.length];

      const hpMult = def.hpFactor * (isBoss ? 3.6 : isMiniBoss ? 2.4 : 1.0);
      const atkMult = def.atkFactor * (isBoss ? 1.45 : isMiniBoss ? 1.25 : 1.0);
      const xpMult = def.xpFactor * (isBoss ? 4.5 : isMiniBoss ? 2.4 : 0.85);

      const maxHp = bnMulNum(baseHp, hpMult);
      this.state.enemies.push({
        uid: this.nextUid(),
        def,
        x: Math.floor(usableStart + i * step),
        hp: { ...maxHp },
        maxHp,
        atk: bnMulNum(baseAtk, atkMult),
        xpReward: bnMulNum(baseXp, xpMult),
        isMiniBoss,
        isBoss,
        attackCooldown: 0.55 + (i % 3) * 0.2,
        hitFlashTimer: 0,
        dead: false,
      });
    }

    if (giganticBoss) {
      this.pushLog(
        `Colossal Boss Stage ${s}: ${giganticBoss.name}, ${giganticBoss.title} guards the realm!`
      );
    }

    // Bonus Fortune chest along path
    const bonusChestChance = 0.38 * this.state.derived.chestRateMultiplier;
    if (Math.random() < bonusChestChance) {
      this.state.chests.push({
        uid: this.nextUid(),
        x: Math.floor(usableStart + step * 2.5),
        isGilded: Math.random() < 0.25 + this.state.derived.lootLuckBonus * 0.15,
        opened: false,
        openProgress: 0,
      });
    }
  }

  public tick(rawDt: number, speedMultiplier = 1) {
    const totalDt = Math.min(rawDt, 0.1) * speedMultiplier;
    const maxStep = 0.05;
    let remaining = totalDt;
    while (remaining > 0.0001) {
      const dt = Math.min(maxStep, remaining);
      this.stepSingle(dt);
      remaining -= dt;
    }

    this.saveAccum += rawDt;
    if (this.saveAccum >= 30) {
      this.saveAccum = 0;
      this.saveToStorage();
    }
  }

  private stepSingle(dt: number) {
    const st = this.state;
    const d = st.derived;
    st.time += dt;
    st.stageElapsedSeconds += dt;
    st.heroAnimTime += dt;
    if (st.heroHitFlash > 0) st.heroHitFlash = Math.max(0, st.heroHitFlash - dt);
    if (st.immortalBastionCd > 0) st.immortalBastionCd = Math.max(0, st.immortalBastionCd - dt);
    if (st.frenzyTimer > 0) st.frenzyTimer = Math.max(0, st.frenzyTimer - dt);
    if (st.bossImpactShake > 0) st.bossImpactShake = Math.max(0, st.bossImpactShake - dt);

    // Floating damage/loot texts
    for (let i = st.floatingTexts.length - 1; i >= 0; i--) {
      const ft = st.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 18 * dt;
      if (ft.life <= 0) st.floatingTexts.splice(i, 1);
    }

    // Handle Hero Death & Anti-Death-Cycle Recovery
    if (st.heroDeathTimer > 0) {
      st.heroDeathTimer -= dt;
      if (st.heroDeathTimer <= 0) {
        st.diedThisStage = true;
        const snap = st.snapshot;

        // Break death cycles automatically after 2 consecutive deaths on the same stage
        if (st.consecutiveStageDeaths >= 2 && snap.stage > 1) {
          const waystoneLv = snap.relics['stage_momentum'] ?? 0;
          const safeRetreat = Math.max(
            1,
            Math.min(snap.stage - 1, computePowerScaledStartStage(d, waystoneLv, snap.stage))
          );
          const prevStage = snap.stage;
          snap.stage = safeRetreat;
          st.consecutiveStageDeaths = 0;
          this.spawnStageEncounters();
          this.pushLog(
            `Death cycle broken on Stage ${prevStage} → retreated to Stage ${safeRetreat} to rebuild.`
          );
          this.saveToStorage();
          return;
        }

        st.heroX = 16;
        st.heroHp = { ...d.maxHp };
        st.heroShield = { ...d.maxShield };
        st.heroMana = Math.round(d.maxMana * 0.35);
        st.heroAnim = 'walk';
        st.furyStacks = 0;
        st.projectiles = [];
        st.smiteEffects = [];
        for (const e of st.enemies) {
          if (!e.dead) e.hp = { ...e.maxHp };
        }
        this.pushLog('Hero recovered and resumed Stage ' + st.snapshot.stage);
      }
      return;
    }

    // Advance active Arcane Smite VFX (blade trail + raining thunderbolt + enemy blast)
    for (let i = st.smiteEffects.length - 1; i >= 0; i--) {
      const sm = st.smiteEffects[i];
      sm.life -= dt;
      if (sm.life <= 0) {
        st.smiteEffects.splice(i, 1);
      }
    }

    // Passive Mana Regeneration & Single-Target Melee Arcane Smite (only triggers on an engaged enemy, never crosses the screen)
    st.heroMana = Math.min(d.maxMana, st.heroMana + d.manaRegenPerSec * dt);
    const smiteCandidate = st.enemies.find((e) => {
      if (e.dead) return false;
      const maxReach = (e.isGiganticBoss ? 64 : 32) + 14;
      const dist = e.x - st.heroX;
      return dist >= -8 && dist <= maxReach;
    });
    if (st.heroMana >= d.maxMana && smiteCandidate) {
      this.triggerManaSmite(smiteCandidate, false);
    }

    // Queued Echo Arcane Smite (strikes single melee target only)
    if (st.echoWaveQueueTimer > 0) {
      st.echoWaveQueueTimer -= dt;
      if (st.echoWaveQueueTimer <= 0) {
        const echoTarget = st.enemies.find((e) => {
          if (e.dead) return false;
          const maxReach = (e.isGiganticBoss ? 64 : 32) + 18;
          const dist = e.x - st.heroX;
          return dist >= -8 && dist <= maxReach;
        });
        if (echoTarget) {
          this.triggerManaSmite(echoTarget, true);
        }
      }
    }

    // Guarantee reliable Auto-Stat Allocation whenever Royal Quartermaster is active
    if (
      st.snapshot.autoAllocateStats &&
      (st.snapshot.relics['auto_scribe'] ?? 0) >= 1 &&
      st.snapshot.statPoints > 0
    ) {
      this.autoSpendStatPoints();
      this.recalculateStats(true);
    }

    // Midas Singularity periodic cosmic meteor
    if (d.hasMidasSingularity) {
      st.meteorTimer -= dt;
      if (st.meteorTimer <= 0) {
        st.meteorTimer = 7.0;
        const alive = st.enemies.find((e) => !e.dead && e.x - st.heroX < 320);
        if (alive) {
          const meteorDmg = bnMulNum(d.damage, 3.2);
          this.damageEnemy(alive, meteorDmg, 'METEOR', '#FDE047');
        }
      }
    }

    // Check unopened Loot Chest in reach
    const activeChest = st.chests.find((c) => !c.opened && Math.abs(c.x - st.heroX) <= 24);
    if (activeChest) {
      st.heroAnim = 'open_chest';
      activeChest.openProgress += dt;
      if (activeChest.openProgress >= 1.15) {
        this.openChest(activeChest);
      }
      return;
    }

    // Locate closest living enemy ahead
    const target = st.enemies.find((e) => !e.dead);
    const engageDist = target?.isGiganticBoss ? 64 : 32;
    const inMeleeRange = target ? target.x - st.heroX <= engageDist : false;

    // Ranged enemies fire projectiles when hero enters range
    for (const enemy of st.enemies) {
      if (enemy.dead) continue;
      if (enemy.hitFlashTimer > 0) enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
      if (enemy.bossAttackFlash && enemy.bossAttackFlash > 0) {
        enemy.bossAttackFlash = Math.max(0, enemy.bossAttackFlash - dt);
      }

      const dist = enemy.x - st.heroX;
      if (enemy.def.ranged && dist <= enemy.def.rangePx && dist > 32) {
        enemy.attackCooldown -= dt;
        if (enemy.attackCooldown <= 0) {
          enemy.attackCooldown = enemy.def.attackInterval;
          st.projectiles.push({
            uid: this.nextUid(),
            sourceUid: enemy.uid,
            x: enemy.x - 4,
            y: 62,
            vx: -115,
            damage: { ...enemy.atk },
            type: enemy.def.projectileType ?? 'arrow',
          });
        }
      }
    }

    // Move enemy projectiles & check collision
    for (let i = st.projectiles.length - 1; i >= 0; i--) {
      const proj = st.projectiles[i];
      proj.x += proj.vx * dt;
      if (proj.x <= st.heroX + 18) {
        const shooter =
          proj.sourceUid !== undefined
            ? st.enemies.find((e) => e.uid === proj.sourceUid && !e.dead)
            : undefined;
        this.damageHero(proj.damage, shooter);
        st.projectiles.splice(i, 1);
      } else if (proj.x < 0) {
        st.projectiles.splice(i, 1);
      }
    }

    if (st.heroDeathTimer > 0) return;

    // Melee combat vs Marching
    if (target && inMeleeRange) {
      st.outOfCombatTimer = 0;
      st.heroAnim = 'attack';
      const frenzyMult = st.frenzyTimer > 0 ? 1.6 : 1;
      const effectiveAspd = d.attackSpeed * frenzyMult;

      st.heroAttackCooldown -= dt;
      if (st.heroAttackCooldown <= 0) {
        st.heroAttackCooldown = 1 / Math.max(0.2, effectiveAspd);
        this.performHeroStrike(target);
      }

      // Active combat grit during colossal boss duels so vitality/shield sustain a true back-and-forth clash
      if (target.isGiganticBoss) {
        const duelHeal = bnMulNum(d.regenPerSec, 0.35 * dt);
        st.heroHp = bnAdd(st.heroHp, duelHeal);
        if (bnGte(st.heroHp, d.maxHp)) st.heroHp = { ...d.maxHp };
        if (d.maxShield.m > 0) {
          const duelShield = bnMulNum(d.maxShield, 0.06 * dt);
          st.heroShield = bnAdd(st.heroShield, duelShield);
          if (bnGte(st.heroShield, d.maxShield)) st.heroShield = { ...d.maxShield };
        }
      }

      if (!target.dead) {
        target.attackCooldown -= dt;
        if (target.attackCooldown <= 0) {
          target.attackCooldown = target.def.attackInterval;
          if (target.isGiganticBoss && target.giganticBossDef) {
            target.bossStrikeCount = (target.bossStrikeCount ?? 0) + 1;
            const isSignature = target.bossStrikeCount % 3 === 0;
            target.bossAttackFlash = isSignature ? 0.34 : 0.22;
            st.bossImpactShake = isSignature ? 0.22 : 0.13;
            soundFx.playBossHit(isSignature);
            const swingDmg = isSignature ? bnMulNum(target.atk, 1.15) : target.atk;
            if (isSignature) {
              this.pushFloat(
                target.x - 16,
                -22,
                target.giganticBossDef.signatureAttackName,
                target.giganticBossDef.accentColor,
                2
              );
            }
            this.damageHero(swingDmg, target);
          } else {
            this.damageHero(target.atk, target);
          }
        }
      }
    } else {
      st.heroAnim = 'walk';
      st.outOfCombatTimer += dt;
      const frenzyWalk = st.frenzyTimer > 0 ? 1.6 : 1;
      const moveDelta = d.walkSpeedPxPerSec * frenzyWalk * dt;
      st.heroX += moveDelta;
      st.scrollOffset += moveDelta * 0.45;

      if (st.outOfCombatTimer > 0.8) {
        const heal = bnMulNum(d.regenPerSec, dt);
        st.heroHp = bnAdd(st.heroHp, heal);
        if (bnGte(st.heroHp, d.maxHp)) st.heroHp = { ...d.maxHp };

        if (d.maxShield.m > 0) {
          const shieldRegen = bnMulNum(d.maxShield, 0.14 * dt);
          st.heroShield = bnAdd(st.heroShield, shieldRegen);
          if (bnGte(st.heroShield, d.maxShield)) st.heroShield = { ...d.maxShield };
        }
      }

      if (st.heroX >= st.stageWidth - 28) {
        this.completeStage();
      }
    }
  }

  private triggerManaSmite(target: ActiveEnemy, isEcho: boolean) {
    const st = this.state;
    const d = st.derived;
    const sword = SWORD_TIERS[st.snapshot.swordTier] ?? SWORD_TIERS[0];

    if (!isEcho) {
      st.heroMana = d.hasAstralSupernova ? Math.round(d.maxMana * 0.3) : 0;
      st.snapshot.totalSpecialsCast += 1;
      if (d.specialEchoChance > 0 && Math.random() < d.specialEchoChance) {
        st.echoWaveQueueTimer = 0.24;
      }
    }

    // Trigger visible attack swing pose so blade trail matches the knight's slash
    st.heroAnim = 'attack';
    st.heroAnimTime = 0.08;

    const smiteCritChance = d.critChance + d.specialCritBonus;
    const critTier = rollCritTier(smiteCritChance, d.hasAstralSupernova ? 1 : 0);
    let smiteDmg = { ...d.specialSmiteDamage };
    if (critTier > 0) {
      smiteDmg = bnMul(smiteDmg, bnPow(Math.max(1, d.critDamage), critTier));
    }
    if ((target.isBoss || target.isMiniBoss) && d.bossDamageBonus > 0) {
      smiteDmg = bnMulNum(smiteDmg, 1 + d.bossDamageBonus);
    }

    // Thunderbolt & blast strictly match the currently selected sword's aura color
    const primary = sword.aura === 'none' ? '#38BDF8' : sword.auraColor;
    const secondary = sword.aura === 'none' ? '#E0F2FE' : sword.auraSecondary;
    const impactYOffset = target.isGiganticBoss
      ? Math.min(82, Math.round((target.giganticBossDef?.heightPx ?? 168) * 0.42))
      : target.def.hovering
        ? 30
        : target.isBoss
          ? 24
          : 18;

    st.smiteEffects.push({
      uid: this.nextUid(),
      heroX: st.heroX,
      targetX: target.x + (target.isGiganticBoss ? 0 : 12),
      impactYOffset,
      primaryColor: primary,
      secondaryColor: secondary,
      life: 0.48,
      maxLife: 0.48,
      seed: Math.random() * 100 + st.time * 13,
      isEcho,
    });

    st.bossImpactShake = Math.max(st.bossImpactShake, 0.09);
    soundFx.playSmite();

    const smiteVisual = getCritTierVisual(critTier, st.time);
    const dmgColor = critTier > 0 ? smiteVisual.color : primary === '#FFFFFF' ? '#38BDF8' : primary;
    this.damageEnemy(
      target,
      smiteDmg,
      formatCritDamageLabel(bnFormat(smiteDmg, 1), critTier, isEcho ? 'ECHO SMITE' : 'SMITE'),
      dmgColor,
      critTier
    );
  }

  private performHeroStrike(target: ActiveEnemy) {
    const st = this.state;
    const d = st.derived;

    st.hitCounter += 1;
    if (d.furyPerHit > 0) {
      st.furyStacks = Math.min(15, st.furyStacks + 1);
    }

    // On-hit Mana Siphon
    if (d.manaOnHit > 0) {
      st.heroMana = Math.min(d.maxMana, st.heroMana + d.manaOnHit);
    }

    const isRampage5th = d.hasCataclysmicRampage && st.hitCounter % 5 === 0;
    const critTier = rollCritTier(d.critChance, isRampage5th ? 1 : 0);

    let dmg = { ...d.damage };
    if (st.furyStacks > 0) {
      dmg = bnMulNum(dmg, 1 + st.furyStacks * d.furyPerHit);
    }
    if ((target.isBoss || target.isMiniBoss) && d.bossDamageBonus > 0) {
      dmg = bnMulNum(dmg, 1 + d.bossDamageBonus);
    }
    const targetHpRatio = bnRatio(target.hp, target.maxHp);
    if (d.executeBonus > 0 && targetHpRatio <= 0.35) {
      dmg = bnMulNum(dmg, 1 + d.executeBonus);
    }
    if (critTier > 0) {
      dmg = bnMul(dmg, bnPow(Math.max(1, d.critDamage), critTier));
    }
    if (isRampage5th) {
      dmg = bnMulNum(dmg, 5.0);
      st.frenzyTimer = 6.0;
    }

    const critVis = getCritTierVisual(critTier, st.time);
    soundFx.playSlash(critTier > 0);
    this.damageEnemy(
      target,
      dmg,
      formatCritDamageLabel(bnFormat(dmg, 1), critTier, isRampage5th ? 'RAMPAGE' : undefined),
      critVis.color,
      critTier
    );

    if (d.lifestealPct > 0) {
      const heal = bnMulNum(dmg, d.lifestealPct);
      st.heroHp = bnAdd(st.heroHp, heal);
      if (bnGte(st.heroHp, d.maxHp)) st.heroHp = { ...d.maxHp };
    }

    if (d.cleavePct > 0 || isRampage5th) {
      const splashMult = isRampage5th ? 1.0 : d.cleavePct;
      for (const other of st.enemies) {
        if (!other.dead && other.uid !== target.uid && other.x - st.heroX <= 140) {
          const splash = bnMulNum(dmg, splashMult);
          this.damageEnemy(other, splash, bnFormat(splash, 0), '#FDA4AF');
        }
      }
    }

    if (!target.dead && d.fireProcPct > 0 && Math.random() < d.fireProcPct) {
      const fireDmg = bnMulNum(d.damage, 0.65);
      this.damageEnemy(target, fireDmg, `BURN ${bnFormat(fireDmg, 0)}`, '#FB923C');
    }
    if (d.lightningProcPct > 0 && Math.random() < d.lightningProcPct) {
      const boltDmg = bnMulNum(d.damage, 0.8);
      const targets = st.enemies.filter((e) => !e.dead).slice(0, 2);
      for (const lt of targets) {
        this.damageEnemy(lt, boltDmg, `ZAP ${bnFormat(boltDmg, 0)}`, '#38BDF8');
      }
    }
  }

  private damageEnemy(
    enemy: ActiveEnemy,
    amount: BigNum,
    label: string,
    color: string,
    critTier?: number
  ) {
    if (enemy.dead) return;
    enemy.hp = bnSub(enemy.hp, amount);
    enemy.hitFlashTimer = enemy.isGiganticBoss ? 0.09 : 0.1;
    const floatX = enemy.isGiganticBoss
      ? enemy.x - 18 + ((this.uidCounter * 17) % 36)
      : enemy.x + 4;
    const floatY = enemy.isGiganticBoss
      ? -18 + ((this.uidCounter * 13) % 34)
      : 34;
    this.pushFloat(floatX, floatY, label, color, critTier);

    if (enemy.hp.m <= 0) {
      enemy.dead = true;
      enemy.hp = bnFromNumber(0);
      this.onEnemyKilled(enemy);
    }
  }

  private onEnemyKilled(enemy: ActiveEnemy) {
    const st = this.state;
    const d = st.derived;

    st.stageKills += 1;
    st.snapshot.totalKills += 1;

    let xpGain = bnMul(enemy.xpReward, d.xpMultiplierBn);
    if (d.doubleXpChance > 0 && Math.random() < d.doubleXpChance) {
      xpGain = bnMulNum(xpGain, 2);
      this.pushFloat(st.heroX + 8, 16, '2x XP!', '#34D399');
    }
    this.grantXp(xpGain);

    if (enemy.isGiganticBoss && enemy.giganticBossDef) {
      soundFx.playBossVictory();
      this.pushFloat(enemy.x - 14, -26, 'TITAN SLAIN!', '#FDE047', 3);
      this.pushLog(
        `Vanquished ${enemy.giganticBossDef.name}, ${enemy.giganticBossDef.title}! Dropped 2 Gilded Titan Chests.`
      );
      const c1 = Math.max(40, Math.min(st.stageWidth - 74, enemy.x - 22));
      const c2 = Math.max(66, Math.min(st.stageWidth - 46, enemy.x + 8));
      st.chests.push(
        {
          uid: this.nextUid(),
          x: c1,
          isGilded: true,
          opened: false,
          openProgress: 0,
        },
        {
          uid: this.nextUid(),
          x: c2,
          isGilded: true,
          opened: false,
          openProgress: 0,
        }
      );
      return;
    }

    // Spawn loot chest after mini-bosses & bosses, plus Fortune chance on regular foes
    const regularChestChance = Math.min(0.45, 0.08 * d.chestRateMultiplier);
    if (enemy.isMiniBoss || enemy.isBoss || Math.random() < regularChestChance) {
      st.chests.push({
        uid: this.nextUid(),
        x: Math.min(st.stageWidth - 46, enemy.x),
        isGilded:
          enemy.isBoss ||
          (enemy.isMiniBoss && (st.snapshot.relics['boss_hunter'] ?? 0) > 0) ||
          Math.random() < 0.3 + d.lootLuckBonus * 0.15,
        opened: false,
        openProgress: 0,
      });
    }
  }

  private damageHero(rawIncoming: BigNum, attacker?: ActiveEnemy) {
    const st = this.state;
    const d = st.derived;
    st.outOfCombatTimer = 0;

    const afterArmor = bnSub(rawIncoming, bnFromNumber(d.flatArmor));
    const minChip = bnMulNum(rawIncoming, 0.15);
    const baseTaken = bnGte(afterArmor, minChip) ? afterArmor : minChip;
    let finalDmg = bnMulNum(baseTaken, 1 - d.damageReduction);

    // Gigantic Boss anti-one-shot cap: keeps damage marginally higher while ensuring back-and-forth trading
    if (attacker?.isGiganticBoss) {
      const heavyOverlevelThreshold = bnMulNum(d.maxHp, 0.85);
      const maxCapRatio = bnGte(finalDmg, heavyOverlevelThreshold) ? 0.28 : 0.22;
      const capDmg = bnMulNum(d.maxHp, maxCapRatio);
      if (bnGte(finalDmg, capDmg)) {
        finalDmg = capDmg;
      }
    }

    if (d.thornsPct > 0 && attacker && !attacker.dead) {
      const reflected = bnMulNum(rawIncoming, d.thornsPct);
      this.damageEnemy(attacker, reflected, `THORNS ${bnFormat(reflected, 0)}`, '#C084FC');
    }

    if (st.heroShield.m > 0) {
      if (bnGte(st.heroShield, finalDmg)) {
        st.heroShield = bnSub(st.heroShield, finalDmg);
        this.pushFloat(st.heroX + 4, 30, 'ABSORB', '#4DF0FF');
        return;
      } else {
        finalDmg = bnSub(finalDmg, st.heroShield);
        st.heroShield = bnFromNumber(0);
      }
    }

    st.heroHp = bnSub(st.heroHp, finalDmg);
    st.heroHitFlash = 0.12;
    this.pushFloat(st.heroX + 2, 34, `-${bnFormat(finalDmg, 0)}`, '#F87171');

    if (st.heroHp.m <= 0) {
      if (d.hasImmortalBastion && st.immortalBastionCd <= 0) {
        st.immortalBastionCd = 45;
        st.heroHp = bnMulNum(d.maxHp, 0.5);
        this.pushFloat(st.heroX + 4, 18, 'IMMORTAL BASTION!', '#38BDF8');
        this.pushLog('Immortal Bastion triggered! Healed 50% HP & unleashed 300% Thorns wave.');
        const waveDmg = bnMulNum(d.maxHp, 3.0 * Math.max(0.5, d.thornsPct));
        for (const e of st.enemies) {
          if (!e.dead && e.x - st.heroX < 240) {
            this.damageEnemy(e, waveDmg, `BASTION ${bnFormat(waveDmg, 0)}`, '#38BDF8');
          }
        }
        return;
      }

      st.heroHp = bnFromNumber(0);
      st.heroAnim = 'death';
      st.heroAnimTime = 0;
      st.heroDeathTimer = 2.0;
      st.diedThisStage = true;
      st.consecutiveStageDeaths += 1;
      st.snapshot.totalDeaths += 1;
      soundFx.playDeath();
      this.pushLog(
        `Defeated on Stage ${st.snapshot.stage} (${st.consecutiveStageDeaths}/2 before recovery)...`
      );
    }
  }

  private awardGearCopy(kind: 'armor' | 'sword', tier: number, copies: number): string {
    const snap = this.state.snapshot;
    const inv = kind === 'armor' ? snap.armorInventory : snap.swordInventory;
    const name = kind === 'armor' ? ARMOR_TIERS[tier].name : SWORD_TIERS[tier].name;
    const slot = inv[tier] ?? { owned: false, level: 0, duplicates: 0 };
    inv[tier] = slot;

    let remaining = copies;
    if (!slot.owned) {
      slot.owned = true;
      remaining -= 1;
      this.pushLog(`Chest unlocked ${name} (+0)!`);
    }

    if (remaining > 0) {
      slot.duplicates += remaining;
      if (snap.autoFuseDuplicates && slot.level < MAX_FORGE_LEVEL) {
        const fuseCount = Math.min(slot.duplicates, MAX_FORGE_LEVEL - slot.level);
        slot.duplicates -= fuseCount;
        slot.level += fuseCount;
        this.pushLog(`Auto-Fused ${name} to +${slot.level}!`);
        return `${name} +${slot.level}!`;
      }
      this.pushLog(`Found ${remaining}x ${name} duplicate (Ready to Forge)`);
      return `+${remaining} ${name}`;
    }

    return `NEW ${name}!`;
  }

  private openChest(chest: ActiveChest) {
    const st = this.state;
    const d = st.derived;
    const snap = st.snapshot;
    chest.opened = true;
    st.stageChests += 1;
    snap.totalChestsOpened += 1;
    soundFx.playChest();

    const lootPasses = d.hasMidasSingularity ? 2 : 1;
    let headline = 'LOOT!';

    for (let pass = 0; pass < lootPasses; pass++) {
      // 1. Bonus XP (full BigNum precision)
      const chestXp = bnMulNum(
        bnMul(getEnemyBaseXp(snap.stage), d.xpMultiplierBn),
        chest.isGilded ? 4.5 : 2.5
      );
      this.grantXp(chestXp);

      const copyCount = Math.random() < d.doubleCopyChance ? 2 : 1;

      // 2. Cumulative Lower-Tier Weighted Armor Drop (all tiers unlocked <= stage stay in pool!)
      if (chest.isGilded || Math.random() < 0.65) {
        const armorDrop = rollWeightedGearDrop('armor', snap.stage, d.lootLuckBonus);
        headline = this.awardGearCopy('armor', armorDrop.tier, copyCount);
      }

      // 3. Cumulative Lower-Tier Weighted Sword Drop (all tiers unlocked <= stage stay in pool!)
      if (chest.isGilded || Math.random() < 0.7) {
        const swordDrop = rollWeightedGearDrop('sword', snap.stage, d.lootLuckBonus);
        headline = this.awardGearCopy('sword', swordDrop.tier, copyCount);
      }
    }

    this.recalculateStats(true);
    chest.rewardLabel = headline;
    this.pushFloat(chest.x, 22, headline, '#FDE047');

    if (d.hasMidasSingularity) {
      const nova = bnMulNum(d.damage, 4.0);
      for (const e of st.enemies) {
        if (!e.dead && e.x - chest.x < 280) {
          this.damageEnemy(e, nova, `MIDAS ${bnFormat(nova, 0)}`, '#FDE047');
        }
      }
    }
  }

  public grantXp(amount: BigNum) {
    const st = this.state;
    const snap = st.snapshot;
    snap.xp = bnAdd(snap.xp, amount);
    st.stageXpEarned = bnAdd(st.stageXpEarned, amount);

    let leveledUp = false;
    let req = getXpRequired(snap.level);
    let safety = 0;
    while (bnGte(snap.xp, req) && safety < 500) {
      snap.xp = bnSub(snap.xp, req);
      snap.level += 1;
      const extraStats = snap.relics['prodigy_tome'] ?? 0;
      snap.statPoints += 2 + extraStats;
      leveledUp = true;
      req = getXpRequired(snap.level);
      safety++;
    }

    if (leveledUp) {
      if (snap.autoAllocateStats && (snap.relics['auto_scribe'] ?? 0) >= 1) {
        this.autoSpendStatPoints();
      }
      this.recalculateStats(true);
      st.heroHp = { ...st.derived.maxHp };
      soundFx.playLevelUp();
      this.pushFloat(st.heroX + 6, 16, `LEVEL ${snap.level}!`, '#34D399');
      this.pushLog(
        `Reached Level ${snap.level} (+${2 + (snap.relics['prodigy_tome'] ?? 0)} Stat Pts)`
      );
    }
  }

  private completeStage() {
    const st = this.state;
    const snap = st.snapshot;
    const deathless = !st.diedThisStage;
    const bonusStatPoints = deathless ? 2 + (snap.relics['deathless_valor'] ?? 0) : 0;

    if (deathless) {
      snap.statPoints += bonusStatPoints;
      if (snap.autoAllocateStats && (snap.relics['auto_scribe'] ?? 0) >= 1) {
        this.autoSpendStatPoints();
      }
    }

    snap.totalStagesCleared += 1;
    if (snap.bestClearSeconds === null || st.stageElapsedSeconds < snap.bestClearSeconds) {
      snap.bestClearSeconds = st.stageElapsedSeconds;
    }

    st.lastClearRecord = {
      stage: snap.stage,
      clearSeconds: st.stageElapsedSeconds,
      enemiesSlain: st.stageKills,
      chestsOpened: st.stageChests,
      deathless,
      bonusStatPoints,
      xpEarned: { ...st.stageXpEarned },
      timestamp: Date.now(),
    };

    soundFx.playStageClear();
    this.pushLog(
      `Cleared Stage ${snap.stage}${deathless ? ` (Deathless +${bonusStatPoints} Stat Pts!)` : ''}`
    );

    st.consecutiveStageDeaths = 0;
    st.stagesClearedThisRun += 1;

    if (!snap.lockStage) {
      snap.stage += 1;
      if (snap.stage > snap.highestStage) {
        snap.highestStage = snap.stage;
      }
    }

    this.recalculateStats(true);
    this.saveToStorage();
    this.spawnStageEncounters();
  }

  // ============================================================================
  // PLAYER INTERACTIVE ACTIONS
  // ============================================================================

  public allocateStat(stat: 'str' | 'vit' | 'dex' | 'mna', amount: number | 'max') {
    const snap = this.state.snapshot;
    if (snap.statPoints <= 0) return;
    const spend = amount === 'max' ? snap.statPoints : Math.min(snap.statPoints, amount);
    if (spend <= 0) return;
    snap[stat] += spend;
    snap.statPoints -= spend;
    this.recalculateStats(true);
    soundFx.playClick();
    this.saveToStorage();
  }

  private autoSpendStatPoints() {
    const snap = this.state.snapshot;
    while (snap.statPoints > 0) {
      const vals = [
        { k: 'str' as const, v: snap.str },
        { k: 'vit' as const, v: snap.vit },
        { k: 'dex' as const, v: snap.dex },
        { k: 'mna' as const, v: snap.mna },
      ].sort((a, b) => a.v - b.v);
      snap[vals[0].k] += 1;
      snap.statPoints -= 1;
    }
  }

  public getTotalOwnedSkillPoints(): number {
    const snap = this.state.snapshot;
    const spentBase = getUnlockedBaseSkillCount(snap.unlockedSkills);
    return snap.skillPoints + spentBase + getSafeApexSpLevel(snap);
  }

  public getPendingAscensionSp(): number {
    return getPendingAscensionSkillPoints(
      this.state.snapshot.highestStage,
      this.state.snapshot.bestAscendedStage
    );
  }

  public getSkillLockStatus(nodeId: string): SkillLockStatus {
    const snap = this.state.snapshot;
    const hasPoints = snap.skillPoints > 0;
    const node = SKILL_NODES.find((n) => n.id === nodeId);
    if (!node) {
      return { unlocked: false, canUnlock: false, hasPoints, hasParent: false, wingChecks: [] };
    }

    if (node.isInfiniteCapstone || node.requiresAllPrevious) {
      const baseUnlocked = getUnlockedBaseSkillCount(snap.unlockedSkills);
      const met = baseUnlocked >= BASE_SKILL_COUNT;
      const totalApexLv = getTotalApexSkillLevel(snap);
      const shardCost1 = getApexSkillShardBulkCostBn(getSafeApexShardLevel(snap), 1);
      const canAffordShard = bnGte(snap.astralShards, shardCost1);
      return {
        unlocked: met && totalApexLv > 0,
        canUnlock: met && (hasPoints || canAffordShard),
        hasPoints,
        hasParent: met,
        wingChecks: [],
        allPreviousCheck: { current: baseUnlocked, required: BASE_SKILL_COUNT, met },
      };
    }

    const unlocked = Boolean(snap.unlockedSkills[nodeId]);
    const hasParent =
      node.parentIds.length === 0 ||
      node.parentIds.some((pid) => Boolean(snap.unlockedSkills[pid]));

    const wingCounts = getWingUnlockCounts(snap.unlockedSkills);
    const wingChecks: SkillLockStatus['wingChecks'] = [];
    if (node.wingRequirements) {
      for (const [wingKey, required] of Object.entries(node.wingRequirements)) {
        if (!required) continue;
        const wing = wingKey as PrimaryWingId;
        const current = wingCounts[wing] ?? 0;
        wingChecks.push({ wing, current, required, met: current >= required });
      }
    }

    const allWingsMet = wingChecks.every((c) => c.met);
    return {
      unlocked,
      canUnlock: !unlocked && hasPoints && hasParent && allWingsMet,
      hasPoints,
      hasParent,
      wingChecks,
    };
  }

  public canUnlockSkill(nodeId: string): boolean {
    return this.getSkillLockStatus(nodeId).canUnlock;
  }

  public unlockSkill(nodeId: string): boolean {
    if (nodeId === APEX_SKILL_ID) {
      if (this.state.snapshot.skillPoints > 0) {
        return this.upgradeApexSkillWithSp(1);
      }
      return this.upgradeApexSkillWithShards(1);
    }
    if (!this.canUnlockSkill(nodeId)) return false;
    const snap = this.state.snapshot;
    snap.unlockedSkills[nodeId] = true;
    snap.skillPoints -= 1;
    if (isApexSkillUnlocked(snap) && getTotalApexSkillLevel(snap) > 0) {
      snap.unlockedSkills[APEX_SKILL_ID] = true;
    }
    this.recalculateStats(true);
    soundFx.playClick();
    this.saveToStorage();
    return true;
  }

  public upgradeApexSkillWithSp(count: number | 'max' = 1): boolean {
    const snap = this.state.snapshot;
    if (!isApexSkillUnlocked(snap) || snap.skillPoints <= 0) return false;
    const curSpLv = getSafeApexSpLevel(snap);
    const spend =
      count === 'max' ? snap.skillPoints : Math.min(snap.skillPoints, Math.max(1, Math.floor(count)));
    if (spend <= 0) return false;

    snap.skillPoints -= spend;
    snap.apexSkillSpLevels = curSpLv + spend;
    snap.unlockedSkills[APEX_SKILL_ID] = true;
    this.recalculateStats(true);
    soundFx.playClick();
    this.pushLog(
      `Invested +${spend} SP into Astral Omniscience (Total Lv.${getTotalApexSkillLevel(snap)}).`
    );
    this.saveToStorage();
    return true;
  }

  public upgradeApexSkillWithShards(count = 1): boolean {
    const snap = this.state.snapshot;
    if (!isApexSkillUnlocked(snap)) return false;
    const curShardLv = getSafeApexShardLevel(snap);
    const qty = Math.max(1, Math.floor(count));
    const cost = getApexSkillShardBulkCostBn(curShardLv, qty);
    if (!bnGte(snap.astralShards, cost)) return false;

    snap.astralShards = bnSub(snap.astralShards, cost);
    if (snap.astralShards.m < 0) snap.astralShards = bnFromNumber(0);
    snap.apexSkillShardLevels = curShardLv + qty;
    snap.unlockedSkills[APEX_SKILL_ID] = true;
    this.recalculateStats(true);
    soundFx.playClick();
    this.pushLog(
      `Ascended Astral Omniscience +${qty} with ${bnFormat(cost, 0)} Shards (Total Lv.${getTotalApexSkillLevel(snap)}).`
    );
    this.saveToStorage();
    return true;
  }

  public respecAllSkills() {
    const snap = this.state.snapshot;
    const refundedBase = getUnlockedBaseSkillCount(snap.unlockedSkills);
    const refundedApexSp = getSafeApexSpLevel(snap);
    const preservedShardLv = getSafeApexShardLevel(snap);
    const totalRefunded = refundedBase + refundedApexSp;
    if (totalRefunded === 0) return;
    snap.unlockedSkills = {};
    snap.apexSkillSpLevels = 0;
    snap.apexSkillShardLevels = preservedShardLv;
    snap.skillPoints += totalRefunded;
    this.recalculateStats(true);
    soundFx.playClick();
    this.pushLog(
      `Refunded ${totalRefunded} Skill Points at zero penalty${
        preservedShardLv > 0
          ? ` (${preservedShardLv} Shard-forged Omniscience levels preserved).`
          : '.'
      }`
    );
    this.saveToStorage();
  }

  public equipArmor(tier: number) {
    const slot = this.state.snapshot.armorInventory[tier];
    if (!slot || !slot.owned) return;
    this.state.snapshot.armorTier = tier;
    this.recalculateStats(true);
    soundFx.playClick();
    this.saveToStorage();
  }

  public equipSword(tier: number) {
    const slot = this.state.snapshot.swordInventory[tier];
    if (!slot || !slot.owned) return;
    this.state.snapshot.swordTier = tier;
    this.recalculateStats(true);
    soundFx.playClick();
    this.saveToStorage();
  }

  public sacrificeDuplicate(kind: 'armor' | 'sword', tier: number, all = false): boolean {
    const snap = this.state.snapshot;
    const inv = kind === 'armor' ? snap.armorInventory : snap.swordInventory;
    const slot = inv[tier];
    if (!slot || !slot.owned || slot.duplicates <= 0 || slot.level >= MAX_FORGE_LEVEL) {
      return false;
    }
    const maxNeeded = MAX_FORGE_LEVEL - slot.level;
    const spend = all ? Math.min(slot.duplicates, maxNeeded) : 1;
    slot.duplicates -= spend;
    slot.level += spend;

    const itemName = kind === 'armor' ? ARMOR_TIERS[tier].name : SWORD_TIERS[tier].name;
    this.recalculateStats(true);
    soundFx.playForge();
    this.pushLog(`Sacrificed ${spend}x duplicate → ${itemName} forged to +${slot.level}!`);
    this.saveToStorage();
    return true;
  }

  public toggleAutoFuse() {
    const snap = this.state.snapshot;
    snap.autoFuseDuplicates = !snap.autoFuseDuplicates;
    if (snap.autoFuseDuplicates) {
      // Immediately fuse any waiting duplicates on owned items
      for (const a of ARMOR_TIERS) {
        this.sacrificeDuplicate('armor', a.tier, true);
      }
      for (const s of SWORD_TIERS) {
        this.sacrificeDuplicate('sword', s.tier, true);
      }
    }
    soundFx.playClick();
    this.saveToStorage();
  }

  public selectStage(targetStage: number) {
    const clamped = Math.max(
      1,
      Math.min(this.state.snapshot.highestStage, Math.floor(targetStage))
    );
    this.state.snapshot.stage = clamped;
    this.state.consecutiveStageDeaths = 0;
    this.spawnStageEncounters();
    this.saveToStorage();
  }

  public toggleLockStage() {
    this.state.snapshot.lockStage = !this.state.snapshot.lockStage;
    this.saveToStorage();
  }

  public toggleAutoAllocate() {
    if ((this.state.snapshot.relics['auto_scribe'] ?? 0) < 1) return;
    this.state.snapshot.autoAllocateStats = !this.state.snapshot.autoAllocateStats;
    if (this.state.snapshot.autoAllocateStats) {
      this.autoSpendStatPoints();
      this.recalculateStats(true);
    }
    this.saveToStorage();
  }

  public toggleSafeStart() {
    this.state.snapshot.safeStartEnabled = !this.state.snapshot.safeStartEnabled;
    soundFx.playClick();
    this.saveToStorage();
  }

  public getPredictedAscensionStartStage(): {
    startStage: number;
    anchorCap: number;
    bufferPct: number;
  } {
    return predictAscensionStartStage(this.state.snapshot, this.state.stageWidth);
  }

  public canAscend(): boolean {
    const snap = this.state.snapshot;
    const pending = getPendingAstralShards(
      snap.highestStage,
      this.state.derived.shardMultiplierBn
    );
    if (pending.m <= 0) return false;
    // Prevent zero-clear infinite shard farming after a Power-Scaled stage skip
    if (
      snap.runStartStage > 1 &&
      snap.highestStage <= snap.runStartStage &&
      this.state.stagesClearedThisRun < 1
    ) {
      return false;
    }
    return true;
  }

  public ascend(): boolean {
    if (!this.canAscend()) return false;
    const snap = this.state.snapshot;
    const pending = getPendingAstralShards(
      snap.highestStage,
      this.state.derived.shardMultiplierBn
    );
    const prevHighestStage = snap.highestStage;
    const earnedSp = getPendingAscensionSkillPoints(prevHighestStage, snap.bestAscendedStage);

    snap.astralShards = bnAdd(snap.astralShards, pending);
    snap.ascensions += 1;
    if (earnedSp > 0) {
      snap.skillPoints += earnedSp;
      snap.bestAscendedStage = prevHighestStage;
    } else if (prevHighestStage > snap.bestAscendedStage) {
      snap.bestAscendedStage = prevHighestStage;
    }

    const starterForge = Math.min(MAX_FORGE_LEVEL, snap.relics['ancestral_blade'] ?? 0);
    const waystoneLv = snap.relics['stage_momentum'] ?? 0;

    snap.level = 1;
    snap.xp = bnFromNumber(0);
    // Vanguard Waystone grants +4 Starting Stat Points per rank on top of tightening Power-Scaled Start
    snap.statPoints = 4 + (snap.relics['prodigy_tome'] ?? 0) + waystoneLv * 4;
    // Persistent Constellation Web & Infinite Omniscience stay completely intact!
    snap.str = 2;
    snap.vit = 2;
    snap.dex = 2;
    snap.mna = 2;
    snap.armorTier = 0;
    snap.swordTier = 0;
    snap.armorInventory = createInitialArmorInventory(starterForge);
    snap.swordInventory = createInitialSwordInventory(starterForge);
    snap.lockStage = false;

    // Immediately auto-spend starting stat points BEFORE computing Power-Scaled Start Stage
    if (snap.autoAllocateStats && (snap.relics['auto_scribe'] ?? 0) >= 1) {
      this.autoSpendStatPoints();
    }

    const freshDerived = computeDerivedStats(snap, this.state.stageWidth);
    const startStage = snap.safeStartEnabled
      ? computePowerScaledStartStage(freshDerived, waystoneLv, prevHighestStage)
      : 1;

    snap.runStartStage = Math.max(1, startStage);
    snap.stage = Math.max(1, startStage);
    snap.highestStage = Math.max(1, startStage);
    this.state.consecutiveStageDeaths = 0;
    this.state.stagesClearedThisRun = 0;

    this.recalculateStats(false);
    this.spawnStageEncounters();
    soundFx.playLevelUp();
    const startBiome = getBiomeForStage(snap.stage);
    this.pushLog(
      `Ascension #${snap.ascensions} complete! +${bnFormat(pending, 1)} Shards${
        earnedSp > 0 ? ` · +${earnedSp} SP (New Record: Stage ${snap.bestAscendedStage}!)` : ''
      } · ${snap.safeStartEnabled ? 'Power-Scaled' : 'Fresh'} Start: Stage ${snap.stage} (${startBiome.name}).`
    );
    this.saveToStorage();
    return true;
  }

  public buyRelic(relicId: string, count = 1): boolean {
    const relic = ASCENSION_RELICS.find((r) => r.id === relicId);
    if (!relic) return false;
    const snap = this.state.snapshot;
    const curLv = snap.relics[relicId] ?? 0;
    const requested = Math.max(1, Math.floor(count));
    const actualCount =
      relic.maxLevel !== null ? Math.min(requested, relic.maxLevel - curLv) : requested;
    if (actualCount <= 0) return false;

    const cost = getRelicBulkCostBn(relic, curLv, actualCount);
    if (!bnGte(snap.astralShards, cost)) return false;

    snap.astralShards = bnSub(snap.astralShards, cost);
    if (snap.astralShards.m < 0) snap.astralShards = bnFromNumber(0);
    const nextLv = curLv + actualCount;
    snap.relics[relicId] = nextLv;

    if (relicId === 'ancestral_blade') {
      const targetLv = Math.min(MAX_FORGE_LEVEL, nextLv);
      if (snap.armorInventory[0].level < targetLv) snap.armorInventory[0].level = targetLv;
      if (snap.swordInventory[0].level < targetLv) snap.swordInventory[0].level = targetLv;
    } else if (relicId === 'auto_scribe') {
      // Enable Auto-Stat Allocation immediately upon purchase and evenly spend waiting stat points
      snap.autoAllocateStats = true;
      this.autoSpendStatPoints();
      this.pushLog('Royal Quartermaster unlocked! Stat points now allocate evenly automatically.');
    }

    this.recalculateStats(true);
    soundFx.playClick();
    this.saveToStorage();
    return true;
  }

  public dismissOfflineReport() {
    this.state.pendingOfflineReport = null;
  }

  // Biome & Forge Showcase Warp (grants stage-appropriate chest drops for testing)
  public jumpPreviewStage(stage: number) {
    const snap = this.state.snapshot;
    const s = Math.max(1, stage);
    snap.stage = s;
    snap.highestStage = Math.max(snap.highestStage, s);
    this.state.consecutiveStageDeaths = 0;

    // Award a weighted chest armor & sword + 3 duplicates from the stage's cumulative pool
    const armorDrop = rollWeightedGearDrop('armor', s, 2);
    const swordDrop = rollWeightedGearDrop('sword', s, 2);
    this.awardGearCopy('armor', armorDrop.tier, 4);
    this.awardGearCopy('sword', swordDrop.tier, 4);
    snap.armorTier = armorDrop.tier;
    snap.swordTier = swordDrop.tier;

    if (snap.level < s + 2) {
      const gained = s + 2 - snap.level;
      snap.level = s + 2;
      snap.statPoints += gained * 2;
    }
    if (snap.autoAllocateStats && (snap.relics['auto_scribe'] ?? 0) >= 1) {
      this.autoSpendStatPoints();
    }
    this.recalculateStats(false);
    this.spawnStageEncounters();
    this.pushLog(`Warped to Stage ${s} (${getBiomeForStage(s).name})`);
    this.saveToStorage();
  }

  // ============================================================================
  // RESILIENT VERSIONED SAVE SYSTEM (v1 -> v2 MIGRATION + BASE64 + OFFLINE)
  // ============================================================================

  public saveToStorage() {
    if (typeof window === 'undefined') return;
    try {
      this.state.snapshot.lastSavedTimestamp = Date.now();
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.state.snapshot));
    } catch {
      // Ignore quota errors
    }
  }

  private migratePayload(parsed: Record<string, unknown>): {
    snapshot: GameSnapshot;
    autoAscendRefunded: boolean;
  } {
    const fallback = createDefaultSnapshot();
    const safeInt = (val: unknown, def: number, min = 0) =>
      typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.floor(val)) : def;

    const rawRelics =
      parsed.relics && typeof parsed.relics === 'object'
        ? { ...(parsed.relics as Record<string, number>) }
        : {};
    const sanitizedRelics: Record<string, number> = {};
    for (const [rk, rv] of Object.entries(rawRelics)) {
      if (typeof rv === 'number' && Number.isFinite(rv) && rv > 0) {
        sanitizedRelics[rk] = Math.floor(rv);
      }
    }

    const merged: GameSnapshot = {
      ...fallback,
      version: SAVE_VERSION,
      lastSavedTimestamp:
        typeof parsed.lastSavedTimestamp === 'number' && Number.isFinite(parsed.lastSavedTimestamp)
          ? parsed.lastSavedTimestamp
          : Date.now(),
      level: safeInt(parsed.level, 1, 1),
      xp:
        parsed.xp &&
        typeof (parsed.xp as BigNum).m === 'number' &&
        Number.isFinite((parsed.xp as BigNum).m)
          ? (parsed.xp as BigNum)
          : fallback.xp,
      statPoints: safeInt(parsed.statPoints, 4, 0),
      skillPoints: safeInt(parsed.skillPoints, 1, 0),
      skillPointsPurchased: safeInt(parsed.skillPointsPurchased, 0, 0),
      str: safeInt(parsed.str, 2, 1),
      vit: safeInt(parsed.vit, 2, 1),
      dex: safeInt(parsed.dex, 2, 1),
      mna: safeInt(parsed.mna, 2, 1),
      armorTier: safeInt(parsed.armorTier, 0, 0),
      swordTier: safeInt(parsed.swordTier, 0, 0),
      armorInventory: createInitialArmorInventory(0),
      swordInventory: createInitialSwordInventory(0),
      autoFuseDuplicates: Boolean(parsed.autoFuseDuplicates),
      unlockedSkills: {},
      apexSkillShardLevels: safeInt(parsed.apexSkillShardLevels, 0, 0),
      apexSkillSpLevels: safeInt(parsed.apexSkillSpLevels, 0, 0),
      stage: safeInt(parsed.stage, 1, 1),
      highestStage: safeInt(parsed.highestStage, 1, 1),
      bestAscendedStage:
        typeof parsed.bestAscendedStage === 'number' && Number.isFinite(parsed.bestAscendedStage)
          ? Math.max(0, Math.floor(parsed.bestAscendedStage))
          : safeInt(parsed.ascensions, 0, 0) > 0
            ? safeInt(parsed.highestStage, 1, 1)
            : 0,
      runStartStage: safeInt(parsed.runStartStage, 1, 1),
      lockStage: Boolean(parsed.lockStage),
      autoAllocateStats: Boolean(parsed.autoAllocateStats),
      safeStartEnabled:
        typeof parsed.safeStartEnabled === 'boolean' ? parsed.safeStartEnabled : true,
      ascensions: safeInt(parsed.ascensions, 0, 0),
      astralShards:
        parsed.astralShards &&
        typeof (parsed.astralShards as BigNum).m === 'number' &&
        Number.isFinite((parsed.astralShards as BigNum).m)
          ? (parsed.astralShards as BigNum)
          : fallback.astralShards,
      relics: sanitizedRelics,
      totalKills: safeInt(parsed.totalKills, 0, 0),
      totalStagesCleared: safeInt(parsed.totalStagesCleared, 0, 0),
      totalChestsOpened: safeInt(parsed.totalChestsOpened, 0, 0),
      totalDeaths: safeInt(parsed.totalDeaths, 0, 0),
      totalSpecialsCast: safeInt(parsed.totalSpecialsCast, 0, 0),
      bestClearSeconds:
        typeof parsed.bestClearSeconds === 'number' &&
        Number.isFinite(parsed.bestClearSeconds) &&
        parsed.bestClearSeconds > 0
          ? parsed.bestClearSeconds
          : null,
    };

    // Keep stage & highestStage consistent
    if (merged.highestStage < merged.stage) {
      merged.highestStage = merged.stage;
    }
    if (merged.runStartStage > merged.highestStage) {
      merged.runStartStage = merged.highestStage;
    }

    // Refund removed Celestial Auto-Ascension relic (50,000,000 Astral Shards)
    let autoAscendRefunded = false;
    if ((merged.relics['auto_ascend'] ?? 0) >= 1) {
      delete merged.relics['auto_ascend'];
      merged.astralShards = bnAdd(merged.astralShards, bnFromNumber(50_000_000));
      autoAscendRefunded = true;
    }

    // Refund retired Skillful Awakening SP-discount relic (SP is now earned solely via record-breaking Ascensions)
    const oldAwakeningLv = merged.relics['skillful_awakening'] ?? 0;
    if (oldAwakeningLv >= 1) {
      delete merged.relics['skillful_awakening'];
      let refund = bnFromNumber(0);
      for (let i = 0; i < Math.min(25, oldAwakeningLv); i++) {
        refund = bnAdd(refund, bnFloor(bnMulNum(bnPow(1.95, i), 5)));
      }
      merged.astralShards = bnAdd(merged.astralShards, refund);
    }

    // Hydrate armor/sword inventories or migrate from v1 unlockedArmorTier / unlockedSwordTier
    if (parsed.armorInventory && typeof parsed.armorInventory === 'object') {
      const rawInv = parsed.armorInventory as Record<string, GearInventorySlot>;
      for (const a of ARMOR_TIERS) {
        if (rawInv[a.tier]) {
          merged.armorInventory[a.tier] = {
            owned: Boolean(rawInv[a.tier].owned),
            level: Math.min(MAX_FORGE_LEVEL, Math.max(0, Number(rawInv[a.tier].level) || 0)),
            duplicates: Math.max(0, Number(rawInv[a.tier].duplicates) || 0),
          };
        }
      }
    } else if (typeof parsed.unlockedArmorTier === 'number') {
      for (let t = 0; t <= Math.min(ARMOR_TIERS.length - 1, parsed.unlockedArmorTier); t++) {
        merged.armorInventory[t].owned = true;
      }
    }

    if (parsed.swordInventory && typeof parsed.swordInventory === 'object') {
      const rawInv = parsed.swordInventory as Record<string, GearInventorySlot>;
      for (const s of SWORD_TIERS) {
        if (rawInv[s.tier]) {
          merged.swordInventory[s.tier] = {
            owned: Boolean(rawInv[s.tier].owned),
            level: Math.min(MAX_FORGE_LEVEL, Math.max(0, Number(rawInv[s.tier].level) || 0)),
            duplicates: Math.max(0, Number(rawInv[s.tier].duplicates) || 0),
          };
        }
      }
    } else if (typeof parsed.unlockedSwordTier === 'number') {
      for (let t = 0; t <= Math.min(SWORD_TIERS.length - 1, parsed.unlockedSwordTier); t++) {
        merged.swordInventory[t].owned = true;
      }
    }

    merged.armorInventory[0].owned = true;
    merged.swordInventory[0].owned = true;

    // Clamp equipped tiers to valid owned slots
    merged.armorTier = Math.max(0, Math.min(ARMOR_TIERS.length - 1, merged.armorTier));
    if (!merged.armorInventory[merged.armorTier]?.owned) merged.armorTier = 0;
    merged.swordTier = Math.max(0, Math.min(SWORD_TIERS.length - 1, merged.swordTier));
    if (!merged.swordInventory[merged.swordTier]?.owned) merged.swordTier = 0;

    // Validate skill IDs against current tree; refund any obsolete skill points cleanly
    const validIds = new Set(SKILL_NODES.map((n) => n.id));
    if (parsed.unlockedSkills && typeof parsed.unlockedSkills === 'object') {
      let refunded = 0;
      for (const [k, v] of Object.entries(parsed.unlockedSkills as Record<string, boolean>)) {
        if (!v) continue;
        if (validIds.has(k)) {
          merged.unlockedSkills[k] = true;
        } else {
          refunded += 1;
        }
      }
      if (refunded > 0) {
        merged.skillPoints += refunded;
      }
    }

    // Keep unlockedSkills[APEX_SKILL_ID] synced with completion + rank
    if (isApexSkillUnlocked(merged) && merged.apexSkillShardLevels + merged.apexSkillSpLevels > 0) {
      merged.unlockedSkills[APEX_SKILL_ID] = true;
    } else {
      delete merged.unlockedSkills[APEX_SKILL_ID];
    }

    // Skill Points are uncapped so players can invest SP into Astral Omniscience endlessly
    const baseUnlockedCount = getUnlockedBaseSkillCount(merged.unlockedSkills);
    merged.skillPoints = Math.max(0, Math.floor(merged.skillPoints));
    if (typeof parsed.skillPointsPurchased === 'number' && parsed.skillPointsPurchased >= 0) {
      merged.skillPointsPurchased = Math.floor(parsed.skillPointsPurchased);
    } else {
      merged.skillPointsPurchased = Math.max(
        0,
        baseUnlockedCount + merged.apexSkillSpLevels + merged.skillPoints - 1
      );
    }

    return { snapshot: merged, autoAscendRefunded };
  }

  private loadFromStorage(): {
    snapshot: GameSnapshot;
    offlineReport: OfflineReport | null;
    autoAscendRefunded: boolean;
  } {
    const fallback = createDefaultSnapshot();
    if (typeof window === 'undefined') {
      return { snapshot: fallback, offlineReport: null, autoAscendRefunded: false };
    }
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return { snapshot: fallback, offlineReport: null, autoAscendRefunded: false };
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const { snapshot: merged, autoAscendRefunded } = this.migratePayload(parsed);

      const now = Date.now();
      const elapsedSec = Math.max(0, (now - (merged.lastSavedTimestamp || now)) / 1000);
      let offlineReport: OfflineReport | null = null;
      if (elapsedSec >= 60) {
        const derived = computeDerivedStats(merged, 1440);
        const capSec = derived.offlineCapHours * 3600;
        const effectiveSec = Math.min(elapsedSec, capSec);
        const estStageClearSec = Math.max(300, 1440 / Math.max(1, derived.walkSpeedPxPerSec));
        const stagesCleared = Math.max(1, Math.floor((effectiveSec / estStageClearSec) * 0.75));
        const enemiesSlain = stagesCleared * 11;
        const chestsOpened = stagesCleared * 2;
        const xpGained = bnMulNum(
          bnMul(getEnemyBaseXp(merged.stage), derived.xpMultiplierBn),
          enemiesSlain * 1.25 * derived.offlineYieldMultiplier
        );

        merged.xp = bnAdd(merged.xp, xpGained);
        merged.totalKills += enemiesSlain;
        merged.totalChestsOpened += chestsOpened;
        merged.totalStagesCleared += stagesCleared;
        merged.lastSavedTimestamp = now;

        let req = getXpRequired(merged.level);
        let guard = 0;
        while (bnGte(merged.xp, req) && guard < 500) {
          merged.xp = bnSub(merged.xp, req);
          merged.level += 1;
          merged.statPoints += 2 + (merged.relics['prodigy_tome'] ?? 0);
          req = getXpRequired(merged.level);
          guard++;
        }

        // Auto-spend offline level-up stat points immediately if Royal Quartermaster is active
        if (
          merged.autoAllocateStats &&
          (merged.relics['auto_scribe'] ?? 0) >= 1 &&
          merged.statPoints > 0
        ) {
          while (merged.statPoints > 0) {
            const vals = [
              { k: 'str' as const, v: merged.str },
              { k: 'vit' as const, v: merged.vit },
              { k: 'dex' as const, v: merged.dex },
              { k: 'mna' as const, v: merged.mna },
            ].sort((a, b) => a.v - b.v);
            merged[vals[0].k] += 1;
            merged.statPoints -= 1;
          }
        }

        offlineReport = {
          elapsedSeconds: Math.floor(elapsedSec),
          cappedSeconds: Math.floor(effectiveSec),
          xpGained,
          stagesCleared,
          enemiesSlain,
          chestsOpened,
        };
      }

      return { snapshot: merged, offlineReport, autoAscendRefunded };
    } catch {
      return { snapshot: fallback, offlineReport: null, autoAscendRefunded: false };
    }
  }

  public exportBase64Save(): string {
    this.state.snapshot.lastSavedTimestamp = Date.now();
    const json = JSON.stringify(this.state.snapshot);
    return btoa(unescape(encodeURIComponent(json)));
  }

  public importBase64Save(encoded: string): { ok: boolean; message: string } {
    try {
      const json = decodeURIComponent(escape(atob(encoded.trim())));
      const parsed = JSON.parse(json) as Record<string, unknown>;
      if (typeof parsed.level !== 'number' || typeof parsed.stage !== 'number') {
        return { ok: false, message: 'Invalid Taskbar Knight save payload.' };
      }
      const { snapshot, autoAscendRefunded } = this.migratePayload(parsed);
      this.state.snapshot = snapshot;
      this.state.snapshot.lastSavedTimestamp = Date.now();
      this.state.consecutiveStageDeaths = 0;
      this.state.stagesClearedThisRun = 0;
      this.recalculateStats(false);
      this.spawnStageEncounters();
      this.saveToStorage();
      if (autoAscendRefunded) {
        this.pushLog('Celestial Auto-Ascension retired in v6 — refunded 50M Astral Shards!');
      }
      return {
        ok: true,
        message: `Imported Lv.${this.state.snapshot.level} (Stage ${this.state.snapshot.stage}) save.${
          autoAscendRefunded ? ' (+50M Shards refunded for removed Auto-Ascend)' : ''
        }`,
      };
    } catch {
      return { ok: false, message: 'Failed to decode Base64 save string.' };
    }
  }

  public hardResetSave() {
    this.state.snapshot = createDefaultSnapshot();
    this.recalculateStats(false);
    this.spawnStageEncounters();
    this.saveToStorage();
    this.pushLog('Started a fresh Taskbar Knight 2.0 save.');
  }
}
