/**
 * Complete, ready-to-push Godot 4.3+ (GDScript) repository generator for Taskbar Knight 2.0.
 * Synchronized with all 2.0 upgrades:
 * - 100px-tall transparent borderless click-through desktop overlay
 * - 20 Biomes (rotating every 5 stages across Stages 1-100+) & 82 Biome-Specific Enemies
 * - 10 Armor Plates & 30 Swords (chest-only drops + +0..+50 duplicate-sacrifice overlap forging)
 * - Mana core stat & auto-firing sword-element Special Waves
 * - 168-Node Persistent Constellation Skill Web funded by Astral Shards
 * - 26 Ascension Upgrades including 1x..100x Chrono Accelerator & Power-Scaled Ascension Starts
 * - Automated Windows .exe GitHub Actions workflow (barichello/godot-ci:4.3)
 */

import JSZip from 'jszip';
import {
  ARMOR_TIERS,
  ASCENSION_RELICS,
  BIOMES,
  ENEMY_ROSTER,
  SKILL_NODES,
  SWORD_TIERS,
} from '../game/gameData';

export interface GodotRepoFile {
  path: string;
  language: 'ini' | 'yaml' | 'gdscript' | 'glsl' | 'markdown' | 'text';
  summary: string;
  content: string;
}

function buildSkillTreeGd(): string {
  const entries = SKILL_NODES.map((n) => {
    const parents = n.parentIds.map((p) => `"${p}"`).join(', ');
    const effPairs = Object.entries(n.effect)
      .map(([k, v]) => `"${k}": ${typeof v === 'string' ? `"${v}"` : v}`)
      .join(', ');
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
\t\t"effect": { ${effPairs} }
\t}`;
  }).join(',\n');

  return `extends Node
## Autoload: SkillTreeData (Taskbar Knight)
## ONE Gigantic Interconnected Skill Web (${SKILL_NODES.length} nodes) with cross-wing Trade-Off Pacts
## and 7 Apex Ultimates strictly at Row 19 (the very bottom of the constellation).

const BRANCHES := {
\t"juggernaut": { "name": "Bastion Wing", "accent": Color("#60A5FA") },
\t"berserker": { "name": "Berserker Wing", "accent": Color("#F43F5E") },
\t"fortune": { "name": "Fortune Wing", "accent": Color("#D99B26") },
\t"arcanist": { "name": "Arcanist Wing", "accent": Color("#38BDF8") },
\t"hybrid": { "name": "Cross-Wing Pacts", "accent": Color("#C084FC") }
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

func can_unlock(node_id: String, unlocked_map: Dictionary, available_points: int) -> bool:
\tif available_points <= 0 or unlocked_map.get(node_id, false):
\t\treturn false
\tif not NODES.has(node_id):
\t\treturn false
\tvar parents: Array = NODES[node_id]["parents"]
\tif parents.is_empty():
\t\treturn true
\tfor pid in parents:
\t\tif unlocked_map.get(pid, false):
\t\t\treturn true
\treturn false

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
\t\t"waveRetentionBonus": 0.0,
\t\t"immortal_bastion": false, "cataclysmic_rampage": false,
\t\t"midas_singularity": false, "astral_supernova": false,
\t\t"bloodforged_juggernaut": false, "golden_warlord": false, "aether_alchemist": false
\t}
\tfor node_id in unlocked_map.keys():
\t\tif not unlocked_map[node_id] or not NODES.has(node_id):
\t\t\tcontinue
\t\tvar eff: Dictionary = NODES[node_id]["effect"]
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
      `\t{ "id": "${b.id}", "name": "${b.name}", "min_stage": ${b.minStage}, "top": Color("${b.topColor}"), "mid": Color("${b.midColor}"), "deep": Color("${b.deepColor}"), "accent": Color("${b.accentColor}"), "leaf": Color("${b.treeLeaf}"), "trunk": Color("${b.treeTrunk}"), "rock": Color("${b.rockColor}"), "hud_accent": Color("${b.hudAccent}") }`
  ).join(',\n');

  const enemyArray = ENEMY_ROSTER.map(
    (e) =>
      `\t{ "id": "${e.id}", "biome_id": "${e.biomeId}", "name": "${e.name}", "ranged": ${e.ranged ? 'true' : 'false'}, "hovering": ${e.hovering ? 'true' : 'false'}, "hp_f": ${e.hpFactor}, "atk_f": ${e.atkFactor}, "xp_f": ${e.xpFactor}, "primary": Color("${e.primaryColor}"), "secondary": Color("${e.secondaryColor}"), "accent": Color("${e.accentColor}") }`
  ).join(',\n');

  return `extends Node
## Autoload: SpriteFactory (Taskbar Knight — 100px Detailed Pixel Engine)
## Generates all ${BIOMES.length} Biomes, ${ARMOR_TIERS.length} Armor Plates (+0..+50 overlap math), ${SWORD_TIERS.length} Swords + Auras,
## Hero SpriteFrames (5 states), ${ENEMY_ROSTER.length} Biome-Specific Enemies, Loot Chests, and Mana Special Waves.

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

var _hero_cache: Dictionary = {}
var _sword_cache: Dictionary = {}
var _enemy_cache: Dictionary = {}

func get_biome_for_stage(stage: int) -> Dictionary:
\tvar idx := int(floor(float(max(0, stage - 1)) / 5.0)) % BIOMES.size()
\treturn BIOMES[idx]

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
\treturn round(6.0 * pow(ARMOR_DEF_STEP, FORGE_TIER_EQUIV * float(tier) + forge_level))

func get_sword_dmg_mult(tier: int, forge_level: float) -> float:
\t# Exact overlap guarantee: Sword Tier T at +50 == Sword Tier T+1 at +15
\treturn pow(SWORD_FORGE_STEP, FORGE_TIER_EQUIV * float(tier) + forge_level)

func _fill_rect(img: Image, x: int, y: int, w: int, h: int, col: Color) -> void:
\tfor py in range(max(0, y), min(img.get_height(), y + h)):
\t\tfor px in range(max(0, x), min(img.get_width(), x + w)):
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
\tmatch enemy_id:
\t\t"rabbit":
\t\t\t_fill_rect(img, 7, 16, 7, 5, primary); _fill_rect(img, 6, 12, 2, 4, primary); _fill_rect(img, 9, 12, 2, 4, primary); _fill_rect(img, 7, 13, 1, 2, accent)
\t\t"boar":
\t\t\t_fill_rect(img, 5, 14, 11, 7, primary); _fill_rect(img, 3, 16, 3, 3, secondary); _fill_rect(img, 3, 18, 2, 1, accent)
\t\t"ancient_dragon", "sky_leviathan", "crystal_hydra":
\t\t\t_fill_rect(img, 9, 2, 12, 8, secondary); _fill_rect(img, 3, 8, 7, 5, primary); _fill_rect(img, 8, 10, 12, 9, primary); _fill_rect(img, 9, 13, 10, 4, accent)
\t\t"spore_crawler", "toadstool_brute", "blight_myconid":
\t\t\t_fill_rect(img, 3, 4, 18, 6, primary); _fill_rect(img, 5, 2, 14, 3, secondary); _fill_rect(img, 6, 5, 3, 2, accent); _fill_rect(img, 14, 5, 3, 2, accent); _fill_rect(img, 7, 10, 10, 10, secondary); _fill_rect(img, 7, 20, 4, 4, primary); _fill_rect(img, 13, 20, 4, 4, primary)
\t\t"helios_colossus", "supernova_titan", "nebula_golem", "rot_behemoth", "amethyst_sentinel":
\t\t\t_fill_rect(img, 4, 3, 16, 15, primary); _fill_rect(img, 6, 1, 12, 3, accent); _fill_rect(img, 8, 8, 8, 4, Color.WHITE); _fill_rect(img, 5, 18, 5, 6, secondary); _fill_rect(img, 14, 18, 5, 6, secondary)
\t\t"astral_god", "cosmic_seraph", "astral_watcher", "aeon_archon", "eternal_monarch":
\t\t\t_fill_rect(img, 7, 3, 10, 14, secondary); _fill_rect(img, 8, 4, 8, 12, primary); _fill_rect(img, 9, 7, 6, 3, Color.WHITE); _fill_rect(img, 4, 10, 16, 1, accent)
\t\t_:
\t\t\t_fill_rect(img, 7, 7, 8, 6, primary); _fill_rect(img, 6, 13, 10, 7, secondary); _fill_rect(img, 8, 9, 2, 1, accent); _fill_rect(img, 7, 20, 3, 4, secondary); _fill_rect(img, 12, 20, 3, 4, secondary)
\tvar tex := ImageTexture.create_from_image(img)
\t_enemy_cache[enemy_id] = tex
\treturn tex

func build_chest_texture(gilded: bool, opened: bool) -> ImageTexture:
\tvar img := Image.create(16, 16, false, Image.FORMAT_RGBA8)
\timg.fill(Color(0, 0, 0, 0))
\tvar body := Color("#D99B26") if gilded else Color("#8C5327")
\tvar trim := Color("#FEF08A") if gilded else Color("#D99B26")
\tvar dark := Color("#78350F") if gilded else Color("#4E2A12")
\t_fill_rect(img, 2, 7, 12, 9, body); _fill_rect(img, 2, 7, 12, 2, trim); _fill_rect(img, 2, 11, 12, 1, dark); _fill_rect(img, 7, 10, 2, 3, trim)
\tif opened:
\t\t_fill_rect(img, 2, 3, 12, 3, dark); _fill_rect(img, 3, 4, 10, 1, trim)
\treturn ImageTexture.create_from_image(img)
`;
}

