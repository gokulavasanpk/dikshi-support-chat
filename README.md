# WhatsApp-Style Website Support Chat (Email Login + 1-on-1 Service Team Inbox)

A complete, self-contained WhatsApp-style **1-on-1 customer support chat** built for embedding into an existing website.

- **Users** sign in with their **Email** (6-digit OTP verification or instant email login) and ask doubts in a WhatsApp-like chat widget.
- **Admin (Service Team)** uses a WhatsApp Web-style inbox (`/admin`) to reply **1-on-1** to each specific user's chat — **never a group chat**.
- **Embeddable**: Drop a single `<script>` tag into your existing website to add the floating green WhatsApp-style chat button.

## Quick Start

1. **Install dependencies** (already installed if you are in this folder):
   ```bash
   npm install
   ```
2. **Start the server**:
   ```bash
   npm start
   ```
3. **Open in your browser**:
   - **Demo Existing Website + Floating Widget**: `http://localhost:3000/`
   - **Fullscreen User Chat**: `http://localhost:3000/chat`
   - **Admin / Service Team Inbox**: `http://localhost:3000/admin`
     - Default Admin Email: `admin@support.local`
     - Default Admin Password: `admin123`
     *(Change these in `.env` before deploying!)*

## Integrate Into Your Existing Website

Add this single line right before `</body>` on any page of your existing website (replace `http://localhost:3000` with your deployed server URL when live):

```html
<script src="http://localhost:3000/widget.js" data-server="http://localhost:3000"></script>
```

## Email (SMTP) Configuration

By default, `SMTP_HOST` in `.env` is blank, so the app runs in **Demo OTP Mode** (displays the 6-digit OTP code on-screen and in the server console so you can test immediately).

To send real OTP emails and offline reply notifications (e.g., via Gmail App Password, SendGrid, Brevo, or Mailgun), edit `.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Support Team <your-email@gmail.com>"
```

If you want users to enter chat immediately with just Name + Email (no OTP step), set:
```env
INSTANT_EMAIL_LOGIN=true
```

## Project Structure

### Backend (Root)
- `server.js` — Express + Socket.IO backend (REST APIs, JWT auth, WebRTC signaling, 1-on-1 rooms)
- `db.js` — PostgreSQL (`DATABASE_URL`) / SQLite (`data/chat.db`) persistence
- `mailer.js` — Nodemailer helper for Email OTP & offline reply notifications
- `swagger.js` — OpenAPI / Swagger API documentation

### Frontend (`public/`)
- **Pages**: `index.html`, `chat.html`, `admin.html` (`/admin` & `/support`), `developer.html`, `hardware.html`, `history.html`
- **Page Controllers (`public/scripts/`)**: `chat-client.js`, `admin-client.js`, `developer-client.js`, `hardware-client.js`, `history-client.js`
- **Shared Modules (`public/scripts/`)**: `chat-media.js`, `chat-ui-actions.js`, `filter-scroll.js`, `reactbits-fx.js`, `reminders.js`, `team-notifications.js`, `screen-share-sender.js`, `screen-share-viewer.js`
- **Styles (`public/styles/`)**: `base.css`, `theme.css`, `whatsapp.css`, `login-background.css`
- **Images & PWA**: `public/images/`, `manifest.json`, `manifest-chat.json`, `sw.js`, `widget.js`
- `public/chat.html` & `public/scripts/chat-client.js` — User WhatsApp-style chat UI
- `public/admin.html` & `public/scripts/admin-client.js` — Admin Service Team WhatsApp Web-style inbox
- `public/index.html` — Demo existing website showing the widget in action
