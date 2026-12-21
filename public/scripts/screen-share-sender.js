(() => {
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  let socket = null;
  let currentToken = null;
  let localStream = null;
  const peers = new Map();

  function getUserToken() {
    return window.__GET_USER_TOKEN__?.() || localStorage.getItem('wa_support_user_token') || '';
  }

  function ensureBanner() {
    let banner = document.getElementById('ssSenderBanner');
    if (banner) return banner;
    banner = document.createElement('div');
    banner.id = 'ssSenderBanner';
    banner.style.cssText = 'display:none;position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2600;align-items:center;gap:10px;padding:8px 14px;border-radius:999px;background:#0f172a;color:#ffffff;box-shadow:0 12px 30px rgba(15,23,42,.28);font-size:12.5px;font-weight:600;border:1px solid rgba(255,255,255,.15);';
    banner.innerHTML = `
      <span style="width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 4px rgba(34,197,94,.25);"></span>
      <span>Sharing your screen live with Support</span>
      <button id="ssStopBtn" type="button" style="border:0;border-radius:999px;padding:4px 11px;background:#ef4444;color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">Stop Sharing</button>
    `;
    document.body.appendChild(banner);
    banner.querySelector('#ssStopBtn').addEventListener('click', stopSharing);
    return banner;
  }

  function syncButton(active) {
    const btn = document.getElementById('shareScreenBtn');
    const label = btn?.querySelector('span');
    if (label) label.textContent = active ? 'Stop Screen' : 'Share Screen';
    if (btn) {
      btn.style.background = active ? '#fef2f2' : '';
      btn.style.color = active ? '#dc2626' : '';
      btn.style.borderColor = active ? '#fca5a5' : '';
    }
    const banner = ensureBanner();
    banner.style.display = active ? 'flex' : 'none';
  }

  function closePeer(viewerSocketId) {
    const pc = peers.get(viewerSocketId);
    if (pc) {
      try { pc.close(); } catch {}
      peers.delete(viewerSocketId);
    }
  }

  function stopSharing() {
    peers.forEach((_, vid) => closePeer(vid));
    if (localStream) {
      localStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      localStream = null;
    }
    if (socket?.connected) {
      socket.emit('screenshare:stop');
    }
    syncButton(false);
  }

  function connectSocket() {
    const token = getUserToken();
    if (!token || typeof window.io !== 'function') return null;
    if (socket && token === currentToken) return socket;
    currentToken = token;
    if (socket) socket.disconnect();
    socket = window.io({ auth: { token }, reconnection: true, reconnectionDelay: 1000 });

    socket.on('screenshare:request', async ({ viewerSocketId }) => {
      if (!localStream || !viewerSocketId) return;
      closePeer(viewerSocketId);
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peers.set(viewerSocketId, pc);
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
      pc.onicecandidate = (e) => {
        if (e.candidate && socket?.connected) {
          socket.emit('screenshare:ice', { targetSocketId: viewerSocketId, candidate: e.candidate });
        }
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          closePeer(viewerSocketId);
        }
      };
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('screenshare:offer', { viewerSocketId, sdp: pc.localDescription });
      } catch {
        closePeer(viewerSocketId);
      }
    });

    socket.on('screenshare:answer', async ({ viewerSocketId, sdp }) => {
      const pc = peers.get(viewerSocketId);
      if (pc && sdp) {
        try { await pc.setRemoteDescription(new RTCSessionDescription(sdp)); } catch {}
      }
    });

    socket.on('screenshare:ice', async ({ viewerSocketId, candidate }) => {
      const pc = peers.get(viewerSocketId);
      if (pc && candidate) {
        try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
      }
    });

    return socket;
  }

  async function startSharing() {
    if (localStream) {
      stopSharing();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      alert('Live screen sharing is supported on desktop/laptop browsers (Chrome or Edge).');
      return;
    }
    const sock = connectSocket();
    if (!sock) {
      alert('Please start the chat first before sharing your screen.');
      return;
    }
    try {
      localStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });
      const [videoTrack] = localStream.getVideoTracks();
      if (videoTrack) {
        videoTrack.addEventListener('ended', stopSharing);
      }
      syncButton(true);
      if (sock.connected) sock.emit('screenshare:start');
      else sock.once('connect', () => sock.emit('screenshare:start'));
    } catch (err) {
      localStream = null;
      syncButton(false);
      if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') {
        alert('Could not start screen share: ' + (err?.message || 'Permission denied'));
      }
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#shareScreenBtn');
    if (btn) startSharing();
  });

  window.addEventListener('beforeunload', () => {
    if (localStream) stopSharing();
  });

  connectSocket();
  setInterval(connectSocket, 2000);
})();
