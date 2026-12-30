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
  "/scripts/developer-client.js?v=48",
  "/scripts/staff-role-login.js?v=3",
  "/scripts/embedded-history.js?v=2"
];
const INLINE_SCRIPTS = [];

export default function DeveloperPage() {
  const hasSession = typeof window !== 'undefined' && Boolean(localStorage.getItem('wa_support_dev_token'));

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
  <div id="devLoginView" className={hasSession ? "dev-login-wrap wa-hidden" : "dev-login-wrap"}>
    <div className="dev-login-layout">
    <div className="dev-login-card rb-spotlight">
      <div className="dev-login-badge">
        <span className="rb-live-pill" style={{"color":"#059669","background":"rgba(16,185,129,0.12)","borderColor":"rgba(16,185,129,0.3)"}}>Tech Support Escalation Desk</span>
      </div>
      <div className="dev-login-brand">
        <img src={`${import.meta.env.BASE_URL}images/app-icon.png?v=4`} alt="Dikshi Technologies" />
        <h2>Tech Support Login</h2>
      </div>
      <p>Sign in to handle customer chats escalated by Support Team.</p>
      <div id="devLoginAlert" className="wa-alert wa-alert-error wa-hidden"></div>
      <form id="devLoginForm" onSubmit={(e) => e.preventDefault()}>
        <div className="form-group">
          <label htmlFor="staffLoginRoleSelect">Login Role</label>
          <select id="staffLoginRoleSelect" className="wa-input" defaultValue="developer" style={{"width":"100%","boxSizing":"border-box","cursor":"pointer"}}>
            <option value="admin">Master Admin</option>
            <option value="support">Support Team</option>
            <option value="developer">Tech Support</option>
            <option value="hardware">Hardware &amp; Field</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="devEmail">Tech Support Email</label>
          <input id="devEmail" className="wa-input" type="email" autoComplete="email" placeholder="Enter Tech Support email" required />
        </div>
        <div className="form-group">
          <label htmlFor="devPassword">Password</label>
          <input id="devPassword" className="wa-input" type="password" autoComplete="current-password" placeholder="Enter password" required />
        </div>
        <button id="devLoginBtn" className="wa-btn wa-btn-primary" style={{"width":"100%","background":"#2563eb"}} type="submit">
          Sign in to Tech Support Desk
        </button>
      </form>
      <p className="dev-login-note">Accounts are created by Master Admin in the Admin Team Manager.</p>
    </div>
    <div className="dev-login-illustration">
      <div className="dev-login-mobile-brand" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}images/app-icon.png?v=4`} alt="" />
      </div>
      <img src={`${import.meta.env.BASE_URL}images/developer-login-illustration.png?v=2`} alt="Tech Support collaborating at their workstations" />
    </div>
    </div>
  </div>

  <div id="devApp" className="dev-app wa-hidden">
    <nav className="dev-rail" aria-label="Tech Support Navigation">
      <div className="dev-rail-group">
        <div style={{"position":"relative","marginBottom":"6px","display":"flex","alignItems":"center","justifyContent":"center","paddingBottom":"10px","borderBottom":"1px solid #f1f5f9"}}>
          <div style={{"width":"36px","height":"36px","borderRadius":"10px","background":"#2563eb","display":"flex","alignItems":"center","justifyContent":"center","boxShadow":"0 2px 6px rgba(37,99,235,0.28)"}}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff">
              <path d="M12 3C7.03 3 3 6.58 3 11c0 2.13.94 4.06 2.47 5.49L4.5 20l3.87-1.55C9.49 18.81 10.72 19 12 19c4.97 0 9-3.58 9-8s-4.03-8-9-8z" />
            </svg>
          </div>
          <span style={{"position":"absolute","top":"-2px","right":"-2px","width":"10px","height":"10px","borderRadius":"50%","background":"#f97316","border":"2px solid #ffffff"}}></span>
        </div>
        <button id="devRailQueueBtn" type="button" className="wa-rail-btn active" title="Escalated Queue (Click to Show/Expand List)">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>
        </button>
        <button id="devManageMembersBtn" type="button" className="wa-rail-btn wa-hidden" title="Manage Tech Support">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
        </button>
        <a href="/history?from=developer" className="wa-rail-btn" title="Overall History Sheet (Excel View)" style={{"textDecoration":"none"}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><circle cx="8" cy="14" r="0.8" fill="currentColor" /><circle cx="12" cy="14" r="0.8" fill="currentColor" /><circle cx="16" cy="14" r="0.8" fill="currentColor" /><circle cx="8" cy="18" r="0.8" fill="currentColor" /><circle cx="12" cy="18" r="0.8" fill="currentColor" /><circle cx="16" cy="18" r="0.8" fill="currentColor" /></svg>
        </a>
      </div>
      <div className="dev-rail-group">
        <button type="button" className="wa-rail-btn" data-open-settings="devSettingsModal" title="Settings">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
        </button>
        <button id="devProfileBtn" type="button" className="wa-rail-btn" title="Developer Profile" style={{"padding":"0"}}>
          <img src={`${import.meta.env.BASE_URL}images/developer-avatar.png`} alt="Developer Profile" style={{"width":"28px","height":"28px","borderRadius":"50%","objectFit":"cover","border":"2px solid #2563eb"}} />
        </button>
        <button id="devLogoutBtn" type="button" className="wa-rail-btn" title="Sign out">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
        </button>
      </div>
    </nav>

    <aside id="devSidebar" className="dev-sidebar">
      <div className="dev-sidebar-header">
        <div>
          <div style={{"fontWeight":"700","fontSize":"16.5px","color":"#0f172a","letterSpacing":"-0.3px"}}>Tech Support Desk</div>
          <div id="devIdentityLabel" style={{"fontSize":"12px","fontWeight":"600","color":"#0f3a85","marginTop":"2px"}}>Escalated Customer Issues</div>
        </div>
       <div className="wa-menu-wrap">
         <button id="devOutsideMenuBtn" type="button" className="wa-icon-btn" title="More options" aria-label="More options" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}}>
           <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
         </button>
         <div id="devOutsideDropdown" className="wa-header-dropdown wa-hidden">
           <button type="button" className="wa-header-dropdown-item" data-rail-target="devRailQueueBtn">Escalated queue</button>
           <a href="/history?from=developer" className="wa-header-dropdown-item">Overall history</a>
           <button type="button" className="wa-header-dropdown-item" data-open-settings="devSettingsModal">Settings</button>
           <button type="button" className="wa-header-dropdown-item" data-rail-target="devProfileBtn">Tech Support profile</button>
           <button type="button" className="wa-header-dropdown-item" data-rail-target="devLogoutBtn">Sign out</button>
         </div>
       </div>
      </div>
      <div className="dev-search-box">
        <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
          <div className="dev-search-pill" style={{"flex":"1","minWidth":"0"}}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input id="devSearchInput" type="search" placeholder="Search customer, shop, phone" />
          </div>
          <div style={{"position":"relative","flexShrink":"0"}}>
            <button id="devFilterBtn" type="button" className="wa-icon-btn" title="Filter by Tech Support" style={{"width":"36px","height":"36px","borderRadius":"10px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#475569"}}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" />
              </svg>
            </button>
            <div id="devFilterPopover" className="wa-hidden" style={{"position":"absolute","right":"0","top":"40px","left":"auto","minWidth":"190px","background":"var(--wa-surface,#fff)","border":"1px solid #e2e8f0","borderRadius":"12px","boxShadow":"0 10px 28px rgba(15,23,42,0.12)","padding":"8px","zIndex":"120"}}>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","padding":"4px 8px 6px","textTransform":"uppercase"}}>Filter by Tech Support</div>
              <div id="devFilterPopoverList" style={{"display":"flex","flexDirection":"column","gap":"2px"}}></div>
            </div>
          </div>
        </div>
        <div className="wa-filter-chips" style={{"marginTop":"10px"}}>
          <button id="devAllChip" type="button" className="wa-chip active">All</button>
          <span style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <button id="devUnreadChip" type="button" className="wa-chip">Unread</button>
          <span style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <button id="devUnresolvedChip" type="button" className="wa-chip">Unresolved</button>
          <span style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <button id="devUnassignedChip" type="button" className="wa-chip">Unassigned</button>
        </div>
      </div>
      <div id="devConvList" style={{"flex":"1","overflowY":"auto","padding":"8px"}}></div>
    </aside>
    <div id="devSidebarResizer" className="wa-resizer" title="Drag to resize chat list"></div>

    <main className="dev-main">
      <div id="devEmptyState" className="wa-empty-state" style={{"background":"#f4f7fb"}}>
        <div className="wa-empty-card wa-welcome-panel rb-spotlight" style={{"borderRadius":"16px","border":"1px solid #e2e8f0","boxShadow":"0 4px 20px rgba(15,23,42,0.04)"}}>
          <img src={`${import.meta.env.BASE_URL}images/welcome-logo.png?v=1`} alt="Dikshi" style={{"width":"180px","height":"72px","borderRadius":"0","objectFit":"contain"}} />
          <h3 style={{"color":"#0f172a"}}>Tech Support Escalation Queue</h3>
          <p>Select an escalated customer chat on the left to inspect the technical issue, reply directly 1-on-1, or mark it fixed.</p>
          <button id="devOpenIssuesBtn" type="button" className="wa-btn wa-btn-primary" style={{"marginTop":"8px","background":"#2563eb"}}>View Open Issues</button>
          <div className="dev-welcome-stats" aria-label="Developer issue statistics">
            <span><i className="dev-stat-dot unresolved"></i><span id="devStatUnresolved">0 Unresolved</span></span>
            <span><b className="dev-stat-check">✓</b><span id="devStatResolvedToday">0 Resolved Today</span></span>
            <span><i className="dev-stat-dot unassigned"></i><span id="devStatUnassigned">0 Unassigned</span></span>
          </div>
        </div>
        <div className="welcome-quick-actions" aria-label="Developer quick actions">
          <button type="button" className="welcome-quick-action" data-open-settings="devSettingsModal" aria-label="Settings" title="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1a1.8 1.8 0 1 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 1 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3H3.7a1.8 1.8 0 1 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 1 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 1 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z" /></svg></button>
          <a className="welcome-quick-action" href="/history?from=developer" aria-label="History and analytics" title="History &amp; Analytics"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9h16M4 14h16M9 9v11m6-11v11" /></svg></a>
        </div>
      </div>

      <div id="devActiveChat" className="wa-hidden" style={{"display":"flex","flexDirection":"row","height":"100%","flex":"1","minWidth":"0"}}>
        <div className="wa-wallpaper" style={{"flex":"1","minWidth":"0","display":"flex","flexDirection":"column","height":"100%"}}>
        <div className="dev-chat-topbar">
          <div className="dev-chat-topbar-left">
            <button id="devMobileBackBtn" className="wa-back-btn" type="button">←</button>
            <div id="devContactTrigger" style={{"display":"flex","alignItems":"center","gap":"11px","cursor":"pointer","minWidth":"0"}} title="Click to view customer contact info">
              <div className="wa-avatar" style={{"background":"#dbeafe","color":"#1e40af"}}>
                <span id="devAvatarText">U</span>
                <span id="devOnlineDot" className="wa-dot"></span>
              </div>
              <div style={{"minWidth":"0"}}>
                <div id="devActiveName" style={{"fontWeight":"600","fontSize":"15px"}}>Customer</div>
                <div id="devActiveSub" style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Offline</div>
              </div>
            </div>
          </div>
          <div className="dev-chat-topbar-actions">
            <button id="devReassignBtn" type="button" className="wa-btn" style={{"background":"#ffffff","color":"#0f172a","border":"1px solid #e2e8f0","height":"32px","padding":"0 11px","fontSize":"12px","fontWeight":"600","borderRadius":"9px"}} title="Busy? Ask Support to reassign another developer">
               <span className="staff-action-label-desktop">Busy / Reassign</span><span className="staff-action-label-mobile">Reassign</span>
            </button>
            <button id="devMarkFixedBtn" type="button" className="wa-btn" style={{"background":"#2563eb","color":"#ffffff","border":"none","height":"32px","padding":"0 12px","fontSize":"12px","fontWeight":"600","borderRadius":"9px"}}>
              <span className="staff-action-label-desktop">Mark Fixed &amp; Notify Support</span><span className="staff-action-label-mobile">Mark Fixed</span>
            </button>
            <button id="devSetReminderBtn" type="button" className="wa-icon-btn" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}} title="Set follow-up alarm reminder">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M5 3 2 6" /><path d="m22 6-3-3" /></svg>
            </button>
            <button id="devInfoBtn" type="button" className="wa-icon-btn" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}} title="Customer Contact Info">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
            </button>
            <button id="devSearchBtn" type="button" className="wa-icon-btn" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}} title="Search messages">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            </button>
            <button id="devExportBtn" type="button" className="wa-icon-btn" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}} title="Export chat (.txt)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
            </button>
             <div className="wa-menu-wrap dev-chat-menu-wrap">
               <button id="devChatMenuBtn" type="button" className="wa-icon-btn" title="More options" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}}>
                 <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
               </button>
               <div id="devChatDropdown" className="wa-header-dropdown wa-hidden">
                 <button type="button" className="wa-header-dropdown-item" data-dev-menu-target="devInfoBtn">Customer info</button>
                 <button type="button" className="wa-header-dropdown-item" data-dev-menu-target="devSearchBtn">Search messages</button>
                 <button type="button" className="wa-header-dropdown-item" data-dev-menu-target="devSetReminderBtn">Set reminder</button>
                 <button type="button" className="wa-header-dropdown-item" data-dev-menu-target="devExportBtn">Export chat (.txt)</button>
                 <button type="button" className="wa-header-dropdown-item" data-clear-chat-history="1">Clear history</button>
                 <button type="button" className="wa-header-dropdown-item" data-open-settings="devSettingsModal">Settings</button>
               </div>
             </div>
          </div>
        </div>

        <div id="devSearchBar" className="wa-chat-search-bar wa-hidden">
          <input id="devChatSearchInput" type="search" placeholder="Search messages in this chat" />
          <span id="devChatSearchCount" className="wa-search-count"></span>
          <button id="devChatSearchClose" type="button" className="wa-icon-btn" style={{"width":"28px","height":"28px"}} title="Close search">✕</button>
        </div>

        <div id="devEscalationBanner" className="dev-escalation-banner"></div>
        <div id="devMessagesList" className="wa-messages wa-wallpaper"></div>

        <div id="devRecordingBar" className="wa-recording-bar wa-hidden">
          <span><span className="wa-rec-dot"></span>Recording audio... <span id="devRecTimer">0:00</span></span>
          <div className="wa-rec-actions">
            <button id="devRecCancel" className="wa-rec-btn wa-rec-cancel" type="button">Cancel</button>
            <button id="devRecSend" className="wa-rec-btn wa-rec-send" type="button">Send Audio</button>
          </div>
        </div>

        <div style={{"position":"relative"}}>
          <div id="devQuickRepliesMenu" className="wa-quick-replies-menu wa-hidden"></div>
          <form id="devComposerForm" className="wa-composer" onSubmit={(e) => e.preventDefault()} style={{"borderRadius":"14px","border":"1px solid #e2e8f0","padding":"6px 8px 6px 12px","boxShadow":"0 2px 10px rgba(15,23,42,0.04)","gap":"4px"}}>
            <input id="devFileInput" type="file" accept="image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip" className="wa-hidden" />
            <button id="devQuickRepliesBtn" className="wa-icon-btn" type="button" title="Developer Quick Replies" style={{"width":"32px","height":"32px","color":"#64748b"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" /></svg>
            </button>
            <button id="devAttachBtn" className="wa-icon-btn" type="button" title="Attach file or photo" style={{"width":"32px","height":"32px","color":"#64748b"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
            </button>
            <button id="devCameraBtn" className="wa-icon-btn" type="button" title="Take photo with camera" style={{"width":"32px","height":"32px","color":"#64748b"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
            </button>
            <button id="devRecordBtn" className="wa-icon-btn" type="button" title="Record voice audio" style={{"width":"32px","height":"32px","color":"#64748b"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><line x1="12" y1="17" x2="12" y2="21" /><line x1="8" y1="21" x2="16" y2="21" /></svg>
            </button>
            <span className="wa-composer-divider" style={{"width":"1px","height":"20px","background":"#e2e8f0","margin":"0 4px","flexShrink":"0"}}></span>
            <input id="devMessageInput" type="text" placeholder="Message" autoComplete="off" style={{"padding":"8px 6px"}} />
            <button className="wa-send-btn" type="submit" aria-label="Send reply" style={{"width":"auto","minWidth":"40px","height":"36px","padding":"0 16px","borderRadius":"10px","gap":"6px","fontSize":"13px","fontWeight":"600","background":"#2563eb"}}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
              <span className="wa-desktop-only-label">Send</span>
            </button>
          </form>
        </div>
        </div>
        <aside id="devInfoModal" style={{"width":"285px","flexShrink":"0","background":"#ffffff","borderLeft":"1px solid #e2e8f0","display":"none","flexDirection":"column","overflowY":"auto"}}>
          <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","padding":"15px 16px","borderBottom":"1px solid #e2e8f0"}}>
            <span style={{"fontSize":"14px","fontWeight":"700","color":"#0f172a"}}>Customer Info</span>
            <button id="closeDevInfoBtn" type="button" className="wa-icon-btn" style={{"width":"28px","height":"28px"}} title="Close panel">✕</button>
          </div>
          <div style={{"padding":"14px","display":"flex","flexDirection":"column","gap":"12px"}}>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"14px","background":"#ffffff"}}>
              <div id="diName" style={{"fontSize":"14.5px","fontWeight":"700","color":"#0f172a"}}>Customer</div>
              <div id="diShopRow" style={{"fontSize":"12px","color":"#64748b","marginTop":"2px"}}><span id="diShop">—</span></div>
              <div style={{"marginTop":"10px","display":"flex","flexDirection":"column","gap":"6px","fontSize":"12.5px","color":"#334155"}}>
                <div id="diCompCodeRow" style={{"display":"none"}}>🏢 Company Code: <strong id="diCompCode">—</strong></div>
                <div>📞 <span id="diPhone" style={{"fontWeight":"600"}}>—</span></div>
              </div>
            </div>
            <div id="diLocRow" style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"12px","display":"flex","alignItems":"flex-start","gap":"10px","background":"#ffffff"}}>
              <div style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#eff6ff","color":"#2563eb","display":"flex","alignItems":"center","justifyContent":"center","flexShrink":"0","fontSize":"15px"}}>📍</div>
              <div style={{"minWidth":"0"}}>
                <div style={{"fontSize":"12.5px","fontWeight":"700","color":"#0f172a"}}>Location</div>
                <div id="diLoc" style={{"fontSize":"12px","color":"#1d4ed8","fontWeight":"600","marginTop":"2px","wordBreak":"break-word"}}>—</div>
              </div>
            </div>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"12px","display":"flex","alignItems":"flex-start","gap":"10px","background":"#ffffff"}}>
              <div style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#f0fdf4","color":"#15803d","display":"flex","alignItems":"center","justifyContent":"center","flexShrink":"0","fontSize":"15px"}}>💬</div>
              <div style={{"minWidth":"0"}}>
                <div style={{"fontSize":"12.5px","fontWeight":"700","color":"#0f172a"}}>Escalated By / Issue</div>
                <div id="diIssue" style={{"fontSize":"12px","color":"#334155","fontWeight":"600","marginTop":"2px","wordBreak":"break-word"}}>—</div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  </div>

  {/* Settings Modal */}
  <div id="devSettingsModal" className="wa-camera-modal wa-hidden" data-workspace-page-modal>
    <div className="wa-camera-card" style={{"maxWidth":"380px"}}>
      <div className="wa-camera-header">
        <button type="button" className="wa-btn wa-btn-ghost wa-workspace-back-btn" data-close-settings="devSettingsModal" aria-label="Back" title="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <span>Settings</span>
      </div>
      <div style={{"padding":"18px","display":"flex","flexDirection":"column","gap":"16px"}}>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div><div style={{"fontWeight":"600","fontSize":"14px"}}>Theme</div><div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-theme-label>Light</span></div></div>
          <button type="button" className="wa-btn" data-theme-toggle data-theme-btn-text="1" style={{"background":"#e0ecff","color":"#0f3a85","display":"inline-flex","alignItems":"center","gap":"6px","padding":"7px 12px","fontSize":"12px"}}></button>
        </div>
        <div style={{"display":"flex","flexDirection":"column","gap":"5px"}}>
          <div style={{"display":"flex","justifyContent":"space-between","alignItems":"center"}}>
            <div style={{"fontWeight":"600","fontSize":"14px"}}>Chat Background</div>
            <div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-chat-bg-label>Default</span></div>
          </div>
          <input type="range" min="0" max="100" step="1" defaultValue="50" data-chat-bg-slider aria-label="Chat background tone" style={{"width":"100%","accentColor":"#1d6ce0","cursor":"pointer"}} />
          <div style={{"display":"flex","justifyContent":"space-between","fontSize":"11px","color":"var(--wa-muted)"}}><span>Lighter</span><span>Darker</span></div>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div><div style={{"fontWeight":"600","fontSize":"14px"}}>Chat Font Size</div><div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-font-label>14px</span></div></div>
          <div className="wa-font-controls">
            <button type="button" className="wa-font-btn" data-font-dec>A-</button>
            <span data-font-label style={{"fontSize":"11px","fontWeight":"600","padding":"0 4px","color":"var(--wa-muted)"}}>14px</span>
            <button type="button" className="wa-font-btn" data-font-inc>A+</button>
          </div>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div><div style={{"fontWeight":"600","fontSize":"14px"}}>Notification Sound</div><div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-sound-label>On</span></div></div>
          <button type="button" className="wa-btn" data-sound-toggle style={{"background":"#e0ecff","color":"#0f3a85","padding":"7px 12px","fontSize":"12px"}}>Sound: On</button>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div><div style={{"fontWeight":"600","fontSize":"14px"}}>Notification Volume</div><div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Level: <span data-volume-label>85%</span></div></div>
          <input type="range" min="0" max="100" defaultValue="85" data-volume-slider style={{"width":"130px","accentColor":"#1d6ce0","cursor":"pointer"}} />
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div><div style={{"fontWeight":"600","fontSize":"14px"}}>Time Format</div><div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-time-format-label>Normal (12-hour AM/PM)</span></div></div>
          <button type="button" className="wa-btn" data-time-format-toggle style={{"background":"#e0ecff","color":"#0f3a85","padding":"7px 12px","fontSize":"12px"}}>Normal (12h)</button>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div><div style={{"fontWeight":"600","fontSize":"14px"}}>Chat Spacing</div><div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Current: <span data-density-label>Normal</span></div></div>
          <button type="button" className="wa-btn" data-density-toggle style={{"background":"#e0ecff","color":"#0f3a85","padding":"7px 12px","fontSize":"12px"}}>Normal</button>
        </div>
        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"12px"}}>
          <div><div style={{"fontWeight":"600","fontSize":"14px"}}>Desktop Alerts</div><div style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Status: <span data-browser-notif-label>Checking...</span></div></div>
          <div style={{"display":"flex","gap":"6px"}}>
            <button type="button" className="wa-btn" data-test-sound style={{"background":"#f1f5f9","color":"#334155","padding":"7px 10px","fontSize":"12px"}}>Test Sound</button>
            <button type="button" className="wa-btn" data-browser-notif-toggle style={{"background":"#e0ecff","color":"#0f3a85","padding":"7px 12px","fontSize":"12px"}}>Enable</button>
          </div>
        </div>
        <div style={{"display":"flex","justifyContent":"space-between","alignItems":"center","marginTop":"4px"}}>
          <button type="button" className="wa-btn" data-reset-settings style={{"background":"#f1f5f9","color":"#475569","padding":"7px 12px","fontSize":"12px"}}>Reset Defaults</button>
          <button type="button" className="wa-btn wa-btn-primary" data-close-settings="devSettingsModal">Done</button>
        </div>
      </div>
    </div>
  </div>

  {/* Tech Support Self-Assign Gate Modal */}
  <div id="devSelfAssignModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"400px"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Claim Open Tech Support Issue</span>
        <button id="closeDevSelfAssignBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <div style={{"padding":"18px"}}>
        <p id="devSelfAssignText" style={{"margin":"0 0 14px","fontSize":"14px","lineHeight":"1.5","color":"var(--wa-text)"}}>
          This issue is <strong>Open</strong>. Assign it to yourself to open and handle?
        </p>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px"}}>
          <button id="cancelDevSelfAssignBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button id="confirmDevSelfAssignBtn" type="button" className="wa-btn wa-btn-primary">Assign to Me &amp; Open</button>
        </div>
      </div>
    </div>
  </div>

  {/* Mark Fixed Modal */}
  <div id="devResolveModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header">
        <span>Mark Technical Issue Fixed</span>
        <button id="closeDevResolveBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="devResolveForm" style={{"padding":"18px"}}>
        <div className="form-group">
          <label htmlFor="devResolveNoteInput">In one line, what did you fix?</label>
          <input id="devResolveNoteInput" className="wa-input" type="text" maxLength="140" placeholder="e.g. Updated thermal printer DLL & restarted spooler" required />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelDevResolveBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Save &amp; Resolve</button>
        </div>
      </form>
    </div>
  </div>

  {/* Manage Tech Support Modal */}
  <div id="devMembersModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"440px"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Manage Tech Support</span>
        <button id="closeDevMembersBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <div style={{"padding":"18px"}}>
        <div id="devMembersAlert" className="wa-alert error wa-hidden" style={{"marginBottom":"10px"}}></div>
        <form id="devAddMemberForm" style={{"display":"flex","flexDirection":"column","gap":"8px","marginBottom":"14px"}}>
          <div style={{"display":"flex","gap":"8px"}}>
            <input id="devNewMemberInput" className="wa-input" type="text" placeholder="Developer name (e.g. Karthik)" required style={{"flex":"1"}} />
            <button type="submit" className="wa-btn wa-btn-primary">Add</button>
          </div>
          <div style={{"display":"flex","gap":"8px"}}>
            <input id="devNewEmailInput" className="wa-input" type="email" placeholder="Login email (optional)" style={{"flex":"1","fontSize":"12px","height":"34px"}} />
            <input id="devNewPasswordInput" className="wa-input" type="password" placeholder="Password (optional)" style={{"flex":"1","fontSize":"12px","height":"34px"}} />
          </div>
        </form>
        <div id="devMembersList" style={{"maxHeight":"280px","overflowY":"auto","display":"flex","flexDirection":"column","gap":"8px"}}></div>
      </div>
    </div>
  </div>

  {/* Tech Support Timeline Dashboard Modal */}
  <div id="devTimelineModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"860px","width":"95vw"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Tech Support &amp; Support Timeline</span>
        <button id="closeDevTimelineBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <div style={{"padding":"16px","display":"flex","flexDirection":"column","gap":"12px"}}>
        <div style={{"display":"flex","flexWrap":"wrap","gap":"8px","alignItems":"center","justifyContent":"space-between"}}>
          <div style={{"display":"flex","flexWrap":"wrap","gap":"8px","alignItems":"center"}}>
            <select id="devTimelineFilterSelect" className="wa-select" style={{"height":"34px","borderRadius":"8px","padding":"0 10px","fontSize":"12.5px"}}>
              <option value="">All Tech Support &amp; Members</option>
            </select>
            <button id="devTimelineKeyBtn" type="button" className="wa-btn" style={{"height":"32px","padding":"0 12px","fontSize":"12px","borderRadius":"999px","background":"#2563eb","color":"#fff"}}>Key Events</button>
            <button id="devTimelineAllBtn" type="button" className="wa-btn" style={{"height":"32px","padding":"0 12px","fontSize":"12px","borderRadius":"999px","background":"#f1f5f9","color":"#475569"}}>All Activity</button>
          </div>
          <button id="devTimelineRefreshBtn" type="button" className="wa-btn" style={{"height":"32px","padding":"0 12px","fontSize":"12px","background":"#e0ecff","color":"#0f3a85"}}>Refresh</button>
        </div>
        <div style={{"maxHeight":"420px","overflow":"auto","border":"1px solid var(--wa-border)","borderRadius":"10px"}}>
          <table style={{"width":"100%","borderCollapse":"collapse","fontSize":"12.5px","textAlign":"left"}}>
            <thead style={{"background":"#f8fafc","position":"sticky","top":"0","zIndex":"2","borderBottom":"1px solid var(--wa-border)"}}>
              <tr>
                <th style={{"padding":"10px 12px","color":"#475569","fontWeight":"700","whiteSpace":"nowrap"}}>When</th>
                <th style={{"padding":"10px 12px","color":"#475569","fontWeight":"700"}}>Customer &amp; Shop</th>
                <th style={{"padding":"10px 12px","color":"#475569","fontWeight":"700"}}>Handled By</th>
                <th style={{"padding":"10px 12px","color":"#475569","fontWeight":"700"}}>Stage</th>
                <th style={{"padding":"10px 12px","color":"#475569","fontWeight":"700"}}>What Happened / Problem Solved</th>
              </tr>
            </thead>
            <tbody id="devTimelineBody"></tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  {/* Tech Support Profile Modal */}
  <div id="devProfileModal" className="wa-camera-modal wa-hidden" data-workspace-page-modal>
    <div className="wa-camera-card" style={{"maxWidth":"360px"}}>
      <div className="wa-camera-header">
        <button id="closeDevProfileBtn" type="button" className="wa-btn wa-btn-ghost wa-workspace-back-btn" aria-label="Back" title="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <span>Tech Support Profile</span>
      </div>
      <div style={{"padding":"20px","display":"flex","flexDirection":"column","gap":"12px","fontSize":"13.5px"}}>
        <div style={{"display":"flex","alignItems":"center","gap":"12px"}}>
          <img src={`${import.meta.env.BASE_URL}images/developer-avatar.png`} alt="Developer" style={{"width":"46px","height":"46px","borderRadius":"50%","objectFit":"cover","border":"2px solid #2563eb"}} />
          <div>
            <div id="dpName" style={{"fontWeight":"700","fontSize":"16px"}}>Tech Support</div>
            <div style={{"fontSize":"12px","color":"#1e40af","fontWeight":"600"}}>Tech Support Escalation Team</div>
          </div>
        </div>
        <div><span style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Email</span><div id="dpEmail" style={{"fontWeight":"600","marginTop":"2px","wordBreak":"break-all"}}>—</div></div>
        <div style={{"display":"flex","justifyContent":"flex-end","marginTop":"4px"}}>
          <button id="doneDevProfileBtn" type="button" className="wa-btn wa-btn-primary">Close</button>
        </div>
      </div>
    </div>
  </div>

  {/* Tech Support Busy / Request Reassign Modal */}
  <div id="devReassignModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Confirm Reassign Request</span>
        <button id="closeDevReassignBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="devReassignForm" style={{"padding":"18px"}}>
        <p style={{"margin":"0 0 12px","fontSize":"13.5px","lineHeight":"1.5","color":"var(--wa-text)"}}>
          Are you busy? This will notify the <strong>Support Team</strong> to reassign this chat to another Tech Support.
        </p>
        <div className="form-group">
          <label htmlFor="devReassignReasonInput">Reason (Optional)</label>
          <input id="devReassignReasonInput" className="wa-input" type="text" maxLength="140" placeholder="e.g. Busy on another urgent issue" />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelDevReassignBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Confirm &amp; Notify Support</button>
        </div>
      </form>
    </div>
  </div>

  
    
  
  
  
  
  
  

    </>
  );
}
