require('dotenv').config();

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const webpush = require('web-push');
const { Server } = require('socket.io');

const db = require('./db');
const mailer = require('./mailer');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@support.local').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Support Team';
const DEVELOPER_EMAIL = (process.env.DEVELOPER_EMAIL || 'developer@dikshi.local').trim().toLowerCase();
const DEVELOPER_PASSWORD = process.env.DEVELOPER_PASSWORD || 'DikshiDev@2026';
const DEVELOPER_NAME = process.env.DEVELOPER_NAME || 'Developer';
const INSTANT_EMAIL_LOGIN = String(process.env.INSTANT_EMAIL_LOGIN || 'false').toLowerCase() === 'true';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').slice(0, 12);
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
});

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));
app.get('/uploads/:filename', async (req, res) => {
  try {
    const file = await db.getUploadedFile(path.basename(req.params.filename || ''));
    if (!file) {
      return res.status(404).send('File no longer available on server. Please ask sender to re-upload.');
    }
    const buf = Buffer.from(file.data_base64, 'base64');
    res.setHeader('Content-Type', file.mime || 'application/octet-stream');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    return res.send(buf);
  } catch {
    return res.status(500).send('Failed to load file');
  }
});

// Presence tracking: userId -> Set<socketId>, and Set<socketId> for admins
const onlineUsers = new Map();
const onlineAdmins = new Set();

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function signUserToken(user) {
  return jwt.sign(
    { role: 'user', userId: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

async function signAdminToken(admin) {
  const current = admin || (await db.getAdminProfile());
  return jwt.sign(
    { role: 'admin', isMasterAdmin: true, email: current.email, name: current.name },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

function authMiddleware(requiredRole) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      const allowed = Array.isArray(requiredRole)
        ? requiredRole.includes(payload.role)
        : (!requiredRole || payload.role === requiredRole);
      if (!allowed) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      req.auth = payload;
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
}

function removeUploadedFile(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('/uploads/')) return;
  const safeName = path.basename(fileUrl);
  const fullPath = path.join(uploadsDir, safeName);
  fs.unlink(fullPath, () => {});
  db.deleteUploadedFile(safeName).catch(() => {});
}

async function ensureWelcomeMessage(user) {
  const existing = await db.getMessagesForUser(user.id);
  if (existing.length === 0) {
    await db.addMessage(
      user.id,
      'bot',
      `Hi ${user.name}! 👋 Welcome to Support Chat. Ask your doubt here — our Service Team will reply directly to your personal chat.`,
      'delivered'
    );
    await db.logActivity({
      userId: user.id,
      customerName: user.name,
      shopName: user.shop_name,
      eventType: 'new_chat',
      actorName: user.name,
      details: 'Started a new support chat',
    });
  }
}

// --- Page Routes ---
app.get('/chat', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'chat.html'));
});

app.get('/admin', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/support', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/developer', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'developer.html'));
});

app.get('/hardware', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'hardware.html'));
});

app.get('/history', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'history.html'));
});

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    database: db.isPg ? 'postgres' : 'sqlite',
    smtpConfigured: mailer.isSmtpConfigured(),
    instantLogin: INSTANT_EMAIL_LOGIN,
  });
});

app.get('/swagger.json', (_req, res) => {
  res.json(swaggerSpec);
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Dikshi Support Chat — Swagger API Docs',
}));

let vapidPublicKey = '';

async function sendWebPush(role, userId, payload) {
  if (!vapidPublicKey) return;
  try {
    const subs = await db.getPushSubscriptions(role, userId);
    if (!subs.length) return;
    const jsonPayload = JSON.stringify(payload);
    await Promise.all(
      subs.map((sub) =>
        webpush.sendNotification(sub, jsonPayload).catch((err) => {
          if (err.statusCode === 404 || err.statusCode === 410) {
            return db.deletePushSubscriptionByEndpoint(sub.endpoint);
          }
          return null;
        })
      )
    );
  } catch {
    // ignore push errors
  }
}

app.get('/api/push/vapid-public-key', (_req, res) => {
  res.json({ publicKey: vapidPublicKey });
});

app.post('/api/push/subscribe', authMiddleware(), async (req, res) => {
  const subscription = req.body?.subscription;
  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: 'Valid push subscription is required' });
  }
  await db.savePushSubscription(req.auth.role, req.auth.userId || null, subscription);
  return res.json({ ok: true });
});

// --- File / Photo / Audio Upload API ---
app.post('/api/upload', authMiddleware(), upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const mime = String(req.file.mimetype || 'application/octet-stream');
  let msgType = 'file';
  if (mime.startsWith('image/')) msgType = 'image';
  else if (mime.startsWith('audio/')) msgType = 'audio';

  let fileUrl = `/uploads/${req.file.filename}`;
  if (msgType === 'image' && req.query.preserve !== '1') {
    const imageData = fs.readFileSync(req.file.path).toString('base64');
    fileUrl = `data:${mime};base64,${imageData}`;
    fs.unlink(req.file.path, () => {});
  } else {
    try {
      const b64 = fs.readFileSync(req.file.path).toString('base64');
      await db.saveUploadedFile(req.file.filename, mime, b64);
    } catch {}
  }

  return res.json({
    ok: true,
    msg_type: msgType,
    file_url: fileUrl,
    file_name: req.file.originalname || req.file.filename,
    file_mime: mime,
  });
});

