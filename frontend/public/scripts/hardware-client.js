(() => {
  const HW_TOKEN_KEY = 'wa_support_hw_token';

  const hwLoginView = document.getElementById('hwLoginView');
  const hwApp = document.getElementById('hwApp');
  const hwLoginForm = document.getElementById('hwLoginForm');
  const hwRegisterForm = document.getElementById('hwRegisterForm');
  const hwTabLoginBtn = document.getElementById('hwTabLoginBtn');
  const hwTabRegisterBtn = document.getElementById('hwTabRegisterBtn');
  const hwEmail = document.getElementById('hwEmail');
  const hwPassword = document.getElementById('hwPassword');
  const regHwName = document.getElementById('regHwName');
  const regHwEmail = document.getElementById('regHwEmail');
  const regHwPassword = document.getElementById('regHwPassword');
  const hwLoginAlert = document.getElementById('hwLoginAlert');
  const hwLogoutBtn = document.getElementById('hwLogoutBtn');
  const hwOpenRequestsBtn = document.getElementById('hwOpenRequestsBtn');
  const hwIdentityLabel = document.getElementById('hwIdentityLabel');
  const hwFilterBtn = document.getElementById('hwFilterBtn');
  const hwFilterPopover = document.getElementById('hwFilterPopover');
  const hwFilterPopoverList = document.getElementById('hwFilterPopoverList');
  const hwUnassignedChip = document.getElementById('hwUnassignedChip');
  const hwSearchInput = document.getElementById('hwSearchInput');
  const hwConvList = document.getElementById('hwConvList');
  const hwEmptyState = document.getElementById('hwEmptyState');
  const hwActiveChat = document.getElementById('hwActiveChat');
  const hwMobileBackBtn = document.getElementById('hwMobileBackBtn');
  const hwContactTrigger = document.getElementById('hwContactTrigger');
  const hwAvatarText = document.getElementById('hwAvatarText');
  const hwOnlineDot = document.getElementById('hwOnlineDot');
  const hwActiveName = document.getElementById('hwActiveName');
  const hwActiveSub = document.getElementById('hwActiveSub');
  const hwBanner = document.getElementById('hwBanner');
  const hwMessagesList = document.getElementById('hwMessagesList');
  const hwComposerForm = document.getElementById('hwComposerForm');
  const hwMessageInput = document.getElementById('hwMessageInput');
  const hwFileInput = document.getElementById('hwFileInput');
  const hwQuickRepliesBtn = document.getElementById('hwQuickRepliesBtn');
  const hwQuickRepliesMenu = document.getElementById('hwQuickRepliesMenu');
  const hwAttachBtn = document.getElementById('hwAttachBtn');
  const hwCameraBtn = document.getElementById('hwCameraBtn');
  const hwRecordBtn = document.getElementById('hwRecordBtn');
  const hwMarkFixedBtn = document.getElementById('hwMarkFixedBtn');
  const hwInfoBtn = document.getElementById('hwInfoBtn');
  const hwInfoModal = document.getElementById('hwInfoModal');
  const closeHwInfoBtn = document.getElementById('closeHwInfoBtn');
  const hwSelfAssignModal = document.getElementById('hwSelfAssignModal');
  const hwSelfAssignText = document.getElementById('hwSelfAssignText');
  const closeHwSelfAssignBtn = document.getElementById('closeHwSelfAssignBtn');
  const cancelHwSelfAssignBtn = document.getElementById('cancelHwSelfAssignBtn');
  const confirmHwSelfAssignBtn = document.getElementById('confirmHwSelfAssignBtn');
  const hwResolveModal = document.getElementById('hwResolveModal');
  const hwResolveForm = document.getElementById('hwResolveForm');
  const hwResolveNoteInput = document.getElementById('hwResolveNoteInput');
  const closeHwResolveBtn = document.getElementById('closeHwResolveBtn');
  const cancelHwResolveBtn = document.getElementById('cancelHwResolveBtn');

  const hwChatMenuBtn = document.getElementById('hwChatMenuBtn');
  const hwChatDropdown = document.getElementById('hwChatDropdown');
  if (hwChatMenuBtn && hwChatDropdown) {
    hwChatMenuBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      hwChatDropdown.classList.toggle('wa-hidden');
    });
    hwChatDropdown.addEventListener('click', (event) => {
      const item = event.target.closest('[data-hw-menu-target]');
      if (!item) return;
      document.getElementById(item.dataset.hwMenuTarget)?.click();
      hwChatDropdown.classList.add('wa-hidden');
    });
    document.addEventListener('click', () => hwChatDropdown.classList.add('wa-hidden'));
  }

  const hwOutsideMenuBtn = document.getElementById('hwOutsideMenuBtn');
  const hwOutsideDropdown = document.getElementById('hwOutsideDropdown');
  if (hwOutsideMenuBtn && hwOutsideDropdown) {
    hwOutsideMenuBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      hwOutsideDropdown.classList.toggle('wa-hidden');
    });
    hwOutsideDropdown.addEventListener('click', (event) => {
      const item = event.target.closest('[data-rail-target]');
      if (!item) return;
      document.getElementById(item.dataset.railTarget)?.click();
      hwOutsideDropdown.classList.add('wa-hidden');
    });
    document.addEventListener('click', () => hwOutsideDropdown.classList.add('wa-hidden'));
  }

  let token = null;
  let currentTech = null;
  let socket = null;
  let conversations = [];
  let selectedFilter = 'all';
  let quickFilter = 'all';
  let activeUserId = null;
  let pendingSelfAssignUserId = null;
  let renderedIds = new Set();
  let hardwareActivityLogs = [];

  function updateHardwareWelcomeStats(logs = hardwareActivityLogs) {
    const today = new Date();
    const resolvedToday = logs.filter((log) => log.event_type === 'hardware'
      && String(log.details || '').startsWith('Field Service completed'))
      .filter((log) => {
        const rawDate = String(log.created_at || '');
        const parsed = new Date(rawDate.includes('T') ? rawDate : `${rawDate.replace(' ', 'T')}Z`);
        return !Number.isNaN(parsed.getTime()) && parsed.getFullYear() === today.getFullYear()
          && parsed.getMonth() === today.getMonth() && parsed.getDate() === today.getDate();
      }).length;
    const unresolved = conversations.length;
    const unassigned = conversations.filter((conversation) => !conversation.assigned_hw).length;
    const unresolvedEl = document.getElementById('hwStatUnresolved');
    const resolvedEl = document.getElementById('hwStatResolvedToday');
    const unassignedEl = document.getElementById('hwStatUnassigned');
    if (unresolvedEl) unresolvedEl.textContent = `${unresolved} Unresolved`;
    if (resolvedEl) resolvedEl.textContent = `${resolvedToday} Resolved Today`;
    if (unassignedEl) unassignedEl.textContent = `${unassigned} Unassigned`;
  }

  async function loadHardwareWelcomeStats() {
    const data = await api('/api/hardware/activity?limit=300');
    hardwareActivityLogs = data.logs || [];
    updateHardwareWelcomeStats();
  }

  function initials(name) {
    const parts = String(name || 'U').trim().split(/\s+/);
    return (parts[0]?.[0] || 'U').toUpperCase() + (parts[1]?.[0] || '').toUpperCase();
  }

  function formatTime(isoOrSqlite) {
    if (window.formatWaTime) return window.formatWaTime(isoOrSqlite);
    if (!isoOrSqlite) return '';
    const norm = isoOrSqlite.includes('T') ? isoOrSqlite : isoOrSqlite.replace(' ', 'T') + 'Z';
    const d = new Date(norm);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function renderTicks(status) {
    if (window.renderWaTicks) return window.renderWaTicks(status);
    return status === 'read' ? '<span class="wa-ticks read">✓✓</span>' : '<span class="wa-ticks">✓</span>';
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

  function renderFilterPopover() {
    if (!hwFilterPopoverList) return;
    hwFilterPopoverList.innerHTML = '';
    const myName = currentTech?.name || '';
    const options = [
      { key: 'all', label: `All Requests (${conversations.length})` },
      { key: 'unassigned', label: `Unassigned (${conversations.filter((c) => !c.assigned_hw).length})` },
      { key: 'mine', label: `Assigned to Me (${conversations.filter((c) => c.assigned_hw === myName).length})` },
    ];
    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt.label;
      btn.style.cssText = `text-align:left;padding:7px 10px;border-radius:8px;border:none;font-size:12.5px;cursor:pointer;font-weight:${selectedFilter === opt.key ? '700' : '500'};background:${selectedFilter === opt.key ? '#eff6ff' : 'transparent'};color:${selectedFilter === opt.key ? '#1d4ed8' : 'var(--wa-text)'};`;
      btn.addEventListener('click', () => {
        setHardwareAssignmentFilter(opt.key);
      });
      hwFilterPopoverList.appendChild(btn);
    });
  }

  function setHardwareAssignmentFilter(filter) {
    selectedFilter = filter;
    hwUnassignedChip?.classList.toggle('active', filter === 'unassigned');
    hwFilterPopover?.classList.add('wa-hidden');
    renderFilterPopover();
    renderConversations();
  }

  function renderConversations() {

    updateHardwareWelcomeStats();

    const totalUnread = conversations.reduce((s, c) => s + Number(c.unread_count || 0), 0);
    const hwUnreadChip = document.getElementById('hwUnreadChip');
    if (hwUnreadChip) {
      hwUnreadChip.textContent = totalUnread > 0 ? `Unread ${totalUnread}` : 'Unread';
    }

    const q = (hwSearchInput?.value || '').trim().toLowerCase();
    const myName = currentTech?.name || '';
    const list = conversations.filter((c) => {
      if (quickFilter === 'unread' && !(Number(c.unread_count || 0) > 0)) return false;
      if (quickFilter === 'unresolved' && Number(c.escalated_to_hw) !== 1) return false;
      if (selectedFilter === 'unassigned' && c.assigned_hw) return false;
      if (selectedFilter === 'mine' && c.assigned_hw !== myName) return false;
      if (!q) return true;
      return (
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.shop_name || '').toLowerCase().includes(q) ||
        String(c.location || '').toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.hw_note || '').toLowerCase().includes(q)
      );
    });

    hwConvList.innerHTML = '';
    if (list.length === 0) {
      hwConvList.innerHTML = '<div style="padding:24px;text-align:center;color:var(--wa-muted);font-size:13px;">No hardware or field requests right now.</div>';
      return;
    }

    list.forEach((c) => {
      const item = document.createElement('div');
      item.className = `wa-conv-item ${c.user_id === activeUserId ? 'active' : ''}`;
      item.style.cssText = 'display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;cursor:pointer;margin-bottom:4px;border:1px solid transparent;';
      if (c.user_id === activeUserId) {
        item.style.background = '#eff6ff';
        item.style.borderColor = '#bfdbfe';
      }
      item.addEventListener('click', () => handleConvClick(c));

      const av = document.createElement('div');
      av.className = 'wa-avatar';
      av.style.cssText = 'width:40px;height:40px;background:#dbeafe;color:#1e40af;flex-shrink:0;';
      if (c.avatar_url) {
        const img = document.createElement('img');
        img.src = String(c.avatar_url).replace(/^https:\/\/app\.dikshitech\.com\/uploads\//i, 'https://app.dikshitech.com/reacttest/uploads/');
        img.alt = c.name || '';
        img.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;';
        img.onerror = () => {
          av.textContent = initials(c.name);
          av.appendChild(dot);
        };
        av.appendChild(img);
      } else {
        av.textContent = initials(c.name);
      }
      const dot = document.createElement('span');
      dot.className = `wa-dot ${c.online ? 'online' : ''}`;
      av.appendChild(dot);

      const info = document.createElement('div');
      info.style.cssText = 'flex:1;min-width:0;';

      const top = document.createElement('div');
      top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;';
      const nameEl = document.createElement('strong');
      nameEl.style.fontSize = '14px';
      nameEl.textContent = c.name;
      const timeEl = document.createElement('span');
      timeEl.style.cssText = 'font-size:11px;color:var(--wa-muted);';
      timeEl.textContent = formatTime(c.last_message_at);
      top.append(nameEl, timeEl);

      const sub = document.createElement('div');
      sub.style.cssText = 'font-size:12px;color:var(--wa-muted);margin-top:2px;';
      sub.textContent = String(c.shop_name || '').replace(/\s*\([^)]+\)\s*$/, '').trim() || c.phone || '';

      const badges = document.createElement('div');
      badges.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;';
      const hwPill = document.createElement('span');
      hwPill.style.cssText = c.assigned_hw
        ? 'font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:6px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;'
        : 'font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:6px;background:#fef3c7;color:#b45309;border:1px solid #fde68a;';
      hwPill.textContent = c.assigned_hw || 'Unassigned (Click to Claim)';
      badges.appendChild(hwPill);

      const supBy = c.hw_escalated_by || c.assigned_to;
      if (supBy) {
        const supPill = document.createElement('span');
        supPill.style.cssText = 'font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:6px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;';
        supPill.textContent = `Support: ${supBy}`;
        badges.appendChild(supPill);
      }

      info.append(top, sub, badges);
      item.append(av, info);
      hwConvList.appendChild(item);
    });
  }

  function handleConvClick(conv) {
    if (!conv.assigned_hw && currentTech?.name) {
      pendingSelfAssignUserId = conv.user_id;
      hwSelfAssignText.innerHTML = `This hardware/field request from <strong>${conv.name}</strong> (${conv.shop_name || 'Customer'}) is <strong>Unassigned</strong>. Assign it to yourself (<strong>${currentTech.name}</strong>) first to open?`;
      hwSelfAssignModal.classList.remove('wa-hidden');
      return;
    }
    openConversation(conv.user_id);
  }

  function updateDeletedMessage(msg) {
    const row = hwMessagesList?.querySelector(`[data-msg-id="${msg.id}"]`);
    if (!row) return;
    const bubble = row.querySelector('.wa-bubble');
    if (!bubble) return;
    bubble.innerHTML = '';
    const deleted = document.createElement('div');
    deleted.className = 'wa-deleted-msg';
    deleted.textContent = '🚫 This message was deleted';
    const meta = document.createElement('span');
    meta.className = 'wa-msg-meta';
    meta.innerHTML = `<span>${formatTime(msg.created_at)}</span>`;
    bubble.append(deleted, meta);
  }

  function appendMessage(msg) {
    if (window.ChatMedia?.isMessageHiddenForMe?.(msg)) return;
    if (renderedIds.has(msg.id)) return;
    renderedIds.add(msg.id);
    window.ChatMedia.maybeAppendDateDivider(hwMessagesList, msg.created_at);

    const activeConv = conversations.find((c) => c.user_id === activeUserId);
    const isOut = msg.sender_role === 'admin' && msg.sender_name === currentTech?.name;
    const row = document.createElement('div');
    row.className = `wa-msg-row ${isOut ? 'out' : 'in'} ${msg.sender_role === 'bot' ? 'bot' : ''}`;
    row.dataset.msgId = msg.id;

    const bubble = document.createElement('div');
    bubble.className = 'wa-bubble';
    if (msg.sender_role === 'user') {
      bubble.appendChild(window.ChatMedia.createCustomerSenderTag(activeConv?.name || 'Customer', activeConv?.user_id));
    }

    let extLabel = null;
    let avatarRole = null;
    if (msg.sender_role === 'bot') {
      extLabel = 'Auto Greeting';
      avatarRole = 'Auto Greeting';
      bubble.appendChild(window.ChatMedia.createSenderTag(extLabel));
    } else if (msg.sender_role === 'admin') {
      const rawName = msg.sender_name || 'Field Service';
      const teamPrefix = msg.sender_team || 'Field';
      extLabel = (rawName === 'Admin' || rawName === 'Support Team' || rawName === 'Field Service' || rawName === 'Hardware Team')
        ? rawName
        : `${teamPrefix} • ${rawName}`;
      avatarRole = rawName === 'Admin'
        ? 'Admin'
        : (teamPrefix === 'Developer' || teamPrefix === 'Tech Support' ? 'Tech Support' : (teamPrefix === 'Field' ? 'Field Service' : 'Support Team'));
      if (!isOut && !msg.deleted_for_everyone) bubble.appendChild(window.ChatMedia.createSenderTag(extLabel));
    }

    window.ChatMedia.renderMessageContent(bubble, msg);

    const meta = document.createElement('span');
    meta.className = 'wa-msg-meta';
    meta.innerHTML = `<span>${formatTime(msg.created_at)}</span>${isOut && !msg.deleted_for_everyone ? renderTicks(msg.status) : ''}`;
    bubble.appendChild(meta);

    if (!msg.deleted_for_everyone) {
      window.ChatMedia.attachBubbleMenu(bubble, {
        message: msg,
        onDeleteEveryone: isOut ? () => {
          socket?.emit('message:delete_everyone', { messageId: msg.id }, (ack) => {
            if (ack?.ok && ack.message) updateDeletedMessage(ack.message);
          });
        } : null,
      });
    }
    if (msg.id) row.dataset.msgId = String(msg.id);

    if (!isOut && msg.sender_role === 'user') {
      row.classList.add('has-ext-avatar');
      row.appendChild(window.ChatMedia.createExternalAvatar(activeConv?.name || 'Customer', activeConv?.avatar_url || ''));
      row.appendChild(bubble);
    } else {
      if (!isOut && avatarRole) {
        row.classList.add('has-ext-avatar');
        row.appendChild(window.ChatMedia.createExternalAvatar(avatarRole));
      }
      row.appendChild(bubble);
    }
    hwMessagesList.appendChild(row);
    hwMessagesList.scrollTop = hwMessagesList.scrollHeight;
  }

  async function openConversation(userId) {
    const targetConv = conversations.find((c) => c.user_id === userId);
    if (!targetConv || !targetConv.assigned_hw || (currentTech?.name && targetConv.assigned_hw !== currentTech.name)) {
      if (targetConv && !targetConv.assigned_hw) handleHwConvClick(targetConv);
      return;
    }
    activeUserId = userId;
    hwApp.classList.add('chat-open');
    hwEmptyState.classList.add('wa-hidden');
    hwActiveChat.classList.remove('wa-hidden');

    const conv = conversations.find((c) => c.user_id === userId);
    if (conv) {
      conv.unread_count = 0;
      if (conv.avatar_url) {
        hwAvatarText.innerHTML = `<img src="${conv.avatar_url}" alt="" style="width:40px;height:40px;border-radius:50%;object-fit:cover;display:block;" />`;
      } else {
        hwAvatarText.textContent = initials(conv.name);
      }
      hwOnlineDot.className = `wa-dot ${conv.online ? 'online' : ''}`;
      hwActiveName.textContent = conv.name;
      hwActiveSub.textContent = conv.online ? 'Online' : 'Offline';
      hwActiveSub.style.color = conv.online ? '#1daa61' : 'var(--wa-muted)';
      const supBy = conv.hw_escalated_by || conv.assigned_to || 'Support Team';
      populateHwInfo(conv);
      hwBanner.textContent = `Sent by ${supBy}${conv.hw_note ? ` • Issue: ${conv.hw_note}` : ''}${conv.location ? ` • Location: ${conv.location}` : ''}`;
    }
    renderConversations();

    const data = await api(`/api/hardware/conversations/${userId}/messages`);
    hwMessagesList.innerHTML = '';
    delete hwMessagesList.dataset.lastDateLabel;
    renderedIds = new Set();
    data.messages.forEach(appendMessage);
  }

  async function loadConversations() {
    const data = await api('/api/hardware/conversations');
    conversations = data.conversations || [];
    renderFilterPopover();
    renderConversations();
    loadHardwareWelcomeStats().catch(() => updateHardwareWelcomeStats());
  }

  function connectSocket() {
    if (socket) socket.disconnect();
    let hasConnectedOnce = false;
    socket = io({ auth: { token }, reconnection: true, reconnectionDelay: 1000 });

    socket.on('connect', () => {
      if (hasConnectedOnce) {
        loadConversations().catch(() => {});
        if (activeUserId) openConversation(activeUserId).catch(() => {});
      }
      hasConnectedOnce = true;
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && token && !hwApp.classList.contains('wa-hidden')) {
        loadConversations().catch(() => {});
        if (activeUserId) openConversation(activeUserId).catch(() => {});
      }
    });

    socket.on('hw:chat_escalated', async ({ conversation }) => {
      await loadConversations();
      if (conversation) {
        window.ChatMedia.notifyIncoming(`Hardware Request: ${conversation.name}`, conversation.hw_note || 'New hardware/field request');
      }
    });

    socket.on('hw:chat_removed', ({ userId }) => {
      conversations = conversations.filter((c) => c.user_id !== userId);
      loadHardwareWelcomeStats().catch(() => updateHardwareWelcomeStats());
      if (activeUserId === userId) {
        activeUserId = null;
        hwApp.classList.remove('chat-open');
        hwActiveChat.classList.add('wa-hidden');
        hwEmptyState.classList.remove('wa-hidden');
      }
      renderFilterPopover();
      renderConversations();
      updateHardwareWelcomeStats();
    });

    socket.on('hw:chat_assigned', ({ userId, assignedHw }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) conv.assigned_hw = assignedHw || '';
      if (!assignedHw || (currentTech?.name && assignedHw !== currentTech.name)) {
        if (assignedHw && currentTech?.name && assignedHw !== currentTech.name) {
          conversations = conversations.filter((c) => c.user_id !== userId);
        }
        if (activeUserId === userId) {
          activeUserId = null;
          hwApp.classList.remove('chat-open');
          hwActiveChat.classList.add('wa-hidden');
          hwEmptyState.classList.remove('wa-hidden');
        }
        renderFilterPopover();
        renderConversations();
        return;
      }
      renderFilterPopover();
      renderConversations();
    });

    socket.on('hw:new_user_message', ({ userId, message }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.last_message_at = message.created_at;
        if (activeUserId !== userId) conv.unread_count = Number(conv.unread_count || 0) + 1;
        renderConversations();
        window.ChatMedia.notifyIncoming(conv.name, message.body || 'New message');
      }
      if (activeUserId === userId) appendMessage(message);
    });

    socket.on('hw:message_sent', ({ userId, message }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.last_message_at = message.created_at;
        renderConversations();
      }
      if (activeUserId === userId) appendMessage(message);
    });

    socket.on('message:deleted', (msg) => {
      if (msg && activeUserId === msg.user_id) updateDeletedMessage(msg);
    });
  }

  let hwSyncInFlight = false;
  async function reconcileHardwareState() {
    if (hwSyncInFlight || document.hidden || !token || hwApp.classList.contains('wa-hidden')) return;
    hwSyncInFlight = true;
    try {
      await loadConversations();
      if (activeUserId) {
        const data = await api(`/api/hardware/conversations/${activeUserId}/messages`);
        data.messages.forEach((msg) => {
          if (!renderedIds.has(msg.id)) appendMessage(msg);
        });
      }
    } catch {}
    finally {
      hwSyncInFlight = false;
    }
  }

  window.setInterval(reconcileHardwareState, 5000);

  async function enterDashboard(hwToken, techInfo) {
    token = hwToken;
    currentTech = techInfo || null;
    if (hwIdentityLabel && techInfo?.name) {
      hwIdentityLabel.textContent = `Profile: ${techInfo.name}`;
    }
    hwLoginView.classList.add('wa-hidden');
    hwApp.classList.remove('wa-hidden');
    await loadConversations();
    connectSocket();
  }

  hwLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hwLoginAlert.classList.add('wa-hidden');
    try {
      const res = await fetch('/api/auth/hardware-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: hwEmail.value.trim(), password: hwPassword.value }),
      });
      const data = await res.json();
      if (!res.ok) {
        hwLoginAlert.textContent = data.error || 'Login failed';
        hwLoginAlert.classList.remove('wa-hidden');
        return;
      }
      localStorage.setItem(HW_TOKEN_KEY, data.token);
      await enterDashboard(data.token, data.hardware);
    } catch {
      hwLoginAlert.textContent = 'Network error. Please try again.';
      hwLoginAlert.classList.remove('wa-hidden');
    }
  });

  const hwProfileBtn = document.getElementById('hwProfileBtn');
  const hwProfileModal = document.getElementById('hwProfileModal');
  const closeHwProfileBtn = document.getElementById('closeHwProfileBtn');
  const doneHwProfileBtn = document.getElementById('doneHwProfileBtn');
  document.addEventListener('wa:workspace-page-open', () => {
    activeUserId = null;
    hwApp.classList.remove('chat-open');
    hwActiveChat.classList.add('wa-hidden');
    hwEmptyState.classList.remove('wa-hidden');
    renderConversations();
  });

  if (hwProfileBtn && hwProfileModal) {
    hwProfileBtn.addEventListener('click', () => {
      const hpName = document.getElementById('hpName');
      const hpEmail = document.getElementById('hpEmail');
      if (hpName) hpName.textContent = currentTech?.name || 'Field Technician';
      if (hpEmail) hpEmail.textContent = currentTech?.email || '—';
      window.openWaWorkspacePage(hwProfileModal);
    });
  }
  if (closeHwProfileBtn) closeHwProfileBtn.addEventListener('click', () => window.closeWaWorkspacePage(hwProfileModal));
  if (doneHwProfileBtn) doneHwProfileBtn.addEventListener('click', () => window.closeWaWorkspacePage(hwProfileModal));

  hwLogoutBtn.addEventListener('click', () => {
    const activeWorkspaceModal = document.querySelector('.wa-workspace-page');
    if (activeWorkspaceModal) {
      window.closeWaWorkspacePage(activeWorkspaceModal);
    }
    localStorage.removeItem(HW_TOKEN_KEY);
    token = null;
    if (socket) socket.disconnect();
    hwApp.classList.add('wa-hidden');
    hwLoginView.classList.remove('wa-hidden');
  });

  hwMobileBackBtn.addEventListener('click', () => hwApp.classList.remove('chat-open'));
  hwSearchInput.addEventListener('input', renderConversations);

  const hwAllChip = document.getElementById('hwAllChip');
  const hwUnreadChipEl = document.getElementById('hwUnreadChip');
  const hwUnresolvedChipEl = document.getElementById('hwUnresolvedChip');
  const hwQuickFilterChips = [
    ['all', hwAllChip],
    ['unread', hwUnreadChipEl],
    ['unresolved', hwUnresolvedChipEl],
  ];
  const setHwQuickFilter = (filter) => {
    quickFilter = filter;
    hwQuickFilterChips.forEach(([key, chip]) => chip?.classList.toggle('active', key === filter));
  };
  hwQuickFilterChips.forEach(([filter, chip]) => {
    chip?.addEventListener('click', () => {
      setHwQuickFilter(filter);
      renderConversations();
    });
  });
  hwUnassignedChip?.addEventListener('click', () => {
    setHardwareAssignmentFilter(selectedFilter === 'unassigned' ? 'all' : 'unassigned');
  });

  const hwSidebar = document.getElementById('hwSidebar');
  const hwToggleSidebarBtn = document.getElementById('hwToggleSidebarBtn');
  const hwRailQueueBtn = document.getElementById('hwRailQueueBtn');
  const hwSidebarResizer = document.getElementById('hwSidebarResizer');
  if (hwToggleSidebarBtn && hwSidebar) {
    hwToggleSidebarBtn.addEventListener('click', () => {
      hwSidebar.classList.toggle('collapsed');
    });
  }
  if (hwRailQueueBtn && hwSidebar) {
    hwRailQueueBtn.addEventListener('click', () => {
      hwSidebar.classList.remove('collapsed');
    });
  }
  if (hwOpenRequestsBtn) {
    hwOpenRequestsBtn.addEventListener('click', () => {
      selectedFilter = 'all';
      hwUnassignedChip?.classList.remove('active');
      if (hwSearchInput) hwSearchInput.value = '';
      setHwQuickFilter('all');
      hwFilterPopover?.classList.add('wa-hidden');
      hwSidebar?.classList.remove('collapsed');
      renderFilterPopover();
      renderConversations();
      hwConvList.scrollTop = 0;
    });
  }
  if (hwSidebarResizer && hwSidebar) {
    let dragging = false;
    hwSidebarResizer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      dragging = true;
      hwSidebarResizer.classList.add('dragging');
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const w = Math.max(240, Math.min(520, e.clientX - 60));
      hwSidebar.classList.remove('collapsed');
      hwSidebar.style.width = `${w}px`;
    });
    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      hwSidebarResizer.classList.remove('dragging');
    });
  }

  hwFilterBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    renderFilterPopover();
    hwFilterPopover.classList.toggle('wa-hidden');
  });

  closeHwSelfAssignBtn.addEventListener('click', () => hwSelfAssignModal.classList.add('wa-hidden'));
  cancelHwSelfAssignBtn.addEventListener('click', () => hwSelfAssignModal.classList.add('wa-hidden'));
  confirmHwSelfAssignBtn.addEventListener('click', async () => {
    if (!pendingSelfAssignUserId || !currentTech?.name) return;
    const uid = pendingSelfAssignUserId;
    confirmHwSelfAssignBtn.disabled = true;
    try {
      await api(`/api/hardware/conversations/${uid}/assign`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedHw: currentTech.name }),
      });
      const conv = conversations.find((c) => c.user_id === uid);
      if (conv) conv.assigned_hw = currentTech.name;
      hwSelfAssignModal.classList.add('wa-hidden');
      await openConversation(uid);
    } finally {
      confirmHwSelfAssignBtn.disabled = false;
    }
  });

  function populateHwInfo(conv) {
    if (!conv || !hwInfoModal) return;
    document.getElementById('hiName').textContent = conv.name || '—';
    const rawShop = String(conv.shop_name || '').trim();
    const trailingCodeMatch = rawShop.match(/\s*\(([^)]+)\)\s*$/);
    const extractedCode = trailingCodeMatch ? trailingCodeMatch[1].trim() : '';
    const displayShop = trailingCodeMatch ? rawShop.replace(/\s*\([^)]+\)\s*$/, '').trim() : rawShop;
    const displayCompCode = String(conv.comp_code || extractedCode || '').trim();
    document.getElementById('hiShop').textContent = displayShop || '—';
    const compCodeRow = document.getElementById('hiCompCodeRow');
    const compCodeEl = document.getElementById('hiCompCode');
    if (compCodeRow && compCodeEl) {
      compCodeRow.style.display = displayCompCode ? '' : 'none';
      compCodeEl.textContent = displayCompCode || '—';
    }
    document.getElementById('hiPhone').innerHTML = conv.phone
      ? `<a href="tel:${conv.phone}" style="color:#2563eb;text-decoration:none;">${conv.phone}</a>` : '—';
    document.getElementById('hiLoc').textContent = conv.location || 'Not provided (ask customer in chat)';
    document.getElementById('hiIssue').textContent = `${conv.hw_escalated_by || conv.assigned_to || 'Support'} • ${conv.hw_note || 'Hardware/Field Issue'}`;
  }

  function openInfoModal(forceOpen) {
    const conv = conversations.find((c) => c.user_id === activeUserId);
    if (!conv || !hwInfoModal) return;
    populateHwInfo(conv);
    if (window.innerWidth > 1024) {
      const isOpening = typeof forceOpen === 'boolean' ? forceOpen : hwInfoModal.style.display === 'none';
      hwInfoModal.style.display = isOpening ? 'flex' : 'none';
    } else {
      const isOpening = typeof forceOpen === 'boolean' ? forceOpen : !hwInfoModal.classList.contains('mobile-info-open');
      hwInfoModal.classList.toggle('mobile-info-open', isOpening);
    }
  }
  hwInfoBtn?.addEventListener('click', () => openInfoModal());
  hwContactTrigger?.addEventListener('click', () => openInfoModal(true));
  closeHwInfoBtn?.addEventListener('click', () => openInfoModal(false));

  hwComposerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const body = hwMessageInput.value.trim();
    if (!body || !activeUserId || !socket) return;
    const replyTo = window.ChatMedia.getReply(hwMessageInput);
    window.ChatMedia.clearReply(hwMessageInput);
    socket.emit('hw:send_message', { userId: activeUserId, body, reply_to: replyTo }, (ack) => {
      if (ack?.ok && ack.message) appendMessage(ack.message);
    });
    hwMessageInput.value = '';
  });

  hwAttachBtn.addEventListener('click', () => hwFileInput.click());
  hwFileInput.addEventListener('change', async () => {
    const file = hwFileInput.files?.[0];
    hwFileInput.value = '';
    if (!file || !activeUserId || !socket) return;
    const uploaded = await window.ChatMedia.uploadChatFile(file, token);
    socket.emit('hw:send_message', { userId: activeUserId, ...uploaded }, (ack) => {
      if (ack?.ok && ack.message) appendMessage(ack.message);
    });
  });

  window.ChatMedia.setupVoiceRecorder({
    recordBtn: hwRecordBtn,
    recordingBar: document.getElementById('hwRecordingBar'),
    timerEl: document.getElementById('hwRecTimer'),
    cancelBtn: document.getElementById('hwRecCancelBtn'),
    stopSendBtn: document.getElementById('hwRecSendBtn'),
    onRecorded: async (audioFile) => {
      if (!activeUserId || !socket) return;
      try {
        const uploaded = await window.ChatMedia.uploadChatFile(audioFile, token);
        socket.emit('hw:send_message', { userId: activeUserId, ...uploaded }, (ack) => {
          if (ack?.ok && ack.message) appendMessage(ack.message);
        });
      } catch (err) {
        alert(err.message || 'Audio upload failed');
      }
    },
  });

  window.ChatMedia.setupCameraCapture({
    cameraBtn: hwCameraBtn,
    onCaptured: async (file) => {
      if (!activeUserId || !socket) return;
      try {
        const uploaded = await window.ChatMedia.uploadChatFile(file, token);
        socket.emit('hw:send_message', { userId: activeUserId, ...uploaded }, (ack) => {
          if (ack?.ok && ack.message) appendMessage(ack.message);
        });
      } catch (err) {
        alert(err.message || 'Camera upload failed');
      }
    },
  });

  const HW_REPLIES = [
    'Hello! I am from the Dikshi Hardware & Field Service team.',
    'Please share a photo or video of your printer / billing machine.',
    'I can visit your shop today to fix this in person. Please confirm your address & timing.',
    'Your billing rolls / hardware issue has been resolved.',
  ];
  HW_REPLIES.forEach((txt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wa-quick-reply-item';
    b.textContent = txt;
    b.addEventListener('click', () => {
      hwMessageInput.value = txt;
      hwQuickRepliesMenu.classList.add('wa-hidden');
      hwMessageInput.focus();
    });
    hwQuickRepliesMenu.appendChild(b);
  });
  hwQuickRepliesBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hwQuickRepliesMenu.classList.toggle('wa-hidden');
  });
  document.addEventListener('click', () => {
    hwQuickRepliesMenu.classList.add('wa-hidden');
    hwFilterPopover.classList.add('wa-hidden');
  });

  const hwAskLocationBtn = document.getElementById('hwAskLocationBtn');
  if (hwAskLocationBtn) {
    hwAskLocationBtn.addEventListener('click', () => {
      if (!activeUserId || !socket) return;
      if (!socket.connected) socket.connect();
      socket.emit(
        'hw:send_message',
        {
          userId: activeUserId,
          body: 'Please share your shop current GPS or Google Maps location.',
          msg_type: 'location_request',
          file_name: 'location_request',
        },
        (ack) => {
          if (ack?.ok && ack.message) appendMessage(ack.message);
          else if (ack && !ack.ok) alert(ack.error || 'Failed to send location request');
        }
      );
    });
  }

  const hwSetReminderBtn = document.getElementById('hwSetReminderBtn');
  if (hwSetReminderBtn) {
    hwSetReminderBtn.addEventListener('click', () => {
      if (!activeUserId) return;
      const conv = conversations.find((c) => c.user_id === activeUserId);
      window.StaffReminders?.openSetModal(activeUserId, conv?.name || 'Customer');
    });
  }

  const hwReassignBtn = document.getElementById('hwReassignBtn');
  const hwReassignModal = document.getElementById('hwReassignModal');
  const hwReassignForm = document.getElementById('hwReassignForm');
  const hwReassignReasonInput = document.getElementById('hwReassignReasonInput');
  const closeHwReassignBtn = document.getElementById('closeHwReassignBtn');
  const cancelHwReassignBtn = document.getElementById('cancelHwReassignBtn');

  if (hwReassignBtn && hwReassignModal) {
    hwReassignBtn.addEventListener('click', () => {
      if (!activeUserId) return;
      if (hwReassignReasonInput) hwReassignReasonInput.value = '';
      hwReassignModal.classList.remove('wa-hidden');
      hwReassignReasonInput?.focus();
    });
  }
  if (closeHwReassignBtn) closeHwReassignBtn.addEventListener('click', () => hwReassignModal?.classList.add('wa-hidden'));
  if (cancelHwReassignBtn) cancelHwReassignBtn.addEventListener('click', () => hwReassignModal?.classList.add('wa-hidden'));
  if (hwReassignForm) {
    hwReassignForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeUserId) return;
      const reason = hwReassignReasonInput?.value?.trim() || '';
      try {
        await api(`/api/hardware/conversations/${activeUserId}/request-reassign`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
        });
        const conv = conversations.find((c) => c.user_id === activeUserId);
        if (conv) conv.assigned_hw = '';
        hwReassignModal?.classList.add('wa-hidden');
        activeUserId = null;
        hwApp.classList.remove('chat-open');
        hwActiveChat.classList.add('wa-hidden');
        hwEmptyState.classList.remove('wa-hidden');
        renderFilterPopover();
        renderConversations();
      } catch (err) {
        alert('Failed to send reassign request: ' + (err.message || 'Unknown error'));
      }
    });
  }

  hwMarkFixedBtn.addEventListener('click', () => {
    if (!activeUserId) return;
    hwResolveNoteInput.value = '';
    hwResolveModal.classList.remove('wa-hidden');
    hwResolveNoteInput.focus();
  });
  closeHwResolveBtn.addEventListener('click', () => hwResolveModal.classList.add('wa-hidden'));
  cancelHwResolveBtn.addEventListener('click', () => hwResolveModal.classList.add('wa-hidden'));
  hwResolveForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeUserId) return;
    const note = hwResolveNoteInput.value.trim();
    if (!note) return;
    await api(`/api/hardware/conversations/${activeUserId}/resolve`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
    hwResolveModal.classList.add('wa-hidden');
    conversations = conversations.filter((c) => c.user_id !== activeUserId);
    activeUserId = null;
    hwApp.classList.remove('chat-open');
    hwActiveChat.classList.add('wa-hidden');
    hwEmptyState.classList.remove('wa-hidden');
    renderFilterPopover();
    renderConversations();
  });

  const saved = localStorage.getItem(HW_TOKEN_KEY);
  if (saved) {
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${saved}` } })
      .then(async (r) => {
        if (r.status === 401 || r.status === 403) {
          localStorage.removeItem(HW_TOKEN_KEY);
          return;
        }
        if (r.ok) {
          const me = await r.json();
          if (me?.role === 'hardware') enterDashboard(saved, me.hardware);
        }
      })
      .catch(() => {});
  }
})();
