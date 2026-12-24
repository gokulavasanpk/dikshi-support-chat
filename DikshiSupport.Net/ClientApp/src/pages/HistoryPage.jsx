import React from 'react';
import { usePageScripts } from '../hooks/usePageScripts';

const SCRIPTS = [
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js",
  "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js",
  "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js",
  "https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js",
  "/scripts/reactbits-fx.js?v=60",
  "/scripts/filter-scroll.js?v=1",
  "/socket.io/socket.io.js",
  "/scripts/history-client.js?v=54"
];
const INLINE_SCRIPTS = [];

export default function HistoryPage() {
  usePageScripts({
    bodyClass: "",
    scripts: SCRIPTS,
    inlineScripts: INLINE_SCRIPTS,
  });

  return (
    <>

  <div id="histAuthGate" className="wa-hidden" style={{"maxWidth":"440px","margin":"80px auto","background":"#fff","border":"1px solid #cbd5e1","borderRadius":"14px","padding":"24px","textAlign":"center"}}>
    <img src="/images/app-icon.png?v=4" alt="Dikshi" style={{"width":"56px","height":"56px","objectFit":"contain"}} />
    <h2 style={{"margin":"10px 0 6px"}}>Sign in Required</h2>
    <p style={{"color":"#64748b","fontSize":"13.5px","marginBottom":"18px"}}>Sign in with a Support Team or Tech Support account to view the Overall History sheet.</p>
  </div>

  <div id="histApp" className="hist-shell wa-hidden">
    <nav className="hist-nav-rail" aria-label="Analytics Navigation">
      <div className="hist-nav-group">
        <div style={{"position":"relative","marginBottom":"6px","display":"flex","alignItems":"center","justifyContent":"center","paddingBottom":"10px","borderBottom":"1px solid #f1f5f9"}}>
          <div aria-hidden="true" style={{"width":"36px","height":"36px","borderRadius":"10px","background":"#2563eb","display":"flex","alignItems":"center","justifyContent":"center","boxShadow":"0 2px 6px rgba(37,99,235,0.28)"}}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff">
              <path d="M12 3C7.03 3 3 6.58 3 11c0 2.13.94 4.06 2.47 5.49L4.5 20l3.87-1.55C9.49 18.81 10.72 19 12 19c4.97 0 9-3.58 9-8s-4.03-8-9-8z" />
            </svg>
          </div>
          <span style={{"position":"absolute","top":"-2px","right":"-2px","width":"10px","height":"10px","borderRadius":"50%","background":"#f97316","border":"2px solid #ffffff"}}></span>
        </div>
        <a href="/history" className="hist-nav-btn active" title="Support Analytics &amp; History">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
        </a>
        <a href="https://docs.google.com/spreadsheets/d/17VVfgPIqFk0x8No7nOdTgMhc88QLE1MYBIG-tgLhtn4/edit?usp=sharing" target="_blank" rel="noopener noreferrer" className="hist-nav-btn" title="Open Google Sheet ↗">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="9" x2="9" y2="21" /></svg>
        </a>
      </div>
      <div className="hist-nav-group">
        <button type="button" onClick={() => { if(window.history.length>1){window.history.back();}else{window.location.href='/';} }} className="hist-nav-btn" title="Back">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
        </button>
      </div>
    </nav>
    <div className="hist-main-col">
    <header className="hist-topbar">
      <div className="hist-topbar-head" style={{"display":"flex","alignItems":"center","gap":"10px","justifyContent":"space-between","flex":"1","minWidth":"0"}}>
        <div className="hist-title-wrap" style={{"minWidth":"0"}}>
          <img src="/images/app-icon.png?v=4" alt="Dikshi" style={{"width":"32px","height":"32px","objectFit":"contain","flexShrink":"0"}} />
          <div style={{"minWidth":"0"}}>
            <div style={{"fontSize":"17px","fontWeight":"800","color":"#0f172a","lineHeight":"1.2","whiteSpace":"nowrap"}}>Support Analytics &amp; History</div>
          </div>
        </div>
        <div style={{"display":"flex","alignItems":"center","gap":"6px","flexShrink":"0"}}>
          <button type="button" onClick={() => { if(window.history.length>1){window.history.back();}else{window.location.href='/';} }} className="wa-btn" style={{"background":"#e2e8f0","color":"#0f172a","fontSize":"12px","padding":"6px 10px"}}>← Back</button>
        </div>
      </div>
      <div className="hist-topbar-controls" style={{"display":"flex","gap":"8px","flexWrap":"wrap","alignItems":"center","justifyContent":"space-between","paddingTop":"10px","borderTop":"1px solid #f1f5f9"}}>
        <div className="hist-view-toggle" style={{"display":"inline-flex","background":"#f1f5f9","border":"1px solid #cbd5e1","borderRadius":"8px","padding":"2px","gap":"2px"}} role="group" aria-label="View toggle">
          <button type="button" className="wa-btn hist-view-btn" data-hist-view="team" style={{"padding":"5px 10px","fontSize":"12px","borderRadius":"6px","background":"transparent","color":"#334155"}}>Team Summary</button>
          <button type="button" className="wa-btn hist-view-btn active" data-hist-view="table" style={{"padding":"5px 10px","fontSize":"12px","borderRadius":"6px","background":"#2563eb","color":"#fff"}}>Table View</button>
          <button type="button" className="wa-btn hist-view-btn" data-hist-view="graphs" style={{"padding":"5px 10px","fontSize":"12px","borderRadius":"6px","background":"transparent","color":"#334155"}}>Charts View</button>
          <button type="button" className="wa-btn hist-view-btn" data-hist-view="timeline" style={{"padding":"5px 10px","fontSize":"12px","borderRadius":"6px","background":"transparent","color":"#334155"}}>Timeline</button>
        </div>
        <div className="hist-sheet-link" style={{"display":"flex","gap":"6px","flexWrap":"wrap","alignItems":"center"}}>
          <a href="https://docs.google.com/spreadsheets/d/17VVfgPIqFk0x8No7nOdTgMhc88QLE1MYBIG-tgLhtn4/edit?usp=sharing" target="_blank" rel="noopener noreferrer" className="wa-btn" style={{"textDecoration":"none","fontSize":"12.5px","padding":"7px 12px"}}>
            Open Sheet ↗
          </a>
        </div>
        <div className="hist-export-row" style={{"display":"flex","gap":"8px","alignItems":"center"}}>
          <button id="histExportCsvBtn" type="button" className="wa-btn wa-btn-primary" title="Download Excel (.xlsx)" style={{"fontSize":"12.5px","padding":"7px 14px","display":"inline-flex","alignItems":"center","gap":"6px"}}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
            <span>Excel</span>
          </button>
          <button id="histExportPdfBtn" type="button" className="wa-btn wa-btn-primary" title="Download PDF (.pdf)" style={{"fontSize":"12.5px","padding":"7px 14px","display":"inline-flex","alignItems":"center","gap":"6px"}}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
            <span>PDF</span>
          </button>
          <button id="histSyncSheetBtn" type="button" className="wa-btn wa-btn-primary" style={{"fontSize":"12.5px","padding":"7px 14px"}}>
            Update Google Sheet
          </button>
        </div>
      </div>
    </header>

    <section className="hist-filters">
      <div className="hist-preset-row">
        <button type="button" className="hist-preset-btn active" data-range="today">Today</button>
        <button type="button" className="hist-preset-btn" data-range="yesterday">Yesterday</button>
        <button type="button" className="hist-preset-btn" data-range="all">All Dates</button>
      </div>
      <div className="hist-date-range">
        <div className="hist-date-field">
          <label htmlFor="histFromDate">From</label>
          <input id="histFromDate" type="date" className="wa-input" />
        </div>
        <div className="hist-date-field">
          <label htmlFor="histToDate">To</label>
          <input id="histToDate" type="date" className="wa-input" />
        </div>
      </div>
      <input id="histSearchInput" type="search" className="wa-input" placeholder="Search" style={{"height":"32px","padding":"0 10px","fontSize":"12.5px","minWidth":"110px","maxWidth":"100%","flex":"1 1 120px"}} />
      <div className="hist-selects-row">
        <select id="histSupportFilter" className="wa-select" style={{"padding":"0 10px"}}>
          <option value="all">Support: All</option>
        </select>
        <select id="histDevFilter" className="wa-select" style={{"padding":"0 10px"}}>
          <option value="all">Tech Support: All</option>
          <option value="yes">Tech Support: Yes</option>
          <option value="no">Tech Support: No</option>
        </select>
        <select id="histHwFilter" className="wa-select" style={{"padding":"0 10px"}}>
          <option value="all">Hardware: All</option>
          <option value="yes">Hardware: Yes</option>
          <option value="no">Hardware: No</option>
        </select>
        <select id="histStatusFilter" className="wa-select" style={{"padding":"0 10px"}}>
          <option value="all">Status: All</option>
          <option value="unassigned">Not Assigned</option>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
        </select>
        <button id="histRefreshBtn" type="button" className="wa-btn" style={{"padding":"0 12px","background":"#e0ecff","color":"#0f3a85"}}>Refresh</button>
        <button id="histKpiToggleBtn" type="button" className="wa-btn" style={{"width":"32px","padding":"0","background":"#f1f5f9","color":"#334155"}} aria-controls="histKpis" aria-expanded="true" aria-label="Hide analytics cards" title="Hide analytics cards">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /><path d="m4 4 16 16" /></svg>
        </button>
      </div>
    </section>

    <section id="histKpis" className="hist-kpis">
      <div className="hist-kpi rb-spotlight" style={{"borderTop":"3px solid #1d6ce0"}}>
        <div className="hist-kpi-label">Total Queries</div>
        <div id="kpiTotal" className="hist-kpi-val">0</div>
      </div>
      <div className="hist-kpi rb-spotlight" style={{"borderTop":"3px solid #15803d"}}>
        <div className="hist-kpi-label">Resolved</div>
        <div id="kpiResolved" className="hist-kpi-val" style={{"color":"#15803d"}}>0</div>
      </div>
      <div className="hist-kpi rb-spotlight" style={{"borderTop":"3px solid #d97706"}}>
        <div className="hist-kpi-label">Pending (In Progress)</div>
        <div id="kpiPending" className="hist-kpi-val" style={{"color":"#b45309"}}>0</div>
      </div>
      <div className="hist-kpi rb-spotlight" style={{"borderTop":"3px solid #dc2626"}}>
        <div className="hist-kpi-label">Not Assigned</div>
        <div id="kpiUnassigned" className="hist-kpi-val" style={{"color":"#dc2626"}}>0</div>
      </div>
      <div className="hist-kpi rb-spotlight" style={{"borderTop":"3px solid #2563eb"}}>
        <div className="hist-kpi-label">With Tech Support</div>
        <div id="kpiDev" className="hist-kpi-val" style={{"color":"#2563eb"}}>0</div>
      </div>
      <div className="hist-kpi rb-spotlight" style={{"borderTop":"3px solid #2563eb"}}>
        <div className="hist-kpi-label">With Field Service</div>
        <div id="kpiHw" className="hist-kpi-val" style={{"color":"#2563eb"}}>0</div>
      </div>
    </section>

    <section id="histChartsSection" className="hist-charts">
      <div className="hist-chart-card rb-spotlight">
        <div className="hist-chart-title">Ticket Aging &amp; Resolution</div>
        <div style={{"height":"190px"}}><canvas id="chartSupport"></canvas></div>
      </div>
      <div className="hist-chart-card rb-spotlight">
        <div className="hist-chart-title">Team Resolution &amp; Pending</div>
        <div style={{"height":"190px"}}><canvas id="chartStatus"></canvas></div>
      </div>
      <div className="hist-chart-card rb-spotlight">
        <div className="hist-chart-title">Escalation &amp; Channel Split</div>
        <div style={{"height":"190px"}}><canvas id="chartDev"></canvas></div>
      </div>
      <div className="hist-chart-card rb-spotlight" style={{"gridColumn":"1 / -1","padding":"16px 18px"}}>
        <div style={{"display":"flex","justifyContent":"space-between","alignItems":"center","flexWrap":"wrap","gap":"10px","marginBottom":"14px"}}>
          <div style={{"display":"flex","alignItems":"center","gap":"12px","flexWrap":"wrap"}}>
            <div className="hist-chart-title" style={{"margin":"0","textTransform":"none","fontSize":"14.5px","fontWeight":"700","color":"#0f172a"}}>Team Leaderboard &amp; Ratings</div>
            <div style={{"display":"inline-flex","background":"#f1f5f9","border":"1px solid #e2e8f0","borderRadius":"999px","padding":"3px","gap":"3px"}}>
              <button type="button" className="wa-btn lb-period-btn" data-lb-period="today" style={{"border":"none","boxShadow":"none","padding":"4px 12px","fontSize":"11.5px","fontWeight":"600","borderRadius":"999px","background":"transparent","color":"#475569"}}>Today</button>
              <button type="button" className="wa-btn lb-period-btn" data-lb-period="weekly" style={{"border":"none","boxShadow":"none","padding":"4px 12px","fontSize":"11.5px","fontWeight":"600","borderRadius":"999px","background":"transparent","color":"#475569"}}>Weekly Top</button>
              <button type="button" className="wa-btn lb-period-btn" data-lb-period="monthly" style={{"border":"none","boxShadow":"none","padding":"4px 12px","fontSize":"11.5px","fontWeight":"600","borderRadius":"999px","background":"transparent","color":"#475569"}}>Monthly Top</button>
              <button type="button" className="wa-btn lb-period-btn active" data-lb-period="overall" style={{"border":"none","boxShadow":"none","padding":"4px 12px","fontSize":"11.5px","fontWeight":"600","borderRadius":"999px","background":"#0f3a85","color":"#fff"}}>Overall Top</button>
            </div>
          </div>
          <div id="histAvgRatingBadge" style={{"fontSize":"12px","fontWeight":"700","color":"#b45309","background":"#fefce8","border":"1px solid #fde68a","padding":"5px 12px","borderRadius":"999px"}}>⭐ Avg Rating: —</div>
        </div>
        <div style={{"display":"grid","gridTemplateColumns":"repeat(auto-fit,minmax(185px,1fr))","gap":"12px","marginBottom":"14px"}}>
          <div style={{"background":"#ffffff","border":"1px solid #e2e8f0","borderTop":"3px solid #2563eb","borderRadius":"12px","padding":"12px 14px","display":"flex","flexDirection":"column","gap":"8px"}}>
            <div style={{"fontSize":"11.5px","fontWeight":"700","color":"#1e40af","textTransform":"uppercase","letterSpacing":"0.3px"}}>Support Team Solved</div>
            <div id="lbSupportList" style={{"display":"flex","flexDirection":"column","gap":"6px","fontSize":"13px"}}></div>
          </div>
          <div style={{"background":"#ffffff","border":"1px solid #e2e8f0","borderTop":"3px solid #7c3aed","borderRadius":"12px","padding":"12px 14px","display":"flex","flexDirection":"column","gap":"8px"}}>
            <div style={{"fontSize":"11.5px","fontWeight":"700","color":"#5b21b6","textTransform":"uppercase","letterSpacing":"0.3px"}}>Tech Support Solved</div>
            <div id="lbDevList" style={{"display":"flex","flexDirection":"column","gap":"6px","fontSize":"13px"}}></div>
          </div>
          <div style={{"background":"#ffffff","border":"1px solid #e2e8f0","borderTop":"3px solid #0d9488","borderRadius":"12px","padding":"12px 14px","display":"flex","flexDirection":"column","gap":"8px"}}>
            <div style={{"fontSize":"11.5px","fontWeight":"700","color":"#0f766e","textTransform":"uppercase","letterSpacing":"0.3px"}}>Field Service Solved</div>
            <div id="lbHwList" style={{"display":"flex","flexDirection":"column","gap":"6px","fontSize":"13px"}}></div>
          </div>
          <div style={{"background":"#ffffff","border":"1px solid #e2e8f0","borderTop":"3px solid #0f3a85","borderRadius":"12px","padding":"12px 14px","display":"flex","flexDirection":"column","gap":"8px"}}>
            <div style={{"fontSize":"11.5px","fontWeight":"700","color":"#0f3a85","textTransform":"uppercase","letterSpacing":"0.3px"}}>Master Admin Solved</div>
            <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"13px","fontWeight":"600","color":"#0f172a"}}>
              <span>Admin</span>
              <span id="lbAdminCount" style={{"fontSize":"15px","fontWeight":"800","color":"#0f3a85"}}>0</span>
            </div>
          </div>
          <div style={{"background":"#fffbeb","border":"1px solid #fde68a","borderTop":"3px solid #d97706","borderRadius":"12px","padding":"12px 14px","display":"flex","flexDirection":"column","gap":"8px"}}>
            <div style={{"fontSize":"11.5px","fontWeight":"700","color":"#b45309","textTransform":"uppercase","letterSpacing":"0.3px"}}>Top Rated Support</div>
            <div id="lbSupportRatingsList" style={{"display":"flex","flexDirection":"column","gap":"6px","fontSize":"13px"}}></div>
          </div>
        </div>
        <div style={{"borderTop":"1px solid #f1f5f9","paddingTop":"12px"}}>
          <div style={{"fontSize":"11px","fontWeight":"700","color":"#64748b","textTransform":"uppercase","letterSpacing":"0.4px","marginBottom":"8px"}}>Recent Customer Ratings &amp; Feedback</div>
          <div id="histFeedbackList" style={{"display":"flex","flexDirection":"column","gap":"8px"}}></div>
        </div>
      </div>
    </section>

    <div id="histTableSection" className="hist-sheet-wrap">
      <div className="hist-table-toolbar" style={{"padding":"12px 14px","borderBottom":"1px solid #f1f5f9","display":"flex","alignItems":"center","justifyContent":"space-between","flexWrap":"wrap","gap":"8px"}}>
        <div>
          <div style={{"fontSize":"14px","fontWeight":"700","color":"#0f172a"}}>Ticket History</div>
          <div style={{"fontSize":"11.5px","color":"#64748b"}}>Recent Customer Tickets</div>
        </div>
        <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
          <button id="histLessViewBtn" type="button" className="wa-btn" aria-pressed="false" title="Hide time, phone, and problem notes" style={{"fontSize":"12px","padding":"6px 10px"}}>
            Less View
          </button>
          <button id="histResetColumnsBtn" type="button" className="wa-btn" title="Fit columns to their content and restore long-text columns" style={{"fontSize":"12px","padding":"6px 10px"}}>
            Reset Columns
          </button>
        </div>
      </div>
      <div className="hist-table-scroll">
      <table className="excel-table">
        <thead>
          <tr>
            <th rowSpan="2" data-col-index="0" style={{"textAlign":"center"}}>S.No</th>
            <th rowSpan="2" data-col-index="1">Date</th>
            <th rowSpan="2" data-col-index="2" className="hist-less-col">Time</th>
            <th rowSpan="2" data-col-index="3">Customer Name</th>
            <th rowSpan="2" data-col-index="4">Shop Name</th>
            <th rowSpan="2" data-col-index="5" className="hist-less-col">Phone</th>
            <th rowSpan="2" data-col-index="6">Customer Query</th>
            <th rowSpan="2" data-col-index="7">Support</th>
            <th colSpan="2" style={{"textAlign":"center","borderLeft":"1px solid #e2e8f0","borderRight":"1px solid #e2e8f0"}}>Tech Support</th>
            <th colSpan="2" style={{"textAlign":"center","borderRight":"1px solid #e2e8f0"}}>Field Service</th>
            <th rowSpan="2" data-col-index="12">Admin</th>
            <th rowSpan="2" data-col-index="13" className="hist-less-col">Problem Solved / Notes</th>
            <th rowSpan="2" data-col-index="14">Overall Status</th>
            <th rowSpan="2" data-col-index="15" style={{"textAlign":"center"}}>Action</th>
          </tr>
          <tr className="hist-subhead">
            <th data-col-index="8" style={{"borderLeft":"1px solid #e2e8f0"}}>Name</th>
            <th data-col-index="9" style={{"borderRight":"1px solid #e2e8f0"}}>Status</th>
            <th data-col-index="10">Name</th>
            <th data-col-index="11" style={{"borderRight":"1px solid #e2e8f0"}}>Status</th>
          </tr>
        </thead>
        <tbody id="histTableBody"></tbody>
      </table>
      </div>
    </div>

    <div id="histTodayTeamSection" className="hist-sheet-wrap" style={{"order":"3"}}>
      <div className="hist-table-toolbar" style={{"padding":"12px 14px","borderBottom":"1px solid #f1f5f9","display":"flex","alignItems":"center","justifyContent":"space-between","flexWrap":"wrap","gap":"8px"}}>
        <div>
          <div style={{"fontSize":"14px","fontWeight":"700","color":"#0f172a"}}>Today's Team Work Summary</div>
          <div style={{"fontSize":"11.5px","color":"#64748b"}}>All Support, Tech Support &amp; Hardware members — Today only</div>
        </div>
        <select id="histTodayTeamFilter" className="wa-select" style={{"height":"32px","padding":"0 10px","fontSize":"12.5px","borderRadius":"8px"}}>
          <option value="all">Team: All</option>
          <option value="Support">Support</option>
          <option value="Developer">Tech Support</option>
          <option value="Hardware">Hardware</option>
        </select>
      </div>
      <div className="hist-table-scroll">
        <table className="excel-table" style={{"minWidth":"720px","width":"100%"}}>
          <thead>
            <tr>
              <th style={{"width":"105px"}}>Team</th>
              <th style={{"width":"145px"}}>Member Name</th>
              <th style={{"width":"110px"}}>Status</th>
              <th>Assigned For</th>
              <th style={{"width":"85px","textAlign":"center"}}>Assigned</th>
              <th style={{"width":"85px","textAlign":"center"}}>Solved</th>
              <th style={{"width":"85px","textAlign":"center"}}>Pending</th>
            </tr>
          </thead>
          <tbody id="histTodayTeamBody"></tbody>
        </table>
      </div>
    </div>

    <div id="histTimelineSection" className="hist-sheet-wrap wa-hidden" style={{"order":"4"}}>
      <div className="hist-table-toolbar" style={{"padding":"12px 14px","borderBottom":"1px solid #f1f5f9","display":"flex","alignItems":"center","justifyContent":"space-between","flexWrap":"wrap","gap":"8px"}}>
        <div>
          <div style={{"fontSize":"14px","fontWeight":"700","color":"#0f172a"}}>Activity Timeline</div>
          <div style={{"fontSize":"11.5px","color":"#64748b"}}>Assignments, escalations, status updates &amp; resolutions — Last 3 days</div>
        </div>
        <div style={{"display":"flex","flexWrap":"wrap","gap":"8px","alignItems":"center"}}>
          <select id="histTimelineCustomerFilter" className="wa-select" style={{"height":"32px","padding":"0 10px","fontSize":"12px","borderRadius":"8px"}}>
            <option value="">All Customers</option>
          </select>
          <select id="histTimelineMemberFilter" className="wa-select" style={{"height":"32px","padding":"0 10px","fontSize":"12px","borderRadius":"8px"}}>
            <option value="">All Members</option>
          </select>
          <button id="histTimelineKeyBtn" type="button" className="wa-btn" style={{"height":"32px","padding":"0 12px","fontSize":"12px","borderRadius":"999px","background":"#0f3a85","color":"#fff"}}>Key Events</button>
          <button id="histTimelineAllBtn" type="button" className="wa-btn" style={{"height":"32px","padding":"0 12px","fontSize":"12px","borderRadius":"999px","background":"#f1f5f9","color":"#475569"}}>All Activity</button>
          <button id="histTimelineRefreshBtn" type="button" className="wa-btn" style={{"height":"32px","padding":"0 12px","fontSize":"12px","borderRadius":"8px","background":"#e0ecff","color":"#0f3a85"}}>Refresh</button>
        </div>
      </div>
      <div className="hist-table-scroll">
        <table className="excel-table" style={{"minWidth":"760px","width":"100%"}}>
          <thead>
            <tr>
              <th style={{"width":"165px"}}>Date &amp; Time</th>
              <th style={{"width":"180px"}}>Customer</th>
              <th style={{"width":"130px"}}>Actor</th>
              <th style={{"width":"115px"}}>Role</th>
              <th style={{"width":"150px"}}>Event</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody id="histTimelineBody"></tbody>
        </table>
      </div>
    </div>
    </div>
  </div>

  <div id="histSheetModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"520px","width":"94vw"}}>
      <div className="wa-camera-header">
        <span>Connect Google Sheet Sync</span>
        <button id="closeHistSheetModal" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <div style={{"padding":"18px","display":"flex","flexDirection":"column","gap":"12px","fontSize":"13px"}}>
        <p style={{"margin":"0","color":"#334155","lineHeight":"1.5"}}>
          To let the app update your Google Sheet automatically:
          <br />1. Open your Google Sheet → <strong>Extensions → Apps Script</strong>.
          <br />2. Paste this code and click <strong>Deploy → New deployment → Web app (Anyone)</strong>:
        </p>
        <textarea id="histAppsScriptCode" readOnly style={{"width":"100%","height":"190px","fontFamily":"monospace","fontSize":"11.5px","padding":"8px","border":"1px solid #cbd5e1","borderRadius":"8px","background":"#f8fafc","resize":"none"}} defaultValue={`function normDateKey(val, tz) {
  if (!val) return '';
  var d = (val instanceof Date) ? val : new Date(val);
  if (!isNaN(d.getTime())) return Utilities.formatDate(d, tz, 'yyyy-MM-dd');
  return String(val).trim();
}
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var tz = Session.getScriptTimeZone();
  var targetKey = normDateKey(data.targetDate, tz);
  var existing = sheet.getDataRange().getValues();
  var cols = (data.headers || []).length;
  var kept = [];
  if (existing.length > 1 && targetKey) {
    for (var i = 1; i < existing.length; i++) {
      var row = existing[i];
      var isBlank = row.every(function(c) { return String(c || '').trim() === ''; });
      if (isBlank) {
        if (kept.length > 0 && !kept[kept.length - 1].__blank) kept.push({ __blank: true });
        continue;
      }
      if (normDateKey(row[1], tz) !== targetKey) kept.push(row);
    }
    while (kept.length > 0 && kept[kept.length - 1].__blank) kept.pop();
  }
  var newRows = data.rows || [];
  var merged = kept.slice();
  if (kept.length > 0 && newRows.length > 0) merged.push({ __blank: true });
  merged = merged.concat(newRows);
  var sno = 1;
  var finalRows = merged.map(function(r) {
    if (r.__blank) return new Array(cols).fill('');
    var copy = r.slice(0, cols);
    while (copy.length < cols) copy.push('');
    copy[0] = sno++;
    return copy;
  });
  sheet.clearContents();
  var all = [data.headers].concat(finalRows);
  if (all.length > 0) {
    sheet.getRange(1, 1, all.length, cols).setValues(all);
    sheet.getRange(1, 1, 1, cols).setBackground('#0f3a85').setFontColor('#ffffff').setFontWeight('bold');
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true, count: newRows.length })).setMimeType(ContentService.MimeType.JSON);
}`} />
        <div>
          <label htmlFor="histSheetWebhookInput" style={{"display":"block","fontWeight":"600","fontSize":"12px","marginBottom":"4px"}}>Paste Web App URL (https://script.google.com/macros/s/.../exec)</label>
          <input id="histSheetWebhookInput" className="wa-input" type="url" placeholder="https://script.google.com/macros/s/.../exec" />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px"}}>
          <button id="cancelHistSheetModal" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button id="saveHistSheetWebhookBtn" type="button" className="wa-btn wa-btn-primary">Save &amp; Update Sheet</button>
        </div>
      </div>
    </div>
  </div>

  <div id="histEditModal" className="wa-camera-modal wa-hidden">
    <div className="wa-camera-card" style={{"maxWidth":"460px","width":"94vw"}}>
      <div className="wa-camera-header">
        <span>Edit History Entry</span>
        <button id="closeHistEditModal" type="button" className="wa-btn wa-btn-ghost" style={{"color":"#fff","padding":"2px 8px"}}>✕</button>
      </div>
      <form id="histEditForm" style={{"padding":"18px","display":"flex","flexDirection":"column","gap":"12px","fontSize":"13px"}}>
        <div id="histEditCustomerTitle" style={{"fontWeight":"700","fontSize":"15px","color":"#0f172a"}}>Customer</div>
        <div>
          <label htmlFor="histEditQuery" style={{"display":"block","fontWeight":"600","fontSize":"12px","marginBottom":"4px"}}>Customer Query</label>
          <input id="histEditQuery" className="wa-input" type="text" maxLength="240" />
        </div>
        <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr","gap":"10px"}}>
          <div>
            <label htmlFor="histEditSupport" style={{"display":"block","fontWeight":"600","fontSize":"12px","marginBottom":"4px"}}>Support Member</label>
            <select id="histEditSupport" className="wa-select" style={{"width":"100%","height":"36px","borderRadius":"8px","padding":"0 10px"}}></select>
          </div>
          <div>
            <label htmlFor="histEditStatus" style={{"display":"block","fontWeight":"600","fontSize":"12px","marginBottom":"4px"}}>Status</label>
            <select id="histEditStatus" className="wa-select" style={{"width":"100%","height":"36px","borderRadius":"8px","padding":"0 10px"}}>
              <option value="open">Open</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>
        <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr","gap":"10px"}}>
          <div>
            <label htmlFor="histEditDev" style={{"display":"block","fontWeight":"600","fontSize":"12px","marginBottom":"4px"}}>Tech Support</label>
            <select id="histEditDev" className="wa-select" style={{"width":"100%","height":"36px","borderRadius":"8px","padding":"0 10px"}}></select>
          </div>
          <div>
            <label htmlFor="histEditHw" style={{"display":"block","fontWeight":"600","fontSize":"12px","marginBottom":"4px"}}>Field Service</label>
            <select id="histEditHw" className="wa-select" style={{"width":"100%","height":"36px","borderRadius":"8px","padding":"0 10px"}}></select>
          </div>
        </div>
        <div>
          <label htmlFor="histEditNote" style={{"display":"block","fontWeight":"600","fontSize":"12px","marginBottom":"4px"}}>Problem Solved / Notes</label>
          <input id="histEditNote" className="wa-input" type="text" maxLength="240" placeholder="Enter resolution note..." />
        </div>
        <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px","marginTop":"4px"}}>
          <button id="cancelHistEditModal" type="button" className="wa-btn" style={{"background":"#f1f5f9","color":"#475569"}}>Cancel</button>
          <button type="submit" className="wa-btn wa-btn-primary">Save Changes</button>
        </div>
      </form>
    </div>
  </div>

  
  
  
  
  

    </>
  );
}
