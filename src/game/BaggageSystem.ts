import { BaggageBatch, BaggageBatchStage, BaggageStage } from './types';

export const BAGGAGE_BATCH_STAGE_FA: Record<BaggageBatchStage, string> = {
  checkin_tag: 'برچسب‌زنی پذیرش',
  sorting: 'تفکیک بر اساس پرواز',
  cart_transfer: 'انتقال با گاری بار',
  loading: 'بارگیری روی هواپیما',
  loaded: 'تأیید و بارگیری‌شده',
  unloading: 'تخلیه از هواپیما',
  carousel: 'روی نوار نقاله تحویل',
  collected: 'تحویل مسافر شد',
};

export class BaggageSystem {
  public batches: BaggageBatch[] = [];
  private seq = 1;

  public reset(): void {
    this.batches = [];
    this.seq = 1;
  }

  public getSpeedMultiplier(baggageUpgradeLevel: number): number {
    return 1 + baggageUpgradeLevel * 0.35;
  }

  public getTaskDurationSeconds(baggageUnits: number, baggageUpgradeLevel: number): number {
    const base = 9.0 + baggageUnits * 0.055;
    return base / this.getSpeedMultiplier(baggageUpgradeLevel);
  }

  public getStageFromProgress(progress: number): BaggageStage {
    if (progress <= 0.01) return 'pending';
    if (progress < 0.34) return 'unloading';
    if (progress < 0.65) return 'sorting';
    if (progress < 0.99) return 'loading';
    return 'done';
  }

  public getStageLabelFa(stage: BaggageStage): string {
    switch (stage) {
      case 'pending':
        return 'در انتظار خودرو';
      case 'unloading':
        return 'تخلیه بار ورودی';
      case 'sorting':
        return 'تفکیک در سالن بار';
      case 'loading':
        return 'بارگیری پرواز خروجی';
      case 'done':
        return 'تکمیل شد';
    }
  }

  /**
   * Create a tracked departing baggage batch at check-in (prevents duplicates per flight).
   */
  public ensureDepartingBatch(
    flightId: string,
    flightNumber: string,
    units: number,
    simTime: number
  ): BaggageBatch {
    const existing = this.batches.find((b) => b.flightId === flightId && b.direction === 'departing');
    if (existing) return existing;
    const batch: BaggageBatch = {
      id: `bag_dep_${this.seq++}`,
      flightId,
      flightNumber,
      direction: 'departing',
      units: Math.max(1, Math.round(units)),
      stage: 'checkin_tag',
      progress: 0,
      carouselId: null,
      verified: false,
      createdAtSim: simTime,
    };
    this.batches.unshift(batch);
    if (this.batches.length > 36) this.batches.pop();
    return batch;
  }

  /**
   * Create a tracked arriving baggage batch only after aircraft arrival & parking are complete.
   */
  public ensureArrivingBatch(
    flightId: string,
    flightNumber: string,
    units: number,
    simTime: number,
    carouselIndex = 1
  ): BaggageBatch {
    const existing = this.batches.find((b) => b.flightId === flightId && b.direction === 'arriving');
    if (existing) return existing;
    const batch: BaggageBatch = {
      id: `bag_arr_${this.seq++}`,
      flightId,
      flightNumber,
      direction: 'arriving',
      units: Math.max(1, Math.round(units)),
      stage: 'unloading',
      progress: 0,
      carouselId: `C${(carouselIndex % 3) + 1}`,
      verified: false,
      createdAtSim: simTime,
    };
    this.batches.unshift(batch);
    if (this.batches.length > 36) this.batches.pop();
    return batch;
  }

  /**
   * Advance baggage batches tied to active parked aircraft (prevents premature load/unload).
   */
  public syncAircraftBaggage(
    flightId: string,
    flightNumber: string,
    units: number,
    overallProgress: number,
    isParkedAndReady: boolean,
    simTime: number
  ): { unloadedUnits: number; loadedUnits: number; verified: boolean } {
    if (!isParkedAndReady) {
      return { unloadedUnits: 0, loadedUnits: 0, verified: false };
    }

    const arr = this.ensureArrivingBatch(flightId, flightNumber, units, simTime, units % 3);
    const dep = this.ensureDepartingBatch(flightId, flightNumber, units, simTime);

    // Phase 1 (0..0.5): Unloading arriving baggage -> carousel -> collected
    const arrProg = Math.min(1, overallProgress / 0.52);
    arr.progress = Math.max(arr.progress, arrProg);
    if (arr.progress < 0.45) arr.stage = 'unloading';
    else if (arr.progress < 0.85) arr.stage = 'carousel';
    else {
      arr.stage = 'collected';
      arr.verified = true;
    }

    // Phase 2 (0.35..1.0): Departing baggage tagged -> sorting -> cart_transfer -> loading -> loaded (no duplicate loading!)
    if (overallProgress < 0.25) {
      dep.stage = 'checkin_tag';
      dep.progress = overallProgress / 0.25 * 0.2;
    } else if (overallProgress < 0.5) {
      dep.stage = 'sorting';
      dep.progress = 0.2 + ((overallProgress - 0.25) / 0.25) * 0.25;
    } else if (overallProgress < 0.72) {
      dep.stage = 'cart_transfer';
      dep.progress = 0.45 + ((overallProgress - 0.5) / 0.22) * 0.25;
    } else if (overallProgress < 0.99) {
      dep.stage = 'loading';
      dep.progress = 0.7 + ((overallProgress - 0.72) / 0.27) * 0.29;
    } else {
      dep.stage = 'loaded';
      dep.progress = 1;
      dep.verified = true;
    }

    return {
      unloadedUnits: Math.round(arr.units * arr.progress),
      loadedUnits: Math.round(dep.units * dep.progress),
      verified: arr.verified && dep.verified,
    };
  }

  public getBatchesForFlight(flightId: string): BaggageBatch[] {
    return this.batches.filter((b) => b.flightId === flightId);
  }

  public getActiveSummary(): {
    activeBatches: number;
    sorting: number;
    inTransit: number;
    carousel: number;
    completed: number;
  } {
    let sorting = 0;
    let inTransit = 0;
    let carousel = 0;
    let completed = 0;
    for (const b of this.batches) {
      if (b.stage === 'sorting' || b.stage === 'checkin_tag') sorting += 1;
      else if (b.stage === 'cart_transfer' || b.stage === 'loading' || b.stage === 'unloading') inTransit += 1;
      else if (b.stage === 'carousel') carousel += 1;
      else completed += 1;
    }
    return { activeBatches: this.batches.length - completed, sorting, inTransit, carousel, completed };
  }

  public exportBatches(): BaggageBatch[] {
    return this.batches.slice(0, 32).map((b) => ({ ...b }));
  }

  public loadBatches(saved: BaggageBatch[] | undefined): void {
    if (!Array.isArray(saved)) return;
    this.batches = saved.slice(0, 32).map((b) => ({ ...b }));
  }
}
