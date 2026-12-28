import {
  AIRCRAFT_SPECS,
  AIRLINE_LIVERIES,
  Aircraft,
  AircraftCategory,
  AirlineLivery,
  CITIES_FA,
  ScheduledFlight,
} from './types';

export class AircraftSystem {
  public aircraft: Aircraft[] = [];
  private flightCounter = 104;

  public reset(): void {
    this.aircraft = [];
    this.flightCounter = 104;
  }

  public load(items: Aircraft[]): void {
    this.aircraft = items.map((a) => ({
      ...a,
      position: { ...a.position },
      services: { ...a.services },
      path: a.path.map((p) => ({ ...p })),
      pathNodeIds: [...(a.pathNodeIds ?? [])],
      reservedEdgeKeys: [],
    }));
    const maxId = this.aircraft.reduce((m, a) => {
      const n = Number(a.id.replace('ac_', ''));
      return Number.isFinite(n) ? Math.max(m, n) : m;
    }, 104);
    this.flightCounter = maxId + 1;
  }

  public getById(id: string): Aircraft | undefined {
    return this.aircraft.find((a) => a.id === id);
  }

  public createFromSchedule(
    entry: ScheduledFlight,
    simTime: number,
    customLivery?: AirlineLivery
  ): Aircraft {
    const livery =
      customLivery ?? AIRLINE_LIVERIES.find((l) => l.id === entry.liveryId) ?? AIRLINE_LIVERIES[0];
    const spec = AIRCRAFT_SPECS[entry.category];
    const num = this.flightCounter++;
    const maintenanceCond = Math.random() < 0.38
      ? Math.round(38 + Math.random() * 21)
      : Math.round(68 + Math.random() * 30);

    const holdSlot = this.aircraft.filter((a) => a.state === 'incoming').length;
    const holdAngle = (holdSlot * 2.09 + num * 0.7) % (Math.PI * 2);
    const holdCx = -8.5;
    const holdCy = 7.5;
    const holdRx = 5.4;
    const holdRy = 4.2;

    const ac: Aircraft = {
      id: `ac_${num}`,
      flightNumber: entry.flightNumber,
      scheduleId: entry.id,
      category: entry.category,
      livery,
      originFa: entry.originFa,
      destinationFa: entry.destinationFa,
      passengers: entry.passengers,
      baggageCount: Math.round(spec.baggageUnits * (entry.passengers / spec.capacity)),
      cargoTons: entry.cargoTons,
      etaSeconds: 4 + Math.random() * 4,
      state: 'incoming',
      position: {
        x: holdCx + Math.cos(holdAngle) * holdRx,
        y: holdCy + Math.sin(holdAngle) * holdRy,
      },
      altitude: 4.3 + (holdSlot % 4) * 0.65,
      heading: Math.atan2(Math.cos(holdAngle) * holdRy, -Math.sin(holdAngle) * holdRx),
      pitch: 0.02,
      speed: spec.speedRunway * 0.52,
      assignedRunwayId: null,
      assignedGateId: null,
      departureRunwayId: null,
      routePreference: 'standard',
      path: [],
      pathNodeIds: [],
      currentEdgeIndex: 0,
      waitingForClearance: false,
      blockedReasonFa: null,
      reservedEdgeKeys: [],
      targetGateNodeId: null,
      services: {
        passengers_out: 0,
        baggage: 0,
        refuel: 0,
        cabin: 0,
        passengers_in: 0,
      },
      baggageStage: 'pending',
      fuelLevel: Math.round(18 + Math.random() * 24),
      maintenanceCondition: maintenanceCond,
      maintenanceInProgress: false,
      maintenanceProgress: 0,
      priority: entry.priority,
      satisfaction: 90,
      waitingSeconds: 0,
      dockProgress: 0,
      turnaroundBoost: false,
      dispatchedVehicles: [],
      arrivalSimTime: simTime,
      scheduledDepartureSim: entry.scheduledDepartureSim,
      delaySeconds: 0,
      rewardSettled: false,
      engineHeat: 0.4,
      beaconPhase: Math.random() * Math.PI * 2,
      isCargo: entry.isCargo ?? false,
      isCustomAirline: entry.isCustomAirline ?? false,
      deiceRequired: false,
      deiceInProgress: false,
      deiceProgress: 0,
    };

    entry.aircraftId = ac.id;
    this.aircraft.push(ac);
    return ac;
  }

