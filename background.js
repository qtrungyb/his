importScripts('texts.js', 'firebase-sync.js');
const T = (s) => (self.HisTexts ? self.HisTexts.resolve(s) : s);

const STORAGE_KEYS = {
  combos: 'his_autofill_combos_v1',
  comboConfig: 'his_autofill_combo_cfg_v1',
  templates: 'his_autofill_templates_v1',
  icdTemplates: 'his_autofill_icd_templates_v1',
  icdMap: 'his_autofill_icd_map_v1',
  svcTemplates: 'his_autofill_svc_templates_v1',
  svcMap: 'his_autofill_svc_map_v1',
  rxTemplates: 'his_autofill_rx_templates_v1',
  rxMap: 'his_autofill_rx_map_v1',
  uiPrefs: 'his_autofill_ui_prefs_v1',
  catalog: 'his_autofill_catalog_v1',
  recSession: 'his_autofill_rec_session_v1',
  auth: 'his_autofill_auth_v1'
};

const activeRuns = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error('SidePanel error:', err));

// Kéo bản mới nhất từ Firebase khi khởi động trình duyệt (KHÔNG ghi đè xóa kết nối HIS cục bộ)
async function syncFromCloudInBackground() {
  try {
    const cfg = await self.HisFirebaseSync.getSyncConfig();
    if (!cfg.enabled) return;

    const session = await self.HisFirebaseSync.getAuthSession();
    if (!session?.uid) return;

    const localData = await chrome.storage.local.get([
      STORAGE_KEYS.icdMap,
      STORAGE_KEYS.svcMap, // + Dịch vụ
      STORAGE_KEYS.rxMap,
      STORAGE_KEYS.comboConfig
    ]);
    const nextIcdMap = { ...(localData[STORAGE_KEYS.icdMap] || {}) };
    const nextSvcMap = { ...(localData[STORAGE_KEYS.svcMap] || {}) }; // + Dịch vụ
    const nextRxMap = { ...(localData[STORAGE_KEYS.rxMap] || {}) };
    const nextComboCfg = { rxTabBtn: '', tabDelayMs: 600, ...(localData[STORAGE_KEYS.comboConfig] || {}) };

    // 1. Kiểm tra hồ sơ phân quyền mới nhất bằng UID
    const freshUser = await self.HisFirebaseSync.fetchUser(session.uid, cfg).catch(() => null);
    if (freshUser && freshUser.active === false) {
      await self.HisFirebaseSync.clearAuthSession();
      await chrome.storage.local.remove([
        STORAGE_KEYS.combos,
        STORAGE_KEYS.templates,
        STORAGE_KEYS.icdTemplates,
        STORAGE_KEYS.svcTemplates, // + Dịch vụ
        STORAGE_KEYS.rxTemplates,
        STORAGE_KEYS.catalog
      ]);
      return;
    }

    // 2. Kéo bản nối HIS chung toàn viện (có đính kèm idToken)
    try {
      const gData = await self.HisFirebaseSync.pullGlobalMap(cfg);
      if (gData && typeof gData === 'object') {
        Object.entries(gData.icdMap || {}).forEach(([k, v]) => {
          if (String(v || '').trim() && !String(nextIcdMap[k] || '').trim()) nextIcdMap[k] = v;
        });
        // + Dịch vụ
        Object.entries(gData.svcMap || {}).forEach(([k, v]) => {
          if (String(v || '').trim() && !String(nextSvcMap[k] || '').trim()) nextSvcMap[k] = v;
        });
        Object.entries(gData.rxMap || {}).forEach(([k, v]) => {
          if (String(v || '').trim() && !String(nextRxMap[k] || '').trim()) nextRxMap[k] = v;
        });
      }
    } catch {}

    const toSave = {
      [STORAGE_KEYS.icdMap]: nextIcdMap,
      [STORAGE_KEYS.svcMap]: nextSvcMap, // + Dịch vụ
      [STORAGE_KEYS.rxMap]: nextRxMap,
      [STORAGE_KEYS.comboConfig]: nextComboCfg
    };

    // 3. Đồng bộ kho dữ liệu riêng của đúng tài khoản đang đăng nhập
    const activeProfile = freshUser || session;
    await self.HisFirebaseSync.saveAuthSession(activeProfile);
    const userCfg = await self.HisFirebaseSync.saveSyncConfig({
      ...cfg,
      workspace: activeProfile.workspace
    });

    const remote = await self.HisFirebaseSync.pull(userCfg);
    if (remote) {
      toSave[STORAGE_KEYS.combos] = remote.combos;
      toSave[STORAGE_KEYS.templates] = remote.templates;
      toSave[STORAGE_KEYS.icdTemplates] = remote.icdTemplates;
      toSave[STORAGE_KEYS.svcTemplates] = remote.svcTemplates || []; // + Dịch vụ
      toSave[STORAGE_KEYS.rxTemplates] = remote.rxTemplates;
      toSave[STORAGE_KEYS.uiPrefs] = remote.uiPrefs;
      toSave[STORAGE_KEYS.catalog] = remote.catalog || { drugs: [], icds: [], services: [] }; // + Dịch vụ
    }

    await chrome.storage.local.set(toSave);
  } catch (err) {
    console.warn('Background Firebase sync skipped:', err?.message || err);
  }
}

chrome.runtime.onStartup.addListener(syncFromCloudInBackground);
chrome.runtime.onInstalled.addListener(syncFromCloudInBackground);

function broadcastComboState(payload) {
  const next = payload?.msg ? { ...payload, msg: T(payload.msg) } : payload;
  chrome.runtime.sendMessage({ type: 'HIS_COMBO_STATUS', ...next }).catch(() => {});
}

async function ensureContentScript(tabId) {
  let target = { tabId, allFrames: true };
  let checkRes = [];
  try {
    checkRes = await chrome.scripting.executeScript({
      target,
      func: () => window.__HIS_AUTOFILL__?.version === 36
    });
  } catch {
    target = { tabId, allFrames: false };
    checkRes = await chrome.scripting.executeScript({
      target,
      func: () => window.__HIS_AUTOFILL__?.version === 36
    });
  }

  if (!checkRes.length || checkRes.some((r) => !r.result)) {
    await chrome.scripting.executeScript({
      target,
      files: ['texts.js', 'content.js']
    });
  }
  return target;
}

async function execAllFrames(tabId, action, payload = {}) {
  const target = await ensureContentScript(tabId);
  const results = await chrome.scripting.executeScript({
    target,
    func: (act, data) => window.__HIS_AUTOFILL__?.[act]?.(data),
    args: [action, payload]
  });
  return results.map((r) => r.result).filter(Boolean);
}

async function showPageToast(tabId, msg, color = '#0f172a') {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, frameIds: [0] },
      func: (m, c) => window.__HIS_AUTOFILL__?.showToast?.(m, c),
      args: [T(msg), color]
    });
  } catch {}
}

async function notifyFloatingRunState(tabId, running, text = '') {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, frameIds: [0] },
      func: (r, t) => window.__HIS_AUTOFILL__?.setFloatingRunning?.(r, t),
      args: [running, T(text)]
    });
  } catch {}
}

