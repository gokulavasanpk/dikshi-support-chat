-- Microsoft SQL Server (T-SQL) Schema for Dikshi Support Chat
-- Run in SSMS or Azure Data Studio (or let db.js create tables automatically on startup)

IF OBJECT_ID('dbo.users', 'U') IS NULL
CREATE TABLE dbo.users (
  id INT IDENTITY(1,1) PRIMARY KEY,
  email NVARCHAR(255) NOT NULL UNIQUE,
  name NVARCHAR(255) NOT NULL,
  phone NVARCHAR(64) NOT NULL DEFAULT '',
  shop_name NVARCHAR(255) NOT NULL DEFAULT '',
  assigned_to NVARCHAR(255) NOT NULL DEFAULT '',
  avatar_url NVARCHAR(MAX) NOT NULL DEFAULT '',
  location NVARCHAR(500) NOT NULL DEFAULT '',
  chat_status NVARCHAR(32) NOT NULL DEFAULT 'open',
  escalated_to_dev INT NOT NULL DEFAULT 0,
  escalation_note NVARCHAR(MAX) NOT NULL DEFAULT '',
  assigned_dev NVARCHAR(255) NOT NULL DEFAULT '',
  escalated_by NVARCHAR(255) NOT NULL DEFAULT '',
  escalated_to_hw INT NOT NULL DEFAULT 0,
  hw_note NVARCHAR(MAX) NOT NULL DEFAULT '',
  assigned_hw NVARCHAR(255) NOT NULL DEFAULT '',
  hw_escalated_by NVARCHAR(255) NOT NULL DEFAULT '',
  customer_query NVARCHAR(MAX) NOT NULL DEFAULT '',
  dev_done_note NVARCHAR(MAX) NOT NULL DEFAULT '',
  hw_done_note NVARCHAR(MAX) NOT NULL DEFAULT '',
  escalated_to_admin INT NOT NULL DEFAULT 0,
  admin_note NVARCHAR(MAX) NOT NULL DEFAULT '',
  admin_escalated_by NVARCHAR(255) NOT NULL DEFAULT '',
  admin_done_note NVARCHAR(MAX) NOT NULL DEFAULT '',
  history_note NVARCHAR(MAX) NOT NULL DEFAULT '',
  created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120),
  last_seen NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
);

IF OBJECT_ID('dbo.otp_codes', 'U') IS NULL
CREATE TABLE dbo.otp_codes (
  email NVARCHAR(255) PRIMARY KEY,
  name NVARCHAR(255) NOT NULL,
  phone NVARCHAR(64) NOT NULL DEFAULT '',
  shop_name NVARCHAR(255) NOT NULL DEFAULT '',
  location NVARCHAR(500) NOT NULL DEFAULT '',
  code NVARCHAR(32) NOT NULL,
  expires_at BIGINT NOT NULL
);

IF OBJECT_ID('dbo.messages', 'U') IS NULL
CREATE TABLE dbo.messages (
  id INT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
  sender_role NVARCHAR(32) NOT NULL,
  sender_name NVARCHAR(255) NOT NULL DEFAULT '',
  body NVARCHAR(MAX) NOT NULL DEFAULT '',
  status NVARCHAR(32) NOT NULL DEFAULT 'sent',
  msg_type NVARCHAR(32) NOT NULL DEFAULT 'text',
  file_url NVARCHAR(MAX) NOT NULL DEFAULT '',
  file_name NVARCHAR(500) NOT NULL DEFAULT '',
  file_mime NVARCHAR(255) NOT NULL DEFAULT '',
  reply_to_id INT NULL,
  reply_to_sender NVARCHAR(255) NOT NULL DEFAULT '',
  reply_to_body NVARCHAR(500) NOT NULL DEFAULT '',
  deleted_for_everyone INT NOT NULL DEFAULT 0,
  created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
);

IF OBJECT_ID('dbo.admin_profile', 'U') IS NULL
CREATE TABLE dbo.admin_profile (
  id INT PRIMARY KEY CHECK (id = 1),
  email NVARCHAR(255) NOT NULL UNIQUE,
  name NVARCHAR(255) NOT NULL,
  password NVARCHAR(255) NOT NULL,
  avatar_url NVARCHAR(MAX) NOT NULL DEFAULT ''
);

IF OBJECT_ID('dbo.team_members', 'U') IS NULL
CREATE TABLE dbo.team_members (
  id INT IDENTITY(1,1) PRIMARY KEY,
  name NVARCHAR(255) NOT NULL UNIQUE,
  email NVARCHAR(255) NOT NULL DEFAULT '',
  password NVARCHAR(255) NOT NULL DEFAULT ''
);