function buildRelicListGd(): string {
  return ASCENSION_RELICS.map(
    (r) =>
      `\t"${r.id}": { "name": "${r.name.replace(/"/g, '\\"')}", "base": ${r.baseCost}, "growth": ${r.costGrowth}, "max": ${r.maxLevel ?? -1} }`
  ).join(',\n');
}

export function getGodotProjectFiles(): GodotRepoFile[] {
  return [
    {
      path: 'project.godot',
      language: 'ini',
      summary: 'Godot 4.3 manifest configured for a 100px-tall transparent, borderless, always-on-top desktop overlay with crisp nearest-neighbor pixel filtering.',
      content: `; Engine configuration file.
; Taskbar Knight 2.0 — 100px Windows Desktop Overlay Idle RPG (Godot 4.3+)

config_version=5

[application]

config/name="Taskbar Knight"
config/description="100px-tall transparent Windows desktop idle RPG overlay with ${BIOMES.length} biomes, ${ENEMY_ROSTER.length} biome enemies, ${SWORD_TIERS.length} swords, decaying Mana Special waves, ${SKILL_NODES.length}-node persistent skill web, ${ASCENSION_RELICS.length} Ascension relics, Power-Scaled Ascension, and +50 gear forging."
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
window/size/resizable=false
window/size/borderless=true
window/size/always_on_top=true
window/size/transparent=true
window/per_pixel_transparency/allowed=true
window/subwindows/embed_subwindows=false

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
viewport/transparent_background=true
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
          mv /root/.local/share/godot/export_templates/4.3.stable ~/.local/share/godot/export_templates/

      - name: Create Build Output Directory
        run: mkdir -v -p build/windows

      - name: Export Standalone Windows Executable (Embedded PCK)
        run: |
          godot --headless --verbose --export-release "Windows Desktop" build/windows/TaskbarKnight.exe

      - name: Upload Windows Build Artifact
        uses: actions/upload-artifact@v6
        with:
          name: TaskbarKnight-Windows-x64
          path: build/windows/TaskbarKnight.exe
          retention-days: 30

  attach-to-release:
    name: Attach Executable to GitHub Release
    needs: export-windows
    if: github.event_name == 'release'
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
          find release-assets -type f -name 'TaskbarKnight.exe' -exec cp {} ./TaskbarKnight.exe \;
          ls -lh ./TaskbarKnight.exe

      - name: Attach TaskbarKnight.exe to GitHub Release
        env:
          GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
          RELEASE_TAG: \${{ github.event.release.tag_name }}
        run: gh release upload "$RELEASE_TAG" ./TaskbarKnight.exe --repo "$GITHUB_REPOSITORY" --clobber
`,
    },
    {
      path: 'scenes/Main.tscn',
      language: 'ini',
      summary: 'Root Godot 4.3 scene for the 100px overlay mounting scaled HeroSprite (1.65x), SwordAura shader, particles, and native PopupWindowManager.',
      content: `[gd_scene load_steps=4 format=3 uid="uid://taskbarknightmain"]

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
      summary: `Docks the 100px transparent borderless window flush above the Windows taskbar, renders ${BIOMES.length} biomes & Mana Special Waves, and updates click-through polygons.`,
      content: `extends Node2D
## Root OverlayManager (Taskbar Knight 2.0 — 100px Height)
## Docks a 100px-tall borderless transparent window flush above the Windows taskbar
## and dynamically updates DisplayServer.window_set_mouse_passthrough(polygon).

const OVERLAY_HEIGHT: int = 100
const GROUND_HEIGHT: int = 16

@onready var hero_sprite: AnimatedSprite2D = $ActorLayer/HeroSprite
@onready var sword_pivot: Node2D = $ActorLayer/HeroSprite/SwordPivot
@onready var sword_sprite: Sprite2D = $ActorLayer/HeroSprite/SwordPivot/SwordSprite
@onready var sword_particles: CPUParticles2D = $ActorLayer/HeroSprite/SwordPivot/SwordAuraParticles
@onready var popup_manager: Node = $PopupWindowManager

var _last_usable_rect: Rect2i = Rect2i()
var _screen_width: int = 1920
var _hover_time: float = 0.0
var _last_armor_tier: int = -1
var _last_sword_tier: int = -1

func _ready() -> void:
\tget_tree().root.transparent_bg = true
\tDisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_BORDERLESS, true)
\tDisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_TRANSPARENT, true)
\tDisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_ALWAYS_ON_TOP, true)
\t_dock_above_taskbar()
\t_sync_hero_visuals()
\t_update_clickthrough_polygon()

