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

const ICD_MAP_FIELDS = [
  { key: 'benhChinh', label: 'Bệnh chính (ICD10)', required: true, type: 'select2' },
  { key: 'benhPhu', label: 'Bệnh kèm theo (ICD10)', required: false, type: 'select2' }
];
const SVC_MAP_FIELDS = [
  { key: 'doiTuong', label: 'Ô Đối tượng (BH/TP)', required: false, type: 'select2' },
  { key: 'dichVu', label: 'Ô chọn Dịch vụ', required: true, type: 'select2' },
  { key: 'chiTiet', label: 'Ô Mô tả chi tiết', required: false, type: 'text' },
  { key: 'soLuong', label: 'Ô Số lượng DV', required: false, type: 'text' },
  { key: 'noiThucHien', label: 'Ô Nơi thực hiện', required: false, type: 'select2' },
  { key: 'btnChon', label: 'Nút "Chọn" đẩy DV', required: true, type: 'click' },
  { key: 'svcTable', label: 'Bảng Dịch vụ (quét ngược)', required: false, type: 'table' }
];
const RX_MAP_FIELDS = [
  { key: 'kho', label: 'Ô chọn Kho', required: false, type: 'select2' },
  { key: 'thuoc', label: 'Ô chọn Thuốc', required: true, type: 'select2' },
  { key: 'soLuong', label: 'Ô Nhập SL', required: false, type: 'text' },
  { key: 'lieuLan', label: 'Ô Liều/lần', required: false, type: 'text' },
  { key: 'soLan', label: 'Ô Số lần/ngày', required: false, type: 'text' },
  { key: 'soNgay', label: 'Ô Số ngày', required: false, type: 'text' },
  { key: 'lieuDung', label: 'Ô Liều dùng thuốc', required: false, type: 'text' },
  { key: 'cachDung', label: 'Ô Cách dùng', required: false, type: 'text' },
  { key: 'btnChon', label: 'Nút "Chọn" đẩy toa', required: true, type: 'click' },
  { key: 'loiDan', label: 'Ô Lời dặn cuối đơn', required: false, type: 'text' },
  { key: 'rxTable', label: 'Bảng Toa cấp (quét ngược)', required: false, type: 'table' }
];

const WIZARD_PRESETS = {
  svc: [
    { target: 'svc', key: 'doiTuong', label: 'Ô Đối tượng (BH/TP)' },
    { target: 'svc', key: 'dichVu', label: 'Ô chọn Dịch vụ' },
    { target: 'svc', key: 'chiTiet', label: 'Ô Mô tả chi tiết' },
    { target: 'svc', key: 'soLuong', label: 'Ô Số lượng DV' },
    { target: 'svc', key: 'noiThucHien', label: 'Ô Nơi thực hiện' },
    { target: 'svc', key: 'btnChon', label: 'Nút "Chọn" đẩy DV' }
  ],
  icd: [
    { target: 'icd', key: 'benhChinh', label: 'Bệnh chính (ICD10)' },
    { target: 'icd', key: 'benhPhu', label: 'Bệnh kèm theo (ICD10)' }
  ],
  rx: [
    { target: 'rx', key: 'kho', label: 'Ô chọn Kho' },
    { target: 'rx', key: 'thuoc', label: 'Ô chọn Thuốc' },
    { target: 'rx', key: 'soLuong', label: 'Ô Nhập SL' },
    { target: 'rx', key: 'soNgay', label: 'Ô Số ngày' },
    { target: 'rx', key: 'btnChon', label: 'Nút "Chọn" đẩy toa' },
    { target: 'rx', key: 'loiDan', label: 'Ô Lời dặn cuối đơn' }
  ]
};

const TYPE_NAMES = {
  text: 'Ô chữ',
  select2: 'Danh sách tìm',
  select: 'Danh sách chọn',
  radio: 'Chọn 1',
  checkbox: 'Tích chọn',
  richtext: 'Văn bản dài'
};

// Bộ biểu tượng SVG chuẩn nét mảnh 1.6px đồng bộ toàn giao diện
const ICONS = {
  search: '<svg class="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  close: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  more: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
  chevDown: '<svg class="chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  play: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11-6.86a1 1 0 0 0 0-1.7l-11-6.86A1 1 0 0 0 8 5.14Z"/></svg>',
  eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>',
  pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a1 1 0 0 0 0-2H8a1 1 0 0 0 0 2h1v4.76Z"/></svg>',
  pinSmall: '<svg class="pin-mark" width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a1 1 0 0 0 0-2H8a1 1 0 0 0 0 2h1v4.76Z"/></svg>',
  edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
  refresh: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
  share: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
  check: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  rec: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/></svg>',
  typeForm: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
  typeIcd: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z"/><circle cx="7" cy="7" r="1.2" fill="currentColor" stroke="none"/></svg>',
  typeSvc: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6.5L5.2 18a2 2 0 0 0 1.7 3h10.2a2 2 0 0 0 1.7-3L14 9.5V3"/></svg>',
  typeRx: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>',
  typeCombo: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
  crosshair: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
  calendar: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  usersSm: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  shareSm: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
  shield: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
  user: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  folder: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  book: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  drag: '<span class="drag-handle" title="Kéo thả để đổi thứ tự"><svg width="11" height="14" viewBox="0 0 12 16" fill="currentColor"><circle cx="3.5" cy="3.5" r="1.2"/><circle cx="8.5" cy="3.5" r="1.2"/><circle cx="3.5" cy="8" r="1.2"/><circle cx="8.5" cy="8" r="1.2"/><circle cx="3.5" cy="12.5" r="1.2"/><circle cx="8.5" cy="12.5" r="1.2"/></svg></span>'
};

// Tùy chọn: quản trị có thể dán sẵn selector chuẩn của bệnh viện vào đây làm bản dự phòng khi mất mạng
const DEFAULT_HIS_MAP = {
  svcMap: {},
  icdMap: {},
  rxMap: {},
  comboConfig: { rxTabBtn: '', tabDelayMs: 600 }
};

const GLOBAL_MAP_TS_KEY = 'his_af_global_map_ts_v1';
const RXTAB_CLEARED_KEY = 'his_af_rxtab_cleared_v1';
const OWNER_WS_KEY = 'his_af_owner_ws_v1';
const LAST_LOGIN_KEY = 'his_af_last_login_v1';
const SEEN_SHARED_KEY = 'his_af_seen_shared_v1';
const SHARED_NEW_TTL_MS = 48 * 60 * 60 * 1000;

const ICD_CHAPTER_GROUPS = [
  { id: 'J', letters: ['J'], label: 'J · Hô hấp' },
  { id: 'I', letters: ['I'], label: 'I · Tim mạch' },
  { id: 'K', letters: ['K'], label: 'K · Tiêu hóa' },
  { id: 'E', letters: ['E'], label: 'E · Nội tiết' },
  { id: 'M', letters: ['M'], label: 'M · Cơ xương khớp' },
  { id: 'N', letters: ['N'], label: 'N · Tiết niệu' },
  { id: 'L', letters: ['L'], label: 'L · Da liễu' },
  { id: 'H', letters: ['H'], label: 'H · Mắt / TMH' },
  { id: 'G', letters: ['G'], label: 'G · Thần kinh' },
  { id: 'R', letters: ['R'], label: 'R · Triệu chứng' },
  { id: 'AB', letters: ['A', 'B'], label: 'A-B · Nhiễm khuẩn' },
  { id: 'CD', letters: ['C', 'D'], label: 'C-D · U / Máu' },
  { id: 'F', letters: ['F'], label: 'F · Tâm thần' },
  { id: 'O', letters: ['O'], label: 'O · Thai sản' },
  { id: 'ST', letters: ['S', 'T'], label: 'S-T · Chấn thương' },
  { id: 'Z', letters: ['Z'], label: 'Z · Khám / Dự phòng' }
];

let activeIcdFilter = 'all';
let currentUser = null;
let cachedUsers = [];
let editingUserUid = null;
let assignState = null;
let userAssignmentsMap = new Map();
let activeUserGroupFilter = 'all';
const DEFAULT_USER_GROUPS = ['Nội', 'Ngoại', 'Mắt', 'RHM', 'TMH', 'Sản', 'Nhi', 'Da liễu', 'Cấp cứu', 'Khám bệnh'];
let comboSortMode = localStorage.getItem('his_af_combo_sort') || 'smart';
let manageSortMode = localStorage.getItem('his_af_manage_sort') || 'default';
let inspectingUser = null;
let adminWorkspaceBackup = null;
let inspectedUiPrefs = null;
const DEFAULT_TEMPLATES = [
  {
    id: 'tpl_kham_co_ban',
    name: 'Khám toàn thân bình thường',
    urlMatch: '',
    fields: [
      { selector: '#txtLyDoVaoVien', label: 'Lý do vào viện', type: 'text', value: 'Khám kiểm tra sức khỏe', delayMs: 0 },
      { selector: '#txtToanThan', label: 'Toàn thân', type: 'text', value: 'Bệnh nhân tỉnh, tiếp xúc tốt, da niêm mạc hồng, không phù.', delayMs: 0 }
    ]
  }
];

const DEFAULT_ICD_TEMPLATES = [
  {
    id: 'icd_demo_1',
    name: 'Tăng lipid máu + Gút + Bệnh gan',
    benhChinh: 'E78.2',
    benhPhu: 'M10.0, R20.2, K76.9'
  }
];

const DEFAULT_RX_TEMPLATES = [
  {
    id: 'rx_mau_demo',
    name: 'Đơn mẫu thử nghiệm',
    defaultKho: 'KBH',
    benhChinh: '',
    benhPhu: '',
    loiDan: 'Uống thuốc theo đơn, tái khám khi có dấu hiệu bất thường.',
    drugs: [
      { kho: 'KBH', thuoc: '2024.567.246', soLuong: '11', lieuLan: '', soLan: '', soNgay: '1', lieuDung: '', cachDung: '' }
    ]
  }
];

const DEFAULT_COMBOS = [
  {
    id: 'combo_demo_1',
    name: 'Khám trọn gói (Mẫu thử)',
    formId: 'tpl_kham_co_ban',
    icdId: 'icd_demo_1',
    rxId: 'rx_mau_demo',
    switchTabBeforeRx: false,
    pinned: true
  }
];

let activeTab = 'quick';
let activeSubTab = 'form';
let activeSettingsTab = 'general';
let settingsOpen = false;
let currentRunSource = null;
let activeComboId = null;
let doneComboId = null;
let doneComboTimer = null;
let statusTintTimer = null;

let combos = [];
let comboConfig = { rxTabBtn: '', tabDelayMs: 600 };
let templates = [];
let icdTemplates = [];
let icdMap = {};
let svcTemplates = []; // + Dịch vụ
let svcMap = {}; // + Dịch vụ
let rxTemplates = [];
let rxMap = {};
let uiPrefs = {
  comboView: 'list',
  floatingBar: false,
  floatSource: 'pinned',
  floatComboIds: [],
  floatOpenMode: 'hover',
  floatLayout: 'list',
  floatAutoFade: true,
  fillMode: 'skip',
  overwriteIcdPhu: false,
  orderBlocks: { intro: true, current: true, vitals: true, exam: true, cls: true },
  speedMode: 'normal'
};
let catalog = { drugs: [], icds: [], services: [] }; // + Dịch vụ
let syncCfg = {
  enabled: true,
  dbUrl: window.HisFirebaseSync.DEFAULT_DB_URL,
  workspace: window.HisFirebaseSync.DEFAULT_WORKSPACE
};

let pushDebounceTimer = null;
let editingComboId = null;
let comboReturnDraft = null;
let editingId = null;
let editingIcdId = null;
let editingSvcId = null; // + Dịch vụ
let editingRxId = null;
let pickingState = null;
let capturedCaseDraft = null;
let currentContext = { url: '', title: '' };

const $ = (id) => document.getElementById(id);
const T = (s) => (window.HisTexts ? window.HisTexts.resolve(s) : s);

let statusHideDelay = 2600;
let statusHovered = false;

function hideStatusBar() {
  if (statusTintTimer) {
    clearTimeout(statusTintTimer);
    statusTintTimer = null;
  }
  $('statusBar')?.classList.remove('show');
}

function scheduleStatusHide(ms = statusHideDelay) {
  if (statusTintTimer) clearTimeout(statusTintTimer);
  if (statusHovered) return;
  statusTintTimer = setTimeout(() => {
    statusTintTimer = null;
    $('statusBar')?.classList.remove('show');
  }, ms);
}

function setStatus(msg, state = 'ok', opts = {}) {
  if (!msg) return;
  msg = T(msg);
  const bar = $('statusBar');
  const showUndo = Boolean(opts?.showUndo);

  $('statusText').textContent = msg;
  $('statusDot').className = `dot ${state === 'idle' ? '' : state}`;
  $('btnStatusUndo')?.classList.toggle('hidden', !showUndo);

  bar.className = state === 'idle' ? 'show' : `${state} show`;
  const defaultMs = state === 'err' ? 8000 : state === 'warn' ? 6500 : showUndo ? 6000 : 2600;
  statusHideDelay = Number(opts?.duration) > 0 ? Number(opts.duration) : defaultMs;
  scheduleStatusHide(statusHideDelay);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/"/g, '&quot;');
}
function normViSearch(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesViQuery(haystack, rawKeyword) {
  const q = normViSearch(rawKeyword);
  if (!q) return true;
  const target = normViSearch(haystack);
  return q.split(' ').every((tok) => target.includes(tok));
}

function parseNumSafe(val) {
  const n = Number(String(val || '').trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function scaleDrugForDays(drug, newDays) {
  const days = parseNumSafe(newDays);
  if (!days) return { ...drug };
  const next = { ...drug, soNgay: String(days) };
  const ll = parseNumSafe(drug.lieuLan);
  const sl = parseNumSafe(drug.soLan);
  const oldQty = parseNumSafe(drug.soLuong);
  const oldDays = parseNumSafe(drug.soNgay);

  if (ll > 0 && sl > 0) {
    const calc = ll * sl * days;
    next.soLuong = String(Number.isInteger(calc) ? calc : Math.ceil(calc));
  } else if (oldQty > 0 && oldDays > 0) {
    const calc = (oldQty / oldDays) * days;
    next.soLuong = String(Math.abs(calc - Math.round(calc)) < 0.001 ? Math.round(calc) : Math.ceil(calc));
  }
  if (next.lieuDung) {
    next.lieuDung = String(next.lieuDung).replace(/(\d+(?:[.,]\d+)?)(\s*ng[aà]y\b)/i, `${days}$2`);
  }
  return next;
}
const USAGE_STORAGE_KEY = 'his_af_combo_usage_v1';

function getComboUsageMap() {
  try {
    return JSON.parse(localStorage.getItem(USAGE_STORAGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function recordComboUsage(comboId) {
  if (!comboId) return;
  const map = getComboUsageMap();
  const prev = map[comboId] || { count: 0, lastUsed: 0 };
  map[comboId] = { count: (prev.count || 0) + 1, lastUsed: Date.now() };
  try {
    localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

function getSmartScore(comboId, usageMap, now) {
  const u = usageMap[comboId];
  if (!u) return 0;
  const daysAgo = Math.max(0, (now - (u.lastUsed || 0)) / 86400000);
  return (u.count || 1) / (1 + daysAgo * 0.5);
}

function compareViName(a, b) {
  return String(a || '').localeCompare(String(b || ''), 'vi', { numeric: true, sensitivity: 'base' });
}

function getItemTimestamp(item, idx = 0, total = 0) {
  if (Number(item?.createdAt) > 0) return Number(item.createdAt);
  if (Number(item?.sharedAt) > 0) return Number(item.sharedAt);
  const m = String(item?.id || '').match(/(\d{12,14})$/);
  if (m) return Number(m[1]);
  return Math.max(0, total - idx);
}

function getSortedCombos() {
  const usageMap = getComboUsageMap();
  const now = Date.now();
  const total = combos.length;
  const idxMap = new Map(combos.map((c, i) => [c.id, i]));

  return [...combos].sort((a, b) => {
    const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
    if (pinDiff !== 0) return pinDiff;
    if (a.pinned && b.pinned) return 0;

    if (comboSortMode === 'az') return compareViName(a.name, b.name);
    if (comboSortMode === 'za') return compareViName(b.name, a.name);
    if (comboSortMode === 'newest') {
      return getItemTimestamp(b, idxMap.get(b.id), total) - getItemTimestamp(a, idxMap.get(a.id), total);
    }
    if (comboSortMode === 'oldest') {
      return getItemTimestamp(a, idxMap.get(a.id), total) - getItemTimestamp(b, idxMap.get(b.id), total);
    }

    return getSmartScore(b.id, usageMap, now) - getSmartScore(a.id, usageMap, now);
  });
}

function sortManageEntries(entries, { isForm = false } = {}) {
  const total = entries.length;
  return [...entries].sort((a, b) => {
    if (manageSortMode === 'az') return compareViName(a.item.name, b.item.name);
    if (manageSortMode === 'za') return compareViName(b.item.name, a.item.name);
    if (manageSortMode === 'newest') {
      return getItemTimestamp(b.item, b.origIdx, total) - getItemTimestamp(a.item, a.origIdx, total);
    }
    if (manageSortMode === 'oldest') {
      return getItemTimestamp(a.item, a.origIdx, total) - getItemTimestamp(b.item, b.origIdx, total);
    }
    if (isForm) {
      const mDiff = Number(Boolean(b.matched)) - Number(Boolean(a.matched));
      if (mDiff !== 0) return mDiff;
    }
    return a.origIdx - b.origIdx;
  });
}

function formatClock(ts) {
  return new Date(ts || Date.now()).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}
// =========================================================================
// GIAO DIỆN CHỦ ĐỘNG (SÁNG/TỐI), MẬT ĐỘ & MODAL XÁC NHẬN
// =========================================================================

const systemDarkMq = window.matchMedia('(prefers-color-scheme: dark)');

function applyDisplayPrefs() {
  const theme = localStorage.getItem('his_af_theme') || 'auto';
  const resolved = theme === 'auto' ? (systemDarkMq.matches ? 'dark' : 'light') : theme;
  document.documentElement.dataset.theme = resolved;
  chrome.storage.local.set({ his_af_local_theme: theme }).catch(() => {});
  const density = localStorage.getItem('his_af_density') || 'normal';
  document.body.classList.toggle('is-compact', density === 'compact');

  $('themeSwitch')?.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === theme);
  });
  $('densitySwitch')?.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.density === density);
  });
  const clickMode = localStorage.getItem('his_af_combo_click') || 'run';
  $('comboClickSwitch')?.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.click === clickMode);
  });
}

systemDarkMq.addEventListener('change', () => {
  if ((localStorage.getItem('his_af_theme') || 'auto') === 'auto') applyDisplayPrefs();
});

let confirmResolver = null;

function askConfirm(title, message, okText = 'Xóa', okClass = 'btn-danger-solid') {
  closeAllPopovers();
  $('confirmTitle').textContent = T(title);
  $('confirmMsg').textContent = T(message);
  $('btnConfirmOk').textContent = T(okText);
  $('btnConfirmOk').className = `${okClass} btn-sm`;
  $('confirmModal').classList.remove('hidden');
  $('btnConfirmCancel').focus();

  return new Promise((resolve) => {
    confirmResolver = resolve;
  });
}

function closeConfirmModal(result) {
  if (!confirmResolver) return;
  const resolve = confirmResolver;
  confirmResolver = null;
  $('confirmModal').classList.add('hidden');
  resolve(Boolean(result));
}
// =========================================================================
// COMMAND BAR TÌM KIẾM (KÍNH LÚP + CTRL K + NÚT XÓA) & KÉO-THẢ
// =========================================================================

function initClearableSearchInputs() {
  ['comboSearchInput', 'searchInput', 'icdSearchInput', 'svcSearchInput', 'rxSearchInput'].forEach((id) => {
    const input = $(id);
    if (!input || input.parentElement?.classList.contains('search-wrap')) return;

    const wrap = document.createElement('div');
    wrap.className = 'search-wrap';
    input.parentNode.insertBefore(wrap, input);

    wrap.insertAdjacentHTML('beforeend', ICONS.search);
    wrap.appendChild(input);

    const kbd = document.createElement('kbd');
    kbd.className = 'search-kbd';
    kbd.textContent = 'Ctrl K';
    wrap.appendChild(kbd);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'search-clear hidden';
    btn.title = 'Xóa tìm kiếm';
    btn.innerHTML = ICONS.close;
    wrap.appendChild(btn);

    const syncUI = () => {
      const hasText = Boolean(input.value);
      btn.classList.toggle('hidden', !hasText);
      kbd.classList.toggle('hidden', hasText);
    };

    input.addEventListener('input', syncUI);
    btn.addEventListener('click', () => {
      input.value = '';
      syncUI();
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    });
    syncUI();
  });
}
function initPasswordInputs() {
  const pwdIds = ['authPassword', 'umPassword', 'cpOld', 'cpNew', 'cpConfirm'];

  pwdIds.forEach((id) => {
    const input = $(id);
    if (!input || input.parentElement?.classList.contains('pwd-wrap')) return;

    const wrap = document.createElement('div');
    wrap.className = 'pwd-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);

    const eyeBtn = document.createElement('button');
    eyeBtn.type = 'button';
    eyeBtn.className = 'pwd-eye';
    eyeBtn.tabIndex = -1;
    eyeBtn.title = 'Hiện mật khẩu';
    eyeBtn.innerHTML = ICONS.eye;
    wrap.appendChild(eyeBtn);

    const warnEl = document.createElement('div');
    warnEl.className = 'pwd-warn hidden';
    wrap.insertAdjacentElement('afterend', warnEl);

    eyeBtn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      eyeBtn.innerHTML = showing ? ICONS.eye : ICONS.eyeOff;
      eyeBtn.title = showing ? 'Hiện mật khẩu' : 'Ẩn mật khẩu';
      input.focus();
    });

    const updateWarn = (e) => {
      const capsOn = Boolean(e?.getModifierState && e.getModifierState('CapsLock'));
      const hasNonAscii = /[^\x20-\x7E]/.test(input.value || '');
      if (capsOn && hasNonAscii) {
        warnEl.textContent = 'Đang bật CapsLock và gõ có dấu tiếng Việt (tắt Unikey/bộ gõ).';
        warnEl.classList.remove('hidden');
      } else if (hasNonAscii) {
        warnEl.textContent = 'Phát hiện ký tự tiếng Việt có dấu — hãy tắt Unikey/bộ gõ.';
        warnEl.classList.remove('hidden');
      } else if (capsOn) {
        warnEl.textContent = 'Đang bật phím CapsLock.';
        warnEl.classList.remove('hidden');
      } else {
        warnEl.classList.add('hidden');
      }
    };

    input.addEventListener('keydown', updateWarn);
    input.addEventListener('keyup', updateWarn);
    input.addEventListener('input', updateWarn);
    input.addEventListener('blur', () => {
      if (!/[^\x20-\x7E]/.test(input.value || '')) warnEl.classList.add('hidden');
    });
  });

  // Cảnh báo nếu gõ tiếng Việt có dấu vào ô Tên đăng nhập
  const userInp = $('authUsername');
  if (userInp && !userInp.dataset.viWarnBound) {
    userInp.dataset.viWarnBound = '1';
    const userWarn = document.createElement('div');
    userWarn.className = 'pwd-warn hidden';
    userInp.insertAdjacentElement('afterend', userWarn);
    userInp.addEventListener('input', () => {
      const hasNonAscii = /[^\x20-\x7E]/.test(userInp.value || '');
      userWarn.textContent = 'Tên đăng nhập không chứa dấu tiếng Việt — hãy tắt Unikey/bộ gõ.';
      userWarn.classList.toggle('hidden', !hasNonAscii);
    });
  }
}

function resetPasswordInputs() {
  document.querySelectorAll('.pwd-wrap').forEach((wrap) => {
    const inp = wrap.querySelector('input');
    const btn = wrap.querySelector('.pwd-eye');
    if (inp) inp.type = 'password';
    if (btn) {
      btn.innerHTML = ICONS.eye;
      btn.title = 'Hiện mật khẩu';
    }
  });
  document.querySelectorAll('.pwd-warn').forEach((w) => w.classList.add('hidden'));
}
function clearSearchInput(id) {
  const inp = $(id);
  if (!inp) return;
  inp.value = '';
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.focus();
}

function focusActiveSearch() {
  if (settingsOpen) toggleSettings(false);
  let target = null;

  if (activeTab === 'quick' && !$('quickToolbar').classList.contains('hidden')) {
    target = $('comboSearchInput');
  } else if (activeTab === 'manage' && !$('manageHeader').classList.contains('hidden')) {
    if (activeSubTab === 'form') target = $('searchInput');
    else if (activeSubTab === 'icd') target = $('icdSearchInput');
    else if (activeSubTab === 'svc') target = $('svcSearchInput');
    else if (activeSubTab === 'rx') target = $('rxSearchInput');
  }

  if (target) {
    target.focus();
    target.select();
  }
}

function enableDragSort(container, itemSelector) {
  if (!container) return;
  let draggedItem = null;

  container.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest('.drag-handle');
    if (!handle) return;
    const item = handle.closest(itemSelector);
    if (item) item.draggable = true;
  });

  const resetDraggable = () => {
    container.querySelectorAll(itemSelector).forEach((el) => {
      el.draggable = false;
      el.classList.remove('dragging');
    });
  };

  container.addEventListener('pointerup', resetDraggable);

  container.addEventListener('dragstart', (e) => {
    const item = e.target.closest(itemSelector);
    if (!item || !item.draggable) {
      e.preventDefault();
      return;
    }
    draggedItem = item;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');
    requestAnimationFrame(() => item.classList.add('dragging'));
  });

  container.addEventListener('dragover', (e) => {
    if (!draggedItem) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const target = e.target.closest(itemSelector);
    if (!target || target === draggedItem || target.parentElement !== container) return;

    const rect = target.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    container.insertBefore(draggedItem, after ? target.nextElementSibling : target);
  });

  container.addEventListener('dragend', () => {
    draggedItem = null;
    resetDraggable();
  });
}
function enablePinnedComboDragSort(container) {
  if (!container) return;
  let draggedItem = null;

  container.addEventListener('dragstart', (e) => {
    if (document.body.classList.contains('is-locked')) {
      e.preventDefault();
      return;
    }
    const item = e.target.closest('.flat-row.is-pinned-draggable');
    if (!item || e.target.closest('.act-more, .act-preview')) {
      e.preventDefault();
      return;
    }
    closeAllPopovers();
    draggedItem = item;
    container.dataset.dragging = '1';
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', item.dataset.comboId || '');
    requestAnimationFrame(() => item.classList.add('dragging'));
  });

  container.addEventListener('dragover', (e) => {
    if (!draggedItem) return;
    const target = e.target.closest('.flat-row.is-pinned-draggable');
    if (!target || target === draggedItem || target.parentElement !== container) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const rect = target.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    container.insertBefore(draggedItem, after ? target.nextElementSibling : target);
  });

  container.addEventListener('drop', (e) => {
    if (draggedItem) e.preventDefault();
  });

  container.addEventListener('dragend', async () => {
    if (!draggedItem) return;
    draggedItem.classList.remove('dragging');
    draggedItem = null;
    setTimeout(() => {
      delete container.dataset.dragging;
    }, 60);

    const orderedIds = Array.from(container.querySelectorAll('.flat-row.is-pinned-draggable'))
      .map((el) => el.dataset.comboId)
      .filter(Boolean);
    if (orderedIds.length < 2) return;

    const orderedSet = new Set(orderedIds);
    const prevPinnedIds = combos.filter((c) => orderedSet.has(c.id)).map((c) => c.id);
    const changed =
      prevPinnedIds.length === orderedIds.length &&
      orderedIds.some((id, i) => prevPinnedIds[i] !== id);
    if (!changed) return;

    const byId = new Map(combos.map((c) => [c.id, c]));
    const reorderedPinned = orderedIds.map((id) => byId.get(id)).filter(Boolean);
    const others = combos.filter((c) => !orderedSet.has(c.id));
    combos = [...reorderedPinned, ...others];

    await saveCombos();
    setStatus('Đã cập nhật thứ tự kịch bản ghim (Alt+1..5).', 'ok');
  });
}
// =========================================================================
// POPOVER MENU DÙNG CHUNG
// =========================================================================

function closeAllPopovers() {
  $('rowMenu').classList.add('hidden');
  $('newComboMenu').classList.add('hidden');
  $('accountPopover')?.classList.add('hidden');
}

function positionPopover(menuEl, anchor) {
  menuEl.classList.remove('hidden');
  const mw = menuEl.offsetWidth || 174;
  const mh = menuEl.offsetHeight || 130;
  let left;
  let top;

  if (anchor && typeof anchor.clientX === 'number') {
    left = Math.max(8, Math.min(anchor.clientX, window.innerWidth - mw - 8));
    top = anchor.clientY + mh + 8 <= window.innerHeight ? anchor.clientY + 2 : Math.max(8, anchor.clientY - mh - 2);
  } else {
    const rect = anchor.getBoundingClientRect();
    left = Math.max(8, Math.min(rect.right - mw, window.innerWidth - mw - 8));
    top = rect.bottom + mh + 8 <= window.innerHeight ? rect.bottom + 5 : Math.max(8, rect.top - mh - 5);
  }

  menuEl.style.left = `${left}px`;
  menuEl.style.top = `${top}px`;
}

function openRowMenu(anchorEl, actions) {
  closeAllPopovers();
  const menu = $('rowMenu');
  menu.dataset.owner = '';
  menu.innerHTML = '';

  actions.forEach((act) => {
    if (act.sep) {
      const sep = document.createElement('div');
      sep.className = 'popover-sep';
      menu.appendChild(sep);
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    if (act.danger) btn.className = 'danger';
    btn.innerHTML = `${act.icon || ''}<span>${escapeHtml(act.label)}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAllPopovers();
      act.onClick();
    });
    menu.appendChild(btn);
  });

  positionPopover(menu, anchorEl);
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.popover, .act-more, #btnNewMenu, #btnComboSort, #btnManageSort, #headerSyncPill, #userFooterBar')) {
    closeAllPopovers();
  }
});

// =========================================================================
// ĐIỀU HƯỚNG: 2 TAB + CÀI ĐẶT 3 MỤC
// =========================================================================

function switchSettingsTab(stab) {
  if (stab === 'users' && currentUser?.role !== 'admin') stab = 'general';
  activeSettingsTab = stab;
  const titles = {
    general: 'Cài đặt chung',
    his: 'Kết nối ô HIS',
    data: 'Tài khoản & Đồng bộ',
    users: 'Quản lý tài khoản'
  };
  if ($('settingsModalTitle')) $('settingsModalTitle').textContent = titles[stab] || 'Cài đặt';

  $('settingsTabs').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.stab === stab);
  });
  $('stabGeneral').classList.toggle('hidden', stab !== 'general');
  $('stabHis').classList.toggle('hidden', stab !== 'his');
  $('stabData').classList.toggle('hidden', stab !== 'data');
  $('stabUsers')?.classList.toggle('hidden', stab !== 'users');
  if (stab === 'users') refreshUsersList();
}

function toggleSettings(forceState = null, targetSection = null) {
  closeAllPopovers();
  settingsOpen = forceState !== null ? Boolean(forceState) : !settingsOpen;

  $('btnOpenSettings')?.classList.toggle('active', settingsOpen);
  $('settingsView').classList.toggle('hidden', !settingsOpen);

  if (settingsOpen && targetSection) {
    if (['his', 'secHisIcd', 'secHisRx', 'secHisTab'].includes(targetSection)) switchSettingsTab('his');
    else if (targetSection === 'data') switchSettingsTab('data');
    else if (targetSection === 'users') switchSettingsTab('users');
    else if (targetSection === 'general') switchSettingsTab('general');
  } else if (settingsOpen) {
    switchSettingsTab(activeSettingsTab);
  }
}

function applyLockMode() {
  const isAdmin = currentUser?.role === 'admin';
  const adminForcedReadOnly = Boolean(currentUser && !isAdmin && !currentUser.canEdit);
  const locked = adminForcedReadOnly || localStorage.getItem('his_af_locked') === '1';

  document.body.classList.toggle('is-admin', isAdmin);
  document.body.classList.toggle('is-locked', locked);
  const hisFold = $('hisManualFold');
  const roleTag = isAdmin ? 'admin' : 'user';
  if (hisFold && hisFold.dataset.roleInit !== roleTag) {
    hisFold.dataset.roleInit = roleTag;
    hisFold.open = isAdmin;
  }
  const chk = $('chkReadOnly');
  if (chk) {
    chk.checked = locked;
    chk.disabled = adminForcedReadOnly;
    const desc = chk.closest('.set-row')?.querySelector('.set-row-desc');
    if (desc) {
      desc.textContent = adminForcedReadOnly
        ? 'Quản trị viên đã đặt tài khoản ở chế độ chỉ bấm chạy'
        : 'Ẩn nút thêm/sửa/xóa';
    }
  }

  if (locked && activeTab !== 'quick') {
    activeTab = 'quick';
    $('mainTabs').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === 'quick');
    });
    if (!settingsOpen) {
      $('tabQuick').classList.remove('hidden');
      $('tabManage').classList.add('hidden');
    }
  }
}

function switchTab(tab) {
  if (pickingState) stopPicking(true);
  closeAllPopovers();
  comboReturnDraft = null;
  activeTab = tab;
  if (settingsOpen) toggleSettings(false);

  $('mainTabs').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });

  $('tabQuick').classList.toggle('hidden', tab !== 'quick');
  $('tabManage').classList.toggle('hidden', tab !== 'manage');
}

function switchSubTab(sub) {
  if (pickingState) stopPicking(true);
  closeAllPopovers();
  activeSubTab = sub;

  $('subTabs').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.sub === sub);
  });

  $('formBar').classList.toggle('hidden', sub !== 'form');
  $('icdBar').classList.toggle('hidden', sub !== 'icd');
  $('svcBar').classList.toggle('hidden', sub !== 'svc');
  $('rxBar').classList.toggle('hidden', sub !== 'rx');

  $('subForm').classList.toggle('hidden', sub !== 'form');
  $('subIcd').classList.toggle('hidden', sub !== 'icd');
  $('subSvc').classList.toggle('hidden', sub !== 'svc');
  $('subRx').classList.toggle('hidden', sub !== 'rx');
  updateManageBadges();
  if (sub === 'form') renderList();
  else if (sub === 'icd') renderIcdList();
  else if (sub === 'svc') renderSvcList();
  else if (sub === 'rx') renderRxList();
}

function setRunBanner(active, text = '', source = null) {
  currentRunSource = active ? source : null;
  $('runBanner').classList.toggle('hidden', !active);
  if (text) $('runBannerText').textContent = T(text);
}

// =========================================================================
// ĐỒNG BỘ FIREBASE REALTIME DATABASE
// =========================================================================
function getGlobalMapEndpoint(cfg = syncCfg) {
  const base = String(cfg?.dbUrl || window.HisFirebaseSync.DEFAULT_DB_URL || '')
    .trim()
    .replace(/\/+$/, '');
  return base ? `${base}/his_global_map.json` : '';
}

function hasAnyHisMapping(icd = {}, rx = {}, cfg = {}, svc = {}) {
  return Boolean(
    Object.values(icd || {}).some((v) => String(v || '').trim()) ||
    Object.values(svc || {}).some((v) => String(v || '').trim()) ||
    Object.values(rx || {}).some((v) => String(v || '').trim()) ||
    String(cfg?.rxTabBtn || '').trim()
  );
}

function isHisCoreReady(icd = icdMap, rx = rxMap) {
  return Boolean(icd?.benhChinh?.trim() && rx?.thuoc?.trim() && rx?.btnChon?.trim());
}

function updateGlobalMapUI(state, text) {
  const dot = $('globalMapDot');
  const status = $('globalMapStatus');
  if (dot) dot.className = `dot ${state === 'idle' ? '' : state}`;
  if (status && text) status.textContent = T(text);
}

async function applyGlobalMapData(remoteMap, { mergeOnly = false } = {}) {
  if (!remoteMap || typeof remoteMap !== 'object') return false;

  const rIcd = remoteMap.icdMap && typeof remoteMap.icdMap === 'object' ? remoteMap.icdMap : {};
  const rSvc = remoteMap.svcMap && typeof remoteMap.svcMap === 'object' ? remoteMap.svcMap : {};
  const rRx = remoteMap.rxMap && typeof remoteMap.rxMap === 'object' ? remoteMap.rxMap : {};
  const rCfg = remoteMap.comboConfig && typeof remoteMap.comboConfig === 'object' ? remoteMap.comboConfig : {};

  if (mergeOnly) {
    let changed = false;
    Object.entries(rIcd).forEach(([k, v]) => {
      if (String(v || '').trim() && !String(icdMap[k] || '').trim()) {
        icdMap[k] = v;
        changed = true;
      }
    });
    Object.entries(rSvc).forEach(([k, v]) => {
      if (String(v || '').trim() && !String(svcMap[k] || '').trim()) {
        svcMap[k] = v;
        changed = true;
      }
    });
    Object.entries(rRx).forEach(([k, v]) => {
      if (String(v || '').trim() && !String(rxMap[k] || '').trim()) {
        rxMap[k] = v;
        changed = true;
      }
    });
    const userClearedTab = localStorage.getItem(RXTAB_CLEARED_KEY) === '1';
    if (!userClearedTab && String(rCfg.rxTabBtn || '').trim() && !String(comboConfig.rxTabBtn || '').trim()) {
      comboConfig.rxTabBtn = rCfg.rxTabBtn;
      changed = true;
    }
    if (!comboConfig.tabDelayMs && rCfg.tabDelayMs) {
      comboConfig.tabDelayMs = Number(rCfg.tabDelayMs) || 600;
      changed = true;
    }
    if (!changed) return false;
  } else {
    localStorage.removeItem(RXTAB_CLEARED_KEY);
    icdMap = { ...rIcd };
    svcMap = { ...rSvc };
    rxMap = { ...rRx };
    comboConfig = { rxTabBtn: '', tabDelayMs: 600, ...rCfg };
  }

  await chrome.storage.local.set({
    [STORAGE_KEYS.icdMap]: icdMap,
    [STORAGE_KEYS.svcMap]: svcMap,
    [STORAGE_KEYS.rxMap]: rxMap,
    [STORAGE_KEYS.comboConfig]: comboConfig
  });

  if (remoteMap.updatedAt) {
    localStorage.setItem(GLOBAL_MAP_TS_KEY, String(remoteMap.updatedAt));
  }

  renderHisMappings();
  return true;
}

async function pullGlobalMap({ force = false, showFeedback = false } = {}) {
  updateGlobalMapUI('warn', 'Đang kiểm tra bản chuẩn toàn viện...');
  try {
    const data = await window.HisFirebaseSync.pullGlobalMap(syncCfg);

    if (!data || !hasAnyHisMapping(data.icdMap, data.rxMap, data.comboConfig, data.svcMap)) {
      updateGlobalMapUI(
        'idle',
        hasAnyHisMapping(icdMap, rxMap, comboConfig, svcMap)
          ? 'Chưa có bản chung — bấm "Đặt làm chuẩn chung" để chia sẻ'
          : 'Chưa có bản chuẩn toàn viện trên mây'
      );
      if (showFeedback) setStatus('Chưa có bản nối HIS chung nào trên Firebase.', 'warn');
      return false;
    }

    const remoteTs = Number(data.updatedAt || 0);
    const applied = await applyGlobalMapData(data, { mergeOnly: !force });

    if (applied) {
      updateGlobalMapUI('ok', `Đã áp dụng bản chuẩn (${formatClock(remoteTs || Date.now())})`);
      if (showFeedback) setStatus('Đã tải và áp dụng bản nối HIS chuẩn toàn viện.', 'ok');
      return true;
    }

    updateGlobalMapUI('ok', `Đang dùng kết nối ổn định (${formatClock(remoteTs || Date.now())})`);
    if (showFeedback) setStatus('Máy này đang có đầy đủ kết nối.', 'ok');
    return false;
  } catch (err) {
    updateGlobalMapUI('err', 'Không tải được bản chuẩn (kiểm tra mạng)');
    if (showFeedback) setStatus(err.message || 'Lỗi tải bản nối HIS chung.', 'err');
    return false;
  }
}

async function pushGlobalMap() {
  if (!hasAnyHisMapping(icdMap, rxMap, comboConfig, svcMap)) {
    return setStatus('Chưa có ô HIS nào được nối để đặt làm chuẩn chung.', 'warn');
  }

  const ok = await askConfirm(
    'Đặt làm chuẩn toàn viện',
    'Chia sẻ toàn bộ cấu hình nối ô HIS hiện tại làm chuẩn dùng chung cho tất cả tài khoản và máy trạm?',
    'Đặt làm chuẩn'
  );
  if (!ok) return;

  updateGlobalMapUI('warn', 'Đang lưu bản chuẩn toàn viện...');
  try {
    const updatedAt = Date.now();
    await window.HisFirebaseSync.pushGlobalMap(
      {
        icdMap,
        svcMap,
        rxMap,
        comboConfig,
        updatedAt,
        updatedBy: currentUser?.username || 'admin'
      },
      syncCfg
    );

    localStorage.setItem(GLOBAL_MAP_TS_KEY, String(updatedAt));
    updateGlobalMapUI('ok', `Đã cập nhật chuẩn chung lúc ${formatClock(updatedAt)}`);
    setStatus('Đã đặt cấu hình nối HIS hiện tại làm chuẩn toàn viện.', 'ok');
  } catch (err) {
    updateGlobalMapUI('err', 'Lỗi đẩy bản chuẩn lên Firebase');
    setStatus(err.message || 'Không thể lưu bản nối HIS chung.', 'err');
  }
}
function getActiveSyncCfg() {
  if (inspectingUser) {
    return {
      ...syncCfg,
      enabled: true,
      workspace: inspectingUser.workspace || window.HisFirebaseSync.toShortUsername(inspectingUser.username || inspectingUser.uid)
    };
  }
  return syncCfg;
}

async function saveLocalStorageSafe(obj) {
  if (inspectingUser) return;
  await chrome.storage.local.set(obj);
}
function buildCloudPayload() {
  return {
    combos,
    templates,
    icdTemplates,
    svcTemplates,
    rxTemplates,
    uiPrefs: inspectingUser ? (inspectedUiPrefs || { comboView: 'list', floatingBar: false, fillMode: 'skip', overwriteIcdPhu: false }) : uiPrefs,
    catalog
  };
}

function updateSyncIndicator(state, detail = '') {
  const dot = $('headerSyncDot');
  const botDot = $('botSyncDot');
  const info = $('syncInfoText');
  const popDot = $('popSyncDot');
  const popStatus = $('popSyncStatus');
  const pill = $('headerSyncPill');
  const botBar = $('userFooterBar');

  const userName = currentUser?.displayName || currentUser?.username || 'Tài khoản';
  let dotClass = 'dot';
  let statusMsg = '';

  if (state === 'connected') {
    dotClass = 'dot ok';
    statusMsg = detail || `Đang đồng bộ (@${currentUser?.username || syncCfg.workspace})`;
  } else if (state === 'syncing' || state === 'connecting') {
    dotClass = 'dot warn';
    statusMsg = detail || 'Đang kết nối Firebase...';
  } else if (state === 'error') {
    dotClass = 'dot err';
    statusMsg = detail || 'Mất kết nối Firebase (đang thử lại)';
  } else {
    dotClass = 'dot';
    statusMsg = detail || 'Đang lưu cục bộ trên máy này';
  }

  statusMsg = T(statusMsg);
  if (dot) dot.className = dotClass;
  if (botDot) botDot.className = dotClass;
  if ($('dataSyncDot')) $('dataSyncDot').className = dotClass;
  if (info) info.textContent = statusMsg;
  if (popDot) popDot.className = dotClass;
  if (popStatus) popStatus.textContent = statusMsg;
  if (pill) pill.title = T(`Cài đặt & Đồng bộ · ${statusMsg}`);
  if (botBar) botBar.title = T(`${userName} · ${statusMsg} — Bấm để mở Cài đặt / Đăng xuất`);
}

function renderAllViews() {
  applyUiPrefs();
  renderHisMappings();
  renderComboList();
  renderList();
  renderIcdList();
  renderSvcList();
  renderRxList();
  renderCatalogDatalists();
  updateManageBadges();
}

async function applyRemoteState(remote, showToastStatus = false) {
  if (!remote) return;

  combos = remote.combos;
  templates = remote.templates;
  icdTemplates = remote.icdTemplates;
  svcTemplates = remote.svcTemplates || [];
  rxTemplates = remote.rxTemplates;
  catalog = {
    drugs: Array.isArray(remote.catalog?.drugs) ? remote.catalog.drugs : [],
    icds: Array.isArray(remote.catalog?.icds) ? remote.catalog.icds : [],
    services: Array.isArray(remote.catalog?.services) ? remote.catalog.services : []
  };

  if (inspectingUser) {
    inspectedUiPrefs = remote.uiPrefs || { comboView: 'list', floatingBar: false, fillMode: 'skip', overwriteIcdPhu: false };
    renderAllViews();
    updateSyncIndicator('connected', `Kho @${inspectingUser.username} · ${formatClock(remote._meta?.updatedAt)}`);
    if (showToastStatus) setStatus(`Đã đồng bộ kho của ${inspectingUser.displayName || inspectingUser.username}.`, 'ok');
    return;
  }

  uiPrefs = remote.uiPrefs;

  // Chỉ mượn kết nối cũ từ workspace nếu máy chưa có bản chuẩn toàn viện/cục bộ
  if (
    !hasAnyHisMapping(icdMap, rxMap, comboConfig, svcMap) &&
    hasAnyHisMapping(remote.icdMap, remote.rxMap, remote.comboConfig, remote.svcMap)
  ) {
    icdMap = remote.icdMap || {};
    svcMap = remote.svcMap || {};
    rxMap = remote.rxMap || {};
    comboConfig = { rxTabBtn: '', tabDelayMs: 600, ...(remote.comboConfig || {}) };
  }

  await chrome.storage.local.set({
    [STORAGE_KEYS.combos]: combos,
    [STORAGE_KEYS.comboConfig]: comboConfig,
    [STORAGE_KEYS.templates]: templates,
    [STORAGE_KEYS.icdTemplates]: icdTemplates,
    [STORAGE_KEYS.icdMap]: icdMap,
    [STORAGE_KEYS.svcTemplates]: svcTemplates,
    [STORAGE_KEYS.svcMap]: svcMap,
    [STORAGE_KEYS.rxTemplates]: rxTemplates,
    [STORAGE_KEYS.rxMap]: rxMap,
    [STORAGE_KEYS.uiPrefs]: uiPrefs,
    [STORAGE_KEYS.catalog]: catalog
  });

  renderAllViews();
  updateSyncIndicator('connected', `Đã nhận cập nhật lúc ${formatClock(remote._meta?.updatedAt)}`);
  if (showToastStatus) setStatus(`Đã đồng bộ mới nhất từ Firebase (${syncCfg.workspace}).`, 'ok');
}

async function pushToCloudNow(showFeedback = false) {
  const targetCfg = getActiveSyncCfg();
  if (!inspectingUser && !targetCfg.enabled && !showFeedback) return;
  if (currentUser && currentUser.role !== 'admin' && !currentUser.canEdit) {
    if (showFeedback) setStatus('Tài khoản ở chế độ Chỉ bấm chạy nên không ghi lên mây.', 'warn');
    return;
  }
  const ownerLabel = inspectingUser ? (inspectingUser.displayName || inspectingUser.username) : targetCfg.workspace;
  updateSyncIndicator('syncing', inspectingUser ? `Đang lưu kho của ${ownerLabel}...` : 'Đang lưu lên Firebase...');
  try {
    const meta = await window.HisFirebaseSync.push(buildCloudPayload(), targetCfg);
    updateSyncIndicator('connected', inspectingUser ? `Đã lưu kho ${ownerLabel} (${formatClock(meta.updatedAt)})` : `Đã lưu lên mây lúc ${formatClock(meta.updatedAt)}`);
    if (showFeedback) setStatus(`Đã đẩy dữ liệu lên Firebase (${ownerLabel}).`, 'ok');
  } catch (err) {
    updateSyncIndicator('error', err.message || 'Không đẩy được lên Firebase');
    if (showFeedback) setStatus(err.message || 'Lỗi khi đẩy dữ liệu lên Firebase.', 'err');
  }
}

function scheduleCloudPush() {
  if (!inspectingUser && !syncCfg.enabled) return;
  if (pushDebounceTimer) clearTimeout(pushDebounceTimer);
  pushDebounceTimer = setTimeout(() => {
    pushDebounceTimer = null;
    pushToCloudNow(false);
  }, 400);
}

async function initRealtimeSync() {
  window.HisFirebaseSync.unsubscribe();
  $('chkSyncEnabled').checked = Boolean(syncCfg.enabled);
  $('syncDbUrl').value = syncCfg.dbUrl;
  if ($('syncApiKey')) $('syncApiKey').value = syncCfg.apiKey || '';
  if (!syncCfg.enabled) {
    updateSyncIndicator('off');
    return;
  }

  updateSyncIndicator('connecting', 'Đang tải dữ liệu từ Firebase...');
  // Luôn kéo bản nối HIS chuẩn toàn viện trước (độc lập với Mã nhóm)
  await pullGlobalMap({ force: false, showFeedback: false });

  try {
    const remote = await window.HisFirebaseSync.pull(syncCfg);
    if (remote) await applyRemoteState(remote, false);
    else await pushToCloudNow(false);

    window.HisFirebaseSync.subscribe(
      syncCfg,
      (incoming) => applyRemoteState(incoming, true),
      (state) => updateSyncIndicator(state)
    );
  } catch (err) {
    updateSyncIndicator('error', err.message || 'Lỗi kết nối Firebase');
  }
}

// =========================================================================
// LƯU TRỮ CỤC BỘ & NGỮ CẢNH TRANG
// =========================================================================

async function loadAllData() {
  const data = await chrome.storage.local.get(Object.values(STORAGE_KEYS));

  templates = Array.isArray(data[STORAGE_KEYS.templates]) ? data[STORAGE_KEYS.templates] : [];

  icdTemplates = Array.isArray(data[STORAGE_KEYS.icdTemplates]) ? data[STORAGE_KEYS.icdTemplates] : [];

  icdMap =
    data[STORAGE_KEYS.icdMap] && typeof data[STORAGE_KEYS.icdMap] === 'object' && Object.keys(data[STORAGE_KEYS.icdMap]).length
      ? data[STORAGE_KEYS.icdMap]
      : { ...DEFAULT_HIS_MAP.icdMap };

  svcTemplates = Array.isArray(data[STORAGE_KEYS.svcTemplates]) ? data[STORAGE_KEYS.svcTemplates] : [];

  svcMap =
    data[STORAGE_KEYS.svcMap] && typeof data[STORAGE_KEYS.svcMap] === 'object' && Object.keys(data[STORAGE_KEYS.svcMap]).length
      ? data[STORAGE_KEYS.svcMap]
      : { ...DEFAULT_HIS_MAP.svcMap };

  rxTemplates = Array.isArray(data[STORAGE_KEYS.rxTemplates]) ? data[STORAGE_KEYS.rxTemplates] : [];

  rxMap =
    data[STORAGE_KEYS.rxMap] && typeof data[STORAGE_KEYS.rxMap] === 'object' && Object.keys(data[STORAGE_KEYS.rxMap]).length
      ? data[STORAGE_KEYS.rxMap]
      : { ...DEFAULT_HIS_MAP.rxMap };

  combos = Array.isArray(data[STORAGE_KEYS.combos]) ? data[STORAGE_KEYS.combos] : [];

  comboConfig =
    data[STORAGE_KEYS.comboConfig] && typeof data[STORAGE_KEYS.comboConfig] === 'object'
      ? { ...DEFAULT_HIS_MAP.comboConfig, ...data[STORAGE_KEYS.comboConfig] }
      : { ...DEFAULT_HIS_MAP.comboConfig };

  if (data[STORAGE_KEYS.uiPrefs] && typeof data[STORAGE_KEYS.uiPrefs] === 'object') {
    uiPrefs = { ...uiPrefs, ...data[STORAGE_KEYS.uiPrefs] };
  }

  if (data[STORAGE_KEYS.catalog] && typeof data[STORAGE_KEYS.catalog] === 'object') {
    catalog = {
      drugs: Array.isArray(data[STORAGE_KEYS.catalog].drugs) ? data[STORAGE_KEYS.catalog].drugs : [],
      icds: Array.isArray(data[STORAGE_KEYS.catalog].icds) ? data[STORAGE_KEYS.catalog].icds : [],
      services: Array.isArray(data[STORAGE_KEYS.catalog].services) ? data[STORAGE_KEYS.catalog].services : []
    };
  } else {
    catalog = { drugs: [], icds: [], services: [] };
  }

  await refreshCurrentContext();
  renderAllViews();

  syncCfg = await window.HisFirebaseSync.getSyncConfig();
  await initRealtimeSync();
  await syncRecBannerFromStorage();
  await refreshPrevRxCard();
  if (currentUser?.role === 'admin') {
    refreshAssignmentIndex({ includeUsersFetch: true }).catch(() => {});
  }
}

function applyUiPrefs() {
  const floatOn = Boolean(uiPrefs.floatingBar);
  const fSource = ['pinned', 'selected', 'all'].includes(uiPrefs.floatSource) ? uiPrefs.floatSource : 'pinned';
  const fOpen = uiPrefs.floatOpenMode === 'click' ? 'click' : 'hover';
  const fLayout = uiPrefs.floatLayout === 'grid' ? 'grid' : 'list';
  const fFade = uiPrefs.floatAutoFade !== false;
  const validFloatCount = (uiPrefs.floatComboIds || []).filter((id) => combos.some((c) => c.id === id)).length;

  $('chkFloatBar').checked = floatOn;
  $('floatBarSubOpts')?.classList.toggle('hidden', !floatOn);
  $('floatSourceSwitch')?.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.source === fSource);
  });
  $('floatPickRow')?.classList.toggle('hidden', fSource !== 'selected');
  if ($('floatPickSummary')) {
    $('floatPickSummary').textContent = validFloatCount
      ? `Đã chọn ${validFloatCount} kịch bản`
      : 'Chưa chọn kịch bản nào';
  }
  $('floatOpenModeSwitch')?.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.open === fOpen);
  });
  $('floatLayoutSwitch')?.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.layout === fLayout);
  });
  if ($('chkFloatAutoFade')) $('chkFloatAutoFade').checked = fFade;

  $('modeSwitch').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === uiPrefs.fillMode);
  });
  $('chkOverwriteIcdPhu').checked = Boolean(uiPrefs.overwriteIcdPhu);
  const ob = getOrderBlocksPref();
  $('orderBlocksSwitch')?.querySelectorAll('button[data-oblock]').forEach((b) => {
    b.classList.toggle('active', Boolean(ob[b.dataset.oblock]));
  });
  const sp = uiPrefs.speedMode || 'normal';
  $('speedSwitch')?.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.speed === sp);
  });
  applyLockMode();
}

async function saveUiPrefs() {
  await chrome.storage.local.set({ [STORAGE_KEYS.uiPrefs]: uiPrefs });
  applyUiPrefs();
  if (!inspectingUser) scheduleCloudPush();
}

async function saveCombos() {
  await saveLocalStorageSafe({ [STORAGE_KEYS.combos]: combos });
  renderComboList();
  updateManageBadges();
  scheduleCloudPush();
}

async function saveComboConfig() {
  localStorage.setItem(GLOBAL_MAP_TS_KEY, String(Date.now()));
  await chrome.storage.local.set({ [STORAGE_KEYS.comboConfig]: comboConfig });
  renderHisMappings();
  updateGlobalMapUI('warn', 'Có thay đổi cục bộ — bấm "Đặt làm chuẩn chung" nếu muốn chia sẻ');
}

async function saveTemplates() {
  await saveLocalStorageSafe({ [STORAGE_KEYS.templates]: templates });
  renderList();
  renderComboList();
  updateManageBadges();
  scheduleCloudPush();
}

async function saveIcdTemplates() {
  await saveLocalStorageSafe({ [STORAGE_KEYS.icdTemplates]: icdTemplates });
  renderIcdList();
  renderComboList();
  updateManageBadges();
  scheduleCloudPush();
}

async function saveIcdMap() {
  localStorage.setItem(GLOBAL_MAP_TS_KEY, String(Date.now()));
  await chrome.storage.local.set({ [STORAGE_KEYS.icdMap]: icdMap });
  renderHisMappings();
  updateGlobalMapUI('warn', 'Có thay đổi cục bộ — bấm "Đặt làm chuẩn chung" nếu muốn chia sẻ');
}

async function saveSvcTemplates() {
  await saveLocalStorageSafe({ [STORAGE_KEYS.svcTemplates]: svcTemplates });
  renderSvcList();
  renderComboList();
  updateManageBadges();
  scheduleCloudPush();
}

async function saveSvcMap() {
  localStorage.setItem(GLOBAL_MAP_TS_KEY, String(Date.now()));
  await chrome.storage.local.set({ [STORAGE_KEYS.svcMap]: svcMap });
  renderHisMappings();
  updateGlobalMapUI('warn', 'Có thay đổi cục bộ — bấm "Đặt làm chuẩn chung" nếu muốn chia sẻ');
}

async function saveRxTemplates() {
  await saveLocalStorageSafe({ [STORAGE_KEYS.rxTemplates]: rxTemplates });
  renderRxList();
  renderComboList();
  updateManageBadges();
  scheduleCloudPush();
}

async function saveRxMap() {
  localStorage.setItem(GLOBAL_MAP_TS_KEY, String(Date.now()));
  await chrome.storage.local.set({ [STORAGE_KEYS.rxMap]: rxMap });
  renderHisMappings();
  updateGlobalMapUI('warn', 'Có thay đổi cục bộ — bấm "Đặt làm chuẩn chung" nếu muốn chia sẻ');
}

async function refreshCurrentContext() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    currentContext = {
      url: (tab?.url || '').toLowerCase(),
      title: (tab?.title || '').toLowerCase()
    };
  } catch {
    currentContext = { url: '', title: '' };
  }
}

function isContextMatch(tpl) {
  const raw = (tpl.urlMatch || '').trim();
  if (!raw) return false;
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .some((tok) => currentContext.url.includes(tok) || currentContext.title.includes(tok));
}

function extractUrlHint(url) {
  try {
    const u = new URL(url);
    const pathPart = u.pathname && u.pathname !== '/' ? u.pathname : '';
    const hashPart = u.hash && u.hash.length > 1 ? u.hash.split('?')[0] : '';
    return `${pathPart}${hashPart}` || u.hostname;
  } catch {
    return '';
  }
}

chrome.tabs.onActivated.addListener(async () => {
  await refreshCurrentContext();
  renderList();
  refreshPrevRxCard();
});

chrome.tabs.onUpdated.addListener(async (_tabId, info, tab) => {
  if (tab.active && (info.url || info.title || info.status === 'complete')) {
    await refreshCurrentContext();
    renderList();
	refreshPrevRxCard();
  }
});

// =========================================================================
// GIAO TIẾP CONTENT SCRIPT (VERSION 8)
// =========================================================================

async function executeInAllFrames(action, payload = {}) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || /^(chrome|edge|about):/.test(tab.url || '')) {
    throw new Error('Hãy mở tab hệ thống HIS trước khi thực hiện.');
  }

  let target = { tabId: tab.id, allFrames: true };
  let checkRes = [];
  try {
    checkRes = await chrome.scripting.executeScript({
      target,
      func: () => window.__HIS_AUTOFILL__?.version === 36
    });
  } catch {
    target = { tabId: tab.id, allFrames: false };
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

  const results = await chrome.scripting.executeScript({
    target,
    func: (act, data) => window.__HIS_AUTOFILL__?.[act]?.(data),
    args: [action, payload]
  });

  return results.map((r) => r.result).filter(Boolean);
}

// =========================================================================
// CLICK-TO-PICK (ĐƠN, LIÊN HOÀN, NỐI NHANH) & PHÍM TẮT
// =========================================================================

async function stopPicking(silent = false) {
  const wasMulti = Boolean(pickingState?.multi);
  const wasWizard = pickingState?.kind === 'wizard';
  const pickedCount = pickingState?.count || 0;
  pickingState = null;
  $('pickerBanner').classList.add('hidden');
  $('btnSkipPick').classList.add('hidden');
  $('btnCancelPick').textContent = 'Hủy';
  try {
    await executeInAllFrames('stopPicker');
  } catch {}
  if (!silent) {
    setStatus(
      wasWizard
        ? `Đã kết thúc nối nhanh (${pickedCount} ô đã nối).`
        : wasMulti
        ? `Đã hoàn tất chấm liên hoàn (${pickedCount} ô mới).`
        : 'Đã hủy chọn ô.',
      (wasMulti || wasWizard) && pickedCount > 0 ? 'ok' : 'idle'
    );
  }
}

async function startPickTarget(nextState, targetName) {
  if (pickingState?.id && pickingState.id === nextState.id) {
    await stopPicking();
    return;
  }

  try {
    const isMulti = Boolean(nextState.multi);
    const isWizard = nextState.kind === 'wizard';
    await executeInAllFrames('startPicker', { multi: isMulti });
    pickingState = nextState;
    $('btnSkipPick').classList.toggle('hidden', !isWizard);
    $('btnCancelPick').textContent = isMulti ? 'Xong' : 'Hủy';

    if (isWizard) {
      const step = nextState.steps[nextState.stepIndex];
      $('pickerBannerText').textContent = `Bước ${nextState.stepIndex + 1}/${nextState.steps.length}: Bấm "${step.label}"`;
      setStatus(`Bấm trực tiếp vào "${step.label}" trên HIS (hoặc bấm Bỏ qua).`, 'idle');
    } else {
      $('pickerBannerText').textContent = isMulti
        ? 'Chấm liên hoàn: Click lần lượt các ô trên HIS (Esc để xong)'
        : `Đang chọn "${targetName}" — Bấm vào vị trí đó trên HIS`;
      setStatus(
        isMulti ? 'Bấm lần lượt các ô trên HIS, xong nhấn Esc.' : `Bấm trực tiếp vào ${targetName} trên HIS...`,
        'idle'
      );
    }

    $('pickerBanner').classList.remove('hidden');
  } catch (err) {
    pickingState = null;
    $('pickerBanner').classList.add('hidden');
    $('btnSkipPick').classList.add('hidden');
    setStatus(err.message || 'Không thể bật chế độ chọn ô.', 'err');
  }
}

function startGuidedSetup(groupKey) {
  const steps = WIZARD_PRESETS[groupKey];
  if (!steps?.length) return;
  startPickTarget(
    { id: `wizard_${groupKey}`, kind: 'wizard', multi: true, steps, stepIndex: 0, count: 0 },
    steps[0].label
  );
}

function advanceWizardStep(skipped = false) {
  if (pickingState?.kind !== 'wizard') return;
  pickingState.stepIndex += 1;

  if (pickingState.stepIndex >= pickingState.steps.length) {
    const totalDone = pickingState.count || 0;
    const totalSteps = pickingState.steps.length;
    stopPicking(true);
    setStatus(`Hoàn tất nối nhanh (${totalDone}/${totalSteps} ô).`, 'ok');
    return;
  }

  const next = pickingState.steps[pickingState.stepIndex];
  $('pickerBannerText').textContent = `Bước ${pickingState.stepIndex + 1}/${pickingState.steps.length}: Bấm "${next.label}"`;
  setStatus(`${skipped ? 'Đã bỏ qua.' : 'Đã nối ✓'} Tiếp theo: bấm "${next.label}".`, skipped ? 'idle' : 'ok');
}

async function testFieldGeneric(field, requireSelector = false) {
  if (requireSelector ? !field.selector?.trim() : !field.selector && !field.label) {
    return setStatus('Mục này chưa được kết nối với HIS.', 'warn');
  }
  try {
    const results = await executeInAllFrames('testField', field);
    const hit = results.find((r) => r.found);
    if (!hit) setStatus('Không tìm thấy phần tử này trên màn hình HIS đang mở.', 'err');
    else if (hit.via === 'selector') setStatus('Đã tìm thấy và đánh dấu trên HIS.', 'ok');
    else setStatus('Đã tìm thấy trên HIS theo tên nhãn.', 'warn');
  } catch (err) {
    setStatus(err.message || 'Lỗi kiểm tra ô.', 'err');
  }
}

document.addEventListener('keydown', (e) => {
  if (confirmResolver) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeConfirmModal(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      closeConfirmModal(true);
    }
    return;
  }
  if (!$('authOverlay').classList.contains('hidden')) return;
  if (!$('userModal').classList.contains('hidden')) {
    if (e.key === 'Escape') $('userModal').classList.add('hidden');
    return;
  }
  if (!$('assignModal').classList.contains('hidden')) {
    if (e.key === 'Escape') $('assignModal').classList.add('hidden');
    return;
  }
  if (!$('changePwdModal').classList.contains('hidden')) {
    if (e.key === 'Escape') $('changePwdModal').classList.add('hidden');
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      handleChangePassword();
    }
    return;
  }
  if (!$('comboPreviewModal').classList.contains('hidden')) {
    if (e.key === 'Escape') $('comboPreviewModal').classList.add('hidden');
    return;
  }
  if (!$('publishLibModal').classList.contains('hidden')) {
    if (e.key === 'Escape') $('publishLibModal').classList.add('hidden');
    return;
  }
  if (!$('libraryModal').classList.contains('hidden')) {
    if (e.key === 'Escape') $('libraryModal').classList.add('hidden');
    return;
  }
  if (!$('findReplaceModal').classList.contains('hidden')) {
    if (e.key === 'Escape') $('findReplaceModal').classList.add('hidden');
    return;
  }
  if (!$('floatCombosModal').classList.contains('hidden')) {
    if (e.key === 'Escape') $('floatCombosModal').classList.add('hidden');
    return;
  }
  if (e.key === 'Escape' && !$('accountPopover')?.classList.contains('hidden')) {
    closeAllPopovers();
    return;
  }
  if (e.key === 'Escape' && settingsOpen && !pickingState) {
    toggleSettings(false);
    return;
  }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    focusActiveSearch();
    return;
  }
  if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (inspectingUser) return;
  const match = /^Digit([1-5])$/.exec(e.code);
  if (!match) return;
  e.preventDefault();
  const idx = Number(match[1]) - 1;
  const targetCombo = getSortedCombos()[idx];
  if (targetCombo) {
    activeComboId = targetCombo.id;
    recordComboUsage(targetCombo.id);
	markComboSeen(targetCombo.id);
    renderComboList();
    chrome.runtime.sendMessage({ type: 'HIS_RUN_COMBO', comboId: targetCombo.id });
  } else {
    chrome.runtime.sendMessage({ type: 'HIS_RUN_COMBO', slotIndex: idx });
  }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'HIS_COMBO_STATUS') {
    setRunBanner(Boolean(msg.running), msg.msg || 'Đang chạy kịch bản...', 'combo');
    const finishedId = activeComboId || msg.comboId;
    const finishedCombo = finishedId ? combos.find((c) => c.id === finishedId) : null;
    const canUndoForm =
      !msg.running &&
      Boolean(finishedCombo?.formId || finishedCombo?.pullOrderProgress) &&
      (msg.state === 'ok' || msg.state === 'warn');

    if (msg.msg) setStatus(msg.msg, msg.state || 'idle', { showUndo: canUndoForm });

    if (msg.running && msg.comboId && activeComboId !== msg.comboId) {
      activeComboId = msg.comboId;
      recordComboUsage(msg.comboId);
      renderComboList();
    } else if (!msg.running && finishedId) {
      activeComboId = null;
      if (msg.state === 'ok') {
        doneComboId = finishedId;
        if (doneComboTimer) clearTimeout(doneComboTimer);
        doneComboTimer = setTimeout(() => {
          doneComboId = null;
          renderComboList();
        }, 1800);
      }
      renderComboList();
    }
    return;
  }
  if (msg?.type === 'HIS_ORDER_PULL_STATUS') {
    if (msg.msg) setStatus(msg.msg, msg.state || 'ok', { showUndo: Boolean(msg.showUndo) });
    return;
  }
  if (msg?.type === 'HIS_PREV_RX_UPDATED') {
    refreshPrevRxCard();
    return;
  }
  if (msg?.type === 'HIS_PICKER_RESULT' && pickingState) {
    const { selector, tableSelector, label, fieldType, currentValue } = msg.data || {};
    const state = pickingState;

    if (state.kind === 'fieldRow') {
      const { row } = state;
      row.querySelector('.f-selector').value = selector || '';
      if (fieldType && !['click', 'table'].includes(fieldType)) row.querySelector('.f-type').value = fieldType;
      if (label && !row.querySelector('.f-label').value.trim()) row.querySelector('.f-label').value = label;
      const valInput = row.querySelector('.f-value');
      if (!valInput.value.trim() && currentValue) valInput.value = currentValue;
	  autoResizeFieldTextarea(valInput);
      updateFieldRowMeta(row);
      stopPicking(true);
      setStatus(`Đã nối ô "${row.querySelector('.f-label').value || 'Mục mới'}".`, 'ok');
    } else if (state.kind === 'icdMap') {
      icdMap[state.key] = selector || '';
      saveIcdMap();
      stopPicking(true);
      setStatus(`Đã nối "${state.fieldLabel}".`, 'ok');
	} else if (state.kind === 'svcMap') {
	  svcMap[state.key] = state.key === 'svcTable' ? tableSelector || selector || '' : selector || '';
	  saveSvcMap();
	  stopPicking(true);
	  setStatus(`Đã nối "${state.fieldLabel}".`, 'ok');
    } else if (state.kind === 'rxMap') {
      rxMap[state.key] = state.key === 'rxTable' ? tableSelector || selector || '' : selector || '';
      saveRxMap();
      stopPicking(true);
      setStatus(`Đã nối "${state.fieldLabel}".`, 'ok');
    } else if (state.kind === 'comboTabBtn') {
      comboConfig.rxTabBtn = selector || '';
      if (comboConfig.rxTabBtn) localStorage.removeItem(RXTAB_CLEARED_KEY);
      saveComboConfig();
      stopPicking(true);
      setStatus('Đã nối nút chuyển sang tab Kê đơn.', 'ok');
    } else if (state.kind === 'multiField') {
      if (['click', 'table'].includes(fieldType)) {
        setStatus('Bỏ qua nút/bảng — hãy bấm vào ô nhập liệu trên HIS.', 'warn');
        return;
      }

      const rows = Array.from($('fieldsContainer').querySelectorAll('.field-item'));
      const duplicate = rows.find((r) => r.querySelector('.f-selector').value.trim() === selector);
      if (duplicate) {
        duplicate.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setStatus(`Ô "${label || selector}" đã có sẵn trong mẫu.`, 'warn');
        return;
      }

      const emptyFirst =
        rows.length === 1 &&
        !rows[0].querySelector('.f-selector').value.trim() &&
        !rows[0].querySelector('.f-label').value.trim() &&
        !rows[0].querySelector('.f-value').value.trim()
          ? rows[0]
          : null;

      if (emptyFirst) {
        emptyFirst.querySelector('.f-selector').value = selector || '';
        emptyFirst.querySelector('.f-label').value = label || '';
        emptyFirst.querySelector('.f-type').value = fieldType || 'text';
        emptyFirst.querySelector('.f-value').value = currentValue || '';
        autoResizeFieldTextarea(emptyFirst.querySelector('.f-value'));
		updateFieldRowMeta(emptyFirst);
      } else {
        addFieldRow({
          selector: selector || '',
          label: label || '',
          type: fieldType || 'text',
          value: currentValue || '',
          delayMs: 0
        });
      }

      state.count = (state.count || 0) + 1;
      $('pickerBannerText').textContent = `Chấm liên hoàn: đã thêm ${state.count} ô (Esc hoặc bấm Xong)`;
      $('fieldsContainer').lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      setStatus(`Đã thêm [#${state.count}] ${label || selector}`, 'ok');
    } else if (state.kind === 'wizard') {
      const step = state.steps[state.stepIndex];
      if (!step) return;
      if (step.target === 'icd') {
		icdMap[step.key] = selector || '';
		saveIcdMap();
	  } else if (step.target === 'svc') {
		svcMap[step.key] = step.key === 'svcTable' ? tableSelector || selector || '' : selector || '';
		saveSvcMap();
	  } else {
		rxMap[step.key] = step.key === 'rxTable' ? tableSelector || selector || '' : selector || '';
		saveRxMap();
	  }
      state.count = (state.count || 0) + 1;
      advanceWizardStep(false);
    }
  } else if (msg?.type === 'HIS_PICKER_CANCEL') {
    stopPicking();
  }
});

// =========================================================================
// SỔ TAY THUỐC & ICD TỰ HỌC
// =========================================================================

async function saveCatalog() {
  await saveLocalStorageSafe({ [STORAGE_KEYS.catalog]: catalog });
  renderCatalogDatalists();
  scheduleCloudPush();
}

function learnDrugs(drugList = []) {
  let changed = false;
  drugList.forEach((d) => {
    const code = String(d?.thuoc || '').trim();
    if (!code) return;
    const key = code.toLowerCase();
    const idx = catalog.drugs.findIndex((x) => String(x.thuoc || '').toLowerCase() === key);
    const prev = idx >= 0 ? catalog.drugs[idx] : {};
    const entry = {
      thuoc: code,
      tenThuoc: d.tenThuoc || prev.tenThuoc || '',
      kho: d.kho || prev.kho || '',
      soLuong: d.soLuong || prev.soLuong || '',
      lieuLan: d.lieuLan || prev.lieuLan || '',
      soLan: d.soLan || prev.soLan || '',
      soNgay: d.soNgay || prev.soNgay || '',
      lieuDung: d.lieuDung || prev.lieuDung || '',
      cachDung: d.cachDung || prev.cachDung || ''
    };
    if (idx >= 0) catalog.drugs[idx] = entry;
    else catalog.drugs.unshift(entry);
    changed = true;
  });
  if (changed) {
    catalog.drugs = catalog.drugs.slice(0, 400);
    saveCatalog();
  }
}

function learnIcds(benhChinh = '', benhPhu = '', labelsMap = {}) {
  const rawCodes = [benhChinh, ...String(benhPhu || '').split(/[;,\n]+/)]
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  if (!rawCodes.length) return;

  let changed = false;
  rawCodes.forEach((code) => {
    const key = code.toUpperCase();
    const idx = catalog.icds.findIndex((x) => String(x.code || '').toUpperCase() === key);
    const name = labelsMap[key] || labelsMap[code] || (idx >= 0 ? catalog.icds[idx].name : '') || '';
    if (idx >= 0) {
      if (name && !catalog.icds[idx].name) {
        catalog.icds[idx].name = name;
        changed = true;
      }
    } else {
      catalog.icds.unshift({ code, name });
      changed = true;
    }
  });
  if (changed) {
    catalog.icds = catalog.icds.slice(0, 400);
    saveCatalog();
  }
}
function learnServices(svcList = []) {
  if (!Array.isArray(catalog.services)) catalog.services = [];
  let changed = false;
  svcList.forEach((s) => {
    const code = String(s?.dichVu || '').trim();
    if (!code) return;
    const key = code.toLowerCase();
    const idx = catalog.services.findIndex((x) => String(x.dichVu || '').toLowerCase() === key);
    const prev = idx >= 0 ? catalog.services[idx] : {};
    const entry = {
      dichVu: code,
      tenDichVu: s.tenDichVu || prev.tenDichVu || '',
      doiTuong: s.doiTuong || prev.doiTuong || '',
      chiTiet: s.chiTiet || prev.chiTiet || '',
      soLuong: s.soLuong || prev.soLuong || '1',
      noiThucHien: s.noiThucHien || prev.noiThucHien || ''
    };
    if (idx >= 0) catalog.services[idx] = entry;
    else catalog.services.unshift(entry);
    changed = true;
  });
  if (changed) {
    catalog.services = catalog.services.slice(0, 400);
    saveCatalog();
  }
}
function renderCatalogDatalists() {
  $('dlIcdCatalog').innerHTML = catalog.icds
    .map((i) => `<option value="${escapeAttr(i.code)}" label="${escapeAttr(i.name || i.code)}"></option>`)
    .join('');

  $('dlDrugCatalog').innerHTML = catalog.drugs
    .map((d) => {
      const meta = [
        d.tenThuoc && d.tenThuoc !== d.thuoc ? d.tenThuoc : '',
        d.kho ? `Kho ${d.kho}` : '',
        d.soLuong ? `SL ${d.soLuong}` : ''
      ]
        .filter(Boolean)
        .join(' · ');
      return `<option value="${escapeAttr(d.thuoc)}" label="${escapeAttr(meta || d.thuoc)}"></option>`;
    })
    .join('');
  if ($('dlSvcCatalog')) {
    $('dlSvcCatalog').innerHTML = (catalog.services || [])
      .map((s) => {
        const meta = [
          s.tenDichVu && s.tenDichVu !== s.dichVu ? s.tenDichVu : '',
          s.doiTuong || '',
          s.noiThucHien || ''
        ]
          .filter(Boolean)
          .join(' · ');
        return `<option value="${escapeAttr(s.dichVu)}" label="${escapeAttr(meta || s.dichVu)}"></option>`;
      })
      .join('');
  }
  updateMultiIcdDatalist('');
}

function updateMultiIcdDatalist(currentText) {
  const raw = String(currentText || '');
  const lastComma = raw.lastIndexOf(',');
  const prefix = lastComma >= 0 ? `${raw.slice(0, lastComma + 1).trim()} ` : '';
  const existing = new Set(raw.split(/[;,\n]+/).map((s) => s.trim().toUpperCase()).filter(Boolean));

  $('dlIcdPhuCatalog').innerHTML = catalog.icds
    .filter((i) => !existing.has(String(i.code || '').toUpperCase()))
    .map((i) => `<option value="${escapeAttr(prefix + i.code)}" label="${escapeAttr(i.name || i.code)}"></option>`)
    .join('');
}

// =========================================================================
// LIVE RECORDER XUYÊN TAB
// =========================================================================

function updateRecBannerUI(session) {
  const active = Boolean(session?.active);
  $('recBanner').classList.toggle('hidden', !active);
  if (!active) return;

  const fCount = session.fields?.length || 0;
  const sCount = session.services?.length || 0;
  const dCount = session.drugs?.length || 0;
  const hasIcd = Boolean(session.icd?.benhChinh || session.icd?.benhPhu);
  const icdText = hasIcd ? ` · ICD ${session.icd.benhChinh || 'phụ'}` : '';
  const svcText = sCount > 0 ? ` · ${sCount} DV` : '';
  $('recBannerText').textContent = `Đang ghi: ${fCount} mục${icdText}${svcText} · ${dCount} thuốc`;
}

async function syncRecBannerFromStorage() {
  const data = await chrome.storage.local.get(STORAGE_KEYS.recSession);
  updateRecBannerUI(data[STORAGE_KEYS.recSession] || null);
}

async function startLiveRec() {
  closeAllPopovers();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || /^(chrome|edge|about):/.test(tab.url || '')) {
    return setStatus('Hãy mở tab hệ thống HIS trước khi bấm Ghi ca.', 'err');
  }
  chrome.runtime.sendMessage({ type: 'HIS_REC_START', tabId: tab.id }, (resp) => {
    if (resp?.ok) {
      updateRecBannerUI(resp.session);
      setStatus('Đang ghi ca khám... Hãy khám, chọn ICD và kê đơn bình thường.', 'idle');
    } else if (resp?.msg) {
      setStatus(resp.msg, 'warn');
    }
  });
}

async function stopLiveRecAndReview() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.runtime.sendMessage({ type: 'HIS_REC_STOP', tabId: tab?.id }, (resp) => {
    updateRecBannerUI(null);
    const s = resp?.session;
    const hasData =
      s && (s.fields?.length || s.services?.length || s.drugs?.length || s.icd?.benhChinh || s.icd?.benhPhu);
    if (!hasData) return setStatus('Chưa ghi nhận thao tác nào trên HIS.', 'warn');

    if (s.services?.length) learnServices(s.services);
    if (s.drugs?.length) learnDrugs(s.drugs);
    if (s.icd?.benhChinh || s.icd?.benhPhu) learnIcds(s.icd.benhChinh, s.icd.benhPhu, s.icd.labels || {});

    const recCode = (s.icd?.benhChinh || '').trim();
    const recLabels = s.icd?.labels || {};
    const recName = cleanIcdDiseaseName(recLabels[recCode.toUpperCase()] || recLabels[recCode] || '', recCode);

    capturedCaseDraft = {
      urlMatch: extractUrlHint(s.url || tab?.url || ''),
      formFields: s.fields || [],
      icd:
        s.icd?.benhChinh || s.icd?.benhPhu
          ? { benhChinh: s.icd.benhChinh || '', benhPhu: s.icd.benhPhu || '', benhChinhName: recName }
          : null,
      svc: s.services?.length
        ? { services: s.services.map(({ _ts, ...clean }) => clean) }
        : null,
      rx: s.drugs?.length
        ? {
            drugs: s.drugs.map(({ _ts, ...clean }) => clean),
            loiDan: s.loiDan || '',
            defaultKho: s.defaultKho || s.drugs[0]?.kho || ''
          }
        : null
    };

    const suggestedRecName = resolveSuggestedCaseName(capturedCaseDraft.icd, 'Ca khám vừa ghi', recLabels);
    switchTab('quick');
    openCaseCaptureView(suggestedRecName);
    setStatus('Đã dừng ghi. Đặt tên mặt bệnh rồi bấm Lưu.', 'ok');
  });
}

async function cancelLiveRec() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.runtime.sendMessage({ type: 'HIS_REC_CANCEL', tabId: tab?.id }, () => {
    updateRecBannerUI(null);
    setStatus('Đã hủy phiên ghi ca khám.', 'idle');
  });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes[STORAGE_KEYS.recSession]) {
    updateRecBannerUI(changes[STORAGE_KEYS.recSession].newValue || null);
  }
  if (changes[STORAGE_KEYS.icdMap]?.newValue) {
    icdMap = changes[STORAGE_KEYS.icdMap].newValue;
    renderHisMappings();
  }
  if (changes[STORAGE_KEYS.svcMap]?.newValue) {
    svcMap = changes[STORAGE_KEYS.svcMap].newValue;
    renderHisMappings();
  }
  if (changes[STORAGE_KEYS.rxMap]?.newValue) {
    rxMap = changes[STORAGE_KEYS.rxMap].newValue;
    renderHisMappings();
  }
  if (changes[STORAGE_KEYS.uiPrefs]?.newValue) {
    uiPrefs = { ...uiPrefs, ...changes[STORAGE_KEYS.uiPrefs].newValue };
    applyUiPrefs();
  }
});
function cleanIcdDiseaseName(rawText, code = '') {
  let text = String(rawText || '')
    .replace(/^[\s×✕✖]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';

  if (code) {
    const escaped = String(code).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(`^[\\[\\(]?\\s*${escaped}\\s*[\\]\\)]?\\s*[-–—:|\\/]?\\s*`, 'i'), '').trim();
  }
  text = text.replace(/^[\[\(]?\s*[A-Z]\d{2}(?:\.\d{1,3})?\s*[\]\)]?\s*[-–—:|\/]\s*/i, '').trim();

  if (!text || text.toUpperCase() === String(code || '').trim().toUpperCase()) return '';
  if (/^(chọn|--|\.\.\.)/i.test(text)) return '';
  return text.slice(0, 64);
}

async function readPrimaryIcdLabel(tabId, selector) {
  if (!tabId || !selector) return '';
  try {
    const res = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: (sel) => {
        try {
          const el = document.querySelector(sel);
          if (!el) return '';

          const readContainer = (box) => {
            if (!box) return '';
            const chosen = box.querySelector('.select2-chosen');
            if (chosen && !chosen.closest('.select2-default')) {
              return (chosen.textContent || '').trim();
            }
            const rendered = box.querySelector('.select2-selection__rendered');
            if (rendered) {
              const clone = rendered.cloneNode(true);
              clone.querySelectorAll('.select2-selection__clear, .select2-selection__placeholder').forEach((n) => n.remove());
              return (clone.textContent || '').trim();
            }
            return '';
          };

          if (el.classList?.contains('select2-container')) return readContainer(el);

          const s2v3 = el.id ? document.getElementById(`s2id_${el.id}`) : null;
          if (s2v3) {
            const t = readContainer(s2v3);
            if (t) return t;
          }

          const s2v4 = el.nextElementSibling?.classList?.contains('select2-container')
            ? el.nextElementSibling
            : el.parentElement?.querySelector('.select2-container');
          if (s2v4) {
            const t = readContainer(s2v4);
            if (t) return t;
          }

          if (el.tagName === 'SELECT' && el.selectedIndex >= 0) {
            return (el.options[el.selectedIndex]?.textContent || '').trim();
          }
          return (el.value || el.textContent || '').trim();
        } catch {
          return '';
        }
      },
      args: [selector]
    });
    return res.map((r) => r.result).find((t) => t && t.trim()) || '';
  } catch {
    return '';
  }
}

function resolveSuggestedCaseName(icdObj, tabTitle = '', labelsMap = {}) {
  const code = String(icdObj?.benhChinh || '').trim();
  if (code) {
    const upper = code.toUpperCase();
    const fromCatalog = catalog.icds.find((x) => String(x.code || '').toUpperCase() === upper)?.name || '';
    const candidates = [icdObj?.benhChinhName, labelsMap[upper], labelsMap[code], fromCatalog];
    for (const raw of candidates) {
      const cleaned = cleanIcdDiseaseName(raw, code);
      if (cleaned) return cleaned;
    }
    return `Ca khám ${code}`;
  }
  return (tabTitle || 'Ca khám mới').slice(0, 42);
}
// =========================================================================
// TAB 1: CHẠY NHANH (KỊCH BẢN)
// =========================================================================

async function runCaptureCase(targetCombo = null) {
  closeAllPopovers();
  const isUpdating = Boolean(targetCombo?.id);
  setStatus(
    isUpdating
      ? `Đang quét màn hình HIS để cập nhật "${targetCombo.name}"...`
      : 'Đang chụp Biểu mẫu, Mã bệnh, Dịch vụ và Toa thuốc trên HIS...',
    'idle'
  );

  try {
    await refreshCurrentContext();
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const excludeSelectors = [
      icdMap.benhChinh,
      icdMap.benhPhu,
      svcMap.doiTuong,
      svcMap.dichVu,
      svcMap.chiTiet,
      svcMap.soLuong,
      svcMap.noiThucHien,
      rxMap.kho,
      rxMap.thuoc,
      rxMap.soLuong,
      rxMap.lieuLan,
      rxMap.soLan,
      rxMap.soNgay,
      rxMap.lieuDung,
      rxMap.cachDung,
      rxMap.loiDan
    ].filter(Boolean);

    const [formRes, icdRes, svcRes, rxRes, rawIcdLabel] = await Promise.all([
      executeInAllFrames('captureForm', { excludeSelectors }),
      icdMap.benhChinh || icdMap.benhPhu ? executeInAllFrames('captureDiagnosis', { map: icdMap }) : Promise.resolve([]),
      executeInAllFrames('captureServices', { map: svcMap }),
      executeInAllFrames('capturePrescription', { map: rxMap }),
      icdMap.benhChinh && tab?.id ? readPrimaryIcdLabel(tab.id, icdMap.benhChinh) : Promise.resolve('')
    ]);

    const formFields = formRes.flatMap((r) => r.fields || []);
    const icdHit = icdRes.find((r) => r.matchedFrame && (r.benhChinh || r.benhPhu)) || null;
    const svcHit = svcRes.find((r) => r.matchedFrame && r.services?.length > 0) || null;
    const rxHit = rxRes.find((r) => r.matchedFrame && r.drugs?.length > 0) || null;

    if (!formFields.length && !icdHit && !svcHit && !rxHit) {
      return setStatus('Chưa phát hiện dữ liệu khám, mã bệnh, dịch vụ hay toa thuốc trên màn hình HIS này.', 'warn');
    }

    const benhChinhName = icdHit?.benhChinh ? cleanIcdDiseaseName(rawIcdLabel, icdHit.benhChinh) : '';

    capturedCaseDraft = {
      targetComboId: isUpdating ? targetCombo.id : null,
      urlMatch: extractUrlHint(tab?.url || ''),
      formFields,
      icd: icdHit ? { benhChinh: icdHit.benhChinh || '', benhPhu: icdHit.benhPhu || '', benhChinhName } : null,
      svc: svcHit ? { services: svcHit.services } : null,
      rx: rxHit
        ? { drugs: rxHit.drugs, loiDan: rxHit.loiDan || '', defaultKho: rxHit.defaultKho || rxHit.drugs[0]?.kho || '' }
        : null
    };

    const suggested = isUpdating
      ? targetCombo.name
      : resolveSuggestedCaseName(capturedCaseDraft.icd, tab?.title || 'Ca khám mới');

    openCaseCaptureView(suggested);
    setStatus(
      isUpdating
        ? 'Bỏ bớt mục không cần bằng nút × rồi bấm Cập nhật.'
        : 'Đã chụp xong. Gạch bỏ mục không cần (×) rồi bấm Lưu.',
      'ok'
    );
  } catch (err) {
    setStatus(err.message || 'Không thể chụp ca khám trên HIS.', 'err');
  }
}

function renderCaseCaptureParts(isInitial = false) {
  if (!capturedCaseDraft) return;
  const { formFields, icd, svc, rx, targetComboId } = capturedCaseDraft;
  const existingCombo = targetComboId ? combos.find((c) => c.id === targetComboId) : null;

  // 1. Biểu mẫu (cho phép bấm × loại từng ô)
  const hasForm = formFields.length > 0;
  if (isInitial) $('caseChkForm').checked = hasForm;
  else if (!hasForm) $('caseChkForm').checked = false;
  $('caseChkForm').disabled = !hasForm;
  $('casePartForm').classList.toggle('disabled', !hasForm);
  $('caseFormMeta').textContent = hasForm ? `${formFields.length} mục` : existingCombo?.formId ? 'Giữ cũ' : 'Trống';
  $('caseFormMeta').className = `state-text ${hasForm ? 'ok' : ''}`;

  const formBox = $('caseFormPreview');
  formBox.innerHTML = '';
  if (!hasForm) {
    formBox.innerHTML = '<div style="padding:2px 6px;">Không có mục biểu mẫu nào</div>';
  } else {
    formFields.forEach((f, idx) => {
      const item = document.createElement('div');
      item.className = 'case-preview-item';
      const label = f.label || f.selector;
      const valPreview = String(f.value || '').replace(/\s+/g, ' ').slice(0, 36);
      item.innerHTML = `
        <span class="case-preview-text" title="${escapeAttr(`${label}: ${f.value}`)}">
          <strong>${escapeHtml(label)}</strong>: ${escapeHtml(valPreview)}
        </span>
        <button type="button" class="icon-btn sm danger c-rm" title="Bỏ ô này khỏi mẫu">${ICONS.close}</button>
      `;
      item.querySelector('.c-rm').addEventListener('click', () => {
        capturedCaseDraft.formFields.splice(idx, 1);
        renderCaseCaptureParts(false);
      });
      formBox.appendChild(item);
    });
  }

  // 2. Mã bệnh ICD10
  const hasIcd = Boolean(icd && (icd.benhChinh || icd.benhPhu));
  if (isInitial) $('caseChkIcd').checked = hasIcd;
  else if (!hasIcd) $('caseChkIcd').checked = false;
  $('caseChkIcd').disabled = !hasIcd;
  $('casePartIcd').classList.toggle('disabled', !hasIcd);
  $('caseIcdMeta').textContent = hasIcd ? 'Đã quét' : existingCombo?.icdId ? 'Giữ cũ' : icdMap.benhChinh ? 'Trống' : 'Chưa nối ô';
  $('caseIcdMeta').className = `state-text ${hasIcd ? 'ok' : ''}`;
  $('caseIcdPreview').innerHTML = hasIcd
    ? `<div style="padding:2px 6px;">Chính: <strong style="color:var(--text-2);">${escapeHtml(icd.benhChinh || '—')}</strong>${icd.benhChinhName ? ` (${escapeHtml(icd.benhChinhName)})` : ''}${icd.benhPhu ? ` · Phụ: ${escapeHtml(icd.benhPhu)}` : ''}</div>`
    : '<div style="padding:2px 6px;">Không thấy mã bệnh</div>';

  // 3. Chỉ định dịch vụ (cho phép bấm × loại từng dịch vụ)
  const services = svc?.services || [];
  const hasSvc = services.length > 0;
  if (isInitial) $('caseChkSvc').checked = hasSvc;
  else if (!hasSvc) $('caseChkSvc').checked = false;
  $('caseChkSvc').disabled = !hasSvc;
  $('casePartSvc').classList.toggle('disabled', !hasSvc);
  $('caseSvcMeta').textContent = hasSvc ? `${services.length} DV` : existingCombo?.svcId ? 'Giữ cũ' : 'Trống';
  $('caseSvcMeta').className = `state-text ${hasSvc ? 'ok' : ''}`;

  const svcBox = $('caseSvcPreview');
  svcBox.innerHTML = '';
  if (!hasSvc) {
    svcBox.innerHTML = '<div style="padding:2px 6px;">Không có dịch vụ nào</div>';
  } else {
    services.forEach((s, idx) => {
      const item = document.createElement('div');
      item.className = 'case-preview-item';
      const title = s.tenDichVu && s.tenDichVu !== s.dichVu ? s.tenDichVu : s.dichVu;
      const meta = [s.doiTuong, s.soLuong && s.soLuong !== '1' ? `SL ${s.soLuong}` : ''].filter(Boolean).join(' · ');
      item.innerHTML = `
        <span class="case-preview-text" title="${escapeAttr(`${s.dichVu} — ${title}`)}">
          <strong>${escapeHtml(title)}</strong>${meta ? ` (${escapeHtml(meta)})` : ''}
        </span>
        <button type="button" class="icon-btn sm danger c-rm" title="Bỏ dịch vụ này">${ICONS.close}</button>
      `;
      item.querySelector('.c-rm').addEventListener('click', () => {
        capturedCaseDraft.svc.services.splice(idx, 1);
        renderCaseCaptureParts(false);
      });
      svcBox.appendChild(item);
    });
  }

  // 4. Toa thuốc (cho phép bấm × loại từng thuốc)
  const drugs = rx?.drugs || [];
  const hasRx = drugs.length > 0;
  if (isInitial) $('caseChkRx').checked = hasRx;
  else if (!hasRx) $('caseChkRx').checked = false;
  $('caseChkRx').disabled = !hasRx;
  $('casePartRx').classList.toggle('disabled', !hasRx);
  $('caseRxMeta').textContent = hasRx ? `${drugs.length} thuốc` : existingCombo?.rxId ? 'Giữ cũ' : 'Trống';
  $('caseRxMeta').className = `state-text ${hasRx ? 'ok' : ''}`;

  const rxBox = $('caseRxPreview');
  rxBox.innerHTML = '';
  if (!hasRx) {
    rxBox.innerHTML = '<div style="padding:2px 6px;">Không có thuốc nào</div>';
  } else {
    drugs.forEach((d, idx) => {
      const item = document.createElement('div');
      item.className = 'case-preview-item';
      const qtyPart = d.soLuong ? ` (SL ${d.soLuong}${d.soNgay ? ` · ${d.soNgay}ng` : ''})` : '';
      item.innerHTML = `
        <span class="case-preview-text" title="${escapeAttr(`${d.thuoc}${qtyPart}`)}">
          <strong>${escapeHtml(d.thuoc)}</strong>${escapeHtml(qtyPart)}
        </span>
        <button type="button" class="icon-btn sm danger c-rm" title="Bỏ thuốc này khỏi đơn">${ICONS.close}</button>
      `;
      item.querySelector('.c-rm').addEventListener('click', () => {
        capturedCaseDraft.rx.drugs.splice(idx, 1);
        renderCaseCaptureParts(false);
      });
      rxBox.appendChild(item);
    });
  }
}

function openCaseCaptureView(suggestedName) {
  const existingCombo = capturedCaseDraft?.targetComboId
    ? combos.find((c) => c.id === capturedCaseDraft.targetComboId)
    : null;

  if ($('caseCaptureTitle')) {
    $('caseCaptureTitle').textContent = existingCombo ? 'Cập nhật kịch bản từ HIS' : 'Lưu ca khám thành Kịch bản';
  }
  $('btnCaseSave').textContent = existingCombo ? 'Cập nhật' : 'Lưu Kịch bản';
  $('caseName').value = suggestedName;
  $('caseChkPin').checked = existingCombo ? Boolean(existingCombo.pinned) : true;

  renderCaseCaptureParts(true);

  $('quickToolbar').classList.add('hidden');
  $('comboList').classList.add('hidden');
  $('comboEditorView').classList.add('hidden');
  $('caseCaptureView').classList.remove('hidden');
}

function closeCaseCaptureView() {
  capturedCaseDraft = null;
  $('caseCaptureView').classList.add('hidden');
  $('quickToolbar').classList.remove('hidden');
  $('comboList').classList.remove('hidden');
}

async function handleCaseSave() {
  if (!capturedCaseDraft) return;
  const name = $('caseName').value.trim();
  if (!name) return setStatus('Hãy đặt tên cho kịch bản.', 'err');

  const keepForm = $('caseChkForm').checked && capturedCaseDraft.formFields.length > 0;
  const keepIcd = $('caseChkIcd').checked && Boolean(capturedCaseDraft.icd);
  const keepSvc = $('caseChkSvc').checked && Boolean(capturedCaseDraft.svc?.services?.length);
  const keepRx = $('caseChkRx').checked && Boolean(capturedCaseDraft.rx?.drugs?.length);
  if (!keepForm && !keepIcd && !keepSvc && !keepRx) return setStatus('Cần chọn ít nhất 1 phần để lưu.', 'err');

  const ts = Date.now();
  const existingCombo = capturedCaseDraft.targetComboId
    ? combos.find((c) => c.id === capturedCaseDraft.targetComboId)
    : null;

  let formId = existingCombo?.formId || '';
  let icdId = existingCombo?.icdId || '';
  let svcId = existingCombo?.svcId || '';
  let rxId = existingCombo?.rxId || '';

  if (keepForm) {
    if (formId && templates.some((t) => t.id === formId)) {
      templates = templates.map((t) =>
        t.id === formId
          ? { ...t, urlMatch: capturedCaseDraft.urlMatch || t.urlMatch, fields: capturedCaseDraft.formFields }
          : t
      );
    } else {
      formId = `tpl_${ts}`;
      templates.unshift({
        id: formId,
        name: `${name} (Biểu mẫu)`,
        urlMatch: capturedCaseDraft.urlMatch || '',
        fields: capturedCaseDraft.formFields
      });
    }
  }

  if (keepIcd) {
    if (icdId && icdTemplates.some((x) => x.id === icdId)) {
      icdTemplates = icdTemplates.map((x) =>
        x.id === icdId
          ? { ...x, benhChinh: capturedCaseDraft.icd.benhChinh, benhPhu: capturedCaseDraft.icd.benhPhu }
          : x
      );
    } else {
      icdId = `icd_${ts}`;
      icdTemplates.unshift({
        id: icdId,
        name: `${name} (ICD)`,
        benhChinh: capturedCaseDraft.icd.benhChinh,
        benhPhu: capturedCaseDraft.icd.benhPhu
      });
    }
  }

  if (keepSvc) {
    if (svcId && svcTemplates.some((s) => s.id === svcId)) {
      svcTemplates = svcTemplates.map((s) =>
        s.id === svcId ? { ...s, services: capturedCaseDraft.svc.services } : s
      );
    } else {
      svcId = `svc_${ts}`;
      svcTemplates.unshift({
        id: svcId,
        name: `${name} (Dịch vụ)`,
        defaultDoiTuong: capturedCaseDraft.svc.services[0]?.doiTuong || 'Bảo hiểm',
        services: capturedCaseDraft.svc.services
      });
    }
  }

  if (keepRx) {
    if (rxId && rxTemplates.some((r) => r.id === rxId)) {
      rxTemplates = rxTemplates.map((r) =>
        r.id === rxId
          ? {
              ...r,
              defaultKho: capturedCaseDraft.rx.defaultKho || r.defaultKho,
              loiDan: capturedCaseDraft.rx.loiDan,
              drugs: capturedCaseDraft.rx.drugs
            }
          : r
      );
    } else {
      rxId = `rx_${ts}`;
      rxTemplates.unshift({
        id: rxId,
        name: `${name} (Đơn thuốc)`,
        defaultKho: capturedCaseDraft.rx.defaultKho,
        benhChinh: '',
        benhPhu: '',
        loiDan: capturedCaseDraft.rx.loiDan,
        drugs: capturedCaseDraft.rx.drugs
      });
    }
  }

  if (existingCombo) {
    combos = combos.map((c) =>
      c.id === existingCombo.id ? { ...c, name, formId, icdId, svcId, rxId, pinned: $('caseChkPin').checked } : c
    );
  } else {
    combos.unshift({
      id: `combo_${ts}`,
      name,
      formId,
      icdId,
      svcId,
      rxId,
      pinned: $('caseChkPin').checked
    });
  }

  await saveLocalStorageSafe({
    [STORAGE_KEYS.templates]: templates,
    [STORAGE_KEYS.icdTemplates]: icdTemplates,
    [STORAGE_KEYS.svcTemplates]: svcTemplates,
    [STORAGE_KEYS.rxTemplates]: rxTemplates,
    [STORAGE_KEYS.combos]: combos
  });

  if (keepIcd) {
    const icdLabelMap = capturedCaseDraft.icd.benhChinhName
      ? { [capturedCaseDraft.icd.benhChinh.toUpperCase()]: capturedCaseDraft.icd.benhChinhName }
      : {};
    learnIcds(capturedCaseDraft.icd.benhChinh, capturedCaseDraft.icd.benhPhu, icdLabelMap);
  }
  if (keepSvc) learnServices(capturedCaseDraft.svc.services);
  if (keepRx) learnDrugs(capturedCaseDraft.rx.drugs);

  closeCaseCaptureView();
  renderAllViews();
  scheduleCloudPush();
  setStatus(existingCombo ? `Đã cập nhật "${name}" từ HIS.` : `Đã lưu trọn gói "${name}".`, 'ok');
  if (existingCombo) {
    const updatedCombo = combos.find((c) => c.id === existingCombo.id);
    if (updatedCombo) await promptSyncAssignedCombos([updatedCombo], `kịch bản "${name}"`);
  }
}

function getComboTypeBadge(formObj, icdObj, svcObj, rxObj) {
  const count = [formObj, icdObj, svcObj, rxObj].filter(Boolean).length;
  if (count > 1) return { icon: ICONS.typeCombo, cls: 'kind-combo' };
  if (rxObj) return { icon: ICONS.typeRx, cls: 'kind-rx' };
  if (svcObj) return { icon: ICONS.typeSvc, cls: 'kind-svc' };
  if (formObj) return { icon: ICONS.typeForm, cls: 'kind-form' };
  if (icdObj) return { icon: ICONS.typeIcd, cls: 'kind-icd' };
  return { icon: ICONS.typeCombo, cls: '' };
}

function buildComboMetaHtml(formObj, icdObj, svcObj, rxObj, combo = null) {
  const parts = [];
  if (formObj) {
    parts.push(`<span class="m-pill m-form" title="Biểu mẫu: ${formObj.fields.length} mục">${ICONS.typeForm}<span>${formObj.fields.length}</span></span>`);
  }
  if (icdObj) {
    const rawIcd = String(icdObj.benhChinh || '').trim();
    const isStdCode = /^[A-Z]\d{2}(?:\.\d{1,3})?$/i.test(rawIcd);
    const normName = normViSearch(combo?.name || '');
    const normIcd = normViSearch(rawIcd);
    const isDupTitle =
      !isStdCode && Boolean(normIcd && normName && (normName.includes(normIcd) || normIcd.includes(normName)));

    if (!isDupTitle || (!formObj && !svcObj && !rxObj)) {
      const shortIcd = rawIcd
        ? !isStdCode && rawIcd.length > 14
          ? `${rawIcd.slice(0, 13)}…`
          : rawIcd
        : 'ICD';
      parts.push(`<span class="icd-code" title="${escapeAttr(rawIcd || 'ICD')}">${escapeHtml(shortIcd)}</span>`);
    }
  }
  if (svcObj) {
    const n = (svcObj.services || []).length;
    parts.push(`<span class="m-pill m-svc" title="Chỉ định dịch vụ: ${n} DV">${ICONS.typeSvc}<span>${n}</span></span>`);
  }
  if (rxObj) {
    const n = (rxObj.drugs || []).length;
    parts.push(`<span class="m-pill m-rx" title="Đơn thuốc: ${n} thuốc">${ICONS.typeRx}<span>${n}</span></span>`);
  }
  if (combo?.pullOrderProgress) {
    parts.push(`<span class="m-pill m-form" title="Tự lấy Lâm sàng & CLS từ Y lệnh">${ICONS.typeCombo}<span>Y lệnh</span></span>`);
  }
  if (combo?.sharedBy && inspectingUser) {
    parts.push(`<span class="m-pill m-shared" title="Được cấp bởi ${escapeAttr(combo.sharedBy)}">${ICONS.shareSm}<span>${escapeHtml(combo.sharedBy)}</span></span>`);
  }
  if (currentUser?.role === 'admin' && !inspectingUser && combo?.id) {
    const assigned = getAssignedUsersForCombo(combo.id);
    if (assigned.length > 0) {
      const names = assigned.map((u) => u.displayName || u.username).join(', ');
      parts.push(`<span class="m-pill m-assigned" title="Đã cấp cho: ${escapeAttr(names)}">${ICONS.usersSm}<span>${assigned.length}</span></span>`);
    }
  }
  if (!parts.length) return '<span>Chưa gắn bước</span>';
  return parts.join('');
}

async function duplicateComboAsSimilar(combo) {
  const ts = Date.now();
  const newName = `${combo.name} (Mới)`;
  let formId = '';
  let icdId = '';
  let svcId = '';
  let rxId = '';

  const formObj = templates.find((t) => t.id === combo.formId);
  if (formObj) {
    formId = `tpl_${ts}`;
    const copy = JSON.parse(JSON.stringify(formObj));
    copy.id = formId;
    copy.name = `${newName} (Biểu mẫu)`;
    templates.unshift(copy);
  }

  const icdObj = icdTemplates.find((x) => x.id === combo.icdId);
  if (icdObj) {
    icdId = `icd_${ts}`;
    icdTemplates.unshift({ ...icdObj, id: icdId, name: `${newName} (ICD)` });
  }

  const svcObj = svcTemplates.find((s) => s.id === combo.svcId);
  if (svcObj) {
    svcId = `svc_${ts}`;
    const copy = JSON.parse(JSON.stringify(svcObj));
    copy.id = svcId;
    copy.name = `${newName} (Dịch vụ)`;
    svcTemplates.unshift(copy);
  }

  const rxObj = rxTemplates.find((r) => r.id === combo.rxId);
  if (rxObj) {
    rxId = `rx_${ts}`;
    const copy = JSON.parse(JSON.stringify(rxObj));
    copy.id = rxId;
    copy.name = `${newName} (Đơn thuốc)`;
    rxTemplates.unshift(copy);
  }

  const newCombo = {
    id: `combo_${ts}`,
    name: newName,
    formId,
    icdId,
    svcId,
    rxId,
    pullOrderProgress: Boolean(combo.pullOrderProgress),
    pinned: false
  };
  combos.unshift(newCombo);

  await saveLocalStorageSafe({
    [STORAGE_KEYS.templates]: templates,
    [STORAGE_KEYS.icdTemplates]: icdTemplates,
    [STORAGE_KEYS.svcTemplates]: svcTemplates,
    [STORAGE_KEYS.rxTemplates]: rxTemplates,
    [STORAGE_KEYS.combos]: combos
  });

  renderAllViews();
  scheduleCloudPush();
  openComboEditor(newCombo);
  $('comboName').focus();$('comboName').select();
  setStatus(`Đã tạo bản tương tự "${combo.name}". Đổi tên hoặc bấm bút để chỉnh nhanh.`, 'ok');
}
function getSeenSharedMap() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_SHARED_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function markComboSeen(comboId) {
  if (!comboId) return;
  const map = getSeenSharedMap();
  map[comboId] = Date.now();
  try {
    localStorage.setItem(SEEN_SHARED_KEY, JSON.stringify(map));
  } catch {}
}

function isComboNewShared(combo) {
  const ts = Number(combo?.sharedAt || 0);
  if (!ts) return false;
  if (Date.now() - ts > SHARED_NEW_TTL_MS) return false;
  const seenAt = Number(getSeenSharedMap()[combo.id] || 0);
  return seenAt < ts;
}

function getComboPrimaryIcd(combo) {
  const icdObj = icdTemplates.find((x) => x.id === combo.icdId);
  if (icdObj?.benhChinh?.trim()) return icdObj.benhChinh.trim().toUpperCase();
  const rxObj = rxTemplates.find((r) => r.id === combo.rxId);
  if (rxObj?.benhChinh?.trim()) return rxObj.benhChinh.trim().toUpperCase();
  return '';
}

function getComboIcdGroupId(combo) {
  const code = getComboPrimaryIcd(combo);
  const first = code ? code[0] : '';
  if (!first || !/[A-Z]/.test(first)) return '';
  const hit = ICD_CHAPTER_GROUPS.find((g) => g.letters.includes(first));
  return hit ? hit.id : 'OTHER';
}

function renderIcdFilterChips(allCombos) {
  const bar = $('icdFilterBar');
  if (!bar) return;

  const counts = new Map();
  let sharedCount = 0;
  allCombos.forEach((c) => {
    if (c.sharedBy) sharedCount++;
    const gid = getComboIcdGroupId(c);
    if (gid) counts.set(gid, (counts.get(gid) || 0) + 1);
  });

  const chips = [{ id: 'all', label: 'Tất cả', count: allCombos.length }];
  if (sharedCount > 0) chips.push({ id: 'shared', label: 'Được cấp', count: sharedCount });

  ICD_CHAPTER_GROUPS.forEach((g) => {
    const cnt = counts.get(g.id) || 0;
    if (cnt > 0) chips.push({ id: g.id, label: g.label, count: cnt });
  });
  if (counts.get('OTHER')) chips.push({ id: 'OTHER', label: 'Khác', count: counts.get('OTHER') });

  // Chỉ hiện dải chip khi có ít nhất 2 lựa chọn lọc trở lên
  if (chips.length <= 2 && !(sharedCount > 0 && sharedCount < allCombos.length)) {
    activeIcdFilter = 'all';
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }

  if (!chips.some((ch) => ch.id === activeIcdFilter)) {
    activeIcdFilter = 'all';
  }

  bar.classList.remove('hidden');
  bar.innerHTML = '';
  chips.forEach((ch) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `icd-chip${activeIcdFilter === ch.id ? ' active' : ''}`;
    btn.innerHTML = `${escapeHtml(ch.label)}<span class="c-num">${ch.count}</span>`;
    btn.addEventListener('click', () => {
      activeIcdFilter = ch.id;
      renderComboList();
    });
    bar.appendChild(btn);
  });
}

function openComboPreview(combo) {
  if (!combo) return;
  closeAllPopovers();
  if (isComboNewShared(combo)) {
    markComboSeen(combo.id);
    renderComboList();
  }

  const formObj = templates.find((t) => t.id === combo.formId);
  const icdObj = icdTemplates.find((x) => x.id === combo.icdId);
  const svcObj = svcTemplates.find((s) => s.id === combo.svcId);
  const rxObj = rxTemplates.find((r) => r.id === combo.rxId);

 $('pvTitle').textContent = combo.name;
  const subBits = [];
  if (combo.sharedBy && inspectingUser) subBits.push(`Admin cấp bởi ${combo.sharedBy}`);
  subBits.push('Tích bỏ mục không dùng · chỉnh nhanh không sửa mẫu gốc');
  $('pvSub').textContent = subBits.join(' — ');

  const body = $('pvBody');
  body.innerHTML = '';

  // 1. Biểu mẫu (tích bỏ từng ô)
  if (formObj) {
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    const fields = formObj.fields || [];
    sec.innerHTML = `
      <div class="pv-sec-head">
        <span class="pv-head-lbl m-form">${ICONS.typeForm}<span>${escapeHtml(formObj.name)}</span></span>
        <span id="pvFormCount">${fields.length}/${fields.length}</span>
      </div>
      <div class="pv-list">
        ${fields
          .map(
            (f, idx) => `<label class="pv-check-line">
              <input type="checkbox" class="pv-form-chk" data-idx="${idx}" checked />
              <span class="pv-line-main" title="${escapeAttr(`${f.label || f.selector}: ${f.value}`)}"><strong>${escapeHtml(f.label || f.selector)}</strong>: ${escapeHtml(String(f.value || '').replace(/\s+/g, ' '))}</span>
            </label>`
          )
          .join('')}
      </div>
    `;
    sec.querySelectorAll('.pv-form-chk').forEach((cb) => {
      cb.addEventListener('change', () => {
        cb.closest('.pv-check-line').classList.toggle('is-unchecked', !cb.checked);
        const cnt = sec.querySelectorAll('.pv-form-chk:checked').length;
        const lbl = sec.querySelector('#pvFormCount');
        if (lbl) lbl.textContent = `${cnt}/${fields.length}`;
      });
    });
    body.appendChild(sec);
  }

  // 2. Mã bệnh ICD-10
  if (icdObj) {
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    sec.innerHTML = `
      <div class="pv-sec-head">
        <span class="pv-head-lbl m-icd">${ICONS.typeIcd}<span>ICD-10</span></span>
        <span>${escapeHtml(icdObj.benhChinh || '—')}</span>
      </div>
      <div class="pv-list">
        <div>Chính: <span class="icd-code">${escapeHtml(icdObj.benhChinh || '—')}</span>${icdObj.benhPhu ? ` · Phụ: ${escapeHtml(icdObj.benhPhu)}` : ''}</div>
      </div>
    `;
    body.appendChild(sec);
  }

  // 3. Chỉ định dịch vụ (tích bỏ từng DV + đổi nhanh Đối tượng)
  if (svcObj) {
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    const svcs = svcObj.services || [];
    sec.innerHTML = `
      <div class="pv-sec-head">
        <span class="pv-head-lbl m-svc">${ICONS.typeSvc}<span>Dịch vụ (<span id="pvSvcCount">${svcs.length}/${svcs.length}</span>)</span></span>
        <div class="pv-sec-tools">
          <select id="pvSvcDtOverride" class="pv-mini-ctrl" title="Đổi nhanh đối tượng cho tất cả dịch vụ lần chạy này">
            <option value="">Theo mẫu</option>
            <option value="Bảo hiểm">Bảo hiểm</option>
            <option value="Thu phí">Thu phí</option>
            <option value="Yêu cầu">Yêu cầu</option>
          </select>
        </div>
      </div>
      <div class="pv-list">
        ${svcs
          .map((s, idx) => {
            const label = s.tenDichVu && s.tenDichVu !== s.dichVu ? s.tenDichVu : s.dichVu;
            const meta = [s.doiTuong, s.soLuong && s.soLuong !== '1' ? `SL ${s.soLuong}` : ''].filter(Boolean).join(' · ');
            return `<label class="pv-check-line">
              <input type="checkbox" class="pv-svc-chk" data-idx="${idx}" checked />
              <span class="pv-line-main" title="${escapeAttr(`${s.dichVu} — ${label}`)}">${idx + 1}. <strong>${escapeHtml(label)}</strong></span>
              <span class="pv-line-sub pv-svc-meta" data-idx="${idx}">${escapeHtml(meta)}</span>
            </label>`;
          })
          .join('')}
      </div>
    `;

    const dtSelect = sec.querySelector('#pvSvcDtOverride');
    dtSelect.addEventListener('change', () => {
      const overrideDt = dtSelect.value;
      sec.querySelectorAll('.pv-svc-meta').forEach((el) => {
        const s = svcs[Number(el.dataset.idx)];
        const dt = overrideDt || s.doiTuong || '';
        el.textContent = [dt, s.soLuong && s.soLuong !== '1' ? `SL ${s.soLuong}` : ''].filter(Boolean).join(' · ');
      });
    });

    sec.querySelectorAll('.pv-svc-chk').forEach((cb) => {
      cb.addEventListener('change', () => {
        cb.closest('.pv-check-line').classList.toggle('is-unchecked', !cb.checked);
        const cnt = sec.querySelectorAll('.pv-svc-chk:checked').length;
        const lbl = sec.querySelector('#pvSvcCount');
        if (lbl) lbl.textContent = `${cnt}/${svcs.length}`;
      });
    });
    body.appendChild(sec);
  }

  // 4. Đơn thuốc (tích bỏ từng thuốc + đổi nhanh Số ngày tự tính lại SL)
  if (rxObj) {
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    const drugs = rxObj.drugs || [];
    const baseDaySample = drugs.find((d) => parseNumSafe(d.soNgay) > 0)?.soNgay || '';

    sec.innerHTML = `
      <div class="pv-sec-head">
        <span class="pv-head-lbl m-rx">${ICONS.typeRx}<span>Đơn thuốc (<span id="pvRxCount">${drugs.length}/${drugs.length}</span>)</span></span>
        <div class="pv-sec-tools">
          <span title="Đổi số ngày dùng thuốc" style="display:inline-flex;color:var(--muted);">${ICONS.calendar}</span>
          <input type="number" id="pvRxDaysOverride" class="pv-mini-num" min="1" max="90" placeholder="${escapeAttr(baseDaySample || '—')}" title="Nhập số ngày mới để tự tính lại SL thuốc cho lần kê này" />
        </div>
      </div>
      <div class="pv-list">
        ${drugs
          .map((d, idx) => {
            const qty = [d.soLuong ? `SL ${d.soLuong}` : '', d.soNgay ? `${d.soNgay}ng` : ''].filter(Boolean).join(' · ');
            const dose = [d.lieuDung, d.cachDung].filter(Boolean).join(' · ');
            return `<label class="pv-check-line">
              <input type="checkbox" class="pv-drug-chk" data-idx="${idx}" checked />
              <span class="pv-line-main" title="${escapeAttr(`${d.thuoc}${dose ? ` (${dose})` : ''}`)}">${idx + 1}. <strong>${escapeHtml(d.thuoc)}</strong>${dose ? ` — ${escapeHtml(dose)}` : ''}</span>
              <span class="pv-line-sub pv-drug-meta" data-idx="${idx}">${escapeHtml(qty)}</span>
            </label>`;
          })
          .join('')}
        ${rxObj.loiDan ? `<div class="pv-line-sub" style="padding:2px 3px 0;">Lời dặn: ${escapeHtml(rxObj.loiDan)}</div>` : ''}
      </div>
    `;

    const daysInput = sec.querySelector('#pvRxDaysOverride');
    daysInput.addEventListener('input', () => {
      const newDays = parseNumSafe(daysInput.value);
      sec.querySelectorAll('.pv-drug-meta').forEach((el) => {
        const orig = drugs[Number(el.dataset.idx)];
        const scaled = newDays ? scaleDrugForDays(orig, newDays) : orig;
        el.textContent = [scaled.soLuong ? `SL ${scaled.soLuong}` : '', scaled.soNgay ? `${scaled.soNgay}ng` : '']
          .filter(Boolean)
          .join(' · ');
      });
    });

    sec.querySelectorAll('.pv-drug-chk').forEach((cb) => {
      cb.addEventListener('change', () => {
        cb.closest('.pv-check-line').classList.toggle('is-unchecked', !cb.checked);
        const cnt = sec.querySelectorAll('.pv-drug-chk:checked').length;
        const lbl = sec.querySelector('#pvRxCount');
        if (lbl) lbl.textContent = `${cnt}/${drugs.length}`;
      });
    });
    body.appendChild(sec);
  }
  if (currentUser?.role === 'admin' && !inspectingUser) {
    const assigned = getAssignedUsersForCombo(combo.id);
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    const namesHtml = assigned.length
      ? assigned.map((u) => `<strong>${escapeHtml(u.displayName || u.username)}</strong>`).join(', ')
      : 'Chưa cấp cho tài khoản nào';
    sec.innerHTML = `
      <div class="pv-sec-head">
        <span class="pv-head-lbl">${ICONS.usersSm}<span>Đã cấp (${assigned.length})</span></span>
        <button type="button" class="btn-soft btn-sm pv-manage-assign" style="padding:2px 7px; font-size:10.5px;">Quản lý / Thu hồi</button>
      </div>
      <div class="pv-list"><div>${namesHtml}</div></div>
    `;
    sec.querySelector('.pv-manage-assign').addEventListener('click', () => {
      $('comboPreviewModal').classList.add('hidden');
      openAssignForCombo(combo);
    });
    body.appendChild(sec);
  }
  if (combo.pullOrderProgress) {
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    sec.innerHTML = `
      <div class="pv-sec-head">
        <span class="pv-head-lbl m-form">${ICONS.typeCombo}<span>Tự lấy từ Y lệnh</span></span>
        <span>Cùng bệnh nhân</span>
      </div>
      <div class="pv-list">
        <div>Đổ theo cấu hình Y lệnh: <strong>${escapeHtml(formatOrderBlocksLabel())}</strong></div>
      </div>
    `;
    body.appendChild(sec);
  }

  if (!formObj && !icdObj && !svcObj && !rxObj && !combo.pullOrderProgress) {
    body.innerHTML = '<div class="empty-state" style="padding:14px;">Kịch bản này chưa gắn bước nào.</div>';
  }

  const collectOverrides = () => {
    const out = {};
    if (formObj) {
      const checkedIdx = new Set(
        Array.from(body.querySelectorAll('.pv-form-chk:checked')).map((el) => Number(el.dataset.idx))
      );
      out.fields = (formObj.fields || []).filter((_f, idx) => checkedIdx.has(idx));
    }
    if (svcObj) {
      const checkedIdx = new Set(
        Array.from(body.querySelectorAll('.pv-svc-chk:checked')).map((el) => Number(el.dataset.idx))
      );
      const dtOverride = body.querySelector('#pvSvcDtOverride')?.value || '';
      out.services = (svcObj.services || [])
        .filter((_s, idx) => checkedIdx.has(idx))
        .map((s) => (dtOverride ? { ...s, doiTuong: dtOverride } : { ...s }));
    }
    if (rxObj) {
      const checkedIdx = new Set(
        Array.from(body.querySelectorAll('.pv-drug-chk:checked')).map((el) => Number(el.dataset.idx))
      );
      const newDays = parseNumSafe(body.querySelector('#pvRxDaysOverride')?.value);
      out.drugs = (rxObj.drugs || [])
        .filter((_d, idx) => checkedIdx.has(idx))
        .map((d) => (newDays ? scaleDrugForDays(d, newDays) : { ...d }));
    }
    return out;
  };

  const stepsBox = $('pvSteps');
  stepsBox.innerHTML = '';

  const addRunBtn = (label, cls, steps) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `${cls} btn-sm`;
    b.textContent = label;
    b.addEventListener('click', () => {
      const overrides = collectOverrides();
      const willRunForm = (!steps || steps.form !== false) && Boolean(overrides.fields?.length);
      const willRunOrder = (!steps || steps.order !== false) && Boolean(combo.pullOrderProgress);
      const willRunIcd = (!steps || steps.icd !== false) && Boolean(icdObj);
      const willRunSvc = (!steps || steps.svc !== false) && Boolean(overrides.services?.length);
      const willRunRx = (!steps || steps.rx !== false) && Boolean(overrides.drugs?.length);
      if (!willRunForm && !willRunOrder && !willRunIcd && !willRunSvc && !willRunRx) {
        return setStatus('Bạn đã bỏ tích toàn bộ mục của bước này.', 'warn');
      }
      $('comboPreviewModal').classList.add('hidden');
      runCombo(combo, steps, overrides);
    });
    stepsBox.appendChild(b);
  };

  const countSteps = [formObj, combo.pullOrderProgress, icdObj, svcObj, rxObj].filter(Boolean).length;
  const nonFormParts = [icdObj && 'ICD', svcObj && 'DV', rxObj && 'Thuốc'].filter(Boolean);

  if (inspectingUser) {
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-primary btn-sm';
    editBtn.textContent = 'Chỉnh sửa';
    editBtn.addEventListener('click', () => {
      $('comboPreviewModal').classList.add('hidden');
      openComboEditor(combo);
    });
    stepsBox.appendChild(editBtn);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-danger-solid btn-sm';
    delBtn.textContent = 'Xóa';
    delBtn.addEventListener('click', async () => {
      const targetName = inspectingUser.displayName || inspectingUser.username;
      if (!(await askConfirm('Xóa kịch bản', `Xóa "${combo.name}" khỏi kho của ${targetName}?`))) return;
      $('comboPreviewModal').classList.add('hidden');
      combos = combos.filter((x) => x.id !== combo.id);
      await saveCombos();
      setStatus(`Đã xóa kịch bản khỏi kho của ${targetName}.`, 'idle');
    });
    stepsBox.appendChild(delBtn);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-ghost btn-sm';
    closeBtn.style.flex = '0 0 auto';
    closeBtn.textContent = 'Đóng';
    closeBtn.addEventListener('click', () => $('comboPreviewModal').classList.add('hidden'));
    stepsBox.appendChild(closeBtn);
  } else {
    if (countSteps > 0) addRunBtn('Chạy trọn gói', 'btn-primary', null);
    if (formObj && nonFormParts.length >= 2) {
      addRunBtn(nonFormParts.join(' + '), 'btn-soft', { form: false, order: false, icd: true, svc: true, rx: true });
    }
    if (formObj && countSteps > 1) addRunBtn('Chỉ Biểu mẫu', 'btn-ghost', { form: true, order: false, icd: false, svc: false, rx: false });
    if (combo.pullOrderProgress && countSteps > 1) {
      addRunBtn('Chỉ Lấy từ Y lệnh', 'btn-ghost', { form: false, order: true, icd: false, svc: false, rx: false });
    }
    if (icdObj && countSteps > 1) addRunBtn('Chỉ Mã bệnh', 'btn-ghost', { form: false, order: false, icd: true, svc: false, rx: false });
    if (svcObj && countSteps > 1) addRunBtn('Chỉ Dịch vụ', 'btn-ghost', { form: false, order: false, icd: false, svc: true, rx: false });
    if (rxObj && countSteps > 1) addRunBtn('Chỉ Đơn thuốc', 'btn-ghost', { form: false, order: false, icd: false, svc: false, rx: true });
  }

  $('comboPreviewModal').classList.remove('hidden');
}

function renderComboList() {
  const keyword = $('comboSearchInput').value.trim();
  const container = $('comboList');
  container.className = 'flat-list';
  container.innerHTML = '';

  const sortedAll = getSortedCombos();
  renderIcdFilterChips(sortedAll);

  // Hiện tổng số kịch bản ngay trong ô tìm kiếm
  $('comboSearchInput').placeholder = sortedAll.length
    ? `Tìm trong ${sortedAll.length} kịch bản...`
    : 'Tìm kịch bản...';

  const slotMap = new Map();
  sortedAll.slice(0, 5).forEach((c, idx) => slotMap.set(c.id, idx + 1));

  const filtered = sortedAll.filter((c) => {
    if (activeIcdFilter === 'shared' && !c.sharedBy) return false;
    if (activeIcdFilter !== 'all' && activeIcdFilter !== 'shared' && getComboIcdGroupId(c) !== activeIcdFilter) {
      return false;
    }
    if (!keyword) return true;
    const f = templates.find((t) => t.id === c.formId)?.name || '';
    const i = icdTemplates.find((x) => x.id === c.icdId);
    const s = svcTemplates.find((x) => x.id === c.svcId);
    const svcText = (s?.services || []).map((x) => `${x.dichVu} ${x.tenDichVu || ''}`).join(' ');
    const r = rxTemplates.find((x) => x.id === c.rxId);
    const drugText = (r?.drugs || []).map((d) => d.thuoc).join(' ');
    return matchesViQuery(
      `${c.name} ${f} ${i?.name || ''} ${i?.benhChinh || ''} ${s?.name || ''} ${svcText} ${r?.name || ''} ${drugText}`,
      keyword
    );
  });

  if (!filtered.length) {
    if (keyword || activeIcdFilter !== 'all') {
      container.innerHTML = `
        <div class="empty-state">
          <div>Không tìm thấy kịch bản phù hợp.</div>
          <div class="empty-actions"><button type="button" class="btn-ghost btn-sm e-clear">Xóa bộ lọc</button></div>
        </div>`;
      container.querySelector('.e-clear').addEventListener('click', () => {
        activeIcdFilter = 'all';
        clearSearchInput('comboSearchInput');
        renderComboList();
      });
    } else {
      container.innerHTML = `
        <div class="empty-state">
          <div>Chưa có kịch bản khám bệnh nào</div>
          <div class="empty-actions empty-cta">
            <button type="button" class="btn-ghost btn-sm e-rec" style="color:var(--danger); border-color:var(--danger-soft);">${ICONS.rec}<span>Ghi ca tự động</span></button>
            <button type="button" class="btn-soft btn-sm e-cap">Chụp ca đang mở</button>
          </div>
        </div>`;
      container.querySelector('.e-rec').addEventListener('click', startLiveRec);
      container.querySelector('.e-cap').addEventListener('click', () => runCaptureCase());
    }
    return;
  }
  const isLocked = document.body.classList.contains('is-locked');
  const pinnedInView = filtered.filter((c) => c.pinned).length;
  const canDragPinned = !isLocked && !keyword && activeIcdFilter === 'all' && pinnedInView >= 2;
  let prevInTopGroup = false;
  let dividerAdded = false;

  filtered.forEach((combo, idx) => {
    const formObj = templates.find((t) => t.id === combo.formId);
    const icdObj = icdTemplates.find((x) => x.id === combo.icdId);
    const svcObj = svcTemplates.find((s) => s.id === combo.svcId);
    const rxObj = rxTemplates.find((x) => x.id === combo.rxId);
    const slotNum = slotMap.get(combo.id);

    // Đường kẻ tách riêng 5 mục phím tắt (A1..A5) với danh sách còn lại
    const inHotkeyGroup = Boolean(slotNum);
    if (idx > 0 && prevInTopGroup && !inHotkeyGroup && !dividerAdded) {
      const sep = document.createElement('div');
      sep.className = 'list-divider';
      sep.innerHTML = '<span>Danh sách khác</span>';
      container.appendChild(sep);
      dividerAdded = true;
    }
    prevInTopGroup = inHotkeyGroup;

    const isRunning = activeComboId === combo.id;
    const isDone = doneComboId === combo.id;
    const isNewShared = isComboNewShared(combo);
    const stateClass = `${combo.pinned ? ' is-pinned' : ''}${isRunning ? ' is-running' : ''}${isDone ? ' is-done' : ''}`;
    const assignedCount =
      currentUser?.role === 'admin' && !inspectingUser ? getAssignedUsersForCombo(combo.id).length : 0;

    // 5 mục đầu hiện keycap A1..A5 màu xanh; từ mục #6 trở đi hiện số thứ tự chìm
    const badgeInner = isRunning
      ? '<span class="spin-ring"></span>'
      : isDone
      ? ICONS.check
      : slotNum
      ? `A${slotNum}`
      : idx + 1;
    const badgeClass = `slot-num${!isRunning && !isDone ? (slotNum ? ' is-hotkey' : ' is-idx') : ''}`;

    const menuActions = [
      { label: 'Xem nhanh & tách bước', icon: ICONS.eye, onClick: () => openComboPreview(combo) },
      {
        label: combo.pinned ? 'Bỏ ghim' : 'Ghim lên đầu (Alt+1..5)',
        icon: ICONS.pin,
        onClick: async () => {
          combos = combos.map((x) => (x.id === combo.id ? { ...x, pinned: !x.pinned } : x));
          await saveCombos();
          setStatus(combo.pinned ? `Đã bỏ ghim "${combo.name}".` : `Đã ghim "${combo.name}".`, 'ok');
        }
      },
      ...(!inspectingUser
        ? [
            {
              label:
                uiPrefs.floatSource === 'selected' && (uiPrefs.floatComboIds || []).includes(combo.id)
                  ? 'Bỏ khỏi Thanh nổi'
                  : 'Đưa ra Thanh nổi',
              icon: ICONS.typeCombo,
              onClick: () => toggleComboInFloatList(combo)
            }
          ]
        : []),
      { label: 'Chỉnh sửa', icon: ICONS.edit, onClick: () => openComboEditor(combo) },
      { label: 'Cập nhật từ HIS', icon: ICONS.refresh, onClick: () => runCaptureCase(combo) },
      ...(currentUser?.role === 'admin' && !inspectingUser
        ? [
            {
              label: assignedCount ? `Quản lý cấp mẫu (${assignedCount} người)` : 'Phân chia cho người dùng',
              icon: ICONS.share,
              onClick: () => openAssignForCombo(combo)
            },
            {
              label: 'Đẩy lên Thư viện khoa',
              icon: ICONS.book,
              onClick: () => openPublishLibModal(combo)
            }
          ]
        : []),
      {
        label: 'Tạo tương tự',
        icon: ICONS.copy,
        onClick: () => duplicateComboAsSimilar(combo)
      },
      { sep: true },
      {
        label: 'Xóa kịch bản',
        icon: ICONS.trash,
        danger: true,
        onClick: async () => {
          if (!(await askConfirm('Xóa kịch bản', `Xóa "${combo.name}" khỏi danh sách? Dữ liệu sẽ đồng bộ xóa trên kho riêng.`))) return;
          combos = combos.filter((x) => x.id !== combo.id);
          await saveCombos();
          setStatus('Đã xóa kịch bản.', 'idle');
        }
      }
    ];

    const isPinnedDraggable = Boolean(canDragPinned && combo.pinned);
    const row = document.createElement('div');
    row.className = `flat-row${stateClass}${isPinnedDraggable ? ' is-pinned-draggable' : ''}`;
    row.dataset.comboId = combo.id;
    if (isPinnedDraggable) row.draggable = true;

    const clickPreview = (localStorage.getItem('his_af_combo_click') || 'run') === 'preview';
    const dragHint = isPinnedDraggable ? ' · Kéo thả để đổi vị trí' : '';
    row.title = inspectingUser
      ? `Bấm để xem nhanh, chỉnh sửa hoặc xóa${dragHint}`
      : clickPreview
      ? `${slotNum ? `Alt+${slotNum} chạy ngay · ` : ''}Bấm để xem trước & tùy chọn chạy${dragHint}`
      : slotNum
      ? `Bấm để chạy (Alt+${slotNum}) · Chuột phải để xem nhanh${dragHint}`
      : 'Bấm để chạy · Chuột phải để xem nhanh';
    row.innerHTML = `
      <span class="${badgeClass}">${badgeInner}</span>
      <div class="flat-main">
        <div class="flat-title">
          ${combo.pinned ? ICONS.pinSmall : ''}
          <span style="overflow:hidden; text-overflow:ellipsis;">${escapeHtml(combo.name)}</span>
          ${isNewShared ? '<span class="new-badge">Mới</span>' : ''}
        </div>
        <div class="flat-sub">${buildComboMetaHtml(formObj, icdObj, svcObj, rxObj, combo)}</div>
      </div>
      <div class="row-actions">
        <button type="button" class="icon-btn sm act-preview" title="Xem nhanh & chạy tách bước">${ICONS.eye}</button>
        <button type="button" class="icon-btn sm act-more" title="Tùy chọn">${ICONS.more}</button>
      </div>
    `;

    row.addEventListener('click', (e) => {
      if (container.dataset.dragging === '1') return;
      if (e.target.closest('.act-more, .act-preview')) return;
      if (clickPreview && !inspectingUser) openComboPreview(combo);
      else runCombo(combo);
    });
    row.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      openComboPreview(combo);
    });
    row.querySelector('.act-preview').addEventListener('click', (e) => {
      e.stopPropagation();
      openComboPreview(combo);
    });
    row.querySelector('.act-more').addEventListener('click', (e) => {
      e.stopPropagation();
      openRowMenu(e.currentTarget, menuActions);
    });
    container.appendChild(row);
  });
}

function populateSelectOptions(selectEl, items, selectedId, labelFn) {
  selectEl.innerHTML = '<option value="">— Không dùng bước này —</option>';
  items.forEach((item) => {
    const opt = document.createElement('option');
    opt.value = item.id;
    opt.textContent = labelFn(item);
    if (item.id === selectedId) opt.selected = true;
    selectEl.appendChild(opt);
  });
}

function syncComboQuickEditBtns() {
  const configs = [
    ['comboFormSelect', 'btnQuickEditForm', 'biểu mẫu'],
    ['comboIcdSelect', 'btnQuickEditIcd', 'mã bệnh'],
    ['comboSvcSelect', 'btnQuickEditSvc', 'bộ dịch vụ'],
    ['comboRxSelect', 'btnQuickEditRx', 'đơn thuốc']
  ];
  configs.forEach(([selId, btnId, label]) => {
    const btn = $(btnId);
    if (!btn) return;
    const hasVal = Boolean($(selId)?.value);
    btn.innerHTML = hasVal ? ICONS.edit : ICONS.plus;
    btn.title = hasVal ? `Sửa nhanh ${label} đang chọn` : `Tạo nhanh ${label} mới`;
  });
}

function openComboEditor(combo = null) {
  closeAllPopovers();
  if (pickingState) stopPicking(true);
  editingComboId = combo ? combo.id : null;
  $('comboEditorTitle').textContent = editingComboId ? 'Chỉnh sửa kịch bản' : 'Tạo kịch bản';

  $('comboName').value = combo ? combo.name : '';
  populateSelectOptions($('comboFormSelect'), templates, combo?.formId || '', (t) => `${t.name} (${t.fields.length} mục)`);
  populateSelectOptions($('comboIcdSelect'), icdTemplates, combo?.icdId || '', (x) => `${x.name}${x.benhChinh ? ` [${x.benhChinh}]` : ''}`);
  populateSelectOptions($('comboSvcSelect'), svcTemplates, combo?.svcId || '', (s) => `${s.name} (${(s.services || []).length} DV)`);
  populateSelectOptions($('comboRxSelect'), rxTemplates, combo?.rxId || '', (r) => `${r.name} (${(r.drugs || []).length} thuốc)`);
  syncComboQuickEditBtns();
  if ($('comboPullOrder')) $('comboPullOrder').checked = Boolean(combo?.pullOrderProgress);

  $('quickToolbar').classList.add('hidden');
  $('comboList').classList.add('hidden');
  $('caseCaptureView').classList.add('hidden');
  $('comboEditorView').classList.remove('hidden');
}

function openQuickSubEditor(kind) {
  const draft = {
    editingComboId,
    name: $('comboName').value,
    formId: $('comboFormSelect').value,
    icdId: $('comboIcdSelect').value,
    svcId: $('comboSvcSelect').value,
    rxId: $('comboRxSelect').value,
    pullOrderProgress: Boolean($('comboPullOrder')?.checked)
  };

  closeComboEditor();
  switchTab('manage');
  switchSubTab(kind);
  comboReturnDraft = draft;

  if (kind === 'form') {
    const item = templates.find((t) => t.id === draft.formId) || null;
    openEditor(item);
  } else if (kind === 'icd') {
    const item = icdTemplates.find((x) => x.id === draft.icdId) || null;
    openIcdEditor(item);
  } else if (kind === 'svc') {
    const item = svcTemplates.find((s) => s.id === draft.svcId) || null;
    openSvcEditor(item);
  } else if (kind === 'rx') {
    const item = rxTemplates.find((r) => r.id === draft.rxId) || null;
    openRxEditor(item);
  }
}

function resumeComboAfterSubEdit() {
  if (!comboReturnDraft) return;
  const draft = comboReturnDraft;
  comboReturnDraft = null;
  switchTab('quick');
  openComboEditor({
    id: draft.editingComboId,
    name: draft.name,
    formId: draft.formId,
    icdId: draft.icdId,
    svcId: draft.svcId,
    rxId: draft.rxId,
    pullOrderProgress: Boolean(draft.pullOrderProgress)
  });
}

function closeComboEditor() {
  editingComboId = null;
  $('comboEditorView').classList.add('hidden');
  $('quickToolbar').classList.remove('hidden');
  $('comboList').classList.remove('hidden');
}

async function handleComboSave() {
  const name = $('comboName').value.trim();
  const formId = $('comboFormSelect').value;
  const icdId = $('comboIcdSelect').value;
  const svcId = $('comboSvcSelect').value;
  const rxId = $('comboRxSelect').value;
  const pullOrderProgress = Boolean($('comboPullOrder')?.checked);
  const wasEditingId = editingComboId;
  if (!name) return setStatus('Hãy đặt tên cho kịch bản.', 'err');
  if (!formId && !icdId && !svcId && !rxId && !pullOrderProgress) {
    return setStatus('Cần chọn ít nhất 1 bước.', 'err');
  }

  if (editingComboId) {
    combos = combos.map((c) =>
      c.id === editingComboId ? { ...c, name, formId, icdId, svcId, rxId, pullOrderProgress } : c
    );
  } else {
    combos.unshift({ id: `combo_${Date.now()}`, name, formId, icdId, svcId, rxId, pullOrderProgress, pinned: false });
  }

  await saveCombos();
  closeComboEditor();
  setStatus(`Đã lưu kịch bản "${name}".`, 'ok');
  if (wasEditingId) {
    const updatedCombo = combos.find((c) => c.id === wasEditingId);
    if (updatedCombo) await promptSyncAssignedCombos([updatedCombo], `kịch bản "${name}"`);
  }
}
async function runCombo(combo, steps = null, overrides = null) {
  if (inspectingUser) {
    openComboPreview(combo);
    return;
  }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || /^(chrome|edge|about):/.test(tab.url || '')) {
    return setStatus('Hãy mở tab hệ thống HIS trước khi chạy kịch bản.', 'err');
  }
  activeComboId = combo.id;
  doneComboId = null;
  recordComboUsage(combo.id);
  markComboSeen(combo.id);
  renderComboList();
  chrome.runtime.sendMessage({ type: 'HIS_RUN_COMBO', tabId: tab.id, comboId: combo.id, steps, overrides });
}
let currentPrevRxEntry = null;

async function refreshPrevRxCard() {
  const card = $('prevRxCard');
  if (!card) return;
  if (inspectingUser) {
    card.classList.add('hidden');
    return;
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    chrome.runtime.sendMessage({ type: 'HIS_GET_PREV_RX', tabId: tab?.id || null }, (resp) => {
      if (chrome.runtime.lastError || !resp?.ok) {
        currentPrevRxEntry = null;
        card.classList.add('hidden');
        return;
      }
      const entry = resp.matched || resp.latest || null;
      const isMatched = Boolean(resp.matched);
      currentPrevRxEntry = entry;
      renderPrevRxCard(entry, isMatched);
    });
  } catch {
    card.classList.add('hidden');
  }
}

function renderPrevRxCard(entry, isMatched) {
  const card = $('prevRxCard');
  if (!card) return;
  if (!entry?.drugs?.length || inspectingUser) {
    card.classList.add('hidden');
    card.innerHTML = '';
    return;
  }

  const pName = entry.patient?.name || entry.patient?.code || 'Bệnh nhân vừa chép';
  const drugNames = entry.drugs.slice(0, 2).map((d) => d.tenThuoc || d.thuoc).join(', ') + (entry.drugs.length > 2 ? '…' : '');

  card.classList.remove('hidden');
  card.innerHTML = `
    <div class="prev-rx-info">
      <div class="prev-rx-title" title="${escapeAttr(`Đơn cũ của ${pName}`)}">Đơn cũ: ${escapeHtml(pName)} (${entry.drugs.length} thuốc)</div>
      <div class="prev-rx-sub">${isMatched ? 'Khớp BN đang mở · ' : 'Khác BN đang mở · '}${escapeHtml(drugNames)}</div>
    </div>
    <button type="button" class="icon-btn sm prx-eye" title="Xem thuốc, tích bỏ hoặc đổi nhanh số ngày">${ICONS.eye}</button>
    <button type="button" class="btn-primary btn-sm prx-run" style="padding:4px 8px; font-size:11px;" title="Kê lại toàn bộ đơn cũ này lên HIS">Kê lại</button>
    <button type="button" class="icon-btn sm danger prx-del" title="Xóa đơn cũ khỏi bộ nhớ tạm">${ICONS.close}</button>
  `;

  card.querySelector('.prx-eye').addEventListener('click', () => openPrevRxPreview(entry));
  card.querySelector('.prx-run').addEventListener('click', () => runPrevRxEntry(entry));
  card.querySelector('.prx-del').addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'HIS_CLEAR_PREV_RX', entryId: entry.id }, () => {
      currentPrevRxEntry = null;
      card.classList.add('hidden');
    });
  });
}

function openPrevRxPreview(entry) {
  if (!entry?.drugs?.length) return;
  closeAllPopovers();
  const drugs = entry.drugs;
  const pName = entry.patient?.name || entry.patient?.code || 'Bệnh nhân';
  const baseDaySample = drugs.find((d) => parseNumSafe(d.soNgay) > 0)?.soNgay || '';

  $('pvTitle').textContent = `Đơn cũ: ${pName}`;
  $('pvSub').textContent = 'Tích bỏ thuốc không kê lại · nhập Số ngày mới để tự tính lại SL';

  const body = $('pvBody');
  const stepsBox = $('pvSteps');
  body.innerHTML = '';
  stepsBox.innerHTML = '';

  const sec = document.createElement('div');
  sec.className = 'pv-sec';
  sec.innerHTML = `
    <div class="pv-sec-head">
      <span class="pv-head-lbl m-rx">${ICONS.typeRx}<span>Đơn cũ (<span id="pvItemCount">${drugs.length}/${drugs.length}</span>)</span></span>
      <div class="pv-sec-tools">
        <span title="Đổi số ngày dùng thuốc" style="display:inline-flex;color:var(--muted);">${ICONS.calendar}</span>
        <input type="number" id="pvRxDaysOverride" class="pv-mini-num" min="1" max="90" placeholder="${escapeAttr(baseDaySample || '—')}" title="Nhập số ngày mới để tự tính lại SL thuốc" />
      </div>
    </div>
    <div class="pv-list">
      ${drugs
        .map((d, idx) => {
          const label = d.tenThuoc || d.thuoc;
          const qty = [d.soLuong ? `SL ${d.soLuong}` : '', d.soNgay ? `${d.soNgay}ng` : ''].filter(Boolean).join(' · ');
          const dose = [d.lieuDung, d.cachDung].filter(Boolean).join(' · ');
          return `<label class="pv-check-line">
            <input type="checkbox" class="pv-drug-chk" data-idx="${idx}" checked />
            <span class="pv-line-main" title="${escapeAttr(`${label}${dose ? ` (${dose})` : ''}`)}">${idx + 1}. <strong>${escapeHtml(label)}</strong>${dose ? ` — ${escapeHtml(dose)}` : ''}</span>
            <span class="pv-line-sub pv-drug-meta" data-idx="${idx}">${escapeHtml(qty)}</span>
          </label>`;
        })
        .join('')}
    </div>
  `;

  const daysInput = sec.querySelector('#pvRxDaysOverride');
  daysInput.addEventListener('input', () => {
    const newDays = parseNumSafe(daysInput.value);
    sec.querySelectorAll('.pv-drug-meta').forEach((el) => {
      const orig = drugs[Number(el.dataset.idx)];
      const scaled = newDays ? scaleDrugForDays(orig, newDays) : orig;
      el.textContent = [scaled.soLuong ? `SL ${scaled.soLuong}` : '', scaled.soNgay ? `${scaled.soNgay}ng` : '']
        .filter(Boolean)
        .join(' · ');
    });
  });

  sec.querySelectorAll('.pv-drug-chk').forEach((cb) => {
    cb.addEventListener('change', () => {
      cb.closest('.pv-check-line').classList.toggle('is-unchecked', !cb.checked);
      const cnt = sec.querySelectorAll('.pv-drug-chk:checked').length;
      const lbl = sec.querySelector('#pvItemCount');
      if (lbl) lbl.textContent = `${cnt}/${drugs.length}`;
    });
  });
  body.appendChild(sec);

  const runBtn = document.createElement('button');
  runBtn.type = 'button';
  runBtn.className = 'btn-primary btn-sm';
  runBtn.textContent = 'Kê lại lên HIS';
  runBtn.addEventListener('click', () => {
    const checkedIdx = new Set(
      Array.from(body.querySelectorAll('.pv-drug-chk:checked')).map((el) => Number(el.dataset.idx))
    );
    const newDays = parseNumSafe(body.querySelector('#pvRxDaysOverride')?.value);
    const selected = drugs
      .filter((_d, idx) => checkedIdx.has(idx))
      .map((d) => (newDays ? scaleDrugForDays(d, newDays) : { ...d }));
    if (!selected.length) return setStatus('Bạn đã bỏ tích toàn bộ thuốc.', 'warn');
    $('comboPreviewModal').classList.add('hidden');
    runPrevRxEntry(entry, selected);
  });
  stepsBox.appendChild(runBtn);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-ghost btn-sm';
  closeBtn.style.flex = '0 0 auto';
  closeBtn.textContent = 'Đóng';
  closeBtn.addEventListener('click', () => $('comboPreviewModal').classList.add('hidden'));
  stepsBox.appendChild(closeBtn);

  $('comboPreviewModal').classList.remove('hidden');
}

async function runPrevRxEntry(entry, customDrugs = null) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || /^(chrome|edge|about):/.test(tab.url || '')) {
    return setStatus('Hãy mở tab hệ thống HIS trước khi kê lại đơn cũ.', 'err');
  }
  chrome.runtime.sendMessage({
    type: 'HIS_RUN_PREV_RX',
    tabId: tab.id,
    entryId: entry.id,
    customDrugs
  });
}
// =========================================================================
// QUẢN LÝ: LIÊN KẾT KỊCH BẢN, LỌC MẪU THỪA & ĐƯA RA CHẠY NHANH
// =========================================================================

let unusedFilterActive = false;

function getLinkedCombosForItem(kind, itemId) {
  if (!itemId) return [];
  const keyMap = { form: 'formId', icd: 'icdId', svc: 'svcId', rx: 'rxId' };
  const prop = keyMap[kind];
  if (!prop) return [];
  return combos.filter((c) => c[prop] === itemId);
}

function buildUsageBadgeHtml(linkedCombos) {
  if (!linkedCombos.length) {
    return '<span class="usage-tag unused">Chưa gắn</span>';
  }
  const names = linkedCombos.map((c) => c.name).join(', ');
  const label = linkedCombos.length === 1 ? '1 kịch bản' : `${linkedCombos.length} kịch bản`;
  return `<span class="usage-tag used" title="Đang dùng trong: ${escapeAttr(names)}">${label}</span>`;
}

function updateManageBadges() {
  const counts = {
    form: templates.length,
    icd: icdTemplates.length,
    svc: svcTemplates.length,
    rx: rxTemplates.length
  };
  const mapIds = { form: 'cntSubForm', icd: 'cntSubIcd', svc: 'cntSubSvc', rx: 'cntSubRx' };
  Object.entries(mapIds).forEach(([k, id]) => {
    const el = $(id);
    if (el) el.textContent = counts[k] > 0 ? counts[k] : '';
  });

  const activeItems =
    activeSubTab === 'form'
      ? templates
      : activeSubTab === 'icd'
      ? icdTemplates
      : activeSubTab === 'svc'
      ? svcTemplates
      : rxTemplates;

  const unusedCount = activeItems.filter((it) => getLinkedCombosForItem(activeSubTab, it.id).length === 0).length;
  const cntEl = $('cntUnusedSub');
  const btn = $('btnFilterUnused');
  if (cntEl) cntEl.textContent = unusedCount > 0 ? unusedCount : '';
  if (btn) {
    btn.classList.toggle('active', unusedFilterActive);
    btn.classList.toggle('hidden', unusedCount === 0 && !unusedFilterActive);
    btn.title = unusedFilterActive
      ? `Đang lọc ${unusedCount} mẫu chưa gắn kịch bản (bấm để bỏ lọc)`
      : `Lọc ${unusedCount} mẫu chưa gắn kịch bản`;
  }
}

function setManageCountText(sub, shown, total, unit) {
  const inputMap = { form: 'searchInput', icd: 'icdSearchInput', svc: 'svcSearchInput', rx: 'rxSearchInput' };
  const inp = $(inputMap[sub]);
  if (!inp) return;
  inp.placeholder = total ? `Tìm trong ${total} ${unit}...` : `Tìm ${unit}...`;
}
async function promoteItemToQuick(kind, item) {
  if (!item?.id) return;
  const keyMap = { form: 'formId', icd: 'icdId', svc: 'svcId', rx: 'rxId' };
  const prop = keyMap[kind];
  if (!prop) return;

  const existingSingle = combos.find(
    (c) =>
      c[prop] === item.id &&
      !['formId', 'icdId', 'svcId', 'rxId'].some((k) => k !== prop && Boolean(c[k]))
  );
  if (existingSingle) {
    const ok = await askConfirm(
      'Đã có ở Chạy nhanh',
      `"${item.name}" đã có sẵn dưới tên "${existingSingle.name}". Vẫn tạo thêm một kịch bản mới?`,
      'Tạo thêm'
    );
    if (!ok) return;
  }

  combos.unshift({
    id: `combo_${Date.now()}`,
    name: item.name,
    formId: kind === 'form' ? item.id : '',
    icdId: kind === 'icd' ? item.id : '',
    svcId: kind === 'svc' ? item.id : '',
    rxId: kind === 'rx' ? item.id : '',
    pinned: false
  });
  await saveCombos();
  renderList();
  renderIcdList();
  renderSvcList();
  renderRxList();
  setStatus(`Đã đưa "${item.name}" ra tab Chạy nhanh.`, 'ok');
}

function openItemPreview(kind, item) {
  if (!item) return;
  closeAllPopovers();

  const kindLabels = {
    form: 'Biểu mẫu',
    icd: 'Mã bệnh ICD-10',
    svc: 'Bộ chỉ định dịch vụ',
    rx: 'Đơn thuốc mẫu'
  };
  const linked = getLinkedCombosForItem(kind, item.id);
  const linkText = linked.length
    ? `Đang gắn trong: ${linked.map((c) => c.name).join(', ')}`
    : 'Chưa gắn vào kịch bản nào';

  $('pvTitle').textContent = item.name || kindLabels[kind] || 'Xem nhanh';
  $('pvSub').textContent = `${kindLabels[kind] || ''} · ${linkText}`;

  const body = $('pvBody');
  const stepsBox = $('pvSteps');
  body.innerHTML = '';
  stepsBox.innerHTML = '';

  if (kind === 'form') {
    const fields = item.fields || [];
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    sec.innerHTML = `
      <div class="pv-sec-head">
        <span>Nội dung biểu mẫu</span>
        <span id="pvItemCount">${fields.length}/${fields.length}</span>
      </div>
      <div class="pv-list">
        ${
          fields.length
            ? fields
                .map(
                  (f, idx) => `<label class="pv-check-line">
                    <input type="checkbox" class="pv-form-chk" data-idx="${idx}" checked />
                    <span class="pv-line-main" title="${escapeAttr(`${f.label || f.selector}: ${f.value}`)}"><strong>${escapeHtml(f.label || f.selector)}</strong>: ${escapeHtml(String(f.value || '').replace(/\s+/g, ' '))}</span>
                  </label>`
                )
                .join('')
            : '<div class="pv-line-sub">Biểu mẫu chưa có mục nào.</div>'
        }
        ${item.urlMatch ? `<div class="pv-line-sub" style="padding:3px 3px 0;">Ưu tiên trang: ${escapeHtml(item.urlMatch)}</div>` : ''}
      </div>
    `;
    sec.querySelectorAll('.pv-form-chk').forEach((cb) => {
      cb.addEventListener('change', () => {
        cb.closest('.pv-check-line').classList.toggle('is-unchecked', !cb.checked);
        const cnt = sec.querySelectorAll('.pv-form-chk:checked').length;
        const lbl = sec.querySelector('#pvItemCount');
        if (lbl) lbl.textContent = `${cnt}/${fields.length}`;
      });
    });
    body.appendChild(sec);

    const runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.className = 'btn-primary btn-sm';
    runBtn.textContent = 'Điền lên HIS';
    runBtn.addEventListener('click', () => {
      const checkedIdx = new Set(
        Array.from(body.querySelectorAll('.pv-form-chk:checked')).map((el) => Number(el.dataset.idx))
      );
      const selected = fields.filter((_f, idx) => checkedIdx.has(idx));
      if (!selected.length) return setStatus('Bạn đã bỏ tích toàn bộ mục.', 'warn');
      $('comboPreviewModal').classList.add('hidden');
      runFill({ ...item, fields: selected });
    });
    stepsBox.appendChild(runBtn);
  } else if (kind === 'icd') {
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    sec.innerHTML = `
      <div class="pv-sec-head">
        <span>Chẩn đoán ICD-10</span>
        <span>${escapeHtml(item.benhChinh || '—')}</span>
      </div>
      <div class="pv-list">
        <div>Chính: <span class="icd-code">${escapeHtml(item.benhChinh || '—')}</span></div>
        ${item.benhPhu ? `<div>Phụ: ${escapeHtml(item.benhPhu)}</div>` : ''}
      </div>
    `;
    body.appendChild(sec);

    const runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.className = 'btn-primary btn-sm';
    runBtn.textContent = 'Điền mã bệnh lên HIS';
    runBtn.addEventListener('click', () => {
      $('comboPreviewModal').classList.add('hidden');
      runDiagnosisFill(item.benhChinh, item.benhPhu, item.name);
    });
    stepsBox.appendChild(runBtn);
  } else if (kind === 'svc') {
    const svcs = item.services || [];
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    sec.innerHTML = `
      <div class="pv-sec-head">
        <span>Dịch vụ (<span id="pvItemCount">${svcs.length}/${svcs.length}</span>)</span>
        <div class="pv-sec-tools">
          <select id="pvSvcDtOverride" class="pv-mini-ctrl" title="Đổi nhanh đối tượng cho lần chạy này">
            <option value="">Theo mẫu</option>
            <option value="Bảo hiểm">Bảo hiểm</option>
            <option value="Thu phí">Thu phí</option>
            <option value="Yêu cầu">Yêu cầu</option>
          </select>
        </div>
      </div>
      <div class="pv-list">
        ${svcs
          .map((s, idx) => {
            const label = s.tenDichVu && s.tenDichVu !== s.dichVu ? s.tenDichVu : s.dichVu;
            const meta = [s.doiTuong, s.soLuong && s.soLuong !== '1' ? `SL ${s.soLuong}` : ''].filter(Boolean).join(' · ');
            return `<label class="pv-check-line">
              <input type="checkbox" class="pv-svc-chk" data-idx="${idx}" checked />
              <span class="pv-line-main" title="${escapeAttr(`${s.dichVu} — ${label}`)}">${idx + 1}. <strong>${escapeHtml(label)}</strong></span>
              <span class="pv-line-sub pv-svc-meta" data-idx="${idx}">${escapeHtml(meta)}</span>
            </label>`;
          })
          .join('')}
      </div>
    `;
    const dtSelect = sec.querySelector('#pvSvcDtOverride');
    dtSelect.addEventListener('change', () => {
      const overrideDt = dtSelect.value;
      sec.querySelectorAll('.pv-svc-meta').forEach((el) => {
        const s = svcs[Number(el.dataset.idx)];
        const dt = overrideDt || s.doiTuong || '';
        el.textContent = [dt, s.soLuong && s.soLuong !== '1' ? `SL ${s.soLuong}` : ''].filter(Boolean).join(' · ');
      });
    });
    sec.querySelectorAll('.pv-svc-chk').forEach((cb) => {
      cb.addEventListener('change', () => {
        cb.closest('.pv-check-line').classList.toggle('is-unchecked', !cb.checked);
        const cnt = sec.querySelectorAll('.pv-svc-chk:checked').length;
        const lbl = sec.querySelector('#pvItemCount');
        if (lbl) lbl.textContent = `${cnt}/${svcs.length}`;
      });
    });
    body.appendChild(sec);

    const runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.className = 'btn-primary btn-sm';
    runBtn.textContent = 'Chỉ định lên HIS';
    runBtn.addEventListener('click', () => {
      const checkedIdx = new Set(
        Array.from(body.querySelectorAll('.pv-svc-chk:checked')).map((el) => Number(el.dataset.idx))
      );
      const dtOverride = body.querySelector('#pvSvcDtOverride')?.value || '';
      const selected = svcs
        .filter((_s, idx) => checkedIdx.has(idx))
        .map((s) => (dtOverride ? { ...s, doiTuong: dtOverride } : { ...s }));
      if (!selected.length) return setStatus('Bạn đã bỏ tích toàn bộ dịch vụ.', 'warn');
      $('comboPreviewModal').classList.add('hidden');
      runServices({ ...item, services: selected });
    });
    stepsBox.appendChild(runBtn);
  } else if (kind === 'rx') {
    const drugs = item.drugs || [];
    const baseDaySample = drugs.find((d) => parseNumSafe(d.soNgay) > 0)?.soNgay || '';
    const sec = document.createElement('div');
    sec.className = 'pv-sec';
    sec.innerHTML = `
      <div class="pv-sec-head">
        <span class="pv-head-lbl m-rx">${ICONS.typeRx}<span>Đơn thuốc (<span id="pvItemCount">${drugs.length}/${drugs.length}</span>)</span></span>
        <div class="pv-sec-tools">
          <span title="Đổi số ngày dùng thuốc" style="display:inline-flex;color:var(--muted);">${ICONS.calendar}</span>
          <input type="number" id="pvRxDaysOverride" class="pv-mini-num" min="1" max="90" placeholder="${escapeAttr(baseDaySample || '—')}" title="Nhập số ngày mới để tự tính lại SL thuốc cho lần kê này" />
        </div>
      </div>
      <div class="pv-list">
        ${drugs
          .map((d, idx) => {
            const qty = [d.soLuong ? `SL ${d.soLuong}` : '', d.soNgay ? `${d.soNgay}ng` : ''].filter(Boolean).join(' · ');
            const dose = [d.lieuDung, d.cachDung].filter(Boolean).join(' · ');
            return `<label class="pv-check-line">
              <input type="checkbox" class="pv-drug-chk" data-idx="${idx}" checked />
              <span class="pv-line-main" title="${escapeAttr(`${d.thuoc}${dose ? ` (${dose})` : ''}`)}">${idx + 1}. <strong>${escapeHtml(d.thuoc)}</strong>${dose ? ` — ${escapeHtml(dose)}` : ''}</span>
              <span class="pv-line-sub pv-drug-meta" data-idx="${idx}">${escapeHtml(qty)}</span>
            </label>`;
          })
          .join('')}
        ${item.benhChinh || item.benhPhu ? `<div class="pv-line-sub" style="padding:2px 3px 0;">ICD kèm: ${escapeHtml([item.benhChinh, item.benhPhu].filter(Boolean).join(' · '))}</div>` : ''}
        ${item.loiDan ? `<div class="pv-line-sub" style="padding:2px 3px 0;">Lời dặn: ${escapeHtml(item.loiDan)}</div>` : ''}
      </div>
    `;
    const daysInput = sec.querySelector('#pvRxDaysOverride');
    daysInput.addEventListener('input', () => {
      const newDays = parseNumSafe(daysInput.value);
      sec.querySelectorAll('.pv-drug-meta').forEach((el) => {
        const orig = drugs[Number(el.dataset.idx)];
        const scaled = newDays ? scaleDrugForDays(orig, newDays) : orig;
        el.textContent = [scaled.soLuong ? `SL ${scaled.soLuong}` : '', scaled.soNgay ? `${scaled.soNgay}ng` : '']
          .filter(Boolean)
          .join(' · ');
      });
    });
    sec.querySelectorAll('.pv-drug-chk').forEach((cb) => {
      cb.addEventListener('change', () => {
        cb.closest('.pv-check-line').classList.toggle('is-unchecked', !cb.checked);
        const cnt = sec.querySelectorAll('.pv-drug-chk:checked').length;
        const lbl = sec.querySelector('#pvItemCount');
        if (lbl) lbl.textContent = `${cnt}/${drugs.length}`;
      });
    });
    body.appendChild(sec);

    const runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.className = 'btn-primary btn-sm';
    runBtn.textContent = 'Kê đơn lên HIS';
    runBtn.addEventListener('click', () => {
      const checkedIdx = new Set(
        Array.from(body.querySelectorAll('.pv-drug-chk:checked')).map((el) => Number(el.dataset.idx))
      );
      const newDays = parseNumSafe(body.querySelector('#pvRxDaysOverride')?.value);
      const selected = drugs
        .filter((_d, idx) => checkedIdx.has(idx))
        .map((d) => (newDays ? scaleDrugForDays(d, newDays) : { ...d }));
      if (!selected.length) return setStatus('Bạn đã bỏ tích toàn bộ thuốc.', 'warn');
      $('comboPreviewModal').classList.add('hidden');
      runPrescription({ ...item, drugs: selected });
    });
    stepsBox.appendChild(runBtn);
  }

  if (inspectingUser) {
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-soft btn-sm';
    editBtn.textContent = 'Chỉnh sửa';
    editBtn.addEventListener('click', () => {
      $('comboPreviewModal').classList.add('hidden');
      if (kind === 'form') openEditor(item);
      else if (kind === 'icd') openIcdEditor(item);
      else if (kind === 'svc') openSvcEditor(item);
      else if (kind === 'rx') openRxEditor(item);
    });
    stepsBox.appendChild(editBtn);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-ghost btn-sm';
  closeBtn.style.flex = '0 0 auto';
  closeBtn.textContent = 'Đóng';
  closeBtn.addEventListener('click', () => $('comboPreviewModal').classList.add('hidden'));
  stepsBox.appendChild(closeBtn);

  $('comboPreviewModal').classList.remove('hidden');
}
// =========================================================================
// TAB 2 -> BIỂU MẪU
// =========================================================================

async function runCaptureForm() {
  setStatus('Đang đọc biểu mẫu trên HIS...', 'idle');
  try {
    await refreshCurrentContext();
    const frameResults = await executeInAllFrames('captureForm', {});
    const allFields = frameResults.flatMap((r) => r.fields || []);
    if (!allFields.length) return setStatus('Chưa có ô nào chứa dữ liệu trên màn hình HIS này.', 'warn');

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    openEditor(
      {
        id: null,
        name: (tab?.title || 'Biểu mẫu mới').slice(0, 50),
        urlMatch: extractUrlHint(tab?.url || ''),
        fields: allFields
      },
      true
    );
    setStatus(`Đã lấy ${allFields.length} mục từ HIS. Kiểm tra rồi bấm Lưu.`, 'ok');
  } catch (err) {
    setStatus(err.message || 'Không thể đọc biểu mẫu trên HIS.', 'err');
  }
}

async function runFill(tpl) {
  setStatus(`Đang điền "${tpl.name}"...`, 'idle');
  try {
    const frameResults = await executeInAllFrames('fill', { fields: tpl.fields, mode: uiPrefs.fillMode });
    const filledSet = new Set();
    const skippedSet = new Set();
    frameResults.forEach(({ filledIndices = [], skippedIndices = [] }) => {
      filledIndices.forEach((idx) => filledSet.add(idx));
      skippedIndices.forEach((idx) => skippedSet.add(idx));
    });

    const total = tpl.fields.length;
    const missing = total - new Set([...filledSet, ...skippedSet]).size;

    if (filledSet.size === 0 && skippedSet.size > 0) {
      setStatus('Các ô đều đã có chữ (đang để "Giữ" trong Cài đặt).', 'warn');
    } else if (missing > 0) {
      setStatus(`Đã điền ${filledSet.size}/${total} mục (${missing} không có ở trang này).`, 'warn', {
        showUndo: filledSet.size > 0
      });
    } else {
      setStatus(`Đã điền xong ${filledSet.size}/${total} mục.`, 'ok', { showUndo: filledSet.size > 0 });
    }
  } catch (err) {
    setStatus(err.message || 'Lỗi kết nối trang HIS.', 'err');
  }
}

async function runUndo() {
  try {
    const frameResults = await executeInAllFrames('undo');
    const totalRestored = frameResults.reduce((sum, r) => sum + (r.restored || 0), 0);
    setStatus(
      totalRestored > 0 ? `Đã hoàn tác ${totalRestored} ô vừa điền.` : 'Chưa có thao tác nào để hoàn tác.',
      totalRestored > 0 ? 'ok' : 'idle'
    );
  } catch (err) {
    setStatus(err.message || 'Lỗi hoàn tác.', 'err');
  }
}

function renderList() {
  const keyword = $('searchInput').value.trim();
  const container = $('templateList');
  container.innerHTML = '';

  const filtered = sortManageEntries(
    templates
      .map((tpl, origIdx) => ({
        item: tpl,
        tpl,
        origIdx,
        matched: isContextMatch(tpl),
        linked: getLinkedCombosForItem('form', tpl.id)
      }))
      .filter(({ tpl, linked }) => {
        if (unusedFilterActive && linked.length > 0) return false;
        if (!keyword) return true;
        const labels = (tpl.fields || []).map((f) => f.label || '').join(' ');
        return matchesViQuery(`${tpl.name} ${tpl.urlMatch || ''} ${labels}`, keyword);
      }),
    { isForm: true }
  );
  setManageCountText('form', filtered.length, templates.length, 'biểu mẫu');

  if (!filtered.length) {
    if (keyword || unusedFilterActive) {
      container.innerHTML = `
        <div class="empty-state">
          <div>Không tìm thấy biểu mẫu phù hợp.</div>
          <div class="empty-actions"><button type="button" class="btn-ghost btn-sm e-clear">Xóa bộ lọc</button></div>
        </div>`;
      container.querySelector('.e-clear').addEventListener('click', () => {
        unusedFilterActive = false;
        updateManageBadges();
        clearSearchInput('searchInput');
        renderList();
      });
    } else {
      container.innerHTML = `
        <div class="empty-state">
          <div>Chưa có biểu mẫu nào</div>
          <div class="empty-actions empty-cta">
            <button type="button" class="btn-soft btn-sm e-cap">Lấy từ HIS</button>
            <button type="button" class="btn-ghost btn-sm e-new">Tạo mới</button>
          </div>
        </div>`;
      container.querySelector('.e-cap').addEventListener('click', runCaptureForm);
      container.querySelector('.e-new').addEventListener('click', () => openEditor());
    }
    return;
  }

  filtered.forEach(({ tpl, matched, linked }, idx) => {
    const row = document.createElement('div');
    row.className = 'flat-row';
    row.title = 'Bấm để xem nhanh · Chuột phải để sửa/xóa · Nút ▶ để điền lên HIS';
    const preview = tpl.fields[0]?.label || tpl.fields[0]?.value || '';
    const subParts = [
      `<span>${tpl.fields.length} mục</span>`,
      buildUsageBadgeHtml(linked)
    ];
    if (matched) subParts.push('<span>Khớp trang</span>');
    else if (preview) subParts.push(`<span>${escapeHtml(preview)}</span>`);

    row.innerHTML = `
      <span class="slot-num is-idx${matched ? ' is-match' : ''}">${idx + 1}</span>
      <div class="flat-main">
        <div class="flat-title"><span>${escapeHtml(tpl.name)}</span></div>
        <div class="flat-sub">${subParts.join('<span class="meta-sep">·</span>')}</div>
      </div>
      <div class="row-actions">
        <button type="button" class="icon-btn sm act-run" title="Điền biểu mẫu này lên HIS">${ICONS.play}</button>
      </div>
    `;

    row.addEventListener('click', (e) => {
      if (e.target.closest('.act-run')) return;
      openItemPreview('form', tpl);
    });
    row.querySelector('.act-run').addEventListener('click', (e) => {
      e.stopPropagation();
      runFill(tpl);
    });
    row.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (document.body.classList.contains('is-locked')) return;
      openRowMenu(e, [
        { label: 'Chạy điền lên HIS', icon: ICONS.play, onClick: () => runFill(tpl) },
        { label: 'Đưa ra Chạy nhanh', icon: ICONS.typeCombo, onClick: () => promoteItemToQuick('form', tpl) },
        { label: 'Chỉnh sửa', icon: ICONS.edit, onClick: () => openEditor(tpl) },
        {
          label: 'Tạo tương tự',
          icon: ICONS.copy,
          onClick: async () => {
            const copy = JSON.parse(JSON.stringify(tpl));
            copy.id = `tpl_${Date.now()}`;
            copy.name = `${tpl.name} (Mới)`;
            templates.unshift(copy);
            await saveTemplates();
            openEditor(copy);
            $('tplName').focus();
            $('tplName').select();
            setStatus(`Đã tạo bản tương tự "${tpl.name}".`, 'ok');
          }
        },
        { sep: true },
        {
          label: 'Xóa biểu mẫu',
          icon: ICONS.trash,
          danger: true,
          onClick: async () => {
            const curLinked = getLinkedCombosForItem('form', tpl.id);
            const msg = curLinked.length
              ? `Biểu mẫu "${tpl.name}" đang gắn trong ${curLinked.length} kịch bản (${curLinked.map((c) => c.name).join(', ')}). Nếu xóa, bước này sẽ tự gỡ khỏi các kịch bản đó.`
              : `Xóa biểu mẫu "${tpl.name}"?`;
            if (!(await askConfirm('Xóa biểu mẫu', msg))) return;
            templates = templates.filter((t) => t.id !== tpl.id);
            if (curLinked.length) {
              combos = combos.map((c) => (c.formId === tpl.id ? { ...c, formId: '' } : c));
              await saveLocalStorageSafe({ [STORAGE_KEYS.combos]: combos });
            }
            await saveTemplates();
            setStatus('Đã xóa biểu mẫu.', 'idle');
          }
        }
      ]);
    });

    container.appendChild(row);
  });
}

function autoResizeFieldTextarea(ta) {
  if (!ta) return;
  const text = String(ta.value || '');
  const lines = text.split('\n').length;
  const approxRows = Math.max(lines, Math.ceil(text.length / 40));
  ta.rows = Math.min(6, Math.max(1, approxRows));
}

function filterEditorFields() {
  const q = $('fieldFilterInput')?.value.trim() || '';
  const rows = Array.from($('fieldsContainer').querySelectorAll('.field-item'));
  let shown = 0;
  rows.forEach((row) => {
    const lbl = row.querySelector('.f-label')?.value || '';
    const val = row.querySelector('.f-value')?.value || '';
    const sel = row.querySelector('.f-selector')?.value || '';
    const match = !q || matchesViQuery(`${lbl} ${val} ${sel}`, q);
    row.classList.toggle('hidden', !match);
    if (match) shown++;
  });
  if ($('fieldFilterCount')) {
    $('fieldFilterCount').textContent = q ? `${shown}/${rows.length} mục` : `${rows.length} mục`;
  }
}
function setFormTechVisible(visible) {
  const show = Boolean(visible);
  const box = $('fieldsContainer');
  if (!box) return;
  box.classList.toggle('show-tech', show);
  $('btnToggleFormTech')?.classList.toggle('active', show);
  box.querySelectorAll('details.tech-box').forEach((d) => {
    d.open = show;
  });
}
function updateFieldRowMeta(row) {
  const hasSel = Boolean(row.querySelector('.f-selector').value.trim());
  const typeVal = row.querySelector('.f-type').value;
  const delayVal = Number(row.querySelector('.f-delay').value) || 0;

  const pickBtn = row.querySelector('.f-pick');
  if (pickBtn) {
    pickBtn.classList.toggle('is-linked', hasSel);
    pickBtn.classList.toggle('is-unlinked', !hasSel);
    pickBtn.title = hasSel ? 'Đã nối ô HIS — bấm để chọn lại' : 'Chưa nối ô HIS — bấm để chọn trên HIS';
  }

  const delayText = delayVal > 0 ? ` · ${delayVal}ms` : '';
  const techLabel = row.querySelector('.f-tech-label');
  if (techLabel) techLabel.textContent = `Kỹ thuật (${TYPE_NAMES[typeVal] || typeVal}${delayText})`;
}

function addFieldRow(field = { selector: '', label: '', type: 'text', value: '', delayMs: 0 }) {
  const row = document.createElement('div');
  row.className = 'field-item';
  row.innerHTML = `
    <div class="row-gap" style="gap:4px;">
      ${ICONS.drag}
      <input type="text" class="f-label" placeholder="Tên mục (VD: Toàn thân)" value="${escapeAttr(field.label || '')}" />
      <button type="button" class="icon-btn sm f-pick" title="Chọn ô trên HIS">${ICONS.crosshair}</button>
      <button type="button" class="icon-btn sm f-test" title="Kiểm tra trên HIS">${ICONS.eye}</button>
      <button type="button" class="icon-btn sm danger f-remove" title="Xóa">${ICONS.close}</button>
    </div>
    <textarea class="f-value" rows="1" placeholder="Nội dung sẽ điền...">${escapeHtml(field.value || '')}</textarea>
    <details class="tech-box">
      <summary><span class="f-tech-label">Kỹ thuật</span>${ICONS.chevDown}</summary>
      <div class="tech-grid">
        <input type="text" class="f-selector" placeholder="CSS Selector" value="${escapeAttr(field.selector || '')}" />
        <select class="f-type">
          <option value="text" ${field.type === 'text' ? 'selected' : ''}>Ô chữ</option>
          <option value="select2" ${field.type === 'select2' ? 'selected' : ''}>Danh sách tìm</option>
          <option value="select" ${field.type === 'select' ? 'selected' : ''}>Danh sách chọn</option>
          <option value="radio" ${field.type === 'radio' ? 'selected' : ''}>Chọn 1</option>
          <option value="checkbox" ${field.type === 'checkbox' ? 'selected' : ''}>Tích chọn</option>
          <option value="richtext" ${field.type === 'richtext' ? 'selected' : ''}>Văn bản dài</option>
        </select>
        <input type="number" class="f-delay" min="0" step="50" value="${Number(field.delayMs) || 0}" title="Chờ trước khi điền (ms)" placeholder="ms" />
      </div>
    </details>
  `;

  const valTa = row.querySelector('.f-value');
  autoResizeFieldTextarea(valTa);
  valTa.addEventListener('input', () => autoResizeFieldTextarea(valTa));

  row.querySelector('.f-selector').addEventListener('input', () => updateFieldRowMeta(row));
  row.querySelector('.f-type').addEventListener('change', () => updateFieldRowMeta(row));
  row.querySelector('.f-delay').addEventListener('input', () => updateFieldRowMeta(row));
  row.querySelector('.f-test').addEventListener('click', () => {
    testFieldGeneric({
      selector: row.querySelector('.f-selector').value.trim(),
      label: row.querySelector('.f-label').value.trim(),
      type: row.querySelector('.f-type').value
    });
  });
  row.querySelector('.f-pick').addEventListener('click', () => {
    startPickTarget({ id: `row_${Math.random()}`, kind: 'fieldRow', row }, row.querySelector('.f-label').value.trim() || 'ô biểu mẫu');
  });
  row.querySelector('.f-remove').addEventListener('click', () => {
    if (pickingState?.row === row) stopPicking(true);
    row.remove();
    filterEditorFields();
  });

  updateFieldRowMeta(row);
  if ($('fieldsContainer')?.classList.contains('show-tech')) {
    row.querySelector('details.tech-box').open = true;
  }
  $('fieldsContainer').appendChild(row);
  filterEditorFields();
}

async function runAppendCaptureForm() {
  setStatus('Đang quét thêm các ô có dữ liệu từ HIS...', 'idle');
  try {
    const excludeSelectors = [
      icdMap.benhChinh,
      icdMap.benhPhu,
      svcMap.doiTuong,
      svcMap.dichVu,
      svcMap.chiTiet,
      svcMap.soLuong,
      svcMap.noiThucHien,
      rxMap.kho,
      rxMap.thuoc,
      rxMap.soLuong,
      rxMap.lieuLan,
      rxMap.soLan,
      rxMap.soNgay,
      rxMap.lieuDung,
      rxMap.cachDung,
      rxMap.loiDan
    ].filter(Boolean);

    const frameResults = await executeInAllFrames('captureForm', { excludeSelectors });
    const captured = frameResults.flatMap((r) => r.fields || []);
    if (!captured.length) return setStatus('Không thấy ô nào có dữ liệu trên màn hình HIS này.', 'warn');

    const rows = Array.from($('fieldsContainer').querySelectorAll('.field-item'));
    const existingSels = new Set(rows.map((r) => r.querySelector('.f-selector').value.trim()).filter(Boolean));
    const existingLabels = new Set(rows.map((r) => normViSearch(r.querySelector('.f-label').value)).filter(Boolean));

    const emptyFirst =
      rows.length === 1 &&
      !rows[0].querySelector('.f-selector').value.trim() &&
      !rows[0].querySelector('.f-label').value.trim() &&
      !rows[0].querySelector('.f-value').value.trim()
        ? rows[0]
        : null;

    let added = 0;
    let skipped = 0;
    captured.forEach((f) => {
      const sel = (f.selector || '').trim();
      const normLbl = normViSearch(f.label || '');
      if ((sel && existingSels.has(sel)) || (normLbl && existingLabels.has(normLbl))) {
        skipped++;
        return;
      }
      if (sel) existingSels.add(sel);
      if (normLbl) existingLabels.add(normLbl);
      if (added === 0 && emptyFirst) emptyFirst.remove();
      addFieldRow(f);
      added++;
    });

    if ($('fieldFilterInput')?.value) {
      $('fieldFilterInput').value = '';
      filterEditorFields();
    }
    if (added > 0) $('fieldsContainer').lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    setStatus(
      added > 0
        ? `Đã quét thêm ${added} mục mới từ HIS${skipped ? ` (bỏ qua ${skipped} mục đã có)` : ''}.`
        : `Tất cả ${skipped} mục trên HIS đều đã có trong biểu mẫu.`,
      added > 0 ? 'ok' : 'warn'
    );
  } catch (err) {
    setStatus(err.message || 'Không thể quét thêm từ HIS.', 'err');
  }
}

function openEditor(tpl = null, isNewDraft = false) {
  editingId = tpl && !isNewDraft ? tpl.id : null;
  $('formEditorTitle').textContent = editingId ? 'Chỉnh sửa biểu mẫu' : 'Tạo biểu mẫu';
  $('tplName').value = tpl ? tpl.name : '';
  $('tplUrlMatch').value = tpl ? tpl.urlMatch || '' : '';
  if ($('fieldFilterInput')) $('fieldFilterInput').value = '';
  $('fieldsContainer').innerHTML = '';

  const fields = tpl?.fields?.length ? tpl.fields : [{ selector: '', label: '', type: 'text', value: '', delayMs: 0 }];
  fields.forEach(addFieldRow);
  filterEditorFields();
  setFormTechVisible(false);
  $('manageHeader').classList.add('hidden');
  $('templateList').classList.add('hidden');
  $('editorView').classList.remove('hidden');
}

function closeEditor() {
  if (pickingState) stopPicking(true);
  editingId = null;
  $('editorView').classList.add('hidden');
  $('manageHeader').classList.remove('hidden');
  $('templateList').classList.remove('hidden');
  if (comboReturnDraft) resumeComboAfterSubEdit();
}

async function handleSave() {
  if (pickingState) await stopPicking(true);
  const name = $('tplName').value.trim();
  const urlMatch = $('tplUrlMatch').value.trim();
  if (!name) return setStatus('Hãy đặt tên cho biểu mẫu.', 'err');

  const fields = Array.from($('fieldsContainer').querySelectorAll('.field-item'))
    .map((row) => ({
      selector: row.querySelector('.f-selector').value.trim(),
      label: row.querySelector('.f-label').value.trim(),
      type: row.querySelector('.f-type').value,
      delayMs: Math.max(0, Number(row.querySelector('.f-delay').value) || 0),
      value: row.querySelector('.f-value').value
    }))
    .filter((f) => f.selector || f.label);

  if (!fields.length) return setStatus('Cần ít nhất 1 mục đã chọn ô hoặc có tên.', 'err');

  let savedId = editingId;
  if (editingId) {
    templates = templates.map((t) => (t.id === editingId ? { ...t, name, urlMatch, fields } : t));
  } else {
    savedId = `tpl_${Date.now()}`;
    templates.unshift({ id: savedId, name, urlMatch, fields });
  }
  if (comboReturnDraft) comboReturnDraft.formId = savedId;

  await saveTemplates();
  const wasEditingId = editingId;
  const returningToCombo = Boolean(comboReturnDraft);
  closeEditor();
  setStatus(`Đã lưu biểu mẫu "${name}".`, 'ok');
  if (wasEditingId && !returningToCombo) {
    await promptSyncAssignedCombos(getLinkedCombosForItem('form', wasEditingId), `biểu mẫu "${name}"`);
  }
}
// =========================================================================
// TAB 2 -> MÃ BỆNH ICD10
// =========================================================================

async function runCaptureIcd() {
  if (!icdMap.benhChinh && !icdMap.benhPhu) {
    toggleSettings(true, 'his');
    return setStatus('Hãy kết nối 2 ô Mã bệnh trước để quét ngược từ HIS.', 'warn');
  }

  setStatus('Đang đọc mã bệnh đang chọn trên HIS...', 'idle');
  try {
    const results = await executeInAllFrames('captureDiagnosis', { map: icdMap });
    const hit = results.find((r) => r.matchedFrame && (r.benhChinh || r.benhPhu));
    if (!hit) return setStatus('Chưa thấy mã bệnh nào được chọn trên màn hình HIS này.', 'warn');

    $('quickIcdChinh').value = hit.benhChinh || '';
    $('quickIcdPhu').value = hit.benhPhu || '';
    openIcdEditor(null, {
      name: hit.benhChinh ? `Bộ mã ${hit.benhChinh}` : 'Bộ mã bệnh mới',
      benhChinh: hit.benhChinh || '',
      benhPhu: hit.benhPhu || ''
    });
    setStatus('Đã quét mã bệnh từ HIS. Đặt tên rồi bấm Lưu.', 'ok');
  } catch (err) {
    setStatus(err.message || 'Không thể đọc mã bệnh từ HIS.', 'err');
  }
}

function renderIcdList() {
  const keyword = $('icdSearchInput').value.trim();
  const container = $('icdList');
  container.innerHTML = '';

  const filtered = sortManageEntries(
    icdTemplates
      .map((item, origIdx) => ({ item, origIdx, linked: getLinkedCombosForItem('icd', item.id) }))
      .filter(({ item, linked }) => {
        if (unusedFilterActive && linked.length > 0) return false;
        if (!keyword) return true;
        return matchesViQuery(`${item.name} ${item.benhChinh || ''} ${item.benhPhu || ''}`, keyword);
      })
  );
  setManageCountText('icd', filtered.length, icdTemplates.length, 'mã bệnh');

  if (!filtered.length) {
    if (keyword || unusedFilterActive) {
      container.innerHTML = `
        <div class="empty-state">
          <div>Không tìm thấy bộ mã bệnh phù hợp.</div>
          <div class="empty-actions"><button type="button" class="btn-ghost btn-sm e-clear">Xóa bộ lọc</button></div>
        </div>`;
      container.querySelector('.e-clear').addEventListener('click', () => {
        unusedFilterActive = false;
        updateManageBadges();
        clearSearchInput('icdSearchInput');
        renderIcdList();
      });
    } else {
      container.innerHTML = `
        <div class="empty-state">
          <div>Chưa có bộ mã bệnh lưu sẵn</div>
          <div class="empty-actions empty-cta">
            <button type="button" class="btn-soft btn-sm e-cap">Lấy từ HIS</button>
            <button type="button" class="btn-ghost btn-sm e-new">Tạo mới</button>
          </div>
        </div>`;
      container.querySelector('.e-cap').addEventListener('click', runCaptureIcd);
      container.querySelector('.e-new').addEventListener('click', () => openIcdEditor());
    }
    return;
  }

  filtered.forEach(({ item, linked }, idx) => {
    const row = document.createElement('div');
    row.className = 'flat-row';
    row.title = 'Bấm để xem nhanh · Chuột phải để sửa/xóa · Nút ▶ để điền mã bệnh lên HIS';
    const subParts = [];
    if (item.benhChinh) subParts.push(`<span class="icd-code">${escapeHtml(item.benhChinh)}</span>`);
    if (item.benhPhu) subParts.push(`<span>Phụ: ${escapeHtml(item.benhPhu)}</span>`);
    subParts.push(buildUsageBadgeHtml(linked));

    row.innerHTML = `
      <span class="slot-num is-idx">${idx + 1}</span>
      <div class="flat-main">
        <div class="flat-title"><span>${escapeHtml(item.name)}</span></div>
        <div class="flat-sub">${subParts.join('<span class="meta-sep">·</span>')}</div>
      </div>
      <div class="row-actions">
        <button type="button" class="icon-btn sm act-run" title="Điền mã bệnh này lên HIS">${ICONS.play}</button>
      </div>
    `;

    row.addEventListener('click', (e) => {
      if (e.target.closest('.act-run')) return;
      openItemPreview('icd', item);
    });
    row.querySelector('.act-run').addEventListener('click', (e) => {
      e.stopPropagation();
      runDiagnosisFill(item.benhChinh, item.benhPhu, item.name);
    });
    row.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (document.body.classList.contains('is-locked')) return;
      openRowMenu(e, [
        { label: 'Điền mã bệnh lên HIS', icon: ICONS.play, onClick: () => runDiagnosisFill(item.benhChinh, item.benhPhu, item.name) },
        { label: 'Đưa ra Chạy nhanh', icon: ICONS.typeCombo, onClick: () => promoteItemToQuick('icd', item) },
        { label: 'Chỉnh sửa', icon: ICONS.edit, onClick: () => openIcdEditor(item) },
        {
          label: 'Tạo tương tự',
          icon: ICONS.copy,
          onClick: async () => {
            const copy = { ...item, id: `icd_${Date.now()}`, name: `${item.name} (Mới)` };
            icdTemplates.unshift(copy);
            await saveIcdTemplates();
            openIcdEditor(copy);
            $('icdName').focus();
            $('icdName').select();
            setStatus(`Đã tạo bản tương tự "${item.name}".`, 'ok');
          }
        },
        { sep: true },
        {
          label: 'Xóa bộ mã',
          icon: ICONS.trash,
          danger: true,
          onClick: async () => {
            const curLinked = getLinkedCombosForItem('icd', item.id);
            const msg = curLinked.length
              ? `Bộ mã "${item.name}" đang gắn trong ${curLinked.length} kịch bản (${curLinked.map((c) => c.name).join(', ')}). Nếu xóa, bước này sẽ tự gỡ khỏi các kịch bản đó.`
              : `Xóa bộ mã "${item.name}"?`;
            if (!(await askConfirm('Xóa bộ mã bệnh', msg))) return;
            icdTemplates = icdTemplates.filter((x) => x.id !== item.id);
            if (curLinked.length) {
              combos = combos.map((c) => (c.icdId === item.id ? { ...c, icdId: '' } : c));
              await saveLocalStorageSafe({ [STORAGE_KEYS.combos]: combos });
            }
            await saveIcdTemplates();
            setStatus('Đã xóa bộ mã bệnh.', 'idle');
          }
        }
      ]);
    });
    container.appendChild(row);
  });
}

function openIcdEditor(item = null, prefill = null) {
  if (pickingState) stopPicking(true);
  editingIcdId = item ? item.id : null;
  $('icdEditorTitle').textContent = editingIcdId ? 'Sửa bộ mã bệnh' : 'Lưu bộ mã bệnh';
  $('icdName').value = item ? item.name : prefill?.name || '';
  $('icdChinhInput').value = item ? item.benhChinh || '' : prefill?.benhChinh || '';
  $('icdPhuInput').value = item ? item.benhPhu || '' : prefill?.benhPhu || '';

  $('manageHeader').classList.add('hidden');
  $('icdQuickBox').classList.add('hidden');
  $('icdList').classList.add('hidden');
  $('icdEditorView').classList.remove('hidden');
}

function closeIcdEditor() {
  editingIcdId = null;
  $('icdEditorView').classList.add('hidden');
  $('manageHeader').classList.remove('hidden');
  $('icdQuickBox').classList.remove('hidden');
  $('icdList').classList.remove('hidden');
  if (comboReturnDraft) resumeComboAfterSubEdit();
}

async function handleIcdSave() {
  const name = $('icdName').value.trim();
  const benhChinh = $('icdChinhInput').value.trim();
  const benhPhu = $('icdPhuInput').value.trim();

  if (!name) return setStatus('Hãy đặt tên cho bộ mã bệnh.', 'err');
  if (!benhChinh && !benhPhu) return setStatus('Cần nhập ít nhất Bệnh chính hoặc Bệnh phụ.', 'err');

  let savedId = editingIcdId;
  if (editingIcdId) {
    icdTemplates = icdTemplates.map((x) => (x.id === editingIcdId ? { ...x, name, benhChinh, benhPhu } : x));
  } else {
    savedId = `icd_${Date.now()}`;
    icdTemplates.unshift({ id: savedId, name, benhChinh, benhPhu });
  }
  if (comboReturnDraft) comboReturnDraft.icdId = savedId;

  learnIcds(benhChinh, benhPhu, { [benhChinh.toUpperCase()]: name });
  await saveIcdTemplates();
  const wasEditingId = editingIcdId;
  const returningToCombo = Boolean(comboReturnDraft);
  closeIcdEditor();
  setStatus(`Đã lưu bộ mã "${name}".`, 'ok');
  if (wasEditingId && !returningToCombo) {
    await promptSyncAssignedCombos(getLinkedCombosForItem('icd', wasEditingId), `bộ mã "${name}"`);
  }
}
async function runDiagnosisFill(benhChinh, benhPhu, title = '') {
  setStatus(`Đang chọn mã bệnh${title ? ` "${title}"` : ''}...`, 'idle');
  try {
    const results = await executeInAllFrames('fillDiagnosis', {
      map: icdMap,
      benhChinh,
      benhPhu,
      overwriteSecondary: Boolean(uiPrefs.overwriteIcdPhu),
      speed: uiPrefs.speedMode || 'normal'
    });

    const hit = results.find((r) => r.matchedFrame);
    if (!hit) {
      if (!icdMap.benhChinh && !icdMap.benhPhu) {
        toggleSettings(true, 'his');
        return setStatus('Không tự nhận diện được ô Mã bệnh — hãy nối thủ công trong Cài đặt.', 'warn');
      }
      return setStatus('Không thấy ô Bệnh chính/phụ trên trang HIS này.', 'err');
    }

    if (hit.healedIcdMap) {
      icdMap = { ...icdMap, ...hit.healedIcdMap };
      await saveIcdMap();
    }

    const parts = [];
    if (hit.chinhRequested) parts.push(`Chính: ${hit.chinhOk ? 'Xong' : 'Lỗi'}`);
    if (hit.phuTotal > 0) parts.push(`Phụ: ${hit.phuOk}/${hit.phuTotal}`);

    if (hit.failed.length === 0) setStatus(`Đã chọn xong (${parts.join(' · ')})`, 'ok');
    else setStatus(`${parts.join(' · ')} — Thiếu: ${hit.failed.join(', ')}`, 'warn');
  } catch (err) {
    setStatus(err.message || 'Lỗi khi chọn mã bệnh.', 'err');
  }
}
// =========================================================================
// TAB 2 -> CHỈ ĐỊNH DỊCH VỤ (CLS)
// =========================================================================

async function runCaptureSvc() {
  setStatus('Đang quét bảng Chỉ định dịch vụ trên HIS...', 'idle');
  try {
    const results = await executeInAllFrames('captureServices', { map: svcMap });
    const hit = results.find((r) => r.matchedFrame && r.services?.length > 0);
    if (!hit) return setStatus('Chưa thấy dịch vụ nào trong bảng Chỉ định dịch vụ.', 'warn');

    openSvcEditor(
      {
        id: null,
        name: `Bộ dịch vụ từ HIS (${hit.services.length} DV)`,
        defaultDoiTuong: hit.services[0]?.doiTuong || 'Bảo hiểm',
        services: hit.services
      },
      true
    );
    setStatus(`Đã quét ${hit.services.length} dịch vụ từ HIS. Kiểm tra rồi bấm Lưu.`, 'ok');
  } catch (err) {
    setStatus(err.message || 'Không thể quét dịch vụ trên HIS.', 'err');
  }
}

async function runAppendCaptureSvc() {
  setStatus('Đang quét thêm dịch vụ từ bảng HIS...', 'idle');
  try {
    const results = await executeInAllFrames('captureServices', { map: svcMap });
    const hit = results.find((r) => r.matchedFrame && r.services?.length > 0);
    if (!hit) return setStatus('Chưa thấy dịch vụ nào trong bảng Chỉ định dịch vụ.', 'warn');

    const rows = Array.from($('svcItemsContainer').querySelectorAll('.drug-item'));
    const existingKeys = new Set(
      rows
        .map((r) => {
          const dv = normViSearch(r.querySelector('.s-dv')?.value);
          const ct = normViSearch(r.querySelector('.s-chitiet')?.value);
          return dv ? `${dv}|${ct}` : '';
        })
        .filter(Boolean)
    );

    const emptyFirst =
      rows.length === 1 && !rows[0].querySelector('.s-dv')?.value.trim() ? rows[0] : null;

    let added = 0;
    let skipped = 0;
    hit.services.forEach((s) => {
      const key = `${normViSearch(s.dichVu)}|${normViSearch(s.chiTiet)}`;
      if (!s.dichVu || existingKeys.has(key)) {
        skipped++;
        return;
      }
      existingKeys.add(key);
      if (added === 0 && emptyFirst) emptyFirst.remove();
      addSvcRow(s);
      added++;
    });

    if (added > 0) $('svcItemsContainer').lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setStatus(
      added > 0
        ? `Đã quét thêm ${added} dịch vụ mới${skipped ? ` (bỏ qua ${skipped} DV đã có)` : ''}.`
        : `Tất cả ${skipped} dịch vụ trên HIS đều đã có trong bộ.`,
      added > 0 ? 'ok' : 'warn'
    );
  } catch (err) {
    setStatus(err.message || 'Không thể quét thêm dịch vụ từ HIS.', 'err');
  }
}

function renderSvcList() {
  const keyword = $('svcSearchInput')?.value.trim() || '';
  const container = $('svcList');
  if (!container) return;
  container.innerHTML = '';

  const filtered = sortManageEntries(
    svcTemplates
      .map((svc, origIdx) => ({ item: svc, svc, origIdx, linked: getLinkedCombosForItem('svc', svc.id) }))
      .filter(({ svc, linked }) => {
        if (unusedFilterActive && linked.length > 0) return false;
        if (!keyword) return true;
        const text = (svc.services || []).map((x) => `${x.dichVu} ${x.tenDichVu || ''}`).join(' ');
        return matchesViQuery(`${svc.name} ${text}`, keyword);
      })
  );
  setManageCountText('svc', filtered.length, svcTemplates.length, 'bộ DV');

  if (!filtered.length) {
    if (keyword || unusedFilterActive) {
      container.innerHTML = `
        <div class="empty-state">
          <div>Không tìm thấy bộ dịch vụ phù hợp.</div>
          <div class="empty-actions"><button type="button" class="btn-ghost btn-sm e-clear">Xóa bộ lọc</button></div>
        </div>`;
      container.querySelector('.e-clear').addEventListener('click', () => {
        unusedFilterActive = false;
        updateManageBadges();
        clearSearchInput('svcSearchInput');
        renderSvcList();
      });
    } else {
      container.innerHTML = `
        <div class="empty-state">
          <div>Chưa có bộ chỉ định dịch vụ nào</div>
          <div class="empty-actions empty-cta">
            <button type="button" class="btn-soft btn-sm e-cap">Lấy từ HIS</button>
            <button type="button" class="btn-ghost btn-sm e-new">Tạo mới</button>
          </div>
        </div>`;
      container.querySelector('.e-cap').addEventListener('click', runCaptureSvc);
      container.querySelector('.e-new').addEventListener('click', () => openSvcEditor());
    }
    return;
  }

  filtered.forEach(({ svc, linked }, idx) => {
    const row = document.createElement('div');
    row.className = 'flat-row';
    row.title = 'Bấm để xem nhanh · Chuột phải để sửa/xóa · Nút ▶ để chỉ định lên HIS';

    const preview = (svc.services || [])
      .slice(0, 2)
      .map((x) => x.tenDichVu || x.dichVu)
      .join(', ');
    const more = (svc.services || []).length > 2 ? '…' : '';
    const subParts = [
      `<span class="m-tag m-svc">${(svc.services || []).length} DV</span>`,
      buildUsageBadgeHtml(linked)
    ];
    if (preview) subParts.push(`<span>${escapeHtml(preview + more)}</span>`);

    row.innerHTML = `
      <span class="slot-num is-idx">${idx + 1}</span>
      <div class="flat-main">
        <div class="flat-title"><span>${escapeHtml(svc.name)}</span></div>
        <div class="flat-sub">${subParts.join('<span class="meta-sep">·</span>')}</div>
      </div>
      <div class="row-actions">
        <button type="button" class="icon-btn sm act-run" title="Chỉ định bộ dịch vụ này lên HIS">${ICONS.play}</button>
      </div>
    `;

    row.addEventListener('click', (e) => {
      if (e.target.closest('.act-run')) return;
      openItemPreview('svc', svc);
    });
    row.querySelector('.act-run').addEventListener('click', (e) => {
      e.stopPropagation();
      runServices(svc);
    });
    row.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (document.body.classList.contains('is-locked')) return;
      openRowMenu(e, [
        { label: 'Chạy chỉ định lên HIS', icon: ICONS.play, onClick: () => runServices(svc) },
        { label: 'Đưa ra Chạy nhanh', icon: ICONS.typeCombo, onClick: () => promoteItemToQuick('svc', svc) },
        { label: 'Chỉnh sửa', icon: ICONS.edit, onClick: () => openSvcEditor(svc) },
        {
          label: 'Tạo tương tự',
          icon: ICONS.copy,
          onClick: async () => {
            const copy = JSON.parse(JSON.stringify(svc));
            copy.id = `svc_${Date.now()}`;
            copy.name = `${svc.name} (Mới)`;
            svcTemplates.unshift(copy);
            await saveSvcTemplates();
            openSvcEditor(copy);
            $('svcName').focus();
            $('svcName').select();
            setStatus(`Đã tạo bản tương tự "${svc.name}".`, 'ok');
          }
        },
        { sep: true },
        {
          label: 'Xóa bộ dịch vụ',
          icon: ICONS.trash,
          danger: true,
          onClick: async () => {
            const curLinked = getLinkedCombosForItem('svc', svc.id);
            const msg = curLinked.length
              ? `Bộ dịch vụ "${svc.name}" đang gắn trong ${curLinked.length} kịch bản (${curLinked.map((c) => c.name).join(', ')}). Nếu xóa, bước này sẽ tự gỡ khỏi các kịch bản đó.`
              : `Xóa bộ "${svc.name}"?`;
            if (!(await askConfirm('Xóa bộ dịch vụ', msg))) return;
            svcTemplates = svcTemplates.filter((item) => item.id !== svc.id);
            if (curLinked.length) {
              combos = combos.map((c) => (c.svcId === svc.id ? { ...c, svcId: '' } : c));
              await saveLocalStorageSafe({ [STORAGE_KEYS.combos]: combos });
            }
            await saveSvcTemplates();
            setStatus('Đã xóa bộ dịch vụ.', 'idle');
          }
        }
      ]);
    });
    container.appendChild(row);
  });
}

function updateSvcExtraIndicator(card) {
  const defDt = $('svcDefaultDt').value.trim();
  const dt = card.querySelector('.s-dt').value.trim();
  const hasExtra = Boolean(
    (dt && dt !== defDt) ||
    card.querySelector('.s-chitiet').value.trim() ||
    card.querySelector('.s-noi').value.trim()
  );
  card.querySelector('.drug-toggle').classList.toggle('has-extra', hasExtra);
}

function addSvcRow(item = {}) {
  const defDt = item.doiTuong ?? $('svcDefaultDt').value.trim();
  const card = document.createElement('div');
  card.className = 'drug-item';
  card.innerHTML = `
    <div class="drug-main-row" style="grid-template-columns: 16px 1fr 46px 24px 24px;">
      ${ICONS.drag}
      <input type="text" class="s-dv" list="dlSvcCatalog" placeholder="Mã hoặc tên dịch vụ *" value="${escapeAttr(item.dichVu || '')}" title="${escapeAttr(item.tenDichVu || item.dichVu || '')}" />
      <input type="text" class="d-sl s-sl" placeholder="SL" title="Số lượng" value="${escapeAttr(item.soLuong || '1')}" />
      <button type="button" class="icon-btn sm drug-toggle" title="Mở rộng chỉnh Đối tượng, Mô tả chi tiết, Nơi thực hiện">${ICONS.chevDown}</button>
      <button type="button" class="icon-btn sm danger s-del" title="Xóa dịch vụ">${ICONS.close}</button>
    </div>
    ${item.tenDichVu && item.tenDichVu !== item.dichVu ? `<div class="set-row-desc s-name-hint" style="padding:0 22px; margin-top:-3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(item.tenDichVu)}</div>` : ''}
    <div class="drug-extra hidden">
      <div class="grid-2">
        <div class="input-group">
          <label class="input-label">Đối tượng</label>
          <input type="text" class="s-dt" list="dlDoiTuong" placeholder="Bảo hiểm / Thu phí" value="${escapeAttr(defDt || '')}" />
        </div>
        <div class="input-group">
          <label class="input-label">Nơi thực hiện (trống = tự động)</label>
          <input type="text" class="s-noi" placeholder="Phòng XN..." value="${escapeAttr(item.noiThucHien || '')}" />
        </div>
      </div>
      <input type="text" class="s-chitiet" placeholder="Mô tả chi tiết (nếu có)" value="${escapeAttr(item.chiTiet || '')}" />
    </div>
  `;

  card.dataset.tenDichVu = item.tenDichVu || '';
  const extraBox = card.querySelector('.drug-extra');
  card.querySelector('.drug-toggle').addEventListener('click', () => {
    const isNowHidden = extraBox.classList.toggle('hidden');
    card.classList.toggle('expanded', !isNowHidden);
  });
  card.querySelector('.s-del').addEventListener('click', () => card.remove());

  ['.s-dt', '.s-chitiet', '.s-noi'].forEach((sel) => {
    card.querySelector(sel).addEventListener('input', () => updateSvcExtraIndicator(card));
  });

  const dvInput = card.querySelector('.s-dv');
  const applyLearnedSvc = () => {
    const val = dvInput.value.trim().toLowerCase();
    const matched = (catalog.services || []).find((x) => String(x.dichVu || '').toLowerCase() === val);
    if (!matched) return;
    card.dataset.tenDichVu = matched.tenDichVu || '';
    const fillIfEmpty = (sel, v) => {
      const inp = card.querySelector(sel);
      if (inp && !inp.value.trim() && v) inp.value = v;
    };
    fillIfEmpty('.s-dt', matched.doiTuong);
    fillIfEmpty('.s-chitiet', matched.chiTiet);
    fillIfEmpty('.s-noi', matched.noiThucHien);
    updateSvcExtraIndicator(card);
  };
  dvInput.addEventListener('change', applyLearnedSvc);
  dvInput.addEventListener('input', applyLearnedSvc);

  updateSvcExtraIndicator(card);
  $('svcItemsContainer').appendChild(card);
}

function openSvcEditor(svc = null, isNewDraft = false) {
  if (pickingState) stopPicking(true);
  editingSvcId = svc && !isNewDraft ? svc.id : null;
  $('svcEditorTitle').textContent = editingSvcId ? 'Chỉnh sửa bộ dịch vụ' : 'Tạo bộ chỉ định dịch vụ';
  $('svcName').value = svc ? svc.name : '';
  $('svcDefaultDt').value = svc ? svc.defaultDoiTuong || '' : 'Bảo hiểm';
  $('svcItemsContainer').innerHTML = '';

  const list = svc?.services?.length ? svc.services : [{}];
  list.forEach(addSvcRow);

  $('manageHeader').classList.add('hidden');
  $('svcList').classList.add('hidden');
  $('svcEditorView').classList.remove('hidden');
}

function closeSvcEditor() {
  editingSvcId = null;
  $('svcEditorView').classList.add('hidden');
  $('manageHeader').classList.remove('hidden');
  $('svcList').classList.remove('hidden');
  if (comboReturnDraft) resumeComboAfterSubEdit();
}

async function handleSvcSave() {
  const name = $('svcName').value.trim();
  const defaultDoiTuong = $('svcDefaultDt').value.trim();
  if (!name) return setStatus('Hãy đặt tên cho bộ chỉ định dịch vụ.', 'err');

  const services = Array.from($('svcItemsContainer').querySelectorAll('.drug-item'))
    .map((card) => {
      const dichVu = card.querySelector('.s-dv').value.trim();
      return {
        doiTuong: card.querySelector('.s-dt').value.trim() || defaultDoiTuong,
        dichVu,
        tenDichVu: card.dataset.tenDichVu || dichVu,
        chiTiet: card.querySelector('.s-chitiet').value.trim(),
        soLuong: card.querySelector('.s-sl').value.trim() || '1',
        noiThucHien: card.querySelector('.s-noi').value.trim()
      };
    })
    .filter((s) => s.dichVu);

  if (!services.length) return setStatus('Cần ít nhất 1 dòng có Mã hoặc Tên dịch vụ.', 'err');

  let savedId = editingSvcId;
  if (editingSvcId) {
    svcTemplates = svcTemplates.map((item) =>
      item.id === editingSvcId ? { ...item, name, defaultDoiTuong, services } : item
    );
  } else {
    savedId = `svc_${Date.now()}`;
    svcTemplates.unshift({ id: savedId, name, defaultDoiTuong, services });
  }
  if (comboReturnDraft) comboReturnDraft.svcId = savedId;

  learnServices(services);
  await saveSvcTemplates();
  const wasEditingId = editingSvcId;
  const returningToCombo = Boolean(comboReturnDraft);
  closeSvcEditor();
  setStatus(`Đã lưu bộ "${name}" (${services.length} dịch vụ).`, 'ok');
  if (wasEditingId && !returningToCombo) {
    await promptSyncAssignedCombos(getLinkedCombosForItem('svc', wasEditingId), `bộ dịch vụ "${name}"`);
  }
}
async function runServices(svc) {
  setRunBanner(true, `Đang chỉ định "${svc.name}" (${svc.services.length} DV)...`, 'svc');
  try {
    const results = await executeInAllFrames('fillServices', {
      map: svcMap,
      services: svc.services,
      speed: uiPrefs.speedMode || 'normal'
    });

    const activeFrame = results.find((r) => r.matchedFrame);
    if (!activeFrame) {
      if (!svcMap.dichVu || !svcMap.btnChon) {
        toggleSettings(true, 'his');
        return setStatus('Không tự nhận diện được khung Chỉ định dịch vụ — hãy nối thủ công trong Cài đặt.', 'warn');
      }
      return setStatus('Không thấy khung Chỉ định dịch vụ trên màn hình HIS này.', 'err');
    }

    if (activeFrame.healedSvcMap) {
      svcMap = { ...svcMap, ...activeFrame.healedSvcMap };
      await saveSvcMap();
    }

    const { success, skipped = 0, total, failed = [], aborted } = activeFrame;
    const skipTxt = skipped > 0 ? ` (bỏ trùng ${skipped})` : '';
    if (aborted) setStatus(`Đã dừng chỉ định (${success}/${total} DV${skipTxt}).`, 'warn');
    else if (failed.length === 0) {
      setStatus(
        success === 0 && skipped > 0
          ? `Tất cả ${skipped}/${total} dịch vụ đã có sẵn trên HIS.`
          : `Chỉ định thành công ${success}/${total} dịch vụ${skipTxt}.`,
        'ok'
      );
    } else setStatus(`Xong ${success}/${total} DV${skipTxt} — Lỗi: ${failed[0]}`, 'warn');
  } catch (err) {
    setStatus(err.message || 'Lỗi khi chạy chỉ định dịch vụ.', 'err');
  } finally {
    setRunBanner(false);
  }
}
// =========================================================================
// TAB 2 -> ĐƠN THUỐC
// =========================================================================

async function runCaptureRx() {
  setStatus('Đang quét bảng Toa cấp trên HIS...', 'idle');
  try {
    const results = await executeInAllFrames('capturePrescription', { map: rxMap });
    const hit = results.find((r) => r.matchedFrame && r.drugs?.length > 0);
    if (!hit) return setStatus('Chưa thấy thuốc nào trong bảng Toa cấp.', 'warn');

    let capturedIcd = { benhChinh: '', benhPhu: '' };
    if (icdMap.benhChinh || icdMap.benhPhu) {
      const icdRes = await executeInAllFrames('captureDiagnosis', { map: icdMap });
      const icdHit = icdRes.find((r) => r.matchedFrame && (r.benhChinh || r.benhPhu));
      if (icdHit) capturedIcd = icdHit;
    }

    openRxEditor(
      {
        id: null,
        name: capturedIcd.benhChinh ? `Đơn ${capturedIcd.benhChinh} (${hit.drugs.length} thuốc)` : `Đơn lấy từ HIS (${hit.drugs.length} thuốc)`,
        defaultKho: hit.defaultKho || hit.drugs[0]?.kho || '',
        benhChinh: capturedIcd.benhChinh || '',
        benhPhu: capturedIcd.benhPhu || '',
        loiDan: hit.loiDan || '',
        drugs: hit.drugs
      },
      true
    );
    setStatus(`Đã quét ${hit.drugs.length} thuốc từ HIS. Kiểm tra rồi bấm Lưu đơn.`, 'ok');
  } catch (err) {
    setStatus(err.message || 'Không thể quét toa thuốc trên HIS.', 'err');
  }
}

async function runAppendCaptureRx() {
  setStatus('Đang quét thêm thuốc từ bảng Toa cấp HIS...', 'idle');
  try {
    const results = await executeInAllFrames('capturePrescription', { map: rxMap });
    const hit = results.find((r) => r.matchedFrame && r.drugs?.length > 0);
    if (!hit) return setStatus('Chưa thấy thuốc nào trong bảng Toa cấp.', 'warn');

    const rows = Array.from($('rxDrugsContainer').querySelectorAll('.drug-item'));
    const existingDrugs = new Set(
      rows.map((r) => normViSearch(r.querySelector('.d-thuoc')?.value)).filter(Boolean)
    );

    const emptyFirst =
      rows.length === 1 && !rows[0].querySelector('.d-thuoc')?.value.trim() ? rows[0] : null;

    let added = 0;
    let skipped = 0;
    hit.drugs.forEach((d) => {
      const key = normViSearch(d.thuoc);
      if (!key || existingDrugs.has(key)) {
        skipped++;
        return;
      }
      existingDrugs.add(key);
      if (added === 0 && emptyFirst) emptyFirst.remove();
      addDrugRow(d);
      added++;
    });

    if (!$('rxLoiDan').value.trim() && hit.loiDan) {
      $('rxLoiDan').value = hit.loiDan;
    }
    if (added > 0) $('rxDrugsContainer').lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    setStatus(
      added > 0
        ? `Đã quét thêm ${added} thuốc mới${skipped ? ` (bỏ qua ${skipped} thuốc đã có)` : ''}.`
        : `Tất cả ${skipped} thuốc trên HIS đều đã có trong đơn.`,
      added > 0 ? 'ok' : 'warn'
    );
  } catch (err) {
    setStatus(err.message || 'Không thể quét thêm toa thuốc từ HIS.', 'err');
  }
}

function renderRxList() {
  const keyword = $('rxSearchInput').value.trim();
  const container = $('rxList');
  container.innerHTML = '';

  const filtered = sortManageEntries(
    rxTemplates
      .map((rx, origIdx) => ({ item: rx, rx, origIdx, linked: getLinkedCombosForItem('rx', rx.id) }))
      .filter(({ rx, linked }) => {
        if (unusedFilterActive && linked.length > 0) return false;
        if (!keyword) return true;
        const drugs = (rx.drugs || []).map((d) => d.thuoc).join(' ');
        return matchesViQuery(`${rx.name} ${drugs} ${rx.benhChinh || ''}`, keyword);
      })
  );
  setManageCountText('rx', filtered.length, rxTemplates.length, 'đơn thuốc');

  if (!filtered.length) {
    if (keyword || unusedFilterActive) {
      container.innerHTML = `
        <div class="empty-state">
          <div>Không tìm thấy đơn thuốc phù hợp.</div>
          <div class="empty-actions"><button type="button" class="btn-ghost btn-sm e-clear">Xóa bộ lọc</button></div>
        </div>`;
      container.querySelector('.e-clear').addEventListener('click', () => {
        unusedFilterActive = false;
        updateManageBadges();
        clearSearchInput('rxSearchInput');
        renderRxList();
      });
    } else {
      container.innerHTML = `
        <div class="empty-state">
          <div>Chưa có đơn thuốc mẫu nào</div>
          <div class="empty-actions empty-cta">
            <button type="button" class="btn-soft btn-sm e-cap">Lấy từ HIS</button>
            <button type="button" class="btn-ghost btn-sm e-new">Đơn mới</button>
          </div>
        </div>`;
      container.querySelector('.e-cap').addEventListener('click', runCaptureRx);
      container.querySelector('.e-new').addEventListener('click', () => openRxEditor());
    }
    return;
  }

  filtered.forEach(({ rx, linked }, idx) => {
    const row = document.createElement('div');
    row.className = 'flat-row';
    row.title = 'Bấm để xem nhanh · Chuột phải để sửa/xóa · Nút ▶ để kê đơn lên HIS';

    const preview = (rx.drugs || []).slice(0, 2).map((d) => d.thuoc).join(', ');
    const more = (rx.drugs || []).length > 2 ? '…' : '';
    const subParts = [
      `<span class="m-tag m-rx">${(rx.drugs || []).length} thuốc</span>`,
      buildUsageBadgeHtml(linked)
    ];
    if (rx.benhChinh) subParts.push(`<span class="icd-code">${escapeHtml(rx.benhChinh)}</span>`);
    if (preview) subParts.push(`<span>${escapeHtml(preview + more)}</span>`);

    row.innerHTML = `
      <span class="slot-num is-idx">${idx + 1}</span>
      <div class="flat-main">
        <div class="flat-title"><span>${escapeHtml(rx.name)}</span></div>
        <div class="flat-sub">${subParts.join('<span class="meta-sep">·</span>')}</div>
      </div>
      <div class="row-actions">
        <button type="button" class="icon-btn sm act-run" title="Kê đơn thuốc này lên HIS">${ICONS.play}</button>
      </div>
    `;

    row.addEventListener('click', (e) => {
      if (e.target.closest('.act-run')) return;
      openItemPreview('rx', rx);
    });
    row.querySelector('.act-run').addEventListener('click', (e) => {
      e.stopPropagation();
      runPrescription(rx);
    });
    row.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (document.body.classList.contains('is-locked')) return;
      openRowMenu(e, [
        { label: 'Chạy kê đơn lên HIS', icon: ICONS.play, onClick: () => runPrescription(rx) },
        { label: 'Đưa ra Chạy nhanh', icon: ICONS.typeCombo, onClick: () => promoteItemToQuick('rx', rx) },
        { label: 'Chỉnh sửa', icon: ICONS.edit, onClick: () => openRxEditor(rx) },
        {
          label: 'Tạo tương tự',
          icon: ICONS.copy,
          onClick: async () => {
            const copy = JSON.parse(JSON.stringify(rx));
            copy.id = `rx_${Date.now()}`;
            copy.name = `${rx.name} (Mới)`;
            rxTemplates.unshift(copy);
            await saveRxTemplates();
            openRxEditor(copy);
            $('rxName').focus();
            $('rxName').select();
            setStatus(`Đã tạo bản tương tự đơn "${rx.name}".`, 'ok');
          }
        },
        { sep: true },
        {
          label: 'Xóa đơn thuốc',
          icon: ICONS.trash,
          danger: true,
          onClick: async () => {
            const curLinked = getLinkedCombosForItem('rx', rx.id);
            const msg = curLinked.length
              ? `Đơn thuốc "${rx.name}" đang gắn trong ${curLinked.length} kịch bản (${curLinked.map((c) => c.name).join(', ')}). Nếu xóa, bước này sẽ tự gỡ khỏi các kịch bản đó.`
              : `Xóa đơn thuốc "${rx.name}"?`;
            if (!(await askConfirm('Xóa đơn thuốc', msg))) return;
            rxTemplates = rxTemplates.filter((item) => item.id !== rx.id);
            if (curLinked.length) {
              combos = combos.map((c) => (c.rxId === rx.id ? { ...c, rxId: '' } : c));
              await saveLocalStorageSafe({ [STORAGE_KEYS.combos]: combos });
            }
            await saveRxTemplates();
            setStatus('Đã xóa đơn thuốc.', 'idle');
          }
        }
      ]);
    });
    container.appendChild(row);
  });
}

function updateDrugExtraIndicator(card) {
  const defaultKho = $('rxDefaultKho').value.trim();
  const kho = card.querySelector('.d-kho').value.trim();
  const hasExtra = Boolean(
    (kho && kho !== defaultKho) ||
    card.querySelector('.d-lieulan').value.trim() ||
    card.querySelector('.d-solan').value.trim() ||
    card.querySelector('.d-lieudung').value.trim() ||
    card.querySelector('.d-cachdung').value.trim()
  );
  card.querySelector('.drug-toggle').classList.toggle('has-extra', hasExtra);
}

function addDrugRow(drug = {}) {
  const defaultKho = drug.kho ?? $('rxDefaultKho').value.trim();
  const card = document.createElement('div');
  card.className = 'drug-item';
  card.innerHTML = `
    <div class="drug-main-row">
      ${ICONS.drag}
      <input type="text" class="d-thuoc" list="dlDrugCatalog" placeholder="Mã hoặc tên thuốc *" value="${escapeAttr(drug.thuoc || '')}" />
      <input type="text" class="d-sl" placeholder="SL" title="Số lượng" value="${escapeAttr(drug.soLuong || '')}" />
      <input type="text" class="d-songay" placeholder="Ngày" title="Số ngày" value="${escapeAttr(drug.soNgay || '')}" />
      <button type="button" class="icon-btn sm drug-toggle" title="Mở rộng chỉnh Kho, Liều dùng, Cách dùng">${ICONS.chevDown}</button>
      <button type="button" class="icon-btn sm danger d-del" title="Xóa thuốc">${ICONS.close}</button>
    </div>

    <div class="drug-extra hidden">
      <div class="drug-extra-top">
        <div class="input-group">
          <label class="input-label">Kho</label>
          <input type="text" class="d-kho" placeholder="KBH" value="${escapeAttr(defaultKho || '')}" />
        </div>
        <div class="input-group">
          <label class="input-label">Liều/lần</label>
          <input type="text" class="d-lieulan" placeholder="-" value="${escapeAttr(drug.lieuLan || '')}" />
        </div>
        <div class="input-group">
          <label class="input-label">Số lần</label>
          <input type="text" class="d-solan" placeholder="-" value="${escapeAttr(drug.soLan || '')}" />
        </div>
      </div>
      <div class="grid-2">
        <input type="text" class="d-lieudung" placeholder="Liều dùng riêng (trống = tự tính)" value="${escapeAttr(drug.lieuDung || '')}" />
        <input type="text" class="d-cachdung" placeholder="Cách dùng riêng (trống = mặc định)" value="${escapeAttr(drug.cachDung || '')}" />
      </div>
    </div>
  `;

  const extraBox = card.querySelector('.drug-extra');
  card.querySelector('.drug-toggle').addEventListener('click', () => {
    const isNowHidden = extraBox.classList.toggle('hidden');
    card.classList.toggle('expanded', !isNowHidden);
  });

  card.querySelector('.d-del').addEventListener('click', () => card.remove());

  ['.d-kho', '.d-lieulan', '.d-solan', '.d-lieudung', '.d-cachdung'].forEach((sel) => {
    card.querySelector(sel).addEventListener('input', () => updateDrugExtraIndicator(card));
  });

  const thuocInput = card.querySelector('.d-thuoc');
  const applyLearnedDrug = () => {
    const val = thuocInput.value.trim().toLowerCase();
    const matched = catalog.drugs.find((d) => String(d.thuoc || '').toLowerCase() === val);
    if (!matched) return;
    const fillIfEmpty = (sel, v) => {
      const inp = card.querySelector(sel);
      if (inp && !inp.value.trim() && v) inp.value = v;
    };
    fillIfEmpty('.d-kho', matched.kho);
    fillIfEmpty('.d-sl', matched.soLuong);
    fillIfEmpty('.d-lieulan', matched.lieuLan);
    fillIfEmpty('.d-solan', matched.soLan);
    fillIfEmpty('.d-songay', matched.soNgay);
    fillIfEmpty('.d-lieudung', matched.lieuDung);
    fillIfEmpty('.d-cachdung', matched.cachDung);
    updateDrugExtraIndicator(card);
  };
  thuocInput.addEventListener('change', applyLearnedDrug);
  thuocInput.addEventListener('input', applyLearnedDrug);

  updateDrugExtraIndicator(card);
  $('rxDrugsContainer').appendChild(card);
}

function openRxEditor(rx = null, isNewDraft = false) {
  if (pickingState) stopPicking(true);
  editingRxId = rx && !isNewDraft ? rx.id : null;
  $('rxEditorTitle').textContent = editingRxId ? 'Chỉnh sửa đơn thuốc' : 'Tạo đơn thuốc';

  $('rxName').value = rx ? rx.name : '';
  $('rxDefaultKho').value = rx ? rx.defaultKho || '' : '';
  $('rxIcdChinh').value = rx ? rx.benhChinh || '' : '';
  $('rxIcdPhu').value = rx ? rx.benhPhu || '' : '';
  $('rxLoiDan').value = rx ? rx.loiDan || '' : '';
  $('rxDrugsContainer').innerHTML = '';

  const drugs = rx?.drugs?.length ? rx.drugs : [{}];
  drugs.forEach(addDrugRow);

  $('manageHeader').classList.add('hidden');
  $('rxList').classList.add('hidden');
  $('rxEditorView').classList.remove('hidden');
}

function closeRxEditor() {
  editingRxId = null;
  $('rxEditorView').classList.add('hidden');
  $('manageHeader').classList.remove('hidden');
  $('rxList').classList.remove('hidden');
  if (comboReturnDraft) resumeComboAfterSubEdit();
}

async function handleRxSave() {
  const name = $('rxName').value.trim();
  const defaultKho = $('rxDefaultKho').value.trim();
  const benhChinh = $('rxIcdChinh').value.trim();
  const benhPhu = $('rxIcdPhu').value.trim();
  const loiDan = $('rxLoiDan').value.trim();
  if (!name) return setStatus('Hãy đặt tên cho đơn thuốc.', 'err');

  const drugs = Array.from($('rxDrugsContainer').querySelectorAll('.drug-item'))
    .map((card) => ({
      kho: card.querySelector('.d-kho').value.trim() || defaultKho,
      thuoc: card.querySelector('.d-thuoc').value.trim(),
      soLuong: card.querySelector('.d-sl').value.trim(),
      lieuLan: card.querySelector('.d-lieulan').value.trim(),
      soLan: card.querySelector('.d-solan').value.trim(),
      soNgay: card.querySelector('.d-songay').value.trim(),
      lieuDung: card.querySelector('.d-lieudung').value.trim(),
      cachDung: card.querySelector('.d-cachdung').value.trim()
    }))
    .filter((d) => d.thuoc);

  if (!drugs.length) return setStatus('Cần ít nhất 1 dòng có Mã hoặc Tên thuốc.', 'err');

  let savedId = editingRxId;
  if (editingRxId) {
    rxTemplates = rxTemplates.map((r) =>
      r.id === editingRxId ? { ...r, name, defaultKho, benhChinh, benhPhu, loiDan, drugs } : r
    );
  } else {
    savedId = `rx_${Date.now()}`;
    rxTemplates.unshift({ id: savedId, name, defaultKho, benhChinh, benhPhu, loiDan, drugs });
  }
  if (comboReturnDraft) comboReturnDraft.rxId = savedId;

  learnDrugs(drugs);
  if (benhChinh || benhPhu) learnIcds(benhChinh, benhPhu);
  await saveRxTemplates();
  const wasEditingId = editingRxId;
  const returningToCombo = Boolean(comboReturnDraft);
  closeRxEditor();
  setStatus(`Đã lưu đơn "${name}" (${drugs.length} thuốc).`, 'ok');
  if (wasEditingId && !returningToCombo) {
    await promptSyncAssignedCombos(getLinkedCombosForItem('rx', wasEditingId), `đơn thuốc "${name}"`);
  }
}
async function runPrescription(rx) {
  setRunBanner(true, `Đang kê "${rx.name}" (${rx.drugs.length} thuốc)...`, 'rx');
  try {
    if (rx.benhChinh || rx.benhPhu) {
      const icdRes = await executeInAllFrames('fillDiagnosis', {
        map: icdMap,
        benhChinh: rx.benhChinh || '',
        benhPhu: rx.benhPhu || '',
        overwriteSecondary: Boolean(uiPrefs.overwriteIcdPhu),
        speed: uiPrefs.speedMode || 'normal'
      });
      const icdHit = icdRes.find((r) => r.matchedFrame);
      if (icdHit?.healedIcdMap) {
        icdMap = { ...icdMap, ...icdHit.healedIcdMap };
        await saveIcdMap();
      }
    }

    const results = await executeInAllFrames('fillPrescription', {
      map: rxMap,
      drugs: rx.drugs,
      loiDan: rx.loiDan || '',
      speed: uiPrefs.speedMode || 'normal'
    });

    const activeFrame = results.find((r) => r.matchedFrame);
    if (!activeFrame) {
      if (!rxMap.thuoc || !rxMap.btnChon) {
        toggleSettings(true, 'his');
        return setStatus('Không tự nhận diện được khung Kê đơn — hãy nối thủ công trong Cài đặt.', 'warn');
      }
      return setStatus('Không thấy khung Kê đơn trên màn hình HIS này.', 'err');
    }

    if (activeFrame.healedRxMap) {
      rxMap = { ...rxMap, ...activeFrame.healedRxMap };
      await saveRxMap();
    }

    const { success, skipped = 0, total, failed = [], aborted } = activeFrame;
    const skipTxt = skipped > 0 ? ` (bỏ trùng ${skipped})` : '';
    if (aborted) setStatus(`Đã dừng kê đơn (${success}/${total} thuốc${skipTxt}).`, 'warn');
    else if (failed.length === 0) {
      setStatus(
        success === 0 && skipped > 0
          ? `Tất cả ${skipped}/${total} thuốc đã có sẵn trong đơn.`
          : `Kê thành công ${success}/${total} thuốc${skipTxt}.`,
        'ok'
      );
    } else setStatus(`Xong ${success}/${total} thuốc${skipTxt} — Lỗi: ${failed[0]}`, 'warn');
  } catch (err) {
    setStatus(err.message || 'Lỗi khi chạy kê đơn.', 'err');
  } finally {
    setRunBanner(false);
  }
}

// =========================================================================
// TRANG CÀI ĐẶT: KẾT NỐI Ô HIS
// =========================================================================

function buildHisMapRow(item, mapObj, saveFn, kind, showTech) {
  const val = (mapObj[item.key] || '').trim();
  const row = document.createElement('div');
  row.className = 'map-row';
  row.innerHTML = `
    <div class="map-row-main">
      <div class="map-name">
        <span class="dot ${val ? 'ok' : item.required ? 'warn' : ''}"></span>
        <span title="${escapeAttr(item.label)}">${item.label}${item.required ? ' *' : ''}</span>
      </div>
      <div class="row-gap">
        <button type="button" class="icon-btn sm m-pick ${val ? 'is-linked' : 'is-unlinked'}" title="${val ? 'Đã nối — bấm để chọn lại trên HIS' : 'Chọn ô này trên HIS'}">${ICONS.crosshair}</button>
        <button type="button" class="icon-btn sm m-test" title="Kiểm tra trên HIS">${ICONS.eye}</button>
        <button type="button" class="icon-btn sm danger m-clear${val ? '' : ' hidden'}" title="Xóa kết nối ô này">${ICONS.close}</button>
      </div>
    </div>
    <input type="text" class="map-selector-input${showTech ? '' : ' hidden'}" value="${escapeAttr(val)}" placeholder="CSS Selector" />
  `;

  const inputEl = row.querySelector('.map-selector-input');
  inputEl.addEventListener('change', () => {
    mapObj[item.key] = inputEl.value.trim();
    saveFn();
  });
  row.querySelector('.m-test').addEventListener('click', () => {
    testFieldGeneric({ selector: val, label: item.label, type: item.type }, true);
  });
  row.querySelector('.m-pick').addEventListener('click', () => {
    startPickTarget({ id: `${kind}_${item.key}`, kind, key: item.key, fieldLabel: item.label }, item.label);
  });
  row.querySelector('.m-clear').addEventListener('click', () => {
    mapObj[item.key] = '';
    saveFn();
    setStatus(`Đã xóa kết nối "${item.label}".`, 'idle');
  });

  return row;
}

function renderHisMappings() {
  const showTech = Boolean($('chkShowTech')?.checked);
  const coreBox = $('coreHisMapList');
  const svcBox = $('svcHisMapList');
  const extraBox = $('extraHisMapList');
  if (!coreBox || !extraBox) return;

  coreBox.innerHTML = '';
  extraBox.innerHTML = '';

  // 1. Bên ngoài giữ 2 ô Mã bệnh (ICD10)
  ICD_MAP_FIELDS.forEach((item) => {
    coreBox.appendChild(buildHisMapRow(item, icdMap, saveIcdMap, 'icdMap', showTech));
  });

  // 2. Khung Chỉ định dịch vụ (CLS)
  if (svcBox) {
    svcBox.innerHTML = '';
    SVC_MAP_FIELDS.forEach((item) => {
      svcBox.appendChild(buildHisMapRow(item, svcMap, saveSvcMap, 'svcMap', showTech));
    });
    const svcFilled = SVC_MAP_FIELDS.filter((f) => (svcMap[f.key] || '').trim()).length;
    if ($('svcHisCount')) {
      $('svcHisCount').textContent = `${svcFilled}/${SVC_MAP_FIELDS.length}`;
      $('svcHisCount').className = `state-text ${svcMap.dichVu && svcMap.btnChon ? 'ok' : svcFilled > 0 ? 'warn' : ''}`;
    }
  }

  // 3. Khung Kê đơn & nút tab
  RX_MAP_FIELDS.forEach((item) => {
    extraBox.appendChild(buildHisMapRow(item, rxMap, saveRxMap, 'rxMap', showTech));
  });

  const tabSel = (comboConfig.rxTabBtn || '').trim();
  const hasTabBtn = Boolean(tabSel);
  if ($('comboTabDot')) $('comboTabDot').className = `dot ${hasTabBtn ? 'ok' : ''}`;
  if ($('btnPickRxTab')) {
    $('btnPickRxTab').classList.toggle('is-linked', hasTabBtn);
    $('btnPickRxTab').classList.toggle('is-unlinked', !hasTabBtn);
    $('btnPickRxTab').title = hasTabBtn ? 'Đã nối — bấm để chọn lại nút tab Kê đơn' : 'Chọn nút tab Kê đơn trên HIS';
  }
  if ($('btnClearRxTab')) $('btnClearRxTab').classList.toggle('hidden', !hasTabBtn);
  if ($('comboTabSelector')) {
    $('comboTabSelector').value = tabSel;
    $('comboTabSelector').classList.toggle('hidden', !showTech);
  }
  if ($('comboTabDelay')) $('comboTabDelay').value = Number(comboConfig.tabDelayMs) || 600;

  const extraFilled = RX_MAP_FIELDS.filter((f) => (rxMap[f.key] || '').trim()).length + (hasTabBtn ? 1 : 0);
  const extraTotal = RX_MAP_FIELDS.length + 1;
  if ($('extraHisCount')) {
    $('extraHisCount').textContent = `${extraFilled}/${extraTotal}`;
    $('extraHisCount').className = `state-text ${isHisCoreReady(icdMap, rxMap) ? 'ok' : extraFilled > 0 ? 'warn' : ''}`;
  }

  updateHisWarningBadge();
}

async function runAutoDetectHis() {
  setStatus('Đang tự động quét các ô trên màn hình HIS...', 'idle');
  try {
    const frameResults = await executeInAllFrames('autoDetectHisFields');
    const merged = { icd: {}, svc: {}, rx: {}, comboConfig: {} };

    frameResults.forEach(({ detected } = {}) => {
      if (!detected) return;
      ['icd', 'svc', 'rx', 'comboConfig'].forEach((group) => {
        Object.entries(detected[group] || {}).forEach(([key, info]) => {
          if (!merged[group][key] || info.score > merged[group][key].score) {
            merged[group][key] = info;
          }
        });
      });
    });

    const foundItems = [
      ...Object.entries(merged.icd).map(([k, v]) => ({ group: 'icd', key: k, ...v })),
      ...Object.entries(merged.svc).map(([k, v]) => ({ group: 'svc', key: k, ...v })),
      ...Object.entries(merged.rx).map(([k, v]) => ({ group: 'rx', key: k, ...v })),
      ...Object.entries(merged.comboConfig).map(([k, v]) => ({ group: 'comboConfig', key: k, ...v }))
    ];

    if (!foundItems.length) {
      setStatus('Không nhận diện được ô Mã bệnh, Dịch vụ hoặc Kê đơn trên màn hình này.', 'warn');
      return;
    }

    const previewNames = foundItems.map((x) => x.badge).join(', ');
    const confirmed = await askConfirm(
      `Tìm thấy ${foundItems.length} ô HIS`,
      `Đang khoanh xanh trực tiếp trên HIS: ${previewNames}. Lưu vào kết nối máy này?`,
      'Áp dụng'
    );
    if (!confirmed) return setStatus('Đã hủy áp dụng kết quả tự nhận diện.', 'idle');

    let icdChanged = false;
    let svcChanged = false;
    let rxChanged = false;
    let tabChanged = false;

    foundItems.forEach((item) => {
      if (item.group === 'icd') {
        icdMap[item.key] = item.selector;
        icdChanged = true;
      } else if (item.group === 'svc') {
        svcMap[item.key] = item.selector;
        svcChanged = true;
      } else if (item.group === 'rx') {
        rxMap[item.key] = item.selector;
        rxChanged = true;
      } else if (item.group === 'comboConfig') {
        comboConfig[item.key] = item.selector;
        localStorage.removeItem(RXTAB_CLEARED_KEY);
        tabChanged = true;
      }
    });

    if (icdChanged) await saveIcdMap();
    if (svcChanged) await saveSvcMap();
    if (rxChanged) await saveRxMap();
    if (tabChanged) await saveComboConfig();

    setStatus(`Đã tự nối xong ${foundItems.length} ô HIS (${previewNames}).`, 'ok');
  } catch (err) {
    setStatus(err.message || 'Không thể chạy tự động nhận diện trên trang này.', 'err');
  }
}

	function updateHisWarningBadge() {
  const missing = [];
  if (!icdMap.benhChinh?.trim()) missing.push('Bệnh chính');
  if (!rxMap.thuoc?.trim() || !rxMap.btnChon?.trim()) missing.push('Khung Kê đơn');

  const needSetup = missing.length > 0;
  $('headerSyncPill')?.classList.toggle('has-warn-dot', needSetup);
  $('userFooterBar')?.classList.toggle('has-warn-dot', needSetup);
  $('popHisWarn')?.classList.toggle('hidden', !needSetup);
  $('settingsTabs')?.querySelector('button[data-stab="his"]')?.classList.toggle('has-warn-dot', needSetup);
}
// =========================================================================
// ĐĂNG NHẬP FIREBASE AUTH, QUẢN LÝ NGƯỜI DÙNG (ADMIN) & PHÂN CHIA KỊCH BẢN
// =========================================================================

function setAuthError(msg = '') {
  const el = $('authError');
  el.textContent = T(msg);
  el.classList.toggle('hidden', !msg);
}

function renderAccountInfo() {
  if (!currentUser) return;
  const displayName = currentUser.displayName || currentUser.username;
  const isAdmin = currentUser.role === 'admin';
  const roleText = isAdmin ? 'Quản trị viên' : 'Người dùng';
  const shortRole = isAdmin ? 'Admin' : 'Người dùng';
  const roleClass = `role-badge${isAdmin ? ' admin' : ''}`;
  const permText = isAdmin || currentUser.canEdit ? 'Được tạo mẫu' : 'Chỉ chạy';
  const loginLabel = currentUser.email?.endsWith(`@${window.HisFirebaseSync.VIRTUAL_DOMAIN}`)
    ? `@${currentUser.username}`
    : currentUser.email || `@${currentUser.username}`;
  const metaText = `${loginLabel} · ${permText}`;

  $('accDisplayName').textContent = displayName;
  $('accRoleBadge').textContent = roleText;
  $('accRoleBadge').className = roleClass;
  $('accMetaText').textContent = metaText;

  if ($('botAccName')) $('botAccName').textContent = displayName;
  if ($('botAccRole')) {
    $('botAccRole').innerHTML = isAdmin ? ICONS.shield : ICONS.user;
    $('botAccRole').className = `role-ico${isAdmin ? ' admin' : ''}`;
    $('botAccRole').title = roleText;
  }

  if ($('popAccName')) $('popAccName').textContent = displayName;
  if ($('popAccRole')) {
    $('popAccRole').textContent = roleText;
    $('popAccRole').className = roleClass;
  }
  if ($('popAccMeta')) $('popAccMeta').textContent = metaText;
}

async function showAuthScreen(errorMsg = '') {
  window.HisFirebaseSync.unsubscribe();
  closeAllPopovers();
  if (settingsOpen) toggleSettings(false);

  const needApiKey = !syncCfg.apiKey;
  $('authApiKeyWrap').classList.toggle('hidden', !needApiKey);
  if (needApiKey && !$('authApiKey').value) $('authApiKey').value = syncCfg.apiKey || '';

  resetPasswordInputs();
  if (!$('authUsername').value) {
    $('authUsername').value = localStorage.getItem(LAST_LOGIN_KEY) || '';
  }

  setAuthError(errorMsg);
  $('authPassword').value = '';
  $('authOverlay').classList.remove('hidden');

  if (needApiKey) $('authApiKey').focus();
  else ($('authUsername').value ? $('authPassword') : $('authUsername')).focus();
}
async function migrateAdminWorkspaceIfNeeded(profile, explicitToken = '') {
  if (!profile || profile.workspace !== 'u_admin') return profile;
  const oldCfg = { ...syncCfg, workspace: 'u_admin' };
  const newCfg = { ...syncCfg, workspace: 'admin' };

  const oldData = await window.HisFirebaseSync.pull(oldCfg, explicitToken).catch(() => null);
  const updatedProfile = await window.HisFirebaseSync.saveUserProfile(
    { ...profile, workspace: 'admin' },
    syncCfg,
    explicitToken
  );

  const existingNew = await window.HisFirebaseSync.pull(newCfg, explicitToken).catch(() => null);
  if (oldData && !existingNew) {
    await window.HisFirebaseSync.push(
      {
        combos: oldData.combos || [],
        templates: oldData.templates || [],
        icdTemplates: oldData.icdTemplates || [],
        svcTemplates: oldData.svcTemplates || [],
        rxTemplates: oldData.rxTemplates || [],
        uiPrefs: oldData.uiPrefs || uiPrefs,
        catalog: oldData.catalog || { drugs: [], icds: [], services: [] }
      },
      newCfg,
      explicitToken
    );
  }

  await window.HisFirebaseSync.deleteWorkspace('u_admin', syncCfg, explicitToken).catch(() => {});
  if (localStorage.getItem(OWNER_WS_KEY) === 'u_admin') {
    localStorage.setItem(OWNER_WS_KEY, 'admin');
  }
  return updatedProfile;
}
async function enterAppWithUser(user, tokens = null, { migrateExisting = false } = {}) {
  currentUser = await window.HisFirebaseSync.saveAuthSession(user, tokens);
  syncCfg = await window.HisFirebaseSync.saveSyncConfig({
    ...syncCfg,
    enabled: true,
    workspace: currentUser.workspace
  });

  const prevOwner = localStorage.getItem(OWNER_WS_KEY);
  if (prevOwner !== currentUser.workspace) {
    if (migrateExisting) {
      const localExisting = await chrome.storage.local.get([STORAGE_KEYS.combos, STORAGE_KEYS.templates]);
      const hasLocal =
        (localExisting[STORAGE_KEYS.combos]?.length || 0) > 0 ||
        (localExisting[STORAGE_KEYS.templates]?.length || 0) > 0;
      if (!hasLocal) {
        const legacy = await window.HisFirebaseSync
          .pull({ dbUrl: syncCfg.dbUrl, apiKey: syncCfg.apiKey, workspace: 'chung' })
          .catch(() => null);
        if (legacy) {
          await chrome.storage.local.set({
            [STORAGE_KEYS.combos]: legacy.combos,
            [STORAGE_KEYS.templates]: legacy.templates,
            [STORAGE_KEYS.icdTemplates]: legacy.icdTemplates,
            [STORAGE_KEYS.svcTemplates]: legacy.svcTemplates || [],
            [STORAGE_KEYS.rxTemplates]: legacy.rxTemplates,
            [STORAGE_KEYS.uiPrefs]: legacy.uiPrefs,
            [STORAGE_KEYS.catalog]: legacy.catalog
          });
        }
      }
      localStorage.setItem(OWNER_WS_KEY, currentUser.workspace);
    } else {
      await chrome.storage.local.remove([
        STORAGE_KEYS.combos,
        STORAGE_KEYS.templates,
        STORAGE_KEYS.icdTemplates,
        STORAGE_KEYS.svcTemplates,
        STORAGE_KEYS.rxTemplates,
        STORAGE_KEYS.catalog,
        STORAGE_KEYS.recSession
      ]);
      localStorage.setItem(OWNER_WS_KEY, currentUser.workspace);
    }
  }

  $('authOverlay').classList.add('hidden');
  renderAccountInfo();
  await loadAllData();
  if (migrateExisting) await pushToCloudNow(false);
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const apiKeyInput = $('authApiKey')?.value.trim();
  if (apiKeyInput && apiKeyInput !== syncCfg.apiKey) {
    syncCfg = await window.HisFirebaseSync.saveSyncConfig({ apiKey: apiKeyInput });
  }
  if (!syncCfg.apiKey) {
    return setAuthError('Vui lòng dán Firebase Web API Key (lấy ở Project Settings trên Firebase Console).');
  }

  const loginInput = $('authUsername').value.trim();
  const password = $('authPassword').value;
  const btn = $('btnAuthSubmit');

  if (!loginInput) return setAuthError('Nhập tên đăng nhập hoặc Email.');
  if (password.length < 6) return setAuthError('Mật khẩu Firebase Auth phải có ít nhất 6 ký tự.');

  setAuthError('');
  btn.disabled = true;
  const oldLabel = btn.textContent;
  btn.textContent = 'Đang xác thực...';

  try {
    const signed = await window.HisFirebaseSync.signInWithPassword(loginInput, password, syncCfg);
    const token = signed.tokens.idToken;

    let profile = await window.HisFirebaseSync.fetchUser(signed.uid, syncCfg, token).catch(() => null);
    let isFirstAdmin = false;

    // Tài khoản đầu tiên đăng nhập khi /his_users còn trống -> tự động gán quyền Admin & kế thừa dữ liệu cũ
    if (!profile) {
      let allUsers = null;
      try {
        allUsers = await window.HisFirebaseSync.fetchAllUsers(syncCfg, token);
      } catch {}
      if (Array.isArray(allUsers) && allUsers.length === 0) {
        isFirstAdmin = true;
        const shortName = window.HisFirebaseSync.toShortUsername(signed.email);
        profile = await window.HisFirebaseSync.saveUserProfile(
          {
            uid: signed.uid,
            email: signed.email,
            username: shortName,
            displayName: 'Quản trị viên',
            role: 'admin',
            canEdit: true,
            active: true,
            workspace: shortName
          },
          syncCfg,
          token
        );
      } else {
        return setAuthError('Tài khoản chưa được cấp hồ sơ phân quyền. Hãy liên hệ Quản trị viên.');
      }
    }

    if (profile.active === false) {
      return setAuthError('Tài khoản này đã bị Quản trị viên tạm khóa.');
    }
	profile = await migrateAdminWorkspaceIfNeeded(profile, token);
    await enterAppWithUser(profile, signed.tokens, { migrateExisting: isFirstAdmin });
	localStorage.setItem(LAST_LOGIN_KEY, loginInput);
    setStatus(`Xin chào, ${profile.displayName || profile.username}!`, 'ok');
  } catch (err) {
    setAuthError(err.message || 'Không thể kết nối Firebase Authentication.');
  } finally {
    btn.disabled = false;
    btn.textContent = oldLabel;
  }
}

async function handleLogout() {
  const ok = await askConfirm(
    'Đăng xuất',
    `Đăng xuất khỏi tài khoản "${currentUser?.displayName || currentUser?.username}"? Dữ liệu cá nhân trên máy sẽ được dọn sạch.`,
    'Đăng xuất'
  );
  if (!ok) return;

  window.HisFirebaseSync.unsubscribe();
  await window.HisFirebaseSync.clearAuthSession();
  await chrome.storage.local.remove([
    STORAGE_KEYS.combos,
    STORAGE_KEYS.templates,
    STORAGE_KEYS.icdTemplates,
    STORAGE_KEYS.svcTemplates,
    STORAGE_KEYS.rxTemplates,
    STORAGE_KEYS.catalog,
    STORAGE_KEYS.recSession
  ]);
  localStorage.removeItem(OWNER_WS_KEY);

  currentUser = null;
  inspectingUser = null;
  adminWorkspaceBackup = null;
  inspectedUiPrefs = null;
  $('inspectBanner')?.classList.add('hidden');
  cachedUsers = [];
  userAssignmentsMap.clear();
  combos = [];
  templates = [];
  icdTemplates = [];
  svcTemplates = [];
  rxTemplates = [];
  catalog = { drugs: [], icds: [], services: [] };
  renderAllViews();
  await showAuthScreen();
}

async function bootstrapAuth() {
  syncCfg = await window.HisFirebaseSync.getSyncConfig();
  const session = await window.HisFirebaseSync.getAuthSession();

  if (!session?.uid || !session?.refreshToken) {
    await window.HisFirebaseSync.clearAuthSession();
    await showAuthScreen();
    return;
  }

  try {
    await window.HisFirebaseSync.getValidIdToken(syncCfg);
    const fresh = await window.HisFirebaseSync.fetchUser(session.uid, syncCfg);
    if (!fresh || fresh.active === false) {
      await window.HisFirebaseSync.clearAuthSession();
      await showAuthScreen('Tài khoản đã bị khóa hoặc thu hồi quyền.');
      return;
    }
    const migrated = await migrateAdminWorkspaceIfNeeded(fresh);
	await enterAppWithUser(migrated);
  } catch (err) {
    if (/TOKEN_EXPIRED|INVALID|USER_DISABLED|401/i.test(String(err?.message || ''))) {
      await window.HisFirebaseSync.clearAuthSession();
      await showAuthScreen('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
    } else {
      // Mất mạng tạm thời: vẫn cho dùng tiếp bằng dữ liệu cục bộ
      await enterAppWithUser(session);
    }
  }
}

function syncChangePwdMatchUI() {
  const newPwd = $('cpNew')?.value || '';
  const confirmPwd = $('cpConfirm')?.value || '';
  const mismatch = Boolean(confirmPwd && newPwd !== confirmPwd);
  $('cpMatchErr')?.classList.toggle('hidden', !mismatch);
}

async function handleChangePassword() {
  if (!currentUser) return;
  const oldPwd = $('cpOld').value;
  const newPwd = $('cpNew').value;
  const confirmPwd = $('cpConfirm').value;

  if (!oldPwd || newPwd.length < 6) {
    return setStatus('Nhập mật khẩu hiện tại và mật khẩu mới (tối thiểu 6 ký tự).', 'warn');
  }
  if (newPwd !== confirmPwd) {
    syncChangePwdMatchUI();
    $('cpConfirm').focus();
    return setStatus('Mật khẩu nhập lại chưa khớp.', 'warn');
  }
  if (newPwd === oldPwd) {
    return setStatus('Mật khẩu mới không được trùng mật khẩu hiện tại.', 'warn');
  }

  const btn = $('btnCpSave');
  btn.disabled = true;
  try {
    await window.HisFirebaseSync.changeOwnPassword(oldPwd, newPwd, syncCfg);
    $('changePwdModal').classList.add('hidden');
    $('cpOld').value = '';
    $('cpNew').value = '';
    $('cpConfirm').value = '';
    $('cpMatchErr')?.classList.add('hidden');
    setStatus('Đã cập nhật mật khẩu trên Firebase Auth.', 'ok');
  } catch (err) {
    setStatus(err.message || 'Lỗi khi đổi mật khẩu.', 'err');
  } finally {
    btn.disabled = false;
  }
}

// --- QUẢN LÝ NGƯỜI DÙNG (CHỈ ADMIN) ---

function toSharedComboId(id) {
  const s = String(id || '').trim();
  return !s ? '' : s.startsWith('sh_') ? s : `sh_${s}`;
}

async function refreshAssignmentIndex({ includeUsersFetch = false } = {}) {
  if (currentUser?.role !== 'admin') return;
  if (includeUsersFetch || !cachedUsers.length) {
    cachedUsers = await window.HisFirebaseSync.fetchAllUsers(syncCfg);
  }
  const targets = cachedUsers.filter((u) => u.uid !== currentUser.uid);
  const nextMap = new Map();

  await Promise.all(
    targets.map(async (u) => {
      const list = await window.HisFirebaseSync.fetchUserCombos(u, syncCfg).catch(() => []);
      const sharedOnly = list.filter((c) => c?.id && (String(c.id).startsWith('sh_') || Boolean(c.sharedBy)));
      nextMap.set(u.uid, sharedOnly);
    })
  );

  userAssignmentsMap = nextMap;
  renderComboList();
  if (settingsOpen && activeSettingsTab === 'users') renderUsersList();
}

function getAssignedUsersForCombo(comboId) {
  const shId = toSharedComboId(comboId);
  if (!shId) return [];
  return cachedUsers.filter((u) => {
    if (u.uid === currentUser?.uid) return false;
    const list = userAssignmentsMap.get(u.uid) || [];
    return list.some((c) => c.id === shId || c.id === comboId);
  });
}
function closeAllEditorsSilently() {
  if (pickingState) stopPicking(true);
  comboReturnDraft = null;
  capturedCaseDraft = null;
  editingComboId = null;
  editingId = null;
  editingIcdId = null;
  editingSvcId = null;
  editingRxId = null;

  ['caseCaptureView', 'comboEditorView', 'editorView', 'icdEditorView', 'svcEditorView', 'rxEditorView'].forEach((id) =>
    $(id)?.classList.add('hidden')
  );
  ['quickToolbar', 'comboList', 'manageHeader', 'templateList', 'icdQuickBox', 'icdList', 'svcList', 'rxList'].forEach((id) =>
    $(id)?.classList.remove('hidden')
  );
}

async function enterInspectUserWorkspace(user) {
  if (currentUser?.role !== 'admin' || !user || user.uid === currentUser.uid) return;

  if (pushDebounceTimer) {
    clearTimeout(pushDebounceTimer);
    pushDebounceTimer = null;
    await pushToCloudNow(false);
  }

  closeAllPopovers();
  closeAllEditorsSilently();

  if (!inspectingUser) {
    adminWorkspaceBackup = {
      combos: JSON.parse(JSON.stringify(combos)),
      templates: JSON.parse(JSON.stringify(templates)),
      icdTemplates: JSON.parse(JSON.stringify(icdTemplates)),
      svcTemplates: JSON.parse(JSON.stringify(svcTemplates)),
      rxTemplates: JSON.parse(JSON.stringify(rxTemplates)),
      catalog: JSON.parse(JSON.stringify(catalog))
    };
  }

  window.HisFirebaseSync.unsubscribe();
  inspectingUser = user;
  const targetCfg = getActiveSyncCfg();
  const displayName = user.displayName || user.username;
  setStatus(`Đang tải kho mẫu của ${displayName}...`, 'idle');

  try {
    const remote = await window.HisFirebaseSync.pull(targetCfg);
    combos = remote?.combos || [];
    templates = remote?.templates || [];
    icdTemplates = remote?.icdTemplates || [];
    svcTemplates = remote?.svcTemplates || [];
    rxTemplates = remote?.rxTemplates || [];
    catalog = {
      drugs: Array.isArray(remote?.catalog?.drugs) ? remote.catalog.drugs : [],
      icds: Array.isArray(remote?.catalog?.icds) ? remote.catalog.icds : [],
      services: Array.isArray(remote?.catalog?.services) ? remote.catalog.services : []
    };
    inspectedUiPrefs = remote?.uiPrefs || { comboView: 'list', floatingBar: false, fillMode: 'skip', overwriteIcdPhu: false };

    activeIcdFilter = 'all';
    unusedFilterActive = false;
    $('inspectBannerText').textContent = `Kho của ${displayName}`;
    $('inspectBannerText').title = `Đang xem, sửa, xóa mẫu trong kho @${user.username} (${targetCfg.workspace})`;
    $('inspectBanner').classList.remove('hidden');

    toggleSettings(false);
    renderAllViews();

    window.HisFirebaseSync.subscribe(
      targetCfg,
      (incoming) => applyRemoteState(incoming, true),
      (state) => updateSyncIndicator(state, state === 'connected' ? `Đang sửa kho @${user.username}` : '')
    );
    setStatus(`Đang quản lý kho mẫu của ${displayName} — mọi chỉnh sửa sẽ tự đồng bộ.`, 'ok');
  } catch (err) {
    await exitInspectUserWorkspace({ reopenUsers: true });
    setStatus(err.message || 'Không tải được kho mẫu của người dùng.', 'err');
  }
}

async function exitInspectUserWorkspace({ reopenUsers = false } = {}) {
  if (!inspectingUser) return;

  if (pushDebounceTimer) {
    clearTimeout(pushDebounceTimer);
    pushDebounceTimer = null;
    await pushToCloudNow(false);
  }

  window.HisFirebaseSync.unsubscribe();
  closeAllPopovers();
  closeAllEditorsSilently();

  inspectingUser = null;
  inspectedUiPrefs = null;
  $('inspectBanner').classList.add('hidden');

  if (adminWorkspaceBackup) {
    combos = adminWorkspaceBackup.combos;
    templates = adminWorkspaceBackup.templates;
    icdTemplates = adminWorkspaceBackup.icdTemplates;
    svcTemplates = adminWorkspaceBackup.svcTemplates;
    rxTemplates = adminWorkspaceBackup.rxTemplates;
    catalog = adminWorkspaceBackup.catalog;
    adminWorkspaceBackup = null;
  }

  activeIcdFilter = 'all';
  unusedFilterActive = false;
  renderAllViews();
  await initRealtimeSync();
  if (currentUser?.role === 'admin') {
    refreshAssignmentIndex({ includeUsersFetch: false }).catch(() => {});
  }
  if (reopenUsers) toggleSettings(true, 'users');
  setStatus('Đã quay về kho mẫu Admin.', 'ok');
}
async function refreshUsersList() {
  if (currentUser?.role !== 'admin') return;
  const box = $('usersList');
  if (box) box.innerHTML = '<div class="empty-state" style="padding:18px;">Đang tải danh sách tài khoản...</div>';
  try {
    cachedUsers = await window.HisFirebaseSync.fetchAllUsers(syncCfg);
    await refreshAssignmentIndex({ includeUsersFetch: false });
    renderUsersList();
  } catch (err) {
    if (box) box.innerHTML = `<div class="empty-state" style="padding:18px;">Lỗi tải danh sách: ${escapeHtml(err.message)}</div>`;
  }
}

function renderUserGroupDatalist() {
  const dl = $('dlUserGroups');
  if (!dl) return;
  const set = new Set(DEFAULT_USER_GROUPS);
  cachedUsers.forEach((u) => {
    const g = String(u.group || '').trim();
    if (g) set.add(g);
  });
  dl.innerHTML = Array.from(set)
    .map((g) => `<option value="${escapeAttr(g)}"></option>`)
    .join('');
}

function renderUserGroupFilterBar() {
  const bar = $('userGroupFilterBar');
  const groupBar = $('groupAssignBar');
  if (!bar) return;

  const nonSelfUsers = cachedUsers.filter((u) => u.uid !== currentUser?.uid);
  const counts = new Map();
  let ungrouped = 0;

  nonSelfUsers.forEach((u) => {
    const g = String(u.group || '').trim();
    if (g) counts.set(g, (counts.get(g) || 0) + 1);
    else ungrouped++;
  });

  if (counts.size === 0) {
    activeUserGroupFilter = 'all';
    bar.classList.add('hidden');
    bar.innerHTML = '';
    groupBar?.classList.add('hidden');
    return;
  }

  const chips = [{ id: 'all', label: 'Tất cả', count: cachedUsers.length }];
  Array.from(counts.entries())
    .sort((a, b) => compareViName(a[0], b[0]))
    .forEach(([g, cnt]) => chips.push({ id: g, label: g, count: cnt }));
  if (ungrouped > 0) chips.push({ id: '__ungrouped__', label: 'Chưa nhóm', count: ungrouped });

  if (!chips.some((ch) => ch.id === activeUserGroupFilter)) {
    activeUserGroupFilter = 'all';
  }

  bar.classList.remove('hidden');
  bar.innerHTML = '';
  chips.forEach((ch) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `icd-chip${activeUserGroupFilter === ch.id ? ' active' : ''}`;
    btn.innerHTML = `${escapeHtml(ch.label)}<span class="c-num">${ch.count}</span>`;
    btn.addEventListener('click', () => {
      activeUserGroupFilter = ch.id;
      renderUsersList();
    });
    bar.appendChild(btn);
  });

  if (groupBar) {
    const canAssignGroup = activeUserGroupFilter !== 'all' && activeUserGroupFilter !== '__ungrouped__';
    const activeMembers = canAssignGroup
      ? nonSelfUsers.filter((u) => u.active !== false && String(u.group || '').trim() === activeUserGroupFilter)
      : [];
    groupBar.classList.toggle('hidden', activeMembers.length === 0);
    if (activeMembers.length > 0 && $('btnAssignGroupText')) {
      $('btnAssignGroupText').textContent = `Cấp / thu hồi mẫu cho nhóm "${activeUserGroupFilter}" (${activeMembers.length})`;
    }
  }
}

function renderUsersList() {
  const box = $('usersList');
  if (!box) return;
  renderUserGroupDatalist();
  renderUserGroupFilterBar();
  box.innerHTML = '';

  const visibleUsers = cachedUsers.filter((u) => {
    if (activeUserGroupFilter === 'all') return true;
    if (u.uid === currentUser?.uid) return false;
    const g = String(u.group || '').trim();
    if (activeUserGroupFilter === '__ungrouped__') return !g;
    return g === activeUserGroupFilter;
  });

  if (!visibleUsers.length) {
    box.innerHTML = '<div class="empty-state">Chưa có tài khoản nào trong nhóm này.</div>';
    return;
  }

  visibleUsers.forEach((u) => {
    const isSelf = u.uid === currentUser?.uid;
    const isAdmin = u.role === 'admin';
    const isLocked = u.active === false;
    const userGroup = String(u.group || '').trim();
    const permLabel = isAdmin ? 'Toàn quyền' : u.canEdit ? 'Tự tạo mẫu' : 'Chỉ chạy';
    const subId = u.email?.endsWith(`@${window.HisFirebaseSync.VIRTUAL_DOMAIN}`)
      ? `@${u.username}`
      : u.email || `@${u.username}`;

    const sharedList = !isSelf ? userAssignmentsMap.get(u.uid) || [] : [];
    const sharedNames = sharedList.map((c) => c.name).join(', ');
    const sharedPreview = sharedList.slice(0, 2).map((c) => c.name).join(', ') + (sharedList.length > 2 ? '…' : '');
    const uOrderBlocks = isSelf && isAdmin ? getOrderBlocksPref() : normalizeOrderBlocksLocal(u.orderBlocks);
    const uOrderSummary = `${formatOrderBlocksLabel(uOrderBlocks)}${isAdmin || u.allowOrderPicker ? ' · +▾' : ''}`;

    const row = document.createElement('div');
    row.className = 'user-row';
    row.innerHTML = `
      <div class="user-info">
        <div class="user-name">
          <span>${escapeHtml(u.displayName || u.username)}</span>
          ${userGroup ? `<span class="role-badge group">${escapeHtml(userGroup)}</span>` : ''}
          ${isAdmin ? '<span class="role-badge admin">Admin</span>' : ''}
          ${isLocked ? '<span class="role-badge locked">Đã khóa</span>' : ''}
        </div>
        <div class="user-meta">${escapeHtml(subId)} · ${permLabel}</div>
        <div class="user-meta" style="margin-top:1px;" title="Phân quyền Lấy từ Y lệnh: ${escapeAttr(uOrderSummary)}">Y lệnh: ${escapeHtml(uOrderSummary)}</div>
        ${
          sharedList.length
            ? `<div class="user-assigned" title="Đã cấp: ${escapeAttr(sharedNames)}">Đã cấp ${sharedList.length} mẫu: ${escapeHtml(sharedPreview)}</div>`
            : ''
        }
      </div>
      <div class="row-gap" style="gap:3px;">
        ${
          !isSelf
            ? `<button type="button" class="icon-btn sm u-manage" title="Mở kho mẫu của ${escapeAttr(u.displayName || u.username)} (xem, sửa, xóa)">${ICONS.folder}</button>`
            : ''
        }
        ${
          !isSelf
            ? `<button type="button" class="icon-btn sm soft-ico icon-badge-btn u-assign" title="${
                sharedList.length ? `Đã cấp ${sharedList.length} mẫu — bấm để quản lý / thu hồi` : 'Cấp kịch bản cho tài khoản này'
              }">${ICONS.share}${sharedList.length ? `<span class="mini-badge">${sharedList.length}</span>` : ''}</button>`
            : ''
        }
        <button type="button" class="icon-btn sm u-edit" title="Sửa thông tin & quyền">${ICONS.edit}</button>
        ${!isSelf ? `<button type="button" class="icon-btn sm danger u-del" title="Thu hồi quyền tài khoản">${ICONS.trash}</button>` : ''}
      </div>
    `;

    row.querySelector('.u-manage')?.addEventListener('click', () => enterInspectUserWorkspace(u));
    row.querySelector('.u-assign')?.addEventListener('click', () => openAssignForUser(u));
    row.querySelector('.u-edit').addEventListener('click', () => openUserModal(u));
    row.querySelector('.u-del')?.addEventListener('click', async () => {
      const ok = await askConfirm(
        'Thu hồi tài khoản',
        `Xóa hồ sơ phân quyền của "${u.displayName || u.username}"? Người này sẽ lập tức không thể đăng nhập Extension nữa (có thể xóa thêm email trong Firebase Console nếu muốn tái sử dụng).`,
        'Thu hồi'
      );
      if (!ok) return;
      try {
        await window.HisFirebaseSync.deleteUserProfile(u.uid, syncCfg);
        setStatus(`Đã thu hồi quyền của ${u.displayName || u.username}.`, 'idle');
        await refreshUsersList();
      } catch (err) {
        setStatus(err.message || 'Lỗi khi xóa hồ sơ tài khoản.', 'err');
      }
    });

    box.appendChild(row);
  });
}

function openUserModal(user = null) {
  renderUserGroupDatalist();
  editingUserUid = user ? user.uid : null;
  $('userModalTitle').textContent = user ? `Sửa quyền: ${user.displayName || user.username}` : 'Tạo tài khoản Firebase mới';
  $('umUsername').value = user
    ? user.email?.endsWith(`@${window.HisFirebaseSync.VIRTUAL_DOMAIN}`)
      ? user.username
      : user.email || user.username
    : '';
  $('umUsername').disabled = Boolean(user);
  $('umDisplayName').value = user ? user.displayName || '' : '';
  if ($('umGroup')) $('umGroup').value = user ? user.group || '' : '';
  $('umPassword').value = '';
  $('umPwdWrap').classList.toggle('hidden', Boolean(user));
  $('umPwdNote').classList.toggle('hidden', !user);
  $('umRole').value = user?.role === 'admin' ? 'admin' : 'user';
  $('umCanEdit').checked = user ? Boolean(user.canEdit) : true;
  $('umCanEdit').disabled = $('umRole').value === 'admin';
  $('umActive').checked = user ? user.active !== false : true;
  $('umActive').disabled = Boolean(user && user.uid === currentUser?.uid);
  const initOrderBlocks =
    user && user.uid === currentUser?.uid && currentUser?.role === 'admin'
      ? getOrderBlocksPref()
      : normalizeOrderBlocksLocal(user?.orderBlocks);
  setUmOrderBlocksUI(initOrderBlocks);
  if ($('umAllowOrderPicker')) {
    const isAdminRole = $('umRole').value === 'admin';
    $('umAllowOrderPicker').checked = isAdminRole ? true : Boolean(user?.allowOrderPicker);
    $('umAllowOrderPicker').disabled = isAdminRole;
  }
  resetPasswordInputs();
  $('userModal').classList.remove('hidden');
  (user ? $('umDisplayName') : $('umUsername')).focus();
}

async function handleUserModalSave() {
  const rawLogin = $('umUsername').value.trim();
  const displayName = $('umDisplayName').value.trim();
  const group = ($('umGroup')?.value || '').trim();
  const pwd = $('umPassword').value;
  const role = $('umRole').value === 'admin' ? 'admin' : 'user';
  const canEdit = role === 'admin' ? true : $('umCanEdit').checked;
  const active = $('umActive').checked;
  const orderBlocks = readUmOrderBlocksUI();
  const allowOrderPicker = role === 'admin' ? true : Boolean($('umAllowOrderPicker')?.checked);

  const btn = $('btnUserModalSave');
  btn.disabled = true;

  try {
    if (editingUserUid) {
      const existing = cachedUsers.find((u) => u.uid === editingUserUid);
      if (!existing) throw new Error('Không tìm thấy hồ sơ tài khoản.');

      const savedProfile = await window.HisFirebaseSync.saveUserProfile(
        {
          ...existing,
          displayName: displayName || existing.displayName || existing.username,
          group,
          role,
          canEdit,
          orderBlocks,
          allowOrderPicker,
          active
        },
        syncCfg
      );
      if (editingUserUid === currentUser?.uid) {
        currentUser = await window.HisFirebaseSync.saveAuthSession(savedProfile);
        if (currentUser.role === 'admin' && Object.values(orderBlocks).some(Boolean)) {
          uiPrefs.orderBlocks = orderBlocks;
          await saveUiPrefs();
        }
      }
      $('userModal').classList.add('hidden');
      await refreshUsersList();
      setStatus(`Đã cập nhật quyền cho ${displayName || existing.username}.`, 'ok');
    } else {
      if (!rawLogin) throw new Error('Hãy nhập tên đăng nhập hoặc Email.');
      if (pwd.length < 6) throw new Error('Mật khẩu Firebase Auth phải có ít nhất 6 ký tự.');

      const created = await window.HisFirebaseSync.signUpWithPassword(rawLogin, pwd, syncCfg);
      const shortName = window.HisFirebaseSync.toShortUsername(rawLogin);

      await window.HisFirebaseSync.saveUserProfile(
        {
          uid: created.uid,
          email: created.email,
          username: shortName,
          displayName: displayName || shortName,
          group,
          role,
          canEdit,
          orderBlocks,
          allowOrderPicker,
          active,
          workspace: shortName
        },
        syncCfg
      );

      $('userModal').classList.add('hidden');
      await refreshUsersList();
      setStatus(`Đã tạo tài khoản Firebase Auth cho ${displayName || shortName}.`, 'ok');
    }
  } catch (err) {
    setStatus(err.message || 'Không thể lưu tài khoản.', 'err');
  } finally {
    btn.disabled = false;
  }
}

// --- PHÂN CHIA KỊCH BẢN (1 KỊCH BẢN -> NHIỀU USER, THEO NHÓM, & ĐỒNG BỘ 1 CHẠM) ---

function syncAssignGroupChipStates() {
  const bar = $('assignGroupChips');
  if (!bar || bar.classList.contains('hidden')) return;
  const rows = Array.from($('assignChecklist').querySelectorAll('.check-item'));

  bar.querySelectorAll('.icd-chip[data-group]').forEach((chip) => {
    const grp = chip.dataset.group;
    const members = rows.filter((r) => (r.dataset.group || '__ungrouped__') === grp);
    const allChecked = members.length > 0 && members.every((r) => r.querySelector('input[type="checkbox"]')?.checked);
    chip.classList.toggle('active', allChecked);
  });
}

function renderAssignGroupChips(targetUsers = []) {
  const bar = $('assignGroupChips');
  if (!bar) return;

  const counts = new Map();
  let ungrouped = 0;
  targetUsers.forEach((u) => {
    const g = String(u.group || '').trim();
    if (g) counts.set(g, (counts.get(g) || 0) + 1);
    else ungrouped++;
  });

  if (counts.size === 0) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }

  const chips = Array.from(counts.entries())
    .sort((a, b) => compareViName(a[0], b[0]))
    .map(([g, cnt]) => ({ id: g, label: g, count: cnt }));
  if (ungrouped > 0) chips.push({ id: '__ungrouped__', label: 'Chưa nhóm', count: ungrouped });

  bar.classList.remove('hidden');
  bar.innerHTML = '';
  chips.forEach((ch) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icd-chip';
    btn.dataset.group = ch.id;
    btn.title = `Bấm để chọn / bỏ chọn toàn bộ nhóm ${ch.label}`;
    btn.innerHTML = `${escapeHtml(ch.label)}<span class="c-num">${ch.count}</span>`;
    btn.addEventListener('click', () => {
      const rows = Array.from($('assignChecklist').querySelectorAll('.check-item')).filter(
        (r) => (r.dataset.group || '__ungrouped__') === ch.id
      );
      const allChecked = rows.length > 0 && rows.every((r) => r.querySelector('input[type="checkbox"]')?.checked);
      rows.forEach((r) => {
        const cb = r.querySelector('input[type="checkbox"]');
        if (cb) cb.checked = !allChecked;
      });
      updateAssignCount();
    });
    bar.appendChild(btn);
  });
  syncAssignGroupChipStates();
}

function updateAssignCount() {
  const rows = Array.from($('assignChecklist').querySelectorAll('.check-item'));
  let checkedCount = 0;
  let addCount = 0;
  let revokeCount = 0;
  let keepCount = 0;

  rows.forEach((lbl) => {
    const cb = lbl.querySelector('input[type="checkbox"]');
    const tag = lbl.querySelector('.assign-state-tag');
    const wasAssigned = lbl.dataset.assigned === '1';
    const partialText = lbl.dataset.partialText || '';
    const isChecked = Boolean(cb?.checked);

    if (isChecked) checkedCount++;
    lbl.classList.toggle('is-revoking', wasAssigned && !isChecked);

    if (wasAssigned && isChecked) {
      keepCount++;
      if (tag) {
        tag.className = 'assign-badge kept assign-state-tag';
        tag.textContent = 'Đã cấp';
      }
    } else if (wasAssigned && !isChecked) {
      revokeCount++;
      if (tag) {
        tag.className = 'assign-badge revoking assign-state-tag';
        tag.textContent = 'Sẽ thu hồi';
      }
    } else if (!wasAssigned && isChecked) {
      addCount++;
      if (tag) {
        tag.className = 'assign-badge adding assign-state-tag';
        tag.textContent = partialText ? 'Cấp đủ nhóm' : 'Cấp mới';
      }
    } else {
      if (tag) {
        tag.className = 'check-item-sub assign-state-tag';
        tag.textContent = partialText || lbl.dataset.sub || '';
      }
    }
  });

  $('assignSelectAll').checked = rows.length > 0 && checkedCount === rows.length;
  syncAssignGroupChipStates();

  const bits = [];
  if (addCount > 0) bits.push(`+${addCount} cấp mới`);
  if (revokeCount > 0) bits.push(`-${revokeCount} thu hồi`);
  $('assignCountText').textContent = bits.length
    ? bits.join(' · ')
    : keepCount > 0
    ? `Đang cấp: ${keepCount}`
    : `${checkedCount} đã chọn`;

  const btn = $('btnAssignSend');
  if (!btn) return;
  if (addCount === 0 && revokeCount > 0) {
    btn.className = 'btn-danger-solid btn-sm';
    btn.textContent = `Thu hồi (${revokeCount})`;
  } else if (addCount > 0 && revokeCount > 0) {
    btn.className = 'btn-primary btn-sm';
    btn.textContent = `Áp dụng (+${addCount} / -${revokeCount})`;
  } else if (addCount > 0) {
    btn.className = 'btn-primary btn-sm';
    btn.textContent = `Cấp mẫu (${addCount})`;
  } else if (keepCount > 0) {
    btn.className = 'btn-primary btn-sm';
    btn.textContent = `Cập nhật lại (${keepCount})`;
  } else {
    btn.className = 'btn-primary btn-sm';
    btn.textContent = 'Phân chia';
  }
}

function renderAssignChecklist(items) {
  const box = $('assignChecklist');
  box.innerHTML = '';
  if (!items.length) {
    box.innerHTML = '<div class="empty-state" style="padding:14px;">Không có mục nào để chọn.</div>';
    updateAssignCount();
    return;
  }

  items.forEach((it) => {
    const lbl = document.createElement('label');
    lbl.className = 'check-item';
    lbl.dataset.assigned = it.assigned ? '1' : '0';
    lbl.dataset.sub = it.sub || '';
    lbl.dataset.group = it.group || '';
    lbl.dataset.partialText = it.partialText || '';
    lbl.innerHTML = `
      <input type="checkbox" value="${escapeAttr(it.value)}" ${it.checked ? 'checked' : ''} />
      <span class="check-item-text" title="${escapeAttr(it.label)}">${escapeHtml(it.label)}</span>
      <span class="check-item-sub assign-state-tag">${escapeHtml(it.partialText || it.sub || '')}</span>
    `;
    lbl.querySelector('input').addEventListener('change', updateAssignCount);
    box.appendChild(lbl);
  });
  updateAssignCount();
}

async function openAssignForCombo(combo) {
  if (currentUser?.role !== 'admin') return;
  if (inspectingUser) return setStatus('Hãy bấm "Về Admin" trước khi phân chia mẫu từ kho Admin.', 'warn');
  setStatus('Đang kiểm tra danh sách người đã được cấp...', 'idle');
  try {
    await refreshAssignmentIndex({ includeUsersFetch: true });
  } catch (err) {
    return setStatus(err.message || 'Không tải được danh sách người dùng.', 'err');
  }

  const targets = cachedUsers.filter((u) => u.uid !== currentUser.uid && u.active !== false);
  if (!targets.length) {
    toggleSettings(true, 'users');
    return setStatus('Chưa có tài khoản người dùng nào khác — hãy tạo tài khoản trước.', 'warn');
  }

  const assignedSet = new Set(getAssignedUsersForCombo(combo.id).map((u) => u.uid));
  assignState = { mode: 'comboToUsers', combo, initialAssigned: assignedSet };

  $('assignModalTitle').textContent = 'Quản lý cấp / thu hồi mẫu';
  $('assignModalSub').textContent = `Kịch bản "${combo.name}" — Bấm chip chuyên khoa để chọn cả nhóm, bỏ tích mục "Đã cấp" để thu hồi:`;
  renderAssignChecklist(
    targets.map((u) => {
      const grp = String(u.group || '').trim();
      return {
        value: u.uid,
        label: u.displayName || u.username,
        sub: grp ? `${grp} · @${u.username}` : `@${u.username}`,
        group: grp,
        assigned: assignedSet.has(u.uid),
        checked: assignedSet.has(u.uid)
      };
    })
  );
  renderAssignGroupChips(targets);
  $('assignModal').classList.remove('hidden');
}

async function openAssignForUser(user) {
  if (currentUser?.role !== 'admin') return;
  if (inspectingUser) return setStatus('Hãy bấm "Về Admin" trước khi phân chia mẫu từ kho Admin.', 'warn');
  setStatus(`Đang tải các mẫu đã cấp cho ${user.displayName || user.username}...`, 'idle');

  const userCombos = await window.HisFirebaseSync.fetchUserCombos(user, syncCfg).catch(() => []);
  const sharedCombos = userCombos.filter((c) => c?.id && (String(c.id).startsWith('sh_') || Boolean(c.sharedBy)));
  userAssignmentsMap.set(user.uid, sharedCombos);

  if (!combos.length && !sharedCombos.length) {
    return setStatus('Kho Admin chưa có kịch bản nào để phân chia.', 'warn');
  }

  const initialAssigned = new Set(sharedCombos.map((c) => toSharedComboId(c.id)));
  const adminSharedIds = new Set(combos.map((c) => toSharedComboId(c.id)));

  const items = combos.map((c) => {
    const shId = toSharedComboId(c.id);
    const isAssigned = initialAssigned.has(shId);
    const icd = icdTemplates.find((x) => x.id === c.icdId)?.benhChinh || '';
    const svcCount = svcTemplates.find((s) => s.id === c.svcId)?.services?.length || 0;
    const rxCount = rxTemplates.find((r) => r.id === c.rxId)?.drugs?.length || 0;
    return {
      value: c.id,
      label: c.name,
      sub: [icd, svcCount ? `${svcCount} DV` : '', rxCount ? `${rxCount} thuốc` : ''].filter(Boolean).join(' · '),
      assigned: isAssigned,
      checked: isAssigned
    };
  });

  sharedCombos.forEach((sc) => {
    const shId = toSharedComboId(sc.id);
    if (!adminSharedIds.has(shId)) {
      items.push({
        value: sc.id,
        label: `${sc.name} (đã xóa ở Admin)`,
        sub: 'Chỉ còn ở user',
        assigned: true,
        checked: true
      });
    }
  });

  assignState = { mode: 'combosToUser', user, initialAssigned };
  $('assignGroupChips')?.classList.add('hidden');
  $('assignModalTitle').textContent = `Mẫu của ${user.displayName || user.username}`;
  $('assignModalSub').textContent = 'Tích chọn để cấp thêm · Bỏ tích mục "Đã cấp" để thu hồi khỏi máy người dùng:';
  renderAssignChecklist(items);
  $('assignModal').classList.remove('hidden');
}

async function openAssignForGroup(groupName) {
  if (currentUser?.role !== 'admin') return;
  if (inspectingUser) return setStatus('Hãy bấm "Về Admin" trước khi phân chia mẫu từ kho Admin.', 'warn');
  const cleanGroup = String(groupName || '').trim();
  if (!cleanGroup) return;

  const groupUsers = cachedUsers.filter(
    (u) => u.uid !== currentUser.uid && u.active !== false && String(u.group || '').trim() === cleanGroup
  );
  if (!groupUsers.length) {
    return setStatus(`Không có tài khoản đang hoạt động trong nhóm "${cleanGroup}".`, 'warn');
  }
  if (!combos.length) {
    return setStatus('Kho Admin chưa có kịch bản nào để phân chia.', 'warn');
  }

  setStatus(`Đang kiểm tra các mẫu của nhóm "${cleanGroup}"...`, 'idle');
  await refreshAssignmentIndex({ includeUsersFetch: false });

  const initialFullAssigned = new Set();
  const items = combos.map((c) => {
    const shId = toSharedComboId(c.id);
    const haveCount = groupUsers.filter((u) => {
      const list = userAssignmentsMap.get(u.uid) || [];
      return list.some((x) => x.id === shId || x.id === c.id);
    }).length;
    const isFull = haveCount === groupUsers.length;
    const isPartial = haveCount > 0 && haveCount < groupUsers.length;
    if (isFull) initialFullAssigned.add(shId);

    const icd = icdTemplates.find((x) => x.id === c.icdId)?.benhChinh || '';
    const svcCount = svcTemplates.find((s) => s.id === c.svcId)?.services?.length || 0;
    const rxCount = rxTemplates.find((r) => r.id === c.rxId)?.drugs?.length || 0;
    return {
      value: c.id,
      label: c.name,
      sub: [icd, svcCount ? `${svcCount} DV` : '', rxCount ? `${rxCount} thuốc` : ''].filter(Boolean).join(' · '),
      partialText: isPartial ? `Một phần (${haveCount}/${groupUsers.length})` : '',
      assigned: isFull,
      checked: isFull
    };
  });

  assignState = { mode: 'combosToGroup', groupName: cleanGroup, groupUsers, initialAssigned: initialFullAssigned };
  $('assignGroupChips')?.classList.add('hidden');
  $('assignModalTitle').textContent = `Nhóm "${cleanGroup}" (${groupUsers.length} tài khoản)`;
  $('assignModalSub').textContent = 'Tích chọn để cấp cho cả nhóm · Bỏ tích mục "Đã cấp" để thu hồi khỏi toàn bộ nhóm:';
  renderAssignChecklist(items);
  $('assignModal').classList.remove('hidden');
}

async function handleAssignSubmit() {
  if (!assignState) return;
  const checkedVals = Array.from($('assignChecklist').querySelectorAll('input[type="checkbox"]:checked')).map(
    (el) => el.value
  );
  const initialAssigned = assignState.initialAssigned || new Set();

  const btn = $('btnAssignSend');
  btn.disabled = true;
  btn.textContent = 'Đang xử lý...';
  const sourceData = { templates, icdTemplates, svcTemplates, rxTemplates };

  try {
    if (assignState.mode === 'comboToUsers') {
      const checkedSet = new Set(checkedVals);
      const toAddUsers = cachedUsers.filter((u) => checkedSet.has(u.uid) && !initialAssigned.has(u.uid));
      const toRevokeUsers = cachedUsers.filter((u) => initialAssigned.has(u.uid) && !checkedSet.has(u.uid));
      const toResyncUsers =
        !toAddUsers.length && !toRevokeUsers.length
          ? cachedUsers.filter((u) => checkedSet.has(u.uid))
          : [];

      if (!toAddUsers.length && !toRevokeUsers.length && !toResyncUsers.length) {
        return setStatus('Hãy tích chọn ít nhất 1 người dùng.', 'warn');
      }

      for (const u of toRevokeUsers) {
        await window.HisFirebaseSync.revokeCombosFromUser(u, [assignState.combo.id], syncCfg);
      }
      for (const u of [...toAddUsers, ...toResyncUsers]) {
        await window.HisFirebaseSync.distributeCombosToUser(u, [assignState.combo], sourceData, currentUser, syncCfg);
      }

      $('assignModal').classList.add('hidden');
      await refreshAssignmentIndex({ includeUsersFetch: false });

      const msgParts = [];
      if (toAddUsers.length) msgParts.push(`cấp mới ${toAddUsers.length} người`);
      if (toRevokeUsers.length) msgParts.push(`thu hồi ${toRevokeUsers.length} người`);
      if (toResyncUsers.length) msgParts.push(`cập nhật lại cho ${toResyncUsers.length} người`);
      setStatus(`Đã ${msgParts.join(', ')} — "${assignState.combo.name}".`, 'ok');
    } else if (assignState.mode === 'combosToUser') {
      const checkedSharedSet = new Set(checkedVals.map((v) => toSharedComboId(v)));
      const toRevokeIds = Array.from(initialAssigned).filter((shId) => !checkedSharedSet.has(shId));
      const toAddCombos = combos.filter((c) => {
        const shId = toSharedComboId(c.id);
        return checkedSharedSet.has(shId) && !initialAssigned.has(shId);
      });
      const toResyncCombos =
        !toAddCombos.length && !toRevokeIds.length
          ? combos.filter((c) => checkedSharedSet.has(toSharedComboId(c.id)))
          : [];

      if (!toAddCombos.length && !toRevokeIds.length && !toResyncCombos.length) {
        return setStatus('Hãy tích chọn hoặc bỏ tích ít nhất 1 kịch bản.', 'warn');
      }

      if (toRevokeIds.length) {
        await window.HisFirebaseSync.revokeCombosFromUser(assignState.user, toRevokeIds, syncCfg);
      }
      const combosToPush = toAddCombos.length ? toAddCombos : toResyncCombos;
      if (combosToPush.length) {
        await window.HisFirebaseSync.distributeCombosToUser(
          assignState.user,
          combosToPush,
          sourceData,
          currentUser,
          syncCfg
        );
      }

      $('assignModal').classList.add('hidden');
      await refreshAssignmentIndex({ includeUsersFetch: false });

      const targetName = assignState.user.displayName || assignState.user.username;
      const msgParts = [];
      if (toAddCombos.length) msgParts.push(`cấp mới ${toAddCombos.length}`);
      if (toRevokeIds.length) msgParts.push(`thu hồi ${toRevokeIds.length}`);
      if (toResyncCombos.length) msgParts.push(`cập nhật lại ${toResyncCombos.length}`);
      setStatus(`Đã ${msgParts.join(', ')} mẫu cho ${targetName}.`, 'ok');
    } else if (assignState.mode === 'combosToGroup') {
      const checkedSharedSet = new Set(checkedVals.map((v) => toSharedComboId(v)));
      const toRevokeIds = Array.from(initialAssigned).filter((shId) => !checkedSharedSet.has(shId));
      const toAddCombos = combos.filter((c) => {
        const shId = toSharedComboId(c.id);
        return checkedSharedSet.has(shId) && !initialAssigned.has(shId);
      });
      const toResyncCombos =
        !toAddCombos.length && !toRevokeIds.length
          ? combos.filter((c) => checkedSharedSet.has(toSharedComboId(c.id)))
          : [];

      if (!toAddCombos.length && !toRevokeIds.length && !toResyncCombos.length) {
        return setStatus('Hãy tích chọn hoặc bỏ tích ít nhất 1 kịch bản.', 'warn');
      }

      const combosToPush = toAddCombos.length ? toAddCombos : toResyncCombos;
      await Promise.all(
        assignState.groupUsers.map(async (u) => {
          if (toRevokeIds.length) {
            await window.HisFirebaseSync.revokeCombosFromUser(u, toRevokeIds, syncCfg);
          }
          if (combosToPush.length) {
            await window.HisFirebaseSync.distributeCombosToUser(u, combosToPush, sourceData, currentUser, syncCfg);
          }
        })
      );

      $('assignModal').classList.add('hidden');
      await refreshAssignmentIndex({ includeUsersFetch: false });

      const msgParts = [];
      if (toAddCombos.length) msgParts.push(`cấp ${toAddCombos.length}`);
      if (toRevokeIds.length) msgParts.push(`thu hồi ${toRevokeIds.length}`);
      if (toResyncCombos.length) msgParts.push(`cập nhật ${toResyncCombos.length}`);
      setStatus(`Đã ${msgParts.join(', ')} mẫu cho nhóm "${assignState.groupName}" (${assignState.groupUsers.length} người).`, 'ok');
    }
  } catch (err) {
    setStatus(err.message || 'Lỗi khi cập nhật phân chia kịch bản.', 'err');
  } finally {
    btn.disabled = false;
    updateAssignCount();
  }
}

async function promptSyncAssignedCombos(comboList = [], sourceLabel = '') {
  if (currentUser?.role !== 'admin' || inspectingUser) return;
  const validCombos = (comboList || []).filter((c) => c?.id);
  if (!validCombos.length) return;

  if (!cachedUsers.length) {
    await refreshAssignmentIndex({ includeUsersFetch: true }).catch(() => {});
  }

  const perUserMap = new Map();
  validCombos.forEach((c) => {
    const assignedUsers = getAssignedUsersForCombo(c.id).filter((u) => u.active !== false);
    assignedUsers.forEach((u) => {
      if (!perUserMap.has(u.uid)) perUserMap.set(u.uid, { user: u, combos: [] });
      const entry = perUserMap.get(u.uid);
      if (!entry.combos.some((x) => x.id === c.id)) entry.combos.push(c);
    });
  });

  if (perUserMap.size === 0) return;

  const userEntries = Array.from(perUserMap.values());
  const previewNames = userEntries
    .slice(0, 3)
    .map(({ user }) => user.displayName || user.username)
    .join(', ');
  const moreTxt = userEntries.length > 3 ? ` và ${userEntries.length - 3} người khác` : '';
  const whatTxt = sourceLabel || `kịch bản "${validCombos[0].name}"`;

  const ok = await askConfirm(
    'Đồng bộ bản mới',
    `Thay đổi ở ${whatTxt} liên quan tới ${userEntries.length} tài khoản (${previewNames}${moreTxt}). Đẩy bản mới sang máy của họ ngay bây giờ?`,
    `Đồng bộ ngay (${userEntries.length})`,
    'btn-primary'
  );
  if (!ok) return;

  setStatus(`Đang đồng bộ bản mới cho ${userEntries.length} tài khoản...`, 'idle');
  const sourceData = { templates, icdTemplates, svcTemplates, rxTemplates };

  try {
    await Promise.all(
      userEntries.map(({ user, combos: uCombos }) =>
        window.HisFirebaseSync.distributeCombosToUser(user, uCombos, sourceData, currentUser, syncCfg)
      )
    );
    await refreshAssignmentIndex({ includeUsersFetch: false });
    setStatus(`Đã đồng bộ bản mới cho ${userEntries.length} tài khoản.`, 'ok');
  } catch (err) {
    setStatus(err.message || 'Lỗi khi đồng bộ sang các tài khoản đã cấp.', 'err');
  }
}
function getCurrentAppVersion() {
  try {
    return chrome.runtime.getManifest()?.version || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

function renderAppVersion() {
  if ($('appVersionText')) $('appVersionText').textContent = `Phiên bản v${getCurrentAppVersion()}`;
}

// =========================================================================
// GẮN SỰ KIỆN GIAO DIỆN
// =========================================================================

function toggleAccountPopover(e) {
  e.stopPropagation();
  const pop = $('accountPopover');
  const anchor = e.currentTarget || $('userFooterBar') || $('headerSyncPill');
  if (!pop) return toggleSettings(true, 'data');
  if (!pop.classList.contains('hidden')) return closeAllPopovers();
  closeAllPopovers();
  renderAccountInfo();
  positionPopover(pop, anchor);
}

[$('headerSyncPill'), $('userFooterBar')].filter(Boolean).forEach((el) => {
  el.addEventListener('click', toggleAccountPopover);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleAccountPopover(e);
    }
  });
});

$('popBtnGeneral')?.addEventListener('click', () => {
  closeAllPopovers();
  toggleSettings(true, 'general');
});

$('popBtnLogout')?.addEventListener('click', () => {
  closeAllPopovers();
  handleLogout();
});

$('btnCloseSettings').addEventListener('click', () => toggleSettings(false));
$('settingsView').addEventListener('click', (e) => {
  if (e.target === $('settingsView')) toggleSettings(false);
});
$('btnExitInspect')?.addEventListener('click', () => exitInspectUserWorkspace({ reopenUsers: false }));

$('mainTabs').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-tab]');
  if (btn) switchTab(btn.dataset.tab);
});

$('subTabs').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-sub]');
  if (btn) switchSubTab(btn.dataset.sub);
});

$('settingsTabs').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-stab]');
  if (btn) switchSettingsTab(btn.dataset.stab);
});

// Banners
$('btnSkipPick').addEventListener('click', () => advanceWizardStep(true));
$('btnCancelPick').addEventListener('click', () => stopPicking());
$('btnRecStop').addEventListener('click', stopLiveRecAndReview);
$('btnRecCancel').addEventListener('click', cancelLiveRec);
$('btnStopRun').addEventListener('click', async () => {
  if (currentRunSource === 'combo') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) chrome.runtime.sendMessage({ type: 'HIS_STOP_COMBO', tabId: tab.id });
  } else {
    try {
      await executeInAllFrames('stopPrescription');
    } catch {}
  }
  setStatus('Đang dừng...', 'warn');
});

// Tab 1: Chạy nhanh
$('comboSearchInput').addEventListener('input', renderComboList);
$('btnNewMenu').addEventListener('click', (e) => {
  e.stopPropagation();
  const menu = $('newComboMenu');
  if (!menu.classList.contains('hidden')) return closeAllPopovers();
  closeAllPopovers();
  positionPopover(menu, e.currentTarget);
});
$('btnQuickSaveCase').addEventListener('click', () => runCaptureCase());
$('menuRecCase').addEventListener('click', startLiveRec);
$('menuManualCombo').addEventListener('click', () => openComboEditor());
$('menuCopyPrevRx')?.addEventListener('click', async () => {
  closeAllPopovers();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || /^(chrome|edge|about):/.test(tab.url || '')) {
    return setStatus('Hãy mở màn hình đơn thuốc cũ trên HIS trước.', 'err');
  }
  setStatus('Đang chép đơn thuốc trên màn hình HIS...', 'idle');
  chrome.runtime.sendMessage({ type: 'HIS_CAPTURE_PREV_RX', tabId: tab.id }, (resp) => {
    if (resp?.ok) {
      refreshPrevRxCard();
      setStatus(resp.msg || `Đã chép ${resp.count} thuốc vào bộ nhớ tạm.`, 'ok');
    } else {
      setStatus(resp?.msg || 'Không tìm thấy bảng thuốc để chép.', 'warn');
    }
  });
});
$('btnCaseCancel').addEventListener('click', closeCaseCaptureView);
$('btnCaseCancel2').addEventListener('click', closeCaseCaptureView);
$('btnCaseSave').addEventListener('click', handleCaseSave);

$('btnComboCancel').addEventListener('click', closeComboEditor);
$('btnComboCancel2').addEventListener('click', closeComboEditor);
$('btnComboSave').addEventListener('click', handleComboSave);
['comboFormSelect', 'comboIcdSelect', 'comboSvcSelect', 'comboRxSelect'].forEach((id) => {
  $(id).addEventListener('change', syncComboQuickEditBtns);
});
$('btnQuickEditForm').addEventListener('click', () => openQuickSubEditor('form'));
$('btnQuickEditIcd').addEventListener('click', () => openQuickSubEditor('icd'));
$('btnQuickEditSvc').addEventListener('click', () => openQuickSubEditor('svc'));
$('btnQuickEditRx').addEventListener('click', () => openQuickSubEditor('rx'));

$('btnFilterUnused')?.addEventListener('click', () => {
  unusedFilterActive = !unusedFilterActive;
  updateManageBadges();
  renderList();
  renderIcdList();
  renderSvcList();
  renderRxList();
});

// Tab 2: Biểu mẫu
$('searchInput').addEventListener('input', renderList);
$('btnCapture').addEventListener('click', runCaptureForm);
$('btnAddForm').addEventListener('click', () => openEditor());
$('btnUndo').addEventListener('click', runUndo);

$('fieldFilterInput')?.addEventListener('input', filterEditorFields);
$('btnAppendCaptureForm')?.addEventListener('click', runAppendCaptureForm);
$('btnAppendCaptureSvc')?.addEventListener('click', runAppendCaptureSvc);
$('btnAppendCaptureRx')?.addEventListener('click', runAppendCaptureRx);
$('btnMultiPick').addEventListener('click', () => {
  startPickTarget({ id: 'multi_fields', kind: 'multiField', multi: true, count: 0 }, 'nhiều ô biểu mẫu');
});
$('btnAddField').addEventListener('click', () => addFieldRow());
$('btnCancel').addEventListener('click', closeEditor);
$('btnCancel2').addEventListener('click', closeEditor);
$('btnSave').addEventListener('click', handleSave);
$('btnGrabUrl').addEventListener('click', async () => {
  await refreshCurrentContext();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  $('tplUrlMatch').value = extractUrlHint(tab?.url || '');
});

// Tab 2: Mã bệnh
$('icdSearchInput').addEventListener('input', renderIcdList);
$('btnCaptureIcd').addEventListener('click', runCaptureIcd);
$('btnAddIcd').addEventListener('click', () => openIcdEditor());
$('quickIcdPhu').addEventListener('input', (e) => updateMultiIcdDatalist(e.target.value));
$('btnQuickFillIcd').addEventListener('click', () => {
  const chinh = $('quickIcdChinh').value.trim();
  const phu = $('quickIcdPhu').value.trim();
  if (!chinh && !phu) return setStatus('Nhập ít nhất 1 mã Bệnh chính hoặc Bệnh phụ.', 'warn');
  runDiagnosisFill(chinh, phu);
});
$('btnQuickSaveIcd').addEventListener('click', () => {
  openIcdEditor(null, {
    benhChinh: $('quickIcdChinh').value.trim(),
    benhPhu: $('quickIcdPhu').value.trim()
  });
});
$('btnIcdCancel').addEventListener('click', closeIcdEditor);
$('btnIcdCancel2').addEventListener('click', closeIcdEditor);
$('btnIcdSave').addEventListener('click', handleIcdSave);
// Tab 2: Chỉ định dịch vụ
$('svcSearchInput').addEventListener('input', renderSvcList);
$('btnCaptureSvc').addEventListener('click', runCaptureSvc);
$('btnNewSvc').addEventListener('click', () => openSvcEditor());
$('btnAddSvcItem').addEventListener('click', () => addSvcRow());
$('btnSvcCancel').addEventListener('click', closeSvcEditor);
$('btnSvcCancel2').addEventListener('click', closeSvcEditor);
$('btnSvcSave').addEventListener('click', handleSvcSave);
// Tab 2: Đơn thuốc
$('rxSearchInput').addEventListener('input', renderRxList);
$('btnCaptureRx').addEventListener('click', runCaptureRx);
$('btnNewRx').addEventListener('click', () => openRxEditor());
$('rxIcdPhu').addEventListener('input', (e) => updateMultiIcdDatalist(e.target.value));
$('btnAddDrug').addEventListener('click', () => addDrugRow());
$('btnRxCancel').addEventListener('click', closeRxEditor);
$('btnRxCancel2').addEventListener('click', closeRxEditor);
$('btnRxSave').addEventListener('click', handleRxSave);
// Bản nối HIS dùng chung toàn viện
$('btnPullGlobalMap').addEventListener('click', () => pullGlobalMap({ force: true, showFeedback: true }));
$('btnPushGlobalMap').addEventListener('click', pushGlobalMap);
$('btnAutoDetectHis').addEventListener('click', runAutoDetectHis);
// Cài đặt
$('btnGuidedIcd').addEventListener('click', () => startGuidedSetup('icd'));
$('btnGuidedSvc').addEventListener('click', () => startGuidedSetup('svc'));
$('btnGuidedRx').addEventListener('click', () => startGuidedSetup('rx'));

$('chkFloatBar').addEventListener('change', async () => {
  uiPrefs.floatingBar = $('chkFloatBar').checked;
  await saveUiPrefs();
  try {
    await executeInAllFrames('setFloatingRunning', false);
  } catch {}
  setStatus(uiPrefs.floatingBar ? 'Đã bật Thanh nổi trên HIS.' : 'Đã tắt Thanh nổi.', 'ok');
});

$('chkReadOnly').addEventListener('change', () => {
  const locked = $('chkReadOnly').checked;
  localStorage.setItem('his_af_locked', locked ? '1' : '0');
  applyLockMode();
  renderComboList();
  setStatus(locked ? 'Đã bật chế độ Khóa chỉnh sửa (chỉ bấm chạy).' : 'Đã mở khóa chỉnh sửa.', 'ok');
});

$('modeSwitch').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-mode]');
  if (!btn) return;
  uiPrefs.fillMode = btn.dataset.mode;
  await saveUiPrefs();
});

$('chkOverwriteIcdPhu').addEventListener('change', async () => {
  uiPrefs.overwriteIcdPhu = $('chkOverwriteIcdPhu').checked;
  await saveUiPrefs();
});
$('chkShowTech').addEventListener('change', renderHisMappings);

$('btnPickRxTab').addEventListener('click', () => {
  startPickTarget({ id: 'combo_rx_tab', kind: 'comboTabBtn' }, 'nút chuyển tab Kê đơn');
});
$('btnTestRxTab').addEventListener('click', () => {
  testFieldGeneric({ selector: comboConfig.rxTabBtn, label: 'Kê đơn', type: 'click' }, true);
});
$('btnClearRxTab').addEventListener('click', async () => {
  comboConfig.rxTabBtn = '';
  localStorage.setItem(RXTAB_CLEARED_KEY, '1');
  await saveComboConfig();
  setStatus('Đã xóa kết nối nút chuyển tab.', 'idle');
});
$('comboTabSelector').addEventListener('change', async () => {
  comboConfig.rxTabBtn = $('comboTabSelector').value.trim();
  if (comboConfig.rxTabBtn) localStorage.removeItem(RXTAB_CLEARED_KEY);
  else localStorage.setItem(RXTAB_CLEARED_KEY, '1');
  await saveComboConfig();
});
$('comboTabDelay').addEventListener('change', () => {
  comboConfig.tabDelayMs = Math.max(100, Number($('comboTabDelay').value) || 600);
  saveComboConfig();
});

// Đồng bộ Firebase (kho riêng theo tài khoản đang đăng nhập)
$('chkSyncEnabled').addEventListener('change', async () => {
  syncCfg = await window.HisFirebaseSync.saveSyncConfig({
    enabled: $('chkSyncEnabled').checked,
    workspace: currentUser?.workspace || syncCfg.workspace,
    dbUrl: $('syncDbUrl').value,
    apiKey: $('syncApiKey')?.value.trim() || syncCfg.apiKey
  });
  await initRealtimeSync();
  setStatus(syncCfg.enabled ? 'Đã bật đồng bộ kho riêng.' : 'Đã tắt đồng bộ đám mây.', 'ok');
});

$('btnSyncPull').addEventListener('click', async () => {
  syncCfg = await window.HisFirebaseSync.saveSyncConfig({
    enabled: $('chkSyncEnabled').checked,
    workspace: currentUser?.workspace || syncCfg.workspace,
    dbUrl: $('syncDbUrl').value,
    apiKey: $('syncApiKey')?.value.trim() || syncCfg.apiKey
  });
  try {
    const remote = await window.HisFirebaseSync.pull(getActiveSyncCfg());
    if (!remote) return setStatus('Kho dữ liệu trên Firebase đang trống.', 'warn');
    await applyRemoteState(remote, true);
  } catch (err) {
    setStatus(err.message || 'Lỗi tải từ Firebase.', 'err');
  }
});

$('btnSyncPush').addEventListener('click', async () => {
  syncCfg = await window.HisFirebaseSync.saveSyncConfig({
    enabled: $('chkSyncEnabled').checked,
    workspace: currentUser?.workspace || syncCfg.workspace,
    dbUrl: $('syncDbUrl').value,
    apiKey: $('syncApiKey')?.value.trim() || syncCfg.apiKey
  });
  await pushToCloudNow(true);
});
$('syncApiKey')?.addEventListener('change', async () => {
  syncCfg = await window.HisFirebaseSync.saveSyncConfig({ apiKey: $('syncApiKey').value.trim() });
  setStatus('Đã lưu Firebase Web API Key.', 'ok');
});

window.addEventListener('beforeunload', () => {
  window.HisFirebaseSync.unsubscribe();
});
// Theme, Mật độ & Modal xác nhận
$('themeSwitch').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-theme]');
  if (!btn) return;
  localStorage.setItem('his_af_theme', btn.dataset.theme);
  applyDisplayPrefs();
});

$('densitySwitch').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-density]');
  if (!btn) return;
  localStorage.setItem('his_af_density', btn.dataset.density);
  applyDisplayPrefs();
});

$('btnConfirmCancel').addEventListener('click', () => closeConfirmModal(false));
$('btnConfirmOk').addEventListener('click', () => closeConfirmModal(true));
$('confirmModal').addEventListener('click', (e) => {
  if (e.target === $('confirmModal')) closeConfirmModal(false);
});

// Đăng nhập, Đổi mật khẩu, Tài khoản (Admin) & Phân chia kịch bản
$('authForm').addEventListener('submit', handleAuthSubmit);
$('btnLogout').addEventListener('click', handleLogout);

$('btnOpenChangePwd').addEventListener('click', () => {
  $('cpOld').value = '';
  $('cpNew').value = '';
  $('cpConfirm').value = '';
  $('cpMatchErr')?.classList.add('hidden');
  resetPasswordInputs();
  $('changePwdModal').classList.remove('hidden');
  $('cpOld').focus();
});
$('cpNew')?.addEventListener('input', syncChangePwdMatchUI);
$('cpConfirm')?.addEventListener('input', syncChangePwdMatchUI);
$('btnCpCancel').addEventListener('click', () => $('changePwdModal').classList.add('hidden'));
$('btnCpSave').addEventListener('click', handleChangePassword);
$('changePwdModal').addEventListener('click', (e) => {
  if (e.target === $('changePwdModal')) $('changePwdModal').classList.add('hidden');
});

$('btnNewUser').addEventListener('click', () => openUserModal(null));
$('btnRefreshUsers').addEventListener('click', refreshUsersList);
$('btnAssignGroup')?.addEventListener('click', () => {
  if (activeUserGroupFilter && activeUserGroupFilter !== 'all' && activeUserGroupFilter !== '__ungrouped__') {
    openAssignForGroup(activeUserGroupFilter);
  }
});
$('umRole').addEventListener('change', () => {
  const isAdminRole = $('umRole').value === 'admin';
  if (isAdminRole) $('umCanEdit').checked = true;
  $('umCanEdit').disabled = isAdminRole;
  if ($('umAllowOrderPicker')) {
    if (isAdminRole) $('umAllowOrderPicker').checked = true;
    $('umAllowOrderPicker').disabled = isAdminRole;
  }
});
$('umOrderBlocksSwitch')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-oblock]');
  if (!btn) return;
  btn.classList.toggle('active');
  syncUmOrderBlocksHint();
});
$('btnUserModalCancel').addEventListener('click', () => $('userModal').classList.add('hidden'));
$('btnUserModalSave').addEventListener('click', handleUserModalSave);
$('userModal').addEventListener('click', (e) => {
  if (e.target === $('userModal')) $('userModal').classList.add('hidden');
});

$('assignSelectAll').addEventListener('change', (e) => {
  const checked = e.target.checked;
  $('assignChecklist')
    .querySelectorAll('input[type="checkbox"]')
    .forEach((cb) => {
      cb.checked = checked;
    });
  updateAssignCount();
});
$('btnAssignCancel').addEventListener('click', () => $('assignModal').classList.add('hidden'));
$('btnAssignSend').addEventListener('click', handleAssignSubmit);
$('assignModal').addEventListener('click', (e) => {
  if (e.target === $('assignModal')) $('assignModal').classList.add('hidden');
});

// Xem nhanh kịch bản
$('btnPvClose').addEventListener('click', () => $('comboPreviewModal').classList.add('hidden'));
$('comboPreviewModal').addEventListener('click', (e) => {
  if (e.target === $('comboPreviewModal')) $('comboPreviewModal').classList.add('hidden');
});
// Sắp xếp danh sách Chạy nhanh & Quản lý
const COMBO_SORT_OPTIONS = [
  { value: 'smart', label: 'Hay dùng' },
  { value: 'az', label: 'Tên A → Z' },
  { value: 'za', label: 'Tên Z → A' },
  { value: 'newest', label: 'Mới nhất' },
  { value: 'oldest', label: 'Cũ nhất' }
];

function syncComboSortBtn() {
  const btn = $('btnComboSort');
  if (!btn) return;
  const cur = COMBO_SORT_OPTIONS.find((o) => o.value === comboSortMode) || COMBO_SORT_OPTIONS[0];
  btn.classList.toggle('active', comboSortMode !== 'smart');
  btn.title = `Sắp xếp: ${cur.label}`;
}

syncComboSortBtn();
$('btnComboSort')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const menu = $('rowMenu');
  if (!menu.classList.contains('hidden') && menu.dataset.owner === 'comboSort') {
    return closeAllPopovers();
  }
  openRowMenu(
    e.currentTarget,
    COMBO_SORT_OPTIONS.map((opt) => ({
      label: opt.label,
      icon: comboSortMode === opt.value ? ICONS.check : '<span style="width:12px;display:inline-block;"></span>',
      onClick: () => {
        comboSortMode = opt.value;
        localStorage.setItem('his_af_combo_sort', comboSortMode);
        syncComboSortBtn();
        renderComboList();
      }
    }))
  );
  menu.dataset.owner = 'comboSort';
});

$('btnToggleFormTech')?.addEventListener('click', () => {
  const next = !$('fieldsContainer')?.classList.contains('show-tech');
  setFormTechVisible(next);
});

const MANAGE_SORT_OPTIONS = [
  { value: 'default', label: 'Mặc định' },
  { value: 'az', label: 'Tên A → Z' },
  { value: 'za', label: 'Tên Z → A' },
  { value: 'newest', label: 'Mới nhất' },
  { value: 'oldest', label: 'Cũ nhất' }
];

function syncManageSortBtn() {
  const btn = $('btnManageSort');
  if (!btn) return;
  const cur = MANAGE_SORT_OPTIONS.find((o) => o.value === manageSortMode) || MANAGE_SORT_OPTIONS[0];
  btn.classList.toggle('active', manageSortMode !== 'default');
  btn.title = `Sắp xếp: ${cur.label}`;
}

syncManageSortBtn();
$('btnManageSort')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const menu = $('rowMenu');
  if (!menu.classList.contains('hidden') && menu.dataset.owner === 'manageSort') {
    return closeAllPopovers();
  }
  openRowMenu(
    e.currentTarget,
    MANAGE_SORT_OPTIONS.map((opt) => ({
      label: opt.label,
      icon: manageSortMode === opt.value ? ICONS.check : '<span style="width:12px;display:inline-block;"></span>',
      onClick: () => {
        manageSortMode = opt.value;
        localStorage.setItem('his_af_manage_sort', manageSortMode);
        syncManageSortBtn();
        renderList();
        renderIcdList();
        renderSvcList();
        renderRxList();
      }
    }))
  );
  menu.dataset.owner = 'manageSort';
});
$('comboClickSwitch')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-click]');
  if (!btn) return;
  localStorage.setItem('his_af_combo_click', btn.dataset.click);
  applyDisplayPrefs();
  renderComboList();
  setStatus(
    btn.dataset.click === 'preview'
      ? 'Bấm vào kịch bản sẽ mở Xem trước (phím Alt+1..5 vẫn chạy ngay).'
      : 'Bấm vào kịch bản sẽ chạy ngay lên HIS.',
    'ok'
  );
});

$('statusBar')?.addEventListener('mouseenter', () => {
  statusHovered = true;
  if (statusTintTimer) {
    clearTimeout(statusTintTimer);
    statusTintTimer = null;
  }
});
$('statusBar')?.addEventListener('mouseleave', () => {
  statusHovered = false;
  if ($('statusBar')?.classList.contains('show')) {
    scheduleStatusHide(2200);
  }
});
$('btnStatusUndo')?.addEventListener('click', () => {
  hideStatusBar();
  runUndo();
});
$('btnStatusClose')?.addEventListener('click', hideStatusBar);
// =========================================================================
// TỐC ĐỘ THÍCH ỨNG, THƯ VIỆN MẪU CHUNG & TÌM/THAY THẾ HÀNG LOẠT
// =========================================================================

function normalizeOrderBlocksLocal(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  return {
    intro: b.intro !== false,
    current: b.current !== false,
    vitals: b.vitals !== false,
    exam: b.exam !== false,
    cls: b.cls !== false
  };
}

function getOrderBlocksPref() {
  const src = currentUser?.role === 'admin' ? uiPrefs.orderBlocks : currentUser?.orderBlocks;
  return normalizeOrderBlocksLocal(src);
}

function formatOrderBlocksLabel(customBlocks = null) {
  const b = customBlocks ? normalizeOrderBlocksLocal(customBlocks) : getOrderBlocksPref();
  const clin = [];
  if (b.intro) clin.push('Đoạn đầu');
  if (b.current) clin.push('Hiện tại');
  if (b.vitals) clin.push('HA, mạch');
  if (b.exam) clin.push('Khám cơ quan');
  const parts = [];
  if (clin.length === 4) parts.push('Đủ Lâm sàng');
  else if (clin.length) parts.push(clin.join(' + '));
  if (b.cls) parts.push('KQ CLS');
  return parts.join(' · ') || 'Đã tắt';
}

function readUmOrderBlocksUI() {
  const out = { intro: false, current: false, vitals: false, exam: false, cls: false };
  $('umOrderBlocksSwitch')?.querySelectorAll('button[data-oblock]').forEach((b) => {
    out[b.dataset.oblock] = b.classList.contains('active');
  });
  return out;
}

function syncUmOrderBlocksHint() {
  const hint = $('umOrderBlocksHint');
  if (!hint) return;
  const cur = readUmOrderBlocksUI();
  const any = Object.values(cur).some(Boolean);
  hint.textContent = any
    ? `Tự đổ: ${formatOrderBlocksLabel(cur)} (bỏ hết để tắt nút)`
    : 'Đang tắt nút Lấy từ Y lệnh với tài khoản này';
}

function setUmOrderBlocksUI(blocks) {
  const b = normalizeOrderBlocksLocal(blocks);
  $('umOrderBlocksSwitch')?.querySelectorAll('button[data-oblock]').forEach((btn) => {
    btn.classList.toggle('active', Boolean(b[btn.dataset.oblock]));
  });
  syncUmOrderBlocksHint();
}

$('orderBlocksSwitch')?.addEventListener('click', async (e) => {
  if (currentUser?.role !== 'admin') return;
  const btn = e.target.closest('button[data-oblock]');
  if (!btn) return;
  const key = btn.dataset.oblock;
  const next = getOrderBlocksPref();
  next[key] = !next[key];
  if (!Object.values(next).some(Boolean)) {
    return setStatus('Cần giữ lại ít nhất 1 khối khi lấy từ Y lệnh.', 'warn');
  }
  uiPrefs.orderBlocks = next;
  await saveUiPrefs();
  if (currentUser?.uid) {
    currentUser = await window.HisFirebaseSync.saveAuthSession({ ...currentUser, orderBlocks: next });
  }
  setStatus(`Lấy Y lệnh: ${formatOrderBlocksLabel()}.`, 'ok');
});


$('speedSwitch')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-speed]');
  if (!btn) return;
  uiPrefs.speedMode = btn.dataset.speed;
  await saveUiPrefs();
  const labels = { fast: 'Nhanh', normal: 'Chuẩn', slow: 'Chậm (mạng lag)' };
  setStatus(`Đã đổi tốc độ điền HIS sang: ${labels[uiPrefs.speedMode] || 'Chuẩn'}.`, 'ok');
});

// --- 1. THƯ VIỆN MẪU CHUNG THEO CHUYÊN KHOA ---
let cachedLibrary = [];
let activeLibSpecialty = 'all';

function renderLibSpecialtyChips() {
  const bar = $('libSpecialtyChips');
  if (!bar) return;
  const counts = new Map();
  cachedLibrary.forEach((it) => {
    const sp = String(it.specialty || 'Chung').trim() || 'Chung';
    counts.set(sp, (counts.get(sp) || 0) + 1);
  });

  if (counts.size <= 1) {
    activeLibSpecialty = 'all';
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }

  const chips = [{ id: 'all', label: 'Tất cả', count: cachedLibrary.length }];
  Array.from(counts.entries())
    .sort((a, b) => compareViName(a[0], b[0]))
    .forEach(([sp, cnt]) => chips.push({ id: sp, label: sp, count: cnt }));

  if (!chips.some((c) => c.id === activeLibSpecialty)) activeLibSpecialty = 'all';
  bar.classList.remove('hidden');
  bar.innerHTML = '';
  chips.forEach((ch) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `icd-chip${activeLibSpecialty === ch.id ? ' active' : ''}`;
    btn.innerHTML = `${escapeHtml(ch.label)}<span class="c-num">${ch.count}</span>`;
    btn.addEventListener('click', () => {
      activeLibSpecialty = ch.id;
      renderLibraryList();
    });
    bar.appendChild(btn);
  });
}

function renderLibraryList() {
  const box = $('libList');
  if (!box) return;
  renderLibSpecialtyChips();

  const q = $('libSearchInput')?.value.trim() || '';
  const isAdmin = currentUser?.role === 'admin';
  const canInstall = isAdmin || Boolean(currentUser?.canEdit);
  const existingMap = new Map(combos.map((c) => [c.id, c]));

  const filtered = cachedLibrary.filter((it) => {
    const sp = String(it.specialty || 'Chung').trim() || 'Chung';
    if (activeLibSpecialty !== 'all' && sp !== activeLibSpecialty) return false;
    if (!q) return true;
    const icdCode = it.icdObj?.benhChinh || '';
    return matchesViQuery(`${it.name} ${sp} ${it.note || ''} ${icdCode} ${it.publishedBy || ''}`, q);
  });

  box.innerHTML = '';
  if (!filtered.length) {
    box.innerHTML = `<div class="empty-state" style="padding:18px;">${
      cachedLibrary.length ? 'Không tìm thấy mẫu phù hợp.' : 'Thư viện đang trống.'
    }</div>`;
    return;
  }

  filtered.forEach((item) => {
    const installed = existingMap.get(item.id);
    const hasUpdate = Boolean(installed && Number(item.publishedAt || 0) > Number(installed.sharedAt || 0));
    const pills = [];
    if (item.formObj?.fields?.length) pills.push(`<span class="m-pill m-form">${ICONS.typeForm}<span>${item.formObj.fields.length}</span></span>`);
    if (item.icdObj?.benhChinh) pills.push(`<span class="icd-code">${escapeHtml(item.icdObj.benhChinh)}</span>`);
    if (item.svcObj?.services?.length) pills.push(`<span class="m-pill m-svc">${ICONS.typeSvc}<span>${item.svcObj.services.length}</span></span>`);
    if (item.rxObj?.drugs?.length) pills.push(`<span class="m-pill m-rx">${ICONS.typeRx}<span>${item.rxObj.drugs.length}</span></span>`);

    const card = document.createElement('div');
    card.className = 'lib-card';
    card.innerHTML = `
      <div class="lib-card-main">
        <div class="lib-card-title">
          <span title="${escapeAttr(item.name)}">${escapeHtml(item.name)}</span>
          <span class="role-badge group">${escapeHtml(item.specialty || 'Chung')}</span>
        </div>
        <div class="lib-card-meta">${pills.join('')}${item.note ? `<span>· ${escapeHtml(item.note)}</span>` : ''}</div>
      </div>
      <div class="row-gap" style="gap:3px; flex-shrink:0;">
        <button type="button" class="${installed && !hasUpdate ? 'btn-ghost' : 'btn-soft'} btn-sm l-pull" style="padding:4px 8px; font-size:11px;" ${
          canInstall ? '' : 'disabled title="Tài khoản ở chế độ Chỉ bấm chạy"'
        }>${installed ? (hasUpdate ? 'Cập nhật' : 'Đã lấy') : 'Lấy về'}</button>
        ${isAdmin ? `<button type="button" class="icon-btn sm danger l-del" title="Xóa khỏi thư viện">${ICONS.trash}</button>` : ''}
      </div>
    `;

    card.querySelector('.l-pull').addEventListener('click', () => installLibraryItem(item));
    card.querySelector('.l-del')?.addEventListener('click', async () => {
      if (!(await askConfirm('Xóa mẫu Thư viện', `Gỡ "${item.name}" khỏi Thư viện chung? (Không ảnh hưởng các bác sĩ đã lấy về).`))) return;
      try {
        await window.HisFirebaseSync.deleteLibraryItem(item.id, syncCfg);
        setStatus(`Đã gỡ "${item.name}" khỏi Thư viện.`, 'idle');
        await refreshLibraryList();
      } catch (err) {
        setStatus(err.message || 'Lỗi khi xóa mẫu Thư viện.', 'err');
      }
    });
    box.appendChild(card);
  });
}

async function refreshLibraryList() {
  const box = $('libList');
  if (box) box.innerHTML = '<div class="empty-state" style="padding:18px;">Đang tải Thư viện mẫu...</div>';
  try {
    cachedLibrary = await window.HisFirebaseSync.fetchLibrary(syncCfg);
    renderLibraryList();
  } catch (err) {
    if (box) box.innerHTML = `<div class="empty-state" style="padding:18px;">${escapeHtml(err.message || 'Không tải được Thư viện.')}</div>`;
  }
}

async function openLibraryModal() {
  closeAllPopovers();
  if ($('libSearchInput')) $('libSearchInput').value = '';
  activeLibSpecialty = currentUser?.group?.trim() || 'all';
  $('libraryModal').classList.remove('hidden');
  await refreshLibraryList();
}

function upsertLocalById(arr, item) {
  const idx = arr.findIndex((x) => x.id === item.id);
  if (idx >= 0) arr[idx] = item;
  else arr.unshift(item);
}

async function installLibraryItem(item) {
  if (!item?.id) return;
  if (currentUser && currentUser.role !== 'admin' && !currentUser.canEdit) {
    return setStatus('Tài khoản của bạn chưa được cấp quyền tự thêm mẫu.', 'warn');
  }
  const libId = item.id;
  let formId = '';
  let icdId = '';
  let svcId = '';
  let rxId = '';

  if (item.formObj) {
    formId = `${libId}_form`;
    upsertLocalById(templates, { ...JSON.parse(JSON.stringify(item.formObj)), id: formId });
  }
  if (item.icdObj) {
    icdId = `${libId}_icd`;
    upsertLocalById(icdTemplates, { ...JSON.parse(JSON.stringify(item.icdObj)), id: icdId });
    learnIcds(item.icdObj.benhChinh, item.icdObj.benhPhu);
  }
  if (item.svcObj) {
    svcId = `${libId}_svc`;
    upsertLocalById(svcTemplates, { ...JSON.parse(JSON.stringify(item.svcObj)), id: svcId });
    learnServices(item.svcObj.services || []);
  }
  if (item.rxObj) {
    rxId = `${libId}_rx`;
    upsertLocalById(rxTemplates, { ...JSON.parse(JSON.stringify(item.rxObj)), id: rxId });
    learnDrugs(item.rxObj.drugs || []);
  }

  const prev = combos.find((c) => c.id === libId);
  upsertLocalById(combos, {
    id: libId,
    name: item.name,
    formId,
    icdId,
    svcId,
    rxId,
    pullOrderProgress: Boolean(item.combo?.pullOrderProgress),
    pinned: prev ? Boolean(prev.pinned) : false,
    sharedBy: `Thư viện · ${item.specialty || 'Chung'}`,
    sharedAt: Number(item.publishedAt || Date.now())
  });

  await saveLocalStorageSafe({
    [STORAGE_KEYS.templates]: templates,
    [STORAGE_KEYS.icdTemplates]: icdTemplates,
    [STORAGE_KEYS.svcTemplates]: svcTemplates,
    [STORAGE_KEYS.rxTemplates]: rxTemplates,
    [STORAGE_KEYS.combos]: combos
  });
  renderAllViews();
  renderLibraryList();
  scheduleCloudPush();
  setStatus(`Đã lấy "${item.name}" từ Thư viện về kho của bạn.`, 'ok');
}

function openPublishLibModal(preselectedCombo = null) {
  if (currentUser?.role !== 'admin') return;
  if (inspectingUser) return setStatus('Hãy bấm "Về Admin" trước khi đăng mẫu lên Thư viện.', 'warn');
  if (!combos.length) return setStatus('Kho Admin chưa có kịch bản nào để đăng.', 'warn');
  renderUserGroupDatalist();

  const sel = $('pubLibComboSelect');
  sel.innerHTML = combos
    .map((c) => `<option value="${escapeAttr(c.id)}" ${preselectedCombo?.id === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
    .join('');

  $('pubLibSpecialty').value = currentUser?.group || '';
  $('pubLibNote').value = '';
  $('publishLibModal').classList.remove('hidden');
  $('pubLibSpecialty').focus();
}

async function handlePublishLibSubmit() {
  const comboId = $('pubLibComboSelect').value;
  const combo = combos.find((c) => c.id === comboId);
  const specialty = $('pubLibSpecialty').value.trim() || 'Chung';
  const note = $('pubLibNote').value.trim();
  if (!combo) return setStatus('Hãy chọn 1 kịch bản.', 'warn');

  const btn = $('btnPubLibSave');
  btn.disabled = true;
  try {
    await window.HisFirebaseSync.publishToLibrary(
      combo,
      { templates, icdTemplates, svcTemplates, rxTemplates },
      specialty,
      currentUser,
      syncCfg,
      note
    );
    $('publishLibModal').classList.add('hidden');
    setStatus(`Đã đăng "${combo.name}" vào Thư viện nhóm "${specialty}".`, 'ok');
    if (!$('libraryModal').classList.contains('hidden')) await refreshLibraryList();
  } catch (err) {
    setStatus(err.message || 'Lỗi khi đăng lên Thư viện.', 'err');
  } finally {
    btn.disabled = false;
  }
}

$('btnOpenLibrary')?.addEventListener('click', openLibraryModal);
$('btnLibClose')?.addEventListener('click', () => $('libraryModal').classList.add('hidden'));
$('btnLibRefresh')?.addEventListener('click', refreshLibraryList);
$('libSearchInput')?.addEventListener('input', renderLibraryList);
$('libraryModal')?.addEventListener('click', (e) => {
  if (e.target === $('libraryModal')) $('libraryModal').classList.add('hidden');
});
$('btnLibPublishOpen')?.addEventListener('click', () => openPublishLibModal(null));
$('btnPubLibCancel')?.addEventListener('click', () => $('publishLibModal').classList.add('hidden'));
$('btnPubLibSave')?.addEventListener('click', handlePublishLibSubmit);
$('publishLibModal')?.addEventListener('click', (e) => {
  if (e.target === $('publishLibModal')) $('publishLibModal').classList.add('hidden');
});

// --- 2. TÌM & THAY THẾ HÀNG LOẠT THUỐC / KHO / DỊCH VỤ ---
let frScope = 'drug';

function syncFindReplaceScopeUI() {
  $('frScopeSwitch')?.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.scope === frScope);
  });
  const findInp = $('frFind');
  const repInp = $('frReplace');
  const listId = frScope === 'svc' ? 'dlSvcCatalog' : frScope === 'drug' ? 'dlDrugCatalog' : '';
  if (findInp) {
    if (listId) findInp.setAttribute('list', listId);
    else findInp.removeAttribute('list');
    findInp.placeholder =
      frScope === 'kho' ? 'VD: KBH' : frScope === 'svc' ? 'VD: 23.0028.1370' : 'VD: 2024.567.246 hoặc tên thuốc';
  }
  if (repInp) {
    if (listId) repInp.setAttribute('list', listId);
    else repInp.removeAttribute('list');
    repInp.placeholder =
      frScope === 'kho' ? 'VD: KBH2' : frScope === 'svc' ? 'Mã / tên dịch vụ mới' : 'Mã / tên thuốc mới';
  }
  $('frNewNameWrap')?.classList.toggle('hidden', frScope === 'kho');
  renderFindReplacePreview();
}

function replaceTextToken(orig, findRaw, repRaw, exact) {
  const s = String(orig || '');
  const f = String(findRaw || '').trim();
  if (!s.trim() || !f) return { matched: false, value: s };
  if (exact) {
    if (normViSearch(s) === normViSearch(f)) return { matched: true, value: repRaw };
    return { matched: false, value: s };
  }
  const idx = s.toLowerCase().indexOf(f.toLowerCase());
  if (idx < 0) return { matched: false, value: s };
  const esc = f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return { matched: true, value: s.replace(new RegExp(esc, 'gi'), repRaw) };
}

function scanFindReplaceMatches() {
  const findVal = $('frFind')?.value.trim() || '';
  const repVal = $('frReplace')?.value.trim() || '';
  const newName = $('frNewName')?.value.trim() || '';
  const exact = Boolean($('frExact')?.checked);
  const hits = [];
  if (!findVal) return hits;

  if (frScope === 'drug') {
    rxTemplates.forEach((rx) => {
      const items = [];
      (rx.drugs || []).forEach((d, idx) => {
        const r = replaceTextToken(d.thuoc, findVal, repVal || '…', exact);
        if (r.matched) items.push({ idx, from: d.thuoc, to: r.value, newName });
      });
      if (items.length) hits.push({ tplId: rx.id, tplName: rx.name, kind: 'rx', items });
    });
  } else if (frScope === 'kho') {
    rxTemplates.forEach((rx) => {
      const items = [];
      const defHit = replaceTextToken(rx.defaultKho, findVal, repVal || '…', exact);
      if (defHit.matched) items.push({ idx: -1, from: `Kho mặc định: ${rx.defaultKho}`, to: defHit.value });
      (rx.drugs || []).forEach((d, idx) => {
        const r = replaceTextToken(d.kho, findVal, repVal || '…', exact);
        if (r.matched) items.push({ idx, from: `${d.thuoc} (${d.kho})`, to: r.value });
      });
      if (items.length) hits.push({ tplId: rx.id, tplName: rx.name, kind: 'rx', items });
    });
  } else if (frScope === 'svc') {
    svcTemplates.forEach((svc) => {
      const items = [];
      (svc.services || []).forEach((s, idx) => {
        const r = replaceTextToken(s.dichVu, findVal, repVal || '…', exact);
        if (r.matched) items.push({ idx, from: s.dichVu, to: r.value, newName });
      });
      if (items.length) hits.push({ tplId: svc.id, tplName: svc.name, kind: 'svc', items });
    });
  }
  return hits;
}

function renderFindReplacePreview() {
  const box = $('frPreview');
  const cntEl = $('frMatchCount');
  const applyBtn = $('btnFrApply');
  if (!box) return;

  const findVal = $('frFind')?.value.trim() || '';
  const repVal = $('frReplace')?.value.trim() || '';
  const hits = scanFindReplaceMatches();
  const totalItems = hits.reduce((s, h) => s + h.items.length, 0);

  if (cntEl) cntEl.textContent = `${totalItems} mục / ${hits.length} mẫu`;
  if (applyBtn) {
    applyBtn.textContent = `Thay thế (${totalItems})`;
    applyBtn.disabled = totalItems === 0 || !repVal;
  }

  if (!findVal) {
    box.innerHTML = '<div class="set-row-desc" style="text-align:center; padding:8px;">Nhập mã cần tìm để xem các mẫu bị ảnh hưởng.</div>';
    return;
  }
  if (!hits.length) {
    box.innerHTML = '<div class="set-row-desc" style="text-align:center; padding:8px;">Không tìm thấy mẫu nào khớp.</div>';
    return;
  }

  box.innerHTML = hits
    .map(
      (h) => `
      <div class="fr-row">
        <strong>${escapeHtml(h.tplName)} <span style="font-weight:400; color:var(--muted);">(${h.items.length})</span></strong>
        ${h.items
          .slice(0, 3)
          .map(
            (it) =>
              `<div class="fr-diff"><span class="fr-old">${escapeHtml(it.from)}</span> → <span class="fr-new">${escapeHtml(it.to)}</span></div>`
          )
          .join('')}
      </div>`
    )
    .join('');
}

function openFindReplaceModal(defaultScope = null) {
  closeAllPopovers();
  if (settingsOpen) toggleSettings(false);
  frScope = defaultScope || (activeTab === 'manage' && activeSubTab === 'svc' ? 'svc' : 'drug');
  $('frFind').value = '';
  $('frReplace').value = '';
  $('frNewName').value = '';
  $('frExact').checked = true;
  syncFindReplaceScopeUI();
  $('findReplaceModal').classList.remove('hidden');
  $('frFind').focus();
}

async function handleFindReplaceApply() {
  const findVal = $('frFind').value.trim();
  const repVal = $('frReplace').value.trim();
  const newName = $('frNewName').value.trim();
  const exact = $('frExact').checked;
  const hits = scanFindReplaceMatches();
  const totalItems = hits.reduce((s, h) => s + h.items.length, 0);
  if (!findVal || !repVal || !totalItems) return;

  const ok = await askConfirm(
    'Xác nhận thay thế hàng loạt',
    `Thay "${findVal}" thành "${repVal}" trên ${totalItems} mục thuộc ${hits.length} mẫu?`,
    `Thay thế (${totalItems})`,
    'btn-primary'
  );
  if (!ok) return;

  const touchedTplIds = new Set(hits.map((h) => h.tplId));
  let linkedCombos = [];

  if (frScope === 'drug' || frScope === 'kho') {
    rxTemplates = rxTemplates.map((rx) => {
      if (!touchedTplIds.has(rx.id)) return rx;
      const next = { ...rx };
      if (frScope === 'kho') {
        const defR = replaceTextToken(rx.defaultKho, findVal, repVal, exact);
        if (defR.matched) next.defaultKho = defR.value;
      }
      next.drugs = (rx.drugs || []).map((d) => {
        if (frScope === 'kho') {
          const r = replaceTextToken(d.kho, findVal, repVal, exact);
          return r.matched ? { ...d, kho: r.value } : d;
        }
        const r = replaceTextToken(d.thuoc, findVal, repVal, exact);
        if (!r.matched) return d;
        return { ...d, thuoc: r.value, ...(newName ? { tenThuoc: newName } : {}) };
      });
      return next;
    });
    catalog.drugs = (catalog.drugs || []).map((d) => {
      if (frScope === 'kho') {
        const r = replaceTextToken(d.kho, findVal, repVal, exact);
        return r.matched ? { ...d, kho: r.value } : d;
      }
      const r = replaceTextToken(d.thuoc, findVal, repVal, exact);
      return r.matched ? { ...d, thuoc: r.value, ...(newName ? { tenThuoc: newName } : {}) } : d;
    });
    await saveRxTemplates();
    await saveCatalog();
    linkedCombos = combos.filter((c) => touchedTplIds.has(c.rxId));
  } else if (frScope === 'svc') {
    svcTemplates = svcTemplates.map((svc) => {
      if (!touchedTplIds.has(svc.id)) return svc;
      return {
        ...svc,
        services: (svc.services || []).map((s) => {
          const r = replaceTextToken(s.dichVu, findVal, repVal, exact);
          if (!r.matched) return s;
          return { ...s, dichVu: r.value, ...(newName ? { tenDichVu: newName } : {}) };
        })
      };
    });
    catalog.services = (catalog.services || []).map((s) => {
      const r = replaceTextToken(s.dichVu, findVal, repVal, exact);
      return r.matched ? { ...s, dichVu: r.value, ...(newName ? { tenDichVu: newName } : {}) } : s;
    });
    await saveSvcTemplates();
    await saveCatalog();
    linkedCombos = combos.filter((c) => touchedTplIds.has(c.svcId));
  }

  $('findReplaceModal').classList.add('hidden');
  setStatus(`Đã thay thế xong ${totalItems} mục trên ${hits.length} mẫu.`, 'ok');

  if (linkedCombos.length > 0) {
    await promptSyncAssignedCombos(linkedCombos, `thay thế hàng loạt "${findVal}" → "${repVal}"`);
  }
}

$('btnOpenFindReplace')?.addEventListener('click', () => openFindReplaceModal());
$('btnDataOpenFR')?.addEventListener('click', () => openFindReplaceModal('drug'));
$('btnFrClose')?.addEventListener('click', () => $('findReplaceModal').classList.add('hidden'));
$('btnFrCancel')?.addEventListener('click', () => $('findReplaceModal').classList.add('hidden'));
$('findReplaceModal')?.addEventListener('click', (e) => {
  if (e.target === $('findReplaceModal')) $('findReplaceModal').classList.add('hidden');
});
$('frScopeSwitch')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-scope]');
  if (!btn) return;
  frScope = btn.dataset.scope;
  syncFindReplaceScopeUI();
});
['frFind', 'frReplace', 'frNewName'].forEach((id) => $(id)?.addEventListener('input', renderFindReplacePreview));
$('frExact')?.addEventListener('change', renderFindReplacePreview);
$('btnFrApply')?.addEventListener('click', handleFindReplaceApply);

// --- 3. THANH NỔI LINH HOẠT (CHỌN KHÔNG GIỚI HẠN & NÉP MÉP) ---
function updateFloatPickCount() {
  const rows = Array.from($('fcList')?.querySelectorAll('.fc-row') || []);
  const checked = rows.filter((r) => r.querySelector('input[type="checkbox"]')?.checked).length;
  if ($('fcCountText')) $('fcCountText').textContent = `${checked} đã chọn`;
  if ($('fcSelectAll')) $('fcSelectAll').checked = rows.length > 0 && checked === rows.length;
}

function openFloatCombosModal() {
  closeAllPopovers();
  const box = $('fcList');
  if (!box) return;
  if ($('fcSearchInput')) $('fcSearchInput').value = '';

  const savedIds = Array.isArray(uiPrefs.floatComboIds) ? uiPrefs.floatComboIds : [];
  const seedSet = new Set(
    savedIds.length ? savedIds : combos.filter((c) => c.pinned).map((c) => c.id)
  );
  const byId = new Map(combos.map((c) => [c.id, c]));
  const orderedSelected = savedIds.map((id) => byId.get(id)).filter(Boolean);
  const selectedIdSet = new Set(orderedSelected.map((c) => c.id));
  const rest = getSortedCombos().filter((c) => !selectedIdSet.has(c.id));
  const allOrdered = [...orderedSelected, ...rest];

  box.innerHTML = '';
  if (!allOrdered.length) {
    box.innerHTML = '<div class="empty-state" style="padding:14px;">Chưa có kịch bản nào.</div>';
    updateFloatPickCount();
    $('floatCombosModal').classList.remove('hidden');
    return;
  }

  allOrdered.forEach((c) => {
    const icd = icdTemplates.find((x) => x.id === c.icdId)?.benhChinh || '';
    const row = document.createElement('label');
    row.className = 'fc-row';
    row.dataset.id = c.id;
    row.dataset.search = `${c.name} ${icd}`;
    row.innerHTML = `
      ${ICONS.drag}
      <input type="checkbox" value="${escapeAttr(c.id)}" ${seedSet.has(c.id) ? 'checked' : ''} />
      <span class="check-item-text" title="${escapeAttr(c.name)}">${escapeHtml(c.name)}</span>
      ${icd ? `<span class="icd-code">${escapeHtml(icd)}</span>` : ''}
    `;
    row.querySelector('input').addEventListener('change', updateFloatPickCount);
    box.appendChild(row);
  });

  updateFloatPickCount();
  $('floatCombosModal').classList.remove('hidden');
  $('fcSearchInput')?.focus();
}

async function handleFloatCombosSave() {
  const selectedIds = Array.from($('fcList')?.querySelectorAll('.fc-row') || [])
    .filter((r) => r.querySelector('input[type="checkbox"]')?.checked)
    .map((r) => r.dataset.id)
    .filter(Boolean);

  uiPrefs.floatComboIds = selectedIds;
  uiPrefs.floatSource = 'selected';
  uiPrefs.floatingBar = true;
  await saveUiPrefs();
  $('floatCombosModal').classList.add('hidden');
  setStatus(`Đã lưu ${selectedIds.length} kịch bản cho Thanh nổi.`, 'ok');
}

async function toggleComboInFloatList(combo) {
  const curIds = Array.isArray(uiPrefs.floatComboIds) ? [...uiPrefs.floatComboIds] : [];
  if (uiPrefs.floatSource !== 'selected') {
    const base = curIds.length ? curIds : combos.filter((c) => c.pinned).map((c) => c.id);
    const set = new Set(base);
    set.add(combo.id);
    uiPrefs.floatComboIds = Array.from(set);
    uiPrefs.floatSource = 'selected';
    uiPrefs.floatingBar = true;
    await saveUiPrefs();
    setStatus(`Đã đưa "${combo.name}" ra Thanh nổi (${uiPrefs.floatComboIds.length} mẫu).`, 'ok');
    return;
  }

  const idx = curIds.indexOf(combo.id);
  if (idx >= 0) {
    curIds.splice(idx, 1);
    uiPrefs.floatComboIds = curIds;
    await saveUiPrefs();
    setStatus(`Đã bỏ "${combo.name}" khỏi Thanh nổi.`, 'idle');
  } else {
    curIds.push(combo.id);
    uiPrefs.floatComboIds = curIds;
    uiPrefs.floatingBar = true;
    await saveUiPrefs();
    setStatus(`Đã đưa "${combo.name}" ra Thanh nổi (${curIds.length} mẫu).`, 'ok');
  }
}

$('floatSourceSwitch')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-source]');
  if (!btn) return;
  const nextSource = btn.dataset.source;
  uiPrefs.floatSource = nextSource;
  if (nextSource === 'selected' && !(uiPrefs.floatComboIds || []).length) {
    uiPrefs.floatComboIds = combos.filter((c) => c.pinned).map((c) => c.id);
  }
  await saveUiPrefs();
  if (nextSource === 'selected') openFloatCombosModal();
});

$('btnPickFloatCombos')?.addEventListener('click', openFloatCombosModal);

$('floatOpenModeSwitch')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-open]');
  if (!btn) return;
  uiPrefs.floatOpenMode = btn.dataset.open;
  await saveUiPrefs();
  setStatus(
    uiPrefs.floatOpenMode === 'click'
      ? 'Thanh nổi: bấm vào nút tròn mới mở danh sách.'
      : 'Thanh nổi: di chuột vào nút tròn để mở nhanh.',
    'ok'
  );
});

$('floatLayoutSwitch')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-layout]');
  if (!btn) return;
  uiPrefs.floatLayout = btn.dataset.layout;
  await saveUiPrefs();
});

$('chkFloatAutoFade')?.addEventListener('change', async () => {
  uiPrefs.floatAutoFade = $('chkFloatAutoFade').checked;
  await saveUiPrefs();
});

$('fcSearchInput')?.addEventListener('input', () => {
  const q = $('fcSearchInput').value.trim();
  $('fcList')?.querySelectorAll('.fc-row').forEach((r) => {
    r.classList.toggle('hidden', Boolean(q) && !matchesViQuery(r.dataset.search || '', q));
  });
});

$('fcSelectAll')?.addEventListener('change', (e) => {
  const checked = e.target.checked;
  $('fcList')?.querySelectorAll('.fc-row:not(.hidden) input[type="checkbox"]').forEach((cb) => {
    cb.checked = checked;
  });
  updateFloatPickCount();
});

$('btnFcClose')?.addEventListener('click', () => $('floatCombosModal').classList.add('hidden'));
$('btnFcCancel')?.addEventListener('click', () => $('floatCombosModal').classList.add('hidden'));
$('btnFcSave')?.addEventListener('click', handleFloatCombosSave);
$('floatCombosModal')?.addEventListener('click', (e) => {
  if (e.target === $('floatCombosModal')) $('floatCombosModal').classList.add('hidden');
});

enableDragSort($('fcList'), '.fc-row');

applyDisplayPrefs();
initClearableSearchInputs();
initPasswordInputs();
enableDragSort($('fieldsContainer'), '.field-item');
enableDragSort($('rxDrugsContainer'), '.drug-item');
enableDragSort($('svcItemsContainer'), '.drug-item');
enablePinnedComboDragSort($('comboList'));
bootstrapAuth();
renderAppVersion();
window.HisTexts?.observeDom(document.body);