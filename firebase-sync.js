(() => {
  const SYNC_CFG_KEY = 'his_autofill_sync_cfg_v1';
  const AUTH_STORAGE_KEY = 'his_autofill_auth_v1';
  const DEFAULT_DB_URL = 'https://hisauto-default-rtdb.asia-southeast1.firebasedatabase.app';
  const DEFAULT_API_KEY = 'AIzaSyAtLgbs-Y11mN8IreO4a8Qqx-p9DBdrcA8';
  const DEFAULT_WORKSPACE = 'chung';
  const VIRTUAL_DOMAIN = 'hisauto.local';

  const CLIENT_ID = `cli_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  let eventSource = null;
  let reconnectTimer = null;
  let refreshStreamTimer = null;
  let subscribeGen = 0;

  function sanitizeWorkspace(raw) {
    const cleaned = String(raw || DEFAULT_WORKSPACE)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_');
    return cleaned || DEFAULT_WORKSPACE;
  }

  function sanitizeUsername(raw) {
    return String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '');
  }

  function normalizeDbUrl(raw) {
    return String(raw || DEFAULT_DB_URL).trim().replace(/\/+$/, '');
  }

  function normalizeApiKey(raw) {
    return String(raw || DEFAULT_API_KEY || '').trim();
  }

  function toAuthEmail(loginInput) {
    const clean = String(loginInput || '').trim().toLowerCase();
    if (!clean) return '';
    if (clean.includes('@')) return clean;
    const uname = clean.replace(/[^a-z0-9._-]/g, '');
    return uname ? `${uname}@${VIRTUAL_DOMAIN}` : '';
  }

  function toShortUsername(emailOrName) {
    const s = String(emailOrName || '').trim().toLowerCase();
    if (!s) return '';
    const base = s.includes('@') ? s.split('@')[0] : s;
    return base.replace(/[^a-z0-9_-]/g, '_') || 'user';
  }

  function mapAuthError(code = '') {
    const key = String(code || '').split(':')[0].trim();
    const table = {
      INVALID_LOGIN_CREDENTIALS: 'Sai tài khoản hoặc mật khẩu.',
      EMAIL_NOT_FOUND: 'Tài khoản không tồn tại trên Firebase Auth.',
      INVALID_PASSWORD: 'Mật khẩu không chính xác.',
      USER_DISABLED: 'Tài khoản đã bị vô hiệu hóa trên Firebase Console.',
      EMAIL_EXISTS: 'Tên đăng nhập / Email này đã tồn tại trên Firebase Auth.',
      INVALID_EMAIL: 'Định dạng tên đăng nhập hoặc Email không hợp lệ.',
      WEAK_PASSWORD: 'Mật khẩu phải có ít nhất 6 ký tự.',
      OPERATION_NOT_ALLOWED: 'Chưa bật phương thức Email/Password trong Firebase Authentication.',
      TOO_MANY_ATTEMPTS_TRY_LATER: 'Thử sai quá nhiều lần. Vui lòng chờ ít phút.',
      API_KEY_INVALID: 'Firebase Web API Key không hợp lệ.'
    };
    const out = table[key] || `Lỗi xác thực Firebase (${code || 'không rõ'})`;
    return self.HisTexts ? self.HisTexts.resolve(out) : out;
  }

  function withAuthQuery(url, idToken) {
    if (!idToken) return url;
    return `${url}${url.includes('?') ? '&' : '?'}auth=${encodeURIComponent(idToken)}`;
  }

  function buildEndpoint(cfg) {
    const base = normalizeDbUrl(cfg?.dbUrl);
    const ws = sanitizeWorkspace(cfg?.workspace);
    return `${base}/his_autofill/${ws}.json`;
  }

  function buildUsersEndpoint(cfg, uid = '') {
    const base = normalizeDbUrl(cfg?.dbUrl);
    const cleanUid = String(uid || '').trim();
    return cleanUid ? `${base}/his_users/${encodeURIComponent(cleanUid)}.json` : `${base}/his_users.json`;
  }

  function buildGlobalMapEndpoint(cfg) {
    const base = normalizeDbUrl(cfg?.dbUrl);
    return base ? `${base}/his_global_map.json` : '';
  }

  function buildLibraryEndpoint(cfg, itemId = '') {
    const base = normalizeDbUrl(cfg?.dbUrl);
    if (!base) return '';
    const cleanId = String(itemId || '').trim();
    return cleanId ? `${base}/his_library/${encodeURIComponent(cleanId)}.json` : `${base}/his_library.json`;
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

  function toArray(val) {
    if (Array.isArray(val)) return val.filter((x) => x !== null && x !== undefined);
    if (val && typeof val === 'object') {
      return Object.values(val).filter((x) => x !== null && x !== undefined);
    }
    return [];
  }

  function normalizePayload(raw) {
    if (!raw || typeof raw !== 'object') return null;

    const templates = toArray(raw.templates).map((t) => ({
      ...t,
      fields: toArray(t?.fields)
    }));

    const icdTemplates = toArray(raw.icdTemplates);

    const svcTemplates = toArray(raw.svcTemplates).map((s) => ({
      ...s,
      services: toArray(s?.services)
    }));

    const rxTemplates = toArray(raw.rxTemplates).map((r) => ({
      ...r,
      drugs: toArray(r?.drugs)
    }));

    const combos = toArray(raw.combos);

    return {
      templates,
      icdTemplates,
      icdMap: raw.icdMap && typeof raw.icdMap === 'object' ? raw.icdMap : {},
      svcTemplates,
      svcMap: raw.svcMap && typeof raw.svcMap === 'object' ? raw.svcMap : {},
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
        floatSource: 'pinned',
        floatOpenMode: 'hover',
        floatLayout: 'list',
        floatAutoFade: true,
        fillMode: 'skip',
        overwriteIcdPhu: false,
        speedMode: 'normal',
        ...(raw.uiPrefs && typeof raw.uiPrefs === 'object' ? raw.uiPrefs : {}),
        orderBlocks: {
          intro: true,
          current: true,
          vitals: true,
          exam: true,
          cls: true,
          ...(raw.uiPrefs?.orderBlocks && typeof raw.uiPrefs.orderBlocks === 'object' ? raw.uiPrefs.orderBlocks : {})
        },
        floatComboIds: toArray(raw.uiPrefs?.floatComboIds)
      },
      catalog: {
        drugs: toArray(raw.catalog?.drugs),
        icds: toArray(raw.catalog?.icds),
        services: toArray(raw.catalog?.services)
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
      apiKey: normalizeApiKey(saved.apiKey || DEFAULT_API_KEY),
      workspace: sanitizeWorkspace(saved.workspace || DEFAULT_WORKSPACE)
    };
  }

  async function saveSyncConfig(partial) {
    const current = await getSyncConfig();
    const next = {
      enabled: partial.enabled !== undefined ? Boolean(partial.enabled) : current.enabled,
      dbUrl: normalizeDbUrl(partial.dbUrl !== undefined ? partial.dbUrl : current.dbUrl),
      apiKey: normalizeApiKey(partial.apiKey !== undefined ? partial.apiKey : current.apiKey),
      workspace: sanitizeWorkspace(partial.workspace || current.workspace)
    };
    await chrome.storage.local.set({ [SYNC_CFG_KEY]: next });
    return next;
  }

  // ==================== FIREBASE AUTHENTICATION REST API ====================

  async function getAuthSession() {
    const data = await chrome.storage.local.get(AUTH_STORAGE_KEY);
    const s = data[AUTH_STORAGE_KEY];
    return s && s.uid ? s : null;
  }

  async function saveAuthSession(user, tokens = null) {
    const prev = (await getAuthSession()) || {};
    const uid = String(user.uid || prev.uid || '').trim();
    const email = String(user.email || prev.email || '').trim().toLowerCase();
    const username = sanitizeUsername(user.username || prev.username || toShortUsername(email));

    const session = {
      uid,
      email,
      username,
      displayName: String(user.displayName || prev.displayName || username).trim(),
      group: String(user.group !== undefined ? user.group : prev.group || '').trim(),
      role: user.role === 'admin' ? 'admin' : 'user',
      canEdit: user.role === 'admin' ? true : Boolean(user.canEdit),
      orderBlocks: normalizeOrderBlocks(user.orderBlocks !== undefined ? user.orderBlocks : prev.orderBlocks),
      allowOrderPicker:
        user.role === 'admin'
          ? true
          : user.allowOrderPicker !== undefined
          ? Boolean(user.allowOrderPicker)
          : Boolean(prev.allowOrderPicker),
      active: user.active !== false,
      workspace: sanitizeWorkspace(user.workspace || prev.workspace || toShortUsername(username || uid)),
      idToken: tokens?.idToken || prev.idToken || '',
      refreshToken: tokens?.refreshToken || prev.refreshToken || '',
      expiresAt: tokens?.expiresAt || prev.expiresAt || 0,
      loggedInAt: prev.loggedInAt || Date.now()
    };
    await chrome.storage.local.set({ [AUTH_STORAGE_KEY]: session });
    return session;
  }

  async function clearAuthSession() {
    await chrome.storage.local.remove(AUTH_STORAGE_KEY);
  }

  function requireApiKey(cfg) {
    const key = normalizeApiKey(cfg?.apiKey);
    if (!key) throw new Error('Chưa cấu hình Firebase Web API Key.');
    return key;
  }

  async function authPost(endpoint, body, cfg) {
    const apiKey = requireApiKey(cfg);
    const url = `https://identitytoolkit.googleapis.com/v1/${endpoint}?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(mapAuthError(json?.error?.message || `HTTP_${res.status}`));
    }
    return json;
  }

  async function signInWithPassword(loginInput, password, cfg) {
    const email = toAuthEmail(loginInput);
    if (!email || !password) throw new Error('Nhập đầy đủ tài khoản và mật khẩu.');
    const data = await authPost('accounts:signInWithPassword', { email, password, returnSecureToken: true }, cfg);
    return {
      uid: data.localId,
      email: data.email,
      tokens: {
        idToken: data.idToken,
        refreshToken: data.refreshToken,
        expiresAt: Date.now() + Math.max(60, Number(data.expiresIn) || 3600) * 1000
      }
    };
  }

  // Tạo tài khoản Firebase Auth mới (không làm đăng xuất phiên của Admin đang mở)
  async function signUpWithPassword(loginInput, password, cfg) {
    const email = toAuthEmail(loginInput);
    if (!email) throw new Error('Tên đăng nhập hoặc Email không hợp lệ.');
    if (String(password || '').length < 6) throw new Error('Mật khẩu Firebase Auth phải có ít nhất 6 ký tự.');
    const data = await authPost('accounts:signUp', { email, password, returnSecureToken: true }, cfg);
    return {
      uid: data.localId,
      email: data.email,
      tokens: {
        idToken: data.idToken,
        refreshToken: data.refreshToken,
        expiresAt: Date.now() + Math.max(60, Number(data.expiresIn) || 3600) * 1000
      }
    };
  }

  async function refreshIdToken(refreshToken, cfg) {
    const apiKey = requireApiKey(cfg);
    const url = `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.id_token) {
      throw new Error(mapAuthError(json?.error?.message || 'TOKEN_EXPIRED'));
    }
    return {
      idToken: json.id_token,
      refreshToken: json.refresh_token || refreshToken,
      expiresAt: Date.now() + Math.max(60, Number(json.expires_in) || 3600) * 1000
    };
  }

  async function getValidIdToken(cfg, forceRefresh = false) {
    const session = await getAuthSession();
    if (!session?.idToken && !session?.refreshToken) return '';
    if (!forceRefresh && session.idToken && session.expiresAt && Date.now() < session.expiresAt - 120000) {
      return session.idToken;
    }
    if (!session.refreshToken) return session.idToken || '';

    const activeCfg = cfg?.apiKey ? cfg : await getSyncConfig();
    const fresh = await refreshIdToken(session.refreshToken, activeCfg);
    await saveAuthSession(session, fresh);
    return fresh.idToken;
  }

  async function changeOwnPassword(oldPassword, newPassword, cfg) {
    const session = await getAuthSession();
    if (!session?.email) throw new Error('Chưa đăng nhập.');
    if (String(newPassword || '').length < 6) throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');

    // Xác thực lại mật khẩu cũ để lấy idToken mới nhất
    const reauth = await signInWithPassword(session.email, oldPassword, cfg);
    const updated = await authPost(
      'accounts:update',
      { idToken: reauth.tokens.idToken, password: newPassword, returnSecureToken: true },
      cfg
    );
    const nextTokens = {
      idToken: updated.idToken || reauth.tokens.idToken,
      refreshToken: updated.refreshToken || reauth.tokens.refreshToken,
      expiresAt: Date.now() + Math.max(60, Number(updated.expiresIn) || 3600) * 1000
    };
    await saveAuthSession(session, nextTokens);
    return true;
  }

  async function sendPasswordReset(email, cfg) {
    if (!email || email.endsWith(`@${VIRTUAL_DOMAIN}`)) {
      throw new Error('Tài khoản dùng tên ngắn không có hộp thư thật — hãy đổi mật khẩu trong Firebase Console.');
    }
    await authPost('accounts:sendOobCode', { requestType: 'PASSWORD_RESET', email }, cfg);
    return true;
  }

  async function authedFetch(url, options = {}, cfg = null, explicitToken = '') {
    let token = explicitToken || (await getValidIdToken(cfg).catch(() => ''));
    let res = await fetch(withAuthQuery(url, token), options);
    if (res.status === 401 && !explicitToken) {
      const refreshed = await getValidIdToken(cfg, true).catch(() => '');
      if (refreshed && refreshed !== token) {
        res = await fetch(withAuthQuery(url, refreshed), options);
      }
    }
    return res;
  }

  // ==================== HỒ SƠ PHÂN QUYỀN (/his_users/{uid}) ====================

  async function fetchAllUsers(cfg, explicitToken = '') {
    const res = await authedFetch(buildUsersEndpoint(cfg), { method: 'GET', cache: 'no-store' }, cfg, explicitToken);
    if (!res.ok) throw new Error(`Không tải được danh sách tài khoản (${res.status})`);
    const json = await res.json();
    if (!json || typeof json !== 'object') return [];
    return Object.entries(json)
      .map(([k, u]) => (u && typeof u === 'object' ? { uid: u.uid || k, ...u } : null))
      .filter((u) => u && u.uid)
      .sort((a, b) => {
        const roleDiff = Number(b.role === 'admin') - Number(a.role === 'admin');
        if (roleDiff !== 0) return roleDiff;
        return String(a.displayName || a.username || a.email).localeCompare(
          String(b.displayName || b.username || b.email),
          'vi'
        );
      });
  }

  async function fetchUser(uid, cfg, explicitToken = '') {
    const cleanUid = String(uid || '').trim();
    if (!cleanUid) return null;
    const res = await authedFetch(
      buildUsersEndpoint(cfg, cleanUid),
      { method: 'GET', cache: 'no-store' },
      cfg,
      explicitToken
    );
    if (!res.ok) throw new Error(`Lỗi đọc hồ sơ tài khoản (${res.status})`);
    const json = await res.json();
    return json && typeof json === 'object' ? { uid: cleanUid, ...json } : null;
  }

  async function saveUserProfile(userObj, cfg, explicitToken = '') {
    const uid = String(userObj.uid || '').trim();
    if (!uid) throw new Error('Thiếu UID tài khoản Firebase.');
    const email = String(userObj.email || '').trim().toLowerCase();
    const username = sanitizeUsername(userObj.username || toShortUsername(email));

    const record = {
      uid,
      email,
      username,
      displayName: String(userObj.displayName || username).trim(),
      group: String(userObj.group || '').trim(),
      role: userObj.role === 'admin' ? 'admin' : 'user',
      canEdit: userObj.role === 'admin' ? true : Boolean(userObj.canEdit),
      orderBlocks: normalizeOrderBlocks(userObj.orderBlocks),
      allowOrderPicker: userObj.role === 'admin' ? true : Boolean(userObj.allowOrderPicker),
      active: userObj.active !== false,
      workspace: sanitizeWorkspace(userObj.workspace || toShortUsername(username)),
      createdAt: userObj.createdAt || Date.now(),
      updatedAt: Date.now()
    };

    const res = await authedFetch(
      buildUsersEndpoint(cfg, uid),
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      },
      cfg,
      explicitToken
    );
    if (!res.ok) throw new Error(`Không thể lưu hồ sơ phân quyền (${res.status})`);
    return record;
  }

  async function deleteUserProfile(uid, cfg) {
    const cleanUid = String(uid || '').trim();
    if (!cleanUid) return;
    const res = await authedFetch(buildUsersEndpoint(cfg, cleanUid), { method: 'DELETE' }, cfg);
    if (!res.ok) throw new Error(`Không thể xóa hồ sơ tài khoản (${res.status})`);
  }

  // ==================== BẢN NỐI HIS CHUNG TOÀN VIỆN ====================

  async function pullGlobalMap(cfg) {
    const url = buildGlobalMapEndpoint(cfg);
    if (!url) throw new Error('Thiếu Firebase Database URL.');
    const res = await authedFetch(url, { method: 'GET', cache: 'no-store' }, cfg);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function pushGlobalMap(payload, cfg) {
    const url = buildGlobalMapEndpoint(cfg);
    if (!url) throw new Error('Thiếu Firebase Database URL.');
    const res = await authedFetch(
      url,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      },
      cfg
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return true;
  }
  // ==================== THƯ VIỆN MẪU CHUNG THEO CHUYÊN KHOA ====================

  async function fetchLibrary(cfg) {
    const url = buildLibraryEndpoint(cfg);
    if (!url) throw new Error('Thiếu Firebase Database URL.');
    const res = await authedFetch(url, { method: 'GET', cache: 'no-store' }, cfg);
    if (!res.ok) throw new Error(`Không tải được Thư viện (HTTP ${res.status})`);
    const raw = await res.json();
    if (!raw || typeof raw !== 'object') return [];
    return Object.entries(raw)
      .filter(([, v]) => v && typeof v === 'object' && v.combo)
      .map(([k, v]) => ({ id: k, ...v }))
      .sort((a, b) => Number(b.publishedAt || 0) - Number(a.publishedAt || 0));
  }

  async function publishToLibrary(combo, sourceData, specialty, adminUser, cfg, note = '') {
    if (!combo?.id) throw new Error('Thiếu thông tin kịch bản.');
    const cleanSpec = String(specialty || '').trim() || 'Chung';
    const baseId = String(combo.id).replace(/^(?:sh_|lib_)/, '');
    const libId = `lib_${baseId}`;

    const formObj = (sourceData.templates || []).find((t) => t.id === combo.formId) || null;
    const icdObj = (sourceData.icdTemplates || []).find((x) => x.id === combo.icdId) || null;
    const svcObj = (sourceData.svcTemplates || []).find((s) => s.id === combo.svcId) || null;
    const rxObj = (sourceData.rxTemplates || []).find((r) => r.id === combo.rxId) || null;

    const payload = {
      id: libId,
      name: combo.name,
      specialty: cleanSpec,
      note: String(note || '').trim(),
      publishedBy: adminUser?.displayName || adminUser?.username || 'Admin',
      publishedAt: Date.now(),
      combo: {
        name: combo.name,
        pullOrderProgress: Boolean(combo.pullOrderProgress)
      },
      formObj: formObj ? JSON.parse(JSON.stringify(formObj)) : null,
      icdObj: icdObj ? JSON.parse(JSON.stringify(icdObj)) : null,
      svcObj: svcObj ? JSON.parse(JSON.stringify(svcObj)) : null,
      rxObj: rxObj ? JSON.parse(JSON.stringify(rxObj)) : null
    };

    const url = buildLibraryEndpoint(cfg, libId);
    const res = await authedFetch(
      url,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      },
      cfg
    );
    if (!res.ok) throw new Error(`Không đăng được lên Thư viện (HTTP ${res.status})`);
    return payload;
  }

  async function deleteLibraryItem(itemId, cfg) {
    const cleanId = String(itemId || '').trim();
    if (!cleanId) return false;
    const url = buildLibraryEndpoint(cfg, cleanId);
    const res = await authedFetch(url, { method: 'DELETE' }, cfg);
    if (!res.ok) throw new Error(`Không xóa được mẫu Thư viện (HTTP ${res.status})`);
    return true;
  }
  // ==================== ĐỒNG BỘ KHO RIÊNG & PHÂN CHIA MẪU ====================

  async function pull(cfg, explicitToken = '') {
    const res = await authedFetch(buildEndpoint(cfg), { method: 'GET', cache: 'no-store' }, cfg, explicitToken);
    if (!res.ok) throw new Error(`Firebase GET lỗi (${res.status})`);
    const json = await res.json();
    return normalizePayload(json);
  }

  async function push(payload, cfg, explicitToken = '') {
    const body = {
      ...payload,
      _meta: {
        updatedAt: Date.now(),
        clientId: CLIENT_ID
      }
    };
    const res = await authedFetch(
      buildEndpoint(cfg),
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      },
      cfg,
      explicitToken
    );
    if (!res.ok) throw new Error(`Firebase PUT lỗi (${res.status})`);
    return body._meta;
  }
  async function deleteWorkspace(workspace, cfg, explicitToken = '') {
    const ws = sanitizeWorkspace(workspace);
    if (!ws) return;
    const res = await authedFetch(buildEndpoint({ ...cfg, workspace: ws }), { method: 'DELETE' }, cfg, explicitToken);
    if (!res.ok) throw new Error(`Firebase DELETE lỗi (${res.status})`);
  }

  // Đọc nhanh danh sách kịch bản trong kho riêng của 1 người dùng
  async function fetchUserCombos(targetUser, cfg) {
    const base = normalizeDbUrl(cfg?.dbUrl);
    const ws = sanitizeWorkspace(targetUser?.workspace || toShortUsername(targetUser?.username || targetUser?.uid));
    if (!base || !ws) return [];
    const res = await authedFetch(`${base}/his_autofill/${ws}/combos.json`, { method: 'GET', cache: 'no-store' }, cfg);
    if (!res.ok) return [];
    const json = await res.json().catch(() => null);
    return toArray(json);
  }

  // Thu hồi kịch bản đã cấp & tự dọn các bước con (sh_*) không còn kịch bản nào dùng
  async function revokeCombosFromUser(targetUser, comboIds = [], cfg) {
    const targetCfg = {
      dbUrl: cfg?.dbUrl || DEFAULT_DB_URL,
      apiKey: cfg?.apiKey || DEFAULT_API_KEY,
      workspace: targetUser.workspace || toShortUsername(targetUser.username || targetUser.uid)
    };

    const existing = await pull(targetCfg);
    if (!existing) return { ok: true, count: 0 };

    const removeIds = new Set();
    comboIds.forEach((id) => {
      const clean = String(id || '').trim();
      if (!clean) return;
      removeIds.add(clean);
      removeIds.add(clean.startsWith('sh_') ? clean : `sh_${clean}`);
    });

    const removedCombos = (existing.combos || []).filter((c) => removeIds.has(c.id));
    if (!removedCombos.length) return { ok: true, count: 0 };

    const remainingCombos = (existing.combos || []).filter((c) => !removeIds.has(c.id));

    const usedFormIds = new Set(remainingCombos.map((c) => c.formId).filter(Boolean));
    const usedIcdIds = new Set(remainingCombos.map((c) => c.icdId).filter(Boolean));
    const usedSvcIds = new Set(remainingCombos.map((c) => c.svcId).filter(Boolean));
    const usedRxIds = new Set(remainingCombos.map((c) => c.rxId).filter(Boolean));

    const revokedFormIds = new Set(removedCombos.map((c) => c.formId).filter((id) => id && id.startsWith('sh_')));
    const revokedIcdIds = new Set(removedCombos.map((c) => c.icdId).filter((id) => id && id.startsWith('sh_')));
    const revokedSvcIds = new Set(removedCombos.map((c) => c.svcId).filter((id) => id && id.startsWith('sh_')));
    const revokedRxIds = new Set(removedCombos.map((c) => c.rxId).filter((id) => id && id.startsWith('sh_')));

    const next = {
      combos: remainingCombos,
      templates: (existing.templates || []).filter((t) => !(revokedFormIds.has(t.id) && !usedFormIds.has(t.id))),
      icdTemplates: (existing.icdTemplates || []).filter((x) => !(revokedIcdIds.has(x.id) && !usedIcdIds.has(x.id))),
      svcTemplates: (existing.svcTemplates || []).filter((s) => !(revokedSvcIds.has(s.id) && !usedSvcIds.has(s.id))),
      rxTemplates: (existing.rxTemplates || []).filter((r) => !(revokedRxIds.has(r.id) && !usedRxIds.has(r.id))),
      uiPrefs: existing.uiPrefs || { comboView: 'list', floatingBar: false, fillMode: 'skip', overwriteIcdPhu: false },
      catalog: {
        drugs: [...(existing.catalog?.drugs || [])],
        icds: [...(existing.catalog?.icds || [])],
        services: [...(existing.catalog?.services || [])]
      }
    };

    await push(next, targetCfg);
    return { ok: true, count: removedCombos.length };
  }
  function upsertById(list, item) {
    const idx = list.findIndex((x) => x.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
  }

  async function distributeCombosToUser(targetUser, selectedCombos, sourceData, adminUser, cfg) {
    const targetCfg = {
      dbUrl: cfg?.dbUrl || DEFAULT_DB_URL,
      apiKey: cfg?.apiKey || DEFAULT_API_KEY,
      workspace: targetUser.workspace || toShortUsername(targetUser.username || targetUser.uid)
    };

    const existing = (await pull(targetCfg)) || {
      combos: [],
      templates: [],
      icdTemplates: [],
      svcTemplates: [],
      rxTemplates: [],
      uiPrefs: { comboView: 'list', floatingBar: false, fillMode: 'skip', overwriteIcdPhu: false },
      catalog: { drugs: [], icds: [], services: [] }
    };

    const next = {
      combos: [...(existing.combos || [])],
      templates: [...(existing.templates || [])],
      icdTemplates: [...(existing.icdTemplates || [])],
      svcTemplates: [...(existing.svcTemplates || [])],
      rxTemplates: [...(existing.rxTemplates || [])],
      uiPrefs: existing.uiPrefs || { comboView: 'list', floatingBar: false, fillMode: 'skip', overwriteIcdPhu: false },
      catalog: {
        drugs: [...(existing.catalog?.drugs || [])],
        icds: [...(existing.catalog?.icds || [])],
        services: [...(existing.catalog?.services || [])]
      }
    };

    const sharedBy = adminUser?.displayName || adminUser?.username || 'Admin';
    const sharedAt = Date.now();

    selectedCombos.forEach((combo) => {
      let formId = '';
      let icdId = '';
      let svcId = '';
      let rxId = '';

      const formObj = (sourceData.templates || []).find((t) => t.id === combo.formId);
      if (formObj) {
        formId = formObj.id.startsWith('sh_') ? formObj.id : `sh_${formObj.id}`;
        const copy = JSON.parse(JSON.stringify(formObj));
        copy.id = formId;
        upsertById(next.templates, copy);
      }

      const icdObj = (sourceData.icdTemplates || []).find((x) => x.id === combo.icdId);
      if (icdObj) {
        icdId = icdObj.id.startsWith('sh_') ? icdObj.id : `sh_${icdObj.id}`;
        upsertById(next.icdTemplates, { ...icdObj, id: icdId });
      }

      const svcObj = (sourceData.svcTemplates || []).find((s) => s.id === combo.svcId);
      if (svcObj) {
        svcId = svcObj.id.startsWith('sh_') ? svcObj.id : `sh_${svcObj.id}`;
        const copy = JSON.parse(JSON.stringify(svcObj));
        copy.id = svcId;
        upsertById(next.svcTemplates, copy);
      }

      const rxObj = (sourceData.rxTemplates || []).find((r) => r.id === combo.rxId);
      if (rxObj) {
        rxId = rxObj.id.startsWith('sh_') ? rxObj.id : `sh_${rxObj.id}`;
        const copy = JSON.parse(JSON.stringify(rxObj));
        copy.id = rxId;
        upsertById(next.rxTemplates, copy);
      }

      const sharedComboId = combo.id.startsWith('sh_') ? combo.id : `sh_${combo.id}`;
      const prevCombo = next.combos.find((c) => c.id === sharedComboId);
      upsertById(next.combos, {
        id: sharedComboId,
        name: combo.name,
        formId,
        icdId,
        svcId,
        rxId,
        pullOrderProgress: Boolean(combo.pullOrderProgress),
        pinned: prevCombo ? Boolean(prevCombo.pinned) : Boolean(combo.pinned),
        sharedBy,
        sharedAt
      });
    });

    await push(next, targetCfg);
    return { ok: true, count: selectedCombos.length };
  }

  function unsubscribe() {
    subscribeGen++;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (refreshStreamTimer) {
      clearTimeout(refreshStreamTimer);
      refreshStreamTimer = null;
    }
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  }

  function subscribe(cfg, onRemoteData, onStateChange) {
    unsubscribe();
    if (!cfg?.enabled || typeof EventSource === 'undefined') {
      onStateChange?.('off');
      return;
    }

    const myGen = subscribeGen;
    onStateChange?.('connecting');

    (async () => {
      try {
        const token = await getValidIdToken(cfg).catch(() => '');
        if (myGen !== subscribeGen) return;

        const url = withAuthQuery(buildEndpoint(cfg), token);
        const es = new EventSource(url);
        eventSource = es;

        es.addEventListener('open', () => {
          if (myGen !== subscribeGen) return;
          onStateChange?.('connected');
          // Tự gia hạn token và nối lại stream mỗi 50 phút (trước hạn 60 phút của Firebase Auth)
          if (refreshStreamTimer) clearTimeout(refreshStreamTimer);
          refreshStreamTimer = setTimeout(() => {
            if (myGen === subscribeGen) subscribe(cfg, onRemoteData, onStateChange);
          }, 50 * 60 * 1000);
        });

        const handleStreamEvent = async (e) => {
          try {
            const parsed = JSON.parse(e.data);
            if (!parsed) return;

            if (parsed.path === '/') {
              if (!parsed.data) return;
              if (parsed.data?._meta?.clientId === CLIENT_ID) return;
              const normalized = normalizePayload(parsed.data);
              if (normalized) onRemoteData?.(normalized);
            } else {
              const full = await pull(cfg);
              if (full && full._meta?.clientId !== CLIENT_ID) {
                onRemoteData?.(full);
              }
            }
          } catch {}
        };

        es.addEventListener('put', handleStreamEvent);
        es.addEventListener('patch', handleStreamEvent);

        es.addEventListener('auth_revoked', () => {
          if (myGen !== subscribeGen) return;
          subscribe(cfg, onRemoteData, onStateChange);
        });

        es.addEventListener('cancel', () => {
          if (myGen !== subscribeGen) return;
          onStateChange?.('error');
          if (eventSource === es) {
            es.close();
            eventSource = null;
          }
        });

        es.onerror = () => {
          if (eventSource !== es || myGen !== subscribeGen) return;
          onStateChange?.('error');
          es.close();
          eventSource = null;
          reconnectTimer = setTimeout(() => {
            if (myGen === subscribeGen) subscribe(cfg, onRemoteData, onStateChange);
          }, 5000);
        };
      } catch {
        if (myGen === subscribeGen) onStateChange?.('error');
      }
    })();
  }

  self.HisFirebaseSync = {
    CLIENT_ID,
    AUTH_STORAGE_KEY,
    DEFAULT_DB_URL,
    DEFAULT_API_KEY,
    DEFAULT_WORKSPACE,
    VIRTUAL_DOMAIN,
    sanitizeUsername,
    sanitizeWorkspace,
    toAuthEmail,
    toShortUsername,
    getSyncConfig,
    saveSyncConfig,
    getAuthSession,
    saveAuthSession,
    clearAuthSession,
    signInWithPassword,
    signUpWithPassword,
    refreshIdToken,
    getValidIdToken,
    changeOwnPassword,
    sendPasswordReset,
    fetchAllUsers,
    fetchUser,
    saveUserProfile,
    deleteUserProfile,
    pullGlobalMap,
    pushGlobalMap,
	fetchLibrary,
    publishToLibrary,
    deleteLibraryItem,
    distributeCombosToUser,
    fetchUserCombos,
    revokeCombosFromUser,
    pull,
    push,
	deleteWorkspace,
    subscribe,
    unsubscribe,
    normalizePayload
  };
})();