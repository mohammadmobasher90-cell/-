import { MAP_BUILDINGS } from './AirportMap';
import {
  Gate,
  PassengerFigure,
  PassengerGroup,
  PassengerJourneyStage,
  TerminalFacility,
  TerminalQueues,
  Vec2,
} from './types';

const SHIRT_COLORS = ['#F4F7FC', '#20D4E6', '#F7B928', '#F57B20', '#5A85FF', '#E86A8C', '#6BD49D'];
const MAX_GROUPS = 48;
const MAX_FIGURES = 44;

export const PASSENGER_STAGE_FA: Record<PassengerJourneyStage, string> = {
  road_arrival: 'ورود از جاده فرودگاه',
  checkin_queue: 'صف پذیرش (Check-in)',
  security_queue: 'بازرسی امنیتی',
  lounge: 'سالن انتظار گیت',
  boarding: 'سوار شدن به هواپیما',
  disembarking: 'پیاده شدن از پرواز',
  bus_transfer: 'انتقال با اتوبوس فرودگاه',
  arrivals_corridor: 'راهروی ورودی ترمینال',
  baggage_claim: 'دریافت بار',
  road_exit: 'خروج از فرودگاه',
};

function createDefaultFacilities(): TerminalFacility[] {
  return [
    { id: 'checkin', nameFa: 'باجه‌های پذیرش (Check-in)', level: 1, capacity: 80, occupied: 10, avgWaitSec: 5, status: 'operational' },
    { id: 'security', nameFa: 'گیت‌های بازرسی امنیتی', level: 1, capacity: 72, occupied: 8, avgWaitSec: 6, status: 'operational' },
    { id: 'lounge', nameFa: 'سالن‌های انتظار پرواز', level: 1, capacity: 140, occupied: 18, avgWaitSec: 4, status: 'operational' },
    { id: 'gates', nameFa: 'گیت‌های سوارشدن', level: 1, capacity: 3, occupied: 0, avgWaitSec: 2, status: 'operational' },
    { id: 'arrivals', nameFa: 'راهرو و گیت‌های ورودی', level: 1, capacity: 90, occupied: 4, avgWaitSec: 3, status: 'operational' },
    { id: 'baggage_claim', nameFa: 'نوارهای نقاله تحویل بار', level: 1, capacity: 75, occupied: 6, avgWaitSec: 7, status: 'operational' },
    { id: 'info_screens', nameFa: 'نمایشگرهای اطلاعات پرواز', level: 1, capacity: 100, occupied: 22, avgWaitSec: 0, status: 'operational' },
    { id: 'restrooms', nameFa: 'سرویس‌های بهداشتی ترمینال', level: 1, capacity: 45, occupied: 8, avgWaitSec: 1, status: 'operational' },
    { id: 'cafe', nameFa: 'کافه‌ها و رستوران‌ها', level: 1, capacity: 60, occupied: 14, avgWaitSec: 4, status: 'operational' },
    { id: 'seating', nameFa: 'صندلی‌ها و فضای استراحت', level: 1, capacity: 120, occupied: 24, avgWaitSec: 0, status: 'operational' },
  ];
}

export class PassengerSystem {
  public figures: PassengerFigure[] = [];
  public groups: PassengerGroup[] = [];
  public facilities: TerminalFacility[] = createDefaultFacilities();
  public queues: TerminalQueues = {
    checkIn: 0,
    security: 0,
    lounge: 0,
    baggageClaim: 0,
    capacity: 220,
    avgWaitSeconds: 6,
    throughputPerMin: 24,
  };
  private seq = 1;
  private onDepartingBoarded: ((flightId: string, count: number) => void) | null = null;
  private onArrivingCleared: ((flightId: string, count: number) => void) | null = null;

  public setCallbacks(
    onDepartingBoarded: (flightId: string, count: number) => void,
    onArrivingCleared: (flightId: string, count: number) => void
  ): void {
    this.onDepartingBoarded = onDepartingBoarded;
    this.onArrivingCleared = onArrivingCleared;
  }

  public reset(): void {
    this.figures = [];
    this.groups = [];
    this.facilities = createDefaultFacilities();
    this.seq = 1;
    this.queues = {
      checkIn: 14,
      security: 10,
      lounge: 18,
      baggageClaim: 6,
      capacity: 220,
      avgWaitSeconds: 6,
      throughputPerMin: 24,
    };
  }

  public loadQueues(q: TerminalQueues): void {
    this.queues = { ...q };
  }

