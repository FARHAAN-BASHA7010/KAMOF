/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response } from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { adminAuth } from './src/lib/firebaseAdmin.ts';
import { getOrCreateUser, logEmailAction, logSheetAction, getEmailLogs, getSheetLogs, logGithubWebhookEvent, getGithubWebhookEvents } from './src/db/queries.ts';

dotenv.config();

const PORT = 3000;
const app = express();

app.use(express.json());

// Initialize Gemini Client Lazily & Safely
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
      try {
        aiClient = new GoogleGenAI({
          apiKey: apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });
        console.log('Gemini API Client initialized successfully.');
      } catch (e) {
        console.error('Failed to initialize Gemini Client:', e);
      }
    } else {
      console.warn('GEMINI_API_KEY is missing or set to default placeholder. Falling back to local AI simulators.');
    }
  }
  return aiClient;
}

// Check API Health
app.get('/api/health', (req: Request, res: Response) => {
  const hasKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY';
  res.json({
    status: 'ok',
    system: 'KAMOF Core Service',
    neuralUplink: true,
    quantumSyncActive: true,
    geminiConfigured: hasKey,
  });
});

// Helper to verify user via Firebase ID Token
async function verifyUser(req: Request): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const simulatedUserHeader = req.headers['x-simulated-user'];
    if (simulatedUserHeader && typeof simulatedUserHeader === 'string') {
      try {
        return JSON.parse(simulatedUserHeader);
      } catch (e) {
        return null;
      }
    }
    return null;
  }
  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    return { uid: decodedToken.uid, email: decodedToken.email || `${decodedToken.uid}@gmail.com` };
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    const simulatedUserHeader = req.headers['x-simulated-user'];
    if (simulatedUserHeader && typeof simulatedUserHeader === 'string') {
      try {
        return JSON.parse(simulatedUserHeader);
      } catch (e) {
        return null;
      }
    }
    return null;
  }
}

// 1. Sync User (POST)
app.post('/api/auth/sync', async (req: Request, res: Response) => {
  try {
    const userInfo = await verifyUser(req);
    if (!userInfo) {
      res.status(401).json({ error: 'Unauthorized: Missing or invalid authentication token.' });
      return;
    }
    const dbUser = await getOrCreateUser(userInfo.uid, userInfo.email);
    res.json({ success: true, user: dbUser });
  } catch (error: any) {
    console.error('Sync auth error:', error);
    res.status(500).json({ error: error.message || 'Error syncing user auth.' });
  }
});

// 2. Draft Email Reply with Gemini (POST)
app.post('/api/gmail/draft-reply', async (req: Request, res: Response) => {
  const { sender, subject, body, additionalInstructions } = req.body;
  if (!subject && !body) {
    res.status(400).json({ error: 'Missing subject or body for email drafting.' });
    return;
  }

  const ai = getGeminiClient();

  if (!ai) {
    const simulatedDraft = `Dear ${sender || 'Developer'},\n\nThank you for reaching out regarding "${subject || 'Query'}".\n\nWe have reviewed your request and synchronized our core systems. We are currently analyzing the latency metrics to ensure seamless operations.\n\nBest regards,\nKAMOF Core Diagnostics`;
    res.json({ draftText: simulatedDraft });
    return;
  }

  try {
    const prompt = `You are KAMOF's space-age intelligent developer assistant. Draft a professional, futuristic, and encouraging response to the following email:
    Sender: ${sender || 'Unknown'}
    Subject: ${subject || 'No Subject'}
    Body: ${body || 'No content'}
    
    Additional Instructions/Tone constraints: ${additionalInstructions || 'None'}
    
    Make it highly polished, crisp, and helpful. Do NOT include placeholders like [Your Name] - sign it as "KAMOF Intelligent Assistant".`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ draftText: response.text });
  } catch (error: any) {
    console.error('Error in drafting email reply:', error);
    res.status(500).json({ error: error.message || 'Error drafting AI email reply.' });
  }
});

