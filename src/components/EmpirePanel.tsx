import React, { useEffect, useState } from 'react';
import {
  Award,
  Bus,
  Globe2,
  Palette,
  Plane,
  Sparkles,
  TrainFront,
  Trophy,
  Users,
} from 'lucide-react';
import { EngineSnapshot } from '../game/GameEngine';
import {
  AIRCRAFT_SPECS,
  AircraftCategory,
  SEASONAL_EVENT_DEFS,
  STAFF_DEPT_DEFS,
  StaffDeptId,
  StaffShiftMode,
  TERMINAL_THEMES,
  TRANSIT_DEFS,
  TerminalThemeId,
  TransitLevels,
  WORLD_ROUTE_DEFS,
  formatPersianNumber,
} from '../game/types';

export interface EmpirePanelProps {
  snap: EngineSnapshot;
  onUpgradeStaff: (deptId: StaffDeptId) => void;
  onSetStaffShift: (deptId: StaffDeptId, mode: StaffShiftMode) => void;
  onUpgradeTransit: (id: keyof TransitLevels) => void;
  onSelectTheme: (themeId: TerminalThemeId) => void;
  onRenameRunway: (runwayId: string, name: string) => void;
  onSetTerminalName: (name: string) => void;
  onUpdateAirline: (patch: { name?: string; code?: string; primaryColor?: string; tailColor?: string }) => void;
  onBuyFleet: (cat: AircraftCategory) => void;
  onUnlockRoute: (routeId: string) => void;
  onStartSeasonal: (eventId?: string) => void;
}

type SubTab = 'staff' | 'airline' | 'transit' | 'style' | 'seasonal';

const FLEET_COST: Record<AircraftCategory, number> = {
  regional: 3800,
  narrow: 7200,
  medium: 12800,
  widebody: 21500,
};

const COLOR_PRESETS = ['#223B9E', '#0F766E', '#B91C1C', '#7C3AED', '#F7B928', '#F57B20', '#20D4E6', '#1E293B'];

