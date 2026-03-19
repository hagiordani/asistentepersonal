import { Telegraf } from 'telegraf';

export async function downloadTelegramAudio(url: URL | string): Promise<Buffer> {
  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Error descargando audio: HTTP ${response.status} ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
