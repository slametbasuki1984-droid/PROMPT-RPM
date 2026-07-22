import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '15mb' }));

  // Initialize Gemini AI Client
  const getAiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  };

  // API Route: Health check
  app.get('/api/health', (req, res) => {
    const hasKey = !!process.env.GEMINI_API_KEY;
    res.json({ status: 'ok', geminiAvailable: hasKey });
  });

  // API Route: Parse receipt image using Gemini Vision
  app.post('/api/parse-receipt', async (req, res) => {
    try {
      const { imageBase64, mimeType = 'image/jpeg' } = req.body;

      if (!imageBase64) {
        return res.status(400).json({ error: 'Image base64 data is required.' });
      }

      const ai = getAiClient();
      if (!ai) {
        return res.status(500).json({
          error: 'GEMINI_API_KEY environment variable is missing on server.',
        });
      }

      // Remove header if base64 contains data:image/...;base64,
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

      const prompt = `You are an expert OCR receipt scanner. Analyze this receipt image and extract a structured breakdown.
Extract the merchant name, date if visible, currency symbol (e.g. $), itemized list of items with their individual item name, quantity, and total price for that line item.
Also extract subtotal, tax amount, tip amount (0 if not listed), and grand total.
Be extremely accurate with item names and dollar amounts.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: cleanBase64,
                },
              },
              { text: prompt },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              merchantName: { type: Type.STRING },
              date: { type: Type.STRING },
              currency: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    price: { type: Type.NUMBER },
                    quantity: { type: Type.NUMBER },
                  },
                  required: ['name', 'price'],
                },
              },
              subtotal: { type: Type.NUMBER },
              tax: { type: Type.NUMBER },
              tip: { type: Type.NUMBER },
              total: { type: Type.NUMBER },
            },
            required: ['merchantName', 'items', 'subtotal', 'total'],
          },
        },
      });

      const responseText = response.text || '{}';
      const parsedData = JSON.parse(responseText);

      res.json({
        success: true,
        receipt: parsedData,
      });
    } catch (err: any) {
      console.error('Error parsing receipt with Gemini:', err);
      res.status(500).json({
        error: err.message || 'Failed to parse receipt image.',
      });
    }
  });

  // API Route: Process natural language chat commands
  app.post('/api/process-command', async (req, res) => {
    try {
      const { message, receipt, people = [], history = [] } = req.body;

      if (!message || !receipt) {
        return res.status(400).json({ error: 'Message and receipt are required.' });
      }

      const ai = getAiClient();

      // If AI client is available, use Gemini 3.6 Flash
      if (ai) {
        const itemsContext = receipt.items.map((item: any) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          assignedTo: item.assignedTo || [],
        }));

        const systemInstruction = `You are SplitWise AI, an intelligent bill-splitting assistant.
The user will give you a natural language instruction to assign costs or modify bill details.

Current Receipt Items:
${JSON.stringify(itemsContext, null, 2)}

Current Tax: $${receipt.tax || 0}
Current Tip: $${receipt.tip || 0}
Known People in Group: ${JSON.stringify(people)}

Instructions:
1. Interpret the user command (e.g. "Dhruv had the nachos", "Sarah and Sue shared the pizza", "Remove Alex from margaritas", "Set tip to $15", "Everyone split guacamole", "Reset all assignments").
2. Match requested items flexibly to current receipt items (e.g. "nachos" matches "Cheesy Loaded Nachos" or "Loaded Guacamole & Chips").
3. Update item assignments:
   - "X had Y": Assign X to item Y. (If someone else was assigned, decide if it's replacement or sharing based on context; usually sharing unless specified "only X had Y").
   - "X and Y shared Z": item Z assignedTo = ["X", "Y"].
   - "Everyone shared Z": item Z assignedTo = all known people + any newly introduced people.
   - "Remove X from Y": remove X from item Y's assignedTo array.
   - "Reset" / "Clear": empty assignedTo arrays.
4. Extract any NEW people introduced in the command who are not in Known People (e.g., if command is "Dave had tacos" and Dave is not in Known People, add "Dave" to newPeople). Capitalize names properly.
5. If command alters tax or tip (e.g. "Set tip to $20", "Add 18% tip"), compute new tax/tip numbers. Otherwise return null for updatedTax/updatedTip.
6. Generate a friendly, concise, natural 1-2 sentence explanation of what was done.

Return JSON strictly matching the schema provided.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: message,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                explanation: {
                  type: Type.STRING,
                  description: 'Natural language confirmation to display in chat.',
                },
                updatedAssignments: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      itemId: { type: Type.STRING },
                      assignedTo: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ['itemId', 'assignedTo'],
                  },
                },
                newPeople: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Any brand new person names introduced in this message.',
                },
                updatedTax: {
                  type: Type.NUMBER,
                  description: 'New tax value if modified, else null',
                },
                updatedTip: {
                  type: Type.NUMBER,
                  description: 'New tip value if modified, else null',
                },
              },
              required: ['explanation', 'updatedAssignments', 'newPeople'],
            },
          },
        });

        const text = response.text || '{}';
        const parsed = JSON.parse(text);

        return res.json({
          success: true,
          explanation: parsed.explanation,
          updatedAssignments: parsed.updatedAssignments,
          newPeople: parsed.newPeople || [],
          updatedTax: parsed.updatedTax ?? null,
          updatedTip: parsed.updatedTip ?? null,
        });
      }

      // Fallback rule-based processor if GEMINI_API_KEY is not set
      const lowerMsg = message.toLowerCase();
      let explanation = 'I processed your command.';
      const updatedAssignments: { itemId: string; assignedTo: string[] }[] = [];
      const newPeopleSet = new Set<string>();

      // Simple regex matching for common split phrases
      receipt.items.forEach((item: any) => {
        const itemNameLower = item.name.toLowerCase();
        const shortName = itemNameLower.split(' ')[0];

        if (lowerMsg.includes(itemNameLower) || lowerMsg.includes(shortName)) {
          // Check who is mentioned
          people.forEach((p: string) => {
            if (lowerMsg.includes(p.toLowerCase())) {
              const existing = item.assignedTo || [];
              const nextAssigned = Array.from(new Set([...existing, p]));
              updatedAssignments.push({
                itemId: item.id,
                assignedTo: nextAssigned,
              });
              explanation = `Assigned ${item.name} to ${p}.`;
            }
          });
        }
      });

      res.json({
        success: true,
        explanation,
        updatedAssignments,
        newPeople: Array.from(newPeopleSet),
        updatedTax: null,
        updatedTip: null,
      });
    } catch (err: any) {
      console.error('Error processing command:', err);
      res.status(500).json({ error: err.message || 'Failed to process command.' });
    }
  });

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