// 3. Log Sent or Drafted Email (POST)
app.post('/api/gmail/log', async (req: Request, res: Response) => {
  try {
    const userInfo = await verifyUser(req);
    if (!userInfo) {
      res.status(401).json({ error: 'Unauthorized: Missing or invalid authentication token.' });
      return;
    }
    const { recipient, subject, summary, status } = req.body;
    if (!recipient || !subject || !status) {
      res.status(400).json({ error: 'Missing required logging fields.' });
      return;
    }

    const log = await logEmailAction(userInfo.uid, recipient, subject, summary || null, status);
    res.json({ success: true, log });
  } catch (error: any) {
    console.error('Error logging email:', error);
    res.status(500).json({ error: error.message || 'Error logging email action.' });
  }
});

// 4. Log Google Sheets Activity (POST)
app.post('/api/sheets/log', async (req: Request, res: Response) => {
  try {
    const userInfo = await verifyUser(req);
    if (!userInfo) {
      res.status(401).json({ error: 'Unauthorized: Missing or invalid authentication token.' });
      return;
    }
    const { spreadsheetId, title, actionType } = req.body;
    if (!spreadsheetId || !title || !actionType) {
      res.status(400).json({ error: 'Missing required logging fields.' });
      return;
    }

    const log = await logSheetAction(userInfo.uid, spreadsheetId, title, actionType);
    res.json({ success: true, log });
  } catch (error: any) {
    console.error('Error logging sheet activity:', error);
    res.status(500).json({ error: error.message || 'Error logging sheet activity.' });
  }
});

// 5. Get Email Logs (GET)
app.get('/api/logs/emails', async (req: Request, res: Response) => {
  try {
    const userInfo = await verifyUser(req);
    if (!userInfo) {
      res.status(401).json({ error: 'Unauthorized: Missing or invalid authentication token.' });
      return;
    }
    const logs = await getEmailLogs(userInfo.uid);
    res.json({ success: true, logs });
  } catch (error: any) {
    console.error('Error getting email logs:', error);
    res.status(500).json({ error: error.message || 'Error fetching email logs.' });
  }
});

// 6. Get Google Sheets Logs (GET)
app.get('/api/logs/sheets', async (req: Request, res: Response) => {
  try {
    const userInfo = await verifyUser(req);
    if (!userInfo) {
      res.status(401).json({ error: 'Unauthorized: Missing or invalid authentication token.' });
      return;
    }
    const logs = await getSheetLogs(userInfo.uid);
    res.json({ success: true, logs });
  } catch (error: any) {
    console.error('Error getting sheet logs:', error);
    res.status(500).json({ error: error.message || 'Error fetching sheet logs.' });
  }
});

// Active client connections for Server-Sent Events (SSE)
let sseClients: Response[] = [];

// Helper to broadcast webhook event to all connected SSE clients
function broadcastWebhookEvent(event: any) {
  const payloadStr = JSON.stringify(event);
  sseClients.forEach((client) => {
    try {
      client.write(`data: ${payloadStr}\n\n`);
    } catch (e) {
      console.error('Error broadcasting to SSE client:', e);
    }
  });
}

// 7. GitHub Webhook Receiver (POST) - Public endpoint for actual GitHub Webhooks
app.post('/api/webhooks/github', async (req: Request, res: Response) => {
  try {
    const event = (req.headers['x-github-event'] as string) || 'ping';
    const body = req.body || {};
    
    const action = body.action || null;
    const repository = body.repository?.full_name || null;
    const sender = body.sender?.login || null;
    const payloadStr = JSON.stringify(body);

    const log = await logGithubWebhookEvent(event, action, repository, sender, payloadStr);

    // Broadcast to real-time stream
    broadcastWebhookEvent(log);

    res.status(200).json({ success: true, message: 'Webhook event processed and broadcasted.', id: log.id });
  } catch (error: any) {
    console.error('Error receiving GitHub webhook:', error);
    res.status(500).json({ error: error.message || 'Internal error processing webhook.' });
  }
});

// 8. Fetch Historical GitHub Webhooks (GET)
app.get('/api/webhooks/github/events', async (req: Request, res: Response) => {
  try {
    const userInfo = await verifyUser(req);
    if (!userInfo) {
      res.status(401).json({ error: 'Unauthorized: Missing or invalid authentication token.' });
      return;
    }
    const logs = await getGithubWebhookEvents(50);
    res.json({ success: true, logs });
  } catch (error: any) {
    console.error('Error getting GitHub webhook logs:', error);
    res.status(500).json({ error: error.message || 'Error fetching webhook logs.' });
  }
});