// --- Auth API ---
app.post('/api/auth/request-otp', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const shopName = String(req.body?.shopName || '').trim();
    const location = String(req.body?.location || '').trim();

    if (!name) {
      return res.status(400).json({ error: 'Please enter your name.' });
    }
    if (!shopName) {
      return res.status(400).json({ error: 'Please enter your shop name.' });
    }
    if (!phone) {
      return res.status(400).json({ error: 'Please enter your phone number.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (INSTANT_EMAIL_LOGIN) {
      const user = await db.upsertUser(email, name, phone, shopName, location);
      await ensureWelcomeMessage(user);
      const token = signUserToken(user);
      return res.json({
        ok: true,
        mode: 'instant',
        token,
        user,
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    await db.saveOtp(email, name, phone, shopName, code, 10 * 60 * 1000, location);

    const mailResult = await mailer.sendOtpEmail(email, code, name || email.split('@')[0]);
    return res.json({
      ok: true,
      mode: 'otp',
      sentViaSmtp: mailResult.sentViaSmtp,
      demoCode: mailResult.demoCode, // undefined when real SMTP is used
    });
  } catch (err) {
    console.error('request-otp error:', err);
    return res.status(500).json({ error: 'Failed to process login request.' });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();

  if (!isValidEmail(email) || !code) {
    return res.status(400).json({ error: 'Email and 6-digit code are required.' });
  }

  const result = await db.verifyOtp(email, code);
  if (!result.ok) {
    return res.status(400).json({ error: result.reason });
  }

  await ensureWelcomeMessage(result.user);
  const token = signUserToken(result.user);
  return res.json({ ok: true, token, user: result.user });
});

app.post('/api/auth/quick-resume', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim();

  if (!isValidEmail(email) || !phone) {
    return res.status(400).json({ error: 'Email and phone are required.' });
  }

  const user = await db.getUserByEmail(email);
  if (!user || String(user.phone || '').trim() !== phone) {
    return res.status(404).json({ error: 'Account not found. Please verify with OTP.' });
  }

  await ensureWelcomeMessage(user);
  const token = signUserToken(user);
  return res.json({ ok: true, mode: 'instant', token, user });
});

app.post('/api/auth/admin-login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const adminProfile = await db.getAdminProfile();

  if (adminProfile && email === adminProfile.email && password === adminProfile.password) {
    const token = await signAdminToken(adminProfile);
    return res.json({
      ok: true,
      token,
      admin: {
        email: adminProfile.email,
        name: adminProfile.name,
        avatar_url: adminProfile.avatar_url || '',
        role: 'admin',
        isMasterAdmin: true,
      },
    });
  }

  return res.status(401).json({ error: 'Invalid admin email or password.' });
});

app.post('/api/auth/support-login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const member = await db.authenticateTeamMember(email, password);
  if (!member) {
    return res.status(401).json({ error: 'Invalid support team email or password.' });
  }
  const token = jwt.sign(
    { role: 'support', isMasterAdmin: false, memberId: member.id, email: member.email, name: member.name },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
  return res.json({
    ok: true,
    token,
    support: {
      email: member.email,
      name: member.name,
      avatar_url: '',
      role: 'support',
      isMasterAdmin: false,
    },
  });
});

function requireMasterAdmin(req, res, next) {
  if (req.auth?.role !== 'admin' || req.auth?.isMasterAdmin === false) {
    return res.status(403).json({ error: 'Only Master Admin can add or remove team members.' });
  }
  return next();
}

app.post('/api/auth/developer-login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const dev = await db.authenticateDeveloperMember(email, password);
  if (dev) {
    const token = jwt.sign(
      { role: 'developer', isMasterDev: false, memberId: dev.id, email: dev.email, name: dev.name },
      JWT_SECRET,
      { expiresIn: '30d' }
    );
    return res.json({
      ok: true,
      token,
      developer: { email: dev.email, name: dev.name, role: 'developer', isMasterDev: false },
    });
  }

  return res.status(401).json({ error: 'Invalid developer email or password.' });
});

app.post('/api/auth/hardware-login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const tech = await db.authenticateHardwareMember(email, password);
  if (!tech) {
    return res.status(401).json({ error: 'Invalid hardware & field technician email or password.' });
  }
  const token = jwt.sign(
    { role: 'hardware', memberId: tech.id, email: tech.email, name: tech.name },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
  return res.json({
    ok: true,
    token,
    hardware: { email: tech.email, name: tech.name, role: 'hardware' },
  });
});

app.get('/api/auth/me', authMiddleware(), async (req, res) => {
  if (req.auth.role === 'support') {
    return res.json({
      role: 'support',
      support: {
        email: req.auth.email,
        name: req.auth.name,
        avatar_url: '',
        role: 'support',
        isMasterAdmin: false,
      },
    });
  }
  if (req.auth.role === 'hardware') {
    return res.json({
      role: 'hardware',
      hardware: { email: req.auth.email, name: req.auth.name, role: 'hardware' },
    });
  }
  if (req.auth.role === 'developer') {
    return res.json({
      role: 'developer',
      developer: {
        email: req.auth.email,
        name: req.auth.name || DEVELOPER_NAME,
        role: 'developer',
        isMasterDev: Boolean(req.auth.isMasterDev),
      },
    });
  }
  if (req.auth.role === 'user') {
    const user = await db.getUserById(req.auth.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ role: 'user', user });
  }
  const adminProfile = await db.getAdminProfile();
  const isMaster = req.auth.isMasterAdmin !== false;
  return res.json({
    role: 'admin',
    admin: {
      email: isMaster ? (adminProfile?.email || req.auth.email) : req.auth.email,
      name: isMaster ? (adminProfile?.name || req.auth.name) : req.auth.name,
      avatar_url: isMaster ? (adminProfile?.avatar_url || '') : '',
      role: 'admin',
      isMasterAdmin: isMaster,
    },
  });
});

// --- Profile Edit APIs ---
app.put('/api/profile', authMiddleware('user'), async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const result = await db.updateUserProfile(req.auth.userId, {
    name: req.body?.name,
    shopName: req.body?.shopName,
    phone: req.body?.phone,
    email,
    avatarUrl: req.body?.avatarUrl,
    location: req.body?.location,
  });

  if (!result.ok) {
    return res.status(400).json({ error: result.reason });
  }

  const token = signUserToken(result.user);
  io.to('admins').emit('user:profile_updated', {
    ...result.user,
    online: onlineUsers.has(result.user.id),
  });
  return res.json({ ok: true, user: result.user, token });
});

app.put('/api/admin/profile', authMiddleware('admin'), async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const avatarUrl = req.body?.avatarUrl;

  if (!name) {
    return res.status(400).json({ error: 'Display name is required.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid admin email address.' });
  }

  const admin = await db.updateAdminProfile({ name, email, password, avatarUrl });
  const token = await signAdminToken(admin);
  return res.json({ ok: true, admin, token });
});

// --- User Chat API ---
app.get('/api/messages', authMiddleware('user'), async (req, res) => {
  const user = await db.getUserById(req.auth.userId);
  const [rawMessages, devs, hws] = await Promise.all([
    db.getMessagesForUser(req.auth.userId),
    db.getDeveloperMembers(),
    db.getHardwareMembers(),
  ]);
  const devSet = new Set(['Developer', ...devs.map((d) => d.name)]);
  const hwSet = new Set(['Hardware Team', 'Field Service', ...hws.map((h) => h.name)]);
  const messages = rawMessages.map((m) => {
    if (m.sender_role !== 'admin') return m;
    let roleLabel = 'Support Team';
    if (m.sender_name === 'Admin') roleLabel = 'Admin';
    else if (devSet.has(m.sender_name)) roleLabel = 'Developer';
    else if (hwSet.has(m.sender_name)) roleLabel = 'Field Service';
    return { ...m, sender_name: roleLabel };
  });
  if (req.query.peek !== '1') {
    const changed = await db.markMessagesRead(req.auth.userId, 'user');
    if (changed > 0) {
      io.to('admins').emit('messages:read_ack', { userId: req.auth.userId, by: 'user' });
    }
  }
  return res.json({
    user,
    messages,
    adminOnline: onlineAdmins.size > 0,
  });
});

// --- Admin Service Team API ---
app.get('/api/admin/conversations', authMiddleware(['admin', 'support']), async (req, res) => {
  let list = await db.getConversationsForAdmin();
  if (req.auth.role === 'support' && req.auth.name) {
    const myName = String(req.auth.name).toLowerCase();
    list = list.filter((c) => !c.assigned_to || String(c.assigned_to).toLowerCase() === myName);
  }
  const conversations = list.map((conv) => ({
    ...conv,
    online: onlineUsers.has(conv.user_id),
  }));
  return res.json({ conversations });
});

app.get('/api/admin/conversations/:userId/messages', authMiddleware(['admin', 'support']), async (req, res) => {
  const userId = Number(req.params.userId);
  const user = await db.getUserById(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (
    req.auth.role === 'support' &&
    user.assigned_to &&
    String(user.assigned_to).toLowerCase() !== String(req.auth.name || '').toLowerCase()
  ) {
    return res.status(403).json({ error: 'This chat is assigned to another support member.' });
  }

  const updated = await db.markMessagesRead(userId, 'admin');
  const messages = await db.getMessagesForUser(userId);

  if (updated > 0) {
    io.to(`user:${userId}`).emit('messages:read_ack', { by: 'admin' });
  }

  return res.json({
    user: { ...user, online: onlineUsers.has(userId) },
    messages,
  });
});

app.delete('/api/admin/conversations/:userId', authMiddleware('admin'), async (req, res) => {
  const userId = Number(req.params.userId);
  const result = await db.deleteConversationForAdmin(userId);
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }

  result.fileUrls.forEach(removeUploadedFile);
  io.to(`user:${userId}`).emit('user:conversation_deleted');
  io.to('admins').emit('admin:conversation_deleted', { userId });
  io.to('admins').emit('admin:team_members_updated', { members: await db.getTeamMembers() });
  return res.json({ ok: true, userId });
});