func _dock_above_taskbar() -> void:
\tvar usable_rect: Rect2i = DisplayServer.screen_get_usable_rect(0)
\tvar _full_size: Vector2i = DisplayServer.screen_get_size(0)
\tif usable_rect == _last_usable_rect:
\t\treturn
\t_last_usable_rect = usable_rect
\t_screen_width = max(640, usable_rect.size.x)

\tDisplayServer.window_set_size(Vector2i(_screen_width, OVERLAY_HEIGHT))
\tDisplayServer.window_set_position(Vector2i(usable_rect.position.x, usable_rect.end.y - OVERLAY_HEIGHT))
\tGameEngine.set_stage_width(float(_screen_width))

func _process(delta: float) -> void:
\t_hover_time += delta
\t_dock_above_taskbar()
\tGameEngine.tick(delta)
\t_sync_hero_visuals()
\t_update_clickthrough_polygon()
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

\thero_sprite.position = Vector2(GameEngine.hero_x, OVERLAY_HEIGHT - GROUND_HEIGHT - 19)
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

func _update_clickthrough_polygon() -> void:
\tvar hx := clampf(GameEngine.hero_x, 16.0, float(_screen_width - 36))
\tvar ground_top := float(OVERLAY_HEIGHT - GROUND_HEIGHT - 2)
\tvar hero_top := maxf(8.0, ground_top - 42.0)

\tvar polygon := PackedVector2Array([
\t\tVector2(0.0, float(OVERLAY_HEIGHT)),
\t\tVector2(0.0, ground_top),
\t\tVector2(hx - 18.0, ground_top),
\t\tVector2(hx - 18.0, hero_top),
\t\tVector2(hx + 28.0, hero_top),
\t\tVector2(hx + 28.0, ground_top),
\t\tVector2(float(_screen_width), ground_top),
\t\tVector2(float(_screen_width), float(OVERLAY_HEIGHT))
\t])
\tDisplayServer.window_set_mouse_passthrough(polygon)

func _unhandled_input(event: InputEvent) -> void:
\tif event is InputEventMouseButton and event.pressed:
\t\tif event.button_index == MOUSE_BUTTON_LEFT:
\t\t\tpopup_manager.toggle_summary_window()
\t\telif event.button_index == MOUSE_BUTTON_RIGHT:
\t\t\tpopup_manager.toggle_skill_tree_window()

func _draw() -> void:
\tvar biome: Dictionary = SpriteFactory.get_biome_for_stage(GameEngine.stage)
\tvar ground_y := float(OVERLAY_HEIGHT - GROUND_HEIGHT)

\t# Midground biome landmarks
\tvar spacing := 64.0
\tvar count := int(ceil(_screen_width / spacing)) + 2
\tvar base_idx := int(floor(GameEngine.scroll_offset / spacing))
\tvar frac := fmod(GameEngine.scroll_offset, spacing)
\tfor i in range(-1, count):
\t\tvar slot := base_idx + i
\t\tvar h := fmod(abs(sin(float(slot + GameEngine.stage * 31) * 12.9898) * 43758.5453), 1.0)
\t\tvar px := floor(float(i) * spacing - frac)
\t\tif h < 0.38:
\t\t\tdraw_rect(Rect2(px + 6, ground_y - 16, 4, 16), biome["trunk"])
\t\t\tdraw_rect(Rect2(px, ground_y - 30, 16, 14), biome["leaf"])
\t\t\tdraw_rect(Rect2(px + 3, ground_y - 35, 10, 5), biome["accent"])
\t\telif h < 0.70:
\t\t\tdraw_rect(Rect2(px, ground_y - 6, 12, 6), biome["leaf"])
\t\t\tdraw_rect(Rect2(px + 2, ground_y - 9, 8, 3), biome["top"])
\t\telse:
\t\t\tdraw_rect(Rect2(px, ground_y - 7, 11, 7), biome["rock"])

\t# 16px layered textured ground strip
\tdraw_rect(Rect2(0, ground_y, _screen_width, 3), biome["top"])
\tdraw_rect(Rect2(0, ground_y + 3, _screen_width, 5), biome["mid"])
\tdraw_rect(Rect2(0, ground_y + 8, _screen_width, 8), biome["deep"])

\t# Loot Chests (1.5x scaled)
\tfor chest in GameEngine.chests:
\t\tvar ctex := SpriteFactory.build_chest_texture(chest["gilded"], chest["opened"])
\t\tdraw_texture_rect(ctex, Rect2(chest["x"], ground_y - 24, 24, 24), false)

\t# Enemies + HP bars
\tfor enemy in GameEngine.enemies:
\t\tif enemy["dead"]:
\t\t\tcontinue
\t\tvar hover_y := -14.0 + sin(_hover_time * 4.0 + enemy["x"] * 0.05) * 4.0 if enemy["hovering"] else 0.0
\t\tvar etex := SpriteFactory.build_enemy_texture(enemy["id"], enemy["primary"], enemy["secondary"], enemy["accent"])
\t\tvar sz := 44.0 if enemy["is_boss"] else 36.0
\t\tdraw_texture_rect(etex, Rect2(enemy["x"], ground_y - sz + hover_y, sz, sz), false)
\t\tvar ratio := BigNumber.ratio(enemy["hp"], enemy["max_hp"])
\t\tdraw_rect(Rect2(enemy["x"] + 4, ground_y - sz - 5.0 + hover_y, 26, 4), Color(0.05, 0.07, 0.09, 0.85))
\t\tdraw_rect(Rect2(enemy["x"] + 5, ground_y - sz - 4.0 + hover_y, max(1.0, 24.0 * ratio), 2), Color("#F59E0B") if enemy["is_boss"] else Color("#EF4444"))

