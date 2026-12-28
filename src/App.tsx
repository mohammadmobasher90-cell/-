import React, { useEffect, useRef, useState } from 'react';
import crestEmblemUrl from './assets/images/empire_crest_emblem_1798449427451.jpg';
import { Check, Compass, HelpCircle, Loader2, LocateFixed, Minus, Plus, RotateCw, X } from 'lucide-react';
import { AircraftInspector } from './components/AircraftInspector';
import { AccountSectionTab } from './components/AccountProfilePanel';
import { BottomDock } from './components/BottomDock';
import { BuildingUpgradeCard, PlacedBuildingCard } from './components/BuildingUpgradeCard';
import { CredentialWelcomeScreen } from './components/CredentialWelcomeScreen';
import { CrisisBanner } from './components/CrisisBanner';
import { DockPanels } from './components/DockPanels';
import { FlightStrip } from './components/FlightStrip';
import { ClearanceNotificationToast } from './components/ClearanceNotificationToast';
import { FlightSummaryToast } from './components/FlightSummaryToast';
import { HudTopBar } from './components/HudTopBar';
import { LiveEventModal } from './components/LiveEventModal';
import { LocalLoginScreen } from './components/LocalLoginScreen';
import { MainMenu } from './components/MainMenu';
import { Minimap } from './components/Minimap';
import { TutorialGuide } from './components/TutorialGuide';
import { EngineSnapshot, GameEngine } from './game/GameEngine';
import { IsometricRenderer } from './game/IsometricRenderer';
import {
  AvatarKey,
  EconomyTransaction,
  GameMode,
  GameScreen,
  PLACEABLE_BUILDING_DEFS,
  PanelTab,
  PlacedBuildingKind,
  PlayerProfile,
  RUNWAY_CATEGORY_DEFS,
  RunwayCategory,
  RunwayOrientation,
  RunwaySurface,
  SaveData,
  SaveSyncStatus,
  formatPersianNumber,
} from './game/types';
import { AccountRepository } from './services/AccountRepository';
import { BackupPreviewInfo } from './services/BackupManager';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const rendererRef = useRef<IsometricRenderer | null>(null);
  const accountRepoRef = useRef<AccountRepository | null>(null);
  const loadedSaveRef = useRef<SaveData | null>(null);

  if (!engineRef.current) engineRef.current = new GameEngine();
  if (!rendererRef.current) rendererRef.current = new IsometricRenderer();
  if (!accountRepoRef.current) accountRepoRef.current = new AccountRepository();

  const [bootReady, setBootReady] = useState(false);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [usernameHint, setUsernameHint] = useState('');
  const [welcomePassword, setWelcomePassword] = useState<string | null>(null);
  const [welcomeRecoveryCode, setWelcomeRecoveryCode] = useState<string | null>(null);
  const [welcomeIsMigration, setWelcomeIsMigration] = useState(false);
  const [showCredentialWelcome, setShowCredentialWelcome] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SaveSyncStatus>('local_only');
  const [lastLocalSaveAtMs, setLastLocalSaveAtMs] = useState<number | null>(null);

  const [screen, setScreen] = useState<GameScreen>('MENU');
  const [snap, setSnap] = useState<EngineSnapshot>(() => engineRef.current!.getSnapshot());
  const [activeTab, setActiveTab] = useState<PanelTab>(null);
  const [accountSection, setAccountSection] = useState<AccountSectionTab>('profile');
  const [toastTx, setToastTx] = useState<EconomyTransaction | null>(null);
  const [menuPanelTab, setMenuPanelTab] = useState<PanelTab>(null);
  const [mobileRadarOpen, setMobileRadarOpen] = useState(false);
  const [dailyRewardReady, setDailyRewardReady] = useState(false);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });
  const touchStartYRef = useRef<number>(0);

  const triggerHaptic = (ms = 12) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore unsupported devices
    }
  };

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    mode: 'pan' | 'ghost';
    startX: number;
    startY: number;
    camX: number;
    camY: number;
    pinchDist: number;
    startZoom: number;
  }>({
    active: false,
    moved: false,
    mode: 'pan',
    startX: 0,
    startY: 0,
    camX: 0,
    camY: 0,
    pinchDist: 0,
    startZoom: 1,
  });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const cameraMirrorRef = useRef<{ x: number; y: number; zoom: number }>({
    x: rendererRef.current.camera.x,
    y: rendererRef.current.camera.y,
    zoom: rendererRef.current.camera.zoom,
  });

  useEffect(() => {
    const engine = engineRef.current!;
    const renderer = rendererRef.current!;
    const repo = accountRepoRef.current!;

    const unsubEngine = engine.subscribe(setSnap);

    // Save immediately to IndexedDB LocalDatabase on important actions & autosave
    engine.setOnSaveRequest((save, patch) => {
      const uid = engine.saveManager.getActiveUid();
      if (!uid) return;
      setSyncStatus('saving');
      void repo
        .saveAirportProgress(uid, save, patch)
        .then(({ savedAtMs, cloudSynced }) => {
          setLastLocalSaveAtMs(savedAtMs);
          setSyncStatus(cloudSynced ? 'saved' : 'local_only');
          setProfile((prev) =>
            prev
              ? {
                  ...prev,
                  airportName: engine.airportName,
                  airportLevel: engine.level,
                  airportValue: engine.computeAirportValue(),
                  credits: engine.economySystem.credits,
                  totalPassengers: engine.stats.passengersHandled,
                  totalFlights: engine.stats.departuresCompleted,
                  achievements: [...engine.achievements],
                  developmentProgress: engine.computeDevelopmentProgress(),
                  lastLocalSaveAtMs: savedAtMs,
                }
              : prev
          );
        })
        .catch(() => {
          setSyncStatus('local_only');
        });
    });

    engine.setOnCloudTransaction((txId, kind, amount, balanceAfter, label) => {
      const uid = engine.saveManager.getActiveUid();
      if (uid) {
        void repo.recordTransaction(uid, txId, kind, amount, balanceAfter, label);
      }
    });

    let toastTimer: number | null = null;
    engine.setOnFlightSettled((tx) => {
      setToastTx(tx);
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setToastTx(null), 4200);
    });

    // Automatic local account creation / restoration / logout login gate (ZERO foreign cloud)
    let cancelled = false;
    void (async () => {
      try {
        const result = await repo.bootstrapOnLaunch((uid) => engine.saveManager.load(uid));
        if (cancelled) return;

        if (result.requiresLogin || !result.profile) {
          setRequiresLogin(true);
          setUsernameHint(result.existingUsernameHint ?? '');
          setProfile(null);
          setShowCredentialWelcome(false);
          setSyncStatus('local_only');
          return;
        }

        engine.setActiveAccount(result.profile.uid);
        loadedSaveRef.current = result.airportSave;

        if (result.airportSave) {
          engine.saveManager.save({ ...result.airportSave, pendingSync: false }, result.profile.uid);
          engine.airportName = result.airportSave.airportName || result.profile.airportName;
          engine.saveRevision = result.airportSave.saveRevision ?? 1;
          engine.unlockedLand = [...(result.airportSave.unlockedLand ?? [])];
          engine.achievements = [...(result.airportSave.achievements ?? [])];
          engine.settings = { ...engine.settings, ...(result.airportSave.settings ?? {}) };
          engine.audioManager.updateSettings(engine.settings);
          setLastLocalSaveAtMs(result.airportSave.savedAt ?? result.profile.lastLocalSaveAtMs ?? null);
        } else {
          engine.airportName = result.profile.airportName;
          setLastLocalSaveAtMs(result.profile.lastLocalSaveAtMs ?? null);
        }

        setRequiresLogin(false);
        setProfile(result.profile);
        setWelcomePassword(result.initialPassword ?? null);
        setWelcomeRecoveryCode(result.initialRecoveryCode ?? null);
        setWelcomeIsMigration(!result.isNewAccount && Boolean(result.initialRecoveryCode || result.initialPassword));
        setShowCredentialWelcome(
          result.showCredentialWelcome && Boolean(result.initialPassword || result.initialRecoveryCode)
        );
        setSyncStatus('local_only');
        engine.emitNow();
      } finally {
        if (!cancelled) setBootReady(true);
      }
    })();

    let cachedCanvas: HTMLCanvasElement | null = null;
    let cachedCtx: CanvasRenderingContext2D | null = null;
    let lastWidth = window.visualViewport?.width ?? window.innerWidth;
    let lastHeight = window.visualViewport?.height ?? window.innerHeight;
    let hasCenteredOnce = false;
    let lastPortrait = lastHeight >= lastWidth;

    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const maxDpr =
        engine.settings.quality === 'high'
          ? 1.5
          : engine.settings.quality === 'balanced'
          ? 1.25
          : 1;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.round(window.visualViewport?.width ?? window.innerWidth);
      const h = Math.round(window.visualViewport?.height ?? window.innerHeight);
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const typing = activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select';
      const isPortrait = h >= w;
      lastWidth = w;
      lastHeight = h;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      cachedCanvas = canvas;
      cachedCtx = canvas.getContext('2d');
      if (!hasCenteredOnce || (!typing && isPortrait !== lastPortrait)) {
        renderer.centerOnAirport(w, h);
        cameraMirrorRef.current = { ...renderer.camera };
        hasCenteredOnce = true;
        lastPortrait = isPortrait;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);

    // Prevent mobile pull-to-refresh (Android Chrome & iOS Safari rubber-band bounce)
    const onDocTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };
    const onDocTouchMove = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('input[type="range"], input, textarea, select')) return;
      const scrollable = target.closest('.panel-scroll') as HTMLElement | null;
      if (!scrollable) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      // Inside scrollable panel: only allow vertical scroll when not pulling past edges
      const hasOverflow = scrollable.scrollHeight > scrollable.clientHeight + 1;
      if (!hasOverflow) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (e.touches.length === 1) {
        const dy = e.touches[0].clientY - touchStartYRef.current;
        const atTop = scrollable.scrollTop <= 0;
        const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1;
        if ((atTop && dy > 0) || (atBottom && dy < 0)) {
          if (e.cancelable) e.preventDefault();
        }
      }
    };
    document.addEventListener('touchstart', onDocTouchStart, { passive: true });
    document.addEventListener('touchmove', onDocTouchMove, { passive: false });

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      engine.update(dt);

      const canvas = canvasRef.current;
      if (canvas) {
        if (canvas !== cachedCanvas || !cachedCtx) {
          cachedCanvas = canvas;
          cachedCtx = canvas.getContext('2d');
        }
        if (cachedCtx) {
          const w = lastWidth || window.innerWidth;
          const h = lastHeight || window.innerHeight;
          const scaleX = canvas.width / w;
          const scaleY = canvas.height / h;
          cachedCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
          renderer.render(cachedCtx, w, h, engine, Math.min(dt, 0.05));
        }
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && !engine.menuDemoMode) {
        engine.saveGame(true);
      }
    };
    const handleBeforeUnload = () => {
      if (!engine.menuDemoMode) {
        engine.saveGame(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
      document.removeEventListener('touchstart', onDocTouchStart);
      document.removeEventListener('touchmove', onDocTouchMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (toastTimer) window.clearTimeout(toastTimer);
      unsubEngine();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'PLAYING' || requiresLogin || showCredentialWelcome) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'Space') {
        e.preventDefault();
        engine.setSpeed(engine.paused ? (engine.speedMultiplier > 0 ? engine.speedMultiplier : 1) : 0);
      } else if (e.key === '1') {
        engine.setSpeed(1);
      } else if (e.key === '2') {
        engine.setSpeed(2);
      } else if (e.key === '3') {
        engine.setSpeed(4);
      } else if (e.key === 'r' || e.key === 'R') {
        rendererRef.current!.centerOnAirport(window.innerWidth, window.innerHeight);
        cameraMirrorRef.current = { ...rendererRef.current!.camera };
      } else if (e.key === 'm' || e.key === 'M' || e.key === 'پ') {
        engine.updateSettings({
          sfxEnabled: !engine.settings.sfxEnabled,
          musicEnabled: !engine.settings.sfxEnabled,
        });
      } else if (e.key === 'Escape') {
        if (mobileRadarOpen) {
          setMobileRadarOpen(false);
        } else if (activeTab) {
          setActiveTab(null);
        } else if (engine.constructionTool.mode !== 'none') {
          engine.setConstructionTool({ mode: 'none' });
        } else if (engine.selectedAircraftId) {
          engine.selectAircraft(null);
        } else if (engine.selectedBuildingId) {
          engine.selectBuilding(null);
        } else if (engine.selectedPlacedId) {
          engine.selectPlacedBuilding(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, requiresLogin, showCredentialWelcome, activeTab, mobileRadarOpen]);

  useEffect(() => {
    if (screen === 'PLAYING' && bootReady && !requiresLogin && !showCredentialWelcome) {
      setDailyRewardReady(engineRef.current!.isDailyRewardReady());
    }
  }, [screen, bootReady, requiresLogin, showCredentialWelcome, profile?.uid]);

  const applyActiveProfileAndSave = (nextProfile: PlayerProfile, save: SaveData | null, enterGame: boolean) => {
    const engine = engineRef.current!;
    engine.setActiveAccount(nextProfile.uid);
    loadedSaveRef.current = save;

    if (save) {
      engine.saveManager.save({ ...save, pendingSync: false }, nextProfile.uid);
      engine.airportName = save.airportName || nextProfile.airportName;
      engine.saveRevision = save.saveRevision ?? 1;
      engine.unlockedLand = [...(save.unlockedLand ?? [])];
      engine.achievements = [...(save.achievements ?? [])];
      engine.settings = { ...engine.settings, ...(save.settings ?? {}) };
      engine.audioManager.updateSettings(engine.settings);
      setLastLocalSaveAtMs(save.savedAt ?? nextProfile.lastLocalSaveAtMs ?? null);
      if (enterGame) engine.continueGame(save);
    } else {
      engine.airportName = nextProfile.airportName;
      setLastLocalSaveAtMs(nextProfile.lastLocalSaveAtMs ?? null);
      if (enterGame) {
        engine.startNewGame('career', nextProfile.airportName);
        loadedSaveRef.current = engine.buildSaveData(false);
      }
    }

    setProfile(nextProfile);
    setRequiresLogin(false);
    setActiveTab(null);
    setMenuPanelTab(null);
    if (enterGame) {
      setScreen('PLAYING');
      rendererRef.current!.centerOnAirport(window.innerWidth, window.innerHeight);
    }
    engine.emitNow();
  };

  const handleAcknowledgeCredentials = async () => {
    const repo = accountRepoRef.current!;
    if (profile) {
      await repo.acknowledgeCredentialWelcome(profile.uid);
    }
    setWelcomePassword(null);
    setWelcomeRecoveryCode(null);
    setWelcomeIsMigration(false);
    setShowCredentialWelcome(false);
    // Straight into building the airport!
    const engine = engineRef.current!;
    if (loadedSaveRef.current) {
      engine.continueGame(loadedSaveRef.current);
    } else {
      engine.startNewGame('career', profile?.airportName || engine.airportName);
      loadedSaveRef.current = engine.buildSaveData(false);
    }
    setActiveTab(null);
    setMenuPanelTab(null);
    setScreen('PLAYING');
    rendererRef.current!.centerOnAirport(window.innerWidth, window.innerHeight);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'PLAYING' || activeTab || showCredentialWelcome || requiresLogin) return;
    const engine = engineRef.current!;
    engine.audioManager.unlock();
    const renderer = rendererRef.current!;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      dragRef.current.active = true;
      dragRef.current.moved = true;
      dragRef.current.pinchDist = dist;
      dragRef.current.startZoom = renderer.camera.zoom;
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    let dragMode: 'pan' | 'ghost' = 'pan';
    if (engine.constructionTool.mode === 'place_building' && engine.constructionTool.hoverWorld && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const def = PLACEABLE_BUILDING_DEFS.find(
        (d) => engine.constructionTool.mode === 'place_building' && d.kind === engine.constructionTool.kind
      );
      if (def) {
        const w = engine.constructionTool.rotation === 0 ? def.w : def.h;
        const h = engine.constructionTool.rotation === 0 ? def.h : def.w;
        const hw = engine.constructionTool.hoverWorld;
        const tapWorld = renderer.screenToIsoWorld(e.clientX, e.clientY, rect);
        if (
          tapWorld.x >= hw.x - 1.2 &&
          tapWorld.x <= hw.x + w + 1.2 &&
          tapWorld.y >= hw.y - 1.4 &&
          tapWorld.y <= hw.y + h + 1.2
        ) {
          dragMode = 'ghost';
        }
      }
    }

    dragRef.current = {
      active: true,
      moved: false,
      mode: dragMode,
      startX: e.clientX,
      startY: e.clientY,
      camX: renderer.camera.x,
      camY: renderer.camera.y,
      pinchDist: 0,
      startZoom: renderer.camera.zoom,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'PLAYING') return;
    const renderer = rendererRef.current!;
    const engine = engineRef.current!;

    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Pinch-to-zoom for mobile devices
    if (pointersRef.current.size >= 2 && dragRef.current.pinchDist > 0) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scale = dist / dragRef.current.pinchDist;
      renderer.camera.zoom = dragRef.current.startZoom * scale;
      renderer.clampCamera();
      cameraMirrorRef.current = { ...renderer.camera };
      return;
    }

    // Update live construction ghost preview when hovering (runway / taxiway)
    if (
      !dragRef.current.active &&
      (engine.constructionTool.mode === 'place_runway' ||
        engine.constructionTool.mode === 'place_taxiway') &&
      canvasRef.current
    ) {
      const rect = canvasRef.current.getBoundingClientRect();
      const world = renderer.screenToIsoWorld(e.clientX, e.clientY, rect);
      engine.updateConstructionHover(world);
      return;
    }

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) dragRef.current.moved = true;

    // Clash-style direct ghost dragging on the isometric build grid
    if (
      dragRef.current.mode === 'ghost' &&
      engine.constructionTool.mode === 'place_building' &&
      canvasRef.current
    ) {
      const rect = canvasRef.current.getBoundingClientRect();
      const world = renderer.screenToIsoWorld(e.clientX, e.clientY, rect);
      const def = PLACEABLE_BUILDING_DEFS.find(
        (d) => engine.constructionTool.mode === 'place_building' && d.kind === engine.constructionTool.kind
      );
      const offX = def ? (engine.constructionTool.rotation === 0 ? def.w : def.h) / 2 : 1;
      const offY = def ? (engine.constructionTool.rotation === 0 ? def.h : def.w) / 2 : 1;
      engine.updateConstructionHover({ x: world.x - offX, y: world.y - offY });
      return;
    }

    renderer.camera.x = dragRef.current.camX - dx / renderer.camera.zoom;
    renderer.camera.y = dragRef.current.camY - dy / renderer.camera.zoom;
    renderer.clampCamera();
    cameraMirrorRef.current = { ...renderer.camera };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore release error
      }
    }
    pointersRef.current.delete(e.pointerId);
    if (e.type === 'pointercancel') {
      if (pointersRef.current.size === 0) {
        dragRef.current.active = false;
        dragRef.current.pinchDist = 0;
      }
      return;
    }
    if (pointersRef.current.size === 1) {
      const rem = Array.from(pointersRef.current.values())[0];
      const renderer = rendererRef.current!;
      dragRef.current.startX = rem.x;
      dragRef.current.startY = rem.y;
      dragRef.current.camX = renderer.camera.x;
      dragRef.current.camY = renderer.camera.y;
      dragRef.current.pinchDist = 0;
      return;
    }
    if (!dragRef.current.active) return;
    const moved = dragRef.current.moved;
    dragRef.current.active = false;
    dragRef.current.pinchDist = 0;

    if (!moved && screen === 'PLAYING' && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const engine = engineRef.current!;
      const renderer = rendererRef.current!;

      // Phase 7: Construction tool tap handling
      if (engine.constructionTool.mode === 'place_runway') {
        const world = renderer.screenToIsoWorld(e.clientX, e.clientY, rect);
        engine.confirmPlaceRunway(world);
        return;
      }
      if (engine.constructionTool.mode === 'place_taxiway') {
        const world = renderer.screenToIsoWorld(e.clientX, e.clientY, rect);
        engine.handleTaxiwayToolClick(world);
        return;
      }

      // Clash-style free building tap: move ghost to tapped tile (confirm via big green checkmark)
      if (engine.constructionTool.mode === 'place_building') {
        const world = renderer.screenToIsoWorld(e.clientX, e.clientY, rect);
        const def = PLACEABLE_BUILDING_DEFS.find(
          (d) => engine.constructionTool.mode === 'place_building' && d.kind === engine.constructionTool.kind
        );
        const offX = def ? (engine.constructionTool.rotation === 0 ? def.w : def.h) / 2 : 1;
        const offY = def ? (engine.constructionTool.rotation === 0 ? def.h : def.w) / 2 : 1;
        engine.updateConstructionHover({ x: world.x - offX, y: world.y - offY });
        triggerHaptic(8);
        return;
      }

      const hitDrop = renderer.hitTestSkyDrop(e.clientX, e.clientY, rect, engine);
      if (hitDrop) {
        triggerHaptic(22);
        engine.collectSkyDrop(hitDrop);
        return;
      }

      const hitCollector = renderer.hitTestCollector(e.clientX, e.clientY, rect, engine);
      if (hitCollector) {
        triggerHaptic(14);
        engine.collectFromBuilding(hitCollector);
        return;
      }
      const hitPlacedCollector = renderer.hitTestPlacedCollector(e.clientX, e.clientY, rect, engine);
      if (hitPlacedCollector) {
        triggerHaptic(14);
        engine.collectFromPlacedBuilding(hitPlacedCollector);
        return;
      }
      const hitObstacle = renderer.hitTestObstacle(e.clientX, e.clientY, rect, engine);
      if (hitObstacle) {
        engine.clearObstacle(hitObstacle.id);
        return;
      }
      const hitAc = renderer.hitTestAircraft(e.clientX, e.clientY, rect, engine);
      if (hitAc) {
        engine.selectBuilding(null);
        engine.selectPlacedBuilding(null);
        engine.selectAircraft(hitAc.id);
        return;
      }
      const hitGate = renderer.hitTestGate(e.clientX, e.clientY, rect, engine);
      if (hitGate) {
        engine.selectBuilding(null);
        engine.selectPlacedBuilding(null);
        engine.selectGate(hitGate.id);
        return;
      }
      const hitPlaced = renderer.hitTestPlacedBuilding(e.clientX, e.clientY, rect, engine);
      if (hitPlaced) {
        triggerHaptic(10);
        engine.selectPlacedBuilding(hitPlaced);
        return;
      }
      const hitBuilding = renderer.hitTestBuilding(e.clientX, e.clientY, rect, engine);
      if (hitBuilding) {
        triggerHaptic(10);
        engine.selectBuilding(hitBuilding);
        return;
      }
      const hitPlot = renderer.hitTestPlot(e.clientX, e.clientY, rect, engine);
      if (hitPlot === 'build') {
        engine.markBuildOpened();
        engine.audioManager.playClick();
        setActiveTab('build');
        return;
      }
      // Smart double-tap zoom on empty map space (great on mobile!)
      const now = performance.now();
      const prevTap = lastTapRef.current;
      if (now - prevTap.time < 280 && Math.hypot(e.clientX - prevTap.x, e.clientY - prevTap.y) < 36) {
        lastTapRef.current = { time: 0, x: 0, y: 0 };
        if (renderer.camera.zoom < 1.05) {
          const w = renderer.screenToIsoWorld(e.clientX, e.clientY, rect);
          renderer.panToWorld(w.x, w.y, 1.25);
        } else {
          renderer.centerOnAirport(window.innerWidth, window.innerHeight);
        }
        cameraMirrorRef.current = { ...renderer.camera };
        triggerHaptic(8);
        return;
      }
      lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };

      engine.selectAircraft(null);
      engine.selectGate(null);
      engine.selectBuilding(null);
      engine.selectPlacedBuilding(null);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (screen !== 'PLAYING') return;
    const renderer = rendererRef.current!;
    const factor = e.deltaY > 0 ? 0.91 : 1.09;
    renderer.camera.zoom *= factor;
    renderer.clampCamera();
    cameraMirrorRef.current = { ...renderer.camera };
  };

  const handleZoom = (factor: number) => {
    const renderer = rendererRef.current!;
    renderer.camera.zoom *= factor;
    renderer.clampCamera();
    cameraMirrorRef.current = { ...renderer.camera };
  };

  const handleRecenter = () => {
    rendererRef.current!.centerOnAirport(window.innerWidth, window.innerHeight);
    cameraMirrorRef.current = { ...rendererRef.current!.camera };
  };



  const handleNewGame = (mode: GameMode, airportName: string) => {
    const engine = engineRef.current!;
    engine.startNewGame(mode, airportName);
    loadedSaveRef.current = engine.buildSaveData(false);
    setActiveTab(null);
    setMenuPanelTab(null);
    setScreen('PLAYING');
    rendererRef.current!.centerOnAirport(window.innerWidth, window.innerHeight);
  };

  const handleContinue = () => {
    const engine = engineRef.current!;
    engine.continueGame(loadedSaveRef.current);
    setActiveTab(null);
    setMenuPanelTab(null);
    setScreen('PLAYING');
    rendererRef.current!.centerOnAirport(window.innerWidth, window.innerHeight);
  };

  const handleReturnMenu = () => {
    const engine = engineRef.current!;
    if (!engine.menuDemoMode) {
      engine.saveGame(true);
      loadedSaveRef.current = engine.buildSaveData(false);
    }
    setActiveTab(null);
    setScreen('MENU');
    engine.seedLiveDemo();
    engine.emitNow();
  };

  const handleSaveProfile = async (displayName: string, avatarKey: AvatarKey, airportName: string) => {
    if (!profile) return;
    const engine = engineRef.current!;
    const repo = accountRepoRef.current!;
    const cleanDisplay = displayName.trim().slice(0, 30) || profile.displayName || profile.username;
    const cleanAirport = airportName.trim().slice(0, 36) || engine.airportName;

    engine.renameAirport(cleanAirport);
    const updated = await repo.updateProfileCustomization(
      profile.uid,
      cleanDisplay,
      avatarKey,
      cleanAirport
    );
    if (updated) {
      setProfile(updated);
      setLastLocalSaveAtMs(updated.lastLocalSaveAtMs ?? Date.now());
    }
    engine.pushAlert('پروفایل و نام فرودگاه روی دستگاه ذخیره شد.', 'success');
    engine.emitNow();
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => {
    if (!profile) return { ok: false, errorFa: 'حساب فعالی یافت نشد.' };
    const res = await accountRepoRef.current!.changePassword(
      profile.uid,
      currentPassword,
      newPassword,
      confirmPassword
    );
    if (res.ok && res.profile) {
      setProfile(res.profile);
      engineRef.current!.pushAlert('رمز عبور با موفقیت تغییر کرد.', 'success');
      engineRef.current!.emitNow();
    }
    return { ok: res.ok, errorFa: res.errorFa };
  };

  const handleRegenerateRecoveryCode = async (currentPassword: string) => {
    if (!profile) return { ok: false, errorFa: 'حساب فعالی یافت نشد.' };
    const res = await accountRepoRef.current!.regenerateRecoveryCode(profile.uid, currentPassword);
    if (res.ok && res.profile) {
      setProfile(res.profile);
      engineRef.current!.pushAlert('کد بازیابی جدید صادر شد و کد قبلی باطل گردید.', 'success');
      engineRef.current!.emitNow();
    }
    return { ok: res.ok, code: res.code, errorFa: res.errorFa };
  };

  const handleDownloadRecoveryCode = (code: string) => {
    if (!profile) return;
    accountRepoRef.current!.recovery.downloadRecoveryCodeFile(profile.username, profile.uid, code);
  };

  const handleExportBackup = async (
    secret: string,
    keySource: 'backup_password' | 'recovery_code'
  ): Promise<{ ok: boolean; errorFa?: string }> => {
    if (!profile) return { ok: false, errorFa: 'حساب فعالی یافت نشد.' };
    try {
      const repo = accountRepoRef.current!;
      const saveData = engineRef.current!.menuDemoMode
        ? (loadedSaveRef.current ?? (await repo.localDb.getAirport(profile.uid)) ?? engineRef.current!.buildSaveData(false))
        : engineRef.current!.buildSaveData(false);
      const { jsonString } = await repo.backup.createEncryptedBackup(
        profile,
        saveData,
        secret,
        keySource
      );
      repo.backup.downloadBackupFile(profile.username, jsonString);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        errorFa: err instanceof Error ? err.message : 'خطا در ساخت فایل پشتیبان رمزنگاری‌شده.',
      };
    }
  };

  const handleVerifyBackup = async (rawJson: string, secret: string): Promise<BackupPreviewInfo> => {
    return accountRepoRef.current!.backup.decryptAndVerifyBackup(rawJson, secret);
  };

  const handleConfirmRestoreBackup = async (
    preview: BackupPreviewInfo,
    newPasswordIfMissing?: string
  ) => {
    const restored = await accountRepoRef.current!.applyRestoredBackup(
      preview,
      newPasswordIfMissing
    );
    applyActiveProfileAndSave(restored.profile, restored.airportSave, true);
    engineRef.current!.pushAlert('فرودگاه از فایل پشتیبان رمزنگاری‌شده بازیابی شد.', 'success');
    engineRef.current!.emitNow();
  };

  const handleLocalLogin = async (username: string, password: string) => {
    const res = await accountRepoRef.current!.loginLocal(username, password);
    if (!res.ok || !res.profile) {
      return { ok: false, errorFa: res.errorFa };
    }
    applyActiveProfileAndSave(res.profile, res.airportSave ?? null, false);
    setScreen('MENU');
    return { ok: true };
  };

  const handleResetWithRecovery = async (
    username: string,
    recoveryCode: string,
    newPassword: string,
    confirmPassword: string
  ) => {
    const repo = accountRepoRef.current!;
    const res = await repo.resetPasswordByUsernameAndRecoveryCode(
      username,
      recoveryCode,
      newPassword,
      confirmPassword
    );
    if (!res.ok || !res.profile) {
      return { ok: false, errorFa: res.errorFa };
    }
    const save = await repo.localDb.getAirport(res.profile.uid);
    applyActiveProfileAndSave(res.profile, save, false);
    setScreen('MENU');
    return { ok: true };
  };

  const handleStartFreshLocalAccount = async () => {
    const created = await accountRepoRef.current!.localProvider.createAutomaticAccount();
    setProfile(created.profile);
    loadedSaveRef.current = created.airportSave;
    engineRef.current!.setActiveAccount(created.profile.uid);
    setRequiresLogin(false);
    setWelcomePassword(created.generatedPassword);
    setWelcomeRecoveryCode(created.generatedRecoveryCode);
    setWelcomeIsMigration(false);
    setShowCredentialWelcome(true);
  };

  const handleLogout = async () => {
    const engine = engineRef.current!;
    if (!engine.menuDemoMode) {
      engine.saveGame(true);
      loadedSaveRef.current = engine.buildSaveData(false);
    }
    const currentHint = profile?.username ?? '';
    await accountRepoRef.current!.logoutLocal();
    setUsernameHint(currentHint);
    setProfile(null);
    setActiveTab(null);
    setMenuPanelTab(null);
    setScreen('MENU');
    setRequiresLogin(true);
    engine.seedLiveDemo();
    engine.emitNow();
  };

  const handleDeleteLocalAccount = async () => {
    if (!profile) return;
    const repo = accountRepoRef.current!;
    const uid = profile.uid;
    engineRef.current!.saveManager.clear(uid);
    await repo.deleteLocalAccount(uid);
    loadedSaveRef.current = null;
    const result = await repo.bootstrapOnLaunch();
    if (result.requiresLogin || !result.profile) {
      setProfile(null);
      setUsernameHint(result.existingUsernameHint ?? '');
      setRequiresLogin(true);
      setActiveTab(null);
      setMenuPanelTab(null);
      setScreen('MENU');
      return;
    }
    engineRef.current!.setActiveAccount(result.profile.uid);
    setProfile(result.profile);
    setWelcomePassword(result.initialPassword ?? null);
    setWelcomeRecoveryCode(result.initialRecoveryCode ?? null);
    setWelcomeIsMigration(false);
    setShowCredentialWelcome(result.showCredentialWelcome);
    setActiveTab(null);
    setMenuPanelTab(null);
    setScreen('MENU');
  };

  const cloudStatus = accountRepoRef.current!.getCloudStatus();
  const selectedAircraft =
    snap.aircraft.find((a) => a.id === snap.selectedAircraftId) ?? null;
  const selectedPlacedBuilding =
    snap.placedBuildings.find((b) => b.id === snap.selectedPlacedId) ?? null;
  const isNewcomerQuiet =
    snap.stats.departuresCompleted < 1 && !snap.tutorialCompleted && snap.level < 2;
  const hasPendingIncoming = snap.aircraft.some((a) => a.state === 'incoming');
  const showFlightSpotlight =
    !snap.tutorialCompleted &&
    snap.tutorialStep === 0 &&
    hasPendingIncoming &&
    !activeTab &&
    !selectedAircraft &&
    !selectedPlacedBuilding &&
    !snap.selectedBuildingId &&
    snap.constructionTool.mode === 'none';

  const openAccountWithSection = (section: AccountSectionTab = 'profile', inMenu = false) => {
    setAccountSection(section);
    if (inMenu) {
      setMenuPanelTab('account');
    } else {
      setActiveTab('account');
    }
  };

  const sharedPanelHandlers = {
    profile,
    syncStatus,
    lastLocalSaveAtMs,
    cloudStatusMessageFa: cloudStatus.statusMessageFa,
    cloudProviderNameFa: cloudStatus.displayNameFa,
    isCloudEnabled: cloudStatus.isEnabled,
    initialAccountSection: accountSection,
    onPurchaseUpgrade: (def: Parameters<GameEngine['purchaseUpgrade']>[0]) =>
      engineRef.current!.purchaseUpgrade(def),
    onPurchaseLand: (def: Parameters<GameEngine['purchaseLand']>[0]) =>
      engineRef.current!.purchaseLand(def),
    onSignContract: (contractId: string) =>
      engineRef.current!.signContract(contractId),
    onStartBuildingUpgrade: (buildingId: string) =>
      engineRef.current!.startBuildingUpgrade(buildingId),
    onInstantFinishJob: (jobId: string) =>
      engineRef.current!.instantFinishJob(jobId),
    onBuyBuilder: () => engineRef.current!.buyExtraBuilder(),
    onCollectAll: () => engineRef.current!.collectAllResources(),
    onClaimMission: (id: string) => engineRef.current!.claimMission(id),
    onUpdateSettings: (partial: Parameters<GameEngine['updateSettings']>[0]) =>
      engineRef.current!.updateSettings(partial),
    onManualSave: () => {
      engineRef.current!.saveGame(true);
      engineRef.current!.pushAlert('پیشرفت فرودگاه روی دستگاه ذخیره شد.', 'success');
      engineRef.current!.emitNow();
    },
    onResetSave: () => {
      const uid = engineRef.current!.saveManager.getActiveUid();
      engineRef.current!.saveManager.clear(uid);
      if (uid) {
        void accountRepoRef.current!.localDb.deleteAirport(uid);
      }
      loadedSaveRef.current = null;
      engineRef.current!.startNewGame(snap.mode, snap.airportName);
      setActiveTab(null);
      setMenuPanelTab(null);
    },
    onSelectAircraft: (id: string) => engineRef.current!.selectAircraft(id),
    onTogglePriority: (id: string) => engineRef.current!.toggleFlightPriority(id),
    onSaveProfile: handleSaveProfile,
    onChangePassword: handleChangePassword,
    onRegenerateRecoveryCode: handleRegenerateRecoveryCode,
    onDownloadRecoveryCode: handleDownloadRecoveryCode,
    onEvaluatePasswordStrength: (pw: string) =>
      accountRepoRef.current!.credentials.evaluatePasswordStrength(pw),
    onExportBackup: handleExportBackup,
    onVerifyBackup: handleVerifyBackup,
    onConfirmRestoreBackup: (preview: BackupPreviewInfo) => handleConfirmRestoreBackup(preview),
    onLogout: handleLogout,
    onDeleteLocalAccount: handleDeleteLocalAccount,
    onStartPlaceRunway: (
      category: RunwayCategory,
      orientation: RunwayOrientation,
      lengthTiles: number,
      surface: RunwaySurface
    ) => {
      const eng = engineRef.current!;
      const cost = eng.getRunwayBuildCost(category, lengthTiles, surface);
      eng.setConstructionTool({
        mode: 'place_runway',
        category,
        orientation,
        lengthTiles,
        surface,
        hoverWorld: null,
        valid: false,
        reasonFa: null,
        cost,
      });
      setActiveTab(null);
    },
    onStartPlaceTaxiway: (kind: 'straight' | 'high_speed' | 'hold' | 'apron_link') => {
      const baseCost = kind === 'high_speed' ? 420 : kind === 'hold' ? 320 : 240;
      engineRef.current!.setConstructionTool({
        mode: 'place_taxiway',
        kind,
        anchorWorld: null,
        hoverWorld: null,
        cost: baseCost,
      });
      setActiveTab(null);
    },
    onStartPlaceBuilding: (kind: PlacedBuildingKind) => {
      const eng = engineRef.current!;
      if (eng.startPlaceBuilding(kind)) {
        triggerHaptic(14);
        const hw =
          eng.constructionTool.mode === 'place_building'
            ? eng.constructionTool.hoverWorld
            : null;
        if (hw) {
          rendererRef.current!.panToWorld(hw.x + 1, hw.y + 1, Math.max(rendererRef.current!.camera.zoom, 0.95));
          cameraMirrorRef.current = { ...rendererRef.current!.camera };
        }
        setActiveTab(null);
      }
    },
    onExtendRunway: (id: string) => engineRef.current!.extendRunway(id),
    onUpgradeRunwayLighting: (id: string) => engineRef.current!.upgradeRunwayLighting(id),
    onToggleRunwaySurface: (id: string) => engineRef.current!.toggleRunwaySurface(id),
    onCycleRunwayAssignment: (id: string) => engineRef.current!.cycleRunwayAssignment(id),
    onToggleRunwayClosed: (id: string) => engineRef.current!.toggleRunwayClosed(id),
    onSetFlightControlMode: (m: 'auto' | 'semi_auto' | 'manual') =>
      engineRef.current!.setFlightControlMode(m),
    onUpdateManualClearancePrefs: (p: Partial<{ requireArrivalApproval: boolean; requireRunwayApproval: boolean; requireDepartureApproval: boolean }>) =>
      engineRef.current!.updateManualClearancePrefs(p),
    onApproveClearance: (reqId: string) => engineRef.current!.approveClearance(reqId),
    onRejectClearance: (reqId: string) => engineRef.current!.rejectClearance(reqId),
    onHoldClearance: (reqId: string) => engineRef.current!.holdClearance(reqId),
    onUpgradeStaff: (deptId: 'atc' | 'ground' | 'security' | 'maintenance') =>
      engineRef.current!.upgradeStaffDept(deptId),
    onSetStaffShift: (deptId: 'atc' | 'ground' | 'security' | 'maintenance', mode: 'balanced' | 'peak' | 'economy') =>
      engineRef.current!.setStaffShift(deptId, mode),
    onUpgradeTransit: (id: 'taxi' | 'bus' | 'metro') => engineRef.current!.upgradeTransit(id),
    onSelectTheme: (themeId: 'navy_gold' | 'emerald_sky' | 'sunset_coral' | 'arctic_white') =>
      engineRef.current!.selectTerminalTheme(themeId),
    onRenameRunway: (runwayId: string, name: string) =>
      engineRef.current!.renameRunway(runwayId, name),
    onSetTerminalName: (name: string) => engineRef.current!.setTerminalName(name),
    onUpdateAirline: (patch: { name?: string; code?: string; primaryColor?: string; tailColor?: string }) =>
      engineRef.current!.updateCustomAirline(patch),
    onBuyFleet: (cat: 'regional' | 'narrow' | 'medium' | 'widebody') =>
      engineRef.current!.buyCustomFleetAircraft(cat),
    onUnlockRoute: (routeId: string) => engineRef.current!.unlockWorldRoute(routeId),
    onStartSeasonal: (eventId?: string) => engineRef.current!.startSeasonalEvent(eventId),
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#08102B]">
      {/* Full-screen 2.5D Isometric Airport Canvas (alive behind menus) */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="block w-full h-full cursor-grab active:cursor-grabbing touch-none overscroll-none"
      />

      {/* Local Database Boot Splash */}
      {!bootReady && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#070E24]/84 backdrop-blur-[3px]">
          <img
            src={crestEmblemUrl}
            alt="AIRPORT EMPIRE"
            referrerPolicy="no-referrer"
            className="w-28 h-28 rounded-full object-cover border-[3px] border-[#FFD866]/85 shadow-[0_16px_42px_rgba(0,0,0,0.72)]"
          />
          <div className="flex items-center gap-2 text-sm font-bold text-[#FFD866]">
            <Loader2 className="w-4 h-4 animate-spin text-[#20D4E6]" />
            <span>در حال آماده‌سازی حساب محلی و فرودگاه...</span>
          </div>
        </div>
      )}

      {/* Local Login / Recovery / Restore Screen (ONLY after Logout or missing active session) */}
      {bootReady && requiresLogin && (
        <LocalLoginScreen
          usernameHint={usernameHint}
          onLogin={handleLocalLogin}
          onResetWithRecovery={handleResetWithRecovery}
          onVerifyBackup={handleVerifyBackup}
          onConfirmRestoreBackup={handleConfirmRestoreBackup}
          onEvaluateStrength={(pw) =>
            accountRepoRef.current!.credentials.evaluatePasswordStrength(pw)
          }
          onStartFreshLocalAccount={handleStartFreshLocalAccount}
        />
      )}

      {/* First-Launch Automatic Account Credentials & Recovery Code Welcome Screen */}
      {bootReady && !requiresLogin && showCredentialWelcome && profile && (
        <CredentialWelcomeScreen
          profile={profile}
          generatedPassword={welcomePassword}
          generatedRecoveryCode={welcomeRecoveryCode}
          isMigration={welcomeIsMigration}
          onDownloadRecoveryCode={handleDownloadRecoveryCode}
          onContinue={() => void handleAcknowledgeCredentials()}
        />
      )}

      {/* Main Menu (reopening loads existing local profile automatically!) */}
      {bootReady && !requiresLogin && !showCredentialWelcome && screen === 'MENU' && !menuPanelTab && (
        <MainMenu
          hasSave={Boolean(loadedSaveRef.current || snap.hasSave)}
          defaultAirportName={snap.airportName}
          profile={profile}
          syncStatus={syncStatus}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onOpenAccount={() => openAccountWithSection('profile', true)}
          onOpenSettings={() => setMenuPanelTab('settings')}
          onRetrySync={() => sharedPanelHandlers.onManualSave()}
        />
      )}

      {bootReady && !requiresLogin && !showCredentialWelcome && screen === 'MENU' && menuPanelTab && (
        <DockPanels
          activeTab={menuPanelTab}
          snap={snap}
          onClose={() => setMenuPanelTab(null)}
          onOpenAccount={(sec) => openAccountWithSection(sec ?? 'profile', true)}
          {...sharedPanelHandlers}
        />
      )}

      {/* Active Gameplay */}
      {bootReady && !requiresLogin && !showCredentialWelcome && screen === 'PLAYING' && (
        <>
          <HudTopBar
            airportName={snap.airportName}
            credits={snap.credits}
            fuelReserves={snap.fuelReserves}
            gems={snap.gems}
            buildersBusy={snap.buildersBusy}
            buildersMax={snap.buildersMax}
            level={snap.level}
            xp={snap.xp}
            ratingStars={snap.rating.stars}
            onTimeStreak={snap.onTimeStreak}
            rushSurgeActive={snap.rushSurgeActive}
            weather={snap.weather}
            dayPeriodFa={snap.dayPeriodFa}
            simTime={snap.simTime}
            speedMultiplier={snap.speedMultiplier}
            paused={snap.paused}
            sfxEnabled={snap.settings.sfxEnabled}
            syncStatus={syncStatus}
            onRetrySync={() => sharedPanelHandlers.onManualSave()}
            onBuyBuilder={() => engineRef.current!.buyExtraBuilder()}
            onBuyFuel={() => engineRef.current!.buyFuelReserves()}
            onSetSpeed={(m) => engineRef.current!.setSpeed(m)}
            onToggleMute={() =>
              engineRef.current!.updateSettings({
                sfxEnabled: !snap.settings.sfxEnabled,
                musicEnabled: !snap.settings.sfxEnabled,
              })
            }
            flightControlMode={snap.flightControlMode}
            dailyRewardReady={dailyRewardReady}
            onClaimDailyReward={() => {
              if (engineRef.current!.claimDailyShiftReward()) {
                triggerHaptic(25);
                setDailyRewardReady(false);
              }
            }}
            onToggleAiAtc={() => engineRef.current!.toggleAiAtc()}
            onGoMenu={handleReturnMenu}
          />

          {snap.activeCrisis && !activeTab && (
            <CrisisBanner
              crisis={snap.activeCrisis}
              credits={snap.credits}
              onResolve={() => engineRef.current!.resolveActiveCrisis()}
            />
          )}

          <FlightStrip
            aircraft={snap.aircraft}
            alerts={snap.alerts}
            selectedAircraftId={snap.selectedAircraftId}
            highlightUrgent={!snap.tutorialCompleted && snap.tutorialStep === 0}
            onSelectAircraft={(id) => engineRef.current!.selectAircraft(id)}
            onQuickAssign={(id) => engineRef.current!.assignRunwayAndGate(id)}
            onQuickDepart={(id) => engineRef.current!.clearForDeparture(id)}
            onAuthorizeRunway={(id) => engineRef.current!.authorizeRunwayAccess(id)}
            onDeice={(id) => {
              triggerHaptic(12);
              engineRef.current!.dispatchDeice(id);
            }}
            onDispatchAll={() => {
              triggerHaptic(16);
              engineRef.current!.dispatchAllPending();
            }}
          />

          {showFlightSpotlight && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(14);
                engineRef.current!.dispatchAllPending();
              }}
              dir="rtl"
              className="fixed top-[max(138px,calc(env(safe-area-inset-top)+132px))] right-2 sm:top-14 sm:right-[134px] z-20 h-9 px-3 rounded-xl bg-[#072638]/95 border border-[#20D4E6]/80 text-[#67E8F9] text-[11px] font-black shadow-[0_0_20px_rgba(32,212,230,0.45)] flex items-center gap-1.5 backdrop-blur-md hover:bg-[#0D3952] transition whitespace-nowrap"
            >
              <span className="hidden sm:inline text-[#20D4E6]">→</span>
              <span className="sm:hidden text-[#20D4E6]">↑</span>
              <span>اولین پرواز منتظر است — بزنید!</span>
            </button>
          )}

          <FlightSummaryToast tx={toastTx} />

          {!isNewcomerQuiet && !selectedAircraft && !selectedPlacedBuilding && !snap.selectedBuildingId && !activeTab && !snap.activeEvent && snap.constructionTool.mode === 'none' && (
            <ClearanceNotificationToast
              pendingClearances={snap.pendingClearances}
              onApprove={(reqId) => engineRef.current!.approveClearance(reqId)}
              onReject={(reqId) => engineRef.current!.rejectClearance(reqId)}
              onHold={(reqId) => engineRef.current!.holdClearance(reqId)}
              onInspect={(acId) => engineRef.current!.selectAircraft(acId)}
            />
          )}

          {/* Compact camera zoom controls */}
          <div className="fixed bottom-[max(68px,calc(env(safe-area-inset-bottom)+60px))] right-2 z-10 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleZoom(1.16)}
              aria-label="بزرگ‌نمایی"
              className="w-9 h-9 rounded-xl bg-[#0B1437]/88 border border-[#F4F7FC]/15 text-[#F4F7FC] flex items-center justify-center hover:bg-[#192D7A] transition shadow-lg"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(0.86)}
              aria-label="کوچک‌نمایی"
              className="w-9 h-9 rounded-xl bg-[#0B1437]/88 border border-[#F4F7FC]/15 text-[#F4F7FC] flex items-center justify-center hover:bg-[#192D7A] transition shadow-lg"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRecenter}
              aria-label="مرکز نقشه"
              className="w-9 h-9 rounded-xl bg-[#0B1437]/88 border border-[#F7B928]/35 text-[#FFD866] flex items-center justify-center hover:bg-[#192D7A] transition shadow-lg"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                engineRef.current!.reopenTutorial();
              }}
              aria-label="راهنمای کامل بازی"
              title="راهنمای کامل بازی"
              className="w-9 h-9 rounded-xl bg-[#0B1437]/88 border border-[#20D4E6]/40 text-[#67E8F9] flex items-center justify-center hover:bg-[#192D7A] transition shadow-lg"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>

          {selectedAircraft && !activeTab && (
            <AircraftInspector
              aircraft={selectedAircraft}
              gates={snap.allGates}
              runways={snap.runways}
              credits={snap.credits}
              onAssign={(acId, rwyId, gId, routePref) =>
                engineRef.current!.assignRunwayAndGate(acId, rwyId, gId, routePref)
              }
              onBoost={(acId) => engineRef.current!.boostServices(acId)}
              onMaintenance={(acId) => engineRef.current!.dispatchMaintenance(acId)}
              onTogglePriority={(acId) => engineRef.current!.toggleFlightPriority(acId)}
              onDepart={(acId, rwyId) =>
                engineRef.current!.clearForDeparture(acId, rwyId)
              }
              onAuthorizeRunway={(acId, rwyId) =>
                engineRef.current!.authorizeRunwayAccess(acId, rwyId)
              }
              onToggleHold={(acId) => engineRef.current!.toggleAircraftHold(acId)}
              onDeice={(acId) => engineRef.current!.dispatchDeice(acId)}
              onClose={() => engineRef.current!.selectAircraft(null)}
            />
          )}

          {snap.selectedBuildingId && !selectedAircraft && !activeTab && (
            <BuildingUpgradeCard
              buildingId={snap.selectedBuildingId}
              buildingLevels={snap.buildingLevels}
              hqLevel={snap.hqLevel}
              credits={snap.credits}
              fuelReserves={snap.fuelReserves}
              gems={snap.gems}
              buildersBusy={snap.buildersBusy}
              buildersMax={snap.buildersMax}
              activeJobs={snap.activeJobs}
              collectors={snap.collectors}
              onStartUpgrade={(id) => engineRef.current!.startBuildingUpgrade(id)}
              onInstantFinish={(jobId) => engineRef.current!.instantFinishJob(jobId)}
              onCollect={(id) => engineRef.current!.collectFromBuilding(id)}
              onClose={() => engineRef.current!.selectBuilding(null)}
            />
          )}

          {selectedPlacedBuilding && !selectedAircraft && !snap.selectedBuildingId && !activeTab && snap.constructionTool.mode === 'none' && (
            <PlacedBuildingCard
              building={selectedPlacedBuilding}
              credits={snap.credits}
              fuelReserves={snap.fuelReserves}
              gems={snap.gems}
              buildersBusy={snap.buildersBusy}
              buildersMax={snap.buildersMax}
              onCollect={(id) => {
                triggerHaptic(14);
                engineRef.current!.collectFromPlacedBuilding(id);
              }}
              onUpgrade={(id) => {
                triggerHaptic(16);
                engineRef.current!.upgradePlacedBuilding(id);
              }}
              onInstantFinish={(id) => {
                triggerHaptic(20);
                engineRef.current!.instantFinishPlacedBuilding(id);
              }}
              onMove={(id) => {
                triggerHaptic(12);
                engineRef.current!.startMovePlacedBuilding(id);
              }}
              onSell={(id) => {
                triggerHaptic(18);
                engineRef.current!.sellPlacedBuilding(id);
              }}
              onClose={() => engineRef.current!.selectPlacedBuilding(null)}
            />
          )}

          {!snap.tutorialCompleted && !activeTab && !snap.selectedBuildingId && !snap.selectedPlacedId && snap.constructionTool.mode === 'none' && (
            <TutorialGuide
              step={snap.tutorialStep}
              onSkip={() => engineRef.current!.completeTutorial()}
              onOpenBuild={() => {
                engineRef.current!.markBuildOpened();
                setActiveTab('build');
              }}
              onOpenFlights={() => setActiveTab('flights')}
              onOpenEmpire={() => setActiveTab('empire')}
              onDispatchFirst={() => {
                triggerHaptic(14);
                engineRef.current!.dispatchAllPending();
              }}
            />
          )}

          {/* Phase 7 & 10: Floating Construction Toolbar (Clash building placement, runway, taxiway) */}
          {snap.constructionTool.mode !== 'none' && !activeTab && (
            <div
              className={`fixed bottom-[max(72px,calc(env(safe-area-inset-bottom)+64px))] left-1/2 -translate-x-1/2 z-25 flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2.5 shadow-[0_18px_46px_rgba(0,0,0,0.65)] backdrop-blur-md max-w-[calc(100vw-20px)] ${
                snap.constructionTool.mode === 'place_building'
                  ? snap.constructionTool.valid
                    ? 'border-[#34D399]/80 bg-[#07182B]/96'
                    : 'border-[#F87171]/80 bg-[#230E18]/96'
                  : 'border-[#20D4E6]/60 bg-[#081336]/94'
              }`}
              dir="rtl"
            >
              {snap.constructionTool.mode === 'place_building' ? (
                <>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-black text-[#F4F7FC] whitespace-nowrap">
                      {snap.constructionTool.moveId
                        ? 'جابجایی سازه — روی نقشه بکشید یا ضربه بزنید'
                        : `${PLACEABLE_BUILDING_DEFS.find((d) => snap.constructionTool.mode === 'place_building' && d.kind === snap.constructionTool.kind)?.nameFa ?? 'سازه جدید'} — جای‌گذاری`}
                    </span>
                    <span
                      className={`text-[10px] font-bold whitespace-nowrap tabular-nums ${
                        snap.constructionTool.valid ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {snap.constructionTool.valid
                        ? snap.constructionTool.moveId
                          ? 'مکان آزاد و آماده ثبت جابجایی'
                          : `آماده ساخت · ${formatPersianNumber(snap.constructionTool.cost)} اعتبار`
                        : snap.constructionTool.reasonFa ?? 'این مکان قابل ساخت نیست'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!snap.constructionTool.valid}
                    onClick={() => {
                      if (engineRef.current!.confirmPlaceBuilding()) {
                        triggerHaptic(22);
                      }
                    }}
                    className="btn-3d-emerald !h-9 !px-3.5 !text-xs !font-black !border-b-[3px] !rounded-xl"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>{snap.constructionTool.moveId ? 'ثبت جابجایی' : 'تایید و ساخت'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(8);
                      engineRef.current!.rotateConstructionBuilding();
                    }}
                    className="btn-3d-gold !h-9 !px-2.5 !text-[11px] !font-black !border-b-[3px] !rounded-xl"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>چرخش</span>
                  </button>
                </>
              ) : snap.constructionTool.mode === 'place_runway' ? (
                <>
                  <span className="text-[11px] font-extrabold text-[#67E8F9] whitespace-nowrap">
                    روی زمین خریداری‌شده ضربه بزنید
                  </span>
                  <button
                    type="button"
                    onClick={() => engineRef.current!.rotateConstructionRunway()}
                    className="h-7 px-2.5 rounded-lg bg-[#F7B928]/20 border border-[#F7B928]/50 text-[10px] font-bold text-[#FFE082] whitespace-nowrap"
                  >
                    چرخش ({snap.constructionTool.orientation === 'EW' ? 'شرقی-غربی' : 'شمالی-جنوبی'})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (snap.constructionTool.mode !== 'place_runway') return;
                      engineRef.current!.setConstructionRunwayLength(
                        snap.constructionTool.lengthTiles - 2
                      );
                    }}
                    className="h-7 w-7 rounded-lg bg-white/10 text-xs font-extrabold text-white"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (snap.constructionTool.mode !== 'place_runway') return;
                      const def = RUNWAY_CATEGORY_DEFS.find(
                        (d) =>
                          snap.constructionTool.mode === 'place_runway' &&
                          d.category === snap.constructionTool.category
                      );
                      engineRef.current!.setConstructionRunwayLength(
                        Math.min(
                          def?.maxLen ?? 46,
                          snap.constructionTool.lengthTiles + 2
                        )
                      );
                    }}
                    className="h-7 w-7 rounded-lg bg-white/10 text-xs font-extrabold text-white"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current!.toggleConstructionSurface()}
                    className="h-7 px-2.5 rounded-lg bg-white/10 text-[10px] font-bold text-white whitespace-nowrap"
                  >
                    {snap.constructionTool.surface === 'concrete' ? 'بتن' : 'آسفالت'}
                  </button>
                </>
              ) : (
                <span className="text-[11px] font-extrabold text-[#67E8F9] whitespace-nowrap">
                  {snap.constructionTool.anchorWorld
                    ? 'نقطه مقصد تاکسی‌وی را روی نقشه انتخاب کنید'
                    : 'نقطه شروع تاکسی‌وی (نزدیک باند یا تاکسی‌وی فعلی) را انتخاب کنید'}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  engineRef.current!.setConstructionTool({ mode: 'none' });
                }}
                className={
                  snap.constructionTool.mode === 'place_building'
                    ? 'btn-3d-danger !h-9 !px-3 !text-xs !border-b-[3px] !rounded-xl'
                    : 'btn-3d-danger !h-7 !px-2.5 !text-[10px] !border-b-[2px] !rounded-lg'
                }
              >
                لغو
              </button>
            </div>
          )}

          {/* Phase 7: Interactive World Minimap + District Quick-Jumps (Desktop always visible, Mobile collapsible drawer) */}
          {!isNewcomerQuiet && !activeTab && !selectedAircraft && !snap.selectedBuildingId && !snap.selectedPlacedId && snap.constructionTool.mode !== 'place_building' && (
            <>
              <div className="fixed bottom-20 left-3 z-20 hidden sm:block">
                <Minimap
                  snap={snap}
                  cameraRef={cameraMirrorRef}
                  onJumpToWorld={(wx, wy, zoom) => {
                    rendererRef.current!.panToWorld(wx, wy, zoom);
                    cameraMirrorRef.current = { ...rendererRef.current!.camera };
                  }}
                />
              </div>

              <div className="fixed bottom-[max(68px,calc(env(safe-area-inset-bottom)+60px))] left-2 z-20 sm:hidden">
                {mobileRadarOpen ? (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setMobileRadarOpen(false)}
                      aria-label="بستن رادار"
                      className="absolute -top-2 -left-2 z-30 w-6 h-6 rounded-full bg-[#F57B20] text-[#0B1437] flex items-center justify-center shadow-md"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <Minimap
                      snap={snap}
                      cameraRef={cameraMirrorRef}
                      onJumpToWorld={(wx, wy, zoom) => {
                        rendererRef.current!.panToWorld(wx, wy, zoom);
                        cameraMirrorRef.current = { ...rendererRef.current!.camera };
                        triggerHaptic(8);
                      }}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(8);
                      setMobileRadarOpen(true);
                    }}
                    aria-label="نقشه و پرش سریع به بخش‌ها"
                    className="h-10 px-2.5 rounded-xl bg-[#0B1437]/90 border border-[#20D4E6]/45 text-[#67E8F9] text-[11px] font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-md"
                  >
                    <Compass className="w-4 h-4 text-[#F7B928]" />
                    <span>نقشه</span>
                  </button>
                )}
              </div>
            </>
          )}

          <BottomDock
            activeTab={activeTab}
            level={snap.level}
            claimableMissions={snap.claimableMissionCount}
            pendingClearances={snap.operationsSummary.pendingClearances}
            fullFacilities={snap.operationsSummary.fullFacilities}
            highlightBuild={!snap.tutorialCompleted && (snap.tutorialStep === 3 || snap.tutorialStep === 4)}
            onSelectTab={(tab) => {
              engineRef.current!.audioManager.playClick();
              if (tab === 'build') engineRef.current!.markBuildOpened();
              setActiveTab(tab);
            }}
          />

          <DockPanels
            activeTab={activeTab}
            snap={snap}
            onClose={() => setActiveTab(null)}
            onOpenAccount={(sec) => openAccountWithSection(sec ?? 'profile', false)}
            {...sharedPanelHandlers}
          />

          {!isNewcomerQuiet && snap.activeEvent && !activeTab && (
            <LiveEventModal
              event={snap.activeEvent}
              credits={snap.credits}
              onRespond={(accept) => engineRef.current!.respondToEvent(accept)}
            />
          )}
        </>
      )}
    </div>
  );
}
