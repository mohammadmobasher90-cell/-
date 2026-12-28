import { createInitialRunways } from './AirportMap';
import {
  AircraftCategory,
  RUNWAY_CATEGORY_DEFS,
  Runway,
  RunwayAssignmentMode,
  RunwayOverrideState,
} from './types';

export class RunwaySystem {
  public runways: Runway[] = createInitialRunways();

  public reset(): void {
    this.runways = createInitialRunways();
  }

  public loadCustomAndOverrides(
    customRunways?: Runway[],
    overrides?: RunwayOverrideState[]
  ): void {
    const base = createInitialRunways();
    if (overrides && overrides.length > 0) {
      for (const ov of overrides) {
        const target = base.find((r) => r.id === ov.id);
        if (!target) continue;
        if (typeof ov.xStart === 'number') target.xStart = ov.xStart;
        if (typeof ov.xEnd === 'number') target.xEnd = ov.xEnd;
        if (typeof ov.yStart === 'number') target.yStart = ov.yStart;
        if (typeof ov.yEnd === 'number') target.yEnd = ov.yEnd;
        if (ov.surface) target.surface = ov.surface;
        if (typeof ov.lightingLevel === 'number') target.lightingLevel = ov.lightingLevel;
        if (ov.assignmentMode) target.assignmentMode = ov.assignmentMode;
        if (typeof ov.closedForMaintenance === 'boolean') {
          target.closedForMaintenance = ov.closedForMaintenance;
        }
      }
    }
    const customs = (customRunways ?? []).map((r) => ({
      ...r,
      occupiedBy: null,
      operation: null,
      unlocked: true,
      customBuilt: true,
    }));
    this.runways = [...base, ...customs];
  }

  public exportCustomRunways(): Runway[] {
    return this.runways
      .filter((r) => r.customBuilt)
      .map((r) => ({ ...r, occupiedBy: null, operation: null }));
  }

  public exportOverrides(): RunwayOverrideState[] {
    return this.runways
      .filter((r) => !r.customBuilt)
      .map((r) => ({
        id: r.id,
        xStart: r.xStart,
        xEnd: r.xEnd,
        yStart: r.yStart,
        yEnd: r.yEnd,
        surface: r.surface,
        lightingLevel: r.lightingLevel,
        assignmentMode: r.assignmentMode,
        closedForMaintenance: r.closedForMaintenance,
      }));
  }

  public addCustomRunway(runway: Runway): void {
    this.runways.push(runway);
  }

  public syncUnlocks(upgrades: Record<string, number>): void {
    for (const r of this.runways) {
      if (r.customBuilt) {
        r.unlocked = true;
      } else if (r.unlockUpgradeId) {
        r.unlocked = (upgrades[r.unlockUpgradeId] ?? 0) > 0;
      }
    }
  }

  public getUnlockedRunways(): Runway[] {
    return this.runways.filter((r) => r.unlocked);
  }

  public getById(id: string): Runway | undefined {
    return this.runways.find((r) => r.id === id);
  }

  public supportsCategory(runway: Runway, cat?: AircraftCategory): boolean {
    if (!cat) return true;
    const rCat = runway.category ?? 'international';
    const def = RUNWAY_CATEGORY_DEFS.find((d) => d.category === rCat);
    return def ? def.allowedCategories.includes(cat) : true;
  }

  public supportsOperation(runway: Runway, op?: 'landing' | 'takeoff'): boolean {
    if (!op) return true;
    const mode: RunwayAssignmentMode = runway.assignmentMode ?? 'both';
    return mode === 'both' || mode === op;
  }

  public findFreeRunway(op?: 'landing' | 'takeoff', category?: AircraftCategory): Runway | undefined {
    return this.runways.find(
      (r) =>
        r.unlocked &&
        !r.closedForMaintenance &&
        !r.occupiedBy &&
        this.supportsOperation(r, op) &&
        this.supportsCategory(r, category)
    );
  }

  public reserve(runwayId: string, aircraftId: string, operation: 'landing' | 'takeoff'): boolean {
    const r = this.getById(runwayId);
    if (!r || !r.unlocked || r.closedForMaintenance) return false;
    if (r.occupiedBy && r.occupiedBy !== aircraftId) return false;
    r.occupiedBy = aircraftId;
    r.operation = operation;
    return true;
  }

  public release(aircraftId: string): void {
    for (const r of this.runways) {
      if (r.occupiedBy === aircraftId) {
        r.occupiedBy = null;
        r.operation = null;
      }
    }
  }

  public getRunwayRect(r: Runway, margin = 0): { x: number; y: number; w: number; h: number } {
    if (r.orientation === 'NS') {
      const xc = r.xCenter ?? r.xStart;
      const ys = r.yStart ?? r.y;
      const ye = r.yEnd ?? r.y + 18;
      return {
        x: xc - 1.4 - margin,
        y: ys - 1.2 - margin,
        w: 2.8 + margin * 2,
        h: ye - ys + 2.4 + margin * 2,
      };
    }
    return {
      x: r.xStart - 1.2 - margin,
      y: r.y - 1.4 - margin,
      w: r.xEnd - r.xStart + 2.4 + margin * 2,
      h: 2.8 + margin * 2,
    };
  }

  public getRunwayLengthTiles(r: Runway): number {
    if (r.orientation === 'NS') {
      return Math.round((r.yEnd ?? r.y + 18) - (r.yStart ?? r.y));
    }
    return Math.round(r.xEnd - r.xStart);
  }
}