  public syncCapacity(
    terminalLevel: number,
    baggageLevel = 0,
    cafeLevel = 0,
    unlockedGatesCount = 3
  ): void {
    const tCap = 220 + terminalLevel * 120;
    this.queues.capacity = tCap;
    this.queues.throughputPerMin = 24 + terminalLevel * 10;

    const mapCapacity: Record<TerminalFacility['id'], { cap: number; lvl: number }> = {
      checkin: { cap: 80 + terminalLevel * 38, lvl: 1 + Math.floor(terminalLevel) },
      security: { cap: 70 + terminalLevel * 34, lvl: 1 + Math.floor(terminalLevel) },
      lounge: { cap: 130 + terminalLevel * 70 + cafeLevel * 25, lvl: 1 + Math.floor(terminalLevel) },
      gates: { cap: Math.max(1, unlockedGatesCount), lvl: unlockedGatesCount },
      arrivals: { cap: 90 + terminalLevel * 40, lvl: 1 + Math.floor(terminalLevel) },
      baggage_claim: { cap: 75 + baggageLevel * 35, lvl: 1 + Math.floor(baggageLevel) },
      info_screens: { cap: 120 + terminalLevel * 40, lvl: 1 + Math.floor(terminalLevel * 0.5) },
      restrooms: { cap: 45 + terminalLevel * 18, lvl: 1 + Math.floor(terminalLevel * 0.5) },
      cafe: { cap: 55 + cafeLevel * 32, lvl: 1 + Math.floor(cafeLevel) },
      seating: { cap: 110 + terminalLevel * 55, lvl: 1 + Math.floor(terminalLevel) },
    };

    for (const f of this.facilities) {
      const cfg = mapCapacity[f.id];
      f.capacity = cfg.cap;
      f.level = cfg.lvl;
      if (f.id === 'checkin') f.occupied = Math.round(this.queues.checkIn);
      else if (f.id === 'security') f.occupied = Math.round(this.queues.security);
      else if (f.id === 'lounge') f.occupied = Math.round(this.queues.lounge);
      else if (f.id === 'baggage_claim') f.occupied = Math.round(this.queues.baggageClaim);
      else if (f.id === 'arrivals') f.occupied = this.getGroupCountByStage(['disembarking', 'bus_transfer', 'arrivals_corridor']);
      else if (f.id === 'cafe') f.occupied = Math.round(this.queues.lounge * 0.28);
      else if (f.id === 'restrooms') f.occupied = Math.round((this.queues.lounge + this.queues.baggageClaim) * 0.14);
      else if (f.id === 'seating') f.occupied = Math.round(this.queues.lounge * 0.72);
      else if (f.id === 'info_screens') f.occupied = Math.round(this.queues.checkIn * 0.5 + this.queues.lounge * 0.35);

      const ratio = f.occupied / Math.max(1, f.capacity);
      f.avgWaitSec = Math.round(Math.max(1, ratio * 30));
      f.status =
        f.capacity <= 0
          ? 'unavailable'
          : ratio >= 0.96
          ? 'full'
          : ratio >= 0.68
          ? 'busy'
          : 'operational';
    }
  }

  public setOccupiedGatesCount(count: number): void {
    const f = this.facilities.find((x) => x.id === 'gates');
    if (f) {
      f.occupied = count;
      const ratio = f.occupied / Math.max(1, f.capacity);
      f.status = ratio >= 1 ? 'full' : ratio >= 0.7 ? 'busy' : 'operational';
    }
  }

  private getGroupCountByStage(stages: PassengerJourneyStage[]): number {
    let total = 0;
    for (const g of this.groups) {
      if (stages.includes(g.stage)) total += g.count;
    }
    return total;
  }

  public getPopulationSummary(): {
    totalInAirport: number;
    departing: number;
    arriving: number;
    activeGroups: number;
    busyFacilities: number;
    fullFacilities: number;
  } {
    let departing = 0;
    let arriving = 0;
    for (const g of this.groups) {
      if (g.direction === 'departing') departing += g.count;
      else arriving += g.count;
    }
    const totalQueue = Math.round(
      this.queues.checkIn + this.queues.security + this.queues.lounge + this.queues.baggageClaim
    );
    return {
      totalInAirport: Math.max(totalQueue, departing + arriving),
      departing: Math.max(Math.round(this.queues.checkIn + this.queues.security + this.queues.lounge), departing),
      arriving: Math.max(Math.round(this.queues.baggageClaim), arriving),
      activeGroups: this.groups.length,
      busyFacilities: this.facilities.filter((f) => f.status === 'busy').length,
      fullFacilities: this.facilities.filter((f) => f.status === 'full').length,
    };
  }

