import React, { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Clock,
  Droplets,
  Gem,
  Hammer,
  Lock,
  Move,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  BuildJob,
  CLASH_BUILDING_DEFS,
  PLACEABLE_BUILDING_DEFS,
  PlacedBuilding,
  formatPersianNumber,
  formatTimerShort,
  getClashUpgradeCost,
  getCollectorStats,
  getInstantFinishGems,
  getPlacedCollectorStats,
  getPlacedUpgradeCost,
} from '../game/types';
import { CORE_BUILDING_ART, PLACED_BUILDING_ART } from '../game/buildingArt';

interface BuildingUpgradeCardProps {
  buildingId: string;
  buildingLevels: Record<string, number>;
  hqLevel: number;
  credits: number;
  fuelReserves: number;
  gems: number;
  buildersBusy: number;
  buildersMax: number;
  activeJobs: BuildJob[];
  collectors: Record<string, number>;
  onStartUpgrade: (buildingId: string) => void;
  onInstantFinish: (jobId: string) => void;
  onCollect: (buildingId: string) => void;
  onClose: () => void;
}

const LevelBar: React.FC<{ level: number; maxLevel: number; accent: string }> = ({
  level,
  maxLevel,
  accent,
}) => (
  <div className="flex items-center gap-1 mt-1.5" dir="ltr">
    {Array.from({ length: maxLevel }).map((_, i) => {
      const filled = i < level;
      return (
        <span
          key={i}
          className="h-1.5 flex-1 rounded-sm transition-colors"
          style={{
            backgroundColor: filled ? accent : 'rgba(255,255,255,0.12)',
            boxShadow: filled ? `0 0 6px ${accent}66` : 'none',
          }}
        />
      );
    })}
  </div>
);

