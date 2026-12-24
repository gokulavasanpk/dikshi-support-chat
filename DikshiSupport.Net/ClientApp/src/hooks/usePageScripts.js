import { useEffect } from 'react';

export function usePageScripts({ bodyClass = '', scripts = [], inlineScripts = [] }) {
  useEffect(() => {
    const syncLoginDecor = () => {
      const appEl = document.querySelector('#chatView, #adminApp, #devApp, #hwApp');
      const isLoggedIn = Boolean(appEl && !appEl.classList.contains('wa-hidden'));
      const decor = document.querySelector('.bg-decor');
      if (decor) {
        decor.style.display = isLoggedIn ? 'none' : '';
      }
      if (bodyClass) {
        if (isLoggedIn) {
          document.body.classList.remove('login-bg-page');
        } else {
          document.body.className = bodyClass;
        }
      }
    };

    syncLoginDecor();

    const observer = new MutationObserver(syncLoginDecor);
    const appEl = document.querySelector('#chatView, #adminApp, #devApp, #hwApp');
    if (appEl) {
      observer.observe(appEl, { attributes: true, attributeFilter: ['class'] });
    }

    let cancelled = false;

    async function loadAll() {
      for (const src of scripts) {
        if (cancelled) return;
        const cleanSrc = src.split('?')[0];
        const alreadyLoaded = Array.from(document.querySelectorAll('script[data-react-page-script]')).some(
          (s) => s.getAttribute('data-react-page-script') === cleanSrc
        );
        if (alreadyLoaded) continue;

        await new Promise((resolve) => {
          const el = document.createElement('script');
          el.src = src;
          el.async = false;
          el.setAttribute('data-react-page-script', cleanSrc);
          el.onload = () => resolve();
          el.onerror = () => resolve();
          document.body.appendChild(el);
        });
      }

      if (cancelled) return;

      for (const code of inlineScripts) {
        if (!code || !code.trim()) continue;
        try {
          const fn = new Function(code);
          fn();
        } catch (err) {
          console.error('[React inline script]', err);
        }
      }

      document.dispatchEvent(new Event('DOMContentLoaded'));
      syncLoginDecor();
    }

    loadAll();

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);
}
