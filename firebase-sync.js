(() => {
  const SYNC_CFG_KEY = 'his_autofill_sync_cfg_v1';
  const DEFAULT_DB_URL = 'https://hisauto-default-rtdb.asia-southeast1.firebasedatabase.app';
  const DEFAULT_WORKSPACE = 'chung';

  const CLIENT_ID = `cli_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  let eventSource = null;
  let reconnectTimer = null;

  function sanitizeWorkspace(raw) {
    const cleaned = String(raw || DEFAULT_WORKSPACE)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_');
    return cleaned || DEFAULT_WORKSPACE;
  }

  function normalizeDbUrl(raw) {
    return String(raw || DEFAULT_DB_URL).trim().replace(/\/+$/, '');
  }

  function buildEndpoint(cfg) {
    const base = normalizeDbUrl(cfg?.dbUrl);
    const ws = sanitizeWorkspace(cfg?.workspace);
    return `${base}/his_autofill/${ws}.json`;
  }

  function toArray(val) {
    if (Array.isArray(val)) return val.filter((x) => x !== null && x !== undefined);
    if (val && typeof val === 'object') {
      return Object.values(val).filter((x) => x !== null && x !== undefined);
    }
    return [];
  }

  // Chuẩn hóa dữ liệu đọc từ Firebase (vì RTDB bỏ qua mảng rỗng và có thể đổi mảng thành object)
  function normalizePayload(raw) {
    if (!raw || typeof raw !== 'object') return null;

    const templates = toArray(raw.templates).map((t) => ({
      ...t,
      fields: toArray(t?.fields)
    }));

    const icdTemplates = toArray(raw.icdTemplates);

    const rxTemplates = toArray(raw.rxTemplates).map((r) => ({
      ...r,
      drugs: toArray(r?.drugs)
    }));

    const combos = toArray(raw.combos);

    return {
      templates,
      icdTemplates,
      icdMap: raw.icdMap && typeof raw.icdMap === 'object' ? raw.icdMap : {},
      rxTemplates,
      rxMap: raw.rxMap && typeof raw.rxMap === 'object' ? raw.rxMap : {},
      combos,
      comboConfig: {
        rxTabBtn: '',
        tabDelayMs: 600,
        ...(raw.comboConfig && typeof raw.comboConfig === 'object' ? raw.comboConfig : {})
      },
      uiPrefs: {
        comboView: 'list',
        floatingBar: false,
        fillMode: 'skip',
        overwriteIcdPhu: false,
        ...(raw.uiPrefs && typeof raw.uiPrefs === 'object' ? raw.uiPrefs : {})
      },
      catalog: {
        drugs: toArray(raw.catalog?.drugs),
        icds: toArray(raw.catalog?.icds)
      },
      _meta: raw._meta && typeof raw._meta === 'object' ? raw._meta : {}
    };
  }

  async function getSyncConfig() {
    const data = await chrome.storage.local.get(SYNC_CFG_KEY);
    const saved = data[SYNC_CFG_KEY] || {};
    return {
      enabled: saved.enabled !== undefined ? Boolean(saved.enabled) : true,
      dbUrl: normalizeDbUrl(saved.dbUrl || DEFAULT_DB_URL),
      workspace: sanitizeWorkspace(saved.workspace || DEFAULT_WORKSPACE)
    };
  }

  async function saveSyncConfig(partial) {
    const current = await getSyncConfig();
    const next = {
      enabled: partial.enabled !== undefined ? Boolean(partial.enabled) : current.enabled,
      dbUrl: normalizeDbUrl(partial.dbUrl || current.dbUrl),
      workspace: sanitizeWorkspace(partial.workspace || current.workspace)
    };
    await chrome.storage.local.set({ [SYNC_CFG_KEY]: next });
    return next;
  }

  async function pull(cfg) {
    const url = buildEndpoint(cfg);
    const res = await fetch(url, { method: 'GET', cache: 'no-store' });
    if (!res.ok) throw new Error(`Firebase GET lỗi (${res.status})`);
    const json = await res.json();
    return normalizePayload(json);
  }

  async function push(payload, cfg) {
    const url = buildEndpoint(cfg);
    const body = {
      ...payload,
      _meta: {
        updatedAt: Date.now(),
        clientId: CLIENT_ID
      }
    };
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(`Firebase PUT lỗi (${res.status})`);
    return body._meta;
  }

  function unsubscribe() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  }

  // Lắng nghe thay đổi thời gian thực qua SSE của Firebase Realtime Database
  function subscribe(cfg, onRemoteData, onStateChange) {
    unsubscribe();
    if (!cfg?.enabled || typeof EventSource === 'undefined') {
      onStateChange?.('off');
      return;
    }

    const url = buildEndpoint(cfg);
    onStateChange?.('connecting');

    try {
      const es = new EventSource(url);
      eventSource = es;

      es.addEventListener('open', () => {
        onStateChange?.('connected');
      });

      const handleStreamEvent = async (e) => {
        try {
          const parsed = JSON.parse(e.data);
          if (!parsed) return;

          // Nếu có thay đổi toàn bộ node gốc "/"
          if (parsed.path === '/') {
            if (!parsed.data) return;
            if (parsed.data?._meta?.clientId === CLIENT_ID) return;
            const normalized = normalizePayload(parsed.data);
            if (normalized) onRemoteData?.(normalized);
          } else {
            // Nếu có sửa lẻ 1 nhánh con trên Firebase Console -> kéo lại bản sạch đầy đủ
            const full = await pull(cfg);
            if (full && full._meta?.clientId !== CLIENT_ID) {
              onRemoteData?.(full);
            }
          }
        } catch {}
      };

      es.addEventListener('put', handleStreamEvent);
      es.addEventListener('patch', handleStreamEvent);

      es.addEventListener('cancel', () => {
        onStateChange?.('error');
        unsubscribe();
      });

      es.onerror = () => {
        if (eventSource !== es) return;
        onStateChange?.('error');
        unsubscribe();
        reconnectTimer = setTimeout(() => {
          subscribe(cfg, onRemoteData, onStateChange);
        }, 5000);
      };
    } catch {
      onStateChange?.('error');
    }
  }

  self.HisFirebaseSync = {
    CLIENT_ID,
    DEFAULT_DB_URL,
    DEFAULT_WORKSPACE,
    getSyncConfig,
    saveSyncConfig,
    pull,
    push,
    subscribe,
    unsubscribe,
    normalizePayload
  };
})();