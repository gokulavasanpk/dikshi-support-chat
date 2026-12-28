(() => {
  const ROLE_CONFIGS = {
    admin: {
      label: 'Master Admin',
      badge: 'Dikshi Support Desk',
      title: 'Dikshi Master Admin Login',
      subtitle: 'Sign in to reply 1-on-1 to customer support chats.',
      emailLabel: 'Admin Email',
      emailPlaceholder: 'Enter Admin email',
      buttonText: 'Sign in to Inbox',
      illustration: '/images/admin-login-illustration.png',
      endpoint: '/api/auth/admin-login',
      tokenKey: 'wa_support_admin_token',
      redirect: '/manage-support/admin',
    },
    support: {
      label: 'Support Team',
      badge: 'Dikshi Support Desk',
      title: 'Dikshi Support Team Login',
      subtitle: 'Sign in with your Support Team email and password.',
      emailLabel: 'Support Team Email',
      emailPlaceholder: 'Enter Support Team email',
      buttonText: 'Sign in to Inbox',
      illustration: '/images/support-login-illustration.png',
      endpoint: '/api/auth/support-login',
      tokenKey: 'wa_support_member_token',
      redirect: '/manage-support/support',
    },
    developer: {
      label: 'Tech Support',
      badge: 'Tech Support Escalation Desk',
      title: 'Tech Support Login',
      subtitle: 'Sign in to handle customer chats escalated by Support Team.',
      emailLabel: 'Tech Support Email',
      emailPlaceholder: 'Enter Tech Support email',
      buttonText: 'Sign in to Tech Support Desk',
      illustration: '/images/developer-login-illustration.png?v=2',
      endpoint: '/api/auth/developer-login',
      tokenKey: 'wa_support_dev_token',
      redirect: '/manage-support/developer',
    },
    hardware: {
      label: 'Hardware & Field',
      badge: 'Printers • Billing Machines • Field Visits',
      title: 'Hardware & Field Service',
      subtitle: 'Sign in to handle hardware issues and customer visits.',
      emailLabel: 'Technician Email',
      emailPlaceholder: 'Enter Technician email',
      buttonText: 'Sign in to Hardware Desk',
      illustration: '/images/hardware-login-illustration.png?v=4',
      endpoint: '/api/auth/hardware-login',
      tokenKey: 'wa_support_hw_token',
      redirect: '/manage-support/hardware',
    },
  };

  const roleSelect = document.getElementById('staffLoginRoleSelect');
  if (!roleSelect) return;

  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const basePrefix = path.startsWith('/customer-support') ? '/customer-support' : '';
  const pageRole = path.endsWith('/support')
    ? 'support'
    : path.endsWith('/developer')
      ? 'developer'
      : path.endsWith('/hardware')
        ? 'hardware'
        : 'admin';

  roleSelect.value = pageRole;

  const form = roleSelect.closest('form');
  const card = roleSelect.closest('.admin-login-card, .dev-login-card, .hw-login-card');
  const loginView = roleSelect.closest('#adminLoginView, #devLoginView, #hwLoginView');
  if (!form || !card || !loginView) return;

  const badgeEl = card.querySelector('.rb-live-pill');
  const headingEl = card.querySelector('h2');
  const subtitleEl = card.querySelector('.admin-login-brand + p, .dev-login-brand + p, .hw-login-brand + p');
  const emailInput = form.querySelector('input[type="email"]');
  const passwordInput = form.querySelector('input[type="password"]');
  const emailLabelEl = emailInput ? form.querySelector(`label[for="${emailInput.id}"]`) : null;
  const submitBtn = form.querySelector('button[type="submit"]');
  const alertEl = card.querySelector('#adminLoginError, #devLoginAlert, #hwLoginAlert');
  const illustrationImg = loginView.querySelector(
    '.admin-login-illustration > img:last-of-type, .dev-login-illustration > img:last-of-type, .hw-login-illustration > img:last-of-type'
  );

  function applyRoleUI(roleKey) {
    const cfg = ROLE_CONFIGS[roleKey] || ROLE_CONFIGS[pageRole];
    if (badgeEl) badgeEl.textContent = cfg.badge;
    if (headingEl) headingEl.textContent = cfg.title;
    if (subtitleEl) subtitleEl.textContent = cfg.subtitle;
    if (emailLabelEl) emailLabelEl.textContent = cfg.emailLabel;
    if (emailInput) emailInput.placeholder = cfg.emailPlaceholder;
    document.title = `Dikshi Technologies — ${cfg.title}`;
    if (submitBtn) {
      const arrow = submitBtn.querySelector('svg');
      if (arrow) {
        submitBtn.childNodes.forEach((n) => {
          if (n.nodeType === Node.TEXT_NODE && n.textContent.trim()) {
            n.textContent = `${cfg.buttonText} `;
          }
        });
      } else {
        submitBtn.textContent = cfg.buttonText;
      }
    }
    if (illustrationImg && cfg.illustration) {
      illustrationImg.src = `${basePrefix}${cfg.illustration}`;
      illustrationImg.alt = `${cfg.label} illustration`;
    }
    if (alertEl) alertEl.classList.add('wa-hidden');
  }

  roleSelect.addEventListener('change', () => {
    const cfg = ROLE_CONFIGS[roleSelect.value];
    const targetUrl = cfg && cfg.redirect ? `${basePrefix}${cfg.redirect}` : '';
    if (targetUrl && path !== targetUrl.toLowerCase()) {
      window.location.href = targetUrl;
      return;
    }
    applyRoleUI(roleSelect.value);
  });
  applyRoleUI(roleSelect.value);

  form.addEventListener(
    'submit',
    async (e) => {
      const selectedRole = roleSelect.value || pageRole;
      const isBaseManageRoute = path === `${basePrefix}/manage-support`;
      if (selectedRole === pageRole && !isBaseManageRoute) return; // Let native page script handle in-place login

      e.preventDefault();
      e.stopImmediatePropagation();
      const cfg = ROLE_CONFIGS[selectedRole];
      if (!cfg || !emailInput || !passwordInput) return;

      if (alertEl) alertEl.classList.add('wa-hidden');
      if (submitBtn) submitBtn.disabled = true;

      try {
        const res = await fetch(cfg.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: emailInput.value.trim(),
            password: passwordInput.value,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (alertEl) {
            alertEl.textContent = data.error || 'Invalid email or password.';
            alertEl.classList.remove('wa-hidden');
          }
          return;
        }
        localStorage.setItem(cfg.tokenKey, data.token);
        window.location.href = `${basePrefix}${cfg.redirect}`;
      } catch {
        if (alertEl) {
          alertEl.textContent = 'Connection error. Please try again.';
          alertEl.classList.remove('wa-hidden');
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    },
    true
  );
})();
