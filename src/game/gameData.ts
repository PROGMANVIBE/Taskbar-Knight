/**
 * Taskbar Knight 2.0 — Data-Driven RPG Definitions
 * - 20 Biomes (rotating every 5 stages across Stages 1-100 before cycling)
 * - 10 Armor Plates (cumulative 5-stage weighted pool + +0..+50 rebalanced overlap math)
 * - 30 Swords (cumulative rarity brackets up to Stage 95 + +0..+50 rebalanced overlap math)
 * - 82 Biome-Specific Enemies (4-5 unique foes per biome across all 20 realms)
 * - Uncapped Multi-Tier Over-Crit color ladder & formatting
 * - 167-Node Persistent Constellation Skill Web + Infinite 168th Apex Capstone (Astral Omniscience)
 * - 26 Ascension (Prestige) Relics with BigNum bulk-buy math & Skill Point Shard discounts
 */

import { BigNum, bnAdd, bnFloor, bnFromNumber, bnGte, bnMulNum, bnPow } from './bigNumber';

export interface BiomeDef {
  id: string;
  name: string;
  minStage: number;
  maxStage: number | null;
  topColor: string;
  midColor: string;
  deepColor: string;
  accentColor: string;
  treeLeaf: string;
  treeTrunk: string;
  rockColor: string;
  rockHighlight: string;
  silhouetteColor: string;
  ambientGlow: string;
  // Living Biome Stone HUD palette tokens
  hudGradientFrom: string;
  hudGradientTo: string;
  hudAccent: string;
  hudStoneTint: string;
  hudDescription: string;
}

export const BIOMES: BiomeDef[] = [
  {
    id: 'grasslands',
    name: 'Emerald Grasslands',
    minStage: 1,
    maxStage: 5,
    topColor: '#4E9F3D',
    midColor: '#3A7D2C',
    deepColor: '#5C3D2E',
    accentColor: '#7DCE13',
    treeLeaf: '#2E6F40',
    treeTrunk: '#6E472B',
    rockColor: '#7C8594',
    rockHighlight: '#A3AEBD',
    silhouetteColor: 'rgba(34, 78, 49, 0.55)',
    ambientGlow: 'rgba(125, 206, 19, 0.12)',
    hudGradientFrom: '#17281E',
    hudGradientTo: '#141B22',
    hudAccent: '#65C466',
    hudStoneTint: '#19241E',
    hudDescription: 'Sunlit meadow trails dotted with moss-covered boundary stones.',
  },
  {
    id: 'dark_forest',
    name: 'Whispering Dark Forest',
    minStage: 6,
    maxStage: 10,
    topColor: '#244A3C',
    midColor: '#19332A',
    deepColor: '#2B2420',
    accentColor: '#469A7B',
    treeLeaf: '#16382E',
    treeTrunk: '#3E2C22',
    rockColor: '#4D5B66',
    rockHighlight: '#6E7F8C',
    silhouetteColor: 'rgba(18, 42, 36, 0.62)',
    ambientGlow: 'rgba(70, 154, 123, 0.14)',
    hudGradientFrom: '#132421',
    hudGradientTo: '#131920',
    hudAccent: '#38B28E',
    hudStoneTint: '#152020',
    hudDescription: 'Ancient pine canopy where rogue archers and dark mages stalk the path.',
  },
  {
    id: 'sunscorched_desert',
    name: 'Sunscorched Desert Ruins',
    minStage: 11,
    maxStage: 15,
    topColor: '#D4A359',
    midColor: '#B5813B',
    deepColor: '#7C5223',
    accentColor: '#FDE08D',
    treeLeaf: '#4D7C3E',
    treeTrunk: '#7A5630',
    rockColor: '#A67C52',
    rockHighlight: '#E0BA8B',
    silhouetteColor: 'rgba(138, 92, 42, 0.52)',
    ambientGlow: 'rgba(245, 185, 76, 0.14)',
    hudGradientFrom: '#292014',
    hudGradientTo: '#171920',
    hudAccent: '#EAB308',
    hudStoneTint: '#221C16',
    hudDescription: 'Weathered sandstone obelisks and buried royal vaults under blazing skies.',
  },
  {
    id: 'undead_wastes',
    name: 'Undead Wastes',
    minStage: 16,
    maxStage: 20,
    topColor: '#5A5566',
    midColor: '#3F3B4A',
    deepColor: '#24212B',
    accentColor: '#9E8FB2',
    treeLeaf: '#484054',
    treeTrunk: '#342E3D',
    rockColor: '#6D6875',
    rockHighlight: '#9A94A3',
    silhouetteColor: 'rgba(54, 48, 68, 0.58)',
    ambientGlow: 'rgba(158, 143, 178, 0.15)',
    hudGradientFrom: '#211B2B',
    hudGradientTo: '#141720',
    hudAccent: '#A78BFA',
    hudStoneTint: '#1D1A26',
    hudDescription: 'Ashen crypt-fields patrolled by skeletal warbands and necromancers.',
  },
  {
    id: 'frozen_tundra',
    name: 'Frozen Tundra Peaks',
    minStage: 21,
    maxStage: 25,
    topColor: '#BAE6FD',
    midColor: '#7DD3FC',
    deepColor: '#334155',
    accentColor: '#F0F9FF',
    treeLeaf: '#1E4E68',
    treeTrunk: '#3B4252',
    rockColor: '#64748B',
    rockHighlight: '#E0F2FE',
    silhouetteColor: 'rgba(56, 98, 132, 0.52)',
    ambientGlow: 'rgba(125, 211, 252, 0.16)',
    hudGradientFrom: '#132534',
    hudGradientTo: '#141A24',
    hudAccent: '#38BDF8',
    hudStoneTint: '#16212C',
    hudDescription: 'Glacial ridges carved by blizzard winds and permafrost spires.',
  },
  {
    id: 'coral_abyss',
    name: 'Sunken Coral Abyss',
    minStage: 26,
    maxStage: 30,
    topColor: '#0D9488',
    midColor: '#0F766E',
    deepColor: '#134E4A',
    accentColor: '#2DD4BF',
    treeLeaf: '#F472B6',
    treeTrunk: '#115E59',
    rockColor: '#1E5263',
    rockHighlight: '#5EEAD4',
    silhouetteColor: 'rgba(15, 88, 92, 0.56)',
    ambientGlow: 'rgba(45, 212, 191, 0.16)',
    hudGradientFrom: '#10292B',
    hudGradientTo: '#121A22',
    hudAccent: '#2DD4BF',
    hudStoneTint: '#142327',
    hudDescription: 'Bioluminescent coral trenches shimmering beneath abyssal currents.',
  },
  {
    id: 'volcanic_caverns',
    name: 'Volcanic Caverns',
    minStage: 31,
    maxStage: 35,
    topColor: '#5C2620',
    midColor: '#3B1815',
    deepColor: '#1F0E0E',
    accentColor: '#FF5722',
    treeLeaf: '#991B1B',
    treeTrunk: '#2C1818',
    rockColor: '#3D2B2B',
    rockHighlight: '#FF7043',
    silhouetteColor: 'rgba(84, 28, 22, 0.6)',
    ambientGlow: 'rgba(255, 87, 34, 0.18)',
    hudGradientFrom: '#2C1615',
    hudGradientTo: '#17151B',
    hudAccent: '#FB7185',
    hudStoneTint: '#241718',
    hudDescription: 'Molten basalt fissures haunted by horned demons and ancient dragons.',
  },
  {
    id: 'clockwork_citadel',
    name: 'Clockwork Citadel',
    minStage: 36,
    maxStage: 40,
    topColor: '#92672E',
    midColor: '#664820',
    deepColor: '#2E251D',
    accentColor: '#F59E0B',
    treeLeaf: '#B45309',
    treeTrunk: '#475569',
    rockColor: '#52525B',
    rockHighlight: '#FBBF24',
    silhouetteColor: 'rgba(92, 68, 36, 0.55)',
    ambientGlow: 'rgba(245, 158, 11, 0.15)',
    hudGradientFrom: '#292116',
    hudGradientTo: '#17181F',
    hudAccent: '#F59E0B',
    hudStoneTint: '#211C17',
    hudDescription: 'Brass battlements and rotating astral gears forging mythic armaments.',
  },
  {
    id: 'void_sanctum',
    name: 'Void Rift Sanctum',
    minStage: 41,
    maxStage: 45,
    topColor: '#3B185F',
    midColor: '#251042',
    deepColor: '#120824',
    accentColor: '#E879F9',
    treeLeaf: '#6B21A8',
    treeTrunk: '#1E1033',
    rockColor: '#311B4F',
    rockHighlight: '#C084FC',
    silhouetteColor: 'rgba(64, 22, 98, 0.62)',
    ambientGlow: 'rgba(232, 121, 249, 0.17)',
    hudGradientFrom: '#221332',
    hudGradientTo: '#131320',
    hudAccent: '#E879F9',
    hudStoneTint: '#1D1528',
    hudDescription: 'Fractured obsidian bridges suspended across tearing violet singularities.',
  },
  {
    id: 'astral_plane',
    name: 'Astral Plane',
    minStage: 46,
    maxStage: 50,
    topColor: '#292452',
    midColor: '#1C173B',
    deepColor: '#100C26',
    accentColor: '#7C83FD',
    treeLeaf: '#4D47A3',
    treeTrunk: '#231D4F',
    rockColor: '#3A3570',
    rockHighlight: '#A5B4FC',
    silhouetteColor: 'rgba(46, 42, 108, 0.58)',
    ambientGlow: 'rgba(124, 131, 253, 0.2)',
    hudGradientFrom: '#191938',
    hudGradientTo: '#111524',
    hudAccent: '#818CF8',
    hudStoneTint: '#181A2E',
    hudDescription: 'Starlit celestial expanse ruled by hovering Astral Gods and cosmic entities.',
  },
  {
    id: 'fungal_marsh',
    name: 'Bioluminescent Fungal Marsh',
    minStage: 51,
    maxStage: 55,
    topColor: '#1F5E5B',
    midColor: '#174245',
    deepColor: '#10242B',
    accentColor: '#F472B6',
    treeLeaf: '#D946EF',
    treeTrunk: '#2E4C52',
    rockColor: '#36545B',
    rockHighlight: '#67E8F9',
    silhouetteColor: 'rgba(32, 76, 84, 0.58)',
    ambientGlow: 'rgba(217, 70, 239, 0.16)',
    hudGradientFrom: '#182A2E',
    hudGradientTo: '#131624',
    hudAccent: '#E879F9',
    hudStoneTint: '#162126',
    hudDescription: 'Luminous toadstool canopies dripping electric spores over sunken marsh paths.',
  },
  {
    id: 'crystal_caverns',
    name: 'Shattered Crystal Caverns',
    minStage: 56,
    maxStage: 60,
    topColor: '#4338CA',
    midColor: '#2E267D',
    deepColor: '#191542',
    accentColor: '#67E8F9',
    treeLeaf: '#A855F7',
    treeTrunk: '#312E81',
    rockColor: '#4C1D95',
    rockHighlight: '#C4B5FD',
    silhouetteColor: 'rgba(76, 29, 149, 0.56)',
    ambientGlow: 'rgba(103, 232, 249, 0.18)',
    hudGradientFrom: '#1D1838',
    hudGradientTo: '#121728',
    hudAccent: '#67E8F9',
    hudStoneTint: '#18172D',
    hudDescription: 'Faceted amethyst geodes and refracting diamond spires humming with resonance.',
  },
  {
    id: 'stormspire_sky',
    name: 'Stormspire Cloudreach',
    minStage: 61,
    maxStage: 65,
    topColor: '#CBD5E1',
    midColor: '#94A3B8',
    deepColor: '#475569',
    accentColor: '#38BDF8',
    treeLeaf: '#E2E8F0',
    treeTrunk: '#64748B',
    rockColor: '#94A3B8',
    rockHighlight: '#F8FAFC',
    silhouetteColor: 'rgba(71, 85, 105, 0.55)',
    ambientGlow: 'rgba(56, 189, 248, 0.18)',
    hudGradientFrom: '#1B2534',
    hudGradientTo: '#121823',
    hudAccent: '#38BDF8',
    hudStoneTint: '#17202C',
    hudDescription: 'Alabaster cloud-bridges suspended high above rolling thunderheads and lightning arcs.',
  },
  {
    id: 'plague_bog',
    name: 'Blighted Plague Bog',
    minStage: 66,
    maxStage: 70,
    topColor: '#4D7C0F',
    midColor: '#365314',
    deepColor: '#1A2E05',
    accentColor: '#A3E635',
    treeLeaf: '#3F6212',
    treeTrunk: '#292524',
    rockColor: '#44403C',
    rockHighlight: '#BEF264',
    silhouetteColor: 'rgba(54, 83, 20, 0.6)',
    ambientGlow: 'rgba(163, 230, 53, 0.16)',
    hudGradientFrom: '#1D2614',
    hudGradientTo: '#14171A',
    hudAccent: '#A3E635',
    hudStoneTint: '#192016',
    hudDescription: 'Caustic peat fens and gnarled willow ribs patrolled by alchemists and rot wyrms.',
  },
  {
    id: 'gilded_temple',
    name: 'Gilded Sun Temple',
    minStage: 71,
    maxStage: 75,
    topColor: '#EAB308',
    midColor: '#A16207',
    deepColor: '#5C3A14',
    accentColor: '#FEF08A',
    treeLeaf: '#F59E0B',
    treeTrunk: '#78350F',
    rockColor: '#D6C7A9',
    rockHighlight: '#FFFBEB',
    silhouetteColor: 'rgba(161, 98, 7, 0.52)',
    ambientGlow: 'rgba(254, 240, 138, 0.18)',
    hudGradientFrom: '#2B2313',
    hudGradientTo: '#17171E',
    hudAccent: '#FACC15',
    hudStoneTint: '#231E15',
    hudDescription: 'Burnished marble colonnades and radiant sun-disks guarding mythic solar blades.',
  },
  {
    id: 'bloodmoon_keep',
    name: 'Crimson Bloodmoon Keep',
    minStage: 76,
    maxStage: 80,
    topColor: '#7F1D1D',
    midColor: '#450A0A',
    deepColor: '#1C090D',
    accentColor: '#FB7185',
    treeLeaf: '#9F1239',
    treeTrunk: '#27272A',
    rockColor: '#3F3F46',
    rockHighlight: '#FDA4AF',
    silhouetteColor: 'rgba(127, 29, 29, 0.6)',
    ambientGlow: 'rgba(244, 63, 94, 0.18)',
    hudGradientFrom: '#2A141A',
    hudGradientTo: '#15131B',
    hudAccent: '#FB7185',
    hudStoneTint: '#21151B',
    hudDescription: 'Gothic battlements steeped in scarlet moonwash and haunted by vampiric lords.',
  },
  {
    id: 'jade_highlands',
    name: 'Emerald Bamboo Highlands',
    minStage: 81,
    maxStage: 85,
    topColor: '#10B981',
    midColor: '#047857',
    deepColor: '#064E3B',
    accentColor: '#F9A8D4',
    treeLeaf: '#34D399',
    treeTrunk: '#065F46',
    rockColor: '#52796F',
    rockHighlight: '#A7F3D0',
    silhouetteColor: 'rgba(6, 95, 70, 0.54)',
    ambientGlow: 'rgba(52, 211, 153, 0.16)',
    hudGradientFrom: '#122923',
    hudGradientTo: '#131A20',
    hudAccent: '#34D399',
    hudStoneTint: '#142320',
    hudDescription: 'Mist-shrouded mountain pagodas and towering jade bamboo groves swept by petals.',
  },
  {
    id: 'chrono_foundry',
    name: 'Shattered Chrono Foundry',
    minStage: 86,
    maxStage: 90,
    topColor: '#B45309',
    midColor: '#4338CA',
    deepColor: '#1E1B4B',
    accentColor: '#FDE047',
    treeLeaf: '#F59E0B',
    treeTrunk: '#312E81',
    rockColor: '#475569',
    rockHighlight: '#FDE68A',
    silhouetteColor: 'rgba(67, 56, 202, 0.56)',
    ambientGlow: 'rgba(253, 224, 71, 0.18)',
    hudGradientFrom: '#231D2D',
    hudGradientTo: '#141724',
    hudAccent: '#FBBF24',
    hudStoneTint: '#1C1A28',
    hudDescription: 'Suspended hourglass obelisks and fractured pendulums bending time around combat.',
  },
  {
    id: 'starforge_core',
    name: 'Primordial Starforge',
    minStage: 91,
    maxStage: 95,
    topColor: '#F97316',
    midColor: '#9A3412',
    deepColor: '#29100C',
    accentColor: '#FEF9C3',
    treeLeaf: '#FB923C',
    treeTrunk: '#431407',
    rockColor: '#57534E',
    rockHighlight: '#FDBA74',
    silhouetteColor: 'rgba(154, 52, 18, 0.6)',
    ambientGlow: 'rgba(251, 146, 60, 0.22)',
    hudGradientFrom: '#2E1A14',
    hudGradientTo: '#17141C',
    hudAccent: '#FB923C',
    hudStoneTint: '#251817',
    hudDescription: 'White-hot stellar anvils where cosmic plasma is hammered into eternal weaponry.',
  },
  {
    id: 'eclipse_throne',
    name: 'Eternal Eclipse Throne',
    minStage: 96,
    maxStage: null,
    topColor: '#312E81',
    midColor: '#1E1B4B',
    deepColor: '#090714',
    accentColor: '#FDE047',
    treeLeaf: '#C084FC',
    treeTrunk: '#1E1033',
    rockColor: '#27272A',
    rockHighlight: '#FDE047',
    silhouetteColor: 'rgba(30, 27, 75, 0.68)',
    ambientGlow: 'rgba(253, 224, 71, 0.22)',
    hudGradientFrom: '#1E1730',
    hudGradientTo: '#0F101B',
    hudAccent: '#FDE047',
    hudStoneTint: '#191627',
    hudDescription: 'Obsidian crown-pillars ringing a blazing solar eclipse at the apex of all realms.',
  },
];

export function getBiomeForStage(stage: number): BiomeDef {
  // Rotates every 5 stages across all 20 biomes (Stages 1..100, then cycles cleanly at 101+)
  const index = Math.floor(Math.max(0, stage - 1) / 5) % BIOMES.length;
  return BIOMES[index];
}