app.get('/api/admin/activity', authMiddleware(['admin', 'support']), async (req, res) => {
  const userId = req.query.userId ? Number(req.query.userId) : null;
  const logs = await db.getActivityLogs({ userId, limit: 200 });
  return res.json({ logs });
});

app.get('/api/admin/team-members', authMiddleware(['admin', 'support']), async (_req, res) => {
  return res.json({ members: await db.getTeamMembers() });
});

app.post('/api/admin/team-members', authMiddleware('admin'), requireMasterAdmin, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!name || !isValidEmail(email) || password.length < 4) {
    return res.status(400).json({ error: 'Name, valid email, and password (4+ chars) are required.' });
  }
  const result = await db.addTeamMember(name, email, password);
  if (!result.ok) {
    return res.status(400).json({ error: result.reason });
  }
  io.to('admins').emit('admin:team_members_updated', { members: result.members });
  return res.json(result);
});

app.put('/api/admin/team-members/:memberId/password', authMiddleware('admin'), requireMasterAdmin, async (req, res) => {
  const result = await db.updateStaffMemberPassword('team_members', Number(req.params.memberId), req.body?.password);
  if (!result.ok) return res.status(400).json({ error: result.reason });
  return res.json({ ok: true });
});

app.delete('/api/admin/team-members/:memberId', authMiddleware('admin'), requireMasterAdmin, async (req, res) => {
  const result = await db.removeTeamMember(req.params.memberId);
  if (!result.ok) {
    return res.status(400).json({ error: result.reason });
  }
  io.to('admins').emit('admin:team_members_updated', { members: result.members });
  return res.json(result);
});

app.get('/api/admin/developers', authMiddleware(['admin', 'support']), async (_req, res) => {
  return res.json({ members: await db.getDeveloperMembers() });
});

app.post('/api/admin/developers', authMiddleware('admin'), requireMasterAdmin, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!name || !isValidEmail(email) || password.length < 4) {
    return res.status(400).json({ error: 'Name, valid email, and password (4+ chars) are required.' });
  }
  const result = await db.addDeveloperMember(name, email, password);
  if (!result.ok) {
    return res.status(400).json({ error: result.reason });
  }
  io.to('developers').emit('dev:members_updated', { members: result.members });
  return res.json(result);
});

app.put('/api/admin/developers/:memberId/password', authMiddleware('admin'), requireMasterAdmin, async (req, res) => {
  const result = await db.updateStaffMemberPassword('developer_members', Number(req.params.memberId), req.body?.password);
  if (!result.ok) return res.status(400).json({ error: result.reason });
  return res.json({ ok: true });
});

app.delete('/api/admin/developers/:memberId', authMiddleware('admin'), requireMasterAdmin, async (req, res) => {
  const result = await db.removeDeveloperMember(req.params.memberId);
  if (!result.ok) {
    return res.status(400).json({ error: result.reason });
  }
  io.to('developers').emit('dev:members_updated', { members: result.members });
  return res.json(result);
});

app.get('/api/admin/hardware-members', authMiddleware(['admin', 'support']), async (_req, res) => {
  return res.json({ members: await db.getHardwareMembers() });
});

app.post('/api/admin/hardware-members', authMiddleware('admin'), requireMasterAdmin, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!name || !isValidEmail(email) || password.length < 4) {
    return res.status(400).json({ error: 'Name, valid email, and password (4+ chars) are required.' });
  }
  const result = await db.addHardwareMember(name, email, password);
  if (!result.ok) {
    return res.status(400).json({ error: result.reason });
  }
  io.to('hardware').emit('hw:members_updated', { members: result.members });
  return res.json(result);
});

app.put('/api/admin/hardware-members/:memberId/password', authMiddleware('admin'), requireMasterAdmin, async (req, res) => {
  const result = await db.updateStaffMemberPassword('hardware_members', Number(req.params.memberId), req.body?.password);
  if (!result.ok) return res.status(400).json({ error: result.reason });
  return res.json({ ok: true });
});

app.delete('/api/admin/hardware-members/:memberId', authMiddleware('admin'), requireMasterAdmin, async (req, res) => {
  const result = await db.removeHardwareMember(req.params.memberId);
  if (!result.ok) {
    return res.status(400).json({ error: result.reason });
  }
  io.to('hardware').emit('hw:members_updated', { members: result.members });
  return res.json(result);
});

app.put('/api/admin/conversations/:userId/assign', authMiddleware(['admin', 'support']), async (req, res) => {
  const userId = Number(req.params.userId);
  const assignedTo = String(req.body?.assignedTo || '').trim();
  const result = await db.assignConversation(userId, assignedTo);
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('admins').emit('admin:conversation_assigned', {
    userId: result.userId,
    assignedTo: result.assignedTo,
  });
  io.to('admins').emit('admin:team_members_updated', { members: await db.getTeamMembers() });
  return res.json(result);
});

app.put('/api/admin/conversations/:userId/status', authMiddleware(['admin', 'support']), async (req, res) => {
  const userId = Number(req.params.userId);
  const status = String(req.body?.status || 'open').trim().toLowerCase();
  const note = String(req.body?.note || '').trim();
  const result = await db.updateConversationStatus(userId, status, note);
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('admins').emit('admin:conversation_status', {
    userId: result.userId,
    chatStatus: result.chatStatus,
  });
  return res.json(result);
});

app.put('/api/admin/conversations/:userId/query', authMiddleware(['admin', 'support']), async (req, res) => {
  const userId = Number(req.params.userId);
  const queryText = String(req.body?.query || '').trim();
  const actorName = req.auth?.role === 'support' ? req.auth.name : 'Admin';
  const result = await db.updateCustomerQuery(userId, queryText, actorName);
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('admins').emit('admin:conversation_query', {
    userId: result.userId,
    customerQuery: result.customerQuery,
  });
  return res.json(result);
});

app.put('/api/admin/conversations/:userId/escalate', authMiddleware(['admin', 'support']), async (req, res) => {
  const userId = Number(req.params.userId);
  const escalated = Boolean(req.body?.escalated);
  const note = String(req.body?.note || '').trim();
  const assignedDev = String(req.body?.assignedDev || '').trim();
  const escalatedBy = req.auth?.isMasterAdmin === false ? req.auth.name : '';
  const result = await db.escalateConversationToDev(userId, escalated, note, assignedDev, escalatedBy);
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('admins').emit('admin:conversation_escalated', result);
  if (escalated) {
    const devConvs = await db.getConversationsForDeveloper();
    const conv = devConvs.find((c) => c.user_id === userId);
    io.to('developers').emit('dev:chat_escalated', { conversation: conv });
  } else {
    io.to('developers').emit('dev:chat_removed', { userId });
  }
  return res.json(result);
});

