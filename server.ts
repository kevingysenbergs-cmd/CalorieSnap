import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Route for meal image analysis
  app.post("/api/analyze-image", async (req, res) => {
    const { image } = req.body; // base64 image data

    if (!image) {
      return res.status(400).json({ error: "Image data is required" });
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: image.split(",")[1] || image,
            },
          },
          {
            text: "Analyze this image of a meal. Identify the items on the plate, estimate their quantities using the metric system (grams, ml), and provide a detailed breakdown of calories and nutritional information (Protein, Carbs, Fat in grams). Return the result as a strictly structured JSON object. Ensure the 'summary' field includes a concluding sentence with the estimated total calories.",
          },
        ],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mealName: { type: Type.STRING },
              totalCalories: { type: Type.NUMBER },
              nutrients: {
                type: Type.OBJECT,
                properties: {
                  protein: { type: Type.NUMBER, description: "in grams (metric)" },
                  carbs: { type: Type.NUMBER, description: "in grams (metric)" },
                  fat: { type: Type.NUMBER, description: "in grams (metric)" }
                },
                required: ["protein", "carbs", "fat"]
              },
              ingredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    quantity: { type: Type.STRING, description: "expressed in grams or ml" },
                    calories: { type: Type.NUMBER }
                  },
                  required: ["name", "quantity", "calories"]
                }
              },
              healthScore: { type: Type.NUMBER, description: "Scale 1-10" },
              summary: { type: Type.STRING }
            },
            required: ["mealName", "totalCalories", "nutrients", "ingredients", "healthScore", "summary"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response from AI");
      }

      const nutritionalData = JSON.parse(responseText);
      res.json(nutritionalData);
    } catch (error: any) {
      console.error("Gemini Image Error:", error);
      res.status(500).json({ error: "Failed to analyze meal image" });
    }
  });

  // API Route for meal calorie lookup
  app.post("/api/lookup", async (req, res) => {
    const { mealDescription } = req.body;

    if (!mealDescription) {
      return res.status(400).json({ error: "Meal description is required" });
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: `Analyze this meal: "${mealDescription}". Return nutritional JSON in metric units (grams, ml). Ensure the 'summary' field includes a concluding sentence with the estimated total calories.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mealName: { type: Type.STRING },
              totalCalories: { type: Type.NUMBER },
              nutrients: {
                type: Type.OBJECT,
                properties: {
                  protein: { type: Type.NUMBER, description: "in grams (metric)" },
                  carbs: { type: Type.NUMBER, description: "in grams (metric)" },
                  fat: { type: Type.NUMBER, description: "in grams (metric)" }
                },
                required: ["protein", "carbs", "fat"]
              },
              ingredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    quantity: { type: Type.STRING, description: "expressed in grams or ml" },
                    calories: { type: Type.NUMBER }
                  },
                  required: ["name", "quantity", "calories"]
                }
              },
              healthScore: { type: Type.NUMBER, description: "Scale 1-10" },
              summary: { type: Type.STRING }
            },
            required: ["mealName", "totalCalories", "nutrients", "ingredients", "healthScore", "summary"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response from AI");
      }

      const nutritionalData = JSON.parse(responseText);
      res.json(nutritionalData);
    } catch (error: any) {
      console.error("Gemini Error:", error);
      res.status(500).json({ error: "Failed to analyze meal nutritional info" });
    }
  });

  // API Route for recipe generation
  app.post("/api/recipe", async (req, res) => {
    const { mealName, ingredients, totalCalories } = req.body;

    if (!mealName) {
      return res.status(400).json({ error: "Meal name is required" });
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: `Provide a simple, healthy recipe for a meal called "${mealName}" (Total: ${totalCalories} kcal). Use these main components: ${JSON.stringify(ingredients)}. Include nutritional summary (calories per portion) and keep it concise. Format in Markdown.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        }
      });

      res.json({ recipe: response.text });
    } catch (error: any) {
      console.error("Recipe Error:", error);
      res.status(500).json({ error: "Failed to generate recipe" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