// ============================================================================
// 10 ARMOR PLATES (CUMULATIVE 5-STAGE WEIGHTED POOL + +0..+50 OVERLAP MATH)
// Power(T, L) = Base * g^(35*T + L)  ==>  Tier T at +50 == Tier T+1 at +15
// ============================================================================

export const MAX_FORGE_LEVEL = 50;
export const FORGE_TIER_EQUIV = 35; // 1 tier == 35 stacks; +50 overlaps 1.43 tiers ahead (+15 of T+1)
export const ARMOR_FORGE_STEP = 1.015; // 1.015^35 = 1.684x per tier; +50 = 2.105x
export const ARMOR_DEF_FORGE_STEP = 1.016; // 1.016^35 = 1.743x per tier
export const SWORD_FORGE_STEP = 1.01; // 1.01^35 = 1.417x per tier; +50 = 1.645x

export interface ArmorTier {
  tier: number;
  name: string;
  primary: string;
  secondary: string;
  highlight: string;
  visor: string;
  cape: string;
  minDropStage: number;
  maxDropStage: number | null; // null = permanently stays in cumulative drop pool
  lore: string;
}

export function getArmorHpMultiplier(tier: number, forgeLevel: number): number {
  return Math.pow(ARMOR_FORGE_STEP, FORGE_TIER_EQUIV * tier + forgeLevel);
}

export function getArmorDefense(tier: number, forgeLevel: number): number {
  return Math.round(3 * Math.pow(ARMOR_DEF_FORGE_STEP, FORGE_TIER_EQUIV * tier + forgeLevel));
}

export const ARMOR_TIERS: ArmorTier[] = [
  {
    tier: 0,
    name: 'Bronze Plate',
    primary: '#CD7F32',
    secondary: '#8C4A19',
    highlight: '#F0AE68',
    visor: '#2D190C',
    cape: '#992B2B',
    minDropStage: 1,
    maxDropStage: null,
    lore: 'Warm hammered copper-bronze forged for early woodland skirmishes.',
  },
  {
    tier: 1,
    name: 'Iron Guard',
    primary: '#8A959E',
    secondary: '#525A61',
    highlight: '#C4CDD4',
    visor: '#1E2328',
    cape: '#355070',
    minDropStage: 5,
    maxDropStage: null,
    lore: 'Matte steel-gray mail tempered against boar tusks and forest ambushes.',
  },
  {
    tier: 2,
    name: 'Steel Vanguard',
    primary: '#D0E1F9',
    secondary: '#7B96B8',
    highlight: '#FFFFFF',
    visor: '#1B2A41',
    cape: '#1D4ED8',
    minDropStage: 10,
    maxDropStage: null,
    lore: 'Bright polished silver-blue plate built for desert sieges.',
  },
  {
    tier: 3,
    name: 'Mithril Aegis',
    primary: '#4DF0FF',
    secondary: '#1D8A99',
    highlight: '#CFFAFE',
    visor: '#083344',
    cape: '#0E7490',
    minDropStage: 15,
    maxDropStage: null,
    lore: 'Shimmering cyan-silver alloy light as silk yet unyielding under undead hexes.',
  },
  {
    tier: 4,
    name: 'Adamantium Sovereign',
    primary: '#2B1B2E',
    secondary: '#FF2A55',
    highlight: '#FF7A95',
    visor: '#FF2A55',
    cape: '#881337',
    minDropStage: 20,
    maxDropStage: null,
    lore: 'Obsidian-crimson warplate pulsing with living embers across frozen peaks.',
  },
  {
    tier: 5,
    name: 'Obsidian Bulwark',
    primary: '#1E1B2E',
    secondary: '#7C3AED',
    highlight: '#C4B5FD',
    visor: '#A855F7',
    cape: '#4C1D95',
    minDropStage: 25,
    maxDropStage: null,
    lore: 'Volcanic glass plate veined with luminous abyssal amethyst.',
  },
  {
    tier: 6,
    name: 'Dragonscale Plate',
    primary: '#B91C1C',
    secondary: '#F59E0B',
    highlight: '#FEF08A',
    visor: '#FDE047',
    cape: '#7F1D1D',
    minDropStage: 30,
    maxDropStage: null,
    lore: 'Overlapping ember-forged drake scales impervious to magma breath.',
  },
  {
    tier: 7,
    name: 'Clockwork Aegis',
    primary: '#D4A359',
    secondary: '#52525B',
    highlight: '#FEF3C7',
    visor: '#38BDF8',
    cape: '#78350F',
    minDropStage: 35,
    maxDropStage: null,
    lore: 'Precision brass-and-steel exoskeleton driven by enchanted mainsprings.',
  },
  {
    tier: 8,
    name: 'Void Plate',
    primary: '#170B2B',
    secondary: '#E879F9',
    highlight: '#F5D0FE',
    visor: '#F0ABFC',
    cape: '#581C87',
    minDropStage: 40,
    maxDropStage: null,
    lore: 'Rift-forged armor bending starlight around its dark event-horizon pauldrons.',
  },
  {
    tier: 9,
    name: 'Astral Seraph Plate',
    primary: '#E0E7FF',
    secondary: '#6366F1',
    highlight: '#FFFFFF',
    visor: '#38BDF8',
    cape: '#F59E0B',
    minDropStage: 45,
    maxDropStage: null,
    lore: 'Radiant celestial regalia spun from nebulae for eternal Astral ascension.',
  },
];

// ============================================================================
// 30 SWORDS (CUMULATIVE RARITY BRACKETS UP TO STAGE 95 + +0..+50 OVERLAP)
// ============================================================================

export type SwordAuraType =
  | 'none'
  | 'glint'
  | 'rune'
  | 'fire'
  | 'frost'
  | 'lightning'
  | 'venom'
  | 'demonic'
  | 'holy'
  | 'void'
  | 'astral_god'
  | 'eternity';

export interface SwordTier {
  tier: number;
  name: string;
  bladeColor: string;
  edgeColor: string;
  guardColor: string;
  hiltColor: string;
  critBonus: number;
  aura: SwordAuraType;
  auraColor: string;
  auraSecondary: string;
  shape:
    | 'short'
    | 'broad'
    | 'curved'
    | 'greatsword'
    | 'runic'
    | 'cleaver'
    | 'seraphic'
    | 'katana'
    | 'halberd'
    | 'godslayer'
    | 'eclipse'
    | 'eternity';
  minDropStage: number;
  maxDropStage: number | null;
  description: string;
}

export function getSwordDamageMultiplier(tier: number, forgeLevel: number): number {
  return Math.pow(SWORD_FORGE_STEP, FORGE_TIER_EQUIV * tier + forgeLevel);
}

export const SWORD_TIERS: SwordTier[] = [
  // Stage 1+ Bracket (Tiers 0-1)
  {
    tier: 0,
    name: 'Iron Shortsword',
    bladeColor: '#9AA5B1',
    edgeColor: '#DCE2E8',
    guardColor: '#6E5338',
    hiltColor: '#4A3525',
    critBonus: 0,
    aura: 'none',
    auraColor: '#FFFFFF',
    auraSecondary: '#CBD5E1',
    shape: 'short',
    minDropStage: 1,
    maxDropStage: null,
    description: 'Reliable footman blade with a leather-wrapped grip.',
  },
  {
    tier: 1,
    name: 'Reinforced Cutlass',
    bladeColor: '#B2BEC9',
    edgeColor: '#EEF2F6',
    guardColor: '#B4823E',
    hiltColor: '#5B3A29',
    critBonus: 0.01,
    aura: 'none',
    auraColor: '#FFFFFF',
    auraSecondary: '#CBD5E1',
    shape: 'curved',
    minDropStage: 1,
    maxDropStage: null,
    description: 'Weighted curved edge built for fast woodland slashes.',
  },
  // Stage 5+ Bracket (Tiers 2-3)
  {
    tier: 2,
    name: 'Steel Broadsword',
    bladeColor: '#CBD5E1',
    edgeColor: '#F8FAFC',
    guardColor: '#94A3B8',
    hiltColor: '#334155',
    critBonus: 0.02,
    aura: 'glint',
    auraColor: '#E2E8F0',
    auraSecondary: '#94A3B8',
    shape: 'broad',
    minDropStage: 5,
    maxDropStage: null,
    description: 'Balanced knightly steel with a gleaming fuller.',
  },
  {
    tier: 3,
    name: "Knight's Claymore",
    bladeColor: '#DCE7F3',
    edgeColor: '#FFFFFF',
    guardColor: '#D4AF37',
    hiltColor: '#1E293B',
    critBonus: 0.02,
    aura: 'glint',
    auraColor: '#F8FAFC',
    auraSecondary: '#D4AF37',
    shape: 'greatsword',
    minDropStage: 5,
    maxDropStage: null,
    description: 'Long two-handed reach that cleaves armored beasts.',
  },
  // Stage 10+ Bracket (Tiers 4-6)
  {
    tier: 4,
    name: 'Silverthorn Blade',
    bladeColor: '#E2EEFF',
    edgeColor: '#FFFFFF',
    guardColor: '#60A5FA',
    hiltColor: '#1E3A5F',
    critBonus: 0.03,
    aura: 'glint',
    auraColor: '#BFDBFE',
    auraSecondary: '#60A5FA',
    shape: 'curved',
    minDropStage: 10,
    maxDropStage: null,
    description: 'Blessed silver alloy that sears desert raiders and undead.',
  },
  {
    tier: 5,
    name: 'Runeblade',
    bladeColor: '#67E8F9',
    edgeColor: '#ECFEFF',
    guardColor: '#3B82F6',
    hiltColor: '#1E1B4B',
    critBonus: 0.04,
    aura: 'rune',
    auraColor: '#38BDF8',
    auraSecondary: '#818CF8',
    shape: 'runic',
    minDropStage: 10,
    maxDropStage: null,
    description: 'Etched with glowing azure glyphs humming with arcane mana.',
  },
  {
    tier: 6,
    name: 'Venomfang Sabre',
    bladeColor: '#4ADE80',
    edgeColor: '#DCFCE7',
    guardColor: '#15803D',
    hiltColor: '#14532D',
    critBonus: 0.05,
    aura: 'venom',
    auraColor: '#22C55E',
    auraSecondary: '#A3E635',
    shape: 'curved',
    minDropStage: 10,
    maxDropStage: null,
    description: 'Serrated emerald steel trailing caustic mist.',
  },
  // Stage 15+ Bracket (Tiers 7-8)
  {
    tier: 7,
    name: 'Flamebrand',
    bladeColor: '#FB923C',
    edgeColor: '#FEF08A',
    guardColor: '#DC2626',
    hiltColor: '#450A0A',
    critBonus: 0.05,
    aura: 'fire',
    auraColor: '#F97316',
    auraSecondary: '#FDE047',
    shape: 'broad',
    minDropStage: 15,
    maxDropStage: null,
    description: 'Living cinder blade shedding rising fire embers with every step.',
  },
  {
    tier: 8,
    name: 'Frostbite',
    bladeColor: '#38BDF8',
    edgeColor: '#F0F9FF',
    guardColor: '#0284C7',
    hiltColor: '#0C4A6E',
    critBonus: 0.06,
    aura: 'frost',
    auraColor: '#7DD3FC',
    auraSecondary: '#E0F2FE',
    shape: 'runic',
    minDropStage: 15,
    maxDropStage: null,
    description: 'Permafrost crystal greatsword trailing crystalline ice shards.',
  },
  // Stage 20+ Bracket (Tiers 9-11)
  {
    tier: 9,
    name: 'Stormcaller',
    bladeColor: '#FACC15',
    edgeColor: '#FEF9C3',
    guardColor: '#3B82F6',
    hiltColor: '#1E293B',
    critBonus: 0.07,
    aura: 'lightning',
    auraColor: '#FDE047',
    auraSecondary: '#60A5FA',
    shape: 'greatsword',
    minDropStage: 20,
    maxDropStage: null,
    description: 'Crackling arc-lightning coils along a thunder-forged spine.',
  },
  {
    tier: 10,
    name: 'Bloodreaver',
    bladeColor: '#EF4444',
    edgeColor: '#FCA5A5',
    guardColor: '#7F1D1D',
    hiltColor: '#290909',
    critBonus: 0.08,
    aura: 'demonic',
    auraColor: '#DC2626',
    auraSecondary: '#FB7185',
    shape: 'cleaver',
    minDropStage: 20,
    maxDropStage: null,
    description: 'Crimson warblade that drinks vitality from slain foes.',
  },
  {
    tier: 11,
    name: 'Obsidian Twinfang',
    bladeColor: '#4C1D95',
    edgeColor: '#C4B5FD',
    guardColor: '#7C3AED',
    hiltColor: '#1E1033',
    critBonus: 0.09,
    aura: 'demonic',
    auraColor: '#8B5CF6',
    auraSecondary: '#F43F5E',
    shape: 'runic',
    minDropStage: 20,
    maxDropStage: null,
    description: 'Volcanic glass split into twin resonant shadow edges.',
  },
  // Stage 25+ Bracket (Tiers 12-13)
  {
    tier: 12,
    name: 'Demon Cleaver',
    bladeColor: '#991B1B',
    edgeColor: '#FF4D6D',
    guardColor: '#2B1B2E',
    hiltColor: '#1A0B14',
    critBonus: 0.1,
    aura: 'demonic',
    auraColor: '#FF2A55',
    auraSecondary: '#581C87',
    shape: 'cleaver',
    minDropStage: 25,
    maxDropStage: null,
    description: 'Abyssal slab of hellfire iron wreathed in dark demonic wisps.',
  },
  {
    tier: 13,
    name: 'Solaris Judgement',
    bladeColor: '#F59E0B',
    edgeColor: '#FFFBEB',
    guardColor: '#FBBF24',
    hiltColor: '#78350F',
    critBonus: 0.11,
    aura: 'fire',
    auraColor: '#F59E0B',
    auraSecondary: '#FEF08A',
    shape: 'greatsword',
    minDropStage: 25,
    maxDropStage: null,
    description: 'Blazing corona steel forged inside a dying star.',
  },
  // Stage 30+ Bracket (Tiers 14-16)
  {
    tier: 14,
    name: 'Seraphic Sunblade',
    bladeColor: '#FDE68A',
    edgeColor: '#FFFFFF',
    guardColor: '#F59E0B',
    hiltColor: '#92400E',
    critBonus: 0.12,
    aura: 'holy',
    auraColor: '#FCD34D',
    auraSecondary: '#FFFFFF',
    shape: 'seraphic',
    minDropStage: 30,
    maxDropStage: null,
    description: 'Winged golden relic ringed by spinning holy halo particles.',
  },
  {
    tier: 15,
    name: 'Voidbreaker',
    bladeColor: '#6366F1',
    edgeColor: '#E0E7FF',
    guardColor: '#312E81',
    hiltColor: '#0F0A28',
    critBonus: 0.13,
    aura: 'lightning',
    auraColor: '#818CF8',
    auraSecondary: '#38BDF8',
    shape: 'runic',
    minDropStage: 30,
    maxDropStage: null,
    description: 'Rift-forged saber discharging violet astral lightning.',
  },
  {
    tier: 16,
    name: 'Celestial Excalibur',
    bladeColor: '#7DD3FC',
    edgeColor: '#FFFFFF',
    guardColor: '#FBBF24',
    hiltColor: '#1E3A8A',
    critBonus: 0.14,
    aura: 'holy',
    auraColor: '#FDE047',
    auraSecondary: '#38BDF8',
    shape: 'seraphic',
    minDropStage: 30,
    maxDropStage: null,
    description: 'Radiant sovereign blade harmonized with starlight and thunder.',
  },
  // Stage 35+ Bracket (Tiers 17-18)
  {
    tier: 17,
    name: 'Godslayer',
    bladeColor: '#FF2A55',
    edgeColor: '#FFFFFF',
    guardColor: '#F59E0B',
    hiltColor: '#190B24',
    critBonus: 0.15,
    aura: 'astral_god',
    auraColor: '#FF2A55',
    auraSecondary: '#38BDF8',
    shape: 'godslayer',
    minDropStage: 35,
    maxDropStage: null,
    description: 'Mythic blade combining cosmic fire, golden halo, and crackling lightning.',
  },
  {
    tier: 18,
    name: 'Eclipse Katana',
    bladeColor: '#1E1B4B',
    edgeColor: '#FDE047',
    guardColor: '#F59E0B',
    hiltColor: '#0F172A',
    critBonus: 0.17,
    aura: 'void',
    auraColor: '#F59E0B',
    auraSecondary: '#6366F1',
    shape: 'katana',
    minDropStage: 35,
    maxDropStage: null,
    description: 'Razor-thin solar eclipse edge that slices through mana barriers.',
  },
  // Stage 40+ Bracket (Tiers 19-21)
  {
    tier: 19,
    name: 'Dragonbone Greatsword',
    bladeColor: '#F5EFE6',
    edgeColor: '#FF7043',
    guardColor: '#991B1B',
    hiltColor: '#450A0A',
    critBonus: 0.18,
    aura: 'fire',
    auraColor: '#FF5722',
    auraSecondary: '#FEF08A',
    shape: 'greatsword',
    minDropStage: 40,
    maxDropStage: null,
    description: 'Carved from an elder wyrm fang glowing with eternal magma marrow.',
  },
  {
    tier: 20,
    name: 'Chrono Halberd-Blade',
    bladeColor: '#FBBF24',
    edgeColor: '#FFFFFF',
    guardColor: '#475569',
    hiltColor: '#1E293B',
    critBonus: 0.19,
    aura: 'lightning',
    auraColor: '#FBBF24',
    auraSecondary: '#38BDF8',
    shape: 'halberd',
    minDropStage: 40,
    maxDropStage: null,
    description: 'Clockwork-geared poleblade accelerating every mana wave cast.',
  },
  {
    tier: 21,
    name: 'Tidebreaker Trident-Edge',
    bladeColor: '#2DD4BF',
    edgeColor: '#CCFBF1',
    guardColor: '#0F766E',
    hiltColor: '#134E4A',
    critBonus: 0.2,
    aura: 'frost',
    auraColor: '#2DD4BF',
    auraSecondary: '#38BDF8',
    shape: 'halberd',
    minDropStage: 40,
    maxDropStage: null,
    description: 'Abyssal coral-steel blade pulsing with crushing ocean pressure.',
  },
  // Stage 45+ Bracket (Tiers 22-23)
  {
    tier: 22,
    name: 'Abyssal Worldsplitter',
    bladeColor: '#3B0764',
    edgeColor: '#F0ABFC',
    guardColor: '#A855F7',
    hiltColor: '#090412',
    critBonus: 0.21,
    aura: 'void',
    auraColor: '#E879F9',
    auraSecondary: '#7C3AED',
    shape: 'cleaver',
    minDropStage: 45,
    maxDropStage: null,
    description: 'Colossal dark-matter cleaver tearing gravitational wakes through the air.',
  },
  {
    tier: 23,
    name: 'Starforged Claymore',
    bladeColor: '#818CF8',
    edgeColor: '#FFFFFF',
    guardColor: '#FDE047',
    hiltColor: '#1E1B4B',
    critBonus: 0.22,
    aura: 'holy',
    auraColor: '#818CF8',
    auraSecondary: '#FEF08A',
    shape: 'greatsword',
    minDropStage: 45,
    maxDropStage: null,
    description: 'Hammered from collapsed neutron ore shimmering with white starfire.',
  },
  // Stage 50+ Bracket (Tiers 24-26)
  {
    tier: 24,
    name: 'Phoenix Dawnblade',
    bladeColor: '#FB7185',
    edgeColor: '#FFFBEB',
    guardColor: '#F59E0B',
    hiltColor: '#881337',
    critBonus: 0.23,
    aura: 'fire',
    auraColor: '#FB7185',
    auraSecondary: '#FDE047',
    shape: 'seraphic',
    minDropStage: 50,
    maxDropStage: null,
    description: 'Feathered solar greatsword trailing incandescent rebirth flames.',
  },
  {
    tier: 25,
    name: 'Rift Reaver Katana',
    bladeColor: '#C084FC',
    edgeColor: '#FFFFFF',
    guardColor: '#38BDF8',
    hiltColor: '#1E1033',
    critBonus: 0.24,
    aura: 'void',
    auraColor: '#C084FC',
    auraSecondary: '#38BDF8',
    shape: 'katana',
    minDropStage: 50,
    maxDropStage: null,
    description: 'Dimensional odachi that bisects cosmic deities across realities.',
  },
  {
    tier: 26,
    name: 'Nebula Arbiter',
    bladeColor: '#38BDF8',
    edgeColor: '#F5D0FE',
    guardColor: '#E879F9',
    hiltColor: '#0F172A',
    critBonus: 0.26,
    aura: 'astral_god',
    auraColor: '#38BDF8',
    auraSecondary: '#E879F9',
    shape: 'seraphic',
    minDropStage: 50,
    maxDropStage: null,
    description: 'Twin-star astral sovereign blade radiating swirling galactic stardust.',
  },
  // Stage 55+ Bracket (Tier 27)
  {
    tier: 27,
    name: 'Singularity Sovereign',
    bladeColor: '#FFFFFF',
    edgeColor: '#FDE047',
    guardColor: '#FF2A55',
    hiltColor: '#0B0E14',
    critBonus: 0.3,
    aura: 'astral_god',
    auraColor: '#FDE047',
    auraSecondary: '#FF2A55',
    shape: 'godslayer',
    minDropStage: 55,
    maxDropStage: null,
    description: 'Cosmic relic containing a miniature white-hole star inside its crimson hilt.',
  },
  // Stage 75+ Deep Realm Pinnacle (Tier 28 — Sword #29)
  {
    tier: 28,
    name: 'Aeon Eclipse Greatsword',
    bladeColor: '#1E1B4B',
    edgeColor: '#FDE047',
    guardColor: '#EAB308',
    hiltColor: '#090714',
    critBonus: 0.34,
    aura: 'astral_god',
    auraColor: '#FACC15',
    auraSecondary: '#C084FC',
    shape: 'eclipse',
    minDropStage: 75,
    maxDropStage: null,
    description: 'Forged at the convergence of Sun Temple and Bloodmoon Keep, cleaving time with corona light.',
  },
  // Stage 95+ Final Mythic Pinnacle (Tier 29 — Sword #30)
  {
    tier: 29,
    name: 'Aeternum, Blade of Eternity',
    bladeColor: '#F0F9FF',
    edgeColor: '#FFFFFF',
    guardColor: '#FDE047',
    hiltColor: '#1E1B4B',
    critBonus: 0.4,
    aura: 'eternity',
    auraColor: '#38BDF8',
    auraSecondary: '#FDE047',
    shape: 'eternity',
    minDropStage: 95,
    maxDropStage: null,
    description: 'The 30th and final relic hammered in the Primordial Starforge to dethrone the Eternal Eclipse Monarch.',
  },
];

