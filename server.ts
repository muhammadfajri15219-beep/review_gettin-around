import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  isTtsConfigured,
  normalizeTtsParams,
  synthesizeGeminiSpeech,
} from './server/ttsService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, geminiTtsConfigured: isTtsConfigured() });
  });

  const handleTts = async (req: express.Request, res: express.Response) => {
    const rawInput =
      req.method === 'GET'
        ? {
            text: typeof req.query.text === 'string' ? req.query.text : undefined,
            voiceName: typeof req.query.voiceName === 'string' ? req.query.voiceName : undefined,
            style: typeof req.query.style === 'string' ? req.query.style : undefined,
          }
        : {
            text: req.body?.text,
            voiceName: req.body?.voiceName,
            style: req.body?.style,
          };

    const parsed = normalizeTtsParams(rawInput);
    if (!parsed.ok) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(parsed.status).json({ error: parsed.error, message: parsed.message });
      return;
    }

    const result = await synthesizeGeminiSpeech(parsed.value);
    if (!result.ok) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(result.status).json({ error: result.error, message: result.message });
      return;
    }

    if (req.method === 'GET') {
      res.setHeader(
        'Cache-Control',
        'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800'
      );
    } else {
      res.setHeader('Cache-Control', 'no-store');
    }

    res.json({
      audioBase64: result.audioBase64,
      mimeType: result.mimeType,
      voiceName: result.voiceName,
      modelUsed: result.modelUsed,
      cached: result.cached,
    });
  };

  app.get('/api/tts', handleTts);
  app.post('/api/tts', handleTts);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
