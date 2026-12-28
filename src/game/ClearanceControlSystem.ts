import {
  Aircraft,
  ClearanceKind,
  ClearanceRequest,
  ClearanceStatus,
  FlightControlMode,
  ManualClearancePrefs,
} from './types';

export const CLEARANCE_STATUS_LABEL_FA: Record<ClearanceStatus, string> = {
  requested: 'درخواست جدید',
  pending_approval: 'در انتظار تأیید',
  approved: 'تأیید شده',
  rejected: 'رد شده',
  on_hold: 'در انتظار (HOLD)',
  approaching: 'در حال تقرب',
  landing: 'در حال فرود',
  taxiing: 'در حال تاکسی',
  parked: 'پارک‌شده در گیت',
  awaiting_departure: 'در انتظار مجوز خروج',
  authorized: 'مجوز صادر شد',
  departing: 'در حال خروج',
  completed: 'تکمیل شده',
};

export const FLIGHT_CONTROL_MODE_META: Record<
  FlightControlMode,
  { labelFa: string; shortFa: string; descFa: string }
> = {
  auto: {
    labelFa: 'تمام‌خودکار (AI)',
    shortFa: 'خودکار',
    descFa: 'هوش مصنوعی تمام مجوزهای عادی ورود، باند و خروج را مدیریت می‌کند و فقط موارد بحرانی را اطلاع می‌دهد.',
  },
  semi_auto: {
    labelFa: 'نیمه‌خودکار (پیش‌فرض)',
    shortFa: 'نیمه‌خودکار',
    descFa: 'روتین‌های مسافری و خدماتی خودکار است؛ اما تأیید پروازهای ورودی و مجوز خروج با تصمیم شماست.',
  },
  manual: {
    labelFa: 'تمام‌دستی (حرفه‌ای)',
    shortFa: 'دستی',
    descFa: 'کنترل کامل تخصیص باند، گیت، ورود به تاکسی‌وی/باند و مجوز برخاست در اختیار شماست.',
  },
};

export class ClearanceControlSystem {
  public mode: FlightControlMode = 'semi_auto';
  public prefs: ManualClearancePrefs = {
    requireArrivalApproval: true,
    requireRunwayApproval: false,
    requireDepartureApproval: true,
  };
  public pending: ClearanceRequest[] = [];
  public history: ClearanceRequest[] = [];
  private seq = 1;

  public reset(): void {
    this.pending = [];
    this.history = [];
    this.seq = 1;
  }

  public setMode(mode: FlightControlMode): void {
    this.mode = mode;
    if (mode === 'auto') {
      this.prefs = {
        requireArrivalApproval: false,
        requireRunwayApproval: false,
        requireDepartureApproval: false,
      };
    } else if (mode === 'semi_auto') {
      this.prefs = {
        requireArrivalApproval: true,
        requireRunwayApproval: false,
        requireDepartureApproval: true,
      };
    } else {
      this.prefs = {
        requireArrivalApproval: true,
        requireRunwayApproval: true,
        requireDepartureApproval: true,
      };
    }
  }

  public updatePrefs(partial: Partial<ManualClearancePrefs>): void {
    this.prefs = { ...this.prefs, ...partial };
  }

  public requiresApproval(kind: ClearanceKind): boolean {
    if (this.mode === 'auto') return false;
    if (this.mode === 'manual') return true;
    if (kind === 'arrival_request') return this.prefs.requireArrivalApproval;
    if (kind === 'runway_access') return this.prefs.requireRunwayApproval;
    return this.prefs.requireDepartureApproval;
  }

  public hasPendingForAircraft(aircraftId: string, kind: ClearanceKind): boolean {
    return this.pending.some(
      (r) =>
        r.aircraftId === aircraftId &&
        r.kind === kind &&
        (r.status === 'pending_approval' || r.status === 'on_hold' || r.status === 'requested')
    );
  }

  public getPendingById(requestId: string): ClearanceRequest | undefined {
    return this.pending.find((r) => r.id === requestId);
  }

  public getPendingForAircraft(aircraftId: string, kind?: ClearanceKind): ClearanceRequest | undefined {
    return this.pending.find((r) => r.aircraftId === aircraftId && (!kind || r.kind === kind));
  }