// ============================================================================
// CUMULATIVE WEIGHTED GEAR DROP POOL MATH (LOWER-TIER BIASED)
// Every 5 stages unlocks the next rarity while keeping all previous tiers!
// ============================================================================

export function getGearDropProbabilities(
  kind: 'armor' | 'sword',
  stage: number,
  luckBonus: number
): Map<number, number> {
  const list = kind === 'armor' ? ARMOR_TIERS : SWORD_TIERS;
  const eligible = list.filter((item) => stage >= item.minDropStage);
  const pool = eligible.length > 0 ? eligible : [list[0]];

  // Exponential decay toward lower tiers so newly unlocked high rarities stay coveted;
  // Luck gently softens the decay so high-tier odds climb meaningfully without trivializing the grind.
  const decay =
    kind === 'armor'
      ? Math.min(0.86, 0.76 + Math.min(0.1, Math.max(0, luckBonus) * 0.015))
      : Math.min(0.945, 0.89 + Math.min(0.055, Math.max(0, luckBonus) * 0.008));

  const weights = pool.map((item) => Math.pow(decay, item.tier));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  const probs = new Map<number, number>();
  for (let i = 0; i < pool.length; i++) {
    probs.set(pool[i].tier, totalWeight > 0 ? weights[i] / totalWeight : 1 / pool.length);
  }
  return probs;
}

export function rollWeightedGearDrop(
  kind: 'armor' | 'sword',
  stage: number,
  luckBonus: number
): ArmorTier | SwordTier {
  const list = kind === 'armor' ? ARMOR_TIERS : SWORD_TIERS;
  const probs = getGearDropProbabilities(kind, stage, luckBonus);
  let r = Math.random();
  let lastTier = 0;
  for (const [tier, p] of probs.entries()) {
    lastTier = tier;
    r -= p;
    if (r <= 0) return list[tier];
  }
  return list[lastTier];
}

// ============================================================================
// UNCAPPED MULTI-TIER OVER-CRIT VISUAL COLOR LADDER & LABELS
// Tier 0: Normal | Tier 1: Gold | Tier 2: Orange | Tier 3: Crimson
// Tier 4: Electric Magenta | Tier 5: Astral Cyan | Tier 6+: Prismatic Shimmer
// ============================================================================

export interface CritTierVisual {
  tier: number;
  name: string;
  color: string;
  fontSize: number;
  prismatic?: boolean;
}

export function getCritTierVisual(critTier: number, time = 0): CritTierVisual {
  if (critTier <= 0) {
    return { tier: 0, name: 'Normal', color: '#F8FAFC', fontSize: 10 };
  }
  if (critTier === 1) {
    return { tier: 1, name: 'Crit', color: '#FDE047', fontSize: 11 };
  }
  if (critTier === 2) {
    return { tier: 2, name: 'Double Crit', color: '#FB923C', fontSize: 11 };
  }
  if (critTier === 3) {
    return { tier: 3, name: 'Triple Crit', color: '#F43F5E', fontSize: 12 };
  }
  if (critTier === 4) {
    return { tier: 4, name: 'Quad Crit', color: '#E879F9', fontSize: 12 };
  }
  if (critTier === 5) {
    return { tier: 5, name: 'Penta Crit', color: '#22D3EE', fontSize: 13 };
  }
  const hue = Math.floor((time * 240 + critTier * 55) % 360);
  return {
    tier: critTier,
    name: `${critTier}x Cosmic Crit`,
    color: `hsl(${hue}, 95%, 72%)`,
    fontSize: 13,
    prismatic: true,
  };
}

export function formatCritDamageLabel(
  dmgText: string,
  critTier: number,
  prefix?: string,
  suffix?: string
): string {
  const lead = prefix ? `${prefix} ` : '';
  const tail = suffix ?? '';
  if (critTier <= 0) return `${lead}${dmgText}${tail}`;
  if (critTier === 1) return `${lead}${dmgText}!${tail}`;
  if (critTier === 2) return `${lead}${dmgText}!!${tail}`;
  if (critTier === 3) return `${lead}${dmgText}!!!${tail}`;
  return `${lead}${dmgText} [${critTier}x!]${tail}`;
}

// ============================================================================
// 82 BIOME-SPECIFIC ENEMIES ACROSS ALL 20 BIOMES (4-5 UNIQUE FOES PER BIOME)
// ============================================================================

export type EnemyArchetypeId =
  // Biome 1: Emerald Grasslands (1-5)
  | 'rabbit'
  | 'meadow_slime'
  | 'boar'
  | 'timber_wolf'
  | 'bear'
  // Biome 2: Whispering Dark Forest (6-10)
  | 'giant_spider'
  | 'rogue_archer'
  | 'moss_treant'
  | 'dark_mage'
  // Biome 3: Sunscorched Desert Ruins (11-15)
  | 'scarab_swarm'
  | 'sand_scorpion'
  | 'cursed_mummy'
  | 'anubis_jackal'
  | 'rock_golem'
  // Biome 4: Undead Wastes (16-20)
  | 'zombie'
  | 'skeleton'
  | 'wailing_wraith'
  | 'lich'
  // Biome 5: Frozen Tundra Peaks (21-25)
  | 'frost_wolf'
  | 'ice_elemental'
  | 'snow_harpy'
  | 'frost_yeti'
  // Biome 6: Sunken Coral Abyss (26-30)
  | 'reef_crab'
  | 'abyssal_jelly'
  | 'trench_naga'
  | 'coral_leviathan'
  // Biome 7: Volcanic Caverns (31-35)
  | 'magma_imp'
  | 'obsidian_hound'
  | 'horned_demon'
  | 'ancient_dragon'
  // Biome 8: Clockwork Citadel (36-40)
  | 'brass_drone'
  | 'steam_automaton'
  | 'gear_knight'
  | 'clockwork_sentinel'
  // Biome 9: Void Rift Sanctum (41-45)
  | 'rift_shade'
  | 'void_eye'
  | 'fallen_angel'
  | 'void_stalker'
  // Biome 10: Astral Plane (46-50)
  | 'star_weaver'
  | 'astral_watcher'
  | 'cosmic_seraph'
  | 'astral_god'
  // Biome 11: Bioluminescent Fungal Marsh (51-55)
  | 'spore_crawler'
  | 'mycelium_stalker'
  | 'toadstool_brute'
  | 'blight_myconid'
  // Biome 12: Shattered Crystal Caverns (56-60)
  | 'prism_mite'
  | 'quartz_lancer'
  | 'amethyst_sentinel'
  | 'crystal_hydra'
  // Biome 13: Stormspire Cloudreach (61-65)
  | 'gale_hawk'
  | 'tempest_valkyrie'
  | 'thunder_djinn'
  | 'sky_leviathan'
  // Biome 14: Blighted Plague Bog (66-70)
  | 'mire_leech'
  | 'plague_alchemist'
  | 'bog_abomination'
  | 'rot_behemoth'
  // Biome 15: Gilded Sun Temple (71-75)
  | 'sun_acolyte'
  | 'solar_charioteer'
  | 'radiant_sphinx'
  | 'helios_colossus'
  // Biome 16: Crimson Bloodmoon Keep (76-80)
  | 'blood_bat'
  | 'vampire_duelist'
  | 'gargoyle_warden'
  | 'scarlet_count'
  // Biome 17: Emerald Bamboo Highlands (81-85)
  | 'jade_mantis'
  | 'ronin_phantom'
  | 'oni_warlord'
  | 'celestial_kirin'
  // Biome 18: Shattered Chrono Foundry (86-90)
  | 'chrono_wisp'
  | 'hourglass_warden'
  | 'paradox_knight'
  | 'aeon_archon'
  // Biome 19: Primordial Starforge (91-95)
  | 'plasma_sprite'
  | 'forge_valkyr'
  | 'nebula_golem'
  | 'supernova_titan'
  // Biome 20: Eternal Eclipse Throne (96-100+)
  | 'eclipse_herald'
  | 'umbral_seraph'
  | 'corona_executioner'
  | 'eternal_monarch';

export interface EnemyDef {
  id: EnemyArchetypeId;
  biomeId: string;
  name: string;
  minStage: number;
  maxStage: number | null;
  ranged: boolean;
  rangePx: number;
  projectileType?: 'arrow' | 'fireball' | 'soulbolt' | 'spear' | 'dragonfire' | 'celestial';
  hovering: boolean;
  hpFactor: number;
  atkFactor: number;
  xpFactor: number;
  attackInterval: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  size: 16 | 24;
}

