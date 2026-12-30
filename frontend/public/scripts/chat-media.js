window.ChatMedia = (() => {
  function renderMessageContent(bubble, msg) {
    if (msg.deleted_for_everyone) {
      const del = document.createElement('span');
      del.className = 'wa-deleted-text';
      del.textContent = '🚫 This message was deleted';
      bubble.appendChild(del);
      return;
    }

    if (msg.reply_to_body) {
      const quote = document.createElement('div');
      quote.className = 'wa-reply-quote';
      const quoteSender = document.createElement('strong');
      quoteSender.textContent = msg.reply_to_sender || 'Message';
      const quoteBody = document.createElement('span');
      quoteBody.textContent = msg.reply_to_body;
      quote.append(quoteSender, quoteBody);
      bubble.appendChild(quote);
    }

    if (msg.msg_type === 'request') {
      try {
        const req = JSON.parse(msg.body || '{}');
        const card = document.createElement('div');
        card.className = 'wa-request-card';

        const titles = {
          call: '📞 Call Request',
          demo: '🖥️ Product Demo Request',
          ultraviewer: '🔗 UltraViewer Remote Connect',
          printer: '🖨️ Printer Request',
          printer_roll: '🧾 Printer Roll Request',
          billing_machine: '💳 Billing Machine Request',
        };
        const titleEl = document.createElement('div');
        titleEl.className = 'wa-request-title';
        titleEl.textContent = titles[req.kind] || 'Support Request';
        card.appendChild(titleEl);

        if (req.shop || req.phone) {
          const infoRow = document.createElement('div');
          infoRow.className = 'wa-request-row';
          infoRow.textContent = [req.shop ? `Shop: ${req.shop}` : '', req.phone ? `Phone: ${req.phone}` : '']
            .filter(Boolean)
            .join(' • ');
          card.appendChild(infoRow);
        }

        if (req.kind === 'ultraviewer') {
          const idRow = document.createElement('div');
          idRow.className = 'wa-request-row';
          idRow.innerHTML = '<strong>UltraViewer ID:</strong> ';
          const idVal = document.createElement('span');
          idVal.textContent = req.uvId || 'Not provided';
          idRow.appendChild(idVal);

          if (req.uvId) {
            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'wa-copy-btn';
            copyBtn.textContent = 'Copy ID';
            copyBtn.addEventListener('click', () => {
              navigator.clipboard?.writeText(req.uvId);
              copyBtn.textContent = 'Copied!';
              setTimeout(() => {
                copyBtn.textContent = 'Copy ID';
              }, 1500);
            });
            idRow.appendChild(copyBtn);
          }
          card.appendChild(idRow);

          if (req.uvPass) {
            const passRow = document.createElement('div');
            passRow.className = 'wa-request-row';
            passRow.innerHTML = '<strong>Password:</strong> ';
            const passVal = document.createElement('span');
            passVal.textContent = req.uvPass;
            passRow.appendChild(passVal);
            card.appendChild(passRow);
          }
        }

        if (req.note) {
          const noteRow = document.createElement('div');
          noteRow.className = 'wa-request-row';
          noteRow.innerHTML = '<strong>Note:</strong> ';
          const noteVal = document.createElement('span');
          noteVal.textContent = req.note;
          noteRow.appendChild(noteVal);
          card.appendChild(noteRow);
        }

        bubble.appendChild(card);
        return;
      } catch {
        // fallback to plain text below
      }
    }

    if (msg.msg_type === 'feedback_request') {
      const card = document.createElement('div');
      card.className = 'wa-request-card';
      card.style.minWidth = '240px';
      const submittedMatch = String(msg.file_name || '').match(/^feedback_submitted(?::(\d))?$/);
      if (submittedMatch) {
        const starLabel = submittedMatch[1] ? `${submittedMatch[1]}★ ` : '';
        card.innerHTML = window.__IS_CUSTOMER_CHAT__
          ? `<div class="wa-request-title" style="color:#15803d;">✓ Thank you for your ${starLabel}feedback!</div>`
          : `<div class="wa-request-title" style="color:#15803d;">✓ Customer submitted ${starLabel}feedback</div>`;
        bubble.appendChild(card);
        return;
      }
      const titleEl = document.createElement('div');
      titleEl.className = 'wa-request-title';
      titleEl.textContent = window.__IS_CUSTOMER_CHAT__ ? '⭐ Rate Our Support Service' : '⭐ Feedback Request Sent';
      card.appendChild(titleEl);

      if (!window.__IS_CUSTOMER_CHAT__) {
        const sub = document.createElement('div');
        sub.className = 'wa-request-row';
        sub.textContent = 'Customer received the 5-star feedback form.';
        card.appendChild(sub);
        bubble.appendChild(card);
        return;
      }

      const sub = document.createElement('div');
      sub.className = 'wa-request-row';
      sub.textContent = 'Tap 1–5 stars and share quick feedback:';
      card.appendChild(sub);

      let selectedRating = 5;
      const selectedTags = new Set();
      const HIGH_TAGS = ['Fast Support', 'Very Helpful', 'Problem Solved', 'Polite Staff'];
      const LOW_TAGS = ['Slow Response', 'Issue Not Solved', 'Need Follow-up', 'Better Explanation'];

      const starsRow = document.createElement('div');
      starsRow.style.cssText = 'display:flex;gap:4px;margin:6px 0 8px;';
      const tagsRow = document.createElement('div');
      tagsRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;';

      function renderTagChips() {
        tagsRow.innerHTML = '';
        const list = selectedRating >= 4 ? HIGH_TAGS : LOW_TAGS;
        list.forEach((tag) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          const active = selectedTags.has(tag);
          btn.textContent = tag;
          btn.style.cssText = `border:1px solid ${active ? '#1d6ce0' : '#cbd5e1'};background:${active ? '#1d6ce0' : '#f8fafc'};color:${active ? '#fff' : '#334155'};border-radius:999px;padding:3px 9px;font-size:11px;font-weight:600;cursor:pointer;`;
          btn.addEventListener('click', () => {
            if (selectedTags.has(tag)) selectedTags.delete(tag);
            else selectedTags.add(tag);
            renderTagChips();
          });
          tagsRow.appendChild(btn);
        });
      }

      function renderStars() {
        starsRow.innerHTML = '';
        for (let s = 1; s <= 5; s += 1) {
          const sb = document.createElement('button');
          sb.type = 'button';
          sb.textContent = s <= selectedRating ? '★' : '☆';
          sb.style.cssText = `border:none;background:transparent;font-size:22px;line-height:1;cursor:pointer;padding:0 2px;color:${s <= selectedRating ? '#f59e0b' : '#cbd5e1'};`;
          sb.addEventListener('click', () => {
            const wasHigh = selectedRating >= 4;
            selectedRating = s;
            if ((s >= 4) !== wasHigh) selectedTags.clear();
            renderStars();
            renderTagChips();
          });
          starsRow.appendChild(sb);
        }
      }

      renderStars();
      renderTagChips();

      const commentInput = document.createElement('input');
      commentInput.type = 'text';
      commentInput.placeholder = 'Write a short comment (optional)...';
      commentInput.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:6px 9px;font-size:12px;margin-bottom:8px;outline:none;';

      const submitBtn = document.createElement('button');
      submitBtn.type = 'button';
      submitBtn.textContent = 'Submit Feedback';
      submitBtn.style.cssText = 'width:100%;border:none;border-radius:9px;background:#2563eb;color:#fff;font-size:12px;font-weight:600;padding:8px 10px;cursor:pointer;margin-bottom:4px;';
      submitBtn.addEventListener('click', async () => {
        const tok = window.__GET_USER_TOKEN__?.();
        if (!tok) return;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
        try {
          const res = await fetch('/api/chat/feedback', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${tok}`,
            },
            body: JSON.stringify({
              rating: selectedRating,
              quickTags: Array.from(selectedTags).join(', '),
              comment: commentInput.value.trim(),
            }),
          });
          if (res.ok) {
            msg.file_name = `feedback_submitted:${selectedRating}`;
            card.innerHTML = `<div class="wa-request-title" style="color:#15803d;">✓ Thank you for your ${selectedRating}★ feedback!</div>`;
          } else {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Feedback';
          }
        } catch {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Feedback';
        }
      });

      card.append(starsRow, tagsRow, commentInput, submitBtn);
      bubble.appendChild(card);
      return;
    }

    if (msg.msg_type === 'location_request') {
      const card = document.createElement('div');
      card.className = 'wa-request-card';
      card.style.minWidth = '240px';
      const titleEl = document.createElement('div');
      titleEl.className = 'wa-request-title';
      titleEl.textContent = window.__IS_CUSTOMER_CHAT__ ? '📍 Share Your Shop Location' : '📍 Location Request Sent';
      card.appendChild(titleEl);

      if (!window.__IS_CUSTOMER_CHAT__) {
        const sub = document.createElement('div');
        sub.className = 'wa-request-row';
        sub.textContent = 'Asked customer for current GPS or Google Maps location.';
        card.appendChild(sub);
        bubble.appendChild(card);
        return;
      }

      const sub = document.createElement('div');
      sub.className = 'wa-request-row';
      sub.textContent = 'Our Field Technician needs your location to visit your shop:';
      card.appendChild(sub);

      const gpsBtn = document.createElement('button');
      gpsBtn.type = 'button';
      gpsBtn.textContent = '📍 Share Current GPS Location';
      gpsBtn.style.cssText = 'width:100%;border:none;border-radius:9px;background:#2563eb;color:#fff;font-size:12px;font-weight:600;padding:8px 10px;cursor:pointer;margin:6px 0 8px;';
      gpsBtn.addEventListener('click', () => {
        if (!navigator.geolocation) {
          alert('GPS is not supported on this browser. Please paste your Google Maps link or address below.');
          return;
        }
        gpsBtn.disabled = true;
        gpsBtn.textContent = 'Getting GPS location...';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = pos.coords.latitude.toFixed(6);
            const lng = pos.coords.longitude.toFixed(6);
            const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;
            window.__SEND_USER_LOCATION__?.(`Current GPS Location (${lat}, ${lng})`, mapUrl);
            card.innerHTML = '<div class="wa-request-title" style="color:#15803d;">✓ Current GPS Location Shared!</div>';
          },
          () => {
            gpsBtn.disabled = false;
            gpsBtn.textContent = '📍 Share Current GPS Location';
            alert('Location permission denied. Please paste your Google Maps link or shop address below.');
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      });

      const manualInput = document.createElement('input');
      manualInput.type = 'text';
      manualInput.placeholder = 'Or paste Google Maps link / address...';
      manualInput.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:6px 9px;font-size:12px;margin-bottom:6px;outline:none;';

      const sendManualBtn = document.createElement('button');
      sendManualBtn.type = 'button';
      sendManualBtn.textContent = 'Send Google Location / Address';
      sendManualBtn.style.cssText = 'width:100%;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;color:#0f172a;font-size:12px;font-weight:600;padding:6px 10px;cursor:pointer;';
      sendManualBtn.addEventListener('click', () => {
        const val = manualInput.value.trim();
        if (!val) return;
        const isUrl = /^https?:\/\//i.test(val);
        const mapUrl = isUrl ? val : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(val)}`;
        window.__SEND_USER_LOCATION__?.(val, mapUrl);
        card.innerHTML = '<div class="wa-request-title" style="color:#15803d;">✓ Location Shared!</div>';
      });

      card.append(gpsBtn, manualInput, sendManualBtn);
      bubble.appendChild(card);
      return;
    }

    if (msg.msg_type === 'screenshare') {
      const card = document.createElement('div');
      card.className = 'wa-request-card';
      const titleEl = document.createElement('div');
      titleEl.className = 'wa-request-title';
      titleEl.textContent = '📺 Live Screen Share';
      card.appendChild(titleEl);
      const info = document.createElement('div');
      info.className = 'wa-request-row';
      if (window.ScreenShareViewer) {
        const live = window.ScreenShareViewer.isActive(msg.user_id, msg.id);
        info.textContent = live
          ? 'Customer is sharing their screen live.'
          : 'Screen share session.';
        card.appendChild(info);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wa-btn ss-chat-view-btn';
        btn.dataset.ssUserId = String(msg.user_id || '');
        btn.dataset.ssMsgId = String(msg.id || '');
        btn.disabled = !live;
        btn.textContent = live ? 'View Customer Screen' : 'Screen Share Ended';
        btn.style.cssText = `margin-top:8px;padding:7px 12px;border-radius:8px;border:0;font-size:12px;font-weight:700;background:${live ? '#2563eb' : '#e2e8f0'};color:${live ? '#ffffff' : '#64748b'};cursor:${live ? 'pointer' : 'default'};`;
        btn.addEventListener('click', () => {
          window.ScreenShareViewer?.open(msg.user_id, msg.id);
        });
        card.appendChild(btn);
      } else {
        info.textContent = 'You shared your screen live with the support team.';
        card.appendChild(info);
      }
      bubble.appendChild(card);
      return;
    }

    if (msg.msg_type === 'location') {
      const card = document.createElement('div');
      card.className = 'wa-request-card';
      const titleEl = document.createElement('div');
      titleEl.className = 'wa-request-title';
      titleEl.textContent = '📍 Shop Location Shared';
      card.appendChild(titleEl);
      if (msg.body) {
        const info = document.createElement('div');
        info.className = 'wa-request-row';
        info.textContent = msg.body;
        card.appendChild(info);
      }
      if (msg.file_url) {
        const link = document.createElement('a');
        link.href = msg.file_url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = '🗺️ Open in Google Maps ↗';
        link.style.cssText = 'display:inline-block;margin-top:6px;padding:5px 10px;border-radius:8px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;font-weight:700;font-size:12px;text-decoration:none;';
        card.appendChild(link);
      }
      bubble.appendChild(card);
      return;
    }

    if (msg.msg_type === 'image' && msg.file_url) {
      const link = document.createElement('a');
      link.href = msg.file_url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';

      const img = document.createElement('img');
      img.src = msg.file_url;
      img.alt = msg.file_name || 'Photo';
      img.className = 'wa-media-img';
      link.appendChild(img);
      bubble.appendChild(link);
    } else if (msg.msg_type === 'audio' && msg.file_url) {
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.src = msg.file_url;
      audio.className = 'wa-media-audio';
      bubble.appendChild(audio);
    } else if (msg.msg_type === 'file' && msg.file_url) {
      const p = window.location.pathname || '';
      const activeTok = (p.startsWith('/chat') || p.startsWith('/customer-support'))
        ? (localStorage.getItem('wa_support_user_token') || '')
        : p.startsWith('/support')
          ? (localStorage.getItem('wa_support_member_token') || '')
          : p.startsWith('/developer')
            ? (localStorage.getItem('wa_support_dev_token') || '')
            : p.startsWith('/hardware')
              ? (localStorage.getItem('wa_support_hw_token') || '')
              : (localStorage.getItem('wa_support_admin_token') || '');
      const profileScope = `${p}:${activeTok.slice(-12)}`;
      const DL_STORE_KEY = `wa_downloaded_files_v2:${profileScope}`;
      const fileKey = String(msg.file_url || msg.id || '');
      const getDownloadedSet = () => {
        try {
          return new Set(JSON.parse(localStorage.getItem(DL_STORE_KEY) || '[]'));
        } catch {
          return new Set();
        }
      };
      const markDownloaded = (key) => {
        const set = getDownloadedSet();
        set.add(key);
        localStorage.setItem(DL_STORE_KEY, JSON.stringify(Array.from(set).slice(-300)));
      };

      let downloaded = getDownloadedSet().has(fileKey);
      const fileCard = document.createElement('a');
      fileCard.href = msg.file_url;
      fileCard.target = '_blank';
      fileCard.rel = 'noopener noreferrer';
      fileCard.className = 'wa-media-file';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'wa-media-file-name';
      nameSpan.textContent = `📄 ${msg.file_name || 'Document'}`;
      fileCard.appendChild(nameSpan);

      const dlIcon = document.createElement('span');
      dlIcon.className = 'wa-media-file-dl';
      dlIcon.title = 'Download file';
      dlIcon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
      if (!downloaded) {
        fileCard.appendChild(dlIcon);
      }

      fileCard.addEventListener('click', (e) => {
        e.preventDefault();
        if (!downloaded) {
          const tempA = document.createElement('a');
          tempA.href = msg.file_url;
          tempA.download = msg.file_name || 'download';
          document.body.appendChild(tempA);
          tempA.click();
          tempA.remove();
          downloaded = true;
          markDownloaded(fileKey);
          if (dlIcon.parentNode) dlIcon.remove();
        } else {
          window.open(msg.file_url, '_blank', 'noopener,noreferrer');
        }
      });

      bubble.classList.add('wa-bubble-has-file');
      bubble.appendChild(fileCard);
    }

    if (msg.body) {
      const textSpan = document.createElement('span');
      textSpan.textContent = msg.body;
      bubble.appendChild(textSpan);
    }
  }

  async function uploadChatFile(file, token) {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Upload failed');
    }
    return data;
  }

  function setupVoiceRecorder({
    recordBtn,
    recordingBar,
    timerEl,
    cancelBtn,
    stopSendBtn,
    onRecorded,
  }) {
    let mediaRecorder = null;
    let stream = null;
    let chunks = [];
    let cancelled = false;
    let timerInterval = null;
    let seconds = 0;

    function resetUI() {
      clearInterval(timerInterval);
      timerInterval = null;
      seconds = 0;
      timerEl.textContent = '0:00';
      recordingBar.classList.add('wa-hidden');
      recordBtn.disabled = false;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
      mediaRecorder = null;
    }

    recordBtn.addEventListener('click', async () => {
      if (mediaRecorder) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        alert('Audio recording is not supported in this browser.');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        cancelled = false;
        mediaRecorder = new MediaRecorder(stream);

        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          const wasCancelled = cancelled;
          const mimeType = mediaRecorder?.mimeType || 'audio/webm';
          const blob = new Blob(chunks, { type: mimeType });
          resetUI();

          if (!wasCancelled && blob.size > 0) {
            const ext = mimeType.includes('ogg') ? 'ogg' : mimeType.includes('mp4') ? 'm4a' : 'webm';
            const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: mimeType });
            await onRecorded(file);
          }
        };

        mediaRecorder.start();
        recordBtn.disabled = true;
        recordingBar.classList.remove('wa-hidden');
        seconds = 0;
        timerEl.textContent = '0:00';
        timerInterval = setInterval(() => {
          seconds += 1;
          const m = Math.floor(seconds / 60);
          const s = String(seconds % 60).padStart(2, '0');
          timerEl.textContent = `${m}:${s}`;
        }, 1000);
      } catch {
        resetUI();
        alert('Microphone permission is required to record audio.');
      }
    });

    cancelBtn.addEventListener('click', () => {
      if (!mediaRecorder) return;
      cancelled = true;
      mediaRecorder.stop();
    });

    stopSendBtn.addEventListener('click', () => {
      if (!mediaRecorder) return;
      cancelled = false;
      mediaRecorder.stop();
    });
  }

  let activeDropdown = null;
  document.addEventListener('click', () => {
    if (activeDropdown) {
      activeDropdown.dropdown.classList.add('wa-hidden');
      activeDropdown.btn.classList.remove('open');
      activeDropdown.bubble.style.zIndex = '';
      activeDropdown.row.style.zIndex = '';
      activeDropdown = null;
    }
  });

  function prepareReply(input, message) {
    const reply = {
      id: Number(message?.id) || null,
      sender: String(message?.sender_name || message?.sender_role || 'Message'),
      body: String(message?.body || message?.file_name || '').trim().slice(0, 500),
    };
    input.dataset.replyTo = JSON.stringify(reply);
    const form = input.closest('.wa-composer');
    if (form) {
      let preview = form.querySelector('.wa-reply-preview');
      if (!preview) {
        preview = document.createElement('div');
        preview.className = 'wa-reply-preview';
        form.insertBefore(preview, form.firstChild);
      }
      preview.innerHTML = '';
      const text = document.createElement('span');
      text.textContent = `${reply.sender}: ${reply.body}`;
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = '×';
      close.title = 'Cancel reply';
      close.addEventListener('click', () => clearReply(input));
      preview.append(text, close);
      form.classList.add('has-reply');
    }
    input.focus();
  }

  function getReply(input) {
    try {
      return input.dataset.replyTo ? JSON.parse(input.dataset.replyTo) : null;
    } catch {
      return null;
    }
  }

  function getViewScope() {
    const p = (window.location.pathname || '').toLowerCase().replace(/\/+$/, '');
    if (p.endsWith('/support')) return 'support';
    if (p.endsWith('/admin') || p.includes('/manage-support/admin')) return 'admin';
    if (p.endsWith('/developer')) return 'developer';
    if (p.endsWith('/hardware')) return 'hardware';
    return 'customer';
  }

  function isMessageHiddenForMe(msg) {
    if (!msg || !msg.id) return false;
    const scope = getViewScope();
    if (localStorage.getItem(`wa_del_me_${scope}_${msg.id}`) === '1') return true;
    const userKey = msg.user_id || 'self';
    const clearBefore = Number(localStorage.getItem(`wa_clear_before_${scope}_${userKey}`) || 0);
    if (clearBefore > 0 && Number(msg.id) <= clearBefore) return true;
    return false;
  }

  document.addEventListener('click', (e) => {
    const clearBtn = e.target instanceof Element ? e.target.closest('[data-clear-chat-history]') : null;
    if (!clearBtn) return;
    clearBtn.closest('.wa-header-dropdown')?.classList.add('wa-hidden');
    const container = document.querySelector(
      '#adminMessagesList, #devMessagesList, #hwMessagesList, #messagesList'
    );
    if (!container) return;
    if (!window.confirm('Clear all messages in this chat for you?')) return;
    let maxId = 0;
    container.querySelectorAll('[data-msg-id]').forEach((el) => {
      const id = Number(el.dataset.msgId || 0);
      if (id > maxId) maxId = id;
    });
    const scope = getViewScope();
    const userKey = container.dataset.activeUserId || 'self';
    if (maxId > 0) {
      localStorage.setItem(`wa_clear_before_${scope}_${userKey}`, String(maxId));
    }
    container.innerHTML = '';
    syncPinnedBanner(container);
  });

  function clearReply(input) {
    delete input.dataset.replyTo;
    const form = input.closest('.wa-composer');
    form?.querySelector('.wa-reply-preview')?.remove();
    form?.classList.remove('has-reply');
  }

  function getPinPreviewText(msg) {
    if (!msg) return 'Pinned message';
    const body = String(msg.body || '').trim();
    if (body) return body.replace(/\s+/g, ' ');
    const t = String(msg.msg_type || '').toLowerCase();
    if (t === 'image') return `📷 ${msg.file_name || 'Photo'}`;
    if (t === 'video') return `🎥 ${msg.file_name || 'Video'}`;
    if (t === 'audio') return '🎤 Voice message';
    if (t === 'file') return `📄 ${msg.file_name || 'Document'}`;
    if (t === 'location') return '📍 Location';
    if (t === 'screen_share') return '🖥️ Screen share';
    if (t === 'feedback_request') return '⭐ Feedback request';
    return 'Pinned message';
  }

  function ensurePinObserver(container) {
    if (!container || container.__waPinObserver) return;
    let rafId = 0;
    const obs = new MutationObserver(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => syncPinnedBanner(container));
    });
    obs.observe(container, { childList: true });
    container.__waPinObserver = obs;
  }

  function syncPinnedBanner(container) {
    if (!container || !container.parentElement) return;
    let banner = container.parentElement.querySelector(':scope > .wa-pinned-banner');
    const pinnedBubbles = Array.from(container.querySelectorAll('.wa-pinned'));
    if (!pinnedBubbles.length) {
      if (banner) banner.classList.add('wa-hidden');
      return;
    }

    if (!banner) {
      banner = document.createElement('div');
      banner.className = 'wa-pinned-banner';
      banner.innerHTML = `
        <div class="wa-pinned-banner-accent"></div>
        <div class="wa-pinned-banner-icon" aria-hidden="true">📌</div>
        <div class="wa-pinned-banner-content">
          <div class="wa-pinned-banner-title">
            <span>Pinned Message</span>
            <span class="wa-pinned-banner-count"></span>
          </div>
          <div class="wa-pinned-banner-text"></div>
        </div>
        <div class="wa-pinned-banner-actions wa-hidden">
          <button type="button" class="wa-pinned-nav-btn" data-pin-act="up" title="Previous pinned message" aria-label="Previous pinned message">▲</button>
          <button type="button" class="wa-pinned-nav-btn" data-pin-act="down" title="Next pinned message" aria-label="Next pinned message">▼</button>
          <button type="button" class="wa-pinned-nav-btn" data-pin-act="list" title="All pinned messages" aria-label="All pinned messages">▾</button>
        </div>
        <button type="button" class="wa-pinned-banner-close" title="Unpin message" aria-label="Unpin message">✕</button>
        <div class="wa-pinned-dropdown wa-hidden"></div>
      `;
      container.parentElement.insertBefore(banner, container);
      banner.__pinIdx = pinnedBubbles.length - 1;

      const jumpToPin = (idx) => {
        const list = Array.from(container.querySelectorAll('.wa-pinned'));
        if (!list.length) return;
        const safeIdx = ((idx % list.length) + list.length) % list.length;
        banner.__pinIdx = safeIdx;
        const targetBubble = list[safeIdx];
        const targetRow = targetBubble.closest('.wa-msg-row') || targetBubble;
        targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetBubble.classList.remove('wa-pin-highlight');
        void targetBubble.offsetWidth;
        targetBubble.classList.add('wa-pin-highlight');
        syncPinnedBanner(container);
      };

      const dropEl = banner.querySelector('.wa-pinned-dropdown');
      const renderDropdown = () => {
        const list = Array.from(container.querySelectorAll('.wa-pinned'));
        dropEl.innerHTML = '';
        list.forEach((b, i) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = `wa-pinned-dropdown-item${i === banner.__pinIdx ? ' active' : ''}`;
          item.innerHTML = `<span class="wa-pinned-dropdown-idx">${i + 1}.</span><span class="wa-pinned-dropdown-txt"></span>`;
          item.querySelector('.wa-pinned-dropdown-txt').textContent = getPinPreviewText(b.__waPinMessage);
          item.addEventListener('click', (ev) => {
            ev.stopPropagation();
            dropEl.classList.add('wa-hidden');
            jumpToPin(i);
          });
          dropEl.appendChild(item);
        });
      };

      banner.addEventListener('click', (e) => {
        if (e.target.closest('.wa-pinned-banner-close, .wa-pinned-banner-actions, .wa-pinned-dropdown')) return;
        const list = Array.from(container.querySelectorAll('.wa-pinned'));
        if (!list.length) return;
        const idx = typeof banner.__pinIdx === 'number' && banner.__pinIdx < list.length ? banner.__pinIdx : list.length - 1;
        jumpToPin(idx);
      });

      banner.querySelector('[data-pin-act="up"]').addEventListener('click', (e) => {
        e.stopPropagation();
        dropEl.classList.add('wa-hidden');
        jumpToPin((banner.__pinIdx ?? 0) - 1);
      });

      banner.querySelector('[data-pin-act="down"]').addEventListener('click', (e) => {
        e.stopPropagation();
        dropEl.classList.add('wa-hidden');
        jumpToPin((banner.__pinIdx ?? 0) + 1);
      });

      banner.querySelector('[data-pin-act="list"]').addEventListener('click', (e) => {
        e.stopPropagation();
        if (dropEl.classList.contains('wa-hidden')) {
          renderDropdown();
          dropEl.classList.remove('wa-hidden');
        } else {
          dropEl.classList.add('wa-hidden');
        }
      });

      document.addEventListener('click', (e) => {
        if (!banner.contains(e.target)) dropEl.classList.add('wa-hidden');
      });

      banner.querySelector('.wa-pinned-banner-close').addEventListener('click', (e) => {
        e.stopPropagation();
        dropEl.classList.add('wa-hidden');
        const list = Array.from(container.querySelectorAll('.wa-pinned'));
        if (!list.length) return;
        const idx = typeof banner.__pinIdx === 'number' && banner.__pinIdx < list.length ? banner.__pinIdx : list.length - 1;
        const targetBubble = list[idx];
        targetBubble.classList.remove('wa-pinned');
        targetBubble.querySelector('.wa-pin-badge')?.remove();
        const msgId = targetBubble.__waPinMessage?.id;
        if (msgId) localStorage.removeItem(`wa_pin_${msgId}`);
        syncPinnedBanner(container);
      });
    }

    if (typeof banner.__pinIdx !== 'number' || banner.__pinIdx >= pinnedBubbles.length || banner.__pinIdx < 0) {
      banner.__pinIdx = pinnedBubbles.length - 1;
    }
    const activeBubble = pinnedBubbles[banner.__pinIdx];
    const countEl = banner.querySelector('.wa-pinned-banner-count');
    const textEl = banner.querySelector('.wa-pinned-banner-text');
    const actionsEl = banner.querySelector('.wa-pinned-banner-actions');
    if (countEl) {
      countEl.textContent = pinnedBubbles.length > 1 ? `(${banner.__pinIdx + 1}/${pinnedBubbles.length})` : '';
    }
    if (textEl) {
      textEl.textContent = getPinPreviewText(activeBubble.__waPinMessage);
    }
    if (actionsEl) {
      actionsEl.classList.toggle('wa-hidden', pinnedBubbles.length <= 1);
    }
    banner.classList.remove('wa-hidden');
  }

  function attachBubbleMenu(bubble, options = {}) {
    if (typeof options === 'function') options = { onDeleteEveryone: options };
    const message = options.message || {};
    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'wa-bubble-menu-btn';
    menuBtn.title = 'Message options';
    menuBtn.setAttribute('aria-label', 'Message options');
    menuBtn.textContent = '▾';

    const dropdown = document.createElement('div');
    dropdown.className = 'wa-bubble-dropdown wa-hidden';

    const closeMenu = () => {
      dropdown.classList.add('wa-hidden');
      menuBtn.classList.remove('open');
      bubble.style.zIndex = '';
      bubble.closest('.wa-msg-row')?.style.setProperty('z-index', '');
      activeDropdown = null;
    };
    const addItem = (label, handler, className = '') => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `wa-bubble-dropdown-item ${className}`.trim();
      item.style.color = className.includes('danger') ? '#dc2626' : 'var(--wa-text)';
      item.style.display = 'block';
      item.textContent = label;
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        handler(e, item);
      });
      dropdown.appendChild(item);
      return item;
    };

    addItem('Reply', () => {
      const input = document.querySelector('#adminMessageInput, #devMessageInput, #hwMessageInput, #messageInput');
      if (!input) return;
      prepareReply(input, message);
      closeMenu();
    });

    const reactItem = addItem('React', (e, item) => {
      let picker = dropdown.querySelector('.wa-reaction-picker');
      if (picker) {
        picker.remove();
        return;
      }
      picker = document.createElement('div');
      picker.className = 'wa-reaction-picker';
      ['👍', '❤️', '😂', '😮', '😢', '🙏'].forEach((emoji) => {
        const reaction = document.createElement('button');
        reaction.type = 'button';
        reaction.className = 'wa-reaction-option';
        reaction.textContent = emoji;
        reaction.addEventListener('click', (event) => {
          event.stopPropagation();
          const badge = bubble.querySelector('.wa-reaction-badge') || document.createElement('span');
          badge.className = 'wa-reaction-badge';
          badge.textContent = emoji;
          if (!badge.parentElement) bubble.appendChild(badge);
          if (message.id) localStorage.setItem(`wa_reaction_${message.id}`, emoji);
          closeMenu();
        });
        picker.appendChild(reaction);
      });
      item.after(picker);
    });

    if (message.msg_type === 'image' && message.file_url) {
      addItem('Download', () => {
        const link = document.createElement('a');
        link.href = message.file_url;
        link.download = message.file_name || 'image';
        link.target = '_blank';
        link.click();
        closeMenu();
      });
    }

    addItem('Copy', async () => {
      const text = String(message.body || message.file_name || '').trim();
      if (text) await navigator.clipboard?.writeText(text);
      closeMenu();
    });

    const pinItem = addItem(
      message.id && localStorage.getItem(`wa_pin_${message.id}`) === '1' ? 'Unpin' : 'Pin',
      () => {
        const pinned = bubble.classList.toggle('wa-pinned');
        const badge = bubble.querySelector('.wa-pin-badge');
        if (pinned) {
          const pin = badge || document.createElement('span');
          pin.className = 'wa-pin-badge';
          pin.textContent = '📌 Pinned';
          if (!pin.parentElement) bubble.appendChild(pin);
          if (message.id) localStorage.setItem(`wa_pin_${message.id}`, '1');
          pinItem.textContent = 'Unpin';
        } else {
          badge?.remove();
          if (message.id) localStorage.removeItem(`wa_pin_${message.id}`);
          pinItem.textContent = 'Pin';
        }
        const container = bubble.closest('.wa-msg-row')?.parentElement;
        if (container) syncPinnedBanner(container);
        closeMenu();
      }
    );

    addItem('Delete for me', () => {
      closeMenu();
      const scope = getViewScope();
      if (message.id) {
        localStorage.setItem(`wa_del_me_${scope}_${message.id}`, '1');
        localStorage.removeItem(`wa_pin_${message.id}`);
      }
      const row = bubble.closest('.wa-msg-row');
      const container = row?.parentElement;
      row?.remove();
      if (container) syncPinnedBanner(container);
    }, 'danger');

    if (typeof options.onDeleteEveryone === 'function') {
      addItem('Delete for everyone', () => {
        closeMenu();
        options.onDeleteEveryone();
      }, 'danger');
    }

    if (message.id && localStorage.getItem(`wa_pin_${message.id}`) === '1') {
      bubble.classList.add('wa-pinned');
      const pin = document.createElement('span');
      pin.className = 'wa-pin-badge';
      pin.textContent = '📌 Pinned';
      bubble.appendChild(pin);
    }
    bubble.__waPinMessage = message;
    requestAnimationFrame(() => {
      const container = bubble.closest('.wa-msg-row')?.parentElement;
      if (container) {
        if (message.user_id) container.dataset.activeUserId = String(message.user_id);
        ensurePinObserver(container);
        syncPinnedBanner(container);
      }
    });
    const savedReaction = message.id && localStorage.getItem(`wa_reaction_${message.id}`);
    if (savedReaction) {
      const reaction = document.createElement('span');
      reaction.className = 'wa-reaction-badge';
      reaction.textContent = savedReaction;
      bubble.appendChild(reaction);
    }

    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isCurrentlyOpen = !dropdown.classList.contains('wa-hidden');
      if (activeDropdown && activeDropdown.dropdown !== dropdown) {
        activeDropdown.dropdown.classList.add('wa-hidden');
        activeDropdown.btn.classList.remove('open');
        activeDropdown.bubble.style.zIndex = '';
        activeDropdown.row.style.zIndex = '';
      }
      if (isCurrentlyOpen) {
        closeMenu();
      } else {
        dropdown.classList.remove('wa-hidden');
        menuBtn.classList.add('open');
        bubble.style.zIndex = '1200';
        const row = bubble.closest('.wa-msg-row');
        if (row) row.style.zIndex = '1200';
        activeDropdown = { dropdown, btn: menuBtn, bubble, row };
        requestAnimationFrame(() => {
          const rect = bubble.getBoundingClientRect();
          const menuHeight = dropdown.getBoundingClientRect().height;
          const containerRect = row?.parentElement?.getBoundingClientRect();
          const bottomLimit = containerRect ? Math.min(window.innerHeight - 12, containerRect.bottom - 8) : window.innerHeight - 12;
          dropdown.classList.toggle('wa-bubble-dropdown-up', rect.bottom + menuHeight > bottomLimit && rect.top - menuHeight > 60);
        });
      }
    });

    bubble.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      menuBtn.click();
    });

    bubble.appendChild(menuBtn);
    bubble.appendChild(dropdown);
  }

  function setupCameraCapture({ cameraBtn, onCaptured }) {
    let modal = null;
    let stream = null;

    function closeCamera() {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
      if (modal) {
        modal.remove();
        modal = null;
      }
    }

    cameraBtn.addEventListener('click', async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        // Fallback for browsers without getUserMedia
        const fallbackInput = document.createElement('input');
        fallbackInput.type = 'file';
        fallbackInput.accept = 'image/*';
        fallbackInput.capture = 'environment';
        fallbackInput.onchange = () => {
          const f = fallbackInput.files?.[0];
          if (f) onCaptured(f);
        };
        fallbackInput.click();
        return;
      }

      try {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }

        modal = document.createElement('div');
        modal.className = 'wa-camera-modal';
        modal.innerHTML = `
          <div class="wa-camera-card">
            <div class="wa-camera-header">
              <span>Take Photo</span>
              <button type="button" class="wa-btn wa-btn-ghost" data-cam-close style="color:#fff;padding:2px 8px;">✕</button>
            </div>
            <video class="wa-camera-video" autoplay playsinline muted></video>
            <div class="wa-camera-actions">
              <button type="button" class="wa-btn" data-cam-close style="background:#e2e8f0;color:#0f172a;">Cancel</button>
              <button type="button" class="wa-btn wa-btn-primary" data-cam-snap>Capture &amp; Send</button>
            </div>
          </div>
        `;

        document.body.appendChild(modal);
        const video = modal.querySelector('video');
        video.srcObject = stream;

        modal.querySelectorAll('[data-cam-close]').forEach((btn) => {
          btn.addEventListener('click', closeCamera);
        });

        modal.querySelector('[data-cam-snap]').addEventListener('click', () => {
          if (!video.videoWidth || !video.videoHeight) return;
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          canvas.toBlob(
            async (blob) => {
              closeCamera();
              if (blob) {
                const file = new File([blob], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
                await onCaptured(file);
              }
            },
            'image/jpeg',
            0.9
          );
        });
      } catch {
        closeCamera();
        alert('Camera permission is required to take a photo.');
      }
    });
  }

  function formatDateLabel(isoOrSqlite) {
    if (!isoOrSqlite) return '';
    const normalized = isoOrSqlite.includes('T') ? isoOrSqlite : isoOrSqlite.replace(' ', 'T') + 'Z';
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return '';

    const now = new Date();
    const todayStr = now.toDateString();
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);

    if (d.toDateString() === todayStr) return 'TODAY';
    if (d.toDateString() === yest.toDateString()) return 'YESTERDAY';
    return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function maybeAppendDateDivider(container, isoOrSqlite) {
    const label = formatDateLabel(isoOrSqlite);
    if (!label) return;
    if (container.dataset.lastDateLabel === label) return;
    container.dataset.lastDateLabel = label;

    const pill = document.createElement('div');
    pill.className = 'wa-date-divider';
    pill.textContent = label;
    container.appendChild(pill);
  }

  function setupInChatSearch({
    searchBtn,
    searchBar,
    searchInput,
    countEl,
    closeBtn,
    messagesContainer,
  }) {
    if (!searchBtn || !searchBar || !searchInput || !closeBtn || !messagesContainer) {
      return { openSearch() {}, closeSearch() {} };
    }

    let navWrap = searchBar.querySelector('.wa-search-nav');
    if (!navWrap) {
      navWrap = document.createElement('div');
      navWrap.className = 'wa-search-nav';
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'wa-search-nav-btn';
      prevBtn.dataset.dir = 'up';
      prevBtn.title = 'Previous match (older)';
      prevBtn.setAttribute('aria-label', 'Previous match');
      prevBtn.textContent = '▲';

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'wa-search-nav-btn';
      nextBtn.dataset.dir = 'down';
      nextBtn.title = 'Next match (newer)';
      nextBtn.setAttribute('aria-label', 'Next match');
      nextBtn.textContent = '▼';

      navWrap.append(prevBtn, nextBtn);
      searchBar.insertBefore(navWrap, closeBtn);
    }

    const prevBtn = navWrap.querySelector('[data-dir="up"]');
    const nextBtn = navWrap.querySelector('[data-dir="down"]');
    let matchMarks = [];
    let activeIdx = -1;

    function clearHighlights() {
      messagesContainer.querySelectorAll('mark.wa-search-mark').forEach((mark) => {
        const parent = mark.parentNode;
        if (!parent) return;
        parent.replaceChild(document.createTextNode(mark.textContent || ''), mark);
        parent.normalize();
      });
      messagesContainer.querySelectorAll('.wa-msg-row').forEach((row) => {
        row.classList.remove('wa-search-match', 'wa-search-dim');
      });
      matchMarks = [];
      activeIdx = -1;
    }

    function updateNavState() {
      const hasMatches = matchMarks.length > 0;
      if (prevBtn) prevBtn.disabled = !hasMatches;
      if (nextBtn) nextBtn.disabled = !hasMatches;
      if (!searchInput.value.trim()) {
        countEl.textContent = '';
      } else if (!hasMatches) {
        countEl.textContent = '0 found';
      } else {
        countEl.textContent = `${activeIdx + 1} of ${matchMarks.length}`;
      }
    }

    function focusMatch(nextIdx) {
      if (!matchMarks.length) return;
      if (activeIdx >= 0 && matchMarks[activeIdx]) {
        matchMarks[activeIdx].classList.remove('active');
      }
      activeIdx = ((nextIdx % matchMarks.length) + matchMarks.length) % matchMarks.length;
      const target = matchMarks[activeIdx];
      target.classList.add('active');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      updateNavState();
    }

    function runFilter() {
      clearHighlights();
      const rawQ = searchInput.value.trim();
      if (!rawQ) {
        updateNavState();
        return;
      }

      const escaped = rawQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'gi');
      const rows = messagesContainer.querySelectorAll('.wa-msg-row');

      rows.forEach((row) => {
        const bubble = row.querySelector('.wa-bubble');
        if (!bubble) return;
        const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            const el = node.parentElement;
            if (!el) return NodeFilter.FILTER_REJECT;
            if (el.closest('.wa-msg-meta, .wa-sender, .wa-pin-badge, .wa-reaction-badge, .wa-bubble-menu-wrap, button, input, textarea, script, style')) {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
          },
        });

        const textNodes = [];
        let n;
        while ((n = walker.nextNode())) textNodes.push(n);

        textNodes.forEach((textNode) => {
          const text = textNode.nodeValue;
          regex.lastIndex = 0;
          if (!regex.test(text)) return;
          regex.lastIndex = 0;

          const frag = document.createDocumentFragment();
          let lastIdx = 0;
          let m;
          while ((m = regex.exec(text)) !== null) {
            if (m.index > lastIdx) {
              frag.appendChild(document.createTextNode(text.slice(lastIdx, m.index)));
            }
            const mark = document.createElement('mark');
            mark.className = 'wa-search-mark';
            mark.textContent = m[0];
            frag.appendChild(mark);
            matchMarks.push(mark);
            lastIdx = m.index + m[0].length;
          }
          if (lastIdx < text.length) {
            frag.appendChild(document.createTextNode(text.slice(lastIdx)));
          }
          textNode.parentNode.replaceChild(frag, textNode);
        });
      });

      if (matchMarks.length) {
        focusMatch(matchMarks.length - 1);
      } else {
        updateNavState();
      }
    }

    function openSearch() {
      searchBar.classList.remove('wa-hidden');
      searchInput.focus();
    }

    function closeSearch() {
      searchInput.value = '';
      clearHighlights();
      updateNavState();
      searchBar.classList.add('wa-hidden');
    }

    prevBtn?.addEventListener('click', () => focusMatch(activeIdx - 1));
    nextBtn?.addEventListener('click', () => focusMatch(activeIdx + 1));

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (matchMarks.length) {
          focusMatch(e.shiftKey ? activeIdx + 1 : activeIdx - 1);
        }
      } else if (e.key === 'Escape') {
        closeSearch();
      }
    });

    searchBtn.addEventListener('click', () => {
      if (searchBar.classList.contains('wa-hidden')) openSearch();
      else closeSearch();
    });

    closeBtn.addEventListener('click', closeSearch);
    searchInput.addEventListener('input', runFilter);
    updateNavState();

    return { openSearch, closeSearch };
  }

  function exportChatTranscript(messagesContainer, filePrefix = 'dikshi-chat') {
    const rows = messagesContainer.querySelectorAll('.wa-msg-row');
    const lines = [];
    rows.forEach((row) => {
      const who = row.classList.contains('out') ? 'Sent' : 'Received';
      const text = (row.innerText || '').replace(/\s+/g, ' ').trim();
      if (text) lines.push(`[${who}] ${text}`);
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filePrefix}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  let audioCtx = null;

  function playNotificationChime() {
    if (localStorage.getItem('wa_sound') === 'off') return;
    const rawVol = localStorage.getItem('wa_sound_volume');
    const volPct = rawVol === null ? 85 : Math.max(0, Math.min(100, Number(rawVol)));
    if (volPct <= 0) return;
    const peakGain = Math.max(0.02, (volPct / 100) * 0.65);
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      [784, 988, 1175].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.001, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(peakGain, now + idx * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.24);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.25);
      });
    } catch {
      // Ignore audio errors if autoplay policy blocks
    }
  }

  function notifyIncoming(title, body) {
    playNotificationChime();
    if (
      document.hidden &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      const opts = {
        body: String(body || '').slice(0, 120),
        icon: '/images/app-icon.png?v=4',
        badge: '/images/app-icon.png?v=4',
        tag: 'dikshi-chat-msg',
        renotify: true,
        vibrate: [200, 100, 200],
      };
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then((reg) => reg.showNotification(title, opts))
          .catch(() => {
            try { new Notification(title, opts); } catch {}
          });
      } else {
        try { new Notification(title, opts); } catch {}
      }
    }
  }

  function hashString(value) {
    let hash = 0;
    const name = String(value || '').toLowerCase();
    for (let i = 0; i < name.length; i += 1) {
      hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  function getRoleHue(label) {
    const key = String(label || '').trim();
    if (key === 'Admin') return 333;
    if (key === 'Auto Greeting') return 180;
    if (key === 'Developer' || key === 'Tech Support' || key.startsWith('Developer •') || key.startsWith('Tech Support •')) {
      return 260 + (hashString(key) % 36);
    }
    if (key === 'Field Service' || key.startsWith('Field •')) {
      return 20 + (hashString(key) % 36);
    }
    return 125 + (hashString(key) % 46);
  }

  function getCustomerHue(identity) {
    let hash = 2166136261;
    const key = String(identity || 'customer').trim().toLowerCase();
    for (let i = 0; i < key.length; i += 1) {
      hash ^= key.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return 200 + (hash % 56);
  }

  function createExternalAvatar(label, customAvatarUrl = '') {
    const clean = String(label || 'Support Team').trim();
    const avatar = document.createElement('span');
    avatar.className = 'wa-msg-ext-avatar';

    if (customAvatarUrl) {
      avatar.style.background = '#e0ecff';
      const img = document.createElement('img');
      img.src = customAvatarUrl;
      img.alt = clean;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;';
      avatar.appendChild(img);
    } else if (clean === 'Auto Greeting') {
      avatar.style.background = '#e0f2fe';
      const img = document.createElement('img');
      img.src = '/images/app-icon.png?v=4';
      img.alt = clean;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;';
      avatar.appendChild(img);
    } else if (clean === 'Support Team') {
      avatar.style.background = '#e0ecff';
      const img = document.createElement('img');
      img.src = '/images/support-avatar.png';
      img.alt = clean;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;';
      avatar.appendChild(img);
    } else if (clean === 'Admin') {
      avatar.style.background = '#e0ecff';
      const img = document.createElement('img');
      img.src = '/images/admin-avatar.png';
      img.alt = clean;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;transform:scale(1.36);';
      avatar.appendChild(img);
    } else if (clean === 'Developer' || clean === 'Tech Support') {
      avatar.style.background = '#e0ecff';
      const img = document.createElement('img');
      img.src = '/images/developer-avatar.png';
      img.alt = clean;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;transform:scale(1.36);';
      avatar.appendChild(img);
    } else if (clean === 'Field Service') {
      avatar.style.background = '#e0ecff';
      const img = document.createElement('img');
      img.src = '/images/field-service-avatar.png';
      img.alt = clean;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;';
      avatar.appendChild(img);
    } else {
      const parts = clean.split(/\s+/).filter(Boolean);
      const initText = (parts[0]?.[0] || 'U').toUpperCase() + (parts[1]?.[0] || '').toUpperCase();
      avatar.style.background = '#dbeafe';
      avatar.style.color = '#0f3a85';
      avatar.style.fontSize = '10px';
      avatar.textContent = initText;
    }
    return avatar;
  }

  function createSenderTagWithHue(label, hue) {
    const clean = String(label || 'Support Team').trim();
    const tag = document.createElement('div');
    tag.className = 'wa-sender-tag';
    tag.style.setProperty('--wa-sender-hue', String(hue));
    tag.textContent = clean;
    return tag;
  }

  function createSenderTag(label) {
    return createSenderTagWithHue(label, getRoleHue(label));
  }

  function createCustomerSenderTag(label, customerId) {
    const identity = customerId === null || customerId === undefined ? label : `customer:${customerId}`;
    return createSenderTagWithHue(label || 'Customer', getCustomerHue(identity));
  }

  return {
    createExternalAvatar,
    createSenderTag,
    createCustomerSenderTag,
    renderMessageContent,
    uploadChatFile,
    setupVoiceRecorder,
    attachBubbleMenu,
    isMessageHiddenForMe,
    prepareReply,
    getReply,
    clearReply,
    setupCameraCapture,
    maybeAppendDateDivider,
    setupInChatSearch,
    exportChatTranscript,
    playNotificationChime,
    notifyIncoming,
  };
})();
