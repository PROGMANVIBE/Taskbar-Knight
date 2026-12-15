/**
 * Complete, ready-to-push Godot 4.3+ (GDScript) repository generator for Taskbar Knight 2.0.
 * Synchronized with all 2.0 upgrades:
 * - 100px-tall transparent borderless desktop overlay with Full-Visibility rendering (no Win32 foliage/enemy clipping)
 * - Multi-monitor Display Selector + automatic Win+Shift+Arrow detection & full-width stage resizing
 * - 20 Biomes (rotating every 5 stages across Stages 1-100+) & 82 Biome-Specific Enemies
 * - 10 Armor Plates & 30 Swords (chest-only drops + +0..+50 duplicate-sacrifice overlap forging)
 * - Mana core stat & auto-firing sword-element Special Waves
 * - 168-Node Persistent Constellation Skill Web funded by Astral Shards
 * - 26 Ascension Upgrades including 1x..100x Chrono Accelerator & Power-Scaled Ascension Starts
 * - Unified Single-Window Command Hub with animated Knight Diorama, color-coordinated Vitality/Mana/XP gauges,
 *   STR/VIT/DEX/MNA cards, animated Armory & Forge previews (all 10 armors & 30 swords visible even when unowned),
 *   Constellation Web, Ascension Relics, and Display Settings
 * - Automated Windows .exe GitHub Actions workflow (barichello/godot-ci:4.3)
 */

import JSZip from 'jszip';
import {
  APEX_SKILL_ID,
  ARMOR_TIERS,
  ASCENSION_RELICS,
  BASE_SKILL_COUNT,
  BIOMES,
  ENEMY_ROSTER,
  GIGANTIC_BOSSES,
  SKILL_NODES,
  SWORD_TIERS,
} from '../game/gameData';
import {
  buildArmorThumbCanvasGd,
  buildGearPreviewCanvasGd,
  buildPopupWindowManagerGd,
  buildSkillWebCanvasGd,
  buildSwordThumbCanvasGd,
} from './godotPopupWindowGd';

export interface GodotRepoFile {
  path: string;
  language: 'ini' | 'yaml' | 'gdscript' | 'glsl' | 'markdown' | 'text';
  summary: string;
  content: string;
}

function cssColorToGd(c: string): string {
  const rgba = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/i);
  if (rgba) {
    const r = (Number(rgba[1]) / 255).toFixed(3);
    const g = (Number(rgba[2]) / 255).toFixed(3);
    const b = (Number(rgba[3]) / 255).toFixed(3);
    const a = rgba[4] !== undefined ? Number(rgba[4]).toFixed(3) : '1.0';
    return `Color(${r}, ${g}, ${b}, ${a})`;
  }
  return `Color("${c}")`;
}

function buildSkillTreeGd(): string {
  const entries = SKILL_NODES.map((n) => {
    const parents = n.parentIds.map((p) => `"${p}"`).join(', ');
    const effPairs = Object.entries(n.effect)
      .map(([k, v]) => `"${k}": ${typeof v === 'string' ? `"${v}"` : v}`)
      .join(', ');
    const wingReqPairs = n.wingRequirements
      ? Object.entries(n.wingRequirements)
          .filter(([, v]) => typeof v === 'number' && v > 0)
          .map(([k, v]) => `"${k}": ${v}`)
          .join(', ')
      : '';
    const isApex = Boolean(n.isInfiniteCapstone || n.requiresAllPrevious);
    return `\t"${n.id}": {
\t\t"id": "${n.id}",
\t\t"branch": "${n.branch}",
\t\t"stratum": ${n.stratum},
\t\t"slot": "${n.slot}",
\t\t"col": ${n.col},
\t\t"row": ${n.row},
\t\t"parents": [${parents}],
\t\t"name": "${n.name.replace(/"/g, '\\"')}",
\t\t"summary": "${n.summary.replace(/"/g, '\\"')}",
\t\t"formula": "${n.formulaText.replace(/"/g, '\\"')}",
\t\t"is_ultimate": ${n.isUltimate ? 'true' : 'false'},
\t\t"is_tradeoff": ${n.isTradeoff ? 'true' : 'false'},
\t\t"is_apex": ${isApex ? 'true' : 'false'},
\t\t"wing_req": { ${wingReqPairs} },
\t\t"effect": { ${effPairs} }
\t}`;
  }).join(',\n');

  return `extends Node
## Autoload: SkillTreeData (Taskbar Knight)
## ONE Gigantic Interconnected Skill Web (${SKILL_NODES.length} nodes) with cross-wing Trade-Off Pacts,
## 7 Row-19 Apex Ultimates, and the Infinite Row-21 Finale ("Astral Omniscience").

const APEX_SKILL_ID := "${APEX_SKILL_ID}"
const BASE_SKILL_COUNT := ${BASE_SKILL_COUNT}

const BRANCHES := {
\t"root": { "name": "Origin", "accent": Color("#D99B26") },
\t"juggernaut": { "name": "Bastion Wing", "accent": Color("#60A5FA") },
\t"berserker": { "name": "Berserker Wing", "accent": Color("#F43F5E") },
\t"fortune": { "name": "Fortune Wing", "accent": Color("#D99B26") },
\t"arcanist": { "name": "Arcanist Wing", "accent": Color("#38BDF8") },
\t"hybrid": { "name": "Cross-Wing Pacts", "accent": Color("#C084FC") },
\t"apex": { "name": "Infinite Finale", "accent": Color("#C084FC") }
}

const NODES := {
${entries}
}

func get_branch_nodes(branch_id: String) -> Array:
\tvar result: Array = []
\tfor node_id in NODES.keys():
\t\tvar node: Dictionary = NODES[node_id]
\t\tif node["branch"] == branch_id:
\t\t\tresult.append(node)
\tresult.sort_custom(func(a, b):
\t\tif a["row"] != b["row"]:
\t\t\treturn a["row"] < b["row"]
\t\treturn float(a["col"]) < float(b["col"])
\t)
\treturn result

func get_wing_counts(unlocked_map: Dictionary) -> Dictionary:
\tvar counts := { "juggernaut": 0, "berserker": 0, "fortune": 0, "arcanist": 0 }
\tfor node_id in unlocked_map.keys():
\t\tif not bool(unlocked_map[node_id]) or not NODES.has(node_id):
\t\t\tcontinue
\t\tvar nd: Dictionary = NODES[node_id]
\t\tif bool(nd.get("is_ultimate", false)) or bool(nd.get("is_apex", false)):
\t\t\tcontinue
\t\tvar b := str(nd["branch"])
\t\tif counts.has(b):
\t\t\tcounts[b] = int(counts[b]) + 1
\treturn counts

func get_unlocked_base_count(unlocked_map: Dictionary) -> int:
\tvar count := 0
\tfor node_id in NODES.keys():
\t\tvar nd: Dictionary = NODES[node_id]
\t\tif bool(nd.get("is_apex", false)):
\t\t\tcontinue
\t\tif bool(unlocked_map.get(node_id, false)):
\t\t\tcount += 1
\treturn count

func get_lock_status(node_id: String, unlocked_map: Dictionary, available_points: int, apex_total_lv: int = 0, can_afford_apex_shard: bool = false) -> Dictionary:
\tvar has_pts := available_points > 0
\tif not NODES.has(node_id):
\t\treturn { "unlocked": false, "can_unlock": false, "has_points": has_pts, "has_parent": false, "wing_checks": [], "all_prev_met": false, "base_unlocked": 0 }
\tvar nd: Dictionary = NODES[node_id]
\tif bool(nd.get("is_apex", false)):
\t\tvar base_cnt := get_unlocked_base_count(unlocked_map)
\t\tvar met := base_cnt >= BASE_SKILL_COUNT
\t\treturn {
\t\t\t"unlocked": met and apex_total_lv > 0,
\t\t\t"can_unlock": met and (has_pts or can_afford_apex_shard),
\t\t\t"has_points": has_pts,
\t\t\t"has_parent": met,
\t\t\t"wing_checks": [],
\t\t\t"all_prev_met": met,
\t\t\t"base_unlocked": base_cnt
\t\t}

\tvar unlocked := bool(unlocked_map.get(node_id, false))
\tvar parents: Array = nd["parents"]
\tvar has_parent := parents.is_empty()
\tif not has_parent:
\t\tfor pid in parents:
\t\t\tif bool(unlocked_map.get(pid, false)):
\t\t\t\thas_parent = true
\t\t\t\tbreak

\tvar wing_counts := get_wing_counts(unlocked_map)
\tvar wing_checks: Array = []
\tvar all_wings_met := true
\tvar req_dict: Dictionary = nd.get("wing_req", {})
\tfor wk in req_dict.keys():
\t\tvar req_val := int(req_dict[wk])
\t\tif req_val <= 0:
\t\t\tcontinue
\t\tvar cur_val := int(wing_counts.get(wk, 0))
\t\tvar wmet := cur_val >= req_val
\t\tif not wmet:
\t\t\tall_wings_met = false
\t\twing_checks.append({ "wing": str(wk), "current": cur_val, "required": req_val, "met": wmet })

\treturn {
\t\t"unlocked": unlocked,
\t\t"can_unlock": (not unlocked) and has_pts and has_parent and all_wings_met,
\t\t"has_points": has_pts,
\t\t"has_parent": has_parent,
\t\t"wing_checks": wing_checks,
\t\t"all_prev_met": true,
\t\t"base_unlocked": 0
\t}

func can_unlock(node_id: String, unlocked_map: Dictionary, available_points: int) -> bool:
\tvar st := get_lock_status(node_id, unlocked_map, available_points)
\treturn bool(st["can_unlock"])

func aggregate_effects(unlocked_map: Dictionary) -> Dictionary:
\tvar totals := {
\t\t"flatArmor": 0.0, "damageReduction": 0.0, "thornsPct": 0.0, "lifestealPct": 0.0,
\t\t"shieldPctMaxHp": 0.0, "maxHpPct": 0.0, "regenPct": 0.0, "damagePct": 0.0,
\t\t"critChance": 0.0, "critDamage": 0.0, "attackSpeedPct": 0.0, "moveSpeedPct": 0.0,
\t\t"furyPerHit": 0.0, "executeBonus": 0.0, "cleavePct": 0.0, "xpPct": 0.0,
\t\t"chestRatePct": 0.0, "lootLuckPct": 0.0, "fireProcPct": 0.0, "lightningProcPct": 0.0,
\t\t"offlineYieldPct": 0.0, "shardYieldPct": 0.0, "doubleXpChance": 0.0,
\t\t"maxManaPct": 0.0, "manaRegenPct": 0.0, "manaOnHit": 0.0,
\t\t"specialDamagePct": 0.0, "specialEchoChance": 0.0, "specialCritBonus": 0.0,
\t\t"immortal_bastion": false, "cataclysmic_rampage": false,
\t\t"midas_singularity": false, "astral_supernova": false,
\t\t"bloodforged_juggernaut": false, "golden_warlord": false, "aether_alchemist": false
\t}
\tfor node_id in unlocked_map.keys():
\t\tif not unlocked_map[node_id] or not NODES.has(node_id):
\t\t\tcontinue
\t\tvar nd: Dictionary = NODES[node_id]
\t\tif bool(nd.get("is_apex", false)):
\t\t\tcontinue
\t\tvar eff: Dictionary = nd["effect"]
\t\tfor k in eff.keys():
\t\t\tif k == "ultimateId":
\t\t\t\ttotals[str(eff[k])] = true
\t\t\telif totals.has(k):
\t\t\t\ttotals[k] += float(eff[k])
\treturn totals
`;
}