async function clickSelectorAllFrames(tabId, selector) {
  if (!selector) return false;
  const res = await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    func: (sel) => {
      try {
        const el = document.querySelector(sel);
        if (!el) return false;
        el.click();
        return true;
      } catch {
        return false;
      }
    },
    args: [selector]
  });
  return res.some((r) => r.result);
}
async function isSelectorVisibleAllFrames(tabId, selector) {
  if (!selector) return false;
  const res = await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    func: (sel) => {
      try {
        const el = document.querySelector(sel);
        if (!el) return false;
        let visual = el;
        if (
          el.tagName === 'SELECT' ||
          el.type === 'hidden' ||
          el.classList.contains('select2-offscreen') ||
          el.classList.contains('select2-hidden-accessible')
        ) {
          visual =
            (el.id && document.getElementById(`s2id_${el.id}`)) ||
            (el.previousElementSibling?.classList?.contains('select2-container') ? el.previousElementSibling : null) ||
            (el.nextElementSibling?.classList?.contains('select2-container') ? el.nextElementSibling : null) ||
            el.parentElement?.querySelector('.select2-container') ||
            el;
        }
        const style = window.getComputedStyle(visual);
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
        const rect = visual.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      } catch {
        return false;
      }
    },
    args: [selector]
  });
  return res.some((r) => r.result);
}
async function waitForSelectorVisibleAllFrames(tabId, selector, maxMs = 2400, intervalMs = 100) {
  if (!selector) {
    await sleep(Math.min(maxMs, 400));
    return false;
  }
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (await isSelectorVisibleAllFrames(tabId, selector)) {
      await sleep(80);
      return true;
    }
    await sleep(intervalMs);
  }
  return false;
}
// =========================================================================
// LẤY DIỄN BIẾN BỆNH TỪ Y LỆNH (XUYÊN TAB + NHỚ TẠM RAM, KHÓA ĐÚNG BỆNH NHÂN)
// =========================================================================

const ORDER_SESSION_KEY = 'his_af_order_session_cache_v1';
let memoryOrderCache = [];

function normPatientName(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSamePatient(a, b) {
  const ca = String(a?.code || '').trim();
  const cb = String(b?.code || '').trim();
  if (ca && cb) return ca === cb;
  const na = normPatientName(a?.name);
  const nb = normPatientName(b?.name);
  if (na && nb) return na === nb;
  return false;
}

function formatPatientTag(p) {
  const parts = [p?.name, p?.code ? `(${p.code})` : ''].filter(Boolean);
  return parts.join(' ') || 'không rõ bệnh nhân';
}

async function getOrderCacheList() {
  try {
    if (chrome.storage?.session) {
      const data = await chrome.storage.session.get(ORDER_SESSION_KEY);
      if (Array.isArray(data[ORDER_SESSION_KEY])) return data[ORDER_SESSION_KEY];
    }
  } catch {}
  return memoryOrderCache;
}

async function saveOrderCacheEntry(entry) {
  if (!entry?.text || (!entry.patient?.code && !entry.patient?.name)) return;
  const list = await getOrderCacheList();
  const filtered = list.filter((item) => !isSamePatient(item.patient, entry.patient));
  const next = [entry, ...filtered].slice(0, 20);
  memoryOrderCache = next;
  try {
    if (chrome.storage?.session) {
      await chrome.storage.session.set({ [ORDER_SESSION_KEY]: next });
    }
  } catch {}
}
const HIS_ORIGINS_KEY = 'his_af_known_origins_v1';
let knownHisOrigins = new Set();

const originsReady = chrome.storage.local
  .get(HIS_ORIGINS_KEY)
  .then((d) => {
    if (Array.isArray(d[HIS_ORIGINS_KEY])) {
      knownHisOrigins = new Set(d[HIS_ORIGINS_KEY]);
    }
  })
  .catch(() => {});

async function rememberHisOrigin(url) {
  await originsReady;
  try {
    const origin = new URL(url || '').origin;
    if (!origin || !/^https?:\/\//.test(origin) || knownHisOrigins.has(origin)) return;
    knownHisOrigins.add(origin);
    await chrome.storage.local.set({ [HIS_ORIGINS_KEY]: Array.from(knownHisOrigins).slice(-10) });
  } catch {}
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab?.url) return;
  await originsReady;
  try {
    const origin = new URL(tab.url).origin;
    if (knownHisOrigins.has(origin)) {
      ensureContentScript(tabId).catch(() => {});
    }
  } catch {}
});
let lastProfileRefreshAt = 0;
async function refreshUserProfileLazy() {
  if (Date.now() - lastProfileRefreshAt < 45000) return;
  lastProfileRefreshAt = Date.now();
  try {
    const cfg = await self.HisFirebaseSync.getSyncConfig();
    const session = await self.HisFirebaseSync.getAuthSession();
    if (!cfg?.enabled || !session?.uid) return;
    const fresh = await self.HisFirebaseSync.fetchUser(session.uid, cfg).catch(() => null);
    if (fresh && fresh.active !== false) {
      await self.HisFirebaseSync.saveAuthSession(fresh);
    }
  } catch {}
}

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  await originsReady;
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab?.url) return;
  try {
    const origin = new URL(tab.url).origin;
    if (knownHisOrigins.has(origin)) {
      refreshUserProfileLazy();
      await ensureContentScript(tabId).catch(() => {});
      chrome.tabs.sendMessage(tabId, { type: 'HIS_PREV_RX_UPDATED' }).catch(() => {});
    }
  } catch {}
});
async function getTabPatientIdentity(tabId) {
  try {
    const res = await execAllFrames(tabId, 'extractPatientIdentity');
    const merged = { code: '', name: '' };
    res.forEach((p) => {
      if (!merged.code && p?.code) merged.code = p.code;
      if (!merged.name && p?.name) merged.name = p.name;
    });
    return merged;
  } catch {
    return { code: '', name: '' };
  }
}
// =========================================================================
// KÊ LẠI ĐƠN CŨ 1 CHẠM CHO BỆNH NHÂN MẠN TÍNH (RAM SESSION — KHÓA ĐÚNG BN)
// =========================================================================

const PREV_RX_SESSION_KEY = 'his_af_prev_rx_session_v1';
let memoryPrevRxCache = [];

function isSameChronicPatient(a, b) {
  const ba = String(a?.bhyt || '').trim().toUpperCase();
  const bb = String(b?.bhyt || '').trim().toUpperCase();
  if (ba && bb) return ba === bb;

  const na = normPatientName(a?.name);
  const nb = normPatientName(b?.name);
  if (na && nb) {
    if (na !== nb) return false;
    const da = String(a?.dob || '').trim();
    const db = String(b?.dob || '').trim();
    if (da && db) return da === db;
    return true;
  }

  const ca = String(a?.code || '').trim();
  const cb = String(b?.code || '').trim();
  if (ca && cb) return ca === cb;
  return false;
}

