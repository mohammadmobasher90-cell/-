import { AirportRating, Aircraft, GameStats, TerminalQueues } from './types';

export class RatingSystem {
  public compute(
    stats: GameStats,
    activeAircraft: Aircraft[],
    queues: TerminalQueues,
    unlockedGates: number
  ): AirportRating {
    const totalDone = stats.onTimeFlights + stats.delayedFlights;
    const onTimeScore =
      totalDone > 0
        ? Math.round((stats.onTimeFlights / totalDone) * 100)
        : 92;

    const avgSat =
      activeAircraft.length > 0
        ? activeAircraft.reduce((s, a) => s + a.satisfaction, 0) / activeAircraft.length
        : 90;
    const queuePenalty = Math.min(28, Math.max(0, (queues.avgWaitSeconds - 18) * 0.9));
    const passengerScore = Math.max(30, Math.min(100, Math.round(avgSat - queuePenalty)));

    const completionRate =
      stats.arrivalsReceived > 0
        ? Math.min(1, (stats.departuresCompleted + activeAircraft.length) / Math.max(1, stats.arrivalsReceived))
        : 1;
    const serviceScore = Math.max(
      40,
      Math.min(100, Math.round(completionRate * 82 + Math.min(18, stats.aircraftRefueled * 3)))
    );

    const avgMaint =
      activeAircraft.length > 0
        ? activeAircraft.reduce((s, a) => s + a.maintenanceCondition, 0) / activeAircraft.length
        : 94;
    const maintenanceScore = Math.max(35, Math.min(100, Math.round(avgMaint)));

    const gateLoad = unlockedGates > 0 ? activeAircraft.length / unlockedGates : 0;
    const efficiencyScore = Math.max(
      45,
      Math.min(100, Math.round(gateLoad > 1.25 ? 62 : 76 + Math.min(24, gateLoad * 28)))
    );

    const overall = Math.round(
      onTimeScore * 0.28 +
        passengerScore * 0.26 +
        serviceScore * 0.18 +
        maintenanceScore * 0.14 +
        efficiencyScore * 0.14
    );

    const stars = Number((1 + (overall / 100) * 4).toFixed(1));
    let summaryFa = 'عملکرد عالی و منظم';
    if (overall < 60) summaryFa = 'نیازمند توجه به تأخیرها و صف ترمینال';
    else if (overall < 76) summaryFa = 'عملکرد متوسط — ظرفیت را ارتقا دهید';
    else if (overall < 88) summaryFa = 'عملکرد خوب و پایدار';

    return {
      overall,
      stars,
      onTimeScore,
      passengerScore,
      serviceScore,
      maintenanceScore,
      efficiencyScore,
      summaryFa,
    };
  }
}
