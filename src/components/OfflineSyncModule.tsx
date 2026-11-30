import React, { useState, useEffect } from 'react';
import { storageService } from '../services/storageService';
import { OfflineSyncQueueItem } from '../types/cycling';
import { 
  Wifi, 
  WifiOff, 
  Database, 
  RefreshCw, 
  Download, 
  Upload, 
  ShieldCheck, 
  Layers, 
  HardDrive, 
  Mountain, 
  ArrowUpRight, 
  Check, 
  AlertCircle 
} from 'lucide-react';

interface OfflineSyncModuleProps {
  isOnline: boolean;
  onRefreshData: () => void;
  highContrastMode: boolean;
}

export const OfflineSyncModule: React.FC<OfflineSyncModuleProps> = ({
  isOnline,
  onRefreshData,
  highContrastMode,
}) => {
  const [syncQueue, setSyncQueue] = useState<OfflineSyncQueueItem[]>(storageService.getSyncQueue());
  const [lastSync, setLastSync] = useState<number | null>(storageService.getLastSyncTimestamp());
  const [isProcessingSync, setIsProcessingSync] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [jsonBackupContent, setJsonBackupContent] = useState('');
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // Simulated Mountain Mode (allows commissaire to intentionally cut network connectivity to verify offline queue)
  const [simulatedOffline, setSimulatedOffline] = useState(false);

  useEffect(() => {
    const unsub = storageService.subscribe(() => {
      setSyncQueue(storageService.getSyncQueue());
      setLastSync(storageService.getLastSyncTimestamp());
    });
    return unsub;
  }, []);

  const handleManualSync = async () => {
    setIsProcessingSync(true);
    setSyncMessage(null);
    try {
      const res = await storageService.flushSyncQueue();
      setIsProcessingSync(false);
      setSyncQueue(storageService.getSyncQueue());
      setLastSync(storageService.getLastSyncTimestamp());
      setSyncMessage(`Sincronización completada: ${res.processed} transacciones registradas exitosamente en el servidor central.`);
      onRefreshData();
      setTimeout(() => setSyncMessage(null), 4000);
    } catch {
      setIsProcessingSync(false);
      setSyncMessage('Error de comunicación con el servidor central de la FCC. Los datos permanecen a salvo en la base local.');
    }
  };

  const handleDownloadBackup = () => {
    const jsonStr = storageService.exportBackupJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FCC_Backup_Local_Etapa_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreBackup = () => {
    if (!jsonBackupContent.trim()) return;
    const ok = storageService.restoreBackupJson(jsonBackupContent);
    if (ok) {
      setImportStatus('success');
      onRefreshData();
      setJsonBackupContent('');
      setTimeout(() => setImportStatus('idle'), 3000);
    } else {
      setImportStatus('error');
    }
  };

  const handleResetData = () => {
    if (window.confirm('¿Desea restaurar los datos iniciales de prueba de la etapa Paipa - Duitama?')) {
      storageService.resetToDefaultSeed();
      onRefreshData();
    }
  };

  const effectiveOnline = isOnline && !simulatedOffline;

  return (
    <div className="space-y-6">
      {/* Module Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#1E2536]">
        <div>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Mountain className="w-6 h-6 text-rose-500" />
            Arquitectura Offline-First & Sincronización Remota
          </h2>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">
            Garantía de Cero Pérdida de Datos en Zonas Montañosas sin Cobertura (Letras, La Línea, Altiplano)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSimulatedOffline(!simulatedOffline)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition flex items-center gap-1.5 ${
              simulatedOffline
                ? 'bg-rose-950/60 text-rose-300 border-rose-500/50'
                : 'bg-[#141A28] text-slate-300 border-[#252E42] hover:bg-[#1E273A]'
            }`}
          >
            {simulatedOffline ? <WifiOff className="w-3.5 h-3.5 text-rose-400" /> : <Wifi className="w-3.5 h-3.5 text-emerald-400" />}
            {simulatedOffline ? 'Simulador: Zona sin Cobertura Activo' : 'Simular Zona sin Cobertura'}
          </button>
        </div>
      </div>

      {/* Sync Status Banner */}
      {syncMessage && (
        <div className="p-3 bg-blue-950/80 border border-blue-500/50 rounded-xl text-blue-200 text-xs md:text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-blue-400 shrink-0" />
          <span>{syncMessage}</span>
        </div>
      )}

      {/* Connectivity & Storage Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-[#0E121E] border border-[#1E2538] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="uppercase font-semibold">Estado de Conexión</span>
            {effectiveOnline ? (
              <Wifi className="w-4 h-4 text-emerald-400" />
            ) : (
              <WifiOff className="w-4 h-4 text-rose-400" />
            )}
          </div>
          <div>
            <div className={`text-xl font-bold font-mono ${
              effectiveOnline ? 'text-emerald-400' : 'text-rose-400'
            }`}>
              {effectiveOnline ? 'EN LÍNEA (4G/LTE)' : 'MODO REMOTO OFFLINE'}
            </div>
            <span className="text-[11px] text-slate-400">
              {effectiveOnline ? 'Conexión bidireccional estable' : 'Operando 100% sobre memoria local'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0E121E] border border-[#1E2538] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="uppercase font-semibold">Motor de Persistencia</span>
            <Database className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <div className="text-xl font-bold font-mono text-cyan-300">
              IndexedDB + Cache
            </div>
            <span className="text-[11px] text-slate-400">
              Transacciones ACID y almacenamiento persistente
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0E121E] border border-[#1E2538] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="uppercase font-semibold">Cola de Sincronización</span>
            <Layers className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="text-xl font-bold font-mono text-amber-400">
              {syncQueue.length} <span className="text-xs font-normal text-slate-400">pendientes</span>
            </div>
            <span className="text-[11px] text-slate-400">
              {syncQueue.length === 0 ? 'Base de datos sincronizada' : 'Esperando retorno de red para volcar'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0E121E] border border-[#1E2538] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="uppercase font-semibold">Última Sincronía</span>
            <RefreshCw className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <div className="text-sm font-bold font-mono text-white">
              {lastSync ? new Date(lastSync).toLocaleTimeString() : 'Al iniciar sesión'}
            </div>
            <button
              onClick={handleManualSync}
              disabled={isProcessingSync || !effectiveOnline}
              className="mt-1 text-xs text-rose-400 hover:text-rose-300 disabled:text-slate-600 font-semibold flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${isProcessingSync ? 'animate-spin' : ''}`} />
              Forzar sincronización ahora
            </button>
          </div>
        </div>
      </div>

      {/* Transaction Queue Table */}
      <div className="rounded-xl border border-[#1E2538] bg-[#0D111A] overflow-hidden">
        <div className="p-4 border-b border-[#1E2538] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-rose-500" />
              Bitácora Local de Transacciones en Cola (Sync Queue)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Cada marcación de tiempo o sanción genera una transacción inmutable antes de guardarse
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadBackup}
              className="px-3 py-1.5 rounded-lg bg-[#141A28] hover:bg-[#1E253A] border border-[#232D42] text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              Exportar Respaldo JSON
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121724] text-slate-400 border-b border-[#1E2538] font-mono text-[10px] uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">ID Transacción</th>
                <th className="py-2.5 px-3">Hora Local</th>
                <th className="py-2.5 px-3">Tipo de Operación</th>
                <th className="py-2.5 px-4">Carga Útil (Payload)</th>
                <th className="py-2.5 px-3 text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#182030] font-mono text-slate-300">
              {syncQueue.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500 font-sans text-xs">
                    No hay transacciones pendientes en cola. Todos los registros de carrera han sido consolidados.
                  </td>
                </tr>
              ) : (
                syncQueue.slice(0, 10).map((item) => (
                  <tr key={item.id} className="hover:bg-[#131926]">
                    <td className="py-2.5 px-3 text-slate-400">{item.id.slice(0, 14)}...</td>
                    <td className="py-2.5 px-3">{new Date(item.timestamp).toLocaleTimeString()}</td>
                    <td className="py-2.5 px-3">
                      <span className="text-rose-400 font-bold">{item.actionType}</span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-400 font-sans text-[11px] truncate max-w-xs">
                      {JSON.stringify(item.payload)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        PENDIENTE
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disaster Recovery / Restore Backup Panel */}
      <div className="p-4 rounded-xl bg-[#0E121E] border border-[#1E2538] space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Restauración de Emergencia y Carga de Respaldo por Comisarios
        </h3>
        <p className="text-xs text-slate-400">
          En caso de pérdida o avería física del dispositivo de control en ruta, pegue aquí el archivo JSON exportado por otro juez para clonar la sesión íntegra de la prueba.
        </p>

        <div className="space-y-2">
          <textarea
            rows={3}
            value={jsonBackupContent}
            onChange={(e) => setJsonBackupContent(e.target.value)}
            placeholder="Pegue aquí el contenido JSON del respaldo..."
            className="w-full bg-[#131826] border border-[#232D42] text-slate-200 text-xs font-mono p-3 rounded-lg placeholder:text-slate-600 focus:outline-none focus:border-rose-500"
          />

          <div className="flex items-center justify-between">
            <button
              onClick={handleResetData}
              className="text-xs text-slate-500 hover:text-rose-400 transition"
            >
              Restablecer datos de fábrica a la etapa demostrativa
            </button>

            <button
              onClick={handleRestoreBackup}
              disabled={!jsonBackupContent.trim()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#182030] disabled:text-slate-600 text-white font-semibold text-xs rounded-lg transition flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              Restaurar Base de Datos Local
            </button>
          </div>

          {importStatus === 'success' && (
            <div className="text-xs text-emerald-400 font-semibold">
              ✓ Respaldo restaurado exitosamente. La sesión de cronometraje se ha sincronizado.
            </div>
          )}
          {importStatus === 'error' && (
            <div className="text-xs text-rose-400 font-semibold">
              ✗ Formato JSON inválido. Verifique la estructura del archivo.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