  public pushArrivingPassengers(count: number): void {
    this.queues.baggageClaim = Math.min(this.queues.capacity, this.queues.baggageClaim + Math.round(count * 0.45));
  }

  public pushDepartingPassengers(count: number): void {
    this.queues.checkIn = Math.min(this.queues.capacity * 1.2, this.queues.checkIn + Math.round(count * 0.65));
  }

  /**
   * Spawns real departing passenger groups starting from the airport access road
   * moving through terminal entrance -> check-in -> security -> lounge -> gate -> aircraft.
   */
  public spawnDepartingJourney(
    flightId: string,
    flightNumber: string,
    destinationFa: string,
    gate: Gate,
    totalPassengers: number
  ): void {
    this.pushDepartingPassengers(totalPassengers);
    const groupTargetCount = Math.min(4, Math.max(2, Math.round(totalPassengers / 42)));
    const perGroup = Math.max(4, Math.round(totalPassengers / groupTargetCount));
    const term = MAP_BUILDINGS.terminalMain;

    for (let i = 0; i < groupTargetCount; i++) {
      if (this.groups.length >= MAX_GROUPS) this.groups.shift();
      const startX = 11.2 + (Math.random() - 0.5) * 2.2;
      const startY = -0.35 + (i % 2) * 0.25;
      const checkInPos: Vec2 = { x: term.x + 3.2 + (i % 3) * 1.4, y: term.y + 0.9 };
      const secPos: Vec2 = { x: term.x + 7.2 + (i % 2) * 1.1, y: term.y + 1.2 };
      const loungePos: Vec2 = {
        x: Math.max(term.x + 1.0, Math.min(term.x + term.w - 1.0, gate.terminalAnchor.x + (Math.random() - 0.5) * 1.4)),
        y: gate.terminalAnchor.y - 0.35,
      };
      this.groups.push({
        id: `grp_${this.seq++}`,
        flightId,
        flightNumber,
        direction: 'departing',
        count: perGroup,
        destinationFa,
        stage: 'road_arrival',
        gateId: gate.id,
        baggageCount: Math.round(perGroup * 1.1),
        waitSeconds: 0,
        stageTimer: 0,
        position: { x: startX, y: startY },
        target: checkInPos,
        waypoints: [checkInPos, secPos, loungePos, { ...gate.terminalAnchor }, { x: gate.position.x - 0.45, y: gate.position.y - 0.35 }],
        speed: 0.95 + Math.random() * 0.2,
        shirtColor: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  /**
   * Spawns real arriving passenger groups starting from the parked aircraft stand
   * moving via jetbridge (or bus transfer for remote stands) -> arrivals corridor -> baggage claim -> road exit.
   */
  public spawnArrivingJourney(
    flightId: string,
    flightNumber: string,
    originFa: string,
    gate: Gate,
    totalPassengers: number,
    isRemoteBus = false
  ): void {
    this.pushArrivingPassengers(totalPassengers);
    const groupTargetCount = Math.min(4, Math.max(2, Math.round(totalPassengers / 42)));
    const perGroup = Math.max(4, Math.round(totalPassengers / groupTargetCount));
    const bag = MAP_BUILDINGS.baggageArea;

    for (let i = 0; i < groupTargetCount; i++) {
      if (this.groups.length >= MAX_GROUPS) this.groups.shift();
      const startPos: Vec2 = {
        x: gate.position.x - 0.45 + (Math.random() - 0.5) * 0.3,
        y: gate.position.y - 0.4 + (Math.random() - 0.5) * 0.25,
      };
      const doorPos: Vec2 = { x: gate.terminalAnchor.x + (Math.random() - 0.5) * 0.5, y: gate.terminalAnchor.y - 0.05 };
      const claimPos: Vec2 = { x: bag.x + 1.0 + (i % 2) * 0.6, y: bag.y + 1.2 };
      const exitPos: Vec2 = { x: 10.6 + (Math.random() - 0.5) * 1.4, y: -0.35 };
      const waypoints: Vec2[] = isRemoteBus
        ? [{ x: gate.position.x - 1.1, y: 4.55 }, { x: 8.5, y: 4.55 }, doorPos, claimPos, exitPos]
        : [doorPos, claimPos, exitPos];

      this.groups.push({
        id: `grp_${this.seq++}`,
        flightId,
        flightNumber,
        direction: 'arriving',
        count: perGroup,
        destinationFa: originFa,
        stage: isRemoteBus ? 'bus_transfer' : 'disembarking',
        gateId: gate.id,
        baggageCount: Math.round(perGroup * 1.05),
        waitSeconds: 0,
        stageTimer: 0,
        position: startPos,
        target: waypoints[0],
        waypoints,
        speed: isRemoteBus ? 1.45 : 0.85 + Math.random() * 0.18,
        shirtColor: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  public reassignFlightGate(flightId: string, newGate: Gate): void {
    for (const g of this.groups) {
      if (g.flightId !== flightId || g.direction !== 'departing') continue;
      if (g.stage === 'boarding') continue;
      g.gateId = newGate.id;
      if (g.waypoints.length >= 2) {
        g.waypoints[g.waypoints.length - 2] = { ...newGate.terminalAnchor };
        g.waypoints[g.waypoints.length - 1] = {
          x: newGate.position.x - 0.45,
          y: newGate.position.y - 0.35,
        };
      }
    }
  }

  public cancelFlightGroups(flightId: string): void {
    const exitPos: Vec2 = { x: 10.6, y: -0.35 };
    for (const g of this.groups) {
      if (g.flightId === flightId && g.direction === 'departing') {
        g.stage = 'road_exit';
        g.waypoints = [exitPos];
        g.target = exitPos;
      }
    }
  }

  public updateQueues(
    dt: number,
    terminalLevel: number,
    baggageLevel = 0,
    cafeLevel = 0,
    unlockedGatesCount = 3
  ): void {
    this.syncCapacity(terminalLevel, baggageLevel, cafeLevel, unlockedGatesCount);
    const rate = (5.5 + terminalLevel * 2.8) * dt;

    // Move check-in -> security -> lounge -> cleared
    const toSec = Math.min(this.queues.checkIn, rate);
    this.queues.checkIn = Math.max(0, this.queues.checkIn - toSec);
    this.queues.security = Math.min(this.queues.capacity, this.queues.security + toSec * 0.85);

    const toLounge = Math.min(this.queues.security, rate * 0.92);
    this.queues.security = Math.max(0, this.queues.security - toLounge);
    this.queues.lounge = Math.min(this.queues.capacity, this.queues.lounge + toLounge * 0.85);

    this.queues.lounge = Math.max(0, this.queues.lounge - rate * 0.72);
    this.queues.baggageClaim = Math.max(0, this.queues.baggageClaim - rate * 0.82);

    const total = this.queues.checkIn + this.queues.security + this.queues.lounge + this.queues.baggageClaim;
    const loadRatio = total / Math.max(1, this.queues.capacity);
    this.queues.avgWaitSeconds = Math.round(5 + loadRatio * 34);
  }

  public spawnUnloadingBurst(gate: Gate, count: number): void {
    this.pushArrivingPassengers(count);
    const visualCount = Math.min(6, Math.max(2, Math.round(count / 24)));
    for (let i = 0; i < visualCount; i++) {
      if (this.figures.length >= MAX_FIGURES) break;
      const start: Vec2 = {
        x: gate.position.x - 0.55 + (Math.random() - 0.5) * 0.25,
        y: gate.position.y - 0.45 + (Math.random() - 0.5) * 0.25,
      };
      const target: Vec2 = {
        x: gate.terminalAnchor.x + (Math.random() - 0.5) * 0.5,
        y: gate.terminalAnchor.y - 0.05,
      };
      this.figures.push({
        id: `pax_${this.seq++}`,
        position: start,
        target,
        speed: 0.62 + Math.random() * 0.2,
        shirtColor: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
        state: 'walking_in',
        gateId: gate.id,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  public spawnBoardingBurst(gate: Gate, count: number): void {
    this.pushDepartingPassengers(count);
    const visualCount = Math.min(6, Math.max(2, Math.round(count / 24)));
    for (let i = 0; i < visualCount; i++) {
      if (this.figures.length >= MAX_FIGURES) break;
      const start: Vec2 = {
        x: gate.terminalAnchor.x + (Math.random() - 0.5) * 0.6,
        y: gate.terminalAnchor.y - 0.05,
      };
      const target: Vec2 = {
        x: gate.position.x - 0.55 + (Math.random() - 0.5) * 0.2,
        y: gate.position.y - 0.45 + (Math.random() - 0.5) * 0.2,
      };
      this.figures.push({
        id: `pax_${this.seq++}`,
        position: start,
        target,
        speed: 0.66 + Math.random() * 0.2,
        shirtColor: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
        state: 'boarding',
        gateId: gate.id,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  public update(
    dt: number,
    terminalLevel = 0,
    baggageLevel = 0,
    cafeLevel = 0,
    unlockedGatesCount = 3
  ): void {
    this.updateQueues(dt, terminalLevel, baggageLevel, cafeLevel, unlockedGatesCount);

    // Advance pooled micro figures (jetbridge boarding/unloading)
    for (let i = this.figures.length - 1; i >= 0; i--) {
      const p = this.figures[i];
      p.bobPhase += dt * 10;
      const dx = p.target.x - p.position.x;
      const dy = p.target.y - p.position.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.08) {
        this.figures.splice(i, 1);
      } else {
        const step = Math.min(dist, p.speed * dt);
        p.position.x += (dx / dist) * step;
        p.position.y += (dy / dist) * step;
      }
    }

    // Advance intelligent PassengerGroup agents across full journey waypoints
    const speedFactor = 1 + terminalLevel * 0.14;
    for (let i = this.groups.length - 1; i >= 0; i--) {
      const g = this.groups[i];
      g.bobPhase += dt * 8.5;
      g.waitSeconds += dt;

      if (g.stageTimer > 0) {
        g.stageTimer -= dt * speedFactor;
        continue;
      }

      if (g.waypoints.length === 0) {
        if (g.direction === 'departing') {
          this.onDepartingBoarded?.(g.flightId, g.count);
        } else {
          this.onArrivingCleared?.(g.flightId, g.count);
        }
        this.groups.splice(i, 1);
        continue;
      }

      const wp = g.waypoints[0];
      g.target = wp;
      const dx = wp.x - g.position.x;
      const dy = wp.y - g.position.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.14) {
        g.position.x = wp.x;
        g.position.y = wp.y;
        g.waypoints.shift();
        this.advanceGroupStage(g);
      } else {
        const step = Math.min(dist, g.speed * speedFactor * dt);
        g.position.x += (dx / dist) * step;
        g.position.y += (dy / dist) * step;
      }
    }
  }

  private advanceGroupStage(g: PassengerGroup): void {
    if (g.direction === 'departing') {
      const rem = g.waypoints.length;
      if (rem === 4) {
        g.stage = 'checkin_queue';
        g.stageTimer = 1.4;
      } else if (rem === 3) {
        g.stage = 'security_queue';
        g.stageTimer = 1.6;
      } else if (rem === 2) {
        g.stage = 'lounge';
        g.stageTimer = 1.8;
      } else if (rem === 1) {
        g.stage = 'boarding';
        g.stageTimer = 0.6;
      }
    } else {
      const rem = g.waypoints.length;
      if (rem === 2) {
        g.stage = 'arrivals_corridor';
        g.stageTimer = 0.8;
      } else if (rem === 1) {
        g.stage = 'baggage_claim';
        g.stageTimer = 1.9;
      } else if (rem === 0) {
        g.stage = 'road_exit';
      }
    }
  }

  public computeBoardingRate(terminalLevel: number): number {
    const queueFactor = this.queues.avgWaitSeconds > 26 ? 0.78 : 1.0;
    return (1 + terminalLevel * 0.25) * queueFactor;
  }

  public computeSatisfactionBonus(terminalLevel: number): number {
    return terminalLevel * 10;
  }

  public exportState(): { groups: PassengerGroup[]; facilities: TerminalFacility[] } {
    return {
      groups: this.groups.slice(0, MAX_GROUPS).map((g) => ({
        ...g,
        position: { ...g.position },
        target: { ...g.target },
        waypoints: g.waypoints.map((w) => ({ ...w })),
      })),
      facilities: this.facilities.map((f) => ({ ...f })),
    };
  }

  public loadState(groups?: PassengerGroup[], facilities?: TerminalFacility[]): void {
    if (Array.isArray(groups)) {
      this.groups = groups.slice(0, MAX_GROUPS).map((g) => ({
        ...g,
        position: { ...g.position },
        target: { ...g.target },
        waypoints: Array.isArray(g.waypoints) ? g.waypoints.map((w) => ({ ...w })) : [],
      }));
    }
    if (Array.isArray(facilities) && facilities.length > 0) {
      this.facilities = facilities.map((f) => ({ ...f }));
    }
  }
}