async function getPrevRxCacheList() {
  try {
    if (chrome.storage?.session) {
      const data = await chrome.storage.session.get(PREV_RX_SESSION_KEY);
      if (Array.isArray(data[PREV_RX_SESSION_KEY])) return data[PREV_RX_SESSION_KEY];
    }
  } catch {}
  return memoryPrevRxCache;
}

async function savePrevRxCacheEntry(entry) {
  if (!Array.isArray(entry?.drugs) || !entry.drugs.length) return [];
  const list = await getPrevRxCacheList();
  const hasId = Boolean(entry.patient?.bhyt || entry.patient?.name || entry.patient?.code);
  const filtered = hasId ? list.filter((item) => !isSameChronicPatient(item.patient, entry.patient)) : list;
  const next = [{ id: `prx_${Date.now()}`, ...entry }, ...filtered].slice(0, 20);
  memoryPrevRxCache = next;
  try {
    if (chrome.storage?.session) {
      await chrome.storage.session.set({ [PREV_RX_SESSION_KEY]: next });
    }
  } catch {}
  chrome.runtime.sendMessage({ type: 'HIS_PREV_RX_UPDATED' }).catch(() => {});
  const allTabs = await chrome.tabs.query({}).catch(() => []);
  allTabs.forEach((t) => {
    if (t.id) chrome.tabs.sendMessage(t.id, { type: 'HIS_PREV_RX_UPDATED' }).catch(() => {});
  });
  return next;
}

async function clearPrevRxEntry(entryId = null) {
  const list = await getPrevRxCacheList();
  const next = entryId ? list.filter((x) => x.id !== entryId) : [];
  memoryPrevRxCache = next;
  try {
    if (chrome.storage?.session) {
      await chrome.storage.session.set({ [PREV_RX_SESSION_KEY]: next });
    }
  } catch {}
  chrome.runtime.sendMessage({ type: 'HIS_PREV_RX_UPDATED' }).catch(() => {});
  const allTabs = await chrome.tabs.query({}).catch(() => []);
  allTabs.forEach((t) => {
    if (t.id) chrome.tabs.sendMessage(t.id, { type: 'HIS_PREV_RX_UPDATED' }).catch(() => {});
  });
}

async function getTabFullPatientIdentity(tabId) {
  try {
    const res = await execAllFrames(tabId, 'extractPatientIdentity');
    const merged = { code: '', name: '', bhyt: '', dob: '' };
    res.forEach((p) => {
      if (!merged.code && p?.code) merged.code = p.code;
      if (!merged.name && p?.name) merged.name = p.name;
      if (!merged.bhyt && p?.bhyt) merged.bhyt = p.bhyt;
      if (!merged.dob && p?.dob) merged.dob = p.dob;
    });
    return merged;
  } catch {
    return { code: '', name: '', bhyt: '', dob: '' };
  }
}

async function runPrevRxOnTab(tabId, { entryId = null, customDrugs = null, customLoiDan = null } = {}) {
  if (!tabId) return { ok: false, msg: 'Không xác định được tab HIS.' };
  if (activeRuns.has(tabId)) return { ok: false, msg: 'Đang có thao tác khác chạy trên tab này.' };

  const data = await chrome.storage.local.get([STORAGE_KEYS.auth, STORAGE_KEYS.rxMap, STORAGE_KEYS.comboConfig, STORAGE_KEYS.uiPrefs]);
  if (!data[STORAGE_KEYS.auth]?.uid) {
    const msg = 'Vui lòng đăng nhập HIS Auto-Fill để sử dụng.';
    await showPageToast(tabId, msg, '#d97706');
    return { ok: false, msg };
  }

  const list = await getPrevRxCacheList();
  const targetPatient = await getTabFullPatientIdentity(tabId);
  const hasTargetId = Boolean(targetPatient.bhyt || targetPatient.name || targetPatient.code);

  let entry = null;
  if (entryId) {
    entry = list.find((x) => x.id === entryId) || null;
  } else if (hasTargetId) {
    entry = list.find((x) => isSameChronicPatient(x.patient, targetPatient)) || null;
  } else {
    entry = list[0] || null;
  }

  if (!entry) {
    const msg = hasTargetId
      ? `Chưa chép đơn cũ của ${formatPatientTag(targetPatient)}. Hãy mở lịch sử đơn thuốc và bấm "Chép đơn cũ".`
      : 'Chưa có đơn cũ nào trong bộ nhớ tạm.';
    await showPageToast(tabId, msg, '#d97706');
    return { ok: false, msg };
  }

  const hasEntryId = Boolean(entry.patient?.bhyt || entry.patient?.name || entry.patient?.code);
  if (hasTargetId && hasEntryId && !isSameChronicPatient(entry.patient, targetPatient)) {
    const msg = `Chặn kê nhầm! Đơn cũ là của ${formatPatientTag(entry.patient)} ≠ ${formatPatientTag(targetPatient)}.`;
    await showPageToast(tabId, msg, '#dc2626');
    broadcastComboState({ running: false, msg, state: 'err' });
    return { ok: false, msg };
  }

  const drugs = Array.isArray(customDrugs) && customDrugs.length ? customDrugs : entry.drugs;
  const loiDan = customLoiDan !== null ? customLoiDan : entry.loiDan || '';
  let rxMap = data[STORAGE_KEYS.rxMap] || {};
  const comboConfig = { rxTabBtn: '', tabDelayMs: 600, ...(data[STORAGE_KEYS.comboConfig] || {}) };
  const speedMode = data[STORAGE_KEYS.uiPrefs]?.speedMode || 'normal';

  const runState = { aborted: false };
  activeRuns.set(tabId, runState);

  try {
    const prog = `Đang kê lại đơn cũ (${drugs.length} thuốc)...`;
    broadcastComboState({ running: true, msg: prog, state: 'idle' });
    await notifyFloatingRunState(tabId, true, prog);

    if (comboConfig.rxTabBtn) {
      const rxVisible = rxMap.thuoc ? await isSelectorVisibleAllFrames(tabId, rxMap.thuoc) : false;
      if (!rxVisible) {
        await clickSelectorAllFrames(tabId, comboConfig.rxTabBtn);
        const tabTimeout = Math.max(1500, Number(comboConfig.tabDelayMs) || 600) * (speedMode === 'slow' ? 1.6 : 1);
        await waitForSelectorVisibleAllFrames(tabId, rxMap.thuoc, tabTimeout);
      }
    }

    if (runState.aborted) {
      const msg = 'Đã dừng kê lại đơn cũ.';
      await showPageToast(tabId, msg, '#d97706');
      broadcastComboState({ running: false, msg, state: 'warn' });
      return { ok: false, msg };
    }

    const res = await execAllFrames(tabId, 'fillPrescription', {
      map: rxMap,
      drugs,
      loiDan,
      skipExisting: true,
	  speed: speedMode
    });
    const activeFrame = res.find((r) => r.matchedFrame);

    if (activeFrame?.healedRxMap) {
      rxMap = { ...rxMap, ...activeFrame.healedRxMap };
      await chrome.storage.local.set({ [STORAGE_KEYS.rxMap]: rxMap });
    }

    if (!activeFrame) {
      const msg = 'Không thấy khung Kê đơn trên màn hình HIS này.';
      await showPageToast(tabId, msg, '#dc2626');
      broadcastComboState({ running: false, msg, state: 'err' });
      return { ok: false, msg };
    }

    const { success, skipped = 0, total, failed = [], aborted } = activeFrame;
    const skipTxt = skipped > 0 ? ` (bỏ trùng ${skipped})` : '';
    let finalMsg = '';
    let finalState = 'ok';

    if (aborted) {
      finalMsg = `Đã dừng kê lại đơn cũ (${success}/${total} thuốc${skipTxt}).`;
      finalState = 'warn';
    } else if (failed.length > 0) {
      finalMsg = `Kê lại ${success}/${total} thuốc${skipTxt} — Thiếu: ${failed[0]}`;
      finalState = 'warn';
    } else if (success === 0 && skipped > 0) {
      finalMsg = `Tất cả ${skipped}/${total} thuốc trong đơn cũ đã có sẵn trên toa.`;
    } else {
      finalMsg = `Đã kê lại ${success}/${total} thuốc từ đơn cũ${skipTxt}.`;
    }

    await showPageToast(tabId, finalMsg, finalState === 'ok' ? '#059669' : '#d97706');
    broadcastComboState({ running: false, msg: finalMsg, state: finalState });
    return { ok: finalState === 'ok', msg: finalMsg };
  } catch (err) {
    const errMsg = err?.message || 'Lỗi khi kê lại đơn cũ.';
    await showPageToast(tabId, errMsg, '#dc2626');
    broadcastComboState({ running: false, msg: errMsg, state: 'err' });
    return { ok: false, msg: errMsg };
  } finally {
    activeRuns.delete(tabId);
    await notifyFloatingRunState(tabId, false, '');
  }
}
function normalizeOrderBlocks(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  return {
    intro: b.intro !== false,
    current: b.current !== false,
    vitals: b.vitals !== false,
    exam: b.exam !== false,
    cls: b.cls !== false
  };
}

