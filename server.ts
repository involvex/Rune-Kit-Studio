import express from "express";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  app.use(express.json());

  app.post("/api/gemini/generate", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error:
            "GEMINI_API_KEY is not configured. Add it in Settings > Secrets.",
        });
      }

      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: prompt,
        system_instruction:
          "You are an expert Rust and Rune UI component engineer. Generate clean, idiomatic Rust code using rune and rune_kit based on the user's prompt. Return only the Rust code or wrapped in markdown code blocks.",
        store: false,
      });

      const output = interaction.output_text || "";
      res.json({ output });
    } catch (err: unknown) {
      console.error("Gemini API error:", err);
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate AI response.",
      });
    }
  });

  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: false },
    appType: "spa",
  });

  app.use(vite.middlewares);

  let port = Number(process.env.PORT || 3000);
  let host = "0.0.0.0";

  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--port" && args[i + 1]) {
      port = Number(args[i + 1]);
      i++;
    } else if (args[i] === "--host" && args[i + 1]) {
      host = args[i + 1];
      i++;
    }
  }

  app.listen(port, host, () => {
    console.log(
      `Server running on http://${host === "0.0.0.0" ? "localhost" : host}:${port}`,
    );
  });
}

startServer().catch((err) => {
  console.error("Failed to start dev server:", err);
  process.exit(1);
});
