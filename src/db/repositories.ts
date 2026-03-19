import { db } from './sqlite';

export interface Conversation {
  id: string; // Puede ser string como {chatId}-{userId} o UUID
  user_id: number;
  chat_id: number;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id?: number;
  conversation_id: string;
  role: 'system' | 'user' | 'assistant';
  content: string;
  created_at?: string;
}

export interface Summary {
  id?: number;
  conversation_id: string;
  summary_text: string;
  up_to_message_id: number;
}

export interface Memory {
  id?: number;
  user_id: number;
  content: string;
}

// ---- CONVERSATIONS ----
export const getConversation = (id: string): Conversation | undefined => {
  return db.prepare('SELECT * FROM conversations WHERE id = ?').get(id) as Conversation | undefined;
};

export const createConversation = (id: string, userId: number, chatId: number): void => {
  db.prepare('INSERT INTO conversations (id, user_id, chat_id) VALUES (?, ?, ?)').run(id, userId, chatId);
};

export const updateConversationTimestamp = (id: string): void => {
  db.prepare('UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
};

// ---- MESSAGES ----
export const addMessage = (conversationId: string, role: string, content: string): number => {
  const info = db.prepare('INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)').run(conversationId, role, content);
  return info.lastInsertRowid as number;
};

export const getRecentMessages = (conversationId: string, limit: number): Message[] => {
  return db.prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT ?').all(conversationId, limit).reverse() as Message[];
};

export const getMessagesAfterId = (conversationId: string, afterId: number): Message[] => {
  return db.prepare('SELECT * FROM messages WHERE conversation_id = ? AND id > ? ORDER BY id ASC').all(conversationId, afterId) as Message[];
};

export const countMessagesAfterId = (conversationId: string, afterId: number): number => {
  const result = db.prepare('SELECT COUNT(*) as count FROM messages WHERE conversation_id = ? AND id > ?').get(conversationId, afterId) as { count: number };
  return result.count;
};

// ---- SUMMARIES ----
export const getSummary = (conversationId: string): Summary | undefined => {
  return db.prepare('SELECT * FROM summaries WHERE conversation_id = ?').get(conversationId) as Summary | undefined;
};

export const upsertSummary = (conversationId: string, summaryText: string, upToMessageId: number): void => {
  db.prepare(`
    INSERT INTO summaries (conversation_id, summary_text, up_to_message_id) 
    VALUES (?, ?, ?) 
    ON CONFLICT(conversation_id) DO UPDATE SET 
      summary_text = excluded.summary_text,
      up_to_message_id = excluded.up_to_message_id,
      updated_at = CURRENT_TIMESTAMP
  `).run(conversationId, summaryText, upToMessageId);
};

// ---- MEMORIES ----
export const getUserMemories = (userId: number): Memory[] => {
  return db.prepare('SELECT * FROM memories WHERE user_id = ? ORDER BY id ASC').all(userId) as Memory[];
};

export const addMemory = (userId: number, content: string): void => {
  db.prepare('INSERT INTO memories (user_id, content) VALUES (?, ?)').run(userId, content);
};

export const clearMemories = (userId: number): void => {
  db.prepare('DELETE FROM memories WHERE user_id = ?').run(userId);
};