function hasAnyOrderBlock(blocks) {
  const b = normalizeOrderBlocks(blocks);
  return Boolean(b.intro || b.current || b.vitals || b.exam || b.cls);
}

async function resolveEffectiveOrderPolicy() {
  const data = await chrome.storage.local.get([STORAGE_KEYS.auth, STORAGE_KEYS.uiPrefs]);
  const auth = data[STORAGE_KEYS.auth] || null;
  const isAdmin = auth?.role === 'admin';
  const blocks = isAdmin
    ? normalizeOrderBlocks(data[STORAGE_KEYS.uiPrefs]?.orderBlocks)
    : normalizeOrderBlocks(auth?.orderBlocks);
  const allowPicker = isAdmin || Boolean(auth?.allowOrderPicker);
  return { isAdmin, blocks, allowPicker };
}

async function findMatchedOrderForTab(tabId) {
  const curTab = await chrome.tabs.get(tabId).catch(() => null);
  if (!curTab?.id) {
    return { ok: false, state: 'err', shortMsg: 'Lỗi tab HIS', msg: 'Không xác định được tab HIS.' };
  }
  rememberHisOrigin(curTab.url);
  const targetPatient = await getTabPatientIdentity(tabId);
  let curOrigin = '';
  try {
    curOrigin = new URL(curTab.url || '').origin;
  } catch {}

  // 1. Quét tất cả tab HIS (cả cửa sổ khác lẫn tab con ẩn ngay trong chính tab hiện tại)
  const allTabs = await chrome.tabs.query({});
  const orderedTabs = [
    ...allTabs.filter((t) => t.id === tabId),
    ...allTabs.filter((t) => t.id && t.id !== tabId && t.windowId === curTab.windowId),
    ...allTabs.filter((t) => t.id && t.id !== tabId && t.windowId !== curTab.windowId)
  ];

  const liveOrders = [];
  let sawEmptyOrderField = false;

  for (const t of orderedTabs) {
    if (!t.id) continue;
    if (t.url && /^(chrome|edge|about):/.test(t.url)) continue;
    if (curOrigin && t.url) {
      try {
        if (new URL(t.url).origin !== curOrigin) continue;
      } catch {}
    }
    try {
      const frames = await execAllFrames(t.id, 'readOrderProgress', { includeHidden: true });
      const mergedP = { code: '', name: '' };
      let foundText = '';
      let hasField = false;
      frames.forEach((f) => {
        if (!mergedP.code && f?.patient?.code) mergedP.code = f.patient.code;
        if (!mergedP.name && f?.patient?.name) mergedP.name = f.patient.name;
        if (f?.hasField) hasField = true;
        if (!foundText && f?.found && f.text) foundText = f.text;
      });
      if (foundText) {
        const entry = { patient: mergedP, text: foundText, updatedAt: Date.now(), fromSelf: t.id === tabId };
        liveOrders.push(entry);
        await saveOrderCacheEntry(entry);
      } else if (hasField) {
        sawEmptyOrderField = true;
      }
    } catch {}
  }

  // 2. Đối chiếu đúng bệnh nhân (ưu tiên tab đang mở -> bản nhớ tạm RAM cùng phiên)
  let matchedOrder = null;
  let mismatchOrder = null;

  if (targetPatient.code || targetPatient.name) {
    matchedOrder = liveOrders.find((o) => isSamePatient(o.patient, targetPatient)) || null;
    if (!matchedOrder) {
      const cached = await getOrderCacheList();
      matchedOrder = cached.find((o) => isSamePatient(o.patient, targetPatient)) || null;
    }
    if (!matchedOrder && liveOrders.length > 0) {
      const withId = liveOrders.find((o) => o.patient?.code || o.patient?.name);
      if (withId) mismatchOrder = withId;
      else if (liveOrders.length === 1) matchedOrder = liveOrders[0];
    }
  } else if (liveOrders.length === 1) {
    matchedOrder = liveOrders[0];
  }

  if (mismatchOrder) {
    const msg = `Chặn dán nhầm! Y lệnh đang mở là ${formatPatientTag(mismatchOrder.patient)} ≠ ${formatPatientTag(targetPatient)}.`;
    return { ok: false, state: 'err', shortMsg: 'Y lệnh khác BN', msg, mismatch: true };
  }

  if (!matchedOrder) {
    const shortMsg = sawEmptyOrderField ? 'Diễn biến Y lệnh trống' : 'Chưa mở Y lệnh';
    const msg = sawEmptyOrderField
      ? 'Ô "Diễn biến bệnh" trong Y lệnh đang trống.'
      : `Chưa thấy Y lệnh của ${formatPatientTag(targetPatient)}. Hãy mở Y lệnh bệnh nhân này trước.`;
    return { ok: false, state: 'warn', shortMsg, msg };
  }

  return { ok: true, matchedOrder, patientTag: formatPatientTag(matchedOrder.patient) };
}

