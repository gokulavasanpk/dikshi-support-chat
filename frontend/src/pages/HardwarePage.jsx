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
  "/scripts/hardware-client.js?v=41",
  "/scripts/staff-role-login.js?v=3",
  "/scripts/embedded-history.js?v=2"
];
const INLINE_SCRIPTS = [];

export default function HardwarePage() {
  const hasSession = typeof window !== 'undefined' && Boolean(localStorage.getItem('wa_support_hw_token'));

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
  <div id="hwLoginView" className={hasSession ? "hw-login-shell wa-hidden" : "hw-login-shell"}>
    <div className="hw-login-layout">
    <div className="hw-login-card rb-spotlight">
      <div className="hw-login-badge">
        <span className="rb-live-pill" style={{"color":"#059669","background":"rgba(16,185,129,0.12)","borderColor":"rgba(16,185,129,0.3)"}}>Printers • Billing Machines • Field Visits</span>
      </div>
      <div className="hw-login-brand">
        <img src={`${import.meta.env.BASE_URL}images/app-icon.png?v=4`} alt="Dikshi Technologies" />
        <h2>Hardware &amp; Field Service</h2>
      </div>
      <p>Sign in to handle hardware issues and customer visits.</p>
      <div id="hwLoginAlert" className="wa-alert wa-alert-error wa-hidden"></div>
      <form id="hwLoginForm">
        <div className="form-group">
          <label htmlFor="staffLoginRoleSelect">Login Role</label>
          <select id="staffLoginRoleSelect" className="wa-input" defaultValue="hardware" style={{"width":"100%","boxSizing":"border-box","cursor":"pointer"}}>
            <option value="admin">Master Admin</option>
            <option value="support">Support Team</option>
            <option value="developer">Tech Support</option>
            <option value="hardware">Hardware &amp; Field</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="hwEmail">Technician Email</label>
          <input id="hwEmail" className="wa-input" type="email" autoComplete="email" placeholder="Enter your email" required />
        </div>
        <div className="form-group">
          <label htmlFor="hwPassword">Password</label>
          <input id="hwPassword" className="wa-input" type="password" autoComplete="current-password" placeholder="Enter password" required />
        </div>
        <button className="wa-btn wa-btn-primary" style={{"width":"100%","background":"#2563eb"}} type="submit">
          Sign in to Hardware Desk
        </button>
      </form>
      <p className="hw-login-note">Technician accounts are created by Master Admin in the Admin Team Manager.</p>
    </div>
    <div className="hw-login-illustration">
      <div className="hw-login-mobile-brand" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}images/app-icon.png?v=4`} alt="" />
      </div>
      <img src={`${import.meta.env.BASE_URL}images/hardware-login-illustration.png?v=4`} alt="Hardware technicians servicing point-of-sale and printer equipment" />
    </div>
    </div>
  </div>

  <div id="hwApp" className="hw-app wa-hidden">
    <nav className="hw-rail" aria-label="Hardware & Field Navigation">
      <div className="hw-rail-group">
        <div style={{"position":"relative","marginBottom":"6px","display":"flex","alignItems":"center","justifyContent":"center","paddingBottom":"10px","borderBottom":"1px solid #f1f5f9"}}>
          <div style={{"width":"36px","height":"36px","borderRadius":"10px","background":"#2563eb","display":"flex","alignItems":"center","justifyContent":"center","boxShadow":"0 2px 6px rgba(37,99,235,0.28)"}}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff">
              <path d="M12 3C7.03 3 3 6.58 3 11c0 2.13.94 4.06 2.47 5.49L4.5 20l3.87-1.55C9.49 18.81 10.72 19 12 19c4.97 0 9-3.58 9-8s-4.03-8-9-8z" />
            </svg>
          </div>
          <span style={{"position":"absolute","top":"-2px","right":"-2px","width":"10px","height":"10px","borderRadius":"50%","background":"#f97316","border":"2px solid #ffffff"}}></span>
        </div>
        <button id="hwRailQueueBtn" type="button" className="wa-rail-btn active" title="Hardware & Field Queue (Click to Show/Expand List)">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>
        </button>
        <a href="/history?from=hardware" className="wa-rail-btn" title="Overall History Sheet (Excel View)" style={{"textDecoration":"none"}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><circle cx="8" cy="14" r="0.8" fill="currentColor" /><circle cx="12" cy="14" r="0.8" fill="currentColor" /><circle cx="16" cy="14" r="0.8" fill="currentColor" /><circle cx="8" cy="18" r="0.8" fill="currentColor" /><circle cx="12" cy="18" r="0.8" fill="currentColor" /><circle cx="16" cy="18" r="0.8" fill="currentColor" /></svg>
        </a>
      </div>
      <div className="hw-rail-group">
        <button type="button" className="wa-rail-btn" data-open-settings="hwSettingsModal" title="Settings">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
        </button>
        <button id="hwProfileBtn" type="button" className="wa-rail-btn" title="Field Service Profile" style={{"padding":"0"}}>
          <img src={`${import.meta.env.BASE_URL}images/field-service-avatar.png`} alt="Field Service Profile" style={{"width":"28px","height":"28px","borderRadius":"50%","objectFit":"cover","border":"2px solid #2563eb"}} />
        </button>
        <button id="hwLogoutBtn" type="button" className="wa-rail-btn" title="Sign out">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
        </button>
      </div>
    </nav>

    <aside id="hwSidebar" className="hw-sidebar">
      <div className="hw-sidebar-header" style={{"borderBottom":"1px solid #e2e8f0","padding":"14px 16px 12px"}}>
        <div>
          <div style={{"fontWeight":"700","fontSize":"16.5px","color":"#0f172a","letterSpacing":"-0.3px"}}>Hardware &amp; Field</div>
          <div id="hwIdentityLabel" style={{"fontSize":"12px","fontWeight":"600","color":"#0f3a85","marginTop":"2px"}}>Printers, Billing Machines &amp; Visits</div>
        </div>
       <div className="wa-menu-wrap">
         <button id="hwOutsideMenuBtn" type="button" className="wa-icon-btn" title="More options" aria-label="More options" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}}>
           <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
         </button>
         <div id="hwOutsideDropdown" className="wa-header-dropdown wa-hidden">
           <button type="button" className="wa-header-dropdown-item" data-rail-target="hwRailQueueBtn">Hardware queue</button>
           <a href="/history?from=hardware" className="wa-header-dropdown-item">Overall history</a>
           <button type="button" className="wa-header-dropdown-item" data-open-settings="hwSettingsModal">Settings</button>
           <button type="button" className="wa-header-dropdown-item" data-rail-target="hwProfileBtn">Field service profile</button>
           <button type="button" className="wa-header-dropdown-item" data-rail-target="hwLogoutBtn">Sign out</button>
         </div>
       </div>
      </div>
      <div className="hw-search-box">
        <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
          <div className="hw-search-pill" style={{"flex":"1","minWidth":"0"}}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input id="hwSearchInput" type="search" placeholder="Search customer, shop, phone" />
          </div>
          <div style={{"position":"relative","flexShrink":"0"}}>
            <button id="hwFilterBtn" type="button" className="wa-icon-btn" title="Filter Queue" style={{"width":"36px","height":"36px","borderRadius":"10px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#475569"}}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" />
              </svg>
            </button>
            <div id="hwFilterPopover" className="wa-hidden" style={{"position":"absolute","right":"0","top":"40px","left":"auto","minWidth":"190px","background":"var(--wa-surface,#fff)","border":"1px solid #e2e8f0","borderRadius":"12px","boxShadow":"0 10px 28px rgba(15,23,42,0.12)","padding":"8px","zIndex":"120"}}>
              <div style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","padding":"4px 8px 6px","textTransform":"uppercase"}}>Filter Hardware Queue</div>
              <div id="hwFilterPopoverList" style={{"display":"flex","flexDirection":"column","gap":"2px"}}></div>
            </div>
          </div>
        </div>
        <div className="wa-filter-chips" style={{"marginTop":"10px"}}>
          <button id="hwAllChip" type="button" className="wa-chip active">All</button>
          <span style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <button id="hwUnreadChip" type="button" className="wa-chip">Unread</button>
          <span style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <button id="hwUnresolvedChip" type="button" className="wa-chip">Unresolved</button>
          <span style={{"width":"1px","height":"14px","background":"#cbd5e1","flexShrink":"0"}}></span>
          <button id="hwUnassignedChip" type="button" className="wa-chip">Unassigned</button>
        </div>
      </div>
      <div id="hwConvList" style={{"flex":"1","overflowY":"auto","padding":"8px"}}></div>
    </aside>
    <div id="hwSidebarResizer" className="wa-resizer" title="Drag to resize chat list"></div>

    <main className="hw-main">
      <div id="hwEmptyState" className="wa-empty-state" style={{"background":"#f4f7fb"}}>
        <div className="wa-empty-card wa-welcome-panel rb-spotlight" style={{"borderRadius":"16px","border":"1px solid #e2e8f0","boxShadow":"0 4px 20px rgba(15,23,42,0.04)"}}>
          <img src={`${import.meta.env.BASE_URL}images/welcome-logo.png?v=1`} alt="Dikshi" style={{"width":"180px","height":"72px","borderRadius":"0","objectFit":"contain"}} />
          <h3 style={{"color":"#0f172a"}}>Hardware &amp; Field Service Queue</h3>
          <p>Select a customer request on the left, assign it to yourself, and resolve it via chat or physical site visit.</p>
          <button id="hwOpenRequestsBtn" type="button" className="wa-btn wa-btn-primary" style={{"marginTop":"8px","background":"#2563eb"}}>View Open Requests</button>
          <div className="dev-welcome-stats" aria-label="Hardware request statistics">
            <span><i className="dev-stat-dot unresolved"></i><span id="hwStatUnresolved">0 Unresolved</span></span>
            <span><b className="dev-stat-check">✓</b><span id="hwStatResolvedToday">0 Resolved Today</span></span>
            <span><i className="dev-stat-dot unassigned"></i><span id="hwStatUnassigned">0 Unassigned</span></span>
          </div>
        </div>
        <div className="welcome-quick-actions" aria-label="Hardware quick actions">
          <button type="button" className="welcome-quick-action" data-open-settings="hwSettingsModal" aria-label="Settings" title="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1a1.8 1.8 0 1 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 1 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3H3.7a1.8 1.8 0 1 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 1 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 1 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z" /></svg></button>
          <a className="welcome-quick-action" href="/history?from=hardware" aria-label="History and analytics" title="History &amp; Analytics"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9h16M4 14h16M9 9v11m6-11v11" /></svg></a>
        </div>
      </div>

      <div id="hwActiveChat" className="wa-hidden" style={{"display":"flex","flexDirection":"row","height":"100%","flex":"1","minWidth":"0"}}>
        <div className="wa-wallpaper" style={{"flex":"1","minWidth":"0","display":"flex","flexDirection":"column","height":"100%"}}>
        <div className="hw-chat-topbar">
          <div className="hw-chat-topbar-left">
            <button id="hwMobileBackBtn" className="wa-back-btn" type="button">←</button>
            <div id="hwContactTrigger" style={{"display":"flex","alignItems":"center","gap":"11px","cursor":"pointer","minWidth":"0"}} title="Click to view customer shop & location">
              <div className="wa-avatar" style={{"background":"#dbeafe","color":"#1e40af"}}>
                <span id="hwAvatarText">U</span>
                <span id="hwOnlineDot" className="wa-dot"></span>
              </div>
              <div style={{"minWidth":"0"}}>
                <div id="hwActiveName" style={{"fontWeight":"600","fontSize":"15px"}}>Customer</div>
                <div id="hwActiveSub" style={{"fontSize":"12px","color":"var(--wa-muted)"}}>Offline</div>
              </div>
            </div>
          </div>
          <div className="hw-chat-topbar-actions">
            <button id="hwAskLocationBtn" type="button" className="wa-btn" style={{"background":"#ffffff","color":"#0f172a","border":"1px solid #e2e8f0","height":"32px","padding":"0 11px","fontSize":"12px","fontWeight":"600","borderRadius":"9px"}} title="Ask customer for current GPS or Google Maps location">
              📍 Ask Location
            </button>
            <button id="hwReassignBtn" type="button" className="wa-btn" style={{"background":"#ffffff","color":"#0f172a","border":"1px solid #e2e8f0","height":"32px","padding":"0 11px","fontSize":"12px","fontWeight":"600","borderRadius":"9px"}} title="Busy? Ask Support to reassign another technician">
              <span className="staff-action-label-desktop">Busy / Reassign</span><span className="staff-action-label-mobile">Reassign</span>
            </button>
            <button id="hwMarkFixedBtn" type="button" className="wa-btn" style={{"background":"#2563eb","color":"#ffffff","border":"none","height":"32px","padding":"0 12px","fontSize":"12px","fontWeight":"600","borderRadius":"9px"}}>
              <span className="staff-action-label-desktop">Mark Done &amp; Notify Support</span><span className="staff-action-label-mobile">Mark Done</span>
            </button>
            <button id="hwSetReminderBtn" type="button" className="wa-icon-btn" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}} title="Set follow-up alarm reminder">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M5 3 2 6" /><path d="m22 6-3-3" /></svg>
            </button>
            <button id="hwInfoBtn" type="button" className="wa-icon-btn" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}} title="Shop & Location Info">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
            </button>
             <div className="wa-menu-wrap hw-chat-menu-wrap">
               <button id="hwChatMenuBtn" type="button" className="wa-icon-btn" title="More options" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}}>
                 <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
               </button>
               <div id="hwChatDropdown" className="wa-header-dropdown wa-hidden">
                 <button type="button" className="wa-header-dropdown-item" data-hw-menu-target="hwInfoBtn">Shop &amp; location info</button>
                 <button type="button" className="wa-header-dropdown-item" data-hw-menu-target="hwAskLocationBtn">Ask customer location</button>
                 <button type="button" className="wa-header-dropdown-item" data-hw-menu-target="hwSetReminderBtn">Set reminder</button>
                 <button type="button" className="wa-header-dropdown-item" data-clear-chat-history="1">Clear history</button>
                 <button type="button" className="wa-header-dropdown-item" data-open-settings="hwSettingsModal">Settings</button>
               </div>
             </div>
          </div>
        </div>

        <div id="hwBanner" className="hw-banner"></div>
        <div id="hwMessagesList" className="wa-messages wa-wallpaper"></div>

        <div id="hwRecordingBar" className="wa-recording-bar wa-hidden">
          <span><span className="wa-rec-dot"></span>Recording audio... <span id="hwRecTimer">0:00</span></span>
          <div className="wa-rec-actions">
            <button id="hwRecCancelBtn" type="button" className="wa-btn" style={{"background":"#fee2e2","color":"#b91c1c","padding":"6px 12px","fontSize":"12px"}}>Cancel</button>
            <button id="hwRecSendBtn" type="button" className="wa-btn wa-btn-primary" style={{"padding":"6px 14px","fontSize":"12px"}}>Send Audio</button>
          </div>
        </div>

        <form id="hwComposerForm" className="wa-composer" style={{"borderRadius":"14px","border":"1px solid #e2e8f0","padding":"6px 8px 6px 12px","boxShadow":"0 2px 10px rgba(15,23,42,0.04)","gap":"4px"}}>
          <div className="wa-quick-wrap" style={{"position":"relative"}}>
            <button id="hwQuickRepliesBtn" type="button" className="wa-icon-btn" title="Quick replies" style={{"width":"32px","height":"32px","color":"#64748b"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" /></svg>
            </button>
            <div id="hwQuickRepliesMenu" className="wa-quick-replies-menu wa-hidden"></div>
          </div>
          <button id="hwAttachBtn" type="button" className="wa-icon-btn" title="Attach file or photo" style={{"width":"32px","height":"32px","color":"#64748b"}}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
          </button>
          <button id="hwCameraBtn" type="button" className="wa-icon-btn" title="Take photo with camera" style={{"width":"32px","height":"32px","color":"#64748b"}}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
          </button>
          <button id="hwRecordBtn" type="button" className="wa-icon-btn" title="Record voice note" style={{"width":"32px","height":"32px","color":"#64748b"}}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><line x1="12" y1="17" x2="12" y2="21" /><line x1="8" y1="21" x2="16" y2="21" /></svg>
          </button>
          <span className="wa-composer-divider" style={{"width":"1px","height":"20px","background":"#e2e8f0","margin":"0 4px","flexShrink":"0"}}></span>
          <input id="hwFileInput" type="file" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip" className="wa-hidden" />
          <input id="hwMessageInput" className="wa-composer-input" type="text" placeholder="Message" autoComplete="off" style={{"padding":"8px 6px"}} />
          <button className="wa-send-btn" type="submit" aria-label="Send" style={{"width":"auto","minWidth":"40px","height":"36px","padding":"0 16px","borderRadius":"10px","gap":"6px","fontSize":"13px","fontWeight":"600","background":"#2563eb"}}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
            <span className="wa-desktop-only-label">Send</span>
          </button>
        </form>
        </div>
        <aside id="hwInfoModal" style={{"width":"285px","flexShrink":"0","background":"#ffffff","borderLeft":"1px solid #e2e8f0","display":"none","flexDirection":"column","overflowY":"auto"}}>
          <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","padding":"15px 16px","borderBottom":"1px solid #e2e8f0"}}>
            <span style={{"fontSize":"14px","fontWeight":"700","color":"#0f172a"}}>Customer Info</span>
            <button id="closeHwInfoBtn" type="button" className="wa-icon-btn" style={{"width":"28px","height":"28px"}} title="Close panel">✕</button>
          </div>
          <div style={{"padding":"14px","display":"flex","flexDirection":"column","gap":"12px"}}>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"14px","background":"#ffffff"}}>
              <div id="hiName" style={{"fontSize":"14.5px","fontWeight":"700","color":"#0f172a"}}>Customer</div>
              <div id="hiShop" style={{"fontSize":"12px","color":"#64748b","marginTop":"2px"}}>—</div>
              <div id="hiCompCodeRow" style={{"display":"none","marginTop":"8px","fontSize":"12.5px","color":"#334155"}}>
                🏢 Company Code: <strong id="hiCompCode">—</strong>
              </div>
              <div style={{"marginTop":"10px","fontSize":"12.5px","color":"#334155","display":"flex","alignItems":"center","gap":"6px"}}>
                <span>📞</span><span id="hiPhone" style={{"fontWeight":"600"}}>—</span>
              </div>
            </div>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"12px","display":"flex","alignItems":"flex-start","gap":"10px","background":"#ffffff"}}>
              <div style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#eff6ff","color":"#2563eb","display":"flex","alignItems":"center","justifyContent":"center","flexShrink":"0","fontSize":"15px"}}>📍</div>
              <div style={{"minWidth":"0"}}>
                <div style={{"fontSize":"12.5px","fontWeight":"700","color":"#0f172a"}}>Visit Location / Address</div>
                <div id="hiLoc" style={{"fontSize":"12px","color":"#1d4ed8","fontWeight":"600","marginTop":"2px","wordBreak":"break-word"}}>—</div>
              </div>
            </div>
            <div style={{"border":"1px solid #e2e8f0","borderRadius":"12px","padding":"12px","display":"flex","alignItems":"flex-start","gap":"10px","background":"#ffffff"}}>
              <div style={{"width":"32px","height":"32px","borderRadius":"9px","background":"#f0fdf4","color":"#15803d","display":"flex","alignItems":"center","justifyContent":"center","flexShrink":"0","fontSize":"15px"}}>💬</div>
              <div style={{"minWidth":"0"}}>
                <div style={{"fontSize":"12.5px","fontWeight":"700","color":"#0f172a"}}>Issue / Escalated By</div>
                <div id="hiIssue" style={{"fontSize":"12px","color":"#334155","fontWeight":"600","marginTop":"2px","wordBreak":"break-word"}}>—</div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  </div>

  {/* Self-Assign Gate Modal */}
  <div id="hwSelfAssignModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"400px"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Assign Hardware Request</span>
        <button id="closeHwSelfAssignBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <div style={{"padding":"18px"}}>
        <p id="hwSelfAssignText" style={{"margin":"0 0 14px","fontSize":"14px","lineHeight":"1.5","color":"var(--wa-text)"}}>
          This hardware/field request is <strong>Unassigned</strong>. Assign it to yourself to open and handle?
        </p>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px"}}>
          <button id="cancelHwSelfAssignBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button id="confirmHwSelfAssignBtn" type="button" className="wa-btn wa-btn-primary">Assign to Me &amp; Open</button>
        </div>
      </div>
    </div>
  </div>

  {/* Mark Resolved / Visit Done Modal */}
  <div id="hwResolveModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header">
        <span>Mark Hardware / Field Issue Resolved</span>
        <button id="closeHwResolveBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="hwResolveForm" style={{"padding":"18px"}}>
        <div className="form-group">
          <label htmlFor="hwResolveNoteInput">In one line, how was it resolved (chat or physical visit)?</label>
          <input id="hwResolveNoteInput" className="wa-input" type="text" maxLength="140" placeholder="e.g. Replaced thermal printer head on-site & tested" required />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelHwResolveBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Save &amp; Resolve</button>
        </div>
      </form>
    </div>
  </div>

  {/* Field Service Profile Modal */}
  <div id="hwProfileModal" className="wa-camera-modal wa-hidden" data-workspace-page-modal>
    <div className="wa-camera-card" style={{"maxWidth":"360px"}}>
      <div className="wa-camera-header">
        <button id="closeHwProfileBtn" type="button" className="wa-btn wa-btn-ghost wa-workspace-back-btn" aria-label="Back" title="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <span>Field Service Profile</span>
      </div>
      <div style={{"padding":"20px","display":"flex","flexDirection":"column","gap":"12px","fontSize":"13.5px"}}>
        <div style={{"display":"flex","alignItems":"center","gap":"12px"}}>
          <img src={`${import.meta.env.BASE_URL}images/field-service-avatar.png`} alt="Field Service" style={{"width":"46px","height":"46px","borderRadius":"50%","objectFit":"cover","border":"2px solid #2563eb"}} />
          <div>
            <div id="hpName" style={{"fontWeight":"700","fontSize":"16px"}}>Field Technician</div>
            <div style={{"fontSize":"12px","color":"#1e40af","fontWeight":"600"}}>Hardware &amp; Field Service</div>
          </div>
        </div>
        <div><span style={{"fontSize":"11px","fontWeight":"700","color":"var(--wa-muted)","textTransform":"uppercase"}}>Email</span><div id="hpEmail" style={{"fontWeight":"600","marginTop":"2px","wordBreak":"break-all"}}>—</div></div>
        <div style={{"display":"flex","justifyContent":"flex-end","marginTop":"4px"}}>
          <button id="doneHwProfileBtn" type="button" className="wa-btn wa-btn-primary">Close</button>
        </div>
      </div>
    </div>
  </div>

  {/* Field Busy / Request Reassign Modal */}
  <div id="hwReassignModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header" style={{"background":"#1e40af"}}>
        <span>Confirm Reassign Request</span>
        <button id="closeHwReassignBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="hwReassignForm" style={{"padding":"18px"}}>
        <p style={{"margin":"0 0 12px","fontSize":"13.5px","lineHeight":"1.5","color":"var(--wa-text)"}}>
          Are you busy? This will notify the <strong>Support Team</strong> to reassign this chat to another field technician.
        </p>
        <div className="form-group">
          <label htmlFor="hwReassignReasonInput">Reason (Optional)</label>
          <input id="hwReassignReasonInput" className="wa-input" type="text" maxLength="140" placeholder="e.g. Busy on another site visit" />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"14px"}}>
          <button id="cancelHwReassignBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Confirm &amp; Notify Support</button>
        </div>
      </form>
    </div>
  </div>

  {/* Settings Modal */}
  <div id="hwSettingsModal" className="wa-camera-modal wa-hidden" data-workspace-page-modal>
    <div className="wa-camera-card" style={{"maxWidth":"380px"}}>
      <div className="wa-camera-header">
        <button type="button" className="wa-btn wa-btn-ghost wa-workspace-back-btn" data-close-settings="hwSettingsModal" aria-label="Back" title="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <span>Settings</span>
      </div>
      <div style={{"padding":"18px","display":"flex","flexDirection":"column","gap":"14px"}}>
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
          <button type="button" className="wa-btn wa-btn-primary" style={{"background":"#2563eb"}} data-close-settings="hwSettingsModal">Done</button>
        </div>
      </div>
    </div>
  </div>

  
    
  
  
  
  
  
  

    </>
  );
}
