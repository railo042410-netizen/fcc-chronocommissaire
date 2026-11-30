import React, { useState } from 'react';
import { 
  Rider, 
  Penalty, 
  OfficialBulletin, 
  ITTStageConfig, 
  ITTRiderTiming 
} from '../types/cycling';
import { UCI_REGULATION_ARTICLES, CHF_TO_COP_EXCHANGE_RATE } from '../data/uciRegulations';
import { getCompetitionMeta, isTeamEvent } from '../data/competitionTypes';
import { storageService } from '../services/storageService';
import { timerEngine } from '../services/timerEngine';
import { 
  ShieldAlert, 
  FileText, 
  Printer, 
  Plus, 
  Award, 
  AlertOctagon, 
  Scale, 
  Calendar, 
  MapPin, 
  Check, 
  X,
  Trophy,
  Flame,
  CheckCircle2,
  QrCode
} from 'lucide-react';
import { BulletinQRCodeModal, EmbeddedBulletinQRCode } from './BulletinQRCode';

interface SanctionsAndBulletinModuleProps {
  riders: Rider[];
  penalties: Penalty[];
  bulletin: OfficialBulletin;
  stageConfig: ITTStageConfig;
  timings: ITTRiderTiming[];
  onDataUpdated: () => void;
  highContrastMode: boolean;
}

