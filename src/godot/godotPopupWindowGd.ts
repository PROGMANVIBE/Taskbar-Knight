/**
 * Godot 4.3+ GDScript generators for the Unified Taskbar Knight Command Window
 * and its live animated pixel preview controls (Knight Diorama, Armor Thumbnails,
 * Sword Aura Thumbnails, Constellation Web, Ascension Relics, and Multi-Monitor Settings).
 */

import { ASCENSION_RELICS, SKILL_NODES } from '../game/gameData';

export function buildGearPreviewCanvasGd(): string {
  return `extends Control
## Live animated pixel Knight + Armor + Sword + Aura preview canvas.
## Used for both the Living Biome Diorama (Knight & Realm tab) and the
## interactive Armory & Forge Preview Stage (supports owned AND unowned gear).

@export var show_biome_backdrop: bool = false
var armor_tier: int = 0
var sword_tier: int = 0
var armor_forge_level: int = 0
var sword_forge_level: int = 0
var anim_mode: String = "attack"
var locked_armor: bool = false
var locked_sword: bool = false

var _time: float = 0.0
var _frame_accum: float = 0.0
var _frame_idx: int = 0

func _ready() -> void:
\ttexture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
\tclip_contents = true

func set_preview(a_tier: int, s_tier: int, a_lv: int, s_lv: int, mode: String = "", a_locked: bool = false, s_locked: bool = false) -> void:
\tarmor_tier = clampi(a_tier, 0, SpriteFactory.ARMOR_TIERS.size() - 1)
\tsword_tier = clampi(s_tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)
\tarmor_forge_level = maxi(0, a_lv)
\tsword_forge_level = maxi(0, s_lv)
\tlocked_armor = a_locked
\tlocked_sword = s_locked
\tif mode != "":
\t\tanim_mode = mode
\tqueue_redraw()

func _process(delta: float) -> void:
\tif not is_visible_in_tree():
\t\treturn
\t_time += delta
\tvar fps := 9.0
\tvar max_frames := 6
\tmatch anim_mode:
\t\t"idle":
\t\t\tfps = 4.5; max_frames = 4
\t\t"walk":
\t\t\tfps = 9.0; max_frames = 6
\t\t"attack":
\t\t\tfps = 10.0; max_frames = 5
\t\t"open_chest":
\t\t\tfps = 5.5; max_frames = 4
\t\t"death":
\t\t\tfps = 4.5; max_frames = 5
\t_frame_accum += delta * fps
\tif _frame_accum >= 1.0:
\t\t_frame_idx = (_frame_idx + int(_frame_accum)) % max_frames
\t\t_frame_accum = fmod(_frame_accum, 1.0)
\tqueue_redraw()

func _draw() -> void:
\tvar w := size.x
\tvar h := size.y
\tif w < 16.0 or h < 16.0:
\t\treturn

\tvar biome: Dictionary = SpriteFactory.get_biome_for_stage(GameEngine.stage)
\tvar ground_y := h - 18.0

\tif show_biome_backdrop:
\t\tvar bg_top: Color = biome.get("hud_gradient_from", Color("#141B22"))
\t\tvar bg_bot: Color = biome.get("hud_stone_tint", Color("#0E131B"))
\t\tdraw_rect(Rect2(0, 0, w, h), bg_top)
\t\tdraw_rect(Rect2(0, h * 0.45, w, h * 0.55), bg_bot)
\t\t# Distant biome silhouettes
\t\tvar sil: Color = biome.get("silhouette", Color(0.15, 0.25, 0.2, 0.5))
\t\tdraw_rect(Rect2(12, ground_y - 26, 48, 26), sil)
\t\tdraw_rect(Rect2(22, ground_y - 34, 28, 8), sil)
\t\tdraw_rect(Rect2(w - 70, ground_y - 22, 56, 22), sil)
\t\tdraw_rect(Rect2(w - 58, ground_y - 29, 32, 7), sil)
\t\t# Trees & bushes
\t\tdraw_rect(Rect2(18, ground_y - 16, 4, 16), biome["trunk"])
\t\tdraw_rect(Rect2(12, ground_y - 30, 16, 14), biome["leaf"])
\t\tdraw_rect(Rect2(15, ground_y - 35, 10, 5), biome["accent"])
\t\tdraw_rect(Rect2(w - 30, ground_y - 14, 4, 14), biome["trunk"])
\t\tdraw_rect(Rect2(w - 36, ground_y - 26, 16, 12), biome["leaf"])
\t\tdraw_rect(Rect2(w - 33, ground_y - 30, 10, 4), biome["accent"])
\t\tdraw_rect(Rect2(44, ground_y - 6, 12, 6), biome["leaf"])
\t\tdraw_rect(Rect2(46, ground_y - 9, 8, 3), biome["top"])
\t\t# Layered ground strip
\t\tdraw_rect(Rect2(0, ground_y, w, 3), biome["top"])
\t\tdraw_rect(Rect2(0, ground_y + 3, w, 5), biome["mid"])
\t\tdraw_rect(Rect2(0, ground_y + 8, w, 10), biome["deep"])
\telse:
\t\tdraw_rect(Rect2(0, 0, w, h), Color("#0B0F16"))
\t\t# Subtle forge pedestal & spotlight
\t\tvar sw_pal: Dictionary = SpriteFactory.SWORD_TIERS[clampi(sword_tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)]
\t\tvar glow_col: Color = sw_pal["aura_primary"] if str(sw_pal["aura"]) != "none" else Color("#D99B26")
\t\tdraw_circle(Vector2(w * 0.5, ground_y - 16.0), minf(w, h) * 0.34, Color(glow_col.r, glow_col.g, glow_col.b, 0.08))
\t\tdraw_rect(Rect2(w * 0.14, ground_y, w * 0.72, 3), Color("#263244"))
\t\tdraw_rect(Rect2(w * 0.18, ground_y + 3, w * 0.64, 5), Color("#171F2B"))
\t\tdraw_rect(Rect2(w * 0.24, ground_y + 8, w * 0.52, 4), Color("#101620"))

\t# Draw animated Hero Knight wearing selected armor
\tvar frames: SpriteFrames = SpriteFactory.build_hero_sprite_frames(armor_tier)
\tvar safe_anim := anim_mode if frames.has_animation(anim_mode) else "idle"
\tvar f_count := maxi(1, frames.get_frame_count(safe_anim))
\tvar tex: Texture2D = frames.get_frame_texture(safe_anim, _frame_idx % f_count)

\tvar sprite_scale := 2.6 if show_biome_backdrop else 3.2
\tvar draw_sz := 24.0 * sprite_scale
\tvar hero_cx := w * 0.44
\tvar hero_top := ground_y - draw_sz + (2.0 * sprite_scale)

\t# Armor forge gleam halo (+10..+50)
\tif armor_forge_level >= 10:
\t\tvar a_pulse := 0.35 + 0.25 * sin(_time * 4.5)
\t\tvar a_col := Color("#FDE047") if armor_forge_level >= 50 else Color("#F0B849")
\t\tdraw_circle(Vector2(hero_cx, hero_top + draw_sz * 0.52), draw_sz * 0.46, Color(a_col.r, a_col.g, a_col.b, a_pulse * 0.25))

\tif tex:
\t\tdraw_texture_rect(tex, Rect2(hero_cx - draw_sz * 0.5, hero_top, draw_sz, draw_sz), false)

\t# Draw animated Sword + Elemental Aura attached to the knight's hand
\tvar sw: Dictionary = SpriteFactory.SWORD_TIERS[clampi(sword_tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)]
\tvar sw_tex: Texture2D = SpriteFactory.build_sword_texture(sword_tier)
\tvar sw_angle := -0.45 + sin(_time * 4.5) * 0.10
\tmatch safe_anim:
\t\t"attack":
\t\t\tvar angles := [-1.85, -2.25, 0.35, 0.95, -0.35]
\t\t\tsw_angle = angles[_frame_idx % angles.size()]
\t\t"walk":
\t\t\tsw_angle = -0.52 + sin(_time * 8.0) * 0.14
\t\t"open_chest":
\t\t\tsw_angle = -1.25
\t\t"death":
\t\t\tsw_angle = 1.15

\tvar hand_pos := Vector2(hero_cx + 5.0 * sprite_scale, hero_top + 14.5 * sprite_scale)
\tif safe_anim == "open_chest":
\t\thand_pos.y += 2.5 * sprite_scale
\telif safe_anim == "death":
\t\thand_pos.y += 4.5 * sprite_scale

\tdraw_set_transform(hand_pos, sw_angle, Vector2(sprite_scale, sprite_scale))

\t# Animated elemental aura & forge gleam behind sword
\tvar aura_kind: String = str(sw["aura"])
\tif aura_kind != "none" or sword_forge_level >= 10:
\t\tvar ap: Color = sw["aura_primary"] if aura_kind != "none" else Color("#FDE047")
\t\tvar asec: Color = sw["aura_secondary"] if aura_kind != "none" else Color("#FEF08A")
\t\tvar pulse := 0.52 + 0.38 * sin(_time * 7.5 + float(sword_tier))
\t\tdraw_rect(Rect2(4.0, -4.5, 17.0, 9.0), Color(ap.r, ap.g, ap.b, 0.28 * pulse))
\t\tdraw_rect(Rect2(6.0, -3.0, 14.0, 6.0), Color(asec.r, asec.g, asec.b, 0.22 * pulse))
\t\t# Live animated aura particles along the blade
\t\tvar p_count := 8 if (aura_kind == "eternity" or aura_kind == "astral_god") else 5
\t\tfor i in range(p_count):
\t\t\tvar phase := fmod(_time * 2.2 + float(i) * 0.37, 1.0)
\t\t\tvar px := 6.0 + fmod(float(i * 5 + 3), 13.0)
\t\t\tvar py := sin(_time * 6.0 + float(i) * 2.1) * 3.8 - phase * 4.5
\t\t\tvar pcol := asec if (i % 2 == 0) else ap
\t\t\tdraw_rect(Rect2(px, py, 1.6, 1.6), Color(pcol.r, pcol.g, pcol.b, (1.0 - phase) * 0.9))

\tif sw_tex:
\t\tdraw_texture_rect(sw_tex, Rect2(-3.0, -6.0, 24.0, 12.0), false)

\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

\t# Optional preview-only lock indicator tags in top corners (non-obstructive)
\tif not show_biome_backdrop and (locked_armor or locked_sword):
\t\tvar tag := "Previewing Unowned Gear"
\t\tdraw_rect(Rect2(8, 6, 152, 18), Color(0.05, 0.07, 0.11, 0.85))
\t\tdraw_string(ThemeDB.fallback_font, Vector2(14, 19), tag, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#F0B849"))
`;
}

export function buildSwordThumbCanvasGd(): string {
  return `extends Control
## Live animated pixel Sword thumbnail with elemental aura & forge gleam for the Armory grid.

var sword_tier: int = 0
var forge_level: int = 0
var is_owned: bool = true
var _time: float = 0.0

func _ready() -> void:
\ttexture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
\tcustom_minimum_size = Vector2(68, 36)
\tmouse_filter = Control.MOUSE_FILTER_IGNORE

func setup(tier: int, lv: int, owned: bool) -> void:
\tsword_tier = clampi(tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)
\tforge_level = maxi(0, lv)
\tis_owned = owned
\tqueue_redraw()

func _process(delta: float) -> void:
\tif not is_visible_in_tree():
\t\treturn
\t_time += delta
\tqueue_redraw()

func _draw() -> void:
\tvar w := size.x
\tvar h := size.y
\tdraw_rect(Rect2(0, 0, w, h), Color("#0B0F16"))
\tdraw_rect(Rect2(0, 0, w, h), Color(1, 1, 1, 0.07), false, 1.0)

\tvar sw: Dictionary = SpriteFactory.SWORD_TIERS[sword_tier]
\tvar tex: Texture2D = SpriteFactory.build_sword_texture(sword_tier)
\tvar aura_kind: String = str(sw["aura"])
\tvar bob := sin(_time * 3.8 + float(sword_tier) * 0.7) * 1.8

\tif aura_kind != "none" or forge_level >= 10:
\t\tvar ap: Color = sw["aura_primary"] if aura_kind != "none" else Color("#FDE047")
\t\tvar asec: Color = sw["aura_secondary"] if aura_kind != "none" else Color("#FEF08A")
\t\tvar pulse := 0.50 + 0.40 * sin(_time * 6.5 + float(sword_tier))
\t\tdraw_rect(Rect2(14, h * 0.5 - 8.0 + bob, w - 22, 16.0), Color(ap.r, ap.g, ap.b, 0.24 * pulse))
\t\tfor i in range(4):
\t\t\tvar ph := fmod(_time * 1.9 + float(i) * 0.29 + float(sword_tier) * 0.13, 1.0)
\t\t\tvar sx := 18.0 + fmod(float(i * 11 + sword_tier * 3), maxf(10.0, w - 28.0))
\t\t\tvar sy := h * 0.5 + 4.0 - ph * 14.0 + bob
\t\t\tvar col := asec if i % 2 == 0 else ap
\t\t\tdraw_rect(Rect2(sx, sy, 2.0, 2.0), Color(col.r, col.g, col.b, (1.0 - ph) * 0.9))

\tif tex:
\t\tvar sc := 2.35
\t\tvar dw := 24.0 * sc
\t\tvar dh := 12.0 * sc
\t\tvar tint := Color.WHITE if is_owned else Color(0.88, 0.90, 0.95, 0.92)
\t\tdraw_texture_rect(tex, Rect2((w - dw) * 0.5, (h - dh) * 0.5 + bob, dw, dh), false, tint)
`;
}

