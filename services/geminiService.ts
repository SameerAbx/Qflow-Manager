
import { GoogleGenAI, Type } from "@google/genai";
import { Appointment, QueueStats } from "../types";

// Always use const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getAIQueueInsights = async (
  currentQueue: Appointment[],
  history: Appointment[]
): Promise<{ prediction: string; advice: string; trend: 'up' | 'down' | 'stable' }> => {
  const model = "gemini-3-flash-preview";
  
  const historySummary = history.map(h => ({
    name: h.patientName,
    reason: h.reason,
    duration: h.durationMinutes
  }));

  const queueSummary = currentQueue.map(q => ({
    name: q.patientName,
    reason: q.reason,
    scheduled: q.scheduledTime.toISOString()
  }));

  const prompt = `
    Analyze this medical/business queue data:
    Historical Data (last sessions): ${JSON.stringify(historySummary)}
    Current Pending Queue: ${JSON.stringify(queueSummary)}
    
    Current Time: ${new Date().toLocaleTimeString()}

    Based on the types of reasons and historical durations, provide:
    1. A concise prediction of how the next 2 hours will look.
    2. A piece of actionable advice for the receptionist.
    3. The overall movement trend (up for busy, down for quiet, stable).

    Respond in strict JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            prediction: { type: Type.STRING },
            advice: { type: Type.STRING },
            trend: { type: Type.STRING, enum: ['up', 'down', 'stable'] }
          },
          required: ["prediction", "advice", "trend"]
        }
      }
    });

    // response.text is a property, not a method.
    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini Error:", error);
    return {
      prediction: "Analyzing queue dynamics...",
      advice: "Keep monitoring the flow.",
      trend: 'stable'
    };
  }
};
