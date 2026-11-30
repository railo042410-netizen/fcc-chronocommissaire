import React from 'react';
import { Wifi, WifiOff, Volume2, VolumeX, Download, ShieldCheck, SunMedium } from 'lucide-react';
import { timerEngine } from '../services/timerEngine';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOnline: boolean;
  pendingSyncCount: number;
  isInstallable: boolean;
  onInstall: () => void;
  highContrastMode: boolean;
  toggleHighContrast: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  isOnline,
  pendingSyncCount,
  isInstallable,
  onInstall,
  highContrastMode,
  toggleHighContrast,
}) => {
  const [soundOn, setSoundOn] = React.useState(timerEngine.isSoundEnabled());

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    timerEngine.setSoundEnabled(next);
  };

  const navItems = [
    { id: 'crono', label: 'Cronometraje' },
    { id: 'startlist', label: 'Startlist & Licencias' },
    { id: 'sanciones', label: 'Sanciones UCI' },
    { id: 'boletin', label: 'Boletín Oficial' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#090A0F]/95 backdrop-blur-md border-b border-[#1E2536] px-4 lg:px-8 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand Wordmark (Single text element wordmark as per Top Bar Contract) */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded bg-gradient-to-br from-rose-600 to-red-700 flex items-center justify-center text-white shadow-md shadow-rose-900/40">
            <span className="font-extrabold text-xs tracking-tighter">FCC</span>
          </div>
          <button
            onClick={() => setActiveTab('crono')}
            className="text-left font-bold text-base md:text-lg tracking-tight text-white hover:text-rose-400 transition-colors whitespace-nowrap"
          >
            ChronoCommissaire <span className="text-rose-500 font-mono text-xs px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/30">PRO</span>
          </button>
        </div>

        {/* Zone 2: Navigation Links (Clean single-line text links) */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors relative py-1 text-xs font-semibold uppercase tracking-wider ${
                  isActive
                    ? 'text-white font-bold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-rose-600 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action & Field Status Cluster */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          {/* Sound Beeper Toggle */}
          <button
            onClick={handleToggleSound}
            title={soundOn ? 'Silenciar pitido de rampa' : 'Activar pitido de rampa'}
            className="min-h-[40px] min-w-[40px] p-2 rounded-lg bg-[#121622] hover:bg-[#1A2234] border border-[#232B3F] text-slate-300 hover:text-white transition flex items-center justify-center"
            aria-label="Toggle Sound"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          {/* High Contrast Outdoor Mode Toggle */}
          <button
            onClick={toggleHighContrast}
            title={highContrastMode ? 'Modo Normal Oscuro' : 'Modo Alto Contraste Solar'}
            className={`min-h-[40px] min-w-[40px] p-2 rounded-lg border transition flex items-center justify-center ${
              highContrastMode 
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50' 
                : 'bg-[#121622] hover:bg-[#1A2234] border-[#232B3F] text-slate-300'
            }`}
            aria-label="Toggle Solar High Contrast"
          >
            <SunMedium className="w-4 h-4" />
          </button>

          {/* Offline/Online Status Indicator */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-medium ${
              isOnline
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-950/40 border-rose-500/50 text-rose-300 animate-pulse'
            }`}
            title={isOnline ? 'Conexión activa con Servidor Central FCC' : 'Modo Remoto Fuera de Línea'}
          >
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">ONLINE</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-rose-400" />
                <span>OFFLINE ({pendingSyncCount})</span>
              </>
            )}
          </div>

          {/* PWA Install Button */}
          {isInstallable && (
            <button
              onClick={onInstall}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg shadow-sm shadow-rose-900/50 transition whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Instalar PWA</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <div className="lg:hidden flex items-center gap-2 overflow-x-auto pt-3 pb-1 scrollbar-none border-t border-[#1E2536]/60 mt-2">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs whitespace-nowrap font-medium transition ${
                isActive
                  ? 'bg-rose-600 text-white font-bold'
                  : 'bg-[#121622] text-slate-300 hover:bg-[#1A2234]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
