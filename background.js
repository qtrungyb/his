importScripts('firebase-sync.js');

const STORAGE_KEYS = {
  combos: 'his_autofill_combos_v1',
  comboConfig: 'his_autofill_combo_cfg_v1',
  templates: 'his_autofill_templates_v1',
  icdTemplates: 'his_autofill_icd_templates_v1',
  icdMap: 'his_autofill_icd_map_v1',
  rxTemplates: 'his_autofill_rx_templates_v1',
  rxMap: 'his_autofill_rx_map_v1',
  uiPrefs: 'his_autofill_ui_prefs_v1',
  catalog: 'his_autofill_catalog_v1',
  recSession: 'his_autofill_rec_session_v1'
};

const activeRuns = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error('SidePanel error:', err));

// Kéo bản mới nhất từ Firebase khi khởi động trình duyệt / cài đặt Extension
async function syncFromCloudInBackground() {
  try {
    const cfg = await self.HisFirebaseSync.getSyncConfig();
    if (!cfg.enabled) return;
    const remote = await self.HisFirebaseSync.pull(cfg);
    if (!remote) return;

    await chrome.storage.local.set({
      [STORAGE_KEYS.combos]: remote.combos,
      [STORAGE_KEYS.comboConfig]: remote.comboConfig,
      [STORAGE_KEYS.templates]: remote.templates,
      [STORAGE_KEYS.icdTemplates]: remote.icdTemplates,
      [STORAGE_KEYS.icdMap]: remote.icdMap,
      [STORAGE_KEYS.rxTemplates]: remote.rxTemplates,
      [STORAGE_KEYS.rxMap]: remote.rxMap,
      [STORAGE_KEYS.uiPrefs]: remote.uiPrefs,
      [STORAGE_KEYS.catalog]: remote.catalog || { drugs: [], icds: [] }
    });
  } catch (err) {
    console.warn('Background Firebase sync skipped:', err?.message || err);
  }
}

chrome.runtime.onStartup.addListener(syncFromCloudInBackground);
chrome.runtime.onInstalled.addListener(syncFromCloudInBackground);

function broadcastComboState(payload) {
  chrome.runtime.sendMessage({ type: 'HIS_COMBO_STATUS', ...payload }).catch(() => {});
}

async function ensureContentScript(tabId) {
  const checkRes = await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    func: () => window.__HIS_AUTOFILL__?.version === 8
  });

  if (checkRes.some((r) => !r.result)) {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['content.js']
    });
  }
}

async function execAllFrames(tabId, action, payload = {}) {
  await ensureContentScript(tabId);
  const results = await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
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
      args: [msg, color]
    });
  } catch {}
}

