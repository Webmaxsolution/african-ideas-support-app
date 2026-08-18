import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { socketHub } from './websocket/socketServer.js';
import { authRouter } from './routes/auth.routes.js';
import { conversationRouter } from './routes/conversation.routes.js';
import { messageRouter } from './routes/message.routes.js';
import { contactRouter } from './routes/contact.routes.js';
import { agentRouter } from './routes/agent.routes.js';
import { ticketRouter } from './routes/ticket.routes.js';
import { quickReplyRouter } from './routes/quickReply.routes.js';
import { broadcastRouter } from './routes/broadcast.routes.js';
import { analyticsRouter } from './routes/analytics.routes.js';
import { activityRouter } from './routes/activity.routes.js';
import { whatsappRouter } from './routes/whatsapp.routes.js';
import { settingsRouter } from './routes/settings.routes.js';
import { SLAService } from './services/sla.service.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logger
app.use((req, res, next) => {
  if (!req.path.startsWith('/ws')) {
    console.log(`[HTTP] ${req.method} ${req.path}`);
  }
  next();
});

// API Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/conversations', conversationRouter);
app.use('/api/v1', messageRouter);
app.use('/api/v1/contacts', contactRouter);
app.use('/api/v1/agents', agentRouter);
app.use('/api/v1/tickets', ticketRouter);
app.use('/api/v1/quick-replies', quickReplyRouter);
app.use('/api/v1/broadcasts', broadcastRouter);
app.use('/api/v1/analytics', analyticsRouter);
app.use('/api/v1/activity-logs', activityRouter);
app.use('/api/v1/whatsapp', whatsappRouter);
app.use('/api/v1/settings', settingsRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'African Ideas Support App',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Initialize WebSockets
socketHub.init(server);

// Background SLA monitor (runs every 30s)
setInterval(() => {
  try {
    SLAService.checkBreaches();
  } catch (err) {
    console.error('[SLA Monitor] Error in periodic check:', err);
  }
}, 30000);

// Production Static Client Serving
const clientDist = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/ws')) {
      res.sendFile(path.resolve(clientDist, 'index.html'));
    }
  });
}

server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(` African Ideas Support App Unified Server Running! `);
  console.log(` HTTP API: http://localhost:${PORT}/api/v1`);
  console.log(` WebSocket: ws://localhost:${PORT}/ws`);
  console.log(` Meta Webhook Endpoint: http://localhost:${PORT}/api/v1/whatsapp/webhook`);
  console.log(`====================================================`);
});
