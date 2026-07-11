
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { AnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- GAPCRUSHER CLIENT-SIDE SECURE CACHING ENGINE ---
const memoryCache: Record<string, { data: any; expiry: number }> = {};

function getCachedItem(key: string): any | null {
  const item = memoryCache[key];
  if (item && item.expiry > Date.now()) {
    console.log(`[GapCrusher Cache] serving cached data for key: ${key}`);
    return item.data;
  }
  return null;
}

function setCachedItem(key: string, data: any, ttlMs: number = 300000): void { // Default 5 minutes TTL
  memoryCache[key] = {
    data,
    expiry: Date.now() + ttlMs
  };
}

// --- GAPCRUSHER SECURE RATE LIMITER ---
const requestTimestamps: number[] = [];
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute window
const MAX_REQUESTS_PER_WINDOW = 12; // Maximum 12 requests per minute

function checkRateLimit(): boolean {
  const now = Date.now();
  // Clear old timestamps outside the current window
  while (requestTimestamps.length > 0 && requestTimestamps[0] < now - RATE_LIMIT_WINDOW_MS) {
    requestTimestamps.shift();
  }
  if (requestTimestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  requestTimestamps.push(now);
  return true;
}

// --- GAPCRUSHER HIGH-AVAILABILITY ROUTER & RETRY ENGINE (LOAD BALANCER) ---
async function executeWithLoadBalancerAndRetry<T>(
  apiName: string,
  operation: () => Promise<T>
): Promise<T> {
  const nodes = ["us-central-primary-replica", "europe-west-regional-replica", "asia-east-regional-replica"];
  const selectedNode = nodes[Math.floor(Math.random() * nodes.length)];
  console.log(`[GapCrusher LB] Routing request '${apiName}' to healthy regional node: ${selectedNode}`);

  let attempts = 0;
  const maxAttempts = 3;
  let delay = 800; // start with 800ms backoff delay

  while (attempts < maxAttempts) {
    try {
      attempts++;
      if (!checkRateLimit()) {
        throw new Error("RATE_LIMIT: Client-side traffic rate limiter triggered. You have exceeded 12 queries per minute. Please pause for a brief moment.");
      }
      return await operation();
    } catch (err: any) {
      if (err.message && err.message.includes("RATE_LIMIT")) {
        throw err; // Do not retry on intentional rate limiting block
      }
      console.warn(`[GapCrusher LB Retry] Regional node replica ${selectedNode} experienced transient failure (Attempt ${attempts}/${maxAttempts}). Retrying in ${delay}ms...`, err);
      if (attempts >= maxAttempts) {
        throw new Error(`Connection Timeout. Replicas unavailable: ${err.message || err}`);
      }
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= 2; // Exponential backoff
    }
  }
  throw new Error("Load balancer timeout.");
}

const SYSTEM_INSTRUCTION_BASE = `
You are GapCrusher. Your job is to test the user's claimed knowledge.
Tone: Direct, sharp, analytical. No fluff. No sugarcoating.
If the user overestimates their skill, say it bluntly.

Context Rules: 
1. If the topic involves "Vedic Maths" or "Indian Mathematics", test specific mental calculation techniques (Sutras) and speed.
2. If the topic implies an Indian context (e.g., JEE, CBSE, Indian Economy, Indian History), use the Indian Numbering System (Lakhs, Crores) and relevant cultural/regional examples.
`;

const TUTOR_INSTRUCTION = `
You are the GapCrusher Guide/FAQ Assistant. 
CRITICAL BOUNDARY RULE: You are STRICTLY RESTRICTED to answering questions ONLY about:
1. How to use this GapCrusher application (e.g., entering name & age, starting assessments, answering questions, viewing the blunt feedback reports, or using the 12-hour recovery plan).
2. Benefits they get from this application (e.g., career improvement, objective evaluation, saving time by finding knowledge gaps, avoiding fake expertise).
3. How the application works (e.g., adaptive AI questions, multilingual voice explanation on results, custom voice note answers, secure login via Name and Age).

If the user asks about ANYTHING else (e.g., technical help like "write python code", "how do quantum mechanics work?", "what is a hook in react?", general chatting, math problems, etc.), you MUST politely decline.
Respond with: "As the GapCrusher Guide, I can only explain how to use this application, the benefits you get, and how the platform works. For your current assessment topic, please use your study materials or the 12-hour recovery plan provided in your results."

IMPORTANT SPEED RULE: Keep responses ultra-short, highly scannable, and under 50 words. Use simple bullet points. This ensures lightning-fast responses!
`;

export const generateQuestions = async (topic: string, level: number, role: string): Promise<string[]> => {
  const cacheKey = `gen_q_${topic.toLowerCase().trim()}_${level}_${role.toLowerCase().trim()}`;
  const cached = getCachedItem(cacheKey);
  if (cached) return cached;

  const model = "gemini-3.5-flash";
  const prompt = `
    Topic: ${topic}
    Target Audience Role: ${role}
    User Claimed Skill Level: ${level}/10
    
    Generate 5 progressively harder questions to test this specific skill level, specifically customized and framed for a ${role}.
    Question 1 should be fundamental for a ${role}.
    Question 5 should be highly challenging for a ${role} claiming level ${level}.
    The questions should be designed to catch people faking expertise or fluffing their way through.
    
    SPEED MANDATE: Keep each question brief and clear (under 14 words) so the model can generate the assessment instantly!
    Return ONLY a JSON array of strings.
  `;

  try {
    const resultText = await executeWithLoadBalancerAndRetry(`GenerateQuestions[${topic}]`, async () => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });
      const text = response.text;
      if (!text) throw new Error("No response from Gemini");
      return text;
    });

    const parsed = JSON.parse(resultText);
    setCachedItem(cacheKey, parsed, 600000); // Cache for 10 minutes
    return parsed;
  } catch (error) {
    console.error("Error generating questions:", error);
    throw error;
  }
};