async function previewOrderForTab(tabId) {
  const policy = await resolveEffectiveOrderPolicy();
  if (!policy.allowPicker) {
    return {
      ok: false,
      state: 'warn',
      shortMsg: 'Chỉ Admin có quyền',
      msg: 'Tính năng chọn dòng từ Y lệnh chỉ dành cho Quản trị viên hoặc tài khoản được cấp quyền.'
    };
  }
  const found = await findMatchedOrderForTab(tabId);
  if (!found.ok) return found;

  const blocks = policy.blocks;
  const splitRes = await execAllFrames(tabId, 'splitOrderProgress', {
    rawText: found.matchedOrder.text,
    blocks
  });
  const parsed = splitRes.find((r) => r && (r.clinicalRaw || r.paraclinical)) || {
    clinical: '',
    clinicalRaw: '',
    paraclinical: '',
    blocks: { intro: '', current: '', vitals: '', exam: '' },
    lines: [],
    lineBlocks: []
  };

  if (!parsed.clinicalRaw && !parsed.paraclinical) {
    return { ok: false, state: 'warn', shortMsg: 'Diễn biến trống', msg: 'Diễn biến bệnh trong Y lệnh đang trống.' };
  }

  return {
    ok: true,
    patientTag: found.patientTag,
    defaultBlocks: blocks,
    clinicalRaw: parsed.clinicalRaw || '',
    paraclinical: parsed.paraclinical || '',
    blocks: parsed.blocks || { intro: '', current: '', vitals: '', exam: '' },
    lines: Array.isArray(parsed.lines) ? parsed.lines : [],
    lineBlocks: Array.isArray(parsed.lineBlocks) ? parsed.lineBlocks : []
  };
}