\t# Ranged Enemy Projectiles
\tfor proj in GameEngine.projectiles:
\t\tdraw_rect(Rect2(proj["x"], proj["y"], 9, 3), proj["color"])

\t# Auto-Firing Sword-Element Mana Special Waves (scales down visually as power halves per enemy)
\tfor wave in GameEngine.mana_waves:
\t\tvar pr := clampf(float(wave.get("power_ratio", 1.0)), 0.1, 1.0)
\t\tvar h_scale := 0.48 + 0.52 * pr
\t\tvar col: Color = wave["color"]
\t\tdraw_rect(Rect2(wave["x"] - 14, ground_y - 38 * h_scale, 14, 34 * h_scale), Color(col.r, col.g, col.b, 0.45 * pr))
\t\tdraw_rect(Rect2(wave["x"], ground_y - 42 * h_scale, 8, 40 * h_scale), Color(col.r, col.g, col.b, 0.35 + 0.65 * pr))
\t\tdraw_rect(Rect2(wave["x"] + 6, ground_y - 38 * h_scale, 4, 32 * h_scale), Color(1, 1, 1, 0.35 + 0.65 * pr))

\t# Hero Overhead HP + Mana Gauges
\tvar hp_r := BigNumber.ratio(GameEngine.hero_hp, GameEngine.hero_max_hp)
\tvar mp_r := clampf(GameEngine.hero_mana / maxf(1.0, GameEngine.hero_max_mana), 0.0, 1.0)
\tdraw_rect(Rect2(GameEngine.hero_x - 12, ground_y - 46, 26, 4), Color(0.05, 0.07, 0.09, 0.85))
\tdraw_rect(Rect2(GameEngine.hero_x - 11, ground_y - 45, max(1.0, 24.0 * hp_r), 2), Color("#10B981"))
\tdraw_rect(Rect2(GameEngine.hero_x - 12, ground_y - 42, 26, 3), Color(0.05, 0.07, 0.09, 0.85))
\tdraw_rect(Rect2(GameEngine.hero_x - 11, ground_y - 41, 24.0 * mp_r, 1), Color("#38BDF8"))

\t# Stage progress line along very bottom 2px edge
\tvar pct := clampf(GameEngine.hero_x / maxf(1.0, float(_screen_width - 28)), 0.0, 1.0)
\tdraw_rect(Rect2(0, OVERLAY_HEIGHT - 2, float(_screen_width) * pct, 2), biome["hud_accent"])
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
\tvar shift := int(floor(log(am) / log(10.0)))
\tam /= pow(10.0, float(shift))
\tvar exp := e + shift
\tif am >= 10.0: am /= 10.0; exp += 1
\telif am < 1.0 and am > 0.0: am *= 10.0; exp -= 1
\treturn { "m": sgn * am, "e": exp }

func add(a: Dictionary, b: Dictionary) -> Dictionary:
\tif a["m"] == 0.0: return b.duplicate()
\tif b["m"] == 0.0: return a.duplicate()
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
\tif a["m"] == 0.0 or n == 0.0: return { "m": 0.0, "e": 0 }
\treturn normalize(float(a["m"]) * n, int(a["e"]))

