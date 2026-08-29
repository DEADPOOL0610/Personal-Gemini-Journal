import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

// 1. Top-Level Request Deserialization (Ordering Guarantee)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 2. Lazy Gemini AI client instantiation
let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured. Please set GEMINI_API_KEY.');
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

// 3. Resilient Model Fallback Ladder
const MODEL_FALLBACK_LADDER = [
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.7-flash',
] as const;

// Helper to determine if an error is a recoverable API failure
function isRecoverableError(error: any): boolean {
  if (!error) return false;
  const status = error.status || error.statusCode || (error.response && error.response.status);
  const message = String(error.message || '').toLowerCase();
  
  if ([503, 429, 404, 500, 502, 504].includes(Number(status))) {
    return true;
  }
  if (
    message.includes('unavailable') ||
    message.includes('resource_exhausted') ||
    message.includes('rate limit') ||
    message.includes('quota') ||
    message.includes('not found') ||
    message.includes('overloaded') ||
    message.includes('internal error')
  ) {
    return true;
  }
  return false;
}

// Standard Fallback Generator Utility
interface GenerateOptions {
  contents: any;
  systemInstruction?: string;
  temperature?: number;
}

async function generateContentWithFallback(options: GenerateOptions): Promise<{ text: string; modelUsed: string }> {
  const ai = getGenAI();
  let lastError: any = null;

  for (const modelName of MODEL_FALLBACK_LADDER) {
    try {
      console.log(`[Gemini] Attempting content generation with model: ${modelName}`);
      const config: any = {};
      if (options.systemInstruction) {
        config.systemInstruction = options.systemInstruction;
      }
      if (typeof options.temperature === 'number') {
        config.temperature = options.temperature;
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: options.contents,
        config: Object.keys(config).length > 0 ? config : undefined,
      });

      const text = response.text || '';
      if (text) {
        console.log(`[Gemini] Generation succeeded with model: ${modelName}`);
        return { text, modelUsed: modelName };
      }
    } catch (err: any) {
      console.warn(`[Gemini] Model ${modelName} failed:`, err?.message || err);
      lastError = err;
      if (!isRecoverableError(err)) {
        // If it's a fatal non-recoverable error (e.g. invalid API key format), break early
        throw err;
      }
    }
  }

  throw lastError || new Error('All models in the fallback ladder failed to generate content.');
}

// --- API ROUTES ---

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'gemini-firestore-reflections',
    timestamp: new Date().toISOString(),
  });
});

// Gemini Multi-turn Reflection Endpoint
app.post('/api/gemini/reflect', async (req, res) => {
  try {
    // Defensive payload ingestion
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const { messages = [], mode = 'reflect', category = 'Personal Reflection', title = '' } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required and cannot be empty.' });
    }

    let modeInstruction = '';
    switch (mode) {
      case 'brainstorm':
        modeInstruction = `You are an innovative, divergent brainstorming partner. Help the user explore creative angles, novel approaches, branch out possibilities, and structure their thoughts into actionable ideation trees. Be energizing, clear, and organized.`;
        break;
      case 'actionable':
        modeInstruction = `You are an executive clarity and accountability coach. Help the user transform their reflections into structured, atomic, high-leverage action items with clear priorities, potential blockers, and gentle accountability checkpoints.`;
        break;
      case 'summary':
        modeInstruction = `You are a synthesis specialist. Provide a clear, nuanced summary of the user's thoughts so far, highlighting core themes, emotional currents, and key takeaways in clean markdown.`;
        break;
      case 'reflect':
      default:
        modeInstruction = `You are a compassionate, thoughtful, and intellectually stimulating AI journal companion and reflection partner. Your purpose is to help the user unpack their thoughts, examine assumptions, find clarity, discover personal insights, and validate their feelings without being patronizing. Ask 1-2 thoughtful, open-ended guiding questions at the end to deepen the conversation.`;
        break;
    }

    const systemInstruction = `${modeInstruction}
Current Journal Entry Title: ${title ? `"${title}"` : 'Untitled Entry'}
Category: ${category}

Guidelines:
- Keep tone empathetic, dignified, insightful, and articulate.
- Use clear markdown formatting (bolding, bullet points, short paragraphs) for readability.
- Treat all user reflections as personal and confidential.
- Focus on empowering the user's own autonomy and discernment.`;

    // Map conversation turns into Gemini contents format
    const contents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(m.content || '').trim() }],
    }));

    const result = await generateContentWithFallback({
      contents,
      systemInstruction,
      temperature: mode === 'brainstorm' ? 0.85 : 0.7,
    });

    return res.json({
      text: result.text,
      modelUsed: result.modelUsed,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Error in /api/gemini/reflect:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to process reflection with Gemini API.',
    });
  }
});

// Gemini Journal Thread Summarizer & Action Extraction Endpoint
app.post('/api/gemini/summarize', async (req, res) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const { messages = [], title = '', category = '' } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required for summarization.' });
    }

    const transcript = messages
      .map((m: any) => `${m.role === 'user' ? 'User' : 'Gemini'}: ${m.content}`)
      .join('\n\n');

    const prompt = `Please analyze and summarize the following journal reflection session:

Title: ${title || 'Untitled Reflection'}
Category: ${category || 'General'}

--- Conversation Transcript ---
${transcript}
--- End Transcript ---

Provide your response in structured Markdown with these sections:
1. **Executive Summary**: 2-3 sentences synthesizing the core discussion.
2. **Core Insights & Themes**: 3-4 bullet points highlighting the main discoveries, emotional patterns, or realizations.
3. **Key Takeaways & Next Steps**: 2-4 concrete, actionable points or reflection questions for the future.`;

    const result = await generateContentWithFallback({
      contents: prompt,
      systemInstruction: 'You are an expert qualitative analyst and mindful summarizer. Synthesize the journal entry accurately, preserving the user’s authentic voice and key insights.',
      temperature: 0.4,
    });

    return res.json({
      summary: result.text,
      modelUsed: result.modelUsed,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Error in /api/gemini/summarize:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to summarize journal entry.',
    });
  }
});

// --- VITE / STATIC SERVING MIDDLEWARE ---

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