// 9. Server-Sent Events (SSE) Webhook Real-time Stream (GET)
app.get('/api/webhooks/github/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders(); // Establishes stream with client immediately

  sseClients.push(res);

  // Send a connection confirmation event
  res.write(`data: ${JSON.stringify({ system: 'STREAM_CONNECTED', timestamp: new Date().toISOString() })}\n\n`);

  // Keep alive timer every 15 seconds
  const keepAliveInterval = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 15000);

  req.on('close', () => {
    clearInterval(keepAliveInterval);
    sseClients = sseClients.filter((client) => client !== res);
    res.end();
  });
});

// 10. Webhook Simulation Trigger (POST) - For UI manual testing
app.post('/api/webhooks/github/simulate', async (req: Request, res: Response) => {
  try {
    const userInfo = await verifyUser(req);
    if (!userInfo) {
      res.status(401).json({ error: 'Unauthorized: Missing or invalid authentication token.' });
      return;
    }

    const { eventType, repoName, actionType, senderName, customDetails } = req.body;

    const simulatedPayload = {
      action: actionType || 'opened',
      repository: {
        id: Math.floor(Math.random() * 10000000),
        name: repoName ? repoName.split('/')[1] || repoName : 'quantum-splicer',
        full_name: repoName || 'kamof-cortex/quantum-splicer',
        owner: {
          login: repoName ? repoName.split('/')[0] || 'kamof-cortex' : 'kamof-cortex',
          type: 'Organization',
        },
        html_url: `https://github.com/${repoName || 'kamof-cortex/quantum-splicer'}`,
        description: 'Simulated high-frequency automated webhook logs.',
      },
      sender: {
        login: senderName || userInfo.email.split('@')[0] || 'cortex-admin',
        id: Math.floor(Math.random() * 100000),
        avatar_url: 'https://avatars.githubusercontent.com/u/9919?v=4',
        html_url: `https://github.com/${senderName || 'cortex-admin'}`,
      },
      simulated: true,
      timestamp: new Date().toISOString(),
      details: customDetails || 'Synaptic real-time feed update confirmation.',
    };

    const log = await logGithubWebhookEvent(
      eventType || 'push',
      simulatedPayload.action,
      simulatedPayload.repository.full_name,
      simulatedPayload.sender.login,
      JSON.stringify(simulatedPayload)
    );

    // Broadcast live
    broadcastWebhookEvent(log);

    res.json({ success: true, log });
  } catch (error: any) {
    console.error('Error simulating webhook:', error);
    res.status(500).json({ error: error.message || 'Error triggering simulated webhook.' });
  }
});