app.put('/api/admin/conversations/:userId/hardware', authMiddleware(['admin', 'support']), async (req, res) => {
  const userId = Number(req.params.userId);
  const escalated = Boolean(req.body?.escalated);
  const note = String(req.body?.note || '').trim();
  const assignedHw = String(req.body?.assignedHw || '').trim();
  const escalatedBy = req.auth?.role === 'support' ? req.auth.name : (req.auth?.isMasterAdmin ? 'Admin' : '');
  const result = await db.escalateConversationToHardware(userId, escalated, note, escalatedBy, assignedHw);
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('admins').emit('admin:conversation_hardware', result);
  if (escalated) {
    const hwConvs = await db.getConversationsForHardware();
    const conv = hwConvs.find((c) => c.user_id === userId);
    io.to('hardware').emit('hw:chat_escalated', { conversation: conv });
  } else {
    io.to('hardware').emit('hw:chat_removed', { userId });
  }
  return res.json(result);
});

app.put('/api/admin/conversations/:userId/escalate-admin', authMiddleware(['admin', 'support']), async (req, res) => {
  const userId = Number(req.params.userId);
  const escalated = Boolean(req.body?.escalated);
  const note = String(req.body?.note || '').trim();
  const escalatedBy = req.auth?.role === 'support' ? req.auth.name : (req.auth?.isMasterAdmin ? 'Admin' : '');
  const result = await db.escalateConversationToAdmin(userId, escalated, note, escalatedBy);
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('admins').emit('admin:conversation_admin', result);
  if (escalated) {
    io.to('admins').emit('admin:admin_request_alert', {
      userId,
      customerName: result.customerName,
      shopName: result.shopName,
      note: result.adminNote,
      escalatedBy: result.adminEscalatedBy,
    });
  }
  return res.json(result);
});

app.put('/api/admin/conversations/:userId/admin-done', authMiddleware('admin'), async (req, res) => {
  const userId = Number(req.params.userId);
  const note = String(req.body?.note || '').trim();
  const result = await db.completeAdminEscalation(userId, note, 'Admin');
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('admins').emit('admin:conversation_admin', {
    userId,
    escalatedToAdmin: 0,
    adminNote: '',
    adminDoneNote: result.note,
  });
  io.to('admins').emit('admin:admin_done_alert', {
    userId,
    customerName: result.customerName,
    shopName: result.shopName,
    note: result.note,
    actorName: result.actorName,
  });
  return res.json(result);
});

// --- Developer Escalation API ---
app.get('/api/developer/conversations', authMiddleware('developer'), async (req, res) => {
  let list = await db.getConversationsForDeveloper();
  if (!req.auth.isMasterDev && req.auth.name) {
    const myName = String(req.auth.name).toLowerCase();
    list = list.filter((c) => !c.assigned_dev || String(c.assigned_dev).toLowerCase() === myName);
  }
  const conversations = list.map((conv) => ({
    ...conv,
    online: onlineUsers.has(conv.user_id),
  }));
  return res.json({ conversations });
});

app.get('/api/developer/conversations/:userId/messages', authMiddleware('developer'), async (req, res) => {
  const userId = Number(req.params.userId);
  const user = await db.getUserById(userId);
  if (!user || Number(user.escalated_to_dev) !== 1) {
    return res.status(404).json({ error: 'Escalated conversation not found' });
  }
  const messages = await db.getMessagesForUser(userId);
  return res.json({
    user: { ...user, online: onlineUsers.has(userId) },
    messages,
  });
});

app.put('/api/developer/conversations/:userId/resolve', authMiddleware('developer'), async (req, res) => {
  const userId = Number(req.params.userId);
  const note = String(req.body?.note || '').trim() || 'Fixed by Developer';
  const actorName = !req.auth.isMasterDev && req.auth.name ? req.auth.name : '';
  const doneRes = await db.completeDeveloperEscalation(userId, note, actorName);
  if (!doneRes.ok) {
    return res.status(404).json({ error: doneRes.reason });
  }
  io.to('admins').emit('admin:conversation_status', { userId, chatStatus: 'pending' });
  io.to('admins').emit('admin:conversation_escalated', {
    userId,
    escalatedToDev: 0,
    escalationNote: '',
    devDoneNote: doneRes.note,
  });
  io.to('admins').emit('admin:dev_completed', {
    userId,
    note: doneRes.note,
    actorName: doneRes.actorName,
  });
  io.to('developers').emit('dev:chat_removed', { userId });
  return res.json({ ok: true, userId, note: doneRes.note });
});

app.get('/api/developer/members', authMiddleware('developer'), async (_req, res) => {
  return res.json({ members: await db.getDeveloperMembers() });
});

app.post('/api/developer/members', authMiddleware('developer'), (_req, res) => {
  return res.status(403).json({ error: 'Only Master Admin can add developers.' });
});

app.delete('/api/developer/members/:memberId', authMiddleware('developer'), (_req, res) => {
  return res.status(403).json({ error: 'Only Master Admin can remove developers.' });
});

app.put('/api/developer/conversations/:userId/assign', authMiddleware('developer'), async (req, res) => {
  const userId = Number(req.params.userId);
  const assignedDev = String(req.body?.assignedDev || '').trim();
  const existingUser = await db.getUserById(userId);
  const result = await db.assignDeveloperConversation(userId, assignedDev);
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('developers').emit('dev:chat_assigned', {
    userId: result.userId,
    assignedDev: result.assignedDev,
  });
  io.to('admins').emit('admin:conversation_escalated', {
    userId: result.userId,
    escalatedToDev: Number(existingUser?.escalated_to_dev || 1),
    escalationNote: existingUser?.escalation_note || '',
    assignedDev: result.assignedDev,
  });
  io.to('developers').emit('dev:members_updated', { members: await db.getDeveloperMembers() });
  return res.json(result);
});

app.put('/api/developer/conversations/:userId/request-reassign', authMiddleware('developer'), async (req, res) => {
  const userId = Number(req.params.userId);
  const reason = String(req.body?.reason || '').trim();
  const devName = req.auth?.name || 'Developer';
  const existingUser = await db.getUserById(userId);
  if (!existingUser) {
    return res.status(404).json({ error: 'Conversation not found' });
  }
  const result = await db.assignDeveloperConversation(userId, '');
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  await db.logActivity({
    userId,
    customerName: existingUser.name,
    shopName: existingUser.shop_name,
    eventType: 'escalated',
    actorName: devName,
    details: `${devName} is busy — requested Support to reassign another developer${reason ? ` (${reason})` : ''}`,
  });
  io.to('developers').emit('dev:chat_assigned', {
    userId,
    assignedDev: '',
  });
  io.to('admins').emit('admin:conversation_escalated', {
    userId,
    escalatedToDev: 1,
    escalationNote: existingUser.escalation_note || '',
    assignedDev: '',
  });
  io.to('admins').emit('admin:dev_reassign_request', {
    userId,
    customerName: existingUser.name,
    shopName: existingUser.shop_name,
    developerName: devName,
    reason,
  });
  return res.json({ ok: true, userId, developerName: devName });
});

app.get('/api/developer/activity', authMiddleware('developer'), async (req, res) => {
  const userId = req.query.userId ? Number(req.query.userId) : null;
  const limit = req.query.limit ? Number(req.query.limit) : 200;
  const logs = await db.getActivityLogs({ userId, limit });
  return res.json({ logs });
});

app.get('/api/history', authMiddleware(['admin', 'support', 'developer', 'hardware']), async (req, res) => {
  const fromIso = String(req.query.fromIso || '').trim();
  const toIso = String(req.query.toIso || '').trim();
  const tzOffsetMinutes = req.query.tzOffset !== undefined ? Number(req.query.tzOffset) : 330;
  const rows = await db.getOverallHistory({
    fromIso,
    toIso,
    tzOffsetMinutes: Number.isFinite(tzOffsetMinutes) ? tzOffsetMinutes : 330,
  });
  return res.json({ rows });
});

