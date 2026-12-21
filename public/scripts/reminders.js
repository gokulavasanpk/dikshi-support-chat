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
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div id="staffReminderSetModal" class="wa-camera-modal wa-hidden">
        <div class="wa-camera-card" style="max-width:420px;">
          <div class="wa-camera-header" style="background:#1e40af;">
            <span>⏰ Set Follow-Up Reminder</span>
            <button id="closeRemSetBtn" type="button" class="wa-btn wa-btn-ghost" style="color:#fff;padding:2px 8px;">✕</button>
          </div>
          <form id="staffReminderSetForm" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
            <div id="remTargetLabel" style="font-weight:700;font-size:14.5px;color:var(--wa-text);">Customer</div>
            <div>
              <div style="font-size:12px;font-weight:600;color:var(--wa-muted);margin-bottom:6px;">Quick Time (Click one or pick below)</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="wa-btn rem-preset-btn" data-preset="1h" style="background:#eff6ff;color:#1d4ed8;font-size:12px;padding:5px 10px;border-radius:999px;">In 1 Hour</button>
                <button type="button" class="wa-btn rem-preset-btn" data-preset="tom10" style="background:#eff6ff;color:#1d4ed8;font-size:12px;padding:5px 10px;border-radius:999px;">Tomorrow 10:00 AM</button>
                <button type="button" class="wa-btn rem-preset-btn" data-preset="tom15" style="background:#eff6ff;color:#1d4ed8;font-size:12px;padding:5px 10px;border-radius:999px;">Tomorrow 3:00 PM</button>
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
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
              <button id="cancelRemSetBtn" type="button" class="wa-btn" style="background:#f1f5f9;color:#475569;">Cancel</button>
              <button type="submit" class="wa-btn wa-btn-primary" style="background:#2563eb;">Save Alarm</button>
            </div>
          </form>
        </div>
      </div>

      <div id="staffRemindersListModal" class="wa-camera-modal wa-hidden">
        <div class="wa-camera-card" style="max-width:560px;width:94vw;">
          <div class="wa-camera-header" style="background:#1e40af;">
            <span>⏰ Follow-Up Reminders &amp; Alarms</span>
            <button id="closeRemListBtn" type="button" class="wa-btn wa-btn-ghost" style="color:#fff;padding:2px 8px;">✕</button>
          </div>
          <div style="padding:16px;display:flex;flex-direction:column;gap:10px;">
            <div id="remListContainer" style="max-height:400px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;"></div>
            <div style="display:flex;justify-content:flex-end;">
              <button id="doneRemListBtn" type="button" class="wa-btn wa-btn-primary" style="background:#2563eb;">Close</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    document.getElementById('closeRemSetBtn').addEventListener('click', () => {
      document.getElementById('staffReminderSetModal').classList.add('wa-hidden');
    });
    document.getElementById('cancelRemSetBtn').addEventListener('click', () => {
      document.getElementById('staffReminderSetModal').classList.add('wa-hidden');
    });
    document.getElementById('closeRemListBtn').addEventListener('click', () => {
      document.getElementById('staffRemindersListModal').classList.add('wa-hidden');
    });
    document.getElementById('doneRemListBtn').addEventListener('click', () => {
      document.getElementById('staffRemindersListModal').classList.add('wa-hidden');
    });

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
      renderRemindersModal();
      document.getElementById('staffRemindersListModal').classList.remove('wa-hidden');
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
      container.innerHTML = '<div style="text-align:center;color:var(--wa-muted);padding:24px;font-size:13px;">No reminders set yet. Open any customer chat and click <strong>⏰ Reminder</strong> to schedule a follow-up alarm.</div>';
      return;
    }
    const nowMs = Date.now();
    remindersList.forEach((r) => {
      const isDue = r.status === 'pending' && new Date(r.remind_at).getTime() <= nowMs;
      const isDone = r.status === 'done';
      const card = document.createElement('div');
      card.style.cssText = `display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid ${isDue ? '#fca5a5' : 'var(--wa-border,#e2e8f0)'};background:${isDue ? '#fef2f2' : (isDone ? '#f8fafc' : '#fff')};opacity:${isDone ? '0.7' : '1'};`;
      card.innerHTML = `
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="font-size:13.5px;">${r.customer_name || 'Customer'}</strong>
            ${r.shop_name ? `<span style="font-size:11.5px;color:var(--wa-muted);">(${r.shop_name})</span>` : ''}
            ${isDue ? '<span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:999px;background:#dc2626;color:#fff;">DUE NOW</span>' : ''}
            ${isDone ? '<span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:999px;background:#dcfce7;color:#15803d;">DONE</span>' : ''}
          </div>
          <div style="font-size:12.5px;color:#1e293b;margin-top:3px;">${r.note || ''}</div>
          <div style="font-size:11px;color:var(--wa-muted);margin-top:3px;">⏰ ${formatRemindTime(r.remind_at)} • Set by ${r.created_by || 'Staff'}${r.phone ? ` • 📞 ${r.phone}` : ''}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          ${!isDone ? `<button type="button" class="wa-btn rem-done-btn" data-id="${r.id}" style="background:#059669;color:#fff;padding:5px 10px;font-size:11.5px;">Done ✓</button>` : ''}
          <button type="button" class="wa-btn rem-del-btn" data-id="${r.id}" style="background:#fee2e2;color:#b91c1c;padding:5px 9px;font-size:11.5px;">✕</button>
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
