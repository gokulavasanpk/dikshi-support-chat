# Dikshi Support Chat (.NET 10 + React.js + Microsoft SQL Server)

A 1-on-1 customer support platform built with **ASP.NET Core 10**, **SignalR**, **React.js + Vite**, and **Microsoft SQL Server**.

## Tech Stack
- **Frontend**: React.js (`18.3.1`), Vite (`5.4.14`), HTML5, CSS3, `@microsoft/signalr` (`8.0.7`), WebRTC (screen sharing), Web Push, Chart.js, SheetJS
- **Backend**: .NET 10 (`net10.0`), ASP.NET Core Minimal APIs, ASP.NET Core SignalR (`/hubs/chat`), JWT Bearer Auth, MailKit, WebPush, Swagger (`/api-docs`)
- **Database**: Microsoft SQL Server (`Microsoft.Data.SqlClient`)
- **Hosting**: Windows Server / IIS (`AspNetCoreModuleV2` + WebSockets via `web.config`)

## Project Structure
```text
├── DikshiSupport.Net.sln          # Visual Studio / .NET solution
├── .env / .env.example            # SQL Server, JWT, SMTP, Admin config
├── schema.mssql.sql               # Reference SQL Server schema
└── DikshiSupport.Net/
    ├── Program.cs                 # Startup, Auth, SignalR, Swagger, static files
    ├── web.config                 # IIS AspNetCoreModuleV2 + WebSocket config
    ├── Data/ChatDb.cs             # Microsoft SQL Server data layer
    ├── Endpoints/ApiEndpoints.cs  # REST APIs & page routes
    ├── Hubs/ChatHub.cs            # SignalR real-time hub
    ├── Services/                  # AppConfig, JwtService, MailerService, PushService, PresenceTracker
    ├── ClientApp/                 # React.js + Vite multi-page frontend
    │   └── src/
    │       ├── entries/           # Entry points per page
    │       ├── hooks/             # usePageScripts lifecycle hook
    │       └── pages/             # HomePage, ChatPage, AdminPage, DeveloperPage, HardwarePage, HistoryPage
    └── wwwroot/                   # Compiled React bundles, scripts, styles, images, PWA assets
```

## Local Development
1. Configure `.env` with your SQL Server (`MSSQL_*`), `JWT_SECRET`, `ADMIN_*`, and `SMTP_*` values (and create the `dikshi_chat` database in SSMS).
2. Run the .NET 10 backend (auto-creates tables & seeds admin on startup):
   ```powershell
   dotnet run --project DikshiSupport.Net\DikshiSupport.Net.csproj
   ```
3. Portals:
   - `/` — Landing / Widget demo
   - `/chat` — Customer Support Chat
   - `/admin` & `/support` — Master Admin & Support Team Inbox
   - `/developer` — Developer Escalation Desk
   - `/hardware` — Hardware & Field Service Desk
   - `/history` — Support Analytics, History & Excel/Google Sheets Export
   - `/api-docs` — Swagger API Docs
   - `/health` — Health Check

## Production Build (Windows Server / IIS)
```powershell
Push-Location DikshiSupport.Net\ClientApp; npm run build; Pop-Location; dotnet publish DikshiSupport.Net\DikshiSupport.Net.csproj -c Release -o DikshiSupport.Net\publish
```
Copy `DikshiSupport.Net\publish\*` and `.env` to your IIS site folder (with **.NET 10 Hosting Bundle** and **WebSocket Protocol** enabled).
