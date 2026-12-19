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
  const isChatPage = path === '/chat';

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
      <div class="tn-item ${item.read ? '' : 'tn-item-unread'}">
        <div class="tn-item-top">
          <strong class="tn-item-title">${escapeHtml(item.title)}</strong>
          <span class="tn-item-time">${escapeHtml(formatTime(item.createdAt))}</span>
        </div>
        <div class="tn-item-message">${escapeHtml(item.message)}</div>
        ${attachmentHtml(item)}
        ${isChatPage ? '' : `<div class="tn-item-sender">${escapeHtml(item.senderName || 'Team')}</div>`}
      </div>
    `).join('');
  }

  function showToast(item) {
    const toast = document.createElement('div');
    toast.className = 'tn-toast';
    toast.innerHTML = `<div class="tn-toast-title">${escapeHtml(item.title)}</div><div class="tn-toast-message">${escapeHtml(item.message)}</div>${attachmentHtml(item)}${isChatPage ? '' : `<div class="tn-toast-sender">From ${escapeHtml(item.senderName || 'Team')}</div>`}`;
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
    if (!modal) return;
    modal.classList.add('wa-hidden');
    modal.style.display = 'none';
  }

  function openModal() {
    if (!modal) return;
    unreadCount = 0;
    notifications = notifications.map((item) => ({ ...item, read: true }));
    saveNotifications();
    updateBadge();
    renderList();
    modal.classList.remove('wa-hidden');
    modal.style.setProperty('display', 'flex', 'important');
    modal.style.setProperty('z-index', '10000', 'important');
  }

  function buildModal() {
    if (modal) return;
    if (!document.getElementById('teamNotificationStyles')) {
      const style = document.createElement('style');
      style.id = 'teamNotificationStyles';
      style.textContent = `
        #teamNotificationModal { background:rgba(15,23,42,.58); backdrop-filter:blur(3px); }
        #teamNotificationModal .tn-card { width:min(560px,calc(100vw - 28px)); max-height:min(700px,calc(100vh - 34px)); overflow:hidden; border:1px solid #dbe5f1; border-radius:18px; background:#fff; box-shadow:0 24px 70px rgba(15,23,42,.28); }
        #teamNotificationModal .tn-header { display:flex; align-items:center; justify-content:space-between; padding:17px 20px; color:#fff; background:linear-gradient(135deg,#1d4ed8,#2563eb); }
        #teamNotificationModal .tn-heading { display:flex; align-items:center; gap:10px; font-size:16px; font-weight:800; }
        #teamNotificationModal .tn-heading-icon { display:grid; place-items:center; width:30px; height:30px; border-radius:9px; background:rgba(255,255,255,.16); font-weight:900; }
        #teamNotificationModal .tn-close { width:30px; height:30px; border:1px solid rgba(255,255,255,.35); border-radius:8px; color:#fff; background:transparent; font-size:18px; cursor:pointer; }
        #teamNotificationModal .tn-close:hover { background:rgba(255,255,255,.14); }
        #teamNotificationModal .tn-compose { padding:17px 20px 15px; border-bottom:1px solid #e8eef6; background:#f8fbff; }
        #teamNotificationModal .tn-compose-label { margin-bottom:10px; color:#0f172a; font-size:12px; font-weight:800; }
        #teamNotificationModal .tn-form { display:flex; flex-direction:column; gap:9px; }
        #teamNotificationModal .tn-input { box-sizing:border-box; width:100%; padding:10px 12px; border:1px solid #cbd8e8; border-radius:9px; outline:none; background:#fff; color:#0f172a; font:inherit; font-size:13px; }
        #teamNotificationModal .tn-input:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
        #teamNotificationModal textarea.tn-input { min-height:76px; resize:vertical; }
        #teamNotificationModal .tn-file { padding:8px 10px; color:#475569; font-size:12px; }
        #teamNotificationModal .tn-form-footer { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; }
        #teamNotificationModal .tn-hint { color:#64748b; font-size:11px; }
        #teamNotificationModal .tn-send { border:0; border-radius:9px; padding:10px 15px; color:#fff; background:#2563eb; box-shadow:0 5px 12px rgba(37,99,235,.2); font-weight:800; cursor:pointer; }
        #teamNotificationModal .tn-send:hover { background:#1d4ed8; }
        #teamNotificationModal .tn-send:disabled { opacity:.65; cursor:wait; }
        #teamNotificationModal .tn-receive-note { padding:14px 20px 0; color:#64748b; font-size:12.5px; }
        #teamNotificationModal .tn-list { display:flex; flex-direction:column; gap:9px; padding:16px 20px 20px; max-height:350px; overflow:auto; }
        #teamNotificationModal .tn-list-empty { padding:30px 16px; text-align:center; color:#64748b; font-size:13px; }
        #teamNotificationModal .tn-item { padding:13px 14px; border:1px solid #e2e8f0; border-radius:11px; background:#fff; }
        #teamNotificationModal .tn-item-unread { border-color:#93c5fd; background:#f5f9ff; box-shadow:inset 3px 0 #2563eb; }
        #teamNotificationModal .tn-item-top { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }
        #teamNotificationModal .tn-item-title { color:#0f172a; font-size:13px; line-height:1.3; }
        #teamNotificationModal .tn-item-time { color:#64748b; font-size:10.5px; white-space:nowrap; }
        #teamNotificationModal .tn-item-message { margin-top:6px; color:#334155; font-size:12.5px; line-height:1.45; white-space:pre-wrap; overflow-wrap:anywhere; }
        #teamNotificationModal .tn-item-sender { margin-top:8px; color:#2563eb; font-size:10.5px; font-weight:700; }
        .tn-toast { position:fixed; right:18px; top:18px; z-index:2600; width:min(350px,calc(100vw - 36px)); padding:15px 17px; border:1px solid rgba(147,197,253,.55); border-radius:13px; color:#fff; background:linear-gradient(135deg,#1d4ed8,#2563eb); box-shadow:0 16px 38px rgba(15,23,42,.28); font-size:13px; }
        .tn-toast-title { margin-bottom:5px; font-size:14px; font-weight:800; }
        .tn-toast-message { line-height:1.45; white-space:pre-wrap; }
        .tn-toast-sender { margin-top:8px; color:#dbeafe; font-size:11px; }
        @media (max-width:600px) {
          #teamNotificationModal .tn-card { width:calc(100vw - 20px); max-height:calc(100dvh - 20px); border-radius:14px; }
          #teamNotificationModal .tn-header,
          #teamNotificationModal .tn-compose { padding-left:14px; padding-right:14px; }
          #teamNotificationModal .tn-form-footer { align-items:stretch; }
          #teamNotificationModal .tn-hint { flex:1 1 100%; }
          #teamNotificationModal .tn-send { width:100%; }
          #teamNotificationModal .tn-receive-note,
          #teamNotificationModal .tn-list { padding-left:14px; padding-right:14px; }
        }
      `;
      document.head.appendChild(style);
    }
    modal = document.createElement('div');
    modal.id = 'teamNotificationModal';
    modal.className = 'wa-camera-modal wa-hidden';
    modal.innerHTML = `
      <div class="tn-card">
        <div class="tn-header">
          <span>🔔 Team Notifications</span>
          <button type="button" id="closeTeamNotificationBtn" class="tn-close" aria-label="Close">&times;</button>
        </div>
        ${canSend ? `<div class="tn-compose"><div class="tn-compose-label">Share an update with the whole team</div><form id="teamNotificationForm" class="tn-form">
          <input id="teamNotificationTitle" class="tn-input" maxlength="80" placeholder="Notification title" required />
          <textarea id="teamNotificationMessage" class="tn-input" maxlength="400" placeholder="Write your message..." required></textarea>
          <input id="teamNotificationFile" class="tn-input tn-file" type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip" />
          <div class="tn-form-footer"><span class="tn-hint">Images and documents supported</span><button type="submit" class="tn-send">Send to Everyone</button></div>
        </form></div>` : '<div class="tn-receive-note">Notifications from the team will appear here.</div>'}
        <div id="teamNotificationList" class="tn-list"></div>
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
    const railGroup = document.querySelector('.wa-rail-group, .dev-rail-group, .hw-rail-group');
    if (bell || !railGroup) return;
    bell = document.createElement('button');
    bell.type = 'button';
    bell.id = 'teamNotificationBellBtn';
    bell.className = 'wa-rail-btn';
    bell.title = canSend ? 'Team Announcements — Send to Everyone' : 'Team Announcements';
    bell.style.position = 'relative';
    bell.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a2 2 0 0 0 2 2h2l8 4V5l-8 4H5a2 2 0 0 0-2 2Z"/><path d="M15 9.5a4 4 0 0 1 0 5"/><path d="M19 7a8 8 0 0 1 0 10"/></svg><span class="wa-rail-badge wa-hidden" style="background:#dc2626;">0</span>';
    badge = bell.querySelector('.wa-rail-badge');
    bell.style.cursor = 'pointer';
    bell.style.zIndex = '20';
    bell.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      window.openTeamNotifications?.();
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    });
    railGroup.appendChild(bell);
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
  window.openTeamNotifications = () => {
    buildModal();
    openModal();
  };
  setInterval(() => {
    injectBell();
    connect();
  }, 1000);
})();
