
import { GoogleGenAI, Type } from "@google/genai";
import { GenerationParams, Series, Season, Episode, Scene } from "../types";

// Complex tasks like a full Series Bible benefit from the Pro model's reasoning and output stability.
const BIBLE_MODEL = "gemini-3-pro-preview";
// Flash is excellent for the iterative, high-volume scene generation.
const SCENE_MODEL = "gemini-3-flash-preview";

class KeyRotationManager {
  private currentSlot: number = 1;
  private totalSlots: number = 50;

  public getActiveSlot(): number {
    return this.currentSlot;
  }

  public rotate() {
    this.currentSlot = (this.currentSlot % this.totalSlots) + 1;
  }

  public getClient(): GoogleGenAI {
    // API key must be used within a named parameter.
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
}

export const keyManager = new KeyRotationManager();

/**
 * Attempts to parse JSON even if it's slightly malformed or truncated.
 */
function robustJsonParse(text: string): any {
  try {
    // First attempt: Standard parse
    return JSON.parse(text);
  } catch (e) {
    console.warn("[Taurus] Standard JSON parse failed, attempting recovery...", e);
    
    // Try to find the first '{' and last '}'
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const candidate = text.substring(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(candidate);
      } catch (innerE) {
        // If it's still failing, it might be truncated.
        // We attempt to close open brackets/braces as a last resort.
        let fixed = candidate;
        const openBraces = (fixed.match(/\{/g) || []).length;
        const closeBraces = (fixed.match(/\}/g) || []).length;
        const openBrackets = (fixed.match(/\[/g) || []).length;
        const closeBrackets = (fixed.match(/\]/g) || []).length;
        
        fixed += '}'.repeat(Math.max(0, openBraces - closeBraces));
        fixed += ']'.repeat(Math.max(0, openBrackets - closeBrackets));
        
        try {
          return JSON.parse(fixed);
        } catch (finalE) {
          throw new Error("Failed to parse AI JSON response after multiple recovery attempts.");
        }
      }
    }
    throw e;
  }
}

async function withRetry<T>(fn: (ai: GoogleGenAI) => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: any;
  
  for (let i = 0; i < maxRetries; i++) {
    const ai = keyManager.getClient();
    try {
      return await fn(ai);
    } catch (error: any) {
      lastError = error;
      const errStr = JSON.stringify(error);
      if (errStr.includes("429") || errStr.includes("403")) {
        keyManager.rotate();
        await new Promise(r => setTimeout(r, 3000 * (i + 1)));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export const geminiService = {
  generateBible: async (params: GenerationParams) => {
    return withRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: BIBLE_MODEL,
        contents: `Create a professional Series Bible for "${params.title}".
        Genre: ${params.genre}. Premise: ${params.plot}. Characters: ${params.characters}.
        Target Language: ${params.language}. 
        Output MUST be a valid JSON object. Keep descriptions detailed but concise enough to fit in a single response.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              synopsis: { type: Type.STRING },
              worldBuilding: { type: Type.STRING },
              worldMap: {
                type: Type.OBJECT,
                properties: {
                  geography: { type: Type.STRING },
                  visualDescription: { type: Type.STRING },
                  keyLocations: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        description: { type: Type.STRING }
                      }
                    }
                  }
                }
              },
              characters: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    role: { type: Type.STRING },
                    description: { type: Type.STRING },
                    motivation: { type: Type.STRING },
                    conflict: { type: Type.STRING },
                    characterArc: { type: Type.STRING }
                  }
                }
              },
              episodeOutlines: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.NUMBER },
                    title: { type: Type.STRING },
                    summary: { type: Type.STRING }
                  }
                }
              }
            },
            required: ["synopsis", "worldBuilding", "worldMap", "characters", "episodeOutlines"]
          }
        }
      });
      // Correct property access for text
      return robustJsonParse(response.text || "{}");
    });
  },

  generateScene: async (seriesTitle: string, episodeTitle: string, sceneNumber: number, previousContext: string, language: string, profanity: boolean) => {
    return withRetry(async (ai) => {
      const prompt = `Write Scene ${sceneNumber} for "${seriesTitle}", Episode: "${episodeTitle}".
      FORMAT: Screenplay / Script.
      DENSITY: Extremely high detail, slow burn, complex dialogue, heavy sensory descriptions.
      REQUIREMENT: Write a LONG scene (at least 1500 words if possible). We are aiming for a 25,000-word episode total.
      Language: ${language}. Profanity allowed: ${profanity}.
      Last 2000 characters of context: ${previousContext.slice(-2000)}`;

      const response = await ai.models.generateContent({
        model: SCENE_MODEL,
        contents: prompt
      });

      const content = response.text || "";
      const wordCount = content.trim().split(/\s+/).filter(w => w.length > 0).length;
      
      return {
        number: sceneNumber,
        title: `Scene ${sceneNumber}`,
        content: content,
        wordCount: wordCount,
        durationMinutes: Math.ceil(wordCount / 140)
      };
    });
  }
};