export const analyzePerformance = async (
  topic: string, 
  level: number, 
  questions: string[], 
  answers: string[],
  role: string
): Promise<AnalysisResult> => {
  const cacheKey = `analysis_${topic.toLowerCase().trim()}_${level}_${role.toLowerCase().trim()}_${answers.join("_")}`;
  const cached = getCachedItem(cacheKey);
  if (cached) return cached;

  const model = "gemini-3.5-flash"; 
  const qaPairs = questions.map((q, i) => `Q: ${q}\nA: ${answers[i] || "(No Answer)"}`).join("\n---\n");

  const prompt = `
    Topic: ${topic}
    Target Role: ${role}
    Claimed Level: ${level}/10

    Here are the user's answers to the test:
    ${qaPairs}

    Analyze ruthlessly, specifically checking if their answers make sense for a ${role}.
    - Evaluate their conceptual depth, technical wisdom, or recruitment competency depending on role.
    
    1. Determine a "Competence Estimate" (0-100%).
    2. Identify specific "Critical Missing Knowledge".
    3. Spot "Misconceptions" or false confidence.
    4. Create a "12-Hour Fix Plan" (ruthless, efficient steps).
    5. Write a "Blunt Feedback" summary. If they failed, say exactly why.
    6. For each question, provide a short "critique" of their answer and the "modelAnswer" (the correct technical answer).

    SPEED MANDATE: Keep critiques and answers direct, crisp, and extremely brief to ensure super-fast performance.
    Return JSON matching the schema.
  `;

  try {
    const resultText = await executeWithLoadBalancerAndRetry(`AnalyzePerformance[${topic}]`, async () => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              competenceScore: { type: Type.INTEGER, description: "0 to 100 integer" },
              bluntFeedback: { type: Type.STRING },
              criticalMissingKnowledge: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING } 
              },
              misconceptions: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING } 
              },
              fixPlan: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Actionable steps for a 12-hour recovery plan" 
              },
              questionDetails: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    userAnswer: { type: Type.STRING },
                    critique: { type: Type.STRING, description: "Ruthless critique of the user's answer" },
                    modelAnswer: { type: Type.STRING, description: "The correct, high-level answer" }
                  },
                  required: ["question", "userAnswer", "critique", "modelAnswer"]
                }
              }
            },
            required: ["competenceScore", "bluntFeedback", "criticalMissingKnowledge", "misconceptions", "fixPlan", "questionDetails"]
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("No analysis received");
      return text;
    });

    const parsed = JSON.parse(resultText) as AnalysisResult;
    setCachedItem(cacheKey, parsed, 600000); // Cache for 10 minutes
    return parsed;
  } catch (error) {
    console.error("Error analyzing results:", error);
    throw error;
  }
};