export const SanctionsAndBulletinModule: React.FC<SanctionsAndBulletinModuleProps> = ({
  riders,
  penalties,
  bulletin,
  stageConfig,
  timings,
  onDataUpdated,
  highContrastMode,
}) => {
  const competitionMeta = getCompetitionMeta(stageConfig.competitionType);
  const [activeSubTab, setActiveSubTab] = useState<'sanctions' | 'bulletin'>('sanctions');
  const [showAddPenaltyModal, setShowAddPenaltyModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);

  // Form state for new penalty
  const [targetBib, setTargetBib] = useState<number | ''>(riders.length > 0 ? riders[0].bib : 1);
  const [selectedArticleCode, setSelectedArticleCode] = useState(UCI_REGULATION_ARTICLES[0].code);
  const [customDescription, setCustomDescription] = useState(UCI_REGULATION_ARTICLES[0].description);
  const [fineCHF, setFineCHF] = useState(UCI_REGULATION_ARTICLES[0].defaultFineCHF);
  const [timePenaltySec, setTimePenaltySec] = useState(UCI_REGULATION_ARTICLES[0].defaultTimePenaltySec);
  const [pointsDeduction, setPointsDeduction] = useState(UCI_REGULATION_ARTICLES[0].defaultPointsDeduction);
  const [commissaireName, setCommissaireName] = useState('Com. Moto Mauricio Salamanca');
  const [commissaireRole, setCommissaireRole] = useState('Comisario Regulador Moto 1');
  const [notes, setNotes] = useState('');

  // Rider map
  const riderMap = React.useMemo(() => {
    const map = new Map<number, Rider>();
    riders.forEach((r) => map.set(r.bib, r));
    return map;
  }, [riders]);

  // Finished riders sorted by official time
  const finishedRanked = React.useMemo(() => {
    return timings
      .filter((t) => t.status === 'finished' && t.officialDurationMs !== null && t.officialDurationMs > 0)
      .sort((a, b) => (a.officialDurationMs || 0) - (b.officialDurationMs || 0));
  }, [timings]);

  const stageWinner = finishedRanked[0];
  const winnerRider = stageWinner ? riderMap.get(stageWinner.bib) : null;

  const teamEvent = isTeamEvent(stageConfig.competitionType);
  const teamRanked = React.useMemo(() => {
    if (!teamEvent) return [] as Array<{ code: string; name: string; time: number | null; rank: number | null; gap: number | null; finished: number; total: number }>;
    const map = new Map<string, { code: string; name: string; time: number | null; rank: number | null; gap: number | null; finished: number; total: number }>();
    timings.forEach((timing) => {
      const rider = riderMap.get(timing.bib);
      const code = timing.teamCode || rider?.teamCode || rider?.team || 'SIN-EQUIPO';
      let entry = map.get(code);
      if (!entry) {
        entry = { code, name: rider?.team || code, time: null, rank: null, gap: null, finished: 0, total: 0 };
        map.set(code, entry);
      }
      entry.total += 1;
      if (timing.status === 'finished') entry.finished += 1;
      if (timing.teamTimeMs !== null && timing.teamTimeMs !== undefined) entry.time = timing.teamTimeMs;
      if (timing.teamRank !== null && timing.teamRank !== undefined) entry.rank = timing.teamRank;
      if (timing.teamGapLeaderMs !== null && timing.teamGapLeaderMs !== undefined) entry.gap = timing.teamGapLeaderMs;
    });
    return [...map.values()].filter((t) => t.time !== null).sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  }, [timings, riderMap, teamEvent]);

  const winningTeam = teamRanked[0];

  const handleArticleSelect = (code: string) => {
    setSelectedArticleCode(code);
    const art = UCI_REGULATION_ARTICLES.find((a) => a.code === code);
    if (art) {
      setCustomDescription(art.description);
      setFineCHF(art.defaultFineCHF);
      setTimePenaltySec(art.defaultTimePenaltySec);
      setPointsDeduction(art.defaultPointsDeduction);
    }
  };

  const handleSavePenalty = (e: React.FormEvent) => {
    e.preventDefault();
    const bibNum = Number(targetBib);
    const r = riderMap.get(bibNum);

    const newPen: Penalty = {
      id: 'pen-' + Date.now(),
      timestamp: Date.now(),
      stageNumber: stageConfig.stageNumber,
      bib: bibNum,
      riderName: r ? `${r.firstName} ${r.lastName}` : `Corredor #${bibNum}`,
      team: r?.team || 'Equipo Independiente',
      uciArticle: selectedArticleCode,
      infractionDescription: customDescription,
      fineCHF: Number(fineCHF),
      fineCOP: Number(fineCHF) * CHF_TO_COP_EXCHANGE_RATE,
      timePenaltySec: Number(timePenaltySec),
      pointsDeduction: Number(pointsDeduction),
      commissaireName,
      role: commissaireRole,
      notes,
    };

    storageService.addPenalty(newPen);
    onDataUpdated();
    setShowAddPenaltyModal(false);
  };

  const handlePrintBulletin = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex items-center justify-between border-b border-[#1E2536] pb-3 no-print">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveSubTab('sanctions')}
            className={`px-4 py-2 rounded-lg text-xs md:text-sm font-bold uppercase tracking-wider transition flex items-center gap-2 ${
              activeSubTab === 'sanctions'
                ? 'bg-rose-600 text-white shadow-md'
                : 'bg-[#141A28] text-slate-400 hover:text-white'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            Registro de Sanciones UCI / FCC ({penalties.length})
          </button>

          <button
            onClick={() => setActiveSubTab('bulletin')}
            className={`px-4 py-2 rounded-lg text-xs md:text-sm font-bold uppercase tracking-wider transition flex items-center gap-2 ${
              activeSubTab === 'bulletin'
                ? 'bg-rose-600 text-white shadow-md'
                : 'bg-[#141A28] text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            Boletín Oficial de la Etapa
          </button>
        </div>

        {activeSubTab === 'sanctions' ? (
          <button
            onClick={() => setShowAddPenaltyModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Registrar Sanción
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowQRModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider shadow-sm transition"
              title="Generar y mostrar Código QR oficial para compartir el boletín con los directores de equipo"
            >
              <QrCode className="w-4 h-4" />
              <span>Compartir QR Equipos</span>
            </button>

            <button
              onClick={handlePrintBulletin}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#182030] hover:bg-[#222E45] border border-[#2B3956] text-white text-xs font-semibold shadow-sm transition"
            >
              <Printer className="w-4 h-4 text-rose-400" />
              <span>Imprimir / PDF</span>
            </button>
          </div>
        )}
      </div>

      {/* SUBTAB 1: REGISTRO DE SANCIONES */}
      {activeSubTab === 'sanctions' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#0E121E] border border-[#1E2538] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Scale className="w-5 h-5 text-rose-500" />
                Régimen Disciplinario UCI Art. 2.12.007
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Aplicación de sanciones pecuniarias (Francos Suizos / COP) y penalizaciones en tiempo para corredores y directores de equipo
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono">
              <div>
                <span className="text-slate-400 block text-[10px]">Tasa Oficial FCC:</span>
                <span className="text-white font-bold">1 CHF = ${CHF_TO_COP_EXCHANGE_RATE.toLocaleString('es-CO')} COP</span>
              </div>
              <div className="border-l border-[#242D42] pl-4">
                <span className="text-slate-400 block text-[10px]">Total Multas Etapa:</span>
                <span className="text-rose-400 font-bold">
                  {penalties.reduce((acc, p) => acc + p.fineCHF, 0)} CHF
                </span>
              </div>
            </div>
          </div>

          {/* Penalties Table */}
          <div className="rounded-xl border border-[#1E2538] bg-[#0D111A] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="bg-[#121724] text-slate-400 border-b border-[#1E2538] font-mono text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-3 text-center w-16">Dorsal</th>
                    <th className="py-3 px-4">Infractor & Equipo</th>
                    <th className="py-3 px-3">Artículo UCI</th>
                    <th className="py-3 px-4">Descripción de la Falta</th>
                    <th className="py-3 px-3 text-right">Multa (CHF / COP)</th>
                    <th className="py-3 px-3 text-center">Tiempo</th>
                    <th className="py-3 px-3">Comisario Informante</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182030]">
                  {penalties.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No se han registrado sanciones disciplinarias en la etapa.
                      </td>
                    </tr>
                  ) : (
                    penalties.map((pen) => (
                      <tr key={pen.id} className="hover:bg-[#131926] transition">
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center justify-center min-w-[32px] px-1.5 py-0.5 rounded bg-rose-600/20 border border-rose-500/40 text-rose-300 font-mono font-bold text-xs">
                            #{pen.bib}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-white">{pen.riderName}</div>
                          <span className="text-[11px] text-slate-400">{pen.team}</span>
                        </td>
                        <td className="py-3 px-3 font-mono text-rose-400 font-bold whitespace-nowrap">
                          {pen.uciArticle}
                        </td>
                        <td className="py-3 px-4 text-slate-300 text-xs">
                          {pen.infractionDescription}
                          {pen.notes && (
                            <span className="block text-[10px] text-slate-500 mt-0.5 italic">
                              Nota: {pen.notes}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                          <div className="font-bold text-white">{pen.fineCHF} CHF</div>
                          <span className="text-[10px] text-slate-400">
                            ${pen.fineCOP.toLocaleString('es-CO')} COP
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-mono">
                          {pen.timePenaltySec > 0 ? (
                            <span className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 font-bold text-xs">
                              +{pen.timePenaltySec}s
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-400 text-xs">
                          <div>{pen.commissaireName}</div>
                          <span className="text-[10px] text-slate-500">{pen.role}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: BOLETÍN OFICIAL DE LA ETAPA (Formato Imprimible FCC) */}
      {activeSubTab === 'bulletin' && (
        <div className="bg-white text-slate-900 rounded-2xl p-6 md:p-10 shadow-2xl space-y-8 font-sans max-w-4xl mx-auto border border-slate-200">
          {/* Header Federación y Colegio */}
          <div className="border-b-2 border-slate-900 pb-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg bg-rose-600 text-white flex flex-col items-center justify-center font-extrabold shadow-sm">
                  <span className="text-sm leading-none">FCC</span>
                  <span className="text-[8px] tracking-widest uppercase">COL</span>
                </div>
                <div>
                  <h1 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 uppercase">
                    Federación Colombiana de Ciclismo
                  </h1>
                  <h2 className="text-xs md:text-sm font-bold text-rose-700 uppercase tracking-wider">
                    Colegio Nacional de Comisarios · Jurado Técnico
                  </h2>
                  <span className="text-xs text-slate-500">
                    Boletín Informativo y Clasificaciones Oficiales
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right text-xs text-slate-600 font-mono">
                  <div className="font-bold text-slate-900 text-sm">{stageConfig.stageName}</div>
                  <div>Lugar: {stageConfig.location}</div>
                  <div>Fecha: {stageConfig.date} · Distancia: {stageConfig.distanceKm} km</div>
                  <div className="text-rose-600 font-bold">BOLETÍN No. {stageConfig.stageNumber}</div>
                </div>

                {/* Visible & Scannable QR Code in Header for Teams and Press */}
                <div 
                  className="shrink-0 cursor-pointer hover:opacity-90 transition" 
                  onClick={() => setShowQRModal(true)} 
                  title="Clic para ampliar o compartir Código QR"
                >
                  <EmbeddedBulletinQRCode stageNumber={stageConfig.stageNumber} />
                </div>
              </div>
            </div>
          </div>

          {/* Cuadro de Honor (Líderes de Clasificaciones y Maillots) */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              1. Cuadro de Honor de la Etapa
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              {/* Ganador de Etapa CRI */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-rose-600 block">
                  {teamEvent ? 'Equipo Ganador de la CRE' : `Ganador de Etapa ${competitionMeta.shortLabel}`}
                </span>
                <div className="font-black text-slate-900 text-sm mt-0.5">
                  {teamEvent
                    ? winningTeam?.name || 'Por definir'
                    : winnerRider
                    ? `${winnerRider.firstName} ${winnerRider.lastName}`
                    : bulletin.honorBoard.stageWinner.name}
                </div>
                <div className="text-slate-600 text-[11px]">
                  {teamEvent
                    ? winningTeam?.code || '—'
                    : winnerRider
                    ? winnerRider.team
                    : bulletin.honorBoard.stageWinner.team}
                </div>
                <div className="font-mono font-bold text-slate-800 mt-1">
                  Tiempo: {teamEvent
                    ? timerEngine.formatDuration(winningTeam?.time ?? null, true)
                    : stageWinner
                    ? timerEngine.formatDuration(stageWinner.officialDurationMs, true)
                    : bulletin.honorBoard.stageWinner.timeStr}
                </div>
              </div>

              {/* Líder de la General */}
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                <span className="text-[10px] uppercase font-bold text-amber-700 block">Camiseta Amarilla (Líder GC)</span>
                <div className="font-black text-slate-900 text-sm mt-0.5">
                  {bulletin.honorBoard.gcLeader.name}
                </div>
                <div className="text-slate-600 text-[11px]">{bulletin.honorBoard.gcLeader.team}</div>
                <div className="font-mono font-bold text-amber-900 mt-1">
                  Total: {bulletin.honorBoard.gcLeader.totalTimeStr}
                </div>
              </div>

              {/* Líder de la Montaña */}
              <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                <span className="text-[10px] uppercase font-bold text-red-700 block">Camiseta Pepas (Montaña)</span>
                <div className="font-black text-slate-900 text-sm mt-0.5">
                  {bulletin.honorBoard.mountainLeader.name}
                </div>
                <div className="text-slate-600 text-[11px]">{bulletin.honorBoard.mountainLeader.team}</div>
                <div className="font-mono font-bold text-red-900 mt-1">
                  Puntos: {bulletin.honorBoard.mountainLeader.points} pts
                </div>
              </div>

              {/* Líder de Regularidad / Puntos */}
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                <span className="text-[10px] uppercase font-bold text-blue-700 block">Camiseta Verde (Puntos)</span>
                <div className="font-black text-slate-900 text-sm mt-0.5">
                  {bulletin.honorBoard.pointsLeader.name}
                </div>
                <div className="text-slate-600 text-[11px]">{bulletin.honorBoard.pointsLeader.team}</div>
                <div className="font-mono font-bold text-blue-900 mt-1">
                  Puntos: {bulletin.honorBoard.pointsLeader.points} pts
                </div>
              </div>

              {/* Mejor Joven Sub-23 */}
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                <span className="text-[10px] uppercase font-bold text-emerald-700 block">Camiseta Blanca (Sub-23)</span>
                <div className="font-black text-slate-900 text-sm mt-0.5">
                  {bulletin.honorBoard.youngLeader.name}
                </div>
                <div className="text-slate-600 text-[11px]">{bulletin.honorBoard.youngLeader.team}</div>
                <div className="font-mono font-bold text-emerald-900 mt-1">
                  Tiempo: {bulletin.honorBoard.youngLeader.timeStr}
                </div>
              </div>

              {/* Combatividad */}
              <div className="p-3 rounded-lg bg-purple-50 border border-purple-200">
                <span className="text-[10px] uppercase font-bold text-purple-700 block">Premio de la Combatividad</span>
                <div className="font-black text-slate-900 text-sm mt-0.5">
                  {bulletin.honorBoard.combativity.name}
                </div>
                <div className="text-slate-600 text-[11px]">{bulletin.honorBoard.combativity.team}</div>
                <div className="text-slate-500 text-[10px] mt-1">
                  Por veredicto unánime de los comisarios
                </div>
              </div>
            </div>
          </div>

          {/* Clasificación Oficial de la Etapa CRI */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1 flex items-center justify-between">
              <span>2. Clasificación Oficial de la Etapa {competitionMeta.shortLabel} ({stageConfig.distanceKm} Km)</span>
              <span className="text-[10px] text-slate-500 font-normal">Tiempos certificados con milésimas de segundo (.mmm)</span>
            </h3>

            {teamEvent ? (
              <table className="w-full text-left text-xs border border-slate-300">
                <thead className="bg-slate-100 text-slate-800 font-mono text-[10px] uppercase border-b border-slate-300">
                  <tr>
                    <th className="py-2 px-2 text-center">Pos</th>
                    <th className="py-2 px-3">Equipo</th>
                    <th className="py-2 px-2 text-center">En Meta</th>
                    <th className="py-2 px-2 text-right">Tiempo (MM:SS.mmm)</th>
                    <th className="py-2 px-2 text-right">Diferencia</th>
                    <th className="py-2 px-2 text-right">Media</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {teamRanked.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-slate-500 font-sans">
                        Pendiente de consolidación de tiempos por equipo en meta.
                      </td>
                    </tr>
                  ) : (
                    teamRanked.slice(0, 10).map((team, idx) => (
                      <tr key={team.code} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                        <td className="py-1.5 px-2 text-center font-bold text-slate-900">{team.rank ?? idx + 1}</td>
                        <td className="py-1.5 px-3 font-sans font-semibold text-slate-900">
                          {team.name} <span className="text-slate-500 text-[10px]">({team.code})</span>
                        </td>
                        <td className="py-1.5 px-2 text-center text-slate-700">{team.finished}/{team.total}</td>
                        <td className="py-1.5 px-2 text-right font-bold text-slate-900">
                          {timerEngine.formatDuration(team.time, true)}
                        </td>
                        <td className="py-1.5 px-2 text-right text-slate-600">
                          {idx === 0 ? '00:00.000' : timerEngine.formatGap(team.gap)}
                        </td>
                        <td className="py-1.5 px-2 text-right text-slate-800">
                          {team.time && stageConfig.distanceKm > 0
                            ? `${(stageConfig.distanceKm / (team.time / 3600000)).toFixed(2)} km/h`
                            : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs border border-slate-300">
                <thead className="bg-slate-100 text-slate-800 font-mono text-[10px] uppercase border-b border-slate-300">
                  <tr>
                    <th className="py-2 px-2 text-center">Pos</th>
                    <th className="py-2 px-2 text-center">Dor</th>
                    <th className="py-2 px-3">Corredor</th>
                    <th className="py-2 px-3">Equipo</th>
                    <th className="py-2 px-2 text-right">Tiempo (MM:SS.mmm)</th>
                    <th className="py-2 px-2 text-right">Diferencia</th>
                    <th className="py-2 px-2 text-right">Media</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {finishedRanked.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-4 text-center text-slate-500 font-sans">
                        Pendiente de consolidación de tiempos en meta.
                      </td>
                    </tr>
                  ) : (
                    finishedRanked.slice(0, 10).map((item, idx) => {
                      const r = riderMap.get(item.bib);
                      return (
                        <tr key={item.bib} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                          <td className="py-1.5 px-2 text-center font-bold text-slate-900">{idx + 1}</td>
                          <td className="py-1.5 px-2 text-center font-bold text-slate-700">{item.bib}</td>
                          <td className="py-1.5 px-3 font-sans font-semibold text-slate-900">
                            {r ? `${r.lastName.toUpperCase()} ${r.firstName}` : `Dorsal #${item.bib}`}
                          </td>
                          <td className="py-1.5 px-3 font-sans text-slate-600">{r?.teamCode || r?.team}</td>
                          <td className="py-1.5 px-2 text-right font-bold text-slate-900">
                            {timerEngine.formatDuration(item.officialDurationMs, true)}
                          </td>
                          <td className="py-1.5 px-2 text-right text-slate-600">
                            {idx === 0 ? '00:00.000' : timerEngine.formatGap(item.gapLeaderMs)}
                          </td>
                          <td className="py-1.5 px-2 text-right text-slate-800">
                            {item.averageSpeedKmh} km/h
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* Comunicado del Jurado de Comisarios */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
              3. Comunicado Oficial del Colegio de Comisarios
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed text-justify">
              {bulletin.commissaireCommunique}
            </p>

            <ul className="text-xs text-slate-800 space-y-1 list-disc pl-5">
              {bulletin.juryDecisions.map((decision, idx) => (
                <li key={idx} className="leading-normal">{decision}</li>
              ))}
            </ul>
          </div>

          {/* Sanciones Aplicadas en la Etapa */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
              4. Resoluciones y Sanciones Disciplinarias del Día
            </h3>

            {penalties.length === 0 ? (
              <p className="text-xs text-slate-600 italic">
                Ninguna sanción registrada durante el desarrollo de la etapa.
              </p>
            ) : (
              <table className="w-full text-left text-xs border border-slate-300">
                <thead className="bg-slate-100 text-slate-800 font-mono text-[10px] uppercase border-b border-slate-300">
                  <tr>
                    <th className="py-1.5 px-2">Dorsal</th>
                    <th className="py-1.5 px-2">Corredor</th>
                    <th className="py-1.5 px-2">Artículo</th>
                    <th className="py-1.5 px-3">Causa de la Sanción</th>
                    <th className="py-1.5 px-2 text-right">Multa CHF</th>
                    <th className="py-1.5 px-2 text-center">Tiempo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {penalties.map((pen) => (
                    <tr key={pen.id}>
                      <td className="py-1.5 px-2 font-mono font-bold">#{pen.bib}</td>
                      <td className="py-1.5 px-2 font-semibold">{pen.riderName}</td>
                      <td className="py-1.5 px-2 font-mono text-rose-700 font-bold">{pen.uciArticle}</td>
                      <td className="py-1.5 px-3 text-slate-700">{pen.infractionDescription}</td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold">{pen.fineCHF} CHF</td>
                      <td className="py-1.5 px-2 text-center font-mono">
                        {pen.timePenaltySec > 0 ? `+${pen.timePenaltySec}s` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Firmas de Autoridades de Carrera */}
          <div className="pt-8 border-t border-slate-400 grid grid-cols-3 gap-6 text-center text-xs text-slate-800">
            <div>
              <div className="h-10 border-b border-dashed border-slate-400 mb-2"></div>
              <span className="font-bold block">{stageConfig.presidentCommissaire}</span>
              <span className="text-[10px] text-slate-500 uppercase">Presidente del Jurado</span>
            </div>
            <div>
              <div className="h-10 border-b border-dashed border-slate-400 mb-2"></div>
              <span className="font-bold block">{stageConfig.motoCommissaire}</span>
              <span className="text-[10px] text-slate-500 uppercase">Comisario Regulador</span>
            </div>
            <div>
              <div className="h-10 border-b border-dashed border-slate-400 mb-2"></div>
              <span className="font-bold block">{stageConfig.timekeeperCommissaire}</span>
              <span className="text-[10px] text-slate-500 uppercase">Cronometrador Oficial</span>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REGISTRAR NUEVA SANCIÓN */}
      {showAddPenaltyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0F1422] border border-[#263148] rounded-2xl p-6 shadow-2xl relative text-left my-8">
            <button
              onClick={() => setShowAddPenaltyModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
              <ShieldAlert className="w-5 h-5 text-rose-500" />
              Notificación de Sanción Disciplinaria
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Colegio de Comisarios · Reglamento Técnico UCI / FCC Parte 2
            </p>

            <form onSubmit={handleSavePenalty} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Dorsal del Infractor *</label>
                  <select
                    value={targetBib}
                    onChange={(e) => setTargetBib(Number(e.target.value))}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                  >
                    {riders.map((r) => (
                      <option key={r.bib} value={r.bib}>
                        #{r.bib} - {r.lastName.toUpperCase()}, {r.firstName} ({r.teamCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Artículo del Código UCI *</label>
                  <select
                    value={selectedArticleCode}
                    onChange={(e) => handleArticleSelect(e.target.value)}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                  >
                    {UCI_REGULATION_ARTICLES.map((art) => (
                      <option key={art.code} value={art.code}>
                        {art.code} - {art.shortTitle.slice(0, 30)}...
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Descripción de la Infracción *</label>
                <textarea
                  rows={2}
                  required
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Multa (Francos CHF)</label>
                  <input
                    type="number"
                    min={0}
                    value={fineCHF}
                    onChange={(e) => setFineCHF(Number(e.target.value))}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    ≈ ${(fineCHF * CHF_TO_COP_EXCHANGE_RATE).toLocaleString('es-CO')} COP
                  </span>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Penalización de Tiempo (seg)</label>
                  <input
                    type="number"
                    min={0}
                    value={timePenaltySec}
                    onChange={(e) => setTimePenaltySec(Number(e.target.value))}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono"
                  />
                  <span className="text-[10px] text-rose-400 mt-1 block">
                    {timePenaltySec > 0 ? `+${timePenaltySec}s al tiempo final` : 'Sin sanción de tiempo'}
                  </span>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Deducción de Puntos UCI</label>
                  <input
                    type="number"
                    min={0}
                    value={pointsDeduction}
                    onChange={(e) => setPointsDeduction(Number(e.target.value))}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Comisario Informante</label>
                  <input
                    type="text"
                    value={commissaireName}
                    onChange={(e) => setCommissaireName(e.target.value)}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Cargo en Carrera</label>
                  <input
                    type="text"
                    value={commissaireRole}
                    onChange={(e) => setCommissaireRole(e.target.value)}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Notas Adicionales de Prueba (Opcional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Evidencia en video de Radio Carrera verificado en móvil..."
                  className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#222B3F]">
                <button
                  type="button"
                  onClick={() => setShowAddPenaltyModal(false)}
                  className="px-4 py-2 rounded-lg bg-[#182030] text-slate-300 hover:bg-[#222E45]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Confirmar Sanción Oficial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CÓDIGO QR PARA COMPARTIR CON EQUIPOS */}
      <BulletinQRCodeModal
        stageNumber={stageConfig.stageNumber}
        stageName={stageConfig.stageName}
        isOpen={showQRModal}
        onClose={() => setShowQRModal(false)}
      />
    </div>
  );
};