func pow_bn(base: float, exp_val: float) -> Dictionary:
\tif base <= 0.0: return { "m": 0.0, "e": 0 }
\tvar log10_v := exp_val * (log(base) / log(10.0))
\tvar e := int(floor(log10_v))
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
      summary: `Core simulation engine: 11 enemies/stage, Stage 10+ scaling, Over-Crit, 50% decaying Mana Special Waves, Power-Scaled Ascension Starts, ${ASCENSION_RELICS.length} Ascension relics, and persistent Skill Web.`,
      content: `extends Node
## Autoload: GameEngine (Taskbar Knight 2.0)

signal state_changed
signal stage_cleared(summary: Dictionary)

const RELIC_DEFS := {
${buildRelicListGd()}
}

var stage_width: float = 1920.0
var level: int = 1
var xp: Dictionary = { "m": 0.0, "e": 0 }
var stat_points: int = 4
var skill_points: int = 1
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

var stage: int = 1
var highest_stage: int = 1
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
var hero_mana: float = 20.0
var hero_max_mana: float = 72.0
var mana_regen_per_sec: float = 6.0
var hero_anim: String = "walk"
var scroll_offset: float = 0.0
var stage_elapsed: float = 0.0
var died_this_stage: bool = false
var enemies: Array = []
var projectiles: Array = []
var mana_waves: Array = []
var chests: Array = []

var _attack_cd: float = 0.0
var _death_timer: float = 0.0
var _immortal_cd: float = 0.0
var _hit_counter: int = 0
var _frenzy_timer: float = 0.0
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
\tif absf(next_w - stage_width) < 20.0:
\t\treturn
\tvar sc := next_w / maxf(1.0, stage_width)
\tstage_width = next_w
\thero_x = clampf(hero_x * sc, 16.0, stage_width - 28.0)
\tfor en in enemies:
\t\ten["x"] = clampf(float(en["x"]) * sc, 48.0, stage_width - 40.0)
\tfor ch in chests:
\t\tch["x"] = clampf(float(ch["x"]) * sc, 36.0, stage_width - 40.0)

func get_unlocked_max_speed() -> int:
\treturn mini(100, 1 + int(relics.get("chrono_accelerator", 0)))

func get_xp_required(lv: int) -> Dictionary:
\treturn BigNumber.mul_num(BigNumber.pow_bn(2.0, float(max(0, lv - 1))), 100.0)

func get_enemy_base_hp(stg: int) -> Dictionary:
\tvar s := float(max(0, stg - 1))
\tvar base := BigNumber.mul_num(BigNumber.pow_bn(1.48, s), 35.0)
\tif s <= 10.0: return base
\treturn BigNumber.mul(base, BigNumber.pow_bn(1.018, pow(s - 10.0, 1.42)))

func get_enemy_base_atk(stg: int) -> Dictionary:
\tvar s := float(max(0, stg - 1))
\tvar base := BigNumber.mul_num(BigNumber.pow_bn(1.36, s), 5.0)
\tif s <= 15.0: return base
\treturn BigNumber.mul(base, BigNumber.pow_bn(1.006, pow(s - 15.0, 1.32)))

func get_enemy_base_xp(stg: int) -> Dictionary:
\tvar s := float(max(0, stg - 1))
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

func recalculate_stats() -> void:
\t_skills_cache = SkillTreeData.aggregate_effects(unlocked_skills)
\tvar forge_bonus := 1.0 + float(relics.get("master_anvil", 0)) * 0.08 + float(relics.get("auto_forge_scribe", 0)) * 0.06
\tvar a_lv := float(armor_inventory.get(armor_tier, {"level":0})["level"]) * forge_bonus
\tvar hp_mult := SpriteFactory.get_armor_hp_mult(armor_tier, a_lv)
\tvar base_hp := (95.0 + vit_stat * 26.0 + pow(float(vit_stat), 1.15) * 2.2) * hp_mult
\thero_max_hp = BigNumber.mul_num(BigNumber.make(base_hp), maxf(0.25, 1.0 + float(_skills_cache["maxHpPct"]) + float(relics.get("titans_bloodline", 0)) * 0.35))
\tif hero_hp["m"] == 0.0: hero_hp = hero_max_hp.duplicate()

\tvar mana_relic := float(relics.get("arcane_wellspring", 0))
\thero_max_mana = maxf(25.0, round((40.0 + mna_stat * 16.0 + pow(float(mna_stat), 1.15) * 1.8) * maxf(0.3, 1.0 + float(_skills_cache["maxManaPct"]) + mana_relic * 0.3)))
\tmana_regen_per_sec = maxf(1.2, (4.5 + mna_stat * 0.72) * maxf(0.3, 1.0 + float(_skills_cache["manaRegenPct"]) + mana_relic * 0.25))
\thero_mana = minf(hero_mana, hero_max_mana)

func get_crit_chance() -> float:
\tvar sw: Dictionary = SpriteFactory.SWORD_TIERS[clampi(sword_tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)]
\treturn maxf(0.0, 0.06 + float(sw["crit"]) + float(_skills_cache.get("critChance", 0.0)) + float(relics.get("critical_singularity", 0)) * 0.02)

func get_crit_damage() -> float:
\treturn maxf(1.0, 1.6 + float(_skills_cache.get("critDamage", 0.0)) + float(relics.get("critical_singularity", 0)) * 0.30)

func _roll_crit_tier(chance: float, bonus: int = 0) -> int:
\tvar safe := maxf(0.0, chance)
\tvar base_t := int(floor(safe))
\treturn base_t + (1 if randf() < (safe - float(base_t)) else 0) + bonus

func get_hero_damage() -> Dictionary:
\tvar forge_bonus := 1.0 + float(relics.get("master_anvil", 0)) * 0.08 + float(relics.get("auto_forge_scribe", 0)) * 0.06
\tvar s_lv := float(sword_inventory.get(sword_tier, {"level":0})["level"]) * forge_bonus
\tvar sw_mult := SpriteFactory.get_sword_dmg_mult(sword_tier, s_lv)
\tvar base_dmg := (12.0 + str_stat * 4.5 + pow(float(str_stat), 1.18) * 0.45) * sw_mult
\tvar might_bn := BigNumber.pow_bn(1.35, float(relics.get("astral_might", 0)))
\treturn BigNumber.mul_num(might_bn, base_dmg * maxf(0.25, 1.0 + float(_skills_cache["damagePct"])))

func get_special_wave_damage() -> Dictionary:
\tvar overload := 1.0 + float(relics.get("overload_wave", 0)) * 0.30
\tvar special_mult := (2.2 + hero_max_mana * 0.04) * maxf(0.35, 1.0 + float(_skills_cache["specialDamagePct"])) * overload
\treturn BigNumber.mul_num(get_hero_damage(), special_mult)

func get_dps_estimate() -> Dictionary:
\tvar aspd := minf(30.0, (0.88 + dex_stat * 0.032) * maxf(0.3, 1.0 + float(_skills_cache["attackSpeedPct"]) + float(relics.get("swiftness_aura", 0)) * 0.10))
\tvar cc := get_crit_chance()
\tvar cd := get_crit_damage()
\tvar expected_crit := BigNumber.pow_bn(cd, cc)
\tvar phys := BigNumber.mul_num(BigNumber.mul(get_hero_damage(), expected_crit), aspd)
\tvar casts := (mana_regen_per_sec + (float(_skills_cache["manaOnHit"]) + float(relics.get("aether_siphon", 0)) * 4.0) * aspd) / maxf(10.0, hero_max_mana)
\tvar spec := BigNumber.mul_num(BigNumber.mul(get_special_wave_damage(), expected_crit), casts)
\treturn BigNumber.add(phys, spec)

func _can_clear_stage(stg: int, waystone_lv: int) -> bool:
\tvar w := mini(30, maxi(0, waystone_lv))
\tvar kill_budget := BigNumber.mul_num(get_dps_estimate(), 2.6 + float(w) * 0.06)
\tif not BigNumber.gte(kill_budget, get_enemy_base_hp(stg)):
\t\treturn false
\tvar forge_bonus := 1.0 + float(relics.get("master_anvil", 0)) * 0.08 + float(relics.get("auto_forge_scribe", 0)) * 0.06
\tvar a_lv := float(armor_inventory.get(armor_tier, {"level":0})["level"]) * forge_bonus
\tvar flat_armor := SpriteFactory.get_armor_defense(armor_tier, a_lv) + float(_skills_cache["flatArmor"]) + float(relics.get("titans_bloodline", 0)) * 25.0
\tvar dr := clampf(float(_skills_cache["damageReduction"]), 0.0, 0.80)
\tvar raw_atk := get_enemy_base_atk(stg)
\tvar after_arm := BigNumber.sub(raw_atk, BigNumber.make(flat_armor))
\tvar min_chip := BigNumber.mul_num(raw_atk, 0.12)
\tvar eff_hit := BigNumber.mul_num(after_arm if BigNumber.gte(after_arm, min_chip) else min_chip, 1.0 - dr)
\tvar hits := maxf(3.0, 5.0 - float(w) * 0.06)
\treturn BigNumber.gte(hero_max_hp, BigNumber.mul_num(eff_hit, hits))

func compute_power_scaled_start_stage(waystone_lv: int, prev_highest: int) -> int:
\tvar w := mini(30, maxi(0, waystone_lv))
\tvar buf_pct := maxf(0.03, 0.12 - float(w) * 0.003)
\tvar buf := maxi(1, int(floor(float(prev_highest) * buf_pct))) if prev_highest >= 10 else 1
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

func spawn_stage() -> void:
\tenemies.clear(); projectiles.clear(); mana_waves.clear(); chests.clear()
\thero_x = 16.0; hero_hp = hero_max_hp.duplicate(); hero_anim = "walk"
\tstage_elapsed = 0.0; died_this_stage = false
\tvar base_hp := get_enemy_base_hp(stage)
\tvar base_atk := get_enemy_base_atk(stage)
\tvar base_xp := get_enemy_base_xp(stage)
\tvar pool := SpriteFactory.get_enemies_for_stage(stage)
\tvar encounter_count := 11
\tvar step := (maxf(380.0, stage_width - 72.0) - 104.0) / float(encounter_count - 1)
\tfor i in range(encounter_count):
\t\tvar is_mini := (i == 5); var is_boss := (i == encounter_count - 1)
\t\tvar def: Dictionary = pool[pool.size() - 1] if is_boss else (pool[max(0, pool.size() - 2)] if is_mini else pool[(i + stage) % max(1, pool.size() - 1)])
\t\tvar hp_m := (5.2 if is_boss else (2.8 if is_mini else 1.0)) * float(def["hp_f"])
\t\tvar max_hp := BigNumber.mul_num(base_hp, hp_m)
\t\tenemies.append({
\t\t\t"id": def["id"],
\t\t\t"x": 104.0 + step * float(i), "hp": max_hp.duplicate(), "max_hp": max_hp,
\t\t\t"atk": BigNumber.mul_num(base_atk, (1.9 if is_boss else (1.45 if is_mini else 1.0)) * float(def["atk_f"])),
\t\t\t"xp": BigNumber.mul_num(base_xp, (4.5 if is_boss else (2.4 if is_mini else 0.85)) * float(def["xp_f"])),
\t\t\t"ranged": def["ranged"], "hovering": def["hovering"],
\t\t\t"primary": def["primary"], "secondary": def["secondary"], "accent": def["accent"],
\t\t\t"is_mini": is_mini, "is_boss": is_boss, "cd": 0.9, "dead": false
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

\t# Mana Regeneration & Auto-Firing Sword-Element Special Wave (halves per enemy pierced)
\thero_mana = minf(hero_max_mana, hero_mana + mana_regen_per_sec * delta)
\tvar has_target := false
\tfor e in enemies:
\t\tif not e["dead"] and float(e["x"]) > hero_x:
\t\t\thas_target = true; break
\tif hero_mana >= hero_max_mana and has_target:
\t\thero_mana = hero_max_mana * 0.35 if bool(_skills_cache["astral_supernova"]) else 0.0
\t\tvar sw: Dictionary = SpriteFactory.SWORD_TIERS[clampi(sword_tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)]
\t\tvar ct := _roll_crit_tier(get_crit_chance() + float(_skills_cache.get("specialCritBonus", 0.0)), 1 if bool(_skills_cache["astral_supernova"]) else 0)
\t\tvar wdmg := get_special_wave_damage()
\t\tif ct > 0: wdmg = BigNumber.mul(wdmg, BigNumber.pow_bn(get_crit_damage(), float(ct)))
\t\tmana_waves.append({"x": hero_x + 22.0, "dmg": wdmg, "color": sw["aura_primary"], "hit": [], "power_ratio": 1.0})

\tvar retention := clampf(0.50 + float(_skills_cache.get("waveRetentionBonus", 0.0)), 0.35, 0.75)
\tfor i in range(mana_waves.size() - 1, -1, -1):
\t\tvar w: Dictionary = mana_waves[i]
\t\tw["x"] += 310.0 * delta
\t\tfor idx in range(enemies.size()):
\t\t\tvar en: Dictionary = enemies[idx]
\t\t\tif not en["dead"] and not w["hit"].has(idx) and absf(float(w["x"]) - float(en["x"])) <= 26.0:
\t\t\t\tvar hit_idx: int = w["hit"].size()
\t\t\t\tw["hit"].append(idx)
\t\t\t\tvar decay := pow(retention, float(hit_idx))
\t\t\t\tw["power_ratio"] = decay * retention
\t\t\t\tvar hit_dmg := BigNumber.mul_num(w["dmg"], decay)
\t\t\t\ten["hp"] = BigNumber.sub(en["hp"], hit_dmg)
\t\t\t\tif float(en["hp"]["m"]) <= 0.0:
\t\t\t\t\t_on_enemy_killed(en)
\t\tif float(w["x"]) > stage_width + 40.0 or float(w["power_ratio"]) < 0.03:
\t\t\tmana_waves.remove_at(i)

\tfor chest in chests:
\t\tif not chest["opened"] and absf(float(chest["x"]) - hero_x) <= 24.0:
\t\t\thero_anim = "open_chest"; chest["progress"] += delta
\t\t\tif chest["progress"] >= 1.15: _open_chest(chest)
\t\t\treturn

\tvar target = null
\tfor e in enemies:
\t\tif not e["dead"]: target = e; break

\tif target != null and (float(target["x"]) - hero_x) <= 32.0:
\t\t_out_of_combat = 0.0; hero_anim = "attack"
\t\tvar aspd := minf(30.0, (0.88 + dex_stat * 0.032) * maxf(0.3, 1.0 + float(_skills_cache["attackSpeedPct"]) + float(relics.get("swiftness_aura", 0)) * 0.10))
\t\t_attack_cd -= delta
\t\tif _attack_cd <= 0.0:
\t\t\t_attack_cd = 1.0 / maxf(0.2, aspd)
\t\t\t_strike_enemy(target)
\t\tif not target["dead"]:
\t\t\ttarget["cd"] -= delta
\t\t\tif target["cd"] <= 0.0:
\t\t\t\ttarget["cd"] = 1.75
\t\t\t\t_damage_hero(target["atk"], target)
\telse:
\t\thero_anim = "walk"; _out_of_combat += delta
\t\tvar walk := minf(stage_width / 160.0, (stage_width / 660.0) * maxf(0.35, 1.0 + float(_skills_cache["moveSpeedPct"]) + float(relics.get("chrono_stride", 0)) * 0.12)) * delta
\t\thero_x += walk; scroll_offset += walk * 0.45
\t\tif hero_x >= stage_width - 28.0: _complete_stage()

func _strike_enemy(target: Dictionary) -> void:
\t_hit_counter += 1
\tvar mana_gain := float(_skills_cache["manaOnHit"]) + float(relics.get("aether_siphon", 0)) * 4.0
\thero_mana = minf(hero_max_mana, hero_mana + mana_gain)
\tvar is_rampage := bool(_skills_cache["cataclysmic_rampage"]) and (_hit_counter % 5 == 0)
\tvar ct := _roll_crit_tier(get_crit_chance(), 1 if is_rampage else 0)
\tvar dmg := get_hero_damage()
\tif ct > 0: dmg = BigNumber.mul(dmg, BigNumber.pow_bn(get_crit_damage(), float(ct)))
\tif is_rampage:
\t\tdmg = BigNumber.mul_num(dmg, 5.0); _frenzy_timer = 6.0
\ttarget["hp"] = BigNumber.sub(target["hp"], dmg)
\tif float(target["hp"]["m"]) <= 0.0: _on_enemy_killed(target)

func _on_enemy_killed(target: Dictionary) -> void:
\ttarget["dead"] = true
\tvar scholar_bn := BigNumber.pow_bn(1.25, float(relics.get("scholars_constellation", 0)))
\tvar xp_mult_bn := BigNumber.mul_num(scholar_bn, maxf(0.25, 1.0 + float(_skills_cache["xpPct"])))
\tgrant_xp(BigNumber.mul(target["xp"], xp_mult_bn))
\tif target["is_mini"] or target["is_boss"]:
\t\tchests.append({"x": target["x"], "gilded": target["is_boss"], "opened": false, "progress": 0.0})

func _damage_hero(incoming: Dictionary, _attacker) -> void:
\tvar taken := BigNumber.mul_num(incoming, 1.0 - clampf(float(_skills_cache["damageReduction"]), 0.0, 0.80))
\thero_hp = BigNumber.sub(hero_hp, taken)
\tif float(hero_hp["m"]) <= 0.0:
\t\tif bool(_skills_cache["immortal_bastion"]) and _immortal_cd <= 0.0:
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
\trecalculate_stats(); state_changed.emit(); return true

func _open_chest(chest: Dictionary) -> void:
\tchest["opened"] = true
\t_award_copy(armor_inventory, _roll_gear_tier(SpriteFactory.ARMOR_TIERS))
\t_award_copy(sword_inventory, _roll_gear_tier(SpriteFactory.SWORD_TIERS))
\trecalculate_stats(); state_changed.emit()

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
\tastral_shards = BigNumber.add(astral_shards, pending)
\tascensions += 1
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
\trun_start_stage = max(1, start_stage)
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
\tvar cost_bn := BigNumber.mul_num(BigNumber.pow_bn(float(def["growth"]), float(cur_lv)), float(def["base"]))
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
\t\tstat_points += 2 + int(relics.get("deathless_valor", 0))
\t\tauto_spend_stat_points()
\t\trecalculate_stats()
\tconsecutive_stage_deaths = 0
\tstages_cleared_this_run += 1
\tstage_cleared.emit({"stage": stage, "time": stage_elapsed, "deathless": not died_this_stage})
\tif not lock_stage: stage += 1; highest_stage = max(highest_stage, stage)
\tSaveSystem.save_game(); spawn_stage()

func respec_skills() -> void:
\tvar refunded := 0
\tfor k in unlocked_skills.keys():
\t\tif unlocked_skills[k]: refunded += 1
\tunlocked_skills.clear(); skill_points += refunded; recalculate_stats(); state_changed.emit()
`,
    },
    {
      path: 'scripts/SaveSystem.gd',
      language: 'gdscript',
      summary: `Versioned JSON v6 save system persisting Mana, Auto-Stat, Power-Scaled Ascension state, ${ARMOR_TIERS.length}-armor/${SWORD_TIERS.length}-sword +50 forge inventories, ${SKILL_NODES.length}-node skill web, and ${ASCENSION_RELICS.length} Ascension relics.`,
      content: `extends Node
## Autoload: SaveSystem (Schema v6)

const SAVE_PATH := "user://taskbar_knight_save.json"
const SAVE_VERSION := 6

func serialize_state() -> Dictionary:
\treturn {
\t\t"version": SAVE_VERSION,
\t\t"last_saved_timestamp": int(Time.get_unix_time_from_system()),
\t\t"level": GameEngine.level, "xp": GameEngine.xp,
\t\t"stat_points": GameEngine.stat_points, "skill_points": GameEngine.skill_points,
\t\t"str": GameEngine.str_stat, "vit": GameEngine.vit_stat,
\t\t"dex": GameEngine.dex_stat, "mna": GameEngine.mna_stat,
\t\t"armor_tier": GameEngine.armor_tier, "sword_tier": GameEngine.sword_tier,
\t\t"armor_inventory": GameEngine.armor_inventory, "sword_inventory": GameEngine.sword_inventory,
\t\t"auto_fuse_duplicates": GameEngine.auto_fuse_duplicates,
\t\t"auto_allocate_stats": GameEngine.auto_allocate_stats,
\t\t"safe_start_enabled": GameEngine.safe_start_enabled,
\t\t"run_start_stage": GameEngine.run_start_stage,
\t\t"unlocked_skills": GameEngine.unlocked_skills,
\t\t"stage": GameEngine.stage, "highest_stage": GameEngine.highest_stage,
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
\tif typeof(parsed) == TYPE_DICTIONARY: _apply_payload(parsed)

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

func _apply_payload(d: Dictionary) -> void:
\tGameEngine.level = maxi(1, int(d.get("level", 1)))
\tGameEngine.xp = d.get("xp", { "m": 0.0, "e": 0 })
\tGameEngine.stat_points = maxi(0, int(d.get("stat_points", 4)))
\tGameEngine.skill_points = maxi(0, int(d.get("skill_points", 1)))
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
\tGameEngine.stage = maxi(1, int(d.get("stage", 1)))
\tGameEngine.highest_stage = maxi(GameEngine.stage, int(d.get("highest_stage", 1)))
\tGameEngine.run_start_stage = clampi(int(d.get("run_start_stage", 1)), 1, GameEngine.highest_stage)
\tGameEngine.lock_stage = bool(d.get("lock_stage", false))
\tGameEngine.ascensions = maxi(0, int(d.get("ascensions", 0)))
\tGameEngine.astral_shards = d.get("astral_shards", { "m": 0.0, "e": 0 })
\tGameEngine.relics = d.get("relics", {})
\t# Refund retired Celestial Auto-Ascension relic (50,000,000 Astral Shards)
\tif int(GameEngine.relics.get("auto_ascend", 0)) >= 1:
\t\tGameEngine.relics.erase("auto_ascend")
\t\tGameEngine.astral_shards = BigNumber.add(GameEngine.astral_shards, BigNumber.make(50000000.0))
`,
    },
    {
      path: 'scripts/PopupWindowManager.gd',
      language: 'gdscript',
      summary: `Native borderless child Window popups for 4-Stat Allocation (STR/VIT/DEX/MNA), Duplicate Forge, and the ${SKILL_NODES.length}-Node Skill Web.`,
      content: `extends Node
## PopupWindowManager (Taskbar Knight 2.0)

var _summary_win: Window = null
var _skill_win: Window = null

func toggle_summary_window() -> void:
\tif _summary_win and is_instance_valid(_summary_win):
\t\t_summary_win.queue_free(); _summary_win = null; return
\t_summary_win = _create_floating_window("Taskbar Knight 2.0 - Hero, Mana & Forge", Vector2i(460, 380))
\tvar vbox := VBoxContainer.new(); vbox.set_anchors_preset(Control.PRESET_FULL_RECT); _summary_win.add_child(vbox)
\tvar header := Label.new()
\theader.text = "Stage %d | Lv %d | Stat Pts: %d | Max Speed: %dx" % [GameEngine.stage, GameEngine.level, GameEngine.stat_points, GameEngine.get_unlocked_max_speed()]
\tvbox.add_child(header)

\tfor stat_key in ["str", "vit", "dex", "mna"]:
\t\tvar btn := Button.new()
\t\tbtn.text = "Allocate +1 %s" % stat_key.to_upper()
\t\tbtn.pressed.connect(func():
\t\t\tif GameEngine.stat_points > 0:
\t\t\t\tGameEngine.stat_points -= 1
\t\t\t\tif stat_key == "str": GameEngine.str_stat += 1
\t\t\t\telif stat_key == "vit": GameEngine.vit_stat += 1
\t\t\t\telif stat_key == "dex": GameEngine.dex_stat += 1
\t\t\t\telse: GameEngine.mna_stat += 1
\t\t\t\tGameEngine.recalculate_stats()
\t\t\t\theader.text = "Stage %d | Lv %d | Stat Pts: %d | Max Speed: %dx" % [GameEngine.stage, GameEngine.level, GameEngine.stat_points, GameEngine.get_unlocked_max_speed()]
\t\t)
\t\tvbox.add_child(btn)

\tvar open_skills := Button.new()
\topen_skills.text = "Open ${SKILL_NODES.length}-Node Constellation Skill Web (Points: %d)" % GameEngine.skill_points
\topen_skills.pressed.connect(toggle_skill_tree_window)
\tvbox.add_child(open_skills)

func toggle_skill_tree_window() -> void:
\tif _skill_win and is_instance_valid(_skill_win):
\t\t_skill_win.queue_free(); _skill_win = null; return
\t_skill_win = _create_floating_window("Taskbar Knight 2.0 - ${SKILL_NODES.length}-Node Constellation Skill Web", Vector2i(780, 480))
\tvar root_box := VBoxContainer.new(); root_box.set_anchors_preset(Control.PRESET_FULL_RECT); _skill_win.add_child(root_box)
\tvar respec := Button.new(); respec.text = "Full Respec (0 Penalty)"
\trespec.pressed.connect(func(): GameEngine.respec_skills())
\troot_box.add_child(respec)
\tvar root_btn := Button.new(); root_btn.text = "Origin: Knight Awakening (+5% XP)"
\troot_btn.pressed.connect(func():
\t\tif SkillTreeData.can_unlock("root_0", GameEngine.unlocked_skills, GameEngine.skill_points):
\t\t\tGameEngine.unlocked_skills["root_0"] = true; GameEngine.skill_points -= 1; GameEngine.recalculate_stats()
\t)
\troot_box.add_child(root_btn)

func _create_floating_window(win_title: String, win_size: Vector2i) -> Window:
\tvar win := Window.new(); win.title = win_title; win.size = win_size; win.always_on_top = true
\tvar usable := DisplayServer.screen_get_usable_rect(0)
\twin.position = Vector2i(usable.position.x + (usable.size.x - win_size.x) / 2, usable.end.y - 110 - win_size.y)
\twin.close_requested.connect(func(): win.queue_free())
\tget_tree().root.add_child(win); return win
`,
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
      summary: `Taskbar Knight setup guide, 100px overlay features, ${BIOMES.length} biomes, ${ENEMY_ROSTER.length} biome enemies, ${SWORD_TIERS.length} swords, Power-Scaled Ascension, and CI instructions.`,
      content: `# Taskbar Knight (Godot 4.3+)

A **100-pixel-tall**, transparent, click-through Windows desktop idle RPG anchored directly above the Windows taskbar.

## Key Features
- **100px Overlay, ${BIOMES.length} Biomes & ${ENEMY_ROSTER.length} Biome-Specific Enemies:** 11 encounters per stage across ${BIOMES.length} rotating biomes (Stages 1–100, looping at 101+) with bespoke pixel-art enemies tailored to each realm.
- **Mana Core Stat & Decaying Special Waves:** Invest in \`MNA\` to expand Max Mana and Mana Regen. At 100% Mana, fires a piercing sword-element wave whose damage halves (\`×0.50\`) for each enemy pierced so early waves stay balanced.
- **${SKILL_NODES.length}-Node Persistent Constellation Skill Web:** Funded by Astral Shards, persists across Ascensions, spans Bastion, Berserker, Fortune, and Arcanist wings with Trade-Off Pacts and Apex Ultimates.
- **Chest-Only ${ARMOR_TIERS.length} Armors & ${SWORD_TIERS.length} Swords + \`+0..+50\` Duplicate Forging:** Up to Stage 95 (*Aeternum, Blade of Eternity*), with Tier \`T\` at \`+50\` matching Tier \`T+1\` at \`+15\`.
- **${ASCENSION_RELICS.length} Ascension Relics & Power-Scaled Ascension Starts:** Ascending evaluates your fresh post-Ascension combat power via O(log S) binary search and launches you near your true challenge frontier rather than back at Stage 1.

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
