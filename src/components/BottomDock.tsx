import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Building2,
  Coins,
  Globe2,
  LayoutGrid,
  Lock,
  Plane,
  Settings,
  Trophy,
  UserCircle,
} from 'lucide-react';
import { PanelTab, formatPersianNumber } from '../game/types';

interface BottomDockProps {
  activeTab: PanelTab;
  level: number;
  claimableMissions: number;
  pendingClearances?: number;
  fullFacilities?: number;
  highlightBuild?: boolean;
  onSelectTab: (tab: PanelTab) => void;
}

const PRIMARY_ITEMS: {
  id: Exclude<PanelTab, null>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'flights', label: 'پروازها', icon: Plane },
  { id: 'build', label: 'ساخت', icon: Building2 },
  { id: 'missions', label: 'مأموریت', icon: Trophy },
];

const MORE_ITEMS: {
  id: Exclude<PanelTab, null>;
  label: string;
  subFa: string;
  icon: React.ComponentType<{ className?: string }>;
  unlockLevel?: number;
}[] = [
  { id: 'operations', label: 'عملیات و صف‌ها', subFa: 'وضعیت ترمینال، بار و ناوگان', icon: Activity },
  { id: 'empire', label: 'امپراتوری', subFa: 'پرسنل، ایرلاین، مسیرها و تم', icon: Globe2, unlockLevel: 2 },
  { id: 'economy', label: 'اقتصاد و رتبه', subFa: 'گزارش مالی و ستاره فرودگاه', icon: Coins },
  { id: 'account', label: 'حساب من', subFa: 'پروفایل، دستاوردها و پشتیبان', icon: UserCircle },
  { id: 'settings', label: 'تنظیمات', subFa: 'صدا، گرافیک و ذخیره', icon: Settings },
];

export const BottomDock: React.FC<BottomDockProps> = ({
  activeTab,
  level,
  claimableMissions,
  pendingClearances = 0,
  fullFacilities = 0,
  highlightBuild = false,
  onSelectTab,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const isMoreTabActive = MORE_ITEMS.some((m) => m.id === activeTab);
  const moreBadgeCount = fullFacilities;

  useEffect(() => {
    if (!moreOpen) return;
    const onDocDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDocDown);
    return () => document.removeEventListener('pointerdown', onDocDown);
  }, [moreOpen]);

  return (
    <div
      ref={rootRef}
      className="fixed bottom-[max(8px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2"
      dir="rtl"
    >
      {/* Clean Popover Drawer for Secondary Tabs */}
      {moreOpen && (
        <div className="w-[264px] rounded-2xl bg-[#0A1334]/96 border border-[#F7B928]/45 shadow-[0_18px_50px_rgba(0,0,0,0.68)] backdrop-blur-md p-2 space-y-1">
          {MORE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const locked = Boolean(item.unlockLevel && level < item.unlockLevel);
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                onClick={() => {
                  setMoreOpen(false);
                  onSelectTab(active ? null : item.id);
                }}
                className={`w-full rounded-xl px-3 py-2 flex items-center gap-2.5 text-right transition ${
                  locked
                    ? 'opacity-50 bg-[#0D1840]/60 text-[#9FB2D8] cursor-not-allowed'
                    : active
                    ? 'bg-gradient-to-l from-[#F57B20] to-[#F7B928] text-[#0B1437]'
                    : 'text-[#E2EBF8] hover:bg-[#172A6E]'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#0B1437]/15' : 'bg-[#14225C]'
                  }`}
                >
                  {locked ? (
                    <Lock className="w-4 h-4 text-[#F7B928]" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold truncate">{item.label}</span>
                    {locked && item.unlockLevel && (
                      <span className="text-[10px] font-bold text-[#FFD866] shrink-0 tabular-nums">
                        سطح {formatPersianNumber(item.unlockLevel)}
                      </span>
                    )}
                    {item.id === 'operations' && fullFacilities > 0 && !locked && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9.5px] font-black tabular-nums">
                        {formatPersianNumber(fullFacilities)}
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10px] truncate ${
                      active ? 'text-[#0B1437]/80' : 'text-[#9FB2D8]'
                    }`}
                  >
                    {locked && item.unlockLevel
                      ? `در سطح ${formatPersianNumber(item.unlockLevel)} فرودگاه باز می‌شود`
                      : item.subFa}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Streamlined 4-Button Main Bottom Dock */}
      <nav className="flex items-center gap-1 p-1.5 rounded-2xl bg-[#0B1437]/94 border border-[#F7B928]/35 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.58)]">
        {PRIMARY_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const isBuildSpotlight = item.id === 'build' && highlightBuild && !active;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onSelectTab(active ? null : item.id);
              }}
              className={`relative h-11 px-3 sm:px-4 rounded-xl flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap shrink-0 transition ${
                active
                  ? 'btn-3d-gold !h-11 !px-3 sm:!px-4 !text-xs !border-b-[3px] !rounded-xl'
                  : isBuildSpotlight
                  ? 'btn-3d-cyan btn-3d-shimmer !h-11 !px-3 sm:!px-4 !text-xs !border-b-[3px] !rounded-xl ring-2 ring-[#FFE48A]/80'
                  : 'text-[#DCE6F5] hover:bg-[#172A6E]/85 active:translate-y-0.5'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
              {isBuildSpotlight && (
                <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg bg-[#F7B928] text-[#1A1002] text-[10px] font-black shadow-[0_6px_16px_rgba(247,185,40,0.45)] whitespace-nowrap">
                  ↓ اولین ساخت
                </span>
              )}
              {item.id === 'missions' && claimableMissions > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#20D4E6] text-[#0B1437] text-[10px] font-black flex items-center justify-center tabular-nums">
                  {formatPersianNumber(claimableMissions)}
                </span>
              )}
              {item.id === 'flights' && pendingClearances > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#F57B20] text-[#0B1437] text-[10px] font-black flex items-center justify-center tabular-nums">
                  {formatPersianNumber(pendingClearances)}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={`relative h-11 px-3 sm:px-4 rounded-xl flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap shrink-0 transition ${
            moreOpen || isMoreTabActive
              ? 'btn-3d-navy !h-11 !px-3 sm:!px-4 !text-xs !text-[#FFD866] !border-b-[3px] !rounded-xl'
              : 'text-[#DCE6F5] hover:bg-[#172A6E]/85 active:translate-y-0.5'
          }`}
        >
          <LayoutGrid className="w-4 h-4 shrink-0" />
          <span>بیشتر</span>
          {moreBadgeCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center tabular-nums">
              {formatPersianNumber(moreBadgeCount)}
            </span>
          )}
        </button>
      </nav>
    </div>
  );
};