app.get('/api/history/members', authMiddleware(['admin', 'support', 'developer', 'hardware']), async (_req, res) => {
  const [supportMembers, developerMembers, hardwareMembers] = await Promise.all([
    db.getTeamMembers(),
    db.getDeveloperMembers(),
    db.getHardwareMembers(),
  ]);
  return res.json({ supportMembers, developerMembers, hardwareMembers });
});

app.get('/api/history/dashboard', authMiddleware(['admin', 'support', 'developer', 'hardware']), async (req, res) => {
  const period = String(req.query.period || 'overall').trim().toLowerCase();
  const stats = await db.getDashboardStats({ period });
  return res.json(stats);
});

app.post('/api/chat/feedback', authMiddleware('user'), async (req, res) => {
  const userId = req.auth.userId;
  const rating = Number(req.body?.rating || 5);
  const quickTags = String(req.body?.quickTags || '').trim();
  const comment = String(req.body?.comment || '').trim();
  const result = await db.saveFeedback({ userId, rating, quickTags, comment });
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  const starsText = '★'.repeat(result.feedback.rating) + '☆'.repeat(5 - result.feedback.rating);
  const summaryBody = `⭐ Service Rating: ${starsText} (${result.feedback.rating}/5)${quickTags ? ` • ${quickTags}` : ''}${comment ? `\n"${comment}"` : ''}`;
  const msg = await db.addMessage(userId, 'user', summaryBody, 'sent', null, '');
  io.to(`user:${userId}`).emit('chat:new_message', msg);
  io.to('admins').emit('admin:new_user_message', { userId, message: msg });
  io.to('admins').emit('admin:feedback_received', { feedback: result.feedback });
  return res.json({ ok: true, feedback: result.feedback, message: msg });
});

app.put('/api/history/:userId', authMiddleware(['admin', 'support']), async (req, res) => {
  const userId = Number(req.params.userId);
  const actorName = req.auth?.role === 'support' ? req.auth.name : 'Admin';
  const result = await db.updateHistoryRow(userId, {
    customerQuery: req.body?.customerQuery ?? '',
    assignedTo: req.body?.assignedTo ?? '',
    assignedDev: req.body?.assignedDev ?? '',
    assignedHw: req.body?.assignedHw ?? '',
    chatStatus: req.body?.chatStatus ?? 'open',
    historyNote: req.body?.historyNote ?? '',
    actorName,
  });
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('admins').emit('admin:conversation_status', {
    userId,
    chatStatus: String(req.body?.chatStatus || 'open').toLowerCase(),
  });
  io.to('admins').emit('admin:conversation_assigned', {
    userId,
    assignedTo: String(req.body?.assignedTo || '').trim(),
  });
  io.to('admins').emit('admin:conversation_query', {
    userId,
    customerQuery: String(req.body?.customerQuery || '').trim(),
  });
  return res.json(result);
});

// --- Follow-up Reminders / Alarm API ---
app.get('/api/reminders', authMiddleware(['admin', 'support', 'developer', 'hardware']), async (req, res) => {
  const ownerKey = `${req.auth?.role || 'support'}:${String(req.auth?.name || '').trim().toLowerCase()}`;
  const reminders = await db.getReminders(ownerKey);
  return res.json({ reminders });
});

app.post('/api/reminders', authMiddleware(['admin', 'support', 'developer', 'hardware']), async (req, res) => {
  const userId = Number(req.body?.userId);
  const remindAt = String(req.body?.remindAt || '').trim();
  const note = String(req.body?.note || '').trim();
  const role = req.auth?.role || 'support';
  const createdBy = req.auth?.name || (role === 'admin' ? 'Admin' : 'Support Team');
  const ownerKey = `${role}:${String(createdBy).trim().toLowerCase()}`;
  const result = await db.createReminder({ userId, remindAt, note, createdBy, role, ownerKey });
  if (!result.ok) {
    return res.status(400).json({ error: result.reason });
  }
  io.to('admins').to('developers').to('hardware').emit('reminders:updated', { reminder: result.reminder });
  return res.json(result);
});

app.put('/api/reminders/:id/done', authMiddleware(['admin', 'support', 'developer', 'hardware']), async (req, res) => {
  const ownerKey = `${req.auth?.role || 'support'}:${String(req.auth?.name || '').trim().toLowerCase()}`;
  const result = await db.markReminderDone(Number(req.params.id), ownerKey);
  io.to('admins').to('developers').to('hardware').emit('reminders:updated', { id: result.id });
  return res.json(result);
});

app.delete('/api/reminders/:id', authMiddleware(['admin', 'support', 'developer', 'hardware']), async (req, res) => {
  const ownerKey = `${req.auth?.role || 'support'}:${String(req.auth?.name || '').trim().toLowerCase()}`;
  const result = await db.deleteReminder(Number(req.params.id), ownerKey);
  io.to('admins').to('developers').to('hardware').emit('reminders:updated', { id: result.id });
  return res.json(result);
});

const DEFAULT_SHEET_WEBHOOK = 'https://script.google.com/macros/s/AKfycbyR3FAbw4eTeayYwGd3Ad9_aKwbfzF8ILJhCbpcLjzVna_Iivymcxc7GQMXH-gruomf/exec';

app.post('/api/history/sync-sheet', authMiddleware(['admin', 'support', 'developer', 'hardware']), async (req, res) => {
  const targetUrl = String(req.body?.webhookUrl || process.env.GOOGLE_SHEET_WEBHOOK_URL || DEFAULT_SHEET_WEBHOOK).trim();
  if (!targetUrl || !/^https:\/\/script\.google\.com\/macros\//i.test(targetUrl)) {
    return res.status(400).json({
      needsSetup: true,
      error: 'Please configure your Google Apps Script Web App URL for the Google Sheet.',
    });
  }
  const headers = Array.isArray(req.body?.headers) ? req.body.headers : [];
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  const mode = String(req.body?.mode || 'upsert_date').trim();
  const targetDate = String(req.body?.targetDate || '').trim();
  try {
    const resp = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sheetId: '17VVfgPIqFk0x8No7nOdTgMhc88QLE1MYBIG-tgLhtn4',
        headers,
        rows,
        mode,
        targetDate,
      }),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      return res.status(502).json({ error: `Google Sheet responded with HTTP ${resp.status}: ${txt.slice(0, 140)}` });
    }
    return res.json({ ok: true, count: rows.length });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'Failed to reach Google Sheet webhook' });
  }
});

// --- Hardware & Field Service API ---
app.get('/api/hardware/conversations', authMiddleware('hardware'), async (req, res) => {
  let list = await db.getConversationsForHardware();
  if (req.auth?.name) {
    const myName = String(req.auth.name).toLowerCase();
    list = list.filter((c) => !c.assigned_hw || String(c.assigned_hw).toLowerCase() === myName);
  }
  const conversations = list.map((conv) => ({
    ...conv,
    online: onlineUsers.has(conv.user_id),
  }));
  return res.json({ conversations });
});

app.get('/api/hardware/activity', authMiddleware('hardware'), async (req, res) => {
  const userId = req.query.userId ? Number(req.query.userId) : null;
  const limit = req.query.limit ? Number(req.query.limit) : 200;
  const logs = await db.getActivityLogs({ userId, limit });
  return res.json({ logs });
});

app.get('/api/hardware/conversations/:userId/messages', authMiddleware('hardware'), async (req, res) => {
  const userId = Number(req.params.userId);
  const user = await db.getUserById(userId);
  if (!user || Number(user.escalated_to_hw) !== 1) {
    return res.status(404).json({ error: 'Hardware & Field request not found' });
  }
  const messages = await db.getMessagesForUser(userId);
  return res.json({
    user: { ...user, online: onlineUsers.has(userId) },
    messages,
  });
});