function buildSpriteFactoryGd(): string {
  const armorArray = ARMOR_TIERS.map(
    (a) =>
      `\t{ "tier": ${a.tier}, "name": "${a.name}", "primary": Color("${a.primary}"), "secondary": Color("${a.secondary}"), "highlight": Color("${a.highlight}"), "visor": Color("${a.visor}"), "cape": Color("${a.cape}"), "min_stage": ${a.minDropStage}, "max_stage": ${a.maxDropStage ?? -1} }`
  ).join(',\n');

  const swordArray = SWORD_TIERS.map(
    (s) =>
      `\t{ "tier": ${s.tier}, "name": "${s.name.replace(/"/g, '\\"')}", "blade": Color("${s.bladeColor}"), "edge": Color("${s.edgeColor}"), "guard": Color("${s.guardColor}"), "hilt": Color("${s.hiltColor}"), "crit": ${s.critBonus}, "aura": "${s.aura}", "aura_primary": Color("${s.auraColor}"), "aura_secondary": Color("${s.auraSecondary}"), "shape": "${s.shape}", "min_stage": ${s.minDropStage}, "max_stage": ${s.maxDropStage ?? -1} }`
  ).join(',\n');

  const biomeArray = BIOMES.map(
    (b) =>
      `\t{ "id": "${b.id}", "name": "${b.name}", "min_stage": ${b.minStage}, "top": Color("${b.topColor}"), "mid": Color("${b.midColor}"), "deep": Color("${b.deepColor}"), "accent": Color("${b.accentColor}"), "leaf": Color("${b.treeLeaf}"), "trunk": Color("${b.treeTrunk}"), "rock": Color("${b.rockColor}"), "rock_hi": Color("${b.rockHighlight}"), "silhouette": ${cssColorToGd(b.silhouetteColor)}, "hud_accent": Color("${b.hudAccent}"), "hud_gradient_from": Color("${b.hudGradientFrom}"), "hud_gradient_to": Color("${b.hudGradientTo}"), "hud_stone_tint": Color("${b.hudStoneTint}"), "hud_desc": "${b.hudDescription.replace(/"/g, '\\"')}" }`
  ).join(',\n');

  const enemyArray = ENEMY_ROSTER.map(
    (e) =>
      `\t{ "id": "${e.id}", "biome_id": "${e.biomeId}", "name": "${e.name}", "ranged": ${e.ranged ? 'true' : 'false'}, "range_px": ${e.rangePx}, "hovering": ${e.hovering ? 'true' : 'false'}, "hp_f": ${e.hpFactor}, "atk_f": ${e.atkFactor}, "xp_f": ${e.xpFactor}, "atk_int": ${e.attackInterval}, "primary": Color("${e.primaryColor}"), "secondary": Color("${e.secondaryColor}"), "accent": Color("${e.accentColor}") }`
  ).join(',\n');

  const giganticBossArray = GIGANTIC_BOSSES.map(
    (b) =>
      `\t{ "id": "${b.id}", "biome_id": "${b.biomeId}", "stage": ${b.milestoneStage}, "name": "${b.name.replace(/"/g, '\\"')}", "title": "${b.title.replace(/"/g, '\\"')}", "signature": "${b.signatureAttackName.replace(/"/g, '\\"')}", "height_px": ${b.heightPx}, "hp_mult": ${b.hpMultiplier}, "atk_mult": ${b.atkMultiplier}, "xp_mult": ${b.xpMultiplier}, "atk_interval": ${b.attackInterval}, "hovering": ${b.hovering ? 'true' : 'false'}, "primary": Color("${b.primaryColor}"), "secondary": Color("${b.secondaryColor}"), "accent": Color("${b.accentColor}"), "glow": Color("${b.glowColor}") }`
  ).join(',\n');

  return `extends Node
## Autoload: SpriteFactory (Taskbar Knight — 100px Detailed Pixel Engine + 200px Gigantic Biome Bosses)
## Generates all ${BIOMES.length} Biomes, ${ARMOR_TIERS.length} Armor Plates (+0..+50 overlap math), ${SWORD_TIERS.length} Swords + Auras,
## Hero SpriteFrames (5 states), ${ENEMY_ROSTER.length} Biome-Specific Enemies, ${GIGANTIC_BOSSES.length} Gigantic Biome Bosses, Loot Chests, and Mana Special Waves.

const MAX_FORGE_LEVEL := 50
const FORGE_TIER_EQUIV := 35.0
const ARMOR_FORGE_STEP := 1.015
const ARMOR_DEF_STEP := 1.016
const SWORD_FORGE_STEP := 1.010

const ARMOR_TIERS: Array = [
${armorArray}
]

const SWORD_TIERS: Array = [
${swordArray}
]

const BIOMES: Array = [
${biomeArray}
]

const ENEMY_ROSTER: Array = [
${enemyArray}
]

const GIGANTIC_BOSSES: Array = [
${giganticBossArray}
]

var _hero_cache: Dictionary = {}
var _sword_cache: Dictionary = {}
var _enemy_cache: Dictionary = {}
var _boss_cache: Dictionary = {}
var _chest_cache: Dictionary = {}
var _tray_icon: ImageTexture = null

func get_biome_for_stage(stage: int) -> Dictionary:
\tvar idx := floori(float(maxi(0, stage - 1)) / 5.0) % BIOMES.size()
\treturn BIOMES[idx]

func is_gigantic_boss_stage(stage: int) -> bool:
\treturn stage >= 10 and (stage % 10) == 0

func get_gigantic_boss_for_stage(stage: int) -> Dictionary:
\tif not is_gigantic_boss_stage(stage):
\t\treturn {}
\tvar biome := get_biome_for_stage(stage)
\tfor b in GIGANTIC_BOSSES:
\t\tif b["biome_id"] == biome["id"]:
\t\t\treturn b
\tvar idx := int(maxi(0, (stage / 10) - 1)) % GIGANTIC_BOSSES.size()
\treturn GIGANTIC_BOSSES[idx]

func get_enemies_for_stage(stage: int) -> Array:
\tvar biome := get_biome_for_stage(stage)
\tvar pool: Array = []
\tfor e in ENEMY_ROSTER:
\t\tif e["biome_id"] == biome["id"]:
\t\t\tpool.append(e)
\treturn pool if not pool.is_empty() else ENEMY_ROSTER.slice(ENEMY_ROSTER.size() - 4)

func get_armor_hp_mult(tier: int, forge_level: float) -> float:
\t# Exact overlap guarantee: Tier T at +50 == Tier T+1 at +15
\treturn pow(ARMOR_FORGE_STEP, FORGE_TIER_EQUIV * float(tier) + forge_level)

func get_armor_defense(tier: int, forge_level: float) -> float:
\treturn round(3.0 * pow(ARMOR_DEF_STEP, FORGE_TIER_EQUIV * float(tier) + forge_level))

func get_sword_dmg_mult(tier: int, forge_level: float) -> float:
\t# Exact overlap guarantee: Sword Tier T at +50 == Sword Tier T+1 at +15
\treturn pow(SWORD_FORGE_STEP, FORGE_TIER_EQUIV * float(tier) + forge_level)

func _fill_rect(img: Image, x: int, y: int, w: int, h: int, col: Color) -> void:
\tfor py in range(maxi(0, y), mini(img.get_height(), y + h)):
\t\tfor px in range(maxi(0, x), mini(img.get_width(), x + w)):
\t\t\timg.set_pixel(px, py, col)

func build_hero_sprite_frames(armor_tier: int) -> SpriteFrames:
\tvar clamped := clampi(armor_tier, 0, ARMOR_TIERS.size() - 1)
\tif _hero_cache.has(clamped):
\t\treturn _hero_cache[clamped]

\tvar pal: Dictionary = ARMOR_TIERS[clamped]
\tvar frames := SpriteFrames.new()
\tif frames.has_animation("default"):
\t\tframes.remove_animation("default")

\tframes.add_animation("idle"); frames.set_animation_speed("idle", 5.0); frames.set_animation_loop("idle", true)
\tfor f in range(4):
\t\tframes.add_frame("idle", _render_knight_frame(pal, -1 if (f == 1 or f == 2) else 0, 0, 0, false, 0, 1.0))

\tframes.add_animation("walk"); frames.set_animation_speed("walk", 9.0); frames.set_animation_loop("walk", true)
\tvar strides := [0, 2, 1, 0, -2, -1]
\tfor f in range(6):
\t\tframes.add_frame("walk", _render_knight_frame(pal, -1 if (f % 3 == 1) else 0, strides[f], -strides[f], false, 0, 1.0))

\tframes.add_animation("attack"); frames.set_animation_speed("attack", 12.0); frames.set_animation_loop("attack", true)
\tfor f in range(5):
\t\tframes.add_frame("attack", _render_knight_frame(pal, 1 if f == 2 else 0, 1, -1, (f == 2 or f == 3), 0, 1.0))

\tframes.add_animation("open_chest"); frames.set_animation_speed("open_chest", 6.0); frames.set_animation_loop("open_chest", true)
\tfor f in range(4):
\t\tframes.add_frame("open_chest", _render_knight_frame(pal, 0, 0, 0, false, 3 if f >= 1 else 1, 1.0))

\tframes.add_animation("death"); frames.set_animation_speed("death", 5.0); frames.set_animation_loop("death", false)
\tfor f in range(5):
\t\tframes.add_frame("death", _render_knight_frame(pal, f * 2, 0, 0, false, f * 2, clampf(1.0 - f * 0.2, 0.15, 1.0)))

\t_hero_cache[clamped] = frames
\treturn frames

func _render_knight_frame(pal: Dictionary, bob_y: int, leg_l: int, leg_r: int, show_smear: bool, kneel: int, alpha: float) -> ImageTexture:
\tvar img := Image.create(24, 24, false, Image.FORMAT_RGBA8)
\timg.fill(Color(0, 0, 0, 0))
\tvar p: Color = pal["primary"]; p.a = alpha
\tvar s: Color = pal["secondary"]; s.a = alpha
\tvar h: Color = pal["highlight"]; h.a = alpha
\tvar v: Color = pal["visor"]; v.a = alpha
\tvar c: Color = pal["cape"]; c.a = alpha
\tvar dark := Color("#0F172A"); dark.a = alpha
\tvar gold := Color("#D99B26"); gold.a = alpha

\tvar y_off := bob_y + kneel
\t_fill_rect(img, 2, 10 + y_off, 3, 9, c)
\t_fill_rect(img, 6 + leg_l, 19, 3, 5, s)
\t_fill_rect(img, 10 + leg_r, 19, 3, 5, p)
\t_fill_rect(img, 6 + leg_l, 23, 4, 1, dark)
\t_fill_rect(img, 10 + leg_r, 23, 4, 1, dark)
\t_fill_rect(img, 5, 11 + y_off, 9, 8, p)
\t_fill_rect(img, 5, 11 + y_off, 2, 8, s)
\t_fill_rect(img, 8, 12 + y_off, 4, 3, h)
\t_fill_rect(img, 5, 18 + y_off, 9, 1, dark)
\t_fill_rect(img, 9, 18 + y_off, 2, 1, gold)
\t_fill_rect(img, 3, 10 + y_off, 5, 4, h)
\t_fill_rect(img, 3, 12 + y_off, 5, 2, s)
\t_fill_rect(img, 6, 4 + y_off, 8, 7, p)
\t_fill_rect(img, 7, 4 + y_off, 5, 2, h)
\t_fill_rect(img, 10, 7 + y_off, 4, 2, v)
\t_fill_rect(img, 7, 1 + y_off, 5, 3, c)
\t_fill_rect(img, 4, 2 + y_off, 4, 2, c)
\tif show_smear:
\t\tvar smear_col := Color(1, 1, 1, 0.88 * alpha)
\t\t_fill_rect(img, 16, 4, 3, 2, smear_col)
\t\t_fill_rect(img, 19, 6, 3, 4, smear_col)
\t\t_fill_rect(img, 20, 10, 3, 5, smear_col)
\t\t_fill_rect(img, 17, 15, 4, 2, smear_col)
\treturn ImageTexture.create_from_image(img)

func build_sword_texture(sword_tier: int) -> ImageTexture:
\tvar clamped := clampi(sword_tier, 0, SWORD_TIERS.size() - 1)
\tif _sword_cache.has(clamped):
\t\treturn _sword_cache[clamped]
\tvar sw: Dictionary = SWORD_TIERS[clamped]
\tvar img := Image.create(24, 12, false, Image.FORMAT_RGBA8)
\timg.fill(Color(0, 0, 0, 0))
\tvar blade: Color = sw["blade"]
\tvar edge: Color = sw["edge"]
\tvar guard: Color = sw["guard"]
\tvar hilt: Color = sw["hilt"]
\tvar sec: Color = sw["aura_secondary"]
\tvar shape: String = sw["shape"]

\t_fill_rect(img, 1, 5, 1, 2, guard)
\t_fill_rect(img, 2, 5, 3, 2, hilt)
\tif shape == "seraphic" or shape == "godslayer" or shape == "eclipse" or shape == "eternity":
\t\t_fill_rect(img, 5, 2, 2, 8, guard)
\t\t_fill_rect(img, 4, 3, 1, 6, sec)
\telif shape == "katana":
\t\t_fill_rect(img, 5, 4, 1, 4, guard)
\telse:
\t\t_fill_rect(img, 5, 3, 2, 6, guard)

\tmatch shape:
\t\t"short":
\t\t\t_fill_rect(img, 7, 5, 7, 2, blade); _fill_rect(img, 7, 5, 6, 1, edge)
\t\t"curved":
\t\t\t_fill_rect(img, 7, 5, 6, 2, blade); _fill_rect(img, 12, 4, 4, 2, edge)
\t\t"katana":
\t\t\t_fill_rect(img, 6, 5, 10, 2, blade); _fill_rect(img, 15, 4, 5, 2, edge)
\t\t"halberd":
\t\t\t_fill_rect(img, 6, 5, 11, 2, hilt); _fill_rect(img, 14, 2, 5, 6, blade); _fill_rect(img, 16, 2, 4, 2, edge)
\t\t"broad":
\t\t\t_fill_rect(img, 7, 4, 9, 3, blade); _fill_rect(img, 7, 4, 8, 1, edge)
\t\t"greatsword":
\t\t\t_fill_rect(img, 7, 4, 12, 3, blade); _fill_rect(img, 7, 4, 11, 1, edge)
\t\t"runic":
\t\t\t_fill_rect(img, 7, 4, 11, 3, blade); _fill_rect(img, 9, 5, 2, 1, sec); _fill_rect(img, 13, 5, 2, 1, sec)
\t\t"cleaver":
\t\t\t_fill_rect(img, 7, 4, 10, 4, blade); _fill_rect(img, 11, 3, 6, 1, edge)
\t\t"seraphic":
\t\t\t_fill_rect(img, 7, 4, 12, 3, blade); _fill_rect(img, 10, 3, 3, 1, guard); _fill_rect(img, 19, 5, 3, 1, Color.WHITE)
\t\t"godslayer":
\t\t\t_fill_rect(img, 7, 4, 14, 4, blade); _fill_rect(img, 10, 5, 3, 1, Color.WHITE); _fill_rect(img, 15, 5, 3, 1, sec); _fill_rect(img, 21, 5, 3, 2, Color.WHITE)
\t\t"eclipse":
\t\t\t_fill_rect(img, 7, 3, 15, 5, blade); _fill_rect(img, 7, 3, 14, 1, edge); _fill_rect(img, 10, 4, 4, 3, Color("#09090B")); _fill_rect(img, 11, 5, 2, 1, sec); _fill_rect(img, 21, 4, 3, 3, edge)
\t\t"eternity":
\t\t\t_fill_rect(img, 7, 3, 12, 2, blade); _fill_rect(img, 7, 7, 12, 2, blade); _fill_rect(img, 7, 5, 10, 2, Color.WHITE); _fill_rect(img, 20, 4, 4, 4, Color.WHITE); _fill_rect(img, 21, 5, 2, 2, edge)
\tvar tex := ImageTexture.create_from_image(img)
\t_sword_cache[clamped] = tex
\treturn tex

func configure_sword_aura_particles(emitter: CPUParticles2D, sword_tier: int) -> void:
\tvar sw: Dictionary = SWORD_TIERS[clampi(sword_tier, 0, SWORD_TIERS.size() - 1)]
\tvar aura: String = sw["aura"]
\tif aura == "none":
\t\temitter.emitting = false
\t\treturn
\temitter.emitting = true
\temitter.amount = 28 if aura == "eternity" else (20 if aura == "astral_god" else 12)
\temitter.lifetime = 0.55
\temitter.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
\temitter.emission_rect_extents = Vector2(9.0, 2.5)
\temitter.color = sw["aura_primary"]
\temitter.scale_amount_min = 1.5
\temitter.scale_amount_max = 2.6
\tmatch aura:
\t\t"fire", "astral_god", "eternity": emitter.gravity = Vector2(0, -35)
\t\t"holy": emitter.gravity = Vector2(0, -10); emitter.orbit_velocity_min = 1.5; emitter.orbit_velocity_max = 2.5
\t\t"demonic", "void": emitter.gravity = Vector2(-8, -16)
\t\t"lightning": emitter.gravity = Vector2.ZERO; emitter.initial_velocity_min = 24.0; emitter.initial_velocity_max = 42.0
\t\t_: emitter.gravity = Vector2(0, -12)

func build_enemy_texture(enemy_id: String, primary: Color, secondary: Color, accent: Color) -> ImageTexture:
\tif _enemy_cache.has(enemy_id):
\t\treturn _enemy_cache[enemy_id]
\tvar img := Image.create(24, 24, false, Image.FORMAT_RGBA8)
\timg.fill(Color(0, 0, 0, 0))
\tvar dark := Color("#0F172A")
\tmatch enemy_id:
\t\t"rabbit":
\t\t\t_fill_rect(img, 6, 13, 11, 8, primary); _fill_rect(img, 5, 18, 3, 3, secondary)
\t\t\t_fill_rect(img, 16, 17, 3, 3, Color.WHITE) # fluffy tail
\t\t\t_fill_rect(img, 7, 7, 3, 6, primary); _fill_rect(img, 11, 7, 3, 6, primary)
\t\t\t_fill_rect(img, 8, 8, 1, 4, accent); _fill_rect(img, 12, 8, 1, 4, accent)
\t\t\t_fill_rect(img, 8, 15, 2, 2, dark); _fill_rect(img, 6, 21, 4, 3, secondary); _fill_rect(img, 13, 21, 4, 3, secondary)
\t\t"meadow_slime":
\t\t\t_fill_rect(img, 4, 13, 16, 10, secondary); _fill_rect(img, 5, 11, 14, 10, primary)
\t\t\t_fill_rect(img, 7, 9, 10, 4, primary); _fill_rect(img, 7, 11, 4, 2, accent)
\t\t\t_fill_rect(img, 7, 15, 2, 3, dark); _fill_rect(img, 12, 15, 2, 3, dark)
\t\t"boar":
\t\t\t_fill_rect(img, 5, 11, 14, 9, primary); _fill_rect(img, 2, 13, 5, 6, secondary)
\t\t\t_fill_rect(img, 1, 16, 3, 2, accent); _fill_rect(img, 7, 9, 8, 3, secondary)
\t\t\t_fill_rect(img, 4, 14, 2, 2, Color("#EF4444")); _fill_rect(img, 6, 20, 3, 4, dark); _fill_rect(img, 15, 20, 3, 4, dark)
\t\t"timber_wolf":
\t\t\t_fill_rect(img, 6, 12, 13, 7, primary); _fill_rect(img, 3, 9, 6, 6, primary)
\t\t\t_fill_rect(img, 4, 6, 2, 3, secondary); _fill_rect(img, 7, 6, 2, 3, secondary)
\t\t\t_fill_rect(img, 18, 11, 4, 3, secondary); _fill_rect(img, 4, 11, 2, 2, accent)
\t\t\t_fill_rect(img, 7, 19, 3, 5, secondary); _fill_rect(img, 15, 19, 3, 5, secondary)
\t\t"bear":
\t\t\t_fill_rect(img, 4, 7, 15, 13, primary); _fill_rect(img, 5, 4, 11, 6, primary)
\t\t\t_fill_rect(img, 4, 3, 3, 3, secondary); _fill_rect(img, 14, 3, 3, 3, secondary)
\t\t\t_fill_rect(img, 5, 7, 5, 3, accent); _fill_rect(img, 6, 6, 2, 1, dark)
\t\t\t_fill_rect(img, 5, 20, 5, 4, secondary); _fill_rect(img, 14, 20, 5, 4, secondary)
\t\t"ancient_dragon", "sky_leviathan", "crystal_hydra":
\t\t\t_fill_rect(img, 9, 2, 12, 8, secondary); _fill_rect(img, 3, 8, 7, 5, primary); _fill_rect(img, 8, 10, 12, 9, primary); _fill_rect(img, 9, 13, 10, 4, accent); _fill_rect(img, 5, 9, 2, 2, Color.WHITE)
\t\t"spore_crawler", "toadstool_brute", "blight_myconid":
\t\t\t_fill_rect(img, 3, 4, 18, 6, primary); _fill_rect(img, 5, 2, 14, 3, secondary); _fill_rect(img, 6, 5, 3, 2, accent); _fill_rect(img, 14, 5, 3, 2, accent); _fill_rect(img, 7, 10, 10, 10, secondary); _fill_rect(img, 7, 20, 4, 4, primary); _fill_rect(img, 13, 20, 4, 4, primary)
\t\t"helios_colossus", "supernova_titan", "nebula_golem", "rot_behemoth", "amethyst_sentinel":
\t\t\t_fill_rect(img, 4, 3, 16, 15, primary); _fill_rect(img, 6, 1, 12, 3, accent); _fill_rect(img, 8, 8, 8, 4, Color.WHITE); _fill_rect(img, 5, 18, 5, 6, secondary); _fill_rect(img, 14, 18, 5, 6, secondary)
\t\t"astral_god", "cosmic_seraph", "astral_watcher", "aeon_archon", "eternal_monarch":
\t\t\t_fill_rect(img, 7, 3, 10, 14, secondary); _fill_rect(img, 8, 4, 8, 12, primary); _fill_rect(img, 9, 7, 6, 3, Color.WHITE); _fill_rect(img, 4, 10, 16, 1, accent)
\t\t_:
\t\t\t_fill_rect(img, 6, 6, 10, 7, primary); _fill_rect(img, 5, 13, 12, 7, secondary); _fill_rect(img, 7, 8, 2, 2, accent); _fill_rect(img, 11, 8, 2, 2, accent); _fill_rect(img, 6, 20, 4, 4, dark); _fill_rect(img, 13, 20, 4, 4, dark)
\tvar tex := ImageTexture.create_from_image(img)
\t_enemy_cache[enemy_id] = tex
\treturn tex

func build_gigantic_boss_texture(boss_id: String, primary: Color, secondary: Color, accent: Color, glow: Color) -> ImageTexture:
\tif _boss_cache.has(boss_id):
\t\treturn _boss_cache[boss_id]
\tvar img := Image.create(48, 60, false, Image.FORMAT_RGBA8)
\timg.fill(Color(0, 0, 0, 0))
\tvar dark := Color("#090C12")
\tmatch boss_id:
\t\t"elder_briar_colossus":
\t\t\t# Ancient Treant Colossus: twisted roots, mossy canopy, glowing runic heart, gnarled fists
\t\t\t_fill_rect(img, 8, 52, 10, 8, primary); _fill_rect(img, 30, 52, 10, 8, primary)
\t\t\t_fill_rect(img, 14, 24, 20, 30, primary); _fill_rect(img, 17, 26, 14, 24, secondary)
\t\t\t_fill_rect(img, 6, 6, 36, 16, secondary); _fill_rect(img, 10, 2, 28, 8, accent)
\t\t\t_fill_rect(img, 4, 24, 10, 22, primary); _fill_rect(img, 34, 24, 10, 22, primary)
\t\t\t_fill_rect(img, 20, 32, 8, 8, glow); _fill_rect(img, 17, 22, 4, 3, glow); _fill_rect(img, 27, 22, 4, 3, glow)
\t\t"ossuary_dread_titan":
\t\t\t# Colossal Bone Lich-King: tattered shroud, ribcage cage, horned skull crown, necromantic scythe
\t\t\t_fill_rect(img, 12, 22, 24, 38, secondary); _fill_rect(img, 15, 24, 18, 22, primary)
\t\t\tfor r in range(4):
\t\t\t\t_fill_rect(img, 16, 28 + r * 5, 16, 2, dark)
\t\t\t_fill_rect(img, 16, 8, 16, 14, primary); _fill_rect(img, 14, 3, 4, 7, accent); _fill_rect(img, 30, 3, 4, 7, accent)
\t\t\t_fill_rect(img, 18, 13, 4, 3, glow); _fill_rect(img, 26, 13, 4, 3, glow)
\t\t\t_fill_rect(img, 4, 14, 3, 44, primary); _fill_rect(img, 2, 8, 13, 5, glow)
\t\t"abyssal_kraken_sovereign":
\t\t\t# Abyssal Coral Kraken: domed mantle, coral spires, glowing eyes, sweeping tentacles
\t\t\t_fill_rect(img, 12, 6, 24, 24, primary); _fill_rect(img, 16, 2, 16, 8, secondary)
\t\t\t_fill_rect(img, 10, 4, 4, 10, accent); _fill_rect(img, 34, 4, 4, 10, accent)
\t\t\t_fill_rect(img, 15, 20, 5, 4, glow); _fill_rect(img, 28, 20, 5, 4, glow)
\t\t\t_fill_rect(img, 6, 30, 8, 28, primary); _fill_rect(img, 16, 30, 7, 30, secondary)
\t\t\t_fill_rect(img, 25, 30, 7, 30, secondary); _fill_rect(img, 34, 30, 8, 28, primary)
\t\t\t_fill_rect(img, 8, 36, 3, 3, accent); _fill_rect(img, 37, 42, 3, 3, accent)
\t\t"chronogear_behemoth":
\t\t\t# Brass Foundry Mech: smokestacks, furnace core, giant piston gauntlets, cog shoulders
\t\t\t_fill_rect(img, 10, 2, 5, 14, secondary); _fill_rect(img, 33, 2, 5, 14, secondary)
\t\t\t_fill_rect(img, 12, 14, 24, 30, primary); _fill_rect(img, 16, 22, 16, 14, dark)
\t\t\t_fill_rect(img, 18, 24, 12, 10, glow); _fill_rect(img, 20, 26, 8, 6, accent)
\t\t\t_fill_rect(img, 3, 18, 10, 26, secondary); _fill_rect(img, 35, 18, 10, 26, secondary)
\t\t\t_fill_rect(img, 12, 44, 10, 16, secondary); _fill_rect(img, 26, 44, 10, 16, secondary)
\t\t\t_fill_rect(img, 18, 15, 12, 4, accent)
\t\t"celestial_seraph_archon":
\t\t\t# Astral Seraph Archon: golden halo ring, 6 splayed starlight wings, floating armored core
\t\t\t_fill_rect(img, 14, 2, 20, 3, accent); _fill_rect(img, 12, 5, 3, 8, accent); _fill_rect(img, 33, 5, 3, 8, accent)
\t\t\t_fill_rect(img, 2, 12, 14, 10, glow); _fill_rect(img, 32, 12, 14, 10, glow)
\t\t\t_fill_rect(img, 4, 25, 12, 10, accent); _fill_rect(img, 32, 25, 12, 10, accent)
\t\t\t_fill_rect(img, 17, 10, 14, 38, secondary); _fill_rect(img, 19, 12, 10, 30, primary)
\t\t\t_fill_rect(img, 20, 16, 8, 4, Color.WHITE); _fill_rect(img, 21, 26, 6, 10, glow)
\t\t"prismatic_geode_wyrm":
\t\t\t# Shattered Prism Leviathan: coiled crystal serpent body, horned prism head, dorsal shards
\t\t\t_fill_rect(img, 10, 44, 30, 16, secondary); _fill_rect(img, 16, 26, 22, 22, primary)
\t\t\t_fill_rect(img, 8, 10, 22, 16, primary); _fill_rect(img, 12, 4, 5, 10, accent); _fill_rect(img, 22, 2, 5, 12, glow)
\t\t\t_fill_rect(img, 36, 22, 6, 14, accent); _fill_rect(img, 38, 38, 6, 12, glow)
\t\t\t_fill_rect(img, 11, 16, 5, 3, Color.WHITE); _fill_rect(img, 14, 32, 14, 8, glow)
\t\t"pestilence_hydra_sovereign":
\t\t\t# Blightmire 3-Headed Hydra: bloated swamp torso + 3 serpentine necks & glowing venom jaws
\t\t\t_fill_rect(img, 10, 34, 28, 26, primary); _fill_rect(img, 14, 38, 20, 18, secondary)
\t\t\t_fill_rect(img, 6, 12, 10, 24, primary); _fill_rect(img, 4, 10, 12, 8, secondary); _fill_rect(img, 6, 13, 4, 3, glow)
\t\t\t_fill_rect(img, 19, 4, 10, 32, primary); _fill_rect(img, 17, 2, 14, 9, secondary); _fill_rect(img, 19, 6, 4, 3, glow)
\t\t\t_fill_rect(img, 32, 14, 10, 22, primary); _fill_rect(img, 32, 12, 12, 8, secondary); _fill_rect(img, 34, 15, 4, 3, glow)
\t\t\t_fill_rect(img, 18, 44, 12, 6, accent)
\t\t"bloodmoon_nosferatu_lord":
\t\t\t# Crimson Vampire Sovereign: giant bat-wing cape, crimson blood-moon halo, spiked cuirass
\t\t\t_fill_rect(img, 14, 2, 20, 18, glow); _fill_rect(img, 17, 5, 14, 12, primary)
\t\t\t_fill_rect(img, 2, 14, 14, 32, secondary); _fill_rect(img, 32, 14, 14, 32, secondary)
\t\t\t_fill_rect(img, 14, 18, 20, 40, secondary); _fill_rect(img, 17, 20, 14, 26, primary)
\t\t\t_fill_rect(img, 18, 10, 12, 10, Color("#F1F5F9")); _fill_rect(img, 20, 14, 3, 2, glow); _fill_rect(img, 26, 14, 3, 2, glow)
\t\t\t_fill_rect(img, 20, 26, 8, 8, accent)
\t\t"temporal_pendulum_colossus":
\t\t\t# Hourglass Time Titan: floating hourglass chest, brass rings, swinging pendulum blade
\t\t\t_fill_rect(img, 10, 4, 28, 4, primary); _fill_rect(img, 10, 52, 28, 4, primary)
\t\t\t_fill_rect(img, 14, 8, 20, 16, secondary); _fill_rect(img, 18, 12, 12, 10, accent)
\t\t\t_fill_rect(img, 21, 24, 6, 8, glow)
\t\t\t_fill_rect(img, 14, 32, 20, 20, secondary); _fill_rect(img, 18, 38, 12, 12, glow)
\t\t\t_fill_rect(img, 4, 16, 6, 30, primary); _fill_rect(img, 38, 16, 6, 30, primary)
\t\t\t_fill_rect(img, 2, 42, 12, 6, accent)
\t\t_:
\t\t\t# Eternal Eclipse Sovereign: dark solar eclipse corona halo, obsidian armor, twin cosmic blades
\t\t\t_fill_rect(img, 12, 2, 24, 24, glow); _fill_rect(img, 15, 5, 18, 18, dark)
\t\t\t_fill_rect(img, 18, 8, 12, 12, secondary); _fill_rect(img, 20, 12, 8, 3, accent)
\t\t\t_fill_rect(img, 4, 20, 10, 32, secondary); _fill_rect(img, 34, 20, 10, 32, secondary)
\t\t\t_fill_rect(img, 14, 24, 20, 34, primary); _fill_rect(img, 17, 26, 14, 26, dark)
\t\t\t_fill_rect(img, 20, 30, 8, 14, glow); _fill_rect(img, 22, 32, 4, 10, Color.WHITE)
\t\t\t_fill_rect(img, 2, 36, 14, 4, accent); _fill_rect(img, 32, 36, 14, 4, accent)
\tvar tex := ImageTexture.create_from_image(img)
\t_boss_cache[boss_id] = tex
\treturn tex

func build_chest_texture(gilded: bool, opened: bool) -> ImageTexture:
\tvar key := "%s_%s" % ["gilded" if gilded else "wood", "open" if opened else "closed"]
\tif _chest_cache.has(key):
\t\treturn _chest_cache[key]
\tvar img := Image.create(16, 16, false, Image.FORMAT_RGBA8)
\timg.fill(Color(0, 0, 0, 0))
\tvar body := Color("#D99B26") if gilded else Color("#8C5327")
\tvar shade := Color("#A16207") if gilded else Color("#6B3B18")
\tvar trim := Color("#FEF08A") if gilded else Color("#D99B26")
\tvar dark := Color("#451A03") if gilded else Color("#3B1E0A")
\tvar gold_hi := Color("#FEF9C3")
\t# Crisp dark outline & chest base
\t_fill_rect(img, 1, 7, 14, 9, dark)
\t_fill_rect(img, 2, 8, 12, 7, body)
\t_fill_rect(img, 2, 13, 12, 2, shade)
\t# Metal trim straps & center clasp
\t_fill_rect(img, 2, 8, 2, 7, trim)
\t_fill_rect(img, 12, 8, 2, 7, trim)
\t_fill_rect(img, 2, 10, 12, 1, dark)
\t_fill_rect(img, 7, 9, 2, 3, trim)
\t_fill_rect(img, 7, 10, 2, 1, gold_hi)
\tif opened:
\t\t# Lifted arched lid + overflowing gold treasure glint
\t\t_fill_rect(img, 1, 2, 14, 5, dark)
\t\t_fill_rect(img, 2, 3, 12, 3, shade)
\t\t_fill_rect(img, 3, 3, 10, 1, trim)
\t\t_fill_rect(img, 3, 6, 10, 2, Color("#F59E0B"))
\t\t_fill_rect(img, 4, 6, 3, 1, gold_hi)
\t\t_fill_rect(img, 9, 6, 3, 1, trim)
\telse:
\t\t# Closed arched lid
\t\t_fill_rect(img, 2, 5, 12, 3, dark)
\t\t_fill_rect(img, 3, 6, 10, 2, body)
\t\t_fill_rect(img, 3, 6, 10, 1, trim)
\t\t_fill_rect(img, 7, 7, 2, 2, trim)
\tvar tex := ImageTexture.create_from_image(img)
\t_chest_cache[key] = tex
\treturn tex

func build_tray_icon_texture() -> ImageTexture:
\tif _tray_icon != null:
\t\treturn _tray_icon
\tvar img := Image.create(24, 24, false, Image.FORMAT_RGBA8)
\timg.fill(Color(0, 0, 0, 0))
\t_fill_rect(img, 2, 2, 20, 20, Color("#0E131B"))
\t_fill_rect(img, 2, 2, 20, 2, Color("#D99B26"))
\t_fill_rect(img, 2, 20, 20, 2, Color("#D99B26"))
\t_fill_rect(img, 2, 2, 2, 20, Color("#D99B26"))
\t_fill_rect(img, 20, 2, 2, 20, Color("#D99B26"))
\t# Knight plume & helmet
\t_fill_rect(img, 8, 4, 7, 3, Color("#EF4444"))
\t_fill_rect(img, 6, 7, 11, 8, Color("#F0B849"))
\t_fill_rect(img, 10, 10, 7, 2, Color("#1E293B"))
\t_fill_rect(img, 6, 15, 11, 5, Color("#CD7F32"))
\t_fill_rect(img, 17, 11, 2, 7, Color("#E2E8F0"))
\t_tray_icon = ImageTexture.create_from_image(img)
\treturn _tray_icon
`;
}

