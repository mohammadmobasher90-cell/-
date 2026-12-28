import React from 'react';
import { Cloud, CloudOff, HardDrive, Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import { SaveSyncStatus } from '../game/types';

interface SaveStatusBadgeProps {
  status: SaveSyncStatus;
  onRetry?: () => void;
  compact?: boolean;
}

export const SaveStatusBadge: React.FC<SaveStatusBadgeProps> = ({
  status,
  onRetry,
  compact = false,
}) => {
  if (status === 'idle') return null;

  const config =
    status === 'saving'
      ? {
          label: 'در حال ذخیره...',
          cls: 'text-[#20D4E6] border-[#20D4E6]/35 bg-[#0B1437]/80',
          icon: <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />,
        }
      : status === 'local_only'
      ? {
          label: 'آفلاین · روی دستگاه',
          cls: 'text-[#6EE7B7] border-[#34D399]/30 bg-[#0B1437]/80',
          icon: <HardDrive className="w-3.5 h-3.5 shrink-0" />,
        }
      : status === 'saved'
      ? {
          label: 'ذخیره شد',
          cls: 'text-[#6EE7B7] border-[#34D399]/30 bg-[#0B1437]/80',
          icon: <Cloud className="w-3.5 h-3.5 shrink-0" />,
        }
      : status === 'offline'
      ? {
          label: 'آفلاین — ذخیره محلی',
          cls: 'text-[#FFD866] border-[#F7B928]/35 bg-[#2A1F0D]/85',
          icon: <CloudOff className="w-3.5 h-3.5 shrink-0" />,
        }
      : {
          label: 'خطای ذخیره',
          cls: 'text-[#FDBA74] border-[#F57B20]/45 bg-[#3D1B2A]/85',
          icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
        };

  return (
    <button
      type="button"
      onClick={onRetry}
      title={
        status === 'local_only'
          ? 'بازی کاملاً آفلاین است و پیشرفت شما به‌صورت اختصاصی روی همین دستگاه ذخیره می‌شود'
          : 'وضعیت ذخیره‌سازی بازی'
      }
      className={`h-7 px-2 rounded-lg border flex items-center gap-1.5 text-[10px] font-bold whitespace-nowrap transition ${config.cls}`}
    >
      {config.icon}
      <span className={compact ? 'hidden md:inline' : ''}>{config.label}</span>
      {(status === 'error' || status === 'offline') && onRetry && (
        <RefreshCw className="w-3 h-3 opacity-80" />
      )}
    </button>
  );
};
