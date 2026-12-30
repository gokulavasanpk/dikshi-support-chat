(() => {
  const TOKEN_KEY = 'wa_support_user_token';
  window.__IS_CUSTOMER_CHAT__ = true;
  window.__GET_USER_TOKEN__ = () => localStorage.getItem(TOKEN_KEY);
  window.__SEND_USER_LOCATION__ = (label, mapUrl) => {
    if (!socket) return;
    if (!socket.connected) socket.connect();
    socket.emit(
      'user:send_message',
      {
        body: label || 'Shared Location',
        msg_type: 'location',
        file_url: mapUrl || '',
        file_name: 'Google Maps Location',
      },
      (ack) => {
        if (ack?.ok && ack.message) appendMessage(ack.message);
      }
    );
  };
  const USER_CACHE_KEY = 'wa_support_user_cache';
  const LAST_USER_KEY = 'wa_support_last_user';
  const params = new URLSearchParams(window.location.search);
  const isEmbedded = params.get('embed') === '1';

  if (isEmbedded) {
    document.body.classList.add('embedded');
  }

  const loginView = document.getElementById('loginView');
  const chatView = document.getElementById('chatView');
  const returningUserCard = document.getElementById('returningUserCard');
  const returningAvatarBox = document.getElementById('returningAvatarBox');
  const returningNameText = document.getElementById('returningNameText');
  const returningEmailText = document.getElementById('returningEmailText');
  const returningContinueBtn = document.getElementById('returningContinueBtn');
  const useDifferentAccountBtn = document.getElementById('useDifferentAccountBtn');
  const emailStepForm = document.getElementById('emailStepForm');
  const userNameInput = document.getElementById('userName');
  const userPhoneInput = document.getElementById('userPhone');

  function normalizeCompanyImageUrl(rawUrl) {
    const val = String(rawUrl || '').trim();
    if (!val) return '';
    if (/^https:\/\/app\.dikshitech\.com\/uploads\//i.test(val)) {
      return val.replace(/^https:\/\/app\.dikshitech\.com\/uploads\//i, 'https://app.dikshitech.com/reacttest/uploads/');
    }
    if (/^\/uploads\//i.test(val)) {
      return `https://app.dikshitech.com/reacttest${val}`;
    }
    if (/^uploads\//i.test(val)) {
      return `https://app.dikshitech.com/reacttest/${val}`;
    }
    return val;
  }

  const urlParams = new URLSearchParams(window.location.search);
  const autoCompany = {
    shopName: (urlParams.get('shopName') || urlParams.get('fCompName') || '').trim(),
    compCode: (urlParams.get('compCode') || urlParams.get('fCompCode') || '').trim(),
    location: (urlParams.get('location') || urlParams.get('fullAddress') || '').trim(),
    avatarUrl: normalizeCompanyImageUrl(urlParams.get('images') || urlParams.get('avatarUrl') || ''),
  };

  let companyFetchPromise = null;
  function loadCompanyUserInfo() {
    if (companyFetchPromise) return companyFetchPromise;
    const uname = (urlParams.get('username') || urlParams.get('userName') || '').trim();
    const pwd = (urlParams.get('password') || '').trim();
    if (!uname || !pwd) {
      companyFetchPromise = Promise.resolve(autoCompany);
      return companyFetchPromise;
    }
    const endpoint = `https://app.dikshitech.com/reacttest/api/Login/GetCompanyUserInfo?username=${encodeURIComponent(uname)}&password=${encodeURIComponent(pwd)}`;
    companyFetchPromise = fetch(endpoint)
      .then((r) => (r.ok ? r.json() : null))
      .then((payload) => {
        const info = payload?.result || payload;
        if (info && typeof info === 'object') {
          const compName = (info.fCompName || '').trim();
          const compCode = (info.fCompCode || '').trim();
          if (compName) {
            autoCompany.shopName = compName;
          }
          if (compCode) {
            autoCompany.compCode = compCode;
          }
          const fullAddr = (info.companyAddress?.fullAddress || '').trim();
          if (fullAddr) autoCompany.location = fullAddr;
          const img = normalizeCompanyImageUrl(info.images || '');
          if (img) autoCompany.avatarUrl = img;
        }
        return autoCompany;
      })
      .catch(() => autoCompany);
    return companyFetchPromise;
  }
  loadCompanyUserInfo();
  const loginAlert = document.getElementById('loginAlert');
  const startChatBtn = document.getElementById('startChatBtn');
  const editProfileBtn = document.getElementById('editProfileBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const userRailProfileBtn = document.getElementById('userRailProfileBtn');
  const userRailAvatarBox = document.getElementById('userRailAvatarBox');
  const userRailLogoutBtn = document.getElementById('userRailLogoutBtn');
  const closeWidgetBtn = document.getElementById('closeWidgetBtn');
  const userChatSearchBtn = document.getElementById('userChatSearchBtn');
  const userChatSearchBar = document.getElementById('userChatSearchBar');
  const userChatSearchInput = document.getElementById('userChatSearchInput');
  const userChatSearchCount = document.getElementById('userChatSearchCount');
  const userChatSearchClose = document.getElementById('userChatSearchClose');
  const userChatMenuBtn = document.getElementById('userChatMenuBtn');
  const userChatDropdown = document.getElementById('userChatDropdown');
  const menuUserSearchBtn = document.getElementById('menuUserSearchBtn');
  const menuExportUserChatBtn = document.getElementById('menuExportUserChatBtn');
  const userProfileModal = document.getElementById('userProfileModal');
  const userProfileForm = document.getElementById('userProfileForm');
  const userProfileAlert = document.getElementById('userProfileAlert');
  const editUserName = document.getElementById('editUserName');
  const editUserShop = document.getElementById('editUserShop');
  const editUserPhone = document.getElementById('editUserPhone');
  const editUserLocation = document.getElementById('editUserLocation');
  const editUserAvatarPreviewBox = document.getElementById('editUserAvatarPreviewBox');
  const editUserAvatarFile = document.getElementById('editUserAvatarFile');
  const chooseUserAvatarBtn = document.getElementById('chooseUserAvatarBtn');
  const removeUserAvatarBtn = document.getElementById('removeUserAvatarBtn');
  const closeUserProfileBtn = document.getElementById('closeUserProfileBtn');
  const cancelUserProfileBtn = document.getElementById('cancelUserProfileBtn');
  const saveUserProfileBtn = document.getElementById('saveUserProfileBtn');

  const messagesList = document.getElementById('messagesList');
  const customerInfoBar = document.getElementById('customerInfoBar');
  const composerForm = document.getElementById('composerForm');
  const messageInput = document.getElementById('messageInput');
  const userFileInput = document.getElementById('userFileInput');
  const userAttachBtn = document.getElementById('userAttachBtn');
  const userCameraBtn = document.getElementById('userCameraBtn');
  const userRecordBtn = document.getElementById('userRecordBtn');
  const userRecordingBar = document.getElementById('userRecordingBar');
  const userRecTimer = document.getElementById('userRecTimer');
  const userRecCancel = document.getElementById('userRecCancel');
  const userRecSend = document.getElementById('userRecSend');
  const typingBar = document.getElementById('typingBar');
  const adminStatusDot = document.getElementById('adminStatusDot');
  const adminStatusText = document.getElementById('adminStatusText');
  const reqCallBtn = document.getElementById('reqCallBtn');
  const reqDemoBtn = document.getElementById('reqDemoBtn');
  const reqUltraBtn = document.getElementById('reqUltraBtn');
  const quickRequestModal = document.getElementById('quickRequestModal');
  const quickReqTitle = document.getElementById('quickReqTitle');
  const quickReqForm = document.getElementById('quickReqForm');
  const uvFields = document.getElementById('uvFields');
  const uvIdInput = document.getElementById('uvIdInput');
  const uvPassInput = document.getElementById('uvPassInput');
  const quickReqNote = document.getElementById('quickReqNote');
  const closeQuickReqBtn = document.getElementById('closeQuickReqBtn');
  const cancelQuickReqBtn = document.getElementById('cancelQuickReqBtn');

  if (isEmbedded) {
    closeWidgetBtn.classList.remove('wa-hidden');
    closeWidgetBtn.addEventListener('click', () => {
      window.parent.postMessage({ type: 'wa-widget:close' }, '*');
    });
  }

  let socket = null;
  let currentUser = null;
  let typingTimer = null;
  let renderedIds = new Set();

  function showError(msg) {
    loginAlert.textContent = msg;
    loginAlert.classList.remove('wa-hidden');
  }

  function clearAlerts() {
    loginAlert.classList.add('wa-hidden');
  }

  function validatePhoneNumber(rawPhone) {
    const cleaned = String(rawPhone || '').trim();
    if (!/^[0-9+\-\s()]+$/.test(cleaned)) return '';
    const digits = cleaned.replace(/\D/g, '');
    let local10 = '';
    if (digits.length === 10) {
      local10 = digits;
    } else if (digits.length === 11 && digits.startsWith('0')) {
      local10 = digits.slice(1);
    } else if (digits.length === 12 && digits.startsWith('91')) {
      local10 = digits.slice(2);
    } else {
      return '';
    }
    if (!/^[6-9]\d{9}$/.test(local10)) return '';
    if (/^(\d)\1+$/.test(local10) || /^(\d{2})\1{4}$/.test(local10)) return '';
    if ('01234567890123456789'.includes(local10) || '98765432109876543210'.includes(local10)) return '';
    return local10;
  }

  [userPhoneInput, editUserPhone].forEach((input) => {
    if (!input) return;
    input.addEventListener('input', () => {
      const sanitized = input.value.replace(/[^0-9+\-\s()]/g, '');
      if (sanitized !== input.value) input.value = sanitized;
      input.setCustomValidity('');
    });
  });

  function formatTime(isoOrSqlite) {
    if (window.formatWaTime) return window.formatWaTime(isoOrSqlite);
    if (!isoOrSqlite) return '';
    const normalized = isoOrSqlite.includes('T') ? isoOrSqlite : isoOrSqlite.replace(' ', 'T') + 'Z';
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function updateAdminPresence(isOnline) {
    if (isOnline) {
      adminStatusDot.classList.add('online');
      adminStatusText.textContent = 'Online • 1-on-1 support';
    } else {
      adminStatusDot.classList.remove('online');
      adminStatusText.textContent = '1-on-1 private chat';
    }
  }

  function renderTicks(status) {
    if (window.renderWaTicks) return window.renderWaTicks(status);
    if (status === 'read') return '<span class="wa-ticks read">✓✓</span>';
    if (status === 'delivered') return '<span class="wa-ticks">✓✓</span>';
    return '<span class="wa-ticks">✓</span>';
  }

  function renderMessageBubble(row, msg) {
    const isOut = msg.sender_role === 'user';
    row.className = `wa-msg-row ${isOut ? 'out' : 'in'} ${msg.sender_role === 'bot' ? 'bot' : ''}`;
    row.innerHTML = '';

    const bubble = document.createElement('div');
    bubble.className = 'wa-bubble';

    let extLabel = null;
    if (msg.sender_role === 'bot') {
      extLabel = 'Auto Greeting';
      bubble.appendChild(window.ChatMedia.createSenderTag(extLabel));
    } else if (msg.sender_role === 'admin' && !msg.deleted_for_everyone) {
      extLabel = msg.sender_name || 'Support Team';
      bubble.appendChild(window.ChatMedia.createSenderTag(extLabel));
    }

    window.ChatMedia.renderMessageContent(bubble, msg);

    const meta = document.createElement('span');
    meta.className = 'wa-msg-meta';
    meta.innerHTML = `<span data-raw-time="${msg.created_at || ''}">${formatTime(msg.created_at)}</span>${isOut && !msg.deleted_for_everyone ? renderTicks(msg.status) : ''}`;

    bubble.appendChild(meta);

    if (!msg.deleted_for_everyone) {
      window.ChatMedia.attachBubbleMenu(bubble, {
        message: msg,
        onDeleteEveryone: isOut ? () => {
        if (!socket || !confirm('Delete this message for everyone?')) return;
        socket.emit('message:delete_everyone', { messageId: msg.id }, (ack) => {
          if (ack && !ack.ok) alert(ack.reason || 'Could not delete message');
        });
        } : null,
      });
    }

    if (extLabel && !isOut) {
      row.classList.add('has-ext-avatar');
      row.appendChild(window.ChatMedia.createExternalAvatar(extLabel));
    }
    row.appendChild(bubble);
  }

  function appendMessage(msg) {
    if (window.ChatMedia?.isMessageHiddenForMe?.(msg)) return;
    if (renderedIds.has(msg.id)) return;
    renderedIds.add(msg.id);

    window.ChatMedia.maybeAppendDateDivider(messagesList, msg.created_at);
    const row = document.createElement('div');
    row.dataset.msgId = msg.id;
    renderMessageBubble(row, msg);
    messagesList.appendChild(row);
    messagesList.scrollTop = messagesList.scrollHeight;
  }

  function updateDeletedMessage(msg) {
    const row = messagesList.querySelector(`[data-msg-id="${msg.id}"]`);
    if (row) renderMessageBubble(row, msg);
  }

  function markAllOutgoingRead() {
    if (window.upgradeWaTicks) {
      window.upgradeWaTicks('.wa-msg-row.out .wa-ticks', 'read');
      return;
    }
    document.querySelectorAll('.wa-msg-row.out .wa-ticks').forEach((el) => {
      el.textContent = '✓✓';
      el.classList.add('read');
    });
  }

  function markAllOutgoingDelivered() {
    if (window.upgradeWaTicks) {
      window.upgradeWaTicks('.wa-msg-row.out .wa-ticks', 'delivered');
    }
  }

  function getInitials(name) {
    const parts = String(name || 'U').trim().split(/\s+/);
    return (parts[0]?.[0] || 'U').toUpperCase() + (parts[1]?.[0] || '').toUpperCase();
  }

  function renderAvatarBox(box, avatarUrl, name) {
    if (!box) return;
    const fallback = getInitials(name);
    const resolvedUrl = normalizeCompanyImageUrl(avatarUrl);
    if (resolvedUrl) {
      box.innerHTML = '';
      const img = document.createElement('img');
      img.src = resolvedUrl;
      img.alt = name || '';
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
      img.onerror = () => {
        box.textContent = fallback;
      };
      box.appendChild(img);
    } else {
      box.textContent = fallback;
    }
  }

  function renderCustomerInfoBar(user) {
    if (!user) return;
    currentUser = user;
    try {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
      localStorage.setItem(LAST_USER_KEY, JSON.stringify(user));
    } catch {}
    renderAvatarBox(userRailAvatarBox, user.avatar_url, user.name);
    if (customerInfoBar) {
      customerInfoBar.innerHTML = '';
      customerInfoBar.classList.add('wa-hidden');
    }
  }

  async function enterChat(token) {
    if (!currentUser) {
      try {
        const cached = JSON.parse(localStorage.getItem(USER_CACHE_KEY) || 'null');
        if (cached) renderCustomerInfoBar(cached);
      } catch {}
    }
    loginView.classList.add('wa-hidden');
    chatView.classList.remove('wa-hidden');
    userChatSearchBtn.classList.remove('wa-hidden');
    menuUserSearchBtn.classList.remove('wa-hidden');
    menuExportUserChatBtn.classList.remove('wa-hidden');
    editProfileBtn.classList.remove('wa-hidden');
    logoutBtn.classList.remove('wa-hidden');
    userRailProfileBtn?.classList.remove('wa-hidden');
    userRailLogoutBtn?.classList.remove('wa-hidden');

    let res;
    try {
      res = await fetch('/api/messages', {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Server might be waking up; keep token and retry once
      setTimeout(() => {
        if (localStorage.getItem(TOKEN_KEY) === token) enterChat(token);
      }, 2500);
      return;
    }

    if (!res.ok) {
      if (res.status === 401 || res.status === 403 || res.status === 404) {
        localStorage.removeItem(TOKEN_KEY);
        showLogin();
      } else {
        setTimeout(() => {
          if (localStorage.getItem(TOKEN_KEY) === token) enterChat(token);
        }, 2500);
      }
      return;
    }

    const data = await res.json();
    renderCustomerInfoBar(data.user);

    messagesList.innerHTML = '';
    delete messagesList.dataset.lastDateLabel;
    renderedIds = new Set();
    data.messages.forEach(appendMessage);
    updateAdminPresence(data.adminOnline);

    connectSocket(token);
    window.subscribeToWebPush?.(token);
  }

  function renderReturningUserCard() {
    if (!returningUserCard) return;
    let lastUser = null;
    try {
      lastUser = JSON.parse(localStorage.getItem(LAST_USER_KEY) || 'null');
    } catch {}
    if (lastUser && (lastUser.phone || lastUser.email) && lastUser.name) {
      renderAvatarBox(returningAvatarBox, lastUser.avatar_url, lastUser.name);
      returningNameText.textContent = lastUser.name;
      returningEmailText.textContent = lastUser.phone || lastUser.email;
      returningContinueBtn.textContent = `Continue as ${lastUser.name}`;
      returningUserCard.classList.remove('wa-hidden');
      emailStepForm.classList.add('wa-hidden');
    } else {
      returningUserCard.classList.add('wa-hidden');
      emailStepForm.classList.remove('wa-hidden');
    }
  }

  function showLogin() {
    const activeWorkspaceModal = document.querySelector('.wa-workspace-page');
    if (activeWorkspaceModal) {
      window.closeWaWorkspacePage(activeWorkspaceModal);
    }
    if (socket) {
      socket.disconnect();
      socket = null;
    }
    currentUser = null;
    localStorage.removeItem(USER_CACHE_KEY);
    chatView.classList.add('wa-hidden');
    userChatSearchBtn.classList.add('wa-hidden');
    menuUserSearchBtn.classList.add('wa-hidden');
    menuExportUserChatBtn.classList.add('wa-hidden');
    editProfileBtn.classList.add('wa-hidden');
    logoutBtn.classList.add('wa-hidden');
    userRailProfileBtn?.classList.add('wa-hidden');
    userRailLogoutBtn?.classList.add('wa-hidden');
    renderReturningUserCard();
    loginView.classList.remove('wa-hidden');
  }

  function isCustomerActivelyViewingChat() {
    return !document.hidden &&
      !chatView.classList.contains('wa-hidden') &&
      !document.querySelector('.wa-workspace-page');
  }

  async function syncUserMessages() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || chatView.classList.contains('wa-hidden')) return;
    try {
      const url = isCustomerActivelyViewingChat() ? '/api/messages' : '/api/messages?peek=1';
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      updateAdminPresence(data.adminOnline);
      let addedNew = false;
      data.messages.forEach((msg) => {
        if (!renderedIds.has(msg.id)) {
          appendMessage(msg);
          if (msg.sender_role !== 'user') addedNew = true;
        } else if (msg.sender_role === 'user') {
          const row = messagesList.querySelector(`[data-msg-id="${msg.id}"]`);
          const tickEl = row?.querySelector('.wa-ticks');
          if (tickEl && tickEl.dataset.status !== msg.status && window.renderWaTicks) {
            tickEl.outerHTML = window.renderWaTicks(msg.status);
          }
        }
      });
      if (addedNew && isCustomerActivelyViewingChat() && socket?.connected) {
        socket.emit('user:mark_read');
      }
    } catch {}
  }

  let userSyncInFlight = false;
  async function reconcileUserChat() {
    if (userSyncInFlight || document.hidden) return;
    userSyncInFlight = true;
    try {
      await syncUserMessages();
    } finally {
      userSyncInFlight = false;
    }
  }

  // Keep the customer chat current even if a socket packet is delayed or lost.
  window.setInterval(reconcileUserChat, 5000);

  let hiddenUnreadCount = 0;

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      hiddenUnreadCount = 0;
      window.updateAppBadge?.(0);
      if (socket?.connected && !chatView.classList.contains('wa-hidden')) {
        socket.emit('user:mark_read');
      }
      syncUserMessages();
    }
  });

  function connectSocket(token) {
    if (socket) socket.disconnect();
    let hasConnectedOnce = false;
    socket = io({ auth: { token }, reconnection: true, reconnectionDelay: 1000 });

    socket.on('connect', () => {
      if (hasConnectedOnce) {
        syncUserMessages();
      }
      hasConnectedOnce = true;
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && token && !chatView.classList.contains('wa-hidden')) {
        syncUserMessages();
      }
    });

    document.addEventListener('wa:workspace-page-close', () => {
      if (isCustomerActivelyViewingChat() && socket?.connected) {
        socket.emit('user:mark_read');
      }
    });

    socket.on('chat:new_message', (msg) => {
      appendMessage(msg);
      if (msg.sender_role !== 'user') {
        if (isCustomerActivelyViewingChat()) {
          socket.emit('user:mark_read');
        } else {
          hiddenUnreadCount += 1;
          window.updateAppBadge?.(hiddenUnreadCount);
        }
        window.ChatMedia.notifyIncoming(
          'Dikshi Support Team',
          msg.body || msg.file_name || 'New reply'
        );
        if (isEmbedded) {
          window.parent.postMessage({ type: 'wa-widget:new_reply' }, '*');
        }
      }
    });

    socket.on('admin:presence', ({ online }) => {
      updateAdminPresence(online);
      if (online) markAllOutgoingDelivered();
    });

    socket.on('admin:typing', ({ isTyping }) => {
      typingBar.classList.toggle('wa-hidden', !isTyping);
      if (isTyping) {
        messagesList.scrollTop = messagesList.scrollHeight;
      }
    });

    socket.on('messages:read_ack', ({ by }) => {
      if (by === 'admin') {
        markAllOutgoingRead();
      }
    });

    socket.on('messages:delivered_ack', ({ by }) => {
      if (by === 'admin') {
        markAllOutgoingDelivered();
      }
    });

    socket.on('message:deleted', (msg) => {
      updateDeletedMessage(msg);
    });

    socket.on('user:conversation_deleted', () => {
      localStorage.removeItem(TOKEN_KEY);
      showLogin();
    });
  }

  emailStepForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlerts();

    const name = userNameInput.value.trim();
    const rawPhone = userPhoneInput.value.trim();
    const phone = validatePhoneNumber(rawPhone);
    if (!name) {
      showError('Please enter your name.');
      return;
    }
    if (!phone) {
      showError('Please enter a valid 10-digit mobile number.');
      userPhoneInput.focus();
      return;
    }

    startChatBtn.disabled = true;

    try {
      await loadCompanyUserInfo();
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          shopName: autoCompany.shopName || '',
          compCode: autoCompany.compCode || '',
          location: autoCompany.location || '',
          avatarUrl: autoCompany.avatarUrl || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showError(data.error || 'Could not sign in.');
        return;
      }

      if (data.token) {
        localStorage.setItem(TOKEN_KEY, data.token);
        await enterChat(data.token);
        return;
      }

      showError('Could not sign in. Please try again.');
    } catch {
      showError('Network error. Please try again.');
    } finally {
      startChatBtn.disabled = false;
    }
  });

  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem(TOKEN_KEY);
    emailStepForm.classList.remove('wa-hidden');
    clearAlerts();
    showLogin();
  });

  composerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const body = messageInput.value.trim();
    if (!body || !socket) return;
    const replyTo = window.ChatMedia.getReply(messageInput);

    messageInput.value = '';
    window.ChatMedia.clearReply(messageInput);
    socket.emit('user:typing', { isTyping: false });
    socket.emit('user:send_message', { body, reply_to: replyTo }, (ack) => {
      if (ack?.ok && ack.message) {
        appendMessage(ack.message);
      }
    });
  });

  messageInput.addEventListener('input', () => {
    if (!socket) return;
    socket.emit('user:typing', { isTyping: true });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      socket?.emit('user:typing', { isTyping: false });
    }, 1200);
  });

  async function uploadAndSendFile(file) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || !socket || !file) return;

    userAttachBtn.disabled = true;
    try {
      const uploaded = await window.ChatMedia.uploadChatFile(file, token);
      const caption = messageInput.value.trim();
      messageInput.value = '';
      socket.emit('user:send_message', { body: caption, ...uploaded }, (ack) => {
        if (ack?.ok && ack.message) {
          appendMessage(ack.message);
        }
      });
    } catch (err) {
      alert(err.message || 'Failed to upload file');
    } finally {
      userAttachBtn.disabled = false;
      userFileInput.value = '';
    }
  }

  userAttachBtn.addEventListener('click', () => userFileInput.click());
  userFileInput.addEventListener('change', () => {
    const file = userFileInput.files?.[0];
    if (file) uploadAndSendFile(file);
  });

  window.ChatMedia.setupVoiceRecorder({
    recordBtn: userRecordBtn,
    recordingBar: userRecordingBar,
    timerEl: userRecTimer,
    cancelBtn: userRecCancel,
    stopSendBtn: userRecSend,
    onRecorded: uploadAndSendFile,
  });

  window.ChatMedia.setupCameraCapture({
    cameraBtn: userCameraBtn,
    onCaptured: uploadAndSendFile,
  });

  let pendingUserAvatarUrl = '';

  async function openUserProfileModal() {
    if (!currentUser) {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) return;
      try {
        const r = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
        if (r.ok) {
          const me = await r.json();
          if (me?.user) renderCustomerInfoBar(me.user);
        }
      } catch {}
    }
    if (!currentUser) return;
    userProfileAlert.classList.add('wa-hidden');
    editUserName.value = currentUser.name || '';
    if (editUserShop) editUserShop.value = String(currentUser.shop_name || '').replace(/\s*\([^)]+\)\s*$/, '').trim();
    editUserPhone.value = currentUser.phone || '';
    if (editUserLocation) editUserLocation.value = currentUser.location || '';
    pendingUserAvatarUrl = currentUser.avatar_url || '';
    renderAvatarBox(editUserAvatarPreviewBox, pendingUserAvatarUrl, currentUser.name);
    window.openWaWorkspacePage(userProfileModal);
  }

  chooseUserAvatarBtn.addEventListener('click', () => editUserAvatarFile.click());
  removeUserAvatarBtn.addEventListener('click', () => {
    pendingUserAvatarUrl = '';
    renderAvatarBox(editUserAvatarPreviewBox, '', currentUser?.name);
    editUserAvatarFile.value = '';
  });

  editUserAvatarFile.addEventListener('change', async () => {
    const file = editUserAvatarFile.files?.[0];
    const token = localStorage.getItem(TOKEN_KEY);
    if (!file || !token) return;
    chooseUserAvatarBtn.disabled = true;
    try {
      const uploaded = await window.ChatMedia.uploadChatFile(file, token);
      pendingUserAvatarUrl = uploaded.file_url;
      renderAvatarBox(editUserAvatarPreviewBox, pendingUserAvatarUrl, currentUser?.name);
    } catch (err) {
      userProfileAlert.textContent = err.message || 'Failed to upload photo';
      userProfileAlert.classList.remove('wa-hidden');
    } finally {
      chooseUserAvatarBtn.disabled = false;
      editUserAvatarFile.value = '';
    }
  });

  function closeUserProfileModal() {
    window.closeWaWorkspacePage(userProfileModal);
  }

  editProfileBtn.addEventListener('click', openUserProfileModal);
  userRailProfileBtn?.addEventListener('click', openUserProfileModal);
  userRailLogoutBtn?.addEventListener('click', () => logoutBtn.click());
  closeUserProfileBtn.addEventListener('click', closeUserProfileModal);
  cancelUserProfileBtn.addEventListener('click', closeUserProfileModal);

  userProfileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    userProfileAlert.classList.add('wa-hidden');
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    const validEditPhone = validatePhoneNumber(editUserPhone.value);
    if (!validEditPhone) {
      userProfileAlert.textContent = 'Please enter a valid 10-digit mobile number.';
      userProfileAlert.classList.remove('wa-hidden');
      editUserPhone.focus();
      return;
    }
    saveUserProfileBtn.disabled = true;
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editUserName.value.trim(),
          shopName: editUserShop ? editUserShop.value.trim() : (currentUser?.shop_name || ''),
          phone: validEditPhone,
          location: editUserLocation ? editUserLocation.value.trim() : (currentUser?.location || ''),
          avatarUrl: pendingUserAvatarUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        userProfileAlert.textContent = data.error || 'Failed to update profile';
        userProfileAlert.classList.remove('wa-hidden');
        return;
      }

      if (data.token) {
        localStorage.setItem(TOKEN_KEY, data.token);
      }
      renderCustomerInfoBar(data.user);
      closeUserProfileModal();
    } catch {
      userProfileAlert.textContent = 'Network error. Please try again.';
      userProfileAlert.classList.remove('wa-hidden');
    } finally {
      saveUserProfileBtn.disabled = false;
    }
  });

  // Quick Request Modal (Call / Demo / UltraViewer)
  const quickReqChoices = document.getElementById('quickReqChoices');
  const hwExtraFields = document.getElementById('hwExtraFields');
  const quickReqQtyInput = document.getElementById('quickReqQtyInput');
  const quickReqAddressInput = document.getElementById('quickReqAddressInput');
  let activeQuickReqKind = 'call';
  let selectedQuickOptions = {};

  const QUICK_CHOICE_GROUPS = {
    call: [
      { label: 'Topic (Click one)', key: 'Topic', items: ['Billing Software', 'Printer / Hardware', 'Account / Renewal', 'Urgent Help'] },
    ],
    demo: [
      { label: 'Demo For (Click one)', key: 'Demo', items: ['Billing Software', 'Billing Machine', 'Printer + Software'] },
    ],
    printer: [
      { label: 'What do you need? (Click one)', key: 'Need', items: ['New Printer', 'Not Printing', 'Paper Jam', 'Driver / Setup'] },
      { label: 'Printer Type (Optional)', key: 'Type', items: ['2-inch Thermal', '3-inch Thermal', 'Bluetooth / USB'] },
    ],
    printer_roll: [
      { label: 'Roll Size (Click one)', key: 'Size', items: ['2-inch (58mm)', '3-inch (80mm)', 'Label / Barcode Roll'] },
      { label: 'Quantity (Click one or type below)', key: 'Qty', items: ['1 Roll', '2 Rolls', '5 Rolls', '10 Rolls', '20 Rolls', '50 Rolls', '100 Rolls'] },
    ],
    billing_machine: [
      { label: 'What do you need? (Click one)', key: 'Need', items: ['New Machine', 'Service / Repair', 'Battery / Charger', 'Setup / Training'] },
    ],
  };

  function renderQuickChoices(kind) {
    if (!quickReqChoices) return;
    selectedQuickOptions = {};
    quickReqChoices.innerHTML = '';
    const groups = QUICK_CHOICE_GROUPS[kind] || [];
    quickReqChoices.classList.toggle('wa-hidden', groups.length === 0);

    groups.forEach((group) => {
      const wrap = document.createElement('div');
      const lbl = document.createElement('div');
      lbl.style.cssText = 'font-size:12px;font-weight:600;color:#3b4a54;margin-bottom:6px;';
      lbl.textContent = group.label;
      wrap.appendChild(lbl);

      const row = document.createElement('div');
      row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';

      group.items.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = item;
        btn.style.cssText = 'border:1px solid #cbd5e1;background:#f8fafc;color:#1e293b;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.15s;';
        btn.addEventListener('click', () => {
          const already = selectedQuickOptions[group.key] === item;
          if (already) {
            delete selectedQuickOptions[group.key];
          } else {
            selectedQuickOptions[group.key] = item;
            if (group.key === 'Qty' && quickReqQtyInput) {
              quickReqQtyInput.value = '';
            }
          }
          Array.from(row.children).forEach((b) => {
            const active = selectedQuickOptions[group.key] === b.textContent;
            b.style.background = active ? '#1d6ce0' : '#f8fafc';
            b.style.color = active ? '#ffffff' : '#1e293b';
            b.style.borderColor = active ? '#1d6ce0' : '#cbd5e1';
          });
        });
        row.appendChild(btn);
      });

      wrap.appendChild(row);
      quickReqChoices.appendChild(wrap);
    });
  }

  function openQuickRequestModal(kind) {
    activeQuickReqKind = kind;
    const titles = {
      call: '📞 Request a Support Call',
      demo: '🖥️ Request a Product Demo',
      ultraviewer: '🔗 Request UltraViewer Connect',
      printer: '🖨️ Request Printer Support / Order',
      printer_roll: '🧾 Request Printer Rolls',
      billing_machine: '💳 Request Billing Machine',
    };
    const placeholders = {
      call: 'Any extra details (optional)',
      demo: 'Shop name / preferred time (optional)',
      ultraviewer: 'e.g. Need remote check on my PC',
      printer: 'Model or extra details (optional)',
      printer_roll: 'Any extra details (optional)',
      billing_machine: 'Model or extra details (optional)',
    };
    quickReqTitle.textContent = titles[kind] || 'Support Request';
    uvFields.classList.toggle('wa-hidden', kind !== 'ultraviewer');
    const isHardwareReq = kind === 'printer' || kind === 'printer_roll' || kind === 'billing_machine';
    if (hwExtraFields) hwExtraFields.classList.toggle('wa-hidden', !isHardwareReq);
    if (quickReqQtyInput) quickReqQtyInput.value = '';
    if (quickReqAddressInput) quickReqAddressInput.value = currentUser?.location || '';
    uvIdInput.required = kind === 'ultraviewer';
    uvIdInput.value = '';
    uvPassInput.value = '';
    quickReqNote.value = '';
    quickReqNote.placeholder = placeholders[kind] || 'Add a short note (optional)';
    renderQuickChoices(kind);
    quickRequestModal.classList.remove('wa-hidden');
    if (kind === 'ultraviewer') uvIdInput.focus();
  }

  function closeQuickRequestModal() {
    quickRequestModal.classList.add('wa-hidden');
  }

  if (quickReqQtyInput) {
    quickReqQtyInput.addEventListener('input', () => {
      if (quickReqQtyInput.value.trim()) {
        delete selectedQuickOptions.Qty;
        quickReqChoices?.querySelectorAll('button').forEach((b) => {
          if (/roll/i.test(b.textContent || '')) {
            b.style.background = '#f8fafc';
            b.style.color = '#1e293b';
            b.style.borderColor = '#cbd5e1';
          }
        });
      }
    });
  }

  reqCallBtn.addEventListener('click', () => openQuickRequestModal('call'));
  reqDemoBtn.addEventListener('click', () => openQuickRequestModal('demo'));
  reqUltraBtn.addEventListener('click', () => openQuickRequestModal('ultraviewer'));
  document.getElementById('reqPrinterBtn')?.addEventListener('click', () => openQuickRequestModal('printer'));
  document.getElementById('reqRollBtn')?.addEventListener('click', () => openQuickRequestModal('printer_roll'));
  document.getElementById('reqBillingBtn')?.addEventListener('click', () => openQuickRequestModal('billing_machine'));
  closeQuickReqBtn.addEventListener('click', closeQuickRequestModal);
  cancelQuickReqBtn.addEventListener('click', closeQuickRequestModal);

  quickReqForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!socket) return;

    const chosenSummary = Object.entries(selectedQuickOptions)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' • ');
    const customQty = quickReqQtyInput?.value?.trim() ? `Qty: ${quickReqQtyInput.value.trim()}` : '';
    const customAddr = quickReqAddressInput?.value?.trim() ? `Address: ${quickReqAddressInput.value.trim()}` : '';
    const typedNote = quickReqNote.value.trim();
    const combinedNote = [chosenSummary, customQty, customAddr, typedNote].filter(Boolean).join(' • ');

    const payloadObj = {
      kind: activeQuickReqKind,
      name: currentUser?.name || '',
      shop: currentUser?.shop_name || '',
      phone: currentUser?.phone || '',
      uvId: activeQuickReqKind === 'ultraviewer' ? uvIdInput.value.trim() : '',
      uvPass: activeQuickReqKind === 'ultraviewer' ? uvPassInput.value.trim() : '',
      note: combinedNote,
    };

    socket.emit(
      'user:send_message',
      {
        body: JSON.stringify(payloadObj),
        msg_type: 'request',
        file_name: activeQuickReqKind,
      },
      (ack) => {
        if (ack?.ok && ack.message) {
          appendMessage(ack.message);
          closeQuickRequestModal();
        }
      }
    );
  });

  // In-chat Search & 3-Dot Menu
  const userInChatSearch = window.ChatMedia.setupInChatSearch({
    searchBtn: userChatSearchBtn,
    searchBar: userChatSearchBar,
    searchInput: userChatSearchInput,
    countEl: userChatSearchCount,
    closeBtn: userChatSearchClose,
    messagesContainer: messagesList,
  });

  userChatMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    userChatDropdown.classList.toggle('wa-hidden');
  });

  document.addEventListener('click', () => {
    userChatDropdown.classList.add('wa-hidden');
  });

  menuUserSearchBtn.addEventListener('click', () => {
    userChatDropdown.classList.add('wa-hidden');
    userInChatSearch.openSearch();
  });

  menuExportUserChatBtn.addEventListener('click', () => {
    userChatDropdown.classList.add('wa-hidden');
    window.ChatMedia.exportChatTranscript(messagesList, 'dikshi-support-chat');
  });

  if (returningContinueBtn) {
    returningContinueBtn.addEventListener('click', async () => {
      clearAlerts();
      let lastUser = null;
      try {
        lastUser = JSON.parse(localStorage.getItem(LAST_USER_KEY) || 'null');
      } catch {}
      if (!lastUser || (!lastUser.phone && !lastUser.email)) {
        renderReturningUserCard();
        return;
      }
      returningContinueBtn.disabled = true;
      try {
        const quickRes = await fetch('/api/auth/quick-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: lastUser.phone || '',
            email: lastUser.email || '',
          }),
        });
        if (quickRes.ok) {
          const quickData = await quickRes.json();
          if (quickData.token) {
            localStorage.setItem(TOKEN_KEY, quickData.token);
            await enterChat(quickData.token);
            return;
          }
        }

        const res = await fetch('/api/auth/request-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: lastUser.name || '',
            shopName: lastUser.shop_name || '',
            compCode: lastUser.comp_code || autoCompany.compCode || '',
            phone: lastUser.phone || '',
            location: lastUser.location || '',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          showError(data.error || 'Could not sign in.');
          return;
        }
        if (data.token) {
          localStorage.setItem(TOKEN_KEY, data.token);
          await enterChat(data.token);
          return;
        }
        showError('Could not sign in. Please try again.');
      } catch {
        showError('Network error. Please try again.');
      } finally {
        returningContinueBtn.disabled = false;
      }
    });
  }

  if (useDifferentAccountBtn) {
    useDifferentAccountBtn.addEventListener('click', () => {
      clearAlerts();
      returningUserCard?.classList.add('wa-hidden');
      emailStepForm.classList.remove('wa-hidden');
      userNameInput.focus();
    });
  }

  // Auto-resume session if token exists
  const savedToken = localStorage.getItem(TOKEN_KEY);
  if (savedToken) {
    enterChat(savedToken).catch(() => {});
  } else {
    renderReturningUserCard();
  }
})();
