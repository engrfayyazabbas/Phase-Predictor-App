import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// API route first
app.use((req, res, next) => {
  // CORS configuration if needed, normally not needed since same domain
  next();
});

// Lazy initialize Gemini Client
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined. Please configure your API key in the Settings > Secrets panel.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    alloySystem: { type: Type.STRING, description: "Name of the binary system, e.g., 'Copper-Zinc (Cu-Zn) System'" },
    formulaLaTeX: { type: Type.STRING, description: "LaTeX formula of the alloy at the current composition, e.g., '\\text{Cu}_{0.65}\\text{Zn}_{0.35}'" },
    crystalStructure: { type: Type.STRING, description: "The likely crystal structure, e.g., 'FCC (Face-Centered Cubic) Solid Solution'" },
    crystalStructureDetails: { type: Type.STRING, description: "Explanation of crystal structure, coordination number, lattice distortion, etc." },
    phaseName: { type: Type.STRING, description: "Name of the phase, e.g., 'Alpha (α) Brass Phase'" },
    governingRuleTitle: { type: Type.STRING, description: "The title of the metallurgical rule governing this phase (e.g., 'Hume-Rothery Rules')" },
    governingRuleExplanation: { type: Type.STRING, description: "Explanation of how the rule governs this composition and phase." },
    keyProperty: { type: Type.STRING, description: "The property changing significantly, e.g., 'Hardness & Strength' or 'Electrical Conductivity'" },
    keyPropertyExplanation: { type: Type.STRING, description: "Detailed explanation of why it changes and the atomic/microstructural mechanism." },
    atomicRatiosLaTeX: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2-3 highly relevant math or composition ratios in LaTeX"
    },
    temperatureRange: {
      type: Type.OBJECT,
      properties: {
        min: { type: Type.NUMBER, description: "Minimum temperature in °C for the phase diagram (e.g. 0)" },
        max: { type: Type.NUMBER, description: "Maximum temperature in °C for the phase diagram (should surround melting points of both components, e.g., 1200 or 1600)" }
      },
      required: ["min", "max"]
    },
    regions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING, description: "Short label for the phase region, e.g., 'α', 'L', 'α+L', 'β', 'L+β', 'γ'" },
          description: { type: Type.STRING, description: "Brief description of what phases coexist in this region" },
          points: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER, description: "Atomic percentage of Element B (0 to 100)" },
                y: { type: Type.NUMBER, description: "Temperature in °C" }
              },
              required: ["x", "y"]
            },
            description: "An array of 4-8 contour boundary points (x is 0-100, y is temp °C) that encircle this specific region. Ordered consecutively around the polygon perimeter to draw properly."
          }
        },
        required: ["label", "description", "points"]
      },
      description: "A list of contiguous phase regions spanning 0 to 100% Element B composition, and min to max temperature, modeling a simplified scientifically-grounded phase diagram."
    },
    humeRothery: {
      type: Type.OBJECT,
      properties: {
        sizeFactor: { type: Type.STRING, description: "Comparison of atomic radii and percentage difference (the 15% rule)" },
        crystalStructureMatch: { type: Type.STRING, description: "Parent elements crystal structures compatibility match" },
        valency: { type: Type.STRING, description: "Effect of relative valency on boundary solubility limits" },
        electronegativity: { type: Type.STRING, description: "Electronegativity difference and tendency to form compounds" },
        isHumeRotheryApplicable: { type: Type.BOOLEAN, description: "Whether Hume-Rothery rules are the primary metallurgical guideline" }
      },
      required: ["sizeFactor", "crystalStructureMatch", "valency", "electronegativity", "isHumeRotheryApplicable"]
    }
  },
  required: [
    "alloySystem",
    "formulaLaTeX",
    "crystalStructure",
    "crystalStructureDetails",
    "phaseName",
    "governingRuleTitle",
    "governingRuleExplanation",
    "keyProperty",
    "keyPropertyExplanation",
    "atomicRatiosLaTeX",
    "temperatureRange",
    "regions",
    "humeRothery"
  ]
};

app.post("/api/predict", async (req, res) => {
  try {
    const { elementA, elementB, compositionB, temperature } = req.body;

    if (!elementA || !elementB) {
      return res.status(400).json({ error: "Please provide both Element A and Element B names." });
    }

    const compB = parseFloat(compositionB);
    if (isNaN(compB) || compB < 0 || compB > 100) {
      return res.status(400).json({ error: "Composition of Element B must be a valid number between 0 and 100." });
    }

    const temp = parseFloat(temperature);
    if (isNaN(temp)) {
      return res.status(400).json({ error: "Temperature must be a valid number." });
    }

    const ai = getGeminiClient();

    const prompt = `Analyze the binary alloy system consisting of Element A: "${elementA}" and Element B: "${elementB}".
The target composition is exactly ${compB}% atomic percentage of ${elementB} (which implies ${100 - compB}% atomic percentage of ${elementA}).
The target temperature is ${temp}°C.

Produce a scientifically sound materials-science analysis. If the elements form a well-known binary alloy (like Cu-Zn brass, Fe-C steel, Al-Cu duralumin, Ni-Ti nitinol, etc.), provide real-world data. If they are a less standard pairing, use fundamental periodic table trends, valence counts, atomic radii, electronegativities, and thermodynamic principles to predict their behavior.

Requirements:
1. Identify the likely phase name and crystal structure (such as FCC, BCC, HCP, or custom ordered lattices) at ${compB}% B and ${temp}°C.
2. Formulate the governing metallurgical rules (especially Hume-Rothery rules if applicable) that explain why this phase or crystal structure is formed.
3. Highlight a key physical property (like electrical resistance, hardness, thermal expansion, or magnetic state) and explain how it changes as we cross into this composition or temperature state.
4. Express formulas, atomic ratios, size difference indices, or thermodynamic equations using beautifully styled LaTeX.
5. Create a set of 5-8 regions for an illustrative SVG phase diagram (Composition of ${elementB} % on X-axis from 0 to 100, Temperature on Y-axis). Define coordinates correctly, matching actual melting points (e.g. Copper melts at 1085°C, Zinc at 419.5°C) and solvus/eutectic lines. Each region should have a closed polygon of consecutive vertices surrounding it. Make sure the 'L' (Liquid) region covers the temperature states above the melting boundaries. Ensure the borders are contiguous and logically fit.

Run this query using the gemini-3.5-flash model.`;

    const chatRes = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.1, // more deterministic for scientific accuracy
      }
    });

    const parsedJson = JSON.parse(chatRes.text!.trim());
    return res.json(parsedJson);

  } catch (error: any) {
    console.error("Gemini API error:", error);
    return res.status(500).json({
      error: error.message || "An unexpected error occurred while calling the prediction model."
    });
  }
});

// Serve frontend build static files in production
async function startServer() {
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
    console.log(`Phase Predictor server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start full-stack server:", err);
});
