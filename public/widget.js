(() => {
  if (window.__WA_SUPPORT_WIDGET_LOADED__) return;
  window.__WA_SUPPORT_WIDGET_LOADED__ = true;

  const currentScript = document.currentScript;
  let serverOrigin = '';
  if (currentScript && currentScript.getAttribute('data-server')) {
    serverOrigin = currentScript.getAttribute('data-server').replace(/\/$/, '');
  } else if (currentScript && currentScript.src) {
    serverOrigin = new URL(currentScript.src).origin;
  } else {
    serverOrigin = window.location.origin;
  }

  let isOpen = false;
  let unreadCount = 0;

  const container = document.createElement('div');
  container.id = 'wa-support-widget-root';
  container.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:999999;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

  const panel = document.createElement('div');
  panel.style.cssText = [
    'display:none',
    'width:380px',
    'max-width:calc(100vw - 24px)',
    'height:560px',
    'max-height:calc(100vh - 100px)',
    'margin-bottom:12px',
    'border-radius:16px',
    'overflow:hidden',
    'box-shadow:0 12px 36px rgba(0,0,0,0.22)',
    'background:#fff',
    'border:1px solid rgba(0,0,0,0.08)',
  ].join(';');

  const iframe = document.createElement('iframe');
  iframe.src = `${serverOrigin}/chat?embed=1`;
  iframe.title = 'Support Chat';
  iframe.style.cssText = 'width:100%;height:100%;border:none;display:block;';
  panel.appendChild(iframe);

  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', 'Open Support Chat');
  button.style.cssText = [
    'width:60px',
    'height:60px',
    'border-radius:50%',
    'border:2px solid #123472',
    'background:#ffffff',
    'padding:4px',
    'cursor:pointer',
    'box-shadow:0 6px 20px rgba(18,52,114,0.35)',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'margin-left:auto',
    'position:relative',
    'transition:transform 0.15s ease',
  ].join(';');

  button.innerHTML = `<img src="${serverOrigin}/images/dikshi-logo.png" alt="Dikshi Support" style="width:100%;height:100%;border-radius:50%;object-fit:contain;pointer-events:none;" />`;

  const badge = document.createElement('span');
  badge.style.cssText = [
    'display:none',
    'position:absolute',
    'top:-4px',
    'right:-4px',
    'min-width:20px',
    'height:20px',
    'padding:0 6px',
    'border-radius:999px',
    'background:#25d366',
    'color:#fff',
    'font-size:11px',
    'font-weight:700',
    'align-items:center',
    'justify-content:center',
    'border:2px solid #fff',
  ].join(';');
  button.appendChild(badge);

  function setOpen(next) {
    isOpen = next;
    panel.style.display = isOpen ? 'block' : 'none';
    if (isOpen) {
      unreadCount = 0;
      badge.style.display = 'none';
    }
  }

  button.addEventListener('click', () => setOpen(!isOpen));
  button.addEventListener('mouseenter', () => {
    button.style.transform = 'scale(1.06)';
  });
  button.addEventListener('mouseleave', () => {
    button.style.transform = 'scale(1)';
  });

  window.addEventListener('message', (event) => {
    if (!event.data || typeof event.data !== 'object') return;
    if (event.data.type === 'wa-widget:close') {
      setOpen(false);
    } else if (event.data.type === 'wa-widget:new_reply' && !isOpen) {
      unreadCount += 1;
      badge.textContent = String(unreadCount);
      badge.style.display = 'inline-flex';
    }
  });

  container.appendChild(panel);
  container.appendChild(button);
  document.body.appendChild(container);
})();
