import { generateChatCompletion, extractMemories, summarizeConversation } from './openai';
import { 
  getConversation, 
  createConversation, 
  addMessage, 
  getMessagesAfterId,
  countMessagesAfterId,
  getSummary,
  upsertSummary,
  getUserMemories,
  addMemory,
  Message,
  updateConversationTimestamp
} from '../db/repositories';
import OpenAI from 'openai';

const RECENT_MESSAGE_THRESHOLD = 15; // Después de estos mensajes, activamos el resumidor
const MAX_RECENT_MESSAGES_TO_SUMMARIZE = 10; // Agrupa estos en el nuevo resumen

export async function processConversation(
  userId: number, 
  chatId: number, 
  text: string
): Promise<string> {
  const conversationId = `${chatId}-${userId}`;

  // 1. Asegurar que la conversación exista
  if (!getConversation(conversationId)) {
    createConversation(conversationId, userId, chatId);
  } else {
    updateConversationTimestamp(conversationId);
  }

  // 2. Guardar mensaje del usuario
  addMessage(conversationId, 'user', text);

  // 3. Obtener contexto
  const systemPrompt = `Eres un asistente personal experto, claro y muy servicial. Tú respondes directamente, sin relleno y aportas valor en cada interacción.`;
  
  const memoriesList = getUserMemories(userId).map(m => `- ${m.content}`).join('\n');
  const memoryPrompt = memoriesList.length > 0 
    ? `\n\nHECHOS RECORDADOS SOBRE EL USUARIO:\n${memoriesList}`
    : '';

  const summary = getSummary(conversationId);
  const summaryPrompt = summary 
    ? `\n\nRESUMEN DE CONVERSACIÓN PREVIA:\n${summary.summary_text}`
    : '';

  const baseContent = `${systemPrompt}${memoryPrompt}${summaryPrompt}`;

  const openAiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: baseContent }
  ];

  // Obtener mensajes recientes (después del último resumen)
  const afterId = summary ? summary.up_to_message_id : 0;
  const recentMessages = getMessagesAfterId(conversationId, afterId);

  // Añadir mensajes recientes al array
  recentMessages.forEach(msg => {
    openAiMessages.push({
      role: msg.role as 'user' | 'assistant',
      content: msg.content
    });
  });

  // 4. Llamar a OpenAI
  const responseText = await generateChatCompletion(openAiMessages);

  // 5. Guardar respuesta del asistente
  const lastAssistantMsgId = addMessage(conversationId, 'assistant', responseText);

  // 6. Tarea en segundo plano: verificar si toca resumir
  const msgCount = countMessagesAfterId(conversationId, afterId);
  if (msgCount > RECENT_MESSAGE_THRESHOLD) {
    // Fire and forget
    runBackgroundMemoryTask(userId, conversationId, afterId).catch(console.error);
  }

  return responseText;
}

async function runBackgroundMemoryTask(userId: number, conversationId: string, afterId: number) {
  console.log(`[Memory Task] Iniciando compresión de contexto para conv ${conversationId}`);
  
  // Obtenemos los mensajes pendientes
  const recentMessages = getMessagesAfterId(conversationId, afterId);
  if (recentMessages.length === 0) return;

  const summary = getSummary(conversationId);
  
  // Formatear viejo resumen y nuevos mensajes
  let textToAnalyze = summary ? `Resumen previo:\n${summary.summary_text}\n\nNuevos mensajes:\n` : `Mensajes:\n`;
  textToAnalyze += recentMessages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');

  // Obtener el ID del último mensaje que se va a resumir
  const lastMessageIdToSummarize = recentMessages[recentMessages.length - 1].id;
  if (!lastMessageIdToSummarize) return;

  try {
    // Tareas en paralelo: resumir y extraer memorias
    const [newSummaryText, newMemories] = await Promise.all([
      summarizeConversation(textToAnalyze),
      extractMemories(textToAnalyze)
    ]);

    // Guardar nuevo resumen
    upsertSummary(conversationId, newSummaryText, lastMessageIdToSummarize);

    // Guardar nuevas memorias persistentes si las hay
    // Un sistema más avanzado verificaría si la memoria ya existe, pero 
    // lo simplificamos aquí almacenándolas directamente.
    for (const memory of newMemories) {
       addMemory(userId, memory);
       console.log(`[Memory Task] Nueva memoria guardada: ${memory}`);
    }

    console.log(`[Memory Task] Resumen actualizado y extraídas ${newMemories.length} memorias.`);

  } catch (err) {
    console.error(`[Memory Task] Error:`, err);
  }
}
