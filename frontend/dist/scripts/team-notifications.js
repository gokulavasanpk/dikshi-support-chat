(() => {
  const STAFF_KEYS = {
    '/admin': 'wa_support_admin_token',
    '/support': 'wa_support_member_token',
    '/developer': 'wa_support_dev_token',
    '/hardware': 'wa_support_hw_token',
    '/chat': 'wa_support_user_token',
    '/customer-support': 'wa_support_user_token',
    '/manage-support': 'wa_support_admin_token',
    '/manage-support/admin': 'wa_support_admin_token',
    '/manage-support/support': 'wa_support_member_token',
    '/manage-support/developer': 'wa_support_dev_token',
    '/manage-support/hardware': 'wa_support_hw_token',
  };
  const rawPath = window.location.pathname.replace(/\/$/, '') || '/';
  const path = rawPath.replace(/^\/customer-support(?=\/(?:manage-support|admin|support|developer|hardware|chat|customer-support)(?:\/|$))/, '') || '/';
  const tokenKey = STAFF_KEYS[path];
  if (!tokenKey) return;
  const isChatPage = path === '/chat' || path === '/customer-support';

  let socket = null;
  let currentToken = '';
  let notifications = [];
  let unreadCount = 0;
  let modal = null;
  let bell = null;
  let badge = null;
  const canSend = !isChatPage;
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
    if (badge) {
      badge.textContent = String(unreadCount);
      badge.classList.toggle('wa-hidden', unreadCount === 0);
    }
    const mobileBadge = document.getElementById('mobileTeamNotifBadge');
    if (mobileBadge) {
      mobileBadge.textContent = String(unreadCount);
      mobileBadge.classList.toggle('wa-hidden', unreadCount === 0);
    }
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
    window.closeAllWaWorkspaceOverlays?.(modal);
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
        #teamNotificationModal { background:rgba(15,23,42,.52); backdrop-filter:blur(4px); }
        #teamNotificationModal .tn-card { display:flex; flex-direction:column; width:min(540px,calc(100vw - 28px)); max-height:min(700px,calc(100vh - 34px)); overflow:hidden; border:1px solid #e2e8f0; border-radius:16px; background:#ffffff; box-shadow:0 24px 60px rgba(15,23,42,.22); }
        #teamNotificationModal .tn-header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:16px 20px; border-bottom:1px solid #e2e8f0; background:#ffffff; color:#0f172a; }
        #teamNotificationModal .tn-heading { display:flex; align-items:center; gap:12px; min-width:0; }
        #teamNotificationModal .tn-heading-icon { display:grid; place-items:center; flex-shrink:0; width:36px; height:36px; border-radius:10px; background:#eff6ff; color:#2563eb; border:1px solid #dbeafe; }
        #teamNotificationModal .tn-heading-text { display:flex; flex-direction:column; min-width:0; }
        #teamNotificationModal .tn-title { font-size:15.5px; font-weight:700; color:#0f172a; line-height:1.25; }
        #teamNotificationModal .tn-subtitle { font-size:12px; color:#64748b; margin-top:2px; }
        #teamNotificationModal .tn-close { display:grid; place-items:center; flex-shrink:0; width:32px; height:32px; border:1px solid #e2e8f0; border-radius:8px; color:#64748b; background:#f8fafc; font-size:18px; line-height:1; cursor:pointer; transition:background .15s, color .15s; }
        #teamNotificationModal .tn-close:hover { background:#f1f5f9; color:#0f172a; }
        #teamNotificationModal .tn-compose { padding:16px 20px; border-bottom:1px solid #e2e8f0; background:#f8fafc; }
        #teamNotificationModal .tn-compose-label { margin-bottom:10px; color:#334155; font-size:12.5px; font-weight:700; }
        #teamNotificationModal .tn-form { display:flex; flex-direction:column; gap:10px; }
        #teamNotificationModal .tn-input { box-sizing:border-box; width:100%; padding:10px 13px; border:1px solid #cbd5e1; border-radius:10px; outline:none; background:#ffffff; color:#0f172a; font:inherit; font-size:13px; transition:border-color .15s, box-shadow .15s; }
        #teamNotificationModal .tn-input::placeholder { color:#94a3b8; }
        #teamNotificationModal .tn-input:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
        #teamNotificationModal textarea.tn-input { min-height:76px; resize:vertical; }
        #teamNotificationModal .tn-file-wrap { position:relative; display:flex; align-items:center; gap:10px; padding:7px 10px; border:1px dashed #cbd5e1; border-radius:10px; background:#ffffff; }
        #teamNotificationModal .tn-file-input { position:absolute; width:1px; height:1px; opacity:0; pointer-events:none; }
        #teamNotificationModal .tn-file-btn { display:inline-flex; align-items:center; gap:6px; flex-shrink:0; padding:5px 11px; border:1px solid #bfdbfe; border-radius:7px; background:#eff6ff; color:#2563eb; font-size:12px; font-weight:600; cursor:pointer; transition:background .15s; }
        #teamNotificationModal .tn-file-btn:hover { background:#dbeafe; }
        #teamNotificationModal .tn-file-name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:#64748b; font-size:12px; }
        #teamNotificationModal .tn-file-clear { display:grid; place-items:center; flex-shrink:0; width:22px; height:22px; border:0; border-radius:6px; background:#f1f5f9; color:#64748b; font-size:14px; cursor:pointer; }
        #teamNotificationModal .tn-file-clear:hover { background:#e2e8f0; color:#0f172a; }
        #teamNotificationModal .tn-form-footer { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-top:2px; }
        #teamNotificationModal .tn-hint { color:#64748b; font-size:11.5px; }
        #teamNotificationModal .tn-send { border:0; border-radius:10px; padding:9px 16px; color:#ffffff; background:#2563eb; box-shadow:0 2px 6px rgba(37,99,235,.22); font-size:13px; font-weight:700; cursor:pointer; transition:background .15s, transform .1s; }
        #teamNotificationModal .tn-send:hover { background:#1d4ed8; }
        #teamNotificationModal .tn-send:disabled { opacity:.65; cursor:wait; }
        #teamNotificationModal .tn-receive-note { padding:14px 20px 0; color:#64748b; font-size:12.5px; }
        #teamNotificationModal .tn-list { display:flex; flex-direction:column; gap:10px; padding:16px 20px 20px; max-height:330px; overflow-y:auto; background:#ffffff; }
        #teamNotificationModal .tn-list-empty { padding:30px 16px; text-align:center; color:#64748b; font-size:13px; }
        #teamNotificationModal .tn-item { padding:13px 15px; border:1px solid #e2e8f0; border-radius:12px; background:#f8fafc; }
        #teamNotificationModal .tn-item-unread { border-color:#93c5fd; background:#eff6ff; box-shadow:inset 3px 0 0 #2563eb; }
        #teamNotificationModal .tn-item-top { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }
        #teamNotificationModal .tn-item-title { color:#0f172a; font-size:13.5px; font-weight:700; line-height:1.3; }
        #teamNotificationModal .tn-item-time { color:#64748b; font-size:11px; font-weight:500; white-space:nowrap; }
        #teamNotificationModal .tn-item-message { margin-top:6px; color:#334155; font-size:13px; line-height:1.48; white-space:pre-wrap; overflow-wrap:anywhere; }
        #teamNotificationModal .tn-item-sender { display:inline-flex; align-items:center; margin-top:8px; padding:2px 9px; border-radius:999px; background:#eff6ff; border:1px solid #dbeafe; color:#2563eb; font-size:11px; font-weight:700; }
        .tn-toast { position:fixed; right:18px; top:18px; z-index:2600; width:min(350px,calc(100vw - 36px)); padding:15px 17px; border:1px solid rgba(147,197,253,.55); border-radius:13px; color:#fff; background:linear-gradient(135deg,#1d4ed8,#2563eb); box-shadow:0 16px 38px rgba(15,23,42,.28); font-size:13px; }
        .tn-toast-title { margin-bottom:5px; font-size:14px; font-weight:800; }
        .tn-toast-message { line-height:1.45; white-space:pre-wrap; }
        .tn-toast-sender { margin-top:8px; color:#dbeafe; font-size:11px; }
        [data-theme="dark"] #teamNotificationModal .tn-card { background:#111827; border-color:#1f2937; }
        [data-theme="dark"] #teamNotificationModal .tn-header { background:#111827; border-bottom-color:#1f2937; color:#f8fafc; }
        [data-theme="dark"] #teamNotificationModal .tn-title { color:#f8fafc; }
        [data-theme="dark"] #teamNotificationModal .tn-subtitle { color:#94a3b8; }
        [data-theme="dark"] #teamNotificationModal .tn-heading-icon { background:rgba(37,99,235,.18); border-color:rgba(59,130,246,.35); color:#60a5fa; }
        [data-theme="dark"] #teamNotificationModal .tn-close { background:#1f2937; border-color:#374151; color:#94a3b8; }
        [data-theme="dark"] #teamNotificationModal .tn-close:hover { background:#374151; color:#f8fafc; }
        [data-theme="dark"] #teamNotificationModal .tn-compose { background:#0f172a; border-bottom-color:#1f2937; }
        [data-theme="dark"] #teamNotificationModal .tn-compose-label { color:#e2e8f0; }
        [data-theme="dark"] #teamNotificationModal .tn-input { background:#1e293b; border-color:#334155; color:#f8fafc; }
        [data-theme="dark"] #teamNotificationModal .tn-file-wrap { background:#1e293b; border-color:#334155; }
        [data-theme="dark"] #teamNotificationModal .tn-file-btn { background:rgba(37,99,235,.2); border-color:rgba(59,130,246,.35); color:#60a5fa; }
        [data-theme="dark"] #teamNotificationModal .tn-file-name { color:#94a3b8; }
        [data-theme="dark"] #teamNotificationModal .tn-list { background:#111827; }
        [data-theme="dark"] #teamNotificationModal .tn-item { background:#1e293b; border-color:#334155; }
        [data-theme="dark"] #teamNotificationModal .tn-item-unread { background:rgba(37,99,235,.14); border-color:#3b82f6; }
        [data-theme="dark"] #teamNotificationModal .tn-item-title { color:#f8fafc; }
        [data-theme="dark"] #teamNotificationModal .tn-item-message { color:#cbd5e1; }
        [data-theme="dark"] #teamNotificationModal .tn-item-sender { background:rgba(37,99,235,.2); border-color:rgba(59,130,246,.35); color:#60a5fa; }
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
          <div class="tn-heading">
            <span class="tn-heading-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
            </span>
            <div class="tn-heading-text">
              <span class="tn-title">Team Notifications</span>
              <span class="tn-subtitle">${canSend ? 'Broadcast updates &amp; announcements' : 'Updates from your team'}</span>
            </div>
          </div>
          <button type="button" id="closeTeamNotificationBtn" class="tn-close" aria-label="Close">&times;</button>
        </div>
        ${canSend ? `<div class="tn-compose"><div class="tn-compose-label">Share an update with the whole team</div><form id="teamNotificationForm" class="tn-form">
          <input id="teamNotificationTitle" class="tn-input" maxlength="80" placeholder="Notification title" required />
          <textarea id="teamNotificationMessage" class="tn-input" maxlength="400" placeholder="Write your message..." required></textarea>
          <div class="tn-file-wrap">
            <input id="teamNotificationFile" class="tn-file-input" type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip" />
            <label for="teamNotificationFile" class="tn-file-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
              Attach File
            </label>
            <span id="teamNotificationFileName" class="tn-file-name">No file chosen</span>
            <button type="button" id="teamNotificationFileClear" class="tn-file-clear" aria-label="Clear file" hidden>&times;</button>
          </div>
          <div class="tn-form-footer"><span class="tn-hint">Images and documents supported</span><button type="submit" class="tn-send">Send to Everyone</button></div>
        </form></div>` : '<div class="tn-receive-note">Notifications from the team will appear here.</div>'}
        <div id="teamNotificationList" class="tn-list"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#closeTeamNotificationBtn').addEventListener('click', closeModal);
    modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
    if (canSend) {
      const fileInput = modal.querySelector('#teamNotificationFile');
      const fileNameEl = modal.querySelector('#teamNotificationFileName');
      const fileClearBtn = modal.querySelector('#teamNotificationFileClear');
      const syncFileLabel = () => {
        const chosen = fileInput.files && fileInput.files[0];
        fileNameEl.textContent = chosen ? chosen.name : 'No file chosen';
        fileClearBtn.hidden = !chosen;
      };
      fileInput.addEventListener('change', syncFileLabel);
      fileClearBtn.addEventListener('click', () => {
        fileInput.value = '';
        syncFileLabel();
      });
      modal.querySelector('#teamNotificationForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const title = modal.querySelector('#teamNotificationTitle').value.trim();
        const message = modal.querySelector('#teamNotificationMessage').value.trim();
        if (!title || !message || !socket?.connected) return;
        const sendBtn = modal.querySelector('#teamNotificationForm button[type="submit"]');
        const file = fileInput.files[0];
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
          fileInput.value = '';
          syncFileLabel();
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
