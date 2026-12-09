/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * FCC ChronoCommissaire Pro - Colegio Nacional de Comisarios
 * Federación Colombiana de Ciclismo
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { TimingConsole } from './components/TimingConsole';
import { StartlistModule } from './components/StartlistModule';
import { SanctionsAndBulletinModule } from './components/SanctionsAndBulletinModule';
import { OfflineSyncModule } from './components/OfflineSyncModule';
import { ArchitectureModule } from './components/ArchitectureModule';
import { storageService } from './services/storageService';
import { accountsService, AccountSession } from './services/accountsService';
import { AccountsGate } from './components/AccountsGate';
import { MasterPanel } from './components/MasterPanel';
import { usePWA } from './hooks/usePWA';
import { 
  Rider, 
  ITTStageConfig, 
  ITTRiderTiming, 
  Penalty, 
  OfficialBulletin 
} from './types/cycling';
import { Shield, Sparkles, X, Info } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam && ['crono', 'startlist', 'sanciones', 'boletin'].includes(tabParam)) {
        return tabParam;
      }
    }
    return 'crono';
  });
  const [riders, setRiders] = useState<Rider[]>([]);
  const [stageConfig, setStageConfig] = useState<ITTStageConfig>(storageService.getStageConfig());
  const [timings, setTimings] = useState<ITTRiderTiming[]>([]);
  const [penalties, setPenalties] = useState<Penalty[]>([]);
  const [bulletin, setBulletin] = useState<OfficialBulletin>(storageService.getBulletin());
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [highContrastMode, setHighContrastMode] = useState<boolean>(false);
  const [showIOSInstallGuide, setShowIOSInstallGuide] = useState<boolean>(false);
  const [session, setSession] = useState<AccountSession | null>(() => accountsService.getSession());
  const [authLoading, setAuthLoading] = useState(true);
  const [masterView, setMasterView] = useState<'office' | 'operator'>('office');

  // PWA detection hook
  const { isOnline, isInstallable, isIOS, triggerInstall } = usePWA();

  // Load and refresh state from storage service
  const reloadAllData = useCallback(() => {
    setRiders(storageService.getRiders());
    setStageConfig(storageService.getStageConfig());
    setTimings(storageService.getTimings());
    setPenalties(storageService.getPenalties());
    setBulletin(storageService.getBulletin());
    setPendingSyncCount(storageService.getSyncQueue().length);
  }, []);

  useEffect(() => {
    reloadAllData();
    const unsub = storageService.subscribe(() => {
      reloadAllData();
    });
    return unsub;
  }, [reloadAllData]);

  useEffect(() => {
    let mounted = true;
    accountsService
      .fetchMe()
      .then((current) => { if (mounted) setSession(current); })
      .finally(() => { if (mounted) setAuthLoading(false); });
    return () => { mounted = false; };
  }, []);

  // Al cambiar de cuenta se recargan los datos del espacio aislado correspondiente.
  useEffect(() => {
    reloadAllData();
  }, [session, reloadAllData]);

  const handleInstallClick = async () => {
    if (isInstallable) {
      await triggerInstall();
    } else if (isIOS) {
      setShowIOSInstallGuide(true);
    }
  };

  const toggleHighContrast = () => {
    setHighContrastMode((prev) => !prev);
  };

  const handleLogout = async () => {
    await accountsService.logout();
    window.history.replaceState({}, '', '/');
    setSession(null);
    setMasterView('office');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090A0F] text-slate-400 text-sm">
        Verificando sesión…
      </div>
    );
  }

  if (!session) {
    return (
      <div className={highContrastMode ? 'bg-black text-white' : 'bg-[#090A0F] text-slate-100'}>
        <AccountsGate onAuthenticated={() => setSession(accountsService.getSession())} />
      </div>
    );
  }

  if (session.role === 'master' && masterView === 'office') {
    return (
      <MasterPanel
        onGoOperator={() => setMasterView('operator')}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className={`min-h-screen flex flex-col transition-colors ${
      highContrastMode 
        ? 'bg-[#000000] text-[#FFFFFF]' 
        : 'bg-[#090A0F] text-slate-100'
    }`}>
      {/* Top Bar following strict 3-zone Top Bar Contract */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        isInstallable={isInstallable || isIOS}
        onInstall={handleInstallClick}
        highContrastMode={highContrastMode}
        toggleHighContrast={toggleHighContrast}
      />

      {/* Franja de cuenta activa: la maestra puede volver a su panel; las subcuentas solo ven su nombre */}
      <div className="bg-[#0B0F19] border-b border-[#1C2335] px-4 lg:px-8 py-1.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2 h-2 rounded-full shrink-0 ${
              session.role === 'master' ? 'bg-amber-400' : 'bg-emerald-400'
            }`}></span>
            <span className="text-slate-400 uppercase tracking-wider font-bold shrink-0">
              {session.role === 'master' ? 'Cuenta maestra' : 'Subcuenta'}
            </span>
            <span className="text-white font-bold truncate">{accountsService.getAccountLabel()}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {session.role === 'master' && (
              <button
                onClick={() => setMasterView('office')}
                className="px-2 py-1 rounded bg-amber-600/20 hover:bg-amber-600/40 text-amber-300 border border-amber-500/40 font-bold uppercase tracking-wider"
              >
                Panel maestro
              </button>
            )}
            <button
              onClick={handleLogout}
              className="px-2 py-1 rounded bg-[#161C2C] hover:bg-[#20293F] border border-[#263148] text-slate-300 font-bold uppercase tracking-wider"
            >
              Salir
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8">
        {activeTab === 'crono' && (
          <TimingConsole
            stageConfig={stageConfig}
            riders={riders}
            timings={timings}
            onTimingsUpdated={reloadAllData}
            onConfigUpdated={(newCfg) => setStageConfig(newCfg)}
            highContrastMode={highContrastMode}
          />
        )}

        {activeTab === 'startlist' && (
          <StartlistModule
            riders={riders}
            onRidersUpdated={reloadAllData}
            highContrastMode={highContrastMode}
          />
        )}

        {activeTab === 'sanciones' && (
          <SanctionsAndBulletinModule
            riders={riders}
            penalties={penalties}
            bulletin={bulletin}
            stageConfig={stageConfig}
            timings={timings}
            onDataUpdated={reloadAllData}
            highContrastMode={highContrastMode}
          />
        )}

        {activeTab === 'boletin' && (
          <SanctionsAndBulletinModule
            riders={riders}
            penalties={penalties}
            bulletin={bulletin}
            stageConfig={stageConfig}
            timings={timings}
            onDataUpdated={reloadAllData}
            highContrastMode={highContrastMode}
          />
        )}

        {activeTab === 'offline' && (
          <OfflineSyncModule
            isOnline={isOnline}
            onRefreshData={reloadAllData}
            highContrastMode={highContrastMode}
          />
        )}

        {activeTab === 'arquitectura' && (
          <ArchitectureModule />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1C2335] py-5 px-4 text-xs text-slate-500 text-center no-print bg-[#07080D]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-300">Colegio Nacional de Comisarios</span>
            <span>·</span>
            <span>Federación Colombiana de Ciclismo (FCC)</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>Reglamento Técnico UCI Parte 2</span>
            <span>·</span>
            <span className="font-mono">PWA Offline-First v2.6.4</span>
          </div>
        </div>
      </footer>

      {/* iOS Safari Install Guide Modal */}
      {showIOSInstallGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0F1422] border border-[#263148] p-6 shadow-2xl relative text-left">
            <button
              onClick={() => setShowIOSInstallGuide(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Info className="w-5 h-5 text-rose-500" />
              Instalar en iPhone / iPad (iOS)
            </h3>
            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              Para operar en carretera a pantalla completa sin barra de navegación:
            </p>

            <ol className="text-xs text-slate-300 space-y-2 list-decimal pl-4 mb-4">
              <li>Toque el botón <strong>Compartir</strong> (icono de cuadrado con flecha hacia arriba en Safari).</li>
              <li>Deslice hacia abajo y seleccione <strong>Agregar a pantalla de inicio</strong>.</li>
              <li>Pulse <strong>Agregar</strong> en la esquina superior derecha.</li>
            </ol>

            <button
              onClick={() => setShowIOSInstallGuide(false)}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
