import { useEffect } from 'react';
import { API_BASE_URL, installApiBaseUrl } from '../config/api';

installApiBaseUrl();

const BASE_PREFIX = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

function withBase(url) {
  if (!url || !BASE_PREFIX || !url.startsWith('/') || url.startsWith('//')) return url;
  if (url === BASE_PREFIX || url.startsWith(`${BASE_PREFIX}/`)) return url;
  return `${BASE_PREFIX}${url}`;
}

function setAttrIfChanged(el, attr, nextVal) {
  if (nextVal && el.getAttribute(attr) !== nextVal) {
    el.setAttribute(attr, nextVal);
  }
}

function rewriteDomAssetPaths(root = document) {
  if (BASE_PREFIX) {
    root.querySelectorAll?.('img[src^="/images/"]').forEach((img) => {
      setAttrIfChanged(img, 'src', withBase(img.getAttribute('src')));
    });
    root.querySelectorAll?.('a[href^="/history"], a[href^="/manage-support"], a[href^="/customer-support"]').forEach((a) => {
      setAttrIfChanged(a, 'href', withBase(a.getAttribute('href')));
    });
  }
  if (API_BASE_URL) {
    root.querySelectorAll?.('img[src^="/uploads/"], audio[src^="/uploads/"], video[src^="/uploads/"], source[src^="/uploads/"]').forEach((el) => {
      setAttrIfChanged(el, 'src', `${API_BASE_URL}${el.getAttribute('src')}`);
    });
    root.querySelectorAll?.('a[href^="/uploads/"]').forEach((a) => {
      setAttrIfChanged(a, 'href', `${API_BASE_URL}${a.getAttribute('href')}`);
    });
  }
}

export function usePageScripts({ bodyClass = '', scripts = [], inlineScripts = [] }) {
  useEffect(() => {
    rewriteDomAssetPaths();
    const assetObserver = (BASE_PREFIX || API_BASE_URL)
      ? new MutationObserver((mutations) => {
          for (const m of mutations) {
            if (m.type === 'attributes' && m.target instanceof Element) {
              rewriteDomAssetPaths(m.target.parentElement || document);
            } else if (m.type === 'childList') {
              m.addedNodes.forEach((node) => {
                if (node instanceof Element) rewriteDomAssetPaths(node);
              });
            }
          }
        })
      : null;
    if (assetObserver) {
      assetObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'href'] });
    }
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
      assetObserver?.disconnect();
    };
  }, []);
}