export const ENEMY_ROSTER: EnemyDef[] = [
  // ---- BIOME 1: EMERALD GRASSLANDS (Stages 1-5) ----
  {
    id: 'rabbit',
    biomeId: 'grasslands',
    name: 'Wild Rabbit',
    minStage: 1,
    maxStage: 5,
    ranged: false,
    rangePx: 20,
    hovering: false,
    hpFactor: 0.7,
    atkFactor: 0.65,
    xpFactor: 0.85,
    attackInterval: 1.45,
    primaryColor: '#E5DDD3',
    secondaryColor: '#B8A898',
    accentColor: '#F472B6',
    size: 16,
  },
  {
    id: 'meadow_slime',
    biomeId: 'grasslands',
    name: 'Meadow Slime',
    minStage: 1,
    maxStage: 5,
    ranged: false,
    rangePx: 20,
    hovering: false,
    hpFactor: 0.9,
    atkFactor: 0.8,
    xpFactor: 0.95,
    attackInterval: 1.7,
    primaryColor: '#4ADE80',
    secondaryColor: '#15803D',
    accentColor: '#DCFCE7',
    size: 16,
  },
  {
    id: 'boar',
    biomeId: 'grasslands',
    name: 'Tusked Boar',
    minStage: 1,
    maxStage: 5,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 1.05,
    atkFactor: 1.0,
    xpFactor: 1.05,
    attackInterval: 1.65,
    primaryColor: '#7A5438',
    secondaryColor: '#4E3422',
    accentColor: '#F5EFE6',
    size: 16,
  },
  {
    id: 'timber_wolf',
    biomeId: 'grasslands',
    name: 'Timber Wolf',
    minStage: 1,
    maxStage: 5,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 1.15,
    atkFactor: 1.12,
    xpFactor: 1.15,
    attackInterval: 1.4,
    primaryColor: '#64748B',
    secondaryColor: '#334155',
    accentColor: '#FDE047',
    size: 16,
  },
  {
    id: 'bear',
    biomeId: 'grasslands',
    name: 'Forest Bear',
    minStage: 1,
    maxStage: 5,
    ranged: false,
    rangePx: 24,
    hovering: false,
    hpFactor: 1.45,
    atkFactor: 1.25,
    xpFactor: 1.4,
    attackInterval: 1.95,
    primaryColor: '#5C3A21',
    secondaryColor: '#3B2313',
    accentColor: '#D6B898',
    size: 24,
  },

  // ---- BIOME 2: WHISPERING DARK FOREST (Stages 6-10) ----
  {
    id: 'giant_spider',
    biomeId: 'dark_forest',
    name: 'Venom Weaver',
    minStage: 6,
    maxStage: 10,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 0.92,
    atkFactor: 1.08,
    xpFactor: 1.05,
    attackInterval: 1.4,
    primaryColor: '#27272A',
    secondaryColor: '#14532D',
    accentColor: '#4ADE80',
    size: 16,
  },
  {
    id: 'rogue_archer',
    biomeId: 'dark_forest',
    name: 'Rogue Archer',
    minStage: 6,
    maxStage: 10,
    ranged: true,
    rangePx: 145,
    projectileType: 'arrow',
    hovering: false,
    hpFactor: 0.9,
    atkFactor: 1.2,
    xpFactor: 1.2,
    attackInterval: 1.8,
    primaryColor: '#3F6212',
    secondaryColor: '#1A2E05',
    accentColor: '#F59E0B',
    size: 16,
  },
  {
    id: 'moss_treant',
    biomeId: 'dark_forest',
    name: 'Moss Treant',
    minStage: 6,
    maxStage: 10,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.55,
    atkFactor: 1.18,
    xpFactor: 1.35,
    attackInterval: 2.15,
    primaryColor: '#5C4033',
    secondaryColor: '#166534',
    accentColor: '#86EFAC',
    size: 24,
  },
  {
    id: 'dark_mage',
    biomeId: 'dark_forest',
    name: 'Dark Mage',
    minStage: 6,
    maxStage: 10,
    ranged: true,
    rangePx: 155,
    projectileType: 'fireball',
    hovering: false,
    hpFactor: 1.15,
    atkFactor: 1.38,
    xpFactor: 1.45,
    attackInterval: 1.9,
    primaryColor: '#4C1D95',
    secondaryColor: '#2E1065',
    accentColor: '#F97316',
    size: 24,
  },

  // ---- BIOME 3: SUNSCORCHED DESERT RUINS (Stages 11-15) ----
  {
    id: 'scarab_swarm',
    biomeId: 'sunscorched_desert',
    name: 'Gilded Scarab',
    minStage: 11,
    maxStage: 15,
    ranged: false,
    rangePx: 20,
    hovering: false,
    hpFactor: 0.88,
    atkFactor: 1.05,
    xpFactor: 1.0,
    attackInterval: 1.35,
    primaryColor: '#CA8A04',
    secondaryColor: '#713F12',
    accentColor: '#38BDF8',
    size: 16,
  },
  {
    id: 'sand_scorpion',
    biomeId: 'sunscorched_desert',
    name: 'Dune Scorpion',
    minStage: 11,
    maxStage: 15,
    ranged: false,
    rangePx: 24,
    hovering: false,
    hpFactor: 1.22,
    atkFactor: 1.28,
    xpFactor: 1.25,
    attackInterval: 1.55,
    primaryColor: '#B45309',
    secondaryColor: '#78350F',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'cursed_mummy',
    biomeId: 'sunscorched_desert',
    name: 'Cursed Mummy',
    minStage: 11,
    maxStage: 15,
    ranged: true,
    rangePx: 140,
    projectileType: 'soulbolt',
    hovering: false,
    hpFactor: 1.3,
    atkFactor: 1.22,
    xpFactor: 1.3,
    attackInterval: 1.95,
    primaryColor: '#E7D8B9',
    secondaryColor: '#A18A66',
    accentColor: '#22C55E',
    size: 16,
  },
  {
    id: 'anubis_jackal',
    biomeId: 'sunscorched_desert',
    name: 'Jackal Sentinel',
    minStage: 11,
    maxStage: 15,
    ranged: true,
    rangePx: 150,
    projectileType: 'spear',
    hovering: false,
    hpFactor: 1.35,
    atkFactor: 1.36,
    xpFactor: 1.4,
    attackInterval: 1.65,
    primaryColor: '#1F2937',
    secondaryColor: '#D97706',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'rock_golem',
    biomeId: 'sunscorched_desert',
    name: 'Sandstone Golem',
    minStage: 11,
    maxStage: 15,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.75,
    atkFactor: 1.35,
    xpFactor: 1.55,
    attackInterval: 2.2,
    primaryColor: '#B5813B',
    secondaryColor: '#5C4020',
    accentColor: '#38BDF8',
    size: 24,
  },

  // ---- BIOME 4: UNDEAD WASTES (Stages 16-20) ----
  {
    id: 'zombie',
    biomeId: 'undead_wastes',
    name: 'Risen Zombie',
    minStage: 16,
    maxStage: 20,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 1.15,
    atkFactor: 1.02,
    xpFactor: 1.08,
    attackInterval: 1.75,
    primaryColor: '#6B8E55',
    secondaryColor: '#435C36',
    accentColor: '#9CA3AF',
    size: 16,
  },
  {
    id: 'skeleton',
    biomeId: 'undead_wastes',
    name: 'Bone Raider',
    minStage: 16,
    maxStage: 20,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 1.0,
    atkFactor: 1.24,
    xpFactor: 1.15,
    attackInterval: 1.45,
    primaryColor: '#E5E7EB',
    secondaryColor: '#9CA3AF',
    accentColor: '#EF4444',
    size: 16,
  },
  {
    id: 'wailing_wraith',
    biomeId: 'undead_wastes',
    name: 'Wailing Wraith',
    minStage: 16,
    maxStage: 20,
    ranged: true,
    rangePx: 150,
    projectileType: 'soulbolt',
    hovering: true,
    hpFactor: 1.12,
    atkFactor: 1.32,
    xpFactor: 1.3,
    attackInterval: 1.7,
    primaryColor: '#6366F1',
    secondaryColor: '#312E81',
    accentColor: '#A5F3FC',
    size: 24,
  },
  {
    id: 'lich',
    biomeId: 'undead_wastes',
    name: 'Archlich',
    minStage: 16,
    maxStage: 20,
    ranged: true,
    rangePx: 160,
    projectileType: 'soulbolt',
    hovering: true,
    hpFactor: 1.5,
    atkFactor: 1.45,
    xpFactor: 1.55,
    attackInterval: 1.85,
    primaryColor: '#581C87',
    secondaryColor: '#1E1B4B',
    accentColor: '#34D399',
    size: 24,
  },

  // ---- BIOME 5: FROZEN TUNDRA PEAKS (Stages 21-25) ----
  {
    id: 'frost_wolf',
    biomeId: 'frozen_tundra',
    name: 'Tundra Wolf',
    minStage: 21,
    maxStage: 25,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 1.08,
    atkFactor: 1.2,
    xpFactor: 1.15,
    attackInterval: 1.38,
    primaryColor: '#E2E8F0',
    secondaryColor: '#64748B',
    accentColor: '#38BDF8',
    size: 16,
  },
  {
    id: 'ice_elemental',
    biomeId: 'frozen_tundra',
    name: 'Ice Elemental',
    minStage: 21,
    maxStage: 25,
    ranged: true,
    rangePx: 155,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.25,
    atkFactor: 1.35,
    xpFactor: 1.32,
    attackInterval: 1.75,
    primaryColor: '#38BDF8',
    secondaryColor: '#0284C7',
    accentColor: '#F0F9FF',
    size: 24,
  },
  {
    id: 'snow_harpy',
    biomeId: 'frozen_tundra',
    name: 'Frost Harpy',
    minStage: 21,
    maxStage: 25,
    ranged: true,
    rangePx: 155,
    projectileType: 'arrow',
    hovering: true,
    hpFactor: 1.18,
    atkFactor: 1.4,
    xpFactor: 1.38,
    attackInterval: 1.6,
    primaryColor: '#CBD5E1',
    secondaryColor: '#334155',
    accentColor: '#7DD3FC',
    size: 24,
  },
  {
    id: 'frost_yeti',
    biomeId: 'frozen_tundra',
    name: 'Glacier Yeti',
    minStage: 21,
    maxStage: 25,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.72,
    atkFactor: 1.45,
    xpFactor: 1.58,
    attackInterval: 1.9,
    primaryColor: '#E0F2FE',
    secondaryColor: '#64748B',
    accentColor: '#38BDF8',
    size: 24,
  },

  // ---- BIOME 6: SUNKEN CORAL ABYSS (Stages 26-30) ----
  {
    id: 'reef_crab',
    biomeId: 'coral_abyss',
    name: 'Armored Reef Crab',
    minStage: 26,
    maxStage: 30,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 1.35,
    atkFactor: 1.15,
    xpFactor: 1.2,
    attackInterval: 1.6,
    primaryColor: '#F43F5E',
    secondaryColor: '#9F1239',
    accentColor: '#FDE047',
    size: 16,
  },
  {
    id: 'abyssal_jelly',
    biomeId: 'coral_abyss',
    name: 'Abyssal Jelly',
    minStage: 26,
    maxStage: 30,
    ranged: true,
    rangePx: 155,
    projectileType: 'soulbolt',
    hovering: true,
    hpFactor: 1.12,
    atkFactor: 1.34,
    xpFactor: 1.28,
    attackInterval: 1.7,
    primaryColor: '#2DD4BF',
    secondaryColor: '#0F766E',
    accentColor: '#F472B6',
    size: 24,
  },
  {
    id: 'trench_naga',
    biomeId: 'coral_abyss',
    name: 'Trench Naga',
    minStage: 26,
    maxStage: 30,
    ranged: true,
    rangePx: 160,
    projectileType: 'spear',
    hovering: false,
    hpFactor: 1.38,
    atkFactor: 1.42,
    xpFactor: 1.42,
    attackInterval: 1.65,
    primaryColor: '#0D9488',
    secondaryColor: '#115E59',
    accentColor: '#5EEAD4',
    size: 24,
  },
  {
    id: 'coral_leviathan',
    biomeId: 'coral_abyss',
    name: 'Abyssal Siren',
    minStage: 26,
    maxStage: 30,
    ranged: true,
    rangePx: 165,
    projectileType: 'soulbolt',
    hovering: true,
    hpFactor: 1.65,
    atkFactor: 1.5,
    xpFactor: 1.62,
    attackInterval: 1.75,
    primaryColor: '#14B8A6',
    secondaryColor: '#115E59',
    accentColor: '#F472B6',
    size: 24,
  },

  // ---- BIOME 7: VOLCANIC CAVERNS (Stages 31-35) ----
  {
    id: 'magma_imp',
    biomeId: 'volcanic_caverns',
    name: 'Magma Imp',
    minStage: 31,
    maxStage: 35,
    ranged: true,
    rangePx: 150,
    projectileType: 'fireball',
    hovering: true,
    hpFactor: 1.05,
    atkFactor: 1.35,
    xpFactor: 1.25,
    attackInterval: 1.5,
    primaryColor: '#EA580C',
    secondaryColor: '#7C2D12',
    accentColor: '#FEF08A',
    size: 16,
  },
  {
    id: 'obsidian_hound',
    biomeId: 'volcanic_caverns',
    name: 'Obsidian Hound',
    minStage: 31,
    maxStage: 35,
    ranged: false,
    rangePx: 24,
    hovering: false,
    hpFactor: 1.32,
    atkFactor: 1.42,
    xpFactor: 1.35,
    attackInterval: 1.38,
    primaryColor: '#27272A',
    secondaryColor: '#7F1D1D',
    accentColor: '#F97316',
    size: 16,
  },
  {
    id: 'horned_demon',
    biomeId: 'volcanic_caverns',
    name: 'Horned Demon',
    minStage: 31,
    maxStage: 35,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.55,
    atkFactor: 1.48,
    xpFactor: 1.5,
    attackInterval: 1.6,
    primaryColor: '#B91C1C',
    secondaryColor: '#450A0A',
    accentColor: '#FBBF24',
    size: 24,
  },
  {
    id: 'ancient_dragon',
    biomeId: 'volcanic_caverns',
    name: 'Ancient Dragon',
    minStage: 31,
    maxStage: 35,
    ranged: true,
    rangePx: 170,
    projectileType: 'dragonfire',
    hovering: true,
    hpFactor: 1.95,
    atkFactor: 1.65,
    xpFactor: 1.9,
    attackInterval: 2.0,
    primaryColor: '#991B1B',
    secondaryColor: '#450A0A',
    accentColor: '#F59E0B',
    size: 24,
  },

  // ---- BIOME 8: CLOCKWORK CITADEL (Stages 36-40) ----
  {
    id: 'brass_drone',
    biomeId: 'clockwork_citadel',
    name: 'Brass Drone',
    minStage: 36,
    maxStage: 40,
    ranged: true,
    rangePx: 155,
    projectileType: 'spear',
    hovering: true,
    hpFactor: 1.1,
    atkFactor: 1.35,
    xpFactor: 1.28,
    attackInterval: 1.45,
    primaryColor: '#D97706',
    secondaryColor: '#475569',
    accentColor: '#38BDF8',
    size: 16,
  },
  {
    id: 'steam_automaton',
    biomeId: 'clockwork_citadel',
    name: 'Steam Automaton',
    minStage: 36,
    maxStage: 40,
    ranged: false,
    rangePx: 24,
    hovering: false,
    hpFactor: 1.5,
    atkFactor: 1.38,
    xpFactor: 1.42,
    attackInterval: 1.8,
    primaryColor: '#92672E',
    secondaryColor: '#334155',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'gear_knight',
    biomeId: 'clockwork_citadel',
    name: 'Gear Knight',
    minStage: 36,
    maxStage: 40,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.62,
    atkFactor: 1.52,
    xpFactor: 1.55,
    attackInterval: 1.55,
    primaryColor: '#F59E0B',
    secondaryColor: '#1E293B',
    accentColor: '#7DD3FC',
    size: 24,
  },
  {
    id: 'clockwork_sentinel',
    biomeId: 'clockwork_citadel',
    name: 'Clockwork Titan',
    minStage: 36,
    maxStage: 40,
    ranged: true,
    rangePx: 165,
    projectileType: 'spear',
    hovering: false,
    hpFactor: 1.88,
    atkFactor: 1.6,
    xpFactor: 1.78,
    attackInterval: 1.85,
    primaryColor: '#D4A359',
    secondaryColor: '#475569',
    accentColor: '#38BDF8',
    size: 24,
  },

  // ---- BIOME 9: VOID RIFT SANCTUM (Stages 41-45) ----
  {
    id: 'rift_shade',
    biomeId: 'void_sanctum',
    name: 'Rift Shade',
    minStage: 41,
    maxStage: 45,
    ranged: false,
    rangePx: 24,
    hovering: true,
    hpFactor: 1.22,
    atkFactor: 1.45,
    xpFactor: 1.38,
    attackInterval: 1.42,
    primaryColor: '#581C87',
    secondaryColor: '#0F0720',
    accentColor: '#E879F9',
    size: 16,
  },
  {
    id: 'void_eye',
    biomeId: 'void_sanctum',
    name: 'Void Eye',
    minStage: 41,
    maxStage: 45,
    ranged: true,
    rangePx: 170,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.28,
    atkFactor: 1.5,
    xpFactor: 1.45,
    attackInterval: 1.6,
    primaryColor: '#3B0764',
    secondaryColor: '#1E1033',
    accentColor: '#F0ABFC',
    size: 24,
  },
  {
    id: 'fallen_angel',
    biomeId: 'void_sanctum',
    name: 'Fallen Angel',
    minStage: 41,
    maxStage: 45,
    ranged: true,
    rangePx: 165,
    projectileType: 'spear',
    hovering: true,
    hpFactor: 1.52,
    atkFactor: 1.58,
    xpFactor: 1.62,
    attackInterval: 1.7,
    primaryColor: '#334155',
    secondaryColor: '#0F172A',
    accentColor: '#F43F5E',
    size: 24,
  },
  {
    id: 'void_stalker',
    biomeId: 'void_sanctum',
    name: 'Void Ravager',
    minStage: 41,
    maxStage: 45,
    ranged: true,
    rangePx: 175,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.85,
    atkFactor: 1.68,
    xpFactor: 1.85,
    attackInterval: 1.65,
    primaryColor: '#7E22CE',
    secondaryColor: '#1E1033',
    accentColor: '#E879F9',
    size: 24,
  },

  // ---- BIOME 10+: ASTRAL PLANE (Stages 46-50+) ----
  {
    id: 'star_weaver',
    biomeId: 'astral_plane',
    name: 'Star Weaver',
    minStage: 46,
    maxStage: null,
    ranged: true,
    rangePx: 170,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.3,
    atkFactor: 1.45,
    xpFactor: 1.48,
    attackInterval: 1.55,
    primaryColor: '#818CF8',
    secondaryColor: '#1E1B4B',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'astral_watcher',
    biomeId: 'astral_plane',
    name: 'Astral Watcher',
    minStage: 46,
    maxStage: null,
    ranged: true,
    rangePx: 175,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.45,
    atkFactor: 1.52,
    xpFactor: 1.58,
    attackInterval: 1.7,
    primaryColor: '#6366F1',
    secondaryColor: '#1E1B4B',
    accentColor: '#38BDF8',
    size: 24,
  },
  {
    id: 'cosmic_seraph',
    biomeId: 'astral_plane',
    name: 'Cosmic Entity',
    minStage: 46,
    maxStage: null,
    ranged: true,
    rangePx: 180,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.7,
    atkFactor: 1.62,
    xpFactor: 1.75,
    attackInterval: 1.65,
    primaryColor: '#A855F7',
    secondaryColor: '#3B0764',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'astral_god',
    biomeId: 'astral_plane',
    name: 'Astral God',
    minStage: 46,
    maxStage: 50,
    ranged: true,
    rangePx: 190,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 2.15,
    atkFactor: 1.82,
    xpFactor: 2.25,
    attackInterval: 1.85,
    primaryColor: '#FDE68A',
    secondaryColor: '#4338CA',
    accentColor: '#38BDF8',
    size: 24,
  },

  // ---- BIOME 11: BIOLUMINESCENT FUNGAL MARSH (Stages 51-55) ----
  {
    id: 'spore_crawler',
    biomeId: 'fungal_marsh',
    name: 'Spore Crawler',
    minStage: 51,
    maxStage: 55,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 1.15,
    atkFactor: 1.32,
    xpFactor: 1.3,
    attackInterval: 1.4,
    primaryColor: '#D946EF',
    secondaryColor: '#1E3A40',
    accentColor: '#67E8F9',
    size: 16,
  },
  {
    id: 'mycelium_stalker',
    biomeId: 'fungal_marsh',
    name: 'Mycelium Stalker',
    minStage: 51,
    maxStage: 55,
    ranged: true,
    rangePx: 155,
    projectileType: 'soulbolt',
    hovering: false,
    hpFactor: 1.32,
    atkFactor: 1.46,
    xpFactor: 1.42,
    attackInterval: 1.6,
    primaryColor: '#2DD4BF',
    secondaryColor: '#134E4A',
    accentColor: '#F472B6',
    size: 24,
  },
  {
    id: 'toadstool_brute',
    biomeId: 'fungal_marsh',
    name: 'Toadstool Brute',
    minStage: 51,
    maxStage: 55,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.75,
    atkFactor: 1.5,
    xpFactor: 1.62,
    attackInterval: 1.9,
    primaryColor: '#C026D3',
    secondaryColor: '#312E81',
    accentColor: '#FEF08A',
    size: 24,
  },
  {
    id: 'blight_myconid',
    biomeId: 'fungal_marsh',
    name: 'Myconid Sovereign',
    minStage: 51,
    maxStage: 55,
    ranged: true,
    rangePx: 170,
    projectileType: 'soulbolt',
    hovering: false,
    hpFactor: 2.05,
    atkFactor: 1.72,
    xpFactor: 2.0,
    attackInterval: 1.75,
    primaryColor: '#E879F9',
    secondaryColor: '#115E59',
    accentColor: '#22D3EE',
    size: 24,
  },

  // ---- BIOME 12: SHATTERED CRYSTAL CAVERNS (Stages 56-60) ----
  {
    id: 'prism_mite',
    biomeId: 'crystal_caverns',
    name: 'Prism Mite',
    minStage: 56,
    maxStage: 60,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 1.18,
    atkFactor: 1.38,
    xpFactor: 1.32,
    attackInterval: 1.32,
    primaryColor: '#67E8F9',
    secondaryColor: '#312E81',
    accentColor: '#FFFFFF',
    size: 16,
  },
  {
    id: 'quartz_lancer',
    biomeId: 'crystal_caverns',
    name: 'Quartz Lancer',
    minStage: 56,
    maxStage: 60,
    ranged: true,
    rangePx: 165,
    projectileType: 'spear',
    hovering: false,
    hpFactor: 1.4,
    atkFactor: 1.54,
    xpFactor: 1.48,
    attackInterval: 1.55,
    primaryColor: '#A855F7',
    secondaryColor: '#1E1B4B',
    accentColor: '#67E8F9',
    size: 24,
  },
  {
    id: 'amethyst_sentinel',
    biomeId: 'crystal_caverns',
    name: 'Amethyst Sentinel',
    minStage: 56,
    maxStage: 60,
    ranged: false,
    rangePx: 26,
    hovering: true,
    hpFactor: 1.8,
    atkFactor: 1.58,
    xpFactor: 1.68,
    attackInterval: 1.8,
    primaryColor: '#7C3AED',
    secondaryColor: '#2E1065',
    accentColor: '#E0F2FE',
    size: 24,
  },
  {
    id: 'crystal_hydra',
    biomeId: 'crystal_caverns',
    name: 'Crystalline Hydra',
    minStage: 56,
    maxStage: 60,
    ranged: true,
    rangePx: 175,
    projectileType: 'celestial',
    hovering: false,
    hpFactor: 2.15,
    atkFactor: 1.76,
    xpFactor: 2.1,
    attackInterval: 1.7,
    primaryColor: '#38BDF8',
    secondaryColor: '#4C1D95',
    accentColor: '#F0ABFC',
    size: 24,
  },

  // ---- BIOME 13: STORMSPIRE CLOUDREACH (Stages 61-65) ----
  {
    id: 'gale_hawk',
    biomeId: 'stormspire_sky',
    name: 'Gale Hawk',
    minStage: 61,
    maxStage: 65,
    ranged: false,
    rangePx: 24,
    hovering: true,
    hpFactor: 1.16,
    atkFactor: 1.46,
    xpFactor: 1.36,
    attackInterval: 1.28,
    primaryColor: '#E2E8F0',
    secondaryColor: '#475569',
    accentColor: '#38BDF8',
    size: 16,
  },
  {
    id: 'tempest_valkyrie',
    biomeId: 'stormspire_sky',
    name: 'Tempest Valkyrie',
    minStage: 61,
    maxStage: 65,
    ranged: true,
    rangePx: 170,
    projectileType: 'spear',
    hovering: true,
    hpFactor: 1.48,
    atkFactor: 1.58,
    xpFactor: 1.56,
    attackInterval: 1.5,
    primaryColor: '#F8FAFC',
    secondaryColor: '#0284C7',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'thunder_djinn',
    biomeId: 'stormspire_sky',
    name: 'Thunder Djinn',
    minStage: 61,
    maxStage: 65,
    ranged: true,
    rangePx: 175,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.68,
    atkFactor: 1.66,
    xpFactor: 1.72,
    attackInterval: 1.65,
    primaryColor: '#38BDF8',
    secondaryColor: '#1E3A8A',
    accentColor: '#FEF08A',
    size: 24,
  },
  {
    id: 'sky_leviathan',
    biomeId: 'stormspire_sky',
    name: 'Stormspire Roc',
    minStage: 61,
    maxStage: 65,
    ranged: true,
    rangePx: 185,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 2.1,
    atkFactor: 1.82,
    xpFactor: 2.15,
    attackInterval: 1.75,
    primaryColor: '#CBD5E1',
    secondaryColor: '#1E293B',
    accentColor: '#38BDF8',
    size: 24,
  },

  // ---- BIOME 14: BLIGHTED PLAGUE BOG (Stages 66-70) ----
  {
    id: 'mire_leech',
    biomeId: 'plague_bog',
    name: 'Mire Leech',
    minStage: 66,
    maxStage: 70,
    ranged: false,
    rangePx: 22,
    hovering: false,
    hpFactor: 1.24,
    atkFactor: 1.38,
    xpFactor: 1.35,
    attackInterval: 1.38,
    primaryColor: '#65A30D',
    secondaryColor: '#1A2E05',
    accentColor: '#BEF264',
    size: 16,
  },
  {
    id: 'plague_alchemist',
    biomeId: 'plague_bog',
    name: 'Plague Alchemist',
    minStage: 66,
    maxStage: 70,
    ranged: true,
    rangePx: 165,
    projectileType: 'soulbolt',
    hovering: false,
    hpFactor: 1.38,
    atkFactor: 1.56,
    xpFactor: 1.52,
    attackInterval: 1.62,
    primaryColor: '#3F6212',
    secondaryColor: '#1C1917',
    accentColor: '#A3E635',
    size: 24,
  },
  {
    id: 'bog_abomination',
    biomeId: 'plague_bog',
    name: 'Bog Abomination',
    minStage: 66,
    maxStage: 70,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.88,
    atkFactor: 1.58,
    xpFactor: 1.72,
    attackInterval: 2.0,
    primaryColor: '#4D7C0F',
    secondaryColor: '#292524',
    accentColor: '#D9F99D',
    size: 24,
  },
  {
    id: 'rot_behemoth',
    biomeId: 'plague_bog',
    name: 'Pestilence Wyrm',
    minStage: 66,
    maxStage: 70,
    ranged: true,
    rangePx: 175,
    projectileType: 'soulbolt',
    hovering: false,
    hpFactor: 2.2,
    atkFactor: 1.78,
    xpFactor: 2.18,
    attackInterval: 1.8,
    primaryColor: '#84CC16',
    secondaryColor: '#1A2E05',
    accentColor: '#FDE047',
    size: 24,
  },

  // ---- BIOME 15: GILDED SUN TEMPLE (Stages 71-75) ----
  {
    id: 'sun_acolyte',
    biomeId: 'gilded_temple',
    name: 'Sun Acolyte',
    minStage: 71,
    maxStage: 75,
    ranged: true,
    rangePx: 160,
    projectileType: 'fireball',
    hovering: false,
    hpFactor: 1.26,
    atkFactor: 1.48,
    xpFactor: 1.42,
    attackInterval: 1.55,
    primaryColor: '#FDE047',
    secondaryColor: '#92400E',
    accentColor: '#FFFFFF',
    size: 16,
  },
  {
    id: 'solar_charioteer',
    biomeId: 'gilded_temple',
    name: 'Solar Guardian',
    minStage: 71,
    maxStage: 75,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.62,
    atkFactor: 1.6,
    xpFactor: 1.6,
    attackInterval: 1.5,
    primaryColor: '#EAB308',
    secondaryColor: '#78350F',
    accentColor: '#FEF9C3',
    size: 24,
  },
  {
    id: 'radiant_sphinx',
    biomeId: 'gilded_temple',
    name: 'Radiant Sphinx',
    minStage: 71,
    maxStage: 75,
    ranged: true,
    rangePx: 175,
    projectileType: 'celestial',
    hovering: false,
    hpFactor: 1.85,
    atkFactor: 1.68,
    xpFactor: 1.8,
    attackInterval: 1.72,
    primaryColor: '#F59E0B',
    secondaryColor: '#451A03',
    accentColor: '#38BDF8',
    size: 24,
  },
  {
    id: 'helios_colossus',
    biomeId: 'gilded_temple',
    name: 'Helios Colossus',
    minStage: 71,
    maxStage: 75,
    ranged: true,
    rangePx: 185,
    projectileType: 'dragonfire',
    hovering: false,
    hpFactor: 2.25,
    atkFactor: 1.85,
    xpFactor: 2.25,
    attackInterval: 1.9,
    primaryColor: '#FACC15',
    secondaryColor: '#713F12',
    accentColor: '#FFFFFF',
    size: 24,
  },

  // ---- BIOME 16: CRIMSON BLOODMOON KEEP (Stages 76-80) ----
  {
    id: 'blood_bat',
    biomeId: 'bloodmoon_keep',
    name: 'Crimson Bat',
    minStage: 76,
    maxStage: 80,
    ranged: false,
    rangePx: 22,
    hovering: true,
    hpFactor: 1.18,
    atkFactor: 1.48,
    xpFactor: 1.38,
    attackInterval: 1.25,
    primaryColor: '#BE123C',
    secondaryColor: '#27272A',
    accentColor: '#FDA4AF',
    size: 16,
  },
  {
    id: 'vampire_duelist',
    biomeId: 'bloodmoon_keep',
    name: 'Vampire Duelist',
    minStage: 76,
    maxStage: 80,
    ranged: false,
    rangePx: 24,
    hovering: false,
    hpFactor: 1.5,
    atkFactor: 1.66,
    xpFactor: 1.58,
    attackInterval: 1.35,
    primaryColor: '#18181B',
    secondaryColor: '#9F1239',
    accentColor: '#F43F5E',
    size: 24,
  },
  {
    id: 'gargoyle_warden',
    biomeId: 'bloodmoon_keep',
    name: 'Gargoyle Warden',
    minStage: 76,
    maxStage: 80,
    ranged: true,
    rangePx: 165,
    projectileType: 'spear',
    hovering: true,
    hpFactor: 1.82,
    atkFactor: 1.64,
    xpFactor: 1.76,
    attackInterval: 1.75,
    primaryColor: '#52525B',
    secondaryColor: '#27272A',
    accentColor: '#FB7185',
    size: 24,
  },
  {
    id: 'scarlet_count',
    biomeId: 'bloodmoon_keep',
    name: 'Bloodmoon Sovereign',
    minStage: 76,
    maxStage: 80,
    ranged: true,
    rangePx: 185,
    projectileType: 'spear',
    hovering: true,
    hpFactor: 2.22,
    atkFactor: 1.88,
    xpFactor: 2.28,
    attackInterval: 1.6,
    primaryColor: '#E11D48',
    secondaryColor: '#18181B',
    accentColor: '#FFE4E6',
    size: 24,
  },

  // ---- BIOME 17: EMERALD BAMBOO HIGHLANDS (Stages 81-85) ----
  {
    id: 'jade_mantis',
    biomeId: 'jade_highlands',
    name: 'Jade Mantis',
    minStage: 81,
    maxStage: 85,
    ranged: false,
    rangePx: 24,
    hovering: false,
    hpFactor: 1.28,
    atkFactor: 1.56,
    xpFactor: 1.44,
    attackInterval: 1.3,
    primaryColor: '#10B981',
    secondaryColor: '#065F46',
    accentColor: '#A7F3D0',
    size: 16,
  },
  {
    id: 'ronin_phantom',
    biomeId: 'jade_highlands',
    name: 'Ronin Phantom',
    minStage: 81,
    maxStage: 85,
    ranged: true,
    rangePx: 165,
    projectileType: 'arrow',
    hovering: false,
    hpFactor: 1.52,
    atkFactor: 1.68,
    xpFactor: 1.62,
    attackInterval: 1.42,
    primaryColor: '#1E293B',
    secondaryColor: '#047857',
    accentColor: '#F9A8D4',
    size: 24,
  },
  {
    id: 'oni_warlord',
    biomeId: 'jade_highlands',
    name: 'Oni Warlord',
    minStage: 81,
    maxStage: 85,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.92,
    atkFactor: 1.74,
    xpFactor: 1.84,
    attackInterval: 1.78,
    primaryColor: '#DC2626',
    secondaryColor: '#1E293B',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'celestial_kirin',
    biomeId: 'jade_highlands',
    name: 'Celestial Kirin',
    minStage: 81,
    maxStage: 85,
    ranged: true,
    rangePx: 185,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 2.26,
    atkFactor: 1.88,
    xpFactor: 2.32,
    attackInterval: 1.65,
    primaryColor: '#34D399',
    secondaryColor: '#064E3B',
    accentColor: '#FDE047',
    size: 24,
  },

  // ---- BIOME 18: SHATTERED CHRONO FOUNDRY (Stages 86-90) ----
  {
    id: 'chrono_wisp',
    biomeId: 'chrono_foundry',
    name: 'Chrono Wisp',
    minStage: 86,
    maxStage: 90,
    ranged: true,
    rangePx: 165,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.28,
    atkFactor: 1.55,
    xpFactor: 1.46,
    attackInterval: 1.4,
    primaryColor: '#FDE047',
    secondaryColor: '#4338CA',
    accentColor: '#FFFFFF',
    size: 16,
  },
  {
    id: 'hourglass_warden',
    biomeId: 'chrono_foundry',
    name: 'Hourglass Warden',
    minStage: 86,
    maxStage: 90,
    ranged: true,
    rangePx: 170,
    projectileType: 'spear',
    hovering: true,
    hpFactor: 1.64,
    atkFactor: 1.68,
    xpFactor: 1.68,
    attackInterval: 1.58,
    primaryColor: '#D97706',
    secondaryColor: '#1E1B4B',
    accentColor: '#38BDF8',
    size: 24,
  },
  {
    id: 'paradox_knight',
    biomeId: 'chrono_foundry',
    name: 'Paradox Knight',
    minStage: 86,
    maxStage: 90,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.9,
    atkFactor: 1.76,
    xpFactor: 1.86,
    attackInterval: 1.48,
    primaryColor: '#6366F1',
    secondaryColor: '#B45309',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'aeon_archon',
    biomeId: 'chrono_foundry',
    name: 'Aeon Archon',
    minStage: 86,
    maxStage: 90,
    ranged: true,
    rangePx: 190,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 2.32,
    atkFactor: 1.92,
    xpFactor: 2.38,
    attackInterval: 1.62,
    primaryColor: '#FBBF24',
    secondaryColor: '#312E81',
    accentColor: '#67E8F9',
    size: 24,
  },

  // ---- BIOME 19: PRIMORDIAL STARFORGE (Stages 91-95) ----
  {
    id: 'plasma_sprite',
    biomeId: 'starforge_core',
    name: 'Plasma Sprite',
    minStage: 91,
    maxStage: 95,
    ranged: true,
    rangePx: 165,
    projectileType: 'fireball',
    hovering: true,
    hpFactor: 1.32,
    atkFactor: 1.6,
    xpFactor: 1.5,
    attackInterval: 1.36,
    primaryColor: '#FB923C',
    secondaryColor: '#9A3412',
    accentColor: '#FEF9C3',
    size: 16,
  },
  {
    id: 'forge_valkyr',
    biomeId: 'starforge_core',
    name: 'Starforge Smith',
    minStage: 91,
    maxStage: 95,
    ranged: false,
    rangePx: 26,
    hovering: false,
    hpFactor: 1.72,
    atkFactor: 1.74,
    xpFactor: 1.74,
    attackInterval: 1.55,
    primaryColor: '#F97316',
    secondaryColor: '#292524',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'nebula_golem',
    biomeId: 'starforge_core',
    name: 'Solaris Golem',
    minStage: 91,
    maxStage: 95,
    ranged: true,
    rangePx: 180,
    projectileType: 'dragonfire',
    hovering: false,
    hpFactor: 2.02,
    atkFactor: 1.8,
    xpFactor: 1.96,
    attackInterval: 1.82,
    primaryColor: '#EA580C',
    secondaryColor: '#431407',
    accentColor: '#FFFFFF',
    size: 24,
  },
  {
    id: 'supernova_titan',
    biomeId: 'starforge_core',
    name: 'Supernova Titan',
    minStage: 91,
    maxStage: 95,
    ranged: true,
    rangePx: 190,
    projectileType: 'dragonfire',
    hovering: true,
    hpFactor: 2.4,
    atkFactor: 1.96,
    xpFactor: 2.45,
    attackInterval: 1.7,
    primaryColor: '#FEF08A',
    secondaryColor: '#C2410C',
    accentColor: '#38BDF8',
    size: 24,
  },

  // ---- BIOME 20: ETERNAL ECLIPSE THRONE (Stages 96-100+) ----
  {
    id: 'eclipse_herald',
    biomeId: 'eclipse_throne',
    name: 'Eclipse Herald',
    minStage: 96,
    maxStage: null,
    ranged: true,
    rangePx: 175,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.4,
    atkFactor: 1.65,
    xpFactor: 1.58,
    attackInterval: 1.45,
    primaryColor: '#312E81',
    secondaryColor: '#090714',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'umbral_seraph',
    biomeId: 'eclipse_throne',
    name: 'Umbral Seraph',
    minStage: 96,
    maxStage: null,
    ranged: true,
    rangePx: 185,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 1.78,
    atkFactor: 1.78,
    xpFactor: 1.82,
    attackInterval: 1.52,
    primaryColor: '#7E22CE',
    secondaryColor: '#0F0720',
    accentColor: '#FACC15',
    size: 24,
  },
  {
    id: 'corona_executioner',
    biomeId: 'eclipse_throne',
    name: 'Corona Executioner',
    minStage: 96,
    maxStage: null,
    ranged: false,
    rangePx: 28,
    hovering: false,
    hpFactor: 2.08,
    atkFactor: 1.88,
    xpFactor: 2.05,
    attackInterval: 1.5,
    primaryColor: '#18181B',
    secondaryColor: '#4C1D95',
    accentColor: '#FDE047',
    size: 24,
  },
  {
    id: 'eternal_monarch',
    biomeId: 'eclipse_throne',
    name: 'Eternal Eclipse Monarch',
    minStage: 96,
    maxStage: null,
    ranged: true,
    rangePx: 195,
    projectileType: 'celestial',
    hovering: true,
    hpFactor: 2.55,
    atkFactor: 2.05,
    xpFactor: 2.6,
    attackInterval: 1.68,
    primaryColor: '#FDE047',
    secondaryColor: '#1E1B4B',
    accentColor: '#E879F9',
    size: 24,
  },
];

