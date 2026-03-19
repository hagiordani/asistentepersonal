import { Telegraf } from 'telegraf';
import { message } from 'telegraf/filters';
import { config } from '../config/env';
import { setupHandlers } from './handlers';

export const bot = new Telegraf(config.telegram.token);

// Middleware de seguridad y control de acceso
bot.use(async (ctx, next) => {
  if (config.telegram.allowedUsers.length > 0) {
    const userId = ctx.from?.id.toString();
    if (!userId || !config.telegram.allowedUsers.includes(userId)) {
      console.warn(`Intento de acceso denegado del usuario ID: ${userId} (@${ctx.from?.username})`);
      return; // No responde, simplemente ignora
    }
  }
  return next();
});

// Middleware de log básico
bot.use(async (ctx, next) => {
  const start = new Date();
  await next();
  const ms = new Date().getTime() - start.getTime();
  if (ctx.message) {
      console.log(`[${ctx.from?.username || ctx.from?.id}] Mensaje procesado en ${ms}ms`);
  }
});

// Registrar handlers
setupHandlers(bot);

// Manejo de errores globales del bot
bot.catch((err, ctx) => {
  console.error(`Error de Telegraf para el update ${ctx.updateType}`, err);
});
