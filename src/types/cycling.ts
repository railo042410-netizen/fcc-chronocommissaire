/**
 * FCC ChronoCommissaire Pro - Modelos de Datos Tipados (TypeScript)
 * Federación Colombiana de Ciclismo - Colegio Nacional de Comisarios
 */

export type RiderCategory = 'Élite' | 'Sub-23' | 'Junior' | 'Damas';
export type LicenseStatus = 'active' | 'expired' | 'pending';
export type RiderRaceStatus = 'scheduled' | 'on_course' | 'finished' | 'dns' | 'dnf' | 'dsq' | 'incident';
export type CompetitionType = 'itt' | 'ttt' | 'road_race' | 'criterium';

export interface MedicalInsurance {
  policyNumber: string;
  insurer: string;
  validUntil: string;
  verified: boolean;
}

export interface Rider {
  bib: number;
  firstName: string;
  lastName: string;
  team: string;
  teamCode: string;
  category: RiderCategory;
  uciId: string; // Formato oficial UCI: 100 123 456 78
  fccLicense: string;
  licenseStatus: LicenseStatus;
  medicalInsurance: MedicalInsurance;
  generalRank?: number;
  country: string;
}

export interface IntermediateSplitConfig {
  id: string;
  name: string;
  distanceKm: number;
}

export interface ITTStageConfig {
  id: string;
  stageNumber: number;
  stageName: string;
  location: string;
  date: string;
  competitionType: CompetitionType;
  distanceKm: number;
  standardIntervalSec: number; // Ej: 60 seg (CRI/CRE)
  top10IntervalSec: number;     // Ej: 120 seg para los últimos 10 (CRI/CRE)
  top10Count: number;
  firstRiderStartTimeStr: string; // Ej: "09:00:00" / hora de salida masiva
  intermediateSplits: IntermediateSplitConfig[];
  elevationGainMeters: number;
  presidentCommissaire: string;
  timekeeperCommissaire: string;
  motoCommissaire: string;
  // CRE: tamaño de equipo y puesto que marca el tiempo oficial
  teamSize?: number;
  teamScoringPosition?: number;
  // Criterium / circuito
  laps?: number;
  // Ruta y criterium: bonificación de tiempo para el podio de etapa
  finishBonusSec?: number;
}

export interface ITTRiderTiming {
  bib: number;
  teamCode?: string;
  scheduledStartTimeStr: string;
  scheduledStartTimeMs: number;
  actualStartTimeMs: number | null;
  actualStartTimeStr: string | null;
  
  // Puntos de control intermedios (Split times)
  split1TimeMs: number | null;
  split1SpeedKmh?: number | null;
  split2TimeMs: number | null;
  split2SpeedKmh?: number | null;
  
  // Llegada y resultados
  finishTimeMs: number | null;
  finishTimeStr: string | null;
  finishOrder?: number | null;
  rawDurationMs: number | null; // finishTimeMs - (actualStartTimeMs ?? scheduledStartTimeMs)
  timePenaltyMs: number;        // Penalizaciones sumadas en tiempo
  bonusMs?: number;             // Bonificaciones de etapa (ruta/criterium)
  officialDurationMs: number | null; // rawDurationMs + timePenaltyMs - bonusMs
  averageSpeedKmh: number | null;
  gapLeaderMs: number | null;
  rank: number | null;
  // CRE: tiempo y puesto del equipo
  teamTimeMs?: number | null;
  teamRank?: number | null;
  teamGapLeaderMs?: number | null;
  // Criterium: vueltas completadas
  lapsCompleted?: number;
  
  // Estado e incidencias reglamentarias
  status: RiderRaceStatus;
  incidentType?: 'mechanical' | 'crash' | 're_route' | 'weather' | 'none';
  incidentNote?: string;
  mechanicalRerunApproved?: boolean;
  newAssignedStartTimeStr?: string;
  updatedAt: number;
}

export interface UCIRegulationArticle {
  code: string; // Ej: "2.12.007.4.1"
  shortTitle: string;
  description: string;
  defaultFineCHF: number;
  defaultTimePenaltySec: number;
  defaultPointsDeduction: number;
  category: 'Comportamiento' | 'Técnico' | 'Vehículos' | 'Medio Ambiente' | 'Seguridad';
}

export interface Penalty {
  id: string;
  timestamp: number;
  stageNumber: number;
  bib: number;
  riderName: string;
  team: string;
  uciArticle: string;
  infractionDescription: string;
  fineCHF: number;
  fineCOP: number; // Conversión oficial FCC
  timePenaltySec: number;
  pointsDeduction: number;
  commissaireName: string;
  role: string;
  notes?: string;
}

export interface StageHonorBoard {
  stageWinner: { bib: number; name: string; team: string; timeStr: string };
  gcLeader: { bib: number; name: string; team: string; totalTimeStr: string };
  mountainLeader: { bib: number; name: string; team: string; points: number };
  pointsLeader: { bib: number; name: string; team: string; points: number };
  youngLeader: { bib: number; name: string; team: string; timeStr: string };
  combativity: { bib: number; name: string; team: string };
}

export interface OfficialBulletin {
  id: string;
  stageNumber: number;
  stageTitle: string;
  date: string;
  place: string;
  weatherConditions: string;
  commissaireCommunique: string;
  juryDecisions: string[];
  honorBoard: StageHonorBoard;
  penalties: Penalty[];
  signatures: {
    president: string;
    commissaire1: string;
    timekeeper: string;
  };
}

export type OfflineActionType = 
  | 'RECORD_START' 
  | 'RECORD_SPLIT' 
  | 'RECORD_LAP'
  | 'RECORD_FINISH' 
  | 'ADJUST_TIME' 
  | 'LOG_PENALTY' 
  | 'UPDATE_STATUS'
  | 'CREATE_RIDER';

export interface OfflineSyncQueueItem {
  id: string;
  timestamp: number;
  actionType: OfflineActionType;
  payload: any;
  synced: boolean;
  attempts: number;
  lastAttempt?: number;
}

export interface SystemStatus {
  isOnline: boolean;
  storageType: 'IndexedDB' | 'LocalStorage';
  pendingSyncCount: number;
  lastSyncTimestamp: number | null;
  indexedDbHealthy: boolean;
  precisionClockOffsetMs: number;
}
