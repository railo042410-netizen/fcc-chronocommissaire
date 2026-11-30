import { Rider, ITTStageConfig, ITTRiderTiming, Penalty, OfficialBulletin } from '../types/cycling';

export const DEFAULT_STAGE_CONFIG: ITTStageConfig = {
  id: 'fcc-stage-cri-boyaca-2026',
  stageNumber: 4,
  stageName: 'Etapa 4: Contrarreloj Individual (CRI) Paipa — Duitama',
  location: 'Boyacá, Colombia (Altiplano Cundiboyacense - 2,590 msnm)',
  date: '2026-11-08',
  competitionType: 'itt',
  distanceKm: 24.5,
  standardIntervalSec: 60,  // 1 minuto
  top10IntervalSec: 120,    // 2 minutos para los últimos 10
  top10Count: 10,
  firstRiderStartTimeStr: '09:00:00',
  teamSize: 6,
  teamScoringPosition: 4,
  laps: 0,
  finishBonusSec: 10,
  intermediateSplits: [
    { id: 'split-1', name: 'T1 - Alto de Duitama (Km 11.2)', distanceKm: 11.2 },
    { id: 'split-2', name: 'T2 - Glorieta San José (Km 18.7)', distanceKm: 18.7 },
  ],
  elevationGainMeters: 310,
  presidentCommissaire: 'Com. Nac. Álvaro Gómez Flórez (Colegio FCC)',
  timekeeperCommissaire: 'Com. Crono. Carlos Andrés Pineda (Oficial UCI)',
  motoCommissaire: 'Com. Moto Mauricio Salamanca (Comisario Regulador)',
};