export function getEnemiesForStage(stage: number): EnemyDef[] {
  const biome = getBiomeForStage(stage);
  const pool = ENEMY_ROSTER.filter((e) => e.biomeId === biome.id);
  return pool.length > 0 ? pool : ENEMY_ROSTER.slice(-4);
}

// ============================================================================
// 10 GIGANTIC BIOME TITAN BOSSES (EVERY 10 STAGES · UP TO 200PX HEIGHT)
// Massive HP (26x-34x base) + Marginal ATK (1.28x-1.42x base) for back-and-forth duels
// ============================================================================

export type GiganticBossArchetypeId =
  | 'elder_briar_colossus'
  | 'ossuary_dread_titan'
  | 'abyssal_kraken_sovereign'
  | 'chronogear_behemoth'
  | 'celestial_seraph_archon'
  | 'prismatic_geode_wyrm'
  | 'pestilence_hydra_sovereign'
  | 'bloodmoon_nosferatu_lord'
  | 'temporal_pendulum_colossus'
  | 'eclipse_omega_sovereign';

export interface GiganticBossDef {
  id: GiganticBossArchetypeId;
  biomeId: string;
  milestoneStage: number;
  name: string;
  title: string;
  signatureAttackName: string;
  heightPx: number; // Sprite height above groundY (up to 182px + 16px ground = 198px <= 200px)
  hpMultiplier: number; // Much, much higher than regular foes (26x-34x baseHp)
  atkMultiplier: number; // Marginally higher than typical foes (1.28x-1.42x baseAtk)
  xpMultiplier: number;
  attackInterval: number; // Deliberate heavy cadence for back-and-forth trading
  hovering: boolean;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  glowColor: string;
}

