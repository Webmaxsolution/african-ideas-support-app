import { Router } from 'express';
import { db } from '../config/database.js';
import { Message } from '../types/index.js';
import { WhatsAppService } from '../services/whatsapp.service.js';
import { socketHub } from '../websocket/socketServer.js';
import { AuditService } from '../services/audit.service.js';

export const messageRouter = Router();

messageRouter.get('/:conversationId/messages', (req, res) => {
  const { conversationId } = req.params;
  const messages = db.get('messages').filter((m) => m.conversation_id === conversationId);
  messages.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  res.json({ success: true, count: messages.length, messages });
});

// Outgoing message to customer
messageRouter.post('/:conversationId/messages', async (req, res) => {
  const { conversationId } = req.params;
  const { content, sender_id, sender_name, message_type, media_url, media_name } = req.body;

  if (!content && !media_url) {
    return res.status(400).json({ success: false, error: 'Message content or media required' });
  }

  try {
    const message = await WhatsAppService.sendWhatsAppMessage({
      conversation_id: conversationId,
      sender_id: sender_id || 'usr_agt_01',
      sender_name: sender_name || 'Support Agent',
      content: content || 'Media attachment',
      message_type: message_type || (media_url ? 'image' : 'text'),
      media_url,
      media_name,
    });
    res.status(201).json({ success: true, message });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || 'Failed to send message' });
  }
});

// Add Internal Note (Only visible to support agents/managers)
messageRouter.post('/:conversationId/internal-notes', (req, res) => {
  const { conversationId } = req.params;
  const { content, sender_id, sender_name } = req.body;

  if (!content) {
    return res.status(400).json({ success: false, error: 'Note content is required' });
  }

  const messages = db.get('messages');
  const conversations = db.get('conversations');
  const conv = conversations.find((c) => c.id === conversationId);
  if (!conv) return res.status(404).json({ success: false, error: 'Conversation not found' });

  const note: Message = {
    id: `msg_note_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    conversation_id: conversationId,
    sender_type: 'agent',
    sender_id: sender_id || 'usr_agt_01',
    sender_name: sender_name || 'Support Agent',
    message_type: 'internal_note',
    content,
    delivery_status: 'delivered',
    is_internal_note: true,
    created_at: new Date().toISOString(),
  };

  messages.push(note);
  db.set('messages', messages);

  AuditService.log({
    user_id: sender_id,
    user_name: sender_name || 'Agent',
    action: 'ADD_INTERNAL_NOTE',
    entity_type: 'message',
    entity_id: note.id,
    description: `${sender_name || 'Agent'} added internal note to conversation #${conv.id}`,
    metadata: { conversation_id: conv.id },
  });

  socketHub.broadcast('NEW_MESSAGE', { message: note, conversation: conv });
  res.status(201).json({ success: true, message: note });
});
