(() => {
  if (window.__HIS_AUTOFILL__?.version === 36) return;
  try { window.__HIS_AUTOFILL__?.destroy?.(); } catch {}
  try { window.__HIS_AUTOFILL__?.stopPicker?.(); } catch {}
  document.querySelectorAll('#__his_autofill_float_host__').forEach((n) => n.remove());
  const cleanupTasks = [];

  let lastSnapshot = [];
  let isPicking = false;
  let pickerMulti = false;
  let multiPickCount = 0;
  let overlayEl = null;
  let tooltipEl = null;
  let pickStyleEl = null;
  let pickerHandledDownAt = 0;
  let currentPickedInfo = null;
  let rxAborted = false;

  const STORAGE_KEYS = {
    combos: 'his_autofill_combos_v1',
    icdTemplates: 'his_autofill_icd_templates_v1',
    uiPrefs: 'his_autofill_ui_prefs_v1',
    icdMap: 'his_autofill_icd_map_v1',
	svcMap: 'his_autofill_svc_map_v1',
    rxMap: 'his_autofill_rx_map_v1',
    recSession: 'his_autofill_rec_session_v1',
    auth: 'his_autofill_auth_v1'
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const T = (s) => (window.HisTexts ? window.HisTexts.resolve(s) : s);
  const SPEED_PROFILES = {
    fast:   { scale: 0.65, settle: 45,  poll: 60,  openWait: 180, searchWait: 80,  ddTimeout: 3200, minEmpty: 220, clearTimeout: 2800 },
    normal: { scale: 1.0,  settle: 90,  poll: 80,  openWait: 260, searchWait: 120, ddTimeout: 4200, minEmpty: 320, clearTimeout: 3500 },
    slow:   { scale: 1.55, settle: 180, poll: 110, openWait: 420, searchWait: 200, ddTimeout: 6500, minEmpty: 500, clearTimeout: 5500 }
  };
  let activeSpeedMode = 'normal';

  function setActiveSpeed(mode) {
    activeSpeedMode = SPEED_PROFILES[mode] ? mode : 'normal';
  }
  function getSpeedCfg() {
    return SPEED_PROFILES[activeSpeedMode] || SPEED_PROFILES.normal;
  }

  function isHisAjaxBusy() {
    const nodes = document.querySelectorAll('.blockUI, .k-loading-mask, .loading-overlay, .spinner-border');
    for (const el of nodes) {
      if (!isVisible(el) || el.closest('#__his_autofill_float_host__')) continue;
      const r = el.getBoundingClientRect();
      if (r.width >= 24 && r.height >= 24) return true;
    }
    return false;
  }

  async function waitUntil(checkFn, { timeoutMs = 1500, intervalMs = null, settleMs = 0, abortCheck = null } = {}) {
    const cfg = getSpeedCfg();
    const step = intervalMs || cfg.poll;
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (abortCheck && abortCheck()) return false;
      try {
        if (checkFn()) {
          if (settleMs > 0) await sleep(settleMs);
          return true;
        }
      } catch {}
      await sleep(step);
    }
    return false;
  }

  async function waitForSelect2Settled(selectorOrEl, expectedKeyword = '', maxMs = 1200) {
    const cfg = getSpeedCfg();
    const el = typeof selectorOrEl === 'string' ? safeFindEl(selectorOrEl) : selectorOrEl;
    if (!el) return false;
    const container = getSelect2Container(el);
    return waitUntil(
      () => {
        if (isHisAjaxBusy()) return false;
        if (container && isSelect2Open(container)) return false;
        if (!expectedKeyword) return true;
        const txt = container
          ? getSelect2Text(container)
          : el.tagName === 'SELECT'
          ? el.options?.[el.selectedIndex]?.text || ''
          : el.value || '';
        return Boolean(txt.trim()) && isDropdownTextMatched(txt, expectedKeyword);
      },
      { timeoutMs: Math.round(maxMs * cfg.scale), settleMs: cfg.settle, abortCheck: () => rxAborted }
    );
  }
  const normalize = (str) => String(str || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const cleanLabel = (str) =>
    String(str || '')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[\s:*]+$/g, '')
      .trim();

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function showToast(msg, color = '#0f172a') {
    const old = document.getElementById('__his_autofill_toast__');
    old?.remove();
    const toast = document.createElement('div');
    toast.id = '__his_autofill_toast__';
    toast.textContent = T(msg);
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '18px',
      right: '18px',
      zIndex: '2147483647',
      background: color,
      color: '#fff',
      fontSize: '12.5px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      padding: '8px 13px',
	  border: '1px solid rgba(255,255,255,0.14)',
      borderRadius: '9px',
      boxShadow: '0 4px 14px rgba(0,0,0,0.22)',
      pointerEvents: 'none',
      maxWidth: '360px'
    });
    document.documentElement.appendChild(toast);
    setTimeout(() => toast.remove(), 2800);
  }

  function highlight(el, color = '#10b981', badgeText = '') {
    if (!el) return;
    const prevOutline = el.style.outline;
    const prevOffset = el.style.outlineOffset;
    el.style.outline = `2px solid ${color}`;
    el.style.outlineOffset = '1px';

    let badge = null;
    if (badgeText) {
      const rect = el.getBoundingClientRect();
      badge = document.createElement('div');
      badge.textContent = T(badgeText);
      Object.assign(badge.style, {
        position: 'fixed',
        top: `${Math.max(4, rect.top - 24)}px`,
        left: `${Math.max(4, Math.min(rect.left, window.innerWidth - 220))}px`,
        zIndex: '2147483647',
        background: color,
        color: '#fff',
        fontSize: '11px',
        fontFamily: 'system-ui, sans-serif',
        padding: '2px 7px',
        borderRadius: '4px',
        pointerEvents: 'none',
        boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
      });
      document.documentElement.appendChild(badge);
    }

    setTimeout(() => {
      el.style.outline = prevOutline;
      el.style.outlineOffset = prevOffset;
      badge?.remove();
    }, 1800);
  }

  function setNativeValue(el, value, { blur = true } = {}) {
    const proto =
      el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;

    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, value);
    else el.value = value;

    el.dispatchEvent(new Event('focus', { bubbles: true }));
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: String(value), inputType: 'insertText' }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    if (blur) el.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  // =========================================================================
  // 1. TRÍCH XUẤT NHÃN, SELECT2 & SINH CSS SELECTOR
  // =========================================================================

  function getSelect2Container(el) {
    if (!el) return null;
    if (el.classList.contains('select2-container')) return el;
    if (el.id) {
      const v3 = document.getElementById(`s2id_${el.id}`);
      if (v3) return v3;
    }
    const isSelect2Origin =
      el.type === 'hidden' ||
      el.classList.contains('select2-offscreen') ||
      el.classList.contains('select2-hidden-accessible') ||
      !isVisible(el);
    if (!isSelect2Origin) return null;

    if (el.nextElementSibling?.classList.contains('select2-container')) return el.nextElementSibling;
    if (el.previousElementSibling?.classList.contains('select2-container')) return el.previousElementSibling;
    return el.parentElement?.querySelector('.select2-container') || null;
  }

  function getSelect2Origin(container) {
    if (!container) return null;
    if (container.id?.startsWith('s2id_')) {
      const v3 = document.getElementById(container.id.slice(5));
      if (v3) return v3;
    }
    if (container.previousElementSibling && /^(SELECT|INPUT)$/.test(container.previousElementSibling.tagName)) {
      return container.previousElementSibling;
    }
    if (container.nextElementSibling && /^(SELECT|INPUT)$/.test(container.nextElementSibling.tagName)) {
      return container.nextElementSibling;
    }
    return container.parentElement?.querySelector('select.select2-hidden-accessible, input.select2-offscreen, input.select2-hidden-accessible, select') || null;
  }

  function isMultiSelect2(el, container) {
    return Boolean(el?.multiple || container?.querySelector('.select2-selection--multiple, .select2-choices'));
  }

  function getSelect2Items(container) {
    if (!container) return [];
    const choices = container.querySelectorAll('.select2-selection__choice, .select2-search-choice');
    if (choices.length > 0) {
      return Array.from(choices)
        .map((c) => {
          const clone = c.cloneNode(true);
          clone.querySelectorAll('.select2-selection__choice__remove, .select2-search-choice-close').forEach((n) => n.remove());
          return clone.textContent.trim();
        })
        .filter(Boolean);
    }

    const rendered =
      container.querySelector('.select2-selection__rendered') ||
      container.querySelector('.select2-chosen');
    if (!rendered || rendered.querySelector('.select2-selection__placeholder')) return [];
    const clone = rendered.cloneNode(true);
    clone.querySelectorAll('.select2-selection__clear, .select2-selection__placeholder').forEach((n) => n.remove());
    const txt = clone.textContent.trim();
    return txt ? [txt] : [];
  }

  function getSelect2Text(container) {
    return getSelect2Items(container).join('; ');
  }

  function getRichTextBody(el) {
    if (!el) return null;
    if (el.tagName === 'IFRAME') {
      try {
        const doc = el.contentDocument;
        if (doc?.body && (doc.body.isContentEditable || doc.designMode === 'on')) return doc.body;
      } catch {}
      return null;
    }
    return el.isContentEditable ? el : null;
  }

  function getRadioOptionLabel(radioEl) {
    if (radioEl.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(radioEl.id)}"]`);
      if (lbl?.textContent?.trim()) return cleanLabel(lbl.textContent);
    }
    const parentLabel = radioEl.closest('label');
    if (parentLabel) {
      const clone = parentLabel.cloneNode(true);
      clone.querySelectorAll('input').forEach((n) => n.remove());
      if (clone.textContent.trim()) return cleanLabel(clone.textContent);
    }
    const nextText =
      radioEl.nextSibling?.nodeType === 3
        ? radioEl.nextSibling.textContent
        : radioEl.nextElementSibling?.textContent;
    if (nextText?.trim()) return cleanLabel(nextText);
    return radioEl.value || '';
  }

  function extractLabel(el) {
    if (!el || el.nodeType !== 1) return '';
    const visualEl = el.tagName === 'SELECT' ? getSelect2Container(el) || el : el;

    if (el.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (lbl?.textContent?.trim()) return cleanLabel(lbl.textContent);
    }

    if (el.type !== 'radio') {
      const wrapLabel = visualEl.closest('label');
      if (wrapLabel) {
        const clone = wrapLabel.cloneNode(true);
        clone.querySelectorAll('input, select, textarea, .select2-container').forEach((n) => n.remove());
        const txt = cleanLabel(clone.textContent);
        if (txt && txt.length <= 80) return txt;
      }
    }

    const td = visualEl.closest('td');
    if (td?.previousElementSibling && !td.previousElementSibling.querySelector('input, select, textarea')) {
      const txt = cleanLabel(td.previousElementSibling.textContent);
      if (txt && txt.length <= 80) return txt;
    }

    const container =
      visualEl.closest('.form-group, .row, .col, [class*="col-"], .field, .input-group') ||
      visualEl.parentElement;
    if (container) {
      const lbl = container.querySelector('label, .control-label, .form-label, .field-label');
      if (lbl && !lbl.contains(visualEl)) {
        const txt = cleanLabel(lbl.textContent);
        if (txt && txt.length <= 80) return txt;
      }
    }

    const prev = visualEl.previousElementSibling;
    if (prev && !prev.querySelector('input, select, textarea')) {
      const txt = cleanLabel(prev.textContent);
      if (txt && txt.length <= 80) return txt;
    }

    const attrText =
      el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('title') || '';
    return cleanLabel(attrText).slice(0, 80);
  }

  function generateSelector(el, fieldType = 'text') {
    if (!el || el.nodeType !== 1) return '';

    if (fieldType === 'radio' && el.getAttribute('name')) {
      return `input[type="radio"][name="${CSS.escape(el.getAttribute('name'))}"]`;
    }

    if (el.id && !isEphemeralId(el.id)) {
      const idSel = `#${CSS.escape(el.id)}`;
      if (document.querySelectorAll(idSel).length === 1) return idSel;
    }

    const nameAttr = el.getAttribute('name');
    if (nameAttr && !isEphemeralId(nameAttr)) {
      const tag = el.tagName.toLowerCase();
      const nameSel = `${tag}[name="${CSS.escape(nameAttr)}"]`;
      if (document.querySelectorAll(nameSel).length === 1) return nameSel;
    }

    const path = [];
    let curr = el;
    while (curr && curr.nodeType === 1 && curr.tagName !== 'HTML') {
      if (curr.id && !isEphemeralId(curr.id)) {
        const idSel = `#${CSS.escape(curr.id)}`;
        if (document.querySelectorAll(idSel).length === 1) {
          path.unshift(idSel);
          break;
        }
      }

      let part = curr.tagName.toLowerCase();
      const stableClasses = Array.from(curr.classList).filter(
        (c) => !/^(select2-container--|active|focus|hover|open|ng-|is-)/.test(c)
      );
      if (stableClasses.length > 0) {
        part += '.' + stableClasses.slice(0, 2).map((c) => CSS.escape(c)).join('.');
      }

      const parent = curr.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter((s) => s.tagName === curr.tagName);
        if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(curr) + 1})`;
      }

      path.unshift(part);
      const candidate = path.join(' > ');
      if (document.querySelectorAll(candidate).length === 1) return candidate;
      curr = parent;
    }

    return path.join(' > ');
  }

  // =========================================================================
  // 2. TÌM PHẦN TỬ (SELECTOR + DỰ PHÒNG NHÃN + CHỜ DOM)
  // =========================================================================

  function getCandidatesForType(type) {
    if (type === 'table') return Array.from(document.querySelectorAll('table'));
    if (type === 'click') return Array.from(document.querySelectorAll('button, input[type="button"], input[type="submit"], a.btn, [role="button"], .nav-link, [role="tab"]'));
    if (type === 'select2') return Array.from(document.querySelectorAll('select.select2-hidden-accessible, .select2-container, select'));
    if (type === 'select') return Array.from(document.querySelectorAll('select'));
    if (type === 'checkbox') return Array.from(document.querySelectorAll('input[type="checkbox"]'));
    if (type === 'radio') return Array.from(document.querySelectorAll('input[type="radio"]'));
    if (type === 'richtext') return Array.from(document.querySelectorAll('[contenteditable="true"], iframe'));
    return Array.from(
      document.querySelectorAll('textarea, input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"])')
    );
  }

  function findElement(field) {
    const { selector, label, type = 'text' } = field;

    if (selector) {
      try {
        const el = document.querySelector(selector);
        if (el) return { el, via: 'selector' };
      } catch {}
    }

    const targetLabel = normalize(label);
    if (!targetLabel) return null;

    const candidates = getCandidatesForType(type);
    let partialMatch = null;

    for (const cand of candidates) {
      if (type === 'richtext' && !getRichTextBody(cand)) continue;
      const candLabel =
        type === 'click'
          ? normalize(cand.textContent || cand.value || cand.getAttribute('title'))
          : normalize(extractLabel(cand));
      if (!candLabel) continue;

      if (candLabel === targetLabel) return { el: cand, via: 'label' };
      if (!partialMatch && (candLabel.includes(targetLabel) || targetLabel.includes(candLabel))) {
        partialMatch = cand;
      }
    }

    return partialMatch ? { el: partialMatch, via: 'label' } : null;
  }

  async function findElementWithWait(field, waitMs = 0) {
    const checkReady = () => {
      const res = findElement(field);
      if (!res) return null;
      if (res.el.disabled || res.el.getAttribute('aria-disabled') === 'true') return null;
      return res;
    };

    const immediate = checkReady();
    if (immediate || waitMs <= 0) return immediate || findElement(field);

    const start = Date.now();
    while (Date.now() - start < waitMs) {
      await sleep(120);
      const ready = checkReady();
      if (ready) return ready;
    }

    return findElement(field);
  }

  // =========================================================================
  // 3. XỬ LÝ DROPDOWN BẢNG AJAX & CÁC LOẠI INPUT
  // =========================================================================

  function getRadioGroup(el) {
    if (el.name) {
      const scope = el.form || document;
      return Array.from(scope.querySelectorAll(`input[type="radio"][name="${CSS.escape(el.name)}"]`));
    }
    return [el];
  }

  function isFieldFilled(el, type) {
    if (type === 'checkbox') return el.checked;
    if (type === 'radio') return getRadioGroup(el).some((r) => r.checked);
    if (type === 'richtext') {
      const body = getRichTextBody(el);
      return Boolean(body && body.textContent.trim() !== '');
    }
    if (type === 'select2') {
      const container = getSelect2Container(el);
      if (container && getSelect2Text(container)) return true;
      return el.tagName === 'SELECT' && Boolean(el.value && el.value.trim() !== '');
    }
    return Boolean(el.value && el.value.trim() !== '');
  }

  function stripBrackets(str) {
    return normViText(str)
      .replace(/[()[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseSelect2Keyword(rawValue) {
    const raw = String(rawValue || '').trim();
    let code = '';
    let name = '';

    const mParen = raw.match(/^[\(\[]\s*([^)\]]+?)\s*[\)\]]\s*(.+)$/);
    const mTrailParen = !mParen ? raw.match(/^(.+?)\s*[\(\[]\s*([^)\]]+?)\s*[\)\]]$/) : null;
    if (mParen) {
      code = mParen[1].trim();
      name = mParen[2].trim();
    } else if (mTrailParen) {
      name = mTrailParen[1].trim();
      code = mTrailParen[2].trim();
    } else {
      const mDash = raw.match(/^([\w./-]{1,24})\s+[-–—]\s+(.+)$/);
      if (mDash) {
        code = mDash[1].trim();
        name = mDash[2].trim();
      }
    }

    const searchQueries = [];
    const addQ = (q) => {
      const s = String(q || '').trim();
      if (s && !searchQueries.some((x) => normalize(x) === normalize(s))) searchQueries.push(s);
    };

    if (code && name) {
      const isUniqueCode = /[a-zA-Z.]/.test(code) && code.length >= 3;
      if (isUniqueCode) {
        addQ(code);
        addQ(name);
      } else {
        addQ(name);
        addQ(code);
      }
    } else {
      addQ(raw);
    }

    return {
      raw,
      code,
      name,
      rawNorm: normalize(raw),
      codeNorm: normalize(code),
      nameNorm: normalize(name),
      rawPlain: stripBrackets(raw),
      namePlain: stripBrackets(name),
      searchQueries
    };
  }

  function isSelect2Open(container) {
    if (!container) return false;
    if (container.classList.contains('select2-container--open') || container.classList.contains('select2-dropdown-open')) {
      return true;
    }
    const v3Drop = document.getElementById('select2-drop');
    if (v3Drop && isVisible(v3Drop)) return true;
    return Boolean(document.querySelector('.select2-container--open .select2-results__options'));
  }

  function closeSelect2Dropdown(container, searchInput = null) {
    if (searchInput && isVisible(searchInput)) {
      setNativeValue(searchInput, '', { blur: false });
      searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, which: 27, bubbles: true }));
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, which: 27, bubbles: true }));

    const mask = document.getElementById('select2-drop-mask');
    if (mask && isVisible(mask)) {
      mask.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      mask.click();
    }

    if (isSelect2Open(container)) {
      const trigger = container?.querySelector('.select2-selection, .select2-choice');
      if (trigger) {
        trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      }
      document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    }
  }

  function scanSelect2Dropdown(parsed) {
    const LOADING_PATTERNS = ['đang tìm kiếm', 'searching', 'loading'];
    const EMPTY_PATTERNS = ['không có kết quả', 'không tìm thấy', 'no results', 'nhập ít nhất'];

    const rawItems = Array.from(
      document.querySelectorAll(
        '.select2-container--open .select2-results__option, #select2-drop .select2-result-selectable, #select2-drop .select2-result-label, .select2-results tbody tr'
      )
    ).filter((el) => isVisible(el));

    let isLoading = false;
    let hasEmptyMsg = false;
    const validItems = [];

    for (const item of rawItems) {
      if (item.closest('thead') || item.querySelector('th')) continue;
      const txt = normalize(item.textContent);
      if (!txt) continue;

      if (item.classList.contains('loading-results') || LOADING_PATTERNS.some((p) => txt.includes(p))) {
        isLoading = true;
        continue;
      }
      if (
        item.classList.contains('select2-results__message') ||
        item.classList.contains('select2-no-results') ||
        EMPTY_PATTERNS.some((p) => txt.includes(p))
      ) {
        hasEmptyMsg = true;
        continue;
      }
      if (item.getAttribute('aria-disabled') === 'true') continue;
      validItems.push(item);
    }

    let match = null;
    if (validItems.length > 0) {
      const getCells = (item) =>
        Array.from(item.querySelectorAll('td, span, div, b, strong'))
          .map((c) => normalize(c.textContent))
          .filter(Boolean);

      // 1. Khớp đồng thời cả Mã + Tên (VD: dòng bảng "2 | Bệnh án ngoại trú" hoặc "(2) Bệnh án ngoại trú")
      if (parsed.codeNorm && parsed.nameNorm) {
        match =
          validItems.find((item) => {
            const cells = getCells(item);
            const txt = normalize(item.textContent);
            const codePlain = stripBrackets(parsed.code);
            const txtPlain = stripBrackets(txt);
            const hasCode =
              cells.includes(parsed.codeNorm) ||
              txtPlain.startsWith(`${codePlain} `) ||
              txtPlain.endsWith(` ${codePlain}`) ||
              txtPlain.includes(` ${codePlain} `);
            const hasName = cells.includes(parsed.nameNorm) || txt.includes(parsed.nameNorm) || stripBrackets(txt).includes(parsed.namePlain);
            return hasCode && hasName;
          }) || null;
      }

      // 2. Khớp chính xác nguyên chuỗi trong từng ô con (giữ nguyên độ chuẩn cho mã ICD, mã thuốc, kho)
      if (!match) {
        match = validItems.find((item) => getCells(item).includes(parsed.rawNorm)) || null;
      }

      // 3. Khớp chính xác Tên sau khi bỏ tiền tố "(Mã)"
      if (!match && parsed.nameNorm) {
        match =
          validItems.find((item) => getCells(item).includes(parsed.nameNorm)) ||
          validItems.find((item) => normalize(item.textContent) === parsed.nameNorm) ||
          null;
      }

      // 4. Khớp nguyên dòng (có và không có ngoặc)
      if (!match) {
        match =
          validItems.find((item) => normalize(item.textContent) === parsed.rawNorm) ||
          validItems.find((item) => stripBrackets(item.textContent) === parsed.rawPlain) ||
          validItems.find((item) => normalize(item.textContent).startsWith(`${parsed.rawNorm} `)) ||
          validItems.find((item) => normalize(item.textContent).startsWith(parsed.rawNorm)) ||
          validItems.find((item) => normalize(item.textContent).includes(parsed.rawNorm)) ||
          null;
      }

      // 5. Khớp mềm theo Tên hoặc Mã (không phân biệt ngoặc / dấu)
      if (!match && parsed.nameNorm) {
        match =
          validItems.find((item) => normalize(item.textContent).includes(parsed.nameNorm)) ||
          (parsed.namePlain.length >= 4
            ? validItems.find((item) => stripBrackets(item.textContent).includes(parsed.namePlain))
            : null) ||
          null;
      }
      if (!match && parsed.codeNorm) {
        match = validItems.find((item) => getCells(item).includes(parsed.codeNorm)) || null;
      }
    }

    return { match, validCount: validItems.length, isLoading, hasEmptyMsg };
  }

  function waitForTableDropdownOption(
    keywordOrParsed,
    { timeoutMs = 4500, stopOnLoadedNoMatch = false, stopOnEmptyResult = false, minEmptyWaitMs = 320 } = {}
  ) {
    const parsed = typeof keywordOrParsed === 'string' ? parseSelect2Keyword(keywordOrParsed) : keywordOrParsed;
    const startedAt = Date.now();

    return new Promise((resolve) => {
      let done = false;
      let timer = null;
      let poll = null;
      let observer = null;

      function finish(val) {
        if (done) return;
        done = true;
        observer?.disconnect();
        if (timer) clearTimeout(timer);
        if (poll) clearInterval(poll);
        resolve(val);
      }

      function check() {
        const res = scanSelect2Dropdown(parsed);
        if (res.match) return finish(res.match);

        const elapsed = Date.now() - startedAt;
        if (stopOnLoadedNoMatch && !res.isLoading) {
          if (res.hasEmptyMsg || (res.validCount > 0 && elapsed >= 140)) {
            return finish(null);
          }
        }
        if (stopOnEmptyResult && !res.isLoading && res.hasEmptyMsg && elapsed >= minEmptyWaitMs) {
          return finish(null);
        }
      }

      check();
      if (done) return;

      observer = new MutationObserver(check);
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      poll = setInterval(check, 120);
      timer = setTimeout(() => finish(null), timeoutMs);
    });
  }

  async function clearSelect2Selection(container, isMultiple) {
    if (!container) return;
    if (isMultiple) {
      let guard = 0;
      while (guard < 40) {
        const removeBtn = container.querySelector('.select2-selection__choice__remove, .select2-search-choice-close');
        if (!removeBtn) break;
        removeBtn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        removeBtn.click();
        guard++;
        await sleep(45);
      }
      closeSelect2Dropdown(container);
      await sleep(80);
    } else {
      const clearBtn = container.querySelector('.select2-selection__clear, .select2-search-choice-close');
      if (clearBtn) {
        clearBtn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        clearBtn.click();
        await sleep(80);
      }
    }
  }

  function pickMatchedDropdownNode(matched, { isMultiple = false, container = null, searchInput = null } = {}) {
    const clickable = matched.closest('.select2-results__option, .select2-result-selectable') || matched;
    if (isMultiple && clickable.getAttribute('aria-selected') === 'true') {
      closeSelect2Dropdown(container, searchInput);
      return true;
    }
    clickable.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    clickable.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
    clickable.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    return true;
  }

  async function selectOneSelect2Item(container, keyword, { isMultiple = false } = {}) {
    const cfg = getSpeedCfg();
    const parsed = parseSelect2Keyword(keyword);
    const trigger =
      container.querySelector('.select2-selection') ||
      container.querySelector('.select2-choice') ||
      container;

    // 1. Mở dropdown & chờ đúng lúc mở xong (không ngủ thừa)
    if (!isSelect2Open(container)) {
      trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      await waitUntil(() => isSelect2Open(container), { timeoutMs: cfg.openWait, intervalMs: 40 });
      if (!isSelect2Open(container)) {
        trigger.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
        trigger.click();
        await waitUntil(() => isSelect2Open(container), { timeoutMs: cfg.openWait, intervalMs: 40 });
      }
      if (!isSelect2Open(container)) {
        const arrow = container.querySelector('.select2-selection__arrow, .select2-arrow');
        if (arrow) {
          arrow.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
          arrow.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
          arrow.click();
          await waitUntil(() => isSelect2Open(container), { timeoutMs: cfg.openWait, intervalMs: 40 });
        }
      }
    }

    const rawSearchInput = isMultiple
      ? container.querySelector('.select2-search__field, .select2-input') ||
        document.querySelector('.select2-container--open .select2-search__field')
      : document.querySelector('.select2-container--open .select2-search__field') ||
        container.querySelector('.select2-search__field') ||
        document.querySelector('#select2-drop .select2-input');
    const searchInput = rawSearchInput && isVisible(rawSearchInput) ? rawSearchInput : null;

    // 2. Ưu tiên chọn trực tiếp nếu danh sách vừa xổ ra đã có sẵn kết quả
    const initialMatch = isMultiple && searchInput
      ? scanSelect2Dropdown(parsed).match
      : await waitForTableDropdownOption(parsed, {
          timeoutMs: searchInput ? Math.round(750 * cfg.scale) : cfg.ddTimeout,
          stopOnLoadedNoMatch: Boolean(searchInput)
        });

    if (initialMatch) {
      return pickMatchedDropdownNode(initialMatch, { isMultiple, container, searchInput });
    }

    // 3. Nếu danh sách dài cần lọc AJAX -> gõ từng từ khóa & chờ phản hồi thực
    if (searchInput) {
      for (const query of parsed.searchQueries) {
        if (!isSelect2Open(container)) {
          trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
          await waitUntil(() => isSelect2Open(container), { timeoutMs: cfg.openWait, intervalMs: 40 });
        }
        searchInput.focus();
        setNativeValue(searchInput, '', { blur: false });
        setNativeValue(searchInput, query, { blur: false });
        searchInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'a' }));
        await sleep(cfg.searchWait);

        const matched = await waitForTableDropdownOption(parsed, {
          timeoutMs: cfg.ddTimeout,
          stopOnEmptyResult: true,
          minEmptyWaitMs: cfg.minEmpty
        });
        if (matched) {
          return pickMatchedDropdownNode(matched, { isMultiple, container, searchInput });
        }
      }
    }

    closeSelect2Dropdown(container, searchInput);
    return false;
  }

  async function fillSelect2(el, rawValue, mode) {
    const container = getSelect2Container(el);
    if (!container) return false;

    const isMultiple = isMultiSelect2(el, container);
    if (mode === 'overwrite') await clearSelect2Selection(container, isMultiple);

    const keywords = isMultiple
      ? String(rawValue || '').split(/[;,\n]+/).map((s) => s.trim()).filter(Boolean)
      : [String(rawValue || '').trim()].filter(Boolean);

    if (!keywords.length) return false;

    let anyOk = false;
    for (const kw of keywords) {
      let ok = await selectOneSelect2Item(container, kw, { isMultiple });

      // Dự phòng cho Select2 bọc <select> tĩnh có sẵn <option> trong DOM
      if (!ok && !isMultiple) {
        const origin = el.tagName === 'SELECT' ? el : getSelect2Origin(container);
        if (origin?.tagName === 'SELECT' && origin.options?.length > 1) {
          ok = fillStandardSelect(origin, kw);
        }
      }

      if (ok) anyOk = true;
      if (isMultiple) await sleep(180);
    }

    if (isMultiple) closeSelect2Dropdown(container);
    if (anyOk) highlight(container);
    return anyOk;
  }

  function fillStandardSelect(el, val) {
    const parsed = parseSelect2Keyword(val);
    const opts = Array.from(el.options || []);
    const codePlain = stripBrackets(parsed.code);
    const matched =
      opts.find((opt) => normalize(opt.value) === parsed.rawNorm || normalize(opt.text) === parsed.rawNorm) ||
      (parsed.codeNorm && parsed.nameNorm
        ? opts.find((opt) => {
            const txt = normalize(opt.text);
            const plain = stripBrackets(txt);
            const hasCode =
              normalize(opt.value) === parsed.codeNorm ||
              txt.includes(parsed.codeNorm) ||
              plain.startsWith(`${codePlain} `) ||
              plain.endsWith(` ${codePlain}`);
            const hasName = txt.includes(parsed.nameNorm) || plain.includes(parsed.namePlain);
            return hasCode && hasName;
          })
        : null) ||
      (parsed.nameNorm
        ? opts.find(
            (opt) =>
              normalize(opt.text) === parsed.nameNorm ||
              normalize(opt.text).includes(parsed.nameNorm) ||
              stripBrackets(opt.text).includes(parsed.namePlain)
          )
        : null) ||
      opts.find((opt) => normalize(opt.text).includes(parsed.rawNorm) || stripBrackets(opt.text) === parsed.rawPlain);

    if (!matched) return false;
    setNativeValue(el, matched.value);
    highlight(el);
    return true;
  }

  function fillRadio(el, val) {
    const group = getRadioGroup(el);
    const target = normalize(val);
    const matched =
      !target || target === 'true'
        ? el
        : group.find((r) => normalize(r.value) === target) ||
          group.find((r) => normalize(getRadioOptionLabel(r)) === target) ||
          group.find((r) => normalize(getRadioOptionLabel(r)).includes(target));

    if (!matched) return false;
    if (!matched.checked) {
      matched.click();
      matched.checked = true;
      matched.dispatchEvent(new Event('change', { bubbles: true }));
    }
    highlight(matched.closest('label') || matched);
    return true;
  }

  function fillRichText(el, val, mode) {
    const body = getRichTextBody(el);
    if (!body) return false;
    const htmlChunk = escapeHtml(val).replace(/\n/g, '<br>');
    const hasContent = body.textContent.trim() !== '';

    body.innerHTML = mode === 'append' && hasContent ? `${body.innerHTML}<br>${htmlChunk}` : htmlChunk;
    body.dispatchEvent(new Event('input', { bubbles: true }));
    body.dispatchEvent(new Event('change', { bubbles: true }));
    body.dispatchEvent(new Event('blur', { bubbles: true }));
    highlight(el);
    return true;
  }

  // =========================================================================
  // 4. ĐIỀN & QUÉT NGƯỢC MÃ BỆNH ICD10
  // =========================================================================

  function extractIcdToken(text, fallbackVal = '') {
    const icdRegex = /\b([A-Z]\d{2}(?:\.\d{1,2})?)\b/i;
    const m1 = String(text || '').match(icdRegex);
    if (m1) return m1[1].toUpperCase();
    const m2 = String(fallbackVal || '').match(icdRegex);
    if (m2) return m2[1].toUpperCase();
    return String(text || '').trim();
  }

  function readIcdFieldValues(el, isMulti) {
    if (!el) return [];
    const container = getSelect2Container(el);
    const origin = el.tagName === 'SELECT' ? el : getSelect2Origin(container);
    const results = [];

    if (origin?.tagName === 'SELECT') {
      const selectedOpts = Array.from(origin.selectedOptions || []).filter((o) => o.value || o.textContent.trim());
      selectedOpts.forEach((opt) => {
        const token = extractIcdToken(opt.textContent, opt.value);
        if (token) results.push(token);
      });
    }

    if (!results.length && container) {
      getSelect2Items(container).forEach((item) => {
        const token = extractIcdToken(item);
        if (token) results.push(token);
      });
    }

    if (!results.length && !container && el.value?.trim()) {
      const parts = isMulti ? el.value.split(/[;,\n]+/) : [el.value];
      parts.forEach((p) => {
        const token = extractIcdToken(p);
        if (token) results.push(token);
      });
    }

    return Array.from(new Set(results));
  }

  function captureDiagnosis({ map = {} }) {
    const elChinh = map.benhChinh ? document.querySelector(map.benhChinh) : null;
    const elPhu = map.benhPhu ? document.querySelector(map.benhPhu) : null;
    if (!elChinh && !elPhu) return { matchedFrame: false };

    const chinhList = readIcdFieldValues(elChinh, false);
    const phuList = readIcdFieldValues(elPhu, true);

    if (elChinh && chinhList.length) highlight(getSelect2Container(elChinh) || elChinh, '#0ea5e9');
    if (elPhu && phuList.length) highlight(getSelect2Container(elPhu) || elPhu, '#0ea5e9');

    return {
      matchedFrame: true,
      benhChinh: chinhList[0] || '',
      benhPhu: phuList.join(', ')
    };
  }

  async function fillDiagnosis({ map = {}, benhChinh = '', benhPhu = '', overwriteSecondary = false, speed = 'normal' }) {
    setActiveSpeed(speed);
    const elChinh = map.benhChinh ? document.querySelector(map.benhChinh) : null;
    const elPhu = map.benhPhu ? document.querySelector(map.benhPhu) : null;
    if (!elChinh && !elPhu) return { matchedFrame: false };

    let chinhOk = false;
    let phuOk = 0;
    const secondaryList = String(benhPhu || '')
      .split(/[;,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const failed = [];

    const chinhCode = String(benhChinh || '').trim();
    if (chinhCode && elChinh) {
      const container = getSelect2Container(elChinh);
      if (container) {
        await clearSelect2Selection(container, false);
        chinhOk = await selectOneSelect2Item(container, chinhCode, { isMultiple: false });
        if (chinhOk) highlight(container);
      } else if (elChinh.tagName === 'SELECT') {
        chinhOk = fillStandardSelect(elChinh, chinhCode);
      } else {
        setNativeValue(elChinh, chinhCode);
        highlight(elChinh);
        chinhOk = true;
      }
      if (!chinhOk) failed.push(`Bệnh chính "${chinhCode}"`);
      await waitForSelect2Settled(elChinh, chinhCode, 800);
    }

    if (elPhu && (secondaryList.length > 0 || overwriteSecondary)) {
      const container = getSelect2Container(elPhu);
      if (container) {
        const isMulti = isMultiSelect2(elPhu, container);
        if (overwriteSecondary) await clearSelect2Selection(container, isMulti);
        for (const code of secondaryList) {
          const ok = await selectOneSelect2Item(container, code, { isMultiple: isMulti });
          if (ok) phuOk++;
          else failed.push(`Bệnh phụ "${code}"`);
          await sleep(getSpeedCfg().settle);
        }
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        if (phuOk > 0 || overwriteSecondary) highlight(container);
      } else if (secondaryList.length > 0) {
        setNativeValue(elPhu, secondaryList.join('; '));
        highlight(elPhu);
        phuOk = secondaryList.length;
      }
    }

    return { matchedFrame: true, chinhRequested: Boolean(chinhCode), chinhOk, phuOk, phuTotal: secondaryList.length, failed };
  }

  // =========================================================================
  // 5. ĐIỀN & QUÉT NGƯỢC TOA THUỐC ĐANG KÊ TRÊN HIS
  // =========================================================================

  function getCellText(cell) {
    if (!cell) return '';
    const input = cell.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), textarea');
    if (input) return (input.value || '').trim();
    const sel = cell.querySelector('select');
    if (sel) {
      const s2 = getSelect2Container(sel);
      if (s2) return getSelect2Text(s2);
      return (sel.options[sel.selectedIndex]?.text || sel.value || '').trim();
    }
    return cell.textContent.replace(/\s+/g, ' ').trim();
  }

  function parsePrescriptionHeaderRow(tr) {
    if (!tr || !tr.children?.length) return null;
    const headers = Array.from(tr.children).map((cell) => normViText(cell.textContent));
    const cols = {};

    headers.forEach((h, idx) => {
      if (!h) return;
      if (cols.kho === undefined && (h === 'kho' || h.includes('kho thuoc') || h.includes('kho cap') || h.includes('ten kho'))) {
        cols.kho = idx;
      } else if (cols.maThuoc === undefined && (h === 'ma' || h.includes('ma thuoc') || h.includes('ma duoc') || h.includes('ma vt') || h.includes('ma hang'))) {
        cols.maThuoc = idx;
      } else if (
        cols.tenThuoc === undefined &&
        (h.includes('ten thuoc') ||
          h.includes('ten duoc') ||
          h.includes('hoat chat') ||
          h.includes('ten hang') ||
          h.includes('vat tu') ||
          h.includes('biet duoc') ||
          ((h.includes('thuoc') || h.includes('duoc')) &&
            !h.includes('kho') &&
            !h.includes('ma') &&
            !h.includes('nhom') &&
            !h.includes('loai') &&
            !h.includes('lieu')))
      ) {
        cols.tenThuoc = idx;
      } else if (
        cols.soLuong === undefined &&
        (h === 'sl' || /^sl[\s./]/.test(h) || h.includes('so luong') || h.includes('s.luong') || h.includes('sl cap') || h.includes('sl ke') || h.includes('sl linh'))
      ) {
        cols.soLuong = idx;
      } else if (cols.lieuLan === undefined && (h.includes('lieu/lan') || h.includes('sl/lan') || h.includes('lieu lan'))) {
        cols.lieuLan = idx;
      } else if (cols.soLan === undefined && (h.includes('so lan') || h.includes('lan/ngay'))) {
        cols.soLan = idx;
      } else if (cols.soNgay === undefined && (h.includes('so ngay') || h === 'ngay')) {
        cols.soNgay = idx;
      } else if (cols.lieuDung === undefined && (h.includes('lieu dung') || h.includes('huong dan') || h.includes('su dung'))) {
        cols.lieuDung = idx;
      } else if (h.includes('cach dung')) {
        cols.cachDung = idx;
      } else if (cols.cachDung === undefined && h.includes('duong dung')) {
        cols.cachDung = idx;
      } else if (cols.donVi === undefined && (h === 'dvt' || h.includes('don vi'))) {
        cols.donVi = idx;
      }
    });

    const hasDrugCol = cols.maThuoc !== undefined || cols.tenThuoc !== undefined;
    const hasMetaCol =
      cols.soLuong !== undefined ||
      cols.lieuDung !== undefined ||
      cols.cachDung !== undefined ||
      cols.donVi !== undefined;
    return hasDrugCol && hasMetaCol ? { cols, headerRow: tr } : null;
  }

  function detectPrescriptionTableColumns(table) {
    if (!table) return null;

    // 1. Quét toàn bộ các hàng trong <thead> (tránh bỏ sót nếu thead có hàng lọc/ẩn ở cuối)
    const theadRows = Array.from(table.querySelectorAll(':scope > thead > tr'));
    for (const tr of theadRows) {
      const hit = parsePrescriptionHeaderRow(tr);
      if (hit) return { ...hit, anchorTable: table };
    }

    // 2. Quét 3 hàng đầu của bảng (trường hợp tiêu đề nằm trong <tbody> hoặc không có <thead>)
    const firstRows = Array.from(table.rows || []).slice(0, 3);
    for (const tr of firstRows) {
      const hit = parsePrescriptionHeaderRow(tr);
      if (hit) return { ...hit, anchorTable: table };
    }

    // 3. Trường hợp tách 2 thẻ <table> riêng (bảng header cố định ở trên + bảng dữ liệu cuộn ở dưới)
    let cur = table;
    for (let depth = 0; depth < 3 && cur?.parentElement && cur.parentElement !== document.body; depth++) {
      let prev = cur.previousElementSibling;
      let steps = 0;
      while (prev && steps < 4) {
        const candTables = prev.tagName === 'TABLE' ? [prev] : Array.from(prev.querySelectorAll('table'));
        for (const ht of candTables) {
          if (ht === table) continue;
          const hRows = [
            ...Array.from(ht.querySelectorAll(':scope > thead > tr')),
            ...Array.from(ht.rows || []).slice(0, 2)
          ];
          for (const tr of hRows) {
            const hit = parsePrescriptionHeaderRow(tr);
            if (hit) return { cols: hit.cols, headerRow: null, anchorTable: ht };
          }
        }
        prev = prev.previousElementSibling;
        steps++;
      }
      cur = cur.parentElement;
    }

    return null;
  }

  function extractDrugsFromTable(targetTable, detected, fallbackKho = '') {
    if (!targetTable || !detected) return [];
    const { cols, headerRow } = detected;

    let rows = targetTable.tBodies?.length
      ? Array.from(targetTable.tBodies).flatMap((tb) => Array.from(tb.rows))
      : Array.from(targetTable.rows || []);
    if (headerRow) rows = rows.filter((tr) => tr !== headerRow);

    const drugs = [];
    const cleanNum = (s) => (String(s || '').match(/[\d.,]+/)?.[0] || String(s || '')).trim();

    for (const tr of rows) {
      if (!isVisible(tr)) continue;
      if (tr.querySelector('th') && !tr.querySelector('td')) continue;
      const cells = Array.from(tr.cells);
      if (cells.length < 2) continue;

      const ma = cols.maThuoc !== undefined ? getCellText(cells[cols.maThuoc]) : '';
      const ten = cols.tenThuoc !== undefined ? getCellText(cells[cols.tenThuoc]) : '';
      const thuoc = ma || ten;
      const normThuoc = normViText(thuoc);

      if (
        !thuoc ||
        normThuoc.includes('tong cong') ||
        normThuoc.includes('thanh tien') ||
        normThuoc.includes('khong co du lieu') ||
        normThuoc.startsWith('ten duoc') ||
        normThuoc.startsWith('ten thuoc')
      ) {
        continue;
      }

      const rawSl = cols.soLuong !== undefined ? getCellText(cells[cols.soLuong]) : '';
      const rawLieuDung = cols.lieuDung !== undefined ? getCellText(cells[cols.lieuDung]) : '';

      let lieuLan = cols.lieuLan !== undefined ? cleanNum(getCellText(cells[cols.lieuLan])) : '';
      let soLan = cols.soLan !== undefined ? cleanNum(getCellText(cells[cols.soLan])) : '';
      let soNgay = cols.soNgay !== undefined ? cleanNum(getCellText(cells[cols.soNgay])) : '';

      if (!lieuLan && rawLieuDung) {
        const mLl = rawLieuDung.match(/(\d+(?:[.,]\d+)?)\s*[^\d\s*/]{1,15}\s*\/\s*l[aầ]n/i);
        if (mLl) lieuLan = mLl[1].trim();
      }
      if (!soLan && rawLieuDung) {
        const mLan = rawLieuDung.match(/(\d+(?:[.,]\d+)?)\s*l[aầ]n\s*\/\s*ng[aà]y/i);
        if (mLan) soLan = mLan[1].trim();
      }
      if (!soNgay && rawLieuDung) {
        const mNgay = rawLieuDung.match(/(\d+(?:[.,]\d+)?)\s*ng[aà]y\b/i);
        if (mNgay) soNgay = mNgay[1].trim();
      }

      drugs.push({
        kho: (cols.kho !== undefined ? getCellText(cells[cols.kho]) : '') || fallbackKho,
        thuoc,
        tenThuoc: ten && ten !== thuoc ? ten : '',
        soLuong: cleanNum(rawSl),
        lieuLan,
        soLan,
        soNgay,
        lieuDung: rawLieuDung,
        cachDung: cols.cachDung !== undefined ? getCellText(cells[cols.cachDung]) : ''
      });
    }
    return drugs;
  }

  function capturePrescription({ map = {}, silent = false }) {
    let fallbackKho = '';
    if (map.kho) {
      const khoEl = document.querySelector(map.kho);
      if (khoEl) {
        const khoTxt = getSelect2Container(khoEl) ? getSelect2Text(getSelect2Container(khoEl)) : khoEl.value || '';
        fallbackKho = khoTxt.split('-')[0].trim();
      }
    }

    let targetTable = null;
    let drugs = [];

    const tryTable = (tbl) => {
      if (!tbl || !isVisible(tbl)) return false;
      const info = detectPrescriptionTableColumns(tbl);
      if (!info) return false;
      const list = extractDrugsFromTable(tbl, info, fallbackKho);
      if (!list.length) return false;
      targetTable = tbl;
      drugs = list;
      return true;
    };

    if (map.rxTable) {
      try {
        const el = document.querySelector(map.rxTable);
        const mappedTbl = el?.tagName === 'TABLE' ? el : el?.closest('table') || el?.querySelector('table');
        if (mappedTbl) tryTable(mappedTbl);
      } catch {}
    }

    if (!drugs.length) {
      const visibleTables = Array.from(document.querySelectorAll('table')).filter((t) => {
        if (!isVisible(t)) return false;
        if (t.closest('.select2-container, .select2-dropdown, #select2-drop')) return false;
        return true;
      });
      for (const tbl of visibleTables) {
        if (tryTable(tbl)) break;
      }
    }

    if (!targetTable || !drugs.length) {
      const visTables = Array.from(document.querySelectorAll('table')).filter(
        (t) => isVisible(t) && !t.closest('.select2-container, .select2-dropdown, #select2-drop')
      );
      const sampleHeads = visTables
        .map((t) => {
          const r = t.querySelector('thead tr, tr');
          return r ? Array.from(r.children).slice(0, 6).map((c) => cleanLabel(c.textContent)).filter(Boolean).join('|') : '';
        })
        .filter(Boolean)
        .slice(0, 2);
      return { matchedFrame: false, debugTables: visTables.length, debugHeads: sampleHeads };
    }

    let loiDan = '';
    if (map.loiDan) {
      const ldEl = document.querySelector(map.loiDan);
      if (ldEl) loiDan = (ldEl.value || ldEl.textContent || '').trim();
    }

    if (!silent && drugs.length > 0) highlight(targetTable, '#0ea5e9', `Đã quét ${drugs.length} thuốc`);
    return { matchedFrame: true, drugs, loiDan, defaultKho: fallbackKho };
  }

  function isDropdownTextMatched(currentText, keyword) {
    const cur = normalize(currentText);
    if (!cur) return false;
    const parsed = parseSelect2Keyword(keyword);
    const curPlain = stripBrackets(cur);
    if (parsed.codeNorm && parsed.nameNorm) {
      const codePlain = stripBrackets(parsed.code);
      const hasCode =
        cur.includes(parsed.codeNorm) ||
        curPlain.startsWith(`${codePlain} `) ||
        curPlain.endsWith(` ${codePlain}`) ||
        curPlain.includes(` ${codePlain} `);
      const hasName = cur.includes(parsed.nameNorm) || curPlain.includes(parsed.namePlain);
      if (hasCode && hasName) return true;
    }
    return cur === parsed.rawNorm || curPlain === parsed.rawPlain || cur.includes(parsed.rawNorm);
  }

  async function selectHisDropdown(selectorOrEl, keyword, { skipIfMatched = false } = {}) {
    if (!selectorOrEl || !keyword) return true;
    const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
    if (!el) return false;

    const container = getSelect2Container(el);
    if (container) {
      const currentText = getSelect2Text(container);
      if (skipIfMatched && isDropdownTextMatched(currentText, keyword)) return true;

      await clearSelect2Selection(container, false);
      let ok = await selectOneSelect2Item(container, keyword, { isMultiple: false });

      if (!ok) {
        const origin = el.tagName === 'SELECT' ? el : getSelect2Origin(container);
        if (origin?.tagName === 'SELECT' && origin.options?.length > 0) {
          ok = fillStandardSelect(origin, keyword);
        }
      }

      if (ok) highlight(container);
      return ok;
    }

    if (el.tagName === 'SELECT') {
      const curText = el.options?.[el.selectedIndex]?.text || '';
      if (skipIfMatched && isDropdownTextMatched(curText, keyword)) return true;
      return fillStandardSelect(el, keyword);
    }
    setNativeValue(el, keyword);
    highlight(el);
    return true;
  }

  async function waitForDrugCleared(thuocSelector, timeoutMs = null, map = null, prevCount = -1) {
    const cfg = getSpeedCfg();
    const el = document.querySelector(thuocSelector);
    if (!el) return false;
    const container = getSelect2Container(el);
    return waitUntil(
      () => {
        if (isHisAjaxBusy()) return false;
        const txt = container ? normalize(getSelect2Text(container)) : normalize(el.value);
        if (!txt || txt === 'thuốc' || txt === 'chọn thuốc') return true;
        if (map && prevCount >= 0) {
          const curCount = capturePrescription({ map, silent: true })?.drugs?.length || 0;
          if (curCount > prevCount) return true;
        }
        return false;
      },
      { timeoutMs: timeoutMs || cfg.clearTimeout, settleMs: cfg.settle, abortCheck: () => rxAborted }
    );
  }

  async function fillQuickInput(selector, value) {
    if (!selector || value === undefined || value === null || String(value).trim() === '') return;
    const el = document.querySelector(selector);
    if (!el) return;

    if (getSelect2Container(el)) await selectHisDropdown(selector, String(value));
    else if (el.tagName === 'SELECT') fillStandardSelect(el, String(value));
    else {
      setNativeValue(el, String(value));
      highlight(el);
    }
  }

  function isDuplicateDrug(drug, existingDrugs = []) {
    const code = normViText(drug?.thuoc);
    const name = normViText(drug?.tenThuoc);
    if (!code && !name) return false;
    return existingDrugs.some((ex) => {
      const exCode = normViText(ex?.thuoc);
      const exName = normViText(ex?.tenThuoc);
      if (code && (code === exCode || code === exName)) return true;
      if (name && (name === exCode || name === exName)) return true;
      if (code.length >= 5 && (exCode.includes(code) || exName.includes(code))) return true;
      return false;
    });
  }
  function resolveLieuDungTextInput(selector) {
    const el = selector ? safeFindEl(selector) : null;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && !getSelect2Container(el) && isVisible(el)) {
      return el;
    }
    // Dự phòng nếu map.lieuDung chưa nối hoặc lỡ nối vào dropdown "Liều dùng mẫu" -> tìm đúng ô chữ "Liều dùng"
    const anchor = el ? findVisualElement(el) : null;
    const cands = Array.from(document.querySelectorAll('input[type="text"], input:not([type]), textarea')).filter((inp) => {
      if (inp.disabled || inp.readOnly || !isVisible(inp)) return false;
      if (inp.classList.contains('select2-search__field') || inp.classList.contains('select2-input')) return false;
      const meta = normViText(`${inp.placeholder || ''} ${inp.id || ''} ${inp.name || ''} ${extractLabel(inp)}`);
      return meta.includes('lieu dung') && !meta.includes('mau');
    });
    if (!cands.length) return null;
    if (anchor && isVisible(anchor)) {
      const ar = anchor.getBoundingClientRect();
      cands.sort(
        (a, b) =>
          Math.hypot(a.getBoundingClientRect().left - ar.right, (a.getBoundingClientRect().top - ar.top) * 3) -
          Math.hypot(b.getBoundingClientRect().left - ar.right, (b.getBoundingClientRect().top - ar.top) * 3)
      );
    }
    return cands[0];
  }
  async function fillPrescription({ map = {}, drugs = [], loiDan = '', skipExisting = true, speed = 'normal' }) {
    setActiveSpeed(speed);
    const cfg = getSpeedCfg();
    const hasThuoc = Boolean(map.thuoc && document.querySelector(map.thuoc));
    const hasBtnChon = Boolean(map.btnChon && document.querySelector(map.btnChon));
    if (!hasThuoc || !hasBtnChon) return { matchedFrame: false };

    rxAborted = false;
    const existingDrugs = skipExisting ? capturePrescription({ map, silent: true })?.drugs || [] : [];
    let success = 0;
    let skipped = 0;
    const failed = [];

    for (let i = 0; i < drugs.length; i++) {
      if (rxAborted) break;
      const d = drugs[i];

      if (skipExisting && isDuplicateDrug(d, existingDrugs)) {
        skipped++;
        continue;
      }

      if (d.kho && map.kho) {
        const okKho = await selectHisDropdown(map.kho, d.kho, { skipIfMatched: true });
        if (!okKho) {
          failed.push(`Thuốc #${i + 1}: không chọn được kho "${d.kho}"`);
          continue;
        }
        await waitForSelect2Settled(map.kho, d.kho, 1100);
      }

      if (rxAborted) break;

      let okThuoc = await selectHisDropdown(map.thuoc, d.thuoc);
      if (!okThuoc && d.tenThuoc && d.tenThuoc !== d.thuoc) {
        okThuoc = await selectHisDropdown(map.thuoc, d.tenThuoc);
      }
      if (!okThuoc) {
        failed.push(`Thuốc #${i + 1}: không tìm thấy "${d.tenThuoc || d.thuoc}"`);
        continue;
      }
      await waitUntil(
        () => {
          if (isHisAjaxBusy()) return false;
          const btn = safeFindEl(map.btnChon);
          const qty = safeFindEl(map.soLuong);
          return (!btn || !btn.disabled) && (!qty || !qty.disabled);
        },
        { timeoutMs: Math.round(1200 * cfg.scale), settleMs: cfg.settle, abortCheck: () => rxAborted }
      );

      if (rxAborted) break;

      await fillQuickInput(map.soLuong, d.soLuong);
      await fillQuickInput(map.lieuLan, d.lieuLan);
      await fillQuickInput(map.soLan, d.soLan);
      await fillQuickInput(map.soNgay, d.soNgay);
      await fillQuickInput(map.cachDung, d.cachDung);
      await sleep(Math.round(140 * cfg.scale));

      let lieuDungInputEl = null;
      if (d.lieuDung) {
        lieuDungInputEl = resolveLieuDungTextInput(map.lieuDung);
        if (lieuDungInputEl) {
          setNativeValue(lieuDungInputEl, String(d.lieuDung), { blur: true });
          highlight(lieuDungInputEl);
        } else if (map.lieuDung) {
          await fillQuickInput(map.lieuDung, d.lieuDung);
        }
        await sleep(cfg.settle);
      }

      if (rxAborted) break;

      if (d.lieuDung && lieuDungInputEl && lieuDungInputEl.value !== String(d.lieuDung)) {
        setNativeValue(lieuDungInputEl, String(d.lieuDung), { blur: false });
        await sleep(50);
      }

      const prevDrugCount = capturePrescription({ map, silent: true })?.drugs?.length || 0;
      const btnChon = document.querySelector(map.btnChon);
      if (!btnChon) {
        failed.push(`Thuốc #${i + 1}: mất nút Chọn`);
        continue;
      }
      btnChon.click();
      highlight(btnChon, '#0ea5e9');
      success++;

      await waitForDrugCleared(map.thuoc, cfg.clearTimeout, map, prevDrugCount);
    }

    if (!rxAborted && loiDan && map.loiDan) {
      await fillQuickInput(map.loiDan, loiDan);
    }

    return { matchedFrame: true, success, skipped, total: drugs.length, failed, aborted: rxAborted };
  }

  function stopPrescription() {
    rxAborted = true;
    return { stopped: true };
  }
  // =========================================================================
  // 5B. ĐIỀN & QUÉT NGƯỢC CHỈ ĐỊNH DỊCH VỤ (CLS)
  // =========================================================================

  function normalizeServiceQty(raw) {
    const cleaned = String(raw || '').trim().replace(',', '.');
    if (!cleaned) return '';
    const num = Number(cleaned);
    if (!Number.isNaN(num) && num > 0) return String(num);
    return (cleaned.match(/[\d.]+/)?.[0] || cleaned).trim();
  }

  function detectServiceTableColumns(table) {
    const headerRow =
      table.querySelector('thead tr:last-child') ||
      table.querySelector('thead tr') ||
      table.querySelector('tr');
    if (!headerRow) return null;

    const headers = Array.from(headerRow.children).map((th) => normalize(th.textContent));
    const joined = headers.join(' | ');
    if (joined.includes('tên thuốc') || joined.includes('liều dùng') || joined.includes('cách dùng')) return null;

    const cols = {};
    headers.forEach((h, idx) => {
      if (!h) return;
      if (
        cols.dichVu === undefined &&
        (h === 'dịch vụ' || h.startsWith('dịch vụ') || h.includes('tên dịch vụ') || h.includes('thông tin chỉ định'))
      ) {
        cols.dichVu = idx;
      } else if (cols.chiTiet === undefined && (h === 'chi tiết' || h.includes('mô tả') || h.includes('chi tiết'))) {
        cols.chiTiet = idx;
      } else if (cols.doiTuong === undefined && h.includes('đối tượng')) {
        cols.doiTuong = idx;
      } else if (cols.soLuong === undefined && (h === 'sl' || h.includes('số lượng'))) {
        cols.soLuong = idx;
      } else if (cols.noiThucHien === undefined && (h.includes('nơi thực hiện') || h.includes('phòng thực hiện'))) {
        cols.noiThucHien = idx;
      }
    });

    const hasMeta = cols.doiTuong !== undefined || cols.noiThucHien !== undefined || cols.chiTiet !== undefined || cols.soLuong !== undefined;
    return cols.dichVu !== undefined && hasMeta ? { cols, headerRow } : null;
  }

  function captureServices({ map = {}, silent = false }) {
    let targetTable = null;
    let detected = null;

    if (map.svcTable) {
      try {
        const el = document.querySelector(map.svcTable);
        targetTable = el?.tagName === 'TABLE' ? el : el?.closest('table') || el?.querySelector('table');
        if (targetTable) detected = detectServiceTableColumns(targetTable);
      } catch {}
    }

    if (!targetTable || !detected) {
      const visibleTables = Array.from(document.querySelectorAll('table')).filter((t) => {
        if (!isVisible(t)) return false;
        if (t.closest('.select2-container, .select2-dropdown, #select2-drop')) return false;
        return true;
      });
      for (const tbl of visibleTables) {
        const info = detectServiceTableColumns(tbl);
        if (info) {
          targetTable = tbl;
          detected = info;
          break;
        }
      }
    }

    if (!targetTable || !detected) return { matchedFrame: false };

    const { cols, headerRow } = detected;
    const rows = targetTable.tBodies?.length
      ? Array.from(targetTable.tBodies).flatMap((tb) => Array.from(tb.rows))
      : Array.from(targetTable.querySelectorAll('tr')).filter((tr) => tr !== headerRow);

    const services = [];
    for (const tr of rows) {
      if (!isVisible(tr)) continue;
      const cells = Array.from(tr.cells);
      // Bỏ qua dòng tiêu đề nhóm (VD: "Chẩn đoán hình ảnh (1)", "Xét nghiệm (7)")
      if (cells.length <= cols.dichVu || cells.length < 3) continue;

      const rawDv = getCellText(cells[cols.dichVu]);
      const normDv = normalize(rawDv);
      if (!rawDv || normDv.includes('không có dữ liệu') || normDv.includes('tổng cộng') || normDv.includes('thời gian thực hiện')) {
        continue;
      }

      // Tách dạng "(23.0028.1370) Tổng phân tích tế bào máu..." -> mã + tên
      const m = rawDv.match(/^\(([^)]+)\)\s*(.*)$/);
      const dichVu = m ? m[1].trim() : rawDv;
      const tenDichVu = m && m[2] ? m[2].trim() : rawDv;

      const doiTuong = cols.doiTuong !== undefined ? getCellText(cells[cols.doiTuong]) : '';
      const chiTiet = cols.chiTiet !== undefined ? getCellText(cells[cols.chiTiet]) : '';
      const soLuong = cols.soLuong !== undefined ? normalizeServiceQty(getCellText(cells[cols.soLuong])) : '1';
      const noiThucHien = cols.noiThucHien !== undefined ? getCellText(cells[cols.noiThucHien]) : '';

      services.push({
        doiTuong,
        dichVu,
        tenDichVu,
        chiTiet,
        soLuong: soLuong || '1',
        noiThucHien
      });
    }

    if (!silent && services.length > 0) highlight(targetTable, '#2563eb', `Đã quét ${services.length} dịch vụ`);
    return { matchedFrame: true, services };
  }

  function findServiceRoomElement(map = {}) {
    if (map.noiThucHien) {
      const direct = safeFindEl(map.noiThucHien);
      if (direct) return direct;
    }
    const dvEl = safeFindEl(map.dichVu);
    if (!dvEl) return null;
    const dvVisual = findVisualElement(dvEl);
    if (!dvVisual || !isVisible(dvVisual)) return null;

    const dvRect = dvVisual.getBoundingClientRect();
    const dtEl = safeFindEl(map.doiTuong);
    const excludeOrigins = new Set([unwrapSelect2Origin(dvEl), dtEl ? unwrapSelect2Origin(dtEl) : null].filter(Boolean));

    const rowSelects = Array.from(document.querySelectorAll('select, .select2-container'))
      .map((node) => {
        const origin = unwrapSelect2Origin(node);
        const visual = findVisualElement(origin);
        return { origin, visual };
      })
      .filter(({ origin, visual }, idx, arr) => {
        if (!origin || !visual || excludeOrigins.has(origin) || !isVisible(visual)) return false;
        if (arr.findIndex((x) => x.origin === origin) !== idx) return false;
        const r = visual.getBoundingClientRect();
        return Math.abs(r.top - dvRect.top) <= 55 && r.left > dvRect.right - 10;
      })
      .sort((a, b) => a.visual.getBoundingClientRect().left - b.visual.getBoundingClientRect().left);

    return rowSelects[0]?.origin || null;
  }

  function findServiceTimeInput(map = {}, noiEl = null) {
    const dvEl = safeFindEl(map.dichVu);
    if (!dvEl) return null;
    const dvVisual = findVisualElement(dvEl);
    if (!dvVisual || !isVisible(dvVisual)) return null;
    const dvRect = dvVisual.getBoundingClientRect();

    const chiTietEl = safeFindEl(map.chiTiet);
    const soLuongEl = safeFindEl(map.soLuong);
    const noiVisual = noiEl ? findVisualElement(noiEl) : null;
    const noiRight = noiVisual && isVisible(noiVisual) ? noiVisual.getBoundingClientRect().right : dvRect.right;

    const inputs = Array.from(document.querySelectorAll('input')).filter((el) => {
      if (el.disabled || el.readOnly) return false;
      if (['hidden', 'button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'image'].includes((el.type || '').toLowerCase())) {
        return false;
      }
      if (el.classList.contains('select2-search__field') || el.classList.contains('select2-input')) return false;
      if (el === chiTietEl || el === soLuongEl || el === dvEl) return false;
      if (!isVisible(el)) return false;
      const r = el.getBoundingClientRect();
      return Math.abs(r.top - dvRect.top) <= 58 && r.left >= dvRect.right - 10;
    });

    if (!inputs.length) return null;

    const byTimeAttr = inputs.find((el) => {
      const meta = normViText(`${el.id || ''} ${el.name || ''} ${el.className || ''} ${el.placeholder || ''}`);
      return (
        el.required ||
        el.hasAttribute('required') ||
        /(thoi.?gian|ngay|date|time|tg.?thuc.?hien|calendar)/i.test(meta)
      );
    });
    if (byTimeAttr) return byTimeAttr;

    const rightOfRoom = inputs
      .filter((el) => el.getBoundingClientRect().left >= noiRight - 10)
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    return rightOfRoom[0] || inputs[inputs.length - 1] || null;
  }

  function formatNowHisDateTime() {
    const d = new Date();
    const p2 = (n) => String(n).padStart(2, '0');
    return `${p2(d.getHours())}:${p2(d.getMinutes())} ${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  async function ensureServiceTimeFilled(map = {}, noiEl = null) {
    const timeEl = findServiceTimeInput(map, noiEl);
    if (!timeEl) return false;

    if (!(timeEl.value || '').trim()) {
      timeEl.scrollIntoView({ block: 'nearest' });
      timeEl.focus();
      timeEl.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      timeEl.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
      timeEl.click();
      await sleep(180);

      if (!(timeEl.value || '').trim()) {
        setNativeValue(timeEl, formatNowHisDateTime(), { blur: false });
        await sleep(80);
      }

      // Đóng bảng lịch nếu đang mở để không che/nuốt cú bấm nút Chọn
      timeEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      timeEl.dispatchEvent(new Event('change', { bubbles: true }));
      timeEl.blur();
      document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      await sleep(120);

      if (!(timeEl.value || '').trim()) {
        setNativeValue(timeEl, formatNowHisDateTime(), { blur: true });
      }
    }

    return Boolean((timeEl.value || '').trim());
  }

  async function waitForServiceRoomReady(noiEl, timeoutMs = 1400) {
    if (!noiEl) return;
    const cfg = getSpeedCfg();
    const container = getSelect2Container(noiEl);
    const origin = noiEl.tagName === 'SELECT' ? noiEl : getSelect2Origin(container);
    await waitUntil(
      () => {
        if (isHisAjaxBusy()) return false;
        const curText = container ? getSelect2Text(container) : origin?.options?.[origin.selectedIndex]?.text || '';
        const optCount = origin?.tagName === 'SELECT' ? origin.options?.length || 0 : 0;
        return Boolean(curText.trim() || optCount > 1);
      },
      { timeoutMs: Math.round(timeoutMs * cfg.scale), settleMs: cfg.settle, abortCheck: () => rxAborted }
    );
  }

  async function waitForServiceCleared(dichVuSelector, timeoutMs = null, map = null, prevCount = -1) {
    const cfg = getSpeedCfg();
    const el = document.querySelector(dichVuSelector);
    if (!el) return false;
    const container = getSelect2Container(el);
    return waitUntil(
      () => {
        if (isHisAjaxBusy()) return false;
        const txt = container ? normalize(getSelect2Text(container)) : normalize(el.value);
        if (!txt || txt === 'dịch vụ' || txt === 'chọn dịch vụ') return true;
        if (map && prevCount >= 0) {
          const curCount = captureServices({ map, silent: true })?.services?.length || 0;
          if (curCount > prevCount) return true;
        }
        return false;
      },
      { timeoutMs: timeoutMs || cfg.clearTimeout, settleMs: cfg.settle, abortCheck: () => rxAborted }
    );
  }

  function isDuplicateService(svc, existingServices = []) {
    const code = normViText(svc?.dichVu);
    const name = normViText(svc?.tenDichVu);
    const detail = normViText(svc?.chiTiet);
    if (!code && !name) return false;
    return existingServices.some((ex) => {
      const exCode = normViText(ex?.dichVu);
      const exName = normViText(ex?.tenDichVu);
      const matched =
        (code && (code === exCode || code === exName)) ||
        (name && (name === exCode || name === exName)) ||
        (code.length >= 5 && (exCode.includes(code) || exName.includes(code)));
      if (!matched) return false;
      const exDetail = normViText(ex?.chiTiet);
      if (detail && exDetail && detail !== exDetail) return false;
      return true;
    });
  }

  async function fillServices({ map = {}, services = [], skipExisting = true, speed = 'normal' }) {
    setActiveSpeed(speed);
    const cfg = getSpeedCfg();
    const hasDv = Boolean(map.dichVu && document.querySelector(map.dichVu));
    const hasBtn = Boolean(map.btnChon && document.querySelector(map.btnChon));
    if (!hasDv || !hasBtn) return { matchedFrame: false };

    rxAborted = false;
    const existingServices = skipExisting ? captureServices({ map, silent: true })?.services || [] : [];
    let success = 0;
    let skipped = 0;
    const failed = [];

    for (let i = 0; i < services.length; i++) {
      if (rxAborted) break;
      const s = services[i];

      if (skipExisting && isDuplicateService(s, existingServices)) {
        skipped++;
        continue;
      }

      if (s.doiTuong && map.doiTuong) {
        const okDt = await selectHisDropdown(map.doiTuong, s.doiTuong, { skipIfMatched: true });
        if (!okDt) {
          failed.push(`DV #${i + 1}: không chọn được đối tượng "${s.doiTuong}"`);
          continue;
        }
        await waitForSelect2Settled(map.doiTuong, s.doiTuong, 800);
      }

      if (rxAborted) break;

      const okDv = await selectHisDropdown(map.dichVu, s.dichVu);
      if (!okDv) {
        failed.push(`DV #${i + 1}: không tìm thấy "${s.tenDichVu || s.dichVu}"`);
        continue;
      }
      await waitForSelect2Settled(map.dichVu, s.dichVu, 1000);

      if (rxAborted) break;

      const noiEl = findServiceRoomElement(map);
      if (s.noiThucHien && noiEl) {
        await waitForServiceRoomReady(noiEl, 1400);
      }

      if (s.chiTiet && map.chiTiet) {
        await fillQuickInput(map.chiTiet, s.chiTiet);
      }

      if (s.soLuong && map.soLuong) {
        const slEl = document.querySelector(map.soLuong);
        const curQty = normalizeServiceQty(slEl?.value);
        const targetQty = normalizeServiceQty(s.soLuong);
        if (targetQty && curQty !== targetQty) {
          await fillQuickInput(map.soLuong, targetQty);
        }
      }

      if (s.noiThucHien && noiEl) {
        await selectHisDropdown(noiEl, s.noiThucHien, { skipIfMatched: true });
        await waitForSelect2Settled(noiEl, s.noiThucHien, 700);

        // Chống trường hợp AJAX HIS nạp trễ ghi đè lại phòng mặc định (VD: RHM M01)
        const noiContainer = getSelect2Container(noiEl);
        const curNoiText = noiContainer
          ? getSelect2Text(noiContainer)
          : noiEl.options?.[noiEl.selectedIndex]?.text || '';
        if (!isDropdownTextMatched(curNoiText, s.noiThucHien)) {
          await selectHisDropdown(noiEl, s.noiThucHien, { skipIfMatched: false });
          await waitForSelect2Settled(noiEl, s.noiThucHien, 700);
        }
      }

      if (rxAborted) break;

      // Tự động kích hoạt & điền ô Thời gian thực hiện (bắt buộc trên HIS) trước khi bấm Chọn
      await ensureServiceTimeFilled(map, noiEl);

      const prevCount = captureServices({ map, silent: true })?.services?.length || 0;
      const btnChon = document.querySelector(map.btnChon);
      if (!btnChon) {
        failed.push(`DV #${i + 1}: mất nút Chọn`);
        continue;
      }

      btnChon.scrollIntoView({ block: 'nearest' });
      btnChon.focus();
      btnChon.click();

      let cleared = await waitForServiceCleared(map.dichVu, cfg.clearTimeout, map, prevCount);
      if (!cleared && !rxAborted) {
        const afterCount1 = captureServices({ map, silent: true })?.services?.length || 0;
        if (afterCount1 > prevCount) {
          cleared = true;
        } else {
          // Thử kích hoạt lại Thời gian thực hiện + bấm Chọn thêm 1 lần nếu bảng lịch vừa nuốt cú click
          await ensureServiceTimeFilled(map, noiEl);
          document.querySelector(map.btnChon)?.click();
          cleared = await waitForServiceCleared(map.dichVu, cfg.clearTimeout, map, prevCount);
        }
      }

      const afterCount = captureServices({ map, silent: true })?.services?.length || 0;
      if (cleared || afterCount > prevCount) {
        highlight(btnChon, '#2563eb');
        success++;
      } else {
        failed.push(`DV #${i + 1}: nút Chọn chưa đẩy được (kiểm tra Nơi/Thời gian thực hiện)`);
      }
    }

    return { matchedFrame: true, success, skipped, total: services.length, failed, aborted: rxAborted };
  }
  // =========================================================================
  // 6. BỘ MÁY ĐIỀN BIỂU MẪU & HOÀN TÁC
  // =========================================================================

  function isChoiceAlreadyMatched(el, effectiveType, val) {
    const parsed = parseSelect2Keyword(val);
    if (effectiveType === 'checkbox') {
      const shouldCheck = val === true || normalize(val) === 'true' || val === '1';
      return el.checked === shouldCheck;
    }
    if (effectiveType === 'radio') {
      const checked = getRadioGroup(el).find((r) => r.checked);
      if (!checked) return false;
      const t = normalize(val);
      return normalize(checked.value) === t || normalize(getRadioOptionLabel(checked)) === t;
    }
    if (effectiveType === 'select') {
      const opt = el.options?.[el.selectedIndex];
      if (!opt) return false;
      const curText = normalize(opt.text);
      const curVal = normalize(opt.value);
      return (
        curVal === parsed.rawNorm ||
        curText === parsed.rawNorm ||
        (Boolean(parsed.nameNorm) && curText === parsed.nameNorm)
      );
    }
    if (effectiveType === 'select2') {
      const container = getSelect2Container(el);
      if (!container || isMultiSelect2(el, container)) return false;
      const cur = normalize(getSelect2Text(container));
      if (!cur) return false;
      return (
        cur === parsed.rawNorm ||
        stripBrackets(cur) === parsed.rawPlain ||
        (Boolean(parsed.nameNorm) && (cur === parsed.nameNorm || stripBrackets(cur) === parsed.namePlain))
      );
    }
    return false;
  }

  async function fill({ fields = [], mode = 'skip' }) {
    const filledIndices = [];
    const skippedIndices = [];
    const fallbackIndices = [];
    const snapshot = [];

    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];
      const { type = 'text', value = '', delayMs = 0 } = field;
      if (!field.selector && !field.label) continue;

      const delay = Math.max(0, Number(delayMs) || 0);
      if (delay > 0) await sleep(delay);

      const found = await findElementWithWait(field, delay > 0 ? 2200 : 0);
      if (!found) continue;

      const { el, via } = found;
      const s2Container = getSelect2Container(el);
      const effectiveType =
        type === 'select' && s2Container
          ? 'select2'
          : type === 'select2' && !s2Container && el.tagName === 'SELECT'
          ? 'select'
          : type;

      const isSingleChoice =
        effectiveType === 'select' ||
        effectiveType === 'radio' ||
        effectiveType === 'checkbox' ||
        (effectiveType === 'select2' && !isMultiSelect2(el, s2Container));

      const alreadyFilled = isFieldFilled(el, effectiveType);

      if (isSingleChoice) {
        if (isChoiceAlreadyMatched(el, effectiveType, value)) {
          skippedIndices.push(i);
          continue;
        }
      } else {
        if (mode === 'skip' && alreadyFilled) {
          skippedIndices.push(i);
          continue;
        }
        if (mode === 'append' && alreadyFilled) {
          const canAppend =
            effectiveType === 'text' ||
            effectiveType === 'richtext' ||
            (effectiveType === 'select2' && isMultiSelect2(el, s2Container));
          if (!canAppend) {
            skippedIndices.push(i);
            continue;
          }
        }
      }

      const snapItem = { selector: field.selector, label: field.label, type: effectiveType };
      if (effectiveType === 'checkbox') snapItem.value = el.checked;
      else if (effectiveType === 'radio') {
        const prev = getRadioGroup(el).find((r) => r.checked);
        snapItem.value = prev ? prev.value : null;
      } else if (effectiveType === 'richtext') snapItem.value = getRichTextBody(el)?.innerHTML || '';
      else if (effectiveType === 'select2') snapItem.value = getSelect2Text(s2Container);
      else snapItem.value = el.value || '';
      snapshot.push(snapItem);

      let ok = false;
      if (effectiveType === 'select2') {
        const s2Mode = isSingleChoice ? 'overwrite' : mode;
        ok = await fillSelect2(el, value, s2Mode);
      } else if (effectiveType === 'select') {
        ok = fillStandardSelect(el, value);
      } else if (effectiveType === 'checkbox') {
        const shouldCheck = value === true || normalize(value) === 'true' || value === '1';
        if (el.checked !== shouldCheck) el.click();
        highlight(el);
        ok = true;
      } else if (effectiveType === 'radio') {
        ok = fillRadio(el, value);
      } else if (effectiveType === 'richtext') {
        ok = fillRichText(el, value, mode);
      } else {
        const nextVal = mode === 'append' && alreadyFilled ? `${el.value}\n${value}` : value;
        setNativeValue(el, nextVal);
        highlight(el);
        ok = true;
      }

      if (ok) {
        filledIndices.push(i);
        if (via === 'label') fallbackIndices.push(i);
      }
    }

    if (snapshot.length > 0) lastSnapshot = snapshot;
    return { filledIndices, skippedIndices, fallbackIndices };
  }

  async function undo() {
    if (!lastSnapshot.length) return { restored: 0 };
    let restored = 0;

    for (const item of lastSnapshot) {
      const found = findElement(item);
      if (!found) continue;
      const { el } = found;

      if (item.type === 'checkbox') {
        if (el.checked !== item.value) el.click();
        restored++;
      } else if (item.type === 'radio') {
        const group = getRadioGroup(el);
        if (item.value === null) group.forEach((r) => (r.checked = false));
        else group.find((r) => r.value === item.value)?.click();
        restored++;
      } else if (item.type === 'richtext') {
        const body = getRichTextBody(el);
        if (body) {
          body.innerHTML = item.value;
          body.dispatchEvent(new Event('input', { bubbles: true }));
          restored++;
        }
      } else if (item.type === 'select2') {
        const container = getSelect2Container(el);
        if (item.value) await fillSelect2(el, item.value, 'overwrite');
        else await clearSelect2Selection(container, isMultiSelect2(el, container));
        restored++;
      } else {
        setNativeValue(el, item.value || '');
        restored++;
      }
      highlight(el, '#f59e0b');
    }

    lastSnapshot = [];
    return { restored };
  }

  // =========================================================================
  // 7. CAPTURE FORM (HỖ TRỢ LOẠI TRỪ Ô ICD & KÊ ĐƠN), TEST & CLICK-TO-PICK
  // =========================================================================

  function captureForm(opts = {}) {
    const excludeSet = new Set();
    const excludeSelectors = Array.isArray(opts?.excludeSelectors) ? opts.excludeSelectors : [];

    excludeSelectors.forEach((sel) => {
      if (!sel) return;
      try {
        const el = document.querySelector(sel);
        if (!el) return;
        excludeSet.add(el);
        const s2 = getSelect2Container(el);
        if (s2) excludeSet.add(s2);
        const origin = getSelect2Origin(el);
        if (origin) excludeSet.add(origin);
      } catch {}
    });

    const fields = [];
    const visited = new Set();
    const visitedRadioGroups = new Set();

    const nodes = document.querySelectorAll(
      'input, textarea, select, [contenteditable="true"], .select2-container, iframe'
    );

    for (const node of nodes) {
      if (visited.has(node) || excludeSet.has(node)) continue;
      if (node.closest('#select2-drop') || (node.classList.contains('select2-search__field') && node.closest('.select2-container'))) {
        continue;
      }

      if (node.classList.contains('select2-container') || (node.tagName === 'SELECT' && getSelect2Container(node))) {
        const container = node.classList.contains('select2-container') ? node : getSelect2Container(node);
        const origin = node.tagName === 'SELECT' ? node : getSelect2Origin(container);
        if (container) visited.add(container);
        if (origin) visited.add(origin);
        if (excludeSet.has(container) || excludeSet.has(origin)) continue;
        if (!container || !isVisible(container)) continue;

        const val = getSelect2Text(container);
        if (!val) continue;
        const targetEl = origin || container;
        fields.push({ selector: generateSelector(targetEl, 'select2'), label: extractLabel(targetEl), type: 'select2', value: val, delayMs: 0 });
        continue;
      }

      if (node.isContentEditable || node.tagName === 'IFRAME') {
        const body = getRichTextBody(node);
        if (!body || !isVisible(node) || node.parentElement?.closest('[contenteditable="true"]')) continue;
        const val = body.innerText?.trim();
        if (!val) continue;
        visited.add(node);
        fields.push({ selector: generateSelector(node, 'richtext'), label: extractLabel(node), type: 'richtext', value: val, delayMs: 0 });
        continue;
      }

      if (!isVisible(node) || node.disabled || node.readOnly) continue;

      if (node.tagName === 'SELECT') {
        if (!node.value) continue;
        const text = node.options[node.selectedIndex]?.text?.trim() || node.value;
        visited.add(node);
        fields.push({ selector: generateSelector(node, 'select'), label: extractLabel(node), type: 'select', value: text, delayMs: 0 });
        continue;
      }

      if (node.tagName === 'INPUT' && node.type === 'checkbox') {
        if (!node.checked) continue;
        visited.add(node);
        fields.push({ selector: generateSelector(node, 'checkbox'), label: extractLabel(node), type: 'checkbox', value: 'true', delayMs: 0 });
        continue;
      }

      if (node.tagName === 'INPUT' && node.type === 'radio') {
        if (!node.checked) continue;
        const groupKey = node.name || generateSelector(node, 'radio');
        if (visitedRadioGroups.has(groupKey)) continue;
        visitedRadioGroups.add(groupKey);
        visited.add(node);
        fields.push({ selector: generateSelector(node, 'radio'), label: extractLabel(node), type: 'radio', value: getRadioOptionLabel(node) || node.value, delayMs: 0 });
        continue;
      }

      if (
        node.tagName === 'TEXTAREA' ||
        (node.tagName === 'INPUT' && !['hidden', 'button', 'submit', 'reset', 'file', 'image'].includes(node.type))
      ) {
        if (!node.value || !node.value.trim()) continue;
        visited.add(node);
        fields.push({ selector: generateSelector(node, 'text'), label: extractLabel(node), type: 'text', value: node.value, delayMs: 0 });
      }
    }

    return { fields };
  }

  function testField(field) {
    const found = findElement(field);
    if (!found) return { found: false };

    const { el, via } = found;
    const visualEl = field.type === 'select2' ? getSelect2Container(el) || el : el;
    visualEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const color = via === 'selector' ? '#0ea5e9' : '#f59e0b';
    const badge = via === 'selector' ? 'Khớp Selector' : 'Khớp Nhãn dự phòng';
    highlight(visualEl, color, badge);
    return { found: true, via };
  }

  function resolveTarget(rawEl) {
    if (!rawEl || rawEl.nodeType !== 1) return null;

    const s2Container = rawEl.closest('.select2-container');
    if (s2Container) {
      const targetEl = getSelect2Origin(s2Container) || s2Container;
      return { targetEl, highlightEl: s2Container, fieldType: 'select2', label: extractLabel(targetEl), currentValue: getSelect2Text(s2Container) };
    }

    const editable = rawEl.closest('[contenteditable="true"]');
    if (editable) {
      return { targetEl: editable, highlightEl: editable, fieldType: 'richtext', label: extractLabel(editable), currentValue: editable.innerText?.trim() || '' };
    }

    if (rawEl.tagName === 'IFRAME' && getRichTextBody(rawEl)) {
      return { targetEl: rawEl, highlightEl: rawEl, fieldType: 'richtext', label: extractLabel(rawEl), currentValue: getRichTextBody(rawEl)?.innerText?.trim() || '' };
    }

    let el = rawEl;
    const label = rawEl.closest('label');
    if (label?.htmlFor) {
      const linked = document.getElementById(label.htmlFor);
      if (linked) el = linked;
    }

    if (el.tagName === 'SELECT') {
      const container = getSelect2Container(el);
      if (container) {
        return { targetEl: el, highlightEl: container, fieldType: 'select2', label: extractLabel(el), currentValue: getSelect2Text(container) };
      }
      return { targetEl: el, highlightEl: el, fieldType: 'select', label: extractLabel(el), currentValue: el.options[el.selectedIndex]?.text?.trim() || el.value || '' };
    }

    if (el.tagName === 'INPUT' && el.type === 'checkbox') {
      return { targetEl: el, highlightEl: el, fieldType: 'checkbox', label: extractLabel(el), currentValue: el.checked ? 'true' : 'false' };
    }

    if (el.tagName === 'INPUT' && el.type === 'radio') {
      return { targetEl: el, highlightEl: el.closest('label') || el, fieldType: 'radio', label: extractLabel(el), currentValue: getRadioOptionLabel(el) || el.value };
    }

    if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['button', 'submit', 'reset', 'hidden'].includes(el.type))) {
      return { targetEl: el, highlightEl: el, fieldType: 'text', label: extractLabel(el), currentValue: el.value || '' };
    }

    const btn = rawEl.closest('button, input[type="button"], input[type="submit"], a.btn, [role="button"], .nav-link, [role="tab"]');
    if (btn) {
      return { targetEl: btn, highlightEl: btn, fieldType: 'click', label: cleanLabel(btn.textContent || btn.value), currentValue: '' };
    }

    const table = rawEl.closest('table');
    if (table) {
      return { targetEl: table, highlightEl: table, fieldType: 'table', label: 'Bảng dữ liệu', currentValue: '' };
    }

    return null;
  }

  function createPickerUI() {
    if (!pickStyleEl) {
      pickStyleEl = document.createElement('style');
      pickStyleEl.id = '__his_autofill_pick_style__';
      pickStyleEl.textContent =
        '* { cursor: crosshair !important; user-select: none !important; -webkit-user-select: none !important; }';
      (document.head || document.documentElement).appendChild(pickStyleEl);
    }

    if (overlayEl) return;

    overlayEl = document.createElement('div');
    Object.assign(overlayEl.style, {
      position: 'fixed',
      pointerEvents: 'none',
      zIndex: '2147483646',
      border: '2px solid #2563eb',
      background: 'rgba(37, 99, 235, 0.12)',
      borderRadius: '4px',
      display: 'none',
      transition: 'all 0.06s ease'
    });

    tooltipEl = document.createElement('div');
    Object.assign(tooltipEl.style, {
      position: 'fixed',
      pointerEvents: 'none',
      zIndex: '2147483647',
      background: '#0f172a',
      color: '#f8fafc',
      fontSize: '11px',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      padding: '3px 7px',
      borderRadius: '4px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
      whiteSpace: 'nowrap',
      maxWidth: '360px',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      display: 'none'
    });

    document.documentElement.append(overlayEl, tooltipEl);
  }

  function removePickerUI() {
    pickStyleEl?.remove();
    overlayEl?.remove();
    tooltipEl?.remove();
    pickStyleEl = null;
    overlayEl = null;
    tooltipEl = null;
  }

  function onPickerMouseMove(e) {
    const info = resolveTarget(e.target);
    currentPickedInfo = info;

    if (!info) {
      if (overlayEl) overlayEl.style.display = 'none';
      if (tooltipEl) tooltipEl.style.display = 'none';
      return;
    }

    const rect = info.highlightEl.getBoundingClientRect();
    const selector = generateSelector(info.targetEl, info.fieldType);
    info.selector = selector;

    overlayEl.style.display = 'block';
    overlayEl.style.top = `${rect.top}px`;
    overlayEl.style.left = `${rect.left}px`;
    overlayEl.style.width = `${rect.width}px`;
    overlayEl.style.height = `${rect.height}px`;

    const labelPreview = info.label ? ` · "${info.label}"` : '';
    const multiPrefix = pickerMulti ? `(#${multiPickCount + 1}) ` : '';
    tooltipEl.textContent = `${multiPrefix}[${info.fieldType.toUpperCase()}] ${selector}${labelPreview}`;
    tooltipEl.style.display = 'block';

    const topPos = rect.top > 26 ? rect.top - 24 : rect.bottom + 4;
    const leftPos = Math.max(4, Math.min(rect.left, window.innerWidth - 370));
    tooltipEl.style.top = `${topPos}px`;
    tooltipEl.style.left = `${leftPos}px`;
  }

  function onPickerBlockEvent(e) {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }

  function armClickSwallow() {
    const evts = ['mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'selectstart'];
    evts.forEach((ev) => window.addEventListener(ev, onPickerBlockEvent, true));
    setTimeout(() => {
      evts.forEach((ev) => window.removeEventListener(ev, onPickerBlockEvent, true));
    }, 400);
  }

  function onPickerPointerDown(e) {
    if (typeof e.button === 'number' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const now = Date.now();
    if (now - pickerHandledDownAt < 180) return;

    let rawTarget = e.target;
    if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      const under = document.elementFromPoint(e.clientX, e.clientY);
      if (under && under !== overlayEl && under !== tooltipEl) rawTarget = under;
    }

    const info = resolveTarget(rawTarget) || resolveTarget(e.target) || currentPickedInfo;
    if (!info) return;

    pickerHandledDownAt = now;

    let selector = info.selector || generateSelector(info.targetEl, info.fieldType);
    const parentTable = info.targetEl?.closest?.('table') || rawTarget?.closest?.('table');
    const tableSelector = parentTable ? generateSelector(parentTable, 'table') : '';
    const highlightTarget = info.highlightEl;
    const wasMulti = pickerMulti;

    if (wasMulti) {
      multiPickCount++;
      highlight(highlightTarget, '#10b981', `Đã chấm #${multiPickCount}`);
    } else {
      stopPicker();
      armClickSwallow();
      highlight(highlightTarget, '#0ea5e9');
    }

    selector = stabilizeSelector(selector, info.targetEl);
    try {
      const p = chrome.runtime.sendMessage({
        type: 'HIS_PICKER_RESULT',
        data: {
          selector,
          tableSelector,
          label: info.label || '',
          fieldType: info.fieldType,
          currentValue: info.currentValue || '',
          multi: wasMulti
        }
      });
      p?.catch?.(() => {});
    } catch {}
  }

  function onPickerKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      stopPicker();
      try {
        const p = chrome.runtime.sendMessage({ type: 'HIS_PICKER_CANCEL' });
        p?.catch?.(() => {});
      } catch {}
    }
  }

  function startPicker(opts = {}) {
    pickerMulti = Boolean(opts?.multi);
    multiPickCount = 0;
    pickerHandledDownAt = 0;
    if (isPicking) return { ok: true };
    isPicking = true;
    createPickerUI();
    document.documentElement.style.cursor = 'crosshair';

    window.addEventListener('mousemove', onPickerMouseMove, true);
    window.addEventListener('pointerdown', onPickerPointerDown, true);
    window.addEventListener('mousedown', onPickerPointerDown, true);
    window.addEventListener('pointerup', onPickerBlockEvent, true);
    window.addEventListener('mouseup', onPickerBlockEvent, true);
    window.addEventListener('click', onPickerBlockEvent, true);
    window.addEventListener('dblclick', onPickerBlockEvent, true);
    window.addEventListener('selectstart', onPickerBlockEvent, true);
    window.addEventListener('keydown', onPickerKeyDown, true);
    return { ok: true };
  }

  function stopPicker() {
    if (!isPicking) return { ok: true };
    isPicking = false;
    pickerMulti = false;
    multiPickCount = 0;
    currentPickedInfo = null;
    document.documentElement.style.cursor = '';

    window.removeEventListener('mousemove', onPickerMouseMove, true);
    window.removeEventListener('pointerdown', onPickerPointerDown, true);
    window.removeEventListener('mousedown', onPickerPointerDown, true);
    window.removeEventListener('pointerup', onPickerBlockEvent, true);
    window.removeEventListener('mouseup', onPickerBlockEvent, true);
    window.removeEventListener('click', onPickerBlockEvent, true);
    window.removeEventListener('dblclick', onPickerBlockEvent, true);
    window.removeEventListener('selectstart', onPickerBlockEvent, true);
    window.removeEventListener('keydown', onPickerKeyDown, true);
    removePickerUI();
    return { ok: true };
  }

  // =========================================================================
  // 8. NÚT TRÒN NỔI THÔNG MINH (CHỌN KHÔNG GIỚI HẠN, TÌM NHANH, NÉP MÉP)
  // =========================================================================

  let floatHost = null;
  let floatShadow = null;
  let floatRunning = false;
  let floatRunText = '';
  let floatOpen = false;
  let floatDragging = false;
  let floatHoverTimer = null;
  let floatIdleTimer = null;
  let floatIdle = false;
  let floatTempHidden = false;
  let floatSearchQuery = '';
  let floatPos = null;
  const LOCAL_THEME_KEY = 'his_af_local_theme';
  const FLOAT_POS_KEY = '__his_af_float_fab_pos__';
  const floatDarkMq = window.matchMedia('(prefers-color-scheme: dark)');
  let floatState = {
    enabled: false,
    combos: [],
    icdMapById: {},
    source: 'pinned',
    selectedIds: [],
    openMode: 'hover',
    layout: 'list',
    autoFade: true,
    theme: 'auto'
  };

  function isFloatDark() {
    if (floatState.theme === 'dark') return true;
    if (floatState.theme === 'light') return false;
    return floatDarkMq.matches;
  }

  function cancelFloatHoverClose() {
    if (floatHoverTimer) {
      clearTimeout(floatHoverTimer);
      floatHoverTimer = null;
    }
  }

  function scheduleFloatHoverClose(delayMs = 240) {
    cancelFloatHoverClose();
    floatHoverTimer = setTimeout(() => {
      floatHoverTimer = null;
      const searchEl = floatShadow?.getElementById('fSearch');
      if (searchEl && floatShadow.activeElement === searchEl) return;
      setFloatMenuOpen(false);
    }, delayMs);
  }

  function cancelFloatIdle() {
    if (floatIdleTimer) {
      clearTimeout(floatIdleTimer);
      floatIdleTimer = null;
    }
    if (floatIdle) {
      floatIdle = false;
      floatShadow?.getElementById('fWrap')?.classList.remove('is-idle');
    }
  }

  function scheduleFloatIdle(delayMs = 3800) {
    if (floatIdleTimer) {
      clearTimeout(floatIdleTimer);
      floatIdleTimer = null;
    }
    if (!floatState.autoFade || floatOpen || floatRunning || floatDragging) {
      if (floatIdle) {
        floatIdle = false;
        floatShadow?.getElementById('fWrap')?.classList.remove('is-idle');
      }
      return;
    }
    floatIdleTimer = setTimeout(() => {
      floatIdleTimer = null;
      if (floatState.autoFade && !floatOpen && !floatRunning && !floatDragging) {
        floatIdle = true;
        floatShadow?.getElementById('fWrap')?.classList.add('is-idle');
      }
    }, delayMs);
  }

  function loadFloatPos() {
    if (floatPos) return floatPos;
    const defTop = Math.max(80, Math.round(window.innerHeight * 0.42));
    try {
      const saved = JSON.parse(localStorage.getItem(FLOAT_POS_KEY) || 'null');
      if (
        saved &&
        (saved.side === 'left' || saved.side === 'right') &&
        typeof saved.offsetX === 'number' &&
        typeof saved.top === 'number'
      ) {
        floatPos = { side: saved.side, offsetX: saved.offsetX, top: saved.top };
        return floatPos;
      }
      if (saved && typeof saved.left === 'number' && typeof saved.top === 'number') {
        const side = saved.left + 20 > window.innerWidth / 2 ? 'right' : 'left';
        const offsetX =
          side === 'right'
            ? Math.max(6, window.innerWidth - saved.left - 40)
            : Math.max(6, saved.left);
        floatPos = { side, offsetX: Math.round(offsetX), top: Math.round(saved.top) };
        return floatPos;
      }
    } catch {}
    floatPos = { side: 'right', offsetX: 12, top: defTop };
    return floatPos;
  }

  function applyFloatHostPosition() {
    if (!floatHost || !floatHost.isConnected) return;
    const pos = loadFloatPos();
    const maxX = Math.max(6, window.innerWidth - 46);
    const maxT = Math.max(6, window.innerHeight - 46);
    const x = Math.max(6, Math.min(pos.offsetX, maxX));
    const y = Math.max(6, Math.min(pos.top, maxT));

    if (pos.side === 'right') {
      floatHost.style.left = 'auto';
      floatHost.style.right = `${Math.round(x)}px`;
    } else {
      floatHost.style.right = 'auto';
      floatHost.style.left = `${Math.round(x)}px`;
    }
    floatHost.style.top = `${Math.round(y)}px`;
  }

  function updateFloatMenuDirection() {
    if (!floatHost || !floatShadow) return;
    const wrap = floatShadow.querySelector('.wrap');
    if (!wrap) return;
    const rect = floatHost.getBoundingClientRect();
    const pos = loadFloatPos();
    const alignRight = rect.left + rect.width / 2 > window.innerWidth / 2;
    const openUp = rect.top + rect.height / 2 > window.innerHeight * 0.56;
    wrap.classList.toggle('dock-r', alignRight);
    wrap.classList.toggle('dock-l', !alignRight);
    wrap.classList.toggle('open-up', openUp);
    wrap.classList.toggle('open-dn', !openUp);
    wrap.classList.toggle('at-edge', pos.offsetX <= 22);
  }

  function setFloatMenuOpen(nextOpen) {
    const target = Boolean(nextOpen && !floatRunning && !floatDragging);
    floatOpen = target;
    if (!floatShadow) return;
    const wrap = floatShadow.querySelector('.wrap');
    const fab = floatShadow.getElementById('fFab');
    if (target) {
      cancelFloatIdle();
      updateFloatMenuDirection();
    } else {
      scheduleFloatIdle(3500);
    }
    wrap?.classList.toggle('is-open', target);
    fab?.classList.toggle('is-open', target);
  }

  function getFloatingDisplayCombos() {
    const allSorted = [...floatState.combos].sort(
      (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
    );
    const hotkeyMap = new Map();
    allSorted.slice(0, 5).forEach((c, idx) => hotkeyMap.set(c.id, idx + 1));

    let items = [];
    if (floatState.source === 'selected') {
      const byId = new Map(floatState.combos.map((c) => [c.id, c]));
      items = (floatState.selectedIds || []).map((id) => byId.get(id)).filter(Boolean);
    } else if (floatState.source === 'all') {
      items = allSorted;
    } else {
      const pinned = allSorted.filter((c) => c.pinned);
      items = pinned.length ? pinned : allSorted;
    }

    return { items, hotkeyMap };
  }

  function buildFloatItemsHtml(items, hotkeyMap, query = '') {
    const q = normViText(query);
    const tokens = q ? q.split(' ').filter(Boolean) : [];
    const filtered = tokens.length
      ? items.filter((c) => {
          const icd = floatState.icdMapById[c.icdId] || '';
          const hay = normViText(`${c.name} ${icd}`);
          return tokens.every((t) => hay.includes(t));
        })
      : items;

    if (!filtered.length) {
      if (tokens.length) return `<div class="empty">Không thấy kịch bản khớp "${escapeHtml(query)}"</div>`;
      if (floatState.source === 'selected') {
        return '<div class="empty">Chưa chọn kịch bản cho Thanh nổi — mở Cài đặt → Chung để chọn</div>';
      }
      return '<div class="empty">Chưa có kịch bản — mở Side Panel để tạo</div>';
    }

    return filtered
      .map((c, idx) => {
        const slot = hotkeyMap.get(c.id);
        const icd = floatState.icdMapById[c.icdId] || '';
        const keyBadge = slot
          ? `<span class="k is-hk">A${slot}</span>`
          : `<span class="k is-num">${idx + 1}</span>`;
        const tip = `${c.name}${icd ? ` (${icd})` : ''}${slot ? ` · Alt+${slot}` : ''}`;
        return `
          <button type="button" class="item" data-id="${escapeHtml(c.id)}" title="${escapeHtml(tip)}">
            ${keyBadge}
            <span class="name">${escapeHtml(c.name)}</span>
            ${icd ? `<span class="icd">${escapeHtml(icd)}</span>` : ''}
          </button>`;
      })
      .join('');
  }

  function renderFloatingBar() {
    if (window !== window.top) return;

    if (!floatState.enabled || floatTempHidden) {
      cancelFloatHoverClose();
      cancelFloatIdle();
      floatOpen = false;
      document.querySelectorAll('#__his_autofill_float_host__').forEach((n) => n.remove());
      floatHost = null;
      floatShadow = null;
      return;
    }

    if (!floatHost || !floatHost.isConnected) {
      document.querySelectorAll('#__his_autofill_float_host__').forEach((n) => n.remove());
      floatHost = document.createElement('div');
      floatHost.id = '__his_autofill_float_host__';
      Object.assign(floatHost.style, {
        position: 'fixed',
        width: '40px',
        height: '40px',
        zIndex: '2147483645'
      });

      floatShadow = floatHost.attachShadow({ mode: 'open' });
      document.documentElement.appendChild(floatHost);
      applyFloatHostPosition();
    } else {
      document.querySelectorAll('#__his_autofill_float_host__').forEach((n) => {
        if (n !== floatHost) n.remove();
      });
      applyFloatHostPosition();
    }

    const hostRect = floatHost.getBoundingClientRect();
    const pos = loadFloatPos();
    const alignRight = hostRect.left + hostRect.width / 2 > window.innerWidth / 2;
    const openUp = hostRect.top + hostRect.height / 2 > window.innerHeight * 0.56;

    const { items: displayCombos, hotkeyMap } = getFloatingDisplayCombos();
    const showSearch = displayCombos.length > 5;
    if (!showSearch) floatSearchQuery = '';
    const isGrid = floatState.layout === 'grid';

    const listHtml = buildFloatItemsHtml(displayCombos, hotkeyMap, floatSearchQuery);

    const darkClass = isFloatDark() ? ' dark' : '';
    const openClass = floatOpen && !floatRunning ? ' is-open' : '';
    const idleClass = floatIdle && floatState.autoFade && !floatOpen && !floatRunning ? ' is-idle' : '';
    const edgeClass = pos.offsetX <= 22 ? ' at-edge' : '';
    const gridClass = isGrid ? ' is-grid' : '';
    const posClass = `${alignRight ? ' dock-r' : ' dock-l'}${openUp ? ' open-up' : ' open-dn'}${edgeClass}`;
    const fabHint = floatRunning
      ? 'Đang chạy kịch bản...'
      : floatState.openMode === 'click'
      ? 'HIS Auto-Fill · Bấm để mở · Kéo để di chuyển · Chuột phải để tạm ẩn'
      : 'HIS Auto-Fill · Di chuột để mở · Kéo để di chuyển · Chuột phải để tạm ẩn';

    floatShadow.innerHTML = `
      <style>
        :host {
          all: initial;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
          font-variant-numeric: tabular-nums;
          -webkit-font-smoothing: antialiased;
        }
        .wrap {
          --bg: rgba(255, 255, 255, 0.97);
          --surface: #f8fafc;
          --input-bg: #f1f5f9;
          --hover: rgba(37, 99, 235, 0.09);
          --hover-neutral: rgba(15, 23, 42, 0.06);
          --border: rgba(15, 23, 42, 0.12);
          --text: #0f172a;
          --muted: #64748b;
          --faint: #94a3b8;
          --accent: #2563eb;
          --accent-hover: #1d4ed8;
          --accent-soft: rgba(37, 99, 235, 0.11);
          --accent-ring: rgba(37, 99, 235, 0.24);
          --danger: #dc2626;
          --shadow: 0 8px 24px rgba(15, 23, 42, 0.16), 0 2px 8px rgba(15, 23, 42, 0.08);
          --fab-shadow: 0 4px 14px rgba(37, 99, 235, 0.38), 0 2px 5px rgba(15, 23, 42, 0.16);

          position: relative;
          width: 40px;
          height: 40px;
          user-select: none;
        }
        .wrap.dark {
          --bg: rgba(15, 23, 42, 0.96);
          --surface: #111827;
          --input-bg: #1e293b;
          --hover: rgba(59, 130, 246, 0.18);
          --hover-neutral: rgba(255, 255, 255, 0.08);
          --border: rgba(255, 255, 255, 0.13);
          --text: #f1f5f9;
          --muted: #94a3b8;
          --faint: #64748b;
          --accent: #3b82f6;
          --accent-hover: #60a5fa;
          --accent-soft: rgba(59, 130, 246, 0.2);
          --accent-ring: rgba(59, 130, 246, 0.34);
          --danger: #ef4444;
          --shadow: 0 12px 32px rgba(0, 0, 0, 0.52), 0 2px 8px rgba(0, 0, 0, 0.32);
          --fab-shadow: 0 4px 16px rgba(37, 99, 235, 0.48), 0 2px 6px rgba(0, 0, 0, 0.42);
        }

        /* Nút tròn nổi 38x38px + Tự làm mờ & nép mép khi nghỉ */
        .fab {
          all: unset;
          position: relative;
          box-sizing: border-box;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
          background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
          color: #ffffff;
          border: 2px solid rgba(255, 255, 255, 0.85);
          box-shadow: var(--fab-shadow);
          transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease, box-shadow 0.14s ease, filter 0.14s ease;
        }
        .fab::after {
          content: '';
          position: absolute;
          inset: -8px;
          border-radius: 50%;
        }
        .wrap.dark .fab { border-color: rgba(255, 255, 255, 0.28); }
        .wrap.is-idle .fab { opacity: 0.4; }
        .wrap.is-idle.at-edge.dock-r .fab { transform: translateX(15px); }
        .wrap.is-idle.at-edge.dock-l .fab { transform: translateX(-15px); }
        .fab:hover { opacity: 1 !important; transform: scale(1.06) !important; filter: brightness(1.06); }
        .fab:active { cursor: grabbing; transform: scale(0.95) !important; }
        .fab.is-open { opacity: 1; box-shadow: 0 0 0 4px var(--accent-ring), var(--fab-shadow); }

        .spin-w {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255, 255, 255, 0.32);
          border-top-color: #ffffff;
          border-radius: 50%;
          animation: sp 0.7s linear infinite;
        }
        @keyframes sp { to { transform: rotate(360deg); } }

        /* Danh sách / Lưới bung mượt */
        .menu {
          position: absolute;
          width: 266px;
          max-width: calc(100vw - 24px);
          background: var(--bg);
          color: var(--text);
          border: 1px solid var(--border);
          border-radius: 12px;
          box-shadow: var(--shadow);
          backdrop-filter: blur(12px);
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transform: scale(0.96);
          transition: opacity 0.13s ease, transform 0.13s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.13s ease, width 0.14s ease;
        }
        .wrap.is-grid .menu { width: 392px; }
        .wrap.is-open .menu {
          opacity: 1;
          visibility: visible;
          pointer-events: auto;
          transform: scale(1);
        }
        .menu::before {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          height: 14px;
        }
        .open-dn .menu::before { top: -14px; }
        .open-up .menu::before { bottom: -14px; }

        .dock-r .menu { right: 0; }
        .dock-l .menu { left: 0; }
        .open-dn .menu { top: 46px; transform-origin: top right; }
        .open-up .menu { bottom: 46px; transform-origin: bottom right; }
        .dock-l.open-dn .menu { transform-origin: top left; }
        .dock-l.open-up .menu { transform-origin: bottom left; }

        .menu-inner { border-radius: 11px; overflow: hidden; }

        .menu-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          padding: 6px 6px 6px 10px;
          border-bottom: 1px solid var(--border);
          font-size: 11.5px;
          font-weight: 650;
          color: var(--muted);
        }
        .menu-head-l { display: inline-flex; align-items: center; gap: 5px; color: var(--text); min-width: 0; }
        .menu-head-ico { color: var(--accent); display: inline-flex; }
        .cnt-pill {
          font-size: 10px;
          font-weight: 600;
          padding: 0 5px;
          height: 16px;
          border-radius: 999px;
          background: var(--accent-soft);
          color: var(--accent);
          display: inline-flex;
          align-items: center;
        }
        .head-acts { display: inline-flex; align-items: center; gap: 2px; flex-shrink: 0; }
        .hbtn {
          all: unset;
          width: 24px;
          height: 24px;
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: var(--muted);
          transition: background 0.12s, color 0.12s;
        }
        .hbtn:hover { background: var(--hover-neutral); color: var(--text); }
        .hbtn.active { background: var(--accent-soft); color: var(--accent); }

        .search-bar {
          padding: 5px 6px 4px;
          border-bottom: 1px solid var(--border);
        }
        .search-inp {
          all: unset;
          box-sizing: border-box;
          width: 100%;
          height: 27px;
          padding: 0 9px;
          border-radius: 7px;
          background: var(--input-bg);
          color: var(--text);
          font-size: 12px;
          border: 1px solid transparent;
          transition: border-color 0.12s, background 0.12s;
        }
        .search-inp::placeholder { color: var(--faint); }
        .search-inp:focus { background: var(--bg); border-color: var(--accent); }

        .list {
          padding: 5px;
          display: flex;
          flex-direction: column;
          gap: 2px;
          max-height: min(350px, calc(100vh - 120px));
          overflow-y: auto;
        }
        .wrap.is-grid .list {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4px;
        }
        .list::-webkit-scrollbar { width: 4px; }
        .list::-webkit-scrollbar-thumb { background: var(--border); border-radius: 999px; }

        .item {
          all: unset;
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 6px 7px;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 500;
          line-height: 1.3;
          color: var(--text);
          border: 1px solid transparent;
          transition: background 0.12s, border-color 0.12s, color 0.12s, transform 0.08s;
        }
        .item:hover {
          background: var(--hover);
          border-color: var(--accent-ring);
          color: var(--accent);
        }
        .item:active { transform: scale(0.985); }
        .k {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 10px;
          font-weight: 700;
          min-width: 22px;
          height: 18px;
          border-radius: 5px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .k.is-hk {
          background: var(--accent-soft);
          color: var(--accent);
          border: 1px solid var(--accent-ring);
        }
        .k.is-num {
          background: var(--hover-neutral);
          color: var(--muted);
          font-weight: 600;
        }
        .item:hover .k { background: var(--accent); color: #fff; border-color: transparent; }
        .name {
          flex: 1;
          min-width: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .icd {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 9.5px;
          font-weight: 600;
          color: var(--muted);
          background: var(--hover-neutral);
          padding: 1px 4px;
          border-radius: 4px;
          flex-shrink: 0;
        }
        .wrap.is-grid .icd { display: none; }
        .empty {
          grid-column: 1 / -1;
          font-size: 11.5px;
          color: var(--muted);
          text-align: center;
          padding: 14px 10px;
          line-height: 1.45;
        }

        /* Thanh trạng thái gọn khi đang chạy kịch bản */
        .run-pill {
          position: absolute;
          top: 2px;
          height: 34px;
          padding: 0 6px 0 11px;
          border-radius: 999px;
          background: var(--bg);
          border: 1px solid var(--border);
          box-shadow: var(--shadow);
          display: inline-flex;
          align-items: center;
          gap: 8px;
          white-space: nowrap;
        }
        .dock-r .run-pill { right: 46px; }
        .dock-l .run-pill { left: 46px; }
        .run-msg {
          font-size: 11.5px;
          font-weight: 600;
          color: var(--accent);
          max-width: 190px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .stop {
          all: unset;
          cursor: pointer;
          padding: 4px 10px;
          border-radius: 999px;
          background: var(--danger);
          color: #fff;
          font-size: 11px;
          font-weight: 600;
        }
        .stop:hover { opacity: 0.9; }
      </style>

      <div class="wrap${darkClass}${posClass}${openClass}${idleClass}${gridClass}" id="fWrap">
        <button type="button" class="fab${openClass}" id="fFab" title="${escapeHtml(fabHint)}">
          ${
            floatRunning
              ? '<span class="spin-w"></span>'
              : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>'
          }
        </button>

        ${
          floatRunning
            ? `<div class="run-pill">
                 <span class="run-msg">${escapeHtml(floatRunText || 'Đang chạy...')}</span>
                 <button type="button" class="stop" id="fStop">Dừng</button>
               </div>`
            : `<div class="menu" id="fMenu">
                 <div class="menu-inner">
                   <div class="menu-head">
                     <span class="menu-head-l">
                       <span class="menu-head-ico"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></span>
                       <span>Chạy nhanh</span>
                       <span class="cnt-pill" id="fCount">${displayCombos.length}</span>
                     </span>
                     <div class="head-acts">
                       <button type="button" class="hbtn${isGrid ? ' active' : ''}" id="fToggleLayout" title="${isGrid ? 'Chuyển sang danh sách 1 cột' : 'Chuyển sang lưới 2 cột'}">
                         ${
                           isGrid
                             ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>'
                             : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'
                         }
                       </button>
                       <button type="button" class="hbtn" id="fTempHide" title="Tạm ẩn trên tab này tới khi F5">
                         <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>
                       </button>
                     </div>
                   </div>
                   ${
                     showSearch
                       ? `<div class="search-bar"><input type="text" class="search-inp" id="fSearch" placeholder="Tìm nhanh tên bệnh, mã ICD... (Enter chạy)" value="${escapeHtml(floatSearchQuery)}" /></div>`
                       : ''
                   }
                   <div class="list" id="fList">${listHtml}</div>
                 </div>
               </div>`
        }
      </div>
    `;
    window.HisTexts?.applyDom(floatShadow);

    const wrap = floatShadow.getElementById('fWrap');
    const fab = floatShadow.getElementById('fFab');
    const menu = floatShadow.getElementById('fMenu');
    const listEl = floatShadow.getElementById('fList');
    const searchEl = floatShadow.getElementById('fSearch');

    const bindFloatItemClicks = () => {
      listEl?.querySelectorAll('.item').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          cancelFloatHoverClose();
          setFloatMenuOpen(false);
          chrome.runtime.sendMessage({ type: 'HIS_RUN_COMBO', comboId: btn.dataset.id });
        });
      });
    };
    bindFloatItemClicks();

    const triggerTempHide = () => {
      floatTempHidden = true;
      renderFloatingBar();
      showToast('Đã tạm ẩn Thanh nổi trên tab này (F5 để hiện lại).', '#475569');
    };

    // Kiểu mở: Di chuột hoặc Bấm mới mở
    fab?.addEventListener('mouseenter', () => {
      cancelFloatIdle();
      if (floatRunning || floatDragging) return;
      if (floatState.openMode === 'hover') {
        cancelFloatHoverClose();
        setFloatMenuOpen(true);
      }
    });
    fab?.addEventListener('mouseleave', () => {
      if (!floatOpen && !floatDragging) scheduleFloatIdle(3500);
    });
    fab?.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerTempHide();
    });

    menu?.addEventListener('mouseenter', () => {
      cancelFloatHoverClose();
      cancelFloatIdle();
    });
    wrap?.addEventListener('mouseleave', () => {
      if (floatState.openMode === 'hover' && floatOpen && !floatDragging) {
        scheduleFloatHoverClose(240);
      } else if (!floatOpen && !floatDragging) {
        scheduleFloatIdle(3500);
      }
    });

    // Tìm nhanh trực tiếp ngay trong menu nổi (không dựng lại Shadow DOM)
    searchEl?.addEventListener('input', () => {
      floatSearchQuery = searchEl.value;
      if (listEl) {
        listEl.innerHTML = buildFloatItemsHtml(displayCombos, hotkeyMap, floatSearchQuery);
        window.HisTexts?.applyDom(listEl);
        bindFloatItemClicks();
      }
    });
    searchEl?.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        const first = listEl?.querySelector('.item');
        if (first) {
          e.preventDefault();
          first.click();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setFloatMenuOpen(false);
      }
    });

    // Đổi nhanh bố cục 1 cột / 2 cột ngay trên menu nổi
    floatShadow.getElementById('fToggleLayout')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      const nextLayout = floatState.layout === 'grid' ? 'list' : 'grid';
      floatState.layout = nextLayout;
      renderFloatingBar();
      try {
        const cur = await chrome.storage.local.get(STORAGE_KEYS.uiPrefs);
        const nextPrefs = { ...(cur[STORAGE_KEYS.uiPrefs] || {}), floatLayout: nextLayout };
        await chrome.storage.local.set({ [STORAGE_KEYS.uiPrefs]: nextPrefs });
      } catch {}
    });

    // Tạm ẩn 1 phiên tới khi F5
    floatShadow.getElementById('fTempHide')?.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerTempHide();
    });

    floatShadow.getElementById('fStop')?.addEventListener('click', (e) => {
      e.stopPropagation();
      chrome.runtime.sendMessage({ type: 'HIS_STOP_COMBO' });
    });

    // Kéo thả tự do (neo đúng mép gần nhất để không trôi khi đóng/mở Side Panel)
    fab?.addEventListener('pointerdown', (e) => {
      if (typeof e.button === 'number' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      cancelFloatIdle();

      const startX = e.clientX;
      const startY = e.clientY;
      const rect = floatHost.getBoundingClientRect();
      const offsetX = startX - rect.left;
      const offsetY = startY - rect.top;
      let moved = false;

      const onMove = (ev) => {
        if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 4) return;
        if (!moved) {
          moved = true;
          floatDragging = true;
          cancelFloatHoverClose();
          setFloatMenuOpen(false);
        }
        const left = Math.max(6, Math.min(ev.clientX - offsetX, window.innerWidth - 46));
        const top = Math.max(6, Math.min(ev.clientY - offsetY, window.innerHeight - 46));
        floatHost.style.right = 'auto';
        floatHost.style.left = `${Math.round(left)}px`;
        floatHost.style.top = `${Math.round(top)}px`;
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (moved) {
          floatDragging = false;
          const finalRect = floatHost.getBoundingClientRect();
          const side = finalRect.left + finalRect.width / 2 > window.innerWidth / 2 ? 'right' : 'left';
          const distEdge =
            side === 'right'
              ? Math.max(6, window.innerWidth - finalRect.right)
              : Math.max(6, finalRect.left);
          floatPos = {
            side,
            offsetX: distEdge <= 26 ? 10 : Math.round(distEdge),
            top: Math.max(6, Math.round(finalRect.top))
          };
          try {
            localStorage.setItem(FLOAT_POS_KEY, JSON.stringify(floatPos));
          } catch {}
          applyFloatHostPosition();
          updateFloatMenuDirection();
          scheduleFloatIdle(3500);
        } else if (!floatRunning) {
          cancelFloatHoverClose();
          setFloatMenuOpen(!floatOpen);
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    if (!floatOpen && !floatRunning) scheduleFloatIdle(3800);
  }

  function setFloatingRunning(running, text = '') {
    floatRunning = Boolean(running);
    floatRunText = text;
    if (floatRunning) {
      cancelFloatHoverClose();
      cancelFloatIdle();
      floatOpen = false;
    }
    if (floatState.enabled && !floatTempHidden) renderFloatingBar();
  }

  async function syncFloatingBarFromStorage() {
    if (window !== window.top) return;
    try {
      const data = await chrome.storage.local.get([
        STORAGE_KEYS.auth,
        STORAGE_KEYS.combos,
        STORAGE_KEYS.icdTemplates,
        STORAGE_KEYS.uiPrefs,
        LOCAL_THEME_KEY
      ]);
      const loggedIn = Boolean(data[STORAGE_KEYS.auth]?.uid);
      const prefs = data[STORAGE_KEYS.uiPrefs] || {};
      const icds = Array.isArray(data[STORAGE_KEYS.icdTemplates]) ? data[STORAGE_KEYS.icdTemplates] : [];
      const icdMapById = {};
      icds.forEach((x) => {
        if (x?.id && x.benhChinh) icdMapById[x.id] = String(x.benhChinh).trim();
      });

      floatState.combos = loggedIn && Array.isArray(data[STORAGE_KEYS.combos]) ? data[STORAGE_KEYS.combos] : [];
      floatState.icdMapById = icdMapById;
      floatState.enabled = loggedIn && Boolean(prefs.floatingBar);
      floatState.source = ['pinned', 'selected', 'all'].includes(prefs.floatSource) ? prefs.floatSource : 'pinned';
      floatState.selectedIds = Array.isArray(prefs.floatComboIds) ? prefs.floatComboIds : [];
      floatState.openMode = prefs.floatOpenMode === 'click' ? 'click' : 'hover';
      floatState.layout = prefs.floatLayout === 'grid' ? 'grid' : 'list';
      floatState.autoFade = prefs.floatAutoFade !== false;
      floatState.theme = data[LOCAL_THEME_KEY] || 'auto';
      renderFloatingBar();
    } catch {}
  }

  if (window === window.top) {
    syncFloatingBarFromStorage();
    const onFloatDarkChange = () => {
      if (floatState.theme === 'auto' && floatState.enabled) renderFloatingBar();
    };
    const onFloatStorageChange = (changes, area) => {
      if (area !== 'local') return;
      if (changes[STORAGE_KEYS.uiPrefs]?.newValue?.floatingBar && !changes[STORAGE_KEYS.uiPrefs]?.oldValue?.floatingBar) {
        floatTempHidden = false;
      }
      if (
        changes[STORAGE_KEYS.auth] ||
        changes[STORAGE_KEYS.combos] ||
        changes[STORAGE_KEYS.icdTemplates] ||
        changes[STORAGE_KEYS.uiPrefs] ||
        changes[LOCAL_THEME_KEY]
      ) {
        syncFloatingBarFromStorage();
      }
    };
    const onFloatOutsideDown = (e) => {
      if (!floatOpen || !floatHost) return;
      const path = e.composedPath ? e.composedPath() : [];
      if (e.target === floatHost || path.includes(floatHost)) return;
      cancelFloatHoverClose();
      setFloatMenuOpen(false);
    };
    const onFloatEsc = (e) => {
      if (e.key === 'Escape' && floatOpen) {
        cancelFloatHoverClose();
        setFloatMenuOpen(false);
      }
    };
    const onFloatResize = () => {
      if (floatState.enabled && !floatTempHidden && floatHost) {
        applyFloatHostPosition();
        if (floatOpen) updateFloatMenuDirection();
      }
    };

    floatDarkMq.addEventListener('change', onFloatDarkChange);
    chrome.storage.onChanged.addListener(onFloatStorageChange);
    document.addEventListener('pointerdown', onFloatOutsideDown, true);
    document.addEventListener('keydown', onFloatEsc, true);
    window.addEventListener('resize', onFloatResize);

    cleanupTasks.push(
      () => cancelFloatHoverClose(),
      () => cancelFloatIdle(),
      () => floatDarkMq.removeEventListener('change', onFloatDarkChange),
      () => chrome.storage.onChanged.removeListener(onFloatStorageChange),
      () => document.removeEventListener('pointerdown', onFloatOutsideDown, true),
      () => document.removeEventListener('keydown', onFloatEsc, true),
      () => window.removeEventListener('resize', onFloatResize)
    );
  }

  // =========================================================================
  // 9. PHÍM TẮT ALT + 1..5 (CHẠY ĐƯỢC CẢ KHI ĐÃ ĐÓNG SIDE PANEL)
  // =========================================================================

  const onHotkeyKeyDown = (e) => {
    if (isPicking || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const match = /^Digit([1-5])$/.exec(e.code);
    if (!match) return;

    e.preventDefault();
    e.stopPropagation();
    chrome.runtime.sendMessage({ type: 'HIS_RUN_COMBO', slotIndex: Number(match[1]) - 1 });
  };
  document.addEventListener('keydown', onHotkeyKeyDown, true);
  cleanupTasks.push(() => document.removeEventListener('keydown', onHotkeyKeyDown, true));
  // =========================================================================
  // 10. LIVE RECORDER XUYÊN TAB (TỰ GHI THAO TÁC KHÁM, MÃ BỆNH & KÊ ĐƠN)
  // =========================================================================

  let recState = { active: false, icdMap: {}, svcMap: {}, rxMap: {} };

  function matchesSelectorSafe(el, sel) {
    if (!el || !sel) return false;
    try {
      const target = document.querySelector(sel);
      if (!target) return false;
      if (el === target || target.contains(el)) return true;
      const s2 = getSelect2Container(target);
      if (s2 && (el === s2 || s2.contains(el))) return true;
      const origin = getSelect2Origin(target);
      if (origin && el === origin) return true;
    } catch {}
    return false;
  }

  function isReservedRecElement(el) {
    const reserved = [
	  recState.svcMap.doiTuong,
      recState.svcMap.dichVu,
      recState.svcMap.chiTiet,
      recState.svcMap.soLuong,
      recState.svcMap.noiThucHien,
      recState.svcMap.btnChon,
      recState.icdMap.benhChinh,
      recState.icdMap.benhPhu,
      recState.rxMap.kho,
      recState.rxMap.thuoc,
      recState.rxMap.soLuong,
      recState.rxMap.lieuLan,
      recState.rxMap.soLan,
      recState.rxMap.soNgay,
      recState.rxMap.lieuDung,
      recState.rxMap.cachDung,
      recState.rxMap.btnChon,
      recState.rxMap.loiDan
    ].filter(Boolean);
    return reserved.some((sel) => matchesSelectorSafe(el, sel));
  }

  function readQuickVal(sel) {
    if (!sel) return { value: '', label: '' };
    let el = null;
    try { el = document.querySelector(sel); } catch {}
    if (!el) return { value: '', label: '' };
    const s2 = getSelect2Container(el);
    if (s2) {
      const text = getSelect2Text(s2);
      return { value: text, label: text };
    }
    if (el.tagName === 'SELECT') {
      const txt = el.options[el.selectedIndex]?.text?.trim() || el.value || '';
      return { value: txt, label: txt };
    }
    const v = (el.value || '').trim();
    return { value: v, label: v };
  }

  function readIcdWithLabels(map) {
    const res = captureDiagnosis({ map });
    if (!res.matchedFrame) return null;
    const labels = {};
    [map.benhChinh, map.benhPhu].forEach((sel) => {
      if (!sel) return;
      const el = document.querySelector(sel);
      if (!el) return;
      const s2 = getSelect2Container(el);
      const items = s2 ? getSelect2Items(s2) : [];
      items.forEach((txt) => {
        const code = extractIcdToken(txt);
        if (code && txt.length > code.length) labels[code] = txt;
      });
    });
    return { benhChinh: res.benhChinh, benhPhu: res.benhPhu, labels };
  }

  function sendRecEvent(event) {
    try {
      chrome.runtime.sendMessage({ type: 'HIS_REC_EVENT', event });
    } catch {}
  }

  function onRecInputCommit(e) {
    if (!recState.active || isPicking) return;
    const raw = e.target;
    if (!raw || raw.nodeType !== 1) return;
    if (raw.closest('#__his_autofill_float_host__, #select2-drop') || raw.classList.contains('select2-search__field')) return;

    // 1. Nếu là ô Lời dặn
    if (matchesSelectorSafe(raw, recState.rxMap.loiDan)) {
      const val = (raw.value || raw.innerText || '').trim();
      if (val) sendRecEvent({ kind: 'loiDan', value: val });
      return;
    }

    // 2. Bỏ qua các ô ICD / Kê đơn (có bộ bắt riêng)
    if (isReservedRecElement(raw)) return;

    // 3. Ghi nhận ô Biểu mẫu chuẩn
    const info = resolveTarget(raw);
    if (!info || ['click', 'table'].includes(info.fieldType)) return;
    const val = String(info.currentValue || '').trim();
    if (!val && info.fieldType !== 'checkbox') return;

    const field = {
      selector: generateSelector(info.targetEl, info.fieldType),
      label: info.label || '',
      type: info.fieldType,
      value: val,
      delayMs: 0
    };
    sendRecEvent({ kind: 'field', field });
  }

  function onRecClickCapture(e) {
    if (!recState.active || isPicking) return;
    const target = e.target;
    if (!target || target.nodeType !== 1) return;
	// 0. Khi bác sĩ bấm nút "Chọn" trên khung Chỉ định dịch vụ -> chụp trước khi HIS xóa trắng
    if (recState.svcMap.btnChon && matchesSelectorSafe(target, recState.svcMap.btnChon)) {
      const dvInfo = readQuickVal(recState.svcMap.dichVu);
      if (!dvInfo.value) return;

      const mParen = dvInfo.value.match(/^\(([^)]+)\)\s*(.*)$/);
      const parts = dvInfo.value.split(/\s+[-–]\s+/);
      const codeCandidate = mParen
        ? mParen[1].trim()
        : parts.length > 1 && /^[\w./-]{3,24}$/.test(parts[0].trim())
        ? parts[0].trim()
        : dvInfo.value;
      const tenDv = mParen && mParen[2] ? mParen[2].trim() : dvInfo.label;

      const service = {
        doiTuong: readQuickVal(recState.svcMap.doiTuong).value,
        dichVu: codeCandidate,
        tenDichVu: tenDv,
        chiTiet: readQuickVal(recState.svcMap.chiTiet).value,
        soLuong: normalizeServiceQty(readQuickVal(recState.svcMap.soLuong).value) || '1',
        noiThucHien: readQuickVal(recState.svcMap.noiThucHien).value
      };

      sendRecEvent({ kind: 'service', service });
      showToast(`● Đã ghi dịch vụ: ${service.tenDichVu || service.dichVu}`, '#dc2626');
      return;
    }
    // 1. Khi bác sĩ bấm nút "Chọn" trên khung Kê đơn -> chụp nguyên dòng thuốc TRƯỚC khi HIS xóa trắng
    if (recState.rxMap.btnChon && matchesSelectorSafe(target, recState.rxMap.btnChon)) {
      const thuocInfo = readQuickVal(recState.rxMap.thuoc);
      if (!thuocInfo.value) return;

      // Ưu tiên tách mã thuốc nếu chuỗi có dạng "2024.567.246 - Tên thuốc"
      const parts = thuocInfo.value.split(/\s+[-–]\s+/);
      const codeCandidate = parts.length > 1 && /^[\w./-]{3,24}$/.test(parts[0].trim()) ? parts[0].trim() : thuocInfo.value;
      const khoRaw = readQuickVal(recState.rxMap.kho).value;
      const khoCode = khoRaw ? khoRaw.split(/\s+[-–]\s+/)[0].trim() : '';

      const drug = {
        kho: khoCode,
        thuoc: codeCandidate,
        tenThuoc: thuocInfo.label,
        soLuong: readQuickVal(recState.rxMap.soLuong).value,
        lieuLan: readQuickVal(recState.rxMap.lieuLan).value,
        soLan: readQuickVal(recState.rxMap.soLan).value,
        soNgay: readQuickVal(recState.rxMap.soNgay).value,
        lieuDung: readQuickVal(recState.rxMap.lieuDung).value,
        cachDung: readQuickVal(recState.rxMap.cachDung).value
      };

      sendRecEvent({ kind: 'drug', drug });
      showToast(`● Đã ghi thuốc: ${drug.thuoc}`, '#ef4444');
      return;
    }

    // 2. Khi chọn/xóa mục trong Select2 -> chờ 260ms rồi tự đồng bộ Mã bệnh (ICD10)
    const isS2Action = target.closest(
      '.select2-results__option, .select2-result-selectable, .select2-selection__choice__remove, .select2-selection__clear'
    );
    if (isS2Action && (recState.icdMap.benhChinh || recState.icdMap.benhPhu)) {
      setTimeout(() => {
        if (!recState.active) return;
        const icdSnap = readIcdWithLabels(recState.icdMap);
        if (icdSnap && (icdSnap.benhChinh || icdSnap.benhPhu)) {
          sendRecEvent({ kind: 'icd', ...icdSnap });
        }
      }, 260);
    }
  }

  function applyRecorderState(active) {
    if (active === recState.active) return;
    recState.active = active;
    if (active) {
      document.addEventListener('change', onRecInputCommit, true);
      document.addEventListener('focusout', onRecInputCommit, true);
      document.addEventListener('click', onRecClickCapture, true);
    } else {
      document.removeEventListener('change', onRecInputCommit, true);
      document.removeEventListener('focusout', onRecInputCommit, true);
      document.removeEventListener('click', onRecClickCapture, true);
    }
  }

  async function syncRecorderFromStorage() {
    try {
      const data = await chrome.storage.local.get([
        STORAGE_KEYS.recSession,
        STORAGE_KEYS.icdMap,
        STORAGE_KEYS.svcMap,
        STORAGE_KEYS.rxMap
      ]);
      recState.icdMap = data[STORAGE_KEYS.icdMap] || {};
      recState.svcMap = data[STORAGE_KEYS.svcMap] || {};
      recState.rxMap = data[STORAGE_KEYS.rxMap] || {};
      applyRecorderState(Boolean(data[STORAGE_KEYS.recSession]?.active));
      if (orderBtnLoggedIn) scanOrderAutomation();
    } catch {}
  }

  syncRecorderFromStorage();
  const onRecStorageChange = (changes, area) => {
    if (area !== 'local') return;
    if (changes[STORAGE_KEYS.recSession] || changes[STORAGE_KEYS.icdMap] || changes[STORAGE_KEYS.svcMap] || changes[STORAGE_KEYS.rxMap]) {
      syncRecorderFromStorage();
    }
  };
  chrome.storage.onChanged.addListener(onRecStorageChange);
  cleanupTasks.push(() => chrome.storage.onChanged.removeListener(onRecStorageChange));
  // =========================================================================
  // 11. AUTO-DETECT 1 CHẠM, CHỐNG RỚT SELECT2 & TỰ VÁ NGẦM (SELF-HEALING)
  // =========================================================================

  function normViText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[_\-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isEphemeralId(id) {
    if (!id) return true;
    return (
      /^\d+$/.test(id) ||
      /^(s2id_autogen|select2-.*-(container|result)|ui-id-|ember\d+|react-select-|radix-|headlessui-)/i.test(id) ||
      /[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id) ||
      /_\d{6,}$/.test(id)
    );
  }

  function unwrapSelect2Origin(el) {
    if (!el || el.nodeType !== 1) return el;
    const s2Box = el.closest?.('.select2-container');
    if (!s2Box) return el;

    if (s2Box.id && s2Box.id.startsWith('s2id_')) {
      const origin = document.getElementById(s2Box.id.slice(5));
      if (origin) return origin;
    }
    const prev = s2Box.previousElementSibling;
    if (prev && /^(SELECT|INPUT)$/.test(prev.tagName)) return prev;
    const next = s2Box.nextElementSibling;
    if (next && /^(SELECT|INPUT)$/.test(next.tagName)) return next;
    const inParent = s2Box.parentElement?.querySelector('select, input.select2-offscreen, input.select2-hidden-accessible');
    return inParent || el;
  }

  function findVisualElement(el) {
    if (!el) return null;
    if (el.id) {
      const s2v3 = document.getElementById(`s2id_${el.id}`);
      if (s2v3) return s2v3;
    }
    if (el.previousElementSibling?.classList?.contains('select2-container')) return el.previousElementSibling;
    if (el.nextElementSibling?.classList?.contains('select2-container')) return el.nextElementSibling;
    if (el.classList?.contains('select2-hidden-accessible') || el.classList?.contains('select2-offscreen')) {
      const siblingS2 = el.parentElement?.querySelector('.select2-container');
      if (siblingS2) return siblingS2;
    }
    return el;
  }

  function buildAutoSelector(rawEl) {
    const el = unwrapSelect2Origin(rawEl);
    if (!el || el.nodeType !== 1) return '';

    if (el.id && !isEphemeralId(el.id)) {
      const sel = `#${CSS.escape(el.id)}`;
      if (document.querySelectorAll(sel).length === 1) return sel;
    }
    const name = el.getAttribute('name');
    const tag = el.tagName.toLowerCase();
    if (name && !isEphemeralId(name)) {
      const sel = `${tag}[name="${CSS.escape(name)}"]`;
      if (document.querySelectorAll(sel).length === 1) return sel;
    }
    const stableAttrs = ['data-field', 'data-name', 'formcontrolname', 'ng-model', 'data-placeholder', 'placeholder', 'aria-label', 'data-target', 'href'];
    for (const attr of stableAttrs) {
      const val = el.getAttribute(attr);
      if (val && val !== '#' && val.length < 80) {
        const sel = `${tag}[${attr}="${CSS.escape(val)}"]`;
        if (document.querySelectorAll(sel).length === 1) return sel;
      }
    }

    const parts = [];
    let cur = el;
    let depth = 0;
    while (cur && cur.nodeType === 1 && cur !== document.body && depth < 6) {
      if (cur.id && !isEphemeralId(cur.id)) {
        parts.unshift(`#${CSS.escape(cur.id)}`);
        break;
      }
      let seg = cur.tagName.toLowerCase();
      const parent = cur.parentElement;
      if (parent) {
        const sameTag = Array.from(parent.children).filter((c) => c.tagName === cur.tagName);
        if (sameTag.length > 1) seg += `:nth-of-type(${sameTag.indexOf(cur) + 1})`;
      }
      parts.unshift(seg);
      cur = parent;
      depth++;
    }
    return parts.join(' > ');
  }

  function stabilizeSelector(sel, fallbackEl = null) {
    if (!sel && !fallbackEl) return '';
    try {
      const el = (sel ? document.querySelector(sel) : null) || fallbackEl;
      if (!el) return sel || '';
      const origin = unwrapSelect2Origin(el);
      const isFragile =
        !sel ||
        /#(s2id_autogen|select2-|ui-id-|ember\d+|react-select-|radix-|headlessui-)/i.test(sel) ||
        origin !== el ||
        (origin.id && isEphemeralId(origin.id) && sel === `#${CSS.escape(origin.id)}`);
      return isFragile ? buildAutoSelector(origin) || sel : sel;
    } catch {
      return sel || '';
    }
  }

  function extractContextLabel(el, visualEl) {
    const pieces = [];
    if (el.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (lbl) pieces.push(lbl.textContent);
    }
    const wrapLabel = el.closest('label');
    if (wrapLabel) pieces.push(wrapLabel.textContent);

    const ph =
      el.getAttribute('placeholder') ||
      el.getAttribute('data-placeholder') ||
      el.getAttribute('title') ||
      el.getAttribute('aria-label');
    if (ph) pieces.push(ph);

    if (visualEl && visualEl !== el) {
      const s2Ph =
        visualEl.querySelector('.select2-chosen, .select2-selection__placeholder, .select2-search__field')?.textContent ||
        visualEl.querySelector('.select2-search__field')?.getAttribute('placeholder');
      if (s2Ph) pieces.push(s2Ph);
    }

    const group = (visualEl || el).closest('.form-group, .input-group, .col, [class*="col-"], td');
    if (group) {
      const directLbl = group.querySelector('label, .control-label, .input-group-addon, .input-group-text');
      if (directLbl && !directLbl.contains(el)) pieces.push(directLbl.textContent);

      if (group.tagName === 'TD' && group.previousElementSibling && !group.previousElementSibling.querySelector('input, select, textarea, .select2-container')) {
        pieces.push(group.previousElementSibling.textContent);
      }
      const prevEl = group.previousElementSibling;
      if (
        prevEl &&
        !prevEl.querySelector('input, select, textarea, .select2-container') &&
        prevEl.textContent &&
        prevEl.textContent.trim().length <= 45
      ) {
        pieces.push(prevEl.textContent);
      }
    }

    return normViText(pieces.filter(Boolean).join(' | '));
  }

  function showAutoDetectBadges(highlights) {
    document.querySelectorAll('.__his_autodetect_box__').forEach((n) => n.remove());
    const nodes = [];

    highlights.forEach(({ visualEl, badgeText }) => {
      if (!visualEl) return;
      const rect = visualEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const box = document.createElement('div');
      box.className = '__his_autodetect_box__';
      box.style.cssText = [
        'position:fixed',
        `left:${Math.max(0, rect.left - 2)}px`,
        `top:${Math.max(0, rect.top - 2)}px`,
        `width:${rect.width + 4}px`,
        `height:${rect.height + 4}px`,
        'border:2px dashed #10b981',
        'background:rgba(16,185,129,0.08)',
        'border-radius:6px',
        'pointer-events:none',
        'z-index:2147483645',
        'box-sizing:border-box'
      ].join(';');

      const tag = document.createElement('span');
      tag.textContent = T(badgeText);
      tag.style.cssText = [
        'position:absolute',
        'top:-19px',
        'left:0',
        'background:#059669',
        'color:#fff',
        'font:600 11px/1.3 -apple-system,Segoe UI,sans-serif',
        'padding:2px 6px',
        'border-radius:4px',
        'white-space:nowrap',
        'box-shadow:0 2px 6px rgba(0,0,0,0.18)'
      ].join(';');

      box.appendChild(tag);
      document.documentElement.appendChild(box);
      nodes.push(box);
    });

    if (nodes.length) {
      setTimeout(() => nodes.forEach((n) => n.remove()), 6000);
    }
  }

  function autoDetectHisFields(opts = {}) {
    const FIELD_RULES = [
      {
        group: 'icd',
        key: 'benhChinh',
        badge: 'Bệnh chính',
        preferS2: true,
        exact: ['benh chinh', 'icd chinh', 'ma benh chinh', 'chan doan chinh', 'icd10 chinh'],
        keywords: ['benh chinh', 'benhchinh', 'icd chinh', 'icdchinh', 'icd10', 'chan doan chinh', 'ma benh'],
        reject: ['phu', 'kem theo', 'benh kem', 'thuoc', 'kho']
      },
      {
        group: 'icd',
        key: 'benhPhu',
        badge: 'Bệnh phụ',
        preferS2: true,
        exact: ['benh kem theo', 'benh phu', 'icd phu', 'icd kem theo', 'chan doan phu'],
        keywords: ['benh kem', 'benhkem', 'benh phu', 'benhphu', 'icd phu', 'icdphu', 'kem theo'],
        reject: ['benh chinh', 'thuoc', 'kho']
      },
      {
        group: 'rx',
        key: 'kho',
        badge: 'Kho thuốc',
        preferS2: true,
        exact: ['kho', 'kho thuoc', 'kho xuat', 'kho cap', 'chon kho', 'ma kho'],
        keywords: ['kho thuoc', 'kho xuat', 'kho cap', 'makho', 'khoid', 'kho id', 'kho duoc'],
        reject: ['khoa', 'khoang', 'kham', 'thuoc chinh', 'benh']
      },
      {
        group: 'rx',
        key: 'thuoc',
        badge: 'Ô Thuốc',
        preferS2: true,
        exact: ['thuoc', 'ten thuoc', 'chon thuoc', 'ma thuoc', 'thuoc vat tu', 'thuoc / vat tu', 'hoat chat'],
        keywords: ['ten thuoc', 'chon thuoc', 'ma thuoc', 'thuocid', 'thuoc id', 'hoat chat', 'duoc pham', 'tenthuoc', 'mathuoc', 'thuoc'],
        reject: ['loai thuoc', 'nhom thuoc', 'don thuoc', 'lieu dung', 'cach dung', 'kho thuoc', 'kho xuat', 'kho cap', 'ma kho', 'chon kho', 'quay thuoc', 'benh']
      },
	  {
        group: 'svc',
        key: 'dichVu',
        badge: 'Ô Dịch vụ',
        preferS2: true,
        exact: ['dich vu', 'ten dich vu', 'chon dich vu', 'ma dich vu'],
        keywords: ['dich vu', 'dichvu', 'ten dich vu', 'chon dich vu', 'ma dich vu', 'dichvuid'],
        reject: ['thuoc', 'kho', 'benh', 'nhom dich vu', 'loai dich vu', 'chi dinh mau']
      },
      {
        group: 'svc',
        key: 'chiTiet',
        badge: 'Mô tả chi tiết',
        preferS2: false,
        exact: ['mo ta chi tiet', 'chi tiet'],
        keywords: ['mo ta chi tiet', 'motachitiet', 'chi tiet dich vu'],
        reject: ['thuoc', 'lieu dung', 'cach dung', 'loi dan']
      },
      {
        group: 'svc',
        key: 'noiThucHien',
        badge: 'Nơi thực hiện',
        preferS2: true,
        exact: ['noi thuc hien', 'phong thuc hien'],
        keywords: ['noi thuc hien', 'noithuchien', 'phong thuc hien', 'phongthuchien'],
        reject: ['kho', 'thuoc', 'benh']
      },
      {
        group: 'rx',
        key: 'soLuong',
        badge: 'Số lượng',
        preferS2: false,
        exact: ['so luong', 'sl', 's luong', 'so luong ke'],
        keywords: ['so luong', 'soluong', 'sl', 'qty', 'quantity'],
        reject: ['so lan', 'so ngay', 'ton kho', 'con lai']
      },
      {
        group: 'rx',
        key: 'lieuLan',
        badge: 'Liều/lần',
        preferS2: false,
        exact: ['lieu/lan', 'lieu / lan', 'lieu lan', 'moi lan'],
        keywords: ['lieu/lan', 'lieu lan', 'lieulan', 'moi lan', 'sl/lan'],
        reject: ['lieu dung', 'so lan']
      },
      {
        group: 'rx',
        key: 'soLan',
        badge: 'Số lần',
        preferS2: false,
        exact: ['so lan', 'so lan/ngay', 'lan/ngay', 'so lan / ngay'],
        keywords: ['so lan', 'solan', 'lan/ngay', 'lan ngay'],
        reject: ['lieu/lan', 'so luong', 'so ngay']
      },
      {
        group: 'rx',
        key: 'soNgay',
        badge: 'Số ngày',
        preferS2: false,
        exact: ['so ngay', 'ngay dung', 'ngay'],
        keywords: ['so ngay', 'songay', 'ngay dung', 'ngay uong'],
        reject: ['ngay sinh', 'ngay kham', 'ngay vao', 'ngay ra', 'tai kham', 'lan/ngay']
      },
      {
        group: 'rx',
        key: 'lieuDung',
        badge: 'Liều dùng',
        preferS2: false,
        exact: ['lieu dung', 'lieu dung thuoc', 'huong dan dung'],
        keywords: ['lieu dung', 'lieudung', 'huong dan su dung', 'chi dan'],
        reject: ['lieu/lan', 'lieu lan', 'cach dung', 'lieu dung mau', 'lieudungmau', 'lieu dung m']
      },
      {
        group: 'rx',
        key: 'cachDung',
        badge: 'Cách dùng',
        preferS2: false,
        exact: ['cach dung', 'duong dung'],
        keywords: ['cach dung', 'cachdung', 'duong dung', 'duongdung'],
        reject: ['lieu dung']
      },
      {
        group: 'rx',
        key: 'loiDan',
        badge: 'Lời dặn',
        preferS2: false,
        exact: ['loi dan', 'loi dan bac si', 'dan do'],
        keywords: ['loi dan', 'loidan', 'dan do', 'ghi chu don', 'ghi chu toa'],
        reject: ['ly do', 'tien su', 'benh su']
      }
    ];

    const best = {};
    const recordBest = (group, key, entry) => {
      const mapKey = `${group}.${key}`;
      if (!best[mapKey] || entry.score > best[mapKey].score) best[mapKey] = entry;
    };

    const rawInputs = Array.from(document.querySelectorAll('input, select, textarea')).filter((el) => {
      if (el.disabled || el.readOnly) return false;
      if (el.tagName === 'INPUT' && ['hidden', 'button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'image'].includes((el.type || '').toLowerCase())) {
        if (!el.id || !document.getElementById(`s2id_${el.id}`)) return false;
      }
      if (el.classList.contains('select2-search__field') || el.classList.contains('select2-input')) return false;
      return isVisible(findVisualElement(el));
    });

    const candidates = rawInputs.map((el) => {
      const visualEl = findVisualElement(el);
      const isSelect2 = visualEl !== el || el.classList.contains('select2-hidden-accessible') || el.classList.contains('select2-offscreen');
      const label = extractContextLabel(el, visualEl);
      const attr = normViText(`${el.id || ''} ${el.getAttribute('name') || ''} ${el.getAttribute('ng-model') || ''} ${el.getAttribute('data-field') || ''}`);
      return { el, visualEl, isSelect2, label, attr, combined: `${label} ${attr}`.trim() };
    });

    candidates.forEach((c) => {
      if (!c.combined) return;
      FIELD_RULES.forEach((rule) => {
        if (rule.reject.some((rj) => c.combined.includes(rj))) return;

        let score = 0;
        const labelParts = c.label.split('|').map((s) => s.trim()).filter(Boolean);

        if (rule.exact.some((ex) => labelParts.some((lp) => lp === ex || lp.startsWith(`${ex}:`) || lp.startsWith(`${ex} (`)))) {
          score += 65;
        }
        for (const kw of rule.keywords) {
          const rxKw = kw.length <= 3 ? new RegExp(`(?:^|\\b)${kw}(?:\\b|$)`) : null;
          if (rxKw ? rxKw.test(c.label) : c.label.includes(kw)) {
            score += 40;
            break;
          }
        }
        for (const kw of rule.keywords) {
          const kwCompact = kw.replace(/\s+/g, '');
          if (c.attr.includes(kw) || c.attr.replace(/\s+/g, '').includes(kwCompact)) {
            score += 32;
            break;
          }
        }
        if (score <= 0) return;

        if (rule.preferS2 && (c.isSelect2 || c.el.tagName === 'SELECT')) score += 20;
        if (!rule.preferS2 && !c.isSelect2 && (c.el.tagName === 'INPUT' || c.el.tagName === 'TEXTAREA')) score += 12;
        if (rule.key === 'loiDan' && c.el.tagName === 'TEXTAREA') score += 15;
        if (rule.key === 'benhPhu' && c.el.multiple) score += 15;

        const selector = buildAutoSelector(c.el);
        if (!selector) return;

        recordBest(rule.group, rule.key, { selector, score, badge: rule.badge, visualEl: c.visualEl, el: c.el });
      });
    });

    // Ghép các ô chung tên (Đối tượng, Số lượng, Nút Chọn) theo vị trí gần nhất với Dịch vụ vs Thuốc
    const anchorSvcEl = best['svc.dichVu']?.visualEl || null;
    const anchorSvcRect = anchorSvcEl ? anchorSvcEl.getBoundingClientRect() : null;
    const anchorRxEl = best['rx.thuoc']?.visualEl || null;
    const anchorRxRect = anchorRxEl ? anchorRxEl.getBoundingClientRect() : null;

    // 1. Ô Đối tượng & Số lượng thuộc khung Chỉ định dịch vụ (nằm cùng hàng với Ô Dịch vụ)
    if (anchorSvcRect) {
      candidates.forEach((c) => {
        const r = c.visualEl.getBoundingClientRect();
        const dy = Math.abs(r.top - anchorSvcRect.top);
        if (dy > 90) return;

        // Ô Đối tượng nằm bên trái ô Dịch vụ (hoặc chứa chữ Bảo hiểm / Thu phí / Đối tượng)
        if (
          (c.isSelect2 || c.el.tagName === 'SELECT') &&
          c.el !== best['svc.dichVu']?.el &&
          c.el !== best['svc.noiThucHien']?.el &&
          (c.combined.includes('doi tuong') || c.combined.includes('bao hiem') || c.combined.includes('thu phi') || r.left < anchorSvcRect.left)
        ) {
          const score = 55 + (c.combined.includes('doi tuong') || c.combined.includes('bao hiem') ? 25 : 0) + Math.max(0, 20 - Math.round(dy / 4));
          const selector = buildAutoSelector(c.el);
          if (selector) recordBest('svc', 'doiTuong', { selector, score, badge: 'Đối tượng DV', visualEl: c.visualEl, el: c.el });
        }

        // Ô Số lượng nằm cùng hàng với ô Dịch vụ (thường ngay bên phải Mô tả chi tiết)
        const isQtyInput =
          !c.isSelect2 &&
          c.el.tagName === 'INPUT' &&
          (c.combined.includes('so luong') || c.combined.includes('soluong') || /(?:^|\b)sl(?:\b|$)/.test(c.combined) || /^\d+$/.test((c.el.value || '').trim()));
        if (isQtyInput && c.el !== best['svc.chiTiet']?.el && r.left > anchorSvcRect.left) {
          const distToSvc = Math.hypot(r.left - anchorSvcRect.left, dy * 3);
          const distToRx = anchorRxRect ? Math.hypot(r.left - anchorRxRect.left, Math.abs(r.top - anchorRxRect.top) * 3) : 99999;
          if (distToSvc < distToRx) {
            const selector = buildAutoSelector(c.el);
            if (selector) recordBest('svc', 'soLuong', { selector, score: 65, badge: 'SL Dịch vụ', visualEl: c.visualEl, el: c.el });
          }
        }
      });

      // Nếu rx.soLuong lỡ bắt nhầm ô SL của khung Dịch vụ, gỡ ra và chọn lại ô gần ô Thuốc hơn
      if (best['rx.soLuong'] && best['svc.soLuong'] && best['rx.soLuong'].el === best['svc.soLuong'].el) {
        delete best['rx.soLuong'];
        if (anchorRxRect) {
          candidates.forEach((c) => {
            if (c.el === best['svc.soLuong'].el || c.isSelect2 || c.el.tagName !== 'INPUT') return;
            if (!c.combined.includes('so luong') && !c.combined.includes('soluong') && !/(?:^|\b)sl(?:\b|$)/.test(c.combined)) return;
            const r = c.visualEl.getBoundingClientRect();
            const dy = Math.abs(r.top - anchorRxRect.top);
            if (dy < 110) {
              const selector = buildAutoSelector(c.el);
              if (selector) recordBest('rx', 'soLuong', { selector, score: 70 - Math.round(dy / 5), badge: 'Số lượng', visualEl: c.visualEl, el: c.el });
            }
          });
        }
      }
    }

    // 2. Nút "Chọn" riêng cho từng khung (Dịch vụ & Kê đơn) dựa theo khoảng cách gần nhất
    const buttons = Array.from(document.querySelectorAll('button, input[type="button"], input[type="submit"], a.btn, a[role="button"]')).filter((b) =>
      isVisible(b)
    );

    const matchChooseBtn = (anchorEl, anchorRect, otherRect, group, badgeText) => {
      if (!anchorEl || !anchorRect) return;
      buttons.forEach((btn) => {
        const txt = normViText(btn.textContent || btn.value || btn.getAttribute('title') || '');
        const attr = normViText(`${btn.id || ''} ${btn.className || ''}`);
        if (!txt && !attr) return;
        if (['huy', 'dong', 'xoa', 'in don', 'in toa', 'ket thuc', 'luu don', 'thoat', 'chi dinh mau'].some((rj) => txt.includes(rj))) return;

        let score = 0;
        if (['chon', 'them', 'them thuoc', '+ chon', '+ them'].includes(txt)) score += 60;
        else if (txt.includes('chon') || txt.includes('them thuoc')) score += 40;
        else if (attr.includes('btnchon') || attr.includes('themthuoc') || attr.includes('adddrug')) score += 45;
        if (score <= 0) return;

        const r = btn.getBoundingClientRect();
        const dy = Math.abs(r.top - anchorRect.top);
        const dist = Math.hypot(r.left - anchorRect.left, dy * 3);
        if (otherRect) {
          const otherDist = Math.hypot(r.left - otherRect.left, Math.abs(r.top - otherRect.top) * 3);
          if (otherDist < dist) return;
        }
        if (dy > 140) return;

        score += Math.max(0, Math.round((800 - dist) / 20));
        if (anchorEl.closest('form, .panel, .card, .modal, .tab-pane')?.contains(btn)) score += 18;

        const selector = buildAutoSelector(btn);
        if (selector) recordBest(group, 'btnChon', { selector, score, badge: badgeText, visualEl: btn, el: btn });
      });
    };

    matchChooseBtn(anchorSvcEl, anchorSvcRect, anchorRxRect, 'svc', 'Nút Chọn DV');
    matchChooseBtn(anchorRxEl, anchorRxRect, anchorSvcRect, 'rx', 'Nút Chọn Thuốc');

    // 3. Bảng Dịch vụ & Bảng Toa cấp
    const rxTableKeywords = ['ten thuoc', 'thuoc', 'so luong', 'sl', 'don vi', 'dvt', 'lieu dung', 'cach dung', 'so ngay', 'kho'];
    const svcTableKeywords = ['dich vu', 'chi tiet', 'doi tuong', 'so luong', 'noi thuc hien', 'trang thai'];
    Array.from(document.querySelectorAll('table')).forEach((tbl) => {
      if (!isVisible(tbl) || tbl.closest('.select2-container, .select2-dropdown, #select2-drop')) return;
      const headCells = Array.from(tbl.querySelectorAll('thead th, thead td, tr:first-child th'));
      if (!headCells.length) return;
      const headText = normViText(headCells.map((c) => c.textContent).join(' | '));

      let rxMatched = 0;
      rxTableKeywords.forEach((kw) => {
        const has = kw.length <= 3 ? new RegExp(`(?:^|\\b)${kw}(?:\\b|$)`).test(headText) : headText.includes(kw);
        if (has) rxMatched++;
      });
      if (rxMatched >= 2 && (headText.includes('thuoc') || headText.includes('duoc') || headText.includes('hoat chat'))) {
        const selector = buildAutoSelector(tbl);
        if (selector) recordBest('rx', 'rxTable', { selector, score: 40 + rxMatched * 15, badge: 'Bảng Toa cấp', visualEl: tbl, el: tbl });
        return;
      }

      let svcMatched = 0;
      svcTableKeywords.forEach((kw) => {
        if (headText.includes(kw)) svcMatched++;
      });
      if (svcMatched >= 2 && headText.includes('dich vu')) {
        const selector = buildAutoSelector(tbl);
        if (selector) recordBest('svc', 'svcTable', { selector, score: 45 + svcMatched * 15, badge: 'Bảng Dịch vụ', visualEl: tbl, el: tbl });
      }
    });
    // Nút tab Kê đơn
    const tabCandidates = Array.from(
      document.querySelectorAll('[role="tab"], .nav-tabs a, .nav-tabs button, .nav-pills a, ul.nav li a, .tab-header button, .tab-item')
    ).filter((t) => isVisible(t));

    tabCandidates.forEach((tabEl) => {
      const txt = normViText(tabEl.textContent || tabEl.getAttribute('title') || '');
      if (!txt || txt.length > 32) return;
      let score = 0;
      if (['ke don', 'ke don thuoc', 'don thuoc', 'toa thuoc', 'cap thuoc'].includes(txt)) score = 80;
      else if (txt.includes('ke don') || txt.includes('toa thuoc') || txt.includes('don thuoc')) score = 60;
      if (score <= 0) return;

      const selector = buildAutoSelector(tabEl);
      if (selector) recordBest('comboConfig', 'rxTabBtn', { selector, score, badge: 'Tab Kê đơn', visualEl: tabEl, el: tabEl });
    });

    const out = { icd: {}, svc: {}, rx: {}, comboConfig: {} };
    const highlights = [];

    Object.entries(best).forEach(([mapKey, info]) => {
      if (info.score < 35) return;
      const [group, key] = mapKey.split('.');
      out[group][key] = { selector: info.selector, score: info.score, badge: info.badge };
      highlights.push({ visualEl: info.visualEl, badgeText: info.badge });
    });

    if (highlights.length && !opts?.silent) showAutoDetectBadges(highlights);
    return { detected: out, foundCount: highlights.length };
  }

  function safeFindEl(sel) {
    if (!sel) return null;
    try {
      return document.querySelector(sel);
    } catch {
      return null;
    }
  }

  async function fillPrescriptionWithHeal(payload = {}) {
    const map = { ...(payload.map || {}) };
    const healedRxMap = {};

    if (!safeFindEl(map.thuoc) || !safeFindEl(map.btnChon)) {
      const det = autoDetectHisFields({ silent: true })?.detected?.rx || {};
      Object.entries(det).forEach(([k, info]) => {
        if (info?.selector && !safeFindEl(map[k])) {
          map[k] = info.selector;
          healedRxMap[k] = info.selector;
        }
      });
    }

    const res = await fillPrescription({ ...payload, map });
    if (res?.matchedFrame && Object.keys(healedRxMap).length) res.healedRxMap = healedRxMap;
    return res;
  }

  async function fillDiagnosisWithHeal(payload = {}) {
    const map = { ...(payload.map || {}) };
    const healedIcdMap = {};

    const needChinh = Boolean(payload.benhChinh) && !safeFindEl(map.benhChinh);
    const needPhu = Boolean(payload.benhPhu) && !safeFindEl(map.benhPhu);
    if (needChinh || needPhu) {
      const det = autoDetectHisFields({ silent: true })?.detected?.icd || {};
      Object.entries(det).forEach(([k, info]) => {
        if (info?.selector && !safeFindEl(map[k])) {
          map[k] = info.selector;
          healedIcdMap[k] = info.selector;
        }
      });
    }

    const res = await fillDiagnosis({ ...payload, map });
    if (res?.matchedFrame && Object.keys(healedIcdMap).length) res.healedIcdMap = healedIcdMap;
    return res;
  }

  async function fillServicesWithHeal(payload = {}) {
    const map = { ...(payload.map || {}) };
    const healedSvcMap = {};

    const needNoi =
      Array.isArray(payload.services) &&
      payload.services.some((s) => String(s?.noiThucHien || '').trim()) &&
      !safeFindEl(map.noiThucHien);

    if (!safeFindEl(map.dichVu) || !safeFindEl(map.btnChon) || needNoi) {
      const det = autoDetectHisFields({ silent: true })?.detected?.svc || {};
      Object.entries(det).forEach(([k, info]) => {
        if (info?.selector && !safeFindEl(map[k])) {
          map[k] = info.selector;
          healedSvcMap[k] = info.selector;
        }
      });
    }

    if (needNoi && !safeFindEl(map.noiThucHien) && safeFindEl(map.dichVu)) {
      const guessedNoi = findServiceRoomElement(map);
      if (guessedNoi) {
        const sel = buildAutoSelector(guessedNoi);
        if (sel) {
          map.noiThucHien = sel;
          healedSvcMap.noiThucHien = sel;
        }
      }
    }

    const res = await fillServices({ ...payload, map });
    if (res?.matchedFrame && Object.keys(healedSvcMap).length) res.healedSvcMap = healedSvcMap;
    return res;
  }

  // =========================================================================
  // 12. LẤY DIỄN BIẾN BỆNH TỪ Y LỆNH & TÁCH LÂM SÀNG / CLS (CHỐNG NHẦM CA)
  // =========================================================================

  function extractPatientIdentity() {
    const text = `${document.title || ''}\n${document.body?.innerText || ''}`;
    if (!text.trim()) return { code: '', name: '' };

    let code = '';
    let name = '';

    // 1. Tiêu đề Y lệnh (có hoặc không có dấu :, kể cả tách dòng):
    //    "Thông tin y lệnh ngoại trú 25041066 | ĐOÀN THỊ CHẤT, 12/02/1949..."
    const mOrder = text.match(
      /(?:thông tin y lệnh|y lệnh\s+(?:ngoại|nội)\s*trú)[^\d\n]{0,40}[\s:\-–]*(\d{5,14})\s*[|\-–]\s*([^,\n|]{2,60})/i
    );
    if (mOrder) {
      code = mOrder[1].trim();
      name = mOrder[2].replace(/\s+/g, ' ').trim();
    }

    // 2. Dạng tổng quát "25041066 | ĐOÀN THỊ CHẤT, 12/02/1949..."
    if (!code || !name) {
      const mPair = text.match(
        /(?:^|[\s:(\[])(\d{6,14})\s*\|\s*([^,\n|]{2,60}?)\s*,\s*(?:\d{1,2}\/\d{1,2}\/\d{4}|Nam|Nữ|Nu|\d{1,3}\s*(?:tuổi|tháng|ngày))/i
      );
      if (mPair) {
        if (!code) code = mPair[1].trim();
        if (!name) name = mPair[2].replace(/\s+/g, ' ').trim();
      }
    }

    // 3. Mã hồ sơ cạnh BHYT / Thu phí... trên thanh thông tin bệnh nhân
    if (!code) {
      const mCode =
        text.match(/(?:^|[\s:(\[])(\d{6,14})\s*\|\s*(?:BHYT|Thu phí|Viện phí|Yêu cầu|Miễn phí|Dịch vụ|Khám)/i) ||
        text.match(/(?:mã\s*(?:hs|ba|bn|hồ sơ|bệnh án|yt|người bệnh)|số\s*(?:vào viện|hs|ba))\s*[:#]?\s*(\d{5,14})/i);
      if (mCode) code = mCode[1].trim();
    }

    // 4. Họ tên trên thanh bên phải: "ĐOÀN THỊ CHẤT(77 tuổi)", "ĐỖ VĂN THẮNG | Nam | 51 tuổi"...
    if (!name) {
      const nameMatches = [
        text.match(/([^\n|,:]{2,60}?)\s*\|\s*(?:Nam|Nữ|Nu)\s*\|\s*\d{1,3}\s*(?:tuổi|tháng|ngày)/i),
        text.match(/([^\n|,:]{2,60}?)\s*\n\s*(?:Nam|Nữ|Nu)\s*\|\s*\d{1,3}\s*(?:tuổi|tháng|ngày)/i),
        text.match(/([^\n|,:()]{2,60}?)\s*[|(]\s*\d{1,3}\s*(?:tuổi|tháng|ngày)/i),
        text.match(/(?:họ\s*(?:và\s*)?tên|người bệnh|bệnh nhân)\s*:\s*([^\n|,]{2,60})/i)
      ];
      for (const m of nameMatches) {
        if (!m) continue;
        const cand = m[1].replace(/\s+/g, ' ').trim();
        if (cand && !/^(?:nam|nữ|nu)$/i.test(cand)) {
          name = cand;
          break;
        }
      }
    }

    const mBhyt = text.match(/\bBHYT\s*[:\-]?\s*([A-Z]{2}\d{13})\b/i) || text.match(/\b([A-Z]{2}\d{13})\b/);
    const bhyt = mBhyt ? mBhyt[1].toUpperCase() : '';

    const mDob =
      text.match(/,\s*(\d{1,2}\/\d{1,2}\/\d{4})\s*,\s*(?:Nam|Nữ|Nu|\d{1,3}\s*(?:tuổi|tháng|ngày))/i) ||
      text.match(/(?:ngày\s*sinh|năm\s*sinh|ns)\s*[:\-]?\s*(\d{1,2}\/\d{1,2}\/\d{4})/i);
    const dob = mDob ? mDob[1].trim() : '';

    return { code, name, bhyt, dob };
  }

  function cleanFieldHeadingText(raw) {
    return cleanLabel(
      String(raw || '')
        .replace(/(?:^|\s)(?:mẫu mới|chọn mẫu|mẫu cũ|lấy từ y lệnh)(?=\s|$)/gi, ' ')
        .replace(/\*/g, ' ')
    );
  }

  function getTextareaLabelInfo(ta) {
    if (!ta) return { text: '', labelEl: null, attrText: '' };

    const attrText = normViText(
      [
        ta.id,
        ta.getAttribute('name'),
        ta.getAttribute('ng-model'),
        ta.getAttribute('formcontrolname'),
        ta.getAttribute('data-field'),
        ta.getAttribute('placeholder'),
        ta.getAttribute('aria-label'),
        ta.getAttribute('title')
      ]
        .filter(Boolean)
        .join(' ')
    );

    const readTextWithoutButtons = (node) => {
      if (!node || node.nodeType !== 1) return '';
      const clone = node.cloneNode(true);
      clone
        .querySelectorAll('button, input, select, textarea, .select2-container, [data-his-af-inline], a.btn, [role="button"]')
        .forEach((n) => n.remove());
      return cleanFieldHeadingText(clone.textContent);
    };

    // 1. Nhãn gắn trực tiếp qua label[for]
    if (ta.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(ta.id)}"]`);
      const txt = readTextWithoutButtons(lbl);
      if (txt) return { text: txt, labelEl: lbl, attrText };
    }

    // 2. Leo lên tối đa 4 cấp cha; luôn kiểm tra nhãn liền kề trước khi ngắt cột nhiều textarea
    let cur = ta;
    for (let depth = 0; depth < 4 && cur.parentElement && cur.parentElement !== document.body; depth++) {
      let prev = cur.previousElementSibling;
      while (prev) {
        if (prev.matches?.('textarea, input, select') || prev.querySelector?.('textarea')) break;
        if (!/^(BUTTON|SCRIPT|STYLE)$/.test(prev.tagName)) {
          const txt = readTextWithoutButtons(prev);
          if (txt && txt.length <= 90) {
            const innerLbl =
              prev.querySelector('label, .control-label, .form-label, .field-label, span, b, strong') || prev;
            return { text: txt, labelEl: innerLbl, attrText };
          }
        }
        prev = prev.previousElementSibling;
      }

      const parent = cur.parentElement;
      if (parent.querySelectorAll('textarea').length > 1) break;

      const lbl = parent.querySelector('label, .control-label, .form-label, .field-label');
      if (lbl && !lbl.contains(ta)) {
        const txt = readTextWithoutButtons(lbl);
        if (txt && txt.length <= 90) return { text: txt, labelEl: lbl, attrText };
      }

      cur = parent;
    }

    // 3. Quét theo vị trí hình học: tìm dòng nhãn nằm sát ngay phía trên ô textarea (0..46px)
    if (isVisible(ta)) {
      const rect = ta.getBoundingClientRect();
      const scope = ta.closest('.card, .panel, .modal, form, td') || ta.parentElement?.parentElement || document.body;
      const labelCands = Array.from(scope.querySelectorAll('label, span, div, p, b, strong, h4, h5, h6'));
      let best = null;
      let bestDist = Infinity;

      for (const node of labelCands) {
        if (node.contains(ta) || node.closest('button, a.btn, [role="button"], [data-his-af-inline]')) continue;
        if (node.querySelector('textarea, input, select')) continue;
        if (!isVisible(node)) continue;
        const r = node.getBoundingClientRect();
        const dy = rect.top - r.bottom;
        if (dy < -6 || dy > 46) continue;
        if (r.right < rect.left - 10 || r.left > rect.right + 10) continue;

        const txt = readTextWithoutButtons(node);
        if (!txt || txt.length > 80) continue;
        const dist = Math.abs(dy) + Math.abs(r.left - rect.left) * 0.15;
        if (dist < bestDist) {
          bestDist = dist;
          best = { text: txt, labelEl: node, attrText };
        }
      }
      if (best) return best;
    }

    const fallback = cleanFieldHeadingText(extractLabel(ta));
    return { text: fallback, labelEl: null, attrText };
  }

  function findTextareaByLabelHints(
    exactHints = [],
    partialHints = [],
    rejectHints = [],
    { allowReadOnly = false, allowHidden = false } = {}
  ) {
    const allNodes = Array.from(document.querySelectorAll('textarea')).filter((el) => {
      if (!allowReadOnly && (el.disabled || el.readOnly)) return false;
      if (!allowHidden && !isVisible(el)) return false;
      return true;
    });

    const ordered = allowHidden
      ? [...allNodes.filter((el) => isVisible(el)), ...allNodes.filter((el) => !isVisible(el))]
      : allNodes;

    let partial = null;
    for (const el of ordered) {
      const info = getTextareaLabelInfo(el);
      const lbl = normViText(info.text);
      const attr = info.attrText || '';
      if (!lbl && !attr) continue;
      if (rejectHints.some((rj) => lbl.includes(rj))) continue;

      if (lbl && exactHints.some((ex) => lbl === ex || lbl.startsWith(`${ex} `))) {
        return { el, labelEl: info.labelEl, label: info.text };
      }
      if (!partial && partialHints.some((kw) => lbl.includes(kw) || attr.includes(kw.replace(/\s+/g, '')))) {
        partial = { el, labelEl: info.labelEl, label: info.text };
      }
    }
    return partial;
  }

  function findDischargeTargetFields() {
    const clinicalHit = findTextareaByLabelHints(
      ['dau hieu lam sang', 'qua trinh benh ly va dien bien lam sang'],
      ['dau hieu lam sang', 'tom tat dau hieu lam sang', 'dauhieulamsang'],
      ['xet nghiem', 'can lam sang']
    );
    const paraclinicalHit = findTextareaByLabelHints(
      ['ket qua xet nghiem, can lam sang', 'ket qua xet nghiem can lam sang', 'ket qua can lam sang'],
      ['ket qua xet nghiem', 'can lam sang', 'ketquaxetnghiem', 'canlamsang'],
      ['dien bien', 'phuong phap']
    );
    return {
      clinicalEl: clinicalHit?.el || null,
      clinicalLabelEl: clinicalHit?.labelEl || null,
      paraclinicalEl: paraclinicalHit?.el || null
    };
  }

  const DEFAULT_ORDER_BLOCKS = { intro: true, current: true, vitals: true, exam: true, cls: true };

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

  function parseOrderClinicalBlocks(clinicalRaw) {
    const text = String(clinicalRaw || '').replace(/\r\n?/g, '\n').trim();
    if (!text) {
      return {
        blocks: { intro: '', current: '', vitals: '', exam: '' },
        lines: [],
        lineBlocks: []
      };
    }

    const BP_RE =
      /(?:^|[\s,;.(•+–—/-])(?:ha|huyet\s*ap)\s*[:=]?\s*\d{2,3}\s*\/\s*\d{2,3}\b|\b\d{2,3}\s*\/\s*\d{2,3}\s*mmhg\b/i;
    const PULSE_RE =
      /(?:^|[\s,;.(•+–—/-])(?:mach\s*[:=]?\s*\d{2,3}\b|m\s*[:=]\s*\d{2,3}\s*(?:ck|l\/p|l\/ph|lan|nhip))/i;
    const EXTRA_VITAL_RE =
      /(?:^|[\s,;.(•+–—/-])(?:nhiet\s*do|nhip\s*tho|spo2|can\s*nang|chieu\s*cao|bmi|t\s*[:=]\s*3[5-9])\s*[:=]?\s*\d/i;
    const CURRENT_RE =
      /^(?:[*•+\-–—\d.)\s]*)(?:hien\s*tai|kham\s*hien\s*tai|tinh\s*trang\s*hien\s*tai|trieu\s*chung|lam\s*sang)\b/i;
    const EXAM_RE =
      /^(?:[*•+\-–—\d.)\s]*)(?:hoi\s*chung\s*nao|tim\b|phoi\b|bung\b|gan\b|lach\b|than\b|dau\s*hieu\s*than|cac\s*diem\s*nieu\s*quan|nieu\s*quan|tuan\s*hoan|ho\s*hap|tieu\s*hoa|tiet\s*nieu|than\s*kinh|co\s*xuong\s*khop|tai\s*mui\s*hong|rang\s*ham\s*mat|kham\s*(?:bo\s*phan|co\s*quan|toan\s*than)|da\s*niem\s*mac)/i;
    const VITAL_TOKEN_RE =
      /(?:(?:ha|huy[eế]t\s*[aá]p)\s*[:=]?\s*\d{2,3}\s*\/\s*\d{2,3}(?:\s*mmhg)?|\b\d{2,3}\s*\/\s*\d{2,3}\s*mmhg|(?:m[aạ]ch|(?:^|[\s,;.(•+–—/-])m)\s*[:=]?\s*\d{2,3}(?:\s*(?:ck|l[aầ]n|l|nh[iị]p)\s*\/\s*(?:ph[uú]t|ph|p))?)/gi;

    // Tách mượt nếu bác sĩ viết liền "Hiện tại:" hoặc "HA:" trên cùng một dòng
    const rawLines = text.split('\n').map((s) => s.trim()).filter(Boolean);
    const splitLines = [];
    for (const ln of rawLines) {
      const mCur = /([.;])\s+(Hi[eệ]n\s*t[aạ]i\s*[:\-–—])/i.exec(ln);
      const parts = mCur
        ? [ln.slice(0, mCur.index + 1).trim(), ln.slice(mCur.index + mCur[0].indexOf(mCur[2])).trim()]
        : [ln];
      for (const p of parts) {
        const mVit = /([.;])\s+((?:HA|Huy[eế]t\s*[aá]p|M[aạ]ch)\s*[:=]?\s*\d{2,3})/i.exec(p);
        if (mVit) {
          const p1 = p.slice(0, mVit.index + 1).trim();
          const p2 = p.slice(mVit.index + mVit[0].indexOf(mVit[2])).trim();
          if (p1) splitLines.push(p1);
          if (p2) splitLines.push(p2);
        } else if (p) {
          splitLines.push(p);
        }
      }
    }

    const lines = [];
    for (const ln of splitLines) {
      const n = normViText(ln);
      if (BP_RE.test(n) || PULSE_RE.test(n)) {
        VITAL_TOKEN_RE.lastIndex = 0;
        let lastEnd = -1;
        let m;
        while ((m = VITAL_TOKEN_RE.exec(ln)) !== null) {
          lastEnd = m.index + m[0].length;
        }
        if (lastEnd > 0) {
          const tail = ln.slice(lastEnd).trim();
          if (tail.length >= 8 && /^[.;,\-–—]?\s*[A-Za-zÀ-ỹ]/.test(tail)) {
            const nTail = normViText(tail);
            if (!/\b(nhiet|t\b|nhip tho|spo2|can nang|chieu cao|bmi)\b/.test(nTail)) {
              const head = ln.slice(0, lastEnd).replace(/[\s,;\-–—]+$/, '');
              const cleanTail = tail.replace(/^[.;,\-–—\s]+/, '').trim();
              if (head) lines.push(head);
              if (cleanTail) lines.push(cleanTail);
              continue;
            }
          }
        }
      }
      lines.push(ln);
    }

    let vitalsStart = -1;
    let vitalsEnd = -1;
    for (let i = 0; i < lines.length; i++) {
      const n = normViText(lines[i]);
      if (BP_RE.test(n) || PULSE_RE.test(n)) {
        if (vitalsStart < 0) {
          vitalsStart = i;
          vitalsEnd = i;
        } else if (i <= vitalsEnd + 2) {
          vitalsEnd = i;
        }
      } else if (vitalsStart >= 0 && i === vitalsEnd + 1 && EXTRA_VITAL_RE.test(n)) {
        vitalsEnd = i;
      }
    }

    let preExamEnd = vitalsStart >= 0 ? vitalsStart : lines.length;
    if (vitalsStart < 0) {
      for (let i = 1; i < lines.length; i++) {
        if (EXAM_RE.test(normViText(lines[i]))) {
          preExamEnd = i;
          break;
        }
      }
    }

    let curStart = -1;
    for (let i = 0; i < preExamEnd; i++) {
      if (CURRENT_RE.test(normViText(lines[i]))) {
        curStart = i;
        break;
      }
    }

    const lineBlocks = [];
    const buckets = { intro: [], current: [], vitals: [], exam: [] };
    for (let i = 0; i < lines.length; i++) {
      let blk = 'intro';
      if (vitalsStart >= 0 && i >= vitalsStart && i <= vitalsEnd) blk = 'vitals';
      else if (vitalsStart >= 0 && i > vitalsEnd) blk = 'exam';
      else if (vitalsStart < 0 && i >= preExamEnd) blk = 'exam';
      else if (curStart >= 0) blk = i >= curStart ? 'current' : 'intro';
      else blk = preExamEnd >= 2 && i > 0 ? 'current' : 'intro';

      lineBlocks.push(blk);
      buckets[blk].push(lines[i]);
    }

    return {
      blocks: {
        intro: buckets.intro.join('\n'),
        current: buckets.current.join('\n'),
        vitals: buckets.vitals.join('\n'),
        exam: buckets.exam.join('\n')
      },
      lines,
      lineBlocks
    };
  }

  function composeClinicalFromBlocks(blocksObj, selectedBlocks, fallbackRaw = '') {
    const sel = normalizeOrderBlocks(selectedBlocks);
    if (sel.intro && sel.current && sel.vitals && sel.exam && fallbackRaw) {
      return fallbackRaw;
    }
    const parts = [];
    if (sel.intro && blocksObj.intro) parts.push(blocksObj.intro);
    if (sel.current && blocksObj.current) parts.push(blocksObj.current);
    if (sel.vitals && blocksObj.vitals) parts.push(blocksObj.vitals);
    if (sel.exam && blocksObj.exam) parts.push(blocksObj.exam);
    return parts.join('\n').trim();
  }

  function splitOrderProgress(arg, opts = {}) {
    const rawText = typeof arg === 'object' && arg !== null ? arg.rawText : arg;
    const selBlocks =
      typeof arg === 'object' && arg !== null && arg.blocks
        ? normalizeOrderBlocks(arg.blocks)
        : opts?.blocks
        ? normalizeOrderBlocks(opts.blocks)
        : DEFAULT_ORDER_BLOCKS;
    const normalizedText = String(rawText || '').replace(/\r\n?/g, '\n').trim();
    if (!normalizedText) {
      return {
        clinical: '',
        clinicalRaw: '',
        paraclinical: '',
        blocks: { intro: '', current: '', vitals: '', exam: '' },
        lines: [],
        lineBlocks: []
      };
    }

    const CLS_LINE_RE =
      /^(?:[*•+–—\d.)\s]*)(?:(?:ket\s*qua|kq)\s*(?:xet\s*nghiem|can\s*lam\s*sang|xn|cls|cdha)\b|(?:can\s*lam\s*sang|cls)\s*(?:[:\-–—]|$)|(?:xet\s*nghiem|xn|cdha)\s*[:\-–—])/i;
    const INLINE_CLS_RE =
      /(?:^|\n|\.\s+|\s+)([*•+\-–—]*\s*(?:(?:k[eế]t\s*qu[aả]|kq)\s*(?:x[eé]t\s*nghi[eệ]m|c[aậ]n\s*l[aâ]m\s*s[aà]ng|xn|cls|c[đd]ha)\b|(?:c[aậ]n\s*l[aâ]m\s*s[aà]ng|cls|x[eé]t\s*nghi[eệ]m)\s*[:\-–—]))/i;

    const lines = normalizedText.split('\n');
    let clsLineIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (CLS_LINE_RE.test(normViText(lines[i]))) {
        clsLineIdx = i;
        break;
      }
    }

    let clinicalRaw = '';
    let paraclinical = '';

    if (clsLineIdx >= 0) {
      clinicalRaw = lines.slice(0, clsLineIdx).join('\n').trim();
      paraclinical = lines.slice(clsLineIdx).join('\n').trim();
    } else {
      const mInline = normalizedText.match(INLINE_CLS_RE);
      if (mInline && typeof mInline.index === 'number') {
        const cutAt = mInline.index + mInline[0].indexOf(mInline[1]);
        clinicalRaw = normalizedText.slice(0, cutAt).trim();
        paraclinical = normalizedText.slice(cutAt).trim();
      } else {
        clinicalRaw = normalizedText;
      }
    }

    const parsed = parseOrderClinicalBlocks(clinicalRaw);
    const clinical = composeClinicalFromBlocks(parsed.blocks, selBlocks, clinicalRaw);
    return {
      clinical,
      clinicalRaw,
      paraclinical,
      blocks: parsed.blocks,
      lines: parsed.lines,
      lineBlocks: parsed.lineBlocks
    };
  }

  function readOrderProgress(opts = {}) {
    const allowHidden = Boolean(opts?.includeHidden);
    const patient = extractPatientIdentity();
    const all = Array.from(document.querySelectorAll('textarea')).filter(
      (el) => allowHidden || isVisible(el)
    );
    const matched = [];

    for (const el of all) {
      const info = getTextareaLabelInfo(el);
      const lbl = normViText(info.text);
      const attr = info.attrText || '';
      if (['lam sang', 'xet nghiem', 'can lam sang', 'qua trinh'].some((rj) => lbl.includes(rj))) continue;

      const isOrderField =
        lbl === 'dien bien benh' ||
        lbl.startsWith('dien bien benh ') ||
        lbl.includes('dien bien benh') ||
        lbl === 'dien bien' ||
        attr.includes('dienbienbenh') ||
        attr.includes('dien bien benh');
      if (!isOrderField) continue;

      const text = (el.value || '').trim();
      matched.push({ el, text, visible: isVisible(el) });
    }

    const best =
      matched.find((m) => m.visible && m.text) ||
      matched.find((m) => m.text) ||
      matched.find((m) => m.visible) ||
      matched[0];

    if (!best) return { found: false, hasField: false, text: '', patient };
    return { found: Boolean(best.text), hasField: true, text: best.text, patient };
  }

  function fillFromOrderProgress({ clinical = '', paraclinical = '', appendSnapshot = false } = {}) {
    const { clinicalEl, paraclinicalEl } = findDischargeTargetFields();
    if (!clinicalEl && !paraclinicalEl) return { matchedFrame: false };

    const snap = [];
    let filledClinical = false;
    let filledParaclinical = false;

    if (clinicalEl && clinical) {
      snap.push({
        selector: generateSelector(clinicalEl, 'text'),
        label: getTextareaLabelInfo(clinicalEl).text || 'Dấu hiệu lâm sàng',
        type: 'text',
        value: clinicalEl.value || ''
      });
      setNativeValue(clinicalEl, clinical);
      highlight(clinicalEl, '#10b981', 'Đã đổ Lâm sàng');
      filledClinical = true;
    }

    if (paraclinicalEl && paraclinical) {
      snap.push({
        selector: generateSelector(paraclinicalEl, 'text'),
        label: getTextareaLabelInfo(paraclinicalEl).text || 'Kết quả xét nghiệm, cận lâm sàng',
        type: 'text',
        value: paraclinicalEl.value || ''
      });
      setNativeValue(paraclinicalEl, paraclinical);
      highlight(paraclinicalEl, '#0ea5e9', 'Đã đổ CLS');
      filledParaclinical = true;
    }

    if (snap.length > 0) {
      lastSnapshot = appendSnapshot && lastSnapshot.length ? [...lastSnapshot, ...snap] : snap;
    }

    return { matchedFrame: true, filledClinical, filledParaclinical };
  }

  // Tự ghi nhớ tạm Diễn biến bệnh vào phiên RAM khi bác sĩ mở/sửa trang Y lệnh
  let orderCacheTimer = null;
  let lastCachedOrderSig = '';

  function pushOrderCacheNow() {
    const res = readOrderProgress({ includeHidden: false });
    if (!res.found || !res.text) return;
    const patient = res.patient || { code: '', name: '' };
    if (!patient.code && !patient.name) return;

    const sig = `${patient.code}|${patient.name}|${res.text}`;
    if (sig === lastCachedOrderSig) return;
    lastCachedOrderSig = sig;

    try {
      const p = chrome.runtime.sendMessage({
        type: 'HIS_CACHE_ORDER_PROGRESS',
        patient,
        text: res.text,
        updatedAt: Date.now()
      });
      p?.catch?.(() => {});
    } catch {}
  }

  function scheduleOrderCache() {
    if (orderCacheTimer) clearTimeout(orderCacheTimer);
    orderCacheTimer = setTimeout(pushOrderCacheNow, 450);
  }

  // Nút kép "⚡ Lấy từ Y lệnh | ▾" (1 chạm theo khối đã phân quyền · ▾ chỉ Admin / tài khoản được cấp)
  let orderBtnLoggedIn = false;
  let orderBtnIsAdmin = false;
  let orderBtnAllowPicker = false;
  let orderBlocksPref = { ...DEFAULT_ORDER_BLOCKS };
  let orderDomTimer = null;
  let orderPopHost = null;

  function hasAnyOrderBlock(blocks = orderBlocksPref) {
    const b = normalizeOrderBlocks(blocks);
    return Boolean(b.intro || b.current || b.vitals || b.exam || b.cls);
  }

  function applyOrderAuthState(auth, prefs) {
    orderBtnLoggedIn = Boolean(auth?.uid);
    orderBtnIsAdmin = auth?.role === 'admin';
    orderBtnAllowPicker = orderBtnIsAdmin || Boolean(auth?.allowOrderPicker);
    orderBlocksPref = orderBtnIsAdmin
      ? normalizeOrderBlocks(prefs?.orderBlocks)
      : normalizeOrderBlocks(auth?.orderBlocks);
  }

  function formatOrderBlocksHint(blocks = orderBlocksPref) {
    const b = normalizeOrderBlocks(blocks);
    const names = [];
    if (b.intro) names.push('Đoạn đầu');
    if (b.current) names.push('Hiện tại');
    if (b.vitals) names.push('HA, mạch');
    if (b.exam) names.push('Khám');
    const clinPart = names.length === 4 ? 'Đủ Lâm sàng' : names.length ? names.join(' + ') : 'Không lấy Lâm sàng';
    return `${clinPart}${b.cls ? ' · + CLS' : ''}`;
  }

  function closeOrderPullMenu() {
    if (orderPopHost) {
      orderPopHost.remove();
      orderPopHost = null;
    }
  }

  function applyDirectOrderFill(clinicalText, clsText, patientTag = '') {
    closeOrderPullMenu();
    const res = fillFromOrderProgress({
      clinical: clinicalText || '',
      paraclinical: clsText || '',
      appendSnapshot: false
    });
    if (!res?.matchedFrame) {
      showToast('Không thấy ô "Dấu hiệu lâm sàng" hoặc "Kết quả xét nghiệm" trên màn hình này.', '#d97706');
      return;
    }
    const parts = [];
    if (res.filledClinical) parts.push('Lâm sàng');
    if (res.filledParaclinical) parts.push('CLS');
    const msg = parts.length
      ? `Đã lấy ${parts.join(' & ')} từ Y lệnh (${patientTag || 'bệnh nhân hiện tại'}).`
      : 'Không có nội dung mới để điền từ Y lệnh.';
    showToast(msg, parts.length ? '#059669' : '#d97706');
    try {
      chrome.runtime
        .sendMessage({ type: 'HIS_ORDER_PULL_STATUS', msg, state: parts.length ? 'ok' : 'warn', showUndo: parts.length > 0 })
        .catch(() => {});
    } catch {}
  }

  function openOrderPullMenu(anchorEl) {
    if (!anchorEl) return;
    if (orderPopHost) {
      closeOrderPullMenu();
      return;
    }

    const rect = anchorEl.getBoundingClientRect();
    const dark = isFloatDark();

    orderPopHost = document.createElement('div');
    orderPopHost.id = '__his_autofill_order_pop_host__';
    Object.assign(orderPopHost.style, {
      position: 'fixed',
      zIndex: '2147483646',
      left: `${Math.max(8, Math.min(rect.left, window.innerWidth - 360))}px`,
      top: `${Math.min(rect.bottom + 5, window.innerHeight - 80)}px`
    });
    const shadow = orderPopHost.attachShadow({ mode: 'open' });
    document.documentElement.appendChild(orderPopHost);

    const renderShell = (bodyHtml, footerHtml = '') => {
      shadow.innerHTML = `
        <style>
          :host {
            all: initial;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
            font-variant-numeric: tabular-nums;
            -webkit-font-smoothing: antialiased;
          }
          .pop {
            --bg: rgba(255, 255, 255, 0.98);
            --surface: #f8fafc;
            --hover: rgba(37, 99, 235, 0.1);
            --range: rgba(37, 99, 235, 0.12);
            --border: rgba(15, 23, 42, 0.12);
            --text: #0f172a;
            --muted: #64748b;
            --accent: #2563eb;
            --accent-soft: rgba(37, 99, 235, 0.12);
            --accent-ring: rgba(37, 99, 235, 0.3);
            --ok: #059669;
            --ok-soft: rgba(5, 150, 105, 0.12);
            --warn: #d97706;
            --shadow: 0 10px 28px rgba(15, 23, 42, 0.18), 0 2px 8px rgba(15, 23, 42, 0.08);
            width: 348px;
            max-width: calc(100vw - 16px);
            background: var(--bg);
            color: var(--text);
            border: 1px solid var(--border);
            border-radius: 11px;
            box-shadow: var(--shadow);
            backdrop-filter: blur(10px);
            overflow: hidden;
            user-select: none;
          }
          .pop.dark {
            --bg: rgba(15, 23, 42, 0.97);
            --surface: #111827;
            --hover: rgba(59, 130, 246, 0.2);
            --range: rgba(59, 130, 246, 0.18);
            --border: rgba(255, 255, 255, 0.14);
            --text: #f1f5f9;
            --muted: #94a3b8;
            --accent: #3b82f6;
            --accent-soft: rgba(59, 130, 246, 0.22);
            --accent-ring: rgba(59, 130, 246, 0.38);
            --ok: #34d399;
            --ok-soft: rgba(52, 211, 153, 0.16);
            --warn: #fbbf24;
            --shadow: 0 14px 36px rgba(0, 0, 0, 0.54), 0 2px 10px rgba(0, 0, 0, 0.32);
          }
          .head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 7px 8px 7px 11px;
            border-bottom: 1px solid var(--border);
            font-size: 11.5px;
            font-weight: 600;
          }
          .head-title {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            min-width: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .head-ico { color: var(--accent); display: inline-flex; flex-shrink: 0; }
          .xbtn {
            all: unset;
            width: 22px;
            height: 22px;
            border-radius: 6px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: var(--muted);
            cursor: pointer;
            flex-shrink: 0;
          }
          .xbtn:hover { background: var(--hover); color: var(--text); }
          .presets {
            display: flex;
            align-items: center;
            gap: 4px;
            padding: 6px 8px;
            border-bottom: 1px solid var(--border);
            background: var(--surface);
            flex-wrap: wrap;
          }
          .pbtn {
            all: unset;
            flex: 1 1 auto;
            text-align: center;
            padding: 4px 7px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
            color: var(--accent);
            background: var(--accent-soft);
            border: 1px solid transparent;
            white-space: nowrap;
            transition: background 0.12s, color 0.12s, border-color 0.12s;
          }
          .pbtn:hover { background: var(--accent); color: #fff; }
          .pbtn.dim { opacity: 0.45; }
          .hint-bar {
            padding: 5px 10px 3px;
            font-size: 10.5px;
            color: var(--muted);
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
          .lines {
            padding: 3px 6px 6px;
            display: flex;
            flex-direction: column;
            gap: 2px;
            max-height: 250px;
            overflow-y: auto;
          }
          .lines::-webkit-scrollbar { width: 4px; }
          .lines::-webkit-scrollbar-thumb { background: var(--border); border-radius: 999px; }
          .ln {
            all: unset;
            box-sizing: border-box;
            width: 100%;
            display: flex;
            align-items: flex-start;
            gap: 6px;
            padding: 5px 7px;
            border-radius: 7px;
            cursor: pointer;
            font-size: 11.5px;
            line-height: 1.35;
            color: var(--text);
            border: 1px solid transparent;
            transition: background 0.08s, border-color 0.08s;
          }
          .ln.in-range { background: var(--range); }
          .ln.is-target { border-color: var(--accent-ring); background: var(--accent-soft); }
          .num {
            min-width: 18px;
            height: 18px;
            border-radius: 5px;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 10px;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: rgba(100, 116, 139, 0.14);
            color: var(--muted);
            flex-shrink: 0;
            margin-top: 1px;
          }
          .ln.in-range .num { background: var(--accent); color: #fff; }
          .txt {
            flex: 1;
            min-width: 0;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            word-break: break-word;
          }
          .tag {
            font-size: 9.5px;
            font-weight: 600;
            padding: 1px 5px;
            border-radius: 4px;
            flex-shrink: 0;
            margin-top: 1px;
            background: rgba(100, 116, 139, 0.12);
            color: var(--muted);
          }
          .tag.t-intro { background: rgba(37, 99, 235, 0.12); color: var(--accent); }
          .tag.t-current { background: rgba(124, 58, 237, 0.12); color: #7c3aed; }
          .tag.t-vitals { background: var(--ok-soft); color: var(--ok); }
          .pop.dark .tag.t-current { color: #a78bfa; }
          .msg {
            padding: 16px 12px;
            text-align: center;
            font-size: 12px;
            color: var(--muted);
            line-height: 1.45;
          }
          .msg.warn { color: var(--warn); }
          .foot {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 6px 10px;
            border-top: 1px solid var(--border);
            background: var(--surface);
            font-size: 11px;
            color: var(--muted);
          }
          .chk-lbl {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            cursor: pointer;
            color: var(--text);
            font-weight: 500;
          }
          .chk-lbl input { accent-color: var(--accent); cursor: pointer; margin: 0; }
        </style>
        <div class="pop${dark ? ' dark' : ''}" id="opPop">
          ${bodyHtml}
          ${footerHtml}
        </div>
      `;
      shadow.getElementById('opClose')?.addEventListener('click', (e) => {
        e.stopPropagation();
        closeOrderPullMenu();
      });
      // Tự lật lên trên nếu popup bị tràn đáy màn hình
      requestAnimationFrame(() => {
        if (!orderPopHost) return;
        const popRect = orderPopHost.getBoundingClientRect();
        if (popRect.bottom > window.innerHeight - 8) {
          const aboveTop = Math.max(8, rect.top - popRect.height - 6);
          orderPopHost.style.top = `${Math.round(aboveTop)}px`;
        }
        if (popRect.right > window.innerWidth - 8) {
          orderPopHost.style.left = `${Math.max(8, Math.round(window.innerWidth - popRect.width - 8))}px`;
        }
      });
    };

    renderShell(
      `<div class="head">
         <span class="head-title"><span class="head-ico"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></span><span>Chọn đoạn lấy từ Y lệnh</span></span>
         <button type="button" class="xbtn" id="opClose" title="Đóng">✕</button>
       </div>
       <div class="msg">Đang đọc Y lệnh của bệnh nhân...</div>`
    );

    try {
      chrome.runtime.sendMessage({ type: 'HIS_PREVIEW_ORDER_PROGRESS' }, (resp) => {
        if (!orderPopHost) return;
        if (chrome.runtime.lastError || !resp?.ok) {
          const errTxt = resp?.msg || 'Chưa tìm thấy Y lệnh của bệnh nhân này.';
          renderShell(
            `<div class="head">
               <span class="head-title"><span class="head-ico"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></span><span>Lấy từ Y lệnh</span></span>
               <button type="button" class="xbtn" id="opClose" title="Đóng">✕</button>
             </div>
             <div class="msg warn">${escapeHtml(T(errTxt))}</div>`
          );
          return;
        }

        const blocks = resp.blocks || { intro: '', current: '', vitals: '', exam: '' };
        const lines = Array.isArray(resp.lines) ? resp.lines : [];
        const lineBlocks = Array.isArray(resp.lineBlocks) ? resp.lineBlocks : [];
        const hasCls = Boolean(resp.paraclinical);
        const defaultCls = resp.defaultBlocks ? resp.defaultBlocks.cls !== false : orderBlocksPref.cls !== false;
        const blockLabels = { intro: 'Đầu', current: 'Hiện tại', vitals: 'HA/Mạch', exam: 'Khám' };

        const presets = [
          {
            id: 'intro',
            label: 'Đoạn đầu',
            text: composeClinicalFromBlocks(blocks, { intro: true, current: false, vitals: false, exam: false })
          },
          {
            id: 'current',
            label: 'Đến Hiện tại',
            text: composeClinicalFromBlocks(blocks, { intro: true, current: true, vitals: false, exam: false })
          },
          {
            id: 'vitals',
            label: 'Đến HA, mạch',
            text: composeClinicalFromBlocks(blocks, { intro: true, current: true, vitals: true, exam: false })
          },
          {
            id: 'full',
            label: 'Đủ',
            text: resp.clinicalRaw || lines.join('\n')
          }
        ];

        const presetsHtml = presets
          .map(
            (p) =>
              `<button type="button" class="pbtn${p.text ? '' : ' dim'}" data-preset="${p.id}" title="${escapeHtml(
                p.text ? `Lấy nhanh: ${p.label}` : `Y lệnh không có mục ${p.label}`
              )}">${p.label}</button>`
          )
          .join('');

        const linesHtml = lines.length
          ? lines
              .map((ln, idx) => {
                const blk = lineBlocks[idx] || 'exam';
                return `<button type="button" class="ln" data-idx="${idx}" title="${escapeHtml(ln)}">
                  <span class="num">${idx + 1}</span>
                  <span class="txt">${escapeHtml(ln)}</span>
                  <span class="tag t-${blk}">${blockLabels[blk] || 'Khám'}</span>
                </button>`;
              })
              .join('')
          : '<div class="msg">Không có dòng lâm sàng (chỉ có phần CLS)</div>';

        const footHtml = `<div class="foot">
          ${
            hasCls
              ? `<label class="chk-lbl"><input type="checkbox" id="opClsChk" ${defaultCls ? 'checked' : ''} /><span>Kèm KQ xét nghiệm (CLS)</span></label>`
              : '<span>Chưa có mục KQ CLS</span>'
          }
          <span>${lines.length} dòng</span>
        </div>`;

        renderShell(
          `<div class="head">
             <span class="head-title" title="${escapeHtml(resp.patientTag || '')}"><span class="head-ico"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></span><span>${escapeHtml(resp.patientTag || 'Y lệnh')}</span></span>
             <button type="button" class="xbtn" id="opClose" title="Đóng">✕</button>
           </div>
           <div class="presets">${presetsHtml}</div>
           <div class="hint-bar"><span>Chạm 1 dòng để lấy từ đầu đến hết dòng đó</span></div>
           <div class="lines" id="opLines">${linesHtml}</div>`,
          footHtml
        );

        const getClsOut = () => {
          if (!hasCls) return '';
          const cb = shadow.getElementById('opClsChk');
          return !cb || cb.checked ? resp.paraclinical : '';
        };

        // 1. Nút chọn nhanh theo mốc chuẩn
        shadow.querySelectorAll('.pbtn').forEach((pb) => {
          pb.addEventListener('click', (e) => {
            e.stopPropagation();
            const foundP = presets.find((x) => x.id === pb.dataset.preset);
            const clin = foundP?.text || resp.clinicalRaw || '';
            applyDirectOrderFill(clin, getClsOut(), resp.patientTag);
          });
        });

        // 2. Chọn trực tiếp dòng dừng: hover tô xanh dòng 1..k, click đổ ngay 1..k
        const lineBtns = Array.from(shadow.querySelectorAll('.ln'));
        const clearHighlight = () => {
          lineBtns.forEach((b) => {
            b.classList.remove('in-range', 'is-target');
          });
        };
        lineBtns.forEach((lb, idx) => {
          lb.addEventListener('mouseenter', () => {
            lineBtns.forEach((b, j) => {
              b.classList.toggle('in-range', j <= idx);
              b.classList.toggle('is-target', j === idx);
            });
          });
          lb.addEventListener('click', (e) => {
            e.stopPropagation();
            const clin = lines.slice(0, idx + 1).join('\n');
            applyDirectOrderFill(clin, getClsOut(), resp.patientTag);
          });
        });
        shadow.getElementById('opLines')?.addEventListener('mouseleave', clearHighlight);
        window.HisTexts?.applyDom(shadow);
      });
    } catch {
      closeOrderPullMenu();
    }
  }

  function syncInlineOrderButtonHint() {
    const hint = orderBtnAllowPicker
      ? `Lấy từ Y lệnh (${formatOrderBlocksHint(orderBlocksPref)}) · Chuột phải hoặc bấm ▾ để chọn dòng`
      : `Lấy từ Y lệnh (${formatOrderBlocksHint(orderBlocksPref)})`;
    document.querySelectorAll('[data-his-af-inline="order-pull"]').forEach((btn) => {
      btn.title = T(hint);
    });
    document.querySelectorAll('[data-his-af-btn="order-caret"]').forEach((caret) => {
      caret.style.display = orderBtnAllowPicker ? 'inline-flex' : 'none';
    });
    if (!orderBtnAllowPicker) closeOrderPullMenu();
  }

  function ensureInlineOrderPullButton() {
    const canShow = orderBtnLoggedIn && (orderBtnIsAdmin || hasAnyOrderBlock(orderBlocksPref) || orderBtnAllowPicker);
    document.querySelectorAll('[data-his-af-inline="order-pull"], [data-his-af-inline="order-pull-group"]').forEach((el) => {
      if (!canShow) el.remove();
    });
    if (!canShow) {
      document.querySelectorAll('[data-his-order-btn-mounted="1"]').forEach((ta) => {
        delete ta.dataset.hisOrderBtnMounted;
      });
      closeOrderPullMenu();
      return;
    }

    const { clinicalEl, clinicalLabelEl } = findDischargeTargetFields();
    if (!clinicalEl) return;
    if (
      clinicalEl.dataset.hisOrderBtnMounted === '1' &&
      document.querySelector('[data-his-af-inline="order-pull-group"]')
    ) {
      syncInlineOrderButtonHint();
      return;
    }

    const group = document.createElement('span');
    group.dataset.hisAfInline = 'order-pull-group';
    Object.assign(group.style, {
      display: 'inline-flex',
      alignItems: 'stretch',
      marginLeft: clinicalLabelEl ? '8px' : '0',
      marginBottom: clinicalLabelEl ? '0' : '4px',
      borderRadius: '5px',
      overflow: 'hidden',
      border: '1px solid rgba(37,99,235,0.34)',
      verticalAlign: 'middle'
    });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.hisAfInline = 'order-pull';
    btn.innerHTML =
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-1px;margin-right:3px;"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>Lấy từ Y lệnh';
    Object.assign(btn.style, {
      display: 'inline-flex',
      alignItems: 'center',
      padding: '1px 7px',
      border: 'none',
      background: 'rgba(37,99,235,0.09)',
      color: '#2563eb',
      fontSize: '11px',
      fontWeight: '600',
      lineHeight: '1.5',
      cursor: 'pointer'
    });

    btn.addEventListener('mouseenter', () => {
      btn.style.background = '#2563eb';
      btn.style.color = '#fff';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.background = 'rgba(37,99,235,0.09)';
      btn.style.color = '#2563eb';
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeOrderPullMenu();
      btn.disabled = true;
      btn.style.opacity = '0.6';
      try {
        chrome.runtime.sendMessage({ type: 'HIS_PULL_FROM_ORDER' }, () => {
          btn.disabled = false;
          btn.style.opacity = '1';
        });
      } catch {
        btn.disabled = false;
        btn.style.opacity = '1';
      }
    });
    btn.addEventListener('contextmenu', (e) => {
      if (!orderBtnAllowPicker) return;
      e.preventDefault();
      e.stopPropagation();
      openOrderPullMenu(group);
    });

    const caret = document.createElement('button');
    caret.type = 'button';
    caret.dataset.hisAfBtn = 'order-caret';
    caret.title = T('Chọn nhanh đoạn hoặc chạm chọn trực tiếp dòng dừng trong Y lệnh');
    caret.innerHTML =
      '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    Object.assign(caret.style, {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1px 5px',
      border: 'none',
      borderLeft: '1px solid rgba(37,99,235,0.24)',
      background: 'rgba(37,99,235,0.09)',
      color: '#2563eb',
      cursor: 'pointer'
    });
    caret.addEventListener('mouseenter', () => {
      caret.style.background = '#2563eb';
      caret.style.color = '#fff';
    });
    caret.addEventListener('mouseleave', () => {
      caret.style.background = 'rgba(37,99,235,0.09)';
      caret.style.color = '#2563eb';
    });
    caret.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!orderBtnAllowPicker) return;
      openOrderPullMenu(group);
    });

    group.append(btn, caret);

    if (clinicalLabelEl && !clinicalLabelEl.contains(clinicalEl)) {
      const disp = window.getComputedStyle(clinicalLabelEl).display;
      if (disp === 'block' && !clinicalLabelEl.querySelector('button, input, select, textarea')) {
        clinicalLabelEl.appendChild(group);
      } else {
        clinicalLabelEl.insertAdjacentElement('afterend', group);
      }
    } else {
      clinicalEl.insertAdjacentElement('beforebegin', group);
    }
    clinicalEl.dataset.hisOrderBtnMounted = '1';
    syncInlineOrderButtonHint();
  }
  // =========================================================================
  // 12B. KÊ LẠI ĐƠN CŨ 1 CHẠM CHO BỆNH NHÂN MẠN TÍNH (CÙNG HÀNG VỚI CHÉP ĐƠN)
  // =========================================================================

  let prevRxMatchedCache = null;
  let prevRxCheckAt = 0;

  function isActiveRxTable(tbl) {
    if (recState.rxMap?.rxTable) {
      try {
        const mapped = document.querySelector(recState.rxMap.rxTable);
        const mappedTbl = mapped?.tagName === 'TABLE' ? mapped : mapped?.closest('table') || mapped?.querySelector('table');
        if (mappedTbl && mappedTbl === tbl) return true;
      } catch {}
    }
    const thuocEl = safeFindEl(recState.rxMap?.thuoc);
    const btnEl = safeFindEl(recState.rxMap?.btnChon);
    if (thuocEl && btnEl && isVisible(findVisualElement(thuocEl)) && isVisible(btnEl)) {
      const box = tbl.closest('.tab-pane, .modal-content, .card, .panel, form');
      if (box && box.contains(thuocEl) && box.contains(btnEl)) return true;
    }
    return false;
  }

  function findActiveRxTableForRepeat(rxTables) {
    if (!rxTables.length) return null;
    const btnChon = safeFindEl(recState.rxMap?.btnChon);
    const thuocEl = safeFindEl(recState.rxMap?.thuoc);
    if (!btnChon || !thuocEl || !isVisible(btnChon)) return null;

    const exact = rxTables.find((item) => isActiveRxTable(item.tbl));
    if (exact) return exact.tbl;

    // Dự phòng: chọn bảng thuốc nằm ngay phía dưới nút Chọn nhất
    const btnRect = btnChon.getBoundingClientRect();
    let best = rxTables[0].tbl;
    let bestDist = Infinity;
    for (const { tbl, anchorEl } of rxTables) {
      const r = anchorEl.getBoundingClientRect();
      const dy = r.top - btnRect.bottom;
      const score = dy >= -30 ? Math.abs(dy) : Math.abs(dy) + 2000;
      if (score < bestDist) {
        bestDist = score;
        best = tbl;
      }
    }
    return best;
  }

  function findStandaloneRepeatAnchor() {
    const btnChon = safeFindEl(recState.rxMap?.btnChon);
    const thuocEl = safeFindEl(recState.rxMap?.thuoc);
    if (!btnChon || !thuocEl || !isVisible(btnChon)) return null;

    // Ưu tiên đặt ngay dưới ô "Lời dặn" (đúng vị trí phía trên bảng thuốc khi chưa có thuốc nào)
    let loiDanEl = safeFindEl(recState.rxMap?.loiDan);
    if (!loiDanEl || !isVisible(loiDanEl)) {
      const scope = btnChon.closest('.tab-pane, .panel, .card, .modal-content, form') || document;
      loiDanEl =
        Array.from(scope.querySelectorAll('input:not([type="hidden"]):not([type="button"]):not([type="submit"]), textarea')).find(
          (el) => {
            if (!isVisible(el)) return false;
            const meta = normViText(`${el.id || ''} ${el.name || ''} ${el.placeholder || ''} ${extractLabel(el)}`);
            return meta.includes('loi dan') || meta.includes('loidan');
          }
        ) || null;
    }

    if (loiDanEl && isVisible(loiDanEl)) {
      return loiDanEl.closest('.input-group') || loiDanEl;
    }

    // Dự phòng nếu trang không có ô Lời dặn: đặt dưới hàng chứa nút Chọn
    return btnChon.closest('.row, .form-group') || btnChon.parentElement || btnChon;
  }

  function upsertRepeatPrevRxButton(bar, entry) {
    const repText = `Kê lại đơn cũ (${entry.drugs.length})`;
    const repTitle = `Kê lại ${entry.drugs.length} thuốc từ đơn cũ của ${entry.patient?.name || 'bệnh nhân này'}`;
    let repBtn = bar.querySelector('[data-his-af-btn="repeat-prev-rx"]');

    if (!repBtn) {
      repBtn = document.createElement('button');
      repBtn.type = 'button';
      repBtn.dataset.hisAfBtn = 'repeat-prev-rx';
      repBtn.innerHTML =
        `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-1px;margin-right:4px;"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg><span class="his-rep-lbl">${repText}</span>`;
      Object.assign(repBtn.style, {
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 9px',
        borderRadius: '6px',
        border: '1px solid rgba(5,150,105,0.38)',
        background: 'rgba(5,150,105,0.1)',
        color: '#047857',
        fontSize: '11.5px',
        fontWeight: '600',
        lineHeight: '1.5',
        whiteSpace: 'nowrap',
        cursor: 'pointer'
      });
      repBtn.addEventListener('mouseenter', () => {
        repBtn.style.background = '#059669';
        repBtn.style.color = '#fff';
      });
      repBtn.addEventListener('mouseleave', () => {
        repBtn.style.background = 'rgba(5,150,105,0.1)';
        repBtn.style.color = '#047857';
      });
      repBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        repBtn.disabled = true;
        repBtn.style.opacity = '0.6';
        chrome.runtime.sendMessage({ type: 'HIS_RUN_PREV_RX' }, () => {
          repBtn.disabled = false;
          repBtn.style.opacity = '1';
        });
      });
      bar.prepend(repBtn);
    }

    const repLbl = repBtn.querySelector('.his-rep-lbl');
    if (repLbl) repLbl.textContent = repText;
    repBtn.title = repTitle;
  }

  function ensureCopyOldRxButtons() {
    document.querySelectorAll('[data-his-af-inline="repeat-prev-rx"]').forEach((n) => n.remove());

    if (!orderBtnLoggedIn) {
      document
        .querySelectorAll(
          '[data-his-af-inline="copy-prev-rx"], [data-his-af-inline="rx-action-bar"], [data-his-af-inline="rx-action-bar-standalone"]'
        )
        .forEach((n) => n.remove());
      return;
    }

    const tables = Array.from(document.querySelectorAll('table')).filter((t) => {
      if (!isVisible(t)) return false;
      if (t.closest('.select2-container, .select2-dropdown, #select2-drop')) return false;
      return true;
    });

    const rxTables = [];
    for (const tbl of tables) {
      const info = detectPrescriptionTableColumns(tbl);
      if (!info) continue;
      rxTables.push({ tbl, info, anchorEl: info.anchorTable || tbl });
    }

    const activeRepeatTbl = prevRxMatchedCache?.drugs?.length ? findActiveRxTableForRepeat(rxTables) : null;
    let repeatMountedOnTable = false;

    for (const { tbl, info, anchorEl } of rxTables) {
      const drugs = extractDrugsFromTable(tbl, info, '');
      const showCopy = drugs.length > 0;
      const showRepeat = Boolean(activeRepeatTbl && activeRepeatTbl === tbl && prevRxMatchedCache?.drugs?.length);
      if (showRepeat) repeatMountedOnTable = true;

      let bar = anchorEl.previousElementSibling?.matches?.('[data-his-af-inline="rx-action-bar"], [data-his-af-inline="copy-prev-rx"]')
        ? anchorEl.previousElementSibling
        : null;

      if (!showCopy && !showRepeat) {
        bar?.remove();
        continue;
      }

      if (!bar || bar.dataset.hisAfInline !== 'rx-action-bar') {
        bar?.remove();
        bar = document.createElement('div');
        bar.dataset.hisAfInline = 'rx-action-bar';
        Object.assign(bar.style, {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexWrap: 'wrap',
          margin: '4px 0'
        });
        anchorEl.insertAdjacentElement('beforebegin', bar);
      }

      // 1. Nút bên trái: ⚡ Kê lại đơn cũ
      if (showRepeat) {
        upsertRepeatPrevRxButton(bar, prevRxMatchedCache);
      } else {
        bar.querySelector('[data-his-af-btn="repeat-prev-rx"]')?.remove();
      }

      // 2. Nút bên phải: Chép đơn cũ
      let copyBtn = bar.querySelector('[data-his-af-btn="copy-prev-rx"]');
      if (showCopy) {
        const copyText = `Chép đơn cũ (${drugs.length} thuốc)`;
        if (!copyBtn) {
          copyBtn = document.createElement('button');
          copyBtn.type = 'button';
          copyBtn.dataset.hisAfBtn = 'copy-prev-rx';
          copyBtn.title = 'Chép toàn bộ danh sách thuốc trong bảng này vào bộ nhớ tạm để kê lại 1 chạm cho đúng bệnh nhân';
          copyBtn.innerHTML =
            `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-1px;margin-right:4px;"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span class="his-copy-lbl">${copyText}</span>`;
          Object.assign(copyBtn.style, {
            display: 'inline-flex',
            alignItems: 'center',
            marginLeft: 'auto',
            padding: '2px 9px',
            borderRadius: '6px',
            border: '1px solid rgba(217,119,6,0.38)',
            background: 'rgba(217,119,6,0.1)',
            color: '#b45309',
            fontSize: '11.5px',
            fontWeight: '600',
            lineHeight: '1.5',
            whiteSpace: 'nowrap',
            cursor: 'pointer'
          });
          copyBtn.addEventListener('mouseenter', () => {
            copyBtn.style.background = '#d97706';
            copyBtn.style.color = '#fff';
          });
          copyBtn.addEventListener('mouseleave', () => {
            copyBtn.style.background = 'rgba(217,119,6,0.1)';
            copyBtn.style.color = '#b45309';
          });
          copyBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const freshInfo = detectPrescriptionTableColumns(tbl);
            const freshDrugs = extractDrugsFromTable(tbl, freshInfo, '');
            if (!freshDrugs.length) return showToast('Không đọc được dòng thuốc nào trong bảng này.', '#d97706');

            const patient = extractPatientIdentity();
            chrome.runtime.sendMessage(
              {
                type: 'HIS_CACHE_PREV_RX',
                patient,
                drugs: freshDrugs,
                loiDan: '',
                updatedAt: Date.now()
              },
              (resp) => {
                if (resp?.ok) {
                  copyBtn.dataset.justCopied = '1';
                  const lbl = copyBtn.querySelector('.his-copy-lbl');
                  if (lbl) lbl.textContent = `✓ Đã chép ${freshDrugs.length} thuốc`;
                  highlight(tbl, '#d97706');
                  const pTag = patient.name || patient.code || 'bệnh nhân hiện tại';
                  showToast(`Đã chép đơn cũ (${freshDrugs.length} thuốc) của ${pTag}. Sang tab Kê đơn bấm "Kê lại đơn cũ".`, '#059669');
                  setTimeout(() => {
                    delete copyBtn.dataset.justCopied;
                    if (lbl) lbl.textContent = `Chép đơn cũ (${freshDrugs.length} thuốc)`;
                  }, 3500);
                }
              }
            );
          });
          bar.appendChild(copyBtn);
        }
        const copyLbl = copyBtn.querySelector('.his-copy-lbl');
        if (copyLbl && !copyBtn.dataset.justCopied) copyLbl.textContent = copyText;
      } else {
        copyBtn?.remove();
      }
    }

    // 3. Khi đơn mới chưa kê thuốc nào (chưa có bảng thuốc hiển thị) -> gắn nút ⚡ Kê lại đơn cũ ngay dưới ô Lời dặn
    if (!repeatMountedOnTable && prevRxMatchedCache?.drugs?.length) {
      const anchor = findStandaloneRepeatAnchor();
      if (anchor) {
        let standaloneBar = anchor.nextElementSibling?.matches?.('[data-his-af-inline="rx-action-bar-standalone"]')
          ? anchor.nextElementSibling
          : null;
        document.querySelectorAll('[data-his-af-inline="rx-action-bar-standalone"]').forEach((n) => {
          if (n !== standaloneBar) n.remove();
        });
        if (!standaloneBar) {
          standaloneBar = document.createElement('div');
          standaloneBar.dataset.hisAfInline = 'rx-action-bar-standalone';
          Object.assign(standaloneBar.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            width: '100%',
            margin: '6px 0 4px'
          });
          anchor.insertAdjacentElement('afterend', standaloneBar);
        }
        upsertRepeatPrevRxButton(standaloneBar, prevRxMatchedCache);
      } else {
        document.querySelectorAll('[data-his-af-inline="rx-action-bar-standalone"]').forEach((n) => n.remove());
      }
    } else {
      document.querySelectorAll('[data-his-af-inline="rx-action-bar-standalone"]').forEach((n) => n.remove());
    }
  }

  function renderInlineRepeatRxButton(entry) {
    prevRxMatchedCache = entry || null;
    ensureCopyOldRxButtons();
  }

  function refreshInlineRepeatRxButton(force = false) {
    if (!orderBtnLoggedIn) {
      renderInlineRepeatRxButton(null);
      return;
    }
    const btnChon = safeFindEl(recState.rxMap?.btnChon);
    if (!btnChon || !isVisible(btnChon)) {
      renderInlineRepeatRxButton(null);
      return;
    }
    const now = Date.now();
    if (!force && now - prevRxCheckAt < 1200) {
      renderInlineRepeatRxButton(prevRxMatchedCache);
      return;
    }
    prevRxCheckAt = now;
    try {
      chrome.runtime.sendMessage({ type: 'HIS_GET_PREV_RX', forCurrentTab: true }, (resp) => {
        prevRxMatchedCache = resp?.matched || null;
        ensureCopyOldRxButtons();
      });
    } catch {}
  }

  const onPrevRxUpdatedMsg = (msg) => {
    if (msg?.type === 'HIS_PREV_RX_UPDATED') {
      prevRxCheckAt = 0;
      refreshInlineRepeatRxButton(true);
    }
  };
  chrome.runtime.onMessage.addListener(onPrevRxUpdatedMsg);
  cleanupTasks.push(() => chrome.runtime.onMessage.removeListener(onPrevRxUpdatedMsg));
  
  function scanOrderAutomation() {
    ensureInlineOrderPullButton();
    ensureCopyOldRxButtons();
    refreshInlineRepeatRxButton(false);
    scheduleOrderCache();
  }

  function syncOrderAuthFromStorage() {
    chrome.storage.local
      .get([STORAGE_KEYS.auth, STORAGE_KEYS.uiPrefs])
      .then((d) => {
        applyOrderAuthState(d[STORAGE_KEYS.auth], d[STORAGE_KEYS.uiPrefs]);
        scanOrderAutomation();
      })
      .catch(() => {});
  }
  syncOrderAuthFromStorage();

  const onOrderAuthChange = (changes, area) => {
    if (area !== 'local') return;
    if (changes[STORAGE_KEYS.auth] || changes[STORAGE_KEYS.uiPrefs]) {
      syncOrderAuthFromStorage();
    }
  };
  const onOrderPopOutsideDown = (e) => {
    if (!orderPopHost) return;
    const path = e.composedPath ? e.composedPath() : [];
    if (e.target === orderPopHost || path.includes(orderPopHost)) return;
    if (e.target?.closest?.('[data-his-af-inline="order-pull-group"]')) return;
    closeOrderPullMenu();
  };
  const onOrderPopEsc = (e) => {
    if (e.key === 'Escape' && orderPopHost) closeOrderPullMenu();
  };
  document.addEventListener('pointerdown', onOrderPopOutsideDown, true);
  document.addEventListener('keydown', onOrderPopEsc, true);
  cleanupTasks.push(
    () => document.removeEventListener('pointerdown', onOrderPopOutsideDown, true),
    () => document.removeEventListener('keydown', onOrderPopEsc, true)
  );
  const onOrderTextareaInput = (e) => {
    if (e.target?.tagName === 'TEXTAREA') scheduleOrderCache();
  };
  const onOrderVisChange = () => {
    if (document.visibilityState === 'hidden') pushOrderCacheNow();
    else refreshInlineRepeatRxButton(true);
  };
  const onOrderWindowFocus = () => refreshInlineRepeatRxButton(true);
  window.addEventListener('focus', onOrderWindowFocus);
  cleanupTasks.push(() => window.removeEventListener('focus', onOrderWindowFocus));
  chrome.storage.onChanged.addListener(onOrderAuthChange);
  document.addEventListener('input', onOrderTextareaInput, true);
  document.addEventListener('visibilitychange', onOrderVisChange, true);
  cleanupTasks.push(
    () => chrome.storage.onChanged.removeListener(onOrderAuthChange),
    () => document.removeEventListener('input', onOrderTextareaInput, true),
    () => document.removeEventListener('visibilitychange', onOrderVisChange, true)
  );
  const onOrderPageHide = () => pushOrderCacheNow();
  const onOrderClick = () => {
    scheduleOrderCache();
    setTimeout(() => refreshInlineRepeatRxButton(false), 350);
  };
  window.addEventListener('pagehide', onOrderPageHide, true);
  document.addEventListener('click', onOrderClick, true);
  const orderPollInterval = setInterval(() => {
    if (document.visibilityState === 'visible') pushOrderCacheNow();
  }, 1000);
  cleanupTasks.push(
    () => window.removeEventListener('pagehide', onOrderPageHide, true),
    () => document.removeEventListener('click', onOrderClick, true),
    () => clearInterval(orderPollInterval)
  );
  if (document.body) {
    const orderDomObserver = new MutationObserver(() => {
      if (orderDomTimer) clearTimeout(orderDomTimer);
      orderDomTimer = setTimeout(scanOrderAutomation, 550);
    });
    orderDomObserver.observe(document.body, { childList: true, subtree: true });
    cleanupTasks.push(() => orderDomObserver.disconnect());
  }

  function destroy() {
    if (orderCacheTimer) clearTimeout(orderCacheTimer);
    if (orderDomTimer) clearTimeout(orderDomTimer);
    stopPicker();
    applyRecorderState(false);
    cleanupTasks.forEach((fn) => {
      try { fn(); } catch {}
    });
    cleanupTasks.length = 0;
    closeOrderPullMenu();
    floatHost?.remove();
    floatHost = null;
    floatShadow = null;
	document
      .querySelectorAll(
        '[data-his-af-inline="order-pull"], [data-his-af-inline="order-pull-group"], [data-his-af-inline="rx-action-bar"], [data-his-af-inline="rx-action-bar-standalone"], [data-his-af-inline="copy-prev-rx"], [data-his-af-inline="repeat-prev-rx"]'
      )
      .forEach((n) => n.remove());
  }

  window.__HIS_AUTOFILL__ = {
    version: 36,
    destroy,
    autoDetectHisFields,
    showToast,
    setFloatingRunning,
    fill,
    undo,
    captureForm,
    captureDiagnosis,
    captureServices,
    capturePrescription,
    testField,
    startPicker,
    stopPicker,
    fillDiagnosis: fillDiagnosisWithHeal,
    fillServices: fillServicesWithHeal,
    fillPrescription: fillPrescriptionWithHeal,
    stopPrescription,
    extractPatientIdentity,
    readOrderProgress,
    splitOrderProgress,
    fillFromOrderProgress
  };
})();