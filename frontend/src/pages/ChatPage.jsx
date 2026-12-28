import React from 'react';
import { usePageScripts } from '../hooks/usePageScripts';

const SCRIPTS = [
  "/socket.io/socket.io.js",
  "/scripts/team-notifications.js?v=9",
  "/scripts/reactbits-fx.js?v=65",
  "/scripts/chat-media.js?v=80",
  "/scripts/chat-client.js?v=62",
  "/scripts/chat-ui-actions.js?v=7",
  "/scripts/screen-share-sender.js?v=2"
];
const INLINE_SCRIPTS = [];

export default function ChatPage() {
  const hasSession = typeof window !== 'undefined' && Boolean(localStorage.getItem('wa_support_user_token'));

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
  <div id="customerChatApp" className="chat-app-wrap">
    {/* Left Icon Rail (matches Admin WhatsApp Web rail) */}
    <nav className="wa-rail" aria-label="Chat Navigation">
      <div className="wa-rail-group">
        <div style={{"marginBottom":"6px","display":"flex","alignItems":"center","justifyContent":"center","paddingBottom":"10px","borderBottom":"1px solid #f1f5f9"}}>
          <img src={`${import.meta.env.BASE_URL}images/app-icon.png?v=4`} alt="Dikshi Technologies" style={{"width":"36px","height":"36px","borderRadius":"10px","objectFit":"contain","boxShadow":"0 2px 6px rgba(15,23,42,0.12)"}} />
        </div>
        <button type="button" className="wa-rail-btn active" title="Support Chat">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
        </button>
      </div>
      <div className="wa-rail-group">
        <button id="userRailSettingsBtn" type="button" className="wa-rail-btn" data-open-settings="userSettingsModal" title="Settings">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
        </button>
        <button id="userRailProfileBtn" type="button" className="wa-rail-btn wa-hidden" title="Edit Profile" style={{"padding":"3px"}}>
          <div id="userRailAvatarBox" style={{"width":"30px","height":"30px","borderRadius":"50%","background":"#dbeafe","color":"#123472","display":"flex","alignItems":"center","justifyContent":"center","fontWeight":"700","fontSize":"11px","overflow":"hidden","border":"1px solid #cbd5e1"}}>U</div>
        </button>
        <button id="userRailLogoutBtn" type="button" className="wa-rail-btn wa-hidden" title="Switch Email / Sign out">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
        </button>
      </div>
    </nav>

    <div className="chat-shell">
    <header className="chat-header">
      <div className="chat-header-left">
        <div className="wa-avatar" style={{"background":"#fff","padding":"2px"}}>
          <img src={`${import.meta.env.BASE_URL}images/support-avatar.png`} alt="Dikshi Technologies" style={{"width":"100%","height":"100%","borderRadius":"50%","objectFit":"cover"}} />
          <span id="adminStatusDot" className="wa-dot"></span>
        </div>
        <div>
          <div className="chat-header-title">Dikshi Support Team</div>
          <div id="adminStatusText" className="chat-header-sub">1-on-1 private chat</div>
        </div>
      </div>
      <div className="chat-header-actions">
        <button id="mobileTeamNotifBtn" type="button" className="wa-icon-btn mobile-only-notif-btn" title="Team Announcements" onClick={() => window.openTeamNotifications?.()} style={{"position":"relative","width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11v2a2 2 0 0 0 2 2h2l8 4V5l-8 4H5a2 2 0 0 0-2 2Z" /><path d="M15 9.5a4 4 0 0 1 0 5" /><path d="M19 7a8 8 0 0 1 0 10" /></svg>
          <span id="mobileTeamNotifBadge" className="wa-rail-badge wa-hidden" style={{"background":"#dc2626","top":"-4px","right":"-4px"}}>0</span>
        </button>
        <button id="userChatSearchBtn" type="button" className="wa-icon-btn wa-hidden" title="Search messages in this chat" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        </button>
        <div className="wa-menu-wrap">
          <button id="userChatMenuBtn" type="button" className="wa-icon-btn" title="More options" style={{"width":"32px","height":"32px","borderRadius":"9px","border":"1px solid #e2e8f0","background":"#ffffff","color":"#334155"}}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
          </button>
          <div id="userChatDropdown" className="wa-header-dropdown wa-hidden">
            <button id="menuUserSearchBtn" type="button" className="wa-header-dropdown-item wa-hidden">Search messages</button>
            <button id="editProfileBtn" type="button" className="wa-header-dropdown-item wa-hidden">Edit profile</button>
            <button type="button" className="wa-header-dropdown-item" data-open-settings="userSettingsModal">Settings</button>
            <button id="menuExportUserChatBtn" type="button" className="wa-header-dropdown-item wa-hidden">Export chat (.txt)</button>
            <button id="logoutBtn" type="button" className="wa-header-dropdown-item danger wa-hidden">Switch email</button>
          </div>
        </div>
        <button id="closeWidgetBtn" className="header-icon-btn wa-hidden" title="Close">✕</button>
      </div>
    </header>

    {/* Email Login View */}
    <main id="loginView" className={hasSession ? "login-view wa-hidden" : "login-view"}>
      <div className="login-layout">
      <div className="login-card rb-spotlight">
        <div className="login-support-badge">
          <span className="rb-live-pill" style={{"color":"#059669","background":"rgba(16,185,129,0.12)","borderColor":"rgba(16,185,129,0.3)"}}>1-on-1 Live Support</span>
        </div>
        <div className="login-brand">
          <img src={`${import.meta.env.BASE_URL}images/app-icon.png`} alt="Dikshi Technologies" />
          <h2 className="rb-blur-text">Dikshi Technologies Support</h2>
        </div>
        <p>Enter your details to start a private 1-on-1 chat with our service team.</p>

        <div id="loginAlert" className="wa-alert wa-alert-error wa-hidden"></div>
        <div id="demoOtpAlert" className="wa-alert wa-alert-info wa-hidden"></div>

        <div id="returningUserCard" className="returning-user-panel wa-hidden">
          <div className="returning-user-account">
            <div id="returningAvatarBox" className="returning-user-avatar" style={{"background":"#dbeafe","color":"#123472","display":"flex","alignItems":"center","justifyContent":"center","fontWeight":"700","overflow":"hidden","border":"1px solid #cbd5e1"}}>U</div>
            <div style={{"minWidth":"0"}}>
              <div id="returningNameText" className="returning-user-name" style={{"fontWeight":"700","color":"#0f172a"}}>User</div>
              <div id="returningEmailText" className="returning-user-email" style={{"color":"#64748b","wordBreak":"break-all"}}></div>
            </div>
          </div>
          <button id="returningContinueBtn" type="button" className="wa-btn wa-btn-primary" style={{"width":"100%"}}>
            Continue
          </button>
          <button id="useDifferentAccountBtn" type="button" className="wa-btn wa-btn-ghost" style={{"width":"100%"}}>
            Use a different account
          </button>
        </div>

        <form id="emailStepForm">
          <div className="form-group">
            <label htmlFor="userName">Your Name</label>
            <input id="userName" className="wa-input" type="text" required />
          </div>
          <div className="form-group">
            <label htmlFor="userShopName">Shop Name</label>
            <input id="userShopName" className="wa-input" type="text" required />
          </div>
          <div className="form-group">
            <label htmlFor="userPhone">Phone Number</label>
            <input id="userPhone" className="wa-input" type="tel" required />
          </div>
          <div className="form-group">
            <label htmlFor="userEmail">Email Address</label>
            <input id="userEmail" className="wa-input" type="email" required />
          </div>
          <div className="form-group">
            <label htmlFor="userLocation">Location (Optional)</label>
            <input id="userLocation" className="wa-input" type="text" />
          </div>
          <button id="requestOtpBtn" className="wa-btn wa-btn-primary" style={{"width":"100%"}} type="submit">
            Continue with Email
          </button>
        </form>

        <form id="otpStepForm" className="wa-hidden">
          <div className="form-group">
            <label htmlFor="otpCode">Enter 6-digit Verification Code</label>
            <input id="otpCode" className="wa-input" type="text" inputmode="numeric" maxLength="6" required />
          </div>
          <button id="verifyOtpBtn" className="wa-btn wa-btn-primary" style={{"width":"100%"}} type="submit">
            Verify &amp; Start Chat
          </button>
          <button id="backToEmailBtn" className="wa-btn wa-btn-ghost" style={{"width":"100%","marginTop":"8px","color":"var(--wa-muted)"}} type="button">
            Use a different email
          </button>
        </form>
        <p className="login-mobile-note">Secure 1-on-1 Support Portal</p>
      </div>
      <div className="login-illustration">
        <div className="login-mobile-brand" aria-hidden="true">
          <img src={`${import.meta.env.BASE_URL}images/app-icon.png?v=4`} alt="" />
        </div>
        <img src={`${import.meta.env.BASE_URL}images/chat-login-illustration.png?v=6`} alt="Dikshi Technologies login illustration" />
      </div>
      </div>
    </main>

    {/* Active Chat View */}
    <section id="chatView" className="chat-body wa-wallpaper wa-hidden">
      <div id="customerInfoBar" className="customer-info-bar wa-hidden"></div>
      <div id="userChatSearchBar" className="wa-chat-search-bar wa-hidden">
        <input id="userChatSearchInput" type="search" placeholder="Search messages in this chat..." />
        <span id="userChatSearchCount" className="wa-search-count"></span>
        <button id="userChatSearchClose" type="button" className="wa-icon-btn" style={{"width":"28px","height":"28px"}} title="Close search">✕</button>
      </div>
      <div id="messagesList" className="wa-messages wa-wallpaper"></div>
      <div id="typingBar" className="typing-bar wa-hidden">Support Team is typing...</div>
      <div className="wa-quick-bar">
        <button id="reqCallBtn" type="button" className="wa-quick-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
          <span>Request Call</span>
        </button>
        <button id="reqDemoBtn" type="button" className="wa-quick-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>
          <span>Request Demo</span>
        </button>
        <button id="reqUltraBtn" type="button" className="wa-quick-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
          <span>Request UltraViewer</span>
        </button>
        <button id="shareScreenBtn" type="button" className="wa-quick-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8" /><path d="M12 17v4" /><path d="m9 10 3-3 3 3" /><path d="M12 7v6" /></svg>
          <span>Share Screen</span>
        </button>
        <button id="reqPrinterBtn" type="button" className="wa-quick-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg>
          <span>Request Printer</span>
        </button>
        <button id="reqRollBtn" type="button" className="wa-quick-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16l3-2 3 2 3-2 3 2 3-2V8z" /><line x1="8" y1="8" x2="14" y2="8" /><line x1="8" y1="12" x2="14" y2="12" /></svg>
          <span>Request Printer Roll</span>
        </button>
        <button id="reqBillingBtn" type="button" className="wa-quick-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /><line x1="6" y1="15" x2="10" y2="15" /></svg>
          <span>Request Billing Machine</span>
        </button>
      </div>
      <div id="userRecordingBar" className="wa-recording-bar wa-hidden">
        <span><span className="wa-rec-dot"></span>Recording audio... <span id="userRecTimer">0:00</span></span>
        <div className="wa-rec-actions">
          <button id="userRecCancel" className="wa-rec-btn wa-rec-cancel" type="button">Cancel</button>
          <button id="userRecSend" className="wa-rec-btn wa-rec-send" type="button">Send Audio</button>
        </div>
      </div>
      <form id="composerForm" className="wa-composer" style={{"borderRadius":"14px","border":"1px solid #e2e8f0","padding":"6px 8px 6px 12px","boxShadow":"0 2px 10px rgba(15,23,42,0.04)","gap":"4px"}}>
        <input id="userFileInput" type="file" accept="image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip" className="wa-hidden" />
        <button id="userAttachBtn" className="wa-icon-btn" type="button" title="Attach photo, audio, or file" style={{"width":"32px","height":"32px","color":"#64748b"}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
        </button>
        <button id="userCameraBtn" className="wa-icon-btn" type="button" title="Take photo with camera" style={{"width":"32px","height":"32px","color":"#64748b"}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
        </button>
        <button id="userRecordBtn" className="wa-icon-btn" type="button" title="Record voice audio" style={{"width":"32px","height":"32px","color":"#64748b"}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><line x1="12" y1="17" x2="12" y2="21" /><line x1="8" y1="21" x2="16" y2="21" /></svg>
        </button>
        <span className="wa-composer-divider" style={{"width":"1px","height":"20px","background":"#e2e8f0","margin":"0 4px","flexShrink":"0"}}></span>
        <input id="messageInput" type="text" placeholder="Message" autoComplete="off" style={{"padding":"8px 6px"}} />
        <button className="wa-send-btn" type="submit" aria-label="Send message" style={{"width":"auto","minWidth":"40px","height":"36px","padding":"0 16px","borderRadius":"10px","gap":"6px","fontSize":"13px","fontWeight":"600","background":"#2563eb"}}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
          <span className="wa-desktop-only-label">Send</span>
        </button>
      </form>
    </section>
    <main id="userWorkspaceEmptyState" className="user-workspace-empty-state wa-hidden">
      <img src={`${import.meta.env.BASE_URL}images/customer-support-workspace.png?v=2`} alt="Dikshi Technologies customer support chat illustration" loading="lazy" decoding="async" />
    </main>
  </div>
  </div>

  {/* Customer Profile Edit Modal */}
  <div id="userProfileModal" className="wa-camera-modal wa-hidden" data-workspace-page-modal>
    <div className="wa-camera-card" style={{"maxWidth":"400px"}}>
      <div className="wa-camera-header">
        <button id="closeUserProfileBtn" type="button" className="wa-btn wa-btn-ghost wa-workspace-back-btn" aria-label="Back" title="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <span>Edit Your Profile</span>
      </div>
      <form id="userProfileForm" style={{"padding":"18px"}}>
        <div id="userProfileAlert" className="wa-alert wa-alert-error wa-hidden"></div>
        <div className="form-group" style={{"display":"flex","alignItems":"center","gap":"12px"}}>
          <div id="editUserAvatarPreviewBox" style={{"width":"52px","height":"52px","borderRadius":"50%","background":"#dbeafe","color":"#123472","display":"flex","alignItems":"center","justifyContent":"center","fontWeight":"700","fontSize":"18px","overflow":"hidden","border":"1px solid var(--wa-border)","flexShrink":"0"}}>U</div>
          <div style={{"display":"flex","flexDirection":"column","gap":"6px"}}>
            <input id="editUserAvatarFile" type="file" accept="image/*" className="wa-hidden" />
            <div style={{"display":"flex","gap":"6px"}}>
              <button id="chooseUserAvatarBtn" type="button" className="wa-btn" style={{"background":"#e0ecff","color":"#0f3a85","padding":"6px 10px","fontSize":"12px"}}>Upload Photo (Optional)</button>
              <button id="removeUserAvatarBtn" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569","padding":"6px 10px","fontSize":"12px"}}>Reset</button>
            </div>
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="editUserName">Your Name</label>
          <input id="editUserName" className="wa-input" type="text" required />
        </div>
        <div className="form-group">
          <label htmlFor="editUserShop">Shop Name</label>
          <input id="editUserShop" className="wa-input" type="text" required />
        </div>
        <div className="form-group">
          <label htmlFor="editUserPhone">Phone Number</label>
          <input id="editUserPhone" className="wa-input" type="tel" required />
        </div>
        <div className="form-group">
          <label htmlFor="editUserEmail">Email Address</label>
          <input id="editUserEmail" className="wa-input" type="email" required />
        </div>
        <div className="form-group">
          <label htmlFor="editUserLocation">Location (Optional)</label>
          <input id="editUserLocation" className="wa-input" type="text" placeholder="e.g. Chennai, TN" />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"10px","marginTop":"14px"}}>
          <button id="cancelUserProfileBtn" type="button" className="wa-btn" style={{"background":"#e2e8f0","color":"#0f172a"}}>Cancel</button>
          <button id="saveUserProfileBtn" type="submit" className="wa-btn wa-btn-primary">Save Changes</button>
        </div>
      </form>
    </div>
  </div>

  {/* Quick Request Modal (Call / Demo / UltraViewer) */}
  <div id="quickRequestModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"420px"}}>
      <div className="wa-camera-header">
        <span id="quickReqTitle">Support Request</span>
        <button id="closeQuickReqBtn" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="quickReqForm" style={{"padding":"18px"}}>
        <div id="uvFields" className="wa-hidden">
          <p style={{"margin":"0 0 10px","fontSize":"12px","color":"var(--wa-muted)"}}>
            Share your UltraViewer ID &amp; Password so our developer can connect to your laptop.
            <a href="https://www.ultraviewer.net/en/download.html" target="_blank" rel="noopener noreferrer" style={{"color":"var(--wa-teal)","fontWeight":"600"}}>Download UltraViewer</a>
          </p>
          <div className="form-group">
            <label htmlFor="uvIdInput">UltraViewer Your ID</label>
            <input id="uvIdInput" className="wa-input" type="text" placeholder="e.g. 12 345 678" />
          </div>
          <div className="form-group">
            <label htmlFor="uvPassInput">UltraViewer Password</label>
            <input id="uvPassInput" className="wa-input" type="text" placeholder="e.g. 4589" />
          </div>
        </div>
        <div id="quickReqChoices" style={{"display":"flex","flexDirection":"column","gap":"10px","marginBottom":"12px"}}></div>
        <div id="hwExtraFields" className="wa-hidden" style={{"display":"flex","flexDirection":"column","gap":"10px","marginBottom":"10px"}}>
          <div className="form-group" style={{"marginBottom":"0"}}>
            <label htmlFor="quickReqQtyInput">Custom Quantity (Optional)</label>
            <input id="quickReqQtyInput" className="wa-input" type="number" min="1" placeholder="e.g. 1, 3, 15 (if not selected above)" />
          </div>
          <div className="form-group" style={{"marginBottom":"0"}}>
            <label htmlFor="quickReqAddressInput">Delivery / Visit Address (Optional)</label>
            <input id="quickReqAddressInput" className="wa-input" type="text" maxLength="180" placeholder="Shop address / landmark (optional)" />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="quickReqNote">Extra Note / Model Details (Optional)</label>
          <input id="quickReqNote" className="wa-input" type="text" placeholder="e.g. Need help with billing setup..." />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"10px","marginTop":"14px"}}>
          <button id="cancelQuickReqBtn" type="button" className="wa-btn" style={{"background":"#e2e8f0","color":"#0f172a"}}>Cancel</button>
          <button id="sendQuickReqBtn" type="submit" className="wa-btn wa-btn-primary">Send Request</button>
        </div>
      </form>
    </div>
  </div>

  {/* Customer Settings Modal */}
  <div id="userSettingsModal" className="wa-camera-modal wa-hidden" data-workspace-page-modal>
    <div className="wa-camera-card" style={{"maxWidth":"360px"}}>
      <div className="wa-camera-header">
        <button type="button" className="wa-btn wa-btn-ghost wa-workspace-back-btn" data-close-settings="userSettingsModal" aria-label="Back" title="Back">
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
          <button type="button" className="wa-btn wa-btn-primary" data-close-settings="userSettingsModal">Done</button>
        </div>
      </div>
    </div>
  </div>

  
  
  
  
  
  
  

    </>
  );
}
