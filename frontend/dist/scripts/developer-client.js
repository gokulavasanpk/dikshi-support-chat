(() => {
  const DEV_TOKEN_KEY = 'wa_support_dev_token';

  const devLoginView = document.getElementById('devLoginView');
  const devApp = document.getElementById('devApp');
  const devLoginForm = document.getElementById('devLoginForm');
  const devEmail = document.getElementById('devEmail');
  const devPassword = document.getElementById('devPassword');
  const devLoginAlert = document.getElementById('devLoginAlert');
  const devLogoutBtn = document.getElementById('devLogoutBtn');
  const devOpenIssuesBtn = document.getElementById('devOpenIssuesBtn');
  const devSearchInput = document.getElementById('devSearchInput');
  const devConvList = document.getElementById('devConvList');
  const devEmptyState = document.getElementById('devEmptyState');
  const devActiveChat = document.getElementById('devActiveChat');
  const devMobileBackBtn = document.getElementById('devMobileBackBtn');
  const devContactTrigger = document.getElementById('devContactTrigger');
  const devAvatarText = document.getElementById('devAvatarText');
  const devOnlineDot = document.getElementById('devOnlineDot');
  const devActiveName = document.getElementById('devActiveName');
  const devActiveSub = document.getElementById('devActiveSub');
  const devEscalationBanner = document.getElementById('devEscalationBanner');
  const devMessagesList = document.getElementById('devMessagesList');
  const devComposerForm = document.getElementById('devComposerForm');
  const devMessageInput = document.getElementById('devMessageInput');
  const devFileInput = document.getElementById('devFileInput');
  const devQuickRepliesBtn = document.getElementById('devQuickRepliesBtn');
  const devQuickRepliesMenu = document.getElementById('devQuickRepliesMenu');
  const devAttachBtn = document.getElementById('devAttachBtn');
  const devCameraBtn = document.getElementById('devCameraBtn');
  const devRecordBtn = document.getElementById('devRecordBtn');
  const devMarkFixedBtn = document.getElementById('devMarkFixedBtn');
  const devInfoBtn = document.getElementById('devInfoBtn');
  const devSearchBtn = document.getElementById('devSearchBtn');
  const devExportBtn = document.getElementById('devExportBtn');
  const devInfoModal = document.getElementById('devInfoModal');
  const closeDevInfoBtn = document.getElementById('closeDevInfoBtn');
  const doneDevInfoBtn = document.getElementById('doneDevInfoBtn');
  const devResolveModal = document.getElementById('devResolveModal');
  const devResolveForm = document.getElementById('devResolveForm');
  const devResolveNoteInput = document.getElementById('devResolveNoteInput');
  const closeDevResolveBtn = document.getElementById('closeDevResolveBtn');
  const cancelDevResolveBtn = document.getElementById('cancelDevResolveBtn');
  const devManageMembersBtn = document.getElementById('devManageMembersBtn');
  const devTimelineBtn = document.getElementById('devTimelineBtn');
  const devFilterBtn = document.getElementById('devFilterBtn');
  const devFilterPopover = document.getElementById('devFilterPopover');
  const devFilterPopoverList = document.getElementById('devFilterPopoverList');
  const devUnassignedChip = document.getElementById('devUnassignedChip');
  const devAssignSelect = document.getElementById('devAssignSelect');
  const devMembersModal = document.getElementById('devMembersModal');
  const closeDevMembersBtn = document.getElementById('closeDevMembersBtn');
  const devMembersAlert = document.getElementById('devMembersAlert');
  const devAddMemberForm = document.getElementById('devAddMemberForm');
  const devNewMemberInput = document.getElementById('devNewMemberInput');
  const devMembersList = document.getElementById('devMembersList');
  const devTimelineModal = document.getElementById('devTimelineModal');
  const closeDevTimelineBtn = document.getElementById('closeDevTimelineBtn');
  const devTimelineFilterSelect = document.getElementById('devTimelineFilterSelect');
  const devTimelineKeyBtn = document.getElementById('devTimelineKeyBtn');
  const devTimelineAllBtn = document.getElementById('devTimelineAllBtn');
  const devTimelineRefreshBtn = document.getElementById('devTimelineRefreshBtn');
  const devTimelineBody = document.getElementById('devTimelineBody');

  const devChatMenuBtn = document.getElementById('devChatMenuBtn');
  const devChatDropdown = document.getElementById('devChatDropdown');
  if (devChatMenuBtn && devChatDropdown) {
    devChatMenuBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      devChatDropdown.classList.toggle('wa-hidden');
    });
    devChatDropdown.addEventListener('click', (event) => {
      const item = event.target.closest('[data-dev-menu-target]');
      if (!item) return;
      document.getElementById(item.dataset.devMenuTarget)?.click();
      devChatDropdown.classList.add('wa-hidden');
    });
    document.addEventListener('click', () => devChatDropdown.classList.add('wa-hidden'));
  }

  const devOutsideMenuBtn = document.getElementById('devOutsideMenuBtn');
  const devOutsideDropdown = document.getElementById('devOutsideDropdown');
  if (devOutsideMenuBtn && devOutsideDropdown) {
    devOutsideMenuBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      devOutsideDropdown.classList.toggle('wa-hidden');
    });
    devOutsideDropdown.addEventListener('click', (event) => {
      const item = event.target.closest('[data-rail-target]');
      if (!item) return;
      document.getElementById(item.dataset.railTarget)?.click();
      devOutsideDropdown.classList.add('wa-hidden');
    });
    document.addEventListener('click', () => devOutsideDropdown.classList.add('wa-hidden'));
  }

  let token = null;
  let socket = null;
  let conversations = [];
  let developerMembers = [];
  let selectedDevFilter = 'all';
  let quickFilter = 'all';
  let timelineMode = 'key';
  let timelineLogs = [];
  let activeUserId = null;
  let renderedIds = new Set();
  let developerActivityLogs = [];

  function updateDeveloperWelcomeStats(logs = developerActivityLogs) {
    const today = new Date();
    const resolvedToday = logs.filter((log) => {
      if (log.event_type !== 'escalated' || !String(log.details || '').startsWith('Developer completed')) return false;
      const rawDate = String(log.created_at || '');
      const parsed = new Date(rawDate.includes('T') ? rawDate : `${rawDate.replace(' ', 'T')}Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.getFullYear() === today.getFullYear()
        && parsed.getMonth() === today.getMonth() && parsed.getDate() === today.getDate();
    }).length;
    const unresolved = conversations.length;
    const unassigned = conversations.filter((conversation) => !conversation.assigned_dev).length;
    const unresolvedEl = document.getElementById('devStatUnresolved');
    const resolvedEl = document.getElementById('devStatResolvedToday');
    const unassignedEl = document.getElementById('devStatUnassigned');
    if (unresolvedEl) unresolvedEl.textContent = `${unresolved} Unresolved`;
    if (resolvedEl) resolvedEl.textContent = `${resolvedToday} Resolved Today`;
    if (unassignedEl) unassignedEl.textContent = `${unassigned} Unassigned`;
  }

  async function loadDeveloperWelcomeStats() {
    const data = await api('/api/developer/activity?limit=300');
    developerActivityLogs = data.logs || [];
    updateDeveloperWelcomeStats();
  }

  function initials(name) {
    const parts = String(name || 'U').trim().split(/\s+/);
    return (parts[0]?.[0] || 'U').toUpperCase() + (parts[1]?.[0] || '').toUpperCase();
  }

  function formatTime(isoOrSqlite) {
    if (window.formatWaTime) return window.formatWaTime(isoOrSqlite);
    if (!isoOrSqlite) return '';
    const normalized = isoOrSqlite.includes('T') ? isoOrSqlite : isoOrSqlite.replace(' ', 'T') + 'Z';
    const d = new Date(normalized);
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

  function renderConversations() {

    updateDeveloperWelcomeStats();

    const totalUnread = conversations.reduce((s, c) => s + Number(c.unread_count || 0), 0);
    const devUnreadChip = document.getElementById('devUnreadChip');
    if (devUnreadChip) {
      devUnreadChip.textContent = totalUnread > 0 ? `Unread ${totalUnread}` : 'Unread';
    }

    const q = (devSearchInput?.value || '').trim().toLowerCase();
    const list = conversations.filter((c) => {
      if (quickFilter === 'unread' && !(Number(c.unread_count || 0) > 0)) return false;
      if (quickFilter === 'unresolved' && Number(c.escalated_to_dev) !== 1) return false;
      if (selectedDevFilter === 'unassigned' && c.assigned_dev) return false;
      if (selectedDevFilter !== 'all' && selectedDevFilter !== 'unassigned' && c.assigned_dev !== selectedDevFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.shop_name || '').toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.assigned_dev || '').toLowerCase().includes(q) ||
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
      item.style.cssText = 'display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;cursor:pointer;margin-bottom:4px;border:1px solid transparent;';
      if (c.user_id === activeUserId) {
        item.style.background = '#eff6ff';
        item.style.borderColor = '#bfdbfe';
      }
      item.addEventListener('click', () => handleDevConvClick(c));

      const av = document.createElement('div');
      av.className = 'wa-avatar';
      av.style.cssText = 'width:40px;height:40px;background:#dbeafe;color:#1e40af;flex-shrink:0;';
      av.textContent = initials(c.name);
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
      timeEl.dataset.rawTime = c.last_message_at || '';
      timeEl.textContent = formatTime(c.last_message_at);
      top.append(nameEl, timeEl);

      const sub = document.createElement('div');
      sub.style.cssText = 'font-size:12px;color:var(--wa-muted);margin-top:2px;';
      sub.textContent = c.shop_name || c.email || '';

      const badges = document.createElement('div');
      badges.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;';
      const devPill = document.createElement('span');
      devPill.style.cssText = c.assigned_dev
        ? 'font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:6px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;'
        : 'font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:6px;background:#fef3c7;color:#b45309;border:1px solid #fde68a;';
      devPill.textContent = c.assigned_dev || 'Open (Click to Claim)';
      badges.appendChild(devPill);

      const supportBy = c.escalated_by || c.assigned_to;
      if (supportBy) {
        const supPill = document.createElement('span');
        supPill.style.cssText = 'font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:6px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;';
        supPill.textContent = `Support: ${supportBy}`;
        badges.appendChild(supPill);
      }

      info.append(top, sub, badges);
      item.append(av, info);
      devConvList.appendChild(item);
    });
  }

  function appendMessage(msg) {
    if (renderedIds.has(msg.id)) return;
    renderedIds.add(msg.id);
    window.ChatMedia.maybeAppendDateDivider(devMessagesList, msg.created_at);

    const activeConv = conversations.find((c) => c.user_id === activeUserId);
    const senderName = String(msg.sender_name || '');
    const isOut = msg.sender_role === 'admin' && (
      senderName === currentDevInfo?.name ||
      (currentDevInfo?.isMasterDev && (senderName === activeConv?.assigned_dev || senderName === 'Developer'))
    );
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
      const rawName = msg.sender_name || 'Support Team';
      const isDev = /^developer$/i.test(msg.sender_team || '') || msg.sender_team === 'Tech Support' || rawName === 'Developer' || rawName === 'Tech Support' || developerMembers.some((d) => d.name === rawName);
      const isHw = msg.sender_team === 'Field';
      const rawTeam = msg.sender_team || '';
      const teamPrefix = /^developer$/i.test(rawTeam) ? 'Tech Support' : (rawTeam || (isDev ? 'Tech Support' : 'Support'));
      extLabel = (rawName === 'Admin' || rawName === 'Support Team' || rawName === 'Developer' || rawName === 'Tech Support')
        ? (rawName === 'Developer' ? 'Tech Support' : rawName)
        : `${teamPrefix} • ${rawName}`;
      avatarRole = rawName === 'Admin' ? 'Admin' : (isDev ? 'Tech Support' : (isHw ? 'Field Service' : 'Support Team'));
      if (!isOut && !msg.deleted_for_everyone) bubble.appendChild(window.ChatMedia.createSenderTag(extLabel));
    }

    window.ChatMedia.renderMessageContent(bubble, msg);

    const meta = document.createElement('span');
    meta.className = 'wa-msg-meta';
    meta.innerHTML = `<span data-raw-time="${msg.created_at || ''}">${formatTime(msg.created_at)}</span>${isOut && !msg.deleted_for_everyone ? renderTicks(msg.status) : ''}`;
    bubble.appendChild(meta);

    if (!msg.deleted_for_everyone) {
      window.ChatMedia.attachBubbleMenu(bubble, { message: msg });
    }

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
    devMessagesList.appendChild(row);
    devMessagesList.scrollTop = devMessagesList.scrollHeight;
  }

  function openDevInfoModal() {
    if (!activeUserId) return;
    const conv = conversations.find((c) => c.user_id === activeUserId);
    if (!conv || !devInfoModal) return;
    document.getElementById('diName').textContent = conv.name || '—';
    const shopRow = document.getElementById('diShopRow');
    shopRow.style.display = conv.shop_name ? '' : 'none';
    document.getElementById('diShop').textContent = conv.shop_name || '';
    document.getElementById('diPhone').innerHTML = conv.phone
      ? `<a href="tel:${conv.phone}" style="color:var(--wa-teal);text-decoration:none;">${conv.phone}</a>` : '—';
    document.getElementById('diEmail').innerHTML = conv.email
      ? `<a href="mailto:${conv.email}" style="color:var(--wa-teal);text-decoration:none;">${conv.email}</a>` : '—';
    const locRow = document.getElementById('diLocRow');
    locRow.style.display = conv.location ? '' : 'none';
    document.getElementById('diLoc').textContent = conv.location || '';
    document.getElementById('diIssue').textContent =
      `${conv.assigned_to ? `Assigned: ${conv.assigned_to} • ` : ''}${conv.escalation_note || 'Escalated by Support Team'}`;
    devInfoModal.classList.remove('wa-hidden');
  }

  async function openConversation(userId) {
    const targetConv = conversations.find((c) => c.user_id === userId);
    if (!targetConv || !targetConv.assigned_dev || (currentDevInfo?.name && targetConv.assigned_dev !== currentDevInfo.name)) {
      if (targetConv && !targetConv.assigned_dev) handleDevConvClick(targetConv);
      return;
    }
    activeUserId = userId;
    devApp.classList.add('chat-open');
    devEmptyState.classList.add('wa-hidden');
    devActiveChat.classList.remove('wa-hidden');

    const conv = conversations.find((c) => c.user_id === userId);
    if (conv) {
      conv.unread_count = 0;
      if (conv.avatar_url) {
        devAvatarText.innerHTML = `<img src="${conv.avatar_url}" alt="" style="width:40px;height:40px;border-radius:50%;object-fit:cover;display:block;" />`;
      } else {
        devAvatarText.textContent = initials(conv.name);
      }
      devOnlineDot.className = `wa-dot ${conv.online ? 'online' : ''}`;
      devActiveName.textContent = conv.name;
      devActiveSub.textContent = conv.online ? 'Online' : 'Offline';
      devActiveSub.style.color = conv.online ? '#1daa61' : 'var(--wa-muted)';
      const supportBy = conv.escalated_by || conv.assigned_to || 'Support Team';
      devEscalationBanner.textContent = conv.escalation_note
        ? `Assigned by ${supportBy} • Issue: ${conv.escalation_note}`
        : `Escalated by ${supportBy}`;
      if (devAssignSelect) {
        devAssignSelect.value = conv.assigned_dev || '';
      }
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
    loadDeveloperWelcomeStats().catch(() => updateDeveloperWelcomeStats());
  }

  function renderDevAssignOptions() {
    if (!devAssignSelect) return;
    const current = devAssignSelect.value;
    devAssignSelect.innerHTML = '<option value="__request_reassign__">Busy — Reassign Other Dev</option>';
    const visibleDevs = !currentDevInfo?.isMasterDev && currentDevInfo?.name
      ? [{ name: currentDevInfo.name }]
      : developerMembers;
    visibleDevs.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m.name;
      opt.textContent = m.name;
      devAssignSelect.appendChild(opt);
    });
    if (activeUserId) {
      const conv = conversations.find((c) => c.user_id === activeUserId);
      devAssignSelect.value = conv?.assigned_dev || '';
    } else if (current && current !== '__request_reassign__') {
      devAssignSelect.value = current;
    }
  }

  function renderDevFilterPopover() {
    if (!devFilterPopoverList) return;
    devFilterPopoverList.innerHTML = '';
    const visibleDevs = !currentDevInfo?.isMasterDev && currentDevInfo?.name
      ? [{ name: currentDevInfo.name }]
      : developerMembers;
    const options = [
      { key: 'all', label: `All (${conversations.length})` },
      { key: 'unassigned', label: `Unassigned (${conversations.filter((c) => !c.assigned_dev).length})` },
      ...visibleDevs.map((m) => ({
        key: m.name,
        label: `${m.name} (${conversations.filter((c) => c.assigned_dev === m.name).length})`,
      })),
    ];
    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt.label;
      btn.style.cssText = `text-align:left;padding:7px 10px;border-radius:8px;border:none;font-size:12.5px;cursor:pointer;font-weight:${selectedDevFilter === opt.key ? '700' : '500'};background:${selectedDevFilter === opt.key ? '#eff6ff' : 'transparent'};color:${selectedDevFilter === opt.key ? '#1d4ed8' : 'var(--wa-text)'};`;
      btn.addEventListener('click', () => {
        setDevAssignmentFilter(opt.key);
      });
      devFilterPopoverList.appendChild(btn);
    });
  }

  function setDevAssignmentFilter(filter) {
    selectedDevFilter = filter;
    devUnassignedChip?.classList.toggle('active', filter === 'unassigned');
    devFilterPopover?.classList.add('wa-hidden');
    if (devFilterBtn) {
      devFilterBtn.style.color = filter === 'all' ? '#475569' : '#2563eb';
      devFilterBtn.style.borderColor = filter === 'all' ? '#e2e8f0' : '#93c5fd';
    }
    renderDevFilterPopover();
    renderConversations();
  }

  function renderDevMembersModal() {
    if (!devMembersList) return;
    devMembersList.innerHTML = '';
    if (developerMembers.length === 0) {
      devMembersList.innerHTML = '<div style="text-align:center;color:var(--wa-muted);font-size:13px;padding:12px;">No Tech Support members added yet.</div>';
      return;
    }
    developerMembers.forEach((m) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border:1px solid var(--wa-border);border-radius:10px;';
      const left = document.createElement('div');
      left.style.cssText = 'font-weight:600;font-size:13.5px;display:flex;align-items:center;gap:8px;';
      left.textContent = m.name;
      if (m.in_use) {
        const badge = document.createElement('span');
        badge.textContent = 'Active';
        badge.style.cssText = 'font-size:10.5px;padding:2px 7px;border-radius:999px;background:#e0ecff;color:#0f3a85;font-weight:700;';
        left.appendChild(badge);
      }
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'wa-btn';
      delBtn.textContent = 'Remove';
      delBtn.style.cssText = 'padding:4px 10px;font-size:11.5px;background:#fee2e2;color:#b91c1c;';
      delBtn.addEventListener('click', async () => {
        devMembersAlert.classList.add('wa-hidden');
        try {
          const res = await fetch(`/api/developer/members/${m.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json();
          if (!res.ok) {
            devMembersAlert.textContent = data.error || 'Could not remove Tech Support.';
            devMembersAlert.classList.remove('wa-hidden');
            return;
          }
          developerMembers = data.members || [];
          renderDevMembersModal();
          renderDevAssignOptions();
          renderDevFilterPopover();
        } catch (err) {
          devMembersAlert.textContent = err.message;
          devMembersAlert.classList.remove('wa-hidden');
        }
      });
      row.append(left, delBtn);
      devMembersList.appendChild(row);
    });
  }

  async function loadDevelopers() {
    const data = await api('/api/developer/members');
    developerMembers = data.members || [];
    renderDevAssignOptions();
    renderDevFilterPopover();
    renderDevMembersModal();
  }

  function formatFullDateTime(iso) {
    if (!iso) return '';
    const norm = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
    const d = new Date(norm);
    if (Number.isNaN(d.getTime())) return '';
    const dateStr = d.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = formatTime(iso);
    return `${dateStr} • ${timeStr}`;
  }

  function renderDevTimeline() {
    if (!devTimelineBody) return;
    const actorFilter = devTimelineFilterSelect?.value || '';
    const keyTypes = new Set(['escalated', 'assigned', 'resolved', 'reopened']);
    const filtered = timelineLogs.filter((l) => {
      if (timelineMode === 'key' && !keyTypes.has(l.event_type)) return false;
      if (actorFilter && l.actor_name !== actorFilter) return false;
      return true;
    });

    devTimelineBody.innerHTML = '';
    if (filtered.length === 0) {
      devTimelineBody.innerHTML = '<tr><td colspan="5" style="padding:24px;text-align:center;color:var(--wa-muted);">No matching timeline entries yet.</td></tr>';
      return;
    }

    const stageStyles = {
      escalated: { bg: '#e0ecff', color: '#0f3a85', label: 'Escalated' },
      assigned: { bg: '#dbeafe', color: '#1d4ed8', label: 'Assigned' },
      resolved: { bg: '#dcfce7', color: '#15803d', label: 'Fixed / Solved' },
      reopened: { bg: '#fef3c7', color: '#b45309', label: 'Reopened' },
      replied: { bg: '#f1f5f9', color: '#334155', label: 'Replied' },
    };

    filtered.forEach((l) => {
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid var(--wa-border)';
      const st = stageStyles[l.event_type] || { bg: '#f1f5f9', color: '#475569', label: l.event_type };
      tr.innerHTML = `
        <td style="padding:10px 12px;white-space:nowrap;font-size:12px;color:var(--wa-muted);">${formatFullDateTime(l.created_at)}</td>
        <td style="padding:10px 12px;">
          <div style="font-weight:600;color:var(--wa-text);">${l.customer_name || 'Customer'}</div>
          <div style="font-size:11.5px;color:var(--wa-muted);">${l.shop_name || ''}</div>
        </td>
        <td style="padding:10px 12px;font-weight:600;color:#0f3a85;">${l.actor_name || 'System'}</td>
        <td style="padding:10px 12px;"><span style="padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;background:${st.bg};color:${st.color};">${st.label}</span></td>
        <td style="padding:10px 12px;color:var(--wa-text);">${l.details || ''}</td>
      `;
      devTimelineBody.appendChild(tr);
    });
  }

  async function loadDevTimeline() {
    const data = await api('/api/developer/activity?limit=250');
    timelineLogs = data.logs || [];
    if (devTimelineFilterSelect) {
      const prev = devTimelineFilterSelect.value;
      const actors = Array.from(new Set(timelineLogs.map((l) => l.actor_name).filter(Boolean)));
      devTimelineFilterSelect.innerHTML = '<option value="">All Tech Support &amp; Members</option>';
      actors.forEach((name) => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        devTimelineFilterSelect.appendChild(opt);
      });
      devTimelineFilterSelect.value = prev;
    }
    renderDevTimeline();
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
      if (!document.hidden && token && !devApp.classList.contains('wa-hidden')) {
        loadConversations().catch(() => {});
        if (activeUserId) openConversation(activeUserId).catch(() => {});
      }
    });

    socket.on('dev:chat_escalated', async ({ conversation }) => {
      await loadConversations();
      if (conversation) {
        window.ChatMedia.notifyIncoming(`Escalated: ${conversation.name}`, conversation.escalation_note || 'Needs Tech Support help');
      }
    });

    socket.on('dev:chat_removed', ({ userId }) => {
      conversations = conversations.filter((c) => c.user_id !== userId);
      loadDeveloperWelcomeStats().catch(() => updateDeveloperWelcomeStats());
      if (activeUserId === userId) {
        activeUserId = null;
        devApp.classList.remove('chat-open');
        devActiveChat.classList.add('wa-hidden');
        devEmptyState.classList.remove('wa-hidden');
      }
      renderConversations();
    });

    socket.on('dev:new_user_message', ({ userId, message }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.last_message_at = message.created_at;
        if (activeUserId !== userId) conv.unread_count = Number(conv.unread_count || 0) + 1;
        renderConversations();
        window.ChatMedia.notifyIncoming(conv.name, message.body || 'New message');
      }
      if (activeUserId === userId) appendMessage(message);
    });

    socket.on('dev:message_sent', ({ userId, message }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.last_message_at = message.created_at;
        renderConversations();
      }
      if (activeUserId === userId) appendMessage(message);
    });

    socket.on('dev:members_updated', ({ members }) => {
      developerMembers = members || [];
      renderDevAssignOptions();
      renderDevFilterPopover();
      renderDevMembersModal();
    });

    socket.on('dev:chat_assigned', ({ userId, assignedDev }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) conv.assigned_dev = assignedDev || '';
      if (!assignedDev || (currentDevInfo?.name && assignedDev !== currentDevInfo.name)) {
        if (assignedDev && currentDevInfo?.name && assignedDev !== currentDevInfo.name) {
          conversations = conversations.filter((c) => c.user_id !== userId);
        }
        if (activeUserId === userId) {
          activeUserId = null;
          devApp.classList.remove('chat-open');
          devActiveChat.classList.add('wa-hidden');
          devEmptyState.classList.remove('wa-hidden');
        }
        renderDevFilterPopover();
        renderConversations();
        return;
      }
      if (activeUserId === userId && devAssignSelect) devAssignSelect.value = assignedDev || '';
      renderDevFilterPopover();
      renderConversations();
      updateDeveloperWelcomeStats();
    });

    socket.on('user:presence', ({ userId, online }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.online = online;
        renderConversations();
        if (activeUserId === userId) {
          devOnlineDot.className = `wa-dot ${online ? 'online' : ''}`;
          devActiveSub.textContent = online ? 'Online' : 'Offline';
          devActiveSub.style.color = online ? '#1daa61' : 'var(--wa-muted)';
        }
      }
    });
  }

  let devSyncInFlight = false;
  async function reconcileDeveloperState() {
    if (devSyncInFlight || document.hidden || !token || devApp.classList.contains('wa-hidden')) return;
    devSyncInFlight = true;
    try {
      await loadConversations();
      if (activeUserId) {
        const data = await api(`/api/developer/conversations/${activeUserId}/messages`);
        data.messages.forEach((msg) => {
          if (!renderedIds.has(msg.id)) appendMessage(msg);
        });
      }
    } catch {}
    finally {
      devSyncInFlight = false;
    }
  }

  window.setInterval(reconcileDeveloperState, 5000);

  let currentDevInfo = null;
  let pendingDevSelfAssignUserId = null;
  const devSelfAssignModal = document.getElementById('devSelfAssignModal');
  const devSelfAssignText = document.getElementById('devSelfAssignText');
  const closeDevSelfAssignBtn = document.getElementById('closeDevSelfAssignBtn');
  const cancelDevSelfAssignBtn = document.getElementById('cancelDevSelfAssignBtn');
  const confirmDevSelfAssignBtn = document.getElementById('confirmDevSelfAssignBtn');

  function handleDevConvClick(conv) {
    if (!conv.assigned_dev && currentDevInfo?.name && devSelfAssignModal) {
      pendingDevSelfAssignUserId = conv.user_id;
      if (devSelfAssignText) {
        devSelfAssignText.innerHTML = `This escalated issue from <strong>${conv.name}</strong> is <strong>Open</strong>. Assign it to yourself (<strong>${currentDevInfo.name}</strong>) first to open?`;
      }
      devSelfAssignModal.classList.remove('wa-hidden');
      return;
    }
    openConversation(conv.user_id);
  }

  if (closeDevSelfAssignBtn) closeDevSelfAssignBtn.addEventListener('click', () => devSelfAssignModal?.classList.add('wa-hidden'));
  if (cancelDevSelfAssignBtn) cancelDevSelfAssignBtn.addEventListener('click', () => devSelfAssignModal?.classList.add('wa-hidden'));
  if (confirmDevSelfAssignBtn) {
    confirmDevSelfAssignBtn.addEventListener('click', async () => {
      if (!pendingDevSelfAssignUserId || !currentDevInfo?.name) return;
      const uid = pendingDevSelfAssignUserId;
      confirmDevSelfAssignBtn.disabled = true;
      try {
        await api(`/api/developer/conversations/${uid}/assign`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ assignedDev: currentDevInfo.name }),
        });
        const conv = conversations.find((c) => c.user_id === uid);
        if (conv) conv.assigned_dev = currentDevInfo.name;
        devSelfAssignModal?.classList.add('wa-hidden');
        await openConversation(uid);
      } finally {
        confirmDevSelfAssignBtn.disabled = false;
      }
    });
  }

  async function enterDashboard(devToken, developerInfo = null) {
    token = devToken;
    currentDevInfo = developerInfo || null;
    const devIdentityLabel = document.getElementById('devIdentityLabel');
    if (devIdentityLabel && developerInfo?.name) {
      devIdentityLabel.textContent = `Profile: ${developerInfo.name}`;
    }
    devLoginView.classList.add('wa-hidden');
    devApp.classList.remove('wa-hidden');
    await Promise.all([loadConversations(), loadDevelopers()]);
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
      await enterDashboard(data.token, data.developer);
    } catch {
      devLoginAlert.textContent = 'Network error. Please try again.';
      devLoginAlert.classList.remove('wa-hidden');
    }
  });

  const devTabLoginBtn = document.getElementById('devTabLoginBtn');
  const devTabRegisterBtn = document.getElementById('devTabRegisterBtn');
  const devRegisterForm = document.getElementById('devRegisterForm');
  const regDevName = document.getElementById('regDevName');
  const regDevEmail = document.getElementById('regDevEmail');
  const regDevPassword = document.getElementById('regDevPassword');

  const regDevOtpWrap = document.getElementById('regDevOtpWrap');
  const regDevOtp = document.getElementById('regDevOtp');
  const regDevSubmitBtn = document.getElementById('regDevSubmitBtn');
  let regDevOtpSent = false;

  if (devTabLoginBtn && devTabRegisterBtn && devRegisterForm) {
    devTabLoginBtn.addEventListener('click', () => {
      devLoginAlert.classList.add('wa-hidden');
      devLoginForm.classList.remove('wa-hidden');
      devRegisterForm.classList.add('wa-hidden');
      devTabLoginBtn.className = 'wa-btn wa-btn-primary';
      devTabLoginBtn.style.background = '#2563eb';
      devTabLoginBtn.style.color = '#fff';
      devTabRegisterBtn.className = 'wa-btn';
      devTabRegisterBtn.style.background = '#f1f5f9';
      devTabRegisterBtn.style.color = '#334155';
    });
    devTabRegisterBtn.addEventListener('click', () => {
      devLoginAlert.classList.add('wa-hidden');
      devLoginForm.classList.add('wa-hidden');
      devRegisterForm.classList.remove('wa-hidden');
      devTabRegisterBtn.className = 'wa-btn wa-btn-primary';
      devTabRegisterBtn.style.background = '#2563eb';
      devTabRegisterBtn.style.color = '#fff';
      devTabLoginBtn.className = 'wa-btn';
      devTabLoginBtn.style.background = '#f1f5f9';
      devTabLoginBtn.style.color = '#334155';
    });
    devRegisterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      devLoginAlert.classList.add('wa-hidden');
      try {
        if (!regDevOtpSent) {
          regDevSubmitBtn.disabled = true;
          const res = await fetch('/api/auth/staff-send-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: regDevName.value.trim(),
              email: regDevEmail.value.trim(),
            }),
          });
          const data = await res.json();
          regDevSubmitBtn.disabled = false;
          if (!res.ok) {
            devLoginAlert.textContent = data.error || 'Failed to send verification code';
            devLoginAlert.classList.remove('wa-hidden');
            return;
          }
          regDevOtpSent = true;
          regDevOtpWrap.classList.remove('wa-hidden');
          regDevOtp.required = true;
          regDevSubmitBtn.textContent = 'Verify & Create Profile';
          if (data.demoCode) regDevOtp.value = data.demoCode;
          regDevOtp.focus();
          return;
        }

        const res = await fetch('/api/auth/developer-register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: regDevName.value.trim(),
            email: regDevEmail.value.trim(),
            password: regDevPassword.value,
            otpCode: regDevOtp.value.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          devLoginAlert.textContent = data.error || 'Registration failed';
          devLoginAlert.classList.remove('wa-hidden');
          return;
        }
        localStorage.setItem(DEV_TOKEN_KEY, data.token);
        await enterDashboard(data.token, data.developer);
      } catch {
        regDevSubmitBtn.disabled = false;
        devLoginAlert.textContent = 'Network error. Please try again.';
        devLoginAlert.classList.remove('wa-hidden');
      }
    });
  }

  const devProfileBtn = document.getElementById('devProfileBtn');
  const devProfileModal = document.getElementById('devProfileModal');
  const closeDevProfileBtn = document.getElementById('closeDevProfileBtn');
  const doneDevProfileBtn = document.getElementById('doneDevProfileBtn');
  document.addEventListener('wa:workspace-page-open', () => {
    activeUserId = null;
    devApp.classList.remove('chat-open');
    devActiveChat.classList.add('wa-hidden');
    devEmptyState.classList.remove('wa-hidden');
    renderConversations();
  });

  if (devProfileBtn && devProfileModal) {
    devProfileBtn.addEventListener('click', () => {
      const dpName = document.getElementById('dpName');
      const dpEmail = document.getElementById('dpEmail');
      if (dpName) dpName.textContent = currentDevInfo?.name || 'Developer';
      if (dpEmail) dpEmail.textContent = currentDevInfo?.email || '—';
      window.openWaWorkspacePage(devProfileModal);
    });
  }
  if (closeDevProfileBtn) closeDevProfileBtn.addEventListener('click', () => window.closeWaWorkspacePage(devProfileModal));
  if (doneDevProfileBtn) doneDevProfileBtn.addEventListener('click', () => window.closeWaWorkspacePage(devProfileModal));

  devLogoutBtn.addEventListener('click', () => {
    const activeWorkspaceModal = document.querySelector('.wa-workspace-page');
    if (activeWorkspaceModal) {
      window.closeWaWorkspacePage(activeWorkspaceModal);
    }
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

  const devAllChip = document.getElementById('devAllChip');
  const devUnreadChipEl = document.getElementById('devUnreadChip');
  const devUnresolvedChipEl = document.getElementById('devUnresolvedChip');
  const devQuickFilterChips = [
    ['all', devAllChip],
    ['unread', devUnreadChipEl],
    ['unresolved', devUnresolvedChipEl],
  ];
  const setDevQuickFilter = (filter) => {
    quickFilter = filter;
    devQuickFilterChips.forEach(([key, chip]) => chip?.classList.toggle('active', key === filter));
  };
  devQuickFilterChips.forEach(([filter, chip]) => {
    chip?.addEventListener('click', () => {
      setDevQuickFilter(filter);
      renderConversations();
    });
  });
  devUnassignedChip?.addEventListener('click', () => {
    setDevAssignmentFilter(selectedDevFilter === 'unassigned' ? 'all' : 'unassigned');
  });

  const devSidebar = document.getElementById('devSidebar');
  const devToggleSidebarBtn = document.getElementById('devToggleSidebarBtn');
  const devRailQueueBtn = document.getElementById('devRailQueueBtn');
  const devSidebarResizer = document.getElementById('devSidebarResizer');
  if (devToggleSidebarBtn && devSidebar) {
    devToggleSidebarBtn.addEventListener('click', () => {
      devSidebar.classList.toggle('collapsed');
    });
  }
  if (devRailQueueBtn && devSidebar) {
    devRailQueueBtn.addEventListener('click', () => {
      devSidebar.classList.remove('collapsed');
    });
  }
  if (devOpenIssuesBtn) {
    devOpenIssuesBtn.addEventListener('click', () => {
      selectedDevFilter = 'all';
      devUnassignedChip?.classList.remove('active');
      if (devSearchInput) devSearchInput.value = '';
      setDevQuickFilter('all');
      devFilterPopover?.classList.add('wa-hidden');
      devFilterBtn.style.color = '#475569';
      devFilterBtn.style.borderColor = '#e2e8f0';
      devSidebar?.classList.remove('collapsed');
      renderDevFilterPopover();
      renderConversations();
      devConvList.scrollTop = 0;
    });
  }
  if (devSidebarResizer && devSidebar) {
    let dragging = false;
    devSidebarResizer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      dragging = true;
      devSidebarResizer.classList.add('dragging');
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const w = Math.max(240, Math.min(520, e.clientX - 58));
      devSidebar.classList.remove('collapsed');
      devSidebar.style.width = `${w}px`;
    });
    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      devSidebarResizer.classList.remove('dragging');
    });
  }
  if (devInfoBtn) devInfoBtn.addEventListener('click', openDevInfoModal);
  if (devContactTrigger) devContactTrigger.addEventListener('click', openDevInfoModal);
  if (closeDevInfoBtn) closeDevInfoBtn.addEventListener('click', () => devInfoModal?.classList.add('wa-hidden'));
  if (doneDevInfoBtn) doneDevInfoBtn.addEventListener('click', () => devInfoModal?.classList.add('wa-hidden'));
  if (devExportBtn) {
    devExportBtn.addEventListener('click', () => {
      const conv = conversations.find((c) => c.user_id === activeUserId);
      window.ChatMedia.exportChatTranscript(devMessagesList, conv ? `dev-chat-${conv.name}` : 'dev-chat');
    });
  }

  const devInChatSearch = window.ChatMedia.setupInChatSearch({
    searchBtn: devSearchBtn,
    searchBar: document.getElementById('devSearchBar'),
    searchInput: document.getElementById('devChatSearchInput'),
    countEl: document.getElementById('devChatSearchCount'),
    closeBtn: document.getElementById('devChatSearchClose'),
    messagesContainer: devMessagesList,
  });

  function sendDevPayload(payload) {
    if (!activeUserId || !socket) return;
    if (!socket.connected) socket.connect();
    socket.emit('dev:send_message', { userId: activeUserId, ...payload }, (ack) => {
      if (ack?.ok && ack.message) {
        appendMessage(ack.message);
      } else if (ack && !ack.ok) {
        alert(ack.error || 'Failed to send message');
      }
    });
  }

  devComposerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = devMessageInput.value.trim();
    if (!text) return;
    const replyTo = window.ChatMedia.getReply(devMessageInput);
    devMessageInput.value = '';
    window.ChatMedia.clearReply(devMessageInput);
    sendDevPayload({ body: text, reply_to: replyTo });
  });

  devAttachBtn.addEventListener('click', () => devFileInput.click());
  devFileInput.addEventListener('change', async () => {
    const file = devFileInput.files?.[0];
    devFileInput.value = '';
    if (!file || !activeUserId) return;
    try {
      const uploaded = await window.ChatMedia.uploadChatFile(file, token);
      sendDevPayload({
        body: '',
        msg_type: uploaded.msg_type,
        file_url: uploaded.file_url,
        file_name: uploaded.file_name,
        file_mime: uploaded.file_mime,
      });
    } catch (err) {
      alert(err.message || 'Upload failed');
    }
  });

  window.ChatMedia.setupCameraCapture({
    cameraBtn: devCameraBtn,
    onCaptured: async (file) => {
      if (!activeUserId) return;
      try {
        const uploaded = await window.ChatMedia.uploadChatFile(file, token);
        sendDevPayload({
          body: '',
          msg_type: uploaded.msg_type,
          file_url: uploaded.file_url,
          file_name: uploaded.file_name,
          file_mime: uploaded.file_mime,
        });
      } catch (err) {
        alert(err.message || 'Camera upload failed');
      }
    },
  });

  window.ChatMedia.setupVoiceRecorder({
    recordBtn: devRecordBtn,
    recordingBar: document.getElementById('devRecordingBar'),
    timerEl: document.getElementById('devRecTimer'),
    cancelBtn: document.getElementById('devRecCancel'),
    stopSendBtn: document.getElementById('devRecSend'),
    onRecorded: async (audioFile) => {
      if (!activeUserId) return;
      try {
        const uploaded = await window.ChatMedia.uploadChatFile(audioFile, token);
        sendDevPayload({
          body: '',
          msg_type: uploaded.msg_type,
          file_url: uploaded.file_url,
          file_name: uploaded.file_name,
          file_mime: uploaded.file_mime,
        });
      } catch (err) {
        alert(err.message || 'Audio upload failed');
      }
    },
  });

  const DEV_QUICK_REPLIES = [
    'Hi, I am the Tech Support checking your issue now. Could you share a screenshot or error log?',
    'Please share your UltraViewer ID and Password so I can inspect this remotely.',
    'This technical issue has been fixed — please test once and confirm.',
  ];
  if (devQuickRepliesBtn && devQuickRepliesMenu) {
    DEV_QUICK_REPLIES.forEach((text) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wa-quick-reply-item';
      btn.textContent = text;
      btn.addEventListener('click', () => {
        devMessageInput.value = text;
        devQuickRepliesMenu.classList.add('wa-hidden');
        devMessageInput.focus();
      });
      devQuickRepliesMenu.appendChild(btn);
    });
    devQuickRepliesBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      devQuickRepliesMenu.classList.toggle('wa-hidden');
    });
    document.addEventListener('click', () => {
      devQuickRepliesMenu.classList.add('wa-hidden');
      if (devFilterPopover) devFilterPopover.classList.add('wa-hidden');
    });
  }

  const devSetReminderBtn = document.getElementById('devSetReminderBtn');
  if (devSetReminderBtn) {
    devSetReminderBtn.addEventListener('click', () => {
      if (!activeUserId) return;
      const conv = conversations.find((c) => c.user_id === activeUserId);
      window.StaffReminders?.openSetModal(activeUserId, conv?.name || 'Customer');
    });
  }

  const devReassignBtn = document.getElementById('devReassignBtn');
  const devReassignModal = document.getElementById('devReassignModal');
  const devReassignForm = document.getElementById('devReassignForm');
  const devReassignReasonInput = document.getElementById('devReassignReasonInput');
  const closeDevReassignBtn = document.getElementById('closeDevReassignBtn');
  const cancelDevReassignBtn = document.getElementById('cancelDevReassignBtn');

  if (devReassignBtn && devReassignModal) {
    devReassignBtn.addEventListener('click', () => {
      if (!activeUserId) return;
      if (devReassignReasonInput) devReassignReasonInput.value = '';
      devReassignModal.classList.remove('wa-hidden');
      devReassignReasonInput?.focus();
    });
  }

  if (closeDevReassignBtn) closeDevReassignBtn.addEventListener('click', () => devReassignModal?.classList.add('wa-hidden'));
  if (cancelDevReassignBtn) cancelDevReassignBtn.addEventListener('click', () => devReassignModal?.classList.add('wa-hidden'));
  if (devReassignForm) {
    devReassignForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeUserId) return;
      const reason = devReassignReasonInput?.value?.trim() || '';
      try {
        await api(`/api/developer/conversations/${activeUserId}/request-reassign`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
        });
        const conv = conversations.find((c) => c.user_id === activeUserId);
        if (conv) conv.assigned_dev = '';
        devReassignModal?.classList.add('wa-hidden');
        activeUserId = null;
        devApp.classList.remove('chat-open');
        devActiveChat.classList.add('wa-hidden');
        devEmptyState.classList.remove('wa-hidden');
        renderDevFilterPopover();
        renderConversations();
      } catch (err) {
        alert('Failed to send reassign request: ' + (err.message || 'Unknown error'));
      }
    });
  }

  if (devAssignSelect) {
    devAssignSelect.addEventListener('change', async () => {
      if (!activeUserId) return;
      const assignedDev = devAssignSelect.value;
      const conv = conversations.find((c) => c.user_id === activeUserId);
      if (assignedDev === '__request_reassign__') {
        devAssignSelect.value = conv?.assigned_dev || '';
        if (devReassignReasonInput) devReassignReasonInput.value = '';
        devReassignModal?.classList.remove('wa-hidden');
        devReassignReasonInput?.focus();
        return;
      }
      await api(`/api/developer/conversations/${activeUserId}/assign`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedDev }),
      });
      if (conv) conv.assigned_dev = assignedDev;
      renderDevFilterPopover();
      renderConversations();
    });
  }

  if (devFilterBtn) {
    devFilterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      renderDevFilterPopover();
      devFilterPopover.classList.toggle('wa-hidden');
    });
  }

  if (devManageMembersBtn) {
    devManageMembersBtn.addEventListener('click', async () => {
      devMembersAlert.classList.add('wa-hidden');
      await loadDevelopers();
      devMembersModal.classList.remove('wa-hidden');
    });
  }
  if (closeDevMembersBtn) {
    closeDevMembersBtn.addEventListener('click', () => devMembersModal.classList.add('wa-hidden'));
  }
  if (devAddMemberForm) {
    devAddMemberForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      devMembersAlert.classList.add('wa-hidden');
      const name = devNewMemberInput.value.trim();
      const email = document.getElementById('devNewEmailInput')?.value.trim() || '';
      const password = document.getElementById('devNewPasswordInput')?.value || '';
      if (!name) return;
      const res = await fetch('/api/developer/members', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        devMembersAlert.textContent = data.error || 'Failed to add Tech Support.';
        devMembersAlert.classList.remove('wa-hidden');
        return;
      }
      devNewMemberInput.value = '';
      const em = document.getElementById('devNewEmailInput');
      const pw = document.getElementById('devNewPasswordInput');
      if (em) em.value = '';
      if (pw) pw.value = '';
      developerMembers = data.members || [];
      renderDevMembersModal();
      renderDevAssignOptions();
      renderDevFilterPopover();
    });
  }

  if (devTimelineBtn) {
    devTimelineBtn.addEventListener('click', async () => {
      devTimelineModal.classList.remove('wa-hidden');
      await loadDevTimeline();
    });
  }
  if (closeDevTimelineBtn) {
    closeDevTimelineBtn.addEventListener('click', () => devTimelineModal.classList.add('wa-hidden'));
  }
  if (devTimelineFilterSelect) {
    devTimelineFilterSelect.addEventListener('change', renderDevTimeline);
  }
  if (devTimelineKeyBtn && devTimelineAllBtn) {
    devTimelineKeyBtn.addEventListener('click', () => {
      timelineMode = 'key';
      devTimelineKeyBtn.style.background = '#2563eb';
      devTimelineKeyBtn.style.color = '#fff';
      devTimelineAllBtn.style.background = '#f1f5f9';
      devTimelineAllBtn.style.color = '#475569';
      renderDevTimeline();
    });
    devTimelineAllBtn.addEventListener('click', () => {
      timelineMode = 'all';
      devTimelineAllBtn.style.background = '#2563eb';
      devTimelineAllBtn.style.color = '#fff';
      devTimelineKeyBtn.style.background = '#f1f5f9';
      devTimelineKeyBtn.style.color = '#475569';
      renderDevTimeline();
    });
  }
  if (devTimelineRefreshBtn) {
    devTimelineRefreshBtn.addEventListener('click', () => loadDevTimeline());
  }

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
    try {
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
      renderDevFilterPopover();
      renderConversations();
    } catch (err) {
      alert('Failed to notify support: ' + (err.message || 'Unknown error'));
    }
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
          if (me?.role === 'developer') enterDashboard(saved, me.developer);
        }
      })
      .catch(() => {});
  }
})();
