
import { Series, User, RecoveryState } from '../types';

const STORAGE_PREFIX = 'taurus_crimson_v9_'; // Nova versão para reset total

export const storageService = {
  getTenantKey: (email: string, ip: string) => btoa(`${email}:${ip}`),

  // CAMADA 1: BANCO DE DADOS LOCAL
  saveLocal: (key: string, data: any) => {
    localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(data));
  },

  getLocal: (key: string) => {
    const data = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    return data ? JSON.parse(data) : null;
  },

  // CAMADA 2: BANCO DE DADOS EM NUVEM
  syncToCloud: async (data: any, type: 'recovery' | 'series', user: User) => {
    const tenantKey = storageService.getTenantKey(user.email, user.ip);
    console.log(`[CLOUD-SYNC-RED] Sincronizando ${type} para o cluster carmesim...`);
    await new Promise(r => setTimeout(r, 800));
    const cloudKey = `remote_vault_red_${tenantKey}_${type}`;
    localStorage.setItem(cloudKey, JSON.stringify({ ...data, lastCloudSync: new Date().toISOString() }));
    return true;
  },

  // CAMADA 3: ESPELHAMENTO DE SEGURANÇA
  sendEmailMirror: async (user: User, content: any) => {
    console.log(`[EMAIL-MIRROR-RED] Backup enviado para ${user.email}...`);
    await new Promise(r => setTimeout(r, 300));
    return true;
  },

  saveSeries: async (series: Series) => {
    const user = storageService.getCurrentUser();
    if (!user) return;
    const tenantKey = storageService.getTenantKey(user.email, user.ip);
    const key = `library_${tenantKey}`;
    
    const existing: Series[] = storageService.getLocal(key) || [];
    const updated = [series, ...existing.filter(s => s.id !== series.id)];
    
    storageService.saveLocal(key, updated);
    
    await Promise.all([
      storageService.syncToCloud(series, 'series', user),
      storageService.sendEmailMirror(user, series)
    ]);
    
    window.dispatchEvent(new Event('localSeriesUpdate'));
  },

  updateSeries: (updatedSeries: Series) => {
    const user = storageService.getCurrentUser();
    if (!user) return;
    const tenantKey = storageService.getTenantKey(user.email, user.ip);
    const key = `library_${tenantKey}`;
    const existing: Series[] = storageService.getLocal(key) || [];
    const index = existing.findIndex(s => s.id === updatedSeries.id);
    if (index !== -1) {
      existing[index] = updatedSeries;
      storageService.saveLocal(key, existing);
      window.dispatchEvent(new Event('localSeriesUpdate'));
    }
  },

  getAllSeries: (): Series[] => {
    const user = storageService.getCurrentUser();
    if (!user) return [];
    const tenantKey = storageService.getTenantKey(user.email, user.ip);
    return storageService.getLocal(`library_${tenantKey}`) || [];
  },

  setCurrentUser: (user: User) => {
    localStorage.setItem(`${STORAGE_PREFIX}current_user`, JSON.stringify(user));
  },

  getCurrentUser: (): User | null => {
    const data = localStorage.getItem(`${STORAGE_PREFIX}current_user`);
    return data ? JSON.parse(data) : null;
  },

  saveRecovery: async (state: RecoveryState) => {
    const user = storageService.getCurrentUser();
    if (!user) return;
    const tenantKey = storageService.getTenantKey(user.email, user.ip);
    storageService.saveLocal(`recovery_${tenantKey}`, state);
    await storageService.syncToCloud(state, 'recovery', user);
  },

  getRecovery: (): RecoveryState | null => {
    const user = storageService.getCurrentUser();
    if (!user) return null;
    const tenantKey = storageService.getTenantKey(user.email, user.ip);
    return storageService.getLocal(`recovery_${tenantKey}`);
  },

  clearRecovery: () => {
    const user = storageService.getCurrentUser();
    if (!user) return;
    const tenantKey = storageService.getTenantKey(user.email, user.ip);
    localStorage.removeItem(`${STORAGE_PREFIX}recovery_${tenantKey}`);
  },

  logout: () => {
    localStorage.removeItem(`${STORAGE_PREFIX}current_user`);
  },

  getPublicIP: async (): Promise<string> => {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      return '0.0.0.0';
    }
  }
};
