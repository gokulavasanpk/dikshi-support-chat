import React from 'react';
import { usePageScripts } from '../hooks/usePageScripts';

const SCRIPTS = [
  "/scripts/reactbits-fx.js?v=64"
];
const INLINE_SCRIPTS = [];

export default function HomePage() {
  usePageScripts({
    bodyClass: "",
    scripts: SCRIPTS,
    inlineScripts: INLINE_SCRIPTS,
  });

  return (
    <>

  <nav className="nav">
    <div className="nav-brand">
      <img src="/images/app-icon.png" alt="Dikshi Technologies" style={{"width":"36px","height":"36px","borderRadius":"10px","objectFit":"cover"}} />
      <span>Dikshi Technologies</span>
    </div>
    <div className="nav-links">
      <a className="nav-link-outline" href="/chat" target="_blank">Customer Chat</a>
      <a className="nav-link-primary" href="/admin" target="_blank">Admin Portal</a>
      <a className="nav-link-outline" href="/support" target="_blank">Support Team</a>
      <a className="nav-link-outline" href="/developer" target="_blank">Tech Support Desk</a>
      <a className="nav-link-outline" href="/hardware" target="_blank">Hardware &amp; Field</a>
      <a className="nav-link-outline" href="/history" target="_blank">Overall History</a>
    </div>
  </nav>

  <main className="container">
    <section className="hero rb-spotlight" style={{"background":"radial-gradient(circle at 80% 30%, #0d2b73 0%, #071a4a 55%, #040d21 100%)","color":"#fff","border":"1px solid rgba(255,255,255,0.12)"}}>
      <div className="rb-live-pill" style={{"marginBottom":"14px"}}>THE TECHNOLOGY EVERYONE CAN USE</div>
      <h1 className="rb-blur-text" style={{"color":"#fff"}}>Enterprise Support &amp; Service Portal — <span className="rb-gradient-text">Dikshi Technologies</span></h1>
      <p style={{"color":"rgba(226,232,240,0.9)","marginBottom":"0"}}>
        Unified 1-on-1 Customer Chat, Service Team Inbox, Tech Support Desk, Hardware &amp; Field Service, and Admin Analytics Dashboard.
      </p>
    </section>

    <section className="grid">
      <div className="card rb-spotlight">
        <h3>1. Customer Support Widget</h3>
        <p>Retailers and jewellery store owners sign in with Name, Shop Name, Phone, and Email to ask doubts directly on your website.</p>
        <a className="cta-btn rb-magnet" href="/chat" target="_blank">Open Fullscreen Chat</a>
      </div>

      <div className="card rb-spotlight">
        <h3>2. Master Admin Portal</h3>
        <p>Admin logs in here to create &amp; manage Support, Tech Support, and Hardware team members, and monitor all chats.</p>
        <a className="cta-btn rb-magnet" href="/admin" target="_blank">Open Admin Login</a>
      </div>

      <div className="card rb-spotlight">
        <h3>3. Support Team Desk</h3>
        <p>Support Team members log in here, claim unassigned customer chats, solve queries, or escalate to Tech Support / Hardware.</p>
        <a className="cta-btn rb-magnet" href="/support" target="_blank">Open Support Login</a>
      </div>

      <div className="card rb-spotlight">
        <h3>4. Tech Support Desk</h3>
        <p>Escalated technical issues from Support Team appear here so Tech Support members can inspect, reply 1-on-1, and mark fixed.</p>
        <a className="cta-btn rb-magnet" href="/developer" target="_blank">Open Tech Support Desk</a>
      </div>

      <div className="card rb-spotlight">
        <h3>5. Hardware &amp; Field Service</h3>
        <p>For printers, billing machines, thermal rolls, and physical on-site customer visits. Technicians claim requests and resolve them.</p>
        <a className="cta-btn rb-magnet" href="/hardware" target="_blank">Open Hardware Desk</a>
      </div>

      <div className="card rb-spotlight">
        <h3>6. Overall History (Excel)</h3>
        <p>View and export date-filtered customer queries, assigned support members, Tech Support escalations, and resolution notes.</p>
        <a className="cta-btn rb-magnet" href="/history" target="_blank">Open History Sheet</a>
      </div>
    </section>
  </main>

        

    </>
  );
}
