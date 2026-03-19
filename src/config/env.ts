import dotenv from 'dotenv';
import path from 'path';

// Cargar .env si existe
dotenv.config();

export const config = {
  telegram: {
    token: process.env.TELEGRAM_BOT_TOKEN || '',
    allowedUsers: (process.env.TELEGRAM_ALLOWED_USER_IDS || '').split(',').map(id => id.trim()).filter(id => id !== ''),
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    chatModel: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
    transcriptionModel: process.env.OPENAI_TRANSCRIPTION_MODEL || 'whisper-1',
  },
  db: {
    url: process.env.DATABASE_URL || path.join(process.cwd(), 'data/assistant.db'),
  },
  system: {
    logLevel: process.env.LOG_LEVEL || 'info',
    nodeEnv: process.env.NODE_ENV || 'development',
  }
};

export const validateConfig = () => {
  if (!config.telegram.token) throw new Error('TELEGRAM_BOT_TOKEN es requerido');
  if (config.telegram.allowedUsers.length === 0) console.warn('Advertencia: TELEGRAM_ALLOWED_USER_IDS está vacío. El bot responderá a cualquiera.');
  if (!config.openai.apiKey) throw new Error('OPENAI_API_KEY es requerido');
};
