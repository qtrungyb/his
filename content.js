(() => {
  if (window.__HIS_AUTOFILL__?.version === 13) return;
  try { window.__HIS_AUTOFILL__?.stopPicker?.(); } catch {}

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
    uiPrefs: 'his_autofill_ui_prefs_v1',
    icdMap: 'his_autofill_icd_map_v1',
	svcMap: 'his_autofill_svc_map_v1',
    rxMap: 'his_autofill_rx_map_v1',
    recSession: 'his_autofill_rec_session_v1',
    auth: 'his_autofill_auth_v1'
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
    toast.textContent = msg;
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
      badge.textContent = badgeText;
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

  function waitForTableDropdownOption(keyword, timeoutMs = 4500) {
    const target = normalize(keyword);
    const IGNORE_PATTERNS = [
      'đang tìm kiếm',
      'searching',
      'loading',
      'không tìm thấy',
      'no results',
      'nhập ít nhất'
    ];

    const findMatch = () => {
      const rawItems = Array.from(
        document.querySelectorAll(
          '.select2-container--open .select2-results__option, #select2-drop .select2-result-selectable, #select2-drop .select2-result-label, .select2-results tbody tr'
        )
      );

      const validItems = rawItems.filter((item) => {
        if (item.closest('thead') || item.querySelector('th')) return false;
        if (item.getAttribute('aria-disabled') === 'true') return false;
        if (item.classList.contains('loading-results') || item.classList.contains('select2-results__message')) {
          return false;
        }
        const txt = normalize(item.textContent);
        if (!txt) return false;
        if (IGNORE_PATTERNS.some((p) => txt.includes(p))) return false;
        return true;
      });

      if (!validItems.length) return null;

      const exactCell = validItems.find((item) =>
        Array.from(item.querySelectorAll('td, span, div, b, strong')).some(
          (cell) => normalize(cell.textContent) === target
        )
      );
      if (exactCell) return exactCell;

      return (
        validItems.find((item) => normalize(item.textContent) === target) ||
        validItems.find((item) => normalize(item.textContent).startsWith(`${target} `)) ||
        validItems.find((item) => normalize(item.textContent).startsWith(target)) ||
        validItems.find((item) => normalize(item.textContent).includes(target)) ||
        null
      );
    };

    return new Promise((resolve) => {
      const immediate = findMatch();
      if (immediate) return resolve(immediate);

      const observer = new MutationObserver(() => {
        const match = findMatch();
        if (match) {
          cleanup();
          resolve(match);
        }
      });

      const timer = setTimeout(() => {
        cleanup();
        resolve(null);
      }, timeoutMs);

      function cleanup() {
        observer.disconnect();
        clearTimeout(timer);
      }

      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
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
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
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

  async function selectOneSelect2Item(container, keyword, { isMultiple = false } = {}) {
    const trigger =
      container.querySelector('.select2-selection') ||
      container.querySelector('.select2-choice') ||
      container;

    if (!container.classList.contains('select2-container--open')) {
      trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      if (isMultiple) {
        trigger.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
        trigger.click();
      }
      await sleep(110);
    }

    const searchInput = isMultiple
      ? container.querySelector('.select2-search__field, .select2-input') ||
        document.querySelector('.select2-container--open .select2-search__field')
      : document.querySelector('.select2-container--open .select2-search__field') ||
        container.querySelector('.select2-search__field') ||
        document.querySelector('#select2-drop .select2-input');

    if (searchInput) {
      searchInput.focus();
      setNativeValue(searchInput, '', { blur: false });
      setNativeValue(searchInput, keyword, { blur: false });
      searchInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'a' }));
      await sleep(120);
    }

    const matched = await waitForTableDropdownOption(keyword, 4500);
    if (matched) {
      const clickable = matched.closest('.select2-results__option, .select2-result-selectable') || matched;
      if (isMultiple && clickable.getAttribute('aria-selected') === 'true') {
        if (searchInput) setNativeValue(searchInput, '', { blur: false });
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return true;
      }

      clickable.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      clickable.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
      clickable.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    }

    if (searchInput) setNativeValue(searchInput, '', { blur: false });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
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
      const ok = await selectOneSelect2Item(container, kw, { isMultiple });
      if (ok) anyOk = true;
      if (isMultiple) await sleep(180);
    }

    if (isMultiple) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    if (anyOk) highlight(container);
    return anyOk;
  }

  function fillStandardSelect(el, val) {
    const target = normalize(val);
    const matched = Array.from(el.options).find(
      (opt) =>
        normalize(opt.value) === target ||
        normalize(opt.text) === target ||
        normalize(opt.text).includes(target)
    );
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

  async function fillDiagnosis({ map = {}, benhChinh = '', benhPhu = '', overwriteSecondary = false }) {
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
      await sleep(250);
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
          await sleep(180);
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

  function detectPrescriptionTableColumns(table) {
    const headerRow =
      table.querySelector('thead tr:last-child') ||
      table.querySelector('thead tr') ||
      table.querySelector('tr');
    if (!headerRow) return null;

    const headers = Array.from(headerRow.children).map((th) => normalize(th.textContent));
    const cols = {};

    headers.forEach((h, idx) => {
      if (!h) return;
      if (cols.kho === undefined && (h === 'kho' || h.includes('kho thuốc') || h.includes('kho cấp') || h.includes('tên kho'))) {
        cols.kho = idx;
      } else if (cols.maThuoc === undefined && (h === 'mã' || h.includes('mã thuốc') || h.includes('mã vt') || h.includes('mã hàng'))) {
        cols.maThuoc = idx;
      } else if (cols.tenThuoc === undefined && (h.includes('tên thuốc') || h === 'thuốc' || h.includes('tên hàng') || h.includes('vật tư'))) {
        cols.tenThuoc = idx;
      } else if (cols.soLuong === undefined && (h === 'sl' || h.includes('số lượng') || h.includes('sl cấp') || h.includes('sl kê'))) {
        cols.soLuong = idx;
      } else if (cols.lieuLan === undefined && (h.includes('liều/lần') || h.includes('sl/lần') || h.includes('liều lần'))) {
        cols.lieuLan = idx;
      } else if (cols.soLan === undefined && (h.includes('số lần') || h.includes('lần/ngày'))) {
        cols.soLan = idx;
      } else if (cols.soNgay === undefined && (h.includes('số ngày') || h === 'ngày')) {
        cols.soNgay = idx;
      } else if (cols.lieuDung === undefined && (h.includes('liều dùng') || h.includes('hướng dẫn'))) {
        cols.lieuDung = idx;
      } else if (cols.cachDung === undefined && (h.includes('cách dùng') || h.includes('đường dùng'))) {
        cols.cachDung = idx;
      }
    });

    const hasDrugCol = cols.maThuoc !== undefined || cols.tenThuoc !== undefined;
    const hasMetaCol = cols.soLuong !== undefined || cols.lieuDung !== undefined || cols.cachDung !== undefined;
    return hasDrugCol && hasMetaCol ? { cols, headerRow } : null;
  }

  function capturePrescription({ map = {}, silent = false }) {
    let targetTable = null;
    let detected = null;

    if (map.rxTable) {
      try {
        const el = document.querySelector(map.rxTable);
        targetTable = el?.tagName === 'TABLE' ? el : el?.closest('table') || el?.querySelector('table');
        if (targetTable) detected = detectPrescriptionTableColumns(targetTable);
      } catch {}
    }

    if (!targetTable) {
      const visibleTables = Array.from(document.querySelectorAll('table')).filter((t) => {
        if (!isVisible(t)) return false;
        if (t.closest('.select2-container, .select2-dropdown, #select2-drop')) return false;
        return true;
      });

      for (const tbl of visibleTables) {
        const info = detectPrescriptionTableColumns(tbl);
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

    let fallbackKho = '';
    if (map.kho) {
      const khoEl = document.querySelector(map.kho);
      if (khoEl) {
        const khoTxt = getSelect2Container(khoEl) ? getSelect2Text(getSelect2Container(khoEl)) : khoEl.value || '';
        fallbackKho = khoTxt.split('-')[0].trim();
      }
    }

    const drugs = [];
    for (const tr of rows) {
      if (!isVisible(tr)) continue;
      const cells = Array.from(tr.cells);
      if (cells.length < 2) continue;

      const ma = cols.maThuoc !== undefined ? getCellText(cells[cols.maThuoc]) : '';
      const ten = cols.tenThuoc !== undefined ? getCellText(cells[cols.tenThuoc]) : '';
      const thuoc = ma || ten;
      const normThuoc = normalize(thuoc);

      if (!thuoc || normThuoc.includes('tổng cộng') || normThuoc.includes('thành tiền') || normThuoc.includes('không có dữ liệu')) {
        continue;
      }

      const rawSl = cols.soLuong !== undefined ? getCellText(cells[cols.soLuong]) : '';
      const cleanNum = (s) => (s.match(/[\d.,]+/)?.[0] || s).trim();

      drugs.push({
        kho: (cols.kho !== undefined ? getCellText(cells[cols.kho]) : '') || fallbackKho,
        thuoc,
        tenThuoc: ten && ten !== thuoc ? ten : '',
        soLuong: cleanNum(rawSl),
        lieuLan: cols.lieuLan !== undefined ? cleanNum(getCellText(cells[cols.lieuLan])) : '',
        soLan: cols.soLan !== undefined ? cleanNum(getCellText(cells[cols.soLan])) : '',
        soNgay: cols.soNgay !== undefined ? cleanNum(getCellText(cells[cols.soNgay])) : '',
        lieuDung: cols.lieuDung !== undefined ? getCellText(cells[cols.lieuDung]) : '',
        cachDung: cols.cachDung !== undefined ? getCellText(cells[cols.cachDung]) : ''
      });
    }

    let loiDan = '';
    if (map.loiDan) {
      const ldEl = document.querySelector(map.loiDan);
      if (ldEl) loiDan = (ldEl.value || ldEl.textContent || '').trim();
    }

    if (!silent && drugs.length > 0) highlight(targetTable, '#0ea5e9', `Đã quét ${drugs.length} thuốc`);
    return { matchedFrame: true, drugs, loiDan, defaultKho: fallbackKho };
  }

  async function selectHisDropdown(selector, keyword, { skipIfMatched = false } = {}) {
    if (!selector || !keyword) return true;
    const el = document.querySelector(selector);
    if (!el) return false;

    const container = getSelect2Container(el);
    if (container) {
      const currentText = normalize(getSelect2Text(container));
      const target = normalize(keyword);
      if (skipIfMatched && currentText && currentText.includes(target)) return true;

      await clearSelect2Selection(container, false);
      const ok = await selectOneSelect2Item(container, keyword, { isMultiple: false });
      if (ok) highlight(container);
      return ok;
    }

    if (el.tagName === 'SELECT') return fillStandardSelect(el, keyword);
    setNativeValue(el, keyword);
    highlight(el);
    return true;
  }

  async function waitForDrugCleared(thuocSelector, timeoutMs = 3500) {
    const el = document.querySelector(thuocSelector);
    if (!el) return;
    const container = getSelect2Container(el);
    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      if (rxAborted) return;
      const txt = container ? normalize(getSelect2Text(container)) : normalize(el.value);
      if (!txt || txt === 'thuốc' || txt === 'chọn thuốc') {
        await sleep(220);
        return;
      }
      await sleep(150);
    }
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

  async function fillPrescription({ map = {}, drugs = [], loiDan = '', skipExisting = true }) {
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
        await sleep(450);
      }

      if (rxAborted) break;

      const okThuoc = await selectHisDropdown(map.thuoc, d.thuoc);
      if (!okThuoc) {
        failed.push(`Thuốc #${i + 1}: không tìm thấy "${d.thuoc}"`);
        continue;
      }
      await sleep(400);

      if (rxAborted) break;

      await fillQuickInput(map.soLuong, d.soLuong);
      await fillQuickInput(map.lieuLan, d.lieuLan);
      await fillQuickInput(map.soLan, d.soLan);
      await fillQuickInput(map.soNgay, d.soNgay);
      await sleep(220);

      await fillQuickInput(map.lieuDung, d.lieuDung);
      await fillQuickInput(map.cachDung, d.cachDung);
      await sleep(100);

      if (rxAborted) break;

      const btnChon = document.querySelector(map.btnChon);
      if (!btnChon) {
        failed.push(`Thuốc #${i + 1}: mất nút Chọn`);
        continue;
      }
      btnChon.click();
      highlight(btnChon, '#0ea5e9');
      success++;

      await waitForDrugCleared(map.thuoc, 3500);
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
      if (cols.dichVu === undefined && (h === 'dịch vụ' || h.startsWith('dịch vụ') || h.includes('tên dịch vụ'))) {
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

    if (!targetTable) {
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

  async function waitForServiceCleared(dichVuSelector, timeoutMs = 3500) {
    const el = document.querySelector(dichVuSelector);
    if (!el) return;
    const container = getSelect2Container(el);
    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      if (rxAborted) return;
      const txt = container ? normalize(getSelect2Text(container)) : normalize(el.value);
      if (!txt || txt === 'dịch vụ' || txt === 'chọn dịch vụ') {
        await sleep(220);
        return;
      }
      await sleep(140);
    }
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

  async function fillServices({ map = {}, services = [], skipExisting = true }) {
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
        await sleep(220);
      }

      if (rxAborted) break;

      const okDv = await selectHisDropdown(map.dichVu, s.dichVu);
      if (!okDv) {
        failed.push(`DV #${i + 1}: không tìm thấy "${s.tenDichVu || s.dichVu}"`);
        continue;
      }
      await sleep(340);

      if (rxAborted) break;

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

      if (s.noiThucHien && map.noiThucHien) {
        await selectHisDropdown(map.noiThucHien, s.noiThucHien, { skipIfMatched: true });
        await sleep(160);
      }

      if (rxAborted) break;

      const btnChon = document.querySelector(map.btnChon);
      if (!btnChon) {
        failed.push(`DV #${i + 1}: mất nút Chọn`);
        continue;
      }
      btnChon.click();
      highlight(btnChon, '#2563eb');
      success++;

      await waitForServiceCleared(map.dichVu, 3500);
    }

    return { matchedFrame: true, success, skipped, total: services.length, failed, aborted: rxAborted };
  }
  // =========================================================================
  // 6. BỘ MÁY ĐIỀN BIỂU MẪU & HOÀN TÁC
  // =========================================================================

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
      const alreadyFilled = isFieldFilled(el, type);

      if (mode === 'skip' && alreadyFilled) {
        skippedIndices.push(i);
        continue;
      }

      if (mode === 'append' && alreadyFilled) {
        const canAppend =
          type === 'text' ||
          type === 'richtext' ||
          (type === 'select2' && isMultiSelect2(el, getSelect2Container(el)));
        if (!canAppend) {
          skippedIndices.push(i);
          continue;
        }
      }

      const snapItem = { selector: field.selector, label: field.label, type };
      if (type === 'checkbox') snapItem.value = el.checked;
      else if (type === 'radio') {
        const prev = getRadioGroup(el).find((r) => r.checked);
        snapItem.value = prev ? prev.value : null;
      } else if (type === 'richtext') snapItem.value = getRichTextBody(el)?.innerHTML || '';
      else if (type === 'select2') snapItem.value = getSelect2Text(getSelect2Container(el));
      else snapItem.value = el.value || '';
      snapshot.push(snapItem);

      let ok = false;
      if (type === 'select2') ok = await fillSelect2(el, value, mode);
      else if (type === 'select') ok = fillStandardSelect(el, value);
      else if (type === 'checkbox') {
        const shouldCheck = value === true || normalize(value) === 'true' || value === '1';
        if (el.checked !== shouldCheck) el.click();
        highlight(el);
        ok = true;
      } else if (type === 'radio') ok = fillRadio(el, value);
      else if (type === 'richtext') ok = fillRichText(el, value, mode);
      else {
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
  // 8. THANH NỔI THU GỌN NGAY TRÊN TRANG HIS (SHADOW DOM — CHỈ TOP FRAME)
  // =========================================================================

  let floatHost = null;
  let floatShadow = null;
  let floatRunning = false;
  let floatRunText = '';
  const LOCAL_THEME_KEY = 'his_af_local_theme';
  const floatDarkMq = window.matchMedia('(prefers-color-scheme: dark)');
  let floatState = { enabled: false, collapsed: false, combos: [], theme: 'auto' };

  function isFloatDark() {
    if (floatState.theme === 'dark') return true;
    if (floatState.theme === 'light') return false;
    return floatDarkMq.matches;
  }

  function renderFloatingBar() {
    if (window !== window.top) return;

    if (!floatState.enabled) {
      floatHost?.remove();
      floatHost = null;
      floatShadow = null;
      return;
    }

    if (!floatHost) {
      floatHost = document.createElement('div');
      floatHost.id = '__his_autofill_float_host__';
      Object.assign(floatHost.style, {
        position: 'fixed',
        top: '10px',
        right: '16px',
        zIndex: '2147483645'
      });

      try {
        const savedPos = JSON.parse(localStorage.getItem('__his_af_float_pos__') || 'null');
        if (savedPos && typeof savedPos.left === 'number' && typeof savedPos.top === 'number') {
          floatHost.style.right = 'auto';
          floatHost.style.left = `${Math.max(4, Math.min(savedPos.left, window.innerWidth - 120))}px`;
          floatHost.style.top = `${Math.max(4, Math.min(savedPos.top, window.innerHeight - 44))}px`;
        }
      } catch {}

      floatShadow = floatHost.attachShadow({ mode: 'open' });
      document.documentElement.appendChild(floatHost);
    }

    const topCombos = [...floatState.combos]
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
      .slice(0, 5);

    const pillsHtml = topCombos.length
      ? topCombos
          .map(
            (c, idx) => `
          <button class="pill" data-id="${escapeHtml(c.id)}" title="${escapeHtml(c.name)} (Alt+${idx + 1})">
            <span class="k">${idx + 1}</span>
            <span class="t">${escapeHtml(c.name)}</span>
          </button>`
          )
          .join('')
      : `<span class="empty">Chưa có kịch bản</span>`;

    const darkClass = isFloatDark() ? ' dark' : '';

    floatShadow.innerHTML = `
      <style>
        :host {
          all: initial;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
          font-variant-numeric: tabular-nums;
          -webkit-font-smoothing: antialiased;
        }
        .bar {
          --bg: rgba(255, 255, 255, 0.94);
          --surface-2: #f1f5f9;
          --hover: rgba(15, 23, 42, 0.055);
          --border: rgba(15, 23, 42, 0.11);
          --border-strong: rgba(15, 23, 42, 0.16);
          --text: #0f172a;
          --muted: #64748b;
          --faint: #94a3b8;
          --accent: #2563eb;
          --accent-hover: #1d4ed8;
          --accent-soft: rgba(37, 99, 235, 0.1);
          --accent-ring: rgba(37, 99, 235, 0.2);
          --danger: #dc2626;
          --shadow: 0 4px 12px rgba(15, 23, 42, 0.08), 0 10px 26px rgba(15, 23, 42, 0.1);

          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 4px 5px;
          border-radius: 10px;
          background: var(--bg);
          color: var(--text);
          border: 1px solid var(--border);
          box-shadow: var(--shadow);
          backdrop-filter: blur(10px);
          max-width: calc(100vw - 24px);
          user-select: none;
        }
        .bar.dark {
          --bg: rgba(11, 17, 32, 0.93);
          --surface-2: #1e293b;
          --hover: rgba(255, 255, 255, 0.07);
          --border: rgba(255, 255, 255, 0.1);
          --border-strong: rgba(255, 255, 255, 0.16);
          --text: #f1f5f9;
          --muted: #94a3b8;
          --faint: #64748b;
          --accent: #3b82f6;
          --accent-hover: #60a5fa;
          --accent-soft: rgba(59, 130, 246, 0.18);
          --accent-ring: rgba(59, 130, 246, 0.28);
          --danger: #ef4444;
          --shadow: 0 6px 16px rgba(0, 0, 0, 0.4), 0 14px 32px rgba(0, 0, 0, 0.45);
        }
        .drag {
          cursor: grab;
          display: inline-flex;
          align-items: center;
          padding: 2px 3px;
          color: var(--faint);
          transition: color 0.12s;
        }
        .drag:hover { color: var(--text); }
        .drag:active { cursor: grabbing; }
        .pill {
          all: unset;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 7px;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 500;
          color: var(--text);
          background: transparent;
          border: 1px solid transparent;
          transition: background 0.13s, color 0.13s, border-color 0.13s, transform 0.08s ease;
          max-width: 148px;
        }
        .pill:hover { background: var(--accent-soft); border-color: var(--accent-ring); color: var(--accent); }
        .pill:active { transform: scale(0.975); }
        .k {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 10px;
          font-weight: 600;
          min-width: 16px;
          height: 16px;
          padding: 0 3px;
          border-radius: 5px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: var(--accent-soft);
          color: var(--accent);
          border: 1px solid var(--accent-ring);
          flex-shrink: 0;
        }
        .pill:hover .k { background: var(--accent); color: #fff; border-color: transparent; }
        .t { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .empty { font-size: 11.5px; color: var(--muted); padding: 0 6px; }
        .run-wrap { display: inline-flex; align-items: center; gap: 6px; padding: 0 6px; }
        .spin {
          width: 11px;
          height: 11px;
          border: 1.8px solid var(--accent-ring);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: sp 0.7s linear infinite;
          flex-shrink: 0;
        }
        @keyframes sp { to { transform: rotate(360deg); } }
        .run-msg {
          font-size: 11.5px;
          color: var(--accent);
          font-weight: 500;
          max-width: 220px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .stop {
          all: unset;
          cursor: pointer;
          padding: 4px 9px;
          border-radius: 6px;
          background: var(--danger);
          color: #fff;
          font-size: 11.5px;
          font-weight: 500;
          transition: opacity 0.12s, transform 0.08s ease;
        }
        .stop:hover { opacity: 0.9; }
        .stop:active { transform: scale(0.97); }
        .sep { width: 1px; height: 16px; background: var(--border); margin: 0 2px; flex-shrink: 0; }
        .ico {
          all: unset;
          cursor: pointer;
          width: 24px;
          height: 24px;
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--muted);
          flex-shrink: 0;
          transition: background 0.12s, color 0.12s, transform 0.08s ease;
        }
        .ico:hover { background: var(--hover); color: var(--text); }
        .ico:active { transform: scale(0.96); }
        .mini-btn {
          all: unset;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 8px;
          border-radius: 7px;
          font-size: 11.5px;
          font-weight: 600;
          color: var(--accent);
          background: var(--accent-soft);
        }
        .mini-btn:hover { background: var(--accent); color: #fff; }
      </style>
      <div class="bar${darkClass}">
        <span class="drag" id="fDrag" title="Kéo để di chuyển thanh nổi">
          <svg width="10" height="14" viewBox="0 0 12 16" fill="currentColor"><circle cx="3.5" cy="3.5" r="1.2"/><circle cx="8.5" cy="3.5" r="1.2"/><circle cx="3.5" cy="8" r="1.2"/><circle cx="8.5" cy="8" r="1.2"/><circle cx="3.5" cy="12.5" r="1.2"/><circle cx="8.5" cy="12.5" r="1.2"/></svg>
        </span>
        ${
          floatRunning
            ? `<span class="run-wrap"><span class="spin"></span><span class="run-msg">${escapeHtml(floatRunText || 'Đang chạy...')}</span></span>
               <button class="stop" id="fStop">Dừng</button>`
            : floatState.collapsed
            ? `<button class="mini-btn" id="fExpand" title="Mở rộng thanh kịch bản nhanh">
                 <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>
                 <span>HIS (${topCombos.length})</span>
               </button>`
            : `${pillsHtml}
               <span class="sep"></span>
               <button class="ico" id="fOpenPanel" title="Mở bảng điều khiển Side Panel">
                 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/></svg>
               </button>
               <button class="ico" id="fCollapse" title="Thu gọn thanh nổi">
                 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 12h14"/></svg>
               </button>`
        }
      </div>
    `;

    floatShadow.querySelectorAll('.pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        chrome.runtime.sendMessage({ type: 'HIS_RUN_COMBO', comboId: btn.dataset.id });
      });
    });

    floatShadow.getElementById('fStop')?.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'HIS_STOP_COMBO' });
    });

    floatShadow.getElementById('fOpenPanel')?.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'HIS_OPEN_SIDEPANEL' });
    });

    floatShadow.getElementById('fCollapse')?.addEventListener('click', () => {
      floatState.collapsed = true;
      renderFloatingBar();
    });

    floatShadow.getElementById('fExpand')?.addEventListener('click', () => {
      floatState.collapsed = false;
      renderFloatingBar();
    });

    const dragHandle = floatShadow.getElementById('fDrag');
    dragHandle?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const rect = floatHost.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const offsetY = e.clientY - rect.top;

      const onMove = (ev) => {
        const left = Math.max(4, Math.min(ev.clientX - offsetX, window.innerWidth - rect.width - 4));
        const top = Math.max(4, Math.min(ev.clientY - offsetY, window.innerHeight - rect.height - 4));
        floatHost.style.right = 'auto';
        floatHost.style.left = `${left}px`;
        floatHost.style.top = `${top}px`;
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        const finalRect = floatHost.getBoundingClientRect();
        try {
          localStorage.setItem('__his_af_float_pos__', JSON.stringify({ left: finalRect.left, top: finalRect.top }));
        } catch {}
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  function setFloatingRunning(running, text = '') {
    floatRunning = Boolean(running);
    floatRunText = text;
    if (floatState.enabled) renderFloatingBar();
  }

  async function syncFloatingBarFromStorage() {
    if (window !== window.top) return;
    try {
      const data = await chrome.storage.local.get([
        STORAGE_KEYS.auth,
        STORAGE_KEYS.combos,
        STORAGE_KEYS.uiPrefs,
        LOCAL_THEME_KEY
      ]);
      const loggedIn = Boolean(data[STORAGE_KEYS.auth]?.uid);
      floatState.combos = loggedIn && Array.isArray(data[STORAGE_KEYS.combos]) ? data[STORAGE_KEYS.combos] : [];
      floatState.enabled = loggedIn && Boolean(data[STORAGE_KEYS.uiPrefs]?.floatingBar);
      floatState.theme = data[LOCAL_THEME_KEY] || 'auto';
      renderFloatingBar();
    } catch {}
  }

  if (window === window.top) {
    syncFloatingBarFromStorage();
    floatDarkMq.addEventListener('change', () => {
      if (floatState.theme === 'auto' && floatState.enabled) renderFloatingBar();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (
        changes[STORAGE_KEYS.auth] ||
        changes[STORAGE_KEYS.combos] ||
        changes[STORAGE_KEYS.uiPrefs] ||
        changes[LOCAL_THEME_KEY]
      ) {
        syncFloatingBarFromStorage();
      }
    });
  }

  // =========================================================================
  // 9. PHÍM TẮT ALT + 1..5 (CHẠY ĐƯỢC CẢ KHI ĐÃ ĐÓNG SIDE PANEL)
  // =========================================================================

  document.addEventListener(
    'keydown',
    (e) => {
      if (isPicking || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const match = /^Digit([1-5])$/.exec(e.code);
      if (!match) return;

      e.preventDefault();
      e.stopPropagation();
      chrome.runtime.sendMessage({ type: 'HIS_RUN_COMBO', slotIndex: Number(match[1]) - 1 });
    },
    true
  );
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
    } catch {}
  }

  syncRecorderFromStorage();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[STORAGE_KEYS.recSession] || changes[STORAGE_KEYS.icdMap] || changes[STORAGE_KEYS.svcMap] || changes[STORAGE_KEYS.rxMap]) {
      syncRecorderFromStorage();
    }
  });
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
      tag.textContent = badgeText;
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
        reject: ['lieu/lan', 'lieu lan', 'cach dung']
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
      if (rxMatched >= 2 && (headText.includes('thuoc') || headText.includes('hoat chat'))) {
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

    if (!safeFindEl(map.dichVu) || !safeFindEl(map.btnChon)) {
      const det = autoDetectHisFields({ silent: true })?.detected?.svc || {};
      Object.entries(det).forEach(([k, info]) => {
        if (info?.selector && !safeFindEl(map[k])) {
          map[k] = info.selector;
          healedSvcMap[k] = info.selector;
        }
      });
    }

    const res = await fillServices({ ...payload, map });
    if (res?.matchedFrame && Object.keys(healedSvcMap).length) res.healedSvcMap = healedSvcMap;
    return res;
  }

  window.__HIS_AUTOFILL__ = {
    version: 13,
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
    stopPrescription
  };
})();