export const BuildingUpgradeCard: React.FC<BuildingUpgradeCardProps> = ({
  buildingId,
  buildingLevels,
  hqLevel,
  credits,
  fuelReserves,
  gems,
  buildersBusy,
  buildersMax,
  activeJobs,
  collectors,
  onStartUpgrade,
  onInstantFinish,
  onCollect,
  onClose,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [buildingId]);

  const def = CLASH_BUILDING_DEFS.find((d) => d.id === buildingId);
  if (!def) return null;

  const artUrl = CORE_BUILDING_ART[buildingId];
  const level = buildingLevels[buildingId] ?? 1;
  const maxed = level >= def.maxLevel;
  const job = activeJobs.find((j) => j.buildingId === buildingId);
  const cost = getClashUpgradeCost(def, level);
  const hqLocked = def.id !== 'hq' && level >= hqLevel;
  const noBuilder = !job && buildersBusy >= buildersMax;
  const canAfford = credits >= cost.credits && fuelReserves >= cost.fuel;
  const stored = Math.floor(collectors[buildingId] ?? 0);
  const colStats = def.collectorKind ? getCollectorStats(def, level) : null;
  const nextColStats = def.collectorKind && !maxed ? getCollectorStats(def, level + 1) : null;
  const gemFinish = job ? getInstantFinishGems(job.durationSec) : 0;

  return (
    <div className="fixed bottom-[max(68px,calc(env(safe-area-inset-bottom)+60px))] left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-20px)] max-w-[440px] rounded-2xl bg-[#0A1334]/96 border-2 border-[#F7B928]/65 shadow-[0_20px_56px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md p-3 space-y-2.5">
      <div className="flex items-start gap-3">
        {/* 3D Clash-style building artwork thumbnail */}
        <div
          className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden shrink-0 border-2 shadow-lg"
          style={{
            borderColor: `${def.accent}AA`,
            background: `linear-gradient(145deg, ${def.accent}33, #0B1437)`,
          }}
        >
          {artUrl && !imgFailed ? (
            <img
              src={artUrl}
              alt={def.nameFa}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Star className="w-7 h-7" style={{ color: def.accent }} />
            </div>
          )}
          <span
            className="absolute bottom-0.5 right-0.5 px-1.5 py-0.5 rounded-md bg-[#08102B]/90 border text-[10px] font-black text-[#FFD866] tabular-nums leading-none"
            style={{ borderColor: `${def.accent}88` }}
          >
            {formatPersianNumber(level)}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#F4F7FC] truncate">
                {def.nameFa}
              </h3>
              <div className="text-[10.5px] font-bold text-[#FFD866] tabular-nums">
                سطح {formatPersianNumber(level)} از {formatPersianNumber(def.maxLevel)}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#AFC0E3] hover:bg-[#1A2D70] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-[#B8C7E6] mt-0.5 leading-snug line-clamp-2">
            {def.shortDescFa}
          </p>
          <LevelBar level={level} maxLevel={def.maxLevel} accent={def.accent} />
        </div>
      </div>

      {/* Collector stats & instant harvest */}
      {def.collectorKind && colStats && (
        <div className="rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/45 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
          <div>
            <div className="text-[#CBD6EC] tabular-nums">
              تولید:{' '}
              <strong className="text-[#F4F7FC]">
                {formatPersianNumber(colStats.prodPerMin)}
              </strong>
              /دقیقه
              {nextColStats && (
                <span className="text-[#34D399] font-extrabold mr-1">
                  → {formatPersianNumber(nextColStats.prodPerMin)}
                </span>
              )}
            </div>
            <div className="text-[#9FB2D8] tabular-nums mt-0.5">
              ذخیره: {formatPersianNumber(stored)} / {formatPersianNumber(colStats.capacity)}
              {nextColStats && (
                <span className="text-[#6EE7B7] mr-1">
                  (→ {formatPersianNumber(nextColStats.capacity)})
                </span>
              )}
            </div>
          </div>
          {stored >= 5 && (
            <button
              type="button"
              onClick={() => onCollect(buildingId)}
              className={
                def.collectorKind === 'credits'
                  ? 'btn-3d-gold !h-9 !px-3 !text-[11px] !border-b-[3px] !rounded-xl'
                  : 'btn-3d-cyan !h-9 !px-3 !text-[11px] !border-b-[3px] !rounded-xl'
              }
            >
              برداشت +{formatPersianNumber(stored)}
            </button>
          )}
        </div>
      )}

      {/* Active Construction State */}
      {job ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-[#FFD866] font-extrabold">
              <Hammer className="w-3.5 h-3.5" />
              در حال ارتقا به سطح {formatPersianNumber(job.targetLevel)}
            </span>
            <span className="font-display text-sm font-black text-[#20D4E6] tabular-nums" dir="ltr">
              {formatTimerShort(job.durationSec)}
            </span>
          </div>
          <div className="h-2.5 bg-[#060C22] border border-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-[#20D4E6] via-[#34D399] to-[#F7B928] transition-[width] duration-300"
              style={{
                width: `${Math.round(
                  Math.max(4, Math.min(100, (1 - job.durationSec / Math.max(1, job.totalSec)) * 100))
                )}%`,
              }}
            />
          </div>
          <button
            type="button"
            disabled={gems < gemFinish}
            onClick={() => onInstantFinish(job.id)}
            className="btn-3d-cyan w-full !h-10 !text-xs !border-b-[3px] !rounded-xl tabular-nums"
          >
            <Gem className="w-4 h-4" />
            <span>تکمیل فوری ({formatPersianNumber(gemFinish)} الماس)</span>
          </button>
        </div>
      ) : maxed ? (
        <div className="h-9 rounded-xl bg-[#34D399]/18 border border-[#34D399]/40 text-[#6EE7B7] text-xs font-extrabold flex items-center justify-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          <span>به حداکثر سطح رسیده است!</span>
        </div>
      ) : hqLocked ? (
        <div className="h-9 rounded-xl bg-[#1A2450] border border-[#F57B20]/45 text-[#FDBA74] text-[11px] font-bold flex items-center justify-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          <span>ابتدا ترمینال مرکزی (HQ) را به سطح {formatPersianNumber(level + 1)} ارتقا دهید</span>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#DCE6F5] tabular-nums px-0.5">
            <span className={credits >= cost.credits ? 'text-[#FFD866] font-extrabold' : 'text-[#FF6B6B] font-extrabold'}>
              {formatPersianNumber(cost.credits)} اعتبار
            </span>
            {cost.fuel > 0 && (
              <span
                className={`flex items-center gap-1 font-extrabold ${
                  fuelReserves >= cost.fuel ? 'text-[#38BDF8]' : 'text-[#FF6B6B]'
                }`}
              >
                <Droplets className="w-3.5 h-3.5" />
                {formatPersianNumber(cost.fuel)} سوخت
              </span>
            )}
            <span className="flex items-center gap-1 text-[#AFC0E3] font-semibold" dir="ltr">
              <Clock className="w-3.5 h-3.5" />
              {formatTimerShort(cost.durationSec)}
            </span>
          </div>

          <button
            type="button"
            disabled={!canAfford || noBuilder}
            onClick={() => onStartUpgrade(buildingId)}
            className="btn-3d-gold btn-3d-shimmer w-full !h-11 !text-xs !font-black"
          >
            <ArrowUpCircle className="w-4 h-4" />
            <span>
              {noBuilder
                ? 'همه تیم‌های ساخت مشغول هستند'
                : `ارتقا به سطح ${formatPersianNumber(level + 1)}`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

interface PlacedBuildingCardProps {
  building: PlacedBuilding;
  credits: number;
  fuelReserves: number;
  gems: number;
  buildersBusy: number;
  buildersMax: number;
  onCollect: (id: string) => void;
  onUpgrade: (id: string) => void;
  onInstantFinish: (id: string) => void;
  onMove: (id: string) => void;
  onSell: (id: string) => void;
  onClose: () => void;
}

export const PlacedBuildingCard: React.FC<PlacedBuildingCardProps> = ({
  building,
  credits,
  fuelReserves,
  gems,
  buildersBusy,
  buildersMax,
  onCollect,
  onUpgrade,
  onInstantFinish,
  onMove,
  onSell,
  onClose,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmSell, setConfirmSell] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setConfirmSell(false);
  }, [building.id]);

  const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === building.kind);
  if (!def) return null;

  const artUrl = PLACED_BUILDING_ART[building.kind];
  const isConstructing = building.buildRemainingSec > 0;
  const effLevel = Math.max(1, building.level);
  const maxed = !isConstructing && building.level >= def.maxLevel;
  const cost = getPlacedUpgradeCost(def, building.level);
  const noBuilder = !isConstructing && buildersBusy >= buildersMax;
  const canAfford = credits >= cost.credits && fuelReserves >= cost.fuel;
  const stored = Math.floor(building.stored ?? 0);
  const colStats = def.collectorKind ? getPlacedCollectorStats(def, effLevel) : null;
  const nextColStats =
    def.collectorKind && !maxed ? getPlacedCollectorStats(def, effLevel + 1) : null;
  const gemFinish = isConstructing ? getInstantFinishGems(building.buildRemainingSec) : 0;
  const refund = Math.round(def.baseCostCredits * 0.5 * effLevel);

  return (
    <div className="fixed bottom-[max(68px,calc(env(safe-area-inset-bottom)+60px))] left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-20px)] max-w-[440px] rounded-2xl bg-[#0A1334]/96 border-2 border-[#20D4E6]/60 shadow-[0_20px_56px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md p-3 space-y-2.5">
      <div className="flex items-start gap-3">
        <div
          className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 shadow-lg"
          style={{
            borderColor: `${def.accent}AA`,
            background: `linear-gradient(145deg, ${def.accent}40, #0B1437)`,
          }}
        >
          {artUrl && !imgFailed ? (
            <img
              src={artUrl}
              alt={def.nameFa}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-0.5">
              <Hammer className="w-6 h-6" style={{ color: def.accent }} />
              <span className="text-[9px] font-black text-white/80 tabular-nums" dir="ltr">
                {building.w}×{building.h}
              </span>
            </div>
          )}
          <span
            className="absolute bottom-0.5 right-0.5 px-1.5 py-0.5 rounded-md bg-[#08102B]/90 border text-[10px] font-black text-[#FFD866] tabular-nums leading-none"
            style={{ borderColor: `${def.accent}88` }}
          >
            {building.level <= 0 ? 'جدید' : formatPersianNumber(building.level)}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#F4F7FC] truncate">
                {def.nameFa}
              </h3>
              <div className="flex items-center gap-2 text-[10.5px] font-bold">
                <span style={{ color: def.accent }}>{def.categoryFa}</span>
                <span className="text-[#9FB2D8] tabular-nums" dir="ltr">
                  {building.w}×{building.h}
                </span>
                <span className="text-[#FFD866] tabular-nums">
                  {building.level <= 0
                    ? 'در حال احداث'
                    : `سطح ${formatPersianNumber(building.level)}/${formatPersianNumber(def.maxLevel)}`}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#AFC0E3] hover:bg-[#1A2D70] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-[#B8C7E6] mt-0.5 leading-snug line-clamp-2">
            {def.shortDescFa}
          </p>
          <LevelBar level={building.level} maxLevel={def.maxLevel} accent={def.accent} />
        </div>
      </div>

      {/* Collector stats */}
      {!isConstructing && def.collectorKind && colStats && (
        <div className="rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/45 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
          <div>
            <div className="text-[#CBD6EC] tabular-nums">
              تولید:{' '}
              <strong className="text-[#F4F7FC]">{formatPersianNumber(colStats.prodPerMin)}</strong>
              /دقیقه
              {nextColStats && (
                <span className="text-[#34D399] font-extrabold mr-1">
                  → {formatPersianNumber(nextColStats.prodPerMin)}
                </span>
              )}
            </div>
            <div className="text-[#9FB2D8] tabular-nums mt-0.5">
              ذخیره: {formatPersianNumber(stored)} / {formatPersianNumber(colStats.capacity)}
            </div>
          </div>
          {stored >= 8 && (
            <button
              type="button"
              onClick={() => onCollect(building.id)}
              className={`h-9 px-3 rounded-xl text-[11px] font-black whitespace-nowrap border-b-[3px] active:translate-y-0.5 active:border-b transition shadow-md ${
                def.collectorKind === 'credits'
                  ? 'bg-gradient-to-b from-[#FFE07A] to-[#F7B928] border-[#B47805] text-[#0B1437]'
                  : 'bg-gradient-to-b from-[#7DD3FC] to-[#38BDF8] border-[#0284C7] text-[#0B1437]'
              }`}
            >
              برداشت +{formatPersianNumber(stored)}
            </button>
          )}
        </div>
      )}

      {/* Construction or Upgrade action */}
      {isConstructing ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-[#FFD866] font-extrabold">
              <Hammer className="w-3.5 h-3.5" />
              {building.level <= 0
                ? 'در حال ساخت سازه جدید'
                : `در حال ارتقا به سطح ${formatPersianNumber(building.targetLevel)}`}
            </span>
            <span className="font-display text-sm font-black text-[#20D4E6] tabular-nums" dir="ltr">
              {formatTimerShort(building.buildRemainingSec)}
            </span>
          </div>
          <div className="h-2.5 bg-[#060C22] border border-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-[#20D4E6] via-[#34D399] to-[#F7B928]"
              style={{
                width: `${Math.round(
                  Math.max(
                    4,
                    Math.min(
                      100,
                      (1 - building.buildRemainingSec / Math.max(1, building.buildTotalSec)) * 100
                    )
                  )
                )}%`,
              }}
            />
          </div>
          <button
            type="button"
            disabled={gems < gemFinish}
            onClick={() => onInstantFinish(building.id)}
            className="btn-3d-cyan w-full !h-10 !text-xs !border-b-[3px] !rounded-xl tabular-nums"
          >
            <Gem className="w-4 h-4" />
            <span>تکمیل فوری ({formatPersianNumber(gemFinish)} الماس)</span>
          </button>
        </div>
      ) : maxed ? (
        <div className="h-9 rounded-xl bg-[#34D399]/18 border border-[#34D399]/40 text-[#6EE7B7] text-xs font-extrabold flex items-center justify-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          <span>حداکثر سطح</span>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums px-0.5">
            <span className={credits >= cost.credits ? 'text-[#FFD866] font-extrabold' : 'text-[#FF6B6B] font-extrabold'}>
              {formatPersianNumber(cost.credits)} اعتبار
            </span>
            {cost.fuel > 0 && (
              <span
                className={`flex items-center gap-1 font-extrabold ${
                  fuelReserves >= cost.fuel ? 'text-[#38BDF8]' : 'text-[#FF6B6B]'
                }`}
              >
                <Droplets className="w-3.5 h-3.5" />
                {formatPersianNumber(cost.fuel)} سوخت
              </span>
            )}
            <span className="flex items-center gap-1 text-[#AFC0E3] font-semibold" dir="ltr">
              <Clock className="w-3.5 h-3.5" />
              {formatTimerShort(cost.durationSec)}
            </span>
          </div>
          <button
            type="button"
            disabled={!canAfford || noBuilder}
            onClick={() => onUpgrade(building.id)}
            className="btn-3d-gold btn-3d-shimmer w-full !h-10 !text-xs !border-b-[3px] !font-black"
          >
            <ArrowUpCircle className="w-4 h-4" />
            <span>
              {noBuilder
                ? 'همه تیم‌های ساخت مشغول هستند'
                : `ارتقا به سطح ${formatPersianNumber(building.level + 1)}`}
            </span>
          </button>
        </div>
      )}

      {/* Move & Sell Clash Action Row */}
      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => onMove(building.id)}
          className="btn-3d-navy flex-1 !h-9 !text-[11px] !border-b-[3px] !rounded-xl"
        >
          <Move className="w-3.5 h-3.5 text-[#7CEEF9]" />
          <span>جابجایی روی نقشه</span>
        </button>
        {confirmSell ? (
          <button
            type="button"
            onClick={() => onSell(building.id)}
            className="btn-3d-danger flex-1 !h-9 !text-[11px] !border-b-[3px] !rounded-xl tabular-nums"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>تایید فروش (+{formatPersianNumber(refund)})</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmSell(true)}
            className="btn-3d-danger !h-9 !px-3 !text-[11px] !border-b-[3px] !rounded-xl tabular-nums opacity-90 hover:opacity-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>فروش</span>
          </button>
        )}
      </div>
    </div>
  );
};
