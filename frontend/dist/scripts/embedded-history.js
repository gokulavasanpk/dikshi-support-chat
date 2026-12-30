(() => {
  const WORKSPACES = [
    {
      appId: 'adminApp',
      sidebarId: 'adminSidebar',
      mainSelector: '.wa-main-pane',
      chatsBtnId: 'railChatsBtn',
      defaultFrom: () => (window.location.pathname.replace(/\/+$/, '').endsWith('/support') ? 'support' : 'admin'),
    },
    {
      appId: 'devApp',
      sidebarId: 'devSidebar',
      mainSelector: '.dev-main',
      chatsBtnId: 'devRailQueueBtn',
      defaultFrom: () => 'developer',
    },
    {
      appId: 'hwApp',
      sidebarId: 'hwSidebar',
      mainSelector: '.hw-main',
      chatsBtnId: 'hwRailQueueBtn',
      defaultFrom: () => 'hardware',
    },
  ];

  const cfg = WORKSPACES.find((w) => document.getElementById(w.appId));
  if (!cfg) return;

  const appEl = document.getElementById(cfg.appId);
  const sidebarEl = document.getElementById(cfg.sidebarId);
  const mainEl = appEl.querySelector(cfg.mainSelector);
  const chatsBtn = document.getElementById(cfg.chatsBtnId);
  const railHistoryLink = appEl.querySelector('.wa-rail a[href*="/history"], .dev-rail a[href*="/history"], .hw-rail a[href*="/history"]');
  if (!sidebarEl || !mainEl) return;

  if (!document.getElementById('embeddedHistoryStyles')) {
    const style = document.createElement('style');
    style.id = 'embeddedHistoryStyles';
    style.textContent = `
      #embeddedHistoryPane {
        flex: 1 1 0;
        min-width: 0;
        height: 100%;
        background: #f8fafc;
        overflow: hidden;
      }
      #embeddedHistoryFrame {
        width: 100%;
        height: 100%;
        border: 0;
        display: block;
      }
      .history-open-hidden {
        display: none !important;
      }
      @media (max-width: 600px) {
        #embeddedHistoryPane {
          padding-bottom: 56px;
          box-sizing: border-box;
        }
        .dev-app.history-open .dev-rail,
        .hw-app.history-open .hw-rail {
          display: flex !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  const pane = document.createElement('div');
  pane.id = 'embeddedHistoryPane';
  pane.className = 'wa-hidden';
  const frame = document.createElement('iframe');
  frame.id = 'embeddedHistoryFrame';
  frame.title = 'Support Analytics & History';
  pane.appendChild(frame);
  appEl.appendChild(pane);

  function buildEmbedUrl(rawHref) {
    const url = new URL(rawHref || '/customer-support/history', window.location.origin);
    const basePrefix = window.location.pathname.startsWith('/customer-support') ? '/customer-support' : '';
    let pathPart = url.pathname;
    if (basePrefix && !pathPart.startsWith(`${basePrefix}/`)) {
      pathPart = `${basePrefix}${pathPart.startsWith('/') ? '' : '/'}${pathPart}`;
    }
    if (!url.searchParams.get('from')) {
      url.searchParams.set('from', cfg.defaultFrom());
    }
    url.searchParams.set('embed', '1');
    return pathPart + url.search;
  }

  function openEmbeddedHistory(rawHref) {
    window.closeAllWaWorkspaceOverlays?.();
    const targetUrl = buildEmbedUrl(rawHref);
    if (frame.getAttribute('src') !== targetUrl) {
      frame.setAttribute('src', targetUrl);
    }
    sidebarEl.classList.add('history-open-hidden');
    mainEl.classList.add('history-open-hidden');
    appEl.classList.add('history-open');
    pane.classList.remove('wa-hidden');
    chatsBtn?.classList.remove('active');
    railHistoryLink?.classList.add('active');
    if (!window.history.state?.embeddedHistory) {
      window.history.pushState(
        { embeddedHistory: true },
        '',
        `${window.location.pathname}${window.location.search}#history`
      );
    }
  }

  function closeEmbeddedHistory(fromPopState = false) {
    if (pane.classList.contains('wa-hidden')) return;
    pane.classList.add('wa-hidden');
    appEl.classList.remove('history-open');
    sidebarEl.classList.remove('history-open-hidden');
    mainEl.classList.remove('history-open-hidden');
    railHistoryLink?.classList.remove('active');
    chatsBtn?.classList.add('active');
    if (!fromPopState && window.history.state?.embeddedHistory) {
      window.history.back();
    }
  }

  window.addEventListener('popstate', () => {
    if (!pane.classList.contains('wa-hidden') && !window.history.state?.embeddedHistory) {
      closeEmbeddedHistory(true);
    } else if (pane.classList.contains('wa-hidden') && window.history.state?.embeddedHistory) {
      openEmbeddedHistory(railHistoryLink?.getAttribute('href'));
    }
  });

  document.addEventListener('wa:workspace-page-open', () => {
    closeEmbeddedHistory();
  });

  document.addEventListener('click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('a[href*="/history"]') : null;
    if (link && appEl.contains(link)) {
      e.preventDefault();
      e.stopPropagation();
      document.getElementById('sidebarMoreMenu')?.classList.add('wa-hidden');
      document.getElementById('devOutsideMenu')?.classList.add('wa-hidden');
      document.getElementById('hwOutsideMenu')?.classList.add('wa-hidden');
      openEmbeddedHistory(link.getAttribute('href'));
      return;
    }

    const railBtn = e.target instanceof Element
      ? e.target.closest('.wa-rail-btn:not([href*="/history"]), .dev-rail-btn:not([href*="/history"]), .hw-rail-btn:not([href*="/history"])')
      : null;
    if (railBtn && appEl.contains(railBtn)) {
      closeEmbeddedHistory();
    }
  });
})();
