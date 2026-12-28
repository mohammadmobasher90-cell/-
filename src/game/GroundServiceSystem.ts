import { MAP_BUILDINGS, SERVICE_ROAD_Y, VEHICLE_HOMES } from './AirportMap';
import { Gate, ServiceTaskKey, ServiceVehicle, Vec2, VehicleKind } from './types';

function createVehicle(id: string, kind: VehicleKind, home: Vec2): ServiceVehicle {
  return {
    id,
    kind,
    homePos: { ...home },
    position: { ...home },
    heading: 0,
    targetPos: null,
    waypoints: [],
    assignedAircraftId: null,
    assignedTask: null,
    state: 'idle',
    workTimer: 0,
    beaconPhase: Math.random() * Math.PI * 2,
    completedTasks: 0,
    availability: 'available',
    operationalStatusFa: 'آماده مأموریت',
  };
}

export class GroundServiceSystem {
  public vehicles: ServiceVehicle[] = [];

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.vehicles = [
      createVehicle('fuel_1', 'fuel', VEHICLE_HOMES.fuel),
      createVehicle('fuel_2', 'fuel', { x: VEHICLE_HOMES.fuel.x + 0.55, y: VEHICLE_HOMES.fuel.y + 0.25 }),
      createVehicle('bag_1', 'baggage', VEHICLE_HOMES.baggage),
      createVehicle('bag_2', 'baggage', { x: VEHICLE_HOMES.baggage.x + 0.65, y: VEHICLE_HOMES.baggage.y }),
      createVehicle('cat_1', 'catering', VEHICLE_HOMES.catering),
      createVehicle('tug_1', 'tug', VEHICLE_HOMES.tug),
      createVehicle('bus_1', 'bus', VEHICLE_HOMES.bus),
      createVehicle('mnt_1', 'maintenance', VEHICLE_HOMES.maintenance),
      createVehicle('saf_1', 'safety', VEHICLE_HOMES.safety),
      createVehicle('fire_1', 'fire_rescue', { x: VEHICLE_HOMES.safety.x + 0.85, y: VEHICLE_HOMES.safety.y + 0.55 }),
      createVehicle('deice_1', 'deice', { x: VEHICLE_HOMES.maintenance.x + 0.9, y: VEHICLE_HOMES.maintenance.y + 0.35 }),
    ];
  }

  private buildServiceRoute(from: Vec2, to: Vec2): Vec2[] {
    return [
      { x: from.x, y: SERVICE_ROAD_Y },
      { x: to.x, y: SERVICE_ROAD_Y },
      { ...to },
    ];
  }

  public dispatchForGate(
    aircraftId: string,
    gate: Gate,
    kind: VehicleKind,
    task: ServiceTaskKey | 'pushback' | 'escort' | 'maintenance' | 'cargo' | 'deice'
  ): boolean {
    // Prevent conflicting duplicate assignment of same vehicle kind to same aircraft task
    if (this.vehicles.some((v) => v.assignedAircraftId === aircraftId && v.kind === kind && v.assignedTask === task && v.state !== 'idle')) {
      return true;
    }

    const vehicle = this.vehicles.find((v) => v.kind === kind && v.state === 'idle');
    if (!vehicle) return false;

    const offsets: Record<VehicleKind, Vec2> = {
      fuel: { x: 0.9, y: 0.25 },
      baggage: { x: -1.0, y: 0.3 },
      catering: { x: 0.85, y: -0.35 },
      tug: { x: 0.0, y: 0.65 },
      bus: { x: -1.15, y: -0.45 },
      maintenance: { x: 1.25, y: 0.6 },
      safety: { x: -0.6, y: 1.2 },
      fire_rescue: { x: -1.5, y: 1.15 },
      deice: { x: -1.15, y: 0.72 },
    };
    const off = offsets[kind];
    const target: Vec2 = { x: gate.position.x + off.x, y: gate.position.y + off.y };
    vehicle.assignedAircraftId = aircraftId;
    vehicle.assignedTask = task;
    vehicle.targetPos = target;
    vehicle.availability = 'busy';

    // Baggage tractor physically swings by the Baggage Handling Area first
    if (kind === 'baggage') {
      const pickup: Vec2 = { x: MAP_BUILDINGS.baggageArea.x + 1.1, y: SERVICE_ROAD_Y };
      vehicle.waypoints = [
        pickup,
        { x: target.x, y: SERVICE_ROAD_Y },
        { ...target },
      ];
      vehicle.state = 'to_pickup';
      vehicle.operationalStatusFa = 'در مسیر سالن تفکیک بار';
    } else {
      vehicle.waypoints = this.buildServiceRoute(vehicle.position, target);
      vehicle.state = 'to_gate';
      vehicle.operationalStatusFa = `اعزام به گیت ${gate.label}`;
    }
    vehicle.workTimer = 0;
    return true;
  }

  public isVehicleBusyForAircraft(aircraftId: string, kind: VehicleKind): boolean {
    return this.vehicles.some((v) => v.assignedAircraftId === aircraftId && v.kind === kind && v.state !== 'idle');
  }

  public getBusyCount(): number {
    return this.vehicles.filter((v) => v.state !== 'idle').length;
  }

  public getAvailableCount(): number {
    return this.vehicles.filter((v) => v.state === 'idle').length;
  }

  public getOperationalSummary(): {
    total: number;
    available: number;
    busy: number;
    returning: number;
    completedTasks: number;
  } {
    let available = 0;
    let busy = 0;
    let returning = 0;
    let completedTasks = 0;
    for (const v of this.vehicles) {
      if (v.state === 'idle') available += 1;
      else if (v.state === 'returning') returning += 1;
      else busy += 1;
      completedTasks += v.completedTasks ?? 0;
    }
    return { total: this.vehicles.length, available, busy, returning, completedTasks };
  }

  public releaseAircraftVehicles(aircraftId: string): void {
    for (const v of this.vehicles) {
      if (v.assignedAircraftId === aircraftId && v.state !== 'idle' && v.state !== 'returning') {
        v.state = 'returning';
        v.availability = 'returning';
        v.operationalStatusFa = 'بازگشت به پارکینگ خدماتی';
        v.assignedAircraftId = null;
        v.assignedTask = null;
        v.waypoints = this.buildServiceRoute(v.position, v.homePos);
      }
    }
  }

  public update(dt: number, isAircraftAtGate: (id: string) => boolean): void {
    const speed = 1.95;
    for (const v of this.vehicles) {
      v.beaconPhase += dt * 7;

      if (v.state === 'idle') {
        v.availability = 'available';
        v.operationalStatusFa = 'آماده مأموریت';
        continue;
      }

      if (v.state === 'to_pickup' || v.state === 'to_gate' || v.state === 'returning') {
        if (v.waypoints.length === 0) {
          if (v.state === 'to_gate' || v.state === 'to_pickup') {
            v.state = 'working';
            v.availability = 'busy';
            v.operationalStatusFa = 'در حال سرویس‌دهی';
            v.workTimer = 0;
          } else {
            v.state = 'idle';
            v.availability = 'available';
            v.operationalStatusFa = 'آماده مأموریت';
            v.position = { ...v.homePos };
            v.heading = 0;
          }
          continue;
        }
        const next = v.waypoints[0];
        const dx = next.x - v.position.x;
        const dy = next.y - v.position.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.09) {
          v.waypoints.shift();
          if (v.state === 'to_pickup' && v.waypoints.length <= 2) {
            v.state = 'to_gate';
            v.operationalStatusFa = 'حمل بار به هواپیما';
          }
        } else {
          const step = Math.min(dist, speed * dt);
          v.position.x += (dx / dist) * step;
          v.position.y += (dy / dist) * step;
          v.heading = Math.atan2(dy, dx);
        }
      } else if (v.state === 'working') {
        v.workTimer += dt;
        const keepWorking = v.assignedAircraftId ? isAircraftAtGate(v.assignedAircraftId) : false;
        if (!keepWorking || v.workTimer > 15) {
          v.completedTasks = (v.completedTasks ?? 0) + 1;
          v.state = 'returning';
          v.availability = 'returning';
          v.operationalStatusFa = 'تکمیل شد — بازگشت';
          v.assignedAircraftId = null;
          v.assignedTask = null;
          v.waypoints = this.buildServiceRoute(v.position, v.homePos);
        }
      }
    }
  }

  public exportState(): ServiceVehicle[] {
    return this.vehicles.map((v) => ({
      ...v,
      homePos: { ...v.homePos },
      position: { ...v.position },
      targetPos: v.targetPos ? { ...v.targetPos } : null,
      waypoints: v.waypoints.map((w) => ({ ...w })),
    }));
  }

  public loadState(saved: ServiceVehicle[] | undefined): void {
    if (!Array.isArray(saved) || saved.length === 0) return;
    for (const s of saved) {
      const target = this.vehicles.find((v) => v.id === s.id);
      if (target) {
        target.position = { ...s.position };
        target.heading = s.heading;
        target.state = s.state;
        target.assignedAircraftId = s.assignedAircraftId;
        target.assignedTask = s.assignedTask;
        target.workTimer = s.workTimer ?? 0;
        target.completedTasks = s.completedTasks ?? 0;
        target.availability = s.availability ?? (s.state === 'idle' ? 'available' : 'busy');
        target.operationalStatusFa = s.operationalStatusFa ?? 'آماده مأموریت';
        target.waypoints = Array.isArray(s.waypoints) ? s.waypoints.map((w) => ({ ...w })) : [];
      }
    }
  }
}