export const GIGANTIC_BOSSES: GiganticBossDef[] = [
  {
    id: 'elder_briar_colossus',
    biomeId: 'dark_forest',
    milestoneStage: 10,
    name: 'Sylvan Dreadwood',
    title: 'Ancient Briar Colossus',
    signatureAttackName: 'BRIAR SLAM!',
    heightPx: 168,
    hpMultiplier: 26,
    atkMultiplier: 1.28,
    xpMultiplier: 16,
    attackInterval: 2.15,
    hovering: false,
    primaryColor: '#4A3426',
    secondaryColor: '#1B4332',
    accentColor: '#52D18A',
    glowColor: '#34D399',
  },
  {
    id: 'ossuary_dread_titan',
    biomeId: 'undead_wastes',
    milestoneStage: 20,
    name: 'Marrowking Vaelor',
    title: 'Ossuary Dread Titan',
    signatureAttackName: 'SOUL CLEAVE!',
    heightPx: 172,
    hpMultiplier: 27,
    atkMultiplier: 1.3,
    xpMultiplier: 17,
    attackInterval: 2.1,
    hovering: false,
    primaryColor: '#D6D3D1',
    secondaryColor: '#3B2F4A',
    accentColor: '#C084FC',
    glowColor: '#A855F7',
  },
  {
    id: 'abyssal_kraken_sovereign',
    biomeId: 'coral_abyss',
    milestoneStage: 30,
    name: 'Charybdis Prime',
    title: 'Abyssal Coral Kraken',
    signatureAttackName: 'TIDAL CRUSH!',
    heightPx: 174,
    hpMultiplier: 28,
    atkMultiplier: 1.32,
    xpMultiplier: 18,
    attackInterval: 2.05,
    hovering: false,
    primaryColor: '#0F766E',
    secondaryColor: '#134E4A',
    accentColor: '#F472B6',
    glowColor: '#2DD4BF',
  },
  {
    id: 'chronogear_behemoth',
    biomeId: 'clockwork_citadel',
    milestoneStage: 40,
    name: 'Aethelgard MK-X',
    title: 'Brass Foundry Behemoth',
    signatureAttackName: 'PISTON SMASH!',
    heightPx: 176,
    hpMultiplier: 29,
    atkMultiplier: 1.34,
    xpMultiplier: 18.5,
    attackInterval: 2.2,
    hovering: false,
    primaryColor: '#B47B32',
    secondaryColor: '#3F4652',
    accentColor: '#FDE047',
    glowColor: '#F59E0B',
  },
  {
    id: 'celestial_seraph_archon',
    biomeId: 'astral_plane',
    milestoneStage: 50,
    name: 'Aurelion',
    title: 'Astral Constellation Archon',
    signatureAttackName: 'STARFALL!',
    heightPx: 178,
    hpMultiplier: 30,
    atkMultiplier: 1.35,
    xpMultiplier: 19,
    attackInterval: 2.0,
    hovering: true,
    primaryColor: '#4338CA',
    secondaryColor: '#1E1B4B',
    accentColor: '#7DD3FC',
    glowColor: '#818CF8',
  },
  {
    id: 'prismatic_geode_wyrm',
    biomeId: 'crystal_caverns',
    milestoneStage: 60,
    name: 'Vespera',
    title: 'Shattered Prism Leviathan',
    signatureAttackName: 'PRISM SHATTER!',
    heightPx: 178,
    hpMultiplier: 31,
    atkMultiplier: 1.36,
    xpMultiplier: 19.5,
    attackInterval: 2.05,
    hovering: false,
    primaryColor: '#7E22CE',
    secondaryColor: '#312E81',
    accentColor: '#67E8F9',
    glowColor: '#22D3EE',
  },
  {
    id: 'pestilence_hydra_sovereign',
    biomeId: 'plague_bog',
    milestoneStage: 70,
    name: 'Malakor',
    title: 'Blightmire Hydra Behemoth',
    signatureAttackName: 'VENOM DELUGE!',
    heightPx: 176,
    hpMultiplier: 32,
    atkMultiplier: 1.38,
    xpMultiplier: 20,
    attackInterval: 1.98,
    hovering: false,
    primaryColor: '#3F6212',
    secondaryColor: '#1A2E05',
    accentColor: '#BEF264',
    glowColor: '#A3E635',
  },
  {
    id: 'bloodmoon_nosferatu_lord',
    biomeId: 'bloodmoon_keep',
    milestoneStage: 80,
    name: 'Lord Carmine',
    title: 'Bloodmoon Dread Sovereign',
    signatureAttackName: 'BLOOD NOVA!',
    heightPx: 180,
    hpMultiplier: 33,
    atkMultiplier: 1.39,
    xpMultiplier: 21,
    attackInterval: 1.95,
    hovering: true,
    primaryColor: '#991B1B',
    secondaryColor: '#1C090D',
    accentColor: '#FB7185',
    glowColor: '#F43F5E',
  },
  {
    id: 'temporal_pendulum_colossus',
    biomeId: 'chrono_foundry',
    milestoneStage: 90,
    name: 'Chronos Prime',
    title: 'Shattered Hourglass Colossus',
    signatureAttackName: 'CHRONO PULSE!',
    heightPx: 180,
    hpMultiplier: 33.5,
    atkMultiplier: 1.4,
    xpMultiplier: 21.5,
    attackInterval: 2.0,
    hovering: true,
    primaryColor: '#D97706',
    secondaryColor: '#1E1B4B',
    accentColor: '#FEF08A',
    glowColor: '#FBBF24',
  },
  {
    id: 'eclipse_omega_sovereign',
    biomeId: 'eclipse_throne',
    milestoneStage: 100,
    name: 'Sol-Umbra',
    title: 'Eternal Eclipse Sovereign',
    signatureAttackName: 'ECLIPSE JUDGMENT!',
    heightPx: 182,
    hpMultiplier: 35,
    atkMultiplier: 1.42,
    xpMultiplier: 24,
    attackInterval: 1.95,
    hovering: true,
    primaryColor: '#18181B',
    secondaryColor: '#312E81',
    accentColor: '#FDE047',
    glowColor: '#FACC15',
  },
];

export function isGiganticBossStage(stage: number): boolean {
  return stage >= 10 && stage % 10 === 0;
}

export function getGiganticBossForStage(stage: number): GiganticBossDef | null {
  if (!isGiganticBossStage(stage)) return null;
  const biome = getBiomeForStage(stage);
  const byBiome = GIGANTIC_BOSSES.find((b) => b.biomeId === biome.id);
  if (byBiome) return byBiome;
  const idx = (Math.floor(stage / 10) - 1) % GIGANTIC_BOSSES.length;
  return GIGANTIC_BOSSES[Math.max(0, idx)];
}

// ============================================================================
// ONE GIGANTIC INTERCONNECTED SKILL TREE (176 NODES, HYBRID BRIDGES & TRADE-OFFS)
// Single Origin ("Knight Awakening") -> Sprawling 4-Wing Web + Cross-Wing Pacts
// All 4 Playstyle Ultimates + 3 Hybrid Apex Ultimates sit strictly at the very end!
// ============================================================================

export type SkillBranchId =
  | 'root'
  | 'juggernaut'
  | 'berserker'
  | 'fortune'
  | 'arcanist'
  | 'hybrid'
  | 'apex';

export const APEX_SKILL_ID = 'constellation_omniscience';
export const APEX_SKILL_BASE_COST = 50;
export const APEX_SKILL_COST_GROWTH = 1.55;

export interface SkillEffect {
  flatArmor?: number;
  damageReduction?: number;
  thornsPct?: number;
  lifestealPct?: number;
  shieldPctMaxHp?: number;
  maxHpPct?: number;
  regenPct?: number;
  damagePct?: number;
  critChance?: number;
  critDamage?: number;
  attackSpeedPct?: number;
  moveSpeedPct?: number;
  furyPerHit?: number;
  executeBonus?: number;
  cleavePct?: number;
  xpPct?: number;
  chestRatePct?: number;
  lootLuckPct?: number;
  fireProcPct?: number;
  lightningProcPct?: number;
  offlineYieldPct?: number;
  shardYieldPct?: number;
  doubleXpChance?: number;
  // Mana & Special Attack effects
  maxManaPct?: number;
  manaRegenPct?: number;
  manaOnHit?: number;
  specialDamagePct?: number;
  specialEchoChance?: number;
  specialCritBonus?: number;
  waveRetentionBonus?: number; // Softens the 50% per-enemy special wave decay
  ultimateId?:
    | 'immortal_bastion'
    | 'cataclysmic_rampage'
    | 'midas_singularity'
    | 'astral_supernova'
    | 'bloodforged_juggernaut'
    | 'golden_warlord'
    | 'aether_alchemist';
}

export type PrimaryWingId = 'juggernaut' | 'berserker' | 'fortune' | 'arcanist';

export interface SkillNodeDef {
  id: string;
  branch: SkillBranchId;
  stratum: number; // 0 = root, 1..9 = depth strata, 10 = Ultimate Capstone Row, 11 = Infinite Apex
  slot: 'root' | 'core' | 'optA' | 'optB' | 'optC' | 'bridge' | 'ultimate' | 'apex';
  col: number; // Horizontal grid coordinate (-7.5 to +7.5) for unified graph
  row: number; // Vertical grid row (0 to 21; Ultimates on row 19, Infinite Apex on row 21)
  parentIds: string[]; // ANY parent unlocked satisfies connectivity
  wingRequirements?: Partial<Record<PrimaryWingId, number>>; // Required non-ultimate nodes in wing(s)
  requiresAllPrevious?: boolean; // Requires all 167 preceding constellation nodes unlocked
  isInfiniteCapstone?: boolean; // Can be leveled infinitely with Astral Shards or SP
  name: string;
  summary: string;
  formulaText: string;
  isUltimate?: boolean;
  isTradeoff?: boolean;
  effect: SkillEffect;
}

export const SKILL_BRANCH_META: Record<
  Exclude<SkillBranchId, 'root'>,
  {
    name: string;
    shortName: string;
    subtitle: string;
    accent: string;
    ultimateName: string;
    centerCol: number;
  }
> = {
  juggernaut: {
    name: 'Bastion Wing (Far Left)',
    shortName: 'Bastion',
    subtitle: 'Armor, Mitigation, Thorns, Lifesteal & Shields',
    accent: '#60A5FA',
    ultimateName: 'Immortal Bastion',
    centerCol: -6.5,
  },
  berserker: {
    name: 'Berserker Wing (Center-Left)',
    shortName: 'Berserker',
    subtitle: 'Raw Might, Crit, Attack Speed, Fury & Cleave',
    accent: '#F43F5E',
    ultimateName: 'Cataclysmic Rampage',
    centerCol: -2.0,
  },
  fortune: {
    name: 'Fortune Wing (Center-Right)',
    shortName: 'Fortune',
    subtitle: 'XP Surge, Chest Luck, Elemental Procs & Shards',
    accent: '#D99B26',
    ultimateName: 'Midas Singularity',
    centerCol: 2.0,
  },
  arcanist: {
    name: 'Arcanist Wing (Far Right)',
    shortName: 'Arcanist',
    subtitle: 'Max Mana, Regen, On-Hit Siphon & Wave Mastery',
    accent: '#38BDF8',
    ultimateName: 'Astral Supernova',
    centerCol: 6.5,
  },
  hybrid: {
    name: 'Cross-Wing Bridges & Trade-Off Pacts',
    shortName: 'Bridges & Pacts',
    subtitle: 'High-stakes trade-offs & dual-wing connectors linking playstyles',
    accent: '#C084FC',
    ultimateName: 'Hybrid Capstones',
    centerCol: 0,
  },
  apex: {
    name: 'Infinite Constellation Singularity',
    shortName: 'Omniscience',
    subtitle: 'Unlocks after all 167 Constellations — infinite all-around scaling via Shards or SP',
    accent: '#FDE047',
    ultimateName: 'Astral Omniscience',
    centerCol: 0,
  },
};

