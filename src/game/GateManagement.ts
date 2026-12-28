import { createInitialGates } from './AirportMap';
import { AircraftCategory, Gate } from './types';

export class GateManagement {
  public gates: Gate[] = createInitialGates();

  public reset(): void {
    this.gates = createInitialGates();
  }

  public syncUnlocks(upgrades: Record<string, number>): void {
    for (const g of this.gates) {
      if (g.unlockUpgradeId) {
        g.unlocked = (upgrades[g.unlockUpgradeId] ?? 0) > 0;
      }
    }
  }

  public getById(id: string): Gate | undefined {
    return this.gates.find((g) => g.id === id);
  }

  public getUnlockedGates(): Gate[] {
    return this.gates.filter((g) => g.unlocked);
  }

  public getCompatibleFreeGates(category: AircraftCategory): Gate[] {
    return this.gates.filter(
      (g) => g.unlocked && !g.occupiedBy && !g.reservedBy && g.allowedCategories.includes(category)
    );
  }

  public reserve(gateId: string, aircraftId: string): boolean {
    const g = this.getById(gateId);
    if (!g || !g.unlocked) return false;
    if ((g.occupiedBy && g.occupiedBy !== aircraftId) || (g.reservedBy && g.reservedBy !== aircraftId)) {
      return false;
    }
    g.reservedBy = aircraftId;
    return true;
  }

  public markOccupied(gateId: string, aircraftId: string): void {
    const g = this.getById(gateId);
    if (!g) return;
    g.reservedBy = null;
    g.occupiedBy = aircraftId;
  }

  public release(aircraftId: string): void {
    for (const g of this.gates) {
      if (g.occupiedBy === aircraftId) g.occupiedBy = null;
      if (g.reservedBy === aircraftId) g.reservedBy = null;
    }
  }

  public updateJetbridges(dt: number, getAircraftDock: (aircraftId: string) => number): void {
    for (const g of this.gates) {
      const target = g.occupiedBy ? getAircraftDock(g.occupiedBy) : 0;
      const diff = target - g.jetbridgeExtension;
      g.jetbridgeExtension += diff * Math.min(1, dt * 3.5);
      if (Math.abs(g.jetbridgeExtension) < 0.01 && target === 0) g.jetbridgeExtension = 0;
    }
  }
}