app.put('/api/hardware/conversations/:userId/assign', authMiddleware('hardware'), async (req, res) => {
  const userId = Number(req.params.userId);
  const assignedHw = String(req.body?.assignedHw || '').trim();
  const existingUser = await db.getUserById(userId);
  const result = await db.assignHardwareConversation(userId, assignedHw);
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  io.to('hardware').emit('hw:chat_assigned', {
    userId: result.userId,
    assignedHw: result.assignedHw,
  });
  io.to('admins').emit('admin:conversation_hardware', {
    userId: result.userId,
    escalatedToHw: Number(existingUser?.escalated_to_hw || 1),
    hwNote: existingUser?.hw_note || '',
    assignedHw: result.assignedHw,
  });
  io.to('hardware').emit('hw:members_updated', { members: await db.getHardwareMembers() });
  return res.json(result);
});

app.put('/api/hardware/conversations/:userId/request-reassign', authMiddleware('hardware'), async (req, res) => {
  const userId = Number(req.params.userId);
  const reason = String(req.body?.reason || '').trim();
  const hwName = req.auth?.name || 'Field Service';
  const existingUser = await db.getUserById(userId);
  if (!existingUser) {
    return res.status(404).json({ error: 'Conversation not found' });
  }
  const result = await db.assignHardwareConversation(userId, '');
  if (!result.ok) {
    return res.status(404).json({ error: result.reason });
  }
  await db.logActivity({
    userId,
    customerName: existingUser.name,
    shopName: existingUser.shop_name,
    eventType: 'hardware',
    actorName: hwName,
    details: `${hwName} is busy — requested Support to reassign another field technician${reason ? ` (${reason})` : ''}`,
  });
  io.to('hardware').emit('hw:chat_assigned', {
    userId,
    assignedHw: '',
  });
  io.to('admins').emit('admin:conversation_hardware', {
    userId,
    escalatedToHw: 1,
    hwNote: existingUser.hw_note || '',
    assignedHw: '',
  });
  io.to('admins').emit('admin:hw_reassign_request', {
    userId,
    customerName: existingUser.name,
    shopName: existingUser.shop_name,
    techName: hwName,
    reason,
  });
  return res.json({ ok: true, userId, techName: hwName });
});

app.put('/api/hardware/conversations/:userId/resolve', authMiddleware('hardware'), async (req, res) => {
  const userId = Number(req.params.userId);
  const note = String(req.body?.note || '').trim() || 'Completed by Field Service';
  const actorName = req.auth?.name || '';
  const doneRes = await db.completeHardwareEscalation(userId, note, actorName);
  if (!doneRes.ok) {
    return res.status(404).json({ error: doneRes.reason });
  }
  io.to('admins').emit('admin:conversation_status', { userId, chatStatus: 'pending' });
  io.to('admins').emit('admin:conversation_hardware', {
    userId,
    escalatedToHw: 0,
    hwNote: '',
    hwDoneNote: doneRes.note,
  });
  io.to('admins').emit('admin:hw_completed', {
    userId,
    note: doneRes.note,
    actorName: doneRes.actorName,
  });
  io.to('hardware').emit('hw:chat_removed', { userId });
  return res.json({ ok: true, userId, note: doneRes.note });
});

app.get('/api/hardware/members', authMiddleware('hardware'), async (_req, res) => {
  return res.json({ members: await db.getHardwareMembers() });
});

// --- Socket.IO Real-time Messaging ---
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    socket.auth = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return next(new Error('Invalid token'));
  }
});

function parseSocketAttachment(payload) {
  if (payload?.file_url) {
    return {
      msg_type: payload.msg_type || 'file',
      file_url: String(payload.file_url),
      file_name: String(payload.file_name || 'file'),
      file_mime: String(payload.file_mime || ''),
    };
  }
  if (payload?.msg_type === 'request' || payload?.msg_type === 'feedback_request' || payload?.msg_type === 'location_request' || payload?.msg_type === 'location') {
    return {
      msg_type: payload.msg_type,
      file_url: String(payload.file_url || ''),
      file_name: String(payload.file_name || payload.msg_type),
      file_mime: '',
    };
  }
  return null;
}

function parseReplyTo(payload) {
  const reply = payload?.reply_to;
  if (!reply || !reply.body) return null;
  return {
    id: Number(reply.id) || null,
    sender: String(reply.sender || '').slice(0, 120),
    body: String(reply.body || '').slice(0, 500),
  };
}

const activeScreenShares = new Map();