export function buildArmorThumbCanvasGd(): string {
  return `extends Control
## Live animated pixel Armor / Knight mini preview thumbnail for the Armory grid.

var armor_tier: int = 0
var forge_level: int = 0
var is_owned: bool = true
var _time: float = 0.0

func _ready() -> void:
\ttexture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
\tcustom_minimum_size = Vector2(44, 44)
\tmouse_filter = Control.MOUSE_FILTER_IGNORE

func setup(tier: int, lv: int, owned: bool) -> void:
\tarmor_tier = clampi(tier, 0, SpriteFactory.ARMOR_TIERS.size() - 1)
\tforge_level = maxi(0, lv)
\tis_owned = owned
\tqueue_redraw()

func _process(delta: float) -> void:
\tif not is_visible_in_tree():
\t\treturn
\t_time += delta
\tqueue_redraw()

func _draw() -> void:
\tvar w := size.x
\tvar h := size.y
\tvar pal: Dictionary = SpriteFactory.ARMOR_TIERS[armor_tier]
\tvar pcol: Color = pal["primary"]
\tdraw_rect(Rect2(0, 0, w, h), Color("#0B0F16"))
\tdraw_rect(Rect2(0, 0, w, h), Color(pcol.r, pcol.g, pcol.b, 0.28), false, 1.0)

\tif forge_level >= 10:
\t\tvar pulse := 0.35 + 0.3 * sin(_time * 5.0 + float(armor_tier))
\t\tdraw_circle(Vector2(w * 0.5, h * 0.55), w * 0.36, Color(0.94, 0.72, 0.28, 0.22 * pulse))

\tvar frames: SpriteFrames = SpriteFactory.build_hero_sprite_frames(armor_tier)
\tvar f_count := maxi(1, frames.get_frame_count("idle"))
\tvar frame_idx := floori(_time * 4.5 + float(armor_tier) * 0.5) % f_count
\tvar tex: Texture2D = frames.get_frame_texture("idle", frame_idx)
\tif tex:
\t\tvar draw_sz := minf(w, h) - 6.0
\t\tvar tint := Color.WHITE if is_owned else Color(0.88, 0.90, 0.95, 0.92)
\t\tdraw_texture_rect(tex, Rect2((w - draw_sz) * 0.5, (h - draw_sz) * 0.5, draw_sz, draw_sz), false, tint)
`;
}