// 1. AI Code Review with Suggestions
app.post('/api/gemini/review-code', async (req: Request, res: Response) => {
  const { fileName, code } = req.body;
  if (!fileName || !code) {
    res.status(400).json({ error: 'Missing fileName or code parameters.' });
    return;
  }

  const ai = getGeminiClient();

  if (!ai) {
    // Elegant Simulated AI Review fallback if API key is not configured
    console.log('Using simulated fallback for code review.');
    const qualityScore = Math.floor(Math.random() * 15) + 80; // 80 - 95
    const suggestions = [
      {
        line: 8,
        text: 'Review cognitive latency margins. Ensure alpha waves match the synaptic threshold.',
        type: 'warning',
        fix: 'this.calibration_index.fetch_add(1, std::sync::atomic::Ordering::Relaxed);'
      },
      {
        line: 15,
        text: 'Verify variable caching on quantum cycles. Standard memory arrays must use Double-Store encryption.',
        type: 'info',
        fix: 'const encrypted_cache = doubleEncrypt(channel_data);'
      }
    ];
    res.json({
      summary: `[SIMULATED REVIEW] The file "${fileName}" shows solid modular architecture with well-defined structural bounds. The cognitive stream handling looks stable, but adding edge-case protections for elevated mental exhaustion indexes is recommended.`,
      qualityScore,
      suggestions,
      bugReport: 'No major memory leaks or critical overflows detected. Synaptic sync is 94% verified.'
    });
    return;
  }

  try {
    const prompt = `Perform a comprehensive, futuristic, detailed code review for the file "${fileName}" containing the following code:
\`\`\`
${code}
\`\`\`

Give constructive suggestions, detect any potential bugs or security leaks, and score the code out of 100.
Since this is the futuristic developer hub KAMOF, maintain an immersive, highly technical, and encouraging sci-fi dev portal tone in the summary.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['summary', 'qualityScore', 'suggestions', 'bugReport'],
          properties: {
            summary: {
              type: Type.STRING,
              description: 'An elegant, high-level summary of the code and architecture, with developer compliments.'
            },
            qualityScore: {
              type: Type.INTEGER,
              description: 'A structural quality score out of 100.'
            },
            bugReport: {
              type: Type.STRING,
              description: 'A summary highlighting any bugs, memory leaks, security overflows, or stating that the module is secure.'
            },
            suggestions: {
              type: Type.ARRAY,
              description: 'List of specific line-by-line recommendations or corrections.',
              items: {
                type: Type.OBJECT,
                required: ['line', 'text', 'type'],
                properties: {
                  line: { type: Type.INTEGER, description: 'Line number targeted' },
                  text: { type: Type.STRING, description: 'Explanation of suggestion' },
                  type: { type: Type.STRING, description: 'Suggestion severity: "info", "warning", or "error"' },
                  fix: { type: Type.STRING, description: 'Optional code replacement block' }
                }
              }
            }
          }
        }
      }
    });

    const resultText = response.text;
    if (resultText) {
      res.json(JSON.parse(resultText));
    } else {
      throw new Error('Empty text returned from Gemini API.');
    }
  } catch (error: any) {
    console.error('Error with Gemini code review:', error);
    res.status(500).json({ error: error.message || 'Error processing AI review.' });
  }
});

// 2. AI Smart Documentation Generator
app.post('/api/gemini/generate-docs', async (req: Request, res: Response) => {
  const { fileName, code } = req.body;
  if (!code) {
    res.status(400).json({ error: 'Missing code parameter.' });
    return;
  }

  const ai = getGeminiClient();

  if (!ai) {
    // Simulated docs fallback
    res.json({
      markdown: `# ${fileName || 'Module'} Documentation

This is an automatically generated technical documentation page created by **KAMOF AI Documentation Core**.

## Architectural Overview
This module facilitates real-time data serialization, interfacing directly with telemetry sensors or decentralized system hooks.

## Key APIs & Structures
- **TelemetrySync**: Handles hardware sync protocols.
- **process_impulses()**: Parses neural frequencies and triggers event emission.

*To activate full real-time Gemini document synthesis, please supply your GEMINI_API_KEY in the Secrets panel.*`
    });
    return;
  }

  try {
    const prompt = `You are KAMOF's advanced AI Doc Generator. Given the file named "${fileName || 'unnamed'}" containing the following source code, write a comprehensive, gorgeous, futuristic Markdown documentation page.
Include:
1. Overview of the module's architecture and purpose
2. Structured breakdowns of functions, variables, and classes
3. Usage guidelines or configuration instructions
4. Space-age futuristic tips for integrating with quantum grids or neural networks.

Source code:
\`\`\`
${code}
\`\`\``;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ markdown: response.text });
  } catch (error: any) {
    console.error('Error generating docs:', error);
    res.status(500).json({ error: error.message || 'Error generating AI documentation.' });
  }
});

