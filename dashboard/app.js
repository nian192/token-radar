// Launch Radar's page: renders the board from window.RADAR, filters and sorts
// it, and opens one protocol's detail view. The board arrives ranked; the
// page never re-scores a row, it only shows the value and the farm plan the
// board carries. State lives in the URL hash, so a filtered view and a detail
// view are each one link: #q=, #category=, #chain=, #watchlist=1, #early=1,
// #p=<slug>.

(function () {
  'use strict';

  var data = window.RADAR;
  var M = window.RADAR_MODEL;
  var root = document.querySelector('main');

  if (!data || !data.rows || !M) {
    root.insertAdjacentHTML('afterbegin', '<p class="error">The board data did not load. The page needs data.js beside dashboard/.</p>');
    return;
  }

  var bySlug = {};
  data.rows.forEach(function (r) { bySlug[r.slug] = r; });

  // ------------------------------------------------------------ header facts

  document.getElementById('source-line').textContent =
    'Snapshot ' + data.as_of + ', ' + data.source + ', TVL floor ' + M.fmtUsd(data.floor_usd) +
    '. ' + data.board_size + ' protocols ranked; ' + data.watchlist_size + ' on the watchlist.';

  var facts = [
    ['Protocols scanned', String(data.snapshot_size)],
    ['Record no token', String(data.no_token_count)],
    ['Board rows', String(data.board_size)],
    ['Watchlist covered', data.watchlist_size + ' of ' + data.watchlist_size],
    ['Early rows', String(data.early_size)],
  ];
  document.getElementById('facts').innerHTML = facts.map(function (f) {
    return '<div class="fact"><span class="fact-num">' + esc(f[1]) + '</span><span class="fact-label">' + esc(f[0]) + '</span></div>';
  }).join('');

  // ------------------------------------------------------------ comparables

  var compsBody = document.querySelector('#comps tbody');
  var compRows = data.multiples.map(function (m) {
    return '<tr><td>' + esc(m.category) + '</td><td>' + m.samples + '</td><td>' + M.fmtMultiple(m.multiple) + '</td></tr>';
  }).join('');
  compRows += '<tr class="global"><td>All categories (global median)</td><td>' + data.global_samples + '</td><td>' + M.fmtMultiple(data.global_multiple) + '</td></tr>';
  compsBody.innerHTML = compRows;

  // ------------------------------------------------------------ filter options

  var categories = [];
  var chains = [];
  data.rows.forEach(function (r) {
    if (r.category && categories.indexOf(r.category) === -1) categories.push(r.category);
    (r.chains || []).forEach(function (c) { if (chains.indexOf(c) === -1) chains.push(c); });
  });
  categories.sort();
  chains.sort();
  fillSelect(document.getElementById('category'), categories);
  fillSelect(document.getElementById('chain'), chains);

  function fillSelect(sel, values) {
    values.forEach(function (v) {
      var opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      sel.appendChild(opt);
    });
  }

  // ------------------------------------------------------------ state

  var state = { q: '', category: '', chain: '', watchlist: false, early: false, tab: 'board', sortKey: 'rank', sortDir: 1, slug: null };

  function readHash() {
    var h = new URLSearchParams(location.hash.slice(1));
    state.q = h.get('q') || '';
    state.category = h.get('category') || '';
    state.chain = h.get('chain') || '';
    state.watchlist = h.get('watchlist') === '1';
    state.early = h.get('early') === '1';
    state.tab = h.get('tab') === 'live' ? 'live' : 'board';
    state.slug = h.get('p') || null;
  }

  function writeHash() {
    var h = new URLSearchParams();
    if (state.q) h.set('q', state.q);
    if (state.category) h.set('category', state.category);
    if (state.chain) h.set('chain', state.chain);
    if (state.watchlist) h.set('watchlist', '1');
    if (state.early) h.set('early', '1');
    if (state.tab === 'live') h.set('tab', 'live');
    if (state.slug) h.set('p', state.slug);
    var s = h.toString();
    history.replaceState(null, '', s ? '#' + s : location.pathname + location.search);
  }

  // ------------------------------------------------------------ filtering

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return data.rows.filter(function (r) {
      if (state.watchlist && !r.watchlist) return false;
      if (state.early && r.watchlist) return false;
      if (state.category && r.category !== state.category) return false;
      if (state.chain && (r.chains || []).indexOf(state.chain) === -1) return false;
      if (q && r.name.toLowerCase().indexOf(q) === -1 && r.slug.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function sorted(rows) {
    var key = state.sortKey;
    var dir = state.sortDir;
    return rows.slice().sort(function (a, b) {
      var va = key === 'name' || key === 'category' ? String(a[key] || '') : num(a, key);
      var vb = key === 'name' || key === 'category' ? String(b[key] || '') : num(b, key);
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return a.rank - b.rank;
    });
  }

  function num(r, key) {
    var v = r[key];
    if (v === null || v === undefined) return key === 'change_7d' ? -Infinity : Infinity;
    return v;
  }

  // ------------------------------------------------------------ rendering

  var boardBody = document.querySelector('#board tbody');
  var liveBody = document.querySelector('#live tbody');
  var countEl = document.getElementById('count');

  function render() {
    var rows = sorted(filtered());
    boardBody.innerHTML = rows.map(rowHtml).join('');
    document.getElementById('board-empty').hidden = rows.length !== 0;
    countEl.textContent = state.tab === 'board'
      ? rows.length + ' of ' + data.board_size + ' ranked protocols shown'
      : data.live_size + ' protocols whose token already trades, set aside';
    renderLive();
    syncControls();
    document.querySelectorAll('#board thead th[data-sort]').forEach(function (th) {
      th.setAttribute('aria-sort', th.dataset.sort === state.sortKey ? (state.sortDir === 1 ? 'ascending' : 'descending') : 'none');
    });
  }

  function rowHtml(r) {
    var change = r.change_7d === null ? '<span class="na">n/a</span>' : '<span class="' + (r.change_7d > 0 ? 'up' : r.change_7d < 0 ? 'down' : '') + '">' + M.fmtPct(r.change_7d) + '</span>';
    var chainList = (r.chains || []).slice(0, 3).join(', ') + ((r.chains || []).length > 3 ? ' +' + ((r.chains || []).length - 3) : '');
    var star = r.watchlist ? ' <span class="star" title="On the watchlist">★</span>' : '';
    return '<tr data-slug="' + esc(r.slug) + '" tabindex="0">' +
      '<td class="num">' + r.rank + '</td>' +
      '<td><button type="button" class="name-btn" data-slug="' + esc(r.slug) + '">' + esc(r.name) + '</button>' + star + '<span class="slug">' + esc(r.slug) + '</span></td>' +
      '<td>' + esc(r.category || 'Uncategorized') + '</td>' +
      '<td>' + esc(chainList || '—') + '</td>' +
      '<td class="num">' + M.fmtUsd(r.tvl_usd) + '</td>' +
      '<td class="num">' + change + '</td>' +
      '<td class="num">' + M.fmtAge(r.age_days) + '</td>' +
      '<td class="num strong">' + M.fmtUsd(r.implied_value_usd) + '<span class="mult">×' + (Math.round(r.multiple * 100) / 100) + '</span></td>' +
      '</tr>';
  }

  function renderLive() {
    liveBody.innerHTML = data.live.map(function (r) {
      var change = r.change_7d === null ? '<span class="na">n/a</span>' : '<span class="' + (r.change_7d > 0 ? 'up' : r.change_7d < 0 ? 'down' : '') + '">' + M.fmtPct(r.change_7d) + '</span>';
      return '<tr><td>' + esc(r.name) + '<span class="slug">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || 'Uncategorized') + '</td>' +
        '<td>' + esc((r.chains || []).join(', ') || '—') + '</td>' +
        '<td class="num">' + M.fmtUsd(r.tvl_usd) + '</td>' +
        '<td class="num">' + M.fmtUsd(r.mcap_usd) + '</td>' +
        '<td class="num">' + change + '</td></tr>';
    }).join('');
  }

  function syncControls() {
    document.getElementById('q').value = state.q;
    document.getElementById('category').value = state.category;
    document.getElementById('chain').value = state.chain;
    document.getElementById('watchlist').checked = state.watchlist;
    document.getElementById('early').checked = state.early;
    document.getElementById('tab-board').setAttribute('aria-selected', state.tab === 'board' ? 'true' : 'false');
    document.getElementById('tab-live').setAttribute('aria-selected', state.tab === 'live' ? 'true' : 'false');
    document.getElementById('board-view').hidden = state.tab !== 'board';
    document.getElementById('live-view').hidden = state.tab !== 'live';
    document.getElementById('filters').style.display = state.tab === 'board' ? '' : 'none';
  }

  // ------------------------------------------------------------ detail view

  var dialog = document.getElementById('detail');
  var detailTitle = document.getElementById('detail-title');
  var detailBody = document.getElementById('detail-body');
  var lastFocus = null;

  function openDetail(slug) {
    var r = bySlug[slug];
    if (!r) return;
    lastFocus = document.activeElement;
    detailTitle.textContent = r.name;
    var recomputed = M.impliedOf(r);
    var diff = recomputed - r.implied_value_usd;
    var steps = M.farmSteps({ name: r.name, category: r.category, chains: r.chains, tvl_usd: r.tvl_usd }, r.age_days);
    detailBody.innerHTML =
      '<p class="detail-meta">Rank ' + r.rank + ' of ' + data.board_size +
      ' · ' + esc(r.category || 'Uncategorized') + ' · ' + esc((r.chains || []).join(', ') || 'no chain listed') +
      (r.watchlist ? ' · <span class="star">★ Watchlist</span>' : '') + '</p>' +
      '<p class="detail-status">The snapshot records no token for this protocol: no market cap, no listing id, no symbol. That is a record, not a promise — it may never launch.</p>' +
      '<dl class="eq">' +
      '<div><dt>TVL</dt><dd>' + M.fmtUsdFull(r.tvl_usd) + '</dd></div>' +
      '<div><dt>Category multiple</dt><dd>' + M.fmtMultiple(r.multiple) + ' (' + (r.multiple_basis === 'category' ? 'median of ' + r.multiple_samples + ' traded ' + esc(r.category || '') + ' protocols' : 'global median of ' + r.multiple_samples + ' traded protocols') + ')</dd></div>' +
      '<div><dt>Growth factor</dt><dd>' + M.fmtFactor(r.growth_multiplier) + ' (7d ' + M.fmtPct(r.change_7d) + ')</dd></div>' +
      '<div><dt>Age factor</dt><dd>' + M.fmtFactor(r.age_multiplier) + ' (listed ' + (r.listed_at || 'date not recorded') + ', ' + M.fmtAge(r.age_days) + ')</dd></div>' +
      '<div class="total"><dt>Implied value</dt><dd>' + M.fmtUsdFull(r.implied_value_usd) + '</dd></div>' +
      '</dl>' +
      '<p class="note">Recomputed from the rounded factors shown: ' + M.fmtUsdFull(recomputed) +
      (diff === 0 ? ' — identical.' : ' — differs by ' + M.fmtUsdFull(Math.abs(diff)) + ' from the board value, which is computed before the factors are rounded.') + '</p>' +
      '<h3>Farm plan</h3>' +
      '<ol class="steps">' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<p class="note">Costs and times are planning figures from the protocol\'s own record, not quotes. Gas moves; check the chain before you transact.</p>';
    state.slug = slug;
    writeHash();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    document.getElementById('detail-close').focus();
  }

  function closeDetail() {
    if (dialog.open) dialog.close();
    if (state.slug) { state.slug = null; writeHash(); }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.getElementById('detail-close').addEventListener('click', closeDetail);
  dialog.addEventListener('close', function () {
    if (state.slug) { state.slug = null; writeHash(); }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  });
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) closeDetail();
  });

  boardBody.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-slug]');
    if (btn) openDetail(btn.getAttribute('data-slug'));
  });
  boardBody.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-slug]')) {
      e.preventDefault();
      openDetail(e.target.getAttribute('data-slug'));
    }
  });

  // ------------------------------------------------------------ controls

  document.getElementById('q').addEventListener('input', function (e) {
    state.q = e.target.value;
    writeHash();
    render();
  });
  document.getElementById('category').addEventListener('change', function (e) {
    state.category = e.target.value;
    writeHash();
    render();
  });
  document.getElementById('chain').addEventListener('change', function (e) {
    state.chain = e.target.value;
    writeHash();
    render();
  });
  document.getElementById('watchlist').addEventListener('change', function (e) {
    state.watchlist = e.target.checked;
    if (state.watchlist) state.early = false;
    writeHash();
    render();
  });
  document.getElementById('early').addEventListener('change', function (e) {
    state.early = e.target.checked;
    if (state.early) state.watchlist = false;
    writeHash();
    render();
  });
  document.getElementById('tab-board').addEventListener('click', function () {
    state.tab = 'board';
    writeHash();
    render();
  });
  document.getElementById('tab-live').addEventListener('click', function () {
    state.tab = 'live';
    writeHash();
    render();
  });
  document.querySelectorAll('#board thead th[data-sort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var key = th.dataset.sort;
      if (state.sortKey === key) {
        state.sortDir = -state.sortDir;
      } else {
        state.sortKey = key;
        state.sortDir = key === 'name' || key === 'category' ? 1 : -1;
      }
      render();
    });
  });

  window.addEventListener('hashchange', function () {
    readHash();
    render();
    if (state.slug) openDetail(state.slug);
  });

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ------------------------------------------------------------ start

  readHash();
  render();
  if (state.slug) openDetail(state.slug);

  document.getElementById('foot-line').textContent =
    'Launch Radar · snapshot ' + data.as_of + ' from ' + data.source +
    ' · model ' + data.model_version + ' · ' + data.board_size + ' rows ranked, ' +
    data.live_size + ' live protocols set aside · implied values are a ranking device, not a prediction.';
})();
