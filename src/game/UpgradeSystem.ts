import { UPGRADE_DEFS, UpgradeDef } from './types';

export class UpgradeSystem {
  public levels: Record<string, number> = {};

  public reset(): void {
    this.levels = {};
  }

  public load(data: Record<string, number>): void {
    this.levels = { ...data };
  }

  public getLevel(id: string): number {
    return this.levels[id] ?? 0;
  }

  public getDefs(): UpgradeDef[] {
    return UPGRADE_DEFS;
  }

  public getNextCost(def: UpgradeDef): number {
    const lvl = this.getLevel(def.id);
    return Math.round(def.cost * Math.pow(1.45, lvl));
  }

  public canPurchase(def: UpgradeDef, airportLevel: number, credits: number): boolean {
    const lvl = this.getLevel(def.id);
    if (lvl >= def.maxLevel) return false;
    if (airportLevel < def.levelRequired) return false;
    if (credits < this.getNextCost(def)) return false;
    return true;
  }

  public purchase(def: UpgradeDef): number {
    const nextLvl = this.getLevel(def.id) + 1;
    this.levels[def.id] = nextLvl;
    return nextLvl;
  }
}