function generateGiganticSkillTree(): SkillNodeDef[] {
  const nodes: SkillNodeDef[] = [];

  // ROW 0: Single Unified Origin Root Node
  nodes.push({
    id: 'root_0',
    branch: 'root',
    stratum: 0,
    slot: 'root',
    col: 0,
    row: 0,
    parentIds: [],
    name: 'Knight Awakening',
    summary:
      'Origin of the unified skill web. Grants baseline battle intuition and opens all four playstyle wings.',
    formulaText: '+5% Experience Gain',
    effect: { xpPct: 0.05 },
  });

  const jugCoreNames = [
    'Ironclad Stance',
    'Bulwark Foundation',
    'Spiked Fortress',
    'Crimson Bastion',
    'Aegis Conduit',
    'Stoneform Plate',
    'Titan Carapace',
    'Unbreakable Vow',
    'Sovereign Wall',
  ];

  const berCoreNames = [
    'Sharpened Edge',
    'Battle Tempo',
    'Bloodlust Core',
    'Savage Rupture',
    'Whirlwind Arc',
    'Executioner Instinct',
    'Relentless Fury',
    'Apex Precision',
    'Warlord Momentum',
  ];

  const forCoreNames = [
    "Scholar's Eye",
    'Chest Hunter',
    'Gilded Craft',
    'Ember Alchemy',
    'Arcane Spark',
    'Hoard Instinct',
    'Chrono Ledger',
    'Starlight Luck',
    'Fateweaver Seal',
  ];

  const arcCoreNames = [
    'Mana Awakening',
    'Aether Well',
    'Runic Blade Channel',
    'Wave Amplification',
    'Spellblade Siphon',
    'Arcane Resonance',
    'Overcharged Surge',
    'Twin Echo Pulse',
    'Celestial Conduit',
  ];

  const wingConfigs: {
    branch: 'juggernaut' | 'berserker' | 'fortune' | 'arcanist';
    coreCol: number;
    optCols: [number, number, number];
  }[] = [
    { branch: 'juggernaut', coreCol: -6.5, optCols: [-7.5, -6.5, -5.5] },
    { branch: 'berserker', coreCol: -2.0, optCols: [-3.0, -2.0, -1.0] },
    { branch: 'fortune', coreCol: 2.0, optCols: [1.0, 2.0, 3.0] },
    { branch: 'arcanist', coreCol: 6.5, optCols: [5.5, 6.5, 7.5] },
  ];

  // Cross-Wing Bridges & High-Stakes Trade-Off Pacts placed cleanly between wings
  // Seam 0: between Juggernaut (-6.5) & Berserker (-2.0) -> col -4.25
  // Seam 1: between Berserker (-2.0) & Fortune (+2.0) -> col 0.0
  // Seam 2: between Fortune (+2.0) & Arcanist (+6.5) -> col +4.25
  const bridgeSpecs: {
    stratum: number; // attaches to strata s core/sub nodes
    seam: 0 | 1 | 2;
    id: string;
    name: string;
    summary: string;
    formulaText: string;
    isTradeoff: boolean;
    effect: SkillEffect;
  }[] = [
    // Stratum 2 Bridges (row 3)
    {
      stratum: 2,
      seam: 0,
      id: 'bridge_s2_jb',
      name: 'Vanguard Reckoning',
      summary: 'Trade-off Pact: Sacrifices some swing speed for heavy fortified retaliation.',
      formulaText: '+28% Max HP · +25% Thorns · -8% Atk Spd',
      isTradeoff: true,
      effect: { maxHpPct: 0.28, thornsPct: 0.25, attackSpeedPct: -0.08 },
    },
    {
      stratum: 2,
      seam: 1,
      id: 'bridge_s2_bf',
      name: 'Plunderer Stride',
      summary: 'Hybrid Bridge: Connects Berserker tempo with Fortune treasure hunting.',
      formulaText: '+14% Walk Spd · +18% Chest Rate · +12% XP',
      isTradeoff: false,
      effect: { moveSpeedPct: 0.14, chestRatePct: 0.18, xpPct: 0.12 },
    },
    {
      stratum: 2,
      seam: 2,
      id: 'bridge_s2_fa',
      name: 'Alchemical Flow',
      summary: 'Hybrid Bridge: Converts elemental sparks directly into faster Mana recovery.',
      formulaText: '+10% Lightning Proc · +24% Mana Regen · +15% XP',
      isTradeoff: false,
      effect: { lightningProcPct: 0.1, manaRegenPct: 0.24, xpPct: 0.15 },
    },

    // Stratum 4 Bridges (row 7)
    {
      stratum: 4,
      seam: 0,
      id: 'bridge_s4_jb',
      name: 'Glass Cannon Pact',
      summary: 'Trade-off Pact: Strips vitality to pour devastating force into every blade swing.',
      formulaText: '+55% Base DMG · +28% Crit DMG · -18% Max HP',
      isTradeoff: true,
      effect: { damagePct: 0.55, critDamage: 0.28, maxHpPct: -0.18 },
    },
    {
      stratum: 4,
      seam: 1,
      id: 'bridge_s4_bf',
      name: 'Reckless Greed',
      summary: 'Trade-off Pact: Lowers mitigation to attract massive XP and chest luck.',
      formulaText: '+45% XP · +35% Loot Luck · -6% Damage Reduction',
      isTradeoff: true,
      effect: { xpPct: 0.45, lootLuckPct: 0.35, damageReduction: -0.06 },
    },
    {
      stratum: 4,
      seam: 2,
      id: 'bridge_s4_fa',
      name: 'Blood Mage Conduit',
      summary: 'Trade-off Pact: Drains passive HP regeneration to supercharge Mana capacity.',
      formulaText: '+48% Max Mana · +40% Special DMG · -18% HP Regen',
      isTradeoff: true,
      effect: { maxManaPct: 0.48, specialDamagePct: 0.4, regenPct: -0.18 },
    },

    // Stratum 6 Bridges (row 11)
    {
      stratum: 6,
      seam: 0,
      id: 'bridge_s6_jb',
      name: 'Colossus Burden',
      summary: 'Trade-off Pact: Trades movement speed for titanic armor and damage reduction.',
      formulaText: '+12% DR · +45% Max HP · +60 Armor · -14% Walk Spd',
      isTradeoff: true,
      effect: { damageReduction: 0.12, maxHpPct: 0.45, flatArmor: 60, moveSpeedPct: -0.14 },
    },
    {
      stratum: 6,
      seam: 1,
      id: 'bridge_s6_bf',
      name: 'Gilded Executioner',
      summary: 'Hybrid Bridge: Slaughters wounded bosses while multiplying Ascension shards.',
      formulaText: '+35% Execute · +22% Cleave · +28% Shard Yield',
      isTradeoff: false,
      effect: { executeBonus: 0.35, cleavePct: 0.22, shardYieldPct: 0.28 },
    },
    {
      stratum: 6,
      seam: 2,
      id: 'bridge_s6_fa',
      name: 'Mana Overdrive Pact',
      summary: 'Trade-off Pact: Weakens regular melee blows to unleash shattering Special Waves.',
      formulaText: '+75% Special DMG · +12% Echo · +4% Wave Pierce · -18% Melee DMG',
      isTradeoff: true,
      effect: {
        specialDamagePct: 0.75,
        specialEchoChance: 0.12,
        waveRetentionBonus: 0.04,
        damagePct: -0.18,
      },
    },

    // Stratum 8 Bridges (row 15)
    {
      stratum: 8,
      seam: 0,
      id: 'bridge_s8_jb',
      name: 'Crimson Frenzy Pact',
      summary: 'Trade-off Pact: Surges attack tempo and lifesteal at the cost of flat armor.',
      formulaText: '+28% Atk Spd · +6% Lifesteal · +18% Walk Spd · -8% DR',
      isTradeoff: true,
      effect: { attackSpeedPct: 0.28, lifestealPct: 0.06, moveSpeedPct: 0.18, damageReduction: -0.08 },
    },
    {
      stratum: 8,
      seam: 1,
      id: 'bridge_s8_bf',
      name: 'Astral Sacrifice Pact',
      summary: 'Trade-off Pact: Channels combat momentum into massive Shard and Offline yields.',
      formulaText: '+55% Shard Yield · +45% Offline · +12% 2x XP · -14% Base DMG',
      isTradeoff: true,
      effect: {
        shardYieldPct: 0.55,
        offlineYieldPct: 0.45,
        doubleXpChance: 0.12,
        damagePct: -0.14,
      },
    },
    {
      stratum: 8,
      seam: 2,
      id: 'bridge_s8_fa',
      name: 'Stormcaller Matrix',
      summary: 'Hybrid Bridge: Synchronizes Fire/Lightning procs with heavy Mana Siphon.',
      formulaText: '+18% Fire & Lightning Proc · +12 Mana on Hit · +5% Wave Pierce',
      isTradeoff: false,
      effect: {
        fireProcPct: 0.18,
        lightningProcPct: 0.18,
        manaOnHit: 12,
        waveRetentionBonus: 0.05,
      },
    },

    // Stratum 9 Pre-Capstone Bridges (row 17)
    {
      stratum: 9,
      seam: 0,
      id: 'bridge_s9_jb',
      name: 'Warlord Aegis',
      summary: 'Hybrid Keystone: Prepares the convergence into Bloodforged Juggernaut.',
      formulaText: '+30% Shield · +35% Base DMG · +5% Crit',
      isTradeoff: false,
      effect: { shieldPctMaxHp: 0.3, damagePct: 0.35, critChance: 0.05 },
    },
    {
      stratum: 9,
      seam: 1,
      id: 'bridge_s9_bf',
      name: 'Sovereign Hoard',
      summary: 'Hybrid Keystone: Prepares the convergence into Golden Warlord.',
      formulaText: '+35% Crit DMG · +40% XP · +30% Chest Luck',
      isTradeoff: false,
      effect: { critDamage: 0.35, xpPct: 0.4, lootLuckPct: 0.3 },
    },
    {
      stratum: 9,
      seam: 2,
      id: 'bridge_s9_fa',
      name: 'Prism Conduit',
      summary: 'Hybrid Keystone: Prepares the convergence into Aether Alchemist.',
      formulaText: '+40% Max Mana · +45% Special DMG · +30% Shards',
      isTradeoff: false,
      effect: { maxManaPct: 0.4, specialDamagePct: 0.45, shardYieldPct: 0.3 },
    },
  ];

  const seamBranches: readonly ('juggernaut' | 'berserker' | 'fortune' | 'arcanist')[][] = [
    ['juggernaut', 'berserker'],
    ['berserker', 'fortune'],
    ['fortune', 'arcanist'],
  ];
  const seamCols = [-4.25, 0.0, 4.25];

  // Build Strata 1..9 for all 4 wings (Core on odd rows 1..17, 3 Sub-Options on even rows 2..18)
  for (const cfg of wingConfigs) {
    const { branch, coreCol, optCols } = cfg;
    for (let s = 1; s <= 9; s++) {
      const coreId = `${branch}_s${s}_core`;
      const coreRow = s * 2 - 1;
      const optRow = s * 2;

      const prevParents: string[] =
        s === 1
          ? ['root_0']
          : [
              `${branch}_s${s - 1}_a`,
              `${branch}_s${s - 1}_b`,
              `${branch}_s${s - 1}_c`,
            ];

      // Allow crossing into this stratum's core from any adjacent bridge at stratum s-1
      for (const bSpec of bridgeSpecs) {
        if (bSpec.stratum === s - 1 && seamBranches[bSpec.seam].includes(branch)) {
          prevParents.push(bSpec.id);
        }
      }

      if (branch === 'juggernaut') {
        nodes.push({
          id: coreId,
          branch,
          stratum: s,
          slot: 'core',
          col: coreCol,
          row: coreRow,
          parentIds: prevParents,
          name: jugCoreNames[s - 1],
          summary: `Depth ${s} Bastion milestone fortifying armor plating and maximum vitality.`,
          formulaText: `+${7 * s} Armor · +${9 + s * 2}% Max HP`,
          effect: { flatArmor: 7 * s, maxHpPct: (9 + s * 2) / 100 },
        });
        nodes.push(
          {
            id: `${branch}_s${s}_a`,
            branch,
            stratum: s,
            slot: 'optA',
            col: optCols[0],
            row: optRow,
            parentIds: [coreId],
            name: `Plated Mitigation ${s}`,
            summary: 'Reduces incoming hits by a flat percentage and stacks solid armor.',
            formulaText: `+${2 + Math.floor(s / 3)}% DR · +${9 * s} Armor`,
            effect: { damageReduction: (2 + Math.floor(s / 3)) / 100, flatArmor: 9 * s },
          },
          {
            id: `${branch}_s${s}_b`,
            branch,
            stratum: s,
            slot: 'optB',
            col: optCols[1],
            row: optRow,
            parentIds: [coreId],
            name: `Thorns & Leech ${s}`,
            summary: 'Reflects enemy strikes while siphoning vitality back on every hit.',
            formulaText: `+${14 + s * 3}% Thorns · +${1.5 + s * 0.4}% Lifesteal`,
            effect: { thornsPct: (14 + s * 3) / 100, lifestealPct: (1.5 + s * 0.4) / 100 },
          },
          {
            id: `${branch}_s${s}_c`,
            branch,
            stratum: s,
            slot: 'optC',
            col: optCols[2],
            row: optRow,
            parentIds: [coreId],
            name: `Aegis Barrier ${s}`,
            summary: 'Expands regenerating energy shields and out-of-combat VIT recovery.',
            formulaText: `+${10 + s * 2}% Shield · +${16 + s * 3}% HP Regen`,
            effect: { shieldPctMaxHp: (10 + s * 2) / 100, regenPct: (16 + s * 3) / 100 },
          }
        );
      } else if (branch === 'berserker') {
        nodes.push({
          id: coreId,
          branch,
          stratum: s,
          slot: 'core',
          col: coreCol,
          row: coreRow,
          parentIds: prevParents,
          name: berCoreNames[s - 1],
          summary: `Depth ${s} Berserker milestone escalating physical damage and critical strike chance.`,
          formulaText: `+${11 + s * 3}% Base DMG · +${1 + Math.ceil(s / 3)}% Crit`,
          effect: { damagePct: (11 + s * 3) / 100, critChance: (1 + Math.ceil(s / 3)) / 100 },
        });
        nodes.push(
          {
            id: `${branch}_s${s}_a`,
            branch,
            stratum: s,
            slot: 'optA',
            col: optCols[0],
            row: optRow,
            parentIds: [coreId],
            name: `Lethal Crit ${s}`,
            summary: 'Sharpens critical chance and amplifies critical hit burst.',
            formulaText: `+${2 + Math.floor(s / 3)}% Crit · +${20 + s * 5}% Crit DMG`,
            effect: { critChance: (2 + Math.floor(s / 3)) / 100, critDamage: (20 + s * 5) / 100 },
          },
          {
            id: `${branch}_s${s}_b`,
            branch,
            stratum: s,
            slot: 'optB',
            col: optCols[1],
            row: optRow,
            parentIds: [coreId],
            name: `Frenzied Tempo ${s}`,
            summary: 'Accelerates sword swing rate, marching speed, and stacking Fury.',
            formulaText: `+${6 + s}% Atk Spd · +${4 + Math.floor(s / 2)}% Walk · +1% Fury`,
            effect: {
              attackSpeedPct: (6 + s) / 100,
              moveSpeedPct: (4 + Math.floor(s / 2)) / 100,
              furyPerHit: 0.01,
            },
          },
          {
            id: `${branch}_s${s}_c`,
            branch,
            stratum: s,
            slot: 'optC',
            col: optCols[2],
            row: optRow,
            parentIds: [coreId],
            name: `Cleave & Execute ${s}`,
            summary: 'Splashes melee strikes to nearby enemies and executes weakened bosses.',
            formulaText: `+${11 + s * 2}% Cleave · +${15 + s * 4}% Execute`,
            effect: { cleavePct: (11 + s * 2) / 100, executeBonus: (15 + s * 4) / 100 },
          }
        );
      } else if (branch === 'fortune') {
        nodes.push({
          id: coreId,
          branch,
          stratum: s,
          slot: 'core',
          col: coreCol,
          row: coreRow,
          parentIds: prevParents,
          name: forCoreNames[s - 1],
          summary: `Depth ${s} Fortune milestone multiplying XP gain and chest drop luck.`,
          formulaText: `+${11 + s * 3}% XP · +${9 + s * 2}% Chest Luck`,
          effect: { xpPct: (11 + s * 3) / 100, lootLuckPct: (9 + s * 2) / 100 },
        });
        nodes.push(
          {
            id: `${branch}_s${s}_a`,
            branch,
            stratum: s,
            slot: 'optA',
            col: optCols[0],
            row: optRow,
            parentIds: [coreId],
            name: `Treasure Instinct ${s}`,
            summary: 'Spawns more loot chests and tilts drops toward higher-tier gear.',
            formulaText: `+${10 + s * 2}% Chest Rate · +${10 + s * 2}% Luck`,
            effect: { chestRatePct: (10 + s * 2) / 100, lootLuckPct: (10 + s * 2) / 100 },
          },
          {
            id: `${branch}_s${s}_b`,
            branch,
            stratum: s,
            slot: 'optB',
            col: optCols[1],
            row: optRow,
            parentIds: [coreId],
            name: `Elemental Surge ${s}`,
            summary: 'Unleashes searing fire bursts and chain lightning arcs on sword hits.',
            formulaText: `+${6 + s}% Fire Proc · +${6 + s}% Lightning`,
            effect: { fireProcPct: (6 + s) / 100, lightningProcPct: (6 + s) / 100 },
          },
          {
            id: `${branch}_s${s}_c`,
            branch,
            stratum: s,
            slot: 'optC',
            col: optCols[2],
            row: optRow,
            parentIds: [coreId],
            name: `Astral Windfall ${s}`,
            summary: 'Boosts offline gains, double-XP procs, and Ascension Shard yield.',
            formulaText: `+${12 + s * 3}% Offline · +${9 + s * 2}% Shards · +4% 2x XP`,
            effect: {
              offlineYieldPct: (12 + s * 3) / 100,
              shardYieldPct: (9 + s * 2) / 100,
              doubleXpChance: 0.04,
            },
          }
        );
      } else {
        // Arcanist (Mana & Special Wave Mastery)
        nodes.push({
          id: coreId,
          branch,
          stratum: s,
          slot: 'core',
          col: coreCol,
          row: coreRow,
          parentIds: prevParents,
          name: arcCoreNames[s - 1],
          summary: `Depth ${s} Arcanist milestone expanding Max Mana and Special Wave potency.`,
          formulaText: `+${15 + s * 3}% Max Mana · +${16 + s * 4}% Special DMG`,
          effect: { maxManaPct: (15 + s * 3) / 100, specialDamagePct: (16 + s * 4) / 100 },
        });
        nodes.push(
          {
            id: `${branch}_s${s}_a`,
            branch,
            stratum: s,
            slot: 'optA',
            col: optCols[0],
            row: optRow,
            parentIds: [coreId],
            name: `Deep Mana Pool ${s}`,
            summary: 'Expands total Max Mana to amplify the Special Wave attack multiplier.',
            formulaText: `+${16 + s * 4}% Max Mana · +${11 + s * 2}% Regen`,
            effect: { maxManaPct: (16 + s * 4) / 100, manaRegenPct: (11 + s * 2) / 100 },
          },
          {
            id: `${branch}_s${s}_b`,
            branch,
            stratum: s,
            slot: 'optB',
            col: optCols[1],
            row: optRow,
            parentIds: [coreId],
            name: `Siphon Flow ${s}`,
            summary: 'Generates flat Mana on every sword strike and accelerates gauge fill.',
            formulaText: `+${2 + s} Mana/Hit · +${14 + s * 3}% Regen`,
            effect: { manaOnHit: 2 + s, manaRegenPct: (14 + s * 3) / 100 },
          },
          {
            id: `${branch}_s${s}_c`,
            branch,
            stratum: s,
            slot: 'optC',
            col: optCols[2],
            row: optRow,
            parentIds: [coreId],
            name: `Piercing Wave ${s}`,
            summary:
              'Empowers Special Wave damage, echo casts, and preserves slightly more damage per enemy pierced.',
            formulaText: `+${22 + s * 5}% Wave DMG · +${3 + Math.floor(s / 2)}% Echo · +1.5% Pierce`,
            effect: {
              specialDamagePct: (22 + s * 5) / 100,
              specialEchoChance: (3 + Math.floor(s / 2)) / 100,
              specialCritBonus: 0.03,
              waveRetentionBonus: 0.015,
            },
          }
        );
      }
    }
  }

  // Insert all 15 Cross-Wing Hybrid & Trade-Off Pact Nodes
  for (const b of bridgeSpecs) {
    const [leftB, rightB] = seamBranches[b.seam];
    const row = b.stratum * 2 - 1;
    const parentIds = [
      `${leftB}_s${b.stratum - 1}_c`,
      `${rightB}_s${b.stratum - 1}_a`,
      `${leftB}_s${b.stratum}_core`,
      `${rightB}_s${b.stratum}_core`,
    ];
    nodes.push({
      id: b.id,
      branch: 'hybrid',
      stratum: b.stratum,
      slot: 'bridge',
      col: seamCols[b.seam],
      row,
      parentIds,
      name: b.name,
      summary: b.summary,
      formulaText: b.formulaText,
      isTradeoff: b.isTradeoff,
      effect: b.effect,
    });
  }

  // ROW 19 (THE VERY END): 4 Playstyle Ultimates (12 wing nodes req) + 3 Hybrid Apex Ultimates (8+8 req)
  nodes.push(
    {
      id: 'juggernaut_s10_core',
      branch: 'juggernaut',
      stratum: 10,
      slot: 'ultimate',
      col: -6.5,
      row: 19,
      parentIds: ['juggernaut_s9_a', 'juggernaut_s9_b', 'juggernaut_s9_c'],
      wingRequirements: { juggernaut: 12 },
      name: 'Immortal Bastion',
      isUltimate: true,
      summary:
        'Bastion Ultimate (Req: 12 Bastion nodes): Lethal hits heal 50% Max HP (45s CD) and unleash a 300% Thorns shockwave.',
      formulaText: 'Cheat Death (50% Heal + 300% Thorns) · +12% DR',
      effect: { ultimateId: 'immortal_bastion', damageReduction: 0.12, thornsPct: 0.6 },
    },
    {
      id: 'ult_hybrid_jb',
      branch: 'hybrid',
      stratum: 10,
      slot: 'ultimate',
      col: -4.25,
      row: 19,
      parentIds: ['juggernaut_s9_c', 'berserker_s9_a', 'bridge_s9_jb'],
      wingRequirements: { juggernaut: 8, berserker: 8 },
      name: 'Bloodforged Juggernaut',
      isUltimate: true,
      summary:
        'Hybrid Ultimate (Req: 8 Bastion & 8 Berserker): Merges Bastion endurance with Berserker carnage for relentless sustain.',
      formulaText: '+55% Max HP · +65% Base DMG · +10% Lifesteal · +25% Cleave',
      effect: {
        ultimateId: 'bloodforged_juggernaut',
        maxHpPct: 0.55,
        damagePct: 0.65,
        lifestealPct: 0.1,
        cleavePct: 0.25,
      },
    },
    {
      id: 'berserker_s10_core',
      branch: 'berserker',
      stratum: 10,
      slot: 'ultimate',
      col: -2.0,
      row: 19,
      parentIds: ['berserker_s9_a', 'berserker_s9_b', 'berserker_s9_c'],
      wingRequirements: { berserker: 12 },
      name: 'Cataclysmic Rampage',
      isUltimate: true,
      summary:
        'Berserker Ultimate (Req: 12 Berserker nodes): Every 5th strike gains +1 Crit Tier, 500% cleave, and 6s frenzy.',
      formulaText: '5th Hit: +1 Crit Tier · 500% Cleave + 6s Frenzy · +45% DMG',
      effect: { ultimateId: 'cataclysmic_rampage', damagePct: 0.45, attackSpeedPct: 0.18 },
    },
    {
      id: 'ult_hybrid_bf',
      branch: 'hybrid',
      stratum: 10,
      slot: 'ultimate',
      col: 0.0,
      row: 19,
      parentIds: ['berserker_s9_c', 'fortune_s9_a', 'bridge_s9_bf'],
      wingRequirements: { berserker: 8, fortune: 8 },
      name: 'Golden Warlord',
      isUltimate: true,
      summary:
        'Hybrid Ultimate (Req: 8 Berserker & 8 Fortune): Turns blistering attack speed into overflowing treasure, XP, and shards.',
      formulaText: '+45% Crit DMG · +22% Atk Spd · +80% XP · +50% Luck & Shards',
      effect: {
        ultimateId: 'golden_warlord',
        critDamage: 0.45,
        attackSpeedPct: 0.22,
        xpPct: 0.8,
        lootLuckPct: 0.5,
        shardYieldPct: 0.5,
      },
    },
    {
      id: 'fortune_s10_core',
      branch: 'fortune',
      stratum: 10,
      slot: 'ultimate',
      col: 2.0,
      row: 19,
      parentIds: ['fortune_s9_a', 'fortune_s9_b', 'fortune_s9_c'],
      wingRequirements: { fortune: 12 },
      name: 'Midas Singularity',
      isUltimate: true,
      summary:
        'Fortune Ultimate (Req: 12 Fortune nodes): Chests yield double drops + cosmic shockwave; XP & Shards surge with meteors.',
      formulaText: '2x Chest Drops + Meteors · +150% XP · +80% Shards',
      effect: { ultimateId: 'midas_singularity', xpPct: 1.5, shardYieldPct: 0.8 },
    },
    {
      id: 'ult_hybrid_fa',
      branch: 'hybrid',
      stratum: 10,
      slot: 'ultimate',
      col: 4.25,
      row: 19,
      parentIds: ['fortune_s9_c', 'arcanist_s9_a', 'bridge_s9_fa'],
      wingRequirements: { fortune: 8, arcanist: 8 },
      name: 'Aether Alchemist',
      isUltimate: true,
      summary:
        'Hybrid Ultimate (Req: 8 Fortune & 8 Arcanist): Binds elemental lightning procs with surging Mana waves and shard fortune.',
      formulaText: '+60% Max Mana · +80% Special DMG · +25% Elem Procs · +50% Shards',
      effect: {
        ultimateId: 'aether_alchemist',
        maxManaPct: 0.6,
        specialDamagePct: 0.8,
        fireProcPct: 0.25,
        lightningProcPct: 0.25,
        shardYieldPct: 0.5,
      },
    },
    {
      id: 'arcanist_s10_core',
      branch: 'arcanist',
      stratum: 10,
      slot: 'ultimate',
      col: 6.5,
      row: 19,
      parentIds: ['arcanist_s9_a', 'arcanist_s9_b', 'arcanist_s9_c'],
      wingRequirements: { arcanist: 12 },
      name: 'Astral Supernova',
      isUltimate: true,
      summary:
        'Arcanist Ultimate (Req: 12 Arcanist nodes): Mana Special Wave deals +250% damage, gains +1 Crit Tier, and refunds 35% Mana.',
      formulaText: '+250% Wave DMG · +1 Crit Tier · 35% Mana Refund · +5% Pierce',
      effect: {
        ultimateId: 'astral_supernova',
        specialDamagePct: 2.5,
        maxManaPct: 0.45,
        waveRetentionBonus: 0.05,
      },
    }
  );

  // ROW 21 (INFINITE FINALE): Unlocks ONLY after all 167 preceding constellations are unlocked!
  nodes.push({
    id: APEX_SKILL_ID,
    branch: 'apex',
    stratum: 11,
    slot: 'apex',
    col: 0,
    row: 21,
    parentIds: [
      'juggernaut_s10_core',
      'ult_hybrid_jb',
      'berserker_s10_core',
      'ult_hybrid_bf',
      'fortune_s10_core',
      'ult_hybrid_fa',
      'arcanist_s10_core',
    ],
    requiresAllPrevious: true,
    isInfiniteCapstone: true,
    name: 'Astral Omniscience',
    summary:
      'Infinite Finale (Req: All 167 Constellations): Scales DMG, HP, XP, Shards, Over-Crit, Mana, Waves, Armor, Luck & Offline endlessly. Upgrade with Astral Shards (1.55^Lv) or SP.',
    formulaText: 'Per Lv: ×1.18 DMG/HP · ×1.15 XP/Shards · +4% Crit · +25% CD · +18% Mana · +22% Wave',
    effect: {},
  });

  return nodes;
}

