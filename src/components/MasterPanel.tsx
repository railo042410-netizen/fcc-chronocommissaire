import React, { useEffect, useState } from 'react';
import {
  Crown,
  Plus,
  Power,
  PowerOff,
  Trash2,
  LogOut,
  Activity,
  Copy,
  Check,
} from 'lucide-react';
import { accountsService, MASTER_ACCOUNT, SubAccount } from '../services/accountsService';

interface MasterPanelProps {
  onGoOperator: () => void;
  onLogout: () => void;
}

/** Panel exclusivo de la cuenta maestra: genera, activa y desactiva subcuentas. */
export const MasterPanel: React.FC<MasterPanelProps> = ({ onGoOperator, onLogout }) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [created, setCreated] = useState<SubAccount | null>(null);
  const [copied, setCopied] = useState(false);
  const [subs, setSubs] = useState<SubAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const isMaster = accountsService.isMaster();

  const refresh = async () => {
    try {
      setSubs(await accountsService.getSubAccounts());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las subcuentas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const account = await accountsService.generateSubAccount(name);
      setName('');
      setCreated(account);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la subcuenta');
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (account: SubAccount) => {
    setBusy(true);
    try {
      await accountsService.setSubAccountActive(account.id, !account.active);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (account: SubAccount) => {
    if (!window.confirm(`¿Eliminar la subcuenta "${account.name}"?`)) return;
    setBusy(true);
    try {
      await accountsService.deleteSubAccount(account.id);
      if (created?.id === account.id) setCreated(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la subcuenta');
    } finally {
      setBusy(false);
    }
  };

  if (!isMaster) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090A0F] p-4">
        <div className="p-6 rounded-xl border border-rose-500/40 bg-[#0F1422] text-rose-300 text-sm">
          Acceso denegado: esta sección es exclusiva de la cuenta maestra.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090A0F] text-slate-100">
      <header className="border-b border-[#1E2536] bg-[#0B0F19] px-4 lg:px-8 py-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-red-700 flex items-center justify-center text-white shadow-lg shadow-rose-950/60">
              <Crown className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-white">Panel Maestro</h1>
              <p className="text-xs text-slate-400">{MASTER_ACCOUNT.name} · Cuenta maestra</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onGoOperator}
              className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
            >
              <Activity className="w-4 h-4" />
              Ir al cronómetro
            </button>
            <button
              onClick={onLogout}
              className="px-3 py-2 rounded-lg bg-[#161C2C] hover:bg-[#20293F] border border-[#263148] text-slate-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 md:p-8 space-y-6">
        <section className="space-y-3 p-5 rounded-2xl bg-[#0F1422] border border-[#232E45] shadow-xl">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
            <Plus className="w-4 h-4" />
            Generar subcuenta
          </div>
          <p className="text-xs text-slate-400">
            Solo la cuenta maestra puede crear subcuentas y activarlas o desactivarlas.
          </p>
          <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              placeholder="Nombre de la subcuenta (ej. Comisario Paipa)"
              className="flex-1 bg-[#161C2C] border border-[#2A3750] text-white p-2.5 rounded-lg text-sm focus:border-rose-500"
            />
            <button
              type="submit"
              disabled={busy || !name.trim()}
              className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Crear subcuenta
            </button>
          </form>
          {error && <p className="text-xs text-rose-400">{error}</p>}

          {created && (
            <div className="mt-2 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-300 block">
                  Subcuenta creada · entrégala al delegado
                </span>
                <span className="font-mono text-lg font-black text-white">{created.code}</span>
                <span className="text-xs text-slate-300 ml-2">{created.name}</span>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(created.code);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                }}
                className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-[#0F1422] border border-[#232E45] shadow-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#1E2538] flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Subcuentas ({subs.length})
            </h2>
            <span className="text-[11px] text-slate-400">
              {subs.filter((s) => s.active).length} activas · {subs.filter((s) => !s.active).length} desactivadas
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-500 text-xs">Cargando subcuentas…</div>
          ) : subs.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              Aún no hay subcuentas. Crea la primera desde el formulario anterior.
            </div>
          ) : (
            <div className="divide-y divide-[#1B2336]">
              {subs.map((account) => (
                <div key={account.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-white truncate">{account.name}</div>
                    <div className="font-mono text-xs text-slate-400">{account.code}</div>
                    <div className="text-[10px] text-slate-600">
                      Creada el {new Date(account.createdAt).toLocaleDateString('es-CO')}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold border text-center ${
                      account.active
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-500/10 text-slate-400 border-slate-600/40'
                    }`}
                  >
                    {account.active ? 'ACTIVA' : 'DESACTIVADA'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggle(account)}
                      disabled={busy}
                      className={`px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-50 ${
                        account.active
                          ? 'bg-amber-600/20 hover:bg-amber-600/40 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {account.active ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                      {account.active ? 'Desactivar' : 'Activar'}
                    </button>
                    <button
                      onClick={() => handleDelete(account)}
                      disabled={busy}
                      title="Eliminar subcuenta"
                      className="p-2 rounded-lg bg-[#161C2C] hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-[#263148] disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="text-[10px] text-slate-600 text-center">
          Las subcuentas solo ven sus propios corredores, cronometraje, sanciones y boletines. Los datos de la cuenta maestra no aparecen en ellas.
        </p>
      </main>
    </div>
  );
};
