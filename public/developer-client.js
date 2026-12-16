(() => {
  const DEV_TOKEN_KEY = 'wa_support_dev_token';

  const devLoginView = document.getElementById('devLoginView');
  const devApp = document.getElementById('devApp');
  const devLoginForm = document.getElementById('devLoginForm');
  const devEmail = document.getElementById('devEmail');
  const devPassword = document.getElementById('devPassword');
  const devLoginAlert = document.getElementById('devLoginAlert');
  const devLogoutBtn = document.getElementById('devLogoutBtn');
  const devSearchInput = document.getElementById('devSearchInput');
  const devConvList = document.getElementById('devConvList');
  const devEmptyState = document.getElementById('devEmptyState');
  const devActiveChat = document.getElementById('devActiveChat');
  const devMobileBackBtn = document.getElementById('devMobileBackBtn');
  const devActiveName = document.getElementById('devActiveName');
  const devActiveSub = document.getElementById('devActiveSub');
  const devEscalationBanner = document.getElementById('devEscalationBanner');
  const devMessagesList = document.getElementById('devMessagesList');
  const devComposerForm = document.getElementById('devComposerForm');
  const devMessageInput = document.getElementById('devMessageInput');
  const devFileInput = document.getElementById('devFileInput');
  const devAttachBtn = document.getElementById('devAttachBtn');
  const devMarkFixedBtn = document.getElementById('devMarkFixedBtn');
  const devResolveModal = document.getElementById('devResolveModal');
  const devResolveForm = document.getElementById('devResolveForm');
  const devResolveNoteInput = document.getElementById('devResolveNoteInput');
  const closeDevResolveBtn = document.getElementById('closeDevResolveBtn');
  const cancelDevResolveBtn = document.getElementById('cancelDevResolveBtn');

  let token = null;
  let socket = null;
  let conversations = [];
  let activeUserId = null;
  let renderedIds = new Set();

  function formatTime(isoOrSqlite) {
    if (window.formatWaTime) return window.formatWaTime(isoOrSqlite);
    if (!isoOrSqlite) return '';
    const normalized = isoOrSqlite.includes('T') ? isoOrSqlite : isoOrSqlite.replace(' ', 'T') + 'Z';
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function renderConversations() {
    const q = (devSearchInput?.value || '').trim().toLowerCase();
    const list = conversations.filter((c) => {
      if (!q) return true;
      return (
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.shop_name || '').toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.escalation_note || '').toLowerCase().includes(q)
      );
    });

    devConvList.innerHTML = '';
    if (list.length === 0) {
      devConvList.innerHTML = '<div style="padding:24px;text-align:center;color:var(--wa-muted);font-size:13px;">No escalated chats right now.</div>';
      return;
    }

    list.forEach((c) => {
      const item = document.createElement('div');
      item.className = `wa-conv-item ${c.user_id === activeUserId ? 'active' : ''}`;
      item.style.cssText = 'padding:10px 12px;border-radius:10px;cursor:pointer;margin-bottom:4px;border:1px solid transparent;';
      if (c.user_id === activeUserId) {
        item.style.background = '#f5f3ff';
        item.style.borderColor = '#ddd6fe';
      }
      item.addEventListener('click', () => openConversation(c.user_id));

      const top = document.createElement('div');
      top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;';
      const nameEl = document.createElement('strong');
      nameEl.style.fontSize = '14px';
      nameEl.textContent = c.name;
      const statusEl = document.createElement('span');
      statusEl.style.cssText = `font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;background:${c.online ? '#dcfce7' : '#f1f5f9'};color:${c.online ? '#166534' : '#64748b'};`;
      statusEl.textContent = c.online ? 'Online' : 'Offline';
      top.append(nameEl, statusEl);

      const sub = document.createElement('div');
      sub.style.cssText = 'font-size:12px;color:var(--wa-muted);margin-top:2px;';
      sub.textContent = [c.shop_name, c.phone].filter(Boolean).join(' • ') || c.email;

      const note = document.createElement('div');
      note.style.cssText = 'font-size:12px;color:#5b21b6;margin-top:4px;font-weight:500;';
      note.textContent = c.escalation_note ? `Issue: ${c.escalation_note}` : 'Escalated by Support Team';

      item.append(top, sub, note);
      devConvList.appendChild(item);
    });
  }

  function appendMessage(msg) {
    if (renderedIds.has(msg.id)) return;
    renderedIds.add(msg.id);
    window.ChatMedia.maybeAppendDateDivider(devMessagesList, msg.created_at);

    const row = document.createElement('div');
    const isOut = msg.sender_role === 'admin' || msg.sender_role === 'bot';
    row.className = `wa-msg-row ${isOut ? 'out' : 'in'} ${msg.sender_role === 'bot' ? 'bot' : ''}`;
    row.dataset.msgId = msg.id;

    const bubble = document.createElement('div');
    bubble.className = 'wa-bubble';

    if (msg.sender_role === 'admin' && !msg.deleted_for_everyone) {
      const tag = document.createElement('div');
      tag.className = 'wa-sender-tag';
      tag.textContent = msg.sender_name || 'Support Team';
      if (tag.textContent === 'Developer') tag.style.color = '#5b21b6';
      bubble.appendChild(tag);
    }

    window.ChatMedia.renderMessageContent(bubble, msg);

    const meta = document.createElement('span');
    meta.className = 'wa-msg-meta';
    meta.innerHTML = `<span data-raw-time="${msg.created_at || ''}">${formatTime(msg.created_at)}</span>`;
    bubble.appendChild(meta);

    row.appendChild(bubble);
    devMessagesList.appendChild(row);
    devMessagesList.scrollTop = devMessagesList.scrollHeight;
  }

  async function openConversation(userId) {
    activeUserId = userId;
    devApp.classList.add('chat-open');
    devEmptyState.classList.add('wa-hidden');
    devActiveChat.classList.remove('wa-hidden');

    const conv = conversations.find((c) => c.user_id === userId);
    if (conv) {
      devActiveName.textContent = conv.name;
      devActiveSub.textContent = [conv.shop_name, conv.phone, conv.email].filter(Boolean).join(' • ');
      devEscalationBanner.textContent = conv.escalation_note
        ? `Escalated Issue: ${conv.escalation_note}`
        : 'Escalated by Support Team';
    }
    renderConversations();

    const data = await api(`/api/developer/conversations/${userId}/messages`);
    devMessagesList.innerHTML = '';
    delete devMessagesList.dataset.lastDateLabel;
    renderedIds = new Set();
    data.messages.forEach(appendMessage);
  }

  async function loadConversations() {
    const data = await api('/api/developer/conversations');
    conversations = data.conversations || [];
    renderConversations();
  }

  function connectSocket() {
    if (socket) socket.disconnect();
    socket = io({ auth: { token } });

    socket.on('dev:chat_escalated', async ({ conversation }) => {
      await loadConversations();
      if (conversation) {
        window.ChatMedia.notifyIncoming(`Escalated: ${conversation.name}`, conversation.escalation_note || 'Needs Developer help');
      }
    });

    socket.on('dev:chat_removed', ({ userId }) => {
      conversations = conversations.filter((c) => c.user_id !== userId);
      if (activeUserId === userId) {
        activeUserId = null;
        devApp.classList.remove('chat-open');
        devActiveChat.classList.add('wa-hidden');
        devEmptyState.classList.remove('wa-hidden');
      }
      renderConversations();
    });

    socket.on('dev:new_user_message', ({ userId, message }) => {
      if (activeUserId === userId) appendMessage(message);
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        window.ChatMedia.notifyIncoming(conv.name, message.body || 'New message');
      }
    });

    socket.on('dev:message_sent', ({ userId, message }) => {
      if (activeUserId === userId) appendMessage(message);
    });

    socket.on('user:presence', ({ userId, online }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.online = online;
        renderConversations();
      }
    });
  }

  async function enterDashboard(devToken) {
    token = devToken;
    devLoginView.classList.add('wa-hidden');
    devApp.classList.remove('wa-hidden');
    await loadConversations();
    connectSocket();
  }

  devLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    devLoginAlert.classList.add('wa-hidden');
    try {
      const res = await fetch('/api/auth/developer-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: devEmail.value.trim(),
          password: devPassword.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        devLoginAlert.textContent = data.error || 'Login failed';
        devLoginAlert.classList.remove('wa-hidden');
        return;
      }
      localStorage.setItem(DEV_TOKEN_KEY, data.token);
      await enterDashboard(data.token);
    } catch {
      devLoginAlert.textContent = 'Network error. Please try again.';
      devLoginAlert.classList.remove('wa-hidden');
    }
  });

  devLogoutBtn.addEventListener('click', () => {
    localStorage.removeItem(DEV_TOKEN_KEY);
    if (socket) socket.disconnect();
    token = null;
    activeUserId = null;
    devApp.classList.add('wa-hidden');
    devLoginView.classList.remove('wa-hidden');
  });

  devMobileBackBtn.addEventListener('click', () => {
    devApp.classList.remove('chat-open');
    activeUserId = null;
  });

  devSearchInput.addEventListener('input', renderConversations);

  devComposerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = devMessageInput.value.trim();
    if (!text || !activeUserId || !socket) return;
    devMessageInput.value = '';
    socket.emit('dev:send_message', { userId: activeUserId, body: text }, (ack) => {
      if (ack?.ok && ack.message) appendMessage(ack.message);
    });
  });

  devAttachBtn.addEventListener('click', () => devFileInput.click());
  devFileInput.addEventListener('change', async () => {
    const file = devFileInput.files?.[0];
    devFileInput.value = '';
    if (!file || !activeUserId || !socket) return;
    try {
      const uploaded = await window.ChatMedia.uploadChatFile(file, token);
      socket.emit('dev:send_message', {
        userId: activeUserId,
        body: '',
        msg_type: uploaded.msg_type,
        file_url: uploaded.file_url,
        file_name: uploaded.file_name,
        file_mime: uploaded.file_mime,
      }, (ack) => {
        if (ack?.ok && ack.message) appendMessage(ack.message);
      });
    } catch (err) {
      alert(err.message || 'Upload failed');
    }
  });

  devMarkFixedBtn.addEventListener('click', () => {
    if (!activeUserId) return;
    devResolveNoteInput.value = '';
    devResolveModal.classList.remove('wa-hidden');
    devResolveNoteInput.focus();
  });
  closeDevResolveBtn.addEventListener('click', () => devResolveModal.classList.add('wa-hidden'));
  cancelDevResolveBtn.addEventListener('click', () => devResolveModal.classList.add('wa-hidden'));

  devResolveForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeUserId) return;
    const note = devResolveNoteInput.value.trim();
    if (!note) return;
    await api(`/api/developer/conversations/${activeUserId}/resolve`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
    devResolveModal.classList.add('wa-hidden');
    conversations = conversations.filter((c) => c.user_id !== activeUserId);
    activeUserId = null;
    devApp.classList.remove('chat-open');
    devActiveChat.classList.add('wa-hidden');
    devEmptyState.classList.remove('wa-hidden');
    renderConversations();
  });

  const saved = localStorage.getItem(DEV_TOKEN_KEY);
  if (saved) {
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${saved}` } })
      .then(async (r) => {
        if (r.status === 401 || r.status === 403) {
          localStorage.removeItem(DEV_TOKEN_KEY);
          return;
        }
        if (r.ok) {
          const me = await r.json();
          if (me?.role === 'developer') enterDashboard(saved);
        }
      })
      .catch(() => {});
  }
})();