async function pullOrderToTab(tabId, { silentToast = false, appendSnapshot = false, orderBlocks = null } = {}) {
  const policy = await resolveEffectiveOrderPolicy();
  const blocks = policy.isAdmin && orderBlocks ? normalizeOrderBlocks(orderBlocks) : policy.blocks;
  if (!policy.isAdmin && !hasAnyOrderBlock(blocks)) {
    const msg = 'Tài khoản chưa được Quản trị viên cấp quyền sử dụng Lấy từ Y lệnh.';
    if (!silentToast) await showPageToast(tabId, msg, '#d97706');
    return { ok: false, state: 'warn', shortMsg: 'Chưa cấp quyền Y lệnh', msg };
  }

  const found = await findMatchedOrderForTab(tabId);
  if (!found.ok) {
    if (found.mismatch || !silentToast) {
      await showPageToast(tabId, found.msg, found.state === 'err' ? '#dc2626' : '#d97706');
    }
    return found;
  }

  // 3. Tách Lâm sàng (theo 4 khối đã tích) + CLS và đổ vào 2 ô đích
  const splitRes = await execAllFrames(tabId, 'splitOrderProgress', {
    rawText: found.matchedOrder.text,
    blocks
  });
  const parsed = splitRes.find((r) => r && (r.clinical || r.paraclinical || r.clinicalRaw)) || {
    clinical: '',
    paraclinical: ''
  };

  const clinicalOut = parsed.clinical || '';
  const clsOut = blocks.cls ? parsed.paraclinical || '' : '';

  if (!clinicalOut && !clsOut) {
    const msg = 'Không có nội dung phù hợp với các khối đã chọn trong Y lệnh.';
    if (!silentToast) await showPageToast(tabId, msg, '#d97706');
    return { ok: false, state: 'warn', shortMsg: 'Diễn biến trống', msg };
  }

  const fillRes = await execAllFrames(tabId, 'fillFromOrderProgress', {
    clinical: clinicalOut,
    paraclinical: clsOut,
    appendSnapshot
  });
  const hit = fillRes.find((r) => r?.matchedFrame);

  if (!hit) {
    const msg = 'Không thấy ô "Dấu hiệu lâm sàng" hoặc "Kết quả xét nghiệm" trên màn hình này.';
    if (!silentToast) await showPageToast(tabId, msg, '#d97706');
    return { ok: false, state: 'warn', shortMsg: 'Không thấy ô Lâm sàng/CLS', msg };
  }

  const parts = [];
  if (hit.filledClinical) parts.push('Lâm sàng');
  if (hit.filledParaclinical) parts.push('CLS');
  const msg = parts.length
    ? `Đã lấy ${parts.join(' & ')} từ Y lệnh (${found.patientTag}).`
    : 'Không có nội dung mới để điền từ Y lệnh.';

  if (!silentToast) {
    await showPageToast(tabId, msg, parts.length ? '#059669' : '#d97706');
    chrome.runtime
      .sendMessage({ type: 'HIS_ORDER_PULL_STATUS', msg, state: parts.length ? 'ok' : 'warn', showUndo: parts.length > 0 })
      .catch(() => {});
  }
  return { ok: parts.length > 0, state: parts.length ? 'ok' : 'warn', shortMsg: parts.join('+'), msg, parts };
}
async function runComboOnTab(tabId, { comboId = null, slotIndex = null, steps = null, overrides = null }) {
  if (!tabId) return { ok: false, msg: 'Không xác định được tab HIS.' };
  if (activeRuns.has(tabId)) return { ok: false, msg: 'Đang có kịch bản khác chạy trên tab này.' };

  const data = await chrome.storage.local.get(Object.values(STORAGE_KEYS));
  const auth = data[STORAGE_KEYS.auth];
  if (!auth?.uid) {
    const msg = 'Vui lòng đăng nhập HIS Auto-Fill để sử dụng.';
    await showPageToast(tabId, msg, '#d97706');
    broadcastComboState({ running: false, msg, state: 'warn' });
    return { ok: false, msg };
  }
  const combos = Array.isArray(data[STORAGE_KEYS.combos]) ? data[STORAGE_KEYS.combos] : [];
  const comboConfig = { rxTabBtn: '', tabDelayMs: 600, ...(data[STORAGE_KEYS.comboConfig] || {}) };
  const templates = Array.isArray(data[STORAGE_KEYS.templates]) ? data[STORAGE_KEYS.templates] : [];
  const icdTemplates = Array.isArray(data[STORAGE_KEYS.icdTemplates]) ? data[STORAGE_KEYS.icdTemplates] : [];
  let icdMap = data[STORAGE_KEYS.icdMap] || {};
  const svcTemplates = Array.isArray(data[STORAGE_KEYS.svcTemplates]) ? data[STORAGE_KEYS.svcTemplates] : [];
  let svcMap = data[STORAGE_KEYS.svcMap] || {};
  const rxTemplates = Array.isArray(data[STORAGE_KEYS.rxTemplates]) ? data[STORAGE_KEYS.rxTemplates] : [];
  let rxMap = data[STORAGE_KEYS.rxMap] || {};
  const uiPrefs = { fillMode: 'skip', overwriteIcdPhu: false, speedMode: 'normal', ...(data[STORAGE_KEYS.uiPrefs] || {}) };
  const speedMode = uiPrefs.speedMode || 'normal';
  const stepGapMs = speedMode === 'fast' ? 80 : speedMode === 'slow' ? 320 : 150;

  let combo = null;
  if (comboId) {
    combo = combos.find((c) => c.id === comboId);
  } else if (slotIndex !== null) {
    const sorted = [...combos].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
    combo = sorted[slotIndex];
  }

  if (!combo) {
    const msg = slotIndex !== null ? `Chưa có kịch bản ở vị trí Alt+${slotIndex + 1}.` : 'Không tìm thấy kịch bản.';
    await showPageToast(tabId, msg, '#64748b');
    broadcastComboState({ running: false, msg, state: 'warn' });
    return { ok: false, msg };
  }

  const allowForm = !steps || steps.form !== false;
  const allowOrder = !steps || steps.order !== false;
  const allowIcd = !steps || steps.icd !== false;
  const allowSvc = !steps || steps.svc !== false;
  const allowRx = !steps || steps.rx !== false;

  const baseForm = allowForm ? templates.find((t) => t.id === combo.formId) : null;
  const formObj = baseForm
    ? { ...baseForm, fields: Array.isArray(overrides?.fields) ? overrides.fields : baseForm.fields }
    : null;
  const activeForm = formObj && formObj.fields.length > 0 ? formObj : null;

  const icdObj = allowIcd ? icdTemplates.find((x) => x.id === combo.icdId) : null;

  const baseSvc = allowSvc ? svcTemplates.find((s) => s.id === combo.svcId) : null;
  const svcObj = baseSvc
    ? { ...baseSvc, services: Array.isArray(overrides?.services) ? overrides.services : baseSvc.services }
    : null;
  const activeSvc = svcObj && svcObj.services.length > 0 ? svcObj : null;

  const baseRx = allowRx ? rxTemplates.find((r) => r.id === combo.rxId) : null;
  const rxObj = baseRx
    ? { ...baseRx, drugs: Array.isArray(overrides?.drugs) ? overrides.drugs : baseRx.drugs }
    : null;
  const activeRx = rxObj && rxObj.drugs.length > 0 ? rxObj : null;

  const activeOrder = Boolean(allowOrder && combo.pullOrderProgress);
  const totalSteps = [activeForm, activeOrder, icdObj, activeSvc, activeRx].filter(Boolean).length;

  if (!totalSteps) {
    const msg = `Kịch bản "${combo.name}" chưa gắn bước nào.`;
    await showPageToast(tabId, msg, '#d97706');
    broadcastComboState({ running: false, msg, state: 'warn' });
    return { ok: false, msg };
  }

  const runState = { aborted: false };
  activeRuns.set(tabId, runState);

  const summary = [];
  let hasWarning = false;
  let stepNo = 0;

  const emitProgress = async (msg) => {
    broadcastComboState({ running: true, comboId: combo.id, msg, state: 'idle' });
    await notifyFloatingRunState(tabId, true, msg);
  };

  try {
    await showPageToast(tabId, `Đang chạy: ${combo.name}...`, '#2563eb');

    if (activeForm && !runState.aborted) {
      stepNo++;
      await emitProgress(`Bước ${stepNo}/${totalSteps}: Điền "${activeForm.name}"...`);
      const res = await execAllFrames(tabId, 'fill', { fields: activeForm.fields, mode: uiPrefs.fillMode });
      const filled = new Set();
      res.forEach((r) => (r.filledIndices || []).forEach((i) => filled.add(i)));
      summary.push(`Mẫu ${filled.size}/${activeForm.fields.length}`);
      if (filled.size === 0) hasWarning = true;
      await sleep(stepGapMs);
    }
	if (activeOrder && !runState.aborted) {
      stepNo++;
      await emitProgress(`Bước ${stepNo}/${totalSteps}: Đang lấy Lâm sàng & CLS từ Y lệnh...`);
      const orderRes = await pullOrderToTab(tabId, {
        silentToast: true,
        appendSnapshot: Boolean(activeForm)
      });
      if (orderRes.ok) {
        summary.push(`Y lệnh (${orderRes.parts.join('+')})`);
      } else {
        summary.push(orderRes.shortMsg || 'Chưa thấy Y lệnh');
        hasWarning = true;
      }
      await sleep(stepGapMs);
    }
    if (icdObj && !runState.aborted) {
      stepNo++;
      await emitProgress(`Bước ${stepNo}/${totalSteps}: Chọn mã bệnh ICD10...`);
      const res = await execAllFrames(tabId, 'fillDiagnosis', {
        map: icdMap,
        benhChinh: icdObj.benhChinh || '',
        benhPhu: icdObj.benhPhu || '',
        overwriteSecondary: Boolean(uiPrefs.overwriteIcdPhu),
        speed: speedMode
      });
      const hit = res.find((r) => r.matchedFrame);
      if (hit?.healedIcdMap) {
        icdMap = { ...icdMap, ...hit.healedIcdMap };
        await chrome.storage.local.set({ [STORAGE_KEYS.icdMap]: icdMap });
      }
      if (!hit) {
        summary.push('ICD lỗi');
        hasWarning = true;
      } else if (hit.failed?.length) {
        summary.push(`ICD thiếu ${hit.failed.length}`);
        hasWarning = true;
      } else {
        summary.push('ICD OK');
      }
      await sleep(stepGapMs);
    }

    if (activeSvc && !runState.aborted) {
      stepNo++;
      await emitProgress(`Bước ${stepNo}/${totalSteps}: Đang chỉ định ${activeSvc.services.length} dịch vụ...`);
      const res = await execAllFrames(tabId, 'fillServices', {
        map: svcMap,
        services: activeSvc.services,
        speed: speedMode
      });
      const svcFrame = res.find((r) => r.matchedFrame);
      if (svcFrame?.healedSvcMap) {
        svcMap = { ...svcMap, ...svcFrame.healedSvcMap };
        await chrome.storage.local.set({ [STORAGE_KEYS.svcMap]: svcMap });
      }
      if (!svcFrame) {
        summary.push('Không thấy khung Dịch vụ');
        hasWarning = true;
      } else {
        const skipTxt = svcFrame.skipped ? ` (bỏ trùng ${svcFrame.skipped})` : '';
        summary.push(`DV ${svcFrame.success}/${svcFrame.total}${skipTxt}`);
        if (svcFrame.failed?.length || svcFrame.aborted) hasWarning = true;
      }
      await sleep(stepGapMs);
    }

    if (activeRx && !runState.aborted) {
      stepNo++;
      if (comboConfig.rxTabBtn) {
        const rxVisible = rxMap.thuoc ? await isSelectorVisibleAllFrames(tabId, rxMap.thuoc) : false;
        if (!rxVisible) {
          await emitProgress(`Bước ${stepNo}/${totalSteps}: Tự chuyển sang tab Kê đơn...`);
          await clickSelectorAllFrames(tabId, comboConfig.rxTabBtn);
          const tabTimeout = Math.max(1500, Number(comboConfig.tabDelayMs) || 600) * (speedMode === 'slow' ? 1.6 : 1);
          await waitForSelectorVisibleAllFrames(tabId, rxMap.thuoc, tabTimeout);
        }
      }

      if (!runState.aborted) {
        await emitProgress(`Bước ${stepNo}/${totalSteps}: Đang kê ${activeRx.drugs.length} thuốc...`);
        const res = await execAllFrames(tabId, 'fillPrescription', {
          map: rxMap,
          drugs: activeRx.drugs,
          loiDan: activeRx.loiDan || '',
          speed: speedMode
        });
        const activeFrame = res.find((r) => r.matchedFrame);
        if (activeFrame?.healedRxMap) {
          rxMap = { ...rxMap, ...activeFrame.healedRxMap };
          await chrome.storage.local.set({ [STORAGE_KEYS.rxMap]: rxMap });
        }
        if (!activeFrame) {
          summary.push('Không thấy khung Kê đơn');
          hasWarning = true;
        } else {
          const skipTxt = activeFrame.skipped ? ` (bỏ trùng ${activeFrame.skipped})` : '';
          summary.push(`Thuốc ${activeFrame.success}/${activeFrame.total}${skipTxt}`);
          if (activeFrame.failed?.length || activeFrame.aborted) hasWarning = true;
        }
      }
    }

    const finalMsg = runState.aborted
      ? `Đã dừng (${summary.join(' · ')})`
      : `Xong "${combo.name}": ${summary.join(' · ')}`;
    const finalState = runState.aborted || hasWarning ? 'warn' : 'ok';

    await showPageToast(tabId, finalMsg, finalState === 'ok' ? '#059669' : '#d97706');
    broadcastComboState({ running: false, comboId: combo.id, msg: finalMsg, state: finalState });
    return { ok: true, msg: finalMsg };
  } catch (err) {
    const errMsg = err?.message || 'Lỗi khi chạy kịch bản.';
    await showPageToast(tabId, errMsg, '#dc2626');
    broadcastComboState({ running: false, msg: errMsg, state: 'err' });
    return { ok: false, msg: errMsg };
  } finally {
    activeRuns.delete(tabId);
    await notifyFloatingRunState(tabId, false, '');
  }
}

