/**
 * Cliente de cuentas. La autoridad está en la API serverless (/api):
 * la cookie de sesión es HttpOnly y el panel de administración exige rol maestro
 * en el servidor. Aquí solo se guarda una copia local para saber qué espacio
 * de datos (prefijo de localStorage) corresponde a la cuenta activa.
 */

export const MASTER_ACCOUNT = {
  id: 'master-rafael-lopez',
  name: 'RAFAEL LOPEZ',
} as const;

export interface SubAccount {
  id: string;
  name: string;
  code: string;
  active: boolean;
  createdAt: number;
  officeDeviceId?: string | null;
  version?: number;
}

export interface AccountSession {
  role: 'master' | 'sub';
  account: { id: string; name: string; code?: string };
}

const KEYS = {
  SESSION: 'fcc_accounts_session_v1',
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
    console.error('[FCC Accounts] Error guardando sesión local:', err);
  }
  notify();
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok || data.error) {
    throw new Error(data.error || `Error ${res.status}`);
  }
  return data as T;
}

export const accountsService = {
  subscribe(fn: Listener) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  getDeviceId(): string {
    let id = read<string | null>(KEYS.DEVICE, null);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      write(KEYS.DEVICE, id);
    }
    return id;
  },

  getSession(): AccountSession | null {
    return read<AccountSession | null>(KEYS.SESSION, null);
  },

  isMaster(): boolean {
    return this.getSession()?.role === 'master';
  },

  getAccountLabel(): string {
    return this.getSession()?.account.name || 'Sin cuenta';
  },

  /** Prefijo de localStorage: cada cuenta ve solo sus datos operativos. */
  getStorageScope(): string {
    const session = this.getSession();
    if (session?.role === 'master') return 'fcc_chrono_';
    if (session?.role === 'sub' && session.account.id) {
      return `fcc_chrono_sub_${session.account.id}_`;
    }
    return 'fcc_chrono_guest_';
  },

  /** Hidrata la sesión desde la cookie HttpOnly (llamada al arrancar la app). */
  async fetchMe(): Promise<AccountSession | null> {
    try {
      const data = await request<{ authenticated: boolean; role?: 'master' | 'sub'; account?: AccountSession['account'] }>(
        '/api/me'
      );
      const session = data.authenticated && data.role && data.account
        ? { role: data.role, account: data.account }
        : null;
      write(KEYS.SESSION, session);
      return session;
    } catch {
      write(KEYS.SESSION, null);
      return null;
    }
  },

  async loginAsMaster(password: string): Promise<void> {
    const data = await request<{ account: AccountSession['account'] }>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ role: 'master', password, deviceId: this.getDeviceId() }),
    });
    write(KEYS.SESSION, { role: 'master', account: data.account });
  },

  async loginAsSub(code: string): Promise<void> {
    const data = await request<{ account: AccountSession['account'] }>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ role: 'sub', code, deviceId: this.getDeviceId() }),
    });
    write(KEYS.SESSION, { role: 'sub', account: data.account });
  },

  async logout(): Promise<void> {
    try {
      await request('/api/logout', { method: 'POST' });
    } finally {
      write(KEYS.SESSION, null);
    }
  },

  async getSubAccounts(): Promise<SubAccount[]> {
    const data = await request<{ subaccounts: SubAccount[] }>('/api/subaccounts');
    return data.subaccounts;
  },

  async generateSubAccount(name: string): Promise<SubAccount> {
    const data = await request<{ subaccount: SubAccount }>('/api/subaccounts', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
    return data.subaccount;
  },

  async setSubAccountActive(id: string, active: boolean): Promise<void> {
    await request('/api/subaccounts', {
      method: 'PATCH',
      body: JSON.stringify({ id, active }),
    });
  },

  async deleteSubAccount(id: string): Promise<void> {
    await request('/api/subaccounts', {
      method: 'DELETE',
      body: JSON.stringify({ id }),
    });
  },
};
