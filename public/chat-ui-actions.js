(() => {
  function showChatModal(modal) {
    if (!modal) return;
    const app = document.getElementById('customerChatApp');
    app?.classList.remove('wa-workspace-page-open');
    app?.querySelector('#chatView')?.classList.remove('wa-hidden');
    app?.querySelector('#userWorkspaceEmptyState')?.classList.add('wa-hidden');
    app?.querySelector('.chat-header')?.classList.remove('wa-hidden');
    modal.classList.remove('wa-hidden', 'wa-workspace-page');
    modal.style.setProperty('display', 'flex', 'important');
    modal.style.setProperty('z-index', '10000', 'important');
  }

  window.chatOpenSettings = (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    const modal = document.getElementById('userSettingsModal');
    if (typeof window.openWaWorkspacePage === 'function') window.openWaWorkspacePage(modal);
    else showChatModal(modal);
  };

  window.chatOpenProfile = (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    document.getElementById('editProfileBtn')?.click();
    setTimeout(() => {
      const modal = document.getElementById('userProfileModal');
      if (modal?.classList.contains('wa-hidden')) {
        if (typeof window.openWaWorkspacePage === 'function') window.openWaWorkspacePage(modal);
        else showChatModal(modal);
      }
    }, 0);
  };

  function wireChatRailButtons() {
    const settingsButton = document.getElementById('userRailSettingsBtn');
    const profileButton = document.getElementById('userRailProfileBtn');
    const notificationButton = document.getElementById('teamNotificationBellBtn');

    if (settingsButton) settingsButton.onclick = window.chatOpenSettings;
    if (profileButton) profileButton.onclick = window.chatOpenProfile;
    if (notificationButton) {
      notificationButton.onclick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        window.openTeamNotifications?.();
      };
    }
  }

  wireChatRailButtons();
  window.addEventListener('load', wireChatRailButtons);
  setTimeout(wireChatRailButtons, 250);

  document.addEventListener('click', (event) => {
    const notificationButton = event.target.closest?.('#teamNotificationBellBtn');
    if (notificationButton) {
      event.preventDefault();
      event.stopPropagation();
      window.openTeamNotifications?.();
      return;
    }

    const settingsButton = event.target.closest?.('#userRailSettingsBtn, .wa-rail [data-open-settings="userSettingsModal"]');
    if (settingsButton) {
      window.chatOpenSettings(event);
      return;
    }

    const profileButton = event.target.closest?.('#userRailProfileBtn');
    if (profileButton) {
      window.chatOpenProfile(event);
    }
  }, true);
})();