async function stopComboOnTab(tabId) {
  const runState = activeRuns.get(tabId);
  if (runState) runState.aborted = true;
  try {
    await execAllFrames(tabId, 'stopPrescription');
  } catch {}
  broadcastComboState({ running: true, msg: 'Đang dừng kịch bản...', state: 'warn' });
}
// --- LIVE RECORDER XUYÊN TAB ---
let recWriteChain = Promise.resolve();

function createEmptyRecSession(url = '') {
  return {
    active: true,
    startedAt: Date.now(),
    url,
    fields: [],
    icd: { benhChinh: '', benhPhu: '', labels: {} },
    drugs: [],
	services: [],
    loiDan: '',
    defaultKho: ''
  };
}

function updateRecSession(mutator) {
  recWriteChain = recWriteChain.then(async () => {
    const data = await chrome.storage.local.get(STORAGE_KEYS.recSession);
    const session = data[STORAGE_KEYS.recSession];
    if (!session?.active) return null;
    mutator(session);
    await chrome.storage.local.set({ [STORAGE_KEYS.recSession]: session });
    return session;
  });
  return recWriteChain;
}
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === 'HIS_RUN_COMBO') {
    (async () => {
      let tabId = msg.tabId || sender.tab?.id;
      let tabUrl = sender.tab?.url || '';
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
        tabUrl = tab?.url || tabUrl;
      } else if (!tabUrl) {
        const tab = await chrome.tabs.get(tabId).catch(() => null);
        tabUrl = tab?.url || '';
      }
      if (tabUrl) rememberHisOrigin(tabUrl);

      const res = await runComboOnTab(tabId, {
        comboId: msg.comboId || null,
        slotIndex: typeof msg.slotIndex === 'number' ? msg.slotIndex : null,
        steps: msg.steps || null,
        overrides: msg.overrides || null
      });
      sendResponse(res);
    })();
    return true;
  }

  if (msg?.type === 'HIS_STOP_COMBO') {
    (async () => {
      let tabId = msg.tabId || sender.tab?.id;
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
      }
      if (tabId) await stopComboOnTab(tabId);
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (msg?.type === 'HIS_OPEN_SIDEPANEL') {
    const tabId = sender.tab?.id;
    if (tabId && chrome.sidePanel?.open) {
      chrome.sidePanel.open({ tabId }).catch(() => {
        showPageToast(tabId, 'Bấm biểu tượng HIS Auto-Fill trên thanh trình duyệt để mở bảng điều khiển.', '#2563eb');
      });
    }
    sendResponse({ ok: true });
  }
  if (msg?.type === 'HIS_UNDO') {
    (async () => {
      let tabId = msg.tabId || sender.tab?.id;
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
      }
      if (!tabId) return sendResponse({ ok: false, restored: 0 });
      try {
        const results = await execAllFrames(tabId, 'undo');
        const restored = results.reduce((sum, r) => sum + (r?.restored || 0), 0);
        await showPageToast(
          tabId,
          restored > 0 ? `Đã hoàn tác ${restored} ô vừa điền.` : 'Chưa có thao tác nào để hoàn tác.',
          restored > 0 ? '#059669' : '#64748b'
        );
        sendResponse({ ok: true, restored });
      } catch (err) {
        sendResponse({ ok: false, msg: err?.message || 'Lỗi hoàn tác.' });
      }
    })();
    return true;
  }
if (msg?.type === 'HIS_CACHE_ORDER_PROGRESS') {
    (async () => {
      if (sender.tab?.url) rememberHisOrigin(sender.tab.url);
      await saveOrderCacheEntry({
        patient: msg.patient || {},
        text: msg.text || '',
        updatedAt: msg.updatedAt || Date.now()
      });
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (msg?.type === 'HIS_PULL_FROM_ORDER') {
    (async () => {
      let tabId = msg.tabId || sender.tab?.id;
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
      }
      const res = await pullOrderToTab(tabId, {
        silentToast: false,
        appendSnapshot: false,
        orderBlocks: msg.orderBlocks || null
      });
      sendResponse(res);
    })();
    return true;
  }

  if (msg?.type === 'HIS_PREVIEW_ORDER_PROGRESS') {
    (async () => {
      let tabId = msg.tabId || sender.tab?.id;
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
      }
      const res = await previewOrderForTab(tabId);
      sendResponse(res);
    })();
    return true;
  }
 
  if (msg?.type === 'HIS_CACHE_PREV_RX') {
    (async () => {
      if (sender.tab?.url) rememberHisOrigin(sender.tab.url);
      let patient = msg.patient || {};
      if (sender.tab?.id && (!patient.name || !patient.bhyt)) {
        const merged = await getTabFullPatientIdentity(sender.tab.id);
        patient = {
          code: patient.code || merged.code || '',
          name: patient.name || merged.name || '',
          bhyt: patient.bhyt || merged.bhyt || '',
          dob: patient.dob || merged.dob || ''
        };
      }
      await savePrevRxCacheEntry({
        patient,
        drugs: Array.isArray(msg.drugs) ? msg.drugs : [],
        loiDan: msg.loiDan || '',
        updatedAt: msg.updatedAt || Date.now()
      });
      sendResponse({ ok: true, patient });
    })();
    return true;
  }
  if (msg?.type === 'HIS_CAPTURE_PREV_RX') {
    (async () => {
      let tabId = msg.tabId || sender.tab?.id;
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
      }
      if (!tabId) return sendResponse({ ok: false, msg: 'Không xác định được tab HIS.' });
      try {
        const tab = await chrome.tabs.get(tabId).catch(() => null);
        if (tab?.url) rememberHisOrigin(tab.url);
        const data = await chrome.storage.local.get(STORAGE_KEYS.rxMap);
        const rxMap = data[STORAGE_KEYS.rxMap] || {};
        const frames = await execAllFrames(tabId, 'capturePrescription', { map: rxMap, silent: false });
        const hit = frames.find((r) => r?.matchedFrame && r.drugs?.length > 0);
        if (!hit) {
          const totalTbl = frames.reduce((s, r) => s + (r?.debugTables || 0), 0);
          const headSample = frames.flatMap((r) => r?.debugHeads || []).filter(Boolean)[0] || '';
          const dbg = totalTbl ? ` (${totalTbl} bảng: ${headSample.slice(0, 60)})` : ' (0 thẻ table)';
          const msgTxt = `Chưa thấy bảng thuốc nào có dữ liệu trên màn hình HIS này${dbg}.`;
          await showPageToast(tabId, msgTxt, '#d97706');
          return sendResponse({ ok: false, msg: msgTxt });
        }
        const patient = await getTabFullPatientIdentity(tabId);
        await savePrevRxCacheEntry({
          patient,
          drugs: hit.drugs,
          loiDan: hit.loiDan || '',
          updatedAt: Date.now()
        });
        const okMsg = `Đã chép đơn cũ (${hit.drugs.length} thuốc) của ${formatPatientTag(patient)}.`;
        await showPageToast(tabId, okMsg, '#059669');
        sendResponse({ ok: true, count: hit.drugs.length, patient, msg: okMsg });
      } catch (err) {
        sendResponse({ ok: false, msg: err?.message || 'Lỗi khi chép đơn thuốc trên HIS.' });
      }
    })();
    return true;
  }
  if (msg?.type === 'HIS_GET_PREV_RX') {
    (async () => {
      const list = await getPrevRxCacheList();
      let tabId = msg.tabId || sender.tab?.id;
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
      }
      const patient = tabId ? await getTabFullPatientIdentity(tabId) : { code: '', name: '', bhyt: '', dob: '' };
      const hasId = Boolean(patient.bhyt || patient.name || patient.code);
      const matched = hasId
        ? list.find((x) => isSameChronicPatient(x.patient, patient)) || null
        : list[0] || null;
      sendResponse({ ok: true, matched, latest: list[0] || null, patient, count: list.length });
    })();
    return true;
  }

  if (msg?.type === 'HIS_RUN_PREV_RX') {
    (async () => {
      let tabId = msg.tabId || sender.tab?.id;
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
      }
      const res = await runPrevRxOnTab(tabId, {
        entryId: msg.entryId || null,
        customDrugs: msg.customDrugs || null,
        customLoiDan: msg.customLoiDan !== undefined ? msg.customLoiDan : null
      });
      sendResponse(res);
    })();
    return true;
  }

  if (msg?.type === 'HIS_CLEAR_PREV_RX') {
    (async () => {
      await clearPrevRxEntry(msg.entryId || null);
      sendResponse({ ok: true });
    })();
    return true;
  }
