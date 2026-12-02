import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.post('/api/context-sentence', async (req, res) => {
  try {
    const { word, language, meaning, tone = 'Literary' } = req.body ?? {};
    if (!word || !language || !meaning) {
      res.status(400).json({ error: 'word, language, and meaning are required.' });
      return;
    }

    const ai = getAiClient();
    const prompt = `Create an authentic, memorable sentence in ${language} that naturally uses the vocabulary word "${word}" (meaning: "${meaning}").
Tone / Register: ${tone}.
Return structured JSON with:
1. sentence: the complete sentence in ${language}, using "${word}" accurately in context.
2. translation: natural English translation of the sentence.
3. grammarNote: brief 1-2 sentence explanation of how "${word}" functions in this sentence (case, inflection, collocation, or nuance).
4. pronunciationTip: short practical tip for speaking the phrase smoothly.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          'You are an editorial polyglot lexicographer for VerbumDie. Write refined, natural, idiomatic sentences in the requested language without clichés.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentence: { type: Type.STRING },
            translation: { type: Type.STRING },
            grammarNote: { type: Type.STRING },
            pronunciationTip: { type: Type.STRING },
          },
          required: ['sentence', 'translation', 'grammarNote', 'pronunciationTip'],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response received from Gemini.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json({
      ...parsed,
      tone,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate contextual sentence.';
    const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: message });
  }
});

app.post('/api/context-story', async (req, res) => {
  try {
    const { words } = req.body ?? {};
    if (!Array.isArray(words) || words.length === 0) {
      res.status(400).json({ error: 'Provide at least one saved word to weave into context.' });
      return;
    }

    const trimmedWords = words.slice(0, 5);
    const wordListText = trimmedWords
      .map(
        (w: { word?: string; language?: string; meaning?: string }) =>
          `- ${w.word} (${w.language}): ${w.meaning}`
      )
      .join('\n');

    const ai = getAiClient();
    const prompt = `Compose a short, evocative 3-to-4 sentence bilingual editorial vignette that weaves together these saved lexicon words cleanly in English prose (keeping each target word inline in its original language, e.g. "in the quiet of *tihnă*"), followed by a concise language note on how their meanings resonate together:\n${wordListText}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          'You are a literary curator for VerbumDie. Craft concise, evocative prose that makes multilingual vocabulary unforgettable.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            passage: { type: Type.STRING },
            curatorNote: { type: Type.STRING },
          },
          required: ['title', 'passage', 'curatorNote'],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response received from Gemini.' });
      return;
    }

    res.json(JSON.parse(raw));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to weave saved words.';
    const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT ?? 3000);
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`VerbumDie server running on http://0.0.0.0:${port}`);
  });
}

startServer();
