(() => {
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  let socket = null;
  let currentToken = null;
  const activeShares = new Map();
  let viewingUserId = null;
  let peer = null;

  function getStaffToken() {
    return (
      localStorage.getItem('wa_support_admin_token') ||
      localStorage.getItem('wa_support_member_token') ||
      localStorage.getItem('wa_support_dev_token') ||
      localStorage.getItem('wa_support_hw_token') ||
      ''
    );
  }

  function ensureModal() {
    if (!document.getElementById('ssViewerStyles')) {
      const style = document.createElement('style');
      style.id = 'ssViewerStyles';
      style.textContent = `
        #ssViewerModal { position:fixed; inset:0; z-index:2700; display:flex; align-items:center; justify-content:center; padding:16px; background:rgba(15,23,42,.62); backdrop-filter:blur(4px); }
        #ssViewerModal.wa-hidden { display:none; }
        .ss-modal-card { width:min(980px,96vw); max-height:92vh; display:flex; flex-direction:column; overflow:hidden; border-radius:16px; background:#ffffff; border:1px solid #e2e8f0; box-shadow:0 24px 60px rgba(15,23,42,.28); }
        .ss-modal-header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:14px 18px; border-bottom:1px solid #e2e8f0; background:#ffffff; }
        .ss-modal-heading { display:flex; align-items:center; gap:10px; min-width:0; }
        .ss-modal-icon { width:34px; height:34px; border-radius:9px; background:#eff6ff; border:1px solid #dbeafe; color:#2563eb; display:grid; place-items:center; flex-shrink:0; }
        .ss-modal-title { font-size:15px; font-weight:700; color:#0f172a; }
        .ss-modal-status { font-size:12px; color:#64748b; }
        .ss-modal-actions { display:flex; align-items:center; gap:8px; }
        .ss-modal-body { background:#0f172a; display:flex; align-items:center; justify-content:center; flex:1; min-height:280px; max-height:calc(92vh - 68px); }
        #ssViewerVideo { width:100%; height:100%; max-height:calc(92vh - 68px); object-fit:contain; background:#0f172a; }
      `;
      document.head.appendChild(style);
    }
    if (!document.getElementById('ssViewerModal')) {
      const modal = document.createElement('div');
      modal.id = 'ssViewerModal';
      modal.className = 'wa-hidden';
      modal.innerHTML = `
        <div class="ss-modal-card">
          <div class="ss-modal-header">
            <div class="ss-modal-heading">
              <span class="ss-modal-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
              </span>
              <div>
                <div id="ssViewerTitle" class="ss-modal-title">Customer Live Screen</div>
                <div id="ssViewerStatus" class="ss-modal-status">Connecting...</div>
              </div>
            </div>
            <div class="ss-modal-actions">
              <button id="ssFullscreenBtn" type="button" class="wa-btn" style="background:#f1f5f9;color:#334155;font-size:12px;padding:7px 12px;border-radius:8px;">Fullscreen</button>
              <button id="ssCloseViewerBtn" type="button" class="wa-btn" style="background:#ef4444;color:#fff;font-size:12px;padding:7px 12px;border-radius:8px;">Close</button>
            </div>
          </div>
          <div class="ss-modal-body">
            <video id="ssViewerVideo" autoplay playsinline muted controls></video>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector('#ssCloseViewerBtn').addEventListener('click', closeViewer);
      modal.querySelector('#ssFullscreenBtn').addEventListener('click', () => {
        const video = document.getElementById('ssViewerVideo');
        if (video?.requestFullscreen) video.requestFullscreen().catch(() => {});
      });
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeViewer();
      });
    }
  }

  function isShareActive(userId, messageId) {
    const info = activeShares.get(Number(userId));
    if (!info) return false;
    if (messageId && info.messageId && Number(info.messageId) !== Number(messageId)) return false;
    return true;
  }

  function refreshChatButtons() {
    document.querySelectorAll('.ss-chat-view-btn[data-ss-user-id]').forEach((btn) => {
      const uid = Number(btn.dataset.ssUserId);
      const mid = Number(btn.dataset.ssMsgId || 0);
      const live = isShareActive(uid, mid);
      btn.disabled = !live;
      btn.textContent = live ? 'View Customer Screen' : 'Screen Share Ended';
      btn.style.background = live ? '#2563eb' : '#e2e8f0';
      btn.style.color = live ? '#ffffff' : '#64748b';
      btn.style.cursor = live ? 'pointer' : 'default';
    });
  }

  function closeViewer() {
    if (peer) {
      try { peer.close(); } catch {}
      peer = null;
    }
    viewingUserId = null;
    const video = document.getElementById('ssViewerVideo');
    if (video) video.srcObject = null;
    document.getElementById('ssViewerModal')?.classList.add('wa-hidden');
  }

  function openViewer(userId, messageId) {
    if (!isShareActive(userId, messageId)) {
      refreshChatButtons();
      return;
    }
    ensureModal();
    closeViewer();
    viewingUserId = Number(userId);
    const info = activeShares.get(viewingUserId);
    const titleEl = document.getElementById('ssViewerTitle');
    const statusEl = document.getElementById('ssViewerStatus');
    if (titleEl) titleEl.textContent = `${info?.userName || 'Customer'} — Live Screen`;
    if (statusEl) statusEl.textContent = 'Connecting to customer screen...';
    document.getElementById('ssViewerModal')?.classList.remove('wa-hidden');
    if (socket?.connected) {
      socket.emit('screenshare:request', { userId: viewingUserId });
    }
  }

  function connect() {
    const token = getStaffToken();
    if (!token || token === currentToken || typeof window.io !== 'function') return;
    currentToken = token;
    if (socket) socket.disconnect();
    socket = window.io({ auth: { token }, reconnection: true, reconnectionDelay: 1000 });

    socket.on('screenshare:active_list', (list) => {
      activeShares.clear();
      (list || []).forEach((item) => {
        if (item?.userId) activeShares.set(Number(item.userId), item);
      });
      refreshChatButtons();
    });

    socket.on('screenshare:started', (item) => {
      if (!item?.userId) return;
      activeShares.set(Number(item.userId), item);
      refreshChatButtons();
    });

    socket.on('screenshare:stopped', ({ userId }) => {
      const uid = Number(userId);
      activeShares.delete(uid);
      refreshChatButtons();
      if (viewingUserId === uid) {
        const statusEl = document.getElementById('ssViewerStatus');
        if (statusEl) statusEl.textContent = 'Customer stopped sharing screen.';
        setTimeout(() => {
          if (viewingUserId === uid) closeViewer();
        }, 1200);
      }
    });

    socket.on('screenshare:offer', async ({ userId, sdp }) => {
      if (Number(userId) !== viewingUserId || !sdp) return;
      if (peer) {
        try { peer.close(); } catch {}
      }
      peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peer.ontrack = (event) => {
        const video = document.getElementById('ssViewerVideo');
        if (video && event.streams[0]) {
          video.srcObject = event.streams[0];
          const statusEl = document.getElementById('ssViewerStatus');
          if (statusEl) statusEl.textContent = 'Live • View-only screen share';
        }
      };
      peer.onicecandidate = (e) => {
        if (e.candidate && socket?.connected) {
          socket.emit('screenshare:ice', { userId: viewingUserId, candidate: e.candidate });
        }
      };
      try {
        await peer.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socket.emit('screenshare:answer', { userId: viewingUserId, sdp: peer.localDescription });
      } catch {
        const statusEl = document.getElementById('ssViewerStatus');
        if (statusEl) statusEl.textContent = 'Connection failed. Close and try again.';
      }
    });

    socket.on('screenshare:ice', async ({ userId, candidate }) => {
      if (Number(userId) === viewingUserId && peer && candidate) {
        try { await peer.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
      }
    });
  }

  window.ScreenShareViewer = {
    open: openViewer,
    isActive: isShareActive,
    refreshButtons: refreshChatButtons,
  };

  connect();
  setInterval(connect, 1500);
})();
