import {
  AIRCRAFT_SPECS,
  Aircraft,
  DailyFinance,
  EconomyTransaction,
  INITIAL_CREDITS,
  getSimDay,
} from './types';

export class EconomySystem {
  public credits: number = INITIAL_CREDITS;
  public ledger: EconomyTransaction[] = [];
  public daily: DailyFinance = {
    day: 1,
    revenue: 0,
    expenses: 0,
    profit: 0,
    flightsCompleted: 0,
    onTimeFlights: 0,
  };

  public reset(startingCredits = INITIAL_CREDITS): void {
    this.credits = startingCredits;
    this.ledger = [];
    this.daily = {
      day: 1,
      revenue: 0,
      expenses: 0,
      profit: 0,
      flightsCompleted: 0,
      onTimeFlights: 0,
    };
  }

  public syncDay(simTime: number): void {
    const day = getSimDay(simTime);
    if (day !== this.daily.day) {
      this.daily = {
        day,
        revenue: 0,
        expenses: 0,
        profit: 0,
        flightsCompleted: 0,
        onTimeFlights: 0,
      };
    }
  }

  public canAfford(cost: number): boolean {
    return this.credits >= cost;
  }

  public spend(cost: number): boolean {
    if (this.credits < cost) return false;
    this.credits -= Math.round(cost);
    return true;
  }

  public addCredits(amount: number): void {
    this.credits += Math.round(amount);
  }

  public settleFlight(
    aircraft: Aircraft,
    upgrades: Record<string, number>,
    simTime: number,
    delayPenaltyMult = 1.0
  ): EconomyTransaction {
    this.syncDay(simTime);
    const spec = AIRCRAFT_SPECS[aircraft.category];
    const fuelLevel = upgrades['fuel_farm'] ?? 0;
    const hangarLevel = upgrades['hangar'] ?? 0;
    const parkingLevel = upgrades['parking_garage'] ?? 0;
    const cargoLevel = upgrades['cargo_terminal'] ?? 0;
    const termLevel = upgrades['terminal_wing'] ?? 0;
    const dutyFreeLevel = upgrades['duty_free'] ?? 0;
    const cafeLevel = upgrades['cafe_lounge'] ?? 0;
    const vipLevel = upgrades['vip_lounge'] ?? 0;

    const delayed = aircraft.delaySeconds > 22;
    const satMultiplier = 0.45 + (aircraft.satisfaction / 100) * 0.72;
    const ticketRevenue = Math.round(aircraft.passengers * spec.baseTicketPrice * satMultiplier);
    const passengerServiceRevenue = Math.round(
      aircraft.passengers * (2.5 + termLevel * 1.8 + dutyFreeLevel * 4.5 + cafeLevel * 3)
    );
    const cargoUnitRate = (cargoLevel > 0 ? 75 + cargoLevel * 12 : 28) * (aircraft.isCargo ? 1.85 : 1);
    const cargoRevenue = Math.round(aircraft.cargoTons * cargoUnitRate);
    const landingFee = spec.landingFee;
    const priorityBonus = aircraft.priority && !delayed ? 180 : 0;
    const vipBonus = vipLevel > 0 && aircraft.category !== 'regional' ? vipLevel * 220 : 0;
    const specialBonus =
      aircraft.specialTag === 'emergency' ? 1450 : aircraft.specialTag === 'vip' ? 920 : 0;
    const bonusRevenue = (parkingLevel > 0 ? 140 : 0) + priorityBonus + vipBonus + specialBonus;

    const fuelDiscount = Math.max(0.62, 1 - fuelLevel * 0.1);
    const fuelCost = Math.round(spec.fuelLiters * 0.46 * fuelDiscount);
    const serviceCost = spec.serviceCost;
    const maintenanceDiscount = hangarLevel > 0 ? 0.8 : 1.0;
    const maintenanceCost = Math.round((spec.landingFee * 0.55 + 220) * maintenanceDiscount);
    const upkeepCost = 260 + Object.values(upgrades).reduce((a, b) => a + b * 65, 0);

    // Real penalties: delay fines (mitigated by ATC staff!) + safety fine for dispatching poorly maintained aircraft
    const delayPenalty = delayed
      ? Math.min(1800, Math.round((aircraft.delaySeconds - 22) * 18 * Math.max(0.35, delayPenaltyMult)))
      : 0;
    const safetyFine = aircraft.maintenanceCondition < 60 ? 650 : 0;

    const totalRevenue = ticketRevenue + passengerServiceRevenue + cargoRevenue + landingFee + bonusRevenue;
    const totalExpenses = fuelCost + serviceCost + maintenanceCost + upkeepCost + delayPenalty + safetyFine;
    const netProfit = totalRevenue - totalExpenses;

    this.credits += netProfit;

    this.daily.revenue += totalRevenue;
    this.daily.expenses += totalExpenses;
    this.daily.profit += netProfit;
    this.daily.flightsCompleted += 1;
    if (!delayed) this.daily.onTimeFlights += 1;

    const tx: EconomyTransaction = {
      id: `tx_${aircraft.id}_${Math.floor(simTime)}`,
      flightNumber: aircraft.flightNumber,
      category: aircraft.category,
      destinationFa: aircraft.destinationFa,
      passengers: aircraft.passengers,
      cargoTons: aircraft.cargoTons,
      satisfaction: Math.round(aircraft.satisfaction),
      delayed,
      ticketRevenue,
      passengerServiceRevenue,
      cargoRevenue,
      landingFee,
      bonusRevenue,
      fuelCost,
      serviceCost,
      maintenanceCost,
      upkeepCost,
      delayPenalty,
      safetyFine,
      netProfit,
      timestamp: simTime,
      day: this.daily.day,
    };

    this.ledger.unshift(tx);
    if (this.ledger.length > 40) this.ledger.pop();
    return tx;
  }

  public getTotals(): { revenue: number; expenses: number; profit: number } {
    let revenue = 0;
    let expenses = 0;
    for (const tx of this.ledger) {
      revenue += tx.ticketRevenue + tx.passengerServiceRevenue + tx.cargoRevenue + tx.landingFee + tx.bonusRevenue;
      expenses += tx.fuelCost + tx.serviceCost + tx.maintenanceCost + tx.upkeepCost + (tx.delayPenalty ?? 0) + (tx.safetyFine ?? 0);
    }
    return { revenue, expenses, profit: revenue - expenses };
  }
}
