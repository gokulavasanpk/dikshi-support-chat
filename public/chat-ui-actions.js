(() => {
  function bindChatRailActions() {
    const settingsButton = document.querySelector('.wa-rail [data-open-settings="userSettingsModal"]');
    const profileButton = document.getElementById('userRailProfileBtn');

    if (settingsButton && !settingsButton.dataset.chatUiBound) {
      settingsButton.dataset.chatUiBound = '1';
      settingsButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const modal = document.getElementById('userSettingsModal');
        if (!modal) return;
        if (typeof window.openWaWorkspacePage === 'function') window.openWaWorkspacePage(modal);
        else modal.classList.remove('wa-hidden');
      }, true);
    }

    if (profileButton && !profileButton.dataset.chatUiBound) {
      profileButton.dataset.chatUiBound = '1';
      profileButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        document.getElementById('editProfileBtn')?.click();
      }, true);
    }
  }

  bindChatRailActions();
  setTimeout(bindChatRailActions, 500);
})();