export const INITIAL_RIDERS: Rider[] = [
  {
    bib: 1,
    firstName: 'Rodrigo',
    lastName: 'Contreras',
    team: 'Nu Colombia',
    teamCode: 'NUC',
    category: 'Élite',
    uciId: '100 092 284 39',
    fccLicense: 'FCC-2026-001',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'SUR-COL-998241',
      insurer: 'Seguros Sura Ciclismo Pro',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 1,
    country: 'Colombia',
  },
  {
    bib: 2,
    firstName: 'Miguel Ángel',
    lastName: 'López',
    team: 'Team Medellín-EPM',
    teamCode: 'MED',
    category: 'Élite',
    uciId: '100 097 634 54',
    fccLicense: 'FCC-2026-002',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'BOL-COL-443198',
      insurer: 'Seguros Bolívar Élite',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 2,
    country: 'Colombia',
  },
  {
    bib: 3,
    firstName: 'Wilson',
    lastName: 'Peña',
    team: 'Team Sistecrédito',
    teamCode: 'SIS',
    category: 'Élite',
    uciId: '100 152 798 12',
    fccLicense: 'FCC-2026-003',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'EQ-COL-331209',
      insurer: 'La Equidad Seguros Deportivos',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 3,
    country: 'Colombia',
  },
  {
    bib: 4,
    firstName: 'Yesid',
    lastName: 'Pira',
    team: 'Alcaldía de Manizales - 100% Huevos',
    teamCode: 'MNZ',
    category: 'Élite',
    uciId: '100 611 773 21',
    fccLicense: 'FCC-2026-004',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'SUR-COL-112948',
      insurer: 'Seguros Sura Ciclismo Pro',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 4,
    country: 'Colombia',
  },
  {
    bib: 5,
    firstName: 'Alejandro',
    lastName: 'Osorio',
    team: 'GW Erco Shimano',
    teamCode: 'GWE',
    category: 'Élite',
    uciId: '100 158 274 56',
    fccLicense: 'FCC-2026-005',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'ALL-COL-776102',
      insurer: 'Allianz Colombia Salud',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 5,
    country: 'Colombia',
  },
  {
    bib: 6,
    firstName: 'Diego',
    lastName: 'Pescador',
    team: 'GW Erco Shimano',
    teamCode: 'GWE',
    category: 'Sub-23',
    uciId: '100 952 411 88',
    fccLicense: 'FCC-2026-006',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'ALL-COL-776103',
      insurer: 'Allianz Colombia Salud',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 6,
    country: 'Colombia',
  },
  {
    bib: 7,
    firstName: 'Sebastián',
    lastName: 'Castaño',
    team: 'Team Sistecrédito',
    teamCode: 'SIS',
    category: 'Élite',
    uciId: '100 157 912 34',
    fccLicense: 'FCC-2026-007',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'EQ-COL-331210',
      insurer: 'La Equidad Seguros Deportivos',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 7,
    country: 'Colombia',
  },
  {
    bib: 8,
    firstName: 'Javier',
    lastName: 'Jamaica',
    team: 'Team Medellín-EPM',
    teamCode: 'MED',
    category: 'Élite',
    uciId: '100 152 799 44',
    fccLicense: 'FCC-2026-008',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'BOL-COL-443199',
      insurer: 'Seguros Bolívar Élite',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 8,
    country: 'Colombia',
  },
  {
    bib: 9,
    firstName: 'Edgar David',
    lastName: 'Pinzón',
    team: 'GW Erco Shimano',
    teamCode: 'GWE',
    category: 'Sub-23',
    uciId: '100 623 487 90',
    fccLicense: 'FCC-2026-009',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'ALL-COL-776104',
      insurer: 'Allianz Colombia Salud',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 9,
    country: 'Colombia',
  },
  {
    bib: 10,
    firstName: 'Fabián',
    lastName: 'Robinson López',
    team: 'Orgullo Paisa - Antioquia',
    teamCode: 'ORG',
    category: 'Élite',
    uciId: '100 100 782 11',
    fccLicense: 'FCC-2026-010',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'SUR-COL-556123',
      insurer: 'Seguros Sura Ciclismo Pro',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 10,
    country: 'Colombia',
  },
  {
    bib: 11,
    firstName: 'Camilo Andrés',
    lastName: 'Gómez',
    team: 'Avinal - Carmen de Viboral',
    teamCode: 'AVI',
    category: 'Sub-23',
    uciId: '100 831 290 01',
    fccLicense: 'FCC-2026-011',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'AXA-COL-102938',
      insurer: 'AXA Colpatria Ciclismo',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 11,
    country: 'Colombia',
  },
  {
    bib: 12,
    firstName: 'Heberth',
    lastName: 'Gutiérrez',
    team: 'Colombia Potencia de la Vida',
    teamCode: 'CPV',
    category: 'Élite',
    uciId: '100 352 144 65',
    fccLicense: 'FCC-2026-012',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'POS-COL-889922',
      insurer: 'Positiva Compañía de Seguros',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 12,
    country: 'Colombia',
  },
  {
    bib: 13,
    firstName: 'Brayan',
    lastName: 'Sánchez',
    team: 'Team Medellín-EPM',
    teamCode: 'MED',
    category: 'Élite',
    uciId: '100 075 287 17',
    fccLicense: 'FCC-2026-013',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'BOL-COL-443200',
      insurer: 'Seguros Bolívar Élite',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 13,
    country: 'Colombia',
  },
  {
    bib: 14,
    firstName: 'Juan Diego',
    lastName: 'Alba',
    team: 'Movistar - Best PC',
    teamCode: 'MBP',
    category: 'Élite',
    uciId: '100 152 796 10',
    fccLicense: 'FCC-2026-014',
    licenseStatus: 'active',
    medicalInsurance: {
      policyNumber: 'MAP-COL-667788',
      insurer: 'Mapfre Seguros Generales',
      validUntil: '2026-12-31',
      verified: true,
    },
    generalRank: 14,
    country: 'Colombia',
  },
  {
    bib: 15,
    firstName: 'Mateo',
    lastName: 'Sánchez',
    team: 'Boyacá es para Vivirla',
    teamCode: 'BPV',
    category: 'Sub-23',
    uciId: '100 912 301 22',
    fccLicense: 'FCC-2026-015',
    licenseStatus: 'pending',
    medicalInsurance: {
      policyNumber: 'SUR-COL-990011',
      insurer: 'Seguros Sura Ciclismo Pro',
      validUntil: '2026-11-15',
      verified: false,
    },
    generalRank: 15,
    country: 'Colombia',
  },
  {
    bib: 16,
    firstName: 'Carlos Alberto',
    lastName: 'Gutiérrez',
    team: 'Canels - Java',
    teamCode: 'CJV',
    category: 'Élite',
    uciId: '100 134 567 89',
    fccLicense: 'FCC-2026-016',
    licenseStatus: 'expired',
    medicalInsurance: {
      policyNumber: 'GNP-MEX-441122',
      insurer: 'GNP Seguros Internacional',
      validUntil: '2026-10-31',
      verified: false,
    },
    generalRank: 16,
    country: 'México',
  },
];