IF OBJECT_ID('dbo.developer_members', 'U') IS NULL
CREATE TABLE dbo.developer_members (
  id INT IDENTITY(1,1) PRIMARY KEY,
  name NVARCHAR(255) NOT NULL UNIQUE,
  email NVARCHAR(255) NOT NULL DEFAULT '',
  password NVARCHAR(255) NOT NULL DEFAULT ''
);

IF OBJECT_ID('dbo.hardware_members', 'U') IS NULL
CREATE TABLE dbo.hardware_members (
  id INT IDENTITY(1,1) PRIMARY KEY,
  name NVARCHAR(255) NOT NULL UNIQUE,
  email NVARCHAR(255) NOT NULL DEFAULT '',
  password NVARCHAR(255) NOT NULL DEFAULT ''
);

IF OBJECT_ID('dbo.activity_logs', 'U') IS NULL
CREATE TABLE dbo.activity_logs (
  id INT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
  customer_name NVARCHAR(255) NOT NULL DEFAULT '',
  shop_name NVARCHAR(255) NOT NULL DEFAULT '',
  event_type NVARCHAR(64) NOT NULL,
  actor_name NVARCHAR(255) NOT NULL DEFAULT '',
  details NVARCHAR(MAX) NOT NULL DEFAULT '',
  created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
);

IF OBJECT_ID('dbo.app_settings', 'U') IS NULL
CREATE TABLE dbo.app_settings (
  [key] NVARCHAR(255) PRIMARY KEY,
  value NVARCHAR(MAX) NOT NULL
);

IF OBJECT_ID('dbo.push_subscriptions', 'U') IS NULL
CREATE TABLE dbo.push_subscriptions (
  id INT IDENTITY(1,1) PRIMARY KEY,
  role NVARCHAR(32) NOT NULL,
  user_id INT NULL,
  endpoint NVARCHAR(450) NOT NULL UNIQUE,
  subscription_json NVARCHAR(MAX) NOT NULL,
  created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
);

IF OBJECT_ID('dbo.reminders', 'U') IS NULL
CREATE TABLE dbo.reminders (
  id INT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
  customer_name NVARCHAR(255) NOT NULL DEFAULT '',
  shop_name NVARCHAR(255) NOT NULL DEFAULT '',
  phone NVARCHAR(64) NOT NULL DEFAULT '',
  created_by NVARCHAR(255) NOT NULL DEFAULT '',
  owner_key NVARCHAR(255) NOT NULL DEFAULT '',
  role NVARCHAR(32) NOT NULL DEFAULT 'support',
  remind_at NVARCHAR(64) NOT NULL,
  note NVARCHAR(MAX) NOT NULL DEFAULT '',
  status NVARCHAR(32) NOT NULL DEFAULT 'pending',
  created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
);

IF OBJECT_ID('dbo.team_notifications', 'U') IS NULL
CREATE TABLE dbo.team_notifications (
  id INT IDENTITY(1,1) PRIMARY KEY,
  title NVARCHAR(255) NOT NULL,
  message NVARCHAR(MAX) NOT NULL,
  sender_name NVARCHAR(255) NOT NULL DEFAULT '',
  sender_role NVARCHAR(32) NOT NULL DEFAULT '',
  file_url NVARCHAR(MAX) NOT NULL DEFAULT '',
  file_name NVARCHAR(500) NOT NULL DEFAULT '',
  file_mime NVARCHAR(255) NOT NULL DEFAULT '',
  created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
);

IF OBJECT_ID('dbo.uploaded_files', 'U') IS NULL
CREATE TABLE dbo.uploaded_files (
  filename NVARCHAR(255) PRIMARY KEY,
  mime NVARCHAR(255) NOT NULL DEFAULT 'application/octet-stream',
  data_base64 NVARCHAR(MAX) NOT NULL,
  created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
);

IF OBJECT_ID('dbo.feedbacks', 'U') IS NULL
CREATE TABLE dbo.feedbacks (
  id INT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
  customer_name NVARCHAR(255) NOT NULL DEFAULT '',
  shop_name NVARCHAR(255) NOT NULL DEFAULT '',
  support_member NVARCHAR(255) NOT NULL DEFAULT '',
  developer_name NVARCHAR(255) NOT NULL DEFAULT '',
  hardware_tech NVARCHAR(255) NOT NULL DEFAULT '',
  rating INT NOT NULL,
  quick_tags NVARCHAR(500) NOT NULL DEFAULT '',
  comment NVARCHAR(MAX) NOT NULL DEFAULT '',
  created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_messages_user_id' AND object_id = OBJECT_ID('dbo.messages'))
  CREATE INDEX idx_messages_user_id ON dbo.messages(user_id, id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_activity_user_id' AND object_id = OBJECT_ID('dbo.activity_logs'))
  CREATE INDEX idx_activity_user_id ON dbo.activity_logs(user_id, id);
