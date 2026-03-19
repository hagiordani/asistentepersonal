# Asistente Personal de IA en Telegram

Este es un asistente personal completo construido con Node.js, TypeScript, Telegraf (Telegram API) y la API de OpenAI (GPT-4o y Whisper). Su objetivo principal es ofrecer transcripción de notas de voz, respuestas inteligentes y un sistema de memoria eficiente almacenado en SQLite.

## Arquitectura del Proyecto

- **Bot Middleware**: `telegraf` (robusto y moderno).
- **Inteligencia Artificial**: `openai` SDK, usando `gpt-4o-mini` para chat y `whisper-1` para transcripciones.
- **Base de Datos**: `better-sqlite3` (muy rápida y síncrona), con modo WAL activado.
- **Desarrollo**: `typescript` y `tsx` (hot-reloading).

## Sistema Eficiente de Contexto (Memoria)

En lugar de enviar un historial masivo a OpenAI cada vez que interactúas, el bot utiliza una estrategia de contexto "inteligente":

1. **System Prompt**: Las instrucciones básicas del rol del asistente.
2. **Memorias Persistentes**: Hechos extraídos sobre tu vida (nombre, gustos, datos vitales).
3. **Resumen Sesión**: Un resumen condensado de los mensajes antiguos de la conversación activa.
4. **Mensajes Recientes**: Los últimos 15 mensajes en su texto original para mantener la inmediatez.

Cuando los mensajes recientes superan un límite, un proceso asíncrono en segundo plano analiza esos mensajes nuevos, actualiza el resumen global de la conversación, y extrae posibles memorias permanentes que se guardan de forma aislada. Todo ocurre de forma transparente para el usuario sin aumentar la latencia en la respuesta final de Telegram.

## Configuración y Ejecución en Local

1. Clona el repositorio e instala las dependencias:
   ```bash
   npm install
   ```

2. Configura las variables de entorno renombrando `.env.example` a `.env` y rellenando los valores:
   - `TELEGRAM_BOT_TOKEN`: Obtenido a través de BotFather en Telegram.
   - `TELEGRAM_ALLOWED_USER_IDS`: IDs de Telegram separados por comas que tendrán acceso.
   - `OPENAI_API_KEY`: Tu clave de portal de desarrolladores de OpenAI.

3. Ejecuta el modo de desarrollo:
   ```bash
   npm run dev
   ```

## Preparación para VPS y Dokploy

Este bot está construido pensando en su futuro despliegue mediante contenedores. Cuenta con un `Dockerfile` multi-etapa y un `docker-compose.yml`.

### MUY IMPORTANTE SOBRE SQLITE Y DOCKER
Dado que el bot usa un archivo interno `.sqlite` como base de datos, si reinicias el bot en Docker perderías toda esa base de datos y toda su memoria. Para evitarlo:

En la estructura del proyecto hay una carpeta `data/`. En el entorno de Docker / Dokploy, **debemos montar esa ruta como volumen persistente**.

* En **Docker Compose**, esto ya está preparado en el archivo usando `volumes: - ./data:/app/data`.
* Cuando lo subas a **Dokploy**, al configurar el servicio Docker, asegúrate de añadir un "Volume mount" donde el origen/host sea una carpeta persistente de tu VPS y el destino/container sea `/app/data`.

Así, aunque reinstales o actualices la versión de tu bot `(redeploy)`, la persistencia estará garantizada porque Dokploy no tocará el archivo base de datos guardado en el host VPS.

### Desplegar local o VPS con Docker Compose
```bash
docker-compose up -d --build
```
