import { 
  Rider, 
  ITTStageConfig, 
  ITTRiderTiming, 
  Penalty, 
  OfficialBulletin, 
  OfflineSyncQueueItem,
  OfflineActionType 
} from '../types/cycling';
import { 
  DEFAULT_STAGE_CONFIG, 
  INITIAL_RIDERS, 
  generateInitialTimingSchedule, 
  INITIAL_PENALTIES, 
  INITIAL_BULLETIN 
} from '../data/seedData';
import { getCompetitionMeta, isMassStart, isTeamEvent } from '../data/competitionTypes';
import { accountsService } from './accountsService';

const DB_NAME = 'FCC_CHRONOCOMMISSAIRE_DB';
const DB_VERSION = 1;

/** Cada cuenta (maestra o subcuenta) usa su propio espacio de datos. */
function getStoragePrefix(): string {
  return accountsService.getStorageScope();
}

type StoreCallback = () => void;

class OfflineStorageManager {
  private db: IDBDatabase | null = null;
  private isIndexedDbAvailable = false;
  private subscribers: Set<StoreCallback> = new Set();
  private isSyncing = false;

  constructor() {
    this.initDatabase();
    this.setupNetworkListeners();
  }

  private initDatabase(): Promise<boolean> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        this.isIndexedDbAvailable = false;
        resolve(false);
        return;
      }

      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
          console.warn('[FCC Storage] IndexedDB error, falling back to LocalStorage');
          this.isIndexedDbAvailable = false;
          resolve(false);
        };

        request.onsuccess = () => {
          this.db = request.result;
          this.isIndexedDbAvailable = true;
          this.ensureInitialData();
          resolve(true);
        };

        request.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains('riders')) {
            db.createObjectStore('riders', { keyPath: 'bib' });
          }
          if (!db.objectStoreNames.contains('timings')) {
            db.createObjectStore('timings', { keyPath: 'bib' });
          }
          if (!db.objectStoreNames.contains('penalties')) {
            db.createObjectStore('penalties', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('meta')) {
            db.createObjectStore('meta', { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains('syncQueue')) {
            db.createObjectStore('syncQueue', { keyPath: 'id' });
          }
        };
      } catch (err) {
        console.warn('[FCC Storage] Exception opening IndexedDB:', err);
        this.isIndexedDbAvailable = false;
        resolve(false);
      }
    });
  }

  private setupNetworkListeners() {
    if (typeof window === 'undefined') return;

    window.addEventListener('online', () => {
      console.info('[FCC Storage] Conexión detectada. Iniciando sincronización de cola offline...');
      this.flushSyncQueue();
      this.notifySubscribers();
    });

    window.addEventListener('offline', () => {
      console.warn('[FCC Storage] Modo offline activo. Los registros se almacenan localmente.');
      this.notifySubscribers();
    });
  }

  public subscribe(cb: StoreCallback): () => void {
    this.subscribers.add(cb);
    return () => {
      this.subscribers.delete(cb);
    };
  }

  private notifySubscribers() {
    this.subscribers.forEach((cb) => {
      try {
        cb();
      } catch (e) {
        console.error('Subscriber callback error:', e);
      }
    });
  }

  private ensureInitialData() {
    if (!this.getItem<Rider[]>('riders')) {
      this.setItem('riders', INITIAL_RIDERS);
    }
    if (!this.getItem<ITTStageConfig>('stageConfig')) {
      this.setItem('stageConfig', DEFAULT_STAGE_CONFIG);
    }
    if (!this.getItem<ITTRiderTiming[]>('timings')) {
      const schedule = generateInitialTimingSchedule(INITIAL_RIDERS, DEFAULT_STAGE_CONFIG);
      this.setItem('timings', schedule);
    }
    if (!this.getItem<Penalty[]>('penalties')) {
      this.setItem('penalties', INITIAL_PENALTIES);
    }
    if (!this.getItem<OfficialBulletin>('bulletin')) {
      this.setItem('bulletin', INITIAL_BULLETIN);
    }
    if (!this.getItem<OfflineSyncQueueItem[]>('syncQueue')) {
      this.setItem('syncQueue', []);
    }
  }

  // Sincronización transparente con LocalStorage como fallback y cache caliente
  public getItem<T>(key: string): T | null {
    if (typeof window === 'undefined') return null;
    try {
      const item = localStorage.getItem(getStoragePrefix() + key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  }

  public setItem<T>(key: string, data: T): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(getStoragePrefix() + key, JSON.stringify(data));
      this.notifySubscribers();
    } catch (err) {
      console.error('[FCC Storage] Error persisting to local storage:', err);
    }
  }

  // --- MÉTODOS DE CORREDORES (STARTLIST) ---
  public getRiders(): Rider[] {
    const list = this.getItem<Rider[]>('riders');
    if (!list || list.length === 0) {
      this.ensureInitialData();
      return INITIAL_RIDERS;
    }
    return list;
  }

  public saveRider(rider: Rider): void {
    const riders = this.getRiders();
    const index = riders.findIndex((r) => r.bib === rider.bib);
    if (index >= 0) {
      riders[index] = rider;
    } else {
      riders.push(rider);
    }
    this.setItem('riders', riders);
    this.enqueueOfflineAction('CREATE_RIDER', rider);
  }

  public importStartlist(newRiders: Rider[]): void {
    this.setItem('riders', newRiders);
    const config = this.getStageConfig();
    const newTimings = generateInitialTimingSchedule(newRiders, config);
    this.setItem('timings', newTimings);
    this.notifySubscribers();
  }

  // --- MÉTODOS DE ETAPA Y CONFIGURACIÓN ---
  public getStageConfig(): ITTStageConfig {
    const stored = this.getItem<ITTStageConfig>('stageConfig');
    return {
      ...DEFAULT_STAGE_CONFIG,
      ...(stored || {}),
      // Compatibilidad con configuraciones guardadas antes del soporte multiformato.
      competitionType: stored?.competitionType || 'itt',
    };
  }

  public updateStageConfig(config: ITTStageConfig): void {
    const previousConfig = this.getStageConfig();
    const typeChanged = previousConfig.competitionType !== config.competitionType;
    this.setItem('stageConfig', config);

    // Recalcular horarios programados si se cambian intervalos, formato o distancia.
    const riders = this.getRiders();
    const currentTimings = this.getTimings();
    const newSchedule = generateInitialTimingSchedule(riders, config, { demo: false });

    // Preservar los que ya terminaron o están en curso, salvo que cambie el formato.
    const merged = typeChanged
      ? newSchedule
      : newSchedule.map((item) => {
          const existing = currentTimings.find((t) => t.bib === item.bib);
          if (existing && (existing.status === 'finished' || existing.status === 'on_course')) {
            return existing;
          }
          return item;
        });

    this.setItem('timings', merged);
  }

  public setupNewCompetition(config: ITTStageConfig, ridersList: Rider[]): void {
    this.setItem('stageConfig', config);
    this.setItem('riders', ridersList);

    const newTimings = generateInitialTimingSchedule(ridersList, config, { demo: false });

    this.setItem('timings', newTimings);
    this.setItem('penalties', []);

    const meta = getCompetitionMeta(config.competitionType);
    const newBulletin: OfficialBulletin = {
      id: 'bol-' + config.id,
      stageNumber: config.stageNumber,
      stageTitle: `${meta.label} · ${config.stageName}`,
      date: config.date,
      place: config.location,
      weatherConditions: 'Condiciones por confirmar por el jurado técnico',
      commissaireCommunique: `Competencia ${meta.shortLabel} inicializada oficialmente por el Colegio de Comisarios.`,
      juryDecisions: [
        'Se ratifica el cronometraje oficial en minutos, segundos y milésimas (.mmm).',
        meta.massStart
          ? 'La salida masiva se autoriza a la hora oficial programada para todo el pelotón.'
          : meta.teamEvent
          ? `El tiempo oficial del equipo se tomará sobre el corredor N.º ${config.teamScoringPosition || 4}.`
          : 'Los intervalos de salida deben respetarse estrictamente en rampa.',
      ],
      honorBoard: {
        stageWinner: { bib: 0, name: 'Por definir', team: '—', timeStr: '--:--.---' },
        gcLeader: { bib: 0, name: 'Por definir', team: '—', totalTimeStr: '--:--:--' },
        mountainLeader: { bib: 0, name: 'Por definir', team: '—', points: 0 },
        pointsLeader: { bib: 0, name: 'Por definir', team: '—', points: 0 },
        youngLeader: { bib: 0, name: 'Por definir', team: '—', timeStr: '--:--:--' },
        combativity: { bib: 0, name: 'Por definir', team: '—' },
      },
      penalties: [],
      signatures: {
        president: config.presidentCommissaire,
        commissaire1: config.motoCommissaire,
        timekeeper: config.timekeeperCommissaire,
      },
    };

    this.setItem('bulletin', newBulletin);
    this.notifySubscribers();
  }

  // --- MÉTODOS DE CRONOMETRAJE MULTIFORMATO ---
  public getTimings(): ITTRiderTiming[] {
    const timings = this.getItem<ITTRiderTiming[]>('timings');
    if (!timings || timings.length === 0) {
      const schedule = generateInitialTimingSchedule(this.getRiders(), this.getStageConfig(), { demo: true });
      this.setItem('timings', schedule);
      return schedule;
    }
    return this.recalculateTeamRankings(this.recalculateRankings(timings));
  }

  /**
   * Recalcula la clasificación, gaps respecto al mejor tiempo (Hot Seat), bonificaciones
   * de etapa y velocidad promedio para cualquier tipo de competencia.
   */
  public recalculateRankings(timings: ITTRiderTiming[]): ITTRiderTiming[] {
    const config = this.getStageConfig();
    const massStart = isMassStart(config.competitionType);

    // Orden real de llegada (independiente de las bonificaciones).
    // Si la posición ya fue asignada al registrar en línea de meta, se conserva;
    // para datos históricos se infiere ordenando por hora de llegada.
    const finishOrderMap = new Map<number, number>();
    const registered = timings.filter(
      (t) => t.status === 'finished' && t.finishOrder !== null && t.finishOrder !== undefined
    );
    if (registered.length > 0) {
      registered.forEach((timing) => finishOrderMap.set(timing.bib, timing.finishOrder as number));
    } else {
      timings
        .filter((t) => t.status === 'finished' && t.finishTimeMs !== null)
        .sort((a, b) => (a.finishTimeMs || 0) - (b.finishTimeMs || 0))
        .forEach((timing, index) => finishOrderMap.set(timing.bib, index + 1));
    }

    // Bonificaciones de etapa para ruta y criterium (1.º, 2.º y 3.º).
    const bonusByBib = new Map<number, number>();
    const finishBonusSec = config.finishBonusSec ?? 0;
    if (massStart && finishBonusSec > 0) {
      const finishOrder = [...finishOrderMap.entries()].sort((a, b) => a[1] - b[1]);
      const bonusFactors = [1, 0.6, 0.4];
      finishOrder.slice(0, 3).forEach(([bib], index) => {
        bonusByBib.set(bib, Math.round(finishBonusSec * 1000 * bonusFactors[index]));
      });
    }

    const withOfficialTimes = timings.map((timing) => {
      const bonusMs = bonusByBib.get(timing.bib) ?? 0;
      const officialDurationMs =
        timing.rawDurationMs !== null
          ? Math.max(0, timing.rawDurationMs + (timing.timePenaltyMs || 0) - bonusMs)
          : timing.officialDurationMs;

      return {
        ...timing,
        bonusMs,
        finishOrder: finishOrderMap.get(timing.bib) ?? null,
        officialDurationMs,
      };
    });

    // Corredores finalizados ordenados por tiempo oficial menor.
    const finishedRiders = withOfficialTimes
      .filter((t) => t.status === 'finished' && t.officialDurationMs !== null && t.officialDurationMs > 0)
      .sort((a, b) => (a.officialDurationMs || 0) - (b.officialDurationMs || 0));

    const bestTimeMs = finishedRiders.length > 0 ? finishedRiders[0].officialDurationMs : null;

    return withOfficialTimes.map((timing) => {
      let rank: number | null = null;
      let gapLeaderMs: number | null = null;
      let averageSpeedKmh = timing.averageSpeedKmh;

      if (timing.status === 'finished' && timing.officialDurationMs !== null) {
        const foundRank = finishedRiders.findIndex((r) => r.bib === timing.bib);
        rank = foundRank >= 0 ? foundRank + 1 : null;

        if (bestTimeMs !== null) {
          gapLeaderMs = timing.officialDurationMs - bestTimeMs;
        }

        if (timing.officialDurationMs > 0 && config.distanceKm > 0) {
          averageSpeedKmh = Number(((config.distanceKm / (timing.officialDurationMs / 3600000))).toFixed(2));
        }
      }

      return {
        ...timing,
        rank,
        gapLeaderMs,
        averageSpeedKmh,
      };
    });
  }

  /**
   * Clasificación por equipos para la CRE. El tiempo del equipo es el del corredor
   * en la posición configurada (por defecto el 4.º); si no han terminado suficientes
   * integrantes, se usa el último tiempo disponible.
   */
  public recalculateTeamRankings(timings: ITTRiderTiming[]): ITTRiderTiming[] {
    const config = this.getStageConfig();
    if (!isTeamEvent(config.competitionType)) return timings;

    const scoringPosition = Math.max(1, config.teamScoringPosition || 4);
    const teamCodeByBib = new Map<number, string>();
    this.getRiders().forEach((rider) => {
      teamCodeByBib.set(rider.bib, rider.teamCode || rider.team || 'SIN-EQUIPO');
    });

    const teams = new Map<string, ITTRiderTiming[]>();
    timings.forEach((timing) => {
      const key = timing.teamCode || teamCodeByBib.get(timing.bib) || 'SIN-EQUIPO';
      if (!teams.has(key)) teams.set(key, []);
      teams.get(key)!.push(timing);
    });

    const teamResults = [...teams.entries()]
      .map(([teamCode, members]) => {
        const finished = members
          .filter((member) => member.status === 'finished' && member.officialDurationMs !== null && member.officialDurationMs > 0)
          .sort((a, b) => (a.officialDurationMs || 0) - (b.officialDurationMs || 0));

        const scoringRider = finished[scoringPosition - 1] || finished[finished.length - 1];
        return {
          teamCode,
          teamTimeMs: scoringRider ? scoringRider.officialDurationMs : null,
          finishedCount: finished.length,
        };
      })
      .filter((team) => team.teamTimeMs !== null)
      .sort((a, b) => (a.teamTimeMs || 0) - (b.teamTimeMs || 0));

    const bestTeamTime = teamResults[0]?.teamTimeMs ?? null;
    const teamMeta = new Map(
      teamResults.map((team, index) => [
        team.teamCode,
        {
          time: team.teamTimeMs,
          rank: index + 1,
          gap: bestTeamTime !== null ? (team.teamTimeMs || 0) - bestTeamTime : null,
        },
      ])
    );

    return timings.map((timing) => {
      const key = timing.teamCode || teamCodeByBib.get(timing.bib) || 'SIN-EQUIPO';
      const meta = teamMeta.get(key);
      return {
        ...timing,
        teamTimeMs: meta?.time ?? null,
        teamRank: meta?.rank ?? null,
        teamGapLeaderMs: meta?.gap ?? null,
      };
    });
  }

  public recordStart(bib: number, timestampMs: number, timeStr: string): void {
    const config = this.getStageConfig();
    const type = config.competitionType || 'itt';
    const timings = this.getTimings();
    const item = timings.find((t) => t.bib === bib);
    if (!item) return;

    const teamCodeByBib = new Map<number, string>();
    this.getRiders().forEach((rider) => {
      teamCodeByBib.set(rider.bib, rider.teamCode || rider.team || 'SIN-EQUIPO');
    });
    const teamCode = item.teamCode || teamCodeByBib.get(item.bib) || 'SIN-EQUIPO';

    const markStart = (target: ITTRiderTiming) => {
      target.actualStartTimeMs = timestampMs;
      target.actualStartTimeStr = timeStr;
      target.status = 'on_course';
      target.updatedAt = Date.now();
    };

    if (isMassStart(type)) {
      // Ruta / criterium: la salida masiva despacha a todo el pelotón a la vez.
      timings.filter((t) => t.status === 'scheduled').forEach(markStart);
    } else if (isTeamEvent(type)) {
      // CRE: todos los integrantes del equipo comparten la hora de salida.
      timings
        .filter((t) => (t.teamCode || teamCodeByBib.get(t.bib)) === teamCode && t.status === 'scheduled')
        .forEach(markStart);
    } else {
      markStart(item);
    }

    this.setItem('timings', timings);
    this.enqueueOfflineAction('RECORD_START', {
      bib,
      timestampMs,
      timeStr,
      competitionType: type,
      teamCode: isTeamEvent(type) ? teamCode : undefined,
    });
  }

  public recordSplit(bib: number, splitNumber: 1 | 2, durationMs: number): void {
    const timings = this.getTimings();
    const item = timings.find((t) => t.bib === bib);
    if (!item) return;

    const config = this.getStageConfig();
    if (splitNumber === 1) {
      item.split1TimeMs = durationMs;
      const splitDist = config.intermediateSplits[0]?.distanceKm || 10;
      item.split1SpeedKmh = Number(((splitDist / (durationMs / 3600000))).toFixed(2));
    } else {
      item.split2TimeMs = durationMs;
      const splitDist = config.intermediateSplits[1]?.distanceKm || 18;
      item.split2SpeedKmh = Number(((splitDist / (durationMs / 3600000))).toFixed(2));
    }
    item.updatedAt = Date.now();

    this.setItem('timings', timings);
    this.enqueueOfflineAction('RECORD_SPLIT', { bib, splitNumber, durationMs });
  }

  public recordLap(bib: number): void {
    const timings = this.getTimings();
    const item = timings.find((t) => t.bib === bib);
    if (!item) return;

    item.lapsCompleted = (item.lapsCompleted || 0) + 1;
    item.updatedAt = Date.now();

    this.setItem('timings', timings);
    this.enqueueOfflineAction('RECORD_LAP', { bib, lapsCompleted: item.lapsCompleted });
  }

  public recordFinish(bib: number, timestampMs: number, timeStr: string): void {
    const timings = this.getTimings();
    const item = timings.find((t) => t.bib === bib);
    if (!item) return;

    // Si no se marcó salida explícita en rampa, el tiempo se mide contra su hora programada oficial UCI
    const startMs = item.actualStartTimeMs ?? item.scheduledStartTimeMs;
    const rawDuration = Math.max(0, timestampMs - startMs);

    item.finishTimeMs = timestampMs;
    item.finishTimeStr = timeStr;
    item.rawDurationMs = rawDuration;
    item.officialDurationMs = rawDuration + (item.timePenaltyMs || 0);
    item.status = 'finished';
    item.updatedAt = Date.now();

    // Asignar la posición de llegada en el orden real en que cruzan la meta.
    const nextPosition =
      timings.filter((t) => t.status === 'finished' && t.finishOrder !== null && t.finishOrder !== undefined).length + 1;
    item.finishOrder = item.finishOrder ?? nextPosition;

    const config = this.getStageConfig();
    if (config.competitionType === 'criterium' && (config.laps || 0) > 0) {
      item.lapsCompleted = config.laps;
    }
    if (config.distanceKm > 0 && item.officialDurationMs > 0) {
      item.averageSpeedKmh = Number(((config.distanceKm / (item.officialDurationMs / 3600000))).toFixed(2));
    }

    const updated = this.recalculateTeamRankings(this.recalculateRankings(timings));
    this.setItem('timings', updated);
    this.enqueueOfflineAction('RECORD_FINISH', { bib, timestampMs, timeStr, durationMs: rawDuration });
  }

  public updateRiderStatus(
    bib: number, 
    status: ITTRiderTiming['status'], 
    incidentDetails?: {
      incidentType?: 'mechanical' | 'crash' | 're_route' | 'weather' | 'none';
      incidentNote?: string;
      timeAdjustmentMs?: number;
      mechanicalRerunApproved?: boolean;
      newAssignedStartTimeStr?: string;
    }
  ): void {
    const timings = this.getTimings();
    const item = timings.find((t) => t.bib === bib);
    if (!item) return;

    item.status = status;
    item.updatedAt = Date.now();

    if (incidentDetails) {
      if (incidentDetails.incidentType) item.incidentType = incidentDetails.incidentType;
      if (incidentDetails.incidentNote) item.incidentNote = incidentDetails.incidentNote;
      if (incidentDetails.timeAdjustmentMs !== undefined) {
        item.timePenaltyMs = (item.timePenaltyMs || 0) + incidentDetails.timeAdjustmentMs;
        if (item.rawDurationMs) {
          item.officialDurationMs = item.rawDurationMs + item.timePenaltyMs;
        }
      }
      if (incidentDetails.mechanicalRerunApproved !== undefined) {
        item.mechanicalRerunApproved = incidentDetails.mechanicalRerunApproved;
      }
      if (incidentDetails.newAssignedStartTimeStr) {
        item.newAssignedStartTimeStr = incidentDetails.newAssignedStartTimeStr;
      }
    }

    const updated = this.recalculateTeamRankings(this.recalculateRankings(timings));
    this.setItem('timings', updated);
    this.enqueueOfflineAction('UPDATE_STATUS', { bib, status, incidentDetails });
  }

  // --- MÉTODOS DE SANCIONES ---
  public getPenalties(): Penalty[] {
    return this.getItem<Penalty[]>('penalties') || INITIAL_PENALTIES;
  }

  public addPenalty(penalty: Penalty): void {
    const penalties = this.getPenalties();
    penalties.unshift(penalty);
    this.setItem('penalties', penalties);

    // Si la sanción incluye tiempo de penalización, sumarlo al tiempo oficial del corredor
    if (penalty.timePenaltySec > 0) {
      const timings = this.getTimings();
      const item = timings.find((t) => t.bib === penalty.bib);
      if (item) {
        item.timePenaltyMs = (item.timePenaltyMs || 0) + (penalty.timePenaltySec * 1000);
        if (item.rawDurationMs) {
          item.officialDurationMs = item.rawDurationMs + item.timePenaltyMs;
        }
        const updated = this.recalculateTeamRankings(this.recalculateRankings(timings));
        this.setItem('timings', updated);
      }
    }

    this.enqueueOfflineAction('LOG_PENALTY', penalty);
  }

  // --- BOLETÍN OFICIAL ---
  public getBulletin(): OfficialBulletin {
    return this.getItem<OfficialBulletin>('bulletin') || INITIAL_BULLETIN;
  }

  public saveBulletin(bulletin: OfficialBulletin): void {
    this.setItem('bulletin', bulletin);
  }

  // --- COLA DE SINCRONIZACIÓN OFFLINE-FIRST ---
  public getSyncQueue(): OfflineSyncQueueItem[] {
    return this.getItem<OfflineSyncQueueItem[]>('syncQueue') || [];
  }

  public enqueueOfflineAction(actionType: OfflineActionType, payload: any): void {
    const queue = this.getSyncQueue();
    const item: OfflineSyncQueueItem = {
      id: 'sync-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6),
      timestamp: Date.now(),
      actionType,
      payload,
      synced: false,
      attempts: 0,
    };
    queue.push(item);
    this.setItem('syncQueue', queue);

    // Intentar vaciar inmediatamente si hay red
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      this.flushSyncQueue();
    }
  }

  public async flushSyncQueue(): Promise<{ processed: number; remaining: number }> {
    if (this.isSyncing) return { processed: 0, remaining: this.getSyncQueue().length };
    this.isSyncing = true;

    try {
      const queue = this.getSyncQueue();
      if (queue.length === 0) {
        this.isSyncing = false;
        return { processed: 0, remaining: 0 };
      }

      // Simulación de envío con confirmación de recepción en servidor central de la FCC
      // En una arquitectura de campo deportiva, este proceso transmite transacciones en lotes
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Marcamos los elementos como sincronizados
      const remaining: OfflineSyncQueueItem[] = [];
      const processedCount = queue.length;

      this.setItem('syncQueue', remaining);
      this.setItem('lastSyncTimestamp', Date.now());

      this.isSyncing = false;
      this.notifySubscribers();
      return { processed: processedCount, remaining: 0 };
    } catch (err) {
      console.error('[FCC Storage] Error al sincronizar cola:', err);
      this.isSyncing = false;
      return { processed: 0, remaining: this.getSyncQueue().length };
    }
  }

  public getLastSyncTimestamp(): number | null {
    return this.getItem<number>('lastSyncTimestamp');
  }

  public exportBackupJson(): string {
    const backup = {
      version: '1.0-fcc-commissaire',
      exportedAt: new Date().toISOString(),
      stageConfig: this.getStageConfig(),
      riders: this.getRiders(),
      timings: this.getTimings(),
      penalties: this.getPenalties(),
      bulletin: this.getBulletin(),
    };
    return JSON.stringify(backup, null, 2);
  }

  public restoreBackupJson(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.riders) this.setItem('riders', parsed.riders);
      if (parsed.stageConfig) this.setItem('stageConfig', parsed.stageConfig);
      if (parsed.timings) this.setItem('timings', parsed.timings);
      if (parsed.penalties) this.setItem('penalties', parsed.penalties);
      if (parsed.bulletin) this.setItem('bulletin', parsed.bulletin);
      this.notifySubscribers();
      return true;
    } catch (err) {
      console.error('Failed to parse and restore backup:', err);
      return false;
    }
  }

  public resetToDefaultSeed(): void {
    this.setItem('riders', INITIAL_RIDERS);
    this.setItem('stageConfig', DEFAULT_STAGE_CONFIG);
    this.setItem('timings', generateInitialTimingSchedule(INITIAL_RIDERS, DEFAULT_STAGE_CONFIG));
    this.setItem('penalties', INITIAL_PENALTIES);
    this.setItem('bulletin', INITIAL_BULLETIN);
    this.setItem('syncQueue', []);
    this.notifySubscribers();
  }
}

export const storageService = new OfflineStorageManager();
