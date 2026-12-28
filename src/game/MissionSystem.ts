import { GameStats, MISSION_DEFS, MissionDef } from './types';

export class MissionSystem {
  public claimed: Set<string> = new Set();

  public reset(): void {
    this.claimed.clear();
  }

  public load(ids: string[]): void {
    this.claimed = new Set(ids);
  }

  public toArray(): string[] {
    return Array.from(this.claimed);
  }

  public getProgressValue(def: MissionDef, stats: GameStats): number {
    switch (def.metric) {
      case 'arrivals_received':
        return stats.arrivalsReceived;
      case 'gates_assigned':
        return stats.gatesAssigned;
      case 'passengers_handled':
        return stats.passengersHandled;
      case 'aircraft_refueled':
        return stats.aircraftRefueled;
      case 'departures_completed':
        return stats.departuresCompleted;
      case 'credits_earned':
        return stats.creditsEarned;
      case 'upgrades_purchased':
        return stats.upgradesPurchased;
      case 'ontime_flights':
        return stats.onTimeFlights;
      case 'maintenance_completed':
        return stats.maintenanceCompleted;
      case 'cargo_tons':
        return stats.cargoTonsHandled;
      case 'daily_profit':
        return stats.bestDailyProfit;
    }
  }

  public isComplete(def: MissionDef, stats: GameStats): boolean {
    return this.getProgressValue(def, stats) >= def.target;
  }

  public isClaimable(def: MissionDef, stats: GameStats): boolean {
    return this.isComplete(def, stats) && !this.claimed.has(def.id);
  }

  public claim(id: string, stats: GameStats): MissionDef | null {
    const def = MISSION_DEFS.find((m) => m.id === id);
    if (!def || !this.isClaimable(def, stats)) return null;
    this.claimed.add(id);
    return def;
  }

  public getClaimableCount(stats: GameStats): number {
    return MISSION_DEFS.filter((m) => this.isClaimable(m, stats)).length;
  }

  public getAllDefs(): MissionDef[] {
    return MISSION_DEFS;
  }
}
