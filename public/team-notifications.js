(() => {
  const STAFF_KEYS = {
    '/admin': 'wa_support_admin_token',
    '/support': 'wa_support_member_token',
    '/developer': 'wa_support_dev_token',
    '/hardware': 'wa_support_hw_token',
    '/chat': 'wa_support_user_token',
  };
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  const tokenKey = STAFF_KEYS[path];
  if (!tokenKey) return;

  let socket = null;
  let currentToken = '';
  let notifications = [];
  let unreadCount = 0;
  let modal = null;
  let bell = null;
  let badge = null;
  const canSend = path !== '/chat';
  const storageKey = `dikshi_team_notifications_${path}`;

  const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function decodeToken(token) {
    try {
      return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return {};
    }
  }

  function getToken() {
    return localStorage.getItem(tokenKey) || '';
  }

  function formatTime(value) {
    return new Date(value).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function attachmentHtml(item) {
    if (!item.fileUrl) return '';
    if (String(item.fileMime || '').startsWith('image/')) {
      return `<a href="${escapeHtml(item.fileUrl)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(item.fileUrl)}" alt="${escapeHtml(item.fileName || 'Attached image')}" style="display:block;max-width:220px;max-height:150px;object-fit:contain;border-radius:8px;margin-top:8px;border:1px solid #dbeafe;" /></a>`;
    }
    return `<a href="${escapeHtml(item.fileUrl)}" target="_blank" rel="noopener noreferrer" download="${escapeHtml(item.fileName || 'download')}" style="display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:6px 9px;border-radius:7px;background:#eff6ff;color:#1d4ed8;font-size:11.5px;font-weight:700;text-decoration:none;">📎 ${escapeHtml(item.fileName || 'Attached file')}</a>`;
  }

  function saveNotifications() {
    localStorage.setItem(storageKey, JSON.stringify(notifications.slice(0, 30)));
  }

  function updateBadge() {
    if (!badge) return;
    badge.textContent = String(unreadCount);
    badge.classList.toggle('wa-hidden', unreadCount === 0);
  }

  function renderList() {
    const list = modal?.querySelector('#teamNotificationList');
    if (!list) return;
    if (!notifications.length) {
      list.innerHTML = '<div style="padding:28px 16px;text-align:center;color:#64748b;font-size:13px;">No notifications yet.</div>';
      return;
    }
    list.innerHTML = notifications.map((item) => `
      <div style="padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:${item.read ? '#fff' : '#eff6ff'};">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
          <strong style="font-size:13px;color:#0f172a;">${escapeHtml(item.title)}</strong>
          <span style="font-size:10.5px;color:#64748b;white-space:nowrap;">${escapeHtml(formatTime(item.createdAt))}</span>
        </div>
        <div style="font-size:12.5px;color:#334155;line-height:1.4;margin-top:4px;">${escapeHtml(item.message)}</div>
        ${attachmentHtml(item)}
        <div style="font-size:10.5px;color:#2563eb;margin-top:5px;">${escapeHtml(item.senderName || 'Team')}</div>
      </div>
    `).join('');
  }

  function showToast(item) {
    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;right:18px;top:18px;z-index:2600;width:min(340px,calc(100vw - 36px));padding:14px 16px;border-radius:12px;background:#1e40af;color:#fff;box-shadow:0 14px 32px rgba(15,23,42,.28);font-size:13px;';
    toast.innerHTML = `<div style="font-weight:800;font-size:14px;margin-bottom:4px;">${escapeHtml(item.title)}</div><div style="line-height:1.4;">${escapeHtml(item.message)}</div>${attachmentHtml(item)}<div style="font-size:11px;opacity:.8;margin-top:6px;">From ${escapeHtml(item.senderName || 'Team')}</div>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 6500);
  }

  function receiveNotification(item) {
    notifications.unshift({ ...item, read: false });
    notifications = notifications.slice(0, 30);
    unreadCount += 1;
    saveNotifications();
    updateBadge();
    showToast(item);
    window.ChatMedia?.playNotificationChime?.();
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(item.title, { body: item.message, icon: '/images/app-icon.png?v=4' }); } catch {}
    }
    if (modal && !modal.classList.contains('wa-hidden')) renderList();
  }

  function mergeNotificationHistory(items) {
    const incoming = (Array.isArray(items) ? items : []).map((item) => ({
      id: item.id,
      title: item.title,
      message: item.message,
      senderName: item.senderName ?? item.sender_name ?? 'Team',
      senderRole: item.senderRole ?? item.sender_role ?? '',
      createdAt: item.createdAt ?? item.created_at ?? new Date().toISOString(),
      fileUrl: item.fileUrl ?? item.file_url ?? '',
      fileName: item.fileName ?? item.file_name ?? '',
      fileMime: item.fileMime ?? item.file_mime ?? '',
      read: true,
    }));
    const localById = new Map(notifications.map((item) => [String(item.id), item]));
    notifications = incoming.map((item) => ({ ...item, read: localById.get(String(item.id))?.read ?? true }));
    saveNotifications();
    updateBadge();
    if (modal && !modal.classList.contains('wa-hidden')) renderList();
  }

  function closeModal() {
    modal?.classList.add('wa-hidden');
  }

  function openModal() {
    if (!modal) return;
    unreadCount = 0;
    notifications = notifications.map((item) => ({ ...item, read: true }));
    saveNotifications();
    updateBadge();
    renderList();
    modal.classList.remove('wa-hidden');
  }

  function buildModal() {
    if (modal) return;
    modal = document.createElement('div');
    modal.id = 'teamNotificationModal';
    modal.className = 'wa-camera-modal wa-hidden';
    modal.innerHTML = `
      <div class="wa-camera-card" style="max-width:520px;width:94vw;">
        <div class="wa-camera-header" style="background:#1e40af;">
          <span>🔔 Team Notifications</span>
          <button type="button" id="closeTeamNotificationBtn" class="wa-btn wa-btn-ghost" style="color:#fff;padding:2px 8px;">✕</button>
        </div>
        ${canSend ? `<form id="teamNotificationForm" style="padding:14px 16px 0;display:flex;flex-direction:column;gap:8px;">
          <input id="teamNotificationTitle" class="wa-input" maxlength="80" placeholder="Notification title" required style="padding:9px 10px;" />
          <textarea id="teamNotificationMessage" class="wa-input" maxlength="400" placeholder="Write a message for everyone" required style="min-height:70px;padding:9px 10px;resize:vertical;"></textarea>
          <input id="teamNotificationFile" class="wa-input" type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip" style="padding:7px 9px;font-size:12px;" />
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="wa-btn wa-btn-primary" style="padding:7px 12px;">Send to Everyone</button></div>
        </form>` : '<div style="padding:14px 16px 0;color:#64748b;font-size:12.5px;">Notifications from the team will appear here.</div>'}
        <div id="teamNotificationList" style="padding:14px 16px;max-height:330px;overflow:auto;display:flex;flex-direction:column;gap:8px;"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#closeTeamNotificationBtn').addEventListener('click', closeModal);
    modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
    if (canSend) {
      modal.querySelector('#teamNotificationForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const title = modal.querySelector('#teamNotificationTitle').value.trim();
        const message = modal.querySelector('#teamNotificationMessage').value.trim();
        if (!title || !message || !socket?.connected) return;
        const sendBtn = modal.querySelector('#teamNotificationForm button[type="submit"]');
        const file = modal.querySelector('#teamNotificationFile').files[0];
        let attachment = {};
        try {
          if (file) {
            sendBtn.disabled = true;
            sendBtn.textContent = 'Uploading...';
            const formData = new FormData();
            formData.append('file', file);
            const uploadRes = await fetch('/api/upload?preserve=1', { method: 'POST', headers: { Authorization: `Bearer ${currentToken}` }, body: formData });
            const uploadData = await uploadRes.json().catch(() => ({}));
            if (!uploadRes.ok) throw new Error(uploadData.error || 'File upload failed');
            attachment = { file_url: uploadData.file_url, file_name: uploadData.file_name, file_mime: uploadData.file_mime };
          }
        } catch (error) {
          alert(error.message || 'File upload failed');
          sendBtn.disabled = false;
          sendBtn.textContent = 'Send to Everyone';
          return;
        }
        socket.emit('team:notification:create', { title, message, ...attachment }, (ack) => {
          sendBtn.disabled = false;
          sendBtn.textContent = 'Send to Everyone';
          if (!ack?.ok) return alert(ack?.error || 'Could not send notification');
          modal.querySelector('#teamNotificationTitle').value = '';
          modal.querySelector('#teamNotificationMessage').value = '';
          modal.querySelector('#teamNotificationFile').value = '';
        });
      });
    }
  }

  function injectBell() {
    if (bell || !document.querySelector('.wa-rail-group')) return;
    bell = document.createElement('button');
    bell.type = 'button';
    bell.id = 'teamNotificationBellBtn';
    bell.className = 'wa-rail-btn';
    bell.title = canSend ? 'Team Announcements — Send to Everyone' : 'Team Announcements';
    bell.style.position = 'relative';
    bell.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a2 2 0 0 0 2 2h2l8 4V5l-8 4H5a2 2 0 0 0-2 2Z"/><path d="M15 9.5a4 4 0 0 1 0 5"/><path d="M19 7a8 8 0 0 1 0 10"/></svg><span class="wa-rail-badge wa-hidden" style="background:#dc2626;">0</span>';
    badge = bell.querySelector('.wa-rail-badge');
    bell.addEventListener('click', () => {
      buildModal();
      openModal();
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    });
    document.querySelector('.wa-rail-group').appendChild(bell);
  }

  function connect() {
    const token = getToken();
    if (!token || token === currentToken || typeof window.io !== 'function') return;
    currentToken = token;
    notifications = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (socket) socket.disconnect();
    socket = window.io({ auth: { token }, reconnection: true, reconnectionDelay: 1000 });
    socket.on('team:notification', receiveNotification);
    socket.on('team:notifications:history', mergeNotificationHistory);
    injectBell();
  }

  injectBell();
  connect();
  setInterval(() => {
    injectBell();
    connect();
  }, 1000);
})();
