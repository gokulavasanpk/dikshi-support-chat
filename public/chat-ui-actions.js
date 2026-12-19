(() => {
  function showChatModal(modal) {
    if (!modal) return;
    const app = document.getElementById('customerChatApp');
    app?.classList.remove('wa-workspace-page-open');
    app?.querySelector('#chatView')?.classList.remove('wa-hidden');
    app?.querySelector('#userWorkspaceEmptyState')?.classList.add('wa-hidden');
    app?.querySelector('.chat-header')?.classList.remove('wa-hidden');
    modal.classList.remove('wa-hidden', 'wa-workspace-page');
    modal.style.display = 'flex';
  }

  function bindChatRailActions() {
    const settingsButton = document.querySelector('.wa-rail [data-open-settings="userSettingsModal"]');
    const profileButton = document.getElementById('userRailProfileBtn');

    if (settingsButton && !settingsButton.dataset.chatUiBound) {
      settingsButton.dataset.chatUiBound = '1';
      settingsButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const modal = document.getElementById('userSettingsModal');
        showChatModal(modal);
      }, true);
    }

    if (profileButton && !profileButton.dataset.chatUiBound) {
      profileButton.dataset.chatUiBound = '1';
      profileButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        document.getElementById('editProfileBtn')?.click();
        setTimeout(() => showChatModal(document.getElementById('userProfileModal')), 0);
      }, true);
    }
  }

  bindChatRailActions();
  setTimeout(bindChatRailActions, 500);
})();