function buildRelicListGd(): string {
  return ASCENSION_RELICS.map(
    (r) =>
      `\t"${r.id}": { "name": "${r.name.replace(/"/g, '\\"')}", "desc": "${r.description.replace(/"/g, '\\"')}", "effect": "${r.effectPerLevel.replace(/"/g, '\\"')}", "cat": "${r.category}", "base": ${r.baseCost}, "growth": ${r.costGrowth}, "max": ${r.maxLevel ?? -1} }`
  ).join(',\n');
}

export function getGodotProjectFiles(): GodotRepoFile[] {
  return [
    {
      path: 'project.godot',
      language: 'ini',
      summary: 'Godot 4.3 manifest configured for a 100px-tall transparent, borderless, multi-monitor resizable desktop overlay with crisp nearest-neighbor pixel filtering.',
      content: `; Engine configuration file.
; Taskbar Knight 2.0 — 100px Windows Desktop Overlay Idle RPG (Godot 4.3+)

config_version=5

[application]

config/name="Taskbar Knight"
config/description="100px-tall transparent Windows desktop idle RPG overlay with multi-monitor auto-width docking, ${BIOMES.length} biomes, ${ENEMY_ROSTER.length} biome enemies, ${SWORD_TIERS.length} swords, decaying Mana Special waves, ${SKILL_NODES.length}-node persistent skill web, ${ASCENSION_RELICS.length} Ascension relics, Power-Scaled Ascension, and +50 gear forging."
run/main_scene="res://scenes/Main.tscn"
config/features=PackedStringArray("4.3", "GL Compatibility")
config/icon=""

[autoload]

BigNumber="*res://scripts/BigNumber.gd"
SkillTreeData="*res://scripts/SkillTreeData.gd"
SpriteFactory="*res://scripts/SpriteFactory.gd"
SaveSystem="*res://scripts/SaveSystem.gd"
GameEngine="*res://scripts/GameEngine.gd"

[display]

window/size/viewport_width=1920
window/size/viewport_height=100
window/size/resizable=true
window/size/borderless=true
window/size/always_on_top=true
window/size/transparent=true
window/per_pixel_transparency/allowed=true
window/stretch/mode="disabled"
window/subwindows/embed_subwindows=false

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
viewport/transparent_background=true
environment/defaults/default_clear_color=Color(0, 0, 0, 0)
textures/canvas_textures/default_texture_filter=0
`,
    },
    {
      path: 'export_presets.cfg',
      language: 'ini',
      summary: 'Windows Desktop export preset with embedded PCK for standalone TaskbarKnight.exe CI builds.',
      content: `[preset.0]

name="Windows Desktop"
platform="Windows Desktop"
runnable=true
advanced_options=false
dedicated_server=false
custom_features=""
export_filter="all_resources"
include_filter=""
exclude_filter=""
export_path="build/windows/TaskbarKnight.exe"
encryption_include_filters=""
encryption_exclude_filters=""
encrypt_pck=false
encrypt_directory=false

[preset.0.options]

custom_template/debug=""
custom_template/release=""
debug/export_console_wrapper=0
binary_format/embed_pck=true
texture_format/s3tc_bptc=true
texture_format/etc2_astc=false
binary_format/architecture="x86_64"
codesign/enable=false
application/modify_resources=false
application/icon=""
application/console_wrapper_icon=""
application/icon_interpolation=4
application/file_version="2.0.0.0"
application/product_version="2.0.0.0"
application/company_name="Taskbar Knight"
application/product_name="Taskbar Knight"
application/file_description="100px Transparent Windows Desktop Idle RPG Overlay"
application/copyright=""
application/trademarks=""
application/export_angle=0
ssh_remote_deploy/enabled=false
`,
    },
    {
      path: '.github/workflows/build.yml',
      language: 'yaml',
      summary: 'GitHub Actions workflow using barichello/godot-ci:4.3 to automatically build TaskbarKnight.exe and attach it to GitHub Releases.',
      content: `name: Build Taskbar Knight 2.0 (Windows EXE)

on:
  release:
    types: [published]
  push:
    branches: [ "main", "master" ]
  pull_request:
    branches: [ "main", "master" ]
  workflow_dispatch:
    inputs:
      release_tag:
        description: 'Release tag to attach TaskbarKnight.exe to (e.g. v1.2.0, or "latest"; leave blank to skip attaching)'
        required: false
        default: ''
        type: string

permissions:
  contents: read

jobs:
  export-windows:
    name: Export Windows Desktop (.exe)
    runs-on: ubuntu-24.04
    container:
      image: barichello/godot-ci:4.3

    steps:
      - name: Checkout Repository
        uses: actions/checkout@v6
        with:
          lfs: true

      - name: Setup Godot 4.3 Export Templates
        run: |
          mkdir -v -p ~/.local/share/godot/export_templates/
          if [ ! -d ~/.local/share/godot/export_templates/4.3.stable ]; then
            cp -r /root/.local/share/godot/export_templates/4.3.stable ~/.local/share/godot/export_templates/
          fi

      - name: Create Build Output Directory
        run: mkdir -v -p build/windows

      - name: Validate GDScript Compilation (Fail on Parse Errors)
        run: |
          godot --headless --import --quit > godot_import.log 2>&1 || true
          cat godot_import.log
          godot --headless --quit > godot_check.log 2>&1 || true
          cat godot_check.log
          if grep -Eq "Parse Error|SCRIPT ERROR|Failed to load script" godot_import.log godot_check.log; then
            echo "GDScript parse/compile error detected! Aborting export."
            exit 1
          fi

      - name: Export Standalone Windows Executable (Embedded PCK)
        run: |
          godot --headless --verbose --export-release "Windows Desktop" build/windows/TaskbarKnight.exe
          test -s build/windows/TaskbarKnight.exe

      - name: Upload Windows Build Artifact
        uses: actions/upload-artifact@v6
        with:
          name: TaskbarKnight-Windows-x64
          path: build/windows/TaskbarKnight.exe
          retention-days: 30

  attach-to-release:
    name: Attach Executable to GitHub Release
    needs: export-windows
    if: github.event_name == 'release' || (github.event_name == 'workflow_dispatch' && inputs.release_tag != '')
    runs-on: ubuntu-latest
    permissions:
      contents: write

    steps:
      - name: Download Windows Build Artifact
        uses: actions/download-artifact@v7
        with:
          name: TaskbarKnight-Windows-x64
          path: release-assets

      - name: Stage Executable for Release Upload
        run: |
          find release-assets -type f -name 'TaskbarKnight.exe' -exec cp {} ./TaskbarKnight.exe \\;
          ls -lh ./TaskbarKnight.exe

      - name: Attach TaskbarKnight.exe to GitHub Release
        env:
          GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
          RELEASE_TAG: \${{ github.event_name == 'release' && github.event.release.tag_name || inputs.release_tag }}
        run: |
          TAG="\${RELEASE_TAG#"\${RELEASE_TAG%%[![:space:]]*}"}"
          TAG="\${TAG%"\${TAG##*[![:space:]]}"}"
          if [ -z "\$TAG" ]; then
            echo "No release tag provided; skipping release attachment."
            exit 0
          fi
          if [ "\${TAG,,}" = "latest" ]; then
            TAG="\$(gh release view --repo "\$GITHUB_REPOSITORY" --json tagName --jq '.tagName')"
            echo "Resolved 'latest' to release tag: \$TAG"
          fi
          if ! gh release view "\$TAG" --repo "\$GITHUB_REPOSITORY" >/dev/null 2>&1; then
            echo "Error: Release '\$TAG' not found in \$GITHUB_REPOSITORY. Available releases:"
            gh release list --repo "\$GITHUB_REPOSITORY" --limit 10
            exit 1
          fi
          gh release upload "\$TAG" ./TaskbarKnight.exe --repo "\$GITHUB_REPOSITORY" --clobber
          echo "Successfully attached TaskbarKnight.exe to release \$TAG."
`,
    },
    {
      path: 'scenes/Main.tscn',
      language: 'ini',
      summary: 'Root Godot 4.3 scene for the 100px overlay mounting scaled HeroSprite (1.65x), SwordAura shader, particles, and unified PopupWindowManager.',
      content: `[gd_scene load_steps=5 format=3 uid="uid://taskbarknightmain"]

[ext_resource type="Script" path="res://scripts/OverlayManager.gd" id="1_overlay"]
[ext_resource type="Shader" path="res://shaders/sword_aura.gdshader" id="2_shader"]
[ext_resource type="Script" path="res://scripts/PopupWindowManager.gd" id="3_popup"]

[sub_resource type="ShaderMaterial" id="ShaderMaterial_sword"]
shader = ExtResource("2_shader")
shader_parameter/aura_mode = 0
shader_parameter/aura_color = Color(1, 0.5, 0.1, 1)
shader_parameter/aura_secondary = Color(1, 0.9, 0.3, 1)

[node name="Main" type="Node2D"]
script = ExtResource("1_overlay")

[node name="ActorLayer" type="Node2D" parent="."]

[node name="HeroSprite" type="AnimatedSprite2D" parent="ActorLayer"]
position = Vector2(20, 64)
scale = Vector2(1.65, 1.65)
centered = true

[node name="SwordPivot" type="Node2D" parent="ActorLayer/HeroSprite"]
position = Vector2(5, 2)

[node name="SwordSprite" type="Sprite2D" parent="ActorLayer/HeroSprite/SwordPivot"]
material = SubResource("ShaderMaterial_sword")
offset = Vector2(6, 0)

[node name="SwordAuraParticles" type="CPUParticles2D" parent="ActorLayer/HeroSprite/SwordPivot"]
position = Vector2(7, 0)
emitting = false
amount = 14
lifetime = 0.55

[node name="PopupWindowManager" type="Node" parent="."]
script = ExtResource("3_popup")
`,
    },
    {
      path: 'scripts/OverlayManager.gd',
      language: 'gdscript',
      summary: `Multi-monitor 100px desktop overlay (expanding up to 200px exclusively for every 10th-stage Gigantic Biome Boss) with Win+Shift+Arrow auto-width detection, Full-Visibility rendering, ${BIOMES.length} parallax biomes, and unified popup trigger.`,
      content: `extends Node2D
## Root OverlayManager (Taskbar Knight 2.0 — 100px Standard / 200px Boss-Only Height)
## - Docks flush above the Windows taskbar on ANY chosen monitor and resizes width to match that monitor.
## - Expands smoothly from 100px to 200px ONLY on every 10th stage to house the towering Gigantic Biome Boss,
##   while keeping the ground, scenery, knight, and regular enemies strictly in the bottom 100px band.

const BASE_OVERLAY_HEIGHT: int = 100
const BOSS_OVERLAY_HEIGHT: int = 200
const GROUND_HEIGHT: int = 16

@onready var hero_sprite: AnimatedSprite2D = $ActorLayer/HeroSprite
@onready var sword_pivot: Node2D = $ActorLayer/HeroSprite/SwordPivot
@onready var sword_sprite: Sprite2D = $ActorLayer/HeroSprite/SwordPivot/SwordSprite
@onready var sword_particles: CPUParticles2D = $ActorLayer/HeroSprite/SwordPivot/SwordAuraParticles
@onready var popup_manager: Node = $PopupWindowManager

var _docked_screen: int = -1
var _last_usable_rect: Rect2i = Rect2i()
var _screen_width: int = 1920
var _overlay_height: int = BASE_OVERLAY_HEIGHT
var _hover_time: float = 0.0
var _last_armor_tier: int = -1
var _last_sword_tier: int = -1
var _move_cooldown: float = 0.0
var _startup_guard: float = 1.4
var _focus_suppress_timer: float = 0.0
var _win32_ct_cooldown: float = 0.0
var _tray_indicator: StatusIndicator = null
var _tray_menu: PopupMenu = null

func _ready() -> void:
\tget_tree().root.transparent_bg = true
\tDisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
\tif not DisplayServer.window_get_flag(DisplayServer.WINDOW_FLAG_BORDERLESS):
\t\tDisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_BORDERLESS, true)
\tif not DisplayServer.window_get_flag(DisplayServer.WINDOW_FLAG_TRANSPARENT):
\t\tDisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_TRANSPARENT, true)
\tDisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_ALWAYS_ON_TOP, GameEngine.always_on_top)
\t# Always keep SetWindowRgn polygon cleared so Windows never clips foliage, enemies, or bosses
\tDisplayServer.window_set_mouse_passthrough(PackedVector2Array())
\tDisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_MOUSE_PASSTHROUGH, true)
\tGameEngine.display_settings_changed.connect(_on_display_settings_changed)
\t_apply_screen_dock(_resolve_desired_screen(), true)
\t_sync_hero_visuals()
\t_setup_tray_indicator()
\tcall_deferred("_post_ready_dock")

func _post_ready_dock() -> void:
\t_apply_screen_dock(_resolve_desired_screen(), true)
\t_apply_win32_clickthrough(true)

func suppress_focus_open(duration: float = 0.75) -> void:
\t_focus_suppress_timer = maxf(_focus_suppress_timer, duration)

func reapply_clickthrough() -> void:
\t_apply_win32_clickthrough(true)

func _setup_tray_indicator() -> void:
\tif DisplayServer.get_name().begins_with("headless"):
\t\treturn
\t_tray_menu = PopupMenu.new()
\t_tray_menu.add_item("Quit Taskbar Knight", 9)
\t_tray_menu.id_pressed.connect(_on_tray_menu_id)
\tadd_child(_tray_menu)

\t_tray_indicator = StatusIndicator.new()
\t_tray_indicator.tooltip = "Taskbar Knight — Left-click to open Command Hub"
\t_tray_indicator.icon = SpriteFactory.build_tray_icon_texture()
\t_tray_indicator.pressed.connect(_on_tray_indicator_pressed)
\tadd_child(_tray_indicator)

func _on_tray_indicator_pressed(mouse_button: int, mouse_pos: Vector2i) -> void:
\tif mouse_button == MOUSE_BUTTON_RIGHT and _tray_menu:
\t\t_tray_menu.position = mouse_pos
\t\t_tray_menu.popup()
\telse:
\t\t# Left-click directly opens the main Command Hub panel (no options popup)
\t\tsuppress_focus_open(0.6)
\t\tpopup_manager.open_or_focus_main_window("hero")

func _on_tray_menu_id(id: int) -> void:
\tif id == 9:
\t\tSaveSystem.save_game()
\t\tget_tree().quit()

func _apply_win32_clickthrough(force: bool = false) -> void:
\tDisplayServer.window_set_mouse_passthrough(PackedVector2Array())
\tDisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_MOUSE_PASSTHROUGH, true)
\tif OS.get_name() != "Windows" or DisplayServer.get_name().begins_with("headless"):
\t\treturn
\tif not force and _win32_ct_cooldown > 0.0:
\t\treturn
\tvar hwnd: int = DisplayServer.window_get_native_handle(DisplayServer.WINDOW_HANDLE, 0)
\tif hwnd == 0:
\t\treturn
\t_win32_ct_cooldown = 1.5
\t# Apply WS_EX_LAYERED | WS_EX_TRANSPARENT without WS_EX_TOOLWINDOW so the overlay
\t# is 100% click-through (non-clickable, zero clipping) while staying in the Windows taskbar.
\tvar ps := "$s='[DllImport(\\"user32.dll\\")]public static extern int GetWindowLong(IntPtr h,int i);[DllImport(\\"user32.dll\\")]public static extern int SetWindowLong(IntPtr h,int i,int v);[DllImport(\\"user32.dll\\")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int ht,uint f);';$t=Add-Type -MemberDefinition $s -Name TKWin32 -Namespace W -PassThru;$h=[IntPtr]::new(%d);$ex=$t::GetWindowLong($h,-20);$t::SetWindowLong($h,-20,($ex -bor 0x80020))|Out-Null;$t::SetWindowPos($h,[IntPtr]::Zero,0,0,0,0,0x27)|Out-Null" % hwnd
\tvar b64 := Marshalls.raw_to_base64(ps.to_utf16_buffer())
\tOS.create_process("powershell.exe", ["-NoProfile", "-WindowStyle", "Hidden", "-ExecutionPolicy", "Bypass", "-EncodedCommand", b64], false)

func _notification(what: int) -> void:
\tif what == MainLoop.NOTIFICATION_APPLICATION_FOCUS_IN or what == Window.NOTIFICATION_WM_WINDOW_FOCUS_IN:
\t\tif _startup_guard <= 0.0 and _focus_suppress_timer <= 0.0 and popup_manager:
\t\t\t# Left-clicking the running Taskbar Knight taskbar icon focuses the root overlay window
\t\t\t# -> automatically open or bring forward the Command Hub!
\t\t\tsuppress_focus_open(0.65)
\t\t\tcall_deferred("_open_hub_from_taskbar")

func _open_hub_from_taskbar() -> void:
\tif popup_manager and popup_manager.has_method("open_or_focus_main_window"):
\t\tpopup_manager.open_or_focus_main_window("hero")
\telif popup_manager:
\t\tpopup_manager.toggle_main_window("hero")

func _resolve_desired_screen() -> int:
\tvar sc := maxi(1, DisplayServer.get_screen_count())
\tif GameEngine.target_screen >= 0 and GameEngine.target_screen < sc:
\t\treturn GameEngine.target_screen
\treturn clampi(DisplayServer.get_primary_screen(), 0, sc - 1)

func _resolve_desired_height() -> int:
\treturn BOSS_OVERLAY_HEIGHT if SpriteFactory.is_gigantic_boss_stage(GameEngine.stage) else BASE_OVERLAY_HEIGHT

func _get_screen_usable_rect(screen_idx: int) -> Rect2i:
\tvar usable := DisplayServer.screen_get_usable_rect(screen_idx)
\tif usable.size.x <= 0 or usable.size.y <= 0:
\t\tusable = Rect2i(DisplayServer.screen_get_position(screen_idx), DisplayServer.screen_get_size(screen_idx))
\tif usable.size.x <= 0 or usable.size.y <= 0:
\t\tusable = Rect2i(0, 0, 1920, 1040)
\treturn usable

func _on_display_settings_changed() -> void:
\tDisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_ALWAYS_ON_TOP, GameEngine.always_on_top)
\t_apply_screen_dock(_resolve_desired_screen(), true)
\t_apply_win32_clickthrough(true)

func _cycle_monitor(step: int) -> void:
\tvar sc := maxi(1, DisplayServer.get_screen_count())
\tif sc <= 1:
\t\t_apply_screen_dock(0, true)
\t\treturn
\tvar cur := _docked_screen if _docked_screen >= 0 else _resolve_desired_screen()
\tvar next_idx := posmod(cur + step, sc)
\tGameEngine.set_target_screen(next_idx)

func _apply_screen_dock(screen_idx: int, force: bool = false) -> void:
\tvar sc := maxi(1, DisplayServer.get_screen_count())
\tvar clamped_idx := clampi(screen_idx, 0, sc - 1)
\tvar usable_rect := _get_screen_usable_rect(clamped_idx)
\tvar target_w := maxi(640, usable_rect.size.x)
\tvar target_h := mini(_resolve_desired_height(), maxi(BASE_OVERLAY_HEIGHT, usable_rect.size.y))
\tvar target_pos := Vector2i(
\t\tusable_rect.position.x,
\t\tmaxi(usable_rect.position.y, usable_rect.end.y - target_h)
\t)
\tvar cur_size := DisplayServer.window_get_size()
\tvar cur_pos := DisplayServer.window_get_position()

\tif not force and clamped_idx == _docked_screen and usable_rect == _last_usable_rect and target_h == _overlay_height and cur_size.x == target_w and cur_size.y == target_h and cur_pos == target_pos:
\t\treturn

\t_docked_screen = clamped_idx
\t_last_usable_rect = usable_rect
\t_screen_width = target_w
\t_overlay_height = target_h
\t_move_cooldown = 0.40

\tif DisplayServer.window_get_mode() != DisplayServer.WINDOW_MODE_WINDOWED:
\t\tDisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
\tDisplayServer.window_set_size(Vector2i(_screen_width, _overlay_height))
\tDisplayServer.window_set_position(target_pos)

\tGameEngine.set_stage_width(float(_screen_width))
\t_apply_win32_clickthrough(false)
\tif popup_manager and popup_manager.has_method("reposition_on_active_screen"):
\t\tpopup_manager.reposition_on_active_screen(clamped_idx)

func _check_monitor_and_size(delta: float) -> void:
\t# If clicking the taskbar icon minimized the already-focused overlay window, restore immediately and toggle the Hub
\tif DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_MINIMIZED:
\t\tDisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
\t\t_apply_screen_dock(maxi(0, _docked_screen), true)
\t\t_apply_win32_clickthrough(true)
\t\tif _startup_guard <= 0.0 and _focus_suppress_timer <= 0.0 and popup_manager:
\t\t\tsuppress_focus_open(0.75)
\t\t\tpopup_manager.toggle_main_window("hero")
\t\treturn

\tvar desired_h := _resolve_desired_height()
\tif desired_h != _overlay_height:
\t\t_apply_screen_dock(maxi(0, _docked_screen), true)
\t\treturn

\tif _move_cooldown > 0.0:
\t\t_move_cooldown = maxf(0.0, _move_cooldown - delta)
\t\treturn

\tvar sc := maxi(1, DisplayServer.get_screen_count())
\tvar os_screen := DisplayServer.window_get_current_screen()
\tif os_screen >= 0 and os_screen < sc and os_screen != _docked_screen:
\t\t# User moved the overlay to another monitor via Win + Shift + Arrow!
\t\tGameEngine.target_screen = os_screen
\t\t_apply_screen_dock(os_screen, true)
\t\tSaveSystem.save_game()
\t\treturn

\t# Re-sync if resolution / taskbar height / window size / position drifted
\tvar safe_screen := clampi(_docked_screen, 0, sc - 1)
\tvar usable_rect := _get_screen_usable_rect(safe_screen)
\tvar cur_size := DisplayServer.window_get_size()
\tvar cur_pos := DisplayServer.window_get_position()
\tvar expected_pos := Vector2i(usable_rect.position.x, maxi(usable_rect.position.y, usable_rect.end.y - _overlay_height))
\tif usable_rect != _last_usable_rect or absi(cur_size.x - _screen_width) > 2 or absi(cur_size.y - _overlay_height) > 2 or absi(cur_pos.x - expected_pos.x) > 4 or absi(cur_pos.y - expected_pos.y) > 4:
\t\t_apply_screen_dock(safe_screen, true)

func _process(delta: float) -> void:
\t_hover_time += delta
\tif _startup_guard > 0.0:
\t\t_startup_guard = maxf(0.0, _startup_guard - delta)
\tif _focus_suppress_timer > 0.0:
\t\t_focus_suppress_timer = maxf(0.0, _focus_suppress_timer - delta)
\tif _win32_ct_cooldown > 0.0:
\t\t_win32_ct_cooldown = maxf(0.0, _win32_ct_cooldown - delta)
\t_check_monitor_and_size(delta)
\tGameEngine.tick(delta)
\t_sync_hero_visuals()
\tqueue_redraw()

func _sync_hero_visuals() -> void:
\tvar armor_t: int = GameEngine.armor_tier
\tvar sword_t: int = GameEngine.sword_tier

\tif armor_t != _last_armor_tier:
\t\t_last_armor_tier = armor_t
\t\thero_sprite.sprite_frames = SpriteFactory.build_hero_sprite_frames(armor_t)

\tif sword_t != _last_sword_tier:
\t\t_last_sword_tier = sword_t
\t\tvar clamped_sw := clampi(sword_t, 0, SpriteFactory.SWORD_TIERS.size() - 1)
\t\tsword_sprite.texture = SpriteFactory.build_sword_texture(clamped_sw)
\t\tSpriteFactory.configure_sword_aura_particles(sword_particles, clamped_sw)
\t\tvar sw: Dictionary = SpriteFactory.SWORD_TIERS[clamped_sw]
\t\tvar mat := sword_sprite.material as ShaderMaterial
\t\tif mat:
\t\t\tvar mode_map := {"none": 0, "glint": 1, "rune": 1, "venom": 1, "frost": 1, "fire": 2, "holy": 3, "demonic": 4, "void": 4, "lightning": 5, "astral_god": 6, "eternity": 6}
\t\t\tmat.set_shader_parameter("aura_mode", mode_map.get(sw["aura"], 0))
\t\t\tmat.set_shader_parameter("aura_color", sw["aura_primary"])
\t\t\tmat.set_shader_parameter("aura_secondary", sw["aura_secondary"])

\thero_sprite.position = Vector2(GameEngine.hero_x, float(_overlay_height - GROUND_HEIGHT - 19))
\tif hero_sprite.animation != GameEngine.hero_anim:
\t\thero_sprite.play(GameEngine.hero_anim)

\tmatch GameEngine.hero_anim:
\t\t"attack":
\t\t\tvar angles := [-1.9, -2.3, 0.35, 0.95, -0.3]
\t\t\tsword_pivot.rotation = angles[hero_sprite.frame % angles.size()]
\t\t"open_chest":
\t\t\tsword_pivot.rotation = -1.2
\t\t_:
\t\t\tsword_pivot.rotation = -0.5 + sin(_hover_time * 5.0) * 0.08

func _unhandled_input(event: InputEvent) -> void:
\t# Overlay is strictly non-clickable (click-through); only keyboard shortcuts respond if focused.
\tif event is InputEventKey:
\t\tvar kev := event as InputEventKey
\t\tif kev.pressed and not kev.echo:
\t\t\tif kev.keycode == KEY_F1 or kev.keycode == KEY_TAB:
\t\t\t\tpopup_manager.toggle_main_window("hero")
\t\t\telif kev.keycode == KEY_F2:
\t\t\t\tpopup_manager.toggle_main_window("settings")
\t\t\telif (kev.ctrl_pressed or kev.alt_pressed) and kev.shift_pressed:
\t\t\t\tif kev.keycode == KEY_LEFT:
\t\t\t\t\t_cycle_monitor(-1)
\t\t\t\telif kev.keycode == KEY_RIGHT:
\t\t\t\t\t_cycle_monitor(1)

func _draw() -> void:
\tvar biome: Dictionary = SpriteFactory.get_biome_for_stage(GameEngine.stage)
\tvar ground_y := float(_overlay_height - GROUND_HEIGHT)
\tvar y_offset := float(_overlay_height - BASE_OVERLAY_HEIGHT)

\t# 1. Far parallax biome silhouettes (stays strictly inside bottom 100px band)
\tvar far_spacing := 120.0
\tvar far_off := GameEngine.scroll_offset * 0.22
\tvar far_count := ceili(float(_screen_width) / far_spacing) + 2
\tvar far_base := floori(far_off / far_spacing)
\tvar far_frac := fmod(far_off, far_spacing)
\tvar sil_col: Color = biome.get("silhouette", Color(0.14, 0.28, 0.20, 0.50))
\tfor i in range(-1, far_count):
\t\tvar slot := far_base + i
\t\tvar fh := fmod(absf(sin(float(slot + GameEngine.stage * 19) * 37.719) * 9182.3), 1.0)
\t\tvar sx := floorf(float(i) * far_spacing - far_frac)
\t\tvar sh := 18.0 + floorf(fh * 16.0)
\t\tdraw_rect(Rect2(sx, ground_y - sh, 62, sh), sil_col)
\t\tdraw_rect(Rect2(sx + 10, ground_y - sh - 6, 42, 6), sil_col)
\t\tdraw_rect(Rect2(sx + 20, ground_y - sh - 10, 22, 4), sil_col)

\t# 2. Midground biome landmarks (trees, shrubs, rocks — strictly within bottom 100px)
\tvar spacing := 64.0
\tvar count := ceili(float(_screen_width) / spacing) + 2
\tvar base_idx := floori(GameEngine.scroll_offset / spacing)
\tvar frac := fmod(GameEngine.scroll_offset, spacing)
\tfor i in range(-1, count):
\t\tvar slot := base_idx + i
\t\tvar h := fmod(absf(sin(float(slot + GameEngine.stage * 31) * 12.9898) * 43758.5453), 1.0)
\t\tvar px := floorf(float(i) * spacing - frac + (h * 18.0 - 9.0))
\t\tif h < 0.40:
\t\t\tvar th := 28.0 + floorf(h * 20.0)
\t\t\tdraw_rect(Rect2(px + 6, ground_y - 16, 4, 16), biome["trunk"])
\t\t\tdraw_rect(Rect2(px, ground_y - th + 10, 16, 10), biome["leaf"])
\t\t\tdraw_rect(Rect2(px + 2, ground_y - th + 4, 12, 7), biome["leaf"])
\t\t\tdraw_rect(Rect2(px + 4, ground_y - th, 8, 5), biome["accent"])
\t\telif h < 0.72:
\t\t\tvar bw := 14.0 if h > 0.55 else 10.0
\t\t\tdraw_rect(Rect2(px, ground_y - 6, bw, 6), biome["leaf"])
\t\t\tdraw_rect(Rect2(px + 2, ground_y - 9, bw - 4, 3), biome["top"])
\t\t\tdraw_rect(Rect2(px + 3, ground_y - 8, 3, 2), biome["accent"])
\t\telse:
\t\t\tvar rw := 13.0 if h > 0.84 else 9.0
\t\t\tdraw_rect(Rect2(px, ground_y - 7, rw, 7), biome["rock"])
\t\t\tdraw_rect(Rect2(px + 2, ground_y - 10, rw - 4, 3), biome.get("rock_hi", biome["accent"]))

\t# 3. 16px layered textured ground strip + grass tufts & cobbles
\tdraw_rect(Rect2(0, ground_y, _screen_width, 3), biome["top"])
\tdraw_rect(Rect2(0, ground_y + 3, _screen_width, 5), biome["mid"])
\tdraw_rect(Rect2(0, ground_y + 8, _screen_width, 8), biome["deep"])

\tvar tile_w := 14.0
\tvar tile_count := ceili(float(_screen_width) / tile_w) + 2
\tvar tile_base := floori(GameEngine.scroll_offset / tile_w)
\tvar tile_frac := fmod(GameEngine.scroll_offset, tile_w)
\tfor i in range(tile_count):
\t\tvar ts := tile_base + i
\t\tvar th := fmod(absf(sin(float(ts + GameEngine.stage * 17) * 78.233) * 12345.67), 1.0)
\t\tvar gx := floorf(float(i) * tile_w - tile_frac)
\t\tif th > 0.42:
\t\t\tdraw_rect(Rect2(gx + 2, ground_y - 2, 2, 2), biome["accent"])
\t\t\tdraw_rect(Rect2(gx + 5, ground_y - 1, 4, 2), biome["top"])
\t\tif th > 0.58:
\t\t\tdraw_rect(Rect2(gx + 3, ground_y + 9, 5, 3), biome["mid"])
\t\t\tdraw_rect(Rect2(gx + 9, ground_y + 11, 3, 2), biome["rock"])

\t# 4. Loot Chests (1.5x scaled)
\tfor chest in GameEngine.chests:
\t\tvar ctex := SpriteFactory.build_chest_texture(chest["gilded"], chest["opened"])
\t\tdraw_texture_rect(ctex, Rect2(chest["x"], ground_y - 24, 24, 24), false)

\t# 5. All 11 Living Enemies + Towering 200px Gigantic Biome Boss
\tvar alive_gigantic_boss = null
\tfor enemy in GameEngine.enemies:
\t\tif enemy["dead"]:
\t\t\tcontinue
\t\tif bool(enemy.get("is_gigantic_boss", false)):
\t\t\talive_gigantic_boss = enemy
\t\t\tvar btex := SpriteFactory.build_gigantic_boss_texture(enemy["id"], enemy["primary"], enemy["secondary"], enemy["accent"], enemy["glow"])
\t\t\tvar bh := clampf(float(enemy.get("height_px", 176)), 156.0, 182.0)
\t\t\tvar bw := bh * 0.80
\t\t\tvar bob := sin(_hover_time * (2.6 if bool(enemy["hovering"]) else 1.8)) * (5.0 if bool(enemy["hovering"]) else 2.0)
\t\t\tvar lunge := -10.0 * clampf(float(enemy.get("boss_attack_flash", 0.0)) / 0.28, 0.0, 1.0)
\t\t\tvar ex := float(enemy["x"]) + lunge
\t\t\tvar glow_col: Color = enemy["glow"]
\t\t\t# Ground contact shadow & aura pulse
\t\t\tdraw_rect(Rect2(ex - bw * 0.42, ground_y - 3.0, bw * 0.84, 5.0), Color(0, 0, 0, 0.48))
\t\t\tdraw_rect(Rect2(ex - bw * 0.36, ground_y - bh * 0.88 + bob, bw * 0.72, bh * 0.76), Color(glow_col.r, glow_col.g, glow_col.b, 0.10 + 0.06 * sin(_hover_time * 3.5)))
\t\t\tvar tint := Color(1.5, 1.5, 1.5, 1.0) if float(enemy.get("flash", 0.0)) > 0.0 else Color.WHITE
\t\t\tdraw_texture_rect(btex, Rect2(ex - bw * 0.5, ground_y - bh + bob, bw, bh), false, tint)
\t\t\tif float(enemy.get("boss_attack_flash", 0.0)) > 0.0:
\t\t\t\tvar sf := clampf(float(enemy["boss_attack_flash"]) / 0.28, 0.0, 1.0)
\t\t\t\tdraw_rect(Rect2(ex - bw * 0.65, ground_y - 12.0, bw * 0.45, 12.0), Color(glow_col.r, glow_col.g, glow_col.b, 0.55 * sf))
\t\telse:
\t\t\tvar hover_y := -14.0 + sin(_hover_time * 4.0 + float(enemy["x"]) * 0.05) * 4.0 if enemy["hovering"] else 0.0
\t\t\tvar etex := SpriteFactory.build_enemy_texture(enemy["id"], enemy["primary"], enemy["secondary"], enemy["accent"])
\t\t\tvar sz := 44.0 if enemy["is_boss"] else (40.0 if enemy["is_mini"] else 36.0)
\t\t\tvar tint := Color(1.5, 1.5, 1.5, 1.0) if float(enemy.get("flash", 0.0)) > 0.0 else Color.WHITE
\t\t\tdraw_texture_rect(etex, Rect2(float(enemy["x"]), ground_y - sz + hover_y, sz, sz), false, tint)
\t\t\tvar ratio := BigNumber.ratio(enemy["hp"], enemy["max_hp"])
\t\t\tdraw_rect(Rect2(float(enemy["x"]) + 4, ground_y - sz - 5.0 + hover_y, 28, 4), Color(0.05, 0.07, 0.09, 0.88))
\t\t\tdraw_rect(Rect2(float(enemy["x"]) + 5, ground_y - sz - 4.0 + hover_y, maxf(1.0, 26.0 * ratio), 2), Color("#F59E0B") if enemy["is_boss"] else (Color("#E879F9") if enemy["is_mini"] else Color("#EF4444")))

\t# 6. Ranged Enemy Projectiles
\tfor proj in GameEngine.projectiles:
\t\tdraw_rect(Rect2(float(proj["x"]), float(proj["y"]) + y_offset, 9, 3), proj["color"])

\t# 7. Single-Target Arcane Smite VFX (Blade Trail + Raining Sword-Aura Thunderbolt + Enemy Blast)
\tfor sm in GameEngine.smite_effects:
\t\tvar prog := clampf(1.0 - float(sm["life"]) / maxf(0.01, float(sm["max_life"])), 0.0, 1.0)
\t\tvar pcol: Color = sm["primary"]
\t\tvar scol: Color = sm["secondary"]
\t\tvar hx := float(sm["hero_x"]) + 16.0
\t\tvar tx := float(sm["target_x"])
\t\tvar iy := ground_y - float(sm["impact_y_off"])
\t\tvar seed_v := float(sm["seed"])

\t\t# 7a. Knight Blade Trail on the attack
\t\tif prog < 0.58:
\t\t\tvar sa := clampf(1.0 - prog / 0.58, 0.0, 1.0)
\t\t\tvar sy := ground_y - 19.0
\t\t\tdraw_rect(Rect2(hx - 4.0, sy - 18.0, 12.0, 4.0), Color(pcol.r, pcol.g, pcol.b, 0.52 * sa))
\t\t\tdraw_rect(Rect2(hx + 4.0, sy - 14.0, 12.0, 5.0), Color(pcol.r, pcol.g, pcol.b, 0.52 * sa))
\t\t\tdraw_rect(Rect2(hx + 9.0, sy - 9.0, 11.0, 16.0), Color(pcol.r, pcol.g, pcol.b, 0.52 * sa))
\t\t\tdraw_rect(Rect2(hx + 3.0, sy + 7.0, 11.0, 5.0), Color(pcol.r, pcol.g, pcol.b, 0.52 * sa))
\t\t\tdraw_rect(Rect2(hx + 8.0, sy - 12.0, 8.0, 5.0), Color(scol.r, scol.g, scol.b, 0.82 * sa))
\t\t\tdraw_rect(Rect2(hx + 12.0, sy - 7.0, 7.0, 13.0), Color(scol.r, scol.g, scol.b, 0.82 * sa))
\t\t\tdraw_rect(Rect2(hx + 15.0, sy - 7.0, 4.0, 12.0), Color(1.0, 1.0, 1.0, 0.95 * sa))

\t\t# 7b. Raining Thunderbolt from sky to enemy (colored to equipped sword aura)
\t\tif prog < 0.68:
\t\t\tvar bphase := prog / 0.68
\t\t\tvar reach := minf(1.0, prog / 0.11)
\t\t\tvar balpha := 1.0 if bphase < 0.25 else clampf(1.0 - (bphase - 0.25) / 0.75, 0.0, 1.0)
\t\t\tvar flk := 1.0 if sin(prog * 75.0 + seed_v * 3.0) > -0.45 else 0.62
\t\t\tvar pts := PackedVector2Array()
\t\t\tvar segs := 9
\t\t\tfor si in range(segs + 1):
\t\t\t\tvar t := float(si) / float(segs)
\t\t\t\tvar py := iy * reach * t
\t\t\t\tvar jit := 3.0 if si == 0 else (0.0 if si == segs else 12.0)
\t\t\t\tvar h := sin(seed_v * 19.37 + float(si) * 7.13 + floorf(prog * 18.0) * 2.1)
\t\t\t\tpts.append(Vector2(tx + roundf(h * jit), py))
\t\t\tdraw_rect(Rect2(tx - 18.0, 0.0, 36.0, 5.0), Color(pcol.r, pcol.g, pcol.b, 0.55 * balpha * flk))
\t\t\tdraw_polyline(pts, Color(pcol.r, pcol.g, pcol.b, 0.34 * balpha * flk), 10.0)
\t\t\tdraw_polyline(pts, Color(pcol.r, pcol.g, pcol.b, 0.88 * balpha * flk), 5.5)
\t\t\tdraw_polyline(pts, Color(scol.r, scol.g, scol.b, 0.95 * balpha * flk), 3.0)
\t\t\tdraw_polyline(pts, Color(1.0, 1.0, 1.0, 0.98 * balpha * flk), 1.5)
\t\t\tif reach > 0.65 and pts.size() >= 7:
\t\t\t\tfor fi in range(2):
\t\t\t\t\tvar orig: Vector2 = pts[3 if fi == 0 else 6]
\t\t\t\t\tvar dir := -1.0 if fi == 0 else 1.0
\t\t\t\t\tvar mid := orig + Vector2(dir * 12.0, 10.0)
\t\t\t\t\tvar tip := mid + Vector2(dir * 8.0, 11.0)
\t\t\t\t\tdraw_polyline(PackedVector2Array([orig, mid, tip]), Color(pcol.r, pcol.g, pcol.b, 0.72 * balpha * flk), 2.8)
\t\t\t\t\tdraw_polyline(PackedVector2Array([orig, mid, tip]), Color(scol.r, scol.g, scol.b, 0.90 * balpha * flk), 1.4)

\t\t# 7c. Enemy Blast Animation (Impact flash, shockwave ring, ground pulse & pixel sparks)
\t\tif prog >= 0.05:
\t\t\tvar bp := clampf((prog - 0.05) / 0.95, 0.0, 1.0)
\t\t\tvar ba := clampf(1.0 - bp, 0.0, 1.0)
\t\t\tif bp < 0.42:
\t\t\t\tvar fa := clampf(1.0 - bp / 0.42, 0.0, 1.0)
\t\t\t\tvar cr := 12.0 + bp * 26.0
\t\t\t\tdraw_rect(Rect2(tx - cr, iy - cr, cr * 2.0, cr * 2.0), Color(pcol.r, pcol.g, pcol.b, 0.55 * fa))
\t\t\t\tvar ir := maxf(3.0, cr * 0.56)
\t\t\t\tdraw_rect(Rect2(tx - ir, iy - ir, ir * 2.0, ir * 2.0), Color(scol.r, scol.g, scol.b, 0.85 * fa))
\t\t\t\tvar wr := maxf(2.0, cr * 0.34)
\t\t\t\tdraw_rect(Rect2(tx - wr, iy - wr, wr * 2.0, wr * 2.0), Color(1.0, 1.0, 1.0, 0.95 * fa))
\t\t\tvar ring_r := 8.0 + bp * 32.0
\t\t\tdraw_arc(Vector2(tx, iy), ring_r, 0.0, TAU, 24, Color(pcol.r, pcol.g, pcol.b, 0.78 * ba), maxf(1.5, 4.2 * (1.0 - bp * 0.6)))
\t\t\tdraw_arc(Vector2(tx, iy), ring_r * 0.82, 0.0, TAU, 24, Color(scol.r, scol.g, scol.b, 0.92 * ba), maxf(1.0, 2.0 * (1.0 - bp * 0.5)))
\t\t\tvar ww := 16.0 + bp * 44.0
\t\t\tdraw_rect(Rect2(tx - ww * 0.5, ground_y - 3.0, ww, 4.0), Color(pcol.r, pcol.g, pcol.b, 0.65 * ba))
\t\t\tdraw_rect(Rect2(tx - ww * 0.33, ground_y - 2.0, ww * 0.66, 2.0), Color(1.0, 1.0, 1.0, 0.85 * ba))
\t\t\tfor sp in range(10):
\t\t\t\tvar ang := (float(sp) / 10.0) * TAU + fmod(seed_v, 7.0) * 0.31
\t\t\t\tvar dist := 5.0 + bp * (16.0 + float((sp * 13 + int(seed_v * 11.0)) % 22))
\t\t\t\tvar spx := tx + cos(ang) * dist
\t\t\t\tvar spy := iy + sin(ang) * dist * 0.8 - bp * 10.0
\t\t\t\tvar ssz := 3.0 if (sp % 3 == 0) else 2.0
\t\t\t\tvar spc := Color(1, 1, 1, ba) if (sp % 3 == 0) else (Color(scol.r, scol.g, scol.b, ba) if (sp % 2 == 0) else Color(pcol.r, pcol.g, pcol.b, ba))
\t\t\t\tdraw_rect(Rect2(spx - 1.0, spy - 1.0, ssz, ssz), spc)

\t# 8. Hero Overhead HP + Mana Gauges
\tvar hp_r := BigNumber.ratio(GameEngine.hero_hp, GameEngine.hero_max_hp)
\tvar mp_r := clampf(GameEngine.hero_mana / maxf(1.0, GameEngine.hero_max_mana), 0.0, 1.0)
\tdraw_rect(Rect2(GameEngine.hero_x - 12, ground_y - 46, 26, 4), Color(0.05, 0.07, 0.09, 0.85))
\tdraw_rect(Rect2(GameEngine.hero_x - 11, ground_y - 45, maxf(1.0, 24.0 * hp_r), 2), Color("#10B981") if hp_r > 0.35 else Color("#EF4444"))
\tdraw_rect(Rect2(GameEngine.hero_x - 12, ground_y - 42, 26, 3), Color(0.05, 0.07, 0.09, 0.85))
\tdraw_rect(Rect2(GameEngine.hero_x - 11, ground_y - 41, 24.0 * mp_r, 1), Color("#38BDF8"))

\t# 9. Floating Combat Damage Numbers
\tfor ft in GameEngine.floating_texts:
\t\tvar alpha := clampf(float(ft["life"]) / maxf(0.01, float(ft["max_life"])), 0.0, 1.0)
\t\tvar fcol: Color = ft["color"]
\t\tvar draw_c := Color(fcol.r, fcol.g, fcol.b, alpha)
\t\tvar fpos := Vector2(float(ft["x"]), maxf(12.0, float(ft["y"]) + y_offset))
\t\tdraw_string(ThemeDB.fallback_font, fpos + Vector2(1, 1), str(ft["text"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color(0.03, 0.04, 0.06, alpha))
\t\tdraw_string(ThemeDB.fallback_font, fpos, str(ft["text"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, draw_c)

\t# 9b. Gigantic Biome Boss Health Bar HUD (top-center of 200px sky, clear of boss sprite)
\tif alive_gigantic_boss != null and _overlay_height >= 180:
\t\tvar br := BigNumber.ratio(alive_gigantic_boss["hp"], alive_gigantic_boss["max_hp"])
\t\tvar bar_w := minf(420.0, maxf(240.0, float(_screen_width) * 0.44))
\t\tvar max_left := maxf(12.0, float(alive_gigantic_boss["x"]) - 90.0 - bar_w)
\t\tvar bar_x := maxf(12.0, minf((float(_screen_width) - bar_w) * 0.5, max_left))
\t\tvar bar_y := 10.0
\t\tdraw_rect(Rect2(bar_x, bar_y, bar_w, 30.0), Color(0.04, 0.055, 0.086, 0.90))
\t\tdraw_rect(Rect2(bar_x, bar_y, bar_w, 30.0), alive_gigantic_boss["glow"], false, 1.0)
\t\tvar b_title := "STG %d BOSS · %s — %s" % [GameEngine.stage, str(alive_gigantic_boss["boss_name"]).to_upper(), str(alive_gigantic_boss["boss_title"])]
\t\tvar hp_lbl := "%s / %s (%d%%)" % [BigNumber.fmt(alive_gigantic_boss["hp"]), BigNumber.fmt(alive_gigantic_boss["max_hp"]), ceili(br * 100.0)]
\t\tvar hp_sz := ThemeDB.fallback_font.get_string_size(hp_lbl, HORIZONTAL_ALIGNMENT_LEFT, -1, 10)
\t\tdraw_string(ThemeDB.fallback_font, Vector2(bar_x + 8.0, bar_y + 13.0), b_title, HORIZONTAL_ALIGNMENT_LEFT, bar_w - hp_sz.x - 20.0, 10, alive_gigantic_boss["accent"])
\t\tdraw_string(ThemeDB.fallback_font, Vector2(bar_x + bar_w - hp_sz.x - 8.0, bar_y + 13.0), hp_lbl, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#F8FAFC"))
\t\tdraw_rect(Rect2(bar_x + 8.0, bar_y + 18.0, bar_w - 16.0, 7.0), Color(0.01, 0.02, 0.04, 0.92))
\t\tdraw_rect(Rect2(bar_x + 8.0, bar_y + 18.0, maxf(2.0, (bar_w - 16.0) * br), 7.0), alive_gigantic_boss["glow"])

\t# 10. Stage progress line along very bottom 2px edge
\tvar pct := clampf(GameEngine.hero_x / maxf(1.0, float(_screen_width - 28)), 0.0, 1.0)
\tdraw_rect(Rect2(0, _overlay_height - 2, float(_screen_width), 2), Color(0, 0, 0, 0.65))
\tdraw_rect(Rect2(0, _overlay_height - 2, float(_screen_width) * pct, 2), biome["hud_accent"])
`,
    },
    {
      path: 'shaders/sword_aura.gdshader',
      language: 'glsl',
      summary: 'Custom Godot 4 CanvasItem shader rendering fire embers, golden holy halos, void wisps, and crackling lightning around swords.',
      content: `shader_type canvas_item;

uniform int aura_mode = 0;
uniform vec4 aura_color : source_color = vec4(1.0, 0.5, 0.1, 1.0);
uniform vec4 aura_secondary : source_color = vec4(1.0, 0.9, 0.3, 1.0);

float hash(vec2 p) {
\treturn fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void fragment() {
\tvec4 tex = texture(TEXTURE, UV);
\tif (aura_mode == 0) {
\t\tCOLOR = tex;
\t} else {
\t\tvec2 px_size = TEXTURE_PIXEL_SIZE;
\t\tfloat outline = max(
\t\t\tmax(texture(TEXTURE, UV + vec2(px_size.x, 0.0)).a, texture(TEXTURE, UV - vec2(px_size.x, 0.0)).a),
\t\t\tmax(texture(TEXTURE, UV + vec2(0.0, px_size.y)).a, texture(TEXTURE, UV - vec2(0.0, px_size.y)).a)
\t\t);
\t\tfloat t = TIME;
\t\tfloat pulse = 0.6 + 0.4 * sin(t * 7.0 + UV.x * 10.0);
\t\tvec4 glow = aura_color;
\t\tif (aura_mode == 2) {
\t\t\tglow = mix(aura_color, aura_secondary, hash(floor(UV * 16.0) + vec2(0.0, floor(t * 10.0))));
\t\t} else if (aura_mode == 3) {
\t\t\tglow = mix(aura_color, vec4(1.0), 0.5 + 0.5 * sin(t * 9.0 - UV.x * 12.0));
\t\t} else if (aura_mode == 4) {
\t\t\tglow = mix(aura_color, aura_secondary, 0.5 + 0.5 * cos(t * 6.0 + UV.y * 14.0));
\t\t} else if (aura_mode == 5 || aura_mode == 6) {
\t\t\tfloat bolt = step(0.72, hash(floor(UV * 20.0) + floor(t * 24.0)));
\t\t\tglow = mix(aura_color, aura_secondary, bolt);
\t\t\tif (aura_mode == 6 && bolt > 0.5) { glow = vec4(1.0); }
\t\t}
\t\tif (tex.a > 0.1) { COLOR = mix(tex, vec4(glow.rgb, tex.a), 0.18 * pulse); }
\t\telse if (outline > 0.1) { COLOR = vec4(glow.rgb, 0.72 * pulse); }
\t\telse { COLOR = vec4(0.0); }
\t}
}
`,
    },
    {
      path: 'scripts/BigNumber.gd',
      language: 'gdscript',
      summary: 'Mantissa-exponent BigNumber autoload preventing IEEE-754 float overflow past 1.79e308 across infinite stages.',
      content: `extends Node
## Autoload: BigNumber

const SUFFIXES := ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"]

func make(val: float) -> Dictionary:
\tif val == 0.0 or is_nan(val) or is_inf(val): return { "m": 0.0, "e": 0 }
\treturn normalize(val, 0)

func normalize(m: float, e: int) -> Dictionary:
\tif m == 0.0 or is_nan(m) or is_inf(m): return { "m": 0.0, "e": 0 }
\tvar sgn := -1.0 if m < 0.0 else 1.0
\tvar am := absf(m)
\tvar shift := floori(log(am) / log(10.0))
\tam /= pow(10.0, float(shift))
\tvar exp_val := e + shift
\tif am >= 10.0: am /= 10.0; exp_val += 1
\telif am < 1.0 and am > 0.0: am *= 10.0; exp_val -= 1
\treturn { "m": sgn * am, "e": exp_val }

func add(a: Dictionary, b: Dictionary) -> Dictionary:
\tif float(a["m"]) == 0.0: return b.duplicate()
\tif float(b["m"]) == 0.0: return a.duplicate()
\tvar diff: int = int(a["e"]) - int(b["e"])
\tif diff > 15: return a.duplicate()
\tif diff < -15: return b.duplicate()
\tif diff >= 0: return normalize(float(a["m"]) + float(b["m"]) * pow(10.0, -float(diff)), int(a["e"]))
\treturn normalize(float(b["m"]) + float(a["m"]) * pow(10.0, float(diff)), int(b["e"]))

func sub(a: Dictionary, b: Dictionary) -> Dictionary:
\treturn add(a, { "m": -float(b["m"]), "e": int(b["e"]) })

func mul(a: Dictionary, b: Dictionary) -> Dictionary:
\tif float(a["m"]) == 0.0 or float(b["m"]) == 0.0: return { "m": 0.0, "e": 0 }
\treturn normalize(float(a["m"]) * float(b["m"]), int(a["e"]) + int(b["e"]))

func mul_num(a: Dictionary, n: float) -> Dictionary:
\tif float(a["m"]) == 0.0 or n == 0.0: return { "m": 0.0, "e": 0 }
\treturn normalize(float(a["m"]) * n, int(a["e"]))

func pow_bn(base: float, exp_val: float) -> Dictionary:
\tif base <= 0.0: return { "m": 0.0, "e": 0 }
\tvar log10_v := exp_val * (log(base) / log(10.0))
\tvar e := floori(log10_v)
\treturn normalize(pow(10.0, log10_v - float(e)), e)

func gte(a: Dictionary, b: Dictionary) -> bool:
\tvar am := float(a["m"]); var bm := float(b["m"])
\tif am == 0.0 and bm == 0.0: return true
\tif am >= 0.0 and bm < 0.0: return true
\tif am < 0.0 and bm >= 0.0: return false
\tif int(a["e"]) != int(b["e"]):
\t\treturn int(a["e"]) > int(b["e"]) if am > 0.0 else int(a["e"]) < int(b["e"])
\treturn am >= bm

func ratio(a: Dictionary, b: Dictionary) -> float:
\tif float(b["m"]) == 0.0: return 0.0
\tvar diff := int(a["e"]) - int(b["e"])
\tif diff < -12: return 0.0
\tif diff > 12: return 1.0
\treturn clampf((float(a["m"]) / float(b["m"])) * pow(10.0, float(diff)), 0.0, 1.0)

func fmt(a: Dictionary) -> String:
\tif float(a["m"]) == 0.0: return "0"
\tvar e := int(a["e"]); var m := float(a["m"])
\tif e < 3: return str(int(round(m * pow(10.0, float(e)))))
\tvar tier := e / 3
\tif tier < SUFFIXES.size(): return "%.2f%s" % [m * pow(10.0, float(e - tier * 3)), SUFFIXES[tier]]
\treturn "%.2fe%d" % [m, e]
`,
    },
    {
      path: 'scripts/SkillTreeData.gd',
      language: 'gdscript',
      summary: `Complete ${SKILL_NODES.length}-Node Gigantic Interconnected Skill Web (Origin -> 4 Playstyle Wings + Trade-Off Pacts -> 7 Apex Ultimates at Row 19).`,
      content: buildSkillTreeGd(),
    },
    {
      path: 'scripts/SpriteFactory.gd',
      language: 'gdscript',
      summary: `Procedural pixel art generator for ${BIOMES.length} biomes, ${ENEMY_ROSTER.length} biome enemies, ${ARMOR_TIERS.length} armor plates, ${SWORD_TIERS.length} swords + particle auras, and +0..+50 overlap power formulas.`,
      content: buildSpriteFactoryGd(),
    },
    {
      path: 'scripts/GameEngine.gd',
      language: 'gdscript',
      summary: `Core simulation engine: 11 enemies/stage, multi-monitor width scaling, Over-Crit, decaying Mana Special Waves, Power-Scaled Ascension, ${ASCENSION_RELICS.length} Relics, and Base64 Save Export/Import.`,
      content: `extends Node
## Autoload: GameEngine (Taskbar Knight 2.0)

signal state_changed
signal display_settings_changed
signal stage_cleared(summary: Dictionary)

const RELIC_DEFS := {
${buildRelicListGd()}
}

var stage_width: float = 1920.0
var target_screen: int = -1
var clickthrough_sky: bool = false
var always_on_top: bool = true

var level: int = 1
var xp: Dictionary = { "m": 0.0, "e": 0 }
var stat_points: int = 4
var skill_points: int = 1
var skill_points_purchased: int = 0
var str_stat: int = 2
var vit_stat: int = 2
var dex_stat: int = 2
var mna_stat: int = 2

var armor_tier: int = 0
var sword_tier: int = 0
var armor_inventory: Dictionary = {} # tier -> { owned, level, duplicates }
var sword_inventory: Dictionary = {} # tier -> { owned, level, duplicates }
var auto_fuse_duplicates: bool = false
var unlocked_skills: Dictionary = {}
var apex_skill_shard_levels: int = 0
var apex_skill_sp_levels: int = 0

var stage: int = 1
var highest_stage: int = 1
var best_ascended_stage: int = 0
var run_start_stage: int = 1
var stages_cleared_this_run: int = 0
var consecutive_stage_deaths: int = 0
var lock_stage: bool = false
var auto_allocate_stats: bool = false
var safe_start_enabled: bool = true
var ascensions: int = 0
var astral_shards: Dictionary = { "m": 0.0, "e": 0 }
var relics: Dictionary = {}
var active_speed: int = 1

# Live actors
var hero_x: float = 16.0
var hero_hp: Dictionary = { "m": 1.0, "e": 2 }
var hero_max_hp: Dictionary = { "m": 1.0, "e": 2 }
var hero_mana: float = 15.0
var hero_max_mana: float = 77.0
var mana_regen_per_sec: float = 4.9
var hero_anim: String = "walk"
var scroll_offset: float = 0.0
var stage_elapsed: float = 0.0
var died_this_stage: bool = false
var enemies: Array = []
var projectiles: Array = []
var smite_effects: Array = []
var chests: Array = []
var floating_texts: Array = []

var _attack_cd: float = 0.0
var _death_timer: float = 0.0
var _immortal_cd: float = 0.0
var _hit_counter: int = 0
var _frenzy_timer: float = 0.0
var _echo_smite_timer: float = 0.0
var _out_of_combat: float = 0.0
var _autosave_timer: float = 0.0
var _skills_cache: Dictionary = {}

func _ready() -> void:
\t_init_inventories()
\tSaveSystem.load_game()
\trecalculate_stats()
\tspawn_stage()

func _init_inventories(starter_forge: int = 0) -> void:
\tvar clamped_forge := clampi(starter_forge, 0, SpriteFactory.MAX_FORGE_LEVEL)
\tfor a in SpriteFactory.ARMOR_TIERS:
\t\tvar t := int(a["tier"])
\t\tarmor_inventory[t] = { "owned": t == 0, "level": clamped_forge if t == 0 else 0, "duplicates": 0 }
\tfor s in SpriteFactory.SWORD_TIERS:
\t\tvar t := int(s["tier"])
\t\tsword_inventory[t] = { "owned": t == 0, "level": clamped_forge if t == 0 else 0, "duplicates": 0 }

func set_stage_width(w: float) -> void:
\tvar next_w := maxf(640.0, w)
\tif absf(next_w - stage_width) < 2.0:
\t\treturn
\tvar sc := next_w / maxf(1.0, stage_width)
\tstage_width = next_w
\thero_x = clampf(hero_x * sc, 16.0, stage_width - 28.0)
\tfor en in enemies:
\t\tvar right_margin := 138.0 if bool(en.get("is_gigantic_boss", false)) else 44.0
\t\ten["x"] = clampf(float(en["x"]) * sc, 52.0, stage_width - right_margin)
\tfor ch in chests:
\t\tch["x"] = clampf(float(ch["x"]) * sc, 36.0, stage_width - 40.0)
\tfor pr in projectiles:
\t\tpr["x"] = clampf(float(pr["x"]) * sc, 0.0, stage_width)
\tfor sm in smite_effects:
\t\tsm["hero_x"] = clampf(float(sm["hero_x"]) * sc, 16.0, stage_width - 28.0)
\t\tsm["target_x"] = clampf(float(sm["target_x"]) * sc, 48.0, stage_width - 28.0)

func set_target_screen(screen_idx: int) -> void:
\ttarget_screen = screen_idx
\tSaveSystem.save_game()
\tdisplay_settings_changed.emit()

func set_clickthrough_sky(enabled: bool) -> void:
\tclickthrough_sky = enabled
\tSaveSystem.save_game()
\tdisplay_settings_changed.emit()

func set_always_on_top(enabled: bool) -> void:
\talways_on_top = enabled
\tSaveSystem.save_game()
\tdisplay_settings_changed.emit()

func get_unlocked_max_speed() -> int:
\treturn mini(100, 1 + int(relics.get("chrono_accelerator", 0)))

func get_forge_bonus_mult() -> float:
\treturn 1.0 + float(relics.get("master_anvil", 0)) * 0.08 + float(relics.get("auto_forge_scribe", 0)) * 0.06

func get_deathless_bonus() -> int:
\treturn 2 + int(relics.get("deathless_valor", 0))

func get_xp_required(lv: int) -> Dictionary:
\treturn BigNumber.mul_num(BigNumber.pow_bn(2.0, float(maxi(0, lv - 1))), 100.0)

func get_enemy_base_hp(stg: int) -> Dictionary:
\tvar s := float(maxi(0, stg - 1))
\tvar base := BigNumber.mul_num(BigNumber.pow_bn(1.46, s), 68.0)
\tif s <= 10.0: return base
\treturn BigNumber.mul(base, BigNumber.pow_bn(1.018, pow(s - 10.0, 1.42)))

func get_enemy_base_atk(stg: int) -> Dictionary:
\tvar s := float(maxi(0, stg - 1))
\tvar base := BigNumber.mul_num(BigNumber.pow_bn(1.35, s), 11.5)
\tif s <= 15.0: return base
\treturn BigNumber.mul(base, BigNumber.pow_bn(1.006, pow(s - 15.0, 1.32)))

func get_enemy_base_xp(stg: int) -> Dictionary:
\tvar s := float(maxi(0, stg - 1))
\tvar base := BigNumber.mul_num(BigNumber.pow_bn(1.44, s), 22.0)
\tif s <= 10.0: return base
\treturn BigNumber.mul(base, BigNumber.pow_bn(1.008, pow(s - 10.0, 1.35)))

func get_pending_astral_shards() -> Dictionary:
\tif highest_stage < 5:
\t\treturn BigNumber.make(0.0)
\tvar s := float(highest_stage - 4)
\tvar deep := maxf(0.0, float(highest_stage - 20))
\tvar base_shards := 2.0 * s + 0.35 * s * s + 0.012 * s * s * s + (0.00045 * pow(deep, 4.0) if deep > 0.0 else 0.0)
\tvar harvest_bn := BigNumber.pow_bn(1.3, float(relics.get("astral_harvest", 0)))
\tvar skill_mult := 1.0 + float(_skills_cache.get("shardYieldPct", 0.0))
\treturn BigNumber.mul_num(harvest_bn, base_shards * skill_mult)

func allocate_stat(stat_key: String, amount: int) -> void:
\tif stat_points <= 0:
\t\treturn
\tvar to_spend := stat_points if amount < 0 else mini(stat_points, maxi(1, amount))
\tif to_spend <= 0:
\t\treturn
\tstat_points -= to_spend
\tmatch stat_key:
\t\t"str": str_stat += to_spend
\t\t"vit": vit_stat += to_spend
\t\t"dex": dex_stat += to_spend
\t\t"mna": mna_stat += to_spend
\trecalculate_stats()
\tSaveSystem.save_game()
\tstate_changed.emit()

func select_stage(target_stg: int) -> void:
\tvar clamped := clampi(target_stg, 1, highest_stage)
\tif clamped == stage:
\t\treturn
\tstage = clamped
\tlock_stage = (stage < highest_stage)
\tspawn_stage()
\tSaveSystem.save_game()
\tstate_changed.emit()

func equip_armor(tier: int) -> void:
\tvar clamped := clampi(tier, 0, SpriteFactory.ARMOR_TIERS.size() - 1)
\tif not bool(armor_inventory.get(clamped, {"owned": false})["owned"]):
\t\treturn
\tarmor_tier = clamped
\trecalculate_stats()
\tSaveSystem.save_game()
\tstate_changed.emit()

func equip_sword(tier: int) -> void:
\tvar clamped := clampi(tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)
\tif not bool(sword_inventory.get(clamped, {"owned": false})["owned"]):
\t\treturn
\tsword_tier = clamped
\trecalculate_stats()
\tSaveSystem.save_game()
\tstate_changed.emit()

func auto_spend_stat_points() -> void:
\tif int(relics.get("auto_scribe", 0)) < 1 or not auto_allocate_stats or stat_points <= 0:
\t\treturn
\twhile stat_points > 0:
\t\tvar min_val := mini(mini(str_stat, vit_stat), mini(dex_stat, mna_stat))
\t\tif str_stat == min_val: str_stat += 1
\t\telif vit_stat == min_val: vit_stat += 1
\t\telif dex_stat == min_val: dex_stat += 1
\t\telse: mna_stat += 1
\t\tstat_points -= 1

func is_apex_unlocked() -> bool:
\treturn SkillTreeData.get_unlocked_base_count(unlocked_skills) >= SkillTreeData.BASE_SKILL_COUNT

func get_total_apex_level() -> int:
\tif not is_apex_unlocked():
\t\treturn 0
\treturn maxi(0, apex_skill_shard_levels) + maxi(0, apex_skill_sp_levels)

func get_apex_shard_bulk_cost(count: int = 1) -> Dictionary:
\tvar total := BigNumber.make(0.0)
\tvar qty := maxi(1, count)
\tfor i in range(qty):
\t\tvar lv := float(maxi(0, apex_skill_shard_levels) + i)
\t\tvar step_cost := BigNumber.mul_num(BigNumber.pow_bn(1.55, lv), 25000.0)
\t\ttotal = BigNumber.add(total, step_cost)
\treturn total

func recalculate_stats() -> void:
\t_skills_cache = SkillTreeData.aggregate_effects(unlocked_skills)
\tvar apex_lv := float(get_total_apex_level())
\tvar apex_power_bn := BigNumber.pow_bn(1.18, apex_lv) if apex_lv > 0.0 else BigNumber.make(1.0)
\tvar forge_bonus := get_forge_bonus_mult()
\tvar a_lv := float(armor_inventory.get(armor_tier, {"level":0})["level"]) * forge_bonus
\tvar hp_mult := SpriteFactory.get_armor_hp_mult(armor_tier, a_lv)
\tvar base_hp := (80.0 + vit_stat * 22.0 + pow(float(vit_stat), 1.14) * 2.0) * hp_mult
\thero_max_hp = BigNumber.mul_num(apex_power_bn, base_hp * maxf(0.25, 1.0 + float(_skills_cache["maxHpPct"]) + float(relics.get("titans_bloodline", 0)) * 0.35))
\tif float(hero_hp["m"]) == 0.0: hero_hp = hero_max_hp.duplicate()

\tvar mana_relic := float(relics.get("arcane_wellspring", 0))
\thero_max_mana = maxf(25.0, round((50.0 + mna_stat * 12.0 + pow(float(mna_stat), 1.12) * 1.5) * maxf(0.25, 1.0 + float(_skills_cache["maxManaPct"]) + mana_relic * 0.3 + apex_lv * 0.18)))
\tmana_regen_per_sec = maxf(1.2, (3.8 + mna_stat * 0.55) * maxf(0.25, 1.0 + float(_skills_cache["manaRegenPct"]) + mana_relic * 0.25 + apex_lv * 0.18))
\thero_mana = minf(hero_mana, hero_max_mana)

func get_attack_speed() -> float:
\tvar apex_lv := float(get_total_apex_level())
\treturn minf(30.0, (0.85 + dex_stat * 0.03) * maxf(0.25, 1.0 + float(_skills_cache.get("attackSpeedPct", 0.0)) + float(relics.get("swiftness_aura", 0)) * 0.10 + apex_lv * 0.06))

func get_regen_per_sec() -> Dictionary:
\tvar rate := (0.038 + float(vit_stat) * 0.0016) * maxf(0.2, 1.0 + float(_skills_cache.get("regenPct", 0.0)))
\treturn BigNumber.mul_num(hero_max_hp, rate)

func get_crit_chance() -> float:
\tvar apex_lv := float(get_total_apex_level())
\tvar sw: Dictionary = SpriteFactory.SWORD_TIERS[clampi(sword_tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)]
\treturn maxf(0.0, 0.06 + float(sw["crit"]) + float(_skills_cache.get("critChance", 0.0)) + float(relics.get("critical_singularity", 0)) * 0.02 + apex_lv * 0.04)

func get_crit_damage() -> float:
\tvar apex_lv := float(get_total_apex_level())
\treturn maxf(1.0, 1.6 + float(_skills_cache.get("critDamage", 0.0)) + float(relics.get("critical_singularity", 0)) * 0.30 + apex_lv * 0.25)

func _roll_crit_tier(chance: float, bonus: int = 0) -> int:
\tvar safe := maxf(0.0, chance)
\tvar base_t := floori(safe)
\treturn base_t + (1 if randf() < (safe - float(base_t)) else 0) + bonus

func get_hero_damage() -> Dictionary:
\tvar apex_lv := float(get_total_apex_level())
\tvar apex_power_bn := BigNumber.pow_bn(1.18, apex_lv) if apex_lv > 0.0 else BigNumber.make(1.0)
\tvar forge_bonus := get_forge_bonus_mult()
\tvar s_lv := float(sword_inventory.get(sword_tier, {"level":0})["level"]) * forge_bonus
\tvar sw_mult := SpriteFactory.get_sword_dmg_mult(sword_tier, s_lv)
\tvar base_dmg := (6.0 + str_stat * 2.2 + pow(float(str_stat), 1.15) * 0.35) * sw_mult
\tvar might_bn := BigNumber.mul(BigNumber.pow_bn(1.35, float(relics.get("astral_might", 0))), apex_power_bn)
\treturn BigNumber.mul_num(might_bn, base_dmg * maxf(0.25, 1.0 + float(_skills_cache.get("damagePct", 0.0))))

func get_special_smite_multiplier() -> float:
\tvar apex_lv := float(get_total_apex_level())
\tvar spec_pct := float(_skills_cache.get("specialDamagePct", 0.0)) + float(relics.get("overload_wave", 0)) * 0.22 + apex_lv * 0.18
\tvar mana_excess := maxf(0.0, hero_max_mana - 50.0)
\tvar mana_bonus := (log(1.0 + mana_excess / 45.0) / log(2.0)) * 0.45
\tvar smite_pct_bonus := (log(1.0 + maxf(0.0, spec_pct) * 0.85) / log(2.0)) * 0.95
\treturn maxf(1.25, (1.65 + mana_bonus) * (1.0 + smite_pct_bonus))

func get_special_smite_damage() -> Dictionary:
\treturn BigNumber.mul_num(get_hero_damage(), get_special_smite_multiplier())

func get_dps_estimate() -> Dictionary:
\tvar aspd := get_attack_speed()
\tvar cc := get_crit_chance()
\tvar cd := get_crit_damage()
\tvar expected_crit := BigNumber.pow_bn(cd, cc)
\tvar phys := BigNumber.mul_num(BigNumber.mul(get_hero_damage(), expected_crit), aspd)
\tvar casts := (mana_regen_per_sec + (float(_skills_cache.get("manaOnHit", 0.0)) + float(relics.get("aether_siphon", 0)) * 4.0) * aspd) / maxf(10.0, hero_max_mana)
\tvar spec := BigNumber.mul_num(BigNumber.mul(get_special_smite_damage(), expected_crit), casts)
\treturn BigNumber.add(phys, spec)

func get_pending_ascension_sp() -> int:
\tif highest_stage < 5 or highest_stage <= best_ascended_stage:
\t\treturn 0
\treturn highest_stage - best_ascended_stage

func unlock_skill(node_id: String) -> bool:
\tif node_id == SkillTreeData.APEX_SKILL_ID:
\t\tif skill_points > 0:
\t\t\treturn upgrade_apex_with_sp(1)
\t\treturn upgrade_apex_with_shards(1)
\tif not SkillTreeData.can_unlock(node_id, unlocked_skills, skill_points):
\t\treturn false
\tunlocked_skills[node_id] = true
\tskill_points -= 1
\trecalculate_stats()
\tSaveSystem.save_game()
\tstate_changed.emit()
\treturn true

func upgrade_apex_with_sp(count: int = 1) -> bool:
\tif not is_apex_unlocked() or skill_points <= 0:
\t\treturn false
\tvar spend := skill_points if count < 0 else mini(skill_points, maxi(1, count))
\tif spend <= 0:
\t\treturn false
\tskill_points -= spend
\tapex_skill_sp_levels += spend
\tunlocked_skills[SkillTreeData.APEX_SKILL_ID] = true
\trecalculate_stats()
\tSaveSystem.save_game()
\tstate_changed.emit()
\treturn true

func upgrade_apex_with_shards(count: int = 1) -> bool:
\tif not is_apex_unlocked():
\t\treturn false
\tvar qty := maxi(1, count)
\tvar cost := get_apex_shard_bulk_cost(qty)
\tif not BigNumber.gte(astral_shards, cost):
\t\treturn false
\tastral_shards = BigNumber.sub(astral_shards, cost)
\tif float(astral_shards["m"]) < 0.0: astral_shards = BigNumber.make(0.0)
\tapex_skill_shard_levels += qty
\tunlocked_skills[SkillTreeData.APEX_SKILL_ID] = true
\trecalculate_stats()
\tSaveSystem.save_game()
\tstate_changed.emit()
\treturn true

func get_relic_cost(relic_id: String) -> Dictionary:
\tif not RELIC_DEFS.has(relic_id): return BigNumber.make(0.0)
\tvar def: Dictionary = RELIC_DEFS[relic_id]
\tvar cur_lv := int(relics.get(relic_id, 0))
\treturn BigNumber.mul_num(BigNumber.pow_bn(float(def["growth"]), float(cur_lv)), float(def["base"]))

func _can_clear_stage(stg: int, waystone_lv: int) -> bool:
\tvar w := mini(30, maxi(0, waystone_lv))
\tvar kill_budget := BigNumber.mul_num(get_dps_estimate(), 5.5 + float(w) * 0.12)
\tif not BigNumber.gte(kill_budget, get_enemy_base_hp(stg)):
\t\treturn false
\tvar forge_bonus := get_forge_bonus_mult()
\tvar a_lv := float(armor_inventory.get(armor_tier, {"level":0})["level"]) * forge_bonus
\tvar flat_armor := SpriteFactory.get_armor_defense(armor_tier, a_lv) + float(_skills_cache.get("flatArmor", 0.0)) + float(relics.get("titans_bloodline", 0)) * 25.0 + float(get_total_apex_level()) * 25.0
\tvar dr := clampf(float(_skills_cache.get("damageReduction", 0.0)), 0.0, 0.80)
\tvar raw_atk := get_enemy_base_atk(stg)
\tvar after_arm := BigNumber.sub(raw_atk, BigNumber.make(flat_armor))
\tvar min_chip := BigNumber.mul_num(raw_atk, 0.15)
\tvar eff_hit := BigNumber.mul_num(after_arm if BigNumber.gte(after_arm, min_chip) else min_chip, 1.0 - dr)
\tvar hits := maxf(3.5, 5.5 - float(w) * 0.06)
\treturn BigNumber.gte(hero_max_hp, BigNumber.mul_num(eff_hit, hits))

func compute_power_scaled_start_stage(waystone_lv: int, prev_highest: int) -> int:
\tvar w := mini(30, maxi(0, waystone_lv))
\tvar buf_pct := maxf(0.03, 0.12 - float(w) * 0.003)
\tvar buf := maxi(1, floori(float(prev_highest) * buf_pct)) if prev_highest >= 10 else 1
\tvar anchor_cap := maxi(1, prev_highest - buf)
\tif anchor_cap <= 1 or not _can_clear_stage(2, w): return 1
\tif _can_clear_stage(anchor_cap, w): return anchor_cap
\tvar lo := 2; var hi := 4
\twhile hi < anchor_cap and _can_clear_stage(hi, w):
\t\tlo = hi; hi = mini(anchor_cap, hi * 2)
\twhile lo + 1 < hi:
\t\tvar mid := (lo + hi) / 2
\t\tif _can_clear_stage(mid, w): lo = mid
\t\telse: hi = mid
\treturn clampi(lo, 1, anchor_cap)

func _push_float(px: float, py: float, txt: String, col: Color) -> void:
\tfloating_texts.append({"x": px, "y": py, "text": txt, "color": col, "life": 0.9, "max_life": 0.9})
\tif floating_texts.size() > 28:
\t\tfloating_texts.remove_at(0)

func _crit_tier_color(tier: int) -> Color:
\tmatch tier:
\t\t0: return Color("#F8FAFC")
\t\t1: return Color("#FDE047")
\t\t2: return Color("#FB923C")
\t\t3: return Color("#F43F5E")
\t\t4: return Color("#E879F9")
\t\t5: return Color("#22D3EE")
\t\t_: return Color("#C084FC")

func spawn_stage() -> void:
\tenemies.clear(); projectiles.clear(); smite_effects.clear(); chests.clear(); floating_texts.clear()
\t_echo_smite_timer = 0.0
\thero_x = 16.0; hero_hp = hero_max_hp.duplicate(); hero_mana = minf(hero_mana, hero_max_mana * 0.20); hero_anim = "walk"
\tstage_elapsed = 0.0; died_this_stage = false
\tvar base_hp := get_enemy_base_hp(stage)
\tvar base_atk := get_enemy_base_atk(stage)
\tvar base_xp := get_enemy_base_xp(stage)
\tvar pool := SpriteFactory.get_enemies_for_stage(stage)
\tvar gigantic_boss := SpriteFactory.get_gigantic_boss_for_stage(stage)
\tvar has_gigantic := not gigantic_boss.is_empty()
\tvar encounter_count := 11
\tvar usable_start := 92.0
\tvar usable_end := maxf(420.0, stage_width - (138.0 if has_gigantic else 70.0))
\tvar step := (usable_end - usable_start) / float(encounter_count - 1)
\tfor i in range(encounter_count):
\t\tvar is_mini := (i == 5); var is_boss := (i == encounter_count - 1)
\t\tif is_boss and has_gigantic:
\t\t\tvar g_max_hp := BigNumber.mul_num(base_hp, float(gigantic_boss["hp_mult"]))
\t\t\tenemies.append({
\t\t\t\t"id": gigantic_boss["id"],
\t\t\t\t"boss_name": gigantic_boss["name"],
\t\t\t\t"boss_title": gigantic_boss["title"],
\t\t\t\t"signature": gigantic_boss["signature"],
\t\t\t\t"height_px": float(gigantic_boss["height_px"]),
\t\t\t\t"atk_interval": float(gigantic_boss["atk_interval"]),
\t\t\t\t"x": usable_end, "hp": g_max_hp.duplicate(), "max_hp": g_max_hp,
\t\t\t\t"atk": BigNumber.mul_num(base_atk, float(gigantic_boss["atk_mult"])),
\t\t\t\t"xp": BigNumber.mul_num(base_xp, float(gigantic_boss["xp_mult"])),
\t\t\t\t"ranged": false, "range_px": 64.0, "hovering": bool(gigantic_boss["hovering"]),
\t\t\t\t"primary": gigantic_boss["primary"], "secondary": gigantic_boss["secondary"],
\t\t\t\t"accent": gigantic_boss["accent"], "glow": gigantic_boss["glow"],
\t\t\t\t"is_mini": false, "is_boss": true, "is_gigantic_boss": true,
\t\t\t\t"boss_strikes": 0, "boss_attack_flash": 0.0,
\t\t\t\t"cd": 1.35, "flash": 0.0, "dead": false
\t\t\t})
\t\t\tcontinue
\t\tvar def: Dictionary = pool[pool.size() - 1] if is_boss else (pool[maxi(0, pool.size() - 2)] if is_mini else pool[(i + stage) % maxi(1, pool.size() - 1)])
\t\tvar hp_m := (3.6 if is_boss else (2.4 if is_mini else 1.0)) * float(def["hp_f"])
\t\tvar max_hp := BigNumber.mul_num(base_hp, hp_m)
\t\tenemies.append({
\t\t\t"id": def["id"],
\t\t\t"x": usable_start + step * float(i), "hp": max_hp.duplicate(), "max_hp": max_hp,
\t\t\t"atk": BigNumber.mul_num(base_atk, (1.45 if is_boss else (1.25 if is_mini else 1.0)) * float(def["atk_f"])),
\t\t\t"xp": BigNumber.mul_num(base_xp, (4.5 if is_boss else (2.4 if is_mini else 0.85)) * float(def["xp_f"])),
\t\t\t"atk_interval": float(def.get("atk_int", 1.75)),
\t\t\t"ranged": def["ranged"], "range_px": float(def.get("range_px", 120)), "hovering": def["hovering"],
\t\t\t"primary": def["primary"], "secondary": def["secondary"], "accent": def["accent"],
\t\t\t"is_mini": is_mini, "is_boss": is_boss, "is_gigantic_boss": false,
\t\t\t"cd": 0.65 + float(i % 3) * 0.2, "flash": 0.0, "dead": false
\t\t})

func tick(raw_delta: float) -> void:
\tvar speed := clampi(active_speed, 1, get_unlocked_max_speed())
\tvar total_dt := minf(raw_delta, 0.1) * float(speed)
\twhile total_dt > 0.0001:
\t\tvar dt := minf(0.05, total_dt)
\t\t_step_single(dt)
\t\ttotal_dt -= dt
\t_autosave_timer += raw_delta
\tif _autosave_timer >= 30.0:
\t\t_autosave_timer = 0.0
\t\tSaveSystem.save_game()

func _step_single(delta: float) -> void:
\tstage_elapsed += delta
\tfor i in range(floating_texts.size() - 1, -1, -1):
\t\tvar ft: Dictionary = floating_texts[i]
\t\tft["life"] = float(ft["life"]) - delta
\t\tft["y"] = float(ft["y"]) - 18.0 * delta
\t\tif float(ft["life"]) <= 0.0:
\t\t\tfloating_texts.remove_at(i)

\tif auto_allocate_stats and int(relics.get("auto_scribe", 0)) >= 1 and stat_points > 0:
\t\tauto_spend_stat_points()
\t\trecalculate_stats()
\tif _immortal_cd > 0.0: _immortal_cd = maxf(0.0, _immortal_cd - delta)
\tif _frenzy_timer > 0.0: _frenzy_timer = maxf(0.0, _frenzy_timer - delta)
\tif hero_anim == "death":
\t\t_death_timer -= delta
\t\tif _death_timer <= 0.0:
\t\t\tdied_this_stage = true
\t\t\tif consecutive_stage_deaths >= 2 and stage > 1:
\t\t\t\tstage = clampi(compute_power_scaled_start_stage(int(relics.get("stage_momentum", 0)), stage), 1, stage - 1)
\t\t\t\tconsecutive_stage_deaths = 0
\t\t\t\tspawn_stage(); SaveSystem.save_game(); return
\t\t\thero_x = 16.0; hero_hp = hero_max_hp.duplicate(); hero_anim = "walk"
\t\treturn

\t# Advance active Arcane Smite VFX timers
\tfor i in range(smite_effects.size() - 1, -1, -1):
\t\tvar sm: Dictionary = smite_effects[i]
\t\tsm["life"] = float(sm["life"]) - delta
\t\tif float(sm["life"]) <= 0.0:
\t\t\tsmite_effects.remove_at(i)

\t# Mana Regeneration & Single-Target Melee Arcane Smite (never crosses the screen)
\thero_mana = minf(hero_max_mana, hero_mana + mana_regen_per_sec * delta)
\tvar smite_target = null
\tfor e in enemies:
\t\tif e["dead"]: continue
\t\tvar max_reach := (64.0 if bool(e.get("is_gigantic_boss", false)) else 32.0) + 14.0
\t\tvar dist := float(e["x"]) - hero_x
\t\tif dist >= -8.0 and dist <= max_reach:
\t\t\tsmite_target = e; break
\tif hero_mana >= hero_max_mana and smite_target != null:
\t\t_trigger_mana_smite(smite_target, false)

\tif _echo_smite_timer > 0.0:
\t\t_echo_smite_timer -= delta
\t\tif _echo_smite_timer <= 0.0:
\t\t\tvar echo_t = null
\t\t\tfor e in enemies:
\t\t\t\tif e["dead"]: continue
\t\t\t\tvar max_reach := (64.0 if bool(e.get("is_gigantic_boss", false)) else 32.0) + 18.0
\t\t\t\tvar dist := float(e["x"]) - hero_x
\t\t\t\tif dist >= -8.0 and dist <= max_reach:
\t\t\t\t\techo_t = e; break
\t\t\tif echo_t != null:
\t\t\t\t_trigger_mana_smite(echo_t, true)

\t# Update hit flashes & ranged enemy projectiles
\tfor en in enemies:
\t\tif en["dead"]: continue
\t\tif float(en.get("flash", 0.0)) > 0.0:
\t\t\ten["flash"] = maxf(0.0, float(en["flash"]) - delta)
\t\tif float(en.get("boss_attack_flash", 0.0)) > 0.0:
\t\t\ten["boss_attack_flash"] = maxf(0.0, float(en["boss_attack_flash"]) - delta)
\t\tvar dist := float(en["x"]) - hero_x
\t\tif bool(en["ranged"]) and dist <= float(en.get("range_px", 120)) and dist > 32.0:
\t\t\ten["cd"] = float(en["cd"]) - delta
\t\t\tif float(en["cd"]) <= 0.0:
\t\t\t\ten["cd"] = 1.85
\t\t\t\tprojectiles.append({"x": float(en["x"]) - 4.0, "y": 62.0, "vx": -115.0, "dmg": en["atk"], "color": en["accent"]})

\tfor i in range(projectiles.size() - 1, -1, -1):
\t\tvar pr: Dictionary = projectiles[i]
\t\tpr["x"] = float(pr["x"]) + float(pr["vx"]) * delta
\t\tif float(pr["x"]) <= hero_x + 18.0:
\t\t\t_damage_hero(pr["dmg"], null)
\t\t\tprojectiles.remove_at(i)
\t\telif float(pr["x"]) < 0.0:
\t\t\tprojectiles.remove_at(i)

\tif hero_anim == "death": return

\tfor chest in chests:
\t\tif not chest["opened"] and absf(float(chest["x"]) - hero_x) <= 24.0:
\t\t\thero_anim = "open_chest"; chest["progress"] += delta
\t\t\tif float(chest["progress"]) >= 1.15: _open_chest(chest)
\t\t\treturn

\tvar target = null
\tfor e in enemies:
\t\tif not e["dead"]: target = e; break

\tvar engage_dist := 64.0 if (target != null and bool(target.get("is_gigantic_boss", false))) else 32.0
\tif target != null and (float(target["x"]) - hero_x) <= engage_dist:
\t\t_out_of_combat = 0.0; hero_anim = "attack"
\t\tvar is_gigantic := bool(target.get("is_gigantic_boss", false))
\t\tif is_gigantic:
\t\t\t# Modest in-combat grit during prolonged Gigantic Boss duels for rhythmic back-and-forth trading
\t\t\thero_hp = BigNumber.add(hero_hp, BigNumber.mul_num(get_regen_per_sec(), delta * 0.35))
\t\t\tif BigNumber.gte(hero_hp, hero_max_hp): hero_hp = hero_max_hp.duplicate()
\t\tvar aspd := get_attack_speed() * (1.6 if _frenzy_timer > 0.0 else 1.0)
\t\t_attack_cd -= delta
\t\tif _attack_cd <= 0.0:
\t\t\t_attack_cd = 1.0 / maxf(0.2, aspd)
\t\t\t_strike_enemy(target)
\t\tif not target["dead"]:
\t\t\ttarget["cd"] -= delta
\t\t\tif float(target["cd"]) <= 0.0:
\t\t\t\tif is_gigantic:
\t\t\t\t\ttarget["cd"] = float(target.get("atk_interval", 2.05))
\t\t\t\t\ttarget["boss_strikes"] = int(target.get("boss_strikes", 0)) + 1
\t\t\t\t\ttarget["boss_attack_flash"] = 0.28
\t\t\t\t\tvar is_sig := (int(target["boss_strikes"]) % 3) == 0
\t\t\t\t\tvar swing_dmg: Dictionary = BigNumber.mul_num(target["atk"], 1.15) if is_sig else target["atk"]
\t\t\t\t\tif is_sig:
\t\t\t\t\t\t_push_float(float(target["x"]) - 36.0, -34.0, str(target.get("signature", "TITAN SLAM!")), target["accent"])
\t\t\t\t\t_damage_hero(swing_dmg, target)
\t\t\t\telse:
\t\t\t\t\ttarget["cd"] = float(target.get("atk_interval", 1.75))
\t\t\t\t\t_damage_hero(target["atk"], target)
\telse:
\t\thero_anim = "walk"; _out_of_combat += delta
\t\tvar walk := minf(stage_width / 160.0, (stage_width / 660.0) * maxf(0.35, 1.0 + float(_skills_cache.get("moveSpeedPct", 0.0)) + float(relics.get("chrono_stride", 0)) * 0.12)) * delta
\t\thero_x += walk; scroll_offset += walk * 0.45
\t\tif _out_of_combat > 0.8:
\t\t\thero_hp = BigNumber.add(hero_hp, BigNumber.mul_num(get_regen_per_sec(), delta))
\t\t\tif BigNumber.gte(hero_hp, hero_max_hp): hero_hp = hero_max_hp.duplicate()
\t\tif hero_x >= stage_width - 28.0: _complete_stage()

func _strike_enemy(target: Dictionary) -> void:
\t_hit_counter += 1
\tvar mana_gain := float(_skills_cache.get("manaOnHit", 0.0)) + float(relics.get("aether_siphon", 0)) * 4.0
\thero_mana = minf(hero_max_mana, hero_mana + mana_gain)
\tvar is_rampage := bool(_skills_cache.get("cataclysmic_rampage", false)) and (_hit_counter % 5 == 0)
\tvar ct := _roll_crit_tier(get_crit_chance(), 1 if is_rampage else 0)
\tvar dmg := get_hero_damage()
\tif ct > 0: dmg = BigNumber.mul(dmg, BigNumber.pow_bn(get_crit_damage(), float(ct)))
\tif is_rampage:
\t\tdmg = BigNumber.mul_num(dmg, 5.0); _frenzy_timer = 6.0
\ttarget["hp"] = BigNumber.sub(target["hp"], dmg)
\ttarget["flash"] = 0.10
\tvar lbl := BigNumber.fmt(dmg) + ("!" if ct >= 1 else "")
\tvar fy := randf_range(-20.0, 16.0) if bool(target.get("is_gigantic_boss", false)) else 34.0
\t_push_float(float(target["x"]) + randf_range(-16.0, 12.0), fy, lbl, _crit_tier_color(ct))
\tif float(target["hp"]["m"]) <= 0.0: _on_enemy_killed(target)

func _trigger_mana_smite(target: Dictionary, is_echo: bool) -> void:
\tif not is_echo:
\t\thero_mana = hero_max_mana * 0.30 if bool(_skills_cache.get("astral_supernova", false)) else 0.0
\t\tvar echo_chance := minf(0.85, float(_skills_cache.get("specialEchoChance", 0.0)) + float(relics.get("cosmic_echo", 0)) * 0.07)
\t\tif echo_chance > 0.0 and randf() < echo_chance:
\t\t\t_echo_smite_timer = 0.24
\thero_anim = "attack"
\tvar sw: Dictionary = SpriteFactory.SWORD_TIERS[clampi(sword_tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)]
\tvar pcol: Color = Color("#38BDF8") if str(sw["aura"]) == "none" else sw["aura_primary"]
\tvar scol: Color = Color("#E0F2FE") if str(sw["aura"]) == "none" else sw["aura_secondary"]
\tvar ct := _roll_crit_tier(get_crit_chance() + float(_skills_cache.get("specialCritBonus", 0.0)), 1 if bool(_skills_cache.get("astral_supernova", false)) else 0)
\tvar sdmg := get_special_smite_damage()
\tif ct > 0: sdmg = BigNumber.mul(sdmg, BigNumber.pow_bn(get_crit_damage(), float(ct)))
\tif (bool(target.get("is_boss", false)) or bool(target.get("is_mini", false))):
\t\tvar boss_b := float(relics.get("boss_hunter", 0)) * 0.25
\t\tif boss_b > 0.0: sdmg = BigNumber.mul_num(sdmg, 1.0 + boss_b)
\tvar is_g := bool(target.get("is_gigantic_boss", false))
\tvar iy_off := minf(82.0, float(target.get("height_px", 168.0)) * 0.42) if is_g else (30.0 if bool(target.get("hovering", false)) else (24.0 if bool(target.get("is_boss", false)) else 18.0))
\tsmite_effects.append({
\t\t"hero_x": hero_x,
\t\t"target_x": float(target["x"]) + (0.0 if is_g else 12.0),
\t\t"impact_y_off": iy_off,
\t\t"primary": pcol,
\t\t"secondary": scol,
\t\t"life": 0.48,
\t\t"max_life": 0.48,
\t\t"seed": randf() * 100.0 + stage_elapsed * 13.0
\t})
\ttarget["hp"] = BigNumber.sub(target["hp"], sdmg)
\ttarget["flash"] = 0.14
\tvar fy := randf_range(-20.0, 16.0) if is_g else 30.0
\tvar lbl := ("ECHO SMITE " if is_echo else "SMITE ") + BigNumber.fmt(sdmg) + ("!" if ct >= 1 else "")
\t_push_float(float(target["x"]) + randf_range(-12.0, 12.0), fy, lbl, _crit_tier_color(ct) if ct > 0 else pcol)
\tif float(target["hp"]["m"]) <= 0.0:
\t\t_on_enemy_killed(target)

func _on_enemy_killed(target: Dictionary) -> void:
\ttarget["dead"] = true
\tvar scholar_bn := BigNumber.pow_bn(1.25, float(relics.get("scholars_constellation", 0)))
\tvar xp_mult_bn := BigNumber.mul_num(scholar_bn, maxf(0.25, 1.0 + float(_skills_cache.get("xpPct", 0.0))))
\tgrant_xp(BigNumber.mul(target["xp"], xp_mult_bn))
\tif bool(target.get("is_gigantic_boss", false)):
\t\t_push_float(float(target["x"]) - 28.0, -24.0, "TITAN SLAIN!", Color("#FDE047"))
\t\tchests.append({"x": maxf(48.0, float(target["x"]) - 28.0), "gilded": true, "opened": false, "progress": 0.0})
\t\tchests.append({"x": minf(stage_width - 42.0, float(target["x"]) + 6.0), "gilded": true, "opened": false, "progress": 0.0})
\telif target["is_mini"] or target["is_boss"]:
\t\tchests.append({"x": target["x"], "gilded": target["is_boss"], "opened": false, "progress": 0.0})

func _damage_hero(incoming: Dictionary, attacker) -> void:
\tvar forge_bonus := get_forge_bonus_mult()
\tvar a_lv := float(armor_inventory.get(armor_tier, {"level":0})["level"]) * forge_bonus
\tvar flat_armor := SpriteFactory.get_armor_defense(armor_tier, a_lv) + float(_skills_cache.get("flatArmor", 0.0)) + float(relics.get("titans_bloodline", 0)) * 25.0 + float(get_total_apex_level()) * 25.0
\tvar after_arm := BigNumber.sub(incoming, BigNumber.make(flat_armor))
\tvar min_chip := BigNumber.mul_num(incoming, 0.15)
\tvar base_hit: Dictionary = after_arm if BigNumber.gte(after_arm, min_chip) else min_chip
\tvar taken := BigNumber.mul_num(base_hit, 1.0 - clampf(float(_skills_cache.get("damageReduction", 0.0)), 0.0, 0.80))
\t# Anti-one-shot cap for Gigantic Boss duels so fights remain tense back-and-forth exchanges
\tif attacker != null and bool(attacker.get("is_gigantic_boss", false)):
\t\tvar heavy_threshold := BigNumber.mul_num(hero_max_hp, 0.85)
\t\tvar cap_pct := 0.28 if BigNumber.gte(taken, heavy_threshold) else 0.22
\t\tvar cap_bn := BigNumber.mul_num(hero_max_hp, cap_pct)
\t\tif BigNumber.gte(taken, cap_bn):
\t\t\ttaken = cap_bn
\thero_hp = BigNumber.sub(hero_hp, taken)
\t_push_float(hero_x - 2.0, 24.0, "-" + BigNumber.fmt(taken), Color("#FB7185"))
\tif float(hero_hp["m"]) <= 0.0:
\t\tif bool(_skills_cache.get("immortal_bastion", false)) and _immortal_cd <= 0.0:
\t\t\t_immortal_cd = 45.0; hero_hp = BigNumber.mul_num(hero_max_hp, 0.5); return
\t\thero_hp = BigNumber.make(0.0); hero_anim = "death"; _death_timer = 2.0
\t\tdied_this_stage = true; consecutive_stage_deaths += 1

func _roll_gear_tier(list: Array) -> int:
\tvar pool: Array = []
\tfor item in list:
\t\tvar min_s := int(item["min_stage"])
\t\tif stage >= min_s: pool.append(int(item["tier"]))
\tif pool.is_empty(): return 0
\treturn pool[randi() % pool.size()]

func _award_copy(inv: Dictionary, tier: int) -> void:
\tvar slot: Dictionary = inv[tier]
\tif not slot["owned"]:
\t\tslot["owned"] = true
\telse:
\t\tslot["duplicates"] = int(slot["duplicates"]) + 1
\t\tif auto_fuse_duplicates and int(slot["level"]) < SpriteFactory.MAX_FORGE_LEVEL:
\t\t\tsacrifice_duplicate(inv, tier)

func sacrifice_duplicate(inv: Dictionary, tier: int) -> bool:
\tvar slot: Dictionary = inv[tier]
\tif not slot["owned"] or int(slot["duplicates"]) <= 0 or int(slot["level"]) >= SpriteFactory.MAX_FORGE_LEVEL:
\t\treturn false
\tslot["duplicates"] = int(slot["duplicates"]) - 1
\tslot["level"] = int(slot["level"]) + 1
\trecalculate_stats(); SaveSystem.save_game(); state_changed.emit(); return true

func sacrifice_all_duplicates(inv: Dictionary, tier: int) -> bool:
\tvar slot: Dictionary = inv[tier]
\tvar room := SpriteFactory.MAX_FORGE_LEVEL - int(slot["level"])
\tvar take := mini(int(slot["duplicates"]), room)
\tif not slot["owned"] or take <= 0:
\t\treturn false
\tslot["duplicates"] = int(slot["duplicates"]) - take
\tslot["level"] = int(slot["level"]) + take
\trecalculate_stats(); SaveSystem.save_game(); state_changed.emit(); return true

func _open_chest(chest: Dictionary) -> void:
\tchest["opened"] = true
\t_award_copy(armor_inventory, _roll_gear_tier(SpriteFactory.ARMOR_TIERS))
\t_award_copy(sword_inventory, _roll_gear_tier(SpriteFactory.SWORD_TIERS))
\t_push_float(float(chest["x"]), 28.0, "LOOT CHEST!", Color("#FDE047"))
\trecalculate_stats(); SaveSystem.save_game(); state_changed.emit()

func grant_xp(amount: Dictionary) -> void:
\txp = BigNumber.add(xp, amount)
\tvar req := get_xp_required(level); var guard := 0
\twhile BigNumber.gte(xp, req) and guard < 500:
\t\txp = BigNumber.sub(xp, req); level += 1
\t\tstat_points += 2 + int(relics.get("prodigy_tome", 0))
\t\treq = get_xp_required(level); guard += 1
\tif guard > 0:
\t\tauto_spend_stat_points()
\t\trecalculate_stats(); hero_hp = hero_max_hp.duplicate(); state_changed.emit()

func can_ascend() -> bool:
\tvar pending := get_pending_astral_shards()
\tif float(pending["m"]) <= 0.0: return false
\tif run_start_stage > 1 and highest_stage <= run_start_stage and stages_cleared_this_run < 1:
\t\treturn false
\treturn true

func ascend() -> bool:
\tif not can_ascend(): return false
\tvar pending := get_pending_astral_shards()
\tvar prev_highest := highest_stage
\tvar earned_sp := get_pending_ascension_sp()
\tastral_shards = BigNumber.add(astral_shards, pending)
\tascensions += 1
\tif earned_sp > 0:
\t\tskill_points += earned_sp
\t\tbest_ascended_stage = prev_highest
\telif prev_highest > best_ascended_stage:
\t\tbest_ascended_stage = prev_highest
\tvar starter_forge := clampi(int(relics.get("ancestral_blade", 0)), 0, SpriteFactory.MAX_FORGE_LEVEL)
\tvar waystone_lv := int(relics.get("stage_momentum", 0))
\tlevel = 1; xp = BigNumber.make(0.0)
\tstat_points = 4 + int(relics.get("prodigy_tome", 0)) + waystone_lv * 4
\tstr_stat = 2; vit_stat = 2; dex_stat = 2; mna_stat = 2
\tarmor_tier = 0; sword_tier = 0
\t_init_inventories(starter_forge)
\t# Persistent Constellation Skill Web stays intact across Ascensions!
\tlock_stage = false
\tauto_spend_stat_points()
\trecalculate_stats()
\tvar start_stage := compute_power_scaled_start_stage(waystone_lv, prev_highest) if safe_start_enabled else 1
\trun_start_stage = maxi(1, start_stage)
\tstage = run_start_stage; highest_stage = run_start_stage
\tstages_cleared_this_run = 0; consecutive_stage_deaths = 0
\tspawn_stage(); SaveSystem.save_game(); state_changed.emit()
\treturn true

func buy_relic(relic_id: String) -> bool:
\tif not RELIC_DEFS.has(relic_id): return false
\tvar def: Dictionary = RELIC_DEFS[relic_id]
\tvar cur_lv := int(relics.get(relic_id, 0))
\tvar max_lv := int(def["max"])
\tif max_lv >= 0 and cur_lv >= max_lv: return false
\tvar cost_bn := get_relic_cost(relic_id)
\tif not BigNumber.gte(astral_shards, cost_bn): return false
\tastral_shards = BigNumber.sub(astral_shards, cost_bn)
\tif float(astral_shards["m"]) < 0.0: astral_shards = BigNumber.make(0.0)
\trelics[relic_id] = cur_lv + 1
\tif relic_id == "auto_scribe":
\t\tauto_allocate_stats = true; auto_spend_stat_points()
\trecalculate_stats(); SaveSystem.save_game(); state_changed.emit()
\treturn true

func _complete_stage() -> void:
\tif not died_this_stage:
\t\tstat_points += get_deathless_bonus()
\t\tauto_spend_stat_points()
\t\trecalculate_stats()
\tconsecutive_stage_deaths = 0
\tstages_cleared_this_run += 1
\tstage_cleared.emit({"stage": stage, "time": stage_elapsed, "deathless": not died_this_stage})
\tif not lock_stage: stage += 1; highest_stage = maxi(highest_stage, stage)
\tSaveSystem.save_game(); spawn_stage(); state_changed.emit()

func respec_skills() -> void:
\tvar refunded := SkillTreeData.get_unlocked_base_count(unlocked_skills) + maxi(0, apex_skill_sp_levels)
\tif refunded <= 0:
\t\treturn
\tunlocked_skills.clear()
\tapex_skill_sp_levels = 0
\tskill_points += refunded
\trecalculate_stats(); SaveSystem.save_game(); state_changed.emit()

func export_base64_save() -> String:
\tvar raw := JSON.stringify(SaveSystem.serialize_state())
\treturn Marshalls.utf8_to_base64(raw)

func import_base64_save(encoded: String) -> Dictionary:
\tvar cleaned := encoded.strip_edges()
\tif cleaned.is_empty():
\t\treturn {"ok": false, "message": "Paste a Base64 save string first."}
\tvar decoded := Marshalls.base64_to_utf8(cleaned)
\tvar parsed = JSON.parse_string(decoded)
\tif typeof(parsed) != TYPE_DICTIONARY:
\t\treturn {"ok": false, "message": "Invalid Base64 save string."}
\tSaveSystem.apply_dict(parsed)
\trecalculate_stats()
\tspawn_stage()
\tSaveSystem.save_game()
\tdisplay_settings_changed.emit()
\tstate_changed.emit()
\treturn {"ok": true, "message": "Save restored successfully!"}

func hard_reset() -> void:
\tlevel = 1; xp = BigNumber.make(0.0); stat_points = 4; skill_points = 1; skill_points_purchased = 0
\tstr_stat = 2; vit_stat = 2; dex_stat = 2; mna_stat = 2
\tarmor_tier = 0; sword_tier = 0; _init_inventories(0)
\tauto_fuse_duplicates = false; auto_allocate_stats = false; safe_start_enabled = true
\tunlocked_skills.clear(); apex_skill_shard_levels = 0; apex_skill_sp_levels = 0
\tstage = 1; highest_stage = 1; best_ascended_stage = 0; run_start_stage = 1; lock_stage = false
\tascensions = 0; astral_shards = BigNumber.make(0.0); relics.clear(); active_speed = 1
\tstages_cleared_this_run = 0; consecutive_stage_deaths = 0
\trecalculate_stats(); spawn_stage(); SaveSystem.save_game(); state_changed.emit()
`,
    },
    {
      path: 'scripts/SaveSystem.gd',
      language: 'gdscript',
      summary: `Versioned JSON v6 save system persisting monitor preference, overlay visibility mode, Mana, Auto-Stat, ${ARMOR_TIERS.length}-armor/${SWORD_TIERS.length}-sword +50 forge inventories, ${SKILL_NODES.length}-node skill web, and ${ASCENSION_RELICS.length} Ascension relics.`,
      content: `extends Node
## Autoload: SaveSystem (Schema v6)

const SAVE_PATH := "user://taskbar_knight_save.json"
const SAVE_VERSION := 6

func serialize_state() -> Dictionary:
\treturn {
\t\t"version": SAVE_VERSION,
\t\t"last_saved_timestamp": int(Time.get_unix_time_from_system()),
\t\t"target_screen": GameEngine.target_screen,
\t\t"clickthrough_sky": GameEngine.clickthrough_sky,
\t\t"always_on_top": GameEngine.always_on_top,
\t\t"active_speed": GameEngine.active_speed,
\t\t"level": GameEngine.level, "xp": GameEngine.xp,
\t\t"stat_points": GameEngine.stat_points, "skill_points": GameEngine.skill_points,
\t\t"skill_points_purchased": GameEngine.skill_points_purchased,
\t\t"str": GameEngine.str_stat, "vit": GameEngine.vit_stat,
\t\t"dex": GameEngine.dex_stat, "mna": GameEngine.mna_stat,
\t\t"armor_tier": GameEngine.armor_tier, "sword_tier": GameEngine.sword_tier,
\t\t"armor_inventory": GameEngine.armor_inventory, "sword_inventory": GameEngine.sword_inventory,
\t\t"auto_fuse_duplicates": GameEngine.auto_fuse_duplicates,
\t\t"auto_allocate_stats": GameEngine.auto_allocate_stats,
\t\t"safe_start_enabled": GameEngine.safe_start_enabled,
\t\t"run_start_stage": GameEngine.run_start_stage,
\t\t"unlocked_skills": GameEngine.unlocked_skills,
\t\t"apex_skill_shard_levels": GameEngine.apex_skill_shard_levels,
\t\t"apex_skill_sp_levels": GameEngine.apex_skill_sp_levels,
\t\t"stage": GameEngine.stage, "highest_stage": GameEngine.highest_stage,
\t\t"best_ascended_stage": GameEngine.best_ascended_stage,
\t\t"lock_stage": GameEngine.lock_stage, "ascensions": GameEngine.ascensions,
\t\t"astral_shards": GameEngine.astral_shards, "relics": GameEngine.relics
\t}

func save_game() -> void:
\tvar file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
\tif file: file.store_string(JSON.stringify(serialize_state())); file.close()

func load_game() -> void:
\tif not FileAccess.file_exists(SAVE_PATH): return
\tvar file := FileAccess.open(SAVE_PATH, FileAccess.READ)
\tif not file: return
\tvar parsed = JSON.parse_string(file.get_as_text()); file.close()
\tif typeof(parsed) == TYPE_DICTIONARY: apply_dict(parsed)

func _hydrate_inventory(raw_inv, target_inv: Dictionary, max_tier: int) -> void:
\tif typeof(raw_inv) != TYPE_DICTIONARY: return
\tfor t in range(max_tier + 1):
\t\tvar key_str := str(t)
\t\tif raw_inv.has(key_str) or raw_inv.has(t):
\t\t\tvar slot = raw_inv[key_str] if raw_inv.has(key_str) else raw_inv[t]
\t\t\tif typeof(slot) == TYPE_DICTIONARY:
\t\t\t\ttarget_inv[t] = {
\t\t\t\t\t"owned": bool(slot.get("owned", t == 0)) or (t == 0),
\t\t\t\t\t"level": clampi(int(slot.get("level", 0)), 0, SpriteFactory.MAX_FORGE_LEVEL),
\t\t\t\t\t"duplicates": maxi(0, int(slot.get("duplicates", 0)))
\t\t\t\t}

func apply_dict(d: Dictionary) -> void:
\tGameEngine.target_screen = int(d.get("target_screen", -1))
\tGameEngine.clickthrough_sky = bool(d.get("clickthrough_sky", false))
\tGameEngine.always_on_top = bool(d.get("always_on_top", true))
\tGameEngine.active_speed = maxi(1, int(d.get("active_speed", 1)))
\tGameEngine.level = maxi(1, int(d.get("level", 1)))
\tGameEngine.xp = d.get("xp", { "m": 0.0, "e": 0 })
\tGameEngine.stat_points = maxi(0, int(d.get("stat_points", 4)))
\tGameEngine.skill_points = maxi(0, int(d.get("skill_points", 1)))
\tGameEngine.skill_points_purchased = maxi(0, int(d.get("skill_points_purchased", 0)))
\tGameEngine.str_stat = maxi(1, int(d.get("str", 2)))
\tGameEngine.vit_stat = maxi(1, int(d.get("vit", 2)))
\tGameEngine.dex_stat = maxi(1, int(d.get("dex", 2)))
\tGameEngine.mna_stat = maxi(1, int(d.get("mna", 2)))
\t_hydrate_inventory(d.get("armor_inventory", null), GameEngine.armor_inventory, SpriteFactory.ARMOR_TIERS.size() - 1)
\t_hydrate_inventory(d.get("sword_inventory", null), GameEngine.sword_inventory, SpriteFactory.SWORD_TIERS.size() - 1)
\tGameEngine.armor_tier = clampi(int(d.get("armor_tier", 0)), 0, SpriteFactory.ARMOR_TIERS.size() - 1)
\tif not bool(GameEngine.armor_inventory[GameEngine.armor_tier]["owned"]): GameEngine.armor_tier = 0
\tGameEngine.sword_tier = clampi(int(d.get("sword_tier", 0)), 0, SpriteFactory.SWORD_TIERS.size() - 1)
\tif not bool(GameEngine.sword_inventory[GameEngine.sword_tier]["owned"]): GameEngine.sword_tier = 0
\tGameEngine.auto_fuse_duplicates = bool(d.get("auto_fuse_duplicates", false))
\tGameEngine.auto_allocate_stats = bool(d.get("auto_allocate_stats", false))
\tGameEngine.safe_start_enabled = bool(d.get("safe_start_enabled", true))
\tGameEngine.unlocked_skills = d.get("unlocked_skills", {})
\tGameEngine.apex_skill_shard_levels = maxi(0, int(d.get("apex_skill_shard_levels", 0)))
\tGameEngine.apex_skill_sp_levels = maxi(0, int(d.get("apex_skill_sp_levels", 0)))
\tGameEngine.stage = maxi(1, int(d.get("stage", 1)))
\tGameEngine.highest_stage = maxi(GameEngine.stage, int(d.get("highest_stage", 1)))
\tGameEngine.run_start_stage = clampi(int(d.get("run_start_stage", 1)), 1, GameEngine.highest_stage)
\tGameEngine.lock_stage = bool(d.get("lock_stage", false))
\tGameEngine.ascensions = maxi(0, int(d.get("ascensions", 0)))
\tGameEngine.best_ascended_stage = maxi(0, int(d.get("best_ascended_stage", GameEngine.highest_stage if GameEngine.ascensions > 0 else 0)))
\tGameEngine.astral_shards = d.get("astral_shards", { "m": 0.0, "e": 0 })
\tGameEngine.relics = d.get("relics", {})
\t# Refund retired Celestial Auto-Ascension relic (50,000,000 Astral Shards)
\tif int(GameEngine.relics.get("auto_ascend", 0)) >= 1:
\t\tGameEngine.relics.erase("auto_ascend")
\t\tGameEngine.astral_shards = BigNumber.add(GameEngine.astral_shards, BigNumber.make(50000000.0))
\t# Refund retired Skillful Awakening SP-discount relic (SP is now earned strictly via record-breaking Ascensions)
\tvar old_awk := int(GameEngine.relics.get("skillful_awakening", 0))
\tif old_awk >= 1:
\t\tGameEngine.relics.erase("skillful_awakening")
\t\tvar ref := BigNumber.make(0.0)
\t\tfor ri in range(mini(25, old_awk)):
\t\t\tref = BigNumber.add(ref, BigNumber.mul_num(BigNumber.pow_bn(1.95, float(ri)), 5.0))
\t\tGameEngine.astral_shards = BigNumber.add(GameEngine.astral_shards, ref)
`,
    },
    {
      path: 'scripts/GearPreviewCanvas.gd',
      language: 'gdscript',
      summary: 'Live animated pixel Knight + Armor + Sword + elemental aura canvas used in both the Living Biome Diorama and the Armory & Forge Preview Stage.',
      content: buildGearPreviewCanvasGd(),
    },
    {
      path: 'scripts/SwordThumbCanvas.gd',
      language: 'gdscript',
      summary: 'Live animated pixel Sword + elemental aura & forge gleam thumbnail rendered for all 30 swords in the Armory grid.',
      content: buildSwordThumbCanvasGd(),
    },
    {
      path: 'scripts/ArmorThumbCanvas.gd',
      language: 'gdscript',
      summary: 'Live animated pixel Armor / Knight mini preview thumbnail rendered for all 10 armor plates in the Armory grid.',
      content: buildArmorThumbCanvasGd(),
    },
    {
      path: 'scripts/SkillWebCanvas.gd',
      language: 'gdscript',
      summary: `Interactive pan-and-zoom branching Constellation Skill Web canvas rendering all ${SKILL_NODES.length} nodes, parent-child connecting lines, 4 wing column zones, Row 19 Ultimates, and the Row 21 Infinite Finale.`,
      content: buildSkillWebCanvasGd(),
    },
    {
      path: 'scripts/PopupWindowManager.gd',
      language: 'gdscript',
      summary: `Unified single-window themed Command Hub (opened via taskbar icon) combining Knight & Realm, animated Armory & Forge, interactive branching ${SKILL_NODES.length}-node Constellation Skill Web, ${ASCENSION_RELICS.length} Ascension Relics, and Multi-Monitor Settings.`,
      content: buildPopupWindowManagerGd(),
    },
    {
      path: '.gitignore',
      language: 'text',
      summary: 'Standard Godot 4 .gitignore keeping export_presets.cfg tracked for GitHub Actions CI.',
      content: `.godot/
build/
*.exe
*.pck
`,
    },
    {
      path: 'README.md',
      language: 'markdown',
      summary: `Taskbar Knight setup guide, multi-monitor docking, unified Command Hub UI, ${BIOMES.length} biomes, ${ENEMY_ROSTER.length} biome enemies, ${SWORD_TIERS.length} swords, Power-Scaled Ascension, and CI instructions.`,
      content: `# Taskbar Knight (Godot 4.3+)

A **100-pixel-tall**, transparent, always-on-top Windows desktop idle RPG anchored directly above the Windows taskbar.

## Key Features
- **Multi-Monitor Support & Auto-Width Docking:** Open **Settings** from the unified character window to switch which monitor hosts the overlay—or press \`Win + Shift + Left/Right\`—and the 100px strip automatically resizes to match the full usable width of that monitor.
- **Full-Visibility 100px Overlay:** All trees, bushes, rocks, parallax silhouettes, all 11 stage enemies, loot chests, Arcane Smite thunderbolts, and floating combat numbers render crisply across the full width of your screen without Windows \`SetWindowRgn\` clipping.
- **Non-Clickable Overlay & Taskbar Trigger:** The overlay is 100% click-through without clipping sprites or showing a black telemetry bar. Left-click the running **Taskbar Knight** icon in your Windows taskbar (or system tray) to directly open the unified Command Hub:
  1. **Knight & Realm:** Live animated biome diorama, color-coordinated Vitality (HP), Arcane Smite, and 2x Experience Curve bars, STR/VIT/DEX/MNA attribute cards, stage controls, and speed stepper.
  2. **Armory & Forge:** All ${ARMOR_TIERS.length} Armor Plates and ${SWORD_TIERS.length} Swords visible (including unacquired tiers!) with live animated thumbnails and an interactive Knight Preview Stage supporting Idle/Walk/Attack/Chest/Death animations.
  3. **Interactive Constellation Skill Web:** Pan-and-zoom branching constellation web displaying all ${SKILL_NODES.length} persistent nodes across 4 Wing Zones, Row 19 Ultimates, and the Row 21 Infinite Finale with glowing parent-child paths, record-based Ascension SP rewards, and 0-penalty Respec.
  4. **Ascension & Relics:** ${ASCENSION_RELICS.length} Relics and Power-Scaled Ascension Starts.
  5. **Settings:** Monitor switcher, Overlay rendering mode, Always-on-Top toggle, automation toggles, Base64 save backup/restore, and Quit Game.

## Automated Windows \`.exe\` CI & Releases
Publishing a new GitHub Release (or pushing to \`main\`) runs \`.github/workflows/build.yml\` (\`barichello/godot-ci:4.3\`) to build the standalone \`TaskbarKnight.exe\` and automatically attach it to the GitHub Release.
`,
    },
  ];
}

export async function downloadGodotProjectZip(): Promise<void> {
  const zip = new JSZip();
  const files = getGodotProjectFiles();
  for (const f of files) {
    zip.file(f.path, f.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'taskbar-knight-2.0-godot4.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
