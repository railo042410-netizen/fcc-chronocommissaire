import React, { useState } from 'react';
import { KeyRound, ShieldCheck, Users, LogIn, ArrowRight, Crown } from 'lucide-react';
import { accountsService, MASTER_ACCOUNT } from '../services/accountsService';

interface AccountsGateProps {
  onAuthenticated: () => void;
}

/**
 * Acceso por enlaces independientes:
 * - /?cuenta=maestra  → solo formulario de la cuenta maestra (RAFAEL LOPEZ)
 * - /?cuenta=subcuenta → solo formulario de subcuenta (sin opción de maestra)
 * - /                  → pantalla con ambos enlaces
 */
export const AccountsGate: React.FC<AccountsGateProps> = ({ onAuthenticated }) => {
  const accountParam = new URLSearchParams(window.location.search).get('cuenta');
  const mode: 'master' | 'sub' | null =
    accountParam === 'maestra' ? 'master' : accountParam === 'subcuenta' ? 'sub' : null;

  const [pin, setPin] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await accountsService.loginAsMaster(pin);
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setBusy(false);
    }
  };

  const handleSub = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await accountsService.loginAsSub(code);
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <div className="flex items-center gap-3 mb-6">
      <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-600 to-red-700 flex items-center justify-center text-white shadow-lg shadow-rose-950/60 shrink-0">
        {mode === 'master' ? <Crown className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
      </span>
      <div>
        <h1 className="text-lg font-bold text-white tracking-tight">Acceso al CronoCommissaire</h1>
        <p className="text-xs text-slate-400">Federación Colombiana de Ciclismo</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#090A0F] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#263148] bg-[#0F1422] p-6 md:p-8 shadow-2xl">
        {header}

        {mode === null && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400 mb-4">
              Elige tu tipo de acceso. Cada enlace abre directamente su formulario.
            </p>
            <a
              href="/?cuenta=maestra"
              className="flex items-center justify-between gap-3 p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 transition"
            >
              <span className="flex items-center gap-3">
                <Crown className="w-5 h-5 text-amber-300" />
                <span>
                  <strong className="block text-white text-sm">Cuenta maestra</strong>
                  <span className="text-[11px] text-slate-400">Administrar subcuentas</span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-amber-300" />
            </a>
            <a
              href="/?cuenta=subcuenta"
              className="flex items-center justify-between gap-3 p-4 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 transition"
            >
              <span className="flex items-center gap-3">
                <Users className="w-5 h-5 text-rose-300" />
                <span>
                  <strong className="block text-white text-sm">Subcuenta</strong>
                  <span className="text-[11px] text-slate-400">Ingresar con tu código</span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-rose-300" />
            </a>
          </div>
        )}

        {mode === 'master' && (
          <form onSubmit={handleMaster} className="space-y-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">
                Titular de la cuenta maestra
              </label>
              <div className="px-3 py-2 rounded-lg bg-[#161C2C] border border-[#2A3750] text-white font-bold tracking-wide">
                {MASTER_ACCOUNT.name}
              </div>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">Código de acceso</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => { setPin(e.target.value.toUpperCase()); setError(''); }}
                  placeholder="Código maestro"
                  autoFocus
                  className="w-full bg-[#161C2C] border border-[#2A3750] text-white font-mono pl-10 pr-3 py-2.5 rounded-lg focus:border-rose-500"
                />
              </div>
            </div>
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 disabled:opacity-60 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-rose-950/50"
            >
              <LogIn className="w-4 h-4" />
              {busy ? 'Verificando…' : 'Entrar como maestro'}
            </button>
          </form>
        )}

        {mode === 'sub' && (
          <form onSubmit={handleSub} className="space-y-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">Código de subcuenta</label>
              <div className="relative">
                <Users className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={code}
                  onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
                  placeholder="FCC-XXXX-XXXX"
                  autoFocus
                  className="w-full bg-[#161C2C] border border-[#2A3750] text-white font-mono uppercase pl-10 pr-3 py-2.5 rounded-lg focus:border-rose-500 placeholder:text-slate-500"
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                Ingresa el código entregado por la cuenta maestra. Las subcuentas desactivadas no pueden entrar.
              </p>
            </div>
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 disabled:opacity-60 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-rose-950/50"
            >
              <LogIn className="w-4 h-4" />
              {busy ? 'Verificando…' : 'Entrar a la subcuenta'}
            </button>
          </form>
        )}

        <p className="text-[10px] text-slate-600 mt-6 text-center leading-snug">
          Sesión verificada en el servidor con cookie HttpOnly. El panel de administración exige la cuenta maestra.
        </p>
      </div>
    </div>
  );
};