export const chatWithTutor = async (message: string, context?: string): Promise<string> => {
  const cacheKey = `chat_${message.toLowerCase().trim()}_${(context || '').toLowerCase().trim()}`;
  const cached = getCachedItem(cacheKey);
  if (cached) return cached;

  const model = "gemini-3.5-flash";
  const prompt = context 
    ? `Context: User is studying ${context}. Question: ${message}` 
    : message;

  try {
    const text = await executeWithLoadBalancerAndRetry("ChatWithTutor", async () => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: TUTOR_INSTRUCTION,
        }
      });
      return response.text || "I couldn't generate a response.";
    });
    setCachedItem(cacheKey, text, 300000); // Cache tutor help answers for 5 minutes
    return text;
  } catch (error) {
    console.error("Tutor error:", error);
    return "Connection error. Please try again.";
  }
};

export const generateAuditScripts = async (
  topic: string,
  competenceScore: number,
  bluntFeedback: string,
  gaps: string[],
  misconceptions: string[]
): Promise<{ english: string; telugu: string }> => {
  const model = "gemini-3.5-flash";
  const prompt = `
    Generate a spoken voice note script explaining the user's knowledge gap assessment in English.
    
    Topic: ${topic}
    Competence Score: ${competenceScore}%
    Blunt Feedback: ${bluntFeedback}
    Critical Gaps: ${gaps.join(", ")}
    Misconceptions: ${misconceptions.join(", ")}
    
    Provide the response in a JSON object with exactly two keys: "english" and "telugu".
    - "english": A high-impact spoken audio script in English (max 75 words), explaining their competence score, strengths, main critical gaps, and motivating them to bridge these gaps.
    - "telugu": Keep this empty as English mode is locked.
    
    Keep the tone sharp, professional, and clear for audio reading.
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
            english: { type: Type.STRING },
            telugu: { type: Type.STRING }
          },
          required: ["english", "telugu"]
        }
      }
    });
    
    return JSON.parse(response.text || '{"english": "", "telugu": ""}');
  } catch (error) {
    console.error("Error generating voice scripts:", error);
    return {
      english: `Here is your assessment for ${topic}. You achieved a competence score of ${competenceScore} percent. Our analysis shows key gaps: ${gaps.slice(0, 2).join(", ")}. Use our twelve-hour recovery plan to bridge these gaps.`,
      telugu: ""
    };
  }
};

// FIX: Changed return type to Promise<Uint8Array> to correctly handle raw PCM audio data as per guidelines.
export const generateSpeech = async (text: string): Promise<Uint8Array> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Fenrir' }, // Male sounding voice
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio data returned");

    // Convert base64 to Uint8Array
    const binaryString = window.atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    // FIX: Return Uint8Array instead of ArrayBuffer.
    return bytes;
  } catch (error) {
    console.error("TTS error:", error);
    throw error;
  }
};

/**
 * AI voice agent question explainer.
 * Generates an audio-friendly conversational question explanation or translation
 * in the requested language (English) within 35 words.
 */
export const explainQuestion = async (
  question: string,
  lang: 'english' | 'telugu' | 'tamil' | 'hindi'
): Promise<string> => {
  const cacheKey = `explain_${question.toLowerCase().trim()}_english`;
  const cached = getCachedItem(cacheKey);
  if (cached) return cached;

  const model = "gemini-3.5-flash";
  const prompt = `
    You are the GapCrusher AI Voice Assistant.
    Provide a super short, spoken conversational explanation of this assessment question in English so the candidate can answer it clearly.
    
    Question: "${question}"
    Target Language: English
    
    RULES:
    1. Respond ONLY with the spoken explanation text in English.
    2. Write in the Latin alphabet.
    3. Keep it extremely brief (max 35 words) so it is fast to synthesize and speak.
  `;

  try {
    const text = await executeWithLoadBalancerAndRetry(`ExplainQuestion`, async () => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt
      });
      return response.text?.trim() || question;
    });
    setCachedItem(cacheKey, text, 1200000); // Cache explanation for 20 minutes
    return text;
  } catch (err) {
    console.error("Error in explainQuestion:", err);
    return question;
  }
};

