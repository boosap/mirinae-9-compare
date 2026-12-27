/* Shared, dependency-free enhancement for happy26_3_site and mirinae9_site.
 * Load once, as a classic script after the site's main script, before </body>.
 * Requires #gz-data { items: [{ id, name, types, ... }] } and #panel-body.
 * Does not replace site renderers, alter their filters, or own the URL hash.
 */
(function () {
  'use strict';
  if (window.HousingShortlist) return;

  function start() {
    if (window.HousingShortlist) return;
    const source = document.getElementById('gz-data');
    const panel = document.getElementById('panel-body');
    if (!source || !panel) return;
    let data;
    try { data = JSON.parse(source.textContent); } catch (_) { return; }
    if (!Array.isArray(data.items) || !data.items.length) return;
    const items = new Map(data.items.filter(c => typeof c.id === 'string').map(c => [c.id, c]));
    const happy = data.items.some(c => c.grp === 'sh' || c.grp === 'youth');
    const site = happy ? 'happy26_3' : 'mirinae9';
    const storageKey = 'housing-shortlist:v1:' + site;
    const queryKey = 'shortlist';
    let memory = new Set();
    let storageFailed = false;
    let scheduled = false;
    let sortKey = 'name';
    let sortDirection = 1;
    let returnFocus = null;

    const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
    const validIds = values => Array.isArray(values) ? values.filter(id => typeof id === 'string' && items.has(id)) : [];

    function readStored() {
      if (storageFailed) return new Set(memory);
      try {
        const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
        return new Set(validIds(Array.isArray(value) ? value : value && value.ids));
      } catch (_) { return new Set(memory); }
    }
    memory = readStored();

    function save(ids) {
      memory = ids;
      try { localStorage.setItem(storageKey, JSON.stringify(Array.from(ids))); }
      catch (_) { storageFailed = true; }
      refresh();
    }

    const style = document.createElement('style');
    style.id = 'hsl-style';
    style.textContent = `
      .hsl-tools,.hsl-detail-actions,.hsl-dialog{color:var(--fg,#111827);font-family:inherit;font-size:13px;line-height:1.5}
      .hsl-tools{padding:8px 12px;border-bottom:1px solid var(--border,#e5e9f0);background:var(--bg,#fff);flex-shrink:0}
      .hsl-actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
      .hsl-button{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;padding:6px 10px;border:1px solid var(--border,#d4dae3);border-radius:8px;background:var(--surface,#f3f5f8);color:var(--fg,#111827);font:inherit;font-size:12px;font-weight:700;line-height:1.25;cursor:pointer;text-align:center}
      .hsl-button:hover:not(:disabled){background:var(--surface-2,#e9eef5)}
      .hsl-button:focus-visible,.hsl-dialog input:focus-visible,.hsl-dialog textarea:focus-visible,.hsl-scroll:focus-visible{outline:2px solid var(--accent,#2563eb);outline-offset:3px}
      .hsl-button:disabled{opacity:.5;cursor:default}
      .hsl-button[aria-pressed=true]{color:var(--fg,#111827);background:var(--surface-2,#edf1f6);border-color:var(--accent,#2563eb)}
      .hsl-button svg{width:17px;height:17px;flex-shrink:0;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
      .hsl-button[aria-pressed=true] svg{fill:currentColor}
      .hsl-row{display:flex;align-items:stretch;min-width:0;width:100%;border-bottom:1px solid var(--border,#e5e9f0)}
      .hsl-row>[data-id],.hsl-row>[data-complex-id]{flex:1;min-width:0;width:0;border-bottom:0}
      .hsl-row>.hsl-toggle{align-self:center;flex-shrink:0;flex-direction:column;gap:2px;min-width:44px;width:44px;min-height:48px;margin:4px 8px 4px 0;padding:5px 2px;font-size:11px;background:var(--bg,#fff)}
      .hsl-detail-actions{display:flex;align-items:center;gap:8px;margin:12px 0}
      .hsl-status{margin:7px 0 0;font-size:12px;overflow-wrap:anywhere;color:var(--fg,#111827)}
      .hsl-status:empty{display:none}
      .hsl-dialog{box-sizing:border-box;width:calc(100vw - 32px);max-width:1080px;max-height:calc(100dvh - 32px);margin:auto;padding:0;border:0;border-radius:14px;background:var(--bg,#fff);box-shadow:0 16px 48px rgba(0,0,0,.24);overflow:auto;overscroll-behavior:contain}
      .hsl-dialog::backdrop{background:rgba(0,0,0,.52)}
      .hsl-dialog *, .hsl-tools *{box-sizing:border-box}
      .hsl-dialog::selection,.hsl-dialog *::selection{background:var(--fg,#111827);color:var(--bg,#fff)}
      .hsl-dialog-head{position:sticky;top:0;z-index:3;background:var(--bg,#fff);display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid var(--border,#e5e9f0)}
      .hsl-dialog h2{font:inherit;font-size:18px;font-weight:800;margin:0;letter-spacing:-.02em}
      .hsl-dialog-body{padding:16px 18px 22px}
      .hsl-description{color:var(--sub,#5b6474);font-size:12px;margin:0 0 12px;max-width:72ch}
      .hsl-scroll{overflow-x:auto;width:100%;margin:12px 0;scrollbar-color:var(--sub,#5b6474) var(--surface,#f3f5f8);scrollbar-width:thin}
      .hsl-table{width:100%;border-collapse:separate;border-spacing:0;font-size:12px;white-space:nowrap;font-variant-numeric:tabular-nums}
      .hsl-table caption{text-align:left;font-weight:700;padding:0 0 8px}
      .hsl-table th,.hsl-table td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--border,#e5e9f0)}
      .hsl-table thead th{background:var(--surface,#f3f5f8);font-weight:700}
      .hsl-table tr>:first-child{position:sticky;left:0;z-index:1;max-width:160px;min-width:112px;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;background:var(--bg,#fff)}
      .hsl-table thead tr>:first-child{background:var(--surface,#f3f5f8);z-index:2}
      .hsl-table .hsl-button{background:transparent;min-height:44px;padding:5px;font-size:12px}
      .hsl-table small{display:block;color:var(--sub,#5b6474);font-size:11px;font-weight:400;margin-top:3px}
      .hsl-empty{margin:18px 0 24px;padding:8px 0}
      .hsl-dialog label{display:block;font-size:12px;font-weight:700;margin:16px 0 6px}
      .hsl-dialog textarea,.hsl-dialog input{width:100%;min-width:0;border:1px solid var(--border,#cbd5e1);border-radius:8px;background:var(--surface,#f3f5f8);color:var(--fg,#111827);font:inherit;font-size:13px;padding:10px;caret-color:var(--accent,#2563eb)}
      .hsl-dialog textarea{min-height:76px;resize:vertical;overflow-wrap:anywhere;word-break:break-all}
      .hsl-import-row{display:flex;align-items:center;gap:8px}
      .hsl-import-row .hsl-button{flex-shrink:0}
      .hsl-share{padding-top:4px;margin-top:16px;border-top:1px solid var(--border,#e5e9f0)}
      @media(max-width:600px){.hsl-dialog{width:calc(100vw - 16px);max-height:calc(100dvh - 16px);border-radius:12px}.hsl-dialog-head{padding:12px}.hsl-dialog-body{padding:12px 12px max(18px,env(safe-area-inset-bottom))}.hsl-table th,.hsl-table td{padding:8px}.hsl-tools{padding:7px 10px}.hsl-tools .hsl-button{padding:6px 8px}.hsl-row>.hsl-toggle{margin-right:5px}}
    `;
    document.head.appendChild(style);

    style.textContent += `
      .hsl-expand{display:none}
      @media(max-width:768px){
        .shell:not(.exp-map) .map-stage{height:36dvh}
        .shell:not(.exp-map) .drawer{height:64dvh}
        .shell.list-wide:not(.exp-map) .map-stage{height:12dvh}
        .shell.list-wide:not(.exp-map) .drawer{height:88dvh}
        .shell.list-wide:not(.exp-map) :is(.map-leg,#map-unavailable){display:none}
        .hsl-expand{display:inline-flex;margin-left:auto}
        .hsl-tools [data-hsl-action=share],.hsl-tools [data-hsl-action=import]{display:none}
        .hsl-tools .hsl-actions{flex-wrap:nowrap}
        .hsl-tools .hsl-button{min-height:40px}
        .hsl-tools{padding:4px 12px}
        .hsl-row .lrow-name{white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
      }`;
    const toolbar = document.createElement('div');
    toolbar.className = 'hsl-tools';
    toolbar.id = 'hsl-tools';
    toolbar.innerHTML = `<div class="hsl-actions" role="group" aria-label="찜한 후보 관리">
      <button type="button" class="hsl-button" data-hsl-action="compare" aria-haspopup="dialog" aria-controls="hsl-dialog">찜 비교 (0)</button>
      <button type="button" class="hsl-button" data-hsl-action="share">후보 링크 복사</button>
      <button type="button" class="hsl-button" data-hsl-action="import" aria-haspopup="dialog" aria-controls="hsl-dialog">링크 불러오기</button>
      </div><p class="hsl-status" id="hsl-status" role="status" aria-live="polite" aria-atomic="true"></p>`;
    const expand = document.createElement('button');
    expand.type = 'button';
    expand.className = 'hsl-button hsl-expand';
    expand.textContent = '목록 크게';
    expand.setAttribute('aria-pressed', 'false');
    const shell = document.getElementById('shell');
    const syncSize = () => {
      const wide = shell.classList.contains('list-wide') && !shell.classList.contains('exp-map');
      expand.textContent = wide ? '기본 크기' : '목록 크게';
      expand.setAttribute('aria-pressed', String(wide));
    };
    expand.addEventListener('click', () => {
      if (shell.classList.contains('exp-map')) {
        toggleMobileSheet();
        shell.classList.add('list-wide');
      } else shell.classList.toggle('list-wide');
      syncSize();
      requestAnimationFrame(() => { applyBounds(getVisible()); renderMap(getVisible()); });
    });
    new MutationObserver(syncSize).observe(shell, {attributes:true, attributeFilter:['class']});
    toolbar.querySelector('.hsl-actions').append(expand);
    panel.before(toolbar);

    const dialog = document.createElement('dialog');
    dialog.id = 'hsl-dialog';
    dialog.className = 'hsl-dialog';
    dialog.setAttribute('aria-labelledby', 'hsl-title');
    dialog.setAttribute('aria-describedby', 'hsl-description');
    dialog.innerHTML = `<div class="hsl-dialog-head"><h2 id="hsl-title">찜한 단지 비교</h2><button type="button" class="hsl-button" data-hsl-action="close" aria-label="찜 비교 닫기" autofocus>닫기</button></div>
      <div class="hsl-dialog-body"><p class="hsl-description" id="hsl-description"></p>
      <div id="hsl-results"></div><div class="hsl-share">
      <label for="hsl-share-url">현재 찜한 후보 링크</label><textarea id="hsl-share-url" rows="2" readonly spellcheck="false"></textarea>
      <div class="hsl-actions"><button type="button" class="hsl-button" data-hsl-action="copy">링크 복사</button></div>
      <form id="hsl-import-form"><label for="hsl-import-url">받은 후보 링크 불러오기</label>
      <div class="hsl-import-row"><input id="hsl-import-url" type="text" inputmode="url" autocomplete="off" placeholder="후보 링크 붙여넣기" aria-describedby="hsl-import-help"><button type="submit" class="hsl-button">불러오기</button></div>
      <p id="hsl-import-help" class="hsl-description">기존 찜에 추가합니다. 이미 찜한 단지는 유지됩니다.</p></form>
      <p class="hsl-status" id="hsl-dialog-status" role="status" aria-live="polite" aria-atomic="true"></p></div></div>`;
    document.body.appendChild(dialog);

    function announce(message) {
      const suffix = storageFailed ? ' 브라우저 저장이 차단되어 이 화면에서만 유지됩니다. 후보 링크를 복사해 보관하세요.' : '';
      document.getElementById('hsl-status').textContent = message + suffix;
      document.getElementById('hsl-dialog-status').textContent = message + suffix;
    }

    function shareUrl() {
      const url = new URL(location.href);
      url.searchParams.set(queryKey, site + ':' + Array.from(memory).join(','));
      return url.href;
    }

    function importLink(value) {
      let token;
      try { token = new URL(value, location.href).searchParams.get(queryKey); }
      catch (_) { return { ok: false, message: '링크 형식을 확인하고 다시 붙여넣어 주세요.' }; }
      if (!token || token.length > 12000) return { ok: false, message: '찜한 후보가 담긴 링크를 붙여넣어 주세요.' };
      const split = token.indexOf(':');
      if (token.slice(0, split) !== site || split < 0) return { ok: false, message: '다른 주택 공고의 후보 링크입니다. 같은 공고의 링크를 사용해 주세요.' };
      const incoming = token.slice(split + 1).split(',').filter(Boolean);
      const accepted = new Set(validIds(incoming));
      if (!accepted.size) return { ok: false, message: '이 공고에서 찾을 수 있는 후보가 없습니다. 링크를 확인해 주세요.' };
      const ids = readStored();
      memory.forEach(id => ids.add(id));
      let added = 0;
      accepted.forEach(id => { if (!ids.has(id)) { ids.add(id); added++; } });
      save(ids);
      const ignored = new Set(incoming.filter(id => !items.has(id))).size;
      return { ok: true, added, message: `후보 ${added}곳을 추가했습니다. 기존 찜을 포함해 ${ids.size}곳입니다.${ignored ? ` 찾을 수 없는 후보 ${ignored}곳은 제외했습니다.` : ''}` };
    }

    function toggle(id) {
      if (!items.has(id)) return;
      const ids = readStored();
      const removing = ids.has(id);
      if (removing) ids.delete(id); else ids.add(id);
      save(ids);
      announce(`${items.get(id).name} ${removing ? '찜을 해제했습니다.' : '단지를 찜했습니다.'} 현재 ${ids.size}곳.`);
    }

    const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>';

    function updateToggle(button, id) {
      const pressed = memory.has(id);
      const label = items.get(id).name + (pressed ? ' 찜 해제' : ' 찜하기');
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
      if (button.getAttribute('aria-pressed') !== String(pressed)) button.setAttribute('aria-pressed', String(pressed));
      const text = button.querySelector('[data-hsl-label]');
      const next = pressed ? '찜됨' : '찜';
      if (text && text.textContent !== next) text.textContent = next;
    }

    function makeToggle(id) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hsl-button hsl-toggle';
      button.dataset.hslToggle = id;
      button.innerHTML = heart + '<span data-hsl-label></span>';
      updateToggle(button, id);
      return button;
    }

    function selected() {
      try { return typeof selectedId !== 'undefined' ? selectedId : null; } catch (_) { return null; }
    }

    function augment() {
      panel.querySelectorAll('[data-id], [data-complex-id]').forEach(row => {
        const id = row.dataset.complexId || row.dataset.id;
        if (!items.has(id) || row.closest('.det') || row.parentElement.classList.contains('hsl-row')) return;
        // A sibling button preserves the original row's handlers and avoids nested buttons.
        const wrapper = document.createElement('div');
        wrapper.className = 'hsl-row';
        row.before(wrapper);
        wrapper.append(row, makeToggle(id));
      });
      const detail = panel.querySelector('.det');
      const id = detail && (detail.dataset.complexId || detail.dataset.id || selected());
      if (detail && items.has(id)) {
        let actions = detail.querySelector('.hsl-detail-actions');
        if (actions && actions.dataset.hslDetail !== id) { actions.remove(); actions = null; }
        if (!actions) {
          actions = document.createElement('div');
          actions.className = 'hsl-detail-actions';
          actions.dataset.hslDetail = id;
          actions.appendChild(makeToggle(id));
          const compare = document.createElement('button');
          compare.type = 'button'; compare.className = 'hsl-button';
          compare.dataset.hslAction = 'compare'; compare.textContent = '찜한 단지 비교';
          compare.setAttribute('aria-haspopup', 'dialog');
          actions.appendChild(compare);
          const hero = detail.querySelector('.det-hero');
          if (hero) hero.after(actions); else detail.prepend(actions);
        }
      }
      panel.querySelectorAll('[data-hsl-toggle]').forEach(button => {
        if (items.has(button.dataset.hslToggle)) updateToggle(button, button.dataset.hslToggle);
      });
    }

    function settings() {
      let management = true, conversion = true, modeLabel = '';
      try { if (typeof includeMgmt !== 'undefined') management = includeMgmt; } catch (_) { /* Defaults only if main script is unavailable. */ }
      try { if (typeof useMaxConv !== 'undefined') conversion = useMaxConv; } catch (_) { /* Mirinae has no conversion setting. */ }
      try {
        if (typeof recommendMode !== 'undefined') {
          if (happy && typeof RECOMMEND_MODES !== 'undefined') modeLabel = RECOMMEND_MODES[recommendMode].label;
          if (!happy && typeof SCORE_MODES !== 'undefined') modeLabel = SCORE_MODES[recommendMode].label;
        }
      } catch (_) { /* The representative score still comes from the host. */ }
      return { management, conversion, modeLabel };
    }

    function summary(item, visible) {
      const state = settings();
      const current = visible.get(item.id);
      const types = current ? current.matchedTypes : item.types;
      // Visible candidates reuse the exact representative selected by getVisible.
      // Hidden candidates remain comparable without changing any host filters.
      try {
        if (typeof summarizeTypes === 'function' && typeof scoreItem === 'function') {
          let representative = current && (current.scoreType || current.representative);
          let sc = current && current.sc;
          if (!representative) {
            const ranked = types.map(type => ({ type, sc: scoreItem(item, type), cost: happy ? activeTypeCost(type, state.conversion, state.management).totalMan : type.dep }))
              .sort((a, b) => (b.sc.total - a.sc.total) || (a.cost - b.cost) || (b.type.ex - a.type.ex));
            representative = ranked[0].type;
            sc = ranked[0].sc;
          }
          const sm = happy ? summarizeTypes([representative], state.conversion, state.management) : summarizeTypes([representative], state.management);
          return { ...item, matchedTypes: types, representative, sm, sc, outside: !current };
        }
      } catch (_) { /* Raw supply remains usable if the host's API changes. */ }
      return { ...item, matchedTypes: types, representative: null, sm: null, sc: null, outside: !current };
    }

    function renderComparison() {
      const state = settings();
      let visible = new Map();
      try { if (typeof getVisible === 'function') visible = new Map(getVisible().map(c => [c.id, c])); } catch (_) { /* Raw candidates remain available. */ }
      const rows = Array.from(memory, id => summary(items.get(id), visible));
      const cols = [
        ['name', '단지'], ['score', '총점'], ['deposit', happy ? '보증금' : '전세금'],
        ['monthly', '월 부담'], ['area', '대표 전용'], ['supply', happy ? '본모집 / 예비' : '공급 / 예비 모집'],
        ['nam', '을지로'], ['dogok', '도곡'], ['sum', '통근 합계']
      ];
      const value = (c, key) => {
        if (key === 'name') return c.name;
        if (key === 'score') return c.sc ? c.sc.total : null;
        if (key === 'deposit') return c.sm ? c.sm.minDepK : null;
        if (key === 'monthly') return c.sm ? (happy ? c.sm.minTot : c.sm.monMin) : null;
        if (key === 'area') return c.sm ? c.sm.maxEx : Math.max(...c.types.map(t => t.ex));
        if (key === 'supply') return c.matchedTypes.reduce((total, t) => total + (happy ? t.prio + t.gen : t.u), 0);
        return c[key];
      };
      rows.sort((a, b) => {
        const av = value(a, sortKey), bv = value(b, sortKey);
        if (av == null) return bv == null ? 0 : 1;
        if (bv == null) return -1;
        return (typeof av === 'string' ? av.localeCompare(bv, 'ko') : av - bv) * sortDirection;
      });
      document.getElementById('hsl-title').textContent = `찜한 단지 비교 (${rows.length}곳)`;
      document.getElementById('hsl-description').textContent = `찜한 단지는 모두 표시합니다. 목록에 보이는 후보는 같은 대표 평형을 사용하고, 조건 밖 후보는 전체 평형 중 최고점 기준입니다. ${state.modeLabel ? state.modeLabel + ' · ' : ''}${happy ? (state.conversion ? '최대 전환' : '기본 임대 조건') + ' · ' : ''}${state.management ? '관리비 15만 포함' : '관리비 별도'}. 점수·금액·면적은 모두 같은 대표 평형 기준입니다. 표는 좌우로 스크롤할 수 있습니다.`;
      const results = document.getElementById('hsl-results');
      const active = document.activeElement;
      const focusSort = active && results.contains(active) ? active.dataset.hslSort : null;
      const focusRemove = active && results.contains(active) ? active.dataset.hslToggle : null;
      if (!rows.length) {
        results.innerHTML = '<p class="hsl-empty">아직 찜한 단지가 없습니다. 목록이나 상세 화면의 찜 버튼을 누르거나 받은 후보 링크를 불러오세요.</p>';
      } else {
        const headers = cols.map(([key, label]) => `<th scope="col"${sortKey === key ? ` aria-sort="${sortDirection === 1 ? 'ascending' : 'descending'}"` : ''}><button type="button" class="hsl-button" data-hsl-sort="${key}">${label}${sortKey === key ? (sortDirection === 1 ? ' ↑' : ' ↓') : ''}</button></th>`).join('');
        results.innerHTML = `<div class="hsl-scroll" tabindex="0" role="region" aria-label="찜한 단지 비교표, 좌우 스크롤"><table class="hsl-table"><caption>찜한 ${rows.length}곳만 비교</caption><thead><tr>${headers}<th scope="col">찜 관리</th></tr></thead><tbody>${rows.map(c => {
          const s = c.sm;
          const rep = c.representative;
          const area = rep ? `${rep.ex}㎡ (${rep.py}평)` : '상세 참고';
          const deposit = s ? (happy ? s.depRange : s.depRangeEok) : '상세 참고';
          const count = value(c, 'supply');
          const supply = happy
            ? `본모집 ${esc(count)}호<small>예비 ${esc(c.matchedTypes.reduce((n, t) => n + t.res, 0))}명${rep ? ` · 대표형 본모집 ${esc(rep.prio + rep.gen)}호` : ''}</small>`
            : `${String(c.moveIn || '').includes('예비') ? '예비 모집' : '공급'} ${esc(count)}호<small>${esc(c.subcat)}</small>`;
          return `<tr data-hsl-row="${esc(c.id)}"><th scope="row">${esc(c.name)}<small>${esc(c.gu)} · ${c.outside ? '조건 밖 · 전체 평형 기준' : '목록과 같은 대표 평형'}</small></th><td>${c.sc && Number.isFinite(c.sc.total) ? esc(c.sc.total) + '점' : '–'}</td><td>${esc(deposit)}</td><td>${s ? esc(s.monRange) : '상세 참고'}</td><td>${esc(area)}<small>${rep ? '대표 ' + esc(rep.ac) + '형' : ''}</small></td><td>${supply}</td><td>${esc(c.nam)}분</td><td>${esc(c.dogok)}분</td><td>${esc(c.sum)}분</td><td><button type="button" class="hsl-button" data-hsl-toggle="${esc(c.id)}" aria-pressed="true" aria-label="${esc(c.name)} 찜 해제">찜 해제</button></td></tr>`;
        }).join('')}</tbody></table></div>`;
      }
      if (focusSort) results.querySelectorAll('[data-hsl-sort]').forEach(b => { if (b.dataset.hslSort === focusSort) b.focus(); });
      if (focusRemove) {
        const next = Array.from(results.querySelectorAll('[data-hsl-toggle]')).find(b => b.dataset.hslToggle === focusRemove) || results.querySelector('[data-hsl-toggle]') || dialog.querySelector('[data-hsl-action="close"]');
        next.focus();
      }
      document.getElementById('hsl-share-url').value = memory.size ? shareUrl() : '';
      dialog.querySelector('[data-hsl-action="copy"]').disabled = !memory.size;
    }

    function refresh() {
      augment();
      const compare = toolbar.querySelector('[data-hsl-action="compare"]');
      const label = `찜 비교·공유 (${memory.size})`;
      if (compare.textContent !== label) compare.textContent = label;
      toolbar.querySelector('[data-hsl-action="share"]').disabled = !memory.size;
      if (dialog.open) renderComparison();
    }

    function open(mode) {
      if (!dialog.open) {
        returnFocus = document.activeElement;
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else { announce('찜 비교는 최신 브라우저에서 이용할 수 있습니다.'); return; }
      }
      renderComparison();
      if (mode === 'import') document.getElementById('hsl-import-url').focus();
      if (mode === 'share') {
        const field = document.getElementById('hsl-share-url');
        field.focus(); field.select();
      }
    }

    async function copyLink() {
      if (!memory.size) { open(); return; }
      const url = shareUrl();
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('clipboard unavailable');
        await navigator.clipboard.writeText(url);
        announce(`찜한 ${memory.size}곳의 후보 링크를 복사했습니다.`);
      } catch (_) {
        open('share');
        announce('자동 복사가 차단되었습니다. 선택된 후보 링크를 길게 누르거나 복사 단축키로 복사하세요.');
      }
    }

    function handleClick(event) {
      if (!(event.target instanceof Element)) return;
      const toggleButton = event.target.closest('[data-hsl-toggle]');
      const actionButton = event.target.closest('[data-hsl-action]');
      const sortButton = event.target.closest('[data-hsl-sort]');
      if (!toggleButton && !actionButton && !sortButton) return;
      event.stopPropagation();
      if (toggleButton) { toggle(toggleButton.dataset.hslToggle); return; }
      if (sortButton) {
        if (sortKey === sortButton.dataset.hslSort) sortDirection *= -1;
        else { sortKey = sortButton.dataset.hslSort; sortDirection = ['score', 'area', 'supply'].includes(sortKey) ? -1 : 1; }
        renderComparison(); return;
      }
      const action = actionButton.dataset.hslAction;
      if (action === 'close') dialog.close();
      else if (action === 'compare') open();
      else if (action === 'import') open('import');
      else if (action === 'share' || action === 'copy') copyLink();
    }
    // Capture prevents a host's delegated list handler from also selecting the row.
    document.addEventListener('click', handleClick, true);
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      if (returnFocus && returnFocus.isConnected) returnFocus.focus();
      else toolbar.querySelector('[data-hsl-action="compare"]').focus();
    });
    dialog.addEventListener('keydown', event => {
      // Keep the host's overlay Escape/arrow shortcuts out of this native dialog.
      event.stopPropagation();
    });
    document.getElementById('hsl-import-form').addEventListener('submit', event => {
      event.preventDefault();
      const field = document.getElementById('hsl-import-url');
      const result = importLink(field.value.trim());
      field.setAttribute('aria-invalid', String(!result.ok));
      announce(result.message);
      if (result.ok) field.value = '';
    });
    new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; refresh(); });
    }).observe(panel, { childList: true, subtree: true });
    window.addEventListener('storage', event => {
      if (event.key !== storageKey && event.key !== null) return;
      memory = readStored(); refresh();
      announce(`다른 탭에서 찜한 후보가 변경되었습니다. 현재 ${memory.size}곳.`);
    });
    window.addEventListener('hashchange', () => { if (dialog.open) renderComparison(); });
    refresh();
    if (new URL(location.href).searchParams.has(queryKey)) {
      const result = importLink(location.href);
      announce(result.message);
      // Consume a successfully saved import so a later reload cannot resurrect
      // candidates the reader subsequently removed. Keep all other URL state.
      if (result.ok && !storageFailed) {
        const clean = new URL(location.href);
        clean.searchParams.delete(queryKey);
        try { history.replaceState(history.state, '', clean.href); } catch (_) { /* file: hosts may restrict history. */ }
      }
    }
    // Read-only state plus explicit actions for host integration and smoke tests.
    window.HousingShortlist = Object.freeze({
      site, storageKey, getIds: () => Array.from(memory), shareUrl, open,
      importLink(value) { const result = importLink(value); announce(result.message); return result; }, refresh
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