io.on('connection', async (socket) => {
  const { role } = socket.auth;
  socket.join('team:notifications');
  db.getTeamNotifications().then((items) => {
    socket.emit('team:notifications:history', items);
  }).catch(() => {});

  socket.on('team:notification:create', async (payload, ack) => {
    if (role === 'user') {
      ack?.({ ok: false, error: 'Customer accounts can only receive notifications.' });
      return;
    }
    const title = String(payload?.title || '').trim().slice(0, 80);
    const message = String(payload?.message || '').trim().slice(0, 400);
    const fileUrl = String(payload?.file_url || '').trim();
    const fileName = String(payload?.file_name || '').trim().slice(0, 180);
    const fileMime = String(payload?.file_mime || '').trim().slice(0, 120);
    if (!title || !message) {
      ack?.({ ok: false, error: 'Notification title and message are required.' });
      return;
    }
    const senderName = socket.auth.name || (role === 'admin' ? 'Admin' : 'Team');
    const saved = await db.createTeamNotification({
      title,
      message,
      senderName,
      senderRole: role,
      fileUrl: fileUrl || '',
      fileName: fileUrl ? (fileName || 'Attached file') : '',
      fileMime: fileUrl ? fileMime : '',
    });
    const notification = {
      id: saved.id,
      title: saved.title,
      message: saved.message,
      senderName: saved.sender_name,
      senderRole: saved.sender_role,
      createdAt: saved.created_at,
      fileUrl: saved.file_url || '',
      fileName: saved.file_name || '',
      fileMime: saved.file_mime || '',
    };
    io.to('team:notifications').emit('team:notification', notification);
    ack?.({ ok: true, notification });
  });

  if (role === 'user') {
    const userId = socket.auth.userId;
    const user = await db.getUserById(userId);
    if (!user) {
      socket.disconnect(true);
      return;
    }

    socket.join(`user:${userId}`);
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);
    await db.updateUserLastSeen(userId);

    // Notify admins that user is online
    io.to('admins').emit('user:presence', { userId, online: true });
    if (Number(user.escalated_to_dev) === 1) {
      io.to('developers').emit('user:presence', { userId, online: true });
    }
    socket.emit('admin:presence', { online: onlineAdmins.size > 0 });

    socket.on('user:send_message', async (payload, ack) => {
      try {
        const body = String(payload?.body || '').trim();
        const attachment = parseSocketAttachment(payload);
        const replyTo = parseReplyTo(payload);

        if (!body && !attachment) return ack?.({ ok: false, error: 'Empty message' });

        const status = onlineAdmins.size > 0 ? 'delivered' : 'sent';
        const message = await db.addMessage(userId, 'user', body, status, attachment, '', replyTo);
        await db.updateUserLastSeen(userId);
        const reopenRes = await db.reopenResolvedConversationIfNeeded(userId);
        const latestUser = reopenRes.user || (await db.getUserById(userId)) || user;

        // Emit strictly to this user's private room and to admins (never to other users)
        io.to(`user:${userId}`).emit('chat:new_message', message);
        io.to('admins').emit('admin:new_user_message', {
          user: {
            id: latestUser.id,
            email: latestUser.email,
            name: latestUser.name,
            phone: latestUser.phone,
            shop_name: latestUser.shop_name,
            assigned_to: latestUser.assigned_to || '',
            chat_status: latestUser.chat_status || 'open',
            avatar_url: latestUser.avatar_url || '',
            location: latestUser.location || '',
            online: true,
          },
          message,
        });
        if (reopenRes.reopened) {
          io.to('admins').emit('admin:conversation_status', { userId, chatStatus: 'pending' });
          io.to('admins').emit('admin:conversation_assigned', { userId, assignedTo: '' });
        }
        if (Number(latestUser?.escalated_to_dev) === 1) {
          io.to('developers').emit('dev:new_user_message', { userId, message });
        }
        if (Number(latestUser?.escalated_to_hw) === 1) {
          io.to('hardware').emit('hw:new_user_message', { userId, message });
        }

        sendWebPush('admin', null, {
          title: `${user.name}${user.shop_name ? ` (${user.shop_name})` : ''}`,
          body: body || attachment?.file_name || 'New message',
          url: '/admin',
          tag: `dikshi-user-${user.id}`,
        });

        ack?.({ ok: true, message });
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });

    socket.on('message:delete_everyone', async (payload, ack) => {
      const result = await db.deleteMessageForEveryone(payload?.messageId, 'user', userId);
      if (!result.ok) return ack?.(result);

      removeUploadedFile(result.oldFileUrl);
      io.to(`user:${userId}`).emit('message:deleted', result.message);
      io.to('admins').emit('message:deleted', result.message);
      ack?.({ ok: true, message: result.message });
    });

    socket.on('user:typing', (payload) => {
      io.to('admins').emit('user:typing', {
        userId,
        isTyping: Boolean(payload?.isTyping),
      });
    });

    socket.on('user:mark_read', async () => {
      const changed = await db.markMessagesRead(userId, 'user');
      if (changed > 0) {
        io.to('admins').emit('messages:read_ack', { userId, by: 'user' });
      }
    });

    socket.on('screenshare:start', async () => {
      try {
        const status = onlineAdmins.size > 0 ? 'delivered' : 'sent';
        const message = await db.addMessage(
          userId,
          'user',
          'Started live screen sharing',
          status,
          { msg_type: 'screenshare', file_url: '', file_name: 'screenshare', file_mime: '' },
          ''
        );
        await db.updateUserLastSeen(userId);
        const latestUser = (await db.getUserById(userId)) || user;
        activeScreenShares.set(userId, {
          socketId: socket.id,
          messageId: message.id,
          userName: latestUser.name || 'Customer',
          shopName: latestUser.shop_name || '',
        });
        io.to('admins').to('developers').to('hardware').emit('screenshare:started', {
          userId,
          messageId: message.id,
          userName: latestUser.name || 'Customer',
          shopName: latestUser.shop_name || '',
        });
        io.to(`user:${userId}`).emit('chat:new_message', message);
        io.to('admins').emit('admin:new_user_message', {
          user: {
            id: latestUser.id,
            email: latestUser.email,
            name: latestUser.name,
            phone: latestUser.phone,
            shop_name: latestUser.shop_name,
            assigned_to: latestUser.assigned_to || '',
            chat_status: latestUser.chat_status || 'open',
            avatar_url: latestUser.avatar_url || '',
            location: latestUser.location || '',
            online: true,
          },
          message,
        });
        if (Number(latestUser?.escalated_to_dev) === 1) {
          io.to('developers').emit('dev:new_user_message', { userId, message });
        }
        if (Number(latestUser?.escalated_to_hw) === 1) {
          io.to('hardware').emit('hw:new_user_message', { userId, message });
        }
      } catch {}
    });

    socket.on('screenshare:stop', () => {
      if (activeScreenShares.get(userId)?.socketId === socket.id) {
        activeScreenShares.delete(userId);
        io.to('admins').to('developers').to('hardware').emit('screenshare:stopped', { userId });
      }
    });

    socket.on('screenshare:offer', ({ viewerSocketId, sdp } = {}) => {
      if (viewerSocketId && sdp) {
        io.to(String(viewerSocketId)).emit('screenshare:offer', { userId, sdp });
      }
    });

    socket.on('screenshare:ice', ({ targetSocketId, candidate } = {}) => {
      if (targetSocketId && candidate) {
        io.to(String(targetSocketId)).emit('screenshare:ice', { userId, candidate });
      }
    });

    socket.on('disconnect', async () => {
      if (activeScreenShares.get(userId)?.socketId === socket.id) {
        activeScreenShares.delete(userId);
        io.to('admins').to('developers').to('hardware').emit('screenshare:stopped', { userId });
      }
      const set = onlineUsers.get(userId);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) {
          onlineUsers.delete(userId);
          await db.updateUserLastSeen(userId);
          io.to('admins').emit('user:presence', { userId, online: false });
        }
      }
    });
  } else if (role === 'admin' || role === 'support') {
    socket.join('admins');
    onlineAdmins.add(socket.id);
    io.emit('admin:presence', { online: true });

    socket.on('admin:send_message', async (payload, ack) => {
      try {
        const userId = Number(payload?.userId);
        const body = String(payload?.body || '').trim();
        const attachment = parseSocketAttachment(payload);
        const replyTo = parseReplyTo(payload);

        if (!userId || (!body && !attachment)) {
          return ack?.({ ok: false, error: 'Target userId and message or attachment are required' });
        }

        const targetUser = await db.getUserById(userId);
        if (!targetUser) {
          return ack?.({ ok: false, error: 'Target user not found' });
        }

        const userOnline = onlineUsers.has(userId);
        const status = userOnline ? 'delivered' : 'sent';
        const senderName = socket.auth.role === 'support'
          ? (socket.auth.name || 'Support Team')
          : 'Admin';
        const message = await db.addMessage(userId, 'admin', body, status, attachment, senderName, replyTo);

        // Strictly 1-on-1: send only to that specific user's room & admin room
        const customerRoleLabel = socket.auth.role === 'support' ? 'Support Team' : 'Admin';
        io.to(`user:${userId}`).emit('chat:new_message', { ...message, sender_name: customerRoleLabel });
        io.to('admins').emit('admin:message_sent', { userId, message });
        if (Number(targetUser.escalated_to_dev) === 1) {
          io.to('developers').emit('dev:message_sent', { userId, message });
        }
        if (Number(targetUser.escalated_to_hw) === 1) {
          io.to('hardware').emit('hw:message_sent', { userId, message });
        }
        io.to('admins').emit('admin:team_members_updated', { members: await db.getTeamMembers() });

        const preview = body || `[${attachment?.msg_type || 'file'}] ${attachment?.file_name || ''}`.trim();
        await db.logActivity({
          userId,
          customerName: targetUser.name,
          shopName: targetUser.shop_name,
          eventType: 'replied',
          actorName: senderName,
          details: `Replied: "${preview.slice(0, 70)}${preview.length > 70 ? '...' : ''}"`,
        });
        sendWebPush('user', userId, {
          title: 'Dikshi Support Team',
          body: preview || 'New reply from Support Team',
          url: '/chat',
          tag: 'dikshi-support-reply',
        });

        if (!userOnline) {
          mailer.sendAdminReplyNotification(targetUser.email, targetUser.name, preview);
        }

        ack?.({ ok: true, message });
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });

    socket.on('message:delete_everyone', async (payload, ack) => {
      const result = await db.deleteMessageForEveryone(payload?.messageId, 'admin');
      if (!result.ok) return ack?.(result);

      removeUploadedFile(result.oldFileUrl);
      io.to(`user:${result.message.user_id}`).emit('message:deleted', result.message);
      io.to('admins').emit('message:deleted', result.message);
      ack?.({ ok: true, message: result.message });
    });

    socket.on('admin:typing', (payload) => {
      const userId = Number(payload?.userId);
      if (!userId) return;
      io.to(`user:${userId}`).emit('admin:typing', {
        isTyping: Boolean(payload?.isTyping),
      });
    });

    socket.on('admin:mark_read', async (payload) => {
      const userId = Number(payload?.userId);
      if (!userId) return;
      const changed = await db.markMessagesRead(userId, 'admin');
      if (changed > 0) {
        io.to(`user:${userId}`).emit('messages:read_ack', { by: 'admin' });
      }
    });

    socket.on('disconnect', () => {
      onlineAdmins.delete(socket.id);
      if (onlineAdmins.size === 0) {
        io.emit('admin:presence', { online: false });
      }
    });
  } else if (role === 'developer') {
    socket.join('developers');
    socket.on('dev:send_message', async (payload, ack) => {
      try {
        const userId = Number(payload?.userId);
        const body = String(payload?.body || '').trim();
        const attachment = parseSocketAttachment(payload);
        const replyTo = parseReplyTo(payload);
        if (!userId || (!body && !attachment)) {
          return ack?.({ ok: false, error: 'Target userId and message or attachment are required' });
        }
        const targetUser = await db.getUserById(userId);
        if (!targetUser) {
          return ack?.({ ok: false, error: 'Target user not found' });
        }
        const userOnline = onlineUsers.has(userId);
        const status = userOnline ? 'delivered' : 'sent';
        const senderName = !socket.auth.isMasterDev && socket.auth.name
          ? socket.auth.name
          : (targetUser.assigned_dev || DEVELOPER_NAME);
        const message = await db.addMessage(userId, 'admin', body, status, attachment, senderName, replyTo);

        io.to(`user:${userId}`).emit('chat:new_message', { ...message, sender_name: 'Developer' });
        io.to('admins').emit('admin:message_sent', { userId, message });
        io.to('developers').emit('dev:message_sent', { userId, message });
        if (Number(targetUser.escalated_to_hw) === 1) {
          io.to('hardware').emit('hw:message_sent', { userId, message });
        }
        io.to('developers').emit('dev:members_updated', { members: await db.getDeveloperMembers() });

        const preview = body || `[${attachment?.msg_type || 'file'}] ${attachment?.file_name || ''}`.trim();
        await db.logActivity({
          userId,
          customerName: targetUser.name,
          shopName: targetUser.shop_name,
          eventType: 'replied',
          actorName: senderName,
          details: `Replied: "${preview.slice(0, 70)}${preview.length > 70 ? '...' : ''}"`,
        });
        sendWebPush('user', userId, {
          title: 'Dikshi Developer Support',
          body: preview || 'New reply from Developer',
          url: '/chat',
          tag: 'dikshi-support-reply',
        });

        ack?.({ ok: true, message });
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });
  } else if (role === 'hardware') {
    socket.join('hardware');
    socket.on('hw:send_message', async (payload, ack) => {
      try {
        const userId = Number(payload?.userId);
        const body = String(payload?.body || '').trim();
        const attachment = parseSocketAttachment(payload);
        const replyTo = parseReplyTo(payload);
        if (!userId || (!body && !attachment)) {
          return ack?.({ ok: false, error: 'Target userId and message or attachment are required' });
        }
        const targetUser = await db.getUserById(userId);
        if (!targetUser) {
          return ack?.({ ok: false, error: 'Target user not found' });
        }
        const userOnline = onlineUsers.has(userId);
        const status = userOnline ? 'delivered' : 'sent';
        const senderName = socket.auth.name || targetUser.assigned_hw || 'Hardware Team';
        const message = await db.addMessage(userId, 'admin', body, status, attachment, senderName, replyTo);

        io.to(`user:${userId}`).emit('chat:new_message', { ...message, sender_name: 'Field Service' });
        io.to('admins').emit('admin:message_sent', { userId, message });
        io.to('hardware').emit('hw:message_sent', { userId, message });
        if (Number(targetUser.escalated_to_dev) === 1) {
          io.to('developers').emit('dev:message_sent', { userId, message });
        }

        const preview = body || `[${attachment?.msg_type || 'file'}] ${attachment?.file_name || ''}`.trim();
        await db.logActivity({
          userId,
          customerName: targetUser.name,
          shopName: targetUser.shop_name,
          eventType: 'replied',
          actorName: senderName,
          details: `Hardware/Field Replied: "${preview.slice(0, 70)}${preview.length > 70 ? '...' : ''}"`,
        });
        sendWebPush('user', userId, {
          title: 'Dikshi Hardware & Field Support',
          body: preview || 'New reply from Hardware & Field Team',
          url: '/chat',
          tag: 'dikshi-support-reply',
        });

        ack?.({ ok: true, message });
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });
  }

  if (role === 'admin' || role === 'support' || role === 'developer' || role === 'hardware') {
    socket.emit(
      'screenshare:active_list',
      Array.from(activeScreenShares.entries()).map(([uid, info]) => ({
        userId: uid,
        messageId: info.messageId,
        userName: info.userName,
        shopName: info.shopName,
      }))
    );

    socket.on('screenshare:request', ({ userId: targetUid } = {}) => {
      const uid = Number(targetUid);
      if (uid) {
        io.to(`user:${uid}`).emit('screenshare:request', {
          viewerSocketId: socket.id,
          viewerName: socket.auth?.name || role,
        });
      }
    });

    socket.on('screenshare:answer', ({ userId: targetUid, sdp } = {}) => {
      const uid = Number(targetUid);
      if (uid && sdp) {
        io.to(`user:${uid}`).emit('screenshare:answer', { viewerSocketId: socket.id, sdp });
      }
    });

    socket.on('screenshare:ice', ({ userId: targetUid, candidate } = {}) => {
      const uid = Number(targetUid);
      if (uid && candidate) {
        io.to(`user:${uid}`).emit('screenshare:ice', { viewerSocketId: socket.id, candidate });
      }
    });
  }
});

async function startServer() {
  await db.initDb();
  await db.ensureAdminProfile(ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME);

  const envPub = process.env.VAPID_PUBLIC_KEY;
  const envPriv = process.env.VAPID_PRIVATE_KEY;
  const vapidKeys = (envPub && envPriv)
    ? { publicKey: envPub, privateKey: envPriv }
    : await db.getOrCreateVapidKeys(() => webpush.generateVAPIDKeys());
  vapidPublicKey = vapidKeys.publicKey;
  webpush.setVapidDetails(`mailto:${ADMIN_EMAIL}`, vapidKeys.publicKey, vapidKeys.privateKey);

  server.listen(PORT, () => {
    console.log(`WhatsApp-style Support Chat running at http://localhost:${PORT} (${db.isPg ? 'PostgreSQL' : 'SQLite'})`);
    console.log(`- Demo Website + Widget: http://localhost:${PORT}/`);
    console.log(`- Fullscreen User Chat : http://localhost:${PORT}/chat`);
    console.log(`- Admin Service Team   : http://localhost:${PORT}/admin`);
  });
}

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err);
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
