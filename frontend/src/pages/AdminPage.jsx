import React from 'react';
import { usePageScripts } from '../hooks/usePageScripts';

const SCRIPTS = [
  "/socket.io/socket.io.js",
  "/scripts/team-notifications.js?v=8",
  "/scripts/reactbits-fx.js?v=64",
  "/scripts/chat-media.js?v=79",
  "/scripts/reminders.js?v=5",
  "/scripts/screen-share-viewer.js?v=2",
  "/scripts/filter-scroll.js?v=1",
  "/scripts/admin-client.js?v=140",
  "/scripts/staff-role-login.js?v=3"
];
const INLINE_SCRIPTS = [
  "if (window.location.pathname === '/support' || window.location.pathname === '/manage-support/support') {\r\n      document.documentElement.classList.add('support-login-page');\r\n    } else if (window.location.pathname === '/admin' || window.location.pathname.startsWith('/manage-support')) {\r\n      document.documentElement.classList.add('admin-login-page');\r\n    }",
  "(function () {\r\n      const moreBtn = document.getElementById('sidebarMoreBtn');\r\n      const moreMenu = document.getElementById('sidebarMoreMenu');\r\n      if (!moreBtn || !moreMenu) return;\r\n      const historyFrom = window.location.pathname.replace(/[\\/]+$/, '').endsWith('/support') ? 'support' : 'admin';\r\n      document.querySelectorAll('a[href$=\"/history\"]').forEach((link) => {\r\n        const baseHref = link.getAttribute('href') || '/history';\r\n        link.setAttribute('href', `${baseHref}?from=${historyFrom}`);\r\n      });\r\n      moreBtn.addEventListener('click', (e) => {\r\n        e.stopPropagation();\r\n        moreMenu.classList.toggle('wa-hidden');\r\n      });\r\n      document.addEventListener('click', (e) => {\r\n        if (!moreMenu.classList.contains('wa-hidden') && !moreMenu.contains(e.target) && e.target !== moreBtn) {\r\n          moreMenu.classList.add('wa-hidden');\r\n        }\r\n      });\r\n      const actions = {\r\n        team: () => document.getElementById('railTeamBtn')?.click(),\r\n        activity: () => document.getElementById('railHistoryBtn')?.click(),\r\n        reminders: () => document.getElementById('staffRemindersBellBtn')?.click(),\r\n        externalCall: () => document.getElementById('railExternalCallBtn')?.click(),\r\n        settings: () => document.querySelector('[data-open-settings=\"adminSettingsModal\"]')?.click(),\r\n        profile: () => document.getElementById('adminEditProfileBtn')?.click(),\r\n        logout: () => document.getElementById('adminLogoutBtn')?.click(),\r\n      };\r\n      moreMenu.querySelectorAll('[data-more-action]').forEach((btn) => {\r\n        btn.addEventListener('click', () => {\r\n          moreMenu.classList.add('wa-hidden');\r\n          const fn = actions[btn.dataset.moreAction];\r\n          if (fn) fn();\r\n        });\r\n      });\r\n    })();\r\n    (function () {\r\n      const assignSel = document.getElementById('assignChatSelect');\r\n      const assignBtn = document.getElementById('assignPillBtn');\r\n      const assignLabel = document.getElementById('assignPillLabel');\r\n      const assignMenu = document.getElementById('assignPillMenu');\r\n      const statusSel = document.getElementById('statusChatSelect');\r\n      const statusBtn = document.getElementById('statusPillBtn');\r\n      const statusLabel = document.getElementById('statusPillLabel');\r\n      const statusMenu = document.getElementById('statusPillMenu');\r\n      if (!assignSel || !statusSel) return;\r\n\r\n      const statusTheme = {\r\n        open: { bg: '#eff6ff', border: '#bfdbfe', color: '#1d4ed8', dot: '#2563eb' },\r\n        pending: { bg: '#fef3c7', border: '#fde68a', color: '#b45309', dot: '#d97706' },\r\n        resolved: { bg: '#dcfce7', border: '#bbf7d0', color: '#15803d', dot: '#16a34a' },\r\n      };\r\n\r\n      function syncAssignUI() {\r\n        const selected = assignSel.options[assignSel.selectedIndex];\r\n        assignLabel.textContent = selected ? selected.textContent : 'Unassigned';\r\n        assignMenu.innerHTML = '';\r\n        Array.from(assignSel.options).forEach((opt) => {\r\n          const item = document.createElement('button');\r\n          item.type = 'button';\r\n          item.className = 'wa-header-dropdown-item';\r\n          item.style.cssText = 'border-radius:8px;padding:8px 10px;font-size:12.5px;justify-content:space-between;' +\r\n            (opt.value === assignSel.value ? 'background:#eff6ff;color:#1d4ed8;font-weight:700;' : '');\r\n          item.innerHTML = `<span>${opt.textContent}</span>${opt.value === assignSel.value ? '<span>✓</span>' : ''}`;\r\n          item.addEventListener('click', () => {\r\n            assignSel.value = opt.value;\r\n            assignSel.dispatchEvent(new Event('change', { bubbles: true }));\r\n            assignMenu.classList.add('wa-hidden');\r\n            syncAssignUI();\r\n          });\r\n          assignMenu.appendChild(item);\r\n        });\r\n      }\r\n\r\n      function syncStatusUI() {\r\n        const val = statusSel.value || 'open';\r\n        const t = statusTheme[val] || statusTheme.open;\r\n        statusBtn.style.background = t.bg;\r\n        statusBtn.style.borderColor = t.border;\r\n        statusBtn.style.color = t.color;\r\n        const selected = statusSel.options[statusSel.selectedIndex];\r\n        statusLabel.textContent = selected ? selected.textContent : 'Open';\r\n        statusMenu.innerHTML = '';\r\n        Array.from(statusSel.options).forEach((opt) => {\r\n          const ot = statusTheme[opt.value] || statusTheme.open;\r\n          const item = document.createElement('button');\r\n          item.type = 'button';\r\n          item.className = 'wa-header-dropdown-item';\r\n          item.style.cssText = 'border-radius:8px;padding:8px 10px;font-size:12.5px;justify-content:space-between;' +\r\n            (opt.value === val ? `background:${ot.bg};color:${ot.color};font-weight:700;` : '');\r\n          item.innerHTML = `<span style=\"display:inline-flex;align-items:center;gap:7px;\"><span style=\"width:7px;height:7px;border-radius:50%;background:${ot.dot};\"></span>${opt.textContent}</span>${opt.value === val ? '<span>✓</span>' : ''}`;\r\n          item.addEventListener('click', () => {\r\n            statusSel.value = opt.value;\r\n            statusSel.dispatchEvent(new Event('change', { bubbles: true }));\r\n            statusMenu.classList.add('wa-hidden');\r\n            syncStatusUI();\r\n          });\r\n          statusMenu.appendChild(item);\r\n        });\r\n      }\r\n\r\n      assignBtn.addEventListener('click', (e) => {\r\n        e.stopPropagation();\r\n        syncAssignUI();\r\n        statusMenu.classList.add('wa-hidden');\r\n        assignMenu.classList.toggle('wa-hidden');\r\n      });\r\n      statusBtn.addEventListener('click', (e) => {\r\n        e.stopPropagation();\r\n        syncStatusUI();\r\n        assignMenu.classList.add('wa-hidden');\r\n        statusMenu.classList.toggle('wa-hidden');\r\n      });\r\n      document.addEventListener('click', (e) => {\r\n        if (!assignMenu.contains(e.target) && e.target !== assignBtn) assignMenu.classList.add('wa-hidden');\r\n        if (!statusMenu.contains(e.target) && e.target !== statusBtn) statusMenu.classList.add('wa-hidden');\r\n      });\r\n\r\n      const obs = new MutationObserver(() => { syncAssignUI(); syncStatusUI(); });\r\n      obs.observe(assignSel, { childList: true });\r\n      assignSel.addEventListener('change', syncAssignUI);\r\n      statusSel.addEventListener('change', syncStatusUI);\r\n      window.syncTopbarPills = () => { syncAssignUI(); syncStatusUI(); };\r\n      syncAssignUI();\r\n      syncStatusUI();\r\n    })();"
];

