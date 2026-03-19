import { Telegraf } from 'telegraf';
import { message } from 'telegraf/filters';
import { processConversation } from '../services/memory';
import { downloadTelegramAudio } from '../services/audio';
import { transcribeAudio } from '../services/openai';
import { getUserMemories, clearMemories } from '../db/repositories';

export function setupHandlers(bot: Telegraf) {
  bot.start(async (ctx) => {
    await ctx.reply('¡Hola! Soy tu asistente personal de IA. Envíame un mensaje de texto o una nota de voz para empezar.');
  });

  bot.help(async (ctx) => {
    await ctx.reply(
      'Comandos disponibles:\n' +
      '/start - Iniciar conversación\n' +
      '/help - Mostrar este mensaje\n' +
      '/status - Comprobar estado del bot\n' +
      '/memory - Ver recuerdos persistentes guardados\n' +
      '/clear - Borrar historial de esta sesión (en desarrollo)'
    );
  });

  bot.command('status', async (ctx) => {
    await ctx.reply('✅ El bot está funcionando correctamente.');
  });

  bot.command('memory', async (ctx) => {
    try {
      const memories = getUserMemories(ctx.from.id);
      if (memories.length === 0) {
        await ctx.reply('No tengo ningún recuerdo persistente tuyo por el momento.');
        return;
      }
      const text = memories.map(m => `- ${m.content}`).join('\n');
      await ctx.reply(`🧠 *Tus recuerdos persistentes:*\n\n${text}`, { parse_mode: 'Markdown' });
    } catch (e) {
      console.error(e);
      await ctx.reply('Error al consultar memorias.');
    }
  });

  bot.command('clear', async (ctx) => {
    // Para no extender en exceso, podríamos implementar el borrado de conversacion
    // Aquí solo borramos memorias persistentes.
    try {
      clearMemories(ctx.from.id);
      await ctx.reply('🧹 Tus recuerdos persistentes han sido borrados.');
    } catch (e) {
      console.error(e);
      await ctx.reply('Error al borrar memorias.');
    }
  });

  // Manejo de mensajes de texto regulares
  bot.on(message('text'), async (ctx) => {
    // Ignorar comandos
    if (ctx.message.text.startsWith('/')) return;

    try {
      // Indicador de "escribiendo..."
      await ctx.sendChatAction('typing');

      const response = await processConversation(ctx.from.id, ctx.chat.id, ctx.message.text);
      await ctx.reply(response);
    } catch (e) {
      console.error(e);
      await ctx.reply('Lo siento, ha ocurrido un error procesando tu mensaje.');
    }
  });

  // Manejo de mensajes de voz y audios
  bot.on(message('voice'), async (ctx) => {
    try {
      await ctx.sendChatAction('typing');
      const fileId = ctx.message.voice.file_id;
      const fileLink = await ctx.telegram.getFileLink(fileId);
      
      const audioBuffer = await downloadTelegramAudio(fileLink);
      const text = await transcribeAudio(audioBuffer, 'voice.ogg');
      
      await ctx.reply(`_🎧 Transcripción:_ ${text}`, { parse_mode: 'Markdown' });
      await ctx.sendChatAction('typing');
      
      const response = await processConversation(ctx.from.id, ctx.chat.id, text);
      await ctx.reply(response);
    } catch (e) {
      console.error(e);
      await ctx.reply('Lo siento, ha ocurrido un error al transcribir o procesar tu audio.');
    }
  });
}