export const SKILL_NODES: SkillNodeDef[] = generateGiganticSkillTree();
export const BASE_SKILL_NODES: SkillNodeDef[] = SKILL_NODES.filter((n) => !n.isInfiniteCapstone);
export const BASE_SKILL_COUNT: number = BASE_SKILL_NODES.length; // 167 base constellations

// ============================================================================
// 27 ASCENSION (PRESTIGE) UPGRADES
// ORDERED STRICTLY:
//   1. FRONT: Capped / Structural Unlocks (Game Speed 1x..100x, Auto-Stat Allocation,
//      Buffed Vanguard Waystone +5/lv, 50M Celestial Auto-Ascension, utility caps)
//   2. BOTTOM: Infinite Late-Game Enhancements (Damage, Attack Speed, Crit, Boss,
//      Mana, Special Wave, HP/Armor, Thorns, XP, Shard Multiplier — NO CAP!)
// ============================================================================

export type RelicCategory = 'temporal' | 'offense' | 'survival' | 'economy';

export interface AscensionRelicDef {
  id: string;
  name: string;
  category: RelicCategory;
  description: string;
  baseCost: number;
  costGrowth: number;
  maxLevel: number | null; // null = Infinite (∞)
  effectPerLevel: string;
}

export const ASCENSION_RELICS: AscensionRelicDef[] = [
  // ================= FRONT: CAPPED & STRUCTURAL UNLOCKS =================
  {
    id: 'chrono_accelerator',
    name: 'Chrono Accelerator',
    category: 'temporal',
    description: 'Permanently unlocks faster simulation speeds step-by-step from 1x up to 100x.',
    baseCost: 2,
    costGrowth: 1.18,
    maxLevel: 99,
    effectPerLevel: '+1x Max Game Speed per level (up to 100x)',
  },
  {
    id: 'auto_scribe',
    name: 'Royal Quartermaster',
    category: 'temporal',
    description:
      'Unlocks automatic even allocation of Stat Points across STR, VIT, DEX, and MNA.',
    baseCost: 5,
    costGrowth: 1,
    maxLevel: 1,
    effectPerLevel: 'Auto-allocates all Stat Points evenly across all 4 core stats',
  },
  {
    id: 'stage_momentum',
    name: 'Vanguard Waystone',
    category: 'temporal',
    description:
      'Amplifies your Power-Scaled Ascension starting stage—granting starting Stat Points and pushing your spawn stage closer to your combat limit.',
    baseCost: 4,
    costGrowth: 1.62,
    maxLevel: 30,
    effectPerLevel: '+4 Starting Stat Pts & Tighter Power-Scaled Start Buffer (up to 97% of PB)',
  },
  {
    id: 'chrono_stride',
    name: 'Chrono Stride',
    category: 'temporal',
    description: 'Permanently accelerates hero marching speed across every stage.',
    baseCost: 3,
    costGrowth: 1.55,
    maxLevel: 20,
    effectPerLevel: '+12% Base Walk Speed per level',
  },
  {
    id: 'ancestral_blade',
    name: 'Ancestral Vault',
    category: 'economy',
    description:
      'Starts every Ascension with extra forged levels on your Bronze Plate & Iron Shortsword.',
    baseCost: 3,
    costGrowth: 1.9,
    maxLevel: 10,
    effectPerLevel: '+1 Starting Forge Level on starter gear',
  },
  {
    id: 'eternal_vault',
    name: 'Eternal Hourglass',
    category: 'temporal',
    description: 'Expands offline progression cap and offline XP efficiency.',
    baseCost: 4,
    costGrowth: 1.85,
    maxLevel: 10,
    effectPerLevel: '+4h Offline Cap & +25% Offline Yield',
  },
  {
    id: 'prodigy_tome',
    name: "Prodigy's Tome",
    category: 'survival',
    description: 'Grants extra core attribute points every time your knight levels up.',
    baseCost: 4,
    costGrowth: 2.1,
    maxLevel: 15,
    effectPerLevel: '+1 Extra Stat Point per Level-Up',
  },
  {
    id: 'skillful_awakening',
    name: 'Skillful Awakening',
    category: 'economy',
    description:
      'Permanently discounts the Astral Shard cost of buying persistent Constellation Skill Points.',
    baseCost: 5,
    costGrowth: 1.95,
    maxLevel: 20,
    effectPerLevel: '-4.5% Skill Point Shard Cost (Multiplicative, up to ~60% off)',
  },
  {
    id: 'deathless_valor',
    name: 'Deathless Valor',
    category: 'survival',
    description: 'Rewards additional bonus Stat Points whenever a Stage is cleared without dying.',
    baseCost: 5,
    costGrowth: 2.0,
    maxLevel: 15,
    effectPerLevel: '+1 Bonus Stat Point per Deathless Clear',
  },
  {
    id: 'cosmic_echo',
    name: 'Cosmic Echo',
    category: 'offense',
    description: 'Grants a chance for the Mana Special Wave to immediately fire a twin echo wave.',
    baseCost: 6,
    costGrowth: 2.0,
    maxLevel: 10,
    effectPerLevel: '+7% Double Special Wave Cast chance',
  },
  {
    id: 'lifesteal_pact',
    name: 'Lifesteal Pact',
    category: 'survival',
    description: 'Heals a permanent percentage of all physical damage dealt.',
    baseCost: 5,
    costGrowth: 1.9,
    maxLevel: 15,
    effectPerLevel: '+2% Permanent Lifesteal per level',
  },
  {
    id: 'gilded_fortune',
    name: 'Gilded Fortune',
    category: 'economy',
    description: 'Higher chest luck for pulling top-tier stage armor plates and swords.',
    baseCost: 3,
    costGrowth: 1.65,
    maxLevel: 25,
    effectPerLevel: '+18% Gear Drop Luck & +12% Chest Spawn',
  },
  {
    id: 'forge_catalyst',
    name: 'Forge Catalyst',
    category: 'economy',
    description: 'Grants a chance for loot chests to award 2 duplicate gear copies at once.',
    baseCost: 4,
    costGrowth: 1.85,
    maxLevel: 12,
    effectPerLevel: '+8% Double Gear Copy drop chance',
  },
  {
    id: 'auto_forge_scribe',
    name: 'Master Forge Automaton',
    category: 'temporal',
    description: 'Permanently empowers duplicate gear forging with bonus global forge strength.',
    baseCost: 6,
    costGrowth: 1.95,
    maxLevel: 10,
    effectPerLevel: '+6% Global Forged Gear Multiplier per level',
  },
  {
    id: 'master_anvil',
    name: "Master Smith's Anvil",
    category: 'economy',
    description: 'Increases the marginal power gained from every +1 sacrificed duplicate.',
    baseCost: 5,
    costGrowth: 1.9,
    maxLevel: 15,
    effectPerLevel: '+8% Bonus Effectiveness on Forged Levels',
  },

  // ================= BOTTOM: INFINITE LATE-GAME ENHANCEMENTS (∞) =================
  {
    id: 'astral_might',
    name: 'Astral Might',
    category: 'offense',
    description: 'Infinitely scales all physical, elemental, and special wave damage.',
    baseCost: 3,
    costGrowth: 1.55,
    maxLevel: null,
    effectPerLevel: '+35% Multiplicative Damage per level (Infinite)',
  },
  {
    id: 'swiftness_aura',
    name: 'Swiftness Aura',
    category: 'offense',
    description: 'Infinitely increases sword swing frequency across all weapons.',
    baseCost: 3,
    costGrowth: 1.58,
    maxLevel: null,
    effectPerLevel: '+10% Attack Speed per level (Infinite)',
  },
  {
    id: 'critical_singularity',
    name: 'Critical Singularity',
    category: 'offense',
    description:
      'Infinitely pushes Crit Rate past 100% into multi-tier Over-Crits (2x, 3x, 5x+) and scales Crit DMG.',
    baseCost: 3,
    costGrowth: 1.6,
    maxLevel: null,
    effectPerLevel: '+2% Crit (Uncapped Over-Crit!) & +30% Crit DMG per level (Infinite)',
  },
  {
    id: 'boss_hunter',
    name: "Boss Hunter's Crest",
    category: 'offense',
    description: 'Infinitely scales execution damage against Mini-Bosses and Stage Bosses.',
    baseCost: 4,
    costGrowth: 1.6,
    maxLevel: null,
    effectPerLevel: '+25% Damage vs Bosses & Mini-Bosses (Infinite)',
  },
  {
    id: 'overload_wave',
    name: 'Overload Wave',
    category: 'offense',
    description: 'Infinitely amplifies the Base Attack × Mana modifier of every Special Wave.',
    baseCost: 4,
    costGrowth: 1.6,
    maxLevel: null,
    effectPerLevel: '+30% Special Wave Multiplier per level (Infinite)',
  },
  {
    id: 'arcane_wellspring',
    name: 'Arcane Wellspring',
    category: 'offense',
    description: 'Infinitely expands maximum Mana capacity and accelerates Mana recharge.',
    baseCost: 3,
    costGrowth: 1.58,
    maxLevel: null,
    effectPerLevel: '+30% Max Mana & +25% Mana Regen (Infinite)',
  },
  {
    id: 'aether_siphon',
    name: 'Aether Siphon',
    category: 'offense',
    description: 'Infinitely increases flat Mana restored on every regular sword hit.',
    baseCost: 4,
    costGrowth: 1.65,
    maxLevel: null,
    effectPerLevel: '+4 Flat Mana restored per sword swing (Infinite)',
  },
  {
    id: 'titans_bloodline',
    name: "Titan's Bloodline",
    category: 'survival',
    description: 'Infinitely bolsters Max HP and flat armor mitigation for deep cosmic stages.',
    baseCost: 3,
    costGrowth: 1.55,
    maxLevel: null,
    effectPerLevel: '+35% Max HP & +25 Flat Armor per level (Infinite)',
  },
  {
    id: 'thorns_eternity',
    name: 'Thorns of Eternity',
    category: 'survival',
    description: 'Infinitely scales reflected damage and recharging Energy Shield capacity.',
    baseCost: 4,
    costGrowth: 1.62,
    maxLevel: null,
    effectPerLevel: '+25% Thorns & +12% Max HP Shield (Infinite)',
  },
  {
    id: 'scholars_constellation',
    name: "Scholar's Constellation",
    category: 'economy',
    description: 'Infinitely multiplies all combat, chest, and offline experience gained.',
    baseCost: 3,
    costGrowth: 1.55,
    maxLevel: null,
    effectPerLevel: '+25% Multiplicative XP per level (Infinite)',
  },
  {
    id: 'astral_harvest',
    name: 'Astral Harvest',
    category: 'economy',
    description:
      'Infinitely multiplies Astral Shards harvested on Ascension to fuel deep Relics and Astral Omniscience.',
    baseCost: 5,
    costGrowth: 1.52,
    maxLevel: null,
    effectPerLevel: '+30% Multiplicative Astral Shards per level (Infinite)',
  },
];

export function getRelicCost(relic: AscensionRelicDef, currentLevel: number): number {
  return Math.floor(relic.baseCost * Math.pow(relic.costGrowth, currentLevel));
}

export function getRelicCostBn(relic: AscensionRelicDef, currentLevel: number): BigNum {
  if (relic.costGrowth <= 1) {
    return bnFloor(bnFromNumber(relic.baseCost));
  }
  return bnFloor(bnMulNum(bnPow(relic.costGrowth, currentLevel), relic.baseCost));
}

export function getRelicBulkCostBn(
  relic: AscensionRelicDef,
  currentLevel: number,
  count: number
): BigNum {
  let total = bnFromNumber(0);
  const safeCount = Math.max(1, Math.floor(count));
  for (let i = 0; i < safeCount; i++) {
    total = bnAdd(total, getRelicCostBn(relic, currentLevel + i));
  }
  return total;
}

// ============================================================================
// PERSISTENT CONSTELLATION SKILL POINT SHARD COST CURVE & DISCOUNT
// ============================================================================

export function getSkillPointDiscountFactor(awakeningLevel: number): number {
  return Math.pow(0.955, Math.max(0, awakeningLevel));
}

export function getSkillPointCostBn(purchasedIndex: number, awakeningLevel: number): BigNum {
  const n = Math.max(0, Math.floor(purchasedIndex));
  const raw = bnAdd(bnMulNum(bnPow(1.145, n), 2), bnFromNumber(1.5 * n));
  const discounted = bnFloor(bnMulNum(raw, getSkillPointDiscountFactor(awakeningLevel)));
  const one = bnFromNumber(1);
  return bnGte(discounted, one) ? discounted : one;
}

export function getSkillPointBulkCostBn(
  purchasedSoFar: number,
  count: number,
  awakeningLevel: number
): BigNum {
  let total = bnFromNumber(0);
  const safeCount = Math.max(1, Math.floor(count));
  for (let i = 0; i < safeCount; i++) {
    total = bnAdd(total, getSkillPointCostBn(purchasedSoFar + i, awakeningLevel));
  }
  return total;
}

// ============================================================================
// INFINITE APEX SKILL ("ASTRAL OMNISCIENCE") SHARD COST CURVE
// Mirrors the Infinite Late-Game Enhancement curve: BaseCost * 1.55^Level
// ============================================================================

export function getApexSkillShardCostBn(currentShardLevel: number): BigNum {
  const safeLv = Number.isFinite(currentShardLevel) ? Math.max(0, Math.floor(currentShardLevel)) : 0;
  return bnFloor(bnMulNum(bnPow(APEX_SKILL_COST_GROWTH, safeLv), APEX_SKILL_BASE_COST));
}

export function getApexSkillShardBulkCostBn(currentShardLevel: number, count: number): BigNum {
  const safeLv = Number.isFinite(currentShardLevel) ? Math.max(0, Math.floor(currentShardLevel)) : 0;
  const safeCount = Number.isFinite(count) ? Math.max(1, Math.floor(count)) : 1;
  let total = bnFromNumber(0);
  for (let i = 0; i < safeCount; i++) {
    total = bnAdd(total, getApexSkillShardCostBn(safeLv + i));
  }
  return total;
}