/**
 * Genera el orden de salida y la estructura de cronometraje para cualquier tipo de prueba:
 * - CRI: salidas escalonadas en orden inverso a la clasificación general.
 * - CRE: salidas por equipo; todos los integrantes comparten hora de salida.
 * - Ruta / Criterium: salida masiva con la misma hora para todo el pelotón.
 */
export function generateInitialTimingSchedule(
  riders: Rider[],
  config: ITTStageConfig,
  options: { demo?: boolean } = {}
): ITTRiderTiming[] {
  const type = config.competitionType || 'itt';
  const baseTimeParts = config.firstRiderStartTimeStr.split(':').map(Number);
  const baseDate = new Date();
  baseDate.setHours(baseTimeParts[0], baseTimeParts[1], baseTimeParts[2] || 0, 0);
  const baseTimeMs = baseDate.getTime();
  const baseTimeStr = `${String(baseTimeParts[0]).padStart(2, '0')}:${String(baseTimeParts[1]).padStart(2, '0')}:${String(baseTimeParts[2] || 0).padStart(2, '0')}`;

  const makeTiming = (rider: Rider, scheduledTimeMs: number, scheduledTimeStr: string): ITTRiderTiming => ({
    bib: rider.bib,
    teamCode: rider.teamCode,
    scheduledStartTimeStr: scheduledTimeStr,
    scheduledStartTimeMs: scheduledTimeMs,
    actualStartTimeMs: null,
    actualStartTimeStr: null,
    split1TimeMs: null,
    split2TimeMs: null,
    finishTimeMs: null,
    finishTimeStr: null,
    finishOrder: null,
    rawDurationMs: null,
    timePenaltyMs: 0,
    bonusMs: 0,
    officialDurationMs: null,
    averageSpeedKmh: null,
    gapLeaderMs: null,
    rank: null,
    teamTimeMs: null,
    teamRank: null,
    teamGapLeaderMs: null,
    lapsCompleted: 0,
    status: 'scheduled',
    updatedAt: Date.now(),
  });

  // Ruta en línea y criterium: salida masiva.
  if (type === 'road_race' || type === 'criterium') {
    return riders.map((rider) => makeTiming(rider, baseTimeMs, baseTimeStr));
  }

  // Contrarreloj por equipos: agrupa por equipo y asigna la misma hora a todos sus integrantes.
  if (type === 'ttt') {
    const teams = new Map<string, Rider[]>();
    riders.forEach((rider) => {
      const key = rider.teamCode || rider.team || 'SIN-EQUIPO';
      if (!teams.has(key)) teams.set(key, []);
      teams.get(key)!.push(rider);
    });

    const sortedTeams = [...teams.entries()].sort(([, teamA], [, teamB]) => {
      const bestA = Math.min(...teamA.map((r) => r.generalRank ?? 999));
      const bestB = Math.min(...teamB.map((r) => r.generalRank ?? 999));
      return bestB - bestA; // Equipos con mejor ranking salen al final
    });

    const entries: ITTRiderTiming[] = [];
    let offsetSec = 0;
    sortedTeams.forEach(([, teamRiders], teamIndex) => {
      const scheduledMs = baseTimeMs + offsetSec * 1000;
      const scheduledDate = new Date(scheduledMs);
      const scheduledStr = `${String(scheduledDate.getHours()).padStart(2, '0')}:${String(scheduledDate.getMinutes()).padStart(2, '0')}:${String(scheduledDate.getSeconds()).padStart(2, '0')}`;
      teamRiders.forEach((rider) => entries.push(makeTiming(rider, scheduledMs, scheduledStr)));

      const remainingAfter = sortedTeams.length - (teamIndex + 1);
      const isTopGroup = remainingAfter < (config.top10Count ?? 0);
      offsetSec += isTopGroup ? config.top10IntervalSec : config.standardIntervalSec;
    });
    return entries;
  }

  // CRI: orden inverso de la clasificación general.
  const sortedRiders = [...riders].sort((a, b) => {
    const rankA = a.generalRank ?? 999;
    const rankB = b.generalRank ?? 999;
    return rankB - rankA;
  });

  const totalRiders = sortedRiders.length;
  let currentOffsetSec = 0;

  return sortedRiders.map((rider, index) => {
    const remainingAfterThis = totalRiders - (index + 1);
    const isTopGroup = remainingAfterThis < (config.top10Count ?? 0);
    const intervalForNext = isTopGroup ? config.top10IntervalSec : config.standardIntervalSec;

    const totalSecFromMidnight = (baseTimeParts[0] * 3600) + (baseTimeParts[1] * 60) + (baseTimeParts[2] || 0) + currentOffsetSec;
    const hours = Math.floor(totalSecFromMidnight / 3600) % 24;
    const minutes = Math.floor((totalSecFromMidnight % 3600) / 60);
    const seconds = totalSecFromMidnight % 60;
    const scheduledTimeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    const today = new Date();
    today.setHours(hours, minutes, seconds, 0);
    const scheduledTimeMs = today.getTime();

    currentOffsetSec += intervalForNext;

    const timing = makeTiming(rider, scheduledTimeMs, scheduledTimeStr);

    if (options.demo === false) return timing;

    // Pre-cargar algunos corredores con tiempos realistas para demostración inmediata.
    if (rider.bib === 14) {
      timing.status = 'finished';
      timing.actualStartTimeMs = scheduledTimeMs;
      timing.actualStartTimeStr = scheduledTimeStr;
      timing.rawDurationMs = (30 * 60 + 42) * 1000 + 180;
      timing.finishTimeMs = scheduledTimeMs + timing.rawDurationMs;
      const fDate = new Date(timing.finishTimeMs);
      timing.finishTimeStr = `${String(fDate.getHours()).padStart(2, '0')}:${String(fDate.getMinutes()).padStart(2, '0')}:${String(fDate.getSeconds()).padStart(2, '0')}.${String(Math.floor(fDate.getMilliseconds() / 10)).padStart(2, '0')}`;
      timing.split1TimeMs = (13 * 60 + 55) * 1000;
      timing.split2TimeMs = (23 * 60 + 10) * 1000;
      timing.officialDurationMs = timing.rawDurationMs;
      timing.averageSpeedKmh = Number(((config.distanceKm / (timing.rawDurationMs / 3600000))).toFixed(2));
    } else if (rider.bib === 13) {
      timing.status = 'finished';
      timing.actualStartTimeMs = scheduledTimeMs;
      timing.actualStartTimeStr = scheduledTimeStr;
      timing.rawDurationMs = (31 * 60 + 15) * 1000 + 450;
      timing.finishTimeMs = scheduledTimeMs + timing.rawDurationMs;
      const fDate = new Date(timing.finishTimeMs);
      timing.finishTimeStr = `${String(fDate.getHours()).padStart(2, '0')}:${String(fDate.getMinutes()).padStart(2, '0')}:${String(fDate.getSeconds()).padStart(2, '0')}.${String(Math.floor(fDate.getMilliseconds() / 10)).padStart(2, '0')}`;
      timing.split1TimeMs = (14 * 60 + 12) * 1000;
      timing.split2TimeMs = (23 * 60 + 45) * 1000;
      timing.officialDurationMs = timing.rawDurationMs;
      timing.averageSpeedKmh = Number(((config.distanceKm / (timing.rawDurationMs / 3600000))).toFixed(2));
    } else if (rider.bib === 12) {
      timing.status = 'finished';
      timing.actualStartTimeMs = scheduledTimeMs;
      timing.actualStartTimeStr = scheduledTimeStr;
      timing.rawDurationMs = (31 * 60 + 48) * 1000 + 900;
      timing.finishTimeMs = scheduledTimeMs + timing.rawDurationMs;
      const fDate = new Date(timing.finishTimeMs);
      timing.finishTimeStr = `${String(fDate.getHours()).padStart(2, '0')}:${String(fDate.getMinutes()).padStart(2, '0')}:${String(fDate.getSeconds()).padStart(2, '0')}.${String(Math.floor(fDate.getMilliseconds() / 10)).padStart(2, '0')}`;
      timing.split1TimeMs = (14 * 60 + 35) * 1000;
      timing.split2TimeMs = (24 * 60 + 5) * 1000;
      timing.officialDurationMs = timing.rawDurationMs;
      timing.averageSpeedKmh = Number(((config.distanceKm / (timing.rawDurationMs / 3600000))).toFixed(2));
    } else if (rider.bib === 11) {
      timing.status = 'on_course';
      timing.actualStartTimeMs = scheduledTimeMs;
      timing.actualStartTimeStr = scheduledTimeStr;
      timing.split1TimeMs = (13 * 60 + 40) * 1000;
      timing.split2TimeMs = (22 * 60 + 58) * 1000;
    } else if (rider.bib === 10) {
      timing.status = 'on_course';
      timing.actualStartTimeMs = scheduledTimeMs;
      timing.actualStartTimeStr = scheduledTimeStr;
      timing.split1TimeMs = (13 * 60 + 50) * 1000;
    }

    return timing;
  });
}