if (msg?.type === 'HIS_REC_START') {
    (async () => {
      const auth = await self.HisFirebaseSync.getAuthSession();
      if (!auth?.uid || (auth.role !== 'admin' && !auth.canEdit)) {
        sendResponse({ ok: false, msg: 'Tài khoản chưa được cấp quyền tạo mẫu.' });
        return;
      }
      let tabId = msg.tabId;
      let tabUrl = '';
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
        tabUrl = tab?.url || '';
      } else {
        const tab = await chrome.tabs.get(tabId).catch(() => null);
        tabUrl = tab?.url || '';
      }
      if (tabId) await ensureContentScript(tabId).catch(() => {});
      const session = createEmptyRecSession(tabUrl);
      await chrome.storage.local.set({ [STORAGE_KEYS.recSession]: session });
      if (tabId) await showPageToast(tabId, '● Đang ghi ca khám... Hãy khám & kê đơn bình thường', '#dc2626');
      sendResponse({ ok: true, session });
    })();
    return true;
  }

  if (msg?.type === 'HIS_REC_EVENT') {
    (async () => {
      const ev = msg.event || {};
      const session = await updateRecSession((s) => {
        if (ev.kind === 'field' && ev.field?.selector) {
          const idx = s.fields.findIndex((f) => f.selector === ev.field.selector);
          if (idx >= 0) s.fields[idx] = ev.field;
          else s.fields.push(ev.field);
        } else if (ev.kind === 'icd') {
          if (ev.benhChinh !== undefined) s.icd.benhChinh = ev.benhChinh;
          if (ev.benhPhu !== undefined) s.icd.benhPhu = ev.benhPhu;
          if (ev.labels && typeof ev.labels === 'object') {
            s.icd.labels = { ...s.icd.labels, ...ev.labels };
          }
        } else if (ev.kind === 'drug' && ev.drug?.thuoc) {
          const last = s.drugs[s.drugs.length - 1];
          const isDup =
            last &&
            last.thuoc === ev.drug.thuoc &&
            last.soLuong === ev.drug.soLuong &&
            Date.now() - (last._ts || 0) < 1200;
          if (!isDup) {
            s.drugs.push({ ...ev.drug, _ts: Date.now() });
            if (ev.drug.kho && !s.defaultKho) s.defaultKho = ev.drug.kho;
          }
		} else if (ev.kind === 'service' && ev.service?.dichVu) {
          const last = s.services[s.services.length - 1];
          const isDup =
            last &&
            last.dichVu === ev.service.dichVu &&
            last.soLuong === ev.service.soLuong &&
            Date.now() - (last._ts || 0) < 1200;
          if (!isDup) {
            s.services.push({ ...ev.service, _ts: Date.now() });
          }
        } else if (ev.kind === 'loiDan') {
          s.loiDan = ev.value || '';
        }
      });
      sendResponse({ ok: Boolean(session) });
    })();
    return true;
  }

	  if (msg?.type === 'HIS_REC_STOP' || msg?.type === 'HIS_REC_CANCEL') {
		(async () => {
		  const data = await chrome.storage.local.get(STORAGE_KEYS.recSession);
		  const session = data[STORAGE_KEYS.recSession] || null;
		  await chrome.storage.local.remove(STORAGE_KEYS.recSession);
		  if (msg.tabId) {
			const txt = msg.type === 'HIS_REC_STOP' ? 'Đã dừng ghi ca khám.' : 'Đã hủy phiên ghi.';
			await showPageToast(msg.tabId, txt, '#0f172a');
		  }
		  sendResponse({ ok: true, session });
		})();
		return true;
	  }
  });