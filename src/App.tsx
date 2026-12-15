/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FlaskConical,
  Minus,
  PanelBottomClose,
  PanelBottomOpen,
  Plus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ArmoryPanel } from './components/ArmoryPanel';
import { GodotExporterPanel } from './components/GodotExporterPanel';
import { SkillTreePanel } from './components/SkillTreePanel';
import { StageSummaryPanel } from './components/StageSummaryPanel';
import { TaskbarOverlayCanvas } from './components/TaskbarOverlayCanvas';
import { bnFormat } from './game/bigNumber';
import { getBiomeForStage, isGiganticBossStage } from './game/gameData';
import { LiveSimulationState, TaskbarKnightEngine } from './game/idleEngine';
import { soundFx } from './game/soundFx';
import { downloadGodotProjectZip } from './godot/godotProjectFiles';

type ActiveView = 'overlay' | 'skills' | 'armory' | 'godot';

export default function App() {
  const engineRef = useRef<TaskbarKnightEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new TaskbarKnightEngine(1440);
  }
  const simRef = useRef<LiveSimulationState>(engineRef.current.state);

  const [activeView, setActiveView] = useState<ActiveView>('overlay');
  const [speedMult, setSpeedMult] = useState<number>(1);
  const [sandboxSpeed, setSandboxSpeed] = useState<boolean>(false);
  const [showPassthroughMask, setShowPassthroughMask] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [muted, setMuted] = useState(soundFx.muted);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [, setUiTick] = useState(0);

  const unlockedMaxSpeed = engineRef.current.state.derived.unlockedMaxSpeed;
  const maxAllowedSpeed = sandboxSpeed ? 100 : unlockedMaxSpeed;
  const effectiveSpeed = Math.max(1, Math.min(maxAllowedSpeed, speedMult));

  const speedRef = useRef<number>(effectiveSpeed);
  speedRef.current = effectiveSpeed;

  useEffect(() => {
    if (speedMult > maxAllowedSpeed) {
      setSpeedMult(maxAllowedSpeed);
    }
  }, [maxAllowedSpeed, speedMult]);

  // Decoupled simulation loop + UI sync
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiAccum = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const engine = engineRef.current!;
      engine.tick(dt, speedRef.current);
      simRef.current = engine.state;

      uiAccum += dt;
      if (uiAccum >= 0.12) {
        uiAccum = 0;
        setUiTick((n) => (n + 1) % 100000);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Desktop hotkeys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === '1') setActiveView('overlay');
      else if (e.key === '2') setActiveView('skills');
      else if (e.key === '3') setActiveView('armory');
      else if (e.key === '4') setActiveView('godot');
      else if (e.key.toLowerCase() === 'm') {
        soundFx.muted = !soundFx.muted;
        setMuted(soundFx.muted);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleWidthChange = useCallback((w: number) => {
    engineRef.current?.setStageWidth(w);
  }, []);

  const forceUiSync = useCallback(() => {
    setUiTick((n) => (n + 1) % 100000);
  }, []);

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      await downloadGodotProjectZip();
    } finally {
      setDownloadingZip(false);
    }
  };

  const toggleMute = () => {
    soundFx.muted = !soundFx.muted;
    setMuted(soundFx.muted);
    if (!soundFx.muted) soundFx.playClick();
  };

  const stepSpeed = (delta: number) => {
    setSpeedMult((cur) => Math.max(1, Math.min(maxAllowedSpeed, cur + delta)));
  };

  const engine = engineRef.current!;
  const sim = engine.state;
  const biome = getBiomeForStage(sim.snapshot.stage);
  const isBossStage = isGiganticBossStage(sim.snapshot.stage);
  const overlayHeight: 100 | 200 = isBossStage ? 200 : 100;
  const activeGiganticBoss = sim.enemies.find((e) => e.isGiganticBoss && !e.dead) ?? null;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0E1218] text-[#F1F5F9] overflow-hidden">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="shrink-0 h-14 px-6 border-b border-white/[0.08] bg-[#0E1218] flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => setActiveView('overlay')}
          className="font-[var(--font-display)] text-lg font-bold tracking-wide text-[#F1F5F9] whitespace-nowrap shrink-0 hover:text-[#F0B849] transition-colors"
        >
          Taskbar Knight
        </button>

        <nav className="flex items-center gap-6 text-sm font-medium">
          {(
            [
              { id: 'overlay', label: 'Overlay' },
              {
                id: 'skills',
                label:
                  sim.snapshot.skillPoints > 0
                    ? `Skill Tree (${sim.snapshot.skillPoints})`
                    : 'Skill Tree',
              },
              { id: 'armory', label: 'Armory & Forge' },
              { id: 'godot', label: 'Godot Export' },
            ] as { id: ActiveView; label: string }[]
          ).map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'border-[#D99B26] text-[#F1F5F9]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloadingZip}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#D99B26] text-[#0E1218] hover:bg-[#F0B849] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloadingZip ? 'Packaging...' : 'Download ZIP'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="flex-1 min-h-0 flex flex-col px-6 pt-3 pb-2.5 max-w-[1440px] w-full mx-auto">
        {/* Utility Toolbar & Unboxed Tabular Status */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 pb-2.5 mb-2.5 border-b border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[#94A3B8] tabular-nums">
            <span className="font-semibold" style={{ color: biome.hudAccent }}>
              Stage {sim.snapshot.stage}
            </span>
            <span className="text-white/20">·</span>
            <span className="text-[#E2E8F0]">{biome.name}</span>
            <span className="text-white/20">·</span>
            <span>Lv {sim.snapshot.level}</span>
            <span className="text-white/20">·</span>
            <span>DPS {bnFormat(sim.derived.dpsEstimate, 1)}</span>
            <span className="text-white/20">·</span>
            <span className="text-sky-300">
              MP {Math.floor(sim.heroMana)}/{sim.derived.maxMana}
            </span>
            {activeGiganticBoss?.giganticBossDef && (
              <>
                <span className="text-white/20">·</span>
                <span className="font-semibold" style={{ color: activeGiganticBoss.giganticBossDef.accentColor }}>
                  Boss: {activeGiganticBoss.giganticBossDef.name}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Prestige-Unlocked 1x -> 100x Speed Stepper with Min & Max buttons */}
            <div className="flex items-center gap-1 p-0.5 bg-[#171D26] border border-white/[0.08] rounded-md">
              <span className="text-[11px] text-[#94A3B8] pl-2 pr-1 whitespace-nowrap">
                Speed
              </span>
              <button
                type="button"
                onClick={() => setSpeedMult(1)}
                disabled={effectiveSpeed <= 1}
                className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-[#1E2633] text-[#CBD5E1] hover:text-[#F0B849] disabled:opacity-30 disabled:cursor-not-allowed"
                title="Set speed to minimum (1x)"
              >
                Min
              </button>
              <button
                type="button"
                onClick={() => stepSpeed(-1)}
                disabled={effectiveSpeed <= 1}
                className="p-1 text-[#94A3B8] hover:text-white disabled:opacity-30"
                title="Decrease speed by 1x"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-mono text-xs font-semibold text-[#F0B849] min-w-[46px] text-center tabular-nums">
                {effectiveSpeed}x/{maxAllowedSpeed}x
              </span>
              <button
                type="button"
                onClick={() => stepSpeed(1)}
                disabled={effectiveSpeed >= maxAllowedSpeed}
                className="p-1 text-[#94A3B8] hover:text-white disabled:opacity-30"
                title="Increase speed by 1x (Unlock more via Chrono Accelerator Prestige)"
              >
                <Plus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setSpeedMult(maxAllowedSpeed)}
                disabled={effectiveSpeed >= maxAllowedSpeed}
                className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-[#1E2633] text-[#CBD5E1] hover:text-[#F0B849] disabled:opacity-30 disabled:cursor-not-allowed"
                title="Set speed to maximum unlocked"
              >
                Max
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSandboxSpeed((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                sandboxSpeed
                  ? 'border-[#D99B26]/70 bg-[#D99B26]/15 text-[#F0B849]'
                  : 'border-white/[0.09] bg-[#171D26] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
              title="Toggle Sandbox bypass to test speeds up to 100x before unlocking Chrono Accelerator"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Sandbox 100x</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPassthroughMask((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                showPassthroughMask
                  ? 'border-sky-400/60 bg-sky-500/15 text-sky-300'
                  : 'border-white/[0.09] bg-[#171D26] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {showPassthroughMask ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              <span>Passthrough</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border border-white/[0.09] bg-[#171D26] text-[#94A3B8] hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#F0B849]" />
              )}
              <span>{muted ? 'Muted' : 'SFX'}</span>
            </button>

            {activeView === 'overlay' && (
              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border border-white/[0.09] bg-[#171D26] text-[#94A3B8] hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
              >
                {drawerOpen ? (
                  <PanelBottomClose className="w-3.5 h-3.5" />
                ) : (
                  <PanelBottomOpen className="w-3.5 h-3.5" />
                )}
                <span>{drawerOpen ? 'Hide' : 'Show'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Offline Progression Banner */}
        {sim.pendingOfflineReport && (
          <div className="shrink-0 mb-2.5 px-4 py-2 bg-[#171D26] border border-[#D99B26]/50 rounded-md flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono text-[#CBD5E1] tabular-nums">
              <span className="font-semibold text-[#F0B849]">Offline Progress Claimed</span>
              <span className="mx-2 text-white/20">·</span>
              <span>Away {Math.floor(sim.pendingOfflineReport.elapsedSeconds / 60)}m</span>
              <span className="mx-2 text-white/20">·</span>
              <span>+{bnFormat(sim.pendingOfflineReport.xpGained, 1)} XP</span>
              <span className="mx-2 text-white/20">·</span>
              <span>{sim.pendingOfflineReport.stagesCleared} Stages</span>
            </div>
            <button
              type="button"
              onClick={() => {
                engine.dismissOfflineReport();
                forceUiSync();
              }}
              className="px-3 py-1 text-xs font-semibold rounded bg-[#D99B26] text-[#0E1218] hover:bg-[#F0B849] whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active View Panel */}
        <div className="flex-1 min-h-0">
          {activeView === 'overlay' &&
            (drawerOpen ? (
              <StageSummaryPanel
                sim={sim}
                canAscend={engine.canAscend()}
                predictedStartStage={engine.getPredictedAscensionStartStage()}
                onAllocateStat={(stat, amount) => {
                  engine.allocateStat(stat, amount);
                  forceUiSync();
                }}
                onToggleLockStage={() => {
                  engine.toggleLockStage();
                  forceUiSync();
                }}
                onSelectStage={(stg) => {
                  engine.selectStage(stg);
                  forceUiSync();
                }}
                onJumpPreviewStage={(stg) => {
                  engine.jumpPreviewStage(stg);
                  forceUiSync();
                }}
                onAscend={() => {
                  engine.ascend();
                  forceUiSync();
                }}
                onBuyRelic={(id, count) => {
                  engine.buyRelic(id, count);
                  forceUiSync();
                }}
                onToggleAutoAllocate={() => {
                  engine.toggleAutoAllocate();
                  forceUiSync();
                }}
                onToggleSafeStart={() => {
                  engine.toggleSafeStart();
                  forceUiSync();
                }}
                onExportSave={() => engine.exportBase64Save()}
                onImportSave={(s) => {
                  const res = engine.importBase64Save(s);
                  forceUiSync();
                  return res;
                }}
                onHardReset={() => {
                  engine.hardResetSave();
                  forceUiSync();
                }}
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center px-6">
                <p className="font-[var(--font-display)] text-lg text-[#F1F5F9]">
                  Unobstructed 100px Desktop Overlay Mode
                </p>
                <p className="text-xs text-[#94A3B8] mt-1.5 max-w-md">
                  Your knight is marching across {biome.name} on the click-through desktop bar above the Windows taskbar. Left-click the running Taskbar Knight icon on the taskbar below to open the Command Hub.
                </p>
              </div>
            ))}

          {activeView === 'skills' && (
            <SkillTreePanel
              sim={sim}
              canUnlock={(id) => engine.canUnlockSkill(id)}
              getLockStatus={(id) => engine.getSkillLockStatus(id)}
              onUnlock={(id) => {
                engine.unlockSkill(id);
                forceUiSync();
              }}
              onBuySkillPoints={(count) => {
                engine.buySkillPoints(count);
                forceUiSync();
              }}
              onUpgradeApexShards={(count) => {
                engine.upgradeApexSkillWithShards(count);
                forceUiSync();
              }}
              onUpgradeApexSp={(count) => {
                engine.upgradeApexSkillWithSp(count);
                forceUiSync();
              }}
              onRespec={() => {
                engine.respecAllSkills();
                forceUiSync();
              }}
            />
          )}

          {activeView === 'armory' && (
            <ArmoryPanel
              sim={sim}
              onEquipArmor={(t) => {
                engine.equipArmor(t);
                forceUiSync();
              }}
              onEquipSword={(t) => {
                engine.equipSword(t);
                forceUiSync();
              }}
              onSacrificeDuplicate={(kind, tier, all) => {
                engine.sacrificeDuplicate(kind, tier, all);
                forceUiSync();
              }}
              onToggleAutoFuse={() => {
                engine.toggleAutoFuse();
                forceUiSync();
              }}
            />
          )}

          {activeView === 'godot' && <GodotExporterPanel />}
        </div>
      </main>

      {/* Bottom Docked Desktop Preview & Live Transparent Overlay Strip (100px standard · 200px on 10th-stage Gigantic Bosses) */}
      <section
        aria-label={
          overlayHeight === 200
            ? 'Live 200-pixel Windows taskbar boss overlay'
            : 'Live 100-pixel Windows taskbar overlay'
        }
        className={`shrink-0 relative w-full border-t border-white/[0.1] bg-gradient-to-b from-[#0F172A] via-[#1B2A4A] to-[#273B63] overflow-hidden ${
          overlayHeight === 200 ? 'h-[252px]' : 'h-[186px]'
        }`}
      >
        {/* Generic stylized desktop wallpaper backdrop (no external screenshots) */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_22%_35%,rgba(56,189,248,0.22),transparent_55%),radial-gradient(ellipse_at_78%_30%,rgba(99,102,241,0.24),transparent_58%),radial-gradient(ellipse_at_50%_100%,rgba(14,165,233,0.16),transparent_60%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#0E1218]/65 to-transparent" />

        {/* Transparent Overlay Anchored Flush Above the 38px Taskbar (100px normal / 200px Gigantic Boss) */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-[38px] ${
            overlayHeight === 200 ? 'h-[200px]' : 'h-[100px]'
          }`}
        >
          <TaskbarOverlayCanvas
            simRef={simRef}
            overlayHeight={overlayHeight}
            showPassthroughMask={showPassthroughMask}
            onWidthChange={handleWidthChange}
          />
        </div>

        {/* Generic 38px Windows-style Taskbar Strip with Interactive Running Taskbar Knight Icon */}
        <div className="select-none absolute inset-x-0 bottom-0 h-[38px] bg-[#141923]/92 backdrop-blur-md border-t border-white/[0.12] px-4 flex items-center justify-between text-[11px] text-[#CBD5E1]">
          <div className="pointer-events-none w-24 hidden sm:flex items-center gap-2 text-[#94A3B8]">
            <span className="w-2 h-2 rounded-full bg-sky-400/80" />
            <span className="font-mono text-[10px] tracking-wide uppercase">Desktop</span>
          </div>

          {/* Centered taskbar dock icons */}
          <div className="mx-auto flex items-center gap-2">
            {/* Generic Start quad icon */}
            <div className="pointer-events-none w-6 h-6 rounded flex items-center justify-center bg-white/[0.06] border border-white/[0.08]">
              <div className="grid grid-cols-2 gap-[1.5px]">
                <span className="w-1.5 h-1.5 bg-sky-400 rounded-[1px]" />
                <span className="w-1.5 h-1.5 bg-sky-300 rounded-[1px]" />
                <span className="w-1.5 h-1.5 bg-sky-500 rounded-[1px]" />
                <span className="w-1.5 h-1.5 bg-sky-400 rounded-[1px]" />
              </div>
            </div>
            {/* Generic Search bar placeholder */}
            <div className="pointer-events-none hidden sm:flex items-center w-28 h-6 px-2.5 rounded-full bg-white/[0.07] border border-white/[0.08] text-[10px] text-[#94A3B8]">
              Search
            </div>
            {/* Generic pinned app tiles */}
            <div className="pointer-events-none w-6 h-6 rounded bg-sky-400/20 border border-sky-300/30" />
            <div className="pointer-events-none w-6 h-6 rounded bg-emerald-400/20 border border-emerald-300/30" />
            {/* Interactive Running Taskbar Knight Icon (Left-Click opens/toggles Command Hub) */}
            <button
              type="button"
              onClick={() => {
                if (activeView === 'overlay') {
                  setDrawerOpen((v) => !v);
                } else {
                  setActiveView('overlay');
                  setDrawerOpen(true);
                }
              }}
              title="Taskbar Knight (Running) — Left-click to open or toggle Command Hub"
              aria-label="Open or toggle Taskbar Knight Command Hub"
              className={`relative h-7 px-2 rounded flex items-center gap-1.5 border transition-colors cursor-pointer ${
                drawerOpen || activeView !== 'overlay'
                  ? 'bg-[#D99B26]/25 border-[#F0B849]/75 text-[#FEF08A]'
                  : 'bg-white/[0.08] border-[#D99B26]/45 text-[#F0B849] hover:bg-[#D99B26]/20'
              }`}
            >
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-[2px] bg-[#0E131B] border border-[#D99B26]/70">
                <svg viewBox="0 0 12 12" className="w-3 h-3" aria-hidden="true">
                  <rect x="4" y="1" width="4" height="2" fill="#EF4444" />
                  <rect x="3" y="3" width="6" height="5" fill="#F0B849" />
                  <rect x="5" y="5" width="4" height="1.5" fill="#1E293B" />
                  <rect x="3" y="8" width="6" height="3" fill="#CD7F32" />
                </svg>
              </span>
              <span className="font-mono text-[10px] font-semibold tracking-tight whitespace-nowrap">
                Taskbar Knight
              </span>
              <span
                className={`absolute -bottom-[3px] left-1/2 -translate-x-1/2 h-[2px] rounded-full transition-all ${
                  drawerOpen || activeView !== 'overlay'
                    ? 'w-5 bg-[#F0B849]'
                    : 'w-2.5 bg-sky-400'
                }`}
              />
            </button>
            <div className="pointer-events-none w-6 h-6 rounded bg-violet-400/20 border border-violet-300/30" />
          </div>

          {/* Generic system tray */}
          <div className="pointer-events-none w-24 hidden sm:flex items-center justify-end gap-2.5 text-[10px] font-mono text-[#94A3B8]">
            <span>ENG</span>
            <span className="text-[#E2E8F0]">12:00</span>
          </div>
        </div>
      </section>
    </div>
  );
}
