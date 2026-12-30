(() => {
  // 1. Pointer effects: one animation-frame update instead of two full DOM
  // scans and layout passes for every mouse event.
  let pointerFrame = 0;
  let pointerX = 0;
  let pointerY = 0;

  function updatePointerEffects() {
    pointerFrame = 0;

    document.querySelectorAll('.rb-spotlight').forEach((card) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--rb-x', `${pointerX - rect.left}px`);
      card.style.setProperty('--rb-y', `${pointerY - rect.top}px`);
    });

    document.querySelectorAll('.rb-magnet').forEach((el) => {
      const rect = el.getBoundingClientRect();
      const dx = pointerX - (rect.left + rect.width / 2);
      const dy = pointerY - (rect.top + rect.height / 2);
      el.style.transform = Math.abs(dx) < rect.width && Math.abs(dy) < rect.height
        ? `translate(${dx * 0.14}px, ${dy * 0.14}px)`
        : '';
    });
  }

  document.addEventListener('mousemove', (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    if (!pointerFrame) pointerFrame = requestAnimationFrame(updatePointerEffects);
  }, { passive: true });

  // 2. React Bits ClickSpark particle burst on primary actions
  function spawnClickSpark(x, y, color = '#1d6ce0') {
    const count = 8;
    for (let i = 0; i < count; i += 1) {
      const spark = document.createElement('span');
      const angle = (Math.PI * 2 * i) / count;
      const dist = 22 + Math.random() * 14;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;

      spark.style.cssText = [
        'position:fixed',
        `left:${x}px`,
        `top:${y}px`,
        'width:6px',
        'height:2px',
        `background:${color}`,
        'border-radius:2px',
        'pointer-events:none',
        'z-index:99999',
        `transform:translate(-50%,-50%) rotate(${(angle * 180) / Math.PI}deg)`,
        'transition:transform 0.42s cubic-bezier(0.22,1,0.36,1),opacity 0.42s ease',
        'opacity:1',
      ].join(';');

      document.body.appendChild(spark);
      requestAnimationFrame(() => {
        spark.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${(angle * 180) / Math.PI}deg) scaleX(0.4)`;
        spark.style.opacity = '0';
      });
      setTimeout(() => spark.remove(), 450);
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.wa-btn-primary, .wa-send-btn, .cta-btn, .nav-link-primary');
    if (btn) {
      spawnClickSpark(e.clientX, e.clientY, '#3b82f6');
    }
  });

  // 3. Shared Dark/Light Theme & Font Size (A- / A+) Preferences
  const THEME_SCOPE = (() => {
    const path = window.location.pathname.replace(/\/$/, '') || '/';
    if (path === '/support' || path === '/admin' || path === '/developer' || path === '/hardware' || path === '/chat' || path === '/customer-support' || path.startsWith('/manage-support')) {
      return path.slice(1);
    }
    return 'public';
  })();
  const THEME_KEY = `wa_theme_${THEME_SCOPE}`;
  const FONT_KEY = 'wa_font_size';
  const SOUND_KEY = 'wa_sound';
  const VOLUME_KEY = 'wa_sound_volume';
  const TIME_FORMAT_KEY = 'wa_time_format';
  const DENSITY_KEY = 'wa_density';
  const CHAT_BG_TONE_KEY = 'wa_chat_bg_tone';

  const SUN_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
  const MOON_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  function applyTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      if (btn.dataset.themeBtnText === '1') {
        btn.innerHTML = `${next === 'dark' ? SUN_SVG : MOON_SVG}<span>${next === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</span>`;
      } else {
        btn.innerHTML = next === 'dark' ? SUN_SVG : MOON_SVG;
      }
      btn.title = next === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme';
    });
    document.querySelectorAll('[data-theme-label]').forEach((el) => {
      el.textContent = next === 'dark' ? 'Dark' : 'Light';
    });
  }

  function applyFontSize(size) {
    const clamped = Math.min(20, Math.max(12, Number(size) || 14));
    document.documentElement.style.setProperty('--wa-font-size', `${clamped}px`);
    localStorage.setItem(FONT_KEY, String(clamped));
    document.querySelectorAll('[data-font-label]').forEach((el) => {
      el.textContent = `${clamped}px`;
    });
  }

  function applySoundPref(val) {
    const enabled = val !== 'off';
    localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off');
    document.querySelectorAll('[data-sound-toggle]').forEach((btn) => {
      btn.textContent = enabled ? 'Sound: On' : 'Sound: Off';
    });
    document.querySelectorAll('[data-sound-label]').forEach((el) => {
      el.textContent = enabled ? 'On' : 'Off';
    });
  }

  window.formatWaTime = function formatWaTime(isoOrSqlite) {
    if (!isoOrSqlite) return '';
    const normalized = isoOrSqlite.includes('T') ? isoOrSqlite : isoOrSqlite.replace(' ', 'T') + 'Z';
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return '';
    const is24h = localStorage.getItem(TIME_FORMAT_KEY) === '24h';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: !is24h });
  };

  const SINGLE_TICK_SVG = '<svg width="16" height="11" viewBox="0 0 16 11" fill="none"><path d="M11.071 1.414L4.707 7.778 1.929 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const DOUBLE_TICK_SVG = '<svg width="16" height="11" viewBox="0 0 16 11" fill="none"><path d="M11.071 1.414L4.707 7.778 1.929 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.5 1.414L8.136 7.778 6.8 6.442" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  window.renderWaTicks = function renderWaTicks(status) {
    if (status === 'read') return `<span class="wa-ticks read" data-status="read">${DOUBLE_TICK_SVG}</span>`;
    if (status === 'delivered') return `<span class="wa-ticks" data-status="delivered">${DOUBLE_TICK_SVG}</span>`;
    return `<span class="wa-ticks" data-status="sent">${SINGLE_TICK_SVG}</span>`;
  };

  window.upgradeWaTicks = function upgradeWaTicks(selector, targetStatus) {
    document.querySelectorAll(selector).forEach((el) => {
      if (targetStatus === 'read') {
        el.innerHTML = DOUBLE_TICK_SVG;
        el.classList.add('read');
        el.dataset.status = 'read';
      } else if (targetStatus === 'delivered' && el.dataset.status !== 'read') {
        el.innerHTML = DOUBLE_TICK_SVG;
        el.dataset.status = 'delivered';
      }
    });
  };

  function applyTimeFormat(fmt) {
    const next = fmt === '24h' ? '24h' : '12h';
    localStorage.setItem(TIME_FORMAT_KEY, next);
    document.querySelectorAll('[data-time-format-toggle]').forEach((btn) => {
      btn.textContent = next === '24h' ? 'Railway (24h)' : 'Normal (12h)';
    });
    document.querySelectorAll('[data-time-format-label]').forEach((el) => {
      el.textContent = next === '24h' ? 'Railway (24-hour)' : 'Normal (12-hour AM/PM)';
    });
    document.querySelectorAll('[data-raw-time]').forEach((el) => {
      el.textContent = window.formatWaTime(el.dataset.rawTime);
    });
  }

  function applySoundVolume(val) {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(val))));
    localStorage.setItem(VOLUME_KEY, String(clamped));
    document.querySelectorAll('[data-volume-slider]').forEach((el) => {
      el.value = String(clamped);
    });
    document.querySelectorAll('[data-volume-label]').forEach((el) => {
      el.textContent = `${clamped}%`;
    });
  }

  function applyDensity(mode) {
    const isCompact = mode === 'compact';
    localStorage.setItem(DENSITY_KEY, isCompact ? 'compact' : 'normal');
    document.documentElement.setAttribute('data-density', isCompact ? 'compact' : 'normal');
    document.querySelectorAll('[data-density-toggle]').forEach((btn) => {
      btn.textContent = isCompact ? 'Compact' : 'Normal';
    });
    document.querySelectorAll('[data-density-label]').forEach((el) => {
      el.textContent = isCompact ? 'Compact' : 'Normal';
    });
  }

  function applyChatBackgroundTone(value, persist = true) {
    const tone = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
    const strength = Math.round(Math.abs(tone - 50) * 1.3);
    const label = tone === 50
      ? 'Default'
      : `${tone < 50 ? 'Lighter' : 'Darker'} (${Math.abs(tone - 50)}%)`;

    document.documentElement.style.setProperty('--wa-wallpaper-tone-color', tone < 50 ? '#fff' : '#000');
    document.documentElement.style.setProperty('--wa-wallpaper-tone-strength', `${strength}%`);
    if (persist) localStorage.setItem(CHAT_BG_TONE_KEY, String(tone));
    document.querySelectorAll('[data-chat-bg-slider]').forEach((el) => {
      el.value = String(tone);
      el.setAttribute('aria-valuetext', label);
    });
    document.querySelectorAll('[data-chat-bg-label]').forEach((el) => {
      el.textContent = label;
    });
  }

  function applyBrowserNotifStatus() {
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    document.querySelectorAll('[data-browser-notif-label]').forEach((el) => {
      if (perm === 'granted') el.textContent = 'Enabled';
      else if (perm === 'denied') el.textContent = 'Blocked in Browser';
      else if (perm === 'unsupported') el.textContent = 'Not Supported';
      else el.textContent = 'Off (Click to Enable)';
    });
    document.querySelectorAll('[data-browser-notif-toggle]').forEach((btn) => {
      btn.textContent = perm === 'granted' ? 'Enabled ✓' : (perm === 'denied' ? 'Blocked' : 'Enable');
      btn.disabled = perm === 'denied' || perm === 'unsupported';
    });
  }

  // Keep the microphone button visible on mobile at the left start of the
  // composer and keep the send button as Send.
  function setupMobileComposer(form) {
    const input = form.querySelector('input[type="text"], .wa-composer-input');
    const send = form.querySelector('.wa-send-btn');
    const record = Array.from(form.querySelectorAll('button')).find((btn) => /record/i.test(btn.title || ''));
    const attach = Array.from(form.querySelectorAll('button')).find((btn) => /attach/i.test(btn.title || ''));
    const camera = Array.from(form.querySelectorAll('button')).find((btn) => /camera|take photo/i.test(btn.title || ''));
    if (!input || !send || send.dataset.mobileComposerReady === '1') return;

    const originalPlaceholder = input.placeholder;

    const sync = () => {
      const isMobile = window.matchMedia('(max-width: 600px)').matches;
      const hasText = Boolean(input.value.trim());
      form.classList.toggle('wa-has-text', isMobile && hasText);
      if (record) record.classList.remove('wa-mobile-record-hidden');
      if (attach) attach.classList.remove('wa-mobile-hide-on-text');
      if (camera) camera.classList.toggle('wa-mobile-hide-on-text', isMobile && hasText);
      input.placeholder = isMobile ? 'Message' : originalPlaceholder;
    };

    input.addEventListener('input', sync);
    form.addEventListener('submit', () => setTimeout(sync, 0));
    window.addEventListener('resize', sync, { passive: true });
    send.dataset.mobileComposerReady = '1';
    sync();
  }

  document.querySelectorAll('.wa-composer').forEach(setupMobileComposer);

  window.closeAllWaWorkspaceOverlays = function closeAllWaWorkspaceOverlays(exceptEl = null) {
    document.querySelectorAll('.wa-workspace-page').forEach((m) => {
      if (m !== exceptEl) window.closeWaWorkspacePage(m);
    });
    const modalSelectors = [
      '#staffRemindersListModal',
      '#staffReminderSetModal',
      '#devMembersModal',
      '#devTimelineModal',
      '#externalCallModal',
      '#quickRequestModal',
      '.tn-modal',
    ];
    modalSelectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        if (el !== exceptEl && !el.classList.contains('wa-hidden')) {
          el.classList.add('wa-hidden');
          if (el.classList.contains('tn-modal')) el.style.display = 'none';
        }
      });
    });
    document.getElementById('sidebarMoreMenu')?.classList.add('wa-hidden');
    document.getElementById('devOutsideMenu')?.classList.add('wa-hidden');
    document.getElementById('hwOutsideMenu')?.classList.add('wa-hidden');
    document.getElementById('userChatDropdown')?.classList.add('wa-hidden');
  };

  window.openWaWorkspacePage = function openWaWorkspacePage(modal) {
    if (!modal) return;

    window.closeAllWaWorkspaceOverlays(modal);

    const app = document.querySelector('#adminApp:not(.wa-hidden), #devApp:not(.wa-hidden), #hwApp:not(.wa-hidden), #customerChatApp');
    if (!app) {
      modal.classList.remove('wa-hidden');
      return;
    }

    const sidebar = app.querySelector('#adminSidebar, #devSidebar, #hwSidebar');
    const sidebarWidth = sidebar?.getBoundingClientRect().width || 350;
    const rail = app.querySelector('.wa-rail, .dev-rail, .hw-rail');
    const railStyle = rail ? getComputedStyle(rail) : null;
    const railWidth = rail && railStyle.display !== 'none' && railStyle.position !== 'fixed'
      ? rail.getBoundingClientRect().width
      : 0;
    document.documentElement.style.setProperty('--wa-workspace-page-width', `${Math.round(sidebarWidth)}px`);
    document.documentElement.style.setProperty('--wa-workspace-page-left', `${Math.round(railWidth)}px`);

    if (app.id === 'customerChatApp') {
      const customerView = app.querySelector('#chatView:not(.wa-hidden), #loginView:not(.wa-hidden)');
      if (!customerView) {
        modal.classList.remove('wa-hidden');
        return;
      }
      app.querySelector('#userChatDropdown')?.classList.add('wa-hidden');
      app.querySelector('.chat-header')?.classList.add('wa-hidden');
      app.dataset.waWorkspaceHiddenView = customerView.id;
      customerView.classList.add('wa-hidden');
      app.querySelector('#userWorkspaceEmptyState')?.classList.remove('wa-hidden');
    } else {
      const activeChat = app.querySelector('#activeChatWrap, #devActiveChat, #hwActiveChat');
      const emptyState = app.querySelector('#emptyState, #devEmptyState, #hwEmptyState');
      activeChat?.classList.add('wa-hidden');
      emptyState?.classList.remove('wa-hidden');
    }
    app.classList.add('wa-workspace-page-open');
    modal.classList.add('wa-workspace-page');
    modal.classList.remove('wa-hidden');

    document.dispatchEvent(new CustomEvent('wa:workspace-page-open'));
  };

  window.closeWaWorkspacePage = function closeWaWorkspacePage(modal) {
    if (!modal) return;

    modal.classList.add('wa-hidden');
    modal.classList.remove('wa-workspace-page');
    const app = document.querySelector('.wa-workspace-page-open');
    if (app?.id === 'customerChatApp') {
      const hiddenViewId = app.dataset.waWorkspaceHiddenView;
      if (hiddenViewId === 'chatView' || hiddenViewId === 'loginView') {
        app.querySelector(`#${hiddenViewId}`)?.classList.remove('wa-hidden');
      }
      app.querySelector('.chat-header')?.classList.remove('wa-hidden');
      app.querySelector('#userWorkspaceEmptyState')?.classList.add('wa-hidden');
      delete app.dataset.waWorkspaceHiddenView;
    }
    app?.classList.remove('wa-workspace-page-open');
    document.dispatchEvent(new CustomEvent('wa:workspace-page-close'));
  };

  const savedTheme = localStorage.getItem(THEME_KEY)
    || (THEME_SCOPE === 'admin' ? localStorage.getItem('wa_theme') : null)
    || 'light';
  applyTheme(savedTheme);
  applyFontSize(localStorage.getItem(FONT_KEY) || 14);
  applySoundPref(localStorage.getItem(SOUND_KEY) || 'on');
  const savedVol = localStorage.getItem(VOLUME_KEY);
  applySoundVolume(savedVol === null ? 85 : savedVol);
  applyTimeFormat(localStorage.getItem(TIME_FORMAT_KEY) || '12h');
  applyDensity(localStorage.getItem(DENSITY_KEY) || 'normal');
  const savedChatBgTone = localStorage.getItem(CHAT_BG_TONE_KEY);
  applyChatBackgroundTone(savedChatBgTone === null ? 50 : savedChatBgTone);
  applyBrowserNotifStatus();

  window.addEventListener('storage', (e) => {
    if (e.key === CHAT_BG_TONE_KEY) {
      applyChatBackgroundTone(e.newValue === null ? 50 : e.newValue, false);
    }
  });

  document.addEventListener('click', (e) => {
    const anyRailBtn = e.target.closest('.wa-rail-btn, .dev-rail-btn, .hw-rail-btn');
    if (anyRailBtn && !anyRailBtn.hasAttribute('data-open-settings')) {
      const targetId = anyRailBtn.id;
      const isToggleSelf =
        (targetId === 'staffRemindersBellBtn' && !document.getElementById('staffRemindersListModal')?.classList.contains('wa-hidden')) ||
        (targetId === 'railTeamNotifBtn' && !document.querySelector('.tn-modal')?.classList.contains('wa-hidden'));
      if (!isToggleSelf) {
        window.closeAllWaWorkspaceOverlays?.();
      }
    }

    const openSettings = e.target.closest('[data-open-settings]');
    const closeSettings = e.target.closest('[data-close-settings]');
    if (openSettings) {
      const targetId = openSettings.getAttribute('data-open-settings');
      const modal = document.getElementById(targetId);
      if (modal?.hasAttribute('data-workspace-page-modal')) {
        window.openWaWorkspacePage(modal);
      } else {
        modal?.classList.remove('wa-hidden');
      }
      return;
    }
    if (closeSettings) {
      const targetId = closeSettings.getAttribute('data-close-settings');
      const modal = document.getElementById(targetId);
      if (modal?.hasAttribute('data-workspace-page-modal')) {
        window.closeWaWorkspacePage(modal);
      } else {
        modal?.classList.add('wa-hidden');
      }
      return;
    }

    if (e.target.closest('[data-theme-toggle]')) {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    } else if (e.target.closest('[data-sound-toggle]')) {
      const cur = localStorage.getItem(SOUND_KEY) || 'on';
      applySoundPref(cur === 'off' ? 'on' : 'off');
      if (cur === 'off' && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    } else if (e.target.closest('[data-time-format-toggle]')) {
      const cur = localStorage.getItem(TIME_FORMAT_KEY) || '12h';
      applyTimeFormat(cur === '24h' ? '12h' : '24h');
    } else if (e.target.closest('[data-font-dec]')) {
      const cur = Number(localStorage.getItem(FONT_KEY) || 14);
      applyFontSize(cur - 1);
    } else if (e.target.closest('[data-font-inc]')) {
      const cur = Number(localStorage.getItem(FONT_KEY) || 14);
      applyFontSize(cur + 1);
    } else if (e.target.closest('[data-density-toggle]')) {
      const cur = localStorage.getItem(DENSITY_KEY) || 'normal';
      applyDensity(cur === 'compact' ? 'normal' : 'compact');
    } else if (e.target.closest('[data-test-sound]')) {
      if (window.ChatMedia?.playNotificationChime) {
        window.ChatMedia.playNotificationChime();
      }
    } else if (e.target.closest('[data-browser-notif-toggle]')) {
      if ('Notification' in window && Notification.permission !== 'denied') {
        Notification.requestPermission().then(() => applyBrowserNotifStatus()).catch(() => {});
      }
    } else if (e.target.closest('[data-reset-settings]')) {
      applyTheme('light');
      applyFontSize(14);
      applySoundPref('on');
      applySoundVolume(85);
      applyTimeFormat('12h');
      applyDensity('normal');
      applyChatBackgroundTone(50);
    }
  });

  document.addEventListener('input', (e) => {
    const chatBgSlider = e.target.closest('[data-chat-bg-slider]');
    if (chatBgSlider) {
      applyChatBackgroundTone(chatBgSlider.value);
    }

    const slider = e.target.closest('[data-volume-slider]');
    if (slider) {
      applySoundVolume(slider.value);
    }
  });

  document.addEventListener('change', (e) => {
    const slider = e.target.closest('[data-volume-slider]');
    if (slider) {
      applySoundVolume(slider.value);
      if (window.ChatMedia?.playNotificationChime) {
        window.ChatMedia.playNotificationChime();
      }
    }
  });
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i += 1) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  let activePushToken = null;

  window.subscribeToWebPush = async function subscribeToWebPush(authToken) {
    if (authToken) activePushToken = authToken;
    const token = activePushToken;
    if (!token || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const res = await fetch('/api/push/vapid-public-key');
        if (!res.ok) return;
        const { publicKey } = await res.json();
        if (!publicKey) return;
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subscription: sub.toJSON ? sub.toJSON() : sub }),
      });
    } catch {
      // ignore push subscribe failures
    }
  };

  let askedNotifPerm = false;
  document.addEventListener('click', () => {
    if (!askedNotifPerm && 'Notification' in window && Notification.permission === 'default') {
      askedNotifPerm = true;
      Notification.requestPermission()
        .then((perm) => {
          if (perm === 'granted') window.subscribeToWebPush?.();
        })
        .catch(() => {});
    }
  }, { passive: true });

  window.updateAppBadge = function updateAppBadge(count) {
    const n = Math.max(0, Number(count) || 0);
    if ('setAppBadge' in navigator) {
      if (n > 0) navigator.setAppBadge(n).catch(() => {});
      else navigator.clearAppBadge?.().catch(() => {});
    }
  };

  function initPasswordToggles() {
    const EYE_OPEN =
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    const EYE_OFF =
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

    document.querySelectorAll('input[type="password"]').forEach((input) => {
      if (input.dataset.pwToggle === '1') return;
      input.dataset.pwToggle = '1';

      const wrap = document.createElement('div');
      wrap.style.cssText = 'position:relative;display:flex;align-items:center;';
      if (input.style.flex) wrap.style.flex = input.style.flex;
      else wrap.style.width = '100%';

      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);
      input.style.width = '100%';
      input.style.paddingRight = '38px';
      input.style.boxSizing = 'border-box';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Show password');
      btn.title = 'Show password';
      btn.innerHTML = EYE_OPEN;
      btn.style.cssText =
        'position:absolute;right:8px;top:50%;transform:translateY(-50%);background:transparent;border:none;padding:4px;cursor:pointer;color:#64748b;display:inline-flex;align-items:center;justify-content:center;line-height:1;';

      btn.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? EYE_OFF : EYE_OPEN;
        btn.title = show ? 'Hide password' : 'Show password';
        btn.setAttribute('aria-label', btn.title);
      });

      wrap.appendChild(btn);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPasswordToggles);
  } else {
    initPasswordToggles();
  }
})();