  public createIncoming(
    unlockedMedium: boolean,
    simTime: number,
    preferCategory?: AircraftCategory
  ): Aircraft {
    const categories: AircraftCategory[] = unlockedMedium
      ? ['regional', 'narrow', 'medium']
      : ['regional', 'narrow'];

    const category =
      preferCategory ??
      categories[Math.floor(Math.random() * categories.length)];

    const spec = AIRCRAFT_SPECS[category];
    const livery = AIRLINE_LIVERIES[Math.floor(Math.random() * AIRLINE_LIVERIES.length)];
    const originFa = CITIES_FA[Math.floor(Math.random() * CITIES_FA.length)];
    let destinationFa = CITIES_FA[Math.floor(Math.random() * CITIES_FA.length)];
    if (destinationFa === originFa) destinationFa = 'استانبول';

    const num = this.flightCounter++;
    const loadFactor = 0.68 + Math.random() * 0.3;
    const passengers = Math.max(18, Math.round(spec.capacity * loadFactor));
    const baggageCount = Math.round(spec.baggageUnits * loadFactor);
    const cargoTons = Number((spec.cargoTons * (0.7 + Math.random() * 0.5)).toFixed(1));

    const holdSlot = this.aircraft.filter((a) => a.state === 'incoming').length;
    const holdAngle = (holdSlot * 2.09 + num * 0.7) % (Math.PI * 2);
    const holdCx = -8.5;
    const holdCy = 7.5;
    const holdRx = 5.4;
    const holdRy = 4.2;

    const ac: Aircraft = {
      id: `ac_${num}`,
      flightNumber: `${livery.code}-${num}`,
      category,
      livery,
      originFa,
      destinationFa,
      passengers,
      baggageCount,
      cargoTons,
      etaSeconds: 4 + Math.random() * 5,
      state: 'incoming',
      position: {
        x: holdCx + Math.cos(holdAngle) * holdRx,
        y: holdCy + Math.sin(holdAngle) * holdRy,
      },
      altitude: 4.3 + (holdSlot % 4) * 0.65,
      heading: Math.atan2(Math.cos(holdAngle) * holdRy, -Math.sin(holdAngle) * holdRx),
      pitch: 0.02,
      speed: spec.speedRunway * 0.52,
      assignedRunwayId: null,
      assignedGateId: null,
      departureRunwayId: null,
      routePreference: 'standard',
      path: [],
      pathNodeIds: [],
      currentEdgeIndex: 0,
      waitingForClearance: false,
      blockedReasonFa: null,
      reservedEdgeKeys: [],
      targetGateNodeId: null,
      services: {
        passengers_out: 0,
        baggage: 0,
        refuel: 0,
        cabin: 0,
        passengers_in: 0,
      },
      baggageStage: 'pending',
      fuelLevel: Math.round(18 + Math.random() * 24),
      maintenanceCondition: Math.random() < 0.38
        ? Math.round(38 + Math.random() * 21)
        : Math.round(68 + Math.random() * 30),
      maintenanceInProgress: false,
      maintenanceProgress: 0,
      priority: false,
      satisfaction: 90,
      waitingSeconds: 0,
      dockProgress: 0,
      turnaroundBoost: false,
      dispatchedVehicles: [],
      arrivalSimTime: simTime,
      scheduledDepartureSim: simTime + 720,
      delaySeconds: 0,
      rewardSettled: false,
      engineHeat: 0.4,
      beaconPhase: Math.random() * Math.PI * 2,
    };

    this.aircraft.push(ac);
    return ac;
  }

  public removeDeparted(): void {
    this.aircraft = this.aircraft.filter((a) => a.state !== 'departed');
  }
}
