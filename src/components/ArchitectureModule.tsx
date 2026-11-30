import React, { useState } from 'react';
import { 
  FolderTree, 
  Code2, 
  Server, 
  Database, 
  Cpu, 
  WifiOff, 
  Layers, 
  FileCode, 
  Copy, 
  Check, 
  Radio, 
  ShieldCheck 
} from 'lucide-react';

export const ArchitectureModule: React.FC = () => {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(key);
    setTimeout(() => setCopiedSection(null), 2500);
  };

  const folderStructureText = `fcc-chronocommissaire/
├── public/
│   ├── favicon.ico
│   ├── icon.svg
│   ├── pwa-192x192.png              # Icono PWA para home screen
│   ├── pwa-512x512.png              # Icono PWA de alta resolución
│   └── manifest.webmanifest         # Declaración PWA W3C
├── src/
│   ├── assets/                      # Emblemas de FCC y gráficos de carrera
│   ├── components/
│   │   ├── Header.tsx               # Barra superior conforme al Top Bar Contract
│   │   ├── TimingConsole.tsx        # Núcleo de cronometraje multiformato (CRI/CRE/Ruta/Crit)
│   │   ├── StartlistModule.tsx      # Gestión de inscripciones, licencias y seguro médico
│   │   ├── SanctionsAndBulletin.tsx # Sanciones UCI Parte 2 y Boletín Oficial imprimible
│   │   ├── OfflineSyncModule.tsx    # Gestión de IndexedDB, transacciones y sincronización
│   │   └── ArchitectureModule.tsx   # Blueprint técnico interactivo y esquemas
│   ├── data/
│   │   ├── seedData.ts              # Dataset inicial de equipos colombianos y etapa CRI
│   │   └── uciRegulations.ts        # Artículos 2.12.007 del reglamento disciplinario UCI
│   ├── hooks/
│   │   └── usePWA.ts                # Detección de red (online/offline) e instalación nativa
│   ├── services/
│   │   ├── storageService.ts        # Capa Offline-First (IndexedDB + fallback reactivo)
│   │   └── timerEngine.ts           # Reloj maestro, audio de rampa (Web Audio API) y cálculos
│   ├── types/
│   │   └── cycling.ts               # Modelos TypeScript (Rider, ITTTiming, Penalty, Bulletin)
│   ├── App.tsx                      # Orquestador principal de estado y vistas
│   ├── index.css                    # Tailwind CSS v4, fuentes Outfit + JetBrains Mono y print
│   └── main.tsx                     # Punto de entrada de la aplicación
├── package.json
├── tsconfig.json
└── vite.config.ts                   # Configuración de VitePWA y compilación`;

  const typesSnippet = `// src/types/cycling.ts
export type RiderCategory = 'Élite' | 'Sub-23' | 'Junior' | 'Damas';
export type LicenseStatus = 'active' | 'expired' | 'pending';
export type RiderRaceStatus = 'scheduled' | 'on_course' | 'finished' | 'dns' | 'dnf' | 'dsq' | 'incident';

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

export interface ITTRiderTiming {
  bib: number;
  scheduledStartTimeStr: string;
  scheduledStartTimeMs: number;
  actualStartTimeMs: number | null;
  actualStartTimeStr: string | null;
  split1TimeMs: number | null;
  split2TimeMs: number | null;
  finishTimeMs: number | null;
  finishTimeStr: string | null;
  rawDurationMs: number | null;
  timePenaltyMs: number;
  officialDurationMs: number | null;
  averageSpeedKmh: number | null;
  gapLeaderMs: number | null;
  rank: number | null;
  status: RiderRaceStatus;
  incidentType?: 'mechanical' | 'crash' | 're_route' | 'weather' | 'none';
  incidentNote?: string;
  mechanicalRerunApproved?: boolean;
  newAssignedStartTimeStr?: string;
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
  fineCOP: number;
  timePenaltySec: number;
  pointsDeduction: number;
  commissaireName: string;
  role: string;
}`;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-4 border-b border-[#1E2536]">
        <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <Layers className="w-6 h-6 text-rose-500" />
          Arquitectura Técnica & Documentación de Sistema
        </h2>
        <p className="text-xs md:text-sm text-slate-400 mt-0.5">
          Diseño para Software Deportivo de Misión Crítica · Colegio Nacional de Comisarios FCC
        </p>
      </div>

      {/* Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-[#0E121E] border border-[#1E2538] space-y-2">
          <div className="w-8 h-8 rounded-lg bg-rose-600/20 text-rose-400 flex items-center justify-center font-bold">
            <Cpu className="w-4 h-4" />
          </div>
          <h3 className="font-bold text-white text-sm">Cronometraje en Milésimas (.mmm)</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Motor reactivo de alta resolución que procesa tiempos en minutos, segundos y milésimas (1ms) con control de Pausa, Reanudación y Reinicio, además de síntesis acústica de rampa (5-4-3-2-1) vía Web Audio API nativo.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#0E121E] border border-[#1E2538] space-y-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-600/20 text-emerald-400 flex items-center justify-center font-bold">
            <WifiOff className="w-4 h-4" />
          </div>
          <h3 className="font-bold text-white text-sm">Offline-First con IndexedDB</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Persistencia local atómica en el dispositivo del juez. Las transacciones se almacenan en una cola secuencial inmutable lista para volcarse al servidor central al detectar cobertura celular.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#0E121E] border border-[#1E2538] space-y-2">
          <div className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center font-bold">
            <Radio className="w-4 h-4" />
          </div>
          <h3 className="font-bold text-white text-sm">Reglamento UCI & FCC</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Módulo normativo integrado con artículos de la Parte 2 UCI (2.12.007). Cálculo automático de multas en CHF/COP, penalizaciones de tiempo y generación de boletines oficiales certificados.
          </p>
        </div>
      </div>

      {/* SECTION 1: ESTRUCTURA DE CARPETAS DEL PROYECTO */}
      <div className="p-5 rounded-2xl bg-[#0D111B] border border-[#1E2538] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-rose-500" />
            <h3 className="font-bold text-white text-sm">1. Estructura de Carpetas Recomendada (Clean Architecture)</h3>
          </div>
          <button
            onClick={() => handleCopy('folders', folderStructureText)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#171E2F] hover:bg-[#20293F] text-slate-300 text-xs font-semibold transition"
          >
            {copiedSection === 'folders' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSection === 'folders' ? 'Copiado' : 'Copiar Árbol'}</span>
          </button>
        </div>

        <pre className="p-4 rounded-xl bg-[#07090F] border border-[#182033] text-slate-300 font-mono text-xs overflow-x-auto leading-relaxed">
          {folderStructureText}
        </pre>
      </div>

      {/* SECTION 2: ESQUEMA DE DATOS EN TYPESCRIPT */}
      <div className="p-5 rounded-2xl bg-[#0D111B] border border-[#1E2538] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-rose-500" />
            <h3 className="font-bold text-white text-sm">2. Esquema de Datos Tipado en TypeScript</h3>
          </div>
          <button
            onClick={() => handleCopy('types', typesSnippet)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#171E2F] hover:bg-[#20293F] text-slate-300 text-xs font-semibold transition"
          >
            {copiedSection === 'types' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSection === 'types' ? 'Copiado' : 'Copiar Tipos'}</span>
          </button>
        </div>

        <pre className="p-4 rounded-xl bg-[#07090F] border border-[#182033] text-slate-300 font-mono text-xs overflow-x-auto leading-relaxed">
          {typesSnippet}
        </pre>
      </div>

      {/* SECTION 3: ESTRATEGIA DE SINCRONIZACIÓN Y TOLERANCIA A FALLOS */}
      <div className="p-5 rounded-2xl bg-[#0D111B] border border-[#1E2538] space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h3 className="font-bold text-white text-sm">3. Máquina de Estados para Cronometraje Deportivo en Exteriores</h3>
        </div>

        <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <div className="p-3.5 rounded-xl bg-[#121726] border border-[#1F273D]">
            <h4 className="font-bold text-white mb-1">A. Protocolo de Inicio por Rampa (Start Ramp Protocol)</h4>
            <p>
              El corredor programado se carga automáticamente en la rampa cuando faltan 60 segundos para su turno. Al llegar a T-5 segundos, el motor emite 5 beeps de 880Hz y en T-0 un tono sostenido de 1320Hz. Si el juez pulsa el botón de marcación física o táctil, se almacena el timestamp real (`actualStartTimeMs`); si el corredor no tiene marcación manual, el reglamento UCI estipula que el tiempo oficial se cuenta contra la hora programada en rampa (`scheduledStartTimeMs`).
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#121726] border border-[#1F273D]">
            <h4 className="font-bold text-white mb-1">B. Cálculo Dinámico de Silla Caliente (Hot Seat Leaderboard)</h4>
            <p>
              Tan pronto un corredor cruza la meta, la función <code className="text-rose-400">recalculateRankings()</code> calcula:
              <br />
              <code className="text-emerald-300">Duración Oficial = (Tiempo Llegada - Tiempo Salida) + Sanciones Segundos</code>
              <br />
              <code className="text-emerald-300">Velocidad Media = Distancia Etapa (Km) / (Duración Oficial en Horas)</code>
              <br />
              <code className="text-emerald-300">Gap = Tiempo Oficial - Mejor Tiempo del Día</code>
              <br />
              Cualquier cambio reordena de inmediato la Silla Caliente sin recargar la página.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#121726] border border-[#1F273D]">
            <h4 className="font-bold text-white mb-1">C. Sincronización en Montaña sin Cobertura Celular</h4>
            <p>
              Cada acción genera un item en la cola <code className="text-amber-400">syncQueue</code> con ID único y payload firmado. Los datos se guardan en IndexedDB localmente. Tan pronto el dispositivo entra a zona con señal (ej. llegada de etapa en la ciudad), el listener <code className="text-cyan-400">window.addEventListener('online')</code> activa el vaciado automático hacia el backend centralizado de la Federación Colombiana de Ciclismo.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