export default function AdminPage() {
  const isSupportPage = typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '').endsWith('/support');
  const hasSession = typeof window !== 'undefined' && Boolean(
    localStorage.getItem(isSupportPage ? 'wa_support_member_token' : 'wa_support_admin_token')
  );

  usePageScripts({
    bodyClass: "login-bg-page",
    scripts: SCRIPTS,
    inlineScripts: INLINE_SCRIPTS,
  });

  return (
    <>

  <div className="bg-decor" aria-hidden="true">
    <div className="glow glow-left"></div><div className="glow glow-right"></div>
    <div className="dot-grid dot-grid-top-right"></div><div className="dot-grid dot-grid-bottom-left"></div>
    <span className="accent-ring ring-top"></span><span className="accent-plus plus-left">+</span><span className="accent-plus plus-mid">+</span><span className="accent-plus plus-bottom">+</span>
    <span className="accent-line line-top-left"></span><span className="accent-line line-bottom-left"></span>
    <svg className="wave-top-left" viewBox="0 0 420 260" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M-20 210C60 190 110 110 180 95C250 80 280 20 380 -10" stroke="#cbd5e1" strokeWidth="1.5" strokeOpacity=".7" /><path d="M-30 160C40 130 90 60 155 45C220 30 250 -10 310 -30" stroke="#bfdbfe" strokeWidth="1.2" strokeOpacity=".55" /></svg>
    <svg className="wave-bottom-right" viewBox="0 0 1440 240" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><path d="M0 190C280 230 560 130 880 155C1180 178 1320 90 1440 70V240H0V190Z" fill="#e0e7ff" fillOpacity=".38" /><path d="M0 210C340 165 640 235 980 175C1220 132 1350 115 1440 105V240H0V210Z" fill="#dbeafe" fillOpacity=".45" /></svg>
  </div>
  {/* Admin Login */}
  <div id="adminLoginView" className={hasSession ? "admin-login-wrap wa-hidden" : "admin-login-wrap"}>
    <div className="admin-login-card rb-spotlight" style={{"boxShadow":"0 20px 50px rgba(0,0,0,0.35)"}}>
      <div className="admin-login-badge" style={{"marginBottom":"10px"}}>
        <span className="rb-live-pill" style={{"color":"#059669","background":"rgba(16,185,129,0.12)","borderColor":"rgba(16,185,129,0.3)"}}>Dikshi Support Desk</span>
      </div>
      <div className="admin-login-brand" style={{"display":"flex","alignItems":"center","gap":"10px","marginBottom":"8px"}}>
        <img className="admin-login-brand-icon" src={`${import.meta.env.BASE_URL}images/app-icon.png`} alt="Dikshi Technologies" style={{"width":"38px","height":"38px","borderRadius":"10px","objectFit":"cover"}} />
        <h2 className="rb-blur-text" style={{"margin":"0"}}>{isSupportPage ? "Dikshi Support Team Login" : "Dikshi Master Admin Login"}</h2>
      </div>
      <p>{isSupportPage ? "Sign in with your Support Team email and password." : "Sign in to reply 1-on-1 to customer support chats."}</p>
      <div id="adminLoginError" className="wa-alert wa-alert-error wa-hidden"></div>
      <form id="adminLoginForm">
        <div className="form-group">
          <label htmlFor="staffLoginRoleSelect">Login Role</label>
          <select id="staffLoginRoleSelect" className="wa-input" defaultValue={isSupportPage ? "support" : "admin"} style={{"width":"100%","boxSizing":"border-box","cursor":"pointer"}}>
            <option value="admin">Master Admin</option>
            <option value="support">Support Team</option>
            <option value="developer">Tech Support</option>
            <option value="hardware">Hardware &amp; Field</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="adminEmail">{isSupportPage ? "Support Team Email" : "Admin Email"}</label>
          <input id="adminEmail" className="wa-input" type="email" autoComplete="email" placeholder="Enter your email" required />
        </div>
        <div className="form-group">
          <label htmlFor="adminPassword">Password</label>
          <input id="adminPassword" className="wa-input" type="password" autoComplete="current-password" placeholder="Enter password" required />
        </div>
        <button id="adminLoginBtn" className="wa-btn wa-btn-primary" style={{"width":"100%"}} type="submit">
          Sign in to Inbox
          <svg className="admin-login-mobile-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
        </button>
      </form>
      <p className="admin-login-note">Admin credentials and accounts are managed by Dikshi Security.</p>
      <p className="support-login-note">Support Team portal &bull; Dikshi Technologies</p>
    </div>
    <div className="admin-login-illustration">
      <div className="admin-login-mobile-brand" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}images/app-icon.png?v=4`} alt="" />
      </div>
      <img src={`${import.meta.env.BASE_URL}images/admin-login-illustration.png?v=2`} alt="Administrator reviewing support tasks" />
    </div>
    <div className="support-login-illustration">
      <div className="support-login-mobile-brand" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}images/app-icon.png?v=4`} alt="" />
      </div>
      <img src={`${import.meta.env.BASE_URL}images/support-login-illustration.png?v=1`} alt="Dikshi support team helping customers" />
    </div>
  </div>

  {/* WhatsApp Web-style Admin App */}
  <div id="adminApp" className="wa-app wa-hidden">
    {/* Far-Left Slim Icon Rail */}
    <nav className="wa-rail" aria-label="Service Team Navigation">
      <div className="wa-rail-group">
        <div style={{"position":"relative","marginBottom":"6px","display":"flex","alignItems":"center","justifyContent":"center","paddingBottom":"10px","borderBottom":"1px solid #f1f5f9"}}>
          <div style={{"width":"36px","height":"36px","borderRadius":"10px","background":"#2563eb","display":"flex","alignItems":"center","justifyContent":"center","boxShadow":"0 2px 6px rgba(37,99,235,0.28)"}}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff">
              <path d="M12 3C7.03 3 3 6.58 3 11c0 2.13.94 4.06 2.47 5.49L4.5 20l3.87-1.55C9.49 18.81 10.72 19 12 19c4.97 0 9-3.58 9-8s-4.03-8-9-8z" />
            </svg>
          </div>
          <span style={{"position":"absolute","top":"-2px","right":"-2px","width":"10px","height":"10px","borderRadius":"50%","background":"#f97316","border":"2px solid #ffffff"}}></span>
        </div>
        <button id="railChatsBtn" type="button" className="wa-rail-btn active" title="All Customer Chats">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          <span id="railUnreadBadge" className="wa-rail-badge wa-hidden">0</span>
        </button>
        <button id="railTeamBtn" type="button" className="wa-rail-btn" title="Manage Team Members">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </button>
        <a href="/history" className="wa-rail-btn" title="Overall History Sheet (Excel View)" style={{"textDecoration":"none"}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <circle cx="8" cy="14" r="0.8" fill="currentColor" /><circle cx="12" cy="14" r="0.8" fill="currentColor" /><circle cx="16" cy="14" r="0.8" fill="currentColor" />
            <circle cx="8" cy="18" r="0.8" fill="currentColor" /><circle cx="12" cy="18" r="0.8" fill="currentColor" /><circle cx="16" cy="18" r="0.8" fill="currentColor" />
          </svg>
        </a>
        <button id="railExternalCallBtn" type="button" className="wa-rail-btn" title="Log External Call (Phone Customer)">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
        </button>
      </div>
      <div className="wa-rail-group">
        <button type="button" className="wa-rail-btn" data-open-settings="adminSettingsModal" title="Settings">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
        </button>
        <button id="adminEditProfileBtn" type="button" className="wa-rail-btn" title="Edit Service Team Profile" style={{"padding":"3px"}}>
          <img id="adminRailAvatarImg" src={`${import.meta.env.BASE_URL}images/admin-avatar.png`} alt="Profile" style={{"width":"30px","height":"30px","borderRadius":"50%","objectFit":"cover","background":"#fff","border":"1px solid #cbd5e1"}} />
        </button>
        <button id="adminLogoutBtn" type="button" className="wa-rail-btn" title="Sign out">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>
    </nav>

    <aside id="adminSidebar" className="wa-sidebar">
      <div className="wa-sidebar-header">
        <div>
          <div id="adminTitleText" className="wa-sidebar-title rb-shiny-text">Dikshi Support</div>
          <div id="adminProfileSub" className="wa-hidden" style={{"fontSize":"12px","fontWeight":"600","color":"#0f3a85","marginTop":"2px"}}></div>
        </div>
        <div style={{"display":"flex","alignItems":"center","gap":"6px"}}>
          <button id="toggleSidebarBtn" type="button" className="wa-icon-btn" title="Shrink / Expand chat list" aria-label="Toggle chat list" style={{"width":"32px","height":"32px"}}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
          </button>
          <div id="sidebarMoreMenuWrap" className="wa-menu-wrap" style={{"display":"none","position":"relative"}}>
            <button id="sidebarMoreBtn" type="button" className="wa-icon-btn" title="Menu" aria-label="Open menu" style={{"width":"34px","height":"34px"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="5" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="12" cy="19" r="2" />
              </svg>
            </button>
            <div id="sidebarMoreMenu" className="wa-header-dropdown wa-hidden" style={{"right":"0","top":"38px","minWidth":"205px","zIndex":"80"}}>
              <button type="button" className="wa-header-dropdown-item" data-more-action="team">Manage Teams</button>
              <a href="/history" className="wa-header-dropdown-item" style={{"textDecoration":"none","boxSizing":"border-box"}}>Overall History (Excel)</a>
              <button type="button" className="wa-header-dropdown-item" data-more-action="externalCall">Log External Call</button>
              <button type="button" className="wa-header-dropdown-item" data-more-action="reminders">Reminders</button>
              <button type="button" className="wa-header-dropdown-item" data-more-action="settings">Settings</button>
              <button type="button" className="wa-header-dropdown-item" data-more-action="profile">Edit Profile</button>
              <button type="button" className="wa-header-dropdown-item danger" data-more-action="logout">Sign Out</button>
            </div>
          </div>
        </div>
      </div>
      <div className="wa-search-box">
        <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
          <div className="wa-search-pill" style={{"flex":"1","minWidth":"0","background":"#ffffff"}}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input id="searchInput" type="search" placeholder="Search customer, shop, phone" />
          </div>
          <div className="wa-menu-wrap" style={{"position":"relative","flexShrink":"0"}}>
            <button id="railMemberFilterBtn" type="button" className="wa-icon-btn" title="Filter by Member" style={{"width":"36px","height":"36px","borderRadius":"10px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#475569"}}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" />
              </svg>
            </button>
            <div id="railMemberFilterMenu" className="wa-header-dropdown wa-hidden" style={{"right":"0","top":"40px","left":"auto","minWidth":"175px","zIndex":"85","borderRadius":"12px","border":"1px solid #e2e8f0","boxShadow":"0 10px 28px rgba(15,23,42,0.12)"}}></div>
          </div>
        </div>
        <div className="wa-filter-chips">
          <button id="allFilterChip" type="button" className="wa-chip active" data-quick-filter="all">All</button>
          <span style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <button id="unreadFilterChip" type="button" className="wa-chip" data-quick-filter="unread">Unread</button>
          <span style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <button id="pendingFilterChip" type="button" className="wa-chip wa-hidden" data-quick-filter="pending">Pending</button>
          <span id="pendingFilterDivider" className="wa-hidden" style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <button id="adminReqFilterChip" type="button" className="wa-chip wa-hidden" data-quick-filter="needs_admin">Admin</button>
          <span id="adminReqFilterDivider" style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <select id="statusFilterSelect" className="wa-chip-select" title="Filter by status">
            <option value="all">All Status</option>
            <option value="unassigned">Unassigned</option>
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="needs_admin">Needs Admin</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>
      <div id="convList" className="wa-conv-list"></div>
    </aside>
    <div id="sidebarResizer" className="wa-resizer" title="Drag to resize chat list"></div>

    <main className="wa-main-pane">
      <div id="emptyState" className="wa-empty-state" style={{"padding":"22px 24px","overflowY":"auto","justifyContent":"flex-start","background":"#f4f7fb"}}>
        <div style={{"width":"100%","maxWidth":"920px","margin":"0 auto","display":"flex","flexDirection":"column","gap":"16px"}}>
          <div className="wa-empty-card wa-welcome-panel rb-spotlight" style={{"background":"#ffffff","border":"1px solid #e2e8f0","borderRadius":"16px","padding":"16px 20px 10px","textAlign":"center","boxShadow":"0 4px 20px rgba(15,23,42,0.04)"}}>
            <img src={`${import.meta.env.BASE_URL}images/admin-center-logo.png?v=1`} alt="Dikshi Technologies" style={{"width":"220px","height":"68px","borderRadius":"0","objectFit":"contain","marginBottom":"6px"}} />
            <h3 id="emptyDeskTitle" style={{"margin":"0 0 6px","fontSize":"22px","fontWeight":"800","color":"#0f172a","letterSpacing":"-0.3px"}}>Master Admin Portal</h3>
            <p id="emptyDeskDesc" style={{"margin":"0 auto 10px","maxWidth":"520px","fontSize":"13.5px","color":"#64748b","lineHeight":"1.5"}}>Monitor all customer chats, manage Support, Tech Support &amp; Hardware teams, and review Analytics &amp; Excel History.</p>
            <button id="emptyUnreadBtn" type="button" className="wa-btn" style={{"background":"linear-gradient(135deg,#2563eb,#1d4ed8)","color":"#ffffff","borderRadius":"10px","padding":"10px 22px","fontSize":"13px","fontWeight":"600","boxShadow":"0 6px 16px rgba(37,99,235,0.26)","display":"inline-flex","alignItems":"center","gap":"8px"}}>
              <span id="emptyUnreadBtnText">View Unread Chats</span>
            </button>
            <div style={{"marginTop":"12px","paddingTop":"10px","borderTop":"1px solid #f1f5f9","display":"flex","flexWrap":"wrap","justifyContent":"center","gap":"8px","fontSize":"12px","fontWeight":"600","color":"#475569"}}>
              <span style={{"display":"inline-flex","alignItems":"center","gap":"6px"}}><span style={{"width":"7px","height":"7px","borderRadius":"50%","background":"#22c55e"}}></span><span id="emptyStatTotal">0 Total Chats</span></span>
              <span style={{"display":"inline-flex","alignItems":"center","gap":"6px"}}><span style={{"color":"#16a34a"}}>✓</span><span id="emptyStatResolved">0 Resolved</span></span>
              <span style={{"display":"inline-flex","alignItems":"center","gap":"6px"}}><span style={{"color":"#d97706"}}>⚡</span><span id="emptyStatPending">0 Pending / Open</span></span>
              <span style={{"display":"inline-flex","alignItems":"center","gap":"6px"}}><span style={{"color":"#dc2626"}}>●</span><span id="emptyStatUnassigned">0 Unassigned</span></span>
            </div>
          </div>

          <div className="welcome-quick-actions" id="supportWelcomeActions" aria-label="Support quick actions" hidden>
            <button type="button" className="welcome-quick-action" data-open-settings="adminSettingsModal" aria-label="Settings" title="Settings">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1a1.8 1.8 0 1 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 1 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3H3.7a1.8 1.8 0 1 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 1 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 1 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z" /></svg>
            </button>
            <a className="welcome-quick-action" href="/history" aria-label="History and analytics" title="History &amp; Analytics">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9h16M4 14h16M9 9v11m6-11v11" /></svg>
            </a>
          </div>

          <div className="portal-cards-grid" style={{"display":"grid","gridTemplateColumns":"repeat(3,minmax(0,1fr))","gap":"14px"}}>
            <div id="shortcutTeamCard" style={{"background":"#ffffff","border":"1px solid #e2e8f0","borderRadius":"14px","padding":"18px","display":"flex","flexDirection":"column","justifyContent":"space-between","gap":"12px","boxShadow":"0 2px 10px rgba(15,23,42,0.03)"}}>
              <div>
                <div style={{"display":"flex","alignItems":"center","gap":"10px","marginBottom":"8px"}}>
                  <span style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#eff6ff","color":"#2563eb","display":"inline-flex","alignItems":"center","justifyContent":"center","flexShrink":"0"}}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                  </span>
                  <div style={{"fontSize":"14.5px","fontWeight":"700","color":"#0f172a"}}>Manage All Teams</div>
                </div>
                <div style={{"fontSize":"12.5px","color":"#64748b","lineHeight":"1.45","marginBottom":"12px"}}>Manage Support, Tech Support, Field Service, and Admin team accounts.</div>
                <div style={{"background":"#f8fafc","border":"1px solid #e2e8f0","borderRadius":"10px","padding":"10px 12px","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"12px","fontWeight":"600","color":"#334155"}}>
                  <span>4 Desks Active</span>
                  <span id="emptyTeamCount" style={{"color":"#2563eb"}}>Team Directory</span>
                </div>
              </div>
              <button id="shortcutTeamBtn" type="button" className="wa-btn" style={{"width":"100%","background":"#ffffff","border":"1px solid #e2e8f0","color":"#0f172a","borderRadius":"9px","padding":"8px 12px","fontSize":"12.5px","fontWeight":"600"}}>Manage Teams →</button>
            </div>

            <div id="shortcutProfileCard" style={{"background":"#ffffff","border":"1px solid #e2e8f0","borderRadius":"14px","padding":"18px","display":"flex","flexDirection":"column","justifyContent":"space-between","gap":"12px","boxShadow":"0 2px 10px rgba(15,23,42,0.03)"}}>
              <div>
                <div style={{"display":"flex","alignItems":"center","gap":"10px","marginBottom":"8px"}}>
                  <span style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#eff6ff","color":"#2563eb","display":"inline-flex","alignItems":"center","justifyContent":"center","flexShrink":"0"}}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
                  </span>
                  <div style={{"fontSize":"14.5px","fontWeight":"700","color":"#0f172a"}}>Edit Admin Profile</div>
                </div>
                <div style={{"fontSize":"12.5px","color":"#64748b","lineHeight":"1.45","marginBottom":"12px"}}>Update display name, avatar photo, and desk security settings.</div>
                <div style={{"background":"#f8fafc","border":"1px solid #e2e8f0","borderRadius":"10px","padding":"10px 12px","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"12px"}}>
                  <span style={{"fontWeight":"600","color":"#16a34a"}}>✓ Profile Active</span>
                  <span id="emptyProfileRoleBadge" style={{"background":"#eff6ff","color":"#1d4ed8","border":"1px solid #bfdbfe","borderRadius":"999px","padding":"2px 8px","fontSize":"11px","fontWeight":"700"}}>Admin</span>
                </div>
              </div>
              <button id="shortcutProfileBtn" type="button" className="wa-btn" style={{"width":"100%","background":"#ffffff","border":"1px solid #e2e8f0","color":"#0f172a","borderRadius":"9px","padding":"8px 12px","fontSize":"12.5px","fontWeight":"600"}}>Edit Profile →</button>
            </div>

            <div id="shortcutAnalyticsCard" style={{"background":"#ffffff","border":"1px solid #e2e8f0","borderRadius":"14px","padding":"18px","display":"flex","flexDirection":"column","justifyContent":"space-between","gap":"12px","boxShadow":"0 2px 10px rgba(15,23,42,0.03)"}}>
              <div>
                <div style={{"display":"flex","alignItems":"center","gap":"10px","marginBottom":"8px"}}>
                  <span style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#eff6ff","color":"#2563eb","display":"inline-flex","alignItems":"center","justifyContent":"center","flexShrink":"0"}}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="3" y1="15" x2="21" y2="15" /><line x1="9" y1="9" x2="9" y2="21" /></svg>
                  </span>
                  <div style={{"fontSize":"14.5px","fontWeight":"700","color":"#0f172a"}}>Analytics &amp; Excel</div>
                </div>
                <div style={{"fontSize":"12.5px","color":"#64748b","lineHeight":"1.45","marginBottom":"12px"}}>Export history, review team performance, and sync Google Sheets.</div>
                <div style={{"background":"#f8fafc","border":"1px solid #e2e8f0","borderRadius":"10px","padding":"10px 12px","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"12px","fontWeight":"600","color":"#2563eb"}}>
                  <svg width="46" height="18" viewBox="0 0 46 18" fill="none"><polyline points="2,15 12,10 22,12 33,5 44,2" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <span>Excel &amp; Charts</span>
                </div>
              </div>
              <a href="/history" target="_blank" className="wa-btn" style={{"width":"100%","boxSizing":"border-box","textDecoration":"none","textAlign":"center","background":"#ffffff","border":"1px solid #e2e8f0","color":"#0f172a","borderRadius":"9px","padding":"8px 12px","fontSize":"12.5px","fontWeight":"600","display":"block"}}>View Analytics →</a>
            </div>
          </div>
        </div>
      </div>

      <div id="activeChatWrap" className="wa-hidden" style={{"display":"flex","flexDirection":"row","height":"100%","minWidth":"0"}}>
        <div className="wa-wallpaper" style={{"flex":"1","minWidth":"0","display":"flex","flexDirection":"column","height":"100%"}}>
        <div className="wa-chat-topbar">
          <div className="wa-chat-topbar-left">
            <button id="mobileBackBtn" className="wa-back-btn" type="button">←</button>
            <div id="activeContactTrigger" style={{"display":"flex","alignItems":"center","gap":"12px","cursor":"pointer","minWidth":"0"}} title="Click to view customer contact info">
              <div className="wa-avatar">
                <span id="activeAvatarText">U</span>
                <span id="activeOnlineDot" className="wa-dot"></span>
              </div>
              <div style={{"minWidth":"0"}}>
                <div id="activeUserName" style={{"fontWeight":"600","fontSize":"15px","whiteSpace":"nowrap","overflow":"hidden","textOverflow":"ellipsis"}}>User</div>
                <div id="activeUserSub" style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Offline</div>
              </div>
            </div>
          </div>
          <div className="wa-chat-topbar-actions" style={{"display":"flex","alignItems":"center","gap":"6px","flexShrink":"0"}}>
            <select id="assignChatSelect" className="wa-hidden">
              <option value="">Unassigned</option>
            </select>
            <div id="assignPillWrap" className="wa-menu-wrap" style={{"position":"relative"}}>
              <button id="assignPillBtn" type="button" className="wa-btn" style={{"height":"32px","padding":"0 11px","borderRadius":"9px","fontSize":"12px","fontWeight":"600","background":"#eff6ff","border":"1px solid #bfdbfe","color":"#1d4ed8","display":"inline-flex","alignItems":"center","gap":"5px","whiteSpace":"nowrap"}}>
                <span id="assignPillLabel">Unassigned</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
              </button>
              <div id="assignPillMenu" className="wa-header-dropdown wa-hidden" style={{"right":"0","top":"36px","minWidth":"175px","zIndex":"85","padding":"5px","borderRadius":"12px","border":"1px solid #e2e8f0","boxShadow":"0 10px 28px rgba(15,23,42,0.12)"}}></div>
            </div>
            <select id="statusChatSelect" className="wa-hidden" title="Query Status">
              <option value="open">Open</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
            </select>
            <div id="statusPillWrap" className="wa-menu-wrap" style={{"position":"relative"}}>
              <button id="statusPillBtn" type="button" className="wa-btn" style={{"height":"32px","padding":"0 11px","borderRadius":"9px","fontSize":"12px","fontWeight":"600","background":"#fef3c7","border":"1px solid #fde68a","color":"#b45309","display":"inline-flex","alignItems":"center","gap":"5px","whiteSpace":"nowrap"}} title="Query Status">
                <span id="statusPillLabel">Pending</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
              </button>
              <div id="statusPillMenu" className="wa-header-dropdown wa-hidden" style={{"right":"0","top":"36px","minWidth":"155px","zIndex":"85","padding":"5px","borderRadius":"12px","border":"1px solid #e2e8f0","boxShadow":"0 10px 28px rgba(15,23,42,0.12)"}}></div>
            </div>
            <button id="adminSetReminderBtn" type="button" className="wa-icon-btn" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}} title="Set follow-up alarm reminder for this customer">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M5 3 2 6" /><path d="m22 6-3-3" /></svg>
            </button>
            <button id="adminChatSearchBtn" type="button" className="wa-icon-btn" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}} title="Search messages in this chat">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            </button>
            <button id="viewContactInfoBtn" type="button" className="wa-btn" style={{"height":"32px","padding":"0 12px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#0f172a","fontSize":"12px","fontWeight":"600","display":"inline-flex","alignItems":"center","gap":"6px"}} title="View Customer Profile">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
            </button>
            <div className="wa-menu-wrap">
              <button id="adminChatMenuBtn" type="button" className="wa-icon-btn" title="Chat options">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
              </button>
              <div id="adminChatDropdown" className="wa-header-dropdown wa-hidden">
                <button id="menuContactInfoBtn" type="button" className="wa-header-dropdown-item">Contact info</button>
                <button id="menuSearchChatBtn" type="button" className="wa-header-dropdown-item">Search messages</button>
                <button id="menuSetReminderBtn" type="button" className="wa-header-dropdown-item mobile-chat-reminder-item">Set follow-up reminder</button>
                <button id="menuExportAdminChatBtn" type="button" className="wa-header-dropdown-item">Export chat (.txt)</button>
                <button id="menuCloseAdminChatBtn" type="button" className="wa-header-dropdown-item">Close chat</button>
                <button id="deleteChatBtn" type="button" className="wa-header-dropdown-item danger">Delete chat</button>
              </div>
            </div>
          </div>
        </div>
        <div className="wa-filter-chips" style={{"marginTop":"0","padding":"8px 16px","background":"var(--wa-surface,#ffffff)","borderBottom":"1px solid var(--wa-border)","borderRadius":"0","borderLeft":"none","borderRight":"none","borderTop":"none","flexShrink":"0","gap":"7px"}}>
          <button id="editQueryBtn" type="button" className="wa-btn" style={{"height":"29px","padding":"0 11px","borderRadius":"8px","fontSize":"12px","fontWeight":"600","background":"#ffffff","border":"1px solid #e2e8f0","color":"#0f172a"}} title="Enter / Edit Customer Query Summary">Query ✎</button>
          <button id="escalateDevBtn" type="button" className="wa-btn" style={{"height":"29px","padding":"0 11px","borderRadius":"8px","fontSize":"12px","fontWeight":"600","background":"#f8fafc","border":"1px solid #e2e8f0","color":"#475569"}} title="Send unresolved chat to Tech Support">Send to Tech Support</button>
          <button id="escalateHwBtn" type="button" className="wa-btn" style={{"height":"29px","padding":"0 11px","borderRadius":"8px","fontSize":"12px","fontWeight":"600","background":"#f8fafc","border":"1px solid #e2e8f0","color":"#475569"}} title="Send to Field Service (Printers, Billing Machine, Rolls)">Send to Field</button>
          <button id="escalateAdminBtn" type="button" className="wa-btn" style={{"height":"29px","padding":"0 11px","borderRadius":"8px","fontSize":"12px","fontWeight":"600","background":"#e0ecff","border":"1px solid #bfdbfe","color":"#0f3a85"}} title="Request Master Admin to handle this issue">Send to Admin</button>
        </div>

        <div id="adminChatSearchBar" className="wa-chat-search-bar wa-hidden">
          <input id="adminChatSearchInput" type="search" placeholder="Search messages in this chat" />
          <span id="adminChatSearchCount" className="wa-search-count"></span>
          <button id="adminChatSearchClose" type="button" className="wa-icon-btn" style={{"width":"28px","height":"28px"}} title="Close search">✕</button>
        </div>

        <div id="adminMessagesList" className="wa-messages wa-wallpaper"></div>

        <div id="adminRecordingBar" className="wa-recording-bar wa-hidden">
          <span><span className="wa-rec-dot"></span>Recording audio... <span id="adminRecTimer">0:00</span></span>
          <div className="wa-rec-actions">
            <button id="adminRecCancel" className="wa-rec-btn wa-rec-cancel" type="button">Cancel</button>
            <button id="adminRecSend" className="wa-rec-btn wa-rec-send" type="button">Send Audio</button>
          </div>
        </div>

        <div className="wa-quick-bar" style={{"padding":"6px 16px 4px","gap":"8px","flexWrap":"nowrap","overflowX":"auto","scrollbarWidth":"none"}}>
          <button id="askFeedbackBtn" type="button" className="wa-quick-btn" style={{"background":"#ffffff","border":"1px solid #e2e8f0","color":"#0f172a","flexShrink":"0","boxShadow":"0 1px 2px rgba(15,23,42,0.04)","padding":"5px 12px","gap":"6px"}}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#f59e0b" style={{"flexShrink":"0"}}>
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <span>Ask for Review</span>
          </button>
        </div>

        <div style={{"position":"relative"}}>
          <div id="quickRepliesMenu" className="wa-quick-replies-menu wa-hidden"></div>
          <form id="adminComposerForm" className="wa-composer" style={{"borderRadius":"14px","border":"1px solid #e2e8f0","padding":"6px 8px 6px 12px","boxShadow":"0 2px 10px rgba(15,23,42,0.04)","gap":"4px"}}>
            <input id="adminFileInput" type="file" accept="image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip" className="wa-hidden" />
            <button id="quickRepliesBtn" className="wa-icon-btn" type="button" title="Quick Replies" style={{"width":"32px","height":"32px","color":"#64748b"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" /></svg>
            </button>
            <button id="adminAttachBtn" className="wa-icon-btn" type="button" title="Attach photo, audio, or file" style={{"width":"32px","height":"32px","color":"#64748b"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
            </button>
            <button id="adminCameraBtn" className="wa-icon-btn" type="button" title="Take photo with camera" style={{"width":"32px","height":"32px","color":"#64748b"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
            </button>
            <button id="adminRecordBtn" className="wa-icon-btn" type="button" title="Record voice audio" style={{"width":"32px","height":"32px","color":"#64748b"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><line x1="12" y1="17" x2="12" y2="21" /><line x1="8" y1="21" x2="16" y2="21" /></svg>
            </button>
            <span className="wa-composer-divider" style={{"width":"1px","height":"20px","background":"#e2e8f0","margin":"0 4px","flexShrink":"0"}}></span>
            <input id="adminMessageInput" type="text" placeholder="Message" autoComplete="off" style={{"padding":"8px 6px"}} />
            <button className="wa-send-btn" type="submit" aria-label="Send reply" style={{"width":"auto","minWidth":"40px","height":"36px","padding":"0 16px","borderRadius":"10px","gap":"6px","fontSize":"13px","fontWeight":"600","background":"#2563eb"}}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
              <span className="wa-desktop-only-label">Send</span>
            </button>
          </form>
        </div>
        </div>
        <aside id="desktopCustomerInfoPanel" style={{"width":"285px","flexShrink":"0","background":"#ffffff","borderLeft":"1px solid #e2e8f0","display":"none","flexDirection":"column","overflowY":"auto"}}>
          <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","padding":"15px 16px","borderBottom":"1px solid #e2e8f0"}}>
            <span style={{"fontSize":"14px","fontWeight":"700","color":"#0f172a"}}>Customer Info</span>
            <button id="closeDesktopInfoBtn" type="button" className="wa-icon-btn" style={{"width":"28px","height":"28px"}} title="Close panel">✕</button>
          </div>
          <div style={{"padding":"14px","display":"flex","flexDirection":"column","gap":"12px"}}>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"14px","background":"#ffffff"}}>
              <div style={{"display":"flex","alignItems":"center","gap":"11px","marginBottom":"12px"}}>
                <div id="dciAvatarBox" className="wa-avatar" style={{"width":"44px","height":"44px","fontSize":"16px"}}>U</div>
                <div style={{"minWidth":"0"}}>
                  <div id="dciName" style={{"fontSize":"14.5px","fontWeight":"700","color":"#0f172a","whiteSpace":"nowrap","overflow":"hidden","textOverflow":"ellipsis"}}>—</div>
                  <div id="dciShop" style={{"fontSize":"12px","color":"#64748b","whiteSpace":"nowrap","overflow":"hidden","textOverflow":"ellipsis"}}>—</div>
                </div>
              </div>
              <div style={{"display":"flex","flexDirection":"column","gap":"7px","fontSize":"12.5px","color":"#334155"}}>
                <div>👤 Support: <strong id="dciSupport">Unassigned</strong></div>
                <div>📞 <span id="dciPhone">—</span></div>
                <div>✉️ <span id="dciEmail">—</span></div>
                <div id="dciLocRow" style={{"display":"none"}}>📍 <span id="dciLocation">—</span></div>
              </div>
            </div>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"12px","display":"flex","alignItems":"flex-start","gap":"10px","background":"#ffffff"}}>
              <div style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#eff6ff","color":"#2563eb","display":"flex","alignItems":"center","justifyContent":"center","flexShrink":"0","fontSize":"15px"}}>💬</div>
              <div style={{"minWidth":"0"}}>
                <div style={{"fontSize":"12.5px","fontWeight":"700","color":"#0f172a"}}>Customer Query</div>
                <div id="dciQuery" style={{"fontSize":"12px","color":"#64748b","marginTop":"2px","wordBreak":"break-word"}}>No query summary yet</div>
              </div>
            </div>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"12px","display":"flex","alignItems":"flex-start","gap":"10px","background":"#ffffff"}}>
              <div style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#f0fdf4","color":"#15803d","display":"flex","alignItems":"center","justifyContent":"center","flexShrink":"0","fontSize":"15px"}}>👥</div>
              <div style={{"minWidth":"0"}}>
                <div style={{"fontSize":"12.5px","fontWeight":"700","color":"#0f172a"}}>Assigned Team</div>
                <div id="dciTeam" style={{"fontSize":"12px","color":"#64748b","marginTop":"2px","wordBreak":"break-word"}}>—</div>
              </div>
            </div>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"12px","display":"flex","alignItems":"flex-start","gap":"10px","background":"#ffffff"}}>
              <div style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#eff6ff","color":"#2563eb","display":"flex","alignItems":"center","justifyContent":"center","flexShrink":"0","fontSize":"13px","fontWeight":"700"}}>&lt;/&gt;</div>
              <div style={{"minWidth":"0"}}>
                <div style={{"fontSize":"12.5px","fontWeight":"700","color":"#0f172a"}}>Tech Support Note</div>
                <div id="dciDevNote" style={{"fontSize":"12px","color":"#64748b","marginTop":"2px","wordBreak":"break-word"}}>—</div>
              </div>
            </div>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"12px","display":"flex","alignItems":"flex-start","gap":"10px","background":"#ffffff"}}>
              <div style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#f0fdf4","color":"#15803d","display":"flex","alignItems":"center","justifyContent":"center","flexShrink":"0","fontSize":"15px"}}>🔧</div>
              <div style={{"minWidth":"0"}}>
                <div style={{"fontSize":"12.5px","fontWeight":"700","color":"#0f172a"}}>Hardware / Field Note</div>
                <div id="dciHwNote" style={{"fontSize":"12px","color":"#64748b","marginTop":"2px","wordBreak":"break-word"}}>—</div>
              </div>
            </div>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"12px","display":"flex","alignItems":"flex-start","gap":"10px","background":"#ffffff"}}>
              <div style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#fefce8","color":"#ca8a04","display":"flex","alignItems":"center","justifyContent":"center","flexShrink":"0","fontSize":"15px"}}>🛡️</div>
              <div style={{"minWidth":"0"}}>
                <div style={{"fontSize":"12.5px","fontWeight":"700","color":"#0f172a"}}>Admin Note</div>
                <div id="dciAdminNote" style={{"fontSize":"12px","color":"#64748b","marginTop":"2px","wordBreak":"break-word"}}>—</div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Inline Manage All 3 Teams Workspace */}
      <div id="teamMembersModal" className="wa-hidden" style={{"height":"100%","overflowY":"auto","padding":"16px","background":"var(--wa-panel,#f8fafc)","boxSizing":"border-box"}}>
        <div style={{"width":"100%","margin":"0 auto","background":"var(--wa-surface,#fff)","border":"1px solid var(--wa-border)","borderRadius":"14px","padding":"20px","boxShadow":"0 4px 16px rgba(15,23,42,0.05)","boxSizing":"border-box"}}>
          <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px","marginBottom":"16px","paddingBottom":"12px","borderBottom":"1px solid var(--wa-border)"}}>
            <div>
              <h2 style={{"margin":"0","fontSize":"18px","color":"#0f3a85"}}>Manage Teams (Admin Only)</h2>
              <div style={{"fontSize":"12px","color":"var(--wa-muted)","marginTop":"2px"}}>Add or remove Support Team, Tech Support, and Hardware &amp; Field Service accounts.</div>
            </div>
            <button id="closeTeamModalBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#334155","fontSize":"12.5px","padding":"7px 14px"}}>← Back to Chats</button>
          </div>
          <div style={{"display":"grid","gridTemplateColumns":"repeat(3,minmax(0,1fr))","gap":"10px","marginBottom":"14px"}}>
            <div style={{"background":"#eff6ff","border":"1px solid #bfdbfe","borderRadius":"10px","padding":"10px 12px"}}>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"#1e40af","textTransform":"uppercase"}}>Total Support</div>
              <div id="tmCountSupport" style={{"fontSize":"20px","fontWeight":"700","color":"#0f172a","marginTop":"2px"}}>0</div>
            </div>
            <div style={{"background":"#f5f3ff","border":"1px solid #ddd6fe","borderRadius":"10px","padding":"10px 12px"}}>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"#5b21b6","textTransform":"uppercase"}}>Total Tech Support</div>
              <div id="tmCountDev" style={{"fontSize":"20px","fontWeight":"700","color":"#0f172a","marginTop":"2px"}}>0</div>
            </div>
            <div style={{"background":"#f0fdf4","border":"1px solid #bbf7d0","borderRadius":"10px","padding":"10px 12px"}}>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"#166534","textTransform":"uppercase"}}>Total Hardware</div>
              <div id="tmCountHw" style={{"fontSize":"20px","fontWeight":"700","color":"#0f172a","marginTop":"2px"}}>0</div>
            </div>
          </div>
          <div style={{"display":"flex","gap":"8px","marginBottom":"16px","flexWrap":"wrap"}}>
            <button type="button" className="wa-btn wa-btn-primary" data-team-tab="support" style={{"flex":"1","fontSize":"13px","padding":"9px 12px"}}>Support Team</button>
            <button type="button" className="wa-btn" data-team-tab="developer" style={{"flex":"1","fontSize":"13px","padding":"9px 12px","background":"#f1f5f9","color":"#334155"}}>Tech Support</button>
            <button type="button" className="wa-btn" data-team-tab="hardware" style={{"flex":"1","fontSize":"13px","padding":"9px 12px","background":"#f1f5f9","color":"#334155"}}>Hardware &amp; Field</button>
          </div>
          <div id="teamMembersError" className="wa-alert wa-alert-error wa-hidden"></div>
          <form id="addMemberForm" autoComplete="off" style={{"display":"flex","flexWrap":"wrap","gap":"8px","marginBottom":"18px","alignItems":"center"}}>
            <input id="newMemberNameInput" className="wa-input" type="text" autoComplete="off" placeholder="Full Name (e.g. Illaya)" style={{"flex":"1 1 135px","minWidth":"0"}} required />
            <input id="newMemberEmailInput" className="wa-input" type="email" autoComplete="new-password" placeholder="Work Email (required)" style={{"flex":"1 1 155px","minWidth":"0"}} required />
            <input id="newMemberPasswordInput" className="wa-input" type="password" autoComplete="new-password" minLength="4" placeholder="Password (4+ chars)" style={{"flex":"1 1 135px","minWidth":"0"}} required />
            <button id="addMemberBtn" type="submit" className="wa-btn wa-btn-primary" style={{"whiteSpace":"nowrap","height":"38px","flex":"0 0 auto"}}>+ Add Member</button>
          </form>
          <div id="teamMembersList" style={{"display":"flex","flexDirection":"column","gap":"8px"}}></div>
          <button id="cancelTeamModalBtn" type="button" className="wa-hidden">Close</button>
        </div>
      </div>

      {/* Inline Support Activity & Timeline Workspace */}
      <div id="activityDashboardModal" className="wa-hidden" style={{"height":"100%","overflowY":"auto","padding":"16px","background":"var(--wa-panel,#f8fafc)","boxSizing":"border-box"}}>
        <div style={{"width":"100%","margin":"0 auto","background":"var(--wa-surface,#fff)","border":"1px solid var(--wa-border)","borderRadius":"14px","padding":"20px","boxShadow":"0 4px 16px rgba(15,23,42,0.05)","display":"flex","flexDirection":"column","gap":"14px","boxSizing":"border-box"}}>
          <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px","paddingBottom":"12px","borderBottom":"1px solid var(--wa-border)"}}>
            <div>
              <h2 style={{"margin":"0","fontSize":"18px","color":"#0f3a85"}}>Support Activity &amp; Timeline Dashboard</h2>
              <div style={{"fontSize":"12px","color":"var(--wa-muted)","marginTop":"2px"}}>Track assignments, replies, Tech Support escalations, hardware visits, and resolutions.</div>
            </div>
            <button id="closeActivityModalBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#334155","fontSize":"12.5px","padding":"7px 14px"}}>← Back to Chats</button>
          </div>
          <div id="actSummaryGrid" style={{"display":"grid","gridTemplateColumns":"repeat(auto-fit,minmax(120px,1fr))","gap":"10px"}}>
            <div style={{"background":"#eff6ff","border":"1px solid #bfdbfe","borderRadius":"10px","padding":"10px 12px"}}>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"#1e40af","textTransform":"uppercase"}}>Total Chats</div>
              <div id="actStatTotal" style={{"fontSize":"20px","fontWeight":"700","color":"#0f172a","marginTop":"2px"}}>0</div>
            </div>
            <div style={{"background":"#fef3c7","border":"1px solid #fde68a","borderRadius":"10px","padding":"10px 12px"}}>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"#92400e","textTransform":"uppercase"}}>Open / Pending</div>
              <div id="actStatActive" style={{"fontSize":"20px","fontWeight":"700","color":"#0f172a","marginTop":"2px"}}>0</div>
            </div>
            <div style={{"background":"#dcfce7","border":"1px solid #bbf7d0","borderRadius":"10px","padding":"10px 12px"}}>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"#166534","textTransform":"uppercase"}}>Resolved</div>
              <div id="actStatResolved" style={{"fontSize":"20px","fontWeight":"700","color":"#0f172a","marginTop":"2px"}}>0</div>
            </div>
            <div style={{"background":"#f1f5f9","border":"1px solid #cbd5e1","borderRadius":"10px","padding":"10px 12px"}}>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"#475569","textTransform":"uppercase"}}>Unassigned</div>
              <div id="actStatUnassigned" style={{"fontSize":"20px","fontWeight":"700","color":"#0f172a","marginTop":"2px"}}>0</div>
            </div>
          </div>
          <div style={{"display":"flex","gap":"8px","flexWrap":"wrap"}}>
            <select id="actCustomerFilter" className="wa-input" style={{"flex":"1","minWidth":"140px","height":"36px","padding":"0 10px","fontSize":"12.5px"}}>
              <option value="">All Customers</option>
            </select>
            <select id="actTypeFilter" className="wa-input" style={{"flex":"1","minWidth":"140px","height":"36px","padding":"0 10px","fontSize":"12.5px"}}>
              <option value="milestones">Key Events (Recommended)</option>
              <option value="resolved">Solved Queries Only</option>
              <option value="assigned">Assignments Only</option>
              <option value="escalated">Tech Support Escalations</option>
              <option value="all">Everything (incl. Replies)</option>
            </select>
            <select id="actMemberFilter" className="wa-input" style={{"flex":"1","minWidth":"130px","height":"36px","padding":"0 10px","fontSize":"12.5px"}}>
              <option value="">All Members</option>
            </select>
          </div>
          <div id="activityTimelineList" style={{"overflow":"auto","padding":"4px 0","borderTop":"1px solid var(--wa-border)","minHeight":"220px"}}></div>
          <button id="doneActivityModalBtn" type="button" className="wa-hidden">Close</button>
        </div>
      </div>
    </main>
  </div>

  {/* Admin Profile Edit Modal */}
  <div id="adminProfileModal" className="wa-camera-modal wa-hidden" data-workspace-page-modal>
    <div className="wa-camera-card" style={{"maxWidth":"400px"}}>
      <div className="wa-camera-header">
        <button id="closeAdminProfileBtn" type="button" className="wa-btn wa-btn-ghost wa-workspace-back-btn" aria-label="Back" title="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <span>Edit Service Team Profile</span>
      </div>
      <form id="adminProfileForm" style={{"padding":"18px"}}>
        <div id="adminProfileAlert" className="wa-alert wa-alert-error wa-hidden"></div>
        <div className="form-group" style={{"display":"flex","alignItems":"center","gap":"12px"}}>
          <img id="editAdminAvatarPreview" src={`${import.meta.env.BASE_URL}images/admin-avatar.png`} alt="Avatar" style={{"width":"52px","height":"52px","borderRadius":"50%","objectFit":"cover","border":"1px solid var(--wa-border)","background":"#fff"}} />
          <div style={{"display":"flex","flexDirection":"column","gap":"6px"}}>
            <input id="editAdminAvatarFile" type="file" accept="image/*" className="wa-hidden" />
            <div style={{"display":"flex","gap":"6px"}}>
              <button id="chooseAdminAvatarBtn" type="button" className="wa-btn" style={{"background":"#e0ecff","color":"#0f3a85","padding":"6px 10px","fontSize":"12px"}}>Upload Photo (Optional)</button>
              <button id="removeAdminAvatarBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569","padding":"6px 10px","fontSize":"12px"}}>Reset</button>
            </div>
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="editAdminName">Display Name</label>
          <input id="editAdminName" className="wa-input" type="text" required />
        </div>
        <div className="form-group">
          <label htmlFor="editAdminEmail">Admin Email</label>
          <input id="editAdminEmail" className="wa-input" type="email" required />
        </div>
        <div className="form-group">
          <label htmlFor="editAdminPassword">New Password (leave blank to keep current)</label>
          <input id="editAdminPassword" className="wa-input" type="password" placeholder="Optional" />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"10px","marginTop":"14px"}}>
          <button id="cancelAdminProfileBtn" type="button" className="wa-btn" style={{"background":"#e2e8f0","color":"#0f172a"}}>Cancel</button>
          <button id="saveAdminProfileBtn" type="submit" className="wa-btn wa-btn-primary">Save Changes</button>
        </div>
      </form>
    </div>
  </div>

  {/* Admin Settings Modal */}
  <div id="adminSettingsModal" className="wa-camera-modal wa-hidden" data-workspace-page-modal>
    <div className="wa-camera-card" style={{"maxWidth":"380px"}}>
      <div className="wa-camera-header">
        <button type="button" className="wa-btn wa-btn-ghost wa-workspace-back-btn" data-close-settings="adminSettingsModal" aria-label="Back" title="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <span>Settings</span>
      </div>
      <div style={{"padding":"18px","display":"flex","flexDirection":"column","gap":"16px"}}>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div>
            <div style={{"fontWeight":"600","fontSize":"14px"}}>Theme</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-theme-label>Light</span></div>
          </div>
          <button type="button" className="wa-btn" data-theme-toggle data-theme-btn-text="1" style={{"background":"#e0ecff","color":"#0f3a85","display":"inline-flex","alignItems":"center","gap":"6px","padding":"7px 12px","fontSize":"12px"}}></button>
        </div>
        <div style={{"display":"flex","flexDirection":"column","gap":"5px"}}>
          <div style={{"display":"flex","justifyContent":"space-between","alignItems":"center"}}>
            <div style={{"fontWeight":"600","fontSize":"14px"}}>Chat Background</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-chat-bg-label>Default</span></div>
          </div>
          <input type="range" min="0" max="100" step="1" value="50" data-chat-bg-slider aria-label="Chat background tone" style={{"width":"100%","accentColor":"#1d6ce0","cursor":"pointer"}} />
          <div style={{"display":"flex","justifyContent":"space-between","fontSize":"11px","color":"var(--wa-muted)"}}><span>Lighter</span><span>Darker</span></div>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div>
            <div style={{"fontWeight":"600","fontSize":"14px"}}>Chat Font Size</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-font-label>14px</span></div>
          </div>
          <div className="wa-font-controls">
            <button type="button" className="wa-font-btn" data-font-dec>A-</button>
            <span data-font-label style={{"fontSize":"11px","fontWeight":"600","padding":"0 4px","color":"var(--wa-muted)"}}>14px</span>
            <button type="button" className="wa-font-btn" data-font-inc>A+</button>
          </div>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div>
            <div style={{"fontWeight":"600","fontSize":"14px"}}>Notification Sound</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-sound-label>On</span></div>
          </div>
          <button type="button" className="wa-btn" data-sound-toggle style={{"background":"#e0ecff","color":"#0f3a85","padding":"7px 12px","fontSize":"12px"}}>Sound: On</button>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div>
            <div style={{"fontWeight":"600","fontSize":"14px"}}>Notification Volume</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Level: <span data-volume-label>85%</span></div>
          </div>
          <input type="range" min="0" max="100" value="85" data-volume-slider style={{"width":"130px","accentColor":"#1d6ce0","cursor":"pointer"}} />
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div>
            <div style={{"fontWeight":"600","fontSize":"14px"}}>Time Format</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-time-format-label>Normal (12-hour AM/PM)</span></div>
          </div>
          <button type="button" className="wa-btn" data-time-format-toggle style={{"background":"#e0ecff","color":"#0f3a85","padding":"7px 12px","fontSize":"12px"}}>Normal (12h)</button>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div>
            <div style={{"fontWeight":"600","fontSize":"14px"}}>Chat Spacing</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-density-label>Normal</span></div>
          </div>
          <button type="button" className="wa-btn" data-density-toggle style={{"background":"#e0ecff","color":"#0f3a85","padding":"7px 12px","fontSize":"12px"}}>Normal</button>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div>
            <div style={{"fontWeight":"600","fontSize":"14px"}}>Desktop Alerts</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Status: <span data-browser-notif-label>Checking...</span></div>
          </div>
          <div style={{"display":"flex","gap":"6px"}}>
            <button type="button" className="wa-btn" data-test-sound style={{"background":"#f1f5f9","color":"#334155","padding":"7px 10px","fontSize":"12px"}}>Test Sound</button>
            <button type="button" className="wa-btn" data-browser-notif-toggle style={{"background":"#e0ecff","color":"#0f3a85","padding":"7px 12px","fontSize":"12px"}}>Enable</button>
          </div>
        </div>
        <div style={{"display":"flex","justifyContent":"space-between","alignItems":"center","marginTop":"4px"}}>
          <button type="button" className="wa-btn" data-reset-settings style={{"background":"#f1f5f9","color":"#475569","padding":"7px 12px","fontSize":"12px"}}>Reset Defaults</button>
          <button type="button" className="wa-btn wa-btn-primary" data-close-settings="adminSettingsModal">Done</button>
        </div>
      </div>
    </div>
  </div>

  {/* WhatsApp-style Customer Contact Info Modal */}
  <div id="customerDetailsModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"400px"}}>
      <div className="wa-camera-header">
        <span>Contact Info</span>
        <button id="closeCustomerDetailsBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <div style={{"padding":"20px"}}>
        <div style={{"display":"flex","flexDirection":"column","alignItems":"center","textAlign":"center","paddingBottom":"16px","borderBottom":"1px solid var(--wa-border)"}}>
          <div id="cdAvatarBox" style={{"width":"76px","height":"76px","borderRadius":"50%","background":"#dbeafe","color":"#123472","display":"flex","alignItems":"center","justifyContent":"center","fontWeight":"700","fontSize":"26px","overflow":"hidden","marginBottom":"10px","border":"2px solid #bfdbfe"}}>U</div>
          <div id="cdName" style={{"fontSize":"18px","fontWeight":"700"}}>User</div>
          <div id="cdOnline" style={{"fontSize":"12px","color":"var(--wa-muted)","marginTop":"2px"}}>Offline</div>
        </div>
        <div style={{"display":"flex","flexDirection":"column","gap":"12px","paddingTop":"16px","fontSize":"13.5px"}}>
          <div id="cdShopRow">
            <div style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Shop Name</div>
            <div id="cdShop" style={{"fontWeight":"600","marginTop":"2px"}}>—</div>
          </div>
          <div>
            <div style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Phone Number</div>
            <div id="cdPhone" style={{"fontWeight":"600","marginTop":"2px"}}>—</div>
          </div>
          <div>
            <div style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Email Address</div>
            <div id="cdEmail" style={{"fontWeight":"600","marginTop":"2px","wordBreak":"break-all"}}>—</div>
          </div>
          <div id="cdLocationRow">
            <div style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Location</div>
            <div id="cdLocation" style={{"fontWeight":"600","marginTop":"2px"}}>—</div>
          </div>
          <div style={{"display":"flex","gap":"18px"}}>
            <div>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Assigned To</div>
              <div id="cdAssigned" style={{"fontWeight":"600","marginTop":"2px"}}>Unassigned</div>
            </div>
            <div>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Status</div>
              <div id="cdStatus" style={{"fontWeight":"600","marginTop":"2px","textTransform":"capitalize"}}>Open</div>
            </div>
          </div>
          <div id="cdHandledRow" style={{"display":"none"}}>
            <div style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Handled By (All Members)</div>
            <div id="cdHandled" style={{"fontWeight":"600","marginTop":"2px","color":"var(--wa-teal)"}}>—</div>
          </div>
        </div>
        <div style={{"display":"flex","justifyContent":"space-between","gap":"8px","marginTop":"18px"}}>
          <button id="viewTimelineFromDetailsBtn" type="button" className="wa-btn" style={{"background":"#e0ecff","color":"#0f3a85"}}>View Timeline</button>
          <button id="doneCustomerDetailsBtn" type="button" className="wa-btn wa-btn-primary">Close</button>
        </div>
      </div>
    </div>
  </div>

  {/* Customer Query Summary Modal */}
  <div id="queryNoteModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Customer Query Summary</span>
        <button id="closeQueryNoteBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="queryNoteForm" style={{"padding":"18px"}}>
        <div className="form-group">
          <label htmlFor="queryNoteInput">What is the customer's query / problem?</label>
          <input id="queryNoteInput" className="wa-input" type="text" maxLength="160" placeholder="e.g. Server crash when printing GST bill" required />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelQueryNoteBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Save Query</button>
        </div>
      </form>
    </div>
  </div>

  {/* 1-Line Resolution Note Modal */}
  <div id="resolveNoteModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header">
        <span>Query Resolved</span>
        <button id="closeResolveNoteBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="resolveNoteForm" style={{"padding":"18px"}}>
        <div className="form-group">
          <label htmlFor="resolveNoteInput">In one line, what problem did you solve?</label>
          <input id="resolveNoteInput" className="wa-input" type="text" maxLength="140" placeholder="e.g. Fixed barcode scanner USB & GST print" required />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelResolveNoteBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button id="saveResolveNoteBtn" type="submit" className="wa-btn wa-btn-primary">Save &amp; Mark Resolved</button>
        </div>
      </form>
    </div>
  </div>

  {/* Escalate to Tech Support Modal */}
  <div id="escalateDevModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"440px"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Assign &amp; Escalate to Tech Support</span>
        <button id="closeEscalateDevBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="escalateDevForm" style={{"padding":"18px"}}>
        <div className="form-group">
          <label htmlFor="escalateDevMemberSelect">Assign Tech Support (or leave Open for any free Tech Support):</label>
          <select id="escalateDevMemberSelect" className="wa-select" style={{"width":"100%","height":"38px","borderRadius":"8px","padding":"0 10px"}}>
            <option value="">Open (Any Free Tech Support)</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="escalateDevNoteInput">Describe the technical problem for the Tech Support:</label>
          <input id="escalateDevNoteInput" className="wa-input" type="text" maxLength="160" placeholder="e.g. App crashes when printing GST bill" required />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelEscalateDevBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Assign &amp; Send to Tech Support</button>
        </div>
      </form>
    </div>
  </div>

  {/* Log External Call Modal */}
  <div id="externalCallModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"520px","maxHeight":"92vh","overflowY":"auto","borderRadius":"16px","border":"1px solid #e2e8f0","boxShadow":"0 20px 50px rgba(15,23,42,0.18)","background":"var(--wa-surface, #ffffff)"}}>
      <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px","padding":"14px 20px","background":"var(--wa-surface, #ffffff)","borderBottom":"1px solid var(--wa-border, #e2e8f0)"}}>
        <div style={{"display":"flex","alignItems":"center","gap":"12px","minWidth":"0"}}>
          <div style={{"width":"36px","height":"36px","borderRadius":"10px","background":"#eff6ff","border":"1px solid #dbeafe","color":"#2563eb","display":"grid","placeItems":"center","flexShrink":"0"}}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
          <div>
            <div style={{"fontSize":"15.5px","fontWeight":"700","color":"var(--wa-text, #0f172a)","lineHeight":"1.25"}}>Log External Phone Call</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted, #64748b)","marginTop":"2px"}}>Record customer details &amp; assign to Support / Tech Support / Field</div>
          </div>
        </div>
        <button id="closeExternalCallBtn" type="button" style={{"width":"32px","height":"32px","borderRadius":"8px","border":"1px solid #e2e8f0","background":"#f8fafc","color":"#64748b","fontSize":"18px","lineHeight":"1","cursor":"pointer","display":"grid","placeItems":"center","flexShrink":"0"}} aria-label="Close">×</button>
      </div>
      <form id="externalCallForm" style={{"padding":"18px 20px","display":"flex","flexDirection":"column","gap":"12px"}}>
        <div id="externalCallAlert" className="wa-alert wa-alert-error wa-hidden"></div>
        <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr","gap":"10px"}}>
          <div className="form-group" style={{"marginBottom":"0"}}>
            <label htmlFor="extCallName">Customer Name (Optional)</label>
            <input id="extCallName" className="wa-input" type="text" placeholder="e.g. Suresh" />
          </div>
          <div className="form-group" style={{"marginBottom":"0"}}>
            <label htmlFor="extCallPhone">Phone Number *</label>
            <input id="extCallPhone" className="wa-input" type="tel" placeholder="e.g. 9876543210" required />
          </div>
        </div>
        <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr","gap":"10px"}}>
          <div className="form-group" style={{"marginBottom":"0"}}>
            <label htmlFor="extCallShop">Shop Name *</label>
            <input id="extCallShop" className="wa-input" type="text" placeholder="e.g. Sri Lakshmi Stores" required />
          </div>
          <div className="form-group" style={{"marginBottom":"0"}}>
            <label htmlFor="extCallLocation">Location *</label>
            <input id="extCallLocation" className="wa-input" type="text" placeholder="e.g. Coimbatore" required />
          </div>
        </div>
        <div className="form-group" style={{"marginBottom":"0"}}>
          <label htmlFor="extCallQuery">Query / Problem (Optional)</label>
          <textarea id="extCallQuery" className="wa-input" rows="2" placeholder="Describe customer issue from the phone call (optional)..." style={{"resize":"vertical","minHeight":"64px"}}></textarea>
        </div>
        <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr","gap":"10px"}}>
          <div className="form-group" style={{"marginBottom":"0"}}>
            <label htmlFor="extCallSupportSelect">Support Member</label>
            <select id="extCallSupportSelect" className="wa-input" style={{"width":"100%","height":"40px","padding":"0 10px","background":"var(--wa-surface, #ffffff)"}}>
              <option value="">Unassigned</option>
            </select>
          </div>
          <div className="form-group" style={{"marginBottom":"0"}}>
            <label htmlFor="extCallDevSelect">Assign Tech Support</label>
            <select id="extCallDevSelect" className="wa-input" style={{"width":"100%","height":"40px","padding":"0 10px","background":"var(--wa-surface, #ffffff)"}}>
              <option value="">No Need</option>
            </select>
          </div>
        </div>
        <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr","gap":"10px","alignItems":"end"}}>
          <div className="form-group" style={{"marginBottom":"0"}}>
            <label htmlFor="extCallHwSelect">Assign Field Service</label>
            <select id="extCallHwSelect" className="wa-input" style={{"width":"100%","height":"40px","padding":"0 10px","background":"var(--wa-surface, #ffffff)"}}>
              <option value="">No Need</option>
            </select>
          </div>
          <label style={{"display":"flex","alignItems":"center","gap":"8px","height":"40px","padding":"0 12px","borderRadius":"10px","border":"1px solid var(--wa-border, #e2e8f0)","background":"#f8fafc","fontSize":"13px","fontWeight":"600","color":"var(--wa-text, #0f172a)","cursor":"pointer","boxSizing":"border-box"}}>
            <input id="extCallAdminCheck" type="checkbox" style={{"width":"16px","height":"16px","accentColor":"#2563eb"}} />
            Send to Master Admin
          </label>
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","paddingTop":"10px","borderTop":"1px solid var(--wa-border, #f1f5f9)","marginTop":"4px"}}>
          <button id="cancelExternalCallBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569","border":"1px solid #e2e8f0"}}>Cancel</button>
          <button id="submitExternalCallBtn" type="submit" className="wa-btn wa-btn-primary">Save &amp; Send Details</button>
        </div>
      </form>
    </div>
  </div>

  {/* Self-Assign Gate Modal for Support Team Members */}
  <div id="selfAssignModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"400px"}}>
      <div className="wa-camera-header">
        <span>Assign Chat First</span>
        <button id="closeSelfAssignBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <div style={{"padding":"18px"}}>
        <p id="selfAssignText" style={{"margin":"0 0 14px","fontSize":"14px","lineHeight":"1.5","color":"var(--wa-text)"}}>
          This chat is currently <strong>Unassigned</strong>. Assign it to yourself to open and handle this customer?
        </p>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px"}}>
          <button id="cancelSelfAssignBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button id="confirmSelfAssignBtn" type="button" className="wa-btn wa-btn-primary">Assign to Me &amp; Open</button>
        </div>
      </div>
    </div>
  </div>

  {/* Escalate to Hardware & Field Service Modal */}
  <div id="escalateHwModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Send to Field Service</span>
        <button id="closeEscalateHwBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="escalateHwForm" style={{"padding":"18px"}}>
        <div className="form-group">
          <label htmlFor="escalateHwMemberSelect">Assign Field Technician (or leave Open for any free technician):</label>
          <select id="escalateHwMemberSelect" className="wa-select" style={{"width":"100%","height":"38px","borderRadius":"8px","padding":"0 10px"}}>
            <option value="">Open (Any Free Field Technician)</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="escalateHwNoteInput">Describe the hardware / field issue (printer, billing machine, rolls, visit):</label>
          <input id="escalateHwNoteInput" className="wa-input" type="text" maxLength="160" placeholder="e.g. Thermal printer paper jam — needs field visit or chat help" required />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelEscalateHwBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Send to Field Team</button>
        </div>
      </form>
    </div>
  </div>

  {/* Request Master Admin Modal */}
  <div id="escalateAdminModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Request Master Admin</span>
        <button id="closeEscalateAdminBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="escalateAdminForm" style={{"padding":"18px"}}>
        <div className="form-group">
          <label htmlFor="escalateAdminNoteInput">Why does Master Admin need to handle this?</label>
          <input id="escalateAdminNoteInput" className="wa-input" type="text" maxLength="160" placeholder="e.g. Needs billing approval / special refund / admin decision" required />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelEscalateAdminBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Send to Admin</button>
        </div>
      </form>
    </div>
  </div>

  {/* Master Admin Done Modal */}
  <div id="adminDoneModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header">
        <span>Admin Handled — Notify Support</span>
        <button id="closeAdminDoneBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="adminDoneForm" style={{"padding":"18px"}}>
        <div className="form-group">
          <label htmlFor="adminDoneNoteInput">In one line, what did Admin resolve?</label>
          <input id="adminDoneNoteInput" className="wa-input" type="text" maxLength="160" placeholder="e.g. Approved billing discount &amp; updated account" required />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelAdminDoneBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Mark Done &amp; Notify Support</button>
        </div>
      </form>
    </div>
  </div>

  {/* Support Member Read-Only Profile Modal */}
  <div id="supportMyProfileModal" className="wa-camera-modal wa-hidden" data-workspace-page-modal>
    <div className="wa-camera-card" style={{"maxWidth":"360px"}}>
      <div className="wa-camera-header">
        <button id="closeSupportProfileBtn" type="button" className="wa-btn wa-btn-ghost wa-workspace-back-btn" aria-label="Back" title="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <span>Support Member Profile</span>
      </div>
      <div style={{"padding":"20px","display":"flex","flexDirection":"column","gap":"12px","fontSize":"13.5px"}}>
        <div style={{"display":"flex","alignItems":"center","gap":"12px"}}>
          <div id="spAvatar" className="wa-avatar" style={{"width":"46px","height":"46px","fontSize":"18px"}}>S</div>
          <div>
            <div id="spName" style={{"fontWeight":"700","fontSize":"16px"}}>Support Member</div>
            <div style={{"fontSize":"12px","color":"#0f3a85","fontWeight":"600"}}>Support Team</div>
          </div>
        </div>
        <div>
          <span style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Work Email</span>
          <div id="spEmail" style={{"fontWeight":"600","marginTop":"2px"}}>—</div>
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","marginTop":"6px"}}>
          <button id="doneSupportProfileBtn" type="button" className="wa-btn wa-btn-primary">Close</button>
        </div>
      </div>
    </div>
  </div>

  
    
  
  
  
  
  
  
  

    </>
  );
}
