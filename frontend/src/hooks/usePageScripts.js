import { useEffect } from 'react';
import { installApiBaseUrl } from '../config/api';

installApiBaseUrl();

const BASE_PREFIX = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

function withBase(url) {
  if (!url || !BASE_PREFIX || !url.startsWith('/') || url.startsWith('//')) return url;
  if (url === BASE_PREFIX || url.startsWith(`${BASE_PREFIX}/`)) return url;
  return `${BASE_PREFIX}${url}`;
}

function rewriteDomAssetPaths() {
  if (!BASE_PREFIX) return;
  document.querySelectorAll('img[src^="/images/"]').forEach((img) => {
    img.setAttribute('src', withBase(img.getAttribute('src')));
  });
  document.querySelectorAll('a[href^="/history"], a[href^="/manage-support"], a[href^="/customer-support"]').forEach((a) => {
    a.setAttribute('href', withBase(a.getAttribute('href')));
  });
}

export function usePageScripts({ bodyClass = '', scripts = [], inlineScripts = [] }) {
  useEffect(() => {
    rewriteDomAssetPaths();
    const syncLoginDecor = () => {
      const loginEl = document.querySelector('#loginView, #adminLoginView, #devLoginView, #hwLoginView');
      const isLoginVisible = Boolean(loginEl && !loginEl.classList.contains('wa-hidden'));
      const decor = document.querySelector('.bg-decor');
      if (decor) {
        decor.style.display = isLoginVisible ? '' : 'none';
      }
      if (bodyClass) {
        if (isLoginVisible) {
          document.body.className = bodyClass;
        } else {
          document.body.classList.remove('login-bg-page');
        }
      }
    };

    syncLoginDecor();

    const observer = new MutationObserver(syncLoginDecor);
    const appEl = document.querySelector('#chatView, #adminApp, #devApp, #hwApp');
    const loginEl = document.querySelector('#loginView, #adminLoginView, #devLoginView, #hwLoginView');
    if (appEl) {
      observer.observe(appEl, { attributes: true, attributeFilter: ['class'] });
    }
    if (loginEl) {
      observer.observe(loginEl, { attributes: true, attributeFilter: ['class'] });
    }

    let cancelled = false;

    async function loadAll() {
      for (const rawSrc of scripts) {
        if (cancelled) return;
        const src = withBase(rawSrc);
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
