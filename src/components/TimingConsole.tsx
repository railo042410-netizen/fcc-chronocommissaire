import React, { useState, useEffect, useMemo } from 'react';
import { 
  Rider, 
  ITTStageConfig, 
  ITTRiderTiming, 
  RiderRaceStatus,
  CompetitionType
} from '../types/cycling';
import { storageService } from '../services/storageService';
import { timerEngine } from '../services/timerEngine';
import { 
  COMPETITION_TYPES, 
  getCompetitionMeta, 
  isMassStart, 
  isTeamEvent 
} from '../data/competitionTypes';
import { 
  Timer, 
  Flag, 
  Play, 
  Pause,
  RotateCcw,
  RefreshCw,
  CheckCircle, 
  Trophy, 
  Wrench, 
  AlertCircle, 
  Clock, 
  Gauge, 
  Sliders, 
  Flame, 
  X,
  Activity,
  PlusCircle,
  Users,
  MapPin,
  Calendar,
  Layers,
  Sparkles
} from 'lucide-react';

interface TimingConsoleProps {
  stageConfig: ITTStageConfig;
  riders: Rider[];
  timings: ITTRiderTiming[];
  onTimingsUpdated: () => void;
  onConfigUpdated: (newConfig: ITTStageConfig) => void;
  highContrastMode: boolean;
}