  public ensureRequest(
    ac: Aircraft,
    kind: ClearanceKind,
    simTime: number,
    suggestedGateId: string | null,
    suggestedRunwayId: string | null
  ): ClearanceRequest {
    const existing = this.pending.find((r) => r.aircraftId === ac.id && r.kind === kind);
    if (existing) {
      existing.suggestedGateId = suggestedGateId ?? existing.suggestedGateId;
      existing.suggestedRunwayId = suggestedRunwayId ?? existing.suggestedRunwayId;
      existing.servicesCompleted =
        ac.services.cabin >= 1 && ac.services.refuel >= 1 && !ac.maintenanceInProgress;
      existing.boardingCompleted = ac.services.passengers_in >= 1;
      existing.baggageCompleted = ac.services.baggage >= 1;
      return existing;
    }

    const req: ClearanceRequest = {
      id: `clr_${this.seq++}_${ac.id}`,
      kind,
      aircraftId: ac.id,
      flightNumber: ac.flightNumber,
      airlineNameFa: ac.livery.nameFa,
      category: ac.category,
      originFa: ac.originFa,
      destinationFa: ac.destinationFa,
      passengers: ac.passengers,
      requestedAtSim: simTime,
      suggestedGateId,
      suggestedRunwayId,
      status: 'pending_approval',
      reasonFa: null,
      decidedAtSim: null,
      decidedBy: null,
      servicesCompleted:
        ac.services.cabin >= 1 && ac.services.refuel >= 1 && !ac.maintenanceInProgress,
      boardingCompleted: ac.services.passengers_in >= 1,
      baggageCompleted: ac.services.baggage >= 1,
    };
    this.pending.unshift(req);
    if (this.pending.length > 24) this.pending.pop();
    return req;
  }

  public syncSuggestions(
    aircraftId: string,
    suggestedGateId: string | null,
    suggestedRunwayId: string | null,
    ac: Aircraft
  ): void {
    for (const r of this.pending) {
      if (r.aircraftId !== aircraftId) continue;
      if (!r.suggestedGateId && suggestedGateId) r.suggestedGateId = suggestedGateId;
      if (!r.suggestedRunwayId && suggestedRunwayId) r.suggestedRunwayId = suggestedRunwayId;
      r.servicesCompleted =
        ac.services.cabin >= 1 && ac.services.refuel >= 1 && !ac.maintenanceInProgress;
      r.boardingCompleted = ac.services.passengers_in >= 1;
      r.baggageCompleted = ac.services.baggage >= 1;
    }
  }

  public resolveRequest(
    requestId: string,
    status: 'approved' | 'rejected' | 'authorized' | 'completed',
    decidedBy: 'player' | 'auto',
    simTime: number,
    reasonFa: string | null = null
  ): ClearanceRequest | null {
    const idx = this.pending.findIndex((r) => r.id === requestId);
    if (idx < 0) return null;
    const req = this.pending[idx];
    req.status = status;
    req.decidedBy = decidedBy;
    req.decidedAtSim = simTime;
    if (reasonFa) req.reasonFa = reasonFa;
    this.pending.splice(idx, 1);
    this.history.unshift(req);
    if (this.history.length > 40) this.history.pop();
    return req;
  }

  public resolveForAircraft(
    aircraftId: string,
    kind: ClearanceKind,
    status: 'approved' | 'rejected' | 'authorized' | 'completed',
    decidedBy: 'player' | 'auto',
    simTime: number,
    reasonFa: string | null = null
  ): void {
    const req = this.pending.find((r) => r.aircraftId === aircraftId && r.kind === kind);
    if (req) {
      this.resolveRequest(req.id, status, decidedBy, simTime, reasonFa);
    }
  }

  public setHold(requestId: string, hold: boolean, reasonFa?: string): ClearanceRequest | null {
    const req = this.pending.find((r) => r.id === requestId);
    if (!req) return null;
    req.status = hold ? 'on_hold' : 'pending_approval';
    req.reasonFa = hold ? reasonFa ?? 'نگهداری موقت توسط برج مراقبت' : null;
    return req;
  }

  public pruneMissingAircraft(validIds: Set<string>): void {
    for (let i = this.pending.length - 1; i >= 0; i--) {
      if (!validIds.has(this.pending[i].aircraftId)) {
        this.pending.splice(i, 1);
      }
    }
  }

  public getPendingCounts(): { total: number; arrival: number; runway: number; departure: number } {
    let arrival = 0;
    let runway = 0;
    let departure = 0;
    for (const r of this.pending) {
      if (r.kind === 'arrival_request') arrival += 1;
      else if (r.kind === 'runway_access') runway += 1;
      else departure += 1;
    }
    return { total: this.pending.length, arrival, runway, departure };
  }

  public exportState(): {
    mode: FlightControlMode;
    prefs: ManualClearancePrefs;
    pending: ClearanceRequest[];
    history: ClearanceRequest[];
  } {
    return {
      mode: this.mode,
      prefs: { ...this.prefs },
      pending: this.pending.map((r) => ({ ...r })),
      history: this.history.slice(0, 40).map((r) => ({ ...r })),
    };
  }

  public loadState(data: {
    mode?: FlightControlMode;
    prefs?: ManualClearancePrefs;
    pending?: ClearanceRequest[];
    history?: ClearanceRequest[];
  }): void {
    if (data.mode) this.mode = data.mode;
    if (data.prefs) this.prefs = { ...this.prefs, ...data.prefs };
    if (Array.isArray(data.pending)) this.pending = data.pending.map((r) => ({ ...r }));
    if (Array.isArray(data.history)) this.history = data.history.slice(0, 40).map((r) => ({ ...r }));
  }
}