async function notifyFloatingRunState(tabId, running, text = '') {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, frameIds: [0] },
      func: (r, t) => window.__HIS_AUTOFILL__?.setFloatingRunning?.(r, t),
      args: [running, text]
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
        if (el.tagName === 'SELECT') {
          visual =
            (el.id && document.getElementById(`s2id_${el.id}`)) ||
            (el.nextElementSibling?.classList.contains('select2-container') ? el.nextElementSibling : null) ||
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
async function runComboOnTab(tabId, { comboId = null, slotIndex = null }) {
  if (!tabId) return { ok: false, msg: 'Không xác định được tab HIS.' };
  if (activeRuns.has(tabId)) return { ok: false, msg: 'Đang có kịch bản khác chạy trên tab này.' };

  const data = await chrome.storage.local.get(Object.values(STORAGE_KEYS));
  const combos = Array.isArray(data[STORAGE_KEYS.combos]) ? data[STORAGE_KEYS.combos] : [];
  const comboConfig = { rxTabBtn: '', tabDelayMs: 600, ...(data[STORAGE_KEYS.comboConfig] || {}) };
  const templates = Array.isArray(data[STORAGE_KEYS.templates]) ? data[STORAGE_KEYS.templates] : [];
  const icdTemplates = Array.isArray(data[STORAGE_KEYS.icdTemplates]) ? data[STORAGE_KEYS.icdTemplates] : [];
  const icdMap = data[STORAGE_KEYS.icdMap] || {};
  const rxTemplates = Array.isArray(data[STORAGE_KEYS.rxTemplates]) ? data[STORAGE_KEYS.rxTemplates] : [];
  const rxMap = data[STORAGE_KEYS.rxMap] || {};
  const uiPrefs = { fillMode: 'skip', overwriteIcdPhu: false, ...(data[STORAGE_KEYS.uiPrefs] || {}) };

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

  const formObj = templates.find((t) => t.id === combo.formId);
  const icdObj = icdTemplates.find((x) => x.id === combo.icdId);
  const rxObj = rxTemplates.find((x) => x.id === combo.rxId);
  const totalSteps = [formObj, icdObj, rxObj].filter(Boolean).length;

  if (!totalSteps) {
    const msg = `Kịch bản "${combo.name}" chưa gắn bước nào.`;
    await showPageToast(tabId, msg, '#f59e0b');
    broadcastComboState({ running: false, msg, state: 'warn' });
    return { ok: false, msg };
  }

  if (icdObj && !icdMap.benhChinh && !icdMap.benhPhu) {
    const msg = 'Chưa kết nối ô Mã bệnh trong Side Panel.';
    await showPageToast(tabId, msg, '#f59e0b');
    broadcastComboState({ running: false, msg, state: 'warn' });
    return { ok: false, msg };
  }

  if (rxObj && (!rxMap.thuoc || !rxMap.btnChon)) {
    const msg = 'Chưa kết nối khung Kê đơn trong Side Panel.';
    await showPageToast(tabId, msg, '#f59e0b');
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
    await showPageToast(tabId, `Đang chạy: ${combo.name}...`, '#0ea5e9');

    if (formObj && !runState.aborted) {
      stepNo++;
      await emitProgress(`Bước ${stepNo}/${totalSteps}: Điền "${formObj.name}"...`);
      const res = await execAllFrames(tabId, 'fill', { fields: formObj.fields, mode: uiPrefs.fillMode });
      const filled = new Set();
      res.forEach((r) => (r.filledIndices || []).forEach((i) => filled.add(i)));
      summary.push(`Mẫu ${filled.size}/${formObj.fields.length}`);
      if (filled.size === 0) hasWarning = true;
      await sleep(220);
    }

    if (icdObj && !runState.aborted) {
      stepNo++;
      await emitProgress(`Bước ${stepNo}/${totalSteps}: Chọn mã bệnh ICD10...`);
      const res = await execAllFrames(tabId, 'fillDiagnosis', {
        map: icdMap,
        benhChinh: icdObj.benhChinh || '',
        benhPhu: icdObj.benhPhu || '',
        overwriteSecondary: Boolean(uiPrefs.overwriteIcdPhu)
      });
      const hit = res.find((r) => r.matchedFrame);
      if (!hit) {
        summary.push('ICD lỗi');
        hasWarning = true;
      } else if (hit.failed?.length) {
        summary.push(`ICD thiếu ${hit.failed.length}`);
        hasWarning = true;
      } else {
        summary.push('ICD OK');
      }
      await sleep(220);
    }

    if (rxObj && !runState.aborted) {
      stepNo++;
      if (comboConfig.rxTabBtn && rxMap.thuoc) {
        const rxVisible = await isSelectorVisibleAllFrames(tabId, rxMap.thuoc);
        if (!rxVisible) {
          await emitProgress(`Bước ${stepNo}/${totalSteps}: Tự chuyển sang tab Kê đơn...`);
          await clickSelectorAllFrames(tabId, comboConfig.rxTabBtn);
          await sleep(Math.max(150, Number(comboConfig.tabDelayMs) || 600));
        }
      }

      if (!runState.aborted) {
        await emitProgress(`Bước ${stepNo}/${totalSteps}: Đang kê ${rxObj.drugs.length} thuốc...`);
        const res = await execAllFrames(tabId, 'fillPrescription', {
          map: rxMap,
          drugs: rxObj.drugs,
          loiDan: rxObj.loiDan || ''
        });
        const activeFrame = res.find((r) => r.matchedFrame);
        if (!activeFrame) {
          summary.push('Không thấy khung Kê đơn');
          hasWarning = true;
        } else {
          summary.push(`Thuốc ${activeFrame.success}/${activeFrame.total}`);
          if (activeFrame.failed?.length || activeFrame.aborted) hasWarning = true;
        }
      }
    }

    const finalMsg = runState.aborted
      ? `Đã dừng (${summary.join(' · ')})`
      : `Xong "${combo.name}": ${summary.join(' · ')}`;
    const finalState = runState.aborted || hasWarning ? 'warn' : 'ok';

    await showPageToast(tabId, finalMsg, finalState === 'ok' ? '#10b981' : '#f59e0b');
    broadcastComboState({ running: false, comboId: combo.id, msg: finalMsg, state: finalState });
    return { ok: true, msg: finalMsg };
  } catch (err) {
    const errMsg = err?.message || 'Lỗi khi chạy kịch bản.';
    await showPageToast(tabId, errMsg, '#ef4444');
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
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
      }
      const res = await runComboOnTab(tabId, {
        comboId: msg.comboId || null,
        slotIndex: typeof msg.slotIndex === 'number' ? msg.slotIndex : null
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
        showPageToast(tabId, 'Bấm biểu tượng HIS Auto-Fill trên thanh Chrome để mở bảng điều khiển.', '#0ea5e9');
      });
    }
    sendResponse({ ok: true });
  }

if (msg?.type === 'HIS_REC_START') {
    (async () => {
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
      if (tabId) await showPageToast(tabId, '● Đang ghi ca khám... Hãy khám & kê đơn bình thường', '#ef4444');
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