(() => {
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const IS_SUPPORT_PAGE = cleanPath.endsWith('/support');
  const ADMIN_TOKEN_KEY = IS_SUPPORT_PAGE ? 'wa_support_member_token' : 'wa_support_admin_token';

  if (IS_SUPPORT_PAGE) {
    document.title = 'Dikshi Technologies — Support Team Desk';
    const heading = document.querySelector('#adminLoginView h2');
    if (heading) heading.textContent = 'Dikshi Support Team Login';
    const emailLabel = document.querySelector('label[for="adminEmail"]');
    if (emailLabel) emailLabel.textContent = 'Support Team Email';
    const sub = document.querySelector('#adminLoginView p');
    if (sub) sub.textContent = 'Sign in with your Support Team email and password.';
  } else {
    document.title = 'Dikshi Technologies — Master Admin Portal';
    const heading = document.querySelector('#adminLoginView h2');
    if (heading) heading.textContent = 'Dikshi Master Admin Login';
    const emailLabel = document.querySelector('label[for="adminEmail"]');
    if (emailLabel) emailLabel.textContent = 'Admin Email';
  }

  const adminLoginView = document.getElementById('adminLoginView');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminEmailInput = document.getElementById('adminEmail');
  const adminPasswordInput = document.getElementById('adminPassword');
  const adminLoginError = document.getElementById('adminLoginError');
  const adminLoginBtn = document.getElementById('adminLoginBtn');

  const adminApp = document.getElementById('adminApp');
  const adminTitleText = document.getElementById('adminTitleText');
  const adminIdentity = document.getElementById('adminIdentity');
  const adminEditProfileBtn = document.getElementById('adminEditProfileBtn');
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');
  const adminProfileModal = document.getElementById('adminProfileModal');
  const adminProfileForm = document.getElementById('adminProfileForm');
  const adminProfileAlert = document.getElementById('adminProfileAlert');
  const editAdminName = document.getElementById('editAdminName');
  const editAdminEmail = document.getElementById('editAdminEmail');
  const editAdminPassword = document.getElementById('editAdminPassword');
  const adminRailAvatarImg = document.getElementById('adminRailAvatarImg');
  const editAdminAvatarPreview = document.getElementById('editAdminAvatarPreview');
  const editAdminAvatarFile = document.getElementById('editAdminAvatarFile');
  const chooseAdminAvatarBtn = document.getElementById('chooseAdminAvatarBtn');
  const removeAdminAvatarBtn = document.getElementById('removeAdminAvatarBtn');
  const closeAdminProfileBtn = document.getElementById('closeAdminProfileBtn');
  const cancelAdminProfileBtn = document.getElementById('cancelAdminProfileBtn');
  const saveAdminProfileBtn = document.getElementById('saveAdminProfileBtn');
  const searchInput = document.getElementById('searchInput');
  const railMemberFilterBtn = document.getElementById('railMemberFilterBtn');
  const railMemberFilterMenu = document.getElementById('railMemberFilterMenu');
  let selectedMemberFilter = 'all';
  const statusFilterSelect = document.getElementById('statusFilterSelect');
  const allFilterChip = document.getElementById('allFilterChip');
  const unreadFilterChip = document.getElementById('unreadFilterChip');
  const statusChatSelect = document.getElementById('statusChatSelect');
  const quickRepliesBtn = document.getElementById('quickRepliesBtn');
  const quickRepliesMenu = document.getElementById('quickRepliesMenu');
  const railUnreadBadge = document.getElementById('railUnreadBadge');
  const railChatsBtn = document.getElementById('railChatsBtn');
  const railTeamBtn = document.getElementById('railTeamBtn');
  const railHistoryBtn = document.getElementById('railHistoryBtn');
  const activityDashboardModal = document.getElementById('activityDashboardModal');
  const closeActivityModalBtn = document.getElementById('closeActivityModalBtn');
  const doneActivityModalBtn = document.getElementById('doneActivityModalBtn');
  const actStatTotal = document.getElementById('actStatTotal');
  const actStatActive = document.getElementById('actStatActive');
  const actStatResolved = document.getElementById('actStatResolved');
  const actStatUnassigned = document.getElementById('actStatUnassigned');
  const actCustomerFilter = document.getElementById('actCustomerFilter');
  const actTypeFilter = document.getElementById('actTypeFilter');
  const actMemberFilter = document.getElementById('actMemberFilter');
  const activityTimelineList = document.getElementById('activityTimelineList');
  const adminSidebar = document.getElementById('adminSidebar');
  const sidebarResizer = document.getElementById('sidebarResizer');
  const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
  const emptyUnreadBtn = document.getElementById('emptyUnreadBtn');
  const shortcutTeamBtn = document.getElementById('shortcutTeamBtn');
  const shortcutProfileBtn = document.getElementById('shortcutProfileBtn');
  const assignChatSelect = document.getElementById('assignChatSelect');
  const teamMembersModal = document.getElementById('teamMembersModal');
  const teamMembersError = document.getElementById('teamMembersError');
  const addMemberForm = document.getElementById('addMemberForm');
  const newMemberNameInput = document.getElementById('newMemberNameInput');
  const addMemberBtn = document.getElementById('addMemberBtn');
  const teamMembersList = document.getElementById('teamMembersList');
  const closeTeamModalBtn = document.getElementById('closeTeamModalBtn');
  const cancelTeamModalBtn = document.getElementById('cancelTeamModalBtn');
  const convList = document.getElementById('convList');

  const emptyState = document.getElementById('emptyState');
  const activeChatWrap = document.getElementById('activeChatWrap');
  const mobileBackBtn = document.getElementById('mobileBackBtn');
  const activeAvatarText = document.getElementById('activeAvatarText');
  const activeOnlineDot = document.getElementById('activeOnlineDot');
  const activeUserName = document.getElementById('activeUserName');
  const activeUserSub = document.getElementById('activeUserSub');
  const activeContactTrigger = document.getElementById('activeContactTrigger');
  const viewContactInfoBtn = document.getElementById('viewContactInfoBtn');
  const menuContactInfoBtn = document.getElementById('menuContactInfoBtn');
  const adminChatSearchBtn = document.getElementById('adminChatSearchBtn');
  const adminChatSearchBar = document.getElementById('adminChatSearchBar');
  const adminChatSearchInput = document.getElementById('adminChatSearchInput');
  const adminChatSearchCount = document.getElementById('adminChatSearchCount');
  const adminChatSearchClose = document.getElementById('adminChatSearchClose');
  const adminChatMenuBtn = document.getElementById('adminChatMenuBtn');
  const adminChatDropdown = document.getElementById('adminChatDropdown');
  const menuSearchChatBtn = document.getElementById('menuSearchChatBtn');
  const menuSetReminderBtn = document.getElementById('menuSetReminderBtn');
  const menuExportAdminChatBtn = document.getElementById('menuExportAdminChatBtn');
  const menuCloseAdminChatBtn = document.getElementById('menuCloseAdminChatBtn');
  const deleteChatBtn = document.getElementById('deleteChatBtn');
  const adminMessagesList = document.getElementById('adminMessagesList');
  const adminComposerForm = document.getElementById('adminComposerForm');
  const adminMessageInput = document.getElementById('adminMessageInput');
  const adminFileInput = document.getElementById('adminFileInput');
  const adminAttachBtn = document.getElementById('adminAttachBtn');
  const adminCameraBtn = document.getElementById('adminCameraBtn');
  const adminRecordBtn = document.getElementById('adminRecordBtn');
  const adminRecordingBar = document.getElementById('adminRecordingBar');
  const adminRecTimer = document.getElementById('adminRecTimer');
  const adminRecCancel = document.getElementById('adminRecCancel');
  const adminRecSend = document.getElementById('adminRecSend');

  let socket = null;
  let token = null;
  let currentAdmin = null;
  let conversations = [];
  let teamMembers = [];
  let quickFilter = 'all';
  let activeUserId = null;
  let renderedMsgIds = new Set();
  let typingTimer = null;
  const typingUsers = new Set();

  function normalizeCustomerAvatarUrl(rawUrl) {
    const val = String(rawUrl || '').trim();
    if (!val) return '';
    if (/^https:\/\/app\.dikshitech\.com\/uploads\//i.test(val)) {
      return val.replace(/^https:\/\/app\.dikshitech\.com\/uploads\//i, 'https://app.dikshitech.com/reacttest/uploads/');
    }
    return val;
  }

  function stripCompCode(shop) {
    return String(shop || '').replace(/\s*\([^)]+\)\s*$/, '').trim();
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
    if (status === 'read') return '<span class="wa-ticks read">✓✓</span>';
    if (status === 'delivered') return '<span class="wa-ticks">✓✓</span>';
    return '<span class="wa-ticks">✓</span>';
  }

  function renderConversations() {
    const totalUnread = conversations.reduce((sum, c) => sum + (Number(c.unread_count) || 0), 0);
    if (allFilterChip) {
      allFilterChip.textContent = 'All';
    }
    if (unreadFilterChip) {
      unreadFilterChip.textContent = totalUnread > 0 ? `Unread ${totalUnread}` : 'Unread';
    }
    if (railUnreadBadge) {
      railUnreadBadge.textContent = String(totalUnread);
      railUnreadBadge.classList.toggle('wa-hidden', totalUnread === 0);
    }
    const adminReqCount = conversations.filter((c) => Number(c.escalated_to_admin) === 1).length;
    const adminReqChip = document.getElementById('adminReqFilterChip');
    if (adminReqChip) {
      adminReqChip.textContent = adminReqCount > 0 ? `Admin ${adminReqCount}` : 'Admin';
    }
    window.updateAppBadge?.(totalUnread);

    const emptyUnreadText = document.getElementById('emptyUnreadBtnText');
    if (emptyUnreadText) emptyUnreadText.textContent = totalUnread > 0 ? `View Unread Chats (${totalUnread})` : 'View Unread Chats';
    const statTotal = document.getElementById('emptyStatTotal');
    const statRes = document.getElementById('emptyStatResolved');
    const statPen = document.getElementById('emptyStatPending');
    const statUna = document.getElementById('emptyStatUnassigned');
    if (statTotal) statTotal.textContent = `${conversations.length} Total Chats`;
    if (statRes) statRes.textContent = `${conversations.filter((c) => c.chat_status === 'resolved').length} Resolved`;
    if (statPen) statPen.textContent = `${conversations.filter((c) => c.chat_status !== 'resolved').length} Pending / Open`;
    if (statUna) statUna.textContent = `${conversations.filter((c) => !c.assigned_to).length} Unassigned`;
    const roleBadge = document.getElementById('emptyProfileRoleBadge');
    if (roleBadge) roleBadge.textContent = IS_SUPPORT_PAGE ? (currentAdmin?.name || 'Support') : 'CEO';
    document.title = IS_SUPPORT_PAGE
      ? 'Dikshi Technologies — Support Team Desk'
      : 'Dikshi Technologies — Master Admin Portal';

    const q = searchInput.value.trim().toLowerCase();
    const filterAssignee = selectedMemberFilter;
    const filterStatus = statusFilterSelect ? statusFilterSelect.value : 'all';

    const filtered = conversations.filter((c) => {
      if (IS_SUPPORT_PAGE && currentAdmin && c.assigned_to && c.assigned_to !== currentAdmin.name) {
        return false;
      }
      if (quickFilter === 'unread' && !(c.unread_count > 0)) return false;
      if (quickFilter === 'pending' && c.chat_status !== 'pending') return false;
      if (quickFilter === 'needs_admin' && Number(c.escalated_to_admin) !== 1) return false;
      if (filterStatus === 'unassigned' && c.assigned_to) return false;
      if (filterStatus === 'open' && (c.chat_status || 'open') !== 'open') return false;
      if (filterStatus === 'pending' && c.chat_status !== 'pending') return false;
      if (filterStatus === 'needs_admin' && Number(c.escalated_to_admin) !== 1) return false;
      if (filterStatus === 'resolved' && c.chat_status !== 'resolved') return false;
      if (filterAssignee === 'unassigned' && c.assigned_to) return false;
      if (filterAssignee !== 'all' && filterAssignee !== 'unassigned' && c.assigned_to !== filterAssignee) {
        return false;
      }
      if (!q) return true;
      return (
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.shop_name || '').toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q) ||
        String(c.location || '').toLowerCase().includes(q) ||
        String(c.assigned_to || '').toLowerCase().includes(q)
      );
    });

    convList.innerHTML = '';
    if (filtered.length === 0) {
      convList.innerHTML = '<div style="padding:20px;text-align:center;color:#667781;font-size:13px;">No customer chats yet.</div>';
      return;
    }

    filtered.forEach((c, idx) => {
      const item = document.createElement('div');
      item.className = `wa-conv-item rb-spotlight ${c.user_id === activeUserId ? 'active' : ''} ${c.unread_count > 0 ? 'has-unread' : ''}`;
      item.style.animationDelay = `${Math.min(idx, 10) * 30}ms`;
      item.style.flexDirection = 'column';
      item.style.alignItems = 'stretch';
      item.style.gap = '6px';
      item.addEventListener('click', () => handleConversationClick(c));

      const avatar = document.createElement('div');
      avatar.className = 'wa-avatar';
      if (c.avatar_url) {
        const img = document.createElement('img');
        img.src = normalizeCustomerAvatarUrl(c.avatar_url);
        img.alt = c.name;
        img.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;';
        img.onerror = () => {
          avatar.textContent = initials(c.name);
        };
        avatar.appendChild(img);
      } else {
        avatar.textContent = initials(c.name);
      }
      const dot = document.createElement('span');
      dot.className = `wa-dot ${c.online ? 'online' : ''}`;
      avatar.appendChild(dot);

      const info = document.createElement('div');
      info.className = 'wa-conv-info';

      const top = document.createElement('div');
      top.className = 'wa-conv-top';
      const nameEl = document.createElement('span');
      nameEl.className = 'wa-conv-name';
      nameEl.textContent = c.name;
      const timeEl = document.createElement('span');
      timeEl.className = 'wa-conv-time';
      timeEl.dataset.rawTime = c.last_message_at || '';
      timeEl.textContent = formatTime(c.last_message_at);
      top.append(nameEl, timeEl);

      const shopOrTyping = document.createElement('div');
      shopOrTyping.className = 'wa-conv-email';
      shopOrTyping.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;';
      if (typingUsers.has(c.user_id)) {
        shopOrTyping.textContent = 'typing...';
        shopOrTyping.style.color = '#1d6ce0';
        shopOrTyping.style.fontStyle = 'italic';
      } else {
        shopOrTyping.textContent = stripCompCode(c.shop_name);
      }

      const bottom = document.createElement('div');
      bottom.className = 'wa-conv-bottom';
      bottom.style.cssText = 'display:flex;flex-direction:column;align-items:stretch;gap:5px;margin-top:6px;width:100%;';

      const rowTeams = document.createElement('div');
      rowTeams.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:5px;width:100%;';

      const handledMembers = Array.isArray(c.handled_members) ? c.handled_members : [];
      const assignPill = document.createElement('span');
      assignPill.className = `wa-assigned-pill ${c.assigned_to ? '' : 'unassigned'}`;
      assignPill.textContent = c.assigned_to ? `Support: ${c.assigned_to}` : 'Unassigned';
      if (handledMembers.length > 0) {
        assignPill.title = `Handled by: ${handledMembers.join(', ')}`;
      }
      rowTeams.appendChild(assignPill);

      if (Number(c.escalated_to_dev) === 1) {
        const devPill = document.createElement('span');
        devPill.style.cssText = 'font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:6px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;';
        devPill.textContent = c.assigned_dev ? `Tech Support: ${c.assigned_dev}` : 'Tech Support: Open';
        if (c.escalation_note) devPill.title = `Escalated: ${c.escalation_note}`;
        rowTeams.appendChild(devPill);
      } else if (c.dev_done_note && c.chat_status !== 'resolved') {
        const devDone = document.createElement('span');
        devDone.style.cssText = 'font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:6px;background:#dcfce7;color:#15803d;border:1px solid #bbf7d0;';
        devDone.textContent = c.assigned_dev ? `Tech Support: ${c.assigned_dev} ✓` : 'Dev Done ✓';
        devDone.title = c.dev_done_note;
        rowTeams.appendChild(devDone);
      }

      if (Number(c.escalated_to_hw) === 1) {
        const hwPill = document.createElement('span');
        hwPill.style.cssText = 'font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:6px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;';
        hwPill.textContent = c.assigned_hw ? `Field: ${c.assigned_hw}` : 'Field: Open';
        if (c.hw_note) hwPill.title = `Field Request: ${c.hw_note}`;
        rowTeams.appendChild(hwPill);
      } else if (c.hw_done_note && c.chat_status !== 'resolved') {
        const hwDone = document.createElement('span');
        hwDone.style.cssText = 'font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:6px;background:#dcfce7;color:#15803d;border:1px solid #bbf7d0;';
        hwDone.textContent = c.assigned_hw ? `Field: ${c.assigned_hw} ✓` : 'Field Done ✓';
        hwDone.title = c.hw_done_note;
        rowTeams.appendChild(hwDone);
      }

      if (Number(c.escalated_to_admin) === 1) {
        const admPill = document.createElement('span');
        admPill.style.cssText = 'font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:6px;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;';
        admPill.textContent = 'With Admin';
        if (c.admin_note) admPill.title = `Needs Admin: ${c.admin_note}`;
        rowTeams.appendChild(admPill);
      } else if (c.admin_done_note && c.chat_status !== 'resolved') {
        const admDone = document.createElement('span');
        admDone.style.cssText = 'font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:6px;background:#dcfce7;color:#15803d;border:1px solid #bbf7d0;';
        admDone.textContent = 'Admin Solved ✓';
        admDone.title = c.admin_done_note;
        rowTeams.appendChild(admDone);
      }

      const stVal = c.chat_status || 'open';
      if (stVal !== 'open') {
        const stPill = document.createElement('span');
        stPill.className = `wa-status-pill wa-status-${stVal}`;
        stPill.textContent = stVal.charAt(0).toUpperCase() + stVal.slice(1);
        rowTeams.appendChild(stPill);
      }

      if (c.unread_count > 0) {
        const badge = document.createElement('span');
        badge.className = 'wa-unread-badge';
        badge.style.marginLeft = 'auto';
        badge.textContent = String(c.unread_count);
        rowTeams.appendChild(badge);
      }

      bottom.appendChild(rowTeams);

      info.append(top, shopOrTyping);
      const headerRow = document.createElement('div');
      headerRow.style.cssText = 'display:flex;align-items:center;gap:12px;width:100%;min-width:0;';
      headerRow.append(avatar, info);

      item.innerHTML = '';
      item.append(headerRow, bottom);
      convList.appendChild(item);
    });
  }

  function updateStatusSelectStyle(status) {
    if (!statusChatSelect) return;
    if (status === 'resolved') {
      statusChatSelect.style.background = '#dcfce7';
      statusChatSelect.style.borderColor = '#bbf7d0';
      statusChatSelect.style.color = '#15803d';
    } else if (status === 'pending') {
      statusChatSelect.style.background = '#fef3c7';
      statusChatSelect.style.borderColor = '#fde68a';
      statusChatSelect.style.color = '#b45309';
    } else {
      statusChatSelect.style.background = '#eff6ff';
      statusChatSelect.style.borderColor = '#bfdbfe';
      statusChatSelect.style.color = '#1d4ed8';
    }
  }

  function renderDesktopCustomerInfo(conv) {
    if (!conv) return;
    const dciAvatarBox = document.getElementById('dciAvatarBox');
    const dciName = document.getElementById('dciName');
    const dciShop = document.getElementById('dciShop');
    const dciSupport = document.getElementById('dciSupport');
    const dciPhone = document.getElementById('dciPhone');
    const dciCompCodeRow = document.getElementById('dciCompCodeRow');
    const dciCompCode = document.getElementById('dciCompCode');
    const dciLocRow = document.getElementById('dciLocRow');
    const dciLocation = document.getElementById('dciLocation');
    const dciQuery = document.getElementById('dciQuery');
    const dciTeam = document.getElementById('dciTeam');
    const dciDevNote = document.getElementById('dciDevNote');
    const dciHwNote = document.getElementById('dciHwNote');
    const dciAdminNote = document.getElementById('dciAdminNote');
    if (!dciName) return;

    if (dciAvatarBox) {
      if (conv.avatar_url) {
        dciAvatarBox.innerHTML = '';
        const img = document.createElement('img');
        img.src = normalizeCustomerAvatarUrl(conv.avatar_url);
        img.alt = '';
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;';
        img.onerror = () => {
          dciAvatarBox.textContent = initials(conv.name);
        };
        dciAvatarBox.appendChild(img);
      } else {
        dciAvatarBox.textContent = initials(conv.name);
      }
    }
    dciName.textContent = conv.name || '—';
    const rawShop = String(conv.shop_name || '').trim();
    const trailingCodeMatch = rawShop.match(/\s*\(([^)]+)\)\s*$/);
    const extractedCode = trailingCodeMatch ? trailingCodeMatch[1].trim() : '';
    const displayShop = trailingCodeMatch ? rawShop.replace(/\s*\([^)]+\)\s*$/, '').trim() : rawShop;
    const displayCompCode = String(conv.comp_code || extractedCode || '').trim();
    if (dciShop) dciShop.textContent = displayShop || 'Customer';
    if (dciSupport) dciSupport.textContent = conv.assigned_to || 'Unassigned';
    if (dciPhone) dciPhone.innerHTML = conv.phone ? `<a href="tel:${conv.phone}" style="color:#2563eb;text-decoration:none;">${conv.phone}</a>` : '—';
    if (dciCompCodeRow && dciCompCode) {
      dciCompCodeRow.style.display = displayCompCode ? '' : 'none';
      dciCompCode.textContent = displayCompCode || '—';
    }
    if (dciLocRow && dciLocation) {
      dciLocRow.style.display = conv.location ? '' : 'none';
      dciLocation.textContent = conv.location || '';
    }
    if (dciQuery) dciQuery.textContent = conv.customer_query || 'No query summary yet';
    if (dciTeam) {
      const parts = [];
      if (conv.assigned_to) parts.push(`Support: ${conv.assigned_to}`);
      if (Number(conv.escalated_to_dev) === 1) parts.push(`Tech Support: ${conv.assigned_dev || 'Open'}`);
      if (Number(conv.escalated_to_hw) === 1) parts.push(`Field: ${conv.assigned_hw || 'Open'}`);
      if (Number(conv.escalated_to_admin) === 1) parts.push('Admin Requested');
      dciTeam.textContent = parts.length ? parts.join(' • ') : 'Not assigned yet';
    }
    const isResolved = (conv.chat_status || 'open') === 'resolved';
    if (dciDevNote) {
      const devNote = (isResolved || Number(conv.escalated_to_dev) === 1) ? '' : (conv.dev_done_note || '');
      dciDevNote.textContent = devNote || '—';
    }
    if (dciHwNote) {
      const hwNote = (isResolved || Number(conv.escalated_to_hw) === 1) ? '' : (conv.hw_done_note || '');
      dciHwNote.textContent = hwNote || '—';
    }
    if (dciAdminNote) {
      const admNote = (isResolved || Number(conv.escalated_to_admin) === 1) ? '' : (conv.admin_done_note || '');
      dciAdminNote.textContent = admNote || '—';
    }
  }

  function updateActiveHeader(conv) {
    if (!conv) return;
    if (conv.avatar_url) {
      activeAvatarText.innerHTML = '';
      const img = document.createElement('img');
      img.src = normalizeCustomerAvatarUrl(conv.avatar_url);
      img.alt = '';
      img.style.cssText = 'width:40px;height:40px;border-radius:50%;object-fit:cover;display:block;';
      img.onerror = () => {
        activeAvatarText.textContent = initials(conv.name);
      };
      activeAvatarText.appendChild(img);
    } else {
      activeAvatarText.textContent = initials(conv.name);
    }
    activeOnlineDot.className = `wa-dot ${conv.online ? 'online' : ''}`;
    activeUserName.textContent = stripCompCode(conv.shop_name) ? `${conv.name} • ${stripCompCode(conv.shop_name)}` : conv.name;
    if (adminMessageInput) {
      const firstName = (conv.name || 'customer').split(' ')[0];
      adminMessageInput.placeholder = 'Message';
    }

    if (typingUsers.has(conv.user_id)) {
      activeUserSub.textContent = 'typing...';
      activeUserSub.style.color = '#2563eb';
    } else if (conv.online) {
      activeUserSub.textContent = 'Active now';
      activeUserSub.style.color = '#16a34a';
    } else {
      activeUserSub.textContent = 'Offline';
      activeUserSub.style.color = 'var(--wa-muted)';
    }
    updateStatusSelectStyle(conv.chat_status || 'open');
    renderDesktopCustomerInfo(conv);
    if (typeof window.syncTopbarPills === 'function') window.syncTopbarPills();
  }

  function renderMessageBubble(row, msg) {
    const ownSenderName = IS_SUPPORT_PAGE ? currentAdmin?.name : 'Admin';
    const isOut = msg.sender_role === 'admin' && Boolean(ownSenderName) && msg.sender_name === ownSenderName;
    row.className = `wa-msg-row ${isOut ? 'out' : 'in'} ${msg.sender_role === 'bot' ? 'bot' : ''}`;
    row.innerHTML = '';

    const bubble = document.createElement('div');
    bubble.className = 'wa-bubble';
    const activeConv = conversations.find((c) => c.user_id === activeUserId);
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
      const senderName = msg.sender_name || 'Support Team';
      const rawTeam = msg.sender_team || '';
      const team = /^developer$/i.test(rawTeam) ? 'Tech Support' : rawTeam;
      extLabel = senderName === 'Admin'
        ? 'Admin'
        : (team && team !== senderName ? `${team} • ${senderName}` : senderName);
      avatarRole = extLabel === 'Admin'
        ? 'Admin'
        : (extLabel.startsWith('Developer •') || extLabel.startsWith('Tech Support •') ? 'Tech Support' : (extLabel.startsWith('Field •') ? 'Field Service' : 'Support Team'));
      if (!isOut && !msg.deleted_for_everyone) bubble.appendChild(window.ChatMedia.createSenderTag(extLabel));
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

    if (!isOut && msg.sender_role === 'user') {
      const custName = activeConv?.name || 'Customer';
      row.classList.add('has-ext-avatar');
      row.appendChild(window.ChatMedia.createExternalAvatar(custName, activeConv?.avatar_url || ''));
      row.appendChild(bubble);
    } else {
      if (!isOut && avatarRole) {
        row.classList.add('has-ext-avatar');
        row.appendChild(window.ChatMedia.createExternalAvatar(avatarRole));
      }
      row.appendChild(bubble);
    }
  }

  function appendMessage(msg) {
    if (window.ChatMedia?.isMessageHiddenForMe?.(msg)) return;
    if (renderedMsgIds.has(msg.id)) return;
    renderedMsgIds.add(msg.id);

    window.ChatMedia.maybeAppendDateDivider(adminMessagesList, msg.created_at);
    const row = document.createElement('div');
    row.dataset.msgId = msg.id;
    renderMessageBubble(row, msg);
    adminMessagesList.appendChild(row);
    adminMessagesList.scrollTop = adminMessagesList.scrollHeight;
  }

  function updateDeletedMessage(msg) {
    const row = adminMessagesList.querySelector(`[data-msg-id="${msg.id}"]`);
    if (row) renderMessageBubble(row, msg);
    const conv = conversations.find((c) => c.user_id === msg.user_id);
    if (conv) {
      loadConversations();
    }
  }

  function showMainWorkspace(view) {
    teamMembersModal?.classList.add('wa-hidden');
    activityDashboardModal?.classList.add('wa-hidden');
    emptyState?.classList.add('wa-hidden');
    activeChatWrap?.classList.add('wa-hidden');

    railChatsBtn?.classList.toggle('active', view === 'chats');
    railTeamBtn?.classList.toggle('active', view === 'teams');
    railHistoryBtn?.classList.toggle('active', view === 'activity');

    if (view === 'teams') {
      adminApp.classList.add('chat-open');
      teamMembersModal?.classList.remove('wa-hidden');
    } else if (view === 'activity') {
      adminApp.classList.add('chat-open');
      activityDashboardModal?.classList.remove('wa-hidden');
    } else if (activeUserId) {
      activeChatWrap?.classList.remove('wa-hidden');
    } else {
      adminApp.classList.remove('chat-open');
      emptyState?.classList.remove('wa-hidden');
    }
  }

  document.addEventListener('wa:workspace-page-open', () => {
    activeUserId = null;
    showMainWorkspace('chats');
  });

  async function openConversation(userId) {
    activeUserId = userId;
    adminApp.classList.add('chat-open');
    showMainWorkspace('chats');

    const res = await fetch(`/api/admin/conversations/${userId}/messages`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;

    const data = await res.json();
    const conv = conversations.find((c) => c.user_id === userId);
    if (conv) {
      conv.unread_count = 0;
      conv.online = data.user.online;
      conv.phone = data.user.phone || '';
      conv.shop_name = data.user.shop_name || '';
      conv.location = data.user.location || '';
      conv.avatar_url = data.user.avatar_url || '';
      conv.assigned_to = data.user.assigned_to || '';
      conv.chat_status = data.user.chat_status || 'open';
      conv.escalated_to_dev = Number(data.user.escalated_to_dev || 0);
      conv.assigned_dev = data.user.assigned_dev || '';
      conv.escalation_note = data.user.escalation_note || '';
      conv.dev_done_note = data.user.dev_done_note || '';
      conv.escalated_to_hw = Number(data.user.escalated_to_hw || 0);
      conv.assigned_hw = data.user.assigned_hw || '';
      conv.hw_note = data.user.hw_note || '';
      conv.hw_done_note = data.user.hw_done_note || '';
      conv.escalated_to_admin = Number(data.user.escalated_to_admin || 0);
      conv.admin_note = data.user.admin_note || '';
      conv.admin_done_note = data.user.admin_done_note || '';
      conv.customer_query = data.user.customer_query || '';
      assignChatSelect.value = conv.assigned_to;
      if (statusChatSelect) statusChatSelect.value = conv.chat_status;
      updateEscalateButton(conv);
      updateHardwareButton(conv);
      updateAdminEscalateButton(conv);
      updateQueryButton(conv);
      updateActiveHeader(conv);
    }

    renderConversations();
    adminMessagesList.innerHTML = '';
    delete adminMessagesList.dataset.lastDateLabel;
    renderedMsgIds = new Set();
    data.messages.forEach(appendMessage);
    adminMessageInput.focus();
  }

  async function loadConversations() {
    const res = await fetch('/api/admin/conversations', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      logout();
      return;
    }
    const data = await res.json();
    conversations = data.conversations || [];
    renderConversations();
  }

  async function syncAdminState() {
    if (!token || adminApp.classList.contains('wa-hidden')) return;
    await loadConversations().catch(() => {});
    if (activeUserId) {
      try {
        const msgUrl = isAdminActivelyViewingChat(activeUserId)
          ? `/api/admin/conversations/${activeUserId}/messages`
          : `/api/admin/conversations/${activeUserId}/messages?peek=1`;
        const data = await api(msgUrl);
        data.messages.forEach((msg) => {
          if (!renderedMsgIds.has(msg.id)) {
            appendMessage(msg);
          } else if (msg.sender_role === 'admin') {
            const row = adminMessagesList.querySelector(`[data-msg-id="${msg.id}"]`);
            const tickEl = row?.querySelector('.wa-ticks');
            if (tickEl && tickEl.dataset.status !== msg.status && window.renderWaTicks) {
              tickEl.outerHTML = window.renderWaTicks(msg.status);
            }
          }
        });
      } catch {}
    }
  }

  function isAdminActivelyViewingChat(userId) {
    if (!userId || activeUserId !== userId || document.hidden) return false;
    if (adminApp?.classList.contains('history-open')) return false;
    if (document.querySelector('.wa-workspace-page')) return false;
    if (window.innerWidth <= 1024 && !adminApp?.classList.contains('chat-open')) return false;
    return true;
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (isAdminActivelyViewingChat(activeUserId) && socket?.connected) {
        const activeConv = conversations.find((c) => c.user_id === activeUserId);
        if (activeConv && activeConv.unread_count > 0) {
          activeConv.unread_count = 0;
          renderConversations();
        }
        socket.emit('admin:mark_read', { userId: activeUserId });
      }
      syncAdminState();
    }
  });

  document.addEventListener('wa:workspace-page-close', () => {
    if (isAdminActivelyViewingChat(activeUserId) && socket?.connected) {
      const activeConv = conversations.find((c) => c.user_id === activeUserId);
      if (activeConv && activeConv.unread_count > 0) {
        activeConv.unread_count = 0;
        renderConversations();
      }
      socket.emit('admin:mark_read', { userId: activeUserId });
    }
  });

  let adminSyncInFlight = false;
  async function reconcileAdminState() {
    if (adminSyncInFlight || document.hidden || !token || adminApp.classList.contains('wa-hidden')) return;
    adminSyncInFlight = true;
    try {
      await syncAdminState();
    } finally {
      adminSyncInFlight = false;
    }
  }

  // Socket events provide instant updates. This small fallback repairs state after
  // reconnects, sleeping tabs, or an event missed by the browser.
  window.setInterval(reconcileAdminState, 5000);

  function connectSocket() {
    if (socket) socket.disconnect();
    let hasConnectedOnce = false;
    socket = io({ auth: { token }, reconnection: true, reconnectionDelay: 1000 });

    socket.on('connect', () => {
      if (hasConnectedOnce) {
        syncAdminState();
      }
      hasConnectedOnce = true;
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && token && !adminApp.classList.contains('wa-hidden')) {
        syncAdminState();
      }
    });

    socket.on('admin:new_user_message', ({ user, message }) => {
      let conv = conversations.find((c) => c.user_id === user.id);
      if (!conv) {
        conv = {
          user_id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone || '',
          shop_name: user.shop_name || '',
          comp_code: user.comp_code || '',
          assigned_to: user.assigned_to || '',
          chat_status: user.chat_status || 'open',
          online: true,
          unread_count: 0,
        };
        conversations.unshift(conv);
      } else {
        conv.phone = user.phone || conv.phone;
        conv.shop_name = user.shop_name || conv.shop_name;
        conv.comp_code = user.comp_code || conv.comp_code || '';
        if (user.assigned_to !== undefined) conv.assigned_to = user.assigned_to;
        if (user.chat_status !== undefined) conv.chat_status = user.chat_status;
      }

      conv.last_message = message.body;
      conv.last_sender_role = 'user';
      conv.last_message_at = message.created_at;
      conv.online = true;

      if (activeUserId === user.id) {
        appendMessage(message);
        if (isAdminActivelyViewingChat(user.id)) {
          socket.emit('admin:mark_read', { userId: user.id });
        } else {
          conv.unread_count = (conv.unread_count || 0) + 1;
        }
      } else {
        conv.unread_count = (conv.unread_count || 0) + 1;
      }

      // Move updated conversation to top
      conversations = [conv, ...conversations.filter((c) => c.user_id !== conv.user_id)];
      renderConversations();

      const preview = message.msg_type === 'request'
        ? 'New support request'
        : (message.body || message.file_name || 'New attachment');
      window.ChatMedia.notifyIncoming(`${user.name}${user.shop_name ? ` (${user.shop_name})` : ''}`, preview);
    });

    socket.on('admin:message_sent', ({ userId, message }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.last_message = message.body;
        conv.last_sender_role = 'admin';
        conv.last_message_at = message.created_at;
        if (message.sender_name) {
          const set = new Set(Array.isArray(conv.handled_members) ? conv.handled_members : []);
          set.add(message.sender_name);
          conv.handled_members = [...set];
        }
        conversations = [conv, ...conversations.filter((c) => c.user_id !== conv.user_id)];
        renderConversations();
      }
      if (activeUserId === userId) {
        appendMessage(message);
      }
    });

    socket.on('user:presence', ({ userId, online }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.online = online;
        renderConversations();
        if (activeUserId === userId) {
          updateActiveHeader(conv);
          if (online && window.upgradeWaTicks) {
            window.upgradeWaTicks('#adminMessagesList .wa-msg-row.out .wa-ticks', 'delivered');
          }
        }
      }
    });

    socket.on('user:typing', ({ userId, isTyping }) => {
      if (isTyping) typingUsers.add(userId);
      else typingUsers.delete(userId);
      renderConversations();
      if (activeUserId === userId) {
        const conv = conversations.find((c) => c.user_id === userId);
        updateActiveHeader(conv);
      }
    });

    socket.on('messages:delivered_ack', ({ userId, by }) => {
      if (by === 'user' && activeUserId === userId) {
        if (window.upgradeWaTicks) {
          window.upgradeWaTicks('#adminMessagesList .wa-msg-row.out .wa-ticks', 'delivered');
        }
      }
    });

    socket.on('messages:read_ack', ({ userId, by }) => {
      if (by === 'user' && activeUserId === userId) {
        if (window.upgradeWaTicks) {
          window.upgradeWaTicks('#adminMessagesList .wa-msg-row.out .wa-ticks', 'read');
        } else {
          document.querySelectorAll('#adminMessagesList .wa-msg-row.out .wa-ticks').forEach((el) => {
            el.textContent = '✓✓';
            el.classList.add('read');
          });
        }
      }
    });

    socket.on('message:deleted', (msg) => {
      updateDeletedMessage(msg);
    });

    socket.on('user:profile_updated', (updatedUser) => {
      const conv = conversations.find((c) => c.user_id === updatedUser.id);
      if (conv) {
        conv.name = updatedUser.name;
        conv.shop_name = updatedUser.shop_name;
        conv.phone = updatedUser.phone;
        conv.email = updatedUser.email;
        conv.location = updatedUser.location || '';
        conv.avatar_url = updatedUser.avatar_url || '';
        conv.online = updatedUser.online;
        renderConversations();
        if (activeUserId === updatedUser.id) {
          updateActiveHeader(conv);
          renderDesktopCustomerInfo(conv);
        }
      }
    });

    socket.on('admin:conversation_deleted', ({ userId }) => {
      removeConversationFromUI(userId);
    });

    socket.on('admin:conversation_assigned', ({ userId, assignedTo }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (IS_SUPPORT_PAGE && currentAdmin && assignedTo && assignedTo !== currentAdmin.name) {
        removeConversationFromUI(userId);
        return;
      }
      if (conv) {
        conv.assigned_to = assignedTo;
        renderConversations();
        if (activeUserId === userId) {
          assignChatSelect.value = assignedTo;
        }
      } else if (IS_SUPPORT_PAGE && (!assignedTo || assignedTo === currentAdmin?.name)) {
        loadConversations().catch(() => {});
      }
    });

    socket.on('admin:team_members_updated', ({ members }) => {
      teamMembers = members || [];
      renderTeamSelects();
      if (!teamMembersModal.classList.contains('wa-hidden')) {
        renderTeamMembersModalList();
      }
    });

    socket.on('admin:conversation_status', ({ userId, chatStatus }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.chat_status = chatStatus;
        renderConversations();
        if (activeUserId === userId) {
          if (statusChatSelect) statusChatSelect.value = chatStatus;
          renderDesktopCustomerInfo(conv);
        }
      }
    });

    socket.on('admin:conversation_escalated', ({ userId, escalatedToDev, escalationNote, devDoneNote, assignedDev }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.escalated_to_dev = Number(escalatedToDev || 0);
        conv.escalation_note = escalationNote || '';
        if (devDoneNote !== undefined) conv.dev_done_note = devDoneNote;
        else if (conv.escalated_to_dev === 1) conv.dev_done_note = '';
        if (assignedDev !== undefined) conv.assigned_dev = assignedDev;
        renderConversations();
        if (activeUserId === userId) {
          updateEscalateButton(conv);
          renderDesktopCustomerInfo(conv);
        }
      }
    });

    function showSupportToast(title, body, bg = '#15803d') {
      const toast = document.createElement('div');
      toast.style.cssText = `position:fixed;top:18px;right:18px;z-index:2000;background:${bg};color:#fff;padding:12px 16px;border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,0.22);max-width:340px;font-size:13px;line-height:1.4;`;
      toast.innerHTML = `<div style="font-weight:700;margin-bottom:2px;">${title}</div><div>${body}</div>`;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 7000);
    }

    socket.on('admin:dev_completed', ({ userId, note, actorName }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.escalated_to_dev = 0;
        conv.dev_done_note = note || 'Fixed';
        conv.chat_status = 'pending';
        renderConversations();
        if (activeUserId === userId) {
          updateEscalateButton(conv);
          renderDesktopCustomerInfo(conv);
        }
        showSupportToast(
          `Tech Support Fixed (${actorName || 'Developer'}) — ${conv.name}`,
          `${note} • Ready for Support to mark Resolved`,
          '#15803d'
        );
        window.ChatMedia.notifyIncoming(
          `Dev Done (${actorName || 'Developer'}) — ${conv.name}`,
          `${note} • Ready to mark Resolved`
        );
      }
    });

    socket.on('admin:hw_completed', ({ userId, note, actorName }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.escalated_to_hw = 0;
        conv.hw_done_note = note || 'Completed';
        conv.chat_status = 'pending';
        renderConversations();
        if (activeUserId === userId) {
          updateHardwareButton(conv);
          renderDesktopCustomerInfo(conv);
        }
        showSupportToast(
          `Field Service Done (${actorName || 'Technician'}) — ${conv.name}`,
          `${note} • Ready for Support to mark Resolved`,
          '#2563eb'
        );
        window.ChatMedia.notifyIncoming(
          `Field Service Done (${actorName || 'Technician'}) — ${conv.name}`,
          `${note} • Ready to mark Resolved`
        );
      }
    });

    socket.on('admin:conversation_hardware', ({ userId, escalatedToHw, hwNote, assignedHw }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.escalated_to_hw = Number(escalatedToHw || 0);
        conv.hw_note = hwNote || '';
        if (conv.escalated_to_hw === 1) conv.hw_done_note = '';
        if (assignedHw !== undefined) conv.assigned_hw = assignedHw;
        renderConversations();
        if (activeUserId === userId) {
          updateHardwareButton(conv);
          renderDesktopCustomerInfo(conv);
        }
      }
    });

    socket.on('admin:conversation_query', ({ userId, customerQuery }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.customer_query = customerQuery || '';
        if (activeUserId === userId) {
          updateQueryButton(conv);
          renderDesktopCustomerInfo(conv);
        }
      }
    });

    socket.on('reminders:updated', () => {
      window.StaffReminders?.refresh();
    });

    socket.on('admin:feedback_received', ({ feedback }) => {
      if (!feedback) return;
      if (Number(feedback.user_id) === Number(activeUserId) && adminMessages) {
        adminMessages.querySelectorAll('.wa-request-card').forEach((card) => {
          const title = card.querySelector('.wa-request-title');
          if (title && title.textContent.includes('Feedback Request Sent')) {
            card.innerHTML = `<div class="wa-request-title" style="color:#15803d;">✓ Customer submitted ${feedback.rating}★ feedback</div>`;
          }
        });
      }
      window.ChatMedia?.playNotificationChime?.();
      showSupportToast(
        `⭐ ${feedback.rating}★ Feedback • ${feedback.customer_name || 'Customer'}`,
        `${feedback.quick_tags || ''}${feedback.comment ? ` — "${feedback.comment}"` : ''}` || 'Customer submitted feedback!',
        '#b45309'
      );
    });

    socket.on('admin:conversation_admin', ({ userId, escalatedToAdmin, adminNote, adminDoneNote }) => {
      const conv = conversations.find((c) => c.user_id === userId);
      if (conv) {
        conv.escalated_to_admin = Number(escalatedToAdmin || 0);
        conv.admin_note = adminNote || '';
        if (adminDoneNote !== undefined) conv.admin_done_note = adminDoneNote;
        else if (conv.escalated_to_admin === 1) conv.admin_done_note = '';
        renderConversations();
        if (activeUserId === userId) {
          updateAdminEscalateButton(conv);
          renderDesktopCustomerInfo(conv);
        }
      }
    });

    socket.on('admin:admin_request_alert', ({ customerName, shopName, note, escalatedBy }) => {
      if (currentAdmin?.isMasterAdmin) {
        window.ChatMedia?.playNotificationChime?.();
        showSupportToast(
          `Admin Requested • ${customerName || 'Customer'}${shopName ? ` (${shopName})` : ''}`,
          `${escalatedBy || 'Support'}: ${note || 'Needs Master Admin attention'}`,
          '#2563eb'
        );
      }
    });

    socket.on('admin:dev_reassign_request', ({ customerName, shopName, developerName, reason }) => {
      window.ChatMedia?.playNotificationChime?.();
      showSupportToast(
        `Tech Support Busy • ${customerName || 'Customer'}${shopName ? ` (${shopName})` : ''}`,
        `${developerName || 'Developer'} is busy${reason ? ` (${reason})` : ''} — please reassign another Tech Support.`,
        '#2563eb'
      );
    });

    socket.on('admin:hw_reassign_request', ({ customerName, shopName, techName, reason }) => {
      window.ChatMedia?.playNotificationChime?.();
      showSupportToast(
        `Field Tech Busy • ${customerName || 'Customer'}${shopName ? ` (${shopName})` : ''}`,
        `${techName || 'Field Technician'} is busy${reason ? ` (${reason})` : ''} — please reassign another technician.`,
        '#2563eb'
      );
    });

    socket.on('admin:admin_done_alert', ({ customerName, note }) => {
      if (currentAdmin && currentAdmin.isMasterAdmin === false) {
        window.ChatMedia?.playNotificationChime?.();
        showSupportToast(
          `Master Admin Solved • ${customerName || 'Customer'}`,
          `${note || 'Handled by Admin'} — please review & mark Resolved.`,
          '#059669'
        );
      }
    });
  }

  function renderTeamSelects() {
    const visibleMembers = IS_SUPPORT_PAGE && currentAdmin?.name
      ? [{ name: currentAdmin.name }]
      : teamMembers;
    if (railMemberFilterMenu) {
      if (!['all', 'unassigned', ...visibleMembers.map((m) => m.name)].includes(selectedMemberFilter)) {
        selectedMemberFilter = 'all';
      }
      railMemberFilterMenu.innerHTML = '';
      const opts = [
        { value: 'all', label: IS_SUPPORT_PAGE ? 'Unassigned + Mine' : 'All Chats' },
        { value: 'unassigned', label: 'Unassigned' },
        ...visibleMembers.map((m) => ({ value: m.name, label: m.name })),
      ];
      opts.forEach((o) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wa-header-dropdown-item';
        btn.style.fontWeight = selectedMemberFilter === o.value ? '700' : '500';
        btn.style.color = selectedMemberFilter === o.value ? '#1d6ce0' : '';
        btn.textContent = selectedMemberFilter === o.value ? `✓ ${o.label}` : o.label;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          selectedMemberFilter = o.value;
          railMemberFilterMenu.classList.add('wa-hidden');
          if (railMemberFilterBtn) {
            railMemberFilterBtn.classList.toggle('active', selectedMemberFilter !== 'all');
          }
          renderTeamSelects();
          renderConversations();
        });
        railMemberFilterMenu.appendChild(btn);
      });
    }

    assignChatSelect.innerHTML = '<option value="">Unassigned</option>';
    visibleMembers.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m.name;
      opt.textContent = `Assign: ${m.name}`;
      assignChatSelect.appendChild(opt);
    });

    if (activeUserId) {
      const conv = conversations.find((c) => c.user_id === activeUserId);
      if (conv) assignChatSelect.value = conv.assigned_to || '';
    }
  }

  async function loadTeamMembers() {
    const res = await fetch('/api/admin/team-members', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const data = await res.json();
    teamMembers = data.members || [];
    renderTeamSelects();
  }

  function removeConversationFromUI(userId) {
    conversations = conversations.filter((c) => c.user_id !== userId);
    if (activeUserId === userId) {
      activeUserId = null;
      adminApp.classList.remove('chat-open');
      activeChatWrap.classList.add('wa-hidden');
      emptyState.classList.remove('wa-hidden');
      adminMessagesList.innerHTML = '';
    }
    renderConversations();
  }

  function applyAdminIdentity(adminInfo) {
    if (!adminInfo) return;
    currentAdmin = adminInfo;
    if (adminTitleText) {
      adminTitleText.textContent = IS_SUPPORT_PAGE ? 'Support Team' : 'Master Admin • CEO Dashboard';
    }
    const adminProfileSub = document.getElementById('adminProfileSub');
    if (adminProfileSub) {
      adminProfileSub.textContent = `Profile: ${adminInfo.name || adminInfo.email}`;
      adminProfileSub.classList.remove('wa-hidden');
    }
    if (adminRailAvatarImg) {
      adminRailAvatarImg.src = adminInfo.avatar_url || (IS_SUPPORT_PAGE ? '/images/support-avatar.png' : '/images/admin-avatar.png');
    }
    if (railTeamBtn) {
      railTeamBtn.style.display = adminInfo.isMasterAdmin === false ? 'none' : '';
    }
    const pendingFilterChip = document.getElementById('pendingFilterChip');
    const pendingFilterDivider = document.getElementById('pendingFilterDivider');
    if (pendingFilterChip) {
      pendingFilterChip.classList.toggle('wa-hidden', adminInfo.isMasterAdmin !== false);
    }
    if (pendingFilterDivider) {
      pendingFilterDivider.classList.toggle('wa-hidden', adminInfo.isMasterAdmin !== false);
    }
    const adminReqChip = document.getElementById('adminReqFilterChip');
    if (adminReqChip) {
      adminReqChip.classList.toggle('wa-hidden', adminInfo.isMasterAdmin === false);
    }
    document.getElementById('adminReqFilterDivider')
      ?.classList.toggle('wa-hidden', adminInfo.isMasterAdmin === false);
    if (adminEditProfileBtn) {
      adminEditProfileBtn.style.display = '';
      adminEditProfileBtn.title = IS_SUPPORT_PAGE
        ? `${adminInfo.name || 'Support'} (Support Team Profile)`
        : 'Edit Master Admin Profile';
    }
    if (IS_SUPPORT_PAGE) {
      const supportWelcomeActions = document.getElementById('supportWelcomeActions');
      if (supportWelcomeActions) supportWelcomeActions.hidden = false;
      const emptyTitle = document.getElementById('emptyDeskTitle');
      const emptyDesc = document.getElementById('emptyDeskDesc');
      if (emptyTitle) emptyTitle.textContent = 'Support Desk';
      if (emptyDesc) emptyDesc.textContent = 'Select an unassigned chat on the left to claim it and reply 1-on-1, or escalate to Tech Support / Hardware.';
      if (emptyState) {
        emptyState.style.justifyContent = 'center';
        emptyState.style.padding = '22px 24px 80px';
      }
      const supportWelcomeCard = document.querySelector('#emptyState .rb-spotlight');
      if (supportWelcomeCard) {
        supportWelcomeCard.style.width = '100%';
        supportWelcomeCard.style.maxWidth = '570px';
        supportWelcomeCard.style.alignSelf = 'center';
      }
      if (shortcutTeamBtn) shortcutTeamBtn.style.display = 'none';
      if (shortcutProfileBtn) shortcutProfileBtn.style.display = 'none';
      document.getElementById('shortcutTeamCard')?.style.setProperty('display', 'none');
      document.getElementById('shortcutProfileCard')?.style.setProperty('display', 'none');
      const analyticsCard = document.getElementById('shortcutAnalyticsCard');
      if (analyticsCard) {
        analyticsCard.style.display = 'none';
      }
    } else if (emptyState) {
      emptyState.style.justifyContent = 'center';
      emptyState.style.alignItems = 'center';
      emptyState.style.padding = '24px';
      const adminWelcomeCard = emptyState.querySelector('.rb-spotlight');
      if (adminWelcomeCard) {
        adminWelcomeCard.style.maxWidth = '570px';
        adminWelcomeCard.style.alignSelf = 'center';
      }
      const adminCardsGrid = document.querySelector('.portal-cards-grid');
      if (adminCardsGrid) {
        adminCardsGrid.style.display = 'flex';
        adminCardsGrid.style.justifyContent = 'center';
        adminCardsGrid.style.gap = '24px';
        adminCardsGrid.style.marginTop = '12px';
        adminCardsGrid.querySelectorAll(':scope > div').forEach((card) => {
          const action = card.querySelector(':scope > button, :scope > a');
          const title = card.querySelector(':scope > div > div:first-child > div')?.textContent?.trim() || 'Admin action';
          const icon = card.querySelector(':scope > div > div:first-child > span');
          if (!icon) return;
          card.title = title;
          card.setAttribute('aria-label', title);
          card.style.width = '64px';
          card.style.height = '64px';
          card.style.padding = '0';
          card.style.flex = '0 0 64px';
          card.style.border = '1px solid #e2e8f0';
          card.style.borderRadius = '14px';
          card.style.background = '#ffffff';
          card.style.boxShadow = '0 2px 8px rgba(15, 23, 42, 0.06)';
          card.style.alignItems = 'center';
          card.style.justifyContent = 'center';
          card.style.cursor = action ? 'pointer' : 'default';
          const content = card.querySelector(':scope > div');
          if (content) {
            content.style.margin = '0';
            content.querySelectorAll(':scope > div:not(:first-child)').forEach((el) => { el.style.display = 'none'; });
            content.querySelector(':scope > div:first-child')?.style.setProperty('margin', '0');
            content.querySelector(':scope > div:first-child > div')?.style.setProperty('display', 'none');
          }
          if (action) {
            action.style.display = 'none';
            card.addEventListener('click', () => action.click());
          }
        });
      }
    }
  }

  async function enterDashboard(savedToken, adminInfo) {
    token = savedToken;
    adminLoginView.classList.add('wa-hidden');
    adminApp.classList.remove('wa-hidden');
    applyAdminIdentity(adminInfo);
    await loadTeamMembers();
    await loadConversations();
    connectSocket();
    window.subscribeToWebPush?.(token);
  }

  function logout() {
    const activeWorkspaceModal = document.querySelector('.wa-workspace-page');
    if (activeWorkspaceModal) {
      window.closeWaWorkspacePage(activeWorkspaceModal);
    }
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    token = null;
    if (socket) {
      socket.disconnect();
      socket = null;
    }
    adminApp.classList.add('wa-hidden');
    adminLoginView.classList.remove('wa-hidden');
  }

  adminLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    adminLoginError.classList.add('wa-hidden');
    adminLoginBtn.disabled = true;

    try {
      const loginUrl = IS_SUPPORT_PAGE ? '/api/auth/support-login' : '/api/auth/admin-login';
      const res = await fetch(loginUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: adminEmailInput.value.trim(),
          password: adminPasswordInput.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        adminLoginError.textContent = data.error || 'Login failed';
        adminLoginError.classList.remove('wa-hidden');
        return;
      }

      localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      await enterDashboard(data.token, IS_SUPPORT_PAGE ? data.support : data.admin);
    } catch {
      adminLoginError.textContent = 'Network error. Please try again.';
      adminLoginError.classList.remove('wa-hidden');
    } finally {
      adminLoginBtn.disabled = false;
    }
  });

  const selfAssignModal = document.getElementById('selfAssignModal');
  const selfAssignText = document.getElementById('selfAssignText');
  const closeSelfAssignBtn = document.getElementById('closeSelfAssignBtn');
  const cancelSelfAssignBtn = document.getElementById('cancelSelfAssignBtn');
  const confirmSelfAssignBtn = document.getElementById('confirmSelfAssignBtn');
  let pendingSelfAssignUserId = null;

  function handleConversationClick(conv) {
    if (currentAdmin && currentAdmin.isMasterAdmin === false && !conv.assigned_to && selfAssignModal) {
      pendingSelfAssignUserId = conv.user_id;
      if (selfAssignText) {
        selfAssignText.innerHTML = `This chat with <strong>${conv.name}</strong> is <strong>Unassigned</strong>. Assign it to yourself (<strong>${currentAdmin.name}</strong>) first to open?`;
      }
      selfAssignModal.classList.remove('wa-hidden');
      return;
    }
    openConversation(conv.user_id);
  }

  if (closeSelfAssignBtn) closeSelfAssignBtn.addEventListener('click', () => selfAssignModal?.classList.add('wa-hidden'));
  if (cancelSelfAssignBtn) cancelSelfAssignBtn.addEventListener('click', () => selfAssignModal?.classList.add('wa-hidden'));
  if (confirmSelfAssignBtn) {
    confirmSelfAssignBtn.addEventListener('click', async () => {
      if (!pendingSelfAssignUserId || !currentAdmin?.name) return;
      const uid = pendingSelfAssignUserId;
      confirmSelfAssignBtn.disabled = true;
      try {
        const res = await fetch(`/api/admin/conversations/${uid}/assign`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ assignedTo: currentAdmin.name }),
        });
        if (res.ok) {
          const conv = conversations.find((c) => c.user_id === uid);
          if (conv) conv.assigned_to = currentAdmin.name;
          selfAssignModal?.classList.add('wa-hidden');
          await openConversation(uid);
        }
      } finally {
        confirmSelfAssignBtn.disabled = false;
      }
    });
  }

  adminLogoutBtn.addEventListener('click', logout);
  searchInput.addEventListener('input', renderConversations);
  if (railMemberFilterBtn && railMemberFilterMenu) {
    railMemberFilterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      railMemberFilterMenu.classList.toggle('wa-hidden');
    });
    document.addEventListener('click', () => {
      railMemberFilterMenu.classList.add('wa-hidden');
    });
  }
  if (statusFilterSelect) statusFilterSelect.addEventListener('change', renderConversations);

  document.querySelectorAll('[data-quick-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      quickFilter = chip.dataset.quickFilter || 'all';
      document.querySelectorAll('[data-quick-filter]').forEach((b) => {
        b.classList.toggle('active', b === chip);
      });
      renderConversations();
    });
  });

  if (emptyUnreadBtn) {
    emptyUnreadBtn.addEventListener('click', () => {
      const chip = document.querySelector('[data-quick-filter="unread"]');
      chip?.click();
    });
  }
  if (railTeamBtn) railTeamBtn.addEventListener('click', openTeamModal);

  let activityLogs = [];

  function formatDateTime(isoOrSqlite) {
    if (!isoOrSqlite) return '';
    const normalized = isoOrSqlite.includes('T') ? isoOrSqlite : isoOrSqlite.replace(' ', 'T') + 'Z';
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return '';
    const datePart = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${datePart}, ${formatTime(isoOrSqlite)}`;
  }

  function renderActivityTimeline() {
    if (!activityTimelineList) return;
    if (actStatTotal) actStatTotal.textContent = String(conversations.length);
    if (actStatActive) {
      actStatActive.textContent = String(conversations.filter((c) => (c.chat_status || 'open') !== 'resolved').length);
    }
    if (actStatResolved) {
      actStatResolved.textContent = String(conversations.filter((c) => c.chat_status === 'resolved').length);
    }
    if (actStatUnassigned) {
      actStatUnassigned.textContent = String(conversations.filter((c) => !c.assigned_to).length);
    }

    const custVal = actCustomerFilter?.value || '';
    const typeVal = actTypeFilter?.value || 'milestones';
    const memVal = actMemberFilter?.value || '';

    const filtered = activityLogs.filter((l) => {
      if (custVal && String(l.user_id) !== custVal) return false;
      if (typeVal === 'milestones' && l.event_type === 'replied') return false;
      if (typeVal === 'resolved' && !String(l.details || '').startsWith('Resolved:')) return false;
      if (typeVal === 'assigned' && l.event_type !== 'assigned') return false;
      if (typeVal === 'escalated' && l.event_type !== 'escalated') return false;
      if (memVal && String(l.actor_name || '').trim().toLowerCase() !== memVal.trim().toLowerCase()) return false;
      return true;
    });

    activityTimelineList.innerHTML = '';
    if (filtered.length === 0) {
      activityTimelineList.innerHTML = '<div style="padding:22px;text-align:center;color:var(--wa-muted);font-size:13px;">No matching events yet. Assign a member, escalate to Dev, or mark a query Resolved to see it here.</div>';
      return;
    }

    const colorMap = {
      assigned: '#2563eb',
      status: '#d97706',
      replied: '#64748b',
      new_chat: '#2563eb',
      escalated: '#2563eb',
    };
    const labelMap = {
      assigned: 'Assigned',
      status: 'Status',
      replied: 'Reply',
      new_chat: 'Started Chat',
      escalated: 'Sent to Dev',
    };

    const table = document.createElement('table');
    table.style.cssText = 'width:100%;border-collapse:collapse;font-size:12.5px;min-width:600px;';

    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr style="text-align:left;border-bottom:2px solid var(--wa-border);color:var(--wa-muted);font-size:11px;text-transform:uppercase;">
        <th style="padding:8px 10px;white-space:nowrap;">When</th>
        <th style="padding:8px 10px;">Customer &amp; Shop</th>
        <th style="padding:8px 10px;">Handled By</th>
        <th style="padding:8px 10px;">Stage</th>
        <th style="padding:8px 10px;">What Happened / Problem Solved</th>
      </tr>
    `;
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    filtered.forEach((log) => {
      const tr = document.createElement('tr');
      tr.style.cssText = 'border-bottom:1px solid var(--wa-border);vertical-align:middle;';

      const isResolvedNote = String(log.details || '').startsWith('Resolved:');
      const dotColor = isResolvedNote ? '#059669' : (colorMap[log.event_type] || '#64748b');
      const badgeLabel = isResolvedNote ? 'Solved ✓' : (labelMap[log.event_type] || log.event_type);

      const tdTime = document.createElement('td');
      tdTime.style.cssText = 'padding:10px;white-space:nowrap;color:var(--wa-muted);font-size:12px;';
      tdTime.textContent = formatDateTime(log.created_at);

      const tdCust = document.createElement('td');
      tdCust.style.cssText = 'padding:10px;';
      const cName = document.createElement('div');
      cName.style.fontWeight = '600';
      cName.textContent = log.customer_name || `User #${log.user_id}`;
      tdCust.appendChild(cName);
      if (stripCompCode(log.shop_name)) {
        const cShop = document.createElement('div');
        cShop.style.cssText = 'font-size:11px;color:var(--wa-muted);';
        cShop.textContent = stripCompCode(log.shop_name);
        tdCust.appendChild(cShop);
      }

      const tdMember = document.createElement('td');
      tdMember.style.cssText = 'padding:10px;font-weight:600;white-space:nowrap;';
      tdMember.textContent = log.actor_name || 'Support Team';

      const tdStatus = document.createElement('td');
      tdStatus.style.cssText = 'padding:10px;white-space:nowrap;';
      const typeTag = document.createElement('span');
      typeTag.style.cssText = `display:inline-block;font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;background:${dotColor}18;color:${dotColor};`;
      typeTag.textContent = badgeLabel;
      tdStatus.appendChild(typeTag);

      const tdDetails = document.createElement('td');
      tdDetails.style.cssText = 'padding:10px;color:var(--wa-text);word-break:break-word;';
      if (isResolvedNote) {
        tdDetails.style.fontWeight = '600';
        tdDetails.style.color = '#047857';
        tdDetails.textContent = String(log.details).replace(/^Resolved:\s*/i, '');
      } else {
        tdDetails.textContent = log.details || '—';
      }

      tr.append(tdTime, tdCust, tdMember, tdStatus, tdDetails);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    activityTimelineList.appendChild(table);
  }

  async function openActivityDashboard(preselectUserId = '') {
    if (!activityDashboardModal) return;
    if (actCustomerFilter) {
      actCustomerFilter.innerHTML = '<option value="">All Customers</option>';
      conversations.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = String(c.user_id);
        opt.textContent = stripCompCode(c.shop_name) ? `${c.name} (${stripCompCode(c.shop_name)})` : c.name;
        actCustomerFilter.appendChild(opt);
      });
      actCustomerFilter.value = preselectUserId ? String(preselectUserId) : '';
    }
    if (actMemberFilter) {
      actMemberFilter.innerHTML = '<option value="">All Members</option>';
      teamMembers.forEach((m) => {
        const opt = document.createElement('option');
        opt.value = m.name;
        opt.textContent = m.name;
        actMemberFilter.appendChild(opt);
      });
    }
    showMainWorkspace('activity');
    if (activityTimelineList) {
      activityTimelineList.innerHTML = '<div style="padding:20px;text-align:center;color:var(--wa-muted);font-size:13px;">Loading timeline...</div>';
    }
    try {
      const res = await fetch('/api/admin/activity', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load activity');
      const data = await res.json();
      activityLogs = data.logs || [];
      if (actMemberFilter) {
        const prevMem = actMemberFilter.value;
        const actorNames = Array.from(
          new Set([
            ...teamMembers.map((m) => m.name),
            ...activityLogs.map((l) => l.actor_name).filter((n) => n && n !== 'Unassigned'),
          ])
        );
        actMemberFilter.innerHTML = '<option value="">All Members &amp; Actors</option>';
        actorNames.forEach((name) => {
          const opt = document.createElement('option');
          opt.value = name;
          opt.textContent = name;
          actMemberFilter.appendChild(opt);
        });
        actMemberFilter.value = prevMem;
      }
      renderActivityTimeline();
    } catch {
      if (activityTimelineList) {
        activityTimelineList.innerHTML = '<div style="padding:20px;text-align:center;color:#dc2626;font-size:13px;">Could not load timeline history.</div>';
      }
    }
  }

  if (railChatsBtn) railChatsBtn.addEventListener('click', () => showMainWorkspace('chats'));
  if (railHistoryBtn) railHistoryBtn.addEventListener('click', () => openActivityDashboard(''));
  if (closeActivityModalBtn) closeActivityModalBtn.addEventListener('click', () => showMainWorkspace('chats'));
  if (doneActivityModalBtn) doneActivityModalBtn.addEventListener('click', () => showMainWorkspace('chats'));
  if (actCustomerFilter) actCustomerFilter.addEventListener('change', renderActivityTimeline);
  if (actTypeFilter) actTypeFilter.addEventListener('change', renderActivityTimeline);
  if (actMemberFilter) actMemberFilter.addEventListener('change', renderActivityTimeline);
  if (shortcutTeamBtn) shortcutTeamBtn.addEventListener('click', openTeamModal);
  if (shortcutProfileBtn) shortcutProfileBtn.addEventListener('click', () => adminEditProfileBtn.click());

  // Shrink / Expand & Drag-to-Resize Left Chat List
  const SIDEBAR_WIDTH_KEY = 'wa_admin_sidebar_width';
  const savedWidth = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY));
  if (savedWidth >= 260 && savedWidth <= 580 && adminSidebar) {
    adminSidebar.style.width = `${savedWidth}px`;
  }

  function setSidebarCollapsed(collapsed) {
    if (!adminSidebar) return;
    adminSidebar.classList.toggle('collapsed', collapsed);
    if (sidebarResizer) sidebarResizer.classList.toggle('wa-hidden', collapsed);
    if (railChatsBtn) railChatsBtn.classList.toggle('active', !collapsed);
  }

  if (toggleSidebarBtn) {
    toggleSidebarBtn.addEventListener('click', () => {
      setSidebarCollapsed(!adminSidebar.classList.contains('collapsed'));
    });
  }

  if (railChatsBtn) {
    railChatsBtn.addEventListener('click', () => {
      setSidebarCollapsed(!adminSidebar.classList.contains('collapsed'));
    });
  }

  if (sidebarResizer && adminSidebar) {
    let isResizing = false;
    sidebarResizer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      isResizing = true;
      adminSidebar.classList.add('resizing');
      sidebarResizer.classList.add('active');
      document.body.style.cursor = 'col-resize';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isResizing) return;
      const railWidth = 58;
      const nextWidth = Math.min(580, Math.max(260, e.clientX - railWidth));
      adminSidebar.style.width = `${nextWidth}px`;
    });

    document.addEventListener('mouseup', () => {
      if (!isResizing) return;
      isResizing = false;
      adminSidebar.classList.remove('resizing');
      sidebarResizer.classList.remove('active');
      document.body.style.cursor = '';
      const currentW = parseInt(adminSidebar.style.width, 10);
      if (currentW >= 260 && currentW <= 580) {
        localStorage.setItem(SIDEBAR_WIDTH_KEY, String(currentW));
      }
    });
  }

  assignChatSelect.addEventListener('change', async () => {
    if (!activeUserId || !token) return;
    const assignedTo = assignChatSelect.value;
    try {
      const res = await fetch(`/api/admin/conversations/${activeUserId}/assign`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ assignedTo }),
      });
      if (res.ok) {
        const conv = conversations.find((c) => c.user_id === activeUserId);
        if (conv) {
          conv.assigned_to = assignedTo;
          renderConversations();
          renderDesktopCustomerInfo(conv);
          window.syncTopbarPills?.();
        }
      }
    } catch {
      alert('Failed to assign chat');
    }
  });

  let activeManageTab = 'support';
  let managedDevMembers = [];
  let managedHwMembers = [];
  const teamTabBtns = Array.from(document.querySelectorAll('[data-team-tab]'));

  function getManageEndpoint() {
    if (activeManageTab === 'developer') return '/api/admin/developers';
    if (activeManageTab === 'hardware') return '/api/admin/hardware-members';
    return '/api/admin/team-members';
  }

  function getActiveManageList() {
    if (activeManageTab === 'developer') return managedDevMembers;
    if (activeManageTab === 'hardware') return managedHwMembers;
    return teamMembers;
  }

  function setActiveManageList(list) {
    if (activeManageTab === 'developer') managedDevMembers = list;
    else if (activeManageTab === 'hardware') managedHwMembers = list;
    else teamMembers = list;
  }

  async function loadManagedTabList() {
    const res = await fetch(getManageEndpoint(), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setActiveManageList(data.members || []);
    }
  }

  teamTabBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      activeManageTab = btn.dataset.teamTab;
      teamMembersError.classList.add('wa-hidden');
      teamTabBtns.forEach((b) => {
        const isOn = b.dataset.teamTab === activeManageTab;
        b.className = isOn ? 'wa-btn wa-btn-primary' : 'wa-btn';
        b.style.background = isOn ? '' : '#f1f5f9';
        b.style.color = isOn ? '' : '#334155';
      });
      await loadManagedTabList();
      renderTeamMembersModalList();
    });
  });

  function updateTeamCountsSummary() {
    const supEl = document.getElementById('tmCountSupport');
    const devEl = document.getElementById('tmCountDev');
    const hwEl = document.getElementById('tmCountHw');
    if (supEl) supEl.textContent = String(teamMembers.length);
    if (devEl) devEl.textContent = String(developerMembers.length);
    if (hwEl) hwEl.textContent = String(hardwareMembers.length);
  }

  function renderTeamMembersModalList() {
    updateTeamCountsSummary();
    teamMembersList.innerHTML = '';
    const list = getActiveManageList();
    if (list.length === 0) {
      teamMembersList.innerHTML = '<div style="font-size:13px;color:var(--wa-muted);text-align:center;padding:12px;">No members added yet.</div>';
      return;
    }

    list.forEach((m) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;';

      const nameWrap = document.createElement('div');
      nameWrap.style.cssText = 'font-size:13.5px;font-weight:600;color:#0f172a;display:flex;flex-direction:column;gap:2px;min-width:0;word-break:break-word;';
      const titleLine = document.createElement('div');
      titleLine.style.cssText = 'display:flex;align-items:center;gap:6px;';
      titleLine.textContent = m.name;
      if (m.in_use) {
        const badge = document.createElement('span');
        badge.textContent = 'Active';
        badge.style.cssText = 'font-size:10.5px;background:#dcfce7;color:#166534;padding:2px 7px;border-radius:999px;font-weight:600;';
        titleLine.appendChild(badge);
      }
      nameWrap.appendChild(titleLine);
      if (m.email) {
        const em = document.createElement('span');
        em.style.cssText = 'font-size:11.5px;font-weight:500;color:#64748b;';
        em.textContent = m.email;
        nameWrap.appendChild(em);
      }

      const actionsWrap = document.createElement('div');
      actionsWrap.style.cssText = 'display:flex;align-items:center;gap:6px;flex-shrink:0;';

      const resetPwBtn = document.createElement('button');
      resetPwBtn.type = 'button';
      resetPwBtn.textContent = 'Reset Password';
      resetPwBtn.className = 'wa-btn';
      resetPwBtn.style.cssText = 'padding:5px 10px;font-size:12px;background:#e0ecff;color:#0f3a85;';
      resetPwBtn.addEventListener('click', async () => {
        const nextPw = window.prompt(`Enter new password for ${m.name} (min 4 characters):`);
        if (nextPw === null) return;
        if (nextPw.trim().length < 4) {
          alert('Password must be at least 4 characters.');
          return;
        }
        try {
          const res = await fetch(`${getManageEndpoint()}/${m.id}/password`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ password: nextPw }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            alert(data.error || 'Failed to update password');
            return;
          }
          alert(`Password updated for ${m.name}!`);
        } catch {
          alert('Network error while updating password.');
        }
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.textContent = 'Remove';
      removeBtn.className = 'wa-btn';
      removeBtn.style.cssText = m.in_use
        ? 'padding:5px 10px;font-size:12px;background:#f1f5f9;color:#94a3b8;cursor:not-allowed;'
        : 'padding:5px 10px;font-size:12px;background:#fee2e2;color:#b91c1c;';

      removeBtn.addEventListener('click', async () => {
        teamMembersError.classList.add('wa-hidden');
        try {
          const res = await fetch(`${getManageEndpoint()}/${m.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json();
          if (!res.ok) {
            teamMembersError.textContent = data.error || 'Cannot remove member';
            teamMembersError.classList.remove('wa-hidden');
            return;
          }
          setActiveManageList(data.members || []);
          if (activeManageTab === 'support') renderTeamSelects();
          renderTeamMembersModalList();
        } catch {
          teamMembersError.textContent = 'Network error. Please try again.';
          teamMembersError.classList.remove('wa-hidden');
        }
      });

      actionsWrap.append(resetPwBtn, removeBtn);
      row.append(nameWrap, actionsWrap);
      teamMembersList.appendChild(row);
    });
  }

  async function openTeamModal() {
    teamMembersError.classList.add('wa-hidden');
    await Promise.all([
      loadTeamMembers().catch(() => {}),
      fetch('/api/admin/developers', { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d?.members) developerMembers = d.members; })
        .catch(() => {}),
      fetch('/api/admin/hardware-members', { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d?.members) hardwareMembers = d.members; })
        .catch(() => {}),
    ]);
    await loadManagedTabList();
    renderTeamMembersModalList();
    showMainWorkspace('teams');
    newMemberNameInput.focus();
  }

  function closeTeamModal() {
    showMainWorkspace('chats');
  }
  closeTeamModalBtn.addEventListener('click', closeTeamModal);
  cancelTeamModalBtn.addEventListener('click', closeTeamModal);

  addMemberForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    teamMembersError.classList.add('wa-hidden');
    const name = newMemberNameInput.value.trim();
    const email = document.getElementById('newMemberEmailInput')?.value.trim() || '';
    const password = document.getElementById('newMemberPasswordInput')?.value || '';
    if (!name || !email || !password || !token) return;

    addMemberBtn.disabled = true;
    try {
      const res = await fetch(getManageEndpoint(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        teamMembersError.textContent = data.error || 'Could not add member';
        teamMembersError.classList.remove('wa-hidden');
        return;
      }
      newMemberNameInput.value = '';
      const emEl = document.getElementById('newMemberEmailInput');
      const pwEl = document.getElementById('newMemberPasswordInput');
      if (emEl) emEl.value = '';
      if (pwEl) pwEl.value = '';
      setActiveManageList(data.members || []);
      if (activeManageTab === 'support') renderTeamSelects();
      renderTeamMembersModalList();
    } catch {
      teamMembersError.textContent = 'Network error. Please try again.';
      teamMembersError.classList.remove('wa-hidden');
    } finally {
      addMemberBtn.disabled = false;
    }
  });
  mobileBackBtn.addEventListener('click', () => {
    adminApp.classList.remove('chat-open');
  });

  adminComposerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const body = adminMessageInput.value.trim();
    if (!body || !activeUserId || !socket) return;
    const replyTo = window.ChatMedia.getReply(adminMessageInput);

    adminMessageInput.value = '';
    window.ChatMedia.clearReply(adminMessageInput);
    socket.emit('admin:typing', { userId: activeUserId, isTyping: false });
    socket.emit('admin:send_message', { userId: activeUserId, body, reply_to: replyTo }, (ack) => {
      if (ack?.ok && ack.message) {
        appendMessage(ack.message);
      }
    });
  });

  adminMessageInput.addEventListener('input', () => {
    if (!socket || !activeUserId) return;
    socket.emit('admin:typing', { userId: activeUserId, isTyping: true });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      socket?.emit('admin:typing', { userId: activeUserId, isTyping: false });
    }, 1200);
  });

  async function uploadAndSendAdminFile(file) {
    if (!token || !socket || !activeUserId || !file) return;

    adminAttachBtn.disabled = true;
    try {
      const uploaded = await window.ChatMedia.uploadChatFile(file, token);
      const caption = adminMessageInput.value.trim();
      adminMessageInput.value = '';
      socket.emit('admin:send_message', { userId: activeUserId, body: caption, ...uploaded }, (ack) => {
        if (ack?.ok && ack.message) {
          appendMessage(ack.message);
        }
      });
    } catch (err) {
      alert(err.message || 'Failed to upload file');
    } finally {
      adminAttachBtn.disabled = false;
      adminFileInput.value = '';
    }
  }

  adminAttachBtn.addEventListener('click', () => {
    if (!activeUserId) return;
    adminFileInput.click();
  });

  adminFileInput.addEventListener('change', () => {
    const file = adminFileInput.files?.[0];
    if (file) uploadAndSendAdminFile(file);
  });

  window.ChatMedia.setupVoiceRecorder({
    recordBtn: adminRecordBtn,
    recordingBar: adminRecordingBar,
    timerEl: adminRecTimer,
    cancelBtn: adminRecCancel,
    stopSendBtn: adminRecSend,
    onRecorded: uploadAndSendAdminFile,
  });

  window.ChatMedia.setupCameraCapture({
    cameraBtn: adminCameraBtn,
    onCaptured: uploadAndSendAdminFile,
  });

  let pendingAdminAvatarUrl = '';

  function openAdminProfileModal() {
    adminProfileAlert.classList.add('wa-hidden');
    editAdminName.value = currentAdmin?.name || adminTitleText?.textContent || '';
    editAdminEmail.value = currentAdmin?.email || adminIdentity?.textContent || '';
    editAdminPassword.value = '';
    pendingAdminAvatarUrl = currentAdmin?.avatar_url || '';
    editAdminAvatarPreview.src = pendingAdminAvatarUrl || (IS_SUPPORT_PAGE ? '/images/support-avatar.png' : '/images/admin-avatar.png');
    window.openWaWorkspacePage(adminProfileModal);
  }

  chooseAdminAvatarBtn.addEventListener('click', () => editAdminAvatarFile.click());
  removeAdminAvatarBtn.addEventListener('click', () => {
    pendingAdminAvatarUrl = '';
    editAdminAvatarPreview.src = IS_SUPPORT_PAGE ? '/images/support-avatar.png' : '/images/admin-avatar.png';
    editAdminAvatarFile.value = '';
  });

  editAdminAvatarFile.addEventListener('change', async () => {
    const file = editAdminAvatarFile.files?.[0];
    if (!file || !token) return;
    chooseAdminAvatarBtn.disabled = true;
    try {
      const uploaded = await window.ChatMedia.uploadChatFile(file, token);
      pendingAdminAvatarUrl = uploaded.file_url;
      editAdminAvatarPreview.src = pendingAdminAvatarUrl;
    } catch (err) {
      adminProfileAlert.textContent = err.message || 'Failed to upload photo';
      adminProfileAlert.classList.remove('wa-hidden');
    } finally {
      chooseAdminAvatarBtn.disabled = false;
      editAdminAvatarFile.value = '';
    }
  });

  function closeAdminProfileModal() {
    window.closeWaWorkspacePage(adminProfileModal);
  }

  adminEditProfileBtn.addEventListener('click', () => {
    if (IS_SUPPORT_PAGE) {
      const spModal = document.getElementById('supportMyProfileModal');
      const spAvatar = document.getElementById('spAvatar');
      const spName = document.getElementById('spName');
      const spEmail = document.getElementById('spEmail');
      if (spAvatar) spAvatar.textContent = initials(currentAdmin?.name || 'S');
      if (spName) spName.textContent = currentAdmin?.name || 'Support Member';
      if (spEmail) spEmail.textContent = currentAdmin?.email || '—';
      if (spModal) window.openWaWorkspacePage(spModal);
      return;
    }
    openAdminProfileModal();
  });
  const closeSupportProfileBtn = document.getElementById('closeSupportProfileBtn');
  const doneSupportProfileBtn = document.getElementById('doneSupportProfileBtn');
  if (closeSupportProfileBtn) closeSupportProfileBtn.addEventListener('click', () => window.closeWaWorkspacePage(document.getElementById('supportMyProfileModal')));
  if (doneSupportProfileBtn) doneSupportProfileBtn.addEventListener('click', () => window.closeWaWorkspacePage(document.getElementById('supportMyProfileModal')));
  closeAdminProfileBtn.addEventListener('click', closeAdminProfileModal);
  cancelAdminProfileBtn.addEventListener('click', closeAdminProfileModal);

  adminProfileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    adminProfileAlert.classList.add('wa-hidden');
    if (!token) return;

    saveAdminProfileBtn.disabled = true;
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editAdminName.value.trim(),
          email: editAdminEmail.value.trim(),
          password: editAdminPassword.value,
          avatarUrl: pendingAdminAvatarUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        adminProfileAlert.textContent = data.error || 'Failed to update profile';
        adminProfileAlert.classList.remove('wa-hidden');
        return;
      }

      if (data.token) {
        token = data.token;
        localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      }
      applyAdminIdentity(data.admin);
      closeAdminProfileModal();
    } catch {
      adminProfileAlert.textContent = 'Network error. Please try again.';
      adminProfileAlert.classList.remove('wa-hidden');
    } finally {
      saveAdminProfileBtn.disabled = false;
    }
  });

  deleteChatBtn.addEventListener('click', async () => {
    if (!activeUserId || !token) return;
    if (!confirm('Delete this entire customer chat and all its messages? This cannot be undone.')) {
      return;
    }

    deleteChatBtn.disabled = true;
    try {
      const res = await fetch(`/api/admin/conversations/${activeUserId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Failed to delete chat');
        return;
      }
      removeConversationFromUI(activeUserId);
    } catch {
      alert('Network error. Please try again.');
    } finally {
      deleteChatBtn.disabled = false;
    }
  });

  // In-chat Search & 3-Dot Menu
  const adminInChatSearch = window.ChatMedia.setupInChatSearch({
    searchBtn: adminChatSearchBtn,
    searchBar: adminChatSearchBar,
    searchInput: adminChatSearchInput,
    countEl: adminChatSearchCount,
    closeBtn: adminChatSearchClose,
    messagesContainer: adminMessagesList,
  });

  adminChatMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    adminChatDropdown.classList.toggle('wa-hidden');
  });

  document.addEventListener('click', () => {
    adminChatDropdown.classList.add('wa-hidden');
  });

  menuSearchChatBtn.addEventListener('click', () => {
    adminChatDropdown.classList.add('wa-hidden');
    adminInChatSearch.openSearch();
  });

  menuSetReminderBtn?.addEventListener('click', () => {
    adminChatDropdown.classList.add('wa-hidden');
    adminSetReminderBtn?.click();
  });

  function toggleCustomerInfoPanel(forceOpen) {
    const panel = document.getElementById('desktopCustomerInfoPanel');
    if (!panel) return;
    if (window.innerWidth > 1024) {
      const isOpening = typeof forceOpen === 'boolean' ? forceOpen : panel.style.display === 'none';
      panel.style.display = isOpening ? 'flex' : 'none';
      const label = viewContactInfoBtn?.querySelector('.wa-desktop-only-label');
      if (label) label.style.display = isOpening ? 'none' : '';
    } else {
      const isOpening = typeof forceOpen === 'boolean' ? forceOpen : !panel.classList.contains('mobile-info-open');
      panel.classList.toggle('mobile-info-open', isOpening);
    }
  }

  menuContactInfoBtn?.addEventListener('click', () => {
    adminChatDropdown.classList.add('wa-hidden');
    toggleCustomerInfoPanel(true);
  });
  viewContactInfoBtn?.addEventListener('click', () => toggleCustomerInfoPanel());
  document.getElementById('closeDesktopInfoBtn')?.addEventListener('click', () => toggleCustomerInfoPanel(false));
  document.getElementById('quickSetReminderBarBtn')?.addEventListener('click', () => {
    document.getElementById('adminSetReminderBtn')?.click();
  });
  activeContactTrigger?.addEventListener('click', () => toggleCustomerInfoPanel(true));

  menuExportAdminChatBtn.addEventListener('click', () => {
    adminChatDropdown.classList.add('wa-hidden');
    const name = (activeUserName.textContent || 'customer').replace(/\s+/g, '-').toLowerCase();
    window.ChatMedia.exportChatTranscript(adminMessagesList, `dikshi-chat-${name}`);
  });

  menuCloseAdminChatBtn.addEventListener('click', () => {
    adminChatDropdown.classList.add('wa-hidden');
    activeUserId = null;
    adminApp.classList.remove('chat-open');
    activeChatWrap.classList.add('wa-hidden');
    emptyState.classList.remove('wa-hidden');
    adminInChatSearch.closeSearch();
    renderConversations();
  });

  const escalateDevBtn = document.getElementById('escalateDevBtn');
  const escalateDevModal = document.getElementById('escalateDevModal');
  const escalateDevForm = document.getElementById('escalateDevForm');
  const escalateDevMemberSelect = document.getElementById('escalateDevMemberSelect');
  const escalateDevNoteInput = document.getElementById('escalateDevNoteInput');
  const closeEscalateDevBtn = document.getElementById('closeEscalateDevBtn');
  const cancelEscalateDevBtn = document.getElementById('cancelEscalateDevBtn');

  async function loadDevelopersForEscalation() {
    if (!escalateDevMemberSelect || !token) return;
    try {
      const res = await fetch('/api/admin/developers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const devs = data.members || [];
      escalateDevMemberSelect.innerHTML = '<option value="">Open (Any Free Tech Support)</option>';
      devs.forEach((d) => {
        const opt = document.createElement('option');
        opt.value = d.name;
        opt.textContent = d.name;
        escalateDevMemberSelect.appendChild(opt);
      });
    } catch {}
  }

  function updateEscalateButton(conv) {
    if (!escalateDevBtn) return;
    const isDev = Number(conv?.escalated_to_dev) === 1;
    const isDone = !isDev && Boolean(conv?.dev_done_note) && conv?.chat_status !== 'resolved';
    const devLabel = conv?.assigned_dev ? `Tech Support: ${conv.assigned_dev}` : 'Tech Support: Open';
    if (isDev) {
      escalateDevBtn.textContent = devLabel;
      escalateDevBtn.title = `Assigned to ${conv?.assigned_dev || 'Open Tech Support Queue'} (Click to recall)`;
      escalateDevBtn.style.background = '#eff6ff';
      escalateDevBtn.style.color = '#1d4ed8';
      escalateDevBtn.style.border = '1px solid #bfdbfe';
    } else if (isDone) {
      escalateDevBtn.textContent = `${conv?.assigned_dev ? `Tech Support: ${conv.assigned_dev}` : 'Dev Done'} ✓`;
      escalateDevBtn.title = `Tech Support solved: ${conv.dev_done_note} (Click to re-escalate)`;
      escalateDevBtn.style.background = '#f0fdf4';
      escalateDevBtn.style.color = '#15803d';
      escalateDevBtn.style.border = '1px solid #bbf7d0';
    } else {
      escalateDevBtn.textContent = 'Send to Tech Support';
      escalateDevBtn.title = 'Send unresolved chat to Tech Support';
      escalateDevBtn.style.background = '#f8fafc';
      escalateDevBtn.style.color = '#475569';
      escalateDevBtn.style.border = '1px solid #e2e8f0';
    }
  }

  async function setEscalatedToDev(userId, escalated, note = '', assignedDev = '') {
    try {
      const res = await fetch(`/api/admin/conversations/${userId}/escalate`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ escalated, note, assignedDev }),
      });
      if (res.ok) {
        const conv = conversations.find((c) => c.user_id === userId);
        if (conv) {
          conv.escalated_to_dev = escalated ? 1 : 0;
          conv.escalation_note = escalated ? note : '';
          conv.assigned_dev = escalated ? assignedDev : '';
          if (escalated) conv.dev_done_note = '';
          renderConversations();
          if (activeUserId === userId) {
            updateEscalateButton(conv);
            renderDesktopCustomerInfo(conv);
          }
        }
      }
    } catch {
      alert('Failed to update Tech Support escalation');
    }
  }

  if (escalateDevBtn) {
    escalateDevBtn.addEventListener('click', async () => {
      if (!activeUserId) return;
      const conv = conversations.find((c) => c.user_id === activeUserId);
      if (Number(conv?.escalated_to_dev) === 1 && conv?.assigned_dev) {
        if (confirm('Recall this chat from Tech Support back to Support Team?')) {
          setEscalatedToDev(activeUserId, false, '', '');
        }
        return;
      }
      if (escalateDevNoteInput) escalateDevNoteInput.value = conv?.escalation_note || '';
      await loadDevelopersForEscalation();
      if (escalateDevModal) {
        escalateDevModal.classList.remove('wa-hidden');
        escalateDevMemberSelect?.focus();
      }
    });
  }
  if (closeEscalateDevBtn) closeEscalateDevBtn.addEventListener('click', () => escalateDevModal?.classList.add('wa-hidden'));
  if (cancelEscalateDevBtn) cancelEscalateDevBtn.addEventListener('click', () => escalateDevModal?.classList.add('wa-hidden'));
  if (escalateDevForm) {
    escalateDevForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeUserId) return;
      const assignedDev = escalateDevMemberSelect?.value?.trim() || '';
      const note = escalateDevNoteInput.value.trim();
      if (!note) return;
      await setEscalatedToDev(activeUserId, true, note, assignedDev);
      escalateDevModal?.classList.add('wa-hidden');
    });
  }

  const escalateHwBtn = document.getElementById('escalateHwBtn');
  const escalateHwModal = document.getElementById('escalateHwModal');
  const escalateHwForm = document.getElementById('escalateHwForm');
  const escalateHwMemberSelect = document.getElementById('escalateHwMemberSelect');
  const escalateHwNoteInput = document.getElementById('escalateHwNoteInput');
  const closeEscalateHwBtn = document.getElementById('closeEscalateHwBtn');
  const cancelEscalateHwBtn = document.getElementById('cancelEscalateHwBtn');

  async function loadHardwareForEscalation() {
    if (!escalateHwMemberSelect || !token) return;
    try {
      const res = await fetch('/api/admin/hardware-members', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const techs = data.members || [];
      escalateHwMemberSelect.innerHTML = '<option value="">Open (Any Free Field Technician)</option>';
      techs.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.name;
        opt.textContent = t.name;
        escalateHwMemberSelect.appendChild(opt);
      });
    } catch {}
  }

  function updateHardwareButton(conv) {
    if (!escalateHwBtn) return;
    const isHw = Number(conv?.escalated_to_hw) === 1;
    const isDone = !isHw && Boolean(conv?.hw_done_note) && conv?.chat_status !== 'resolved';
    const hwLabel = conv?.assigned_hw ? `Field: ${conv.assigned_hw}` : 'Field: Open';
    if (isHw) {
      escalateHwBtn.textContent = hwLabel;
      escalateHwBtn.title = `Assigned to ${conv?.assigned_hw || 'Open Field Service Queue'} (Click to recall)`;
      escalateHwBtn.style.background = '#eff6ff';
      escalateHwBtn.style.color = '#1d4ed8';
      escalateHwBtn.style.border = '1px solid #bfdbfe';
    } else if (isDone) {
      escalateHwBtn.textContent = `${conv?.assigned_hw ? `Field: ${conv.assigned_hw}` : 'Field Done'} ✓`;
      escalateHwBtn.title = `Field Service solved: ${conv.hw_done_note} (Click to re-escalate)`;
      escalateHwBtn.style.background = '#f0fdf4';
      escalateHwBtn.style.color = '#15803d';
      escalateHwBtn.style.border = '1px solid #bbf7d0';
    } else {
      escalateHwBtn.textContent = 'Send to Field';
      escalateHwBtn.title = 'Send to Field Service (Printers, Billing Machine, Rolls)';
      escalateHwBtn.style.background = '#f8fafc';
      escalateHwBtn.style.color = '#475569';
      escalateHwBtn.style.border = '1px solid #e2e8f0';
    }
  }

  async function setEscalatedToHardware(userId, escalated, note = '', assignedHw = '') {
    try {
      const res = await fetch(`/api/admin/conversations/${userId}/hardware`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ escalated, note, assignedHw }),
      });
      if (res.ok) {
        const conv = conversations.find((c) => c.user_id === userId);
        if (conv) {
          conv.escalated_to_hw = escalated ? 1 : 0;
          conv.hw_note = escalated ? note : '';
          conv.assigned_hw = escalated ? assignedHw : '';
          if (escalated) conv.hw_done_note = '';
          renderConversations();
          if (activeUserId === userId) {
            updateHardwareButton(conv);
            renderDesktopCustomerInfo(conv);
          }
        }
      }
    } catch {
      alert('Failed to update Hardware & Field Service escalation');
    }
  }

  if (escalateHwBtn) {
    escalateHwBtn.addEventListener('click', async () => {
      if (!activeUserId) return;
      const conv = conversations.find((c) => c.user_id === activeUserId);
      if (Number(conv?.escalated_to_hw) === 1 && conv?.assigned_hw) {
        if (confirm('Recall this chat from Hardware & Field Service back to Support Team?')) {
          setEscalatedToHardware(activeUserId, false, '', '');
        }
        return;
      }
      if (escalateHwNoteInput) escalateHwNoteInput.value = conv?.hw_note || '';
      await loadHardwareForEscalation();
      if (escalateHwModal) {
        escalateHwModal.classList.remove('wa-hidden');
        escalateHwMemberSelect?.focus();
      }
    });
  }
  if (closeEscalateHwBtn) closeEscalateHwBtn.addEventListener('click', () => escalateHwModal?.classList.add('wa-hidden'));
  if (cancelEscalateHwBtn) cancelEscalateHwBtn.addEventListener('click', () => escalateHwModal?.classList.add('wa-hidden'));
  if (escalateHwForm) {
    escalateHwForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeUserId) return;
      const assignedHw = escalateHwMemberSelect?.value?.trim() || '';
      const note = escalateHwNoteInput.value.trim();
      if (!note) return;
      await setEscalatedToHardware(activeUserId, true, note, assignedHw);
      escalateHwModal?.classList.add('wa-hidden');
    });
  }

  const adminSetReminderBtn = document.getElementById('adminSetReminderBtn');
  if (adminSetReminderBtn) {
    adminSetReminderBtn.addEventListener('click', () => {
      if (!activeUserId) return;
      const conv = conversations.find((c) => c.user_id === activeUserId);
      window.StaffReminders?.openSetModal(activeUserId, conv?.name || 'Customer');
    });
  }

  const askFeedbackBtn = document.getElementById('askFeedbackBtn');
  if (askFeedbackBtn) {
    askFeedbackBtn.addEventListener('click', () => {
      if (!activeUserId || !socket) return;
      if (!socket.connected) socket.connect();
      socket.emit(
        'admin:send_message',
        {
          userId: activeUserId,
          body: 'Please rate our support service!',
          msg_type: 'feedback_request',
          file_name: 'feedback_request',
        },
        (ack) => {
          if (ack?.ok && ack.message) {
            appendMessage(ack.message);
          } else if (ack && !ack.ok) {
            alert(ack.error || 'Failed to send feedback request');
          }
        }
      );
    });
  }

  const escalateAdminBtn = document.getElementById('escalateAdminBtn');
  const escalateAdminModal = document.getElementById('escalateAdminModal');
  const escalateAdminForm = document.getElementById('escalateAdminForm');
  const escalateAdminNoteInput = document.getElementById('escalateAdminNoteInput');
  const closeEscalateAdminBtn = document.getElementById('closeEscalateAdminBtn');
  const cancelEscalateAdminBtn = document.getElementById('cancelEscalateAdminBtn');

  const adminDoneModal = document.getElementById('adminDoneModal');
  const adminDoneForm = document.getElementById('adminDoneForm');
  const adminDoneNoteInput = document.getElementById('adminDoneNoteInput');
  const closeAdminDoneBtn = document.getElementById('closeAdminDoneBtn');
  const cancelAdminDoneBtn = document.getElementById('cancelAdminDoneBtn');

  function updateAdminEscalateButton(conv) {
    if (!escalateAdminBtn) return;
    const isAdminReq = Number(conv?.escalated_to_admin) === 1;
    const isMaster = Boolean(currentAdmin?.isMasterAdmin);
    if (isMaster && !isAdminReq) {
      escalateAdminBtn.classList.add('wa-hidden');
      return;
    }
    escalateAdminBtn.classList.remove('wa-hidden');
    if (isAdminReq) {
      escalateAdminBtn.textContent = isMaster ? 'Admin Solved ✓' : 'With Admin ✓';
      escalateAdminBtn.title = isMaster
        ? `Requested by ${conv?.admin_escalated_by || 'Support'}: ${conv?.admin_note || ''} (Click to mark Solved & notify Support)`
        : `Requested Master Admin: ${conv?.admin_note || ''} (Click to recall)`;
      escalateAdminBtn.style.background = isMaster ? '#059669' : '#2563eb';
      escalateAdminBtn.style.color = '#ffffff';
    } else {
      escalateAdminBtn.textContent = 'Send to Admin';
      escalateAdminBtn.title = 'Request Master Admin to handle this issue';
      escalateAdminBtn.style.background = '#e0ecff';
      escalateAdminBtn.style.color = '#0f3a85';
    }
  }

  async function setEscalatedToAdmin(userId, escalated, note = '') {
    try {
      const res = await fetch(`/api/admin/conversations/${userId}/escalate-admin`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ escalated, note }),
      });
      if (res.ok) {
        const conv = conversations.find((c) => c.user_id === userId);
        if (conv) {
          conv.escalated_to_admin = escalated ? 1 : 0;
          conv.admin_note = escalated ? note : '';
          if (escalated) conv.admin_done_note = '';
          renderConversations();
          if (activeUserId === userId) {
            updateAdminEscalateButton(conv);
            renderDesktopCustomerInfo(conv);
          }
        }
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || `Failed to update Master Admin request (HTTP ${res.status})`);
      }
    } catch {
      alert('Failed to update Master Admin request');
    }
  }

  if (escalateAdminBtn) {
    escalateAdminBtn.addEventListener('click', () => {
      if (!activeUserId) return;
      const conv = conversations.find((c) => c.user_id === activeUserId);
      const isAdminReq = Number(conv?.escalated_to_admin) === 1;
      const isMaster = Boolean(currentAdmin?.isMasterAdmin);
      if (isAdminReq) {
        if (isMaster) {
          if (adminDoneNoteInput) adminDoneNoteInput.value = '';
          adminDoneModal?.classList.remove('wa-hidden');
          adminDoneNoteInput?.focus();
        } else if (confirm('Recall this chat from Master Admin back to Support Team?')) {
          setEscalatedToAdmin(activeUserId, false, '');
        }
        return;
      }
      if (escalateAdminNoteInput) escalateAdminNoteInput.value = '';
      escalateAdminModal?.classList.remove('wa-hidden');
      escalateAdminNoteInput?.focus();
    });
  }
  if (closeEscalateAdminBtn) closeEscalateAdminBtn.addEventListener('click', () => escalateAdminModal?.classList.add('wa-hidden'));
  if (cancelEscalateAdminBtn) cancelEscalateAdminBtn.addEventListener('click', () => escalateAdminModal?.classList.add('wa-hidden'));
  if (escalateAdminForm) {
    escalateAdminForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeUserId) return;
      const note = escalateAdminNoteInput.value.trim();
      if (!note) return;
      await setEscalatedToAdmin(activeUserId, true, note);
      escalateAdminModal?.classList.add('wa-hidden');
    });
  }

  if (closeAdminDoneBtn) closeAdminDoneBtn.addEventListener('click', () => adminDoneModal?.classList.add('wa-hidden'));
  if (cancelAdminDoneBtn) cancelAdminDoneBtn.addEventListener('click', () => adminDoneModal?.classList.add('wa-hidden'));
  if (adminDoneForm) {
    adminDoneForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeUserId) return;
      const note = adminDoneNoteInput.value.trim();
      if (!note) return;
      try {
        const res = await fetch(`/api/admin/conversations/${activeUserId}/admin-done`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ note }),
        });
        if (res.ok) {
          const conv = conversations.find((c) => c.user_id === activeUserId);
          if (conv) {
            conv.escalated_to_admin = 0;
            conv.admin_note = '';
            conv.admin_done_note = note;
            conv.chat_status = 'pending';
            renderConversations();
            updateAdminEscalateButton(conv);
            renderDesktopCustomerInfo(conv);
          }
          adminDoneModal?.classList.add('wa-hidden');
        } else {
          const err = await res.json().catch(() => ({}));
          alert(err.error || `Failed to mark Admin Solved (HTTP ${res.status})`);
        }
      } catch {
        alert('Failed to mark Admin Done');
      }
    });
  }

  const editQueryBtn = document.getElementById('editQueryBtn');
  const queryNoteModal = document.getElementById('queryNoteModal');
  const queryNoteForm = document.getElementById('queryNoteForm');
  const queryNoteInput = document.getElementById('queryNoteInput');
  const closeQueryNoteBtn = document.getElementById('closeQueryNoteBtn');
  const cancelQueryNoteBtn = document.getElementById('cancelQueryNoteBtn');

  function updateQueryButton(conv) {
    if (!editQueryBtn) return;
    const hasQ = Boolean(conv?.customer_query);
    editQueryBtn.textContent = hasQ ? 'Query ✓' : 'Query ✎';
    editQueryBtn.title = hasQ ? `Query: ${conv.customer_query}` : 'Enter / Edit Customer Query Summary';
    editQueryBtn.style.background = hasQ ? '#f0fdf4' : '#ffffff';
    editQueryBtn.style.color = hasQ ? '#15803d' : '#0f172a';
    editQueryBtn.style.border = hasQ ? '1px solid #bbf7d0' : '1px solid #e2e8f0';
  }

  if (editQueryBtn) {
    editQueryBtn.addEventListener('click', () => {
      if (!activeUserId) return;
      const conv = conversations.find((c) => c.user_id === activeUserId);
      if (queryNoteInput) queryNoteInput.value = conv?.customer_query || '';
      queryNoteModal?.classList.remove('wa-hidden');
      queryNoteInput?.focus();
    });
  }
  if (closeQueryNoteBtn) closeQueryNoteBtn.addEventListener('click', () => queryNoteModal?.classList.add('wa-hidden'));
  if (cancelQueryNoteBtn) cancelQueryNoteBtn.addEventListener('click', () => queryNoteModal?.classList.add('wa-hidden'));
  if (queryNoteForm) {
    queryNoteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeUserId) return;
      const q = queryNoteInput.value.trim();
      if (!q) return;
      const res = await fetch(`/api/admin/conversations/${activeUserId}/query`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ query: q }),
      });
      if (res.ok) {
        const conv = conversations.find((c) => c.user_id === activeUserId);
        if (conv) {
          conv.customer_query = q;
          updateQueryButton(conv);
        }
        queryNoteModal?.classList.add('wa-hidden');
      }
    });
  }

  const resolveNoteModal = document.getElementById('resolveNoteModal');
  const resolveNoteForm = document.getElementById('resolveNoteForm');
  const resolveNoteInput = document.getElementById('resolveNoteInput');
  const closeResolveNoteBtn = document.getElementById('closeResolveNoteBtn');
  const cancelResolveNoteBtn = document.getElementById('cancelResolveNoteBtn');

  async function saveConversationStatus(userId, status, note = '') {
    try {
      const res = await fetch(`/api/admin/conversations/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, note }),
      });
      if (res.ok) {
        const conv = conversations.find((c) => c.user_id === userId);
        if (conv) {
          conv.chat_status = status;
          renderConversations();
          if (activeUserId === userId) {
            updateStatusSelectStyle(status);
            renderDesktopCustomerInfo(conv);
            window.syncTopbarPills?.();
          }
        }
      }
    } catch {
      alert('Failed to update status');
    }
  }

  function closeResolveNoteModal(revertSelect = true) {
    if (resolveNoteModal) resolveNoteModal.classList.add('wa-hidden');
    if (revertSelect && activeUserId && statusChatSelect) {
      const conv = conversations.find((c) => c.user_id === activeUserId);
      const st = conv?.chat_status || 'open';
      statusChatSelect.value = st;
      updateStatusSelectStyle(st);
      window.syncTopbarPills?.();
    }
  }

  if (closeResolveNoteBtn) closeResolveNoteBtn.addEventListener('click', () => closeResolveNoteModal(true));
  if (cancelResolveNoteBtn) cancelResolveNoteBtn.addEventListener('click', () => closeResolveNoteModal(true));
  if (resolveNoteForm) {
    resolveNoteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeUserId || !token) return;
      const note = resolveNoteInput.value.trim();
      if (!note) return;
      await saveConversationStatus(activeUserId, 'resolved', note);
      closeResolveNoteModal(false);
    });
  }

  if (statusChatSelect) {
    statusChatSelect.addEventListener('change', async () => {
      if (!activeUserId || !token) return;
      const status = statusChatSelect.value;
      if (status === 'resolved') {
        if (resolveNoteInput) resolveNoteInput.value = '';
        if (resolveNoteModal) {
          resolveNoteModal.classList.remove('wa-hidden');
          resolveNoteInput?.focus();
          return;
        }
      }
      await saveConversationStatus(activeUserId, status);
    });
  }

  // Quick Replies (Canned Responses)
  const QUICK_REPLIES = [
    'Hello! Thank you for contacting Dikshi Technologies. How can we help you today?',
    'Please share your UltraViewer ID and Password so our Tech Support can connect and check.',
    'We are checking this with our technical team and will update you shortly.',
    'Could you please share a photo or screenshot of the screen/error?',
    'Your issue has been resolved. Please verify on your system and let us know!',
  ];

  if (quickRepliesMenu && quickRepliesBtn) {
    QUICK_REPLIES.forEach((text) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wa-quick-reply-item';
      btn.textContent = text;
      btn.addEventListener('click', () => {
        adminMessageInput.value = text;
        quickRepliesMenu.classList.add('wa-hidden');
        adminMessageInput.focus();
      });
      quickRepliesMenu.appendChild(btn);
    });

    quickRepliesBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      quickRepliesMenu.classList.toggle('wa-hidden');
    });

    document.addEventListener('click', () => {
      quickRepliesMenu.classList.add('wa-hidden');
    });
  }

  // Auto-resume admin session (never wipe token on transient network/wake-up errors)
  function resumeAdminSession(token) {
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (r.status === 401 || r.status === 403) {
          localStorage.removeItem(ADMIN_TOKEN_KEY);
          return;
        }
        if (!r.ok) {
          setTimeout(() => {
            if (localStorage.getItem(ADMIN_TOKEN_KEY) === token) resumeAdminSession(token);
          }, 2500);
          return;
        }
        const me = await r.json();
        if (IS_SUPPORT_PAGE && me?.role === 'support') {
          enterDashboard(token, me.support);
        } else if (!IS_SUPPORT_PAGE && me?.role === 'admin') {
          enterDashboard(token, me.admin);
        } else {
          localStorage.removeItem(ADMIN_TOKEN_KEY);
        }
      })
      .catch(() => {
        setTimeout(() => {
          if (localStorage.getItem(ADMIN_TOKEN_KEY) === token) resumeAdminSession(token);
        }, 2500);
      });
  }

  const saved = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (saved) {
    resumeAdminSession(saved);
  }

  // --- External Phone Call Logging ---
  const railExternalCallBtn = document.getElementById('railExternalCallBtn');
  const externalCallModal = document.getElementById('externalCallModal');
  const closeExternalCallBtn = document.getElementById('closeExternalCallBtn');
  const cancelExternalCallBtn = document.getElementById('cancelExternalCallBtn');
  const externalCallForm = document.getElementById('externalCallForm');
  const externalCallAlert = document.getElementById('externalCallAlert');
  const extCallName = document.getElementById('extCallName');
  const extCallPhone = document.getElementById('extCallPhone');
  const extCallShop = document.getElementById('extCallShop');
  const extCallLocation = document.getElementById('extCallLocation');
  const extCallQuery = document.getElementById('extCallQuery');
  const extCallSupportSelect = document.getElementById('extCallSupportSelect');
  const extCallDevSelect = document.getElementById('extCallDevSelect');
  const extCallHwSelect = document.getElementById('extCallHwSelect');
  const extCallAdminCheck = document.getElementById('extCallAdminCheck');
  const submitExternalCallBtn = document.getElementById('submitExternalCallBtn');

  async function openExternalCallModal() {
    if (!externalCallModal || !token) return;
    if (externalCallAlert) externalCallAlert.classList.add('wa-hidden');
    externalCallForm?.reset();

    try {
      const [supRes, devRes, hwRes] = await Promise.all([
        fetch('/api/admin/team-members', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/developers', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/hardware-members', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const supData = supRes.ok ? await supRes.json() : { members: teamMembers || [] };
      const devData = devRes.ok ? await devRes.json() : { members: [] };
      const hwData = hwRes.ok ? await hwRes.json() : { members: [] };

      if (extCallSupportSelect) {
        extCallSupportSelect.innerHTML = '<option value="">Unassigned</option>';
        (supData.members || []).forEach((m) => {
          const opt = document.createElement('option');
          opt.value = m.name;
          opt.textContent = m.name;
          extCallSupportSelect.appendChild(opt);
        });
        if (IS_SUPPORT_PAGE && currentAdminInfo?.name) {
          extCallSupportSelect.value = currentAdminInfo.name;
        }
      }
      if (extCallDevSelect) {
        extCallDevSelect.innerHTML = '<option value="">No Need</option>';
        (devData.members || []).forEach((m) => {
          const opt = document.createElement('option');
          opt.value = m.name;
          opt.textContent = m.name;
          extCallDevSelect.appendChild(opt);
        });
      }
      if (extCallHwSelect) {
        extCallHwSelect.innerHTML = '<option value="">No Need</option>';
        (hwData.members || []).forEach((m) => {
          const opt = document.createElement('option');
          opt.value = m.name;
          opt.textContent = m.name;
          extCallHwSelect.appendChild(opt);
        });
      }
    } catch {}

    externalCallModal.classList.remove('wa-hidden');
    extCallPhone?.focus();
  }

  function closeExternalCallModal() {
    externalCallModal?.classList.add('wa-hidden');
  }

  railExternalCallBtn?.addEventListener('click', openExternalCallModal);
  closeExternalCallBtn?.addEventListener('click', closeExternalCallModal);
  cancelExternalCallBtn?.addEventListener('click', closeExternalCallModal);

  externalCallForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!token) return;
    if (externalCallAlert) externalCallAlert.classList.add('wa-hidden');
    submitExternalCallBtn.disabled = true;
    try {
      const res = await fetch('/api/admin/external-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          customerName: extCallName?.value.trim() || '',
          phone: extCallPhone?.value.trim() || '',
          shopName: extCallShop?.value.trim() || '',
          location: extCallLocation?.value.trim() || '',
          query: extCallQuery?.value.trim() || '',
          assignedTo: extCallSupportSelect?.value || '',
          assignedDev: extCallDevSelect?.value || '',
          assignedHw: extCallHwSelect?.value || '',
          sendToAdmin: Boolean(extCallAdminCheck?.checked),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (externalCallAlert) {
          externalCallAlert.textContent = data.error || 'Could not save external call.';
          externalCallAlert.classList.remove('wa-hidden');
        }
        return;
      }
      closeExternalCallModal();
      await loadConversations();
      if (data.userId) {
        openConversation(data.userId);
      }
    } catch {
      if (externalCallAlert) {
        externalCallAlert.textContent = 'Network error. Please try again.';
        externalCallAlert.classList.remove('wa-hidden');
      }
    } finally {
      submitExternalCallBtn.disabled = false;
    }
  });
})();
