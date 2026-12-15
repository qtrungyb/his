importScripts('firebase-sync.js');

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
  chrome.runtime.sendMessage({ type: 'HIS_COMBO_STATUS', ...payload }).catch(() => {});
}

async function ensureContentScript(tabId) {
  let target = { tabId, allFrames: true };
  let checkRes = [];
  try {
    checkRes = await chrome.scripting.executeScript({
      target,
      func: () => window.__HIS_AUTOFILL__?.version === 12
    });
  } catch {
    target = { tabId, allFrames: false };
    checkRes = await chrome.scripting.executeScript({
      target,
      func: () => window.__HIS_AUTOFILL__?.version === 12
    });
  }

  if (!checkRes.length || checkRes.some((r) => !r.result)) {
    await chrome.scripting.executeScript({
      target,
      files: ['content.js']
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

  const allowForm = !steps || steps.form !== false;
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

  const totalSteps = [activeForm, icdObj, activeSvc, activeRx].filter(Boolean).length;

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
      await sleep(220);
    }

    if (activeSvc && !runState.aborted) {
      stepNo++;
      await emitProgress(`Bước ${stepNo}/${totalSteps}: Đang chỉ định ${activeSvc.services.length} dịch vụ...`);
      const res = await execAllFrames(tabId, 'fillServices', {
        map: svcMap,
        services: activeSvc.services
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
      await sleep(220);
    }

    if (activeRx && !runState.aborted) {
      stepNo++;
      if (comboConfig.rxTabBtn) {
        const rxVisible = rxMap.thuoc ? await isSelectorVisibleAllFrames(tabId, rxMap.thuoc) : false;
        if (!rxVisible) {
          await emitProgress(`Bước ${stepNo}/${totalSteps}: Tự chuyển sang tab Kê đơn...`);
          await clickSelectorAllFrames(tabId, comboConfig.rxTabBtn);
          await sleep(Math.max(150, Number(comboConfig.tabDelayMs) || 600));
        }
      }

      if (!runState.aborted) {
        await emitProgress(`Bước ${stepNo}/${totalSteps}: Đang kê ${activeRx.drugs.length} thuốc...`);
        const res = await execAllFrames(tabId, 'fillPrescription', {
          map: rxMap,
          drugs: activeRx.drugs,
          loiDan: activeRx.loiDan || ''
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
      if (!tabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        tabId = tab?.id;
      }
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