(() => {
  const ADMIN_TOKEN_KEY = 'wa_support_admin_token';
  const SUPPORT_TOKEN_KEY = 'wa_support_member_token';
  const DEV_TOKEN_KEY = 'wa_support_dev_token';
  const TIME_FORMAT_KEY = 'wa_time_format';

  const histAuthGate = document.getElementById('histAuthGate');
  const histApp = document.getElementById('histApp');
  const histFromDate = document.getElementById('histFromDate');
  const histToDate = document.getElementById('histToDate');
  const histSearchInput = document.getElementById('histSearchInput');
  const histDevFilter = document.getElementById('histDevFilter');
  const histHwFilter = document.getElementById('histHwFilter');
  const histStatusFilter = document.getElementById('histStatusFilter');
  const histRefreshBtn = document.getElementById('histRefreshBtn');
  const histExportCsvBtn = document.getElementById('histExportCsvBtn');
  const histTableBody = document.getElementById('histTableBody');
  const presetBtns = Array.from(document.querySelectorAll('.hist-preset-btn'));

  const kpiTotal = document.getElementById('kpiTotal');
  const kpiDev = document.getElementById('kpiDev');
  const kpiHw = document.getElementById('kpiHw');
  const kpiPending = document.getElementById('kpiPending');
  const kpiUnassigned = document.getElementById('kpiUnassigned');
  const kpiResolved = document.getElementById('kpiResolved');

  const token =
    localStorage.getItem(ADMIN_TOKEN_KEY) ||
    localStorage.getItem(SUPPORT_TOKEN_KEY) ||
    localStorage.getItem(DEV_TOKEN_KEY);
  let allRows = [];
  let filteredRows = [];
  let supportChart = null;
  let statusChart = null;
  let devChart = null;

  if (!token) {
    histAuthGate.classList.remove('wa-hidden');
    return;
  }
  histApp.classList.remove('wa-hidden');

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

  function formatDateTime(isoOrSqlite) {
    if (!isoOrSqlite) return '';
    const norm = isoOrSqlite.includes('T') ? isoOrSqlite : isoOrSqlite.replace(' ', 'T') + 'Z';
    const d = new Date(norm);
    if (Number.isNaN(d.getTime())) return '';
    const use24 = localStorage.getItem(TIME_FORMAT_KEY) === '24h';
    const datePart = d.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
    const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: !use24 });
    return `${datePart}, ${timePart}`;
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
    } else if (range === 'week') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      histFromDate.value = toLocalYmd(start);
      histToDate.value = toLocalYmd(now);
    } else if (range === '15days') {
      const start = new Date(now);
      start.setDate(start.getDate() - 14);
      histFromDate.value = toLocalYmd(start);
      histToDate.value = toLocalYmd(now);
    } else if (range === '30days') {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      histFromDate.value = toLocalYmd(start);
      histToDate.value = toLocalYmd(now);
    } else {
      histFromDate.value = '';
      histToDate.value = '';
    }
  }

  function applyClientFilters() {
    const q = (histSearchInput.value || '').trim().toLowerCase();
    const devF = histDevFilter.value;
    const hwF = histHwFilter?.value || 'all';
    const stF = histStatusFilter.value;

    filteredRows = allRows.filter((r) => {
      if (devF === 'yes' && !r.connected_to_dev) return false;
      if (devF === 'no' && r.connected_to_dev) return false;
      if (hwF === 'yes' && !r.connected_to_hw) return false;
      if (hwF === 'no' && r.connected_to_hw) return false;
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
        String(r.hardware_tech || '').toLowerCase().includes(q) ||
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
        '<tr><td colspan="13" style="text-align:center;padding:32px;color:#64748b;">No customer chats found for this date/filter. Try clicking <strong>All Dates</strong> above.</td></tr>';
      return;
    }

    const formatDevCell = (r) => {
      if (r.developer_name) {
        const badge = r.dev_done
          ? `<span class="pill" style="background:#dcfce7;color:#15803d;" title="${escHtml(r.dev_done_note || '')}">Solved ✓</span>`
          : '<span class="pill" style="background:#fef3c7;color:#b45309;">Pending</span>';
        return `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span style="font-weight:600;color:#4c1d95;">${escHtml(r.developer_name)}</span>${badge}</div>`;
      }
      if (r.connected_to_dev) {
        return '<span class="pill" style="background:#fef3c7;color:#b45309;">Open (Not Assigned)</span>';
      }
      return '<span style="color:#94a3b8;font-size:12px;">No Need Developer</span>';
    };

    const formatFieldCell = (r) => {
      if (r.hardware_tech) {
        const badge = r.hw_done
          ? `<span class="pill" style="background:#dcfce7;color:#15803d;" title="${escHtml(r.hw_done_note || '')}">Solved ✓</span>`
          : '<span class="pill" style="background:#fef3c7;color:#b45309;">Pending</span>';
        return `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span style="font-weight:600;color:#c2410c;">${escHtml(r.hardware_tech)}</span>${badge}</div>`;
      }
      if (r.connected_to_hw) {
        return '<span class="pill" style="background:#ffedd5;color:#c2410c;">Open (Not Assigned)</span>';
      }
      return '<span style="color:#94a3b8;font-size:12px;">No Need Field</span>';
    };

    const formatAdminCell = (r) => {
      if (r.admin_status === 'requested') {
        return '<span class="pill" style="background:#fce7f3;color:#be185d;">Admin Requested</span>';
      }
      if (r.admin_status === 'solved') {
        return `<span class="pill" style="background:#dcfce7;color:#15803d;" title="${escHtml(r.admin_done_note || '')}">Admin Solved</span>`;
      }
      return '<span style="color:#94a3b8;font-size:12px;">No Need Admin</span>';
    };

    filteredRows.forEach((r, idx) => {
      const tr = document.createElement('tr');
      const status = (r.chat_status || 'open').toLowerCase();
      const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
      tr.innerHTML = `
        <td style="text-align:center;color:#64748b;font-weight:600;">${idx + 1}</td>
        <td style="white-space:nowrap;">${escHtml(formatDateTime(r.last_message_at))}</td>
        <td style="font-weight:600;">${escHtml(r.name)}</td>
        <td>${escHtml(r.shop_name || '—')}</td>
        <td style="white-space:nowrap;">${escHtml(r.phone || '—')}</td>
        <td>${escHtml(r.query || '—')}</td>
        <td style="font-weight:600;color:#0f3a85;">${escHtml(r.support_member || 'Unassigned')}</td>
        <td>${formatDevCell(r)}</td>
        <td>${formatFieldCell(r)}</td>
        <td>${formatAdminCell(r)}</td>
        <td><span class="pill pill-${status}">${escHtml(statusLabel)}</span></td>
        <td>${escHtml(r.problem_solved || '—')}</td>
        <td style="text-align:center;font-weight:600;">${Number(r.message_count || 0)}</td>
      `;
      histTableBody.appendChild(tr);
    });
  }

  function renderCharts(rows) {
    if (typeof window.Chart === 'undefined') return;
    const supportCounts = {};
    const devCounts = {};
    let openCnt = 0;
    let pendingCnt = 0;
    let resolvedCnt = 0;

    rows.forEach((r) => {
      const sm = r.support_member || 'Unassigned';
      supportCounts[sm] = (supportCounts[sm] || 0) + 1;
      if (r.connected_to_dev) {
        const dv = r.developer_name || 'Unassigned Dev';
        devCounts[dv] = (devCounts[dv] || 0) + 1;
      }
      const st = (r.chat_status || 'open').toLowerCase();
      if (st === 'resolved') resolvedCnt += 1;
      else if (st === 'pending') pendingCnt += 1;
      else openCnt += 1;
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
        labels: Object.keys(supportCounts).length ? Object.keys(supportCounts) : ['None'],
        datasets: [{ label: 'Chats', data: Object.keys(supportCounts).length ? Object.values(supportCounts) : [0], backgroundColor: '#1d6ce0', borderRadius: 6 }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
    });

    statusChart = new window.Chart(stCanvas, {
      type: 'doughnut',
      data: {
        labels: ['Open', 'Pending', 'Resolved'],
        datasets: [{ data: [openCnt, pendingCnt, resolvedCnt], backgroundColor: ['#3b82f6', '#f59e0b', '#10b981'] }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } },
    });

    devChart = new window.Chart(devCanvas, {
      type: 'bar',
      data: {
        labels: Object.keys(devCounts).length ? Object.keys(devCounts) : ['None'],
        datasets: [{ label: 'Escalated', data: Object.keys(devCounts).length ? Object.values(devCounts) : [0], backgroundColor: '#7c3aed', borderRadius: 6 }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
    });
  }

  async function loadHistory() {
    const qs = localDateRangeToIso(histFromDate.value, histToDate.value);
    const url = qs ? `/api/history?${qs}` : '/api/history';
    histTableBody.innerHTML = '<tr><td colspan="12" style="text-align:center;padding:24px;color:#64748b;">Loading history...</td></tr>';
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401 || res.status === 403) {
        histApp.classList.add('wa-hidden');
        histAuthGate.classList.remove('wa-hidden');
        return;
      }
      const data = await res.json();
      allRows = data.rows || [];
      applyClientFilters();
    } catch (err) {
      histTableBody.innerHTML = `<tr><td colspan="12" style="text-align:center;padding:24px;color:#b91c1c;">Failed to load history: ${escHtml(err.message)}</td></tr>`;
    }
  }

  function exportCsv() {
    const headers = [
      'S.No',
      'Date & Time',
      'Customer Name',
      'Shop Name',
      'Phone',
      'Customer Query',
      'Support Member',
      'Developer',
      'Field Service',
      'Admin',
      'Status',
      'Problem Solved / Notes',
      'Messages',
    ];
    const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = [headers.map(csvCell).join(',')];
    filteredRows.forEach((r, i) => {
      lines.push(
        [
          i + 1,
          formatDateTime(r.last_message_at),
          r.name,
          r.shop_name || '',
          r.phone || '',
          r.query || '',
          r.support_member || 'Unassigned',
          r.developer_name ? `${r.developer_name} (${r.dev_done ? 'Solved' : 'Pending'})` : (r.connected_to_dev ? 'Open (Not Assigned)' : 'No Need Developer'),
          r.hardware_tech ? `${r.hardware_tech} (${r.hw_done ? 'Solved' : 'Pending'})` : (r.connected_to_hw ? 'Open (Not Assigned)' : 'No Need Field'),
          r.admin_status === 'requested' ? 'Admin Requested' : (r.admin_status === 'solved' ? 'Admin Solved' : 'No Need Admin'),
          (r.chat_status || 'open').toUpperCase(),
          r.problem_solved || '',
          r.message_count || 0,
        ]
          .map(csvCell)
          .join(',')
      );
    });
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dikshi-chat-history-${histFromDate.value || 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
  histDevFilter.addEventListener('change', applyClientFilters);
  if (histHwFilter) histHwFilter.addEventListener('change', applyClientFilters);
  histStatusFilter.addEventListener('change', applyClientFilters);
  histRefreshBtn.addEventListener('click', loadHistory);
  histExportCsvBtn.addEventListener('click', exportCsv);

  setPreset('today');
  loadHistory();
})();