export const TimingConsole: React.FC<TimingConsoleProps> = ({
  stageConfig,
  riders,
  timings,
  onTimingsUpdated,
  onConfigUpdated,
  highContrastMode,
}) => {
  const competitionType = stageConfig.competitionType || 'itt';
  const competitionMeta = getCompetitionMeta(competitionType);
  const massStart = isMassStart(competitionType);
  const teamEvent = isTeamEvent(competitionType);

  // Master clock state ticking every 30ms for ultra fluid millisecond precision
  const [masterTime, setMasterTime] = useState<number>(timerEngine.getMasterTimeMs());
  const [isClockPaused, setIsClockPaused] = useState<boolean>(timerEngine.isClockPaused());
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'oncourse' | 'positions' | 'schedule'>('leaderboard');
  
  // Quick marking inputs
  const [selectedBib, setSelectedBib] = useState<number | ''>('');
  const [quickpadInput, setQuickpadInput] = useState<string>('');
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Línea de meta: parar el cronómetro, registrar dorsal y generar posiciones
  const [arrivalBib, setArrivalBib] = useState<string>('');

  // Interval config modal
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [tempStandardInterval, setTempStandardInterval] = useState(stageConfig.standardIntervalSec);
  const [tempTop10Interval, setTempTop10Interval] = useState(stageConfig.top10IntervalSec);
  const [tempTop10Count, setTempTop10Count] = useState(stageConfig.top10Count);
  const [tempDistanceKm, setTempDistanceKm] = useState(stageConfig.distanceKm);
  const [tempTeamSize, setTempTeamSize] = useState(stageConfig.teamSize || 6);
  const [tempTeamScoring, setTempTeamScoring] = useState(stageConfig.teamScoringPosition || 4);
  const [tempLaps, setTempLaps] = useState(stageConfig.laps || 8);
  const [tempFinishBonus, setTempFinishBonus] = useState(stageConfig.finishBonusSec ?? 10);

  // NEW COMPETITION BUILDER MODAL
  const [showNewCompetitionModal, setShowNewCompetitionModal] = useState(false);
  const [compType, setCompType] = useState<CompetitionType>(competitionType);
  const [compTeamSize, setCompTeamSize] = useState(stageConfig.teamSize || 6);
  const [compTeamScoring, setCompTeamScoring] = useState(stageConfig.teamScoringPosition || 4);
  const [compLaps, setCompLaps] = useState(stageConfig.laps || 8);
  const [compFinishBonus, setCompFinishBonus] = useState(stageConfig.finishBonusSec ?? 10);
  const [compName, setCompName] = useState('Campeonato Nacional Contrarreloj Individual Élite');
  const [compLocation, setCompLocation] = useState('Boyacá — Altiplano Cundiboyacense (2,590 msnm)');
  const [compDate, setCompDate] = useState(new Date().toISOString().slice(0, 10));
  const [compDistanceKm, setCompDistanceKm] = useState(28.4);
  const [compFirstRiderTime, setCompFirstRiderTime] = useState('09:00:00');
  const [compStandardInterval, setCompStandardInterval] = useState(60);
  const [compTopGroupInterval, setCompTopGroupInterval] = useState(120);
  const [compTopGroupCount, setCompTopGroupCount] = useState(10);
  const [compSplit1Name, setCompSplit1Name] = useState('T1 - Cruce Variante Duitama');
  const [compSplit1Km, setCompSplit1Km] = useState(12.5);
  const [compSplit2Name, setCompSplit2Name] = useState('T2 - Retorno Paipa Termales');
  const [compSplit2Km, setCompSplit2Km] = useState(21.8);
  const [compPresident, setCompPresident] = useState(stageConfig.presidentCommissaire || 'Com. Nac. Álvaro Gómez Flórez');
  const [compTimekeeper, setCompTimekeeper] = useState(stageConfig.timekeeperCommissaire || 'Com. Crono. Carlos Andrés Pineda');

  // Incident & Mechanical modal
  const [incidentModalRider, setIncidentModalRider] = useState<ITTRiderTiming | null>(null);
  const [incidentType, setIncidentType] = useState<'mechanical' | 'crash' | 're_route' | 'weather'>('mechanical');
  const [incidentNote, setIncidentNote] = useState('');
  const [timeAdjustmentSec, setTimeAdjustmentSec] = useState<number>(0);
  const [approveRerun, setApproveRerun] = useState(false);
  const [newStartTimeStr, setNewStartTimeStr] = useState('');

  // Ramp countdown acoustic state
  const [lastBeepSecond, setLastBeepSecond] = useState<number | null>(null);

  // Master Clock tick with 30ms interval for fluid millisecond resolution
  useEffect(() => {
    const interval = setInterval(() => {
      const now = timerEngine.getMasterTimeMs();
      setMasterTime(now);
      setIsClockPaused(timerEngine.isClockPaused());
    }, 30);

    return () => clearInterval(interval);
  }, []);

  // Map bib to Rider details for fast lookups
  const riderMap = useMemo(() => {
    const map = new Map<number, Rider>();
    riders.forEach((r) => map.set(r.bib, r));
    return map;
  }, [riders]);

  // Derived groups of timings
  const scheduledList = useMemo(() => {
    return timings
      .filter((t) => t.status === 'scheduled')
      .sort((a, b) => a.scheduledStartTimeMs - b.scheduledStartTimeMs);
  }, [timings]);

  const onCourseList = useMemo(() => {
    return timings
      .filter((t) => t.status === 'on_course')
      .sort((a, b) => (b.actualStartTimeMs ?? b.scheduledStartTimeMs) - (a.actualStartTimeMs ?? a.scheduledStartTimeMs));
  }, [timings]);

  const finishedList = useMemo(() => {
    return timings
      .filter((t) => t.status === 'finished' && t.officialDurationMs !== null && t.officialDurationMs > 0)
      .sort((a, b) => (a.officialDurationMs || 0) - (b.officialDurationMs || 0));
  }, [timings]);

  // Provisional leader ("Silla Caliente / Hot Seat")
  const hotSeatLeader = finishedList.length > 0 ? finishedList[0] : null;
  const hotSeatRider = hotSeatLeader ? riderMap.get(hotSeatLeader.bib) : null;

  // Posiciones de llegada (orden real en que cruzaron la meta).
  const arrivalPositions = useMemo(() => {
    return timings
      .filter((t) => t.status === 'finished' && t.finishOrder !== null && t.finishOrder !== undefined)
      .sort((a, b) => (a.finishOrder || 0) - (b.finishOrder || 0));
  }, [timings]);

  // Next rider on the start ramp
  const nextRiderOnRamp = scheduledList.length > 0 ? scheduledList[0] : null;
  const nextRampRiderData = nextRiderOnRamp ? riderMap.get(nextRiderOnRamp.bib) : null;

  // Clasificación por equipos para la CRE.
  const teamLeaderboard = useMemo(() => {
    if (!teamEvent) return [];
    const teams = new Map<string, {
      teamCode: string;
      teamName: string;
      teamTimeMs: number | null;
      teamRank: number | null;
      teamGapLeaderMs: number | null;
      finished: number;
      total: number;
    }>();

    timings.forEach((timing) => {
      const rider = riderMap.get(timing.bib);
      const teamCode = timing.teamCode || rider?.teamCode || rider?.team || 'SIN-EQUIPO';
      let entry = teams.get(teamCode);
      if (!entry) {
        entry = {
          teamCode,
          teamName: rider?.team || teamCode,
          teamTimeMs: null,
          teamRank: null,
          teamGapLeaderMs: null,
          finished: 0,
          total: 0,
        };
        teams.set(teamCode, entry);
      }
      entry.total += 1;
      if (timing.status === 'finished') entry.finished += 1;
      if (timing.teamTimeMs !== null && timing.teamTimeMs !== undefined) entry.teamTimeMs = timing.teamTimeMs;
      if (timing.teamRank !== null && timing.teamRank !== undefined) entry.teamRank = timing.teamRank;
      if (timing.teamGapLeaderMs !== null && timing.teamGapLeaderMs !== undefined) entry.teamGapLeaderMs = timing.teamGapLeaderMs;
    });

    return [...teams.values()]
      .filter((team) => team.teamTimeMs !== null)
      .sort((a, b) => (a.teamRank ?? 999) - (b.teamRank ?? 999));
  }, [timings, riderMap, teamEvent]);

  const nextRampTeamCode = nextRiderOnRamp
    ? (nextRiderOnRamp.teamCode || riderMap.get(nextRiderOnRamp.bib)?.teamCode || '')
    : '';
  const nextRampTeamMembers = teamEvent
    ? riders.filter((rider) => (rider.teamCode || rider.team) === nextRampTeamCode)
    : [];
  const nextRampTeamName = nextRampTeamMembers[0]?.team || nextRampTeamCode;

  // Countdown to next scheduled start
  const rampCountdownSec = useMemo(() => {
    if (!nextRiderOnRamp) return null;
    // En modo cronómetro la referencia es la hora real; el tiempo del motor
    // es transcurrido desde cero y no es comparable con la hora programada.
    const referenceNow = timerEngine.getClockMode() === 'zero' ? Date.now() : masterTime;
    const diffMs = nextRiderOnRamp.scheduledStartTimeMs - referenceNow;
    return Math.ceil(diffMs / 1000);
  }, [nextRiderOnRamp, masterTime]);

  // Sound triggers for start ramp (5-4-3-2-1 acoustic countdown)
  useEffect(() => {
    if (rampCountdownSec !== null && rampCountdownSec >= 0 && rampCountdownSec <= 5 && !isClockPaused) {
      if (lastBeepSecond !== rampCountdownSec) {
        setLastBeepSecond(rampCountdownSec);
        if (rampCountdownSec === 0) {
          timerEngine.playRampBeep(true); // Long start tone
        } else {
          timerEngine.playRampBeep(false); // Short countdown beep
        }
      }
    }
  }, [rampCountdownSec, lastBeepSecond, isClockPaused]);

  // --- ACTIONS ---

  const showNotification = (msg: string) => {
    setActionSuccessMessage(msg);
    setTimeout(() => setActionSuccessMessage(null), 3500);
  };

  // Clock Control Handlers: PAUSE / RESUME / RESET / ZERO START / UTC
  const handleTogglePauseClock = () => {
    if (timerEngine.isClockPaused()) {
      timerEngine.resumeClock();
      setIsClockPaused(false);
      showNotification('CRONÓMETRO REANUDADO');
    } else {
      timerEngine.pauseClock();
      setIsClockPaused(true);
      showNotification('CRONÓMETRO DETENIDO / CONGELADO EN MILÉSIMAS');
    }
  };

  const handleStartFromZero = () => {
    timerEngine.startFromZero();
    setIsClockPaused(false);
    setMasterTime(0);
    showNotification('CRONÓMETRO INICIADO EN MARCHA DESDE CERO (00:00:00.000)');
  };

  const handleResetToZero = () => {
    timerEngine.resetToZero(false);
    setIsClockPaused(true);
    setMasterTime(0);
    showNotification('CRONÓMETRO PUESTO EN CERO (00:00:00.000 - LISTO)');
  };

  const handleResetClock = () => {
    // Reiniciar el reloj al instante de inicio programado de la etapa
    const baseParts = stageConfig.firstRiderStartTimeStr.split(':').map(Number);
    const targetDate = new Date();
    targetDate.setHours(baseParts[0], baseParts[1], baseParts[2] || 0, 0);
    timerEngine.resetToTime(targetDate.getTime());
    setMasterTime(targetDate.getTime());
    showNotification(`RELOJ MAESTRO REINICIADO A HORA DE LARGADA (${stageConfig.firstRiderStartTimeStr}.000)`);
  };

  const handleSyncUTC = () => {
    timerEngine.syncWithSystemUTC();
    setIsClockPaused(false);
    setMasterTime(Date.now());
    showNotification('RELOJ MAESTRO SINCRONIZADO CON HORA OFICIAL UTC DE CARRERA');
  };

  const handleMarkStart = (bibToMark?: number) => {
    const bib = bibToMark ?? (selectedBib !== '' ? Number(selectedBib) : (nextRiderOnRamp ? nextRiderOnRamp.bib : null));
    if (!bib) return;

    const now = timerEngine.getMasterTimeMs();
    const timeStr = timerEngine.formatTimeOfDay(now, true);
    storageService.recordStart(bib, now, timeStr);
    onTimingsUpdated();

    const rider = riderMap.get(bib);
    if (massStart) {
      showNotification(`SALIDA MASIVA OFICIAL REGISTRADA a las ${timeStr} · ${scheduledList.length} corredores en ruta`);
    } else if (teamEvent) {
      showNotification(`SALIDA DE EQUIPO ${rider?.team || ''} a las ${timeStr}`);
    } else {
      showNotification(`SALIDA MARCADA: Dorsal #${bib} (${rider?.lastName || 'Corredor'}) a las ${timeStr}`);
    }
    if (selectedBib === bib) setSelectedBib('');
    setQuickpadInput('');
  };

  const handleMarkFinish = (bibToMark?: number) => {
    const bib = bibToMark ?? (selectedBib !== '' ? Number(selectedBib) : (onCourseList.length > 0 ? onCourseList[0].bib : null));
    if (!bib) return;

    const now = timerEngine.getMasterTimeMs();
    const timeStr = timerEngine.formatTimeOfDay(now, true);
    storageService.recordFinish(bib, now, timeStr);
    onTimingsUpdated();

    const rider = riderMap.get(bib);
    if (teamEvent) {
      showNotification(`META DE EQUIPO: ${rider?.team || 'Equipo'} · Dorsal #${bib} en ${timeStr}`);
    } else {
      showNotification(`META CONFIRMADA: Dorsal #${bib} (${rider?.lastName || 'Corredor'}) en ${timeStr}`);
    }
    if (selectedBib === bib) setSelectedBib('');
    setQuickpadInput('');
  };

  /**
   * Registra la llegada de un dorsal capturando la hora actual del cronómetro.
   * @param freeze true congela el reloj antes de registrar; false lo deja corriendo.
   */
  const registerArrival = (bib: number, freeze: boolean) => {
    const existing = timings.find((t) => t.bib === bib);
    if (!existing) {
      showNotification(`DORSAL #${bib} NO ESTÁ EN LA CARRERA`);
      return;
    }
    if (existing.status === 'finished') {
      showNotification(`DORSAL #${bib} YA ESTÁ REGISTRADO EN META (POSICIÓN ${existing.finishOrder || '—'})`);
      return;
    }

    if (freeze && !timerEngine.isClockPaused()) {
      timerEngine.pauseClock();
      setIsClockPaused(true);
    }

    const now = timerEngine.getMasterTimeMs();
    const timeStr = timerEngine.formatTimeOfDay(now, true);
    storageService.recordFinish(bib, now, timeStr);
    onTimingsUpdated();

    const registered = storageService.getTimings().find((t) => t.bib === bib);
    const position = registered?.finishOrder ?? null;
    const rider = riderMap.get(bib);

    showNotification(
      `POSICIÓN ${position ?? '—'} · DORSAL #${bib} ${rider ? `${rider.lastName.toUpperCase()} ${rider.firstName}` : ''} · ${timeStr}` +
        (freeze ? ' · CRONÓMETRO CONGELADO' : ' · CARRERA EN MARCHA')
    );
    setArrivalBib('');
    setSelectedBib('');
    setQuickpadInput('');
  };

  const readArrivalBib = (): number | null => {
    const bib = parseInt(arrivalBib, 10);
    if (!bib || bib <= 0) {
      showNotification('INGRESE UN DORSAL VÁLIDO PARA REGISTRAR LA LLEGADA');
      return null;
    }
    return bib;
  };

  /** Registro con la carrera en marcha: el cronómetro NO se detiene. */
  const handleRegisterArrivalLive = () => {
    const bib = readArrivalBib();
    if (bib !== null) registerArrival(bib, false);
  };

  /** Detiene (congela) el cronómetro en el instante exacto y registra el dorsal. */
  const handleStopAndRegisterArrival = () => {
    const bib = readArrivalBib();
    if (bib !== null) registerArrival(bib, true);
  };

  const handleResumeArrivalClock = () => {
    if (!timerEngine.isClockPaused()) return;
    timerEngine.resumeClock();
    setIsClockPaused(false);
    showNotification('CRONÓMETRO REANUDADO · SIGUIENTE CORREDOR EN RUTA');
  };

  const handleMarkSplit = (splitNum: 1 | 2, bibToMark: number) => {
    const item = timings.find((t) => t.bib === bibToMark);
    if (!item) return;

    const startMs = item.actualStartTimeMs ?? item.scheduledStartTimeMs;
    const now = timerEngine.getMasterTimeMs();
    const duration = Math.max(0, now - startMs);

    storageService.recordSplit(bibToMark, splitNum, duration);
    onTimingsUpdated();
    showNotification(`SPLIT T${splitNum} REGISTRADO: Dorsal #${bibToMark} en ${timerEngine.formatDuration(duration, true)}`);
  };

  const handleRecordLap = (bibToMark: number) => {
    storageService.recordLap(bibToMark);
    onTimingsUpdated();
    showNotification(`VUELTA REGISTRADA: Dorsal #${bibToMark}`);
  };

  const handleQuickpadSubmit = (action: 'start' | 'finish') => {
    const bibNum = parseInt(quickpadInput, 10);
    if (isNaN(bibNum) || bibNum <= 0) return;

    if (action === 'start') {
      handleMarkStart(bibNum);
    } else {
      handleMarkFinish(bibNum);
    }
  };

  const handleOpenIncidentModal = (timing: ITTRiderTiming) => {
    setIncidentModalRider(timing);
    setIncidentType(timing.incidentType && timing.incidentType !== 'none' ? timing.incidentType : 'mechanical');
    setIncidentNote(timing.incidentNote || '');
    setTimeAdjustmentSec(timing.timePenaltyMs ? timing.timePenaltyMs / 1000 : 0);
    setApproveRerun(timing.mechanicalRerunApproved || false);
    setNewStartTimeStr(timing.newAssignedStartTimeStr || '');
  };

  const handleSaveIncident = () => {
    if (!incidentModalRider) return;

    const adjustmentMs = timeAdjustmentSec * 1000;
    const newStatus: RiderRaceStatus = approveRerun ? 'scheduled' : incidentModalRider.status;

    storageService.updateRiderStatus(incidentModalRider.bib, newStatus, {
      incidentType,
      incidentNote,
      timeAdjustmentMs: adjustmentMs - incidentModalRider.timePenaltyMs,
      mechanicalRerunApproved: approveRerun,
      newAssignedStartTimeStr: approveRerun ? newStartTimeStr : undefined,
    });

    onTimingsUpdated();
    showNotification(`INCIDENCIA TÉCNICA REGISTRADA: Dorsal #${incidentModalRider.bib}`);
    setIncidentModalRider(null);
  };

  const handleSaveConfig = () => {
    const updated: ITTStageConfig = {
      ...stageConfig,
      standardIntervalSec: Number(tempStandardInterval),
      top10IntervalSec: Number(tempTop10Interval),
      top10Count: Number(tempTop10Count),
      distanceKm: Number(tempDistanceKm),
      teamSize: Number(tempTeamSize),
      teamScoringPosition: Number(tempTeamScoring),
      laps: Number(tempLaps),
      finishBonusSec: Number(tempFinishBonus),
    };
    storageService.updateStageConfig(updated);
    onConfigUpdated(updated);
    onTimingsUpdated();
    setShowConfigModal(false);
    showNotification('CONFIGURACIÓN DE LA PRUEBA ACTUALIZADA');
  };

  const handleCreateNewCompetition = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedMeta = getCompetitionMeta(compType);
    const newConfig: ITTStageConfig = {
      id: `fcc-${compType}-` + Date.now(),
      stageNumber: stageConfig.stageNumber + 1,
      stageName: compName,
      location: compLocation,
      date: compDate,
      competitionType: compType,
      distanceKm: Number(compDistanceKm),
      standardIntervalSec: Number(compStandardInterval),
      top10IntervalSec: Number(compTopGroupInterval),
      top10Count: Number(compTopGroupCount),
      firstRiderStartTimeStr: compFirstRiderTime,
      intermediateSplits: [
        { id: 's1', name: compSplit1Name, distanceKm: Number(compSplit1Km) },
        { id: 's2', name: compSplit2Name, distanceKm: Number(compSplit2Km) },
      ],
      elevationGainMeters: 280,
      presidentCommissaire: compPresident,
      timekeeperCommissaire: compTimekeeper,
      motoCommissaire: stageConfig.motoCommissaire,
      teamSize: Number(compTeamSize),
      teamScoringPosition: Number(compTeamScoring),
      laps: Number(compLaps),
      finishBonusSec: Number(compFinishBonus),
    };

    storageService.setupNewCompetition(newConfig, riders);
    onConfigUpdated(newConfig);
    onTimingsUpdated();

    // Sincronizar reloj a la hora base de inicio de la nueva prueba
    const baseParts = compFirstRiderTime.split(':').map(Number);
    const targetDate = new Date();
    targetDate.setHours(baseParts[0], baseParts[1], baseParts[2] || 0, 0);
    timerEngine.resetToTime(targetDate.getTime());
    setMasterTime(targetDate.getTime());

    setShowNewCompetitionModal(false);
    showNotification(`NUEVA COMPETENCIA ${selectedMeta.shortLabel} ARMADA: ${compName} (${compDistanceKm} KM)`);
  };

  // Format master clock in HOURS, MINUTES, SECONDS AND MILLISECONDS (.mmm)
  const clockParts = timerEngine.getClockDisplayParts();
  const masterH = clockParts.hours;
  const masterM = clockParts.minutes;
  const masterS = clockParts.seconds;
  const masterMmm = clockParts.milliseconds;
  const isZeroMode = clockParts.mode === 'zero';

  return (
    <div className="space-y-6">
      {/* Toast Notification Banner */}
      {actionSuccessMessage && (
        <div className="p-3 bg-emerald-950/90 border border-emerald-500/60 rounded-xl text-emerald-200 text-xs md:text-sm font-semibold flex items-center justify-between shadow-lg shadow-emerald-950/50 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button onClick={() => setActionSuccessMessage(null)} className="text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TOP BAR ACTION STRIP: Nueva competencia + estado del formato */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#0D121F] border border-[#1E273C]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
          <span
            className="text-[10px] font-mono font-black px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 border border-rose-500/40 uppercase tracking-wider"
            title={competitionMeta.label}
          >
            {competitionMeta.shortLabel}
          </span>
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            {stageConfig.stageName}
          </span>
          <span className="text-slate-400 text-xs">·</span>
          <span className="text-xs font-mono text-slate-300 font-semibold">{stageConfig.distanceKm} KM</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNewCompetitionModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-rose-950/50 transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Armar Competencia</span>
          </button>

          <button
            onClick={() => setShowConfigModal(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#161C2C] hover:bg-[#20293F] border border-[#26334C] text-slate-300 text-xs font-semibold transition"
          >
            <Sliders className="w-3.5 h-3.5 text-rose-400" />
            <span>{massStart ? 'Configuración' : 'Intervalos'}</span>
          </button>
        </div>
      </div>

      {/* TOP COCKPIT BAR: Reloj Maestro con Pausa/Reinicio & Iniciar desde Cero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Master Clock Box (Minutos, Segundos y Milésimas + Pausa/Reinicio/Cero) */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-gradient-to-br from-[#0F1422] to-[#0A0D15] border border-[#232E45] shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-rose-500 font-bold text-xs uppercase tracking-wider">
              <Clock className="w-4 h-4" />
              <span>
                {isZeroMode ? 'Cronómetro Carrera · Desde Cero' : 'Reloj Maestro Oficial · UTC-5'}
              </span>
            </div>
            
            {/* Clock Status Pill */}
            <div className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                isClockPaused 
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              }`}>
                {isClockPaused ? 'PAUSADO (CONGELADO)' : isZeroMode ? 'MARCHA (DESDE CERO)' : 'EN MARCHA (UTC)'}
              </span>
            </div>
          </div>

          {/* Large Outdoor Monospace Clock Display with Milliseconds (.mmm) */}
          <div className={`my-1 py-2 text-center rounded-xl border transition-colors shadow-inner ${
            isClockPaused ? 'bg-[#181109] border-amber-500/40' : 'bg-[#07090F] border-[#1A2337]'
          }`}>
            <div className="font-mono-numbers text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white flex items-baseline justify-center">
              <span>{masterH}:{masterM}:{masterS}</span>
              <span className="text-xl sm:text-2xl md:text-3xl text-rose-500 font-extrabold ml-1">.{masterMmm}</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono tracking-wider mt-1 flex items-center justify-center gap-2">
              <span>MINUTOS</span>
              <span>·</span>
              <span>SEGUNDOS</span>
              <span>·</span>
              <span className="text-rose-400 font-bold">MILÉSIMAS (.mmm)</span>
            </div>
          </div>

          {/* Master Clock Control Buttons: PARAR, REANUDAR, INICIAR EN CERO, PONER EN CERO, HORA UTC */}
          <div className="space-y-1.5 pt-2 border-t border-[#1C2438]">
            <div className="grid grid-cols-2 gap-2">
              {/* PAUSE / RESUME BUTTON */}
              <button
                onClick={handleTogglePauseClock}
                className={`py-2 px-2 rounded-lg text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 ${
                  isClockPaused
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-950/50'
                    : 'bg-amber-600/30 hover:bg-amber-600/50 text-amber-300 border border-amber-500/40'
                }`}
                title={isClockPaused ? 'Reanudar cronómetro' : 'Detener/congelar cronómetro'}
              >
                {isClockPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Reanudar</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Parar Crono</span>
                  </>
                )}
              </button>

              {/* INICIAR EN CERO (00:00:00) */}
              <button
                onClick={handleStartFromZero}
                className="py-2 px-2 rounded-lg bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-rose-950/40 transition flex items-center justify-center gap-1.5"
                title="Poner el cronómetro en 00:00:00.000 y arrancar inmediatamente el conteo"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Iniciar en Cero</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {/* PONER EN CERO (PAUSA) */}
              <button
                onClick={handleResetToZero}
                className="py-1.5 px-2 rounded-lg bg-[#161C2C] hover:bg-[#20293F] border border-[#28354D] text-slate-200 text-[11px] font-bold uppercase tracking-wider transition flex items-center justify-center gap-1"
                title="Restablecer el cronómetro a 00:00:00.000 en pausa"
              >
                <RotateCcw className="w-3 h-3 text-slate-400" />
                <span>A Cero</span>
              </button>

              {/* HORA UTC */}
              <button
                onClick={handleSyncUTC}
                className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold uppercase tracking-wider transition flex items-center justify-center gap-1 ${
                  !isZeroMode
                    ? 'bg-rose-600/20 text-rose-300 border-rose-500/40'
                    : 'bg-[#161C2C] hover:bg-[#20293F] border-[#28354D] text-slate-300'
                }`}
                title="Sincronizar de nuevo con la hora real UTC/GPS de carrera"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Hora UTC</span>
              </button>

              {/* HORA DE LARGADA */}
              <button
                onClick={handleResetClock}
                className="py-1.5 px-2 rounded-lg bg-[#161C2C] hover:bg-[#20293F] border border-[#28354D] text-slate-300 text-[11px] font-bold uppercase tracking-wider transition flex items-center justify-center gap-1 truncate"
                title="Reiniciar a la hora programada de la etapa (ej. 09:00:00)"
              >
                <span>Largada</span>
              </button>
            </div>
          </div>
        </div>

        {/* Hot Seat (Silla Caliente) - Mejor Tiempo Provisional en Milésimas */}
        <div className="lg:col-span-4 p-5 rounded-2xl bg-gradient-to-br from-[#121727] to-[#0E121E] border border-amber-500/30 shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1.5 text-amber-400 font-extrabold text-xs uppercase tracking-wider">
              <Flame className="w-4 h-4" />
              <span>Silla Caliente · Hot Seat</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono font-bold border border-amber-500/30">
              LÍDER PROVISIONAL
            </span>
          </div>

          {teamEvent ? (
            teamLeaderboard.length > 0 ? (
              <div className="my-1">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-extrabold font-mono text-xs flex items-center justify-center shrink-0 text-center">
                    {teamLeaderboard[0].teamCode}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-base font-bold text-white truncate">
                      {teamLeaderboard[0].teamName}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {teamLeaderboard[0].finished}/{teamLeaderboard[0].total} corredores en meta
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-[#222C42]">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Tiempo del Equipo</span>
                    <span className="text-base sm:text-lg font-black text-amber-300 font-mono-numbers">
                      {timerEngine.formatDuration(teamLeaderboard[0].teamTimeMs, true)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Velocidad Media</span>
                    <span className="text-base sm:text-lg font-black text-white font-mono-numbers">
                      {teamLeaderboard[0].teamTimeMs && stageConfig.distanceKm > 0
                        ? (stageConfig.distanceKm / (teamLeaderboard[0].teamTimeMs / 3600000)).toFixed(2)
                        : '—'}{' '}
                      <span className="text-xs text-slate-400 font-normal">km/h</span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-slate-500 text-xs">
                A la espera de que un equipo complete el puesto de cronometraje para inaugurar la Silla Caliente.
              </div>
            )
          ) : hotSeatLeader && hotSeatRider ? (
            <div className="my-1">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-extrabold font-mono text-lg flex items-center justify-center shrink-0">
                  {hotSeatLeader.bib}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-base font-bold text-white truncate">
                    {hotSeatRider.firstName} {hotSeatRider.lastName.toUpperCase()}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {hotSeatRider.team} ({hotSeatRider.category})
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-[#222C42]">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Tiempo Total Oficial</span>
                  <span className="text-base sm:text-lg font-black text-amber-300 font-mono-numbers">
                    {timerEngine.formatDuration(hotSeatLeader.officialDurationMs, true)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Velocidad Media</span>
                  <span className="text-base sm:text-lg font-black text-white font-mono-numbers">
                    {hotSeatLeader.averageSpeedKmh} <span className="text-xs text-slate-400 font-normal">km/h</span>
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-slate-500 text-xs">
              A la espera del primer corredor en línea de meta para inaugurar la Silla Caliente.
            </div>
          )}

          <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
            <span>{teamEvent ? `Equipos: ${teamLeaderboard.length}` : `Finalizados: ${finishedList.length}`}</span>
            <span>En ruta: {onCourseList.length}</span>
            <span>Por salir: {scheduledList.length}</span>
          </div>
        </div>

        {/* Start Ramp Countdown Indicator */}
        <div className="lg:col-span-3 p-5 rounded-2xl bg-gradient-to-br from-[#121624] to-[#0A0D15] border border-rose-600/30 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-rose-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5" /> {massStart ? 'Salida Masiva' : teamEvent ? 'Rampa de Equipos' : 'Rampa de Salida'}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              {massStart ? 'Pelotón completo' : teamEvent ? 'Próximo equipo' : 'Próximo en rampa'}
            </span>
          </div>

          {nextRiderOnRamp && (massStart || teamEvent || nextRampRiderData) ? (
            <div className="my-1">
              {massStart ? (
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-lg bg-rose-600/20 border border-rose-500/40 text-rose-300 font-bold font-mono text-base flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      Salida en grupo
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {scheduledList.length} corredores · Hora: <span className="font-mono text-slate-200">{nextRiderOnRamp.scheduledStartTimeStr}</span>
                    </div>
                  </div>
                </div>
              ) : teamEvent ? (
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-lg bg-rose-600/20 border border-rose-500/40 text-rose-300 font-bold font-mono text-[10px] flex items-center justify-center shrink-0 text-center">
                    {nextRampTeamCode || 'EQ'}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {nextRampTeamName}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {nextRampTeamMembers.length} corredores · Hora: <span className="font-mono text-slate-200">{nextRiderOnRamp.scheduledStartTimeStr}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-lg bg-rose-600/20 border border-rose-500/40 text-rose-300 font-bold font-mono text-base flex items-center justify-center shrink-0">
                    {nextRiderOnRamp.bib}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {nextRampRiderData?.lastName.toUpperCase()}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      Hora: <span className="font-mono text-slate-200">{nextRiderOnRamp.scheduledStartTimeStr}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Countdown Bar */}
              <div className="mt-3 p-2 bg-[#090C14] rounded-lg border border-[#1A2338] text-center">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest block">Cuenta Regresiva</span>
                <div className={`text-2xl font-black font-mono-numbers ${
                  (rampCountdownSec || 0) <= 5 ? 'text-rose-500 animate-pulse' : 'text-slate-100'
                }`}>
                  {rampCountdownSec !== null && rampCountdownSec >= 0
                    ? `T - ${rampCountdownSec}s`
                    : 'EN RAMPA (LISTO)'}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-slate-500 text-xs">
              Todos los corredores han tomado la salida.
            </div>
          )}

          <button
            onClick={() => nextRiderOnRamp && handleMarkStart(nextRiderOnRamp.bib)}
            disabled={!nextRiderOnRamp}
            className="w-full mt-2 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:bg-[#1A2234] disabled:text-slate-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-rose-900/30 transition flex items-center justify-center gap-2"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {massStart ? 'Dar Salida Masiva' : teamEvent ? 'Dar Salida al Equipo' : 'Dar Salida Oficial'}
          </button>
        </div>
      </div>

      {/* LÍNEA DE META: PARAR CRONÓMETRO, REGISTRAR DORSAL Y GENERAR POSICIONES */}
      <div className="p-4 md:p-5 rounded-2xl bg-gradient-to-br from-[#121726] to-[#0D111A] border border-rose-500/30 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flag className="w-5 h-5 text-rose-500 fill-current" />
            <h3 className="text-base font-bold text-white tracking-tight">
              Línea de Meta · Registro de Posiciones
            </h3>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
              isClockPaused
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
            }`}>
              {isClockPaused ? 'CRONÓMETRO CONGELADO' : 'CRONÓMETRO EN MARCHA'}
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            {arrivalPositions.length} corredor(es) en meta · Próxima posición: #{arrivalPositions.length + 1}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* Controles de registro */}
          <div className="lg:col-span-5 flex flex-col gap-2 p-3 rounded-xl bg-[#0B0F19] border border-[#1E273C]">
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-rose-400 whitespace-nowrap">
                Dorsal que llega
              </label>
              <input
                type="number"
                min={1}
                max={999}
                value={arrivalBib}
                onChange={(e) => setArrivalBib(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRegisterArrivalLive();
                }}
                placeholder="Ej. 14"
                className="flex-1 min-w-0 bg-[#161C2C] border-2 border-[#2C3852] focus:border-rose-500 text-white font-mono text-lg font-black px-3 py-2 rounded-lg placeholder:text-slate-500 placeholder:text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                onClick={handleRegisterArrivalLive}
                className="py-2.5 px-2 rounded-lg bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-rose-950/50 transition flex items-center justify-center gap-1.5"
                title="Registrar la llegada sin detener el cronómetro (carrera en marcha)"
              >
                <Flag className="w-3.5 h-3.5 fill-current" />
                <span>Registrar en Marcha</span>
              </button>
              <button
                onClick={handleStopAndRegisterArrival}
                className="py-2.5 px-2 rounded-lg bg-amber-600/30 hover:bg-amber-600/50 text-amber-300 border border-amber-500/40 font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-1.5"
                title="Congela el cronómetro y registra el dorsal en la línea de meta"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Parar y Registrar</span>
              </button>
              <button
                onClick={handleResumeArrivalClock}
                disabled={!isClockPaused}
                className="py-2.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#1A2234] disabled:text-slate-500 text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-1.5"
                title="Reanuda el cronómetro después de registrar la llegada"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Reanudar</span>
              </button>
            </div>
            <span className="text-[10px] text-slate-500 leading-snug">
                            "Registrar en Marcha" captura la hora sin detener el reloj; "Parar y Registrar" lo congela en milésimas. En ambos casos se asigna automáticamente la siguiente posición.
            </span>
          </div>

          {/* Últimas posiciones registradas */}
          <div className="lg:col-span-7 p-3 rounded-xl bg-[#0B0F19] border border-[#1E273C]">
            {arrivalPositions.length === 0 ? (
              <div className="h-full flex items-center justify-center text-center text-xs text-slate-500 px-4">
                Aún no hay corredores en meta. Ingrese el dorsal del primero que cruce la línea y pulse "Registrar en Marcha".
              </div>
            ) : (
              <div className="space-y-1 max-h-[168px] overflow-y-auto pr-1">
                {arrivalPositions.slice(0, 8).map((item) => {
                  const rider = riderMap.get(item.bib);
                  return (
                    <div
                      key={item.bib}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border ${
                        item.finishOrder === 1
                          ? 'bg-amber-500/10 border-amber-500/30'
                          : item.finishOrder && item.finishOrder <= 3
                          ? 'bg-slate-100/5 border-slate-400/20'
                          : 'bg-[#121826] border-[#1E273C]'
                      }`}
                    >
                      <span className={`w-7 h-7 rounded-lg font-mono font-black text-xs flex items-center justify-center shrink-0 ${
                        item.finishOrder === 1
                          ? 'bg-amber-500 text-black'
                          : item.finishOrder === 2
                          ? 'bg-slate-300 text-black'
                          : item.finishOrder === 3
                          ? 'bg-amber-700 text-white'
                          : 'bg-[#1A2234] text-slate-300'
                      }`}>
                        {item.finishOrder}
                      </span>
                      <span className="font-mono font-bold text-white text-xs min-w-[34px]">#{item.bib}</span>
                      <span className="flex-1 min-w-0 truncate text-xs text-slate-200">
                        {rider ? `${rider.lastName.toUpperCase()}, ${rider.firstName}` : `Dorsal ${item.bib}`}
                      </span>
                      <span className="font-mono text-[11px] text-rose-300 font-bold shrink-0">
                        {item.finishTimeStr || timerEngine.formatTimeOfDay(item.finishTimeMs, true)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
            {arrivalPositions.length > 0 && (
              <button
                onClick={() => setActiveTab('positions')}
                className="mt-2 w-full py-1.5 rounded-lg bg-[#161C2C] hover:bg-[#20293F] border border-[#26334C] text-slate-300 text-[11px] font-bold uppercase tracking-wider transition"
              >
                Ver todas las posiciones ({arrivalPositions.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* QUICK MARKING WORKSTATION (Cabina de Marcación Rápida con Botones Táctiles Gigantes) */}
      <div className="p-4 md:p-5 rounded-2xl bg-[#0F1422] border border-[#232D42] shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1E273A] pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-rose-500" />
            <h3 className="text-base font-bold text-white tracking-tight">
              Cabina de Marcación Rápida por Dorsal
            </h3>
            <span className="text-[11px] text-slate-400 hidden md:inline">
              · Tiempos de Salida, Splits y Meta en Minutos, Segundos y Milésimas
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Dorsal Activo:</span>
            <span className="font-mono font-extrabold text-white px-2 py-0.5 rounded bg-rose-600/30 border border-rose-500/50 min-w-[36px] text-center">
              {selectedBib !== '' ? `#${selectedBib}` : 'Auto'}
            </span>
          </div>
        </div>

        {/* Quick Keyboard Input & Touch Big Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Keypad Quick Input */}
          <div className="md:col-span-4 flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                min={1}
                max={999}
                value={quickpadInput}
                onChange={(e) => {
                  setQuickpadInput(e.target.value);
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val)) setSelectedBib(val);
                }}
                placeholder="Digitar Dorsal (ej. 14)..."
                className="w-full bg-[#161C2C] border-2 border-[#2C3852] focus:border-rose-500 text-white font-mono text-base font-bold px-3 py-2.5 rounded-xl placeholder:text-slate-500 placeholder:text-xs"
              />
            </div>
            {quickpadInput && (
              <button
                onClick={() => {
                  setQuickpadInput('');
                  setSelectedBib('');
                }}
                className="p-2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Large Action Buttons (Touch-Optimized >48px for outdoor rain/gloves) */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* START BUTTON */}
            <button
              onClick={() => handleQuickpadSubmit('start')}
              className="min-h-[50px] px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-700 hover:from-emerald-500 hover:to-green-600 active:scale-[0.98] text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-emerald-950/40 flex flex-col items-center justify-center transition border border-emerald-400/30"
            >
              <div className="flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{massStart ? 'Salida Masiva' : teamEvent ? 'Salida Equipo' : 'Salida (Start)'}</span>
              </div>
              <span className="text-[10px] text-emerald-200 font-normal">
                {massStart ? 'Todo el pelotón' : teamEvent ? 'Equipo completo' : 'Rampa Oficial'}
              </span>
            </button>

            {/* SPLIT 1 BUTTON */}
            <button
              onClick={() => {
                const bib = selectedBib !== '' ? Number(selectedBib) : (onCourseList[0]?.bib || null);
                if (bib) handleMarkSplit(1, bib);
              }}
              className="min-h-[50px] px-3 py-2 rounded-xl bg-[#161E30] hover:bg-[#1E2840] active:scale-[0.98] text-cyan-300 font-extrabold text-xs uppercase tracking-wider flex flex-col items-center justify-center transition border border-cyan-500/30"
            >
              <div className="flex items-center gap-1">
                <span>Split T1</span>
              </div>
              <span className="text-[10px] text-slate-400 font-normal">
                {stageConfig.intermediateSplits[0]?.name || 'Punto 1'}
              </span>
            </button>

            {/* SPLIT 2 BUTTON */}
            <button
              onClick={() => {
                const bib = selectedBib !== '' ? Number(selectedBib) : (onCourseList[0]?.bib || null);
                if (bib) handleMarkSplit(2, bib);
              }}
              className="min-h-[50px] px-3 py-2 rounded-xl bg-[#161E30] hover:bg-[#1E2840] active:scale-[0.98] text-indigo-300 font-extrabold text-xs uppercase tracking-wider flex flex-col items-center justify-center transition border border-indigo-500/30"
            >
              <div className="flex items-center gap-1">
                <span>Split T2</span>
              </div>
              <span className="text-[10px] text-slate-400 font-normal">
                {stageConfig.intermediateSplits[1]?.name || 'Punto 2'}
              </span>
            </button>

            {/* FINISH BUTTON */}
            <button
              onClick={() => handleQuickpadSubmit('finish')}
              className="min-h-[50px] px-3 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 active:scale-[0.98] text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-rose-950/40 flex flex-col items-center justify-center transition border border-rose-400/30"
            >
              <div className="flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 fill-current" />
                <span>Llegada (Finish)</span>
              </div>
              <span className="text-[10px] text-rose-200 font-normal">Línea de Meta (.mmm)</span>
            </button>
          </div>
        </div>

        {/* Quick select bib pills from active on-course riders */}
        {onCourseList.length > 0 && (
          <div className="flex items-center gap-2 pt-2 border-t border-[#1C2538] overflow-x-auto scrollbar-none">
            <span className="text-[11px] text-slate-400 whitespace-nowrap">En curso para selección:</span>
            <div className="flex items-center gap-1.5 flex-nowrap">
              {onCourseList.map((item) => {
                const isSelected = selectedBib === item.bib;
                const r = riderMap.get(item.bib);
                return (
                  <button
                    key={item.bib}
                    onClick={() => {
                      setSelectedBib(item.bib);
                      setQuickpadInput(String(item.bib));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1 ${
                      isSelected
                        ? 'bg-rose-600 text-white border border-rose-400'
                        : 'bg-[#182030] text-slate-300 hover:bg-[#202B40] border border-[#27334C]'
                    }`}
                  >
                    <span>#{item.bib}</span>
                    <span className="text-[10px] font-sans font-normal opacity-80">{r?.lastName.slice(0, 7)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* TABS: CLASIFICACIÓN CRI EN VIVO | CORREDORES EN RUTA | ORDEN DE SALIDA */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 border-b border-[#1E2538] pb-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`px-4 py-2 text-xs md:text-sm font-bold uppercase tracking-wider transition rounded-t-lg flex items-center gap-2 ${
              activeTab === 'leaderboard'
                ? 'bg-[#121726] text-rose-400 border-t-2 border-rose-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4" />
            {teamEvent
              ? `Clasificación por Equipos (${teamLeaderboard.length})`
              : massStart
              ? `Clasificación de Etapa (${finishedList.length})`
              : `Clasificación Provisional ${competitionMeta.shortLabel} (${finishedList.length})`}
          </button>

          <button
            onClick={() => setActiveTab('oncourse')}
            className={`px-4 py-2 text-xs md:text-sm font-bold uppercase tracking-wider transition rounded-t-lg flex items-center gap-2 ${
              activeTab === 'oncourse'
                ? 'bg-[#121726] text-rose-400 border-t-2 border-rose-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Gauge className="w-4 h-4" />
            En Carrera / Splits ({onCourseList.length})
          </button>

          <button
            onClick={() => setActiveTab('positions')}
            className={`px-4 py-2 text-xs md:text-sm font-bold uppercase tracking-wider transition rounded-t-lg flex items-center gap-2 ${
              activeTab === 'positions'
                ? 'bg-[#121726] text-rose-400 border-t-2 border-rose-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4" />
            Posiciones de Llegada ({arrivalPositions.length})
          </button>

          <button
            onClick={() => setActiveTab('schedule')}
            className={`px-4 py-2 text-xs md:text-sm font-bold uppercase tracking-wider transition rounded-t-lg flex items-center gap-2 ${
              activeTab === 'schedule'
                ? 'bg-[#121726] text-rose-400 border-t-2 border-rose-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            Startlist & Horarios ({timings.length})
          </button>
        </div>

        {/* TAB: POSICIONES DE LLEGADA (ORDEN EN QUE CRUZARON LA META) */}
        {activeTab === 'positions' && (
          <div className="rounded-xl border border-[#1E2538] overflow-hidden bg-[#0D111A]">
            <div className="flex items-center justify-between px-4 py-2 border-b border-[#1E2538] bg-[#121724]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                Orden oficial de llegada · {competitionMeta.shortLabel}
              </span>
              <span className="text-[10px] text-slate-400">
                {arrivalPositions.length} de {timings.length} corredores en meta
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="bg-[#121724] text-slate-400 border-b border-[#1E2538] uppercase font-mono text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3 text-center w-14">Pos</th>
                    <th className="py-3 px-3 text-center w-16">Dorsal</th>
                    <th className="py-3 px-4">Corredor</th>
                    <th className="py-3 px-4">Equipo</th>
                    <th className="py-3 px-3 text-right">Hora de Llegada</th>
                    <th className="py-3 px-3 text-right">Tiempo Oficial</th>
                    <th className="py-3 px-3 text-center">Diferencia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182030]">
                  {arrivalPositions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No hay posiciones registradas. Use el panel "Línea de Meta" para parar el cronómetro y registrar el dorsal que llega.
                      </td>
                    </tr>
                  ) : (
                    arrivalPositions.map((item, idx) => {
                      const rider = riderMap.get(item.bib);
                      const first = idx === 0;
                      return (
                        <tr key={item.bib} className={`hover:bg-[#131926] transition ${first ? 'bg-amber-500/5' : ''}`}>
                          <td className="py-3 px-3 text-center">
                            <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-mono font-black text-xs ${
                              item.finishOrder === 1
                                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/30'
                                : item.finishOrder === 2
                                ? 'bg-slate-300 text-black'
                                : item.finishOrder === 3
                                ? 'bg-amber-700 text-white'
                                : 'bg-[#1A2234] text-slate-300'
                            }`}>
                              {item.finishOrder}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center font-mono font-bold text-white">#{item.bib}</td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-white">
                              {rider ? `${rider.lastName.toUpperCase()}, ${rider.firstName}` : `Dorsal ${item.bib}`}
                            </div>
                            <span className="text-[11px] text-slate-400">{rider?.category} · {rider?.country}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-300">
                            <div>{rider?.team}</div>
                            <span className="text-[10px] font-mono text-slate-500">{rider?.teamCode}</span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-rose-300 font-bold">
                            {item.finishTimeStr || timerEngine.formatTimeOfDay(item.finishTimeMs, true)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-numbers text-sm font-black text-white">
                            {timerEngine.formatDuration(item.officialDurationMs, true)}
                          </td>
                          <td className="py-3 px-3 text-center font-mono text-xs text-slate-300">
                            {first ? 'LÍDER' : timerEngine.formatGap(item.gapLeaderMs)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 1A: CLASIFICACIÓN POR EQUIPOS (CRE) */}
        {activeTab === 'leaderboard' && teamEvent && (
          <div className="rounded-xl border border-[#1E2538] overflow-hidden bg-[#0D111A]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="bg-[#121724] text-slate-400 border-b border-[#1E2538] uppercase font-mono text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3 text-center w-14">Pos</th>
                    <th className="py-3 px-4">Equipo</th>
                    <th className="py-3 px-3 text-center">En Meta</th>
                    <th className="py-3 px-3 text-right">Tiempo del Equipo</th>
                    <th className="py-3 px-3 text-right">Diferencia</th>
                    <th className="py-3 px-3 text-right">Vel. Media</th>
                    <th className="py-3 px-3 text-center">Integrantes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182030]">
                  {teamLeaderboard.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        Ningún equipo ha completado el puesto de cronometraje. El tiempo oficial se toma sobre el corredor N.º {stageConfig.teamScoringPosition || 4}.
                      </td>
                    </tr>
                  ) : (
                    teamLeaderboard.map((team, idx) => {
                      const isLeader = idx === 0;
                      const members = riders.filter((rider) => (rider.teamCode || rider.team) === team.teamCode);

                      return (
                        <tr key={team.teamCode} className={`hover:bg-[#131926] transition ${isLeader ? 'bg-amber-500/5' : ''}`}>
                          <td className="py-3 px-3 text-center">
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-mono font-black text-xs ${
                              idx === 0
                                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/30'
                                : idx === 1
                                ? 'bg-slate-300 text-black'
                                : idx === 2
                                ? 'bg-amber-700 text-white'
                                : 'text-slate-400'
                            }`}>
                              {team.teamRank ?? idx + 1}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-white flex items-center gap-1.5">
                              <span>{team.teamName}</span>
                              {isLeader && (
                                <span className="text-[10px] text-amber-400 px-1 py-0.2 rounded bg-amber-500/20 font-mono font-bold">
                                  HOT SEAT
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-mono text-slate-500">{team.teamCode}</span>
                          </td>
                          <td className="py-3 px-3 text-center font-mono text-slate-300">
                            {team.finished}/{team.total}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <span className="font-mono-numbers text-sm font-black text-white">
                              {timerEngine.formatDuration(team.teamTimeMs, true)}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <span className={`font-mono-numbers text-xs font-bold ${isLeader ? 'text-amber-400' : 'text-slate-300'}`}>
                              {timerEngine.formatGap(team.teamGapLeaderMs)}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <span className="font-mono-numbers text-xs font-semibold text-emerald-400">
                              {team.teamTimeMs && stageConfig.distanceKm > 0
                                ? `${(stageConfig.distanceKm / (team.teamTimeMs / 3600000)).toFixed(2)} km/h`
                                : '—'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center text-[11px] text-slate-400">
                            {members.map((member) => `#${member.bib}`).join(' · ')}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 1B: CLASIFICACIÓN INDIVIDUAL (CRI / RUTA / CRITERIUM) */}
        {activeTab === 'leaderboard' && !teamEvent && (
          <div className="rounded-xl border border-[#1E2538] overflow-hidden bg-[#0D111A]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="bg-[#121724] text-slate-400 border-b border-[#1E2538] uppercase font-mono text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3 text-center w-14">Pos</th>
                    <th className="py-3 px-3 text-center w-16">Dorsal</th>
                    <th className="py-3 px-4">Corredor</th>
                    <th className="py-3 px-4">Equipo</th>
                    <th className="py-3 px-3 text-right">Tiempo Total (MM:SS.mmm)</th>
                    {competitionType === 'criterium' && (
                      <th className="py-3 px-3 text-center">Vueltas</th>
                    )}
                    <th className="py-3 px-3 text-right">Diferencia (Gap .mmm)</th>
                    <th className="py-3 px-3 text-right">Vel. Media</th>
                    <th className="py-3 px-3 text-center">Incidencias</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182030]">
                  {finishedList.length === 0 ? (
                    <tr>
                      <td colSpan={competitionType === 'criterium' ? 9 : 8} className="py-8 text-center text-slate-500">
                        No hay corredores en meta todavía. Los tiempos en milésimas aparecerán en cuanto crucen la línea de llegada.
                      </td>
                    </tr>
                  ) : (
                    finishedList.map((item, idx) => {
                      const rider = riderMap.get(item.bib);
                      const isLeader = idx === 0;

                      return (
                        <tr
                          key={item.bib}
                          className={`hover:bg-[#131926] transition ${
                            isLeader ? 'bg-amber-500/5' : ''
                          }`}
                        >
                          {/* Rank */}
                          <td className="py-3 px-3 text-center">
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-mono font-black text-xs ${
                              idx === 0
                                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/30'
                                : idx === 1
                                ? 'bg-slate-300 text-black'
                                : idx === 2
                                ? 'bg-amber-700 text-white'
                                : 'text-slate-400'
                            }`}>
                              {idx + 1}
                            </span>
                          </td>

                          {/* Dorsal */}
                          <td className="py-3 px-3 text-center">
                            <span className="inline-flex items-center justify-center min-w-[30px] px-1.5 py-0.5 rounded bg-[#1A2234] border border-[#26344E] text-slate-200 font-mono font-bold text-xs">
                              {item.bib}
                            </span>
                          </td>

                          {/* Corredor */}
                          <td className="py-3 px-4">
                            <div className="font-bold text-white flex items-center gap-1.5">
                              <span>{rider ? `${rider.lastName.toUpperCase()}, ${rider.firstName}` : `Dorsal ${item.bib}`}</span>
                              {isLeader && (
                                <span className="text-[10px] text-amber-400 px-1 py-0.2 rounded bg-amber-500/20 font-mono font-bold">
                                  HOT SEAT
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {rider?.category} · {rider?.country}
                            </span>
                          </td>

                          {/* Equipo */}
                          <td className="py-3 px-4 text-slate-300">
                            <div>{rider?.team}</div>
                            <span className="text-[10px] font-mono text-slate-500">{rider?.teamCode}</span>
                          </td>

                          {/* Tiempo Total Oficial en Minutos, Segundos y Milésimas (.mmm) */}
                          <td className="py-3 px-3 text-right">
                            <span className="font-mono-numbers text-sm font-black text-white">
                              {timerEngine.formatDuration(item.officialDurationMs, true)}
                            </span>
                            {item.timePenaltyMs > 0 && (
                              <span className="text-[10px] text-rose-400 block font-mono">
                                +{(item.timePenaltyMs / 1000).toFixed(3)}s pen.
                              </span>
                            )}
                            {(item.bonusMs ?? 0) > 0 && (
                              <span className="text-[10px] text-emerald-400 block font-mono">
                                -{((item.bonusMs || 0) / 1000).toFixed(3)}s bonif.
                              </span>
                            )}
                          </td>

                          {/* Vueltas completadas (Criterium) */}
                          {competitionType === 'criterium' && (
                            <td className="py-3 px-3 text-center font-mono text-xs text-slate-300">
                              {item.lapsCompleted || 0}
                              {stageConfig.laps ? `/${stageConfig.laps}` : ''}
                            </td>
                          )}

                          {/* Diferencia (Gap en milésimas) */}
                          <td className="py-3 px-3 text-right">
                            <span className={`font-mono-numbers text-xs font-bold ${
                              isLeader ? 'text-amber-400' : 'text-slate-300'
                            }`}>
                              {timerEngine.formatGap(item.gapLeaderMs)}
                            </span>
                          </td>

                          {/* Velocidad Media */}
                          <td className="py-3 px-3 text-right">
                            <span className="font-mono-numbers text-xs font-semibold text-emerald-400">
                              {item.averageSpeedKmh ? `${item.averageSpeedKmh} km/h` : '—'}
                            </span>
                          </td>

                          {/* Incidencias / Reclamaciones */}
                          <td className="py-3 px-3 text-center">
                            <button
                              onClick={() => handleOpenIncidentModal(item)}
                              title="Gestionar incidencia mecánica, caída o ajuste de tiempo"
                              className={`p-1.5 rounded text-xs transition ${
                                item.incidentType && item.incidentType !== 'none'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : 'bg-[#182030] text-slate-400 hover:text-white'
                              }`}
                            >
                              <Wrench className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: CORREDORES EN CARRERA Y SEGUIMIENTO DE SPLITS EN MILÉSIMAS */}
        {activeTab === 'oncourse' && (
          <div className="space-y-3">
            {onCourseList.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-[#1E2538] bg-[#0D111A] text-slate-500 text-xs">
                No hay corredores en ruta en este instante. Use el botón "Dar Salida Oficial" para despachar al siguiente corredor.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {onCourseList.map((item) => {
                  const rider = riderMap.get(item.bib);
                  const startMs = item.actualStartTimeMs ?? item.scheduledStartTimeMs;
                  const currentElapsedMs = Math.max(0, masterTime - startMs);

                  return (
                    <div
                      key={item.bib}
                      className="p-4 rounded-xl bg-[#0F1422] border border-[#242E45] space-y-3 shadow-md relative"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="w-9 h-9 rounded-lg bg-rose-600/20 border border-rose-500/40 text-rose-300 font-extrabold font-mono text-base flex items-center justify-center">
                            {item.bib}
                          </span>
                          <div>
                            <div className="font-bold text-white text-sm">
                              {rider ? `${rider.lastName.toUpperCase()}, ${rider.firstName}` : `Dorsal #${item.bib}`}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {rider?.team} · Salida: <span className="font-mono text-slate-200">{item.actualStartTimeStr || item.scheduledStartTimeStr}</span>
                            </div>
                          </div>
                        </div>

                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold animate-pulse">
                          EN RUTA
                        </span>
                      </div>

                      {/* Live Running Stopwatch in Minutes, Seconds & Milliseconds */}
                      <div className="p-2.5 bg-[#080B12] rounded-lg border border-[#1A2236] text-center">
                        <span className="text-[10px] text-slate-400 uppercase tracking-widest block">Tiempo en Ruta</span>
                        <div className="text-2xl font-black font-mono-numbers text-white tracking-tight">
                          {timerEngine.formatDuration(currentElapsedMs, true)}
                        </div>
                      </div>

                      {/* Split Times Tracking */}
                      <div className="grid grid-cols-2 gap-2 text-xs border-t border-[#1C2438] pt-2">
                        <div className="p-2 bg-[#141A28] rounded border border-[#20293D]">
                          <div className="text-[10px] text-slate-400 flex items-center justify-between">
                            <span className="truncate">{stageConfig.intermediateSplits[0]?.name || 'Split T1'}</span>
                          </div>
                          {item.split1TimeMs ? (
                            <div className="mt-1 font-mono-numbers font-bold text-cyan-300">
                              {timerEngine.formatDuration(item.split1TimeMs, true)}
                              <span className="text-[10px] text-slate-400 block font-normal">
                                {item.split1SpeedKmh} km/h
                              </span>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleMarkSplit(1, item.bib)}
                              className="mt-1 w-full py-1 bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 rounded text-[11px] font-semibold transition"
                            >
                              Marcar T1
                            </button>
                          )}
                        </div>

                        <div className="p-2 bg-[#141A28] rounded border border-[#20293D]">
                          <div className="text-[10px] text-slate-400 flex items-center justify-between">
                            <span className="truncate">{stageConfig.intermediateSplits[1]?.name || 'Split T2'}</span>
                          </div>
                          {item.split2TimeMs ? (
                            <div className="mt-1 font-mono-numbers font-bold text-indigo-300">
                              {timerEngine.formatDuration(item.split2TimeMs, true)}
                              <span className="text-[10px] text-slate-400 block font-normal">
                                {item.split2SpeedKmh} km/h
                              </span>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleMarkSplit(2, item.bib)}
                              className="mt-1 w-full py-1 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 rounded text-[11px] font-semibold transition"
                            >
                              Marcar T2
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Vueltas (Criterium) */}
                      {competitionType === 'criterium' && (
                        <div className="flex items-center gap-2 p-2 bg-[#141A28] rounded border border-[#20293D]">
                          <span className="text-[10px] text-slate-400 uppercase">Vueltas</span>
                          <span className="font-mono font-bold text-white text-sm">
                            {item.lapsCompleted || 0}{stageConfig.laps ? `/${stageConfig.laps}` : ''}
                          </span>
                          <button
                            onClick={() => handleRecordLap(item.bib)}
                            className="ml-auto px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold uppercase tracking-wider transition"
                          >
                            +1 Vuelta
                          </button>
                        </div>
                      )}

                      {/* Action triggers */}
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => handleMarkFinish(item.bib)}
                          className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 shadow-md shadow-rose-950/40"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          Marcar Meta (.mmm)
                        </button>
                        <button
                          onClick={() => handleOpenIncidentModal(item)}
                          className="p-2 bg-[#182030] hover:bg-[#222E45] text-slate-300 rounded-lg transition"
                          title="Incidencia en ruta"
                        >
                          <Wrench className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: STARTLIST COMPLETA & HORARIOS PROGRAMADOS */}
        {activeTab === 'schedule' && (
          <div className="rounded-xl border border-[#1E2538] overflow-hidden bg-[#0D111A]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="bg-[#121724] text-slate-400 border-b border-[#1E2538] uppercase font-mono text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3 text-center w-16">Dorsal</th>
                    <th className="py-3 px-4">Corredor</th>
                    <th className="py-3 px-4">Equipo</th>
                    <th className="py-3 px-3">Hora Programada</th>
                    <th className="py-3 px-3">Hora Salida Real</th>
                    <th className="py-3 px-3 text-center">Estado</th>
                    <th className="py-3 px-3 text-right">Acción Rápida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182030]">
                  {timings.map((timing) => {
                    const rider = riderMap.get(timing.bib);

                    return (
                      <tr key={timing.bib} className="hover:bg-[#131926] transition">
                        <td className="py-3 px-3 text-center font-mono font-bold text-white">
                          #{timing.bib}
                        </td>
                        <td className="py-3 px-4 font-semibold text-white">
                          {rider ? `${rider.lastName.toUpperCase()}, ${rider.firstName}` : `Dorsal ${timing.bib}`}
                        </td>
                        <td className="py-3 px-4 text-slate-300">
                          {rider?.team}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-200">
                          {timing.scheduledStartTimeStr}
                        </td>
                        <td className="py-3 px-3 font-mono text-emerald-400">
                          {timing.actualStartTimeStr || '—'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                            timing.status === 'finished'
                              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                              : timing.status === 'on_course'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : timing.status === 'incident'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-[#182030] text-slate-400'
                          }`}>
                            {timing.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          {timing.status === 'scheduled' ? (
                            <button
                              onClick={() => handleMarkStart(timing.bib)}
                              className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition"
                            >
                              Dar Salida
                            </button>
                          ) : timing.status === 'on_course' ? (
                            <button
                              onClick={() => handleMarkFinish(timing.bib)}
                              className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition"
                            >
                              Marcar Meta
                            </button>
                          ) : (
                            <button
                              onClick={() => handleOpenIncidentModal(timing)}
                              className="px-2.5 py-1 rounded bg-[#182030] text-slate-400 hover:text-white text-xs transition"
                            >
                              Revisar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* WIZARD MODAL: ARMAR NUEVA COMPETENCIA (CRI / CRE / RUTA / CRITERIUM) */}
      {showNewCompetitionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#0F1422] border border-[#263148] rounded-2xl p-6 md:p-8 shadow-2xl relative text-left my-8">
            <button
              onClick={() => setShowNewCompetitionModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-red-700 flex items-center justify-center text-white shadow-lg shadow-rose-950/60">
                <PlusCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">
                  Armar Nueva Competencia · {getCompetitionMeta(compType).label}
                </h3>
                <p className="text-xs text-slate-400">
                  Configurador técnico oficial · Federación Colombiana de Ciclismo
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateNewCompetition} className="space-y-4 text-xs mt-4">
              {/* Información General */}
              <div className="space-y-3 p-3.5 bg-[#141A28] border border-[#222C42] rounded-xl">
                <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider block">
                  1. Datos Generales de la Prueba
                </span>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Tipo de Competencia *</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {COMPETITION_TYPES.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setCompType(type.id)}
                        className={`px-2 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider border transition text-left ${
                          compType === type.id
                            ? 'bg-rose-600/20 border-rose-500 text-rose-200'
                            : 'bg-[#182030] border-[#2A3750] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span className="block text-sm font-black">{type.shortLabel}</span>
                        <span className="block font-normal normal-case tracking-normal text-[10px] text-slate-400 mt-0.5">
                          {type.id === 'itt' ? 'Contrarreloj individual' : type.id === 'ttt' ? 'Contrarreloj por equipos' : type.id === 'road_race' ? 'Ruta en línea' : 'Circuito por vueltas'}
                        </span>
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 block">{getCompetitionMeta(compType).description}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Nombre de la Competencia / Etapa *</label>
                    <input
                      type="text"
                      required
                      value={compName}
                      onChange={(e) => setCompName(e.target.value)}
                      placeholder="Ej. Campeonato Nacional CRI Élite"
                      className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Lugar y Recorrido *</label>
                    <input
                      type="text"
                      required
                      value={compLocation}
                      onChange={(e) => setCompLocation(e.target.value)}
                      placeholder="Ej. Paipa — Duitama, Boyacá"
                      className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg focus:border-rose-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Fecha de la Prueba</label>
                    <input
                      type="date"
                      required
                      value={compDate}
                      onChange={(e) => setCompDate(e.target.value)}
                      className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Distancia Total (Km) *</label>
                    <input
                      type="number"
                      step={0.1}
                      min={1}
                      max={120}
                      required
                      value={compDistanceKm}
                      onChange={(e) => setCompDistanceKm(Number(e.target.value))}
                      className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono font-bold focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      {compType === 'itt' ? 'Hora Primer Corredor *' : compType === 'ttt' ? 'Hora Primer Equipo *' : 'Hora de Salida Masiva *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={compFirstRiderTime}
                      onChange={(e) => setCompFirstRiderTime(e.target.value)}
                      placeholder="09:00:00"
                      className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                    />
                  </div>
                </div>
              </div>

              {/* Intervalos de Salida (CRI / CRE) */}
              {(compType === 'itt' || compType === 'ttt') && (
                <div className="space-y-3 p-3.5 bg-[#141A28] border border-[#222C42] rounded-xl">
                  <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider block">
                    2. Configuración de Intervalos de Salida ({compType === 'ttt' ? 'Rampa CRE' : 'Rampa CRI'})
                  </span>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Intervalo Regular</label>
                      <select
                        value={compStandardInterval}
                        onChange={(e) => setCompStandardInterval(Number(e.target.value))}
                        className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                      >
                        <option value={60}>Cada 1:00 min (60s)</option>
                        <option value={90}>Cada 1:30 min (90s)</option>
                        <option value={120}>Cada 2:00 min (120s)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Intervalo Grupo Especial</label>
                      <select
                        value={compTopGroupInterval}
                        onChange={(e) => setCompTopGroupInterval(Number(e.target.value))}
                        className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                      >
                        <option value={120}>Cada 2:00 min (120s)</option>
                        <option value={150}>Cada 2:30 min (150s)</option>
                        <option value={180}>Cada 3:00 min (180s)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Últimos Corredores</label>
                      <input
                        type="number"
                        min={0}
                        max={25}
                        value={compTopGroupCount}
                        onChange={(e) => setCompTopGroupCount(Number(e.target.value))}
                        className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                      />
                      <span className="text-[10px] text-slate-400">Últimos del ranking</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Configuración CRE */}
              {compType === 'ttt' && (
                <div className="space-y-3 p-3.5 bg-[#141A28] border border-[#222C42] rounded-xl">
                  <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider block">
                    3. Cronometraje por Equipos (CRE)
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Corredores por Equipo</label>
                      <input
                        type="number"
                        min={2}
                        max={10}
                        value={compTeamSize}
                        onChange={(e) => setCompTeamSize(Number(e.target.value))}
                        className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Corredor que Marca el Tiempo</label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={compTeamScoring}
                        onChange={(e) => setCompTeamScoring(Number(e.target.value))}
                        className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                      />
                      <span className="text-[10px] text-slate-400">Ej. 4.º corredor del equipo</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Configuración Ruta / Criterium */}
              {(compType === 'road_race' || compType === 'criterium') && (
                <div className="space-y-3 p-3.5 bg-[#141A28] border border-[#222C42] rounded-xl">
                  <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider block">
                    2. Configuración de {compType === 'criterium' ? 'Circuito' : 'Ruta en Línea'}
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    {compType === 'criterium' && (
                      <div>
                        <label className="block text-slate-300 font-semibold mb-1">Número de Vueltas</label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={compLaps}
                          onChange={(e) => setCompLaps(Number(e.target.value))}
                          className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Bonificación al Ganador (s)</label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={compFinishBonus}
                        onChange={(e) => setCompFinishBonus(Number(e.target.value))}
                        className="w-full bg-[#182030] border border-[#2A3750] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                      />
                      <span className="text-[10px] text-slate-400">Se reparte 100% / 60% / 40% en el podio</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Puntos Intermedios de Control (Splits) */}
              <div className="space-y-3 p-3.5 bg-[#141A28] border border-[#222C42] rounded-xl">
                <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider block">
                  Puntos de Cronometraje Intermedio (Splits)
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2 p-2.5 bg-[#101522] rounded-lg border border-[#1E263A]">
                    <span className="text-[10px] text-cyan-300 font-bold uppercase block">Punto Intermedio T1</span>
                    <input
                      type="text"
                      required
                      value={compSplit1Name}
                      onChange={(e) => setCompSplit1Name(e.target.value)}
                      placeholder="Nombre del punto T1"
                      className="w-full bg-[#182030] border border-[#26334A] text-white p-1.5 rounded text-xs"
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-400">Kilómetro:</span>
                      <input
                        type="number"
                        step={0.1}
                        value={compSplit1Km}
                        onChange={(e) => setCompSplit1Km(Number(e.target.value))}
                        className="w-20 bg-[#182030] border border-[#26334A] text-white p-1 rounded font-mono text-xs"
                      />
                      <span className="text-[10px] text-slate-400">km</span>
                    </div>
                  </div>

                  <div className="space-y-2 p-2.5 bg-[#101522] rounded-lg border border-[#1E263A]">
                    <span className="text-[10px] text-indigo-300 font-bold uppercase block">Punto Intermedio T2</span>
                    <input
                      type="text"
                      required
                      value={compSplit2Name}
                      onChange={(e) => setCompSplit2Name(e.target.value)}
                      placeholder="Nombre del punto T2"
                      className="w-full bg-[#182030] border border-[#26334A] text-white p-1.5 rounded text-xs"
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-400">Kilómetro:</span>
                      <input
                        type="number"
                        step={0.1}
                        value={compSplit2Km}
                        onChange={(e) => setCompSplit2Km(Number(e.target.value))}
                        className="w-20 bg-[#182030] border border-[#26334A] text-white p-1 rounded font-mono text-xs"
                      />
                      <span className="text-[10px] text-slate-400">km</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Autoridades Técnicas */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Presidente de Jurado</label>
                  <input
                    type="text"
                    value={compPresident}
                    onChange={(e) => setCompPresident(e.target.value)}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Cronometrador Oficial</label>
                  <input
                    type="text"
                    value={compTimekeeper}
                    onChange={(e) => setCompTimekeeper(e.target.value)}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg"
                  />
                </div>
              </div>

              {/* Botones de Acción */}
              <div className="pt-3 flex items-center justify-between border-t border-[#222B3F]">
                <span className="text-[11px] text-slate-400">
                  {riders.length} corredores se asignarán automáticamente al orden de salida.
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewCompetitionModal(false)}
                    className="px-4 py-2 rounded-lg bg-[#182030] text-slate-300 hover:bg-[#222E45] transition"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-rose-950/60 transition flex items-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" />
                    Inicializar {getCompetitionMeta(compType).shortLabel}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIGURACIÓN RÁPIDA DE INTERVALOS EXISTENTES */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0F1422] border border-[#263148] rounded-2xl p-6 shadow-2xl relative">
            <button
              onClick={() => setShowConfigModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
              <Sliders className="w-5 h-5 text-rose-500" />
              Configuración de la Prueba
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              {competitionMeta.label} · Reglamento Técnico UCI/FCC
            </p>

            <div className="space-y-4 text-xs">
              {(competitionType === 'itt' || competitionType === 'ttt') && (
                <>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Intervalo Estándar (Segundos entre {competitionType === 'ttt' ? 'equipos' : 'corredores'})
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[60, 90, 120].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setTempStandardInterval(sec)}
                          className={`py-2 rounded-lg font-mono font-bold transition ${
                            tempStandardInterval === sec
                              ? 'bg-rose-600 text-white'
                              : 'bg-[#182030] text-slate-300 hover:bg-[#20293F]'
                          }`}
                        >
                          {sec}s ({sec / 60} min)
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Intervalo Especial para Últimos de la General
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[120, 150, 180].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setTempTop10Interval(sec)}
                          className={`py-2 rounded-lg font-mono font-bold transition ${
                            tempTop10Interval === sec
                              ? 'bg-rose-600 text-white'
                              : 'bg-[#182030] text-slate-300 hover:bg-[#20293F]'
                          }`}
                        >
                          {sec}s ({sec / 60} min)
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Cantidad {competitionType === 'ttt' ? 'de Equipos' : 'Corredores'} Top
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={tempTop10Count}
                      onChange={(e) => setTempTop10Count(Number(e.target.value))}
                      className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono"
                    />
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Distancia Oficial (Km)
                  </label>
                  <input
                    type="number"
                    step={0.1}
                    min={1}
                    max={120}
                    value={tempDistanceKm}
                    onChange={(e) => setTempDistanceKm(Number(e.target.value))}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono"
                  />
                </div>

                {competitionType === 'criterium' && (
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Número de Vueltas
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={tempLaps}
                      onChange={(e) => setTempLaps(Number(e.target.value))}
                      className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono"
                    />
                  </div>
                )}
              </div>

              {competitionType === 'ttt' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Corredores por Equipo
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={10}
                      value={tempTeamSize}
                      onChange={(e) => setTempTeamSize(Number(e.target.value))}
                      className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Corredor que Marca el Tiempo
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={tempTeamScoring}
                      onChange={(e) => setTempTeamScoring(Number(e.target.value))}
                      className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono"
                    />
                  </div>
                </div>
              )}

              {(competitionType === 'road_race' || competitionType === 'criterium') && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Bonificación al Ganador (Segundos)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={tempFinishBonus}
                    onChange={(e) => setTempFinishBonus(Number(e.target.value))}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono"
                  />
                  <span className="text-[10px] text-slate-400">Se reparte 100% / 60% / 40% en el podio de etapa.</span>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2 border-t border-[#222B3F]">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 rounded-lg bg-[#182030] text-slate-300 hover:bg-[#222E45]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Guardar y Recalcular
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: INCIDENCIA MECÁNICA, CAÍDA O AJUSTE DE TIEMPO */}
      {incidentModalRider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0F1422] border border-[#263148] rounded-2xl p-6 shadow-2xl relative text-left">
            <button
              onClick={() => setIncidentModalRider(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
              <Wrench className="w-5 h-5 text-amber-400" />
              Incidencia en Carrera · Dorsal #{incidentModalRider.bib}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              {riderMap.get(incidentModalRider.bib)?.firstName} {riderMap.get(incidentModalRider.bib)?.lastName} · {riderMap.get(incidentModalRider.bib)?.team}
            </p>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Tipo de Incidencia</label>
                <select
                  value={incidentType}
                  onChange={(e) => setIncidentType(e.target.value as any)}
                  className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg"
                >
                  <option value="mechanical">Avería Mecánica (Pinchazo / Rotura de cadena)</option>
                  <option value="crash">Caída o Accidente en Ruta</option>
                  <option value="re_route">Desvío involuntario o neutralización de tramo</option>
                  <option value="weather">Incidencia Meteorológica Extrema</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Detalle del Reporte Comisario</label>
                <textarea
                  rows={2}
                  value={incidentNote}
                  onChange={(e) => setIncidentNote(e.target.value)}
                  placeholder="Detallar kilómetro, informe del comisario motorizado y testigos..."
                  className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg"
                />
              </div>

              <div className="p-3 bg-[#131927] border border-[#212B3E] rounded-xl space-y-2">
                <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider block">
                  Ajustes Reglamentarios por el Jurado
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-[10px]">Ajuste de Tiempo (Segundos)</label>
                    <input
                      type="number"
                      step={0.001}
                      value={timeAdjustmentSec}
                      onChange={(e) => setTimeAdjustmentSec(Number(e.target.value))}
                      placeholder="+20 o -15"
                      className="w-full bg-[#182030] border border-[#28354D] text-white p-2 rounded-lg font-mono"
                    />
                    <span className="text-[10px] text-slate-500">Positivo = penalización, Negativo = bonificación</span>
                  </div>

                  <div>
                    <label className="block text-slate-400 text-[10px]">Reasignar Salida</label>
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="checkbox"
                        id="rerunCheck"
                        checked={approveRerun}
                        onChange={(e) => setApproveRerun(e.target.checked)}
                        className="rounded accent-rose-600"
                      />
                      <label htmlFor="rerunCheck" className="text-slate-300">
                        Autorizar reinicio de {competitionMeta.shortLabel}
                      </label>
                    </div>
                  </div>
                </div>

                {approveRerun && (
                  <div className="pt-2">
                    <label className="block text-slate-400 text-[10px]">Nueva Hora de Salida Asignada</label>
                    <input
                      type="text"
                      value={newStartTimeStr}
                      onChange={(e) => setNewStartTimeStr(e.target.value)}
                      placeholder="Ej. 10:45:00"
                      className="w-full bg-[#182030] border border-[#28354D] text-white p-2 rounded-lg font-mono"
                    />
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#222B3F]">
                <button
                  type="button"
                  onClick={() => setIncidentModalRider(null)}
                  className="px-4 py-2 rounded-lg bg-[#182030] text-slate-300 hover:bg-[#222E45]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  onClick={handleSaveIncident}
                  className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Aplicar Resolución
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
