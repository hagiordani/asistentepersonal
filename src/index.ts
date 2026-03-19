import { validateConfig, config } from './config/env';
import { initDB } from './db/sqlite';
import { bot } from './bot/bot';

async function bootstrap() {
  try {
    console.log('Iniciando Asistente Personal de IA...');
    validateConfig();
    console.log('Configuración validada correctamente.');
    console.log(`Ambiente: ${config.system.nodeEnv}`);
    
    // Inicializar base de datos
    initDB();
    
    // Iniciar bot
    if (config.telegram.token) {
      bot.launch();
      console.log('🤖 Bot de Telegram en línea y esperando mensajes...');

      // Manejar cierres elegantes
      process.once('SIGINT', () => {
        bot.stop('SIGINT');
        process.exit(0);
      });
      process.once('SIGTERM', () => {
        bot.stop('SIGTERM');
        process.exit(0);
      });
    } else {
      console.error('TELEGRAM_BOT_TOKEN no definido. El bot no se iniciará.');
    }
  } catch (error) {
    console.error('Error durante el inicio:', error);
    process.exit(1);
  }
}

bootstrap();