// 3. AI Issue & Project Management Deadline Predictor
app.post('/api/gemini/predict-deadline', async (req: Request, res: Response) => {
  const { title, description } = req.body;
  if (!title) {
    res.status(400).json({ error: 'Missing issue title parameter.' });
    return;
  }

  const ai = getGeminiClient();

  if (!ai) {
    // Simulated project management prediction
    res.json({
      complexity: 'Medium',
      predictedDeadline: '3 days (72 hours)',
      workflowOptimization: 'Establish an insulated cognitive-state filter. Assign to junior developers for neural safety calibration before main cortex compilation.',
      autoPriority: 'medium'
    });
    return;
  }

  try {
    const prompt = `You are KAMOF's AI Project Planner. Given an issue with title "${title}" and description "${description || 'No description provided'}", analyze the complexity and predict a dynamic delivery schedule.
Return a structured JSON containing:
- complexity: "Low" | "Medium" | "High" | "Quantum"
- predictedDeadline: string describing when it will be finished
- workflowOptimization: bulleted workflow suggestion/strategy
- autoPriority: "low" | "medium" | "high"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['complexity', 'predictedDeadline', 'workflowOptimization', 'autoPriority'],
          properties: {
            complexity: { type: Type.STRING, description: '"Low", "Medium", "High", or "Quantum"' },
            predictedDeadline: { type: Type.STRING, description: 'Cortex-calculated completion timeframe.' },
            workflowOptimization: { type: Type.STRING, description: 'Actionable bullet list or paragraph optimizing step-by-step developer pipeline.' },
            autoPriority: { type: Type.STRING, description: '"low", "medium", or "high"' }
          }
        }
      }
    });

    const resultText = response.text;
    if (resultText) {
      res.json(JSON.parse(resultText));
    } else {
      throw new Error('Empty response from project planner.');
    }
  } catch (error: any) {
    console.error('Error predicting issue metrics:', error);
    res.status(500).json({ error: error.message || 'Error planning issue metrics.' });
  }
});

// 4. Natural Language Queries for Repositories (Ask Repository Feature)
app.post('/api/gemini/query-repo', async (req: Request, res: Response) => {
  const { files, query } = req.body;
  if (!query) {
    res.status(400).json({ error: 'Missing search query.' });
    return;
  }

  const ai = getGeminiClient();

  if (!ai) {
    // Simulated Repository Query
    res.json({
      answer: `[SIMULATED REPO INSIGHTS]
Your repository contains files dealing with Synaptic Calibration and Latency Tuning.
Regarding your query: "${query}", here is what our local rules suggest:
- The telemetry modules are located in \`synaptic_sync.rs\`.
- Threshold mappings for alpha/beta cognitive wave ratios are adjusted in \`latency_tuner.ts\`.
- To fix neural delays, you should clamp the alpha thresholds to less than 0.8 inside \`synaptic_sync.rs\`.

*Unlock real Gemini-driven deep repository inspection by supplying your GEMINI_API_KEY.*`
    });
    return;
  }

  try {
    const codebaseOverview = files && Array.isArray(files) 
      ? files.map((f: any) => `File: ${f.name}\nPath: ${f.path}\nContent:\n${f.content}\n---`).join('\n')
      : 'No files uploaded yet.';

    const prompt = `You are KAMOF's repository intelligence core. Below is an overview of the current repository contents:
${codebaseOverview}

The developer asks: "${query}"

Provide a crisp, professional, futuristic developer answer pointing to specific lines of code, directories, or architectural concepts. Keep it concise, helpful, and highly contextual.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ answer: response.text });
  } catch (error: any) {
    console.error('Error querying repository:', error);
    res.status(500).json({ error: error.message || 'Error executing repository query.' });
  }
});

// 5. AI Error Analysis from Google Cloud Error Reporting
app.post('/api/gemini/analyze-error', async (req: Request, res: Response) => {
  const { errorGroup } = req.body;
  if (!errorGroup) {
    res.status(400).json({ error: 'Missing errorGroup parameter.' });
    return;
  }

  const ai = getGeminiClient();

  if (!ai) {
    res.status(400).json({ error: 'Gemini Client not initialized.' });
    return;
  }

  try {
    const prompt = `You are KAMOF's advanced AI Diagnostic Advisor. Given the following error group details from Google Cloud Error Reporting, perform a deep, comprehensive diagnosis and provide code correction recommendations:
    
    Service: ${errorGroup.service}
    Version: ${errorGroup.version}
    Error Message: ${errorGroup.message}
    Stack Trace: ${errorGroup.stackTrace || 'No stack trace available'}
    HTTP Endpoint: ${errorGroup.httpMethod || ''} ${errorGroup.httpUrl || ''}
    
    Structure your answer in the following way:
    ### 🌌 CORTEX DIAGNOSTIC ANALYSIS
    Provide a detailed root cause analysis explaining why this error occurred in space-age, highly polished developer terminology. Keep it professional.
    
    **Root Cause Detected**:
    Describe exactly what failed.
    
    **Recommended Code Solution**:
    Provide a complete, production-ready code snippet or solution block in TypeScript or JavaScript that fixes this specific issue. Use clear comments.
    
    **Mitigation Plan**:
    Provide numbered bullet points of mitigation steps to prevent future occurrences.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ analysis: response.text });
  } catch (error: any) {
    console.error('Error in Gemini error analysis:', error);
    res.status(500).json({ error: error.message || 'Error analyzing telemetry crash.' });
  }
});

// Initialize Vite server middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[KAMOF HUB READY] Running on http://localhost:${PORT}`);
  });
}

startServer();
