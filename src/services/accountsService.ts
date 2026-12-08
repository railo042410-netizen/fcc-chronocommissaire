/**
 * Control de cuentas: una cuenta maestra (RAFAEL LOPEZ) y subcuentas aisladas.
 * La maestra es la única que puede generar subcuentas y activarlas/desactivarlas.
 *
 * Nota: es control de aplicación sobre localStorage, no autenticación criptográfica.
 * Para seguridad real haría falta un servidor con sesiones y policies por rol.
 */

export const MASTER_ACCOUNT = {
  id: 'master-rafael-lopez',
  name: 'RAFAEL LOPEZ',
  code: 'FCC-MAESTRA-RL',
} as const;

export interface SubAccount {
  id: string;
  name: string;
  code: string;
  active: boolean;
  createdAt: number;
}

export type AccountSession =
  | { type: 'master' }
  | { type: 'sub'; subId: string; code: string };

const KEYS = {
  SUBS: 'fcc_accounts_subaccounts_v1',
  SESSION: 'fcc_accounts_session_v1',
  PIN: 'fcc_accounts_master_pin_v1',
  DEVICE: 'fcc_accounts_device_id_v1',
};

type Listener = () => void;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((fn) => fn());
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('[FCC Accounts] Error guardando cuenta:', err);
  }
  notify();
}

const DEFAULT_PIN = 'RAFAEL2026';

function randomBlock() {
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

export const accountsService = {
  subscribe(fn: Listener) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  getDeviceId(): string {
    let id = read<string | null>(KEYS.DEVICE, null);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `dev-${Date.now()}-${randomBlock()}`;
      write(KEYS.DEVICE, id);
    }
    return id;
  },

  getMasterPin(): string {
    return read<string>(KEYS.PIN, DEFAULT_PIN);
  },

  setMasterPin(pin: string) {
    if (!/^\d{4,12}$/.test(pin)) return false;
    write(KEYS.PIN, pin);
    return true;
  },

  getSubAccounts(): SubAccount[] {
    return read<SubAccount[]>(KEYS.SUBS, []);
  },

  getSession(): AccountSession | null {
    return read<AccountSession | null>(KEYS.SESSION, null);
  },

  isMaster(): boolean {
    return this.getSession()?.type === 'master';
  },

  getActiveSubAccount(): SubAccount | null {
    const session = this.getSession();
    if (!session || session.type !== 'sub') return null;
    const found = this.getSubAccounts().find((s) => s.id === session.subId);
    return found && found.active ? found : null;
  },

  /** Prefijo usado por storageService para aislar los datos de cada cuenta. */
  getStorageScope(): string {
    const session = this.getSession();
    if (session?.type === 'master') return 'fcc_chrono_';
    if (session?.type === 'sub' && this.getActiveSubAccount()) {
      return `fcc_chrono_sub_${session.subId}_`;
    }
    return 'fcc_chrono_guest_';
  },

  getAccountLabel(): string {
    if (this.isMaster()) return MASTER_ACCOUNT.name;
    return this.getActiveSubAccount()?.name || 'Sin cuenta';
  },

  loginAsMaster(pin: string): boolean {
    if (pin.trim() !== this.getMasterPin()) return false;
    write(KEYS.SESSION, { type: 'master' } as AccountSession);
    return true;
  },

  loginAsSub(code: string): boolean {
    const clean = code.trim().toUpperCase();
    const found = this.getSubAccounts().find(
      (s) => s.code.toUpperCase() === clean && s.active
    );
    if (!found) return false;
    write(KEYS.SESSION, {
      type: 'sub',
      subId: found.id,
      code: found.code,
    } as AccountSession);
    return true;
  },

  logout() {
    write(KEYS.SESSION, null);
  },

  /** Solo la maestra puede generar subcuentas. */
  generateSubAccount(name: string): SubAccount | null {
    if (!this.isMaster()) return null;
    const clean = name.trim();
    if (!clean) return null;

    const created: SubAccount = {
      id: `sub-${Date.now().toString(36)}-${randomBlock().toLowerCase()}`,
      name: clean,
      code: `FCC-${randomBlock()}-${randomBlock()}`,
      active: true,
      createdAt: Date.now(),
    };
    write(KEYS.SUBS, [...this.getSubAccounts(), created]);
    return created;
  },

  /** Solo la maestra puede activar o desactivar subcuentas. */
  setSubAccountActive(id: string, active: boolean): boolean {
    if (!this.isMaster()) return false;
    const list = this.getSubAccounts();
    if (!list.some((s) => s.id === id)) return false;
    write(
      KEYS.SUBS,
      list.map((s) => (s.id === id ? { ...s, active } : s))
    );
    return true;
  },

  /** Solo la maestra puede eliminar subcuentas. */
  deleteSubAccount(id: string): boolean {
    if (!this.isMaster()) return false;
    write(KEYS.SUBS, this.getSubAccounts().filter((s) => s.id !== id));
    const session = this.getSession();
    if (session?.type === 'sub' && session.subId === id) this.logout();
    return true;
  },
};
