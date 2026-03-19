import OpenAI from 'openai';
import { config } from '../config/env';

export const openai = new OpenAI({
  apiKey: config.openai.apiKey,
});

export async function transcribeAudio(buffer: Buffer, filename: string): Promise<string> {
  // OpenAI.toFile is available in the Node SDK for passing buffers
  const file = await OpenAI.toFile(buffer, filename, { type: 'audio/ogg' });
  const transcript = await openai.audio.transcriptions.create({
    file,
    model: config.openai.transcriptionModel,
  });
  return transcript.text;
}

export async function generateChatCompletion(messages: OpenAI.Chat.ChatCompletionMessageParam[], temperature = 0.7): Promise<string> {
  const response = await openai.chat.completions.create({
    model: config.openai.chatModel,
    messages,
    temperature
  });
  return response.choices[0].message.content || '';
}

// Para resumir conversaciones largas (se usará en el módulo de memoria)
export async function summarizeConversation(messagesText: string): Promise<string> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: 'Resume la siguiente conversación conservando los hechos clave, las preferencias del usuario y el contexto general. Debe ser conciso y en el mismo idioma de la interacción.'
    },
    { role: 'user', content: messagesText }
  ];
  return generateChatCompletion(messages, 0.3);
}

// Para extraer recuerdos permanentes (se usará en background)
export async function extractMemories(messagesText: string): Promise<string[]> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: 'Analiza el siguiente texto y extrae hechos importantes y persistentes sobre el usuario (ej: nombre, gustos, ubicación, detalles importantes de su vida). Devuelve CADA HECHO en una lista separada por la barra invertida "|" y nada más. Si no hay nada importante que memorizar, devuelve una cadena vacía.'
    },
    { role: 'user', content: messagesText }
  ];
  const response = await generateChatCompletion(messages, 0.1);
  if (!response.trim()) return [];
  return response.split('|').map(r => r.trim()).filter(r => r.length > 0);
}