export const INITIAL_PENALTIES: Penalty[] = [
  {
    id: 'pen-001',
    timestamp: Date.now() - 3600000,
    stageNumber: 4,
    bib: 16,
    riderName: 'Carlos Alberto Gutiérrez',
    team: 'Canels - Java',
    uciArticle: '2.12.007.4.1',
    infractionDescription: 'Abrigo indebido tras vehículo auxiliar de equipo durante 350 metros en el Km 14.',
    fineCHF: 200,
    fineCOP: 900000,
    timePenaltySec: 20,
    pointsDeduction: 10,
    commissaireName: 'Com. Moto Mauricio Salamanca',
    role: 'Comisario Moto Regulador',
    notes: 'Reportado por radio carrera. Video de respaldo verificado por el Jurado.',
  },
  {
    id: 'pen-002',
    timestamp: Date.now() - 1800000,
    stageNumber: 4,
    bib: 15,
    riderName: 'Mateo Sánchez',
    team: 'Boyacá es para Vivirla',
    uciArticle: '2.12.007.1.1',
    infractionDescription: 'Dorsal doblado e ilegible en la manga derecha durante rampa de salida.',
    fineCHF: 50,
    fineCOP: 225000,
    timePenaltySec: 0,
    pointsDeduction: 0,
    commissaireName: 'Com. Nac. Álvaro Gómez Flórez',
    role: 'Presidente de Jurado',
    notes: 'Amonestación con multa pecuniaria sin sanción de tiempo.',
  },
];

