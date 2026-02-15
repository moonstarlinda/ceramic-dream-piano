
import { GoogleGenAI } from "@google/genai";

export const getDreamInterpretation = async (activeControls: string[]) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `
    I am playing a white ceramic piano in a dream. 
    The wall buttons I have activated are: ${activeControls.join(", ")}.
    The melody playing is Liszt's Liebesträume No. 3.
    Give me a one-sentence poetic interpretation of the current mood of this musical dream.
    Keep it mysterious and elegant.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.8,
        maxOutputTokens: 100,
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The ceramic keys resonate with the echoes of a forgotten memory.";
  }
};
