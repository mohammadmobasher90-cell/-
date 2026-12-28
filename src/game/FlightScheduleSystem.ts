import {
  AIRCRAFT_SPECS,
  AIRLINE_LIVERIES,
  Aircraft,
  AircraftCategory,
  CITIES_FA,
  ScheduleStatus,
  ScheduledFlight,
} from './types';

export class FlightScheduleSystem {
  public flights: ScheduledFlight[] = [];
  private seq = 200;

  public reset(): void {
    this.flights = [];
    this.seq = 200;
  }

  public load(items: ScheduledFlight[]): void {
    this.flights = items.map((f) => ({ ...f }));
    const maxNum = this.flights.reduce((m, f) => {
      const parsed = Number(f.id.replace('sch_', ''));
      return Number.isFinite(parsed) ? Math.max(m, parsed) : m;
    }, 200);
    this.seq = maxNum + 1;
  }

  public createScheduledEntry(
    simTime: number,
    unlockedMedium: boolean,
    preferCategory?: AircraftCategory,
    offsetSeconds = 180
  ): ScheduledFlight {
    const categories: AircraftCategory[] = unlockedMedium
      ? ['regional', 'narrow', 'medium', 'widebody']
      : ['regional', 'narrow'];
    const category =
      preferCategory ?? categories[Math.floor(Math.random() * categories.length)];
    const spec = AIRCRAFT_SPECS[category];
    const livery = AIRLINE_LIVERIES[Math.floor(Math.random() * AIRLINE_LIVERIES.length)];
    const originFa = CITIES_FA[Math.floor(Math.random() * CITIES_FA.length)];
    let destinationFa = CITIES_FA[Math.floor(Math.random() * CITIES_FA.length)];
    if (destinationFa === originFa) destinationFa = 'استانبول';

    const isCargo = !preferCategory && (category === 'medium' || category === 'widebody') && Math.random() < 0.24;
    const loadFactor = 0.68 + Math.random() * 0.28;
    const idNum = this.seq++;
    const arrivalSim = simTime + offsetSeconds;
    const entry: ScheduledFlight = {
      id: `sch_${idNum}`,
      flightNumber: isCargo ? `CRG-${idNum}` : `${livery.code}-${idNum}`,
      liveryId: livery.id,
      liveryNameFa: isCargo ? `کارگو ${livery.nameFa}` : livery.nameFa,
      category,
      originFa,
      destinationFa,
      capacity: isCargo ? 8 : spec.capacity,
      passengers: isCargo ? 4 : Math.max(18, Math.round(spec.capacity * loadFactor)),
      cargoTons: Number(
        (spec.cargoTons * (isCargo ? 2.15 : 0.7 + Math.random() * 0.5)).toFixed(1)
      ),
      scheduledArrivalSim: arrivalSim,
      scheduledDepartureSim: arrivalSim + 720, // ~12 sim minutes turnaround window
      status: 'scheduled',
      assignedRunwayId: null,
      assignedGateId: null,
      priority: isCargo && category === 'widebody',
      delayed: false,
      aircraftId: null,
      isCargo,
    };
    this.flights.push(entry);
    // Trim old completed entries
    if (this.flights.length > 24) {
      const idx = this.flights.findIndex((f) => f.status === 'completed');
      if (idx >= 0) this.flights.splice(idx, 1);
    }
    return entry;
  }

  public ensureUpcoming(simTime: number, unlockedMedium: boolean, targetCount = 4): void {
    const waiting = this.flights.filter((f) => f.status === 'scheduled').length;
    for (let i = waiting; i < targetCount; i++) {
      this.createScheduledEntry(simTime, unlockedMedium, undefined, 260 + i * 280);
    }
  }

  public takeNextScheduled(simTime: number, unlockedMedium: boolean): ScheduledFlight {
    this.ensureUpcoming(simTime, unlockedMedium, 4);
    // Priority scheduled flights come first
    const idx = this.flights.findIndex((f) => f.status === 'scheduled' && f.priority);
    const pickIdx = idx >= 0 ? idx : this.flights.findIndex((f) => f.status === 'scheduled');
    const entry =
      pickIdx >= 0
        ? this.flights[pickIdx]
        : this.createScheduledEntry(simTime, unlockedMedium, undefined, 60);
    entry.status = 'approaching';
    return entry;
  }

  public mapAircraftStateToSchedule(ac: Aircraft): ScheduleStatus {
    if (ac.delaySeconds > 35 && ac.state !== 'departed' && ac.state !== 'taking_off') {
      return 'delayed';
    }
    switch (ac.state) {
      case 'incoming':
        return 'approaching';
      case 'landing':
        return 'landing';
      case 'runway_exit':
      case 'taxi_to_gate':
      case 'pushback':
      case 'taxi_to_runway':
      case 'waiting_runway':
        return 'taxiing';
      case 'docking':
        return 'at_gate';
      case 'servicing':
        if (ac.services.passengers_out < 1) return 'unloading';
        if (ac.services.refuel < 1) return 'refueling';
        if (ac.services.passengers_in > 0 && ac.services.passengers_in < 1) return 'boarding';
        return 'servicing';
      case 'ready_departure':
        return 'ready_departure';
      case 'taking_off':
        return 'departing';
      case 'departed':
        return 'completed';
    }
  }

  public syncFromAircraft(aircraft: Aircraft[]): void {
    for (const ac of aircraft) {
      if (!ac.scheduleId) continue;
      const entry = this.flights.find((f) => f.id === ac.scheduleId);
      if (!entry) continue;
      entry.aircraftId = ac.id;
      entry.assignedRunwayId = ac.departureRunwayId ?? ac.assignedRunwayId;
      entry.assignedGateId = ac.assignedGateId;
      entry.priority = ac.priority;
      entry.delayed = ac.delaySeconds > 35;
      entry.status = this.mapAircraftStateToSchedule(ac);
    }
  }

  public markCompleted(scheduleId?: string): void {
    if (!scheduleId) return;
    const entry = this.flights.find((f) => f.id === scheduleId);
    if (entry) entry.status = 'completed';
  }

  public togglePriority(scheduleId: string): boolean {
    const entry = this.flights.find((f) => f.id === scheduleId);
    if (!entry) return false;
    entry.priority = !entry.priority;
    return entry.priority;
  }

  public getOrderedFlights(): ScheduledFlight[] {
    const rank: Record<ScheduleStatus, number> = {
      delayed: 0,
      approaching: 1,
      ready_departure: 2,
      landing: 3,
      departing: 3,
      taxiing: 4,
      at_gate: 5,
      unloading: 5,
      refueling: 5,
      boarding: 5,
      servicing: 5,
      scheduled: 6,
      completed: 7,
    };
    return [...this.flights].sort((a, b) => {
      if (a.priority !== b.priority && a.status !== 'completed' && b.status !== 'completed') {
        return a.priority ? -1 : 1;
      }
      return rank[a.status] - rank[b.status];
    });
  }
}
