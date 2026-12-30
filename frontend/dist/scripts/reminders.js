(() => {
  function getStaffToken() {
    const path = window.location.pathname || '';
    if (path.startsWith('/support')) return localStorage.getItem('wa_support_member_token');
    if (path.startsWith('/admin')) return localStorage.getItem('wa_support_admin_token');
    if (path.startsWith('/developer')) return localStorage.getItem('wa_support_dev_token');
    if (path.startsWith('/hardware')) return localStorage.getItem('wa_support_hw_token');
    return (
      localStorage.getItem('wa_support_member_token') ||
      localStorage.getItem('wa_support_admin_token') ||
      localStorage.getItem('wa_support_dev_token') ||
      localStorage.getItem('wa_support_hw_token')
    );
  }

  let remindersList = [];
  const snoozedUntil = new Map();
  const alarmedIds = new Set();
  let activeReminderUserId = null;
  let alarmAudioContext = null;

  function unlockAlarmAudio() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!alarmAudioContext) alarmAudioContext = new Ctx();
      if (alarmAudioContext.state === 'suspended') alarmAudioContext.resume().catch(() => {});
    } catch {}
  }

  function toLocalInputValue(date) {
    const d = new Date(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day}T${hh}:${mm}`;
  }

  function formatRemindTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function playAlarmChime() {
    if (localStorage.getItem('wa_sound') === 'off') return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!alarmAudioContext) alarmAudioContext = new Ctx();
      const ctx = alarmAudioContext;
      const volPref = Number(localStorage.getItem('wa_sound_volume') ?? 85) / 100;
      const gainVal = Math.max(0.05, Math.min(0.45, volPref * 0.35));
      const ring = () => {
        if (ctx.state !== 'running') return;
        [0, 0.24, 0.48].forEach((offset, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(i % 2 === 0 ? 880 : 1046.5, ctx.currentTime + offset);
          gain.gain.setValueAtTime(gainVal, ctx.currentTime + offset);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.18);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + offset);
          osc.stop(ctx.currentTime + offset + 0.19);
        });
      };
      if (ctx.state === 'suspended') ctx.resume().then(ring).catch(() => {});
      else ring();
    } catch {}
  }

  function ensureModals() {
    if (document.getElementById('staffReminderSetModal')) return;
    if (!document.getElementById('staffReminderStyles')) {
      const style = document.createElement('style');
      style.id = 'staffReminderStyles';
      style.textContent = `
        #staffReminderSetModal, #staffRemindersListModal { background:rgba(15,23,42,.52); backdrop-filter:blur(4px); }
        #staffReminderSetModal .rem-card, #staffRemindersListModal .rem-card { display:flex; flex-direction:column; overflow:hidden; border:1px solid #e2e8f0; border-radius:16px; background:#ffffff; box-shadow:0 24px 60px rgba(15,23,42,.22); }
        #staffReminderSetModal .rem-card { width:min(440px,calc(100vw - 28px)); }
        #staffRemindersListModal .rem-card { width:min(560px,calc(100vw - 28px)); max-height:min(640px,calc(100vh - 34px)); }
        .rem-header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:16px 20px; border-bottom:1px solid #e2e8f0; background:#ffffff; color:#0f172a; }
        .rem-heading { display:flex; align-items:center; gap:12px; min-width:0; }
        .rem-heading-icon { display:grid; place-items:center; flex-shrink:0; width:36px; height:36px; border-radius:10px; background:#eff6ff; color:#2563eb; border:1px solid #dbeafe; }
        .rem-heading-text { display:flex; flex-direction:column; min-width:0; }
        .rem-title { font-size:15.5px; font-weight:700; color:#0f172a; line-height:1.25; }
        .rem-subtitle { font-size:12px; color:#64748b; margin-top:2px; }
        .rem-close { display:grid; place-items:center; flex-shrink:0; width:32px; height:32px; border:1px solid #e2e8f0; border-radius:8px; color:#64748b; background:#f8fafc; font-size:18px; line-height:1; cursor:pointer; transition:background .15s, color .15s; }
        .rem-close:hover { background:#f1f5f9; color:#0f172a; }
        .rem-body { padding:18px 20px; display:flex; flex-direction:column; gap:14px; background:#ffffff; }
        .rem-list-body { padding:16px 20px; display:flex; flex-direction:column; gap:14px; background:#ffffff; overflow:hidden; }
        #remListContainer { max-height:380px; overflow-y:auto; display:flex; flex-direction:column; gap:10px; }
        .rem-empty { display:flex; flex-direction:column; align-items:center; text-align:center; padding:28px 18px; border:1px dashed #cbd5e1; border-radius:12px; background:#f8fafc; }
        .rem-empty-icon { display:grid; place-items:center; width:44px; height:44px; border-radius:12px; background:#eff6ff; color:#2563eb; border:1px solid #dbeafe; margin-bottom:10px; }
        .rem-empty-title { font-size:14px; font-weight:700; color:#0f172a; margin-bottom:4px; }
        .rem-empty-desc { font-size:12.5px; color:#64748b; line-height:1.5; max-width:360px; }
        .rem-item { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 14px; border-radius:12px; border:1px solid #e2e8f0; background:#f8fafc; }
        .rem-item-due { border-color:#fca5a5; background:#fef2f2; }
        .rem-item-done { opacity:.72; }
        .rem-item-name { font-size:13.5px; font-weight:700; color:#0f172a; }
        .rem-item-shop { font-size:12px; color:#64748b; }
        .rem-item-note { font-size:13px; color:#334155; margin-top:4px; line-height:1.45; }
        .rem-item-meta { display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-size:11.5px; color:#64748b; margin-top:5px; }
        .rem-footer { display:flex; justify-content:flex-end; gap:8px; padding-top:12px; border-top:1px solid #e2e8f0; }
        .rem-btn-primary { border:0; border-radius:10px; padding:9px 18px; background:#2563eb; color:#ffffff; font-size:13px; font-weight:700; cursor:pointer; box-shadow:0 2px 6px rgba(37,99,235,.22); transition:background .15s; }
        .rem-btn-primary:hover { background:#1d4ed8; }
        .rem-btn-secondary { border:1px solid #e2e8f0; border-radius:10px; padding:9px 16px; background:#f8fafc; color:#475569; font-size:13px; font-weight:600; cursor:pointer; }
        .rem-btn-secondary:hover { background:#f1f5f9; color:#0f172a; }
        .rem-target-pill { display:flex; align-items:center; gap:8px; padding:9px 12px; border:1px solid #e2e8f0; border-radius:10px; background:#f8fafc; font-weight:700; font-size:13.5px; color:#0f172a; }
        .rem-body .form-group label { display:block; font-size:12px; font-weight:600; color:#475569; margin-bottom:5px; }
        .rem-body .wa-input { border-radius:10px; border:1px solid #cbd5e1; padding:9px 12px; font-size:13px; }
        .rem-body .wa-input:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.12); outline:none; }
        .rem-preset-btn { border:1px solid #bfdbfe !important; background:#eff6ff !important; color:#1d4ed8 !important; font-size:12px !important; font-weight:600 !important; padding:5px 11px !important; border-radius:999px !important; }
        .rem-preset-btn:hover { background:#dbeafe !important; }
        [data-theme="dark"] .rem-target-pill { background:#1e293b; border-color:#334155; color:#f8fafc; }
        [data-theme="dark"] .rem-body .form-group label { color:#94a3b8; }
        [data-theme="dark"] #staffReminderSetModal .rem-card,
        [data-theme="dark"] #staffRemindersListModal .rem-card,
        [data-theme="dark"] .rem-header,
        [data-theme="dark"] .rem-body,
        [data-theme="dark"] .rem-list-body { background:#111827; border-color:#1f2937; color:#f8fafc; }
        [data-theme="dark"] .rem-title, [data-theme="dark"] .rem-empty-title, [data-theme="dark"] .rem-item-name { color:#f8fafc; }
        [data-theme="dark"] .rem-subtitle, [data-theme="dark"] .rem-empty-desc, [data-theme="dark"] .rem-item-meta, [data-theme="dark"] .rem-item-shop { color:#94a3b8; }
        [data-theme="dark"] .rem-item-note { color:#cbd5e1; }
        [data-theme="dark"] .rem-heading-icon, [data-theme="dark"] .rem-empty-icon { background:rgba(37,99,235,.18); border-color:rgba(59,130,246,.35); color:#60a5fa; }
        [data-theme="dark"] .rem-close, [data-theme="dark"] .rem-btn-secondary { background:#1f2937; border-color:#374151; color:#cbd5e1; }
        [data-theme="dark"] .rem-empty, [data-theme="dark"] .rem-item { background:#1e293b; border-color:#334155; }
        [data-theme="dark"] .rem-item-due { background:rgba(220,38,38,.14); border-color:#ef4444; }
        [data-theme="dark"] .rem-footer { border-top-color:#1f2937; }
      `;
      document.head.appendChild(style);
    }
    const alarmSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/></svg>';
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div id="staffReminderSetModal" class="wa-camera-modal wa-hidden">
        <div class="rem-card">
          <div class="rem-header">
            <div class="rem-heading">
              <span class="rem-heading-icon" aria-hidden="true">${alarmSvg}</span>
              <div class="rem-heading-text">
                <span class="rem-title">Set Follow-Up Reminder</span>
                <span class="rem-subtitle">Schedule a callback alarm</span>
              </div>
            </div>
            <button id="closeRemSetBtn" type="button" class="rem-close" aria-label="Close">&times;</button>
          </div>
          <form id="staffReminderSetForm" class="rem-body">
            <div id="remTargetLabel" class="rem-target-pill">Customer</div>
            <div>
              <div style="font-size:12px;font-weight:600;color:var(--wa-muted);margin-bottom:6px;">Quick Time (Click one or pick below)</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="wa-btn rem-preset-btn" data-preset="1h">In 1 Hour</button>
                <button type="button" class="wa-btn rem-preset-btn" data-preset="tom10">Tomorrow 10:00 AM</button>
                <button type="button" class="wa-btn rem-preset-btn" data-preset="tom15">Tomorrow 3:00 PM</button>
              </div>
            </div>
            <div class="form-group" style="margin:0;">
              <label for="remDateTimeInput">Alarm Date &amp; Time</label>
              <input id="remDateTimeInput" class="wa-input" type="datetime-local" required />
            </div>
            <div class="form-group" style="margin:0;">
              <label for="remNoteInput">Reminder Message</label>
              <input id="remNoteInput" class="wa-input" type="text" maxlength="180" placeholder="e.g. Call customer tomorrow to solve printer issue" required />
            </div>
            <div class="rem-footer">
              <button id="cancelRemSetBtn" type="button" class="rem-btn-secondary">Cancel</button>
              <button type="submit" class="rem-btn-primary">Save Alarm</button>
            </div>
          </form>
        </div>
      </div>

      <div id="staffRemindersListModal" class="wa-camera-modal wa-hidden">
        <div class="rem-card">
          <div class="rem-header">
            <div class="rem-heading">
              <span class="rem-heading-icon" aria-hidden="true">${alarmSvg}</span>
              <div class="rem-heading-text">
                <span class="rem-title">Follow-Up Reminders &amp; Alarms</span>
                <span class="rem-subtitle">Scheduled customer callbacks &amp; alerts</span>
              </div>
            </div>
            <button id="closeRemListBtn" type="button" class="rem-close" aria-label="Close">&times;</button>
          </div>
          <div class="rem-list-body">
            <div id="remListContainer"></div>
            <div class="rem-footer">
              <button id="doneRemListBtn" type="button" class="rem-btn-primary">Close</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    const setModal = document.getElementById('staffReminderSetModal');
    const listModal = document.getElementById('staffRemindersListModal');
    document.getElementById('closeRemSetBtn').addEventListener('click', () => setModal.classList.add('wa-hidden'));
    document.getElementById('cancelRemSetBtn').addEventListener('click', () => setModal.classList.add('wa-hidden'));
    document.getElementById('closeRemListBtn').addEventListener('click', () => listModal.classList.add('wa-hidden'));
    document.getElementById('doneRemListBtn').addEventListener('click', () => listModal.classList.add('wa-hidden'));
    setModal.addEventListener('click', (e) => { if (e.target === setModal) setModal.classList.add('wa-hidden'); });
    listModal.addEventListener('click', (e) => { if (e.target === listModal) listModal.classList.add('wa-hidden'); });

    document.querySelectorAll('.rem-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const now = new Date();
        const p = btn.dataset.preset;
        if (p === '1h') {
          now.setHours(now.getHours() + 1);
        } else if (p === 'tom10') {
          now.setDate(now.getDate() + 1);
          now.setHours(10, 0, 0, 0);
        } else if (p === 'tom15') {
          now.setDate(now.getDate() + 1);
          now.setHours(15, 0, 0, 0);
        }
        document.getElementById('remDateTimeInput').value = toLocalInputValue(now);
      });
    });

    document.getElementById('staffReminderSetForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = getStaffToken();
      if (!token || !activeReminderUserId) return;
      const dtVal = document.getElementById('remDateTimeInput').value;
      const note = document.getElementById('remNoteInput').value.trim();
      if (!dtVal || !note) return;
      const remindAt = new Date(dtVal).toISOString();
      try {
        const res = await fetch('/api/reminders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ userId: activeReminderUserId, remindAt, note }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          alert(err.error || 'Failed to save reminder');
          return;
        }
        document.getElementById('staffReminderSetModal').classList.add('wa-hidden');
        await loadReminders();
      } catch {
        alert('Failed to save reminder');
      }
    });
  }

  function injectRailBell() {
    if (document.getElementById('staffRemindersBellBtn')) return;
    const railGroup = document.querySelector('.wa-rail-group, .dev-rail-group, .hw-rail-group');
    if (!railGroup) return;
    const btn = document.createElement('button');
    btn.id = 'staffRemindersBellBtn';
    btn.type = 'button';
    btn.className = 'wa-rail-btn';
    btn.title = 'Follow-Up Reminders & Alarms';
    btn.style.position = 'relative';
    btn.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/></svg>
      <span id="staffRemindersBadge" class="wa-rail-badge wa-hidden" style="background:#dc2626;">0</span>
    `;
    btn.addEventListener('click', () => {
      unlockAlarmAudio();
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
      ensureModals();
      const listModal = document.getElementById('staffRemindersListModal');
      window.closeAllWaWorkspaceOverlays?.(listModal);
      renderRemindersModal();
      listModal?.classList.remove('wa-hidden');
    });
    railGroup.appendChild(btn);
  }

  function updateBellBadge() {
    const badge = document.getElementById('staffRemindersBadge');
    if (!badge) return;
    const pendingCount = remindersList.filter((r) => r.status === 'pending').length;
    badge.textContent = String(pendingCount);
    badge.classList.toggle('wa-hidden', pendingCount === 0);
  }

  function renderRemindersModal() {
    const container = document.getElementById('remListContainer');
    if (!container) return;
    container.innerHTML = '';
    if (remindersList.length === 0) {
      container.innerHTML = `
        <div class="rem-empty">
          <span class="rem-empty-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/></svg>
          </span>
          <div class="rem-empty-title">No reminders scheduled</div>
          <div class="rem-empty-desc">Open any customer chat and click the <strong>Reminder</strong> button in the header to schedule a follow-up alarm.</div>
        </div>`;
      return;
    }
    const nowMs = Date.now();
    remindersList.forEach((r) => {
      const isDue = r.status === 'pending' && new Date(r.remind_at).getTime() <= nowMs;
      const isDone = r.status === 'done';
      const card = document.createElement('div');
      card.className = `rem-item${isDue ? ' rem-item-due' : ''}${isDone ? ' rem-item-done' : ''}`;
      card.innerHTML = `
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong class="rem-item-name">${r.customer_name || 'Customer'}</strong>
            ${r.shop_name ? `<span class="rem-item-shop">(${r.shop_name})</span>` : ''}
            ${isDue ? '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:#dc2626;color:#fff;">DUE NOW</span>' : ''}
            ${isDone ? '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:#dcfce7;color:#15803d;">DONE</span>' : ''}
          </div>
          <div class="rem-item-note">${r.note || ''}</div>
          <div class="rem-item-meta">${formatRemindTime(r.remind_at)} • Set by ${r.created_by || 'Staff'}${r.phone ? ` • ${r.phone}` : ''}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          ${!isDone ? `<button type="button" class="wa-btn rem-done-btn" data-id="${r.id}" style="background:#059669;color:#fff;padding:6px 11px;font-size:11.5px;border-radius:8px;font-weight:600;">Done ✓</button>` : ''}
          <button type="button" class="wa-btn rem-del-btn" data-id="${r.id}" style="background:#fee2e2;color:#b91c1c;padding:6px 10px;font-size:11.5px;border-radius:8px;font-weight:600;">&times;</button>
        </div>
      `;
      container.appendChild(card);
    });

    container.querySelectorAll('.rem-done-btn').forEach((b) => {
      b.addEventListener('click', async () => {
        await markDone(Number(b.dataset.id));
      });
    });
    container.querySelectorAll('.rem-del-btn').forEach((b) => {
      b.addEventListener('click', async () => {
        const token = getStaffToken();
        if (!token) return;
        await fetch(`/api/reminders/${b.dataset.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        await loadReminders();
      });
    });
  }

  async function markDone(id) {
    const token = getStaffToken();
    if (!token) return;
    await fetch(`/api/reminders/${id}/done`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
    });
    document.getElementById(`rem-alarm-toast-${id}`)?.remove();
    await loadReminders();
  }

  function showAlarmPopup(r) {
    if (document.getElementById(`rem-alarm-toast-${r.id}`)) return;
    playAlarmChime();
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(`⏰ Reminder: ${r.customer_name || 'Customer'}`, {
          body: `${r.note}${r.phone ? ` (${r.phone})` : ''}`,
          icon: '/images/app-icon.png?v=4',
        });
      } catch {}
    }
    const toast = document.createElement('div');
    toast.id = `rem-alarm-toast-${r.id}`;
      toast.style.cssText = 'position:fixed;top:18px;right:18px;z-index:2500;background:#1e40af;color:#fff;padding:14px 16px;border-radius:12px;box-shadow:0 14px 32px rgba(0,0,0,0.28);max-width:340px;font-size:13px;';
    toast.innerHTML = `
      <div style="font-weight:700;font-size:14px;margin-bottom:4px;">⏰ Follow-Up Alarm • ${r.customer_name || 'Customer'}</div>
      <div style="margin-bottom:6px;line-height:1.4;">${r.note || ''}</div>
      ${r.phone ? `<div style="font-size:12px;opacity:0.95;margin-bottom:8px;">📞 ${r.phone}</div>` : ''}
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button type="button" class="wa-btn rem-snooze-btn" style="background:rgba(255,255,255,0.2);color:#fff;padding:5px 10px;font-size:11.5px;">Snooze 15m</button>
        <button type="button" class="wa-btn rem-toast-done-btn" style="background:#059669;color:#fff;padding:5px 10px;font-size:11.5px;">Mark Done ✓</button>
      </div>
    `;
    toast.querySelector('.rem-snooze-btn').addEventListener('click', () => {
      snoozedUntil.set(r.id, Date.now() + 15 * 60 * 1000);
      alarmedIds.delete(r.id);
      toast.remove();
    });
    toast.querySelector('.rem-toast-done-btn').addEventListener('click', () => markDone(r.id));
    document.body.appendChild(toast);
  }

  function checkDueAlarms() {
    const now = Date.now();
    remindersList.forEach((r) => {
      if (r.status !== 'pending') return;
      const dueAt = new Date(r.remind_at).getTime();
      const snooze = snoozedUntil.get(r.id) || 0;
      if (Number.isFinite(dueAt) && dueAt <= now && now >= snooze && !alarmedIds.has(r.id)) {
        alarmedIds.add(r.id);
        showAlarmPopup(r);
      }
    });
  }

  async function loadReminders() {
    const token = getStaffToken();
    if (!token) return;
    try {
      const res = await fetch('/api/reminders', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data = await res.json();
      remindersList = data.reminders || [];
      updateBellBadge();
      if (!document.getElementById('staffRemindersListModal')?.classList.contains('wa-hidden')) {
        renderRemindersModal();
      }
      checkDueAlarms();
    } catch {}
  }

  window.StaffReminders = {
    openSetModal(userId, customerName = 'Customer') {
      if (!userId) return;
      ensureModals();
      activeReminderUserId = userId;
      document.getElementById('remTargetLabel').textContent = `Customer: ${customerName}`;
      const tom = new Date();
      tom.setDate(tom.getDate() + 1);
      tom.setHours(10, 0, 0, 0);
      document.getElementById('remDateTimeInput').value = toLocalInputValue(tom);
      document.getElementById('remNoteInput').value = '';
      document.getElementById('staffReminderSetModal').classList.remove('wa-hidden');
      document.getElementById('remNoteInput').focus();
    },
    refresh: loadReminders,
  };

  ensureModals();
  injectRailBell();
  ['pointerdown', 'keydown', 'touchstart'].forEach((eventName) => {
    document.addEventListener(eventName, unlockAlarmAudio, { passive: true });
  });
  loadReminders();
  setInterval(loadReminders, 30000);
  setInterval(checkDueAlarms, 10000);
})();