export function buildPopupWindowManagerGd(): string {
  return `extends Node
## PopupWindowManager (Taskbar Knight 2.0 — Unified Single-Window Command Hub)
## Replaces scattered popups with ONE cohesive, living-biome-themed desktop Window
## featuring 5 fluid tabs:
##   1. Knight & Realm   (Live Diorama, Vitality/Mana/XP bars, STR/VIT/DEX/MNA, Stage & Speed)
##   2. Armory & Forge   (Animated Armor & Sword preview stage + all 10 Armors & 30 Swords visible)
##   3. Skill Web        (All ${SKILL_NODES.length} Constellation nodes with wing colors, SP shop & Respec)
##   4. Ascension        (Astral Shards, Power-Scaled Start & all ${ASCENSION_RELICS.length} Relics)
##   5. Settings         (Monitor switcher + auto-width resize, Overlay visibility, Save/Backup, Quit)

const GearPreviewScript = preload("res://scripts/GearPreviewCanvas.gd")
const SwordThumbScript = preload("res://scripts/SwordThumbCanvas.gd")
const ArmorThumbScript = preload("res://scripts/ArmorThumbCanvas.gd")

# Preview-matched Design Palette
const COL_BG := Color("#0E1218")
const COL_PANEL := Color("#171D26")
const COL_CARD := Color("#0E131B")
const COL_CARD_ACTIVE := Color("#1E2633")
const COL_TRACK := Color("#090C11")
const COL_BORDER := Color(1.0, 1.0, 1.0, 0.09)
const COL_TEXT := Color("#F1F5F9")
const COL_TEXT_SUB := Color("#CBD5E1")
const COL_TEXT_MUTED := Color("#94A3B8")
const COL_TEXT_DIM := Color("#64748B")
const COL_GOLD := Color("#D99B26")
const COL_GOLD_HI := Color("#F0B849")
const COL_ROSE := Color("#F43F5E")
const COL_ROSE_TXT := Color("#FDA4AF")
const COL_SKY := Color("#38BDF8")
const COL_SKY_TXT := Color("#7DD3FC")
const COL_EMERALD := Color("#10B981")
const COL_EMERALD_TXT := Color("#34D399")
const COL_STR := Color("#F87171")
const COL_VIT := Color("#34D399")
const COL_DEX := Color("#FBBF24")
const COL_MNA := Color("#38BDF8")

var _win: Window = null
var _active_tab: String = "hero"
var _buy_mult: int = 1 # 1, 10, or -1 (Max)
var _armory_subtab: String = "armor" # "armor" | "swords"
var _preview_armor: int = 0
var _preview_sword: int = 0
var _preview_anim: String = "attack"
var _skill_wing_filter: String = "all"
var _relic_filter: String = "all"
var _confirm_ascend: bool = false
var _confirm_reset: bool = false
var _save_feedback: String = ""
var _save_text_cache: String = ""
var _ui_refresh_accum: float = 0.0

# Live-updating references so gauges & stats animate smoothly at ~8 Hz without rebuilding DOM
var _root_bg_panel: PanelContainer = null
var _header_panel: PanelContainer = null
var _header_status_lbl: Label = null
var _tab_buttons: Dictionary = {}
var _body_host: VBoxContainer = null
var _tab_scroll: ScrollContainer = null
var _saved_scroll_y: Dictionary = {}
var _rebuild_queued: bool = false
var _diorama_canvas = null
var _diorama_armor_lbl: Label = null
var _diorama_sword_lbl: Label = null
var _hero_title_lbl: Label = null
var _hero_dps_lbl: Label = null
var _hp_val_lbl: Label = null
var _hp_bar: ProgressBar = null
var _mp_title_lbl: Label = null
var _mp_val_lbl: Label = null
var _mp_bar: ProgressBar = null
var _xp_val_lbl: Label = null
var _xp_bar: ProgressBar = null
var _unspent_pts_lbl: Label = null
var _stat_val_labels: Dictionary = {}
var _stat_desc_labels: Dictionary = {}
var _stat_add_btns: Dictionary = {}
var _stage_timer_lbl: Label = null
var _deathless_lbl: Label = null
var _highest_lbl: Label = null
var _speed_val_lbl: Label = null
var _armory_preview_canvas = null
var _armory_preview_subtitle: Label = null
var _last_rendered_stage: int = -1

func _ready() -> void:
\tGameEngine.state_changed.connect(_on_engine_state_changed)

func _on_engine_state_changed() -> void:
\tif not (_win and is_instance_valid(_win)):
\t\treturn
\tif _active_tab == "hero":
\t\t_update_live_hero_metrics()
\telif _active_tab == "settings":
\t\treturn
\telse:
\t\t_queue_rebuild()

func _queue_rebuild() -> void:
\tif _rebuild_queued:
\t\treturn
\t_rebuild_queued = true
\tcall_deferred("_run_queued_rebuild")

func _run_queued_rebuild() -> void:
\t_rebuild_queued = false
\tif _win and is_instance_valid(_win):
\t\t_rebuild_tab_body()

func _process(delta: float) -> void:
\tif not (_win and is_instance_valid(_win)):
\t\treturn
\t_ui_refresh_accum += delta
\tif _ui_refresh_accum < 0.14:
\t\treturn
\t_ui_refresh_accum = 0.0
\t_update_header_status()
\tif _active_tab == "hero":
\t\t_update_live_hero_metrics()
\t\tif GameEngine.stage != _last_rendered_stage:
\t\t\t_last_rendered_stage = GameEngine.stage
\t\t\t_apply_biome_chrome()

func toggle_main_window(initial_tab: String = "hero") -> void:
\tif _win and is_instance_valid(_win):
\t\tif _active_tab == initial_tab:
\t\t\t_close_window()
\t\t\treturn
\t\t_switch_tab(initial_tab)
\t\t_win.grab_focus()
\t\treturn
\t_active_tab = initial_tab
\t_preview_armor = GameEngine.armor_tier
\t_preview_sword = GameEngine.sword_tier
\t_confirm_ascend = false
\t_confirm_reset = false
\t_create_unified_window()

func toggle_summary_window() -> void:
\ttoggle_main_window("hero")

func toggle_skill_tree_window() -> void:
\ttoggle_main_window("skills")

func reposition_on_active_screen(screen_idx: int) -> void:
\tif not (_win and is_instance_valid(_win)):
\t\treturn
\tvar clamped := clampi(screen_idx, 0, maxi(0, DisplayServer.get_screen_count() - 1))
\tvar usable := DisplayServer.screen_get_usable_rect(clamped)
\tif usable.size.x <= 0:
\t\tusable = Rect2i(DisplayServer.screen_get_position(clamped), DisplayServer.screen_get_size(clamped))
\tvar target_w := mini(1060, maxi(760, usable.size.x - 48))
\tvar target_h := mini(670, maxi(500, usable.size.y - 140))
\t_win.size = Vector2i(target_w, target_h)
\t_win.position = Vector2i(
\t\tusable.position.x + (usable.size.x - target_w) / 2,
\t\tmaxi(usable.position.y + 12, usable.end.y - 114 - target_h)
\t)
\tif _active_tab == "settings":
\t\t_rebuild_tab_body()

func _close_window() -> void:
\tif _win and is_instance_valid(_win):
\t\t_win.queue_free()
\t_win = null
\t_clear_live_refs()

func _clear_live_refs() -> void:
\t_tab_scroll = null
\t_diorama_canvas = null
\t_armory_preview_canvas = null
\t_hp_bar = null
\t_mp_bar = null
\t_xp_bar = null
\t_stat_val_labels.clear()
\t_stat_desc_labels.clear()
\t_stat_add_btns.clear()

func _get_active_screen_index() -> int:
\tvar sc := DisplayServer.get_screen_count()
\tif GameEngine.target_screen >= 0 and GameEngine.target_screen < sc:
\t\treturn GameEngine.target_screen
\tvar cur := DisplayServer.window_get_current_screen()
\treturn clampi(cur, 0, maxi(0, sc - 1))

func _create_unified_window() -> void:
\tvar screen_idx := _get_active_screen_index()
\tvar usable := DisplayServer.screen_get_usable_rect(screen_idx)
\tif usable.size.x <= 0:
\t\tusable = Rect2i(DisplayServer.screen_get_position(screen_idx), DisplayServer.screen_get_size(screen_idx))

\tvar target_w := mini(1060, maxi(760, usable.size.x - 48))
\tvar target_h := mini(670, maxi(500, usable.size.y - 140))

\t_win = Window.new()
\t_win.title = "Taskbar Knight — Command Hub"
\t_win.size = Vector2i(target_w, target_h)
\t_win.min_size = Vector2i(760, 500)
\t_win.always_on_top = true
\t_win.unresizable = false
\t_win.position = Vector2i(
\t\tusable.position.x + (usable.size.x - target_w) / 2,
\t\tmaxi(usable.position.y + 12, usable.end.y - 114 - target_h)
\t)
\t_win.close_requested.connect(_close_window)
\tget_tree().root.add_child(_win)

\t# Root Styled Background Container
\t_root_bg_panel = PanelContainer.new()
\t_root_bg_panel.set_anchors_preset(Control.PRESET_FULL_RECT)
\t_win.add_child(_root_bg_panel)

\tvar outer_vbox := VBoxContainer.new()
\touter_vbox.add_theme_constant_override("separation", 0)
\touter_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\touter_vbox.size_flags_vertical = Control.SIZE_EXPAND_FILL
\t_root_bg_panel.add_child(outer_vbox)

\t# Top Living Biome Navigation Header
\t_header_panel = PanelContainer.new()
\touter_vbox.add_child(_header_panel)

\tvar header_row := HBoxContainer.new()
\theader_row.add_theme_constant_override("separation", 12)
\t_header_panel.add_child(header_row)

\tvar brand_lbl := Label.new()
\tbrand_lbl.text = "TASKBAR KNIGHT"
\tbrand_lbl.add_theme_font_size_override("font_size", 15)
\tbrand_lbl.add_theme_color_override("font_color", COL_GOLD_HI)
\theader_row.add_child(brand_lbl)

\tvar nav_box := HBoxContainer.new()
\tnav_box.add_theme_constant_override("separation", 4)
\theader_row.add_child(nav_box)

\t_tab_buttons.clear()
\tvar tabs := [
\t\t["hero", "Knight & Realm"],
\t\t["armory", "Armory & Forge"],
\t\t["skills", "Skill Web"],
\t\t["ascension", "Ascension"],
\t\t["settings", "Settings"]
\t]
\tfor t in tabs:
\t\tvar tab_id: String = t[0]
\t\tvar tab_label: String = t[1]
\t\tvar btn := Button.new()
\t\tbtn.text = tab_label
\t\tbtn.pressed.connect(func(): _switch_tab(tab_id))
\t\tnav_box.add_child(btn)
\t\t_tab_buttons[tab_id] = btn

\tvar spacer := Control.new()
\tspacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\theader_row.add_child(spacer)

\t_header_status_lbl = Label.new()
\t_header_status_lbl.add_theme_font_size_override("font_size", 12)
\t_header_status_lbl.add_theme_color_override("font_color", COL_TEXT_SUB)
\theader_row.add_child(_header_status_lbl)

\t# Main Tab Body Container
\tvar body_margin := MarginContainer.new()
\tbody_margin.add_theme_constant_override("margin_left", 16)
\tbody_margin.add_theme_constant_override("margin_right", 16)
\tbody_margin.add_theme_constant_override("margin_top", 14)
\tbody_margin.add_theme_constant_override("margin_bottom", 14)
\tbody_margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tbody_margin.size_flags_vertical = Control.SIZE_EXPAND_FILL
\touter_vbox.add_child(body_margin)

\t_body_host = VBoxContainer.new()
\t_body_host.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t_body_host.size_flags_vertical = Control.SIZE_EXPAND_FILL
\t_body_host.add_theme_constant_override("separation", 12)
\tbody_margin.add_child(_body_host)

\t_last_rendered_stage = GameEngine.stage
\t_apply_biome_chrome()
\t_update_header_status()
\t_rebuild_tab_body()

func _switch_tab(tab_id: String) -> void:
\t_active_tab = tab_id
\t_confirm_ascend = false
\t_confirm_reset = false
\t_apply_biome_chrome()
\t_rebuild_tab_body()

func _apply_biome_chrome() -> void:
\tif not (_root_bg_panel and _header_panel):
\t\treturn
\tvar biome: Dictionary = SpriteFactory.get_biome_for_stage(GameEngine.stage)
\tvar stone_tint: Color = biome.get("hud_stone_tint", COL_BG)
\tvar header_bg: Color = biome.get("hud_gradient_from", COL_PANEL)
\tvar accent: Color = biome.get("hud_accent", COL_GOLD)

\tvar root_sb := _make_stylebox(stone_tint.darkened(0.28), Color(accent.r, accent.g, accent.b, 0.25), 0, 0)
\t_root_bg_panel.add_theme_stylebox_override("panel", root_sb)

\tvar head_sb := StyleBoxFlat.new()
\thead_sb.bg_color = header_bg
\thead_sb.border_color = Color(accent.r, accent.g, accent.b, 0.38)
\thead_sb.border_width_bottom = 2
\thead_sb.content_margin_left = 16
\thead_sb.content_margin_right = 16
\thead_sb.content_margin_top = 10
\thead_sb.content_margin_bottom = 10
\t_header_panel.add_theme_stylebox_override("panel", head_sb)

\tfor tid in _tab_buttons.keys():
\t\tvar btn: Button = _tab_buttons[tid]
\t\tvar active: bool = (tid == _active_tab)
\t\tif tid == "skills" and GameEngine.skill_points > 0:
\t\t\tbtn.text = "Skill Web (%d)" % GameEngine.skill_points
\t\telif tid == "skills":
\t\t\tbtn.text = "Skill Web"
\t\t_style_button(btn, COL_CARD_ACTIVE if active else Color(0.05, 0.07, 0.11, 0.72), COL_GOLD if active else COL_BORDER, COL_GOLD_HI if active else COL_TEXT_MUTED, 12, 5)

func _update_header_status() -> void:
\tif not _header_status_lbl:
\t\treturn
\tvar biome: Dictionary = SpriteFactory.get_biome_for_stage(GameEngine.stage)
\t_header_status_lbl.text = "%s  ·  Stage %d  ·  Lv %d  ·  DPS %s/s  ·  Shards %s" % [
\t\tstr(biome["name"]),
\t\tGameEngine.stage,
\t\tGameEngine.level,
\t\tBigNumber.fmt(GameEngine.get_dps_estimate()),
\t\tBigNumber.fmt(GameEngine.astral_shards)
\t]

func _rebuild_tab_body() -> void:
\tif not _body_host:
\t\treturn
\tif _tab_scroll and is_instance_valid(_tab_scroll):
\t\t_saved_scroll_y[_active_tab] = _tab_scroll.scroll_vertical
\t_clear_live_refs()
\tfor child in _body_host.get_children():
\t\tchild.queue_free()

\tmatch _active_tab:
\t\t"hero":
\t\t\t_build_hero_tab(_body_host)
\t\t"armory":
\t\t\t_build_armory_tab(_body_host)
\t\t"skills":
\t\t\t_build_skills_tab(_body_host)
\t\t"ascension":
\t\t\t_build_ascension_tab(_body_host)
\t\t"settings":
\t\t\t_build_settings_tab(_body_host)

\tif _tab_scroll and _saved_scroll_y.has(_active_tab):
\t\tvar restore_y: int = int(_saved_scroll_y[_active_tab])
\t\tvar target_scroll := _tab_scroll
\t\tcall_deferred("_restore_scroll_pos", target_scroll, restore_y)

func _restore_scroll_pos(sc: ScrollContainer, y_val: int) -> void:
\tif sc and is_instance_valid(sc):
\t\tsc.scroll_vertical = y_val

# ==============================================================================
# TAB 1: KNIGHT & REALM (Animated Diorama, Vitality/Mana/XP Bars, 4 Core Stats)
# ==============================================================================
func _build_hero_tab(parent: VBoxContainer) -> void:
\tvar biome: Dictionary = SpriteFactory.get_biome_for_stage(GameEngine.stage)
\tvar accent: Color = biome.get("hud_accent", COL_GOLD)

\tvar scroll := ScrollContainer.new()
\tscroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tscroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tscroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
\tparent.add_child(scroll)
\t_tab_scroll = scroll

\tvar cols := HBoxContainer.new()
\tcols.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tcols.add_theme_constant_override("separation", 18)
\tscroll.add_child(cols)

\t# ---------------- LEFT COLUMN (60%) ----------------
\tvar left := VBoxContainer.new()
\tleft.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tleft.size_flags_stretch_ratio = 1.38
\tleft.add_theme_constant_override("separation", 14)
\tcols.add_child(left)

\t# Top Row: Animated Knight Diorama + 3 Color-Coordinated Progress Gauges
\tvar hero_row := HBoxContainer.new()
\thero_row.add_theme_constant_override("separation", 12)
\tleft.add_child(hero_row)

\t# Diorama Card
\tvar dio_card := _make_card(COL_CARD, Color(accent.r, accent.g, accent.b, 0.35), 0)
\tdio_card.custom_minimum_size = Vector2(188, 168)
\thero_row.add_child(dio_card)

\tvar dio_vbox := VBoxContainer.new()
\tdio_vbox.add_theme_constant_override("separation", 0)
\tdio_card.add_child(dio_vbox)

\t_diorama_canvas = GearPreviewScript.new()
\t_diorama_canvas.show_biome_backdrop = true
\t_diorama_canvas.custom_minimum_size = Vector2(186, 112)
\t_diorama_canvas.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tdio_vbox.add_child(_diorama_canvas)

\tvar dio_meta := PanelContainer.new()
\tdio_meta.add_theme_stylebox_override("panel", _make_stylebox(Color("#0B0F16"), COL_BORDER, 0, 8))
\tdio_vbox.add_child(dio_meta)

\tvar dio_meta_box := VBoxContainer.new()
\tdio_meta_box.add_theme_constant_override("separation", 2)
\tdio_meta.add_child(dio_meta_box)

\t_diorama_armor_lbl = _make_label("", 11, COL_TEXT, true)
\t_diorama_sword_lbl = _make_label("", 11, COL_TEXT_MUTED)
\tdio_meta_box.add_child(_diorama_armor_lbl)
\tdio_meta_box.add_child(_diorama_sword_lbl)

\t# Gauges Card (Vitality HP, Mana Wave, Experience 2x Curve)
\tvar gauge_card := _make_card(COL_CARD, COL_BORDER, 12)
\tgauge_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\thero_row.add_child(gauge_card)

\tvar gbox := VBoxContainer.new()
\tgbox.add_theme_constant_override("separation", 10)
\tgauge_card.add_child(gbox)

\tvar title_row := HBoxContainer.new()
\tgbox.add_child(title_row)
\t_hero_title_lbl = _make_label("Level %d Taskbar Knight" % GameEngine.level, 15, COL_TEXT, true)
\t_hero_title_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\ttitle_row.add_child(_hero_title_lbl)
\t_hero_dps_lbl = _make_label("DPS 0/s", 12, COL_TEXT_SUB)
\ttitle_row.add_child(_hero_dps_lbl)

\t# 1. Vitality (HP) Bar — Rose
\tvar hp_pair := _make_gauge_block(gbox, "Vitality (HP)", COL_ROSE_TXT, COL_ROSE)
\t_hp_val_lbl = hp_pair[0]; _hp_bar = hp_pair[1]

\t# 2. Mana Wave Bar — Sky Blue
\tvar mp_pair := _make_gauge_block(gbox, "Mana Wave", COL_SKY_TXT, COL_SKY)
\t_mp_val_lbl = mp_pair[0]; _mp_bar = mp_pair[1]; _mp_title_lbl = mp_pair[2]

\t# 3. Experience (2x Curve) Bar — Emerald
\tvar xp_pair := _make_gauge_block(gbox, "Experience (2x Curve)", COL_EMERALD_TXT, COL_EMERALD)
\t_xp_val_lbl = xp_pair[0]; _xp_bar = xp_pair[1]

\t# Core Attributes Section (STR, VIT, DEX, MNA)
\tvar attr_panel := _make_card(COL_PANEL, COL_BORDER, 14)
\tleft.add_child(attr_panel)

\tvar attr_vbox := VBoxContainer.new()
\tattr_vbox.add_theme_constant_override("separation", 10)
\tattr_panel.add_child(attr_vbox)

\tvar attr_top := HBoxContainer.new()
\tattr_top.add_theme_constant_override("separation", 8)
\tattr_vbox.add_child(attr_top)

\tvar attr_title_col := VBoxContainer.new()
\tattr_title_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tattr_title_col.add_theme_constant_override("separation", 2)
\tattr_top.add_child(attr_title_col)
\tattr_title_col.add_child(_make_label("Core Attributes", 14, COL_TEXT, true))
\t_unspent_pts_lbl = _make_label("Unspent Points: %d  ·  +2 on Level-Up & Deathless Stage Clear" % GameEngine.stat_points, 11, COL_GOLD_HI)
\tattr_title_col.add_child(_unspent_pts_lbl)

\t# Auto-Stat Toggle (if Royal Quartermaster unlocked)
\tif int(GameEngine.relics.get("auto_scribe", 0)) >= 1:
\t\tvar auto_btn := Button.new()
\t\tauto_btn.text = "Auto-Stat: %s" % ("On" if GameEngine.auto_allocate_stats else "Off")
\t\t_style_button(auto_btn, Color(0.06, 0.25, 0.18, 0.9) if GameEngine.auto_allocate_stats else COL_CARD, COL_EMERALD if GameEngine.auto_allocate_stats else COL_BORDER, COL_EMERALD_TXT if GameEngine.auto_allocate_stats else COL_TEXT_MUTED, 11, 5)
\t\tauto_btn.pressed.connect(func():
\t\t\tGameEngine.auto_allocate_stats = not GameEngine.auto_allocate_stats
\t\t\tGameEngine.auto_spend_stat_points()
\t\t\tGameEngine.recalculate_stats()
\t\t\tSaveSystem.save_game()
\t\t\t_rebuild_tab_body()
\t\t)
\t\tattr_top.add_child(auto_btn)

\t# Buy Multiplier Segmented Control (1x / 10x / Max)
\tvar mult_box := HBoxContainer.new()
\tmult_box.add_theme_constant_override("separation", 3)
\tattr_top.add_child(mult_box)
\tfor m_def in [[1, "1x"], [10, "10x"], [-1, "Max"]]:
\t\tvar mv: int = m_def[0]
\t\tvar ml: String = m_def[1]
\t\tvar mb := Button.new()
\t\tmb.text = ml
\t\tvar is_cur := (_buy_mult == mv)
\t\t_style_button(mb, COL_GOLD if is_cur else COL_CARD, COL_GOLD if is_cur else COL_BORDER, COL_BG if is_cur else COL_TEXT_MUTED, 11, 4)
\t\tmb.pressed.connect(func():
\t\t\t_buy_mult = mv
\t\t\t_rebuild_tab_body()
\t\t)
\t\tmult_box.add_child(mb)

\t# 2x2 Color-Coordinated Attribute Grid
\tvar stat_grid := GridContainer.new()
\tstat_grid.columns = 2
\tstat_grid.add_theme_constant_override("h_separation", 10)
\tstat_grid.add_theme_constant_override("v_separation", 10)
\tattr_vbox.add_child(stat_grid)

\tvar stat_defs := [
\t\t["str", "Strength (STR)", COL_STR],
\t\t["vit", "Health (VIT)", COL_VIT],
\t\t["dex", "Dexterity (DEX)", COL_DEX],
\t\t["mna", "Mana (MNA)", COL_MNA]
\t]
\tfor sd in stat_defs:
\t\tvar sk: String = sd[0]
\t\tvar sname: String = sd[1]
\t\tvar scol: Color = sd[2]
\t\tvar scard := _make_card(COL_CARD, Color(scol.r, scol.g, scol.b, 0.28), 10)
\t\tscard.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tstat_grid.add_child(scard)

\t\tvar srow := HBoxContainer.new()
\t\tsrow.add_theme_constant_override("separation", 8)
\t\tscard.add_child(srow)

\t\tvar scol_v := VBoxContainer.new()
\t\tscol_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tscol_v.add_theme_constant_override("separation", 3)
\t\tsrow.add_child(scol_v)

\t\tvar top_l := HBoxContainer.new()
\t\ttop_l.add_theme_constant_override("separation", 8)
\t\tscol_v.add_child(top_l)
\t\ttop_l.add_child(_make_label(sname, 12, COL_TEXT, true))
\t\tvar val_lbl := _make_label("0", 13, scol, true)
\t\ttop_l.add_child(val_lbl)
\t\t_stat_val_labels[sk] = val_lbl

\t\tvar desc_lbl := _make_label("", 11, COL_TEXT_MUTED)
\t\tscol_v.add_child(desc_lbl)
\t\t_stat_desc_labels[sk] = desc_lbl

\t\tvar add_btn := Button.new()
\t\tadd_btn.text = "+1"
\t\tadd_btn.custom_minimum_size = Vector2(48, 30)
\t\t_style_button(add_btn, COL_CARD_ACTIVE, Color(scol.r, scol.g, scol.b, 0.45), COL_TEXT, 12, 5)
\t\tadd_btn.pressed.connect(func():
\t\t\tGameEngine.allocate_stat(sk, _buy_mult)
\t\t\t_update_live_hero_metrics()
\t\t)
\t\tsrow.add_child(add_btn)
\t\t_stat_add_btns[sk] = add_btn

\t# Over-Crit Tiers Legend
\tvar crit_legend := _make_label("Over-Crit Tiers (100%+):  1x Gold  ·  2x Orange  ·  3x Crimson  ·  4x Magenta  ·  5x Cyan  ·  6x+ Prismatic", 11, COL_TEXT_MUTED)
\tcrit_legend.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tattr_vbox.add_child(crit_legend)

\t# ---------------- RIGHT COLUMN (40%) ----------------
\tvar right := VBoxContainer.new()
\tright.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tright.size_flags_stretch_ratio = 1.0
\tright.add_theme_constant_override("separation", 12)
\tcols.add_child(right)

\t# Stage Progression Card
\tvar stg_card := _make_card(COL_PANEL, COL_BORDER, 14)
\tright.add_child(stg_card)
\tvar stg_box := VBoxContainer.new()
\tstg_box.add_theme_constant_override("separation", 10)
\tstg_card.add_child(stg_box)

\tvar stg_head := HBoxContainer.new()
\tstg_box.add_child(stg_head)
\tvar stg_ttl := _make_label("Stage Progression", 14, COL_TEXT, true)
\tstg_ttl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tstg_head.add_child(stg_ttl)

\tvar lock_btn := Button.new()
\tlock_btn.text = "Farming Stage" if GameEngine.lock_stage else "Auto-Advance"
\t_style_button(lock_btn, Color(0.32, 0.24, 0.08, 0.9) if GameEngine.lock_stage else COL_CARD, COL_GOLD if GameEngine.lock_stage else COL_BORDER, COL_GOLD_HI if GameEngine.lock_stage else COL_TEXT_SUB, 11, 5)
\tlock_btn.pressed.connect(func():
\t\tGameEngine.lock_stage = not GameEngine.lock_stage
\t\tSaveSystem.save_game()
\t\t_rebuild_tab_body()
\t)
\tstg_head.add_child(lock_btn)

\tvar lore_lbl := _make_label(str(biome.get("hud_desc", "March across the taskbar realm defeating escalating foes.")), 11, COL_TEXT_MUTED)
\tlore_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tstg_box.add_child(lore_lbl)

\tvar metrics_card := _make_card(COL_CARD, COL_BORDER, 10)
\tstg_box.add_child(metrics_card)
\tvar mgrid := GridContainer.new()
\tmgrid.columns = 2
\tmgrid.add_theme_constant_override("h_separation", 12)
\tmgrid.add_theme_constant_override("v_separation", 8)
\tmetrics_card.add_child(mgrid)

\t_stage_timer_lbl = _make_kv_cell(mgrid, "Run Timer", "0m 00s", COL_TEXT)
\t_deathless_lbl = _make_kv_cell(mgrid, "Deathless Bonus", "Active", COL_EMERALD_TXT)
\t_highest_lbl = _make_kv_cell(mgrid, "Highest Stage", "Stage 1", COL_TEXT)
\t_make_kv_cell(mgrid, "Encounters", "11 Foes / Stage", COL_TEXT_SUB)

\tif GameEngine.highest_stage > 1:
\t\tvar farm_row := HBoxContainer.new()
\t\tfarm_row.add_theme_constant_override("separation", 6)
\t\tstg_box.add_child(farm_row)
\t\tvar flbl := _make_label("Select Stage:", 11, COL_TEXT_MUTED)
\t\tflbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tfarm_row.add_child(flbl)
\t\tvar prev_b := Button.new(); prev_b.text = "Prev"
\t\tprev_b.disabled = GameEngine.stage <= 1
\t\t_style_button(prev_b, COL_CARD, COL_BORDER, COL_TEXT, 11, 4)
\t\tprev_b.pressed.connect(func(): GameEngine.select_stage(GameEngine.stage - 1); _rebuild_tab_body())
\t\tfarm_row.add_child(prev_b)
\t\tfarm_row.add_child(_make_label("Stg %d" % GameEngine.stage, 12, COL_GOLD_HI, true))
\t\tvar next_b := Button.new(); next_b.text = "Next"
\t\tnext_b.disabled = GameEngine.stage >= GameEngine.highest_stage
\t\t_style_button(next_b, COL_CARD, COL_BORDER, COL_TEXT, 11, 4)
\t\tnext_b.pressed.connect(func(): GameEngine.select_stage(GameEngine.stage + 1); _rebuild_tab_body())
\t\tfarm_row.add_child(next_b)

\t# Speed Controller Card
\tvar spd_card := _make_card(COL_PANEL, COL_BORDER, 14)
\tright.add_child(spd_card)
\tvar spd_box := VBoxContainer.new()
\tspd_box.add_theme_constant_override("separation", 8)
\tspd_card.add_child(spd_box)

\tspd_box.add_child(_make_label("Simulation Speed (Chrono Accelerator)", 13, COL_TEXT, true))
\tvar spd_row := HBoxContainer.new()
\tspd_row.add_theme_constant_override("separation", 6)
\tspd_box.add_child(spd_row)

\tvar max_spd := GameEngine.get_unlocked_max_speed()
\tvar b_min := Button.new(); b_min.text = "Min (1x)"
\t_style_button(b_min, COL_CARD, COL_BORDER, COL_TEXT_SUB, 11, 4)
\tb_min.pressed.connect(func(): GameEngine.active_speed = 1; _update_live_hero_metrics())
\tspd_row.add_child(b_min)

\tvar b_dec := Button.new(); b_dec.text = "-"
\tb_dec.custom_minimum_size = Vector2(30, 0)
\t_style_button(b_dec, COL_CARD, COL_BORDER, COL_TEXT, 12, 4)
\tb_dec.pressed.connect(func(): GameEngine.active_speed = maxi(1, GameEngine.active_speed - 1); _update_live_hero_metrics())
\tspd_row.add_child(b_dec)

\t_speed_val_lbl = _make_label("%dx / %dx" % [GameEngine.active_speed, max_spd], 13, COL_GOLD_HI, true)
\t_speed_val_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\t_speed_val_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tspd_row.add_child(_speed_val_lbl)

\tvar b_inc := Button.new(); b_inc.text = "+"
\tb_inc.custom_minimum_size = Vector2(30, 0)
\t_style_button(b_inc, COL_CARD, COL_BORDER, COL_TEXT, 12, 4)
\tb_inc.pressed.connect(func(): GameEngine.active_speed = mini(GameEngine.get_unlocked_max_speed(), GameEngine.active_speed + 1); _update_live_hero_metrics())
\tspd_row.add_child(b_inc)

\tvar b_max := Button.new(); b_max.text = "Max"
\t_style_button(b_max, COL_CARD, COL_BORDER, COL_GOLD_HI, 11, 4)
\tb_max.pressed.connect(func(): GameEngine.active_speed = GameEngine.get_unlocked_max_speed(); _update_live_hero_metrics())
\tspd_row.add_child(b_max)

\t# Quick Navigation Shortcuts (inside this SAME window!)
\tvar quick_card := _make_card(COL_PANEL, COL_BORDER, 14)
\tright.add_child(quick_card)
\tvar qbox := VBoxContainer.new()
\tqbox.add_theme_constant_override("separation", 8)
\tquick_card.add_child(qbox)
\tqbox.add_child(_make_label("Quick Actions", 13, COL_TEXT, true))

\tvar qrow := HBoxContainer.new()
\tqrow.add_theme_constant_override("separation", 8)
\tqbox.add_child(qrow)

\tvar go_armory := Button.new(); go_armory.text = "Armory & Forge"
\tgo_armory.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t_style_button(go_armory, COL_CARD_ACTIVE, Color(COL_GOLD.r, COL_GOLD.g, COL_GOLD.b, 0.55), COL_GOLD_HI, 12, 5)
\tgo_armory.pressed.connect(func(): _switch_tab("armory"))
\tqrow.add_child(go_armory)

\tvar go_skills := Button.new(); go_skills.text = "Constellation Web (%d SP)" % GameEngine.skill_points
\tgo_skills.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t_style_button(go_skills, COL_CARD_ACTIVE, Color(COL_SKY.r, COL_SKY.g, COL_SKY.b, 0.50), COL_SKY_TXT, 12, 5)
\tgo_skills.pressed.connect(func(): _switch_tab("skills"))
\tqrow.add_child(go_skills)

\tvar go_disp := Button.new(); go_disp.text = "Display & Monitor Settings"
\t_style_button(go_disp, COL_CARD, COL_BORDER, COL_TEXT_SUB, 12, 5)
\tgo_disp.pressed.connect(func(): _switch_tab("settings"))
\tqbox.add_child(go_disp)

\t_update_live_hero_metrics()

func _update_live_hero_metrics() -> void:
\tif not _hp_bar:
\t\treturn
\tvar a_tier := GameEngine.armor_tier
\tvar s_tier := GameEngine.sword_tier
\tvar a_def: Dictionary = SpriteFactory.ARMOR_TIERS[clampi(a_tier, 0, SpriteFactory.ARMOR_TIERS.size() - 1)]
\tvar s_def: Dictionary = SpriteFactory.SWORD_TIERS[clampi(s_tier, 0, SpriteFactory.SWORD_TIERS.size() - 1)]
\tvar a_lv := int(GameEngine.armor_inventory.get(a_tier, {"level": 0})["level"])
\tvar s_lv := int(GameEngine.sword_inventory.get(s_tier, {"level": 0})["level"])

\tif _diorama_canvas:
\t\tvar mode := "idle" if GameEngine.hero_anim == "death" else GameEngine.hero_anim
\t\t_diorama_canvas.set_preview(a_tier, s_tier, a_lv, s_lv, mode, false, false)
\tif _diorama_armor_lbl:
\t\t_diorama_armor_lbl.text = "%s +%d" % [str(a_def["name"]), a_lv]
\tif _diorama_sword_lbl:
\t\t_diorama_sword_lbl.text = "%s +%d" % [str(s_def["name"]), s_lv]

\tif _hero_title_lbl:
\t\t_hero_title_lbl.text = "Level %d Taskbar Knight" % GameEngine.level
\tif _hero_dps_lbl:
\t\t_hero_dps_lbl.text = "DPS %s/s" % BigNumber.fmt(GameEngine.get_dps_estimate())

\t# Vitality (HP)
\tvar hp_r := BigNumber.ratio(GameEngine.hero_hp, GameEngine.hero_max_hp)
\t_hp_bar.value = hp_r * 100.0
\t_hp_val_lbl.text = "%s / %s" % [BigNumber.fmt(GameEngine.hero_hp), BigNumber.fmt(GameEngine.hero_max_hp)]

\t# Mana Wave
\tvar mp_r := clampf(GameEngine.hero_mana / maxf(1.0, GameEngine.hero_max_mana), 0.0, 1.0)
\t_mp_bar.value = mp_r * 100.0
\t_mp_title_lbl.text = "Mana Wave (%.1fx · %d%%/pierce)" % [GameEngine.get_special_wave_multiplier(), int(round(GameEngine.get_wave_retention() * 100.0))]
\t_mp_val_lbl.text = "%d / %d (%.1f/s)" % [int(floor(GameEngine.hero_mana)), int(round(GameEngine.hero_max_mana)), GameEngine.mana_regen_per_sec]

\t# Experience (2x Curve)
\tvar xp_req := GameEngine.get_xp_required(GameEngine.level)
\tvar xp_r := BigNumber.ratio(GameEngine.xp, xp_req)
\t_xp_bar.value = xp_r * 100.0
\t_xp_val_lbl.text = "%s / %s (%d%%)" % [BigNumber.fmt(GameEngine.xp), BigNumber.fmt(xp_req), int(floor(xp_r * 100.0))]

\t# Core Attributes
\tif _unspent_pts_lbl:
\t\t_unspent_pts_lbl.text = "Unspent Points: %d  ·  +2 on Level-Up & Deathless Stage Clear" % GameEngine.stat_points

\tvar cc := GameEngine.get_crit_chance()
\tvar cc_pct := roundi(cc * 100.0)
\tvar base_t := floori(cc)
\tvar tier_tag := ("T%d->T%d" % [base_t, base_t + 1]) if (cc - float(base_t) > 0.001) else ("T%d" % base_t)

\tif _stat_val_labels.has("str"):
\t\t_stat_val_labels["str"].text = str(GameEngine.str_stat)
\t\t_stat_desc_labels["str"].text = "Base Attack: %s" % BigNumber.fmt(GameEngine.get_hero_damage())
\tif _stat_val_labels.has("vit"):
\t\t_stat_val_labels["vit"].text = str(GameEngine.vit_stat)
\t\t_stat_desc_labels["vit"].text = "HP: %s · Regen %s/s" % [BigNumber.fmt(GameEngine.hero_max_hp), BigNumber.fmt(GameEngine.get_regen_per_sec())]
\tif _stat_val_labels.has("dex"):
\t\t_stat_val_labels["dex"].text = str(GameEngine.dex_stat)
\t\t_stat_desc_labels["dex"].text = "Swing %.2f/s · Crit %d%% (%s)" % [GameEngine.get_attack_speed(), cc_pct, tier_tag]
\tif _stat_val_labels.has("mna"):
\t\t_stat_val_labels["mna"].text = str(GameEngine.mna_stat)
\t\t_stat_desc_labels["mna"].text = "Wave DMG: %s (%.1f MP/s)" % [BigNumber.fmt(GameEngine.get_special_wave_damage()), GameEngine.mana_regen_per_sec]

\tvar add_amt := GameEngine.stat_points if _buy_mult < 0 else mini(GameEngine.stat_points, _buy_mult)
\tfor sk in _stat_add_btns.keys():
\t\tvar b: Button = _stat_add_btns[sk]
\t\tb.disabled = GameEngine.stat_points <= 0
\t\tb.text = "+%d" % maxi(1, add_amt)

\tif _stage_timer_lbl:
\t\tvar mins := int(GameEngine.stage_elapsed) / 60
\t\tvar secs := int(GameEngine.stage_elapsed) % 60
\t\t_stage_timer_lbl.text = "%dm %02ds" % [mins, secs]
\tif _deathless_lbl:
\t\tif GameEngine.died_this_stage:
\t\t\t_deathless_lbl.text = "Lost (Retried)"
\t\t\t_deathless_lbl.add_theme_color_override("font_color", COL_ROSE)
\t\telse:
\t\t\t_deathless_lbl.text = "Active (+%d Pts)" % GameEngine.get_deathless_bonus()
\t\t\t_deathless_lbl.add_theme_color_override("font_color", COL_EMERALD_TXT)
\tif _highest_lbl:
\t\t_highest_lbl.text = "Stage %d" % GameEngine.highest_stage
\tif _speed_val_lbl:
\t\t_speed_val_lbl.text = "%dx / %dx" % [GameEngine.active_speed, GameEngine.get_unlocked_max_speed()]

# ==============================================================================
# TAB 2: ARMORY & FORGE (Animated Armor & Sword Previews, All Items Visible!)
# ==============================================================================
func _build_armory_tab(parent: VBoxContainer) -> void:
\t_preview_armor = clampi(_preview_armor, 0, SpriteFactory.ARMOR_TIERS.size() - 1)
\t_preview_sword = clampi(_preview_sword, 0, SpriteFactory.SWORD_TIERS.size() - 1)

\tvar a_def: Dictionary = SpriteFactory.ARMOR_TIERS[_preview_armor]
\tvar s_def: Dictionary = SpriteFactory.SWORD_TIERS[_preview_sword]
\tvar a_slot: Dictionary = GameEngine.armor_inventory.get(_preview_armor, {"owned": false, "level": 0, "duplicates": 0})
\tvar s_slot: Dictionary = GameEngine.sword_inventory.get(_preview_sword, {"owned": false, "level": 0, "duplicates": 0})
\tvar owned_armors := 0
\tfor at in SpriteFactory.ARMOR_TIERS:
\t\tif bool(GameEngine.armor_inventory.get(int(at["tier"]), {"owned": false})["owned"]):
\t\t\towned_armors += 1
\tvar owned_swords := 0
\tfor st in SpriteFactory.SWORD_TIERS:
\t\tif bool(GameEngine.sword_inventory.get(int(st["tier"]), {"owned": false})["owned"]):
\t\t\towned_swords += 1

\t# Top Preview & Rules Row
\tvar top_row := HBoxContainer.new()
\ttop_row.add_theme_constant_override("separation", 14)
\tparent.add_child(top_row)

\t# Left: Live Animated Knight + Armor + Sword Preview Stage
\tvar prev_card := _make_card(COL_PANEL, COL_BORDER, 12)
\tprev_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tprev_card.size_flags_stretch_ratio = 1.05
\ttop_row.add_child(prev_card)

\tvar pbox := VBoxContainer.new()
\tpbox.add_theme_constant_override("separation", 8)
\tprev_card.add_child(pbox)

\tvar phead := HBoxContainer.new()
\tpbox.add_child(phead)
\tvar ptitle_v := VBoxContainer.new()
\tptitle_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tphead.add_child(ptitle_v)
\tptitle_v.add_child(_make_label("Armory & Sacrifice Forge Preview", 14, COL_TEXT, true))
\t_armory_preview_subtitle = _make_label(
\t\t"%s +%d  ·  %s +%d" % [str(a_def["name"]), int(a_slot["level"]), str(s_def["name"]), int(s_slot["level"])],
\t\t11, COL_GOLD_HI
\t)
\tptitle_v.add_child(_armory_preview_subtitle)

\tvar autofuse_btn := Button.new()
\tautofuse_btn.text = "Auto-Fuse: %s" % ("On" if GameEngine.auto_fuse_duplicates else "Off")
\t_style_button(autofuse_btn, Color(0.06, 0.24, 0.17, 0.9) if GameEngine.auto_fuse_duplicates else COL_CARD, COL_EMERALD if GameEngine.auto_fuse_duplicates else COL_BORDER, COL_EMERALD_TXT if GameEngine.auto_fuse_duplicates else COL_TEXT_MUTED, 11, 5)
\tautofuse_btn.pressed.connect(func():
\t\tGameEngine.auto_fuse_duplicates = not GameEngine.auto_fuse_duplicates
\t\tSaveSystem.save_game()
\t\t_rebuild_tab_body()
\t)
\tphead.add_child(autofuse_btn)

\tvar canvas_frame := _make_card(Color("#0B0F16"), Color(COL_GOLD.r, COL_GOLD.g, COL_GOLD.b, 0.35), 2)
\tpbox.add_child(canvas_frame)

\t_armory_preview_canvas = GearPreviewScript.new()
\t_armory_preview_canvas.show_biome_backdrop = false
\t_armory_preview_canvas.custom_minimum_size = Vector2(300, 126)
\t_armory_preview_canvas.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t_armory_preview_canvas.set_preview(
\t\t_preview_armor, _preview_sword,
\t\tint(a_slot["level"]), int(s_slot["level"]),
\t\t_preview_anim, not bool(a_slot["owned"]), not bool(s_slot["owned"])
\t)
\tcanvas_frame.add_child(_armory_preview_canvas)

\t# Animation Mode Selector Row (maintains live animation!)
\tvar anim_row := HBoxContainer.new()
\tanim_row.add_theme_constant_override("separation", 4)
\tpbox.add_child(anim_row)
\tfor am in [["idle", "Idle"], ["walk", "Walk"], ["attack", "Attack"], ["open_chest", "Chest"], ["death", "Death"]]:
\t\tvar am_id: String = am[0]
\t\tvar am_lbl: String = am[1]
\t\tvar ab := Button.new(); ab.text = am_lbl
\t\tvar act := (_preview_anim == am_id)
\t\t_style_button(ab, Color(0.32, 0.24, 0.08, 0.9) if act else COL_CARD, COL_GOLD if act else COL_BORDER, COL_GOLD_HI if act else COL_TEXT_MUTED, 11, 4)
\t\tab.pressed.connect(func():
\t\t\t_preview_anim = am_id
\t\t\t_rebuild_tab_body()
\t\t)
\t\tanim_row.add_child(ab)

\tvar spc := Control.new(); spc.size_flags_horizontal = Control.SIZE_EXPAND_FILL; anim_row.add_child(spc)
\tanim_row.add_child(_make_label("Tier T +50 == Tier T+1 +15", 10, COL_TEXT_MUTED))

\t# Right: Selected Gear Inspector + Armor / Swords Category Switch
\tvar info_card := _make_card(COL_PANEL, COL_BORDER, 12)
\tinfo_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tinfo_card.size_flags_stretch_ratio = 1.25
\ttop_row.add_child(info_card)

\tvar ibox := VBoxContainer.new()
\tibox.add_theme_constant_override("separation", 10)
\tinfo_card.add_child(ibox)

\tvar sub_row := HBoxContainer.new()
\tsub_row.add_theme_constant_override("separation", 8)
\tibox.add_child(sub_row)

\tvar sub_title := _make_label("Full Catalog & +50 Forging", 14, COL_TEXT, true)
\tsub_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tsub_row.add_child(sub_title)

\tvar btn_armors := Button.new()
\tbtn_armors.text = "%d Armor Plates (%d/%d)" % [SpriteFactory.ARMOR_TIERS.size(), owned_armors, SpriteFactory.ARMOR_TIERS.size()]
\t_style_button(btn_armors, COL_CARD_ACTIVE if _armory_subtab == "armor" else COL_CARD, COL_GOLD if _armory_subtab == "armor" else COL_BORDER, COL_GOLD_HI if _armory_subtab == "armor" else COL_TEXT_MUTED, 11, 5)
\tbtn_armors.pressed.connect(func(): _armory_subtab = "armor"; _rebuild_tab_body())
\tsub_row.add_child(btn_armors)

\tvar btn_swords := Button.new()
\tbtn_swords.text = "%d Swords (%d/%d)" % [SpriteFactory.SWORD_TIERS.size(), owned_swords, SpriteFactory.SWORD_TIERS.size()]
\t_style_button(btn_swords, COL_CARD_ACTIVE if _armory_subtab == "swords" else COL_CARD, COL_GOLD if _armory_subtab == "swords" else COL_BORDER, COL_GOLD_HI if _armory_subtab == "swords" else COL_TEXT_MUTED, 11, 5)
\tbtn_swords.pressed.connect(func(): _armory_subtab = "swords"; _rebuild_tab_body())
\tsub_row.add_child(btn_swords)

\tvar rules_lbl := _make_label("Click ANY armor plate or sword below — even unacquired tiers — to inspect its live animated sprite and aura on your knight. Sacrifice duplicate drops up to +50 so maxed gear overlaps 1-2 tiers ahead.", 11, COL_TEXT_MUTED)
\trules_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tibox.add_child(rules_lbl)

\t# Selected Armor & Sword Comparison Strip
\tvar forge_bonus := GameEngine.get_forge_bonus_mult()
\tvar sel_grid := HBoxContainer.new()
\tsel_grid.add_theme_constant_override("separation", 10)
\tibox.add_child(sel_grid)

\tvar a_eff := float(a_slot["level"]) * forge_bonus
\tvar a_prim: Color = a_def["primary"]
\tvar a_box := _make_card(COL_CARD, Color(a_prim.r, a_prim.g, a_prim.b, 0.45), 9)
\ta_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tsel_grid.add_child(a_box)
\tvar av := VBoxContainer.new(); av.add_theme_constant_override("separation", 3); a_box.add_child(av)
\tav.add_child(_make_label("Selected Armor: %s" % str(a_def["name"]), 11, COL_TEXT, true))
\tav.add_child(_make_label("+%d DEF  ·  %.2fx HP  ·  Stg %d+" % [int(SpriteFactory.get_armor_defense(_preview_armor, a_eff)), SpriteFactory.get_armor_hp_mult(_preview_armor, a_eff), int(a_def["min_stage"])], 11, COL_EMERALD_TXT))
\tav.add_child(_make_label("Status: %s  ·  Forge +%d/50  ·  Dupes: %d" % [("Equipped" if GameEngine.armor_tier == _preview_armor else ("Owned" if bool(a_slot["owned"]) else "Unacquired (Preview)")), int(a_slot["level"]), int(a_slot["duplicates"])], 10, COL_TEXT_MUTED))

\tvar s_eff := float(s_slot["level"]) * forge_bonus
\tvar s_aura: Color = s_def["aura_primary"]
\tvar s_box := _make_card(COL_CARD, Color(s_aura.r, s_aura.g, s_aura.b, 0.45), 9)
\ts_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tsel_grid.add_child(s_box)
\tvar sv := VBoxContainer.new(); sv.add_theme_constant_override("separation", 3); s_box.add_child(sv)
\tsv.add_child(_make_label("Selected Sword: %s" % str(s_def["name"]), 11, COL_TEXT, true))
\tsv.add_child(_make_label("%.2fx DMG  ·  +%d%% Crit  ·  Aura: %s" % [SpriteFactory.get_sword_dmg_mult(_preview_sword, s_eff), int(round(float(s_def["crit"]) * 100.0)), str(s_def["aura"]).capitalize()], 11, COL_GOLD_HI))
\tsv.add_child(_make_label("Status: %s  ·  Forge +%d/50  ·  Dupes: %d" % [("Equipped" if GameEngine.sword_tier == _preview_sword else ("Owned" if bool(s_slot["owned"]) else "Unacquired (Preview)")), int(s_slot["level"]), int(s_slot["duplicates"])], 10, COL_TEXT_MUTED))

\tvar formula_strip := HBoxContainer.new()
\tformula_strip.add_theme_constant_override("separation", 14)
\tibox.add_child(formula_strip)
\tformula_strip.add_child(_make_label("Armor: HP x 1.015^(35T+L)", 11, COL_EMERALD_TXT))
\tformula_strip.add_child(_make_label("Sword: DMG x 1.010^(35T+L)", 11, COL_GOLD_HI))
\tformula_strip.add_child(_make_label("Forge Power: %d%%" % int(round(forge_bonus * 100.0)), 11, COL_SKY_TXT))

\t# Bottom Scrollable Grid of ALL 10 Armors OR ALL 30 Swords (Owned + Unacquired!)
\tvar catalog_panel := _make_card(COL_PANEL, COL_BORDER, 10)
\tcatalog_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tcatalog_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tparent.add_child(catalog_panel)

\tvar scroll := ScrollContainer.new()
\tscroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tscroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tscroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
\tcatalog_panel.add_child(scroll)
\t_tab_scroll = scroll

\tvar grid := GridContainer.new()
\tgrid.columns = 3
\tgrid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tgrid.add_theme_constant_override("h_separation", 10)
\tgrid.add_theme_constant_override("v_separation", 10)
\tscroll.add_child(grid)

\tif _armory_subtab == "armor":
\t\tfor armor in SpriteFactory.ARMOR_TIERS:
\t\t\t_add_armor_card(grid, armor, forge_bonus)
\telse:
\t\tfor sword in SpriteFactory.SWORD_TIERS:
\t\t\t_add_sword_card(grid, sword, forge_bonus)

func _add_armor_card(grid: GridContainer, armor: Dictionary, forge_bonus: float) -> void:
\tvar tier: int = int(armor["tier"])
\tvar slot: Dictionary = GameEngine.armor_inventory.get(tier, {"owned": false, "level": 0, "duplicates": 0})
\tvar owned: bool = bool(slot["owned"])
\tvar lv: int = int(slot["level"])
\tvar dupes: int = int(slot["duplicates"])
\tvar equipped: bool = (GameEngine.armor_tier == tier)
\tvar inspecting: bool = (_preview_armor == tier)
\tvar eff_lv := float(lv) * forge_bonus
\tvar hp_mult := SpriteFactory.get_armor_hp_mult(tier, eff_lv)
\tvar def_val := int(SpriteFactory.get_armor_defense(tier, eff_lv))
\tvar can_sac := owned and dupes > 0 and lv < SpriteFactory.MAX_FORGE_LEVEL

\tvar border_col := COL_GOLD if inspecting else (COL_EMERALD if equipped else (COL_BORDER if owned else Color(1, 1, 1, 0.05)))
\tvar bg_col := COL_CARD_ACTIVE if inspecting else (COL_CARD if owned else Color("#0B0E14"))
\tvar card := _make_card(bg_col, border_col, 10)
\tcard.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tcard.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
\tcard.gui_input.connect(func(ev: InputEvent):
\t\tif ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
\t\t\t_preview_armor = tier
\t\t\t_rebuild_tab_body()
\t)
\tgrid.add_child(card)

\tvar cv := VBoxContainer.new()
\tcv.add_theme_constant_override("separation", 6)
\tcard.add_child(cv)

\t# Clickable Header Row with Live Animated Armor Thumbnail + Name + Palette Swatches
\tvar top := HBoxContainer.new()
\ttop.add_theme_constant_override("separation", 8)
\tcv.add_child(top)

\tvar thumb = ArmorThumbScript.new()
\tthumb.setup(tier, lv, owned)
\ttop.add_child(thumb)

\tvar info_v := VBoxContainer.new()
\tinfo_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tinfo_v.add_theme_constant_override("separation", 2)
\ttop.add_child(info_v)

\tvar name_row := HBoxContainer.new()
\tname_row.add_theme_constant_override("separation", 6)
\tinfo_v.add_child(name_row)

\tvar title_txt := "%d. %s%s" % [tier + 1, str(armor["name"]), (" +%d" % lv) if owned else ""]
\tvar name_lbl := _make_label(title_txt, 12, COL_TEXT if owned else COL_TEXT_SUB, true)
\tname_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tname_row.add_child(name_lbl)

\t# Color Swatches matching armor primary & secondary
\tvar sw1 := ColorRect.new(); sw1.custom_minimum_size = Vector2(10, 10); sw1.color = armor["primary"]; sw1.mouse_filter = Control.MOUSE_FILTER_IGNORE; name_row.add_child(sw1)
\tvar sw2 := ColorRect.new(); sw2.custom_minimum_size = Vector2(10, 10); sw2.color = armor["secondary"]; sw2.mouse_filter = Control.MOUSE_FILTER_IGNORE; name_row.add_child(sw2)

\tinfo_v.add_child(_make_label("+%d DEF · %.2fx HP · Stg %d+" % [def_val, hp_mult, int(armor["min_stage"])], 10, COL_EMERALD_TXT if owned else COL_TEXT_MUTED))

\t# Forge Progress Bar (+0..+50)
\tvar frow := HBoxContainer.new()
\tfrow.add_theme_constant_override("separation", 6)
\tinfo_v.add_child(frow)
\tvar fbar := _make_thin_bar(COL_GOLD, (float(lv) / float(SpriteFactory.MAX_FORGE_LEVEL)) * 100.0)
\tfbar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tfbar.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tfrow.add_child(fbar)
\tfrow.add_child(_make_label("%d/50 · D:%d" % [lv, dupes], 10, COL_TEXT_MUTED))

\t# Action Buttons Row (Preview always available even when locked!)
\tvar act_row := HBoxContainer.new()
\tact_row.add_theme_constant_override("separation", 6)
\tcv.add_child(act_row)

\tvar prev_b := Button.new()
\tprev_b.text = "Previewing" if inspecting else "Preview"
\t_style_button(prev_b, Color(0.30, 0.22, 0.08, 0.9) if inspecting else COL_PANEL, COL_GOLD if inspecting else COL_BORDER, COL_GOLD_HI if inspecting else COL_TEXT_SUB, 10, 4)
\tprev_b.pressed.connect(func():
\t\t_preview_armor = tier
\t\t_rebuild_tab_body()
\t)
\tact_row.add_child(prev_b)

\tif can_sac:
\t\tvar sac_b := Button.new(); sac_b.text = "Fuse +1"
\t\t_style_button(sac_b, Color(0.28, 0.21, 0.07, 0.9), COL_GOLD, COL_GOLD_HI, 10, 4)
\t\tsac_b.pressed.connect(func():
\t\t\tGameEngine.sacrifice_duplicate(GameEngine.armor_inventory, tier)
\t\t\t_preview_armor = tier
\t\t\t_rebuild_tab_body()
\t\t)
\t\tact_row.add_child(sac_b)
\t\tif dupes > 1:
\t\t\tvar sac_all := Button.new(); sac_all.text = "All"
\t\t\t_style_button(sac_all, COL_CARD_ACTIVE, COL_BORDER, COL_TEXT, 10, 4)
\t\t\tsac_all.pressed.connect(func():
\t\t\t\tGameEngine.sacrifice_all_duplicates(GameEngine.armor_inventory, tier)
\t\t\t\t_preview_armor = tier
\t\t\t\t_rebuild_tab_body()
\t\t\t)
\t\t\tact_row.add_child(sac_all)

\tvar sp := Control.new(); sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL; act_row.add_child(sp)

\tif equipped:
\t\tact_row.add_child(_make_label("Equipped", 11, COL_EMERALD_TXT, true))
\telif owned:
\t\tvar eq_b := Button.new(); eq_b.text = "Equip"
\t\t_style_button(eq_b, COL_GOLD, COL_GOLD, COL_BG, 10, 4)
\t\teq_b.pressed.connect(func():
\t\t\tGameEngine.equip_armor(tier)
\t\t\t_preview_armor = tier
\t\t\t_rebuild_tab_body()
\t\t)
\t\tact_row.add_child(eq_b)
\telse:
\t\tact_row.add_child(_make_label("Stg %d+ Chest" % int(armor["min_stage"]), 10, COL_TEXT_DIM))

func _add_sword_card(grid: GridContainer, sword: Dictionary, forge_bonus: float) -> void:
\tvar tier: int = int(sword["tier"])
\tvar slot: Dictionary = GameEngine.sword_inventory.get(tier, {"owned": false, "level": 0, "duplicates": 0})
\tvar owned: bool = bool(slot["owned"])
\tvar lv: int = int(slot["level"])
\tvar dupes: int = int(slot["duplicates"])
\tvar equipped: bool = (GameEngine.sword_tier == tier)
\tvar inspecting: bool = (_preview_sword == tier)
\tvar eff_lv := float(lv) * forge_bonus
\tvar dmg_mult := SpriteFactory.get_sword_dmg_mult(tier, eff_lv)
\tvar can_sac := owned and dupes > 0 and lv < SpriteFactory.MAX_FORGE_LEVEL

\tvar border_col := COL_GOLD if inspecting else (COL_EMERALD if equipped else (COL_BORDER if owned else Color(1, 1, 1, 0.05)))
\tvar bg_col := COL_CARD_ACTIVE if inspecting else (COL_CARD if owned else Color("#0B0E14"))
\tvar card := _make_card(bg_col, border_col, 10)
\tcard.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tcard.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
\tcard.gui_input.connect(func(ev: InputEvent):
\t\tif ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
\t\t\t_preview_sword = tier
\t\t\t_rebuild_tab_body()
\t)
\tgrid.add_child(card)

\tvar cv := VBoxContainer.new()
\tcv.add_theme_constant_override("separation", 6)
\tcard.add_child(cv)

\tvar top := HBoxContainer.new()
\ttop.add_theme_constant_override("separation", 8)
\tcv.add_child(top)

\t# Live Animated Sword + Aura Thumbnail!
\tvar thumb = SwordThumbScript.new()
\tthumb.setup(tier, lv, owned)
\ttop.add_child(thumb)

\tvar info_v := VBoxContainer.new()
\tinfo_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tinfo_v.add_theme_constant_override("separation", 2)
\ttop.add_child(info_v)

\tvar title_txt := "%d. %s%s" % [tier + 1, str(sword["name"]), (" +%d" % lv) if owned else ""]
\tinfo_v.add_child(_make_label(title_txt, 11, COL_TEXT if owned else COL_TEXT_SUB, true))
\tinfo_v.add_child(_make_label("%.2fx DMG · +%d%% Crit · Stg %d+" % [dmg_mult, int(round(float(sword["crit"]) * 100.0)), int(sword["min_stage"])], 10, COL_GOLD_HI if owned else COL_TEXT_MUTED))

\tvar frow := HBoxContainer.new()
\tfrow.add_theme_constant_override("separation", 6)
\tinfo_v.add_child(frow)
\tvar fbar := _make_thin_bar(COL_GOLD, (float(lv) / float(SpriteFactory.MAX_FORGE_LEVEL)) * 100.0)
\tfbar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tfbar.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tfrow.add_child(fbar)
\tfrow.add_child(_make_label("%d/50 · D:%d" % [lv, dupes], 10, COL_TEXT_MUTED))

\tvar act_row := HBoxContainer.new()
\tact_row.add_theme_constant_override("separation", 6)
\tcv.add_child(act_row)

\tvar prev_b := Button.new()
\tprev_b.text = "Previewing" if inspecting else "Preview"
\t_style_button(prev_b, Color(0.30, 0.22, 0.08, 0.9) if inspecting else COL_PANEL, COL_GOLD if inspecting else COL_BORDER, COL_GOLD_HI if inspecting else COL_TEXT_SUB, 10, 4)
\tprev_b.pressed.connect(func():
\t\t_preview_sword = tier
\t\t_rebuild_tab_body()
\t)
\tact_row.add_child(prev_b)

\tif can_sac:
\t\tvar sac_b := Button.new(); sac_b.text = "Fuse +1"
\t\t_style_button(sac_b, Color(0.28, 0.21, 0.07, 0.9), COL_GOLD, COL_GOLD_HI, 10, 4)
\t\tsac_b.pressed.connect(func():
\t\t\tGameEngine.sacrifice_duplicate(GameEngine.sword_inventory, tier)
\t\t\t_preview_sword = tier
\t\t\t_rebuild_tab_body()
\t\t)
\t\tact_row.add_child(sac_b)
\t\tif dupes > 1:
\t\t\tvar sac_all := Button.new(); sac_all.text = "All"
\t\t\t_style_button(sac_all, COL_CARD_ACTIVE, COL_BORDER, COL_TEXT, 10, 4)
\t\t\tsac_all.pressed.connect(func():
\t\t\t\tGameEngine.sacrifice_all_duplicates(GameEngine.sword_inventory, tier)
\t\t\t\t_preview_sword = tier
\t\t\t\t_rebuild_tab_body()
\t\t\t)
\t\t\tact_row.add_child(sac_all)

\tvar sp := Control.new(); sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL; act_row.add_child(sp)

\tif equipped:
\t\tact_row.add_child(_make_label("Equipped", 11, COL_EMERALD_TXT, true))
\telif owned:
\t\tvar eq_b := Button.new(); eq_b.text = "Equip"
\t\t_style_button(eq_b, COL_GOLD, COL_GOLD, COL_BG, 10, 4)
\t\teq_b.pressed.connect(func():
\t\t\tGameEngine.equip_sword(tier)
\t\t\t_preview_sword = tier
\t\t\t_rebuild_tab_body()
\t\t)
\t\tact_row.add_child(eq_b)
\telse:
\t\tact_row.add_child(_make_label("Stg %d+ Chest" % int(sword["min_stage"]), 10, COL_TEXT_DIM))

# ==============================================================================
# TAB 3: CONSTELLATION SKILL WEB (Color-Coordinated Wings, SP Shop & Respec)
# ==============================================================================
func _build_skills_tab(parent: VBoxContainer) -> void:
\tvar unlocked_count := 0
\tfor k in GameEngine.unlocked_skills.keys():
\t\tif bool(GameEngine.unlocked_skills[k]):
\t\t\tunlocked_count += 1

\tvar top_card := _make_card(COL_PANEL, COL_BORDER, 12)
\tparent.add_child(top_card)
\tvar top_row := HBoxContainer.new()
\ttop_row.add_theme_constant_override("separation", 10)
\ttop_card.add_child(top_row)

\tvar title_v := VBoxContainer.new()
\ttitle_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\ttop_row.add_child(title_v)
\ttitle_v.add_child(_make_label("Persistent Constellation Skill Web (%d / %d Unlocked)" % [unlocked_count, SkillTreeData.NODES.size()], 14, COL_TEXT, true))
\ttitle_v.add_child(_make_label("Skill Points: %d  ·  Astral Shards: %s  ·  Persists across all Ascensions" % [GameEngine.skill_points, BigNumber.fmt(GameEngine.astral_shards)], 11, COL_GOLD_HI))

\tvar sp_cost := GameEngine.get_next_skill_point_cost()
\tvar buy_sp := Button.new()
\tbuy_sp.text = "Buy +1 SP (%s Shards)" % BigNumber.fmt(sp_cost)
\tbuy_sp.disabled = not BigNumber.gte(GameEngine.astral_shards, sp_cost)
\t_style_button(buy_sp, COL_GOLD, COL_GOLD, COL_BG, 11, 5)
\tbuy_sp.pressed.connect(func():
\t\tGameEngine.buy_skill_point()
\t\t_apply_biome_chrome()
\t\t_rebuild_tab_body()
\t)
\ttop_row.add_child(buy_sp)

\tvar respec_btn := Button.new()
\trespec_btn.text = "Full Respec (0 Penalty)"
\trespec_btn.disabled = (unlocked_count == 0)
\t_style_button(respec_btn, COL_CARD, Color(COL_ROSE.r, COL_ROSE.g, COL_ROSE.b, 0.5), COL_ROSE_TXT, 11, 5)
\trespec_btn.pressed.connect(func():
\t\tGameEngine.respec_skills()
\t\t_apply_biome_chrome()
\t\t_rebuild_tab_body()
\t)
\ttop_row.add_child(respec_btn)

\t# Wing Filter Tabs
\tvar wing_row := HBoxContainer.new()
\twing_row.add_theme_constant_override("separation", 6)
\tparent.add_child(wing_row)

\tvar wings := [
\t\t["all", "All Wings", COL_GOLD_HI],
\t\t["root", "Origin", COL_GOLD],
\t\t["juggernaut", "Bastion", Color("#60A5FA")],
\t\t["berserker", "Berserker", Color("#F43F5E")],
\t\t["fortune", "Fortune", Color("#D99B26")],
\t\t["arcanist", "Arcanist", Color("#38BDF8")],
\t\t["hybrid", "Cross-Wing Pacts", Color("#C084FC")]
\t]
\tfor wf in wings:
\t\tvar wid: String = wf[0]
\t\tvar wlbl: String = wf[1]
\t\tvar wcol: Color = wf[2]
\t\tvar wb := Button.new(); wb.text = wlbl
\t\tvar act := (_skill_wing_filter == wid)
\t\t_style_button(wb, COL_CARD_ACTIVE if act else COL_CARD, wcol if act else COL_BORDER, wcol if act else COL_TEXT_MUTED, 11, 5)
\t\twb.pressed.connect(func(): _skill_wing_filter = wid; _rebuild_tab_body())
\t\twing_row.add_child(wb)

\t# Scrollable Constellation Nodes Grid
\tvar list_panel := _make_card(COL_PANEL, COL_BORDER, 10)
\tlist_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tlist_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tparent.add_child(list_panel)

\tvar scroll := ScrollContainer.new()
\tscroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tscroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tscroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
\tlist_panel.add_child(scroll)
\t_tab_scroll = scroll

\tvar grid := GridContainer.new()
\tgrid.columns = 3
\tgrid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tgrid.add_theme_constant_override("h_separation", 8)
\tgrid.add_theme_constant_override("v_separation", 8)
\tscroll.add_child(grid)

\tvar nodes_list: Array = []
\tfor nid in SkillTreeData.NODES.keys():
\t\tvar nd: Dictionary = SkillTreeData.NODES[nid]
\t\tif _skill_wing_filter == "all" or str(nd["branch"]) == _skill_wing_filter:
\t\t\tnodes_list.append(nd)
\tnodes_list.sort_custom(func(a, b):
\t\tif int(a["row"]) != int(b["row"]):
\t\t\treturn int(a["row"]) < int(b["row"])
\t\treturn float(a["col"]) < float(b["col"])
\t)

\tfor nd in nodes_list:
\t\tvar nid: String = str(nd["id"])
\t\tvar branch: String = str(nd["branch"])
\t\tvar accent: Color = COL_GOLD
\t\tif SkillTreeData.BRANCHES.has(branch):
\t\t\taccent = SkillTreeData.BRANCHES[branch]["accent"]
\t\tvar is_unlocked: bool = bool(GameEngine.unlocked_skills.get(nid, false))
\t\tvar can_buy: bool = SkillTreeData.can_unlock(nid, GameEngine.unlocked_skills, GameEngine.skill_points)

\t\tvar bg := Color(accent.r * 0.22, accent.g * 0.22, accent.b * 0.22, 0.95) if is_unlocked else (COL_CARD_ACTIVE if can_buy else COL_CARD)
\t\tvar bd := accent if (is_unlocked or can_buy) else COL_BORDER
\t\tvar ncard := _make_card(bg, bd, 9)
\t\tncard.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tgrid.add_child(ncard)

\t\tvar nv := VBoxContainer.new(); nv.add_theme_constant_override("separation", 4); ncard.add_child(nv)
\t\tvar ntop := HBoxContainer.new(); nv.add_child(ntop)
\t\tvar nname := _make_label(str(nd["name"]), 11, accent if is_unlocked else COL_TEXT, true)
\t\tnname.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tntop.add_child(nname)
\t\tntop.add_child(_make_label("R%d" % int(nd["row"]), 10, COL_TEXT_DIM))

\t\tvar sum_lbl := _make_label(str(nd["formula"]), 10, COL_EMERALD_TXT if is_unlocked else COL_TEXT_SUB)
\t\tsum_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\t\tnv.add_child(sum_lbl)

\t\tvar nrow := HBoxContainer.new(); nv.add_child(nrow)
\t\tvar status_txt := "Unlocked" if is_unlocked else ("Available (1 SP)" if can_buy else "Requires Parent")
\t\tvar st_lbl := _make_label(status_txt, 10, COL_EMERALD_TXT if is_unlocked else (COL_GOLD_HI if can_buy else COL_TEXT_DIM))
\t\tst_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tnrow.add_child(st_lbl)

\t\tif not is_unlocked and can_buy:
\t\t\tvar ub := Button.new(); ub.text = "Unlock"
\t\t\t_style_button(ub, accent, accent, COL_BG, 10, 4)
\t\t\tub.pressed.connect(func():
\t\t\t\tif SkillTreeData.can_unlock(nid, GameEngine.unlocked_skills, GameEngine.skill_points):
\t\t\t\t\tGameEngine.unlocked_skills[nid] = true
\t\t\t\t\tGameEngine.skill_points -= 1
\t\t\t\t\tGameEngine.recalculate_stats()
\t\t\t\t\tSaveSystem.save_game()
\t\t\t\t\t_apply_biome_chrome()
\t\t\t\t\t_rebuild_tab_body()
\t\t\t)
\t\t\tnrow.add_child(ub)

# ==============================================================================
# TAB 4: ASCENSION & RELICS (Power-Scaled Start + All ${ASCENSION_RELICS.length} Relics)
# ==============================================================================
func _build_ascension_tab(parent: VBoxContainer) -> void:
\tvar pending := GameEngine.get_pending_astral_shards()
\tvar can_asc := GameEngine.can_ascend()
\tvar waystone_lv := int(GameEngine.relics.get("stage_momentum", 0))
\tvar pred_start := GameEngine.compute_power_scaled_start_stage(waystone_lv, GameEngine.highest_stage) if GameEngine.safe_start_enabled else 1

\t# Banner Card
\tvar banner := _make_card(COL_PANEL, Color(COL_GOLD.r, COL_GOLD.g, COL_GOLD.b, 0.40), 14)
\tparent.add_child(banner)
\tvar brow := HBoxContainer.new()
\tbrow.add_theme_constant_override("separation", 12)
\tbanner.add_child(brow)

\tvar bleft := VBoxContainer.new()
\tbleft.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tbleft.add_theme_constant_override("separation", 4)
\tbrow.add_child(bleft)
\tbleft.add_child(_make_label("Astral Ascension  ·  %d Relics" % GameEngine.RELIC_DEFS.size(), 15, COL_TEXT, true))
\tbleft.add_child(_make_label("Shards: %s  ·  Pending: +%s  ·  Next Start: Stage %d  ·  Ascensions: %d" % [
\t\tBigNumber.fmt(GameEngine.astral_shards), BigNumber.fmt(pending), pred_start, GameEngine.ascensions
\t], 11, COL_GOLD_HI))

\tvar safe_btn := Button.new()
\tsafe_btn.text = ("Power-Scaled (Stg %d)" % pred_start) if GameEngine.safe_start_enabled else "Reset to Stage 1"
\t_style_button(safe_btn, Color(0.06, 0.24, 0.17, 0.9) if GameEngine.safe_start_enabled else COL_CARD, COL_EMERALD if GameEngine.safe_start_enabled else COL_BORDER, COL_EMERALD_TXT if GameEngine.safe_start_enabled else COL_TEXT_MUTED, 11, 5)
\tsafe_btn.pressed.connect(func():
\t\tGameEngine.safe_start_enabled = not GameEngine.safe_start_enabled
\t\tSaveSystem.save_game()
\t\t_rebuild_tab_body()
\t)
\tbrow.add_child(safe_btn)

\tif not _confirm_ascend:
\t\tvar asc_b := Button.new()
\t\tasc_b.text = ("Ascend (+%s Shards)" % BigNumber.fmt(pending)) if can_asc else ("Reach Stage 5" if float(pending["m"]) <= 0.0 else "Clear 1 Stage First")
\t\tasc_b.disabled = not can_asc
\t\t_style_button(asc_b, COL_GOLD, COL_GOLD, COL_BG, 12, 5)
\t\tasc_b.pressed.connect(func(): _confirm_ascend = true; _rebuild_tab_body())
\t\tbrow.add_child(asc_b)
\telse:
\t\tvar yes_b := Button.new(); yes_b.text = "Confirm Ascension"
\t\t_style_button(yes_b, COL_ROSE, COL_ROSE, COL_TEXT, 12, 5)
\t\tyes_b.pressed.connect(func():
\t\t\tGameEngine.ascend()
\t\t\t_confirm_ascend = false
\t\t\t_rebuild_tab_body()
\t\t)
\t\tbrow.add_child(yes_b)
\t\tvar no_b := Button.new(); no_b.text = "Cancel"
\t\t_style_button(no_b, COL_CARD, COL_BORDER, COL_TEXT_MUTED, 11, 5)
\t\tno_b.pressed.connect(func(): _confirm_ascend = false; _rebuild_tab_body())
\t\tbrow.add_child(no_b)

\t# Category Filter
\tvar frow := HBoxContainer.new()
\tfrow.add_theme_constant_override("separation", 6)
\tparent.add_child(frow)
\tfor cat in [["all", "All Relics"], ["temporal", "Speed & Auto"], ["offense", "Offense & Mana"], ["survival", "Survival"], ["economy", "Economy & Forge"]]:
\t\tvar cid: String = cat[0]; var clbl: String = cat[1]
\t\tvar cb := Button.new(); cb.text = clbl
\t\tvar act := (_relic_filter == cid)
\t\t_style_button(cb, COL_CARD_ACTIVE if act else COL_CARD, COL_GOLD if act else COL_BORDER, COL_GOLD_HI if act else COL_TEXT_MUTED, 11, 5)
\t\tcb.pressed.connect(func(): _relic_filter = cid; _rebuild_tab_body())
\t\tfrow.add_child(cb)

\t# Scrollable Relics Grid
\tvar rpanel := _make_card(COL_PANEL, COL_BORDER, 10)
\trpanel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\trpanel.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tparent.add_child(rpanel)

\tvar scroll := ScrollContainer.new()
\tscroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tscroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tscroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
\trpanel.add_child(scroll)
\t_tab_scroll = scroll

\tvar grid := GridContainer.new()
\tgrid.columns = 3
\tgrid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tgrid.add_theme_constant_override("h_separation", 10)
\tgrid.add_theme_constant_override("v_separation", 10)
\tscroll.add_child(grid)

\tfor rid in GameEngine.RELIC_DEFS.keys():
\t\tvar def: Dictionary = GameEngine.RELIC_DEFS[rid]
\t\tif _relic_filter != "all" and str(def.get("cat", "economy")) != _relic_filter:
\t\t\tcontinue
\t\tvar lv := int(GameEngine.relics.get(rid, 0))
\t\tvar max_lv := int(def["max"])
\t\tvar is_inf := (max_lv < 0)
\t\tvar maxed := (not is_inf) and lv >= max_lv
\t\tvar cost_bn := GameEngine.get_relic_cost(rid)
\t\tvar can_aff := (not maxed) and BigNumber.gte(GameEngine.astral_shards, cost_bn)

\t\tvar bd := Color(COL_SKY.r, COL_SKY.g, COL_SKY.b, 0.35) if is_inf else (Color(COL_GOLD.r, COL_GOLD.g, COL_GOLD.b, 0.45) if rid == "chrono_accelerator" else COL_BORDER)
\t\tvar rc := _make_card(COL_CARD, bd, 10)
\t\trc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tgrid.add_child(rc)

\t\tvar rv := VBoxContainer.new(); rv.add_theme_constant_override("separation", 5); rc.add_child(rv)
\t\tvar rh := HBoxContainer.new(); rv.add_child(rh)
\t\tvar rname := _make_label(str(def["name"]), 12, COL_TEXT, true)
\t\trname.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\trh.add_child(rname)
\t\trh.add_child(_make_label(("Lv %d / inf" % lv) if is_inf else ("Lv %d/%d" % [lv, max_lv]), 11, COL_GOLD_HI))

\t\tvar rdesc := _make_label(str(def.get("desc", "")), 10, COL_TEXT_MUTED)
\t\trdesc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\t\trv.add_child(rdesc)
\t\trv.add_child(_make_label(str(def.get("effect", "")), 10, COL_EMERALD_TXT))

\t\tvar btn := Button.new()
\t\tbtn.text = "Max Level" if maxed else ("Upgrade (%s Shards)" % BigNumber.fmt(cost_bn))
\t\tbtn.disabled = not can_aff
\t\t_style_button(btn, COL_CARD_ACTIVE if can_aff else COL_PANEL, COL_GOLD if can_aff else COL_BORDER, COL_GOLD_HI if can_aff else COL_TEXT_DIM, 11, 4)
\t\tbtn.pressed.connect(func():
\t\t\tGameEngine.buy_relic(rid)
\t\t\t_rebuild_tab_body()
\t\t)
\t\trv.add_child(btn)

# ==============================================================================
# TAB 5: SETTINGS (Multi-Monitor Selector + Auto-Width Resize, Overlay & Save)
# ==============================================================================
func _build_settings_tab(parent: VBoxContainer) -> void:
\tvar scroll := ScrollContainer.new()
\tscroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tscroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tscroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
\tparent.add_child(scroll)
\t_tab_scroll = scroll

\tvar root_v := VBoxContainer.new()
\troot_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\troot_v.add_theme_constant_override("separation", 14)
\tscroll.add_child(root_v)

\t# 1. DISPLAY & MONITOR SELECTOR (Changes Screen & Matches Full Width!)
\tvar disp_card := _make_card(COL_PANEL, Color(COL_GOLD.r, COL_GOLD.g, COL_GOLD.b, 0.45), 14)
\troot_v.add_child(disp_card)
\tvar dv := VBoxContainer.new()
\tdv.add_theme_constant_override("separation", 10)
\tdisp_card.add_child(dv)

\tvar dhead := HBoxContainer.new()
\tdv.add_child(dhead)
\tvar dh_left := VBoxContainer.new()
\tdh_left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tdhead.add_child(dh_left)
\tdh_left.add_child(_make_label("Display & Monitor Selection", 15, COL_TEXT, true))
\tvar disp_desc := _make_label("Choose which monitor runs the 100px taskbar overlay. The game automatically resizes to match the full usable width of the selected screen. Shortcuts while focused: Ctrl+Shift+Left/Right (switch monitor), F1 (Command Hub), F2 (Display Settings).", 11, COL_TEXT_MUTED)
\tdisp_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tdh_left.add_child(disp_desc)

\tvar ref_btn := Button.new(); ref_btn.text = "Refresh Displays"
\t_style_button(ref_btn, COL_CARD_ACTIVE, COL_BORDER, COL_TEXT_SUB, 11, 5)
\tref_btn.pressed.connect(func(): _rebuild_tab_body())
\tdhead.add_child(ref_btn)

\tvar screen_count := maxi(1, DisplayServer.get_screen_count())
\tvar primary_idx := DisplayServer.get_primary_screen()
\tvar active_idx := _get_active_screen_index()

\tvar mgrid := GridContainer.new()
\tmgrid.columns = mini(3, screen_count)
\tmgrid.add_theme_constant_override("h_separation", 10)
\tmgrid.add_theme_constant_override("v_separation", 10)
\tdv.add_child(mgrid)

\tfor i in range(screen_count):
\t\tvar full_sz := DisplayServer.screen_get_size(i)
\t\tvar usable := DisplayServer.screen_get_usable_rect(i)
\t\tvar usable_w := usable.size.x if usable.size.x > 0 else full_sz.x
\t\tvar is_active := (i == active_idx)
\t\tvar is_primary := (i == primary_idx)

\t\tvar mcard := _make_card(COL_CARD_ACTIVE if is_active else COL_CARD, COL_GOLD if is_active else COL_BORDER, 12)
\t\tmcard.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tmgrid.add_child(mcard)

\t\tvar mv := VBoxContainer.new(); mv.add_theme_constant_override("separation", 6); mcard.add_child(mv)
\t\tvar mtop := HBoxContainer.new(); mv.add_child(mtop)
\t\tvar mtitle := _make_label("Display %d%s" % [i + 1, " (Primary)" if is_primary else ""], 13, COL_GOLD_HI if is_active else COL_TEXT, true)
\t\tmtitle.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tmtop.add_child(mtitle)
\t\tif is_active:
\t\t\tmtop.add_child(_make_label("Active", 11, COL_EMERALD_TXT, true))

\t\tmv.add_child(_make_label("Resolution: %d x %d" % [full_sz.x, full_sz.y], 11, COL_TEXT_SUB))
\t\tmv.add_child(_make_label("Game Strip Width: %d px" % usable_w, 11, COL_SKY_TXT))

\t\tvar sel_btn := Button.new()
\t\tsel_btn.text = "Currently Active" if is_active else "Move Game to Display %d" % (i + 1)
\t\tsel_btn.disabled = is_active
\t\t_style_button(sel_btn, COL_GOLD if not is_active else COL_PANEL, COL_GOLD if not is_active else COL_EMERALD, COL_BG if not is_active else COL_EMERALD_TXT, 11, 5)
\t\tvar chosen_idx := i
\t\tsel_btn.pressed.connect(func():
\t\t\tGameEngine.set_target_screen(chosen_idx)
\t\t\treposition_on_active_screen(chosen_idx)
\t\t\t_rebuild_tab_body()
\t\t)
\t\tmv.add_child(sel_btn)

\tdv.add_child(_make_label("Current Active Stage Width: %d px  ·  Detected Monitors: %d" % [int(round(GameEngine.stage_width)), screen_count], 11, COL_TEXT_MUTED))

\t# 2. OVERLAY & GAMEPLAY PREFERENCES
\tvar pref_card := _make_card(COL_PANEL, COL_BORDER, 14)
\troot_v.add_child(pref_card)
\tvar pv := VBoxContainer.new(); pv.add_theme_constant_override("separation", 10); pref_card.add_child(pv)
\tpv.add_child(_make_label("Overlay Visibility & Gameplay Options", 14, COL_TEXT, true))

\t# Overlay Visibility Mode (Full Visibility prevents Windows SetWindowRgn foliage/enemy clipping!)
\t_add_setting_row(
\t\tpv,
\t\t"Overlay Rendering Mode",
\t\t"Full Visibility keeps 100% of trees, bushes, enemies, chests, and mana waves visible across the entire screen without Windows polygon clipping.",
\t\t"Skyline Click-Through" if GameEngine.clickthrough_sky else "Full Visibility (Recommended)",
\t\tnot GameEngine.clickthrough_sky,
\t\tfunc():
\t\t\tGameEngine.set_clickthrough_sky(not GameEngine.clickthrough_sky)
\t\t\t_rebuild_tab_body()
\t)

\t_add_setting_row(
\t\tpv,
\t\t"Always On Top",
\t\t"Keep the 100px taskbar overlay visible above open desktop applications.",
\t\t"On" if GameEngine.always_on_top else "Off",
\t\tGameEngine.always_on_top,
\t\tfunc():
\t\t\tGameEngine.set_always_on_top(not GameEngine.always_on_top)
\t\t\t_rebuild_tab_body()
\t)

\t_add_setting_row(
\t\tpv,
\t\t"Auto-Fuse Duplicate Gear",
\t\t"Automatically sacrifice duplicate Armor & Sword drops to increase Forge Level (+0..+50).",
\t\t"On" if GameEngine.auto_fuse_duplicates else "Off",
\t\tGameEngine.auto_fuse_duplicates,
\t\tfunc():
\t\t\tGameEngine.auto_fuse_duplicates = not GameEngine.auto_fuse_duplicates
\t\t\tSaveSystem.save_game()
\t\t\t_rebuild_tab_body()
\t)

\t_add_setting_row(
\t\tpv,
\t\t"Power-Scaled Ascension Start",
\t\t"Deploy near your true combat frontier after Ascending instead of restarting at Stage 1.",
\t\t"Enabled" if GameEngine.safe_start_enabled else "Stage 1 Reset",
\t\tGameEngine.safe_start_enabled,
\t\tfunc():
\t\t\tGameEngine.safe_start_enabled = not GameEngine.safe_start_enabled
\t\t\tSaveSystem.save_game()
\t\t\t_rebuild_tab_body()
\t)

\t# 3. SAVE BACKUP & APPLICATION CONTROLS
\tvar save_card := _make_card(COL_PANEL, COL_BORDER, 14)
\troot_v.add_child(save_card)
\tvar sv := VBoxContainer.new(); sv.add_theme_constant_override("separation", 10); save_card.add_child(sv)
\tsv.add_child(_make_label("Save Management & Backup (v6)", 14, COL_TEXT, true))

\tvar save_edit := TextEdit.new()
\tsave_edit.custom_minimum_size = Vector2(0, 64)
\tsave_edit.placeholder_text = "Click Export Base64 or paste a backup save string here..."
\tsave_edit.text = _save_text_cache
\tsave_edit.text_changed.connect(func(): _save_text_cache = save_edit.text)
\tsave_edit.add_theme_stylebox_override("normal", _make_stylebox(Color("#0B0F16"), COL_BORDER, 5, 8))
\tsave_edit.add_theme_color_override("font_color", COL_TEXT_SUB)
\tsv.add_child(save_edit)

\tvar sbtn_row := HBoxContainer.new()
\tsbtn_row.add_theme_constant_override("separation", 8)
\tsv.add_child(sbtn_row)

\tvar save_now := Button.new(); save_now.text = "Save Now"
\t_style_button(save_now, COL_CARD_ACTIVE, COL_EMERALD, COL_EMERALD_TXT, 11, 5)
\tsave_now.pressed.connect(func():
\t\tSaveSystem.save_game()
\t\t_save_feedback = "Progress saved to local disk."
\t\t_rebuild_tab_body()
\t)
\tsbtn_row.add_child(save_now)

\tvar exp_b := Button.new(); exp_b.text = "Export Base64"
\t_style_button(exp_b, COL_GOLD, COL_GOLD, COL_BG, 11, 5)
\texp_b.pressed.connect(func():
\t\tvar enc := GameEngine.export_base64_save()
\t\t_save_text_cache = enc
\t\tDisplayServer.clipboard_set(enc)
\t\t_save_feedback = "Exported Base64 save string and copied to clipboard."
\t\t_rebuild_tab_body()
\t)
\tsbtn_row.add_child(exp_b)

\tvar imp_b := Button.new(); imp_b.text = "Import Save"
\t_style_button(imp_b, COL_CARD_ACTIVE, COL_BORDER, COL_TEXT, 11, 5)
\timp_b.pressed.connect(func():
\t\tvar res := GameEngine.import_base64_save(_save_text_cache)
\t\t_save_feedback = str(res["message"])
\t\t_rebuild_tab_body()
\t)
\tsbtn_row.add_child(imp_b)

\tvar spc := Control.new(); spc.size_flags_horizontal = Control.SIZE_EXPAND_FILL; sbtn_row.add_child(spc)

\tif not _confirm_reset:
\t\tvar rst_b := Button.new(); rst_b.text = "Reset Progress"
\t\t_style_button(rst_b, COL_CARD, Color(COL_ROSE.r, COL_ROSE.g, COL_ROSE.b, 0.5), COL_ROSE_TXT, 11, 5)
\t\trst_b.pressed.connect(func(): _confirm_reset = true; _rebuild_tab_body())
\t\tsbtn_row.add_child(rst_b)
\telse:
\t\tvar r_yes := Button.new(); r_yes.text = "Confirm Reset"
\t\t_style_button(r_yes, COL_ROSE, COL_ROSE, COL_TEXT, 11, 5)
\t\tr_yes.pressed.connect(func():
\t\t\tGameEngine.hard_reset()
\t\t\t_confirm_reset = false
\t\t\t_save_feedback = "Save reset to Stage 1."
\t\t\t_rebuild_tab_body()
\t\t)
\t\tsbtn_row.add_child(r_yes)
\t\tvar r_no := Button.new(); r_no.text = "Cancel"
\t\t_style_button(r_no, COL_CARD, COL_BORDER, COL_TEXT_MUTED, 11, 5)
\t\tr_no.pressed.connect(func(): _confirm_reset = false; _rebuild_tab_body())
\t\tsbtn_row.add_child(r_no)

\tvar quit_b := Button.new(); quit_b.text = "Quit Game"
\t_style_button(quit_b, Color(0.28, 0.08, 0.12, 0.95), COL_ROSE, COL_ROSE_TXT, 11, 5)
\tquit_b.pressed.connect(func():
\t\tSaveSystem.save_game()
\t\tget_tree().quit()
\t)
\tsbtn_row.add_child(quit_b)

\tif _save_feedback != "":
\t\tsv.add_child(_make_label(_save_feedback, 11, COL_EMERALD_TXT))

# ==============================================================================
# UI STYLING HELPERS
# ==============================================================================
func _add_setting_row(parent: VBoxContainer, title_txt: String, desc_txt: String, btn_txt: String, active: bool, cb: Callable) -> void:
\tvar card := _make_card(COL_CARD, COL_BORDER, 10)
\tparent.add_child(card)
\tvar row := HBoxContainer.new(); row.add_theme_constant_override("separation", 12); card.add_child(row)
\tvar col := VBoxContainer.new(); col.size_flags_horizontal = Control.SIZE_EXPAND_FILL; col.add_theme_constant_override("separation", 2); row.add_child(col)
\tcol.add_child(_make_label(title_txt, 12, COL_TEXT, true))
\tvar dl := _make_label(desc_txt, 10, COL_TEXT_MUTED)
\tdl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tcol.add_child(dl)
\tvar b := Button.new(); b.text = btn_txt
\t_style_button(b, Color(0.06, 0.24, 0.17, 0.9) if active else COL_PANEL, COL_EMERALD if active else COL_BORDER, COL_EMERALD_TXT if active else COL_TEXT_SUB, 11, 5)
\tb.pressed.connect(cb)
\trow.add_child(b)

func _make_gauge_block(parent: VBoxContainer, label_txt: String, label_col: Color, fill_col: Color) -> Array:
\tvar wrap := VBoxContainer.new()
\twrap.add_theme_constant_override("separation", 3)
\tparent.add_child(wrap)

\tvar row := HBoxContainer.new()
\twrap.add_child(row)
\tvar lbl := _make_label(label_txt, 11, label_col, true)
\tlbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\trow.add_child(lbl)
\tvar val := _make_label("", 11, COL_TEXT_SUB)
\trow.add_child(val)

\tvar bar := _make_thin_bar(fill_col, 0.0)
\tbar.custom_minimum_size = Vector2(0, 9)
\twrap.add_child(bar)
\treturn [val, bar, lbl]

func _make_thin_bar(fill_col: Color, initial_val: float) -> ProgressBar:
\tvar bar := ProgressBar.new()
\tbar.min_value = 0.0
\tbar.max_value = 100.0
\tbar.value = initial_val
\tbar.show_percentage = false
\tbar.custom_minimum_size = Vector2(0, 6)
\tbar.add_theme_stylebox_override("background", _make_stylebox(COL_TRACK, Color(1, 1, 1, 0.06), 3, 0))
\tbar.add_theme_stylebox_override("fill", _make_stylebox(fill_col, Color(0, 0, 0, 0), 3, 0))
\treturn bar

func _make_kv_cell(grid: GridContainer, k: String, v: String, vcol: Color) -> Label:
\tvar box := VBoxContainer.new()
\tbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tbox.add_theme_constant_override("separation", 2)
\tgrid.add_child(box)
\tbox.add_child(_make_label(k, 10, COL_TEXT_MUTED))
\tvar vl := _make_label(v, 12, vcol, true)
\tbox.add_child(vl)
\treturn vl

func _make_label(txt: String, fsize: int, col: Color, bold: bool = false) -> Label:
\tvar l := Label.new()
\tl.text = txt
\tl.add_theme_font_size_override("font_size", fsize + (1 if bold else 0))
\tl.add_theme_color_override("font_color", col)
\treturn l

func _make_card(bg: Color, border: Color, pad: int) -> PanelContainer:
\tvar pc := PanelContainer.new()
\tpc.add_theme_stylebox_override("panel", _make_stylebox(bg, border, 6, pad))
\treturn pc

func _make_stylebox(bg: Color, border: Color, radius: int, pad: int) -> StyleBoxFlat:
\tvar sb := StyleBoxFlat.new()
\tsb.bg_color = bg
\tsb.border_color = border
\tif border.a > 0.0:
\t\tsb.set_border_width_all(1)
\tsb.set_corner_radius_all(radius)
\tsb.set_content_margin_all(pad)
\treturn sb

func _style_button(btn: Button, bg: Color, border: Color, txt_col: Color, fsize: int, radius: int) -> void:
\tbtn.add_theme_font_size_override("font_size", fsize)
\tbtn.add_theme_color_override("font_color", txt_col)
\tbtn.add_theme_color_override("font_hover_color", COL_TEXT if txt_col != COL_BG else COL_BG)
\tbtn.add_theme_color_override("font_pressed_color", txt_col)
\tbtn.add_theme_color_override("font_disabled_color", COL_TEXT_DIM)

\tvar n := _make_stylebox(bg, border, radius, 6)
\tn.content_margin_left = 10; n.content_margin_right = 10
\tvar h := _make_stylebox(bg.lightened(0.08), border.lightened(0.15), radius, 6)
\th.content_margin_left = 10; h.content_margin_right = 10
\tvar d := _make_stylebox(bg.darkened(0.25), Color(1, 1, 1, 0.05), radius, 6)
\td.content_margin_left = 10; d.content_margin_right = 10
\tbtn.add_theme_stylebox_override("normal", n)
\tbtn.add_theme_stylebox_override("hover", h)
\tbtn.add_theme_stylebox_override("pressed", h)
\tbtn.add_theme_stylebox_override("disabled", d)
`;
}