export const EmpirePanel: React.FC<EmpirePanelProps> = ({
  snap,
  onUpgradeStaff,
  onSetStaffShift,
  onUpgradeTransit,
  onSelectTheme,
  onRenameRunway,
  onSetTerminalName,
  onUpdateAirline,
  onBuyFleet,
  onUnlockRoute,
  onStartSeasonal,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('staff');
  const [termDraft, setTermDraft] = useState(snap.customization.terminalName);
  const [airlineNameDraft, setAirlineNameDraft] = useState(snap.customAirline.name);
  const [airlineCodeDraft, setAirlineCodeDraft] = useState(snap.customAirline.code);

  useEffect(() => {
    setTermDraft(snap.customization.terminalName);
  }, [snap.customization.terminalName]);

  useEffect(() => {
    setAirlineNameDraft(snap.customAirline.name);
  }, [snap.customAirline.name]);

  useEffect(() => {
    setAirlineCodeDraft(snap.customAirline.code);
  }, [snap.customAirline.code]);

  const tabs: { id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'staff', label: 'پرسنل و شیفت', icon: Users },
    { id: 'airline', label: 'ایرلاین و مسیر', icon: Globe2 },
    { id: 'transit', label: 'حمل‌ونقل شهری', icon: TrainFront },
    { id: 'style', label: 'ظاهر و نام', icon: Palette },
    { id: 'seasonal', label: 'فصلی و جام‌ها', icon: Trophy },
  ];

  const activeSeasonDef = SEASONAL_EVENT_DEFS.find((e) => e.id === snap.activeSeasonal?.id);

  return (
    <div className="space-y-3">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 pb-2 border-b border-[#F4F7FC]/10">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`h-8 px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-bold transition border whitespace-nowrap ${
                active
                  ? 'bg-[#20D4E6] text-[#0B1437] border-[#20D4E6]'
                  : 'bg-[#101E56]/80 text-[#DCE6F5] border-[#F4F7FC]/15 hover:bg-[#192D7A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Staff & Shifts */}
      {subTab === 'staff' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {STAFF_DEPT_DEFS.map((def) => {
            const st = snap.staff[def.id];
            const cost = Math.round(def.baseCost * Math.pow(1.45, st.level - 1));
            const maxed = st.level >= def.maxLevel;
            const shiftMult = st.shiftMode === 'peak' ? 1.35 : st.shiftMode === 'economy' ? 0.72 : 1;
            const payroll = Math.round(def.basePayroll * st.level * shiftMult);
            return (
              <div
                key={def.id}
                className="rounded-xl p-3 bg-[#101E55]/85 border border-[#2E52CC]/35 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#F4F7FC]">{def.nameFa}</div>
                    <div className="text-[11px] text-[#AFC0E3] mt-0.5">{def.effectFa}</div>
                  </div>
                  <span className="text-[11px] font-bold text-[#FFD866] bg-[#1D2D6E] px-2 py-0.5 rounded-lg whitespace-nowrap tabular-nums">
                    سطح {formatPersianNumber(st.level)}/{formatPersianNumber(def.maxLevel)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-1 text-[10px]">
                  <span className="text-[#9FB2D8]">شیفت کاری:</span>
                  <div className="flex gap-1">
                    {(
                      [
                        { id: 'economy', label: 'اقتصادی' },
                        { id: 'balanced', label: 'متوازن' },
                        { id: 'peak', label: 'اوج (سریع)' },
                      ] as { id: StaffShiftMode; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSetStaffShift(def.id, m.id)}
                        className={`px-2 py-1 rounded-lg font-bold transition ${
                          st.shiftMode === m.id
                            ? 'bg-[#F7B928] text-[#0B1437]'
                            : 'bg-[#08102B]/70 text-[#AFC0E3] hover:bg-[#192D7A]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F4F7FC]/10">
                  <span className="text-[10px] text-[#F57B20] tabular-nums">
                    حقوق چرخه: {formatPersianNumber(payroll)}
                  </span>
                  <button
                    type="button"
                    disabled={maxed || snap.credits < cost}
                    onClick={() => onUpgradeStaff(def.id)}
                    className="h-8 px-3 rounded-lg bg-[#20D4E6] text-[#0B1437] text-[11px] font-extrabold disabled:opacity-40 whitespace-nowrap tabular-nums"
                  >
                    {maxed ? 'تکمیل' : `ارتقا (${formatPersianNumber(cost)})`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Airline & World Routes */}
      {subTab === 'airline' && (
        <div className="space-y-3">
          <div className="rounded-xl p-3 bg-[#101E55]/85 border border-[#F7B928]/35 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-extrabold text-[#FFD866] flex items-center gap-1.5">
                <Plane className="w-4 h-4" />
                <span>برند ایرلاین اختصاصی شما (+۴۵٪ پاداش پرواز)</span>
              </div>
              <div
                className="px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold text-white border border-white/25"
                style={{ backgroundColor: snap.customAirline.primaryColor }}
                dir="ltr"
              >
                {snap.customAirline.code}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={airlineNameDraft}
                onChange={(e) => setAirlineNameDraft(e.target.value)}
                placeholder="نام ایرلاین"
                className="h-8 px-2.5 rounded-lg bg-[#08102B] border border-[#F4F7FC]/20 text-xs text-[#F4F7FC]"
              />
              <input
                type="text"
                value={airlineCodeDraft}
                maxLength={3}
                onChange={(e) =>
                  setAirlineCodeDraft(
                    e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 3)
                  )
                }
                placeholder="کد ۳ حرفی"
                dir="ltr"
                className="h-8 px-2.5 rounded-lg bg-[#08102B] border border-[#F4F7FC]/20 text-xs text-[#F4F7FC] text-center font-display tracking-widest"
              />
              <button
                type="button"
                onClick={() => onUpdateAirline({ name: airlineNameDraft, code: airlineCodeDraft })}
                className="h-8 rounded-lg bg-[#F7B928] text-[#0B1437] text-xs font-extrabold"
              >
                ذخیره برند
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#AFC0E3]">
              <div className="flex items-center gap-1.5">
                <span>رنگ بدنه:</span>
                {COLOR_PRESETS.slice(0, 6).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c}
                    onClick={() => onUpdateAirline({ primaryColor: c })}
                    className={`w-5 h-5 rounded-full border-2 ${
                      snap.customAirline.primaryColor === c ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span>رنگ دم:</span>
                {COLOR_PRESETS.slice(2).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c}
                    onClick={() => onUpdateAirline({ tailColor: c })}
                    className={`w-5 h-5 rounded-full border-2 ${
                      snap.customAirline.tailColor === c ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Fleet Purchase */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['regional', 'narrow', 'medium', 'widebody'] as AircraftCategory[]).map((cat) => {
              const spec = AIRCRAFT_SPECS[cat];
              const count = snap.customAirline.fleet[cat] ?? 0;
              const cost = FLEET_COST[cat];
              return (
                <div
                  key={cat}
                  className="rounded-xl p-2.5 bg-[#0F1B4C]/85 border border-[#F4F7FC]/12 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[11px] font-bold text-[#F4F7FC]">{spec.nameFa}</div>
                    <div className="text-[10px] text-[#20D4E6] tabular-nums mt-0.5">
                      موجود: {formatPersianNumber(count)} فروند
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={snap.credits < cost}
                    onClick={() => onBuyFleet(cat)}
                    className="h-7 rounded-lg bg-[#223B9E] hover:bg-[#2E52CC] text-[#FFD866] text-[10px] font-extrabold disabled:opacity-40 tabular-nums"
                  >
                    خرید ({formatPersianNumber(cost)})
                  </button>
                </div>
              );
            })}
          </div>

          {/* World Routes */}
          <div>
            <div className="text-xs font-bold text-[#AFC0E3] mb-1.5">مسیرهای پروازی بین‌المللی</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {WORLD_ROUTE_DEFS.map((rt) => {
                const opened = snap.customAirline.unlockedRoutes.includes(rt.id);
                return (
                  <div
                    key={rt.id}
                    className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-2 ${
                      opened
                        ? 'bg-[#0B3A3D]/55 border-[#20D4E6]/45'
                        : 'bg-[#0F1B4C]/80 border-[#F4F7FC]/10'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-[#F4F7FC]">
                        تهران ⇄ {rt.cityFa} <span className="text-[10px] text-[#9FB2D8]">({rt.countryFa})</span>
                      </div>
                      <div className="text-[10px] text-[#20D4E6] tabular-nums">
                        {formatPersianNumber(rt.distanceKm)} کیلومتر · پاداش +{formatPersianNumber(rt.bonusPerFlight)}
                      </div>
                    </div>
                    {opened ? (
                      <span className="text-[10px] font-extrabold text-[#34D399]">فعال</span>
                    ) : (
                      <button
                        type="button"
                        disabled={snap.credits < rt.openCost}
                        onClick={() => onUnlockRoute(rt.id)}
                        className="h-7 px-2.5 rounded-lg bg-[#F7B928] text-[#0B1437] text-[10px] font-extrabold disabled:opacity-40 tabular-nums whitespace-nowrap"
                      >
                        افتتاح ({formatPersianNumber(rt.openCost)})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* City Transit Links */}
      {subTab === 'transit' && (
        <div className="space-y-2.5">
          {TRANSIT_DEFS.map((def) => {
            const lvl = snap.transitLevels[def.id];
            const cost = Math.round(def.baseCost * Math.pow(1.55, lvl));
            const maxed = lvl >= def.maxLevel;
            return (
              <div
                key={def.id}
                className="rounded-xl p-3 bg-[#101E55]/85 border border-[#20D4E6]/30 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#19307D] flex items-center justify-center text-[#20D4E6] shrink-0">
                    {def.id === 'metro' ? <TrainFront className="w-5 h-5" /> : <Bus className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-[#F4F7FC] flex items-center gap-2">
                      <span>{def.nameFa}</span>
                      <span className="text-[10px] text-[#FFD866] tabular-nums">
                        سطح {formatPersianNumber(lvl)}/{formatPersianNumber(def.maxLevel)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#AFC0E3] mt-0.5">{def.descFa}</div>
                    <div className="text-[10px] text-[#34D399] mt-0.5 tabular-nums">
                      درآمد فعلی: +{formatPersianNumber(lvl * def.revenuePerPax)} اعتبار به ازای هر مسافر
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={maxed || snap.credits < cost}
                  onClick={() => onUpgradeTransit(def.id)}
                  className="h-8 px-3.5 rounded-xl bg-gradient-to-l from-[#14A6BE] to-[#20D4E6] text-[#0B1437] text-xs font-extrabold disabled:opacity-40 tabular-nums whitespace-nowrap"
                >
                  {maxed ? 'تکمیل شده' : `توسعه (${formatPersianNumber(cost)})`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Customization & Naming */}
      {subTab === 'style' && (
        <div className="space-y-3">
          <div>
            <div className="text-xs font-bold text-[#AFC0E3] mb-1.5">طرح معماری و رنگ ترمینال</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TERMINAL_THEMES.map((t) => {
                const unlocked = snap.customization.unlockedThemes.includes(t.id);
                const active = snap.customization.terminalTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTheme(t.id)}
                    disabled={!unlocked && snap.credits < t.unlockCost}
                    className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 text-right transition disabled:opacity-45 ${
                      active
                        ? 'bg-[#1A2E75] border-[#F7B928]'
                        : 'bg-[#0F1B4C]/85 border-[#F4F7FC]/15 hover:border-[#20D4E6]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-1 space-x-reverse">
                        <span className="w-5 h-5 rounded-full border border-white/30" style={{ backgroundColor: t.podiumTop }} />
                        <span className="w-5 h-5 rounded-full border border-white/30" style={{ backgroundColor: t.trim }} />
                        <span className="w-5 h-5 rounded-full border border-white/30" style={{ backgroundColor: t.glassTint }} />
                      </div>
                      <span className="text-xs font-bold text-[#F4F7FC]">{t.nameFa}</span>
                    </div>
                    <span className="text-[10px] font-extrabold whitespace-nowrap tabular-nums text-[#FFD866]">
                      {active ? 'فعال' : unlocked ? 'انتخاب' : formatPersianNumber(t.unlockCost)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl p-3 bg-[#101E55]/85 border border-[#F4F7FC]/12 space-y-2">
            <div className="text-xs font-bold text-[#AFC0E3]">نام‌گذاری ترمینال و باندها</div>
            <div className="flex gap-2">
              <input
                type="text"
                value={termDraft}
                onChange={(e) => setTermDraft(e.target.value)}
                className="flex-1 h-8 px-2.5 rounded-lg bg-[#08102B] border border-[#F4F7FC]/20 text-xs text-[#F4F7FC]"
              />
              <button
                type="button"
                onClick={() => onSetTerminalName(termDraft)}
                className="h-8 px-3 rounded-lg bg-[#20D4E6] text-[#0B1437] text-xs font-extrabold whitespace-nowrap"
              >
                ثبت نام
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
              {snap.runways
                .filter((r) => r.unlocked)
                .map((r) => (
                  <RunwayRenameRow
                    key={r.id}
                    runwayId={r.id}
                    currentLabel={snap.customization.runwayNames[r.id] ?? r.label}
                    onSave={onRenameRunway}
                  />
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Seasonal Events & Trophy Cabinet */}
      {subTab === 'seasonal' && (
        <div className="space-y-3">
          {activeSeasonDef && snap.activeSeasonal && (
            <div
              className="rounded-xl p-3.5 border bg-[#101E55]/90 space-y-2"
              style={{ borderColor: `${activeSeasonDef.accent}70` }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-[#F4F7FC] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" style={{ color: activeSeasonDef.accent }} />
                    <span>{activeSeasonDef.titleFa}</span>
                  </div>
                  <div className="text-[11px] text-[#CBD6EC] mt-0.5">{activeSeasonDef.descFa}</div>
                </div>
                <span className="text-[11px] font-bold text-[#FFD866] whitespace-nowrap tabular-nums">
                  +{formatPersianNumber(activeSeasonDef.bonusPct)}٪ پاداش
                </span>
              </div>
              <div className="h-2 bg-[#08102B] rounded-full overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((snap.activeSeasonal.progress / activeSeasonDef.targetFlights) * 100))}%`,
                    backgroundColor: activeSeasonDef.accent,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#AFC0E3] tabular-nums">
                <span>
                  پیشرفت: {formatPersianNumber(snap.activeSeasonal.progress)} /{' '}
                  {formatPersianNumber(activeSeasonDef.targetFlights)} پرواز
                </span>
                <span>
                  {snap.trophies.includes(activeSeasonDef.id)
                    ? `تکرار: +${formatPersianNumber(Math.round(activeSeasonDef.rewardCredits * 0.35))} اعتبار`
                    : `جایزه: +${formatPersianNumber(activeSeasonDef.rewardCredits)} اعتبار · ${formatPersianNumber(activeSeasonDef.rewardGems)} الماس`}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {SEASONAL_EVENT_DEFS.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onStartSeasonal(ev.id)}
                className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border transition ${
                  snap.activeSeasonal?.id === ev.id
                    ? 'bg-[#F7B928] text-[#0B1437] border-[#F7B928]'
                    : 'bg-[#0F1B4C] text-[#DCE6F5] border-[#F4F7FC]/15 hover:border-[#20D4E6]'
                }`}
              >
                {ev.titleFa}
              </button>
            ))}
          </div>

          <div>
            <div className="text-xs font-bold text-[#FFD866] mb-1.5 flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              <span>ویترین جام‌ها و مدال‌های فصلی ({formatPersianNumber(snap.trophies.length)}/{formatPersianNumber(SEASONAL_EVENT_DEFS.length)})</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SEASONAL_EVENT_DEFS.map((ev) => {
                const earned = snap.trophies.includes(ev.id);
                return (
                  <div
                    key={ev.id}
                    className={`rounded-xl p-2.5 border text-center ${
                      earned
                        ? 'bg-[#2A2210]/80 border-[#F7B928]/60'
                        : 'bg-[#0A1335]/70 border-[#F4F7FC]/10 opacity-55'
                    }`}
                  >
                    <Trophy
                      className="w-6 h-6 mx-auto mb-1"
                      style={{ color: earned ? ev.accent : '#64748B' }}
                    />
                    <div className="text-[11px] font-bold text-[#F4F7FC]">{ev.trophyNameFa}</div>
                    <div className="text-[10px] text-[#AFC0E3] mt-0.5">
                      {earned ? 'کسب‌شده' : 'قفل'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const RunwayRenameRow: React.FC<{
  runwayId: string;
  currentLabel: string;
  onSave: (id: string, name: string) => void;
}> = ({ runwayId, currentLabel, onSave }) => {
  const [val, setVal] = useState(currentLabel);
  useEffect(() => {
    setVal(currentLabel);
  }, [currentLabel]);
  return (
    <div className="flex gap-1.5">
      <input
        type="text"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        className="flex-1 min-w-0 h-7 px-2 rounded-lg bg-[#08102B] border border-[#F4F7FC]/20 text-[11px] text-[#F4F7FC]"
      />
      <button
        type="button"
        onClick={() => onSave(runwayId, val)}
        className="h-7 px-2 rounded-lg bg-[#1A2D70] hover:bg-[#223B9E] text-[10px] font-bold text-[#FFD866] whitespace-nowrap"
      >
        تغییر
      </button>
    </div>
  );
};
