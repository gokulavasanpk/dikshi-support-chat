(() => {
  const ADMIN_TOKEN_KEY = 'wa_support_admin_token';
  const SUPPORT_TOKEN_KEY = 'wa_support_member_token';
  const DEV_TOKEN_KEY = 'wa_support_dev_token';
  const HW_TOKEN_KEY = 'wa_support_hw_token';
  const TIME_FORMAT_KEY = 'wa_time_format';

  const histAuthGate = document.getElementById('histAuthGate');
  const histApp = document.getElementById('histApp');
  const histFromDate = document.getElementById('histFromDate');
  const histToDate = document.getElementById('histToDate');
  const histSearchInput = document.getElementById('histSearchInput');
  const histSupportFilter = document.getElementById('histSupportFilter');
  const histDevFilter = document.getElementById('histDevFilter');
  const histHwFilter = document.getElementById('histHwFilter');
  const histStatusFilter = document.getElementById('histStatusFilter');
  const histRefreshBtn = document.getElementById('histRefreshBtn');
  const histKpiToggleBtn = document.getElementById('histKpiToggleBtn');
  const histKpis = document.getElementById('histKpis');
  const histTodayTeamBody = document.getElementById('histTodayTeamBody');
  const histTodayTeamSection = document.getElementById('histTodayTeamSection');
  const histTodayTeamFilter = document.getElementById('histTodayTeamFilter');
  let todayTeamBuckets = [];
  const histExportCsvBtn = document.getElementById('histExportCsvBtn');
  const histExportPdfBtn = document.getElementById('histExportPdfBtn');
  const histTableBody = document.getElementById('histTableBody');
  const presetBtns = Array.from(document.querySelectorAll('.hist-preset-btn'));

  const kpiTotal = document.getElementById('kpiTotal');
  const kpiDev = document.getElementById('kpiDev');
  const kpiHw = document.getElementById('kpiHw');
  const kpiPending = document.getElementById('kpiPending');
  const kpiUnassigned = document.getElementById('kpiUnassigned');
  const kpiResolved = document.getElementById('kpiResolved');

  const fromParam = (new URLSearchParams(window.location.search).get('from') || '').toLowerCase();
  const referrerLower = (document.referrer || '').toLowerCase();
  const sourceRole = ['support', 'developer', 'hardware', 'admin'].includes(fromParam)
    ? fromParam
    : (referrerLower.includes('/support') ? 'support'
      : referrerLower.includes('/developer') ? 'developer'
      : referrerLower.includes('/hardware') ? 'hardware'
      : referrerLower.includes('/admin') ? 'admin' : '');

  const roleTokenMap = {
    admin: localStorage.getItem(ADMIN_TOKEN_KEY),
    support: localStorage.getItem(SUPPORT_TOKEN_KEY),
    developer: localStorage.getItem(DEV_TOKEN_KEY),
    hardware: localStorage.getItem(HW_TOKEN_KEY),
  };

  const token =
    (sourceRole && roleTokenMap[sourceRole]) ||
    roleTokenMap.admin ||
    roleTokenMap.support ||
    roleTokenMap.developer ||
    roleTokenMap.hardware;

  let canEditHistory = false;
  let defaultFilterTarget = null;
  let defaultFilterApplied = { support: false, developer: false, hardware: false };
  try {
    const rawB64 = token ? token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/') : '';
    const paddedB64 = rawB64 ? rawB64 + '='.repeat((4 - (rawB64.length % 4)) % 4) : '';
    const payload = paddedB64 ? JSON.parse(atob(paddedB64)) : null;
    canEditHistory = ['admin', 'support', 'developer', 'hardware'].includes(String(payload?.role || '').toLowerCase());
    const loggedRole = String(payload?.role || '').toLowerCase();
    const loggedName = String(payload?.name || '').trim();
    if (['support', 'developer', 'hardware'].includes(loggedRole) && loggedName) {
      defaultFilterTarget = { role: loggedRole, name: loggedName };
    }
  } catch {}
  let allRows = [];
  let filteredRows = [];
  let memberPools = { supportMembers: [], developerMembers: [], hardwareMembers: [] };
  let editingUserId = null;
  let supportChart = null;
  let statusChart = null;
  let devChart = null;

  if (!token) {
    histAuthGate.classList.remove('wa-hidden');
    return;
  }
  histApp.classList.remove('wa-hidden');

  function setupHistoryColumnResizing() {
    const table = document.querySelector('.excel-table');
    const headerCells = Array.from(table?.querySelectorAll('thead th[data-col-index]') || [])
      .sort((a, b) => Number(a.dataset.colIndex) - Number(b.dataset.colIndex));
    if (!table || !headerCells.length) return;

    const storageKey = 'wa_history_column_widths_v2';
    const resetColumnsBtn = document.getElementById('histResetColumnsBtn');
    const lessViewBtn = document.getElementById('histLessViewBtn');
    const lessViewStorageKey = 'wa_history_less_view_v1';
    const hiddenColumnIndices = new Set([2, 5, 13]);
    let isLessView = localStorage.getItem(lessViewStorageKey) === 'true';
    const minWidth = 48;
    const maxWidth = 900;
    const clampWidth = (width) => Math.round(Math.max(minWidth, Math.min(maxWidth, width)));
    let columnWidths;
    const savedWidths = localStorage.getItem(storageKey);

    if (savedWidths) {
      try {
        const parsedWidths = JSON.parse(savedWidths);
        if (
          Array.isArray(parsedWidths) &&
          parsedWidths.length === headerCells.length &&
          parsedWidths.every((width) => Number.isFinite(Number(width)) && Number(width) > 0)
        ) {
          columnWidths = parsedWidths.map((width) => clampWidth(Number(width)));
        } else {
          console.warn('Ignoring invalid saved History table column widths.');
        }
      } catch (error) {
        console.warn('Could not parse saved History table column widths.', error);
      }
    }

    if (!columnWidths) {
      columnWidths = headerCells.map((cell) => clampWidth(cell.getBoundingClientRect().width));
    }

    const colgroup = document.createElement('colgroup');
    const columns = columnWidths.map((width) => {
      const column = document.createElement('col');
      column.style.width = `${width}px`;
      colgroup.appendChild(column);
      return column;
    });
    table.insertBefore(colgroup, table.firstChild);
    table.style.tableLayout = 'fixed';
    table.style.minWidth = '0';
    table.classList.toggle('hist-less-view', isLessView);

    const updateTableWidth = () => {
      const visibleWidth = columnWidths.reduce(
        (total, width, index) => total + (isLessView && hiddenColumnIndices.has(index) ? 0 : width),
        0
      );
      table.style.width = `${visibleWidth}px`;
    };
    const saveColumnWidths = () => {
      localStorage.setItem(storageKey, JSON.stringify(columnWidths));
    };
    const updateColumnWidth = (index, width) => {
      columnWidths[index] = clampWidth(width);
      columns[index].style.width = `${columnWidths[index]}px`;
      updateTableWidth();
      headerCells[index].querySelector('.hist-column-resizer')
        ?.setAttribute('aria-valuenow', String(columnWidths[index]));
    };

    updateTableWidth();

    if (lessViewBtn) {
      const updateLessViewButton = () => {
        lessViewBtn.textContent = isLessView ? 'Full View' : 'Less View';
        lessViewBtn.setAttribute('aria-pressed', String(isLessView));
      };
      updateLessViewButton();
      lessViewBtn.addEventListener('click', () => {
        isLessView = !isLessView;
        table.classList.toggle('hist-less-view', isLessView);
        updateLessViewButton();
        updateTableWidth();
        localStorage.setItem(lessViewStorageKey, String(isLessView));
      });
    }

    if (resetColumnsBtn) {
      resetColumnsBtn.addEventListener('click', () => {
        const rows = Array.from(table.tBodies[0]?.rows || [])
          .filter((row) => row.cells.length === headerCells.length);
        const measureLayer = document.createElement('div');
        measureLayer.style.cssText = 'position:fixed;left:-10000px;top:0;white-space:nowrap;visibility:hidden;pointer-events:none;';

        const createMeasureProbe = (content, referenceCell, useHtml) => {
          const probe = document.createElement('div');
          const style = window.getComputedStyle(referenceCell);
          probe.style.cssText = `display:inline-block;width:max-content;max-width:none;white-space:nowrap;box-sizing:content-box;font:${style.font};line-height:${style.lineHeight};padding-left:${style.paddingLeft};padding-right:${style.paddingRight};`;
          if (useHtml) probe.innerHTML = content;
          else probe.textContent = content;
          measureLayer.appendChild(probe);
          return probe;
        };

        const probesByColumn = headerCells.map((header, index) => {
          if (index === 6 || index === 13) return 240;
          const probes = [createMeasureProbe(header.textContent.trim(), header, false)];
          rows.forEach((row) => {
            probes.push(createMeasureProbe(row.cells[index].innerHTML, row.cells[index], true));
          });
          return probes;
        });

        document.body.appendChild(measureLayer);
        const resetWidths = probesByColumn.map((probes) => {
          if (typeof probes === 'number') return probes;
          const widestContent = probes.reduce(
            (widest, probe) => Math.max(widest, probe.getBoundingClientRect().width),
            0
          );
          return clampWidth(Math.ceil(widestContent + 8));
        });
        measureLayer.remove();

        resetWidths.forEach((width, index) => {
          updateColumnWidth(index, width);
        });
        saveColumnWidths();
      });
    }

    headerCells.forEach((header, index) => {
      const label = header.textContent.trim();
      const handle = document.createElement('span');
      handle.className = 'hist-column-resizer';
      handle.setAttribute('role', 'separator');
      handle.setAttribute('tabindex', '0');
      handle.setAttribute('aria-orientation', 'vertical');
      handle.setAttribute('aria-label', `Resize ${label} column`);
      handle.setAttribute('aria-valuemin', String(minWidth));
      handle.setAttribute('aria-valuemax', String(maxWidth));
      handle.setAttribute('aria-valuenow', String(columnWidths[index]));
      handle.title = 'Drag to resize; use the left and right arrow keys';

      handle.addEventListener('pointerdown', (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        event.preventDefault();
        const startX = event.clientX;
        const startWidth = columnWidths[index];
        document.body.classList.add('hist-column-resizing');

        const resize = (moveEvent) => {
          updateColumnWidth(index, startWidth + moveEvent.clientX - startX);
        };
        const finish = () => {
          document.removeEventListener('pointermove', resize);
          document.removeEventListener('pointerup', finish);
          document.removeEventListener('pointercancel', finish);
          document.body.classList.remove('hist-column-resizing');
          saveColumnWidths();
        };

        document.addEventListener('pointermove', resize);
        document.addEventListener('pointerup', finish);
        document.addEventListener('pointercancel', finish);
      });

      handle.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        updateColumnWidth(index, columnWidths[index] + direction * (event.shiftKey ? 40 : 12));
        saveColumnWidths();
      });

      header.appendChild(handle);
    });
  }

  setupHistoryColumnResizing();

  function toLocalYmd(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function localDateRangeToIso(fromYmd, toYmd) {
    const params = new URLSearchParams();
    if (fromYmd) {
      const [y, m, d] = fromYmd.split('-').map(Number);
      const start = new Date(y, m - 1, d, 0, 0, 0, 0);
      params.set('fromIso', start.toISOString());
    }
    if (toYmd) {
      const [y, m, d] = toYmd.split('-').map(Number);
      const end = new Date(y, m - 1, d, 23, 59, 59, 999);
      params.set('toIso', end.toISOString());
    }
    return params.toString();
  }

  function parseHistoryDate(isoOrSqlite) {
    if (!isoOrSqlite) return '';
    const norm = isoOrSqlite.includes('T') ? isoOrSqlite : isoOrSqlite.replace(' ', 'T') + 'Z';
    const d = new Date(norm);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function formatHistoryDate(isoOrSqlite) {
    const d = parseHistoryDate(isoOrSqlite);
    if (!d) return '';
    return d.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatHistoryTime(isoOrSqlite) {
    const d = parseHistoryDate(isoOrSqlite);
    if (!d) return '';
    const use24 = localStorage.getItem(TIME_FORMAT_KEY) === '24h';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: !use24 });
  }

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setPreset(range) {
    presetBtns.forEach((b) => b.classList.toggle('active', b.dataset.range === range));
    const now = new Date();
    if (range === 'today') {
      const today = toLocalYmd(now);
      histFromDate.value = today;
      histToDate.value = today;
    } else if (range === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const ymd = toLocalYmd(y);
      histFromDate.value = ymd;
      histToDate.value = ymd;
    } else {
      histFromDate.value = '';
      histToDate.value = '';
    }
  }

  function populateSupportFilter() {
    if (!histSupportFilter) return;
    const prev = histSupportFilter.value || 'all';
    const namesSet = new Set(allRows.map((r) => r.support_member || 'Unassigned').filter(Boolean));
    let targetDefault = null;
    if (!defaultFilterApplied.support && defaultFilterTarget?.role === 'support') {
      const existing = Array.from(namesSet).find((n) => n.toLowerCase() === defaultFilterTarget.name.toLowerCase());
      targetDefault = existing || defaultFilterTarget.name;
      namesSet.add(targetDefault);
      defaultFilterApplied.support = true;
    }
    const names = Array.from(namesSet).sort((a, b) => a.localeCompare(b));
    histSupportFilter.innerHTML = '<option value="all">Support: All</option>';
    names.forEach((name) => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = `Support: ${name}`;
      histSupportFilter.appendChild(opt);
    });
    const desired = targetDefault || prev;
    histSupportFilter.value = names.includes(desired) ? desired : 'all';
  }

  function populateRoleFilter(selectEl, prefixLabel, entriesKey, fallbackKey) {
    if (!selectEl) return;
    const prev = selectEl.value || 'all';
    const namesSet = new Set();
    allRows.forEach((r) => {
      const entries = Array.isArray(r[entriesKey]) && r[entriesKey].length ? r[entriesKey] : [];
      entries.forEach((e) => {
        if (e?.name) namesSet.add(String(e.name).trim());
      });
      if (r[fallbackKey]) namesSet.add(String(r[fallbackKey]).trim());
    });
    const roleKey = entriesKey === 'developer_entries' ? 'developer' : 'hardware';
    let targetDefault = null;
    if (!defaultFilterApplied[roleKey] && defaultFilterTarget?.role === roleKey) {
      const existing = Array.from(namesSet).find((n) => n.toLowerCase() === defaultFilterTarget.name.toLowerCase());
      targetDefault = existing || defaultFilterTarget.name;
      namesSet.add(targetDefault);
      defaultFilterApplied[roleKey] = true;
    }
    const names = Array.from(namesSet).filter(Boolean).sort((a, b) => a.localeCompare(b));
    selectEl.innerHTML = `
      <option value="all">${prefixLabel}: All</option>
      <option value="yes">${prefixLabel}: Yes</option>
      <option value="no">${prefixLabel}: No</option>
      <option value="pending">${prefixLabel}: Pending</option>
      <option value="solved">${prefixLabel}: Solved</option>
    `;
    names.forEach((name) => {
      const opt = document.createElement('option');
      opt.value = `member:${name}`;
      opt.textContent = `${prefixLabel}: ${name}`;
      selectEl.appendChild(opt);
    });
    const validVals = new Set(['all', 'yes', 'no', 'pending', 'solved', ...names.map((n) => `member:${n}`)]);
    const desired = targetDefault ? `member:${targetDefault}` : prev;
    selectEl.value = validVals.has(desired) ? desired : 'all';
  }

  function getRoleEntries(row, entriesKey, nameKey, doneKey, noteKey) {
    if (Array.isArray(row[entriesKey]) && row[entriesKey].length) return row[entriesKey];
    return row[nameKey]
      ? [{ name: row[nameKey], done: Boolean(row[doneKey]), note: noteKey ? (row[noteKey] || '') : '' }]
      : [];
  }

  function matchesRoleFilter(row, filterVal, connectedKey, entriesKey, fallbackKey, doneKey) {
    if (!filterVal || filterVal === 'all') return true;
    const entries = getRoleEntries(row, entriesKey, fallbackKey, doneKey);
    if (filterVal === 'yes') return Boolean(row[connectedKey]);
    if (filterVal === 'no') return !row[connectedKey];
    if (filterVal === 'pending') return Boolean(row[connectedKey]) && (entries.length === 0 || entries.some((e) => !e.done));
    if (filterVal === 'solved') return entries.some((e) => Boolean(e.done));
    if (filterVal.startsWith('member:')) {
      const target = filterVal.slice(7).toLowerCase();
      return entries.some((e) => String(e.name || '').trim().toLowerCase() === target);
    }
    return true;
  }

  function applyClientFilters() {
    const isChartsView = (localStorage.getItem(HIST_VIEW_KEY) || 'table') === 'graphs';
    const q = isChartsView ? '' : (histSearchInput.value || '').trim().toLowerCase();
    const supF = isChartsView ? 'all' : (histSupportFilter?.value || 'all');
    const devF = isChartsView ? 'all' : histDevFilter.value;
    const hwF = isChartsView ? 'all' : (histHwFilter?.value || 'all');
    const stF = isChartsView ? 'all' : histStatusFilter.value;

    filteredRows = allRows.filter((r) => {
      if (supF !== 'all' && (r.support_member || 'Unassigned') !== supF) return false;
      if (!matchesRoleFilter(r, devF, 'connected_to_dev', 'developer_entries', 'developer_name', 'dev_done')) return false;
      if (!matchesRoleFilter(r, hwF, 'connected_to_hw', 'hardware_entries', 'hardware_tech', 'hw_done')) return false;
      if (stF === 'unassigned') {
        if (r.support_member && r.support_member !== 'Unassigned') return false;
      } else if (stF !== 'all' && (r.chat_status || 'open') !== stF) {
        return false;
      }
      if (!q) return true;
      return (
        String(r.name || '').toLowerCase().includes(q) ||
        String(r.shop_name || '').toLowerCase().includes(q) ||
        String(r.phone || '').toLowerCase().includes(q) ||
        String(r.query || '').toLowerCase().includes(q) ||
        String(r.support_member || '').toLowerCase().includes(q) ||
        String(r.developer_name || '').toLowerCase().includes(q) ||
        (Array.isArray(r.developer_entries) && r.developer_entries.some((d) => String(d.name || '').toLowerCase().includes(q))) ||
        String(r.hardware_tech || '').toLowerCase().includes(q) ||
        (Array.isArray(r.hardware_entries) && r.hardware_entries.some((h) => String(h.name || '').toLowerCase().includes(q))) ||
        String(r.admin_status || '').toLowerCase().includes(q) ||
        String(r.problem_solved || '').toLowerCase().includes(q)
      );
    });

    kpiTotal.textContent = String(filteredRows.length);
    kpiDev.textContent = String(filteredRows.filter((r) => r.connected_to_dev).length);
    if (kpiHw) kpiHw.textContent = String(filteredRows.filter((r) => r.connected_to_hw).length);
    const unassignedCnt = filteredRows.filter((r) => !r.support_member || r.support_member === 'Unassigned').length;
    if (kpiUnassigned) kpiUnassigned.textContent = String(unassignedCnt);
    kpiPending.textContent = String(
      filteredRows.filter((r) => r.chat_status !== 'resolved' && r.support_member && r.support_member !== 'Unassigned').length
    );
    kpiResolved.textContent = String(filteredRows.filter((r) => r.chat_status === 'resolved').length);

    renderCharts(filteredRows);

    histTableBody.innerHTML = '';
    if (filteredRows.length === 0) {
      histTableBody.innerHTML =
        '<tr><td colspan="16" style="text-align:center;padding:32px;color:#64748b;">No customer chats found for this date/filter. Try clicking <strong>All Dates</strong> above.</td></tr>';
      return;
    }

    const formatRoleSplitCells = (entries, connected, openLabel = 'Pending') => {
      if (entries.length) {
        const statusHtml = entries.map((e) => (
          e.done
            ? `<div style="min-height:22px;display:flex;align-items:center;"><span class="pill" style="background:#dcfce7;color:#15803d;" title="${escHtml(e.note || '')}">Solved ✓</span></div>`
            : '<div style="min-height:22px;display:flex;align-items:center;"><span class="pill" style="background:#fef3c7;color:#b45309;">Pending</span></div>'
        )).join('');
        const nameHtml = entries.map((e) => (
          `<div style="min-height:22px;display:flex;align-items:center;white-space:nowrap;font-weight:600;color:#0f3a85;">${escHtml(e.name)}</div>`
        )).join('');
        return {
          statusCell: `<div style="display:flex;flex-direction:column;gap:4px;">${statusHtml}</div>`,
          nameCell: `<div style="display:flex;flex-direction:column;gap:4px;">${nameHtml}</div>`,
        };
      }
      if (connected) {
        return {
          statusCell: `<span class="pill" style="background:#fef3c7;color:#b45309;">${escHtml(openLabel)}</span>`,
          nameCell: '<span style="color:#94a3b8;font-size:11.5px;white-space:nowrap;">Not Assigned</span>',
        };
      }
      return {
        statusCell: '<span style="color:#94a3b8;font-size:11.5px;white-space:nowrap;">No Need</span>',
        nameCell: '<span style="color:#94a3b8;font-size:11.5px;white-space:nowrap;">—</span>',
      };
    };

    const formatAdminCell = (r) => {
      if (r.admin_status === 'requested') {
        return '<span class="pill" style="background:#e0ecff;color:#0f3a85;">Admin Requested</span>';
      }
      if (r.admin_status === 'solved') {
        return `<span class="pill" style="background:#dcfce7;color:#15803d;" title="${escHtml(r.admin_done_note || '')}">Solved</span>`;
      }
      return '<span style="color:#94a3b8;font-size:12px;">No Need</span>';
    };

    filteredRows.forEach((r, idx) => {
      const tr = document.createElement('tr');
      const status = (r.chat_status || 'open').toLowerCase();
      const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
      const query = r.query || '—';
      const notes = r.problem_solved || '—';
      const devEntries = getRoleEntries(r, 'developer_entries', 'developer_name', 'dev_done', 'dev_done_note');
      const hwEntries = getRoleEntries(r, 'hardware_entries', 'hardware_tech', 'hw_done', 'hw_done_note');
      const devCells = formatRoleSplitCells(devEntries, r.connected_to_dev, 'Open');
      const hwCells = formatRoleSplitCells(hwEntries, r.connected_to_hw, 'Open');
      tr.innerHTML = `
        <td style="text-align:center;color:#64748b;font-weight:600;">${idx + 1}</td>
        <td style="white-space:nowrap;">${escHtml(formatHistoryDate(r.last_message_at))}</td>
        <td style="white-space:nowrap;">${escHtml(formatHistoryTime(r.last_message_at))}</td>
        <td style="font-weight:600;">${escHtml(r.name)}</td>
        <td>${escHtml(String(r.shop_name || '').replace(/\s*\([^)]+\)\s*$/, '').trim() || '—')}</td>
        <td style="white-space:nowrap;">${escHtml(r.phone || '—')}</td>
        <td class="hist-long-text-cell" title="${escHtml(query)}">${escHtml(query)}</td>
        <td style="font-weight:600;color:#0f3a85;">${escHtml(r.support_member || 'Unassigned')}</td>
        <td style="border-left:1px solid #e2e8f0;">${devCells.nameCell}</td>
        <td style="border-right:1px solid #e2e8f0;">${devCells.statusCell}</td>
        <td>${hwCells.nameCell}</td>
        <td style="border-right:1px solid #e2e8f0;">${hwCells.statusCell}</td>
        <td>${formatAdminCell(r)}</td>
        <td class="hist-long-text-cell" title="${escHtml(notes)}">${escHtml(notes)}</td>
        <td><span class="pill pill-${status}">${escHtml(statusLabel)}</span></td>
        <td style="text-align:center;">${canEditHistory && status !== 'resolved' ? `<button type="button" class="wa-btn hist-edit-row-btn" data-row-index="${idx}" style="background:#e0ecff;color:#0f3a85;padding:4px 10px;font-size:11.5px;border-radius:6px;">Edit</button>` : `<span style="color:#94a3b8;font-size:11.5px;font-weight:600;">${status === 'resolved' ? 'Locked' : 'View'}</span>`}</td>
      `;
      histTableBody.appendChild(tr);
    });

    histTableBody.querySelectorAll('.hist-edit-row-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rowIdx = Number(btn.dataset.rowIndex);
        const row = filteredRows[rowIdx];
        if (row) openEditModal(row);
      });
    });
  }

  async function loadTodayTeamSummary() {
    if (!histTodayTeamBody) return;
    try {
      if (!memberPools.supportMembers.length && !memberPools.developerMembers.length && !memberPools.hardwareMembers.length) {
        await loadMemberPools();
      }
      const todayYmd = toLocalYmd(new Date());
      const qs = localDateRangeToIso(todayYmd, todayYmd);
      const tzParam = `tzOffset=${encodeURIComponent(String(-new Date().getTimezoneOffset()))}`;
      const res = await fetch(`/api/history?${qs}&${tzParam}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data = await res.json();
      const todayRows = data.rows || [];

      const makeBucket = (roleLabel, name) => ({ role: roleLabel, name, items: [], assigned: 0, resolved: 0, pending: 0 });
      const buckets = new Map();
      const ensureBucket = (roleLabel, name) => {
        const key = `${roleLabel}:${name.toLowerCase()}`;
        if (!buckets.has(key)) buckets.set(key, makeBucket(roleLabel, name));
        return buckets.get(key);
      };

      (memberPools.supportMembers || []).forEach((m) => { if (m?.name) ensureBucket('Support', m.name); });
      (memberPools.developerMembers || []).forEach((m) => { if (m?.name) ensureBucket('Tech Support', m.name); });
      (memberPools.hardwareMembers || []).forEach((m) => { if (m?.name) ensureBucket('Hardware', m.name); });

      const addCase = (roleLabel, name, row, isSolved) => {
        const b = ensureBucket(roleLabel, name);
        b.assigned += 1;
        if (isSolved) b.resolved += 1;
        else b.pending += 1;
        const cleanShop = String(row.shop_name || '').replace(/\s*\([^)]+\)\s*$/, '').trim();
        const label = cleanShop || row.name;
        b.items.push({ label, isSolved });
      };

      todayRows.forEach((r) => {
        const sm = String(r.support_member || '').trim();
        const supSolved = (r.chat_status || 'open').toLowerCase() === 'resolved';
        if (!sm || sm === 'Unassigned') addCase('Support', 'Unassigned', r, supSolved);
        else addCase('Support', sm, r, supSolved);

        if (r.connected_to_dev) {
          const dEntries = getRoleEntries(r, 'developer_entries', 'developer_name', 'dev_done', 'dev_done_note');
          if (dEntries.length === 0) addCase('Tech Support', 'Unassigned', r, false);
          else dEntries.forEach((d) => addCase('Tech Support', d.name, r, Boolean(d.done)));
        }
        if (r.connected_to_hw) {
          const hEntries = getRoleEntries(r, 'hardware_entries', 'hardware_tech', 'hw_done', 'hw_done_note');
          if (hEntries.length === 0) addCase('Hardware', 'Unassigned', r, false);
          else hEntries.forEach((h) => addCase('Hardware', h.name, r, Boolean(h.done)));
        }
      });

      const roleOrder = { Support: 1, Developer: 2, 'Tech Support': 2, Hardware: 3 };
      todayTeamBuckets = Array.from(buckets.values()).sort((a, b) => {
        if (roleOrder[a.role] !== roleOrder[b.role]) return roleOrder[a.role] - roleOrder[b.role];
        if (a.name === 'Unassigned') return 1;
        if (b.name === 'Unassigned') return -1;
        return b.assigned - a.assigned || a.name.localeCompare(b.name);
      });
      renderTodayTeamSummary();
    } catch {}
  }

  function renderTodayTeamSummary() {
    if (!histTodayTeamBody) return;
    const teamFilter = histTodayTeamFilter?.value || 'all';
    const list = teamFilter === 'all'
      ? todayTeamBuckets
      : todayTeamBuckets.filter((b) => b.role === teamFilter);

    if (list.length === 0) {
      histTodayTeamBody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:#64748b;">No team members found.</td></tr>';
      return;
    }

    const roleBadgeStyle = (role) => {
      if (role === 'Support') return 'background:#eff6ff;color:#1d4ed8;';
      if (role === 'Developer' || role === 'Tech Support') return 'background:#f5f3ff;color:#5b21b6;';
      return 'background:#f0fdf4;color:#15803d;';
    };

    histTodayTeamBody.innerHTML = list.map((b) => {
      const isUnassignedRow = b.name === 'Unassigned';
      const statusPill = isUnassignedRow
        ? '<span class="pill" style="background:#fef2f2;color:#dc2626;">Unassigned Ticket</span>'
        : (b.assigned === 0
          ? '<span class="pill" style="background:#f1f5f9;color:#64748b;">Unassigned</span>'
          : (b.pending > 0
            ? '<span class="pill" style="background:#fef3c7;color:#b45309;">Assigned • Pending</span>'
            : '<span class="pill" style="background:#dcfce7;color:#15803d;">Assigned • Solved ✓</span>'));
      const itemsHtml = b.items.length
        ? b.items.map((it) => `<span class="pill" style="background:${it.isSolved ? '#dcfce7' : '#fef3c7'};color:${it.isSolved ? '#15803d' : '#b45309'};margin:2px 4px 2px 0;display:inline-block;">${escHtml(it.label)} • ${it.isSolved ? 'Solved ✓' : 'Pending'}</span>`).join('')
        : '<span style="color:#94a3b8;">No tasks today</span>';
      return `
        <tr>
          <td><span class="pill" style="${roleBadgeStyle(b.role)}">${escHtml(b.role)}</span></td>
          <td style="font-weight:600;color:${isUnassignedRow ? '#dc2626' : '#0f3a85'};">${escHtml(b.name)}</td>
          <td>${statusPill}</td>
          <td>${itemsHtml}</td>
          <td style="text-align:center;font-weight:700;color:#1d4ed8;">${b.assigned}</td>
          <td style="text-align:center;font-weight:700;color:#15803d;">${b.resolved}</td>
          <td style="text-align:center;font-weight:700;color:${b.pending > 0 ? '#b45309' : '#64748b'};">${b.pending}</td>
        </tr>
      `;
    }).join('');
  }

  if (histTodayTeamFilter) {
    histTodayTeamFilter.addEventListener('change', renderTodayTeamSummary);
  }

  function renderCharts(rows) {
    if (typeof window.Chart === 'undefined') return;

    // 1. Ticket Aging & Resolution (SLA urgency)
    const nowMs = Date.now();
    let ageResolved = 0;
    let ageFresh = 0;
    let ageSameDay = 0;
    let ageOverdue = 0;
    rows.forEach((r) => {
      if (String(r.chat_status || '').toLowerCase() === 'resolved') {
        ageResolved += 1;
        return;
      }
      const dt = parseHistoryDate(r.last_message_at || r.created_at);
      const ageHrs = dt ? Math.max(0, (nowMs - dt.getTime()) / 3600000) : 0;
      if (ageHrs < 4) ageFresh += 1;
      else if (ageHrs < 24) ageSameDay += 1;
      else ageOverdue += 1;
    });

    // 2. Team Resolution & Pending (Support, Tech Support, Field Service)
    const deptStats = {
      Support: { resolved: 0, pending: 0 },
      'Tech Support': { resolved: 0, pending: 0 },
      'Field Service': { resolved: 0, pending: 0 },
    };
    let chSupportOnly = 0;
    let chTechSupport = 0;
    let chFieldService = 0;
    let chUnassigned = 0;

    rows.forEach((r) => {
      const overallResolved = String(r.chat_status || '').toLowerCase() === 'resolved';
      if (r.support_member) {
        if (overallResolved) deptStats.Support.resolved += 1;
        else deptStats.Support.pending += 1;
      }
      if (r.connected_to_dev) {
        const devEntries = getRoleEntries(r, 'developer_entries', 'developer_name', 'dev_done');
        const devDone = devEntries.length > 0 && devEntries.every((d) => Boolean(d.done));
        if (devDone) deptStats['Tech Support'].resolved += 1;
        else deptStats['Tech Support'].pending += 1;
      }
      if (r.connected_to_hw) {
        const hwEntries = getRoleEntries(r, 'hardware_entries', 'hardware_tech', 'hw_done');
        const hwDone = hwEntries.length > 0 && hwEntries.every((h) => Boolean(h.done));
        if (hwDone) deptStats['Field Service'].resolved += 1;
        else deptStats['Field Service'].pending += 1;
      }

      // 3. Escalation & Channel Split
      if (r.connected_to_dev) chTechSupport += 1;
      if (r.connected_to_hw) chFieldService += 1;
      if (!r.connected_to_dev && !r.connected_to_hw) {
        if (r.support_member) chSupportOnly += 1;
        else chUnassigned += 1;
      }
    });

    const supCanvas = document.getElementById('chartSupport');
    const stCanvas = document.getElementById('chartStatus');
    const devCanvas = document.getElementById('chartDev');
    if (!supCanvas || !stCanvas || !devCanvas) return;

    if (supportChart) supportChart.destroy();
    if (statusChart) statusChart.destroy();
    if (devChart) devChart.destroy();

    supportChart = new window.Chart(supCanvas, {
      type: 'bar',
      data: {
        labels: ['Resolved', 'Pending <4h', 'Pending 4–24h', 'Overdue >24h'],
        datasets: [{
          label: 'Tickets',
          data: [ageResolved, ageFresh, ageSameDay, ageOverdue],
          backgroundColor: ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444'],
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    });

    const deptLabels = Object.keys(deptStats);
    statusChart = new window.Chart(stCanvas, {
      type: 'bar',
      data: {
        labels: deptLabels,
        datasets: [
          { label: 'Resolved', data: deptLabels.map((k) => deptStats[k].resolved), backgroundColor: '#22c55e', borderRadius: 6 },
          { label: 'Pending', data: deptLabels.map((k) => deptStats[k].pending), backgroundColor: '#f59e0b', borderRadius: 6 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    });

    devChart = new window.Chart(devCanvas, {
      type: 'doughnut',
      data: {
        labels: ['Support Only', 'Tech Support', 'Field Service', 'Unassigned'],
        datasets: [{
          data: [chSupportOnly, chTechSupport, chFieldService, chUnassigned],
          backgroundColor: ['#2563eb', '#7c3aed', '#0d9488', '#ef4444'],
          borderWidth: 2,
          borderColor: '#ffffff',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: { legend: { position: 'right', labels: { boxWidth: 10, font: { size: 11 } } } },
      },
    });
  }

  async function loadHistory({ silent = false } = {}) {
    const qs = localDateRangeToIso(histFromDate.value, histToDate.value);
    const tzParam = `tzOffset=${encodeURIComponent(String(-new Date().getTimezoneOffset()))}`;
    const url = qs ? `/api/history?${qs}&${tzParam}` : `/api/history?${tzParam}`;
    if (!silent || allRows.length === 0) {
      histTableBody.innerHTML = '<tr><td colspan="16" style="text-align:center;padding:24px;color:#64748b;">Loading history...</td></tr>';
    }
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401 || res.status === 403) {
        histApp.classList.add('wa-hidden');
        histAuthGate.classList.remove('wa-hidden');
        return;
      }
      const data = await res.json();
      allRows = data.rows || [];
      populateSupportFilter();
      populateRoleFilter(histDevFilter, 'Tech Support', 'developer_entries', 'developer_name');
      populateRoleFilter(histHwFilter, 'Hardware', 'hardware_entries', 'hardware_tech');
      applyClientFilters();
      loadTodayTeamSummary();
    } catch (err) {
      if (!silent || allRows.length === 0) {
        histTableBody.innerHTML = `<tr><td colspan="16" style="text-align:center;padding:24px;color:#b91c1c;">Failed to load history: ${escHtml(err.message)}</td></tr>`;
      }
    }
  }

  function buildHistoryMatrix(sourceRows = filteredRows) {
    const headers = [
      'S.No',
      'Date',
      'Time',
      'Customer Name',
      'Shop Name',
      'Phone',
      'Customer Query',
      'Support Member',
      'Tech Support',
      'Field Service',
      'Admin',
      'Problem Solved / Notes',
      'Overall Status',
    ];
    const formatExportRole = (r, entriesKey, nameKey, doneKey, connectedKey) => {
      const entries = getRoleEntries(r, entriesKey, nameKey, doneKey);
      if (entries.length) return entries.map((e) => `${e.name} (${e.done ? 'Solved' : 'Pending'})`).join(', ');
      return r[connectedKey] ? 'Open (Not Assigned)' : 'No Need';
    };
    const dataRows = sourceRows.map((r, i) => [
      i + 1,
      formatHistoryDate(r.last_message_at),
      formatHistoryTime(r.last_message_at),
      r.name,
      String(r.shop_name || '').replace(/\s*\([^)]+\)\s*$/, '').trim(),
      r.phone || '',
      r.query || '',
      r.support_member || 'Unassigned',
      formatExportRole(r, 'developer_entries', 'developer_name', 'dev_done', 'connected_to_dev'),
      formatExportRole(r, 'hardware_entries', 'hardware_tech', 'hw_done', 'connected_to_hw'),
      r.admin_status === 'requested' ? 'Admin Requested' : (r.admin_status === 'solved' ? 'Solved' : 'No Need'),
      r.problem_solved || '',
      (r.chat_status || 'open').toUpperCase(),
    ]);
    return { headers, dataRows };
  }

  function exportCsv() {
    const { headers, dataRows } = buildHistoryMatrix();
    const dateTag = histFromDate.value || 'all';
    if (window.XLSX) {
      const ws = window.XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
      ws['!cols'] = [
        { wch: 6 },
        { wch: 14 },
        { wch: 12 },
        { wch: 18 },
        { wch: 20 },
        { wch: 14 },
        { wch: 30 },
        { wch: 16 },
        { wch: 22 },
        { wch: 22 },
        { wch: 16 },
        { wch: 12 },
        { wch: 28 },
      ];
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, ws, 'Support History');
      window.XLSX.writeFile(wb, `dikshi-chat-history-${dateTag}.xlsx`);
      return;
    }
    const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = [headers.map(csvCell).join(','), ...dataRows.map((row) => row.map(csvCell).join(','))];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dikshi-chat-history-${dateTag}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    const { headers, dataRows } = buildHistoryMatrix();
    const dateTag = histFromDate.value || 'all';
    if (window.jspdf?.jsPDF) {
      const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text('Dikshi Technologies — Support Analytics & History', 28, 30);
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      const rangeText = histFromDate.value && histToDate.value
        ? `${histFromDate.value} to ${histToDate.value}`
        : (histFromDate.value || 'All Dates');
      doc.text(`Range: ${rangeText}   |   Records: ${dataRows.length}`, 28, 46);
      if (typeof doc.autoTable === 'function') {
        doc.autoTable({
          head: [headers],
          body: dataRows,
          startY: 58,
          margin: { left: 24, right: 24, bottom: 24 },
          styles: { fontSize: 7.5, cellPadding: 4, overflow: 'linebreak' },
          headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [248, 250, 252] },
        });
      }
      doc.save(`dikshi-chat-history-${dateTag}.pdf`);
      return;
    }
    window.print();
  }

  const SHEET_WEBHOOK_KEY = 'wa_google_sheet_webhook';
  const histSyncSheetBtn = document.getElementById('histSyncSheetBtn');
  const histSheetModal = document.getElementById('histSheetModal');
  const histSheetWebhookInput = document.getElementById('histSheetWebhookInput');
  const closeHistSheetModal = document.getElementById('closeHistSheetModal');
  const cancelHistSheetModal = document.getElementById('cancelHistSheetModal');
  const saveHistSheetWebhookBtn = document.getElementById('saveHistSheetWebhookBtn');

  async function syncToGoogleSheet(explicitUrl = '') {
    const webhookUrl = explicitUrl || localStorage.getItem(SHEET_WEBHOOK_KEY) || '';
    if (histSyncSheetBtn) {
      histSyncSheetBtn.disabled = true;
      histSyncSheetBtn.textContent = 'Updating...';
    }
    try {
      const todayYmd = toLocalYmd(new Date());
      const todayQs = localDateRangeToIso(todayYmd, todayYmd);
      const todayRes = await fetch(`/api/history?${todayQs}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!todayRes.ok) throw new Error('Could not load today history');
      const todayData = await todayRes.json();
      const { headers, dataRows } = buildHistoryMatrix(todayData.rows || []);
      const targetDate = formatHistoryDate(new Date().toISOString());
      const res = await fetch('/api/history/sync-sheet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ webhookUrl, headers, rows: dataRows, mode: 'upsert_date', targetDate }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 400 && data.needsSetup) {
        if (histSheetWebhookInput) histSheetWebhookInput.value = webhookUrl;
        histSheetModal?.classList.remove('wa-hidden');
        return;
      }
      if (!res.ok) {
        alert(data.error || 'Failed to update Google Sheet');
        return;
      }
      alert(`Updated Google Sheet with ${data.count || dataRows.length} rows!`);
    } catch (err) {
      alert('Network error: ' + (err.message || 'Unknown error'));
    } finally {
      if (histSyncSheetBtn) {
        histSyncSheetBtn.disabled = false;
        histSyncSheetBtn.textContent = 'Update Google Sheet';
      }
    }
  }

  const histEditModal = document.getElementById('histEditModal');
  const histEditForm = document.getElementById('histEditForm');
  const histEditCustomerTitle = document.getElementById('histEditCustomerTitle');
  const histEditQuery = document.getElementById('histEditQuery');
  const histEditSupport = document.getElementById('histEditSupport');
  const histEditDev = document.getElementById('histEditDev');
  const histEditHw = document.getElementById('histEditHw');
  const histEditStatus = document.getElementById('histEditStatus');
  const histEditNote = document.getElementById('histEditNote');
  const closeHistEditModal = document.getElementById('closeHistEditModal');
  const cancelHistEditModal = document.getElementById('cancelHistEditModal');

  async function loadMemberPools() {
    try {
      const res = await fetch('/api/history/members', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) memberPools = await res.json();
    } catch {}
  }

  function fillSelect(sel, emptyLabel, list, currentVal) {
    if (!sel) return;
    sel.innerHTML = `<option value="">${emptyLabel}</option>`;
    const names = new Set((list || []).map((m) => m.name).filter(Boolean));
    if (currentVal && currentVal !== 'Unassigned') names.add(currentVal);
    names.forEach((n) => {
      const opt = document.createElement('option');
      opt.value = n;
      opt.textContent = n;
      sel.appendChild(opt);
    });
    sel.value = currentVal && currentVal !== 'Unassigned' ? currentVal : '';
  }

  async function openEditModal(row) {
    if ((row?.chat_status || '').toLowerCase() === 'resolved') return;
    editingUserId = row.user_id;
    if (!memberPools.supportMembers.length) await loadMemberPools();
    if (histEditCustomerTitle) {
      const cleanShop = String(row.shop_name || '').replace(/\s*\([^)]+\)\s*$/, '').trim();
      histEditCustomerTitle.textContent = `${row.name}${cleanShop ? ` — ${cleanShop}` : ''}`;
    }
    if (histEditQuery) histEditQuery.value = row.query || '';
    fillSelect(histEditSupport, 'Unassigned', memberPools.supportMembers, row.support_member);
    fillSelect(histEditDev, 'No Need', memberPools.developerMembers, row.developer_name);
    fillSelect(histEditHw, 'No Need', memberPools.hardwareMembers, row.hardware_tech);
    if (histEditStatus) histEditStatus.value = (row.chat_status || 'open').toLowerCase();
    if (histEditNote) histEditNote.value = row.problem_solved || '';
    histEditModal?.classList.remove('wa-hidden');
  }

  if (closeHistEditModal) closeHistEditModal.addEventListener('click', () => histEditModal?.classList.add('wa-hidden'));
  if (cancelHistEditModal) cancelHistEditModal.addEventListener('click', () => histEditModal?.classList.add('wa-hidden'));
  if (histEditForm) {
    histEditForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!editingUserId) return;
      try {
        const res = await fetch(`/api/history/${editingUserId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            customerQuery: histEditQuery?.value?.trim() || '',
            assignedTo: histEditSupport?.value || '',
            assignedDev: histEditDev?.value || '',
            assignedHw: histEditHw?.value || '',
            chatStatus: histEditStatus?.value || 'open',
            historyNote: histEditNote?.value?.trim() || '',
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          alert(err.error || 'Only Admin or Support Team can edit history.');
          return;
        }
        histEditModal?.classList.add('wa-hidden');
        await loadHistory();
      } catch {
        alert('Failed to save history changes.');
      }
    });
  }

  const HIST_VIEW_KEY = 'wa_hist_view_v2';
  const histChartsSection = document.getElementById('histChartsSection');
  const histTableSection = document.getElementById('histTableSection');
  const histTimelineSection = document.getElementById('histTimelineSection');
  const histTimelineBody = document.getElementById('histTimelineBody');
  const histTimelineCustomerFilter = document.getElementById('histTimelineCustomerFilter');
  const histTimelineMemberFilter = document.getElementById('histTimelineMemberFilter');
  const histTimelineKeyBtn = document.getElementById('histTimelineKeyBtn');
  const histTimelineAllBtn = document.getElementById('histTimelineAllBtn');
  const histTimelineRefreshBtn = document.getElementById('histTimelineRefreshBtn');
  const histFiltersSection = document.querySelector('.hist-filters');
  const histViewBtns = Array.from(document.querySelectorAll('.hist-view-btn'));
  let kpisManuallyHidden = false;
  let timelineLogs = [];
  let timelineMode = 'key';

  function renderHistoryTimeline() {
    if (!histTimelineBody) return;
    const custVal = histTimelineCustomerFilter?.value || '';
    const memVal = (histTimelineMemberFilter?.value || '').toLowerCase();
    const keyEvents = new Set(['assigned', 'status_change', 'escalated_dev', 'dev_resolved', 'hardware_assigned', 'hardware_resolved', 'escalated_admin', 'admin_resolved', 'external_call']);
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();
    const list = timelineLogs.filter((l) => {
      const dt = parseHistoryDate(l.created_at);
      if (dt && (nowMs - dt.getTime()) > threeDaysMs) return false;
      if (custVal && String(l.user_id) !== custVal) return false;
      if (memVal && String(l.actor_name || '').toLowerCase() !== memVal) return false;
      if (timelineMode === 'key' && !keyEvents.has(String(l.event_type || '').toLowerCase())) return false;
      return true;
    });
    if (!list.length) {
      histTimelineBody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">No timeline activity found.</td></tr>';
      return;
    }
    const eventBadge = (evt) => {
      const e = String(evt || '').toLowerCase();
      if (e.includes('resolved')) return 'background:#dcfce7;color:#15803d;';
      if (e.includes('escalated') || e.includes('hardware')) return 'background:#ede9fe;color:#5b21b6;';
      if (e.includes('assigned')) return 'background:#e0ecff;color:#0f3a85;';
      return 'background:#f1f5f9;color:#334155;';
    };
    histTimelineBody.innerHTML = list.map((l) => {
      const dt = `${formatHistoryDate(l.created_at)} ${formatHistoryTime(l.created_at)}`.trim() || '—';
      const cleanShop = String(l.shop_name || '').replace(/\s*\([^)]+\)\s*$/, '').trim();
      const cust = cleanShop ? `${l.customer_name || 'Customer'} (${cleanShop})` : (l.customer_name || `User #${l.user_id}`);
      return `<tr>
        <td style="white-space:nowrap;color:#475569;">${escHtml(dt)}</td>
        <td style="font-weight:600;color:#0f172a;">${escHtml(cust)}</td>
        <td style="font-weight:600;color:#0f3a85;">${escHtml(l.actor_name || 'System')}</td>
        <td><span class="pill" style="background:#f1f5f9;color:#334155;text-transform:capitalize;">${escHtml(l.actor_role || 'staff')}</span></td>
        <td><span class="pill" style="${eventBadge(l.event_type)}">${escHtml(String(l.event_type || '').replace(/_/g, ' '))}</span></td>
        <td>${escHtml(l.details || '—')}</td>
      </tr>`;
    }).join('');
  }

  async function loadHistoryTimeline() {
    if (!histTimelineBody) return;
    histTimelineBody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">Loading timeline...</td></tr>';
    try {
      const res = await fetch('/api/history/activity', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Failed to load timeline');
      const data = await res.json();
      timelineLogs = data.logs || [];
      if (histTimelineCustomerFilter) {
        const prev = histTimelineCustomerFilter.value;
        const custMap = new Map();
        timelineLogs.forEach((l) => {
          if (l.user_id && !custMap.has(String(l.user_id))) {
            const cleanShop = String(l.shop_name || '').replace(/\s*\([^)]+\)\s*$/, '').trim();
            custMap.set(String(l.user_id), cleanShop ? `${l.customer_name || 'Customer'} (${cleanShop})` : (l.customer_name || `User #${l.user_id}`));
          }
        });
        histTimelineCustomerFilter.innerHTML = '<option value="">All Customers</option>';
        Array.from(custMap.entries()).forEach(([id, label]) => {
          const opt = document.createElement('option');
          opt.value = id;
          opt.textContent = label;
          histTimelineCustomerFilter.appendChild(opt);
        });
        histTimelineCustomerFilter.value = custMap.has(prev) ? prev : '';
      }
      if (histTimelineMemberFilter) {
        const prev = histTimelineMemberFilter.value;
        const members = Array.from(new Set(timelineLogs.map((l) => String(l.actor_name || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
        histTimelineMemberFilter.innerHTML = '<option value="">All Members</option>';
        members.forEach((m) => {
          const opt = document.createElement('option');
          opt.value = m;
          opt.textContent = m;
          histTimelineMemberFilter.appendChild(opt);
        });
        histTimelineMemberFilter.value = members.includes(prev) ? prev : '';
      }
      renderHistoryTimeline();
    } catch {
      histTimelineBody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:#b91c1c;">Failed to load timeline activity.</td></tr>';
    }
  }

  histTimelineCustomerFilter?.addEventListener('change', renderHistoryTimeline);
  histTimelineMemberFilter?.addEventListener('change', renderHistoryTimeline);
  histTimelineRefreshBtn?.addEventListener('click', loadHistoryTimeline);
  histTimelineKeyBtn?.addEventListener('click', () => {
    timelineMode = 'key';
    histTimelineKeyBtn.style.background = '#0f3a85';
    histTimelineKeyBtn.style.color = '#ffffff';
    if (histTimelineAllBtn) {
      histTimelineAllBtn.style.background = '#f1f5f9';
      histTimelineAllBtn.style.color = '#475569';
    }
    renderHistoryTimeline();
  });
  histTimelineAllBtn?.addEventListener('click', () => {
    timelineMode = 'all';
    histTimelineAllBtn.style.background = '#0f3a85';
    histTimelineAllBtn.style.color = '#ffffff';
    if (histTimelineKeyBtn) {
      histTimelineKeyBtn.style.background = '#f1f5f9';
      histTimelineKeyBtn.style.color = '#475569';
    }
    renderHistoryTimeline();
  });

  function applyHistView(mode) {
    const valid = mode === 'graphs' ? 'graphs' : (mode === 'team' ? 'team' : (mode === 'timeline' ? 'timeline' : 'table'));
    localStorage.setItem(HIST_VIEW_KEY, valid);
    if (histChartsSection) histChartsSection.classList.toggle('wa-hidden', valid !== 'graphs');
    if (histTableSection) histTableSection.classList.toggle('wa-hidden', valid !== 'table');
    if (histTodayTeamSection) histTodayTeamSection.classList.toggle('wa-hidden', valid !== 'team');
    if (histTimelineSection) histTimelineSection.classList.toggle('wa-hidden', valid !== 'timeline');
    if (histFiltersSection) histFiltersSection.classList.toggle('wa-hidden', valid === 'team' || valid === 'timeline');
    if (histKpis) histKpis.classList.toggle('wa-hidden', valid === 'team' || valid === 'timeline' || kpisManuallyHidden);
    const hideTableOnlyFilters = valid === 'graphs';
    [histSearchInput, histSupportFilter, histDevFilter, histHwFilter, histStatusFilter].forEach((el) => {
      if (el) el.classList.toggle('wa-hidden', hideTableOnlyFilters);
    });
    histViewBtns.forEach((btn) => {
      const active = btn.dataset.histView === valid;
      btn.style.background = active ? '#0f3a85' : 'transparent';
      btn.style.color = active ? '#ffffff' : '#334155';
    });
    if (valid === 'timeline') loadHistoryTimeline();
    else if (valid === 'graphs' || valid === 'table') applyClientFilters();
  }

  histViewBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyHistView(btn.dataset.histView));
  });
  applyHistView(localStorage.getItem(HIST_VIEW_KEY) || 'table');

  let currentLbPeriod = 'overall';
  const lbPeriodBtns = Array.from(document.querySelectorAll('.lb-period-btn'));
  lbPeriodBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentLbPeriod = btn.dataset.lbPeriod || 'overall';
      lbPeriodBtns.forEach((b) => {
        const active = b.dataset.lbPeriod === currentLbPeriod;
        b.style.background = active ? '#0f3a85' : 'transparent';
        b.style.color = active ? '#ffffff' : '#334155';
      });
      loadDashboardStats();
    });
  });

  function renderLeaderboardList(el, items, emptyText) {
    if (!el) return;
    if (!items || items.length === 0) {
      el.innerHTML = `<span style="color:#94a3b8;font-size:12px;">${emptyText}</span>`;
      return;
    }
    el.innerHTML = items
      .map(
        (it, idx) =>
          `<div style="display:flex;justify-content:space-between;align-items:center;"><span>${idx === 0 ? '🏆 ' : `${idx + 1}. `}${escHtml(it.name)}</span><strong>${it.count}</strong></div>`
      )
      .join('');
  }

  async function loadDashboardStats() {
    try {
      const res = await fetch(`/api/history/dashboard?period=${encodeURIComponent(currentLbPeriod)}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data = await res.json();
      const sc = data.solvedCounts || {};
      renderLeaderboardList(document.getElementById('lbSupportList'), sc.support, 'No resolved chats yet');
      renderLeaderboardList(document.getElementById('lbDevList'), sc.developer, 'No tech support fixes yet');
      renderLeaderboardList(document.getElementById('lbHwList'), sc.hardware, 'No field fixes yet');
      const admEl = document.getElementById('lbAdminCount');
      if (admEl) admEl.textContent = String(sc.admin || 0);

      const fb = data.feedbackSummary || {};
      const srEl = document.getElementById('lbSupportRatingsList');
      if (srEl) {
        const srList = fb.supportRatings || [];
        if (srList.length === 0) {
          srEl.innerHTML = '<span style="color:#94a3b8;font-size:12px;">No ratings yet</span>';
        } else {
          srEl.innerHTML = srList
            .map(
              (s) =>
                `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><span>${escHtml(s.name)}</span><strong style="color:#b45309;">${s.count > 0 ? `★ ${s.avgRating} (${s.count})` : '— (0)'}</strong></div>`
            )
            .join('');
        }
      }
      const avgBadge = document.getElementById('histAvgRatingBadge');
      if (avgBadge) {
        avgBadge.textContent = fb.totalCount
          ? `⭐ Avg Rating: ${fb.avgRating}/5 (${fb.totalCount} reviews)`
          : '⭐ Avg Rating: No ratings yet';
      }
      const fbList = document.getElementById('histFeedbackList');
      if (fbList) {
        const recent = fb.recent || [];
        if (recent.length === 0) {
          fbList.innerHTML = '<span style="color:#94a3b8;font-size:12px;">No customer feedback submitted yet.</span>';
        } else {
          fbList.innerHTML = recent
            .map((f) => {
              const stars = '★'.repeat(f.rating || 5) + '☆'.repeat(5 - (f.rating || 5));
              return `<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:8px 10px;font-size:12px;min-width:210px;flex:1;">
                <div style="display:flex;justify-content:space-between;gap:6px;">
                  <strong>${escHtml(f.customer_name || 'Customer')}</strong>
                  <span style="color:#d97706;font-weight:700;">${stars}</span>
                </div>
                <div style="font-size:11px;color:#64748b;margin-top:2px;">Support: ${escHtml(f.support_member || '—')}</div>
                ${f.quick_tags ? `<div style="font-size:11px;color:#0f3a85;font-weight:600;margin-top:3px;">${escHtml(f.quick_tags)}</div>` : ''}
                ${f.comment ? `<div style="color:#334155;margin-top:3px;">"${escHtml(f.comment)}"</div>` : ''}
              </div>`;
            })
            .join('');
        }
      }
    } catch {}
  }

  if (histSyncSheetBtn) histSyncSheetBtn.addEventListener('click', () => syncToGoogleSheet());
  loadDashboardStats();
  if (closeHistSheetModal) closeHistSheetModal.addEventListener('click', () => histSheetModal?.classList.add('wa-hidden'));
  if (cancelHistSheetModal) cancelHistSheetModal.addEventListener('click', () => histSheetModal?.classList.add('wa-hidden'));
  if (saveHistSheetWebhookBtn) {
    saveHistSheetWebhookBtn.addEventListener('click', async () => {
      const url = histSheetWebhookInput?.value?.trim() || '';
      if (!/^https:\/\/script\.google\.com\/macros\//i.test(url)) {
        alert('Please paste a valid Google Apps Script Web App URL (https://script.google.com/macros/...)');
        return;
      }
      localStorage.setItem(SHEET_WEBHOOK_KEY, url);
      histSheetModal?.classList.add('wa-hidden');
      await syncToGoogleSheet(url);
    });
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setPreset(btn.dataset.range);
      loadHistory();
    });
  });

  [histFromDate, histToDate].forEach((el) => {
    el.addEventListener('change', () => {
      presetBtns.forEach((b) => b.classList.remove('active'));
      loadHistory();
    });
  });

  histSearchInput.addEventListener('input', applyClientFilters);
  if (histSupportFilter) histSupportFilter.addEventListener('change', applyClientFilters);
  histDevFilter.addEventListener('change', applyClientFilters);
  if (histHwFilter) histHwFilter.addEventListener('change', applyClientFilters);
  histStatusFilter.addEventListener('change', applyClientFilters);
  histRefreshBtn.addEventListener('click', loadHistory);
  histKpiToggleBtn?.addEventListener('click', () => {
    if (!histKpis) return;
    kpisManuallyHidden = !kpisManuallyHidden;
    const isHidden = histKpis.classList.toggle('wa-hidden', kpisManuallyHidden);
    histKpiToggleBtn.innerHTML = isHidden
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/><path d="m4 4 16 16"/></svg>';
    histKpiToggleBtn.setAttribute('aria-expanded', String(!isHidden));
    histKpiToggleBtn.setAttribute('aria-label', isHidden ? 'Show analytics cards' : 'Hide analytics cards');
    histKpiToggleBtn.title = isHidden ? 'Show analytics cards' : 'Hide analytics cards';
  });
  histExportCsvBtn.addEventListener('click', exportCsv);
  if (histExportPdfBtn) histExportPdfBtn.addEventListener('click', exportPdf);

  let historySyncInFlight = false;
  let historyRefreshTimer = null;
  function scheduleHistoryRefresh() {
    clearTimeout(historyRefreshTimer);
    historyRefreshTimer = setTimeout(() => {
      if (!document.hidden && !historySyncInFlight) {
        historySyncInFlight = true;
        Promise.all([loadHistory({ silent: true }), loadDashboardStats()]).finally(() => {
          historySyncInFlight = false;
        });
      }
    }, 250);
  }

  // History has no active chat socket of its own, so subscribe to the same
  // workspace events and refresh only after data-changing events.
  if (typeof window.io === 'function') {
    const historySocket = window.io({ auth: { token }, reconnection: true, reconnectionDelay: 1000 });
    [
      'admin:new_user_message', 'admin:message_sent', 'admin:conversation_status',
      'admin:conversation_assigned', 'admin:conversation_escalated',
      'admin:conversation_hardware', 'admin:conversation_admin',
      'admin:dev_completed', 'admin:hw_completed', 'admin:conversation_query',
      'dev:chat_escalated', 'dev:chat_removed', 'dev:chat_assigned',
      'hw:chat_escalated', 'hw:chat_removed', 'hw:chat_assigned',
      'reminders:updated',
    ].forEach((eventName) => historySocket.on(eventName, scheduleHistoryRefresh));
    historySocket.on('connect', scheduleHistoryRefresh);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) scheduleHistoryRefresh();
    });
  }

  window.setInterval(scheduleHistoryRefresh, 30000);

  setPreset('today');
  loadHistory();
})();