export const INITIAL_BULLETIN: OfficialBulletin = {
  id: 'bol-fcc-etapa-04-2026',
  stageNumber: 4,
  stageTitle: 'Etapa 4: Contrarreloj Individual Paipa - Duitama (24.5 Km)',
  date: '2026-11-08',
  place: 'Duitama, Boyacá (Plaza de Los Libertadores)',
  weatherConditions: 'Soleado, 19°C, Viento lateral 12 km/h NE, Calzada seca',
  commissaireCommunique: 'El Colegio Nacional de Comisarios de la Federación Colombiana de Ciclismo certifica el correcto desarrollo de la rampa de salida y el estricto cumplimiento de los intervalos reglamentarios. Se recuerda a los directores deportivos que el vehículo de auxilio debe mantenerse estrictamente a un mínimo de 25 metros detrás del corredor.',
  juryDecisions: [
    'Se ratifica la validez de los tiempos registrados por el cronómetro maestro digital del Colegio de Comisarios.',
    'Se autoriza el reajuste de 45 segundos por incidencia mecánica neutralizada en curva de la variante al corredor dorsal #15 si el comisario técnico lo avala.',
    'Para la Etapa 5 (Ruta Duitama - Sogamoso - Pesca - Aquitania - 142 km), la firma de planillas iniciará a las 07:30 horas en el Parque Principal de Duitama.',
  ],
  honorBoard: {
    stageWinner: { bib: 14, name: 'Juan Diego Alba', team: 'Movistar - Best PC', timeStr: '30:42.18' },
    gcLeader: { bib: 1, name: 'Rodrigo Contreras', team: 'Nu Colombia', totalTimeStr: '12h 45m 18s' },
    mountainLeader: { bib: 4, name: 'Yesid Pira', team: 'Alcaldía de Manizales', points: 34 },
    pointsLeader: { bib: 5, name: 'Alejandro Osorio', team: 'GW Erco Shimano', points: 48 },
    youngLeader: { bib: 6, name: 'Diego Pescador', team: 'GW Erco Shimano', timeStr: '12h 46m 32s' },
    combativity: { bib: 2, name: 'Miguel Ángel López', team: 'Team Medellín-EPM' },
  },
  penalties: INITIAL_PENALTIES,
  signatures: {
    president: 'Álvaro Gómez Flórez (Presidente Colegio FCC)',
    commissaire1: 'Mauricio Salamanca (Comisario Regulador)',
    timekeeper: 'Carlos Andrés Pineda (Cronometrador Oficial)',
  },
};
