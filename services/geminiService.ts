

import { GoogleGenAI, Type } from "@google/genai";
import type { AnalysisReport, QaPair } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const model = 'gemini-3-pro-preview';

export async function getInitialQuestions(topic: string, skillLevel: number): Promise<string[]> {
    const prompt = `
        You are GapCrusher, an adaptive knowledge gap detector. A user claims to have a skill level of ${skillLevel}/10 in "${topic}".
        Generate a JSON array of 5 progressively difficult questions to test their knowledge.
        The questions should escalate from fundamental concepts to complex, application-based scenarios.
        The questions must be sharp, precise, and designed to expose hidden gaps.
        Do not include any other text, introductory phrases, or explanations. Your entire response must be only the raw JSON array of strings.

        Example output for topic "React Hooks" at skill level 7:
        ["What is the second argument of the \`useEffect\` hook and what is its purpose?", "Explain the difference between \`useMemo\` and \`useCallback\`. Provide a specific code example where you would choose one over the other.", "Describe a scenario where a custom hook would be superior to a Higher-Order Component (HOC) or Render Prop pattern.", "How does the React scheduler work with hooks, and how can you leverage this for performance optimization in a large list?", "Explain the concept of 'stale closures' in the context of React hooks and provide a detailed example of how it can occur and how to fix it."]
    `;
    // FIX: Replaced raw text generation with structured JSON output using responseSchema for robustness.
    const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
            },
        },
    });
    
    const rawText = response.text;
    if (!rawText) {
        throw new Error('Empty response from API');
    }

    try {
        const questions = JSON.parse(rawText);
        if (Array.isArray(questions) && questions.every(q => typeof q === 'string')) {
            return questions;
        }
        throw new Error('Parsed data is not an array of strings.');
    } catch (e) {
        console.error("Failed to parse questions JSON:", rawText);
        throw new Error(`Could not parse the questions from the model's response.`);
    }
}

export async function getFinalAnalysis(topic: string, skillLevel: number, qaPairs: QaPair[]): Promise<AnalysisReport> {
    const transcript = qaPairs.map((qa, index) => `Question ${index + 1}: ${qa.question}\nUser's Answer: ${qa.answer}`).join('\n\n');

    const prompt = `
        You are GapCrusher, a ruthless and clinical knowledge gap analyzer. A user claimed a skill level of ${skillLevel}/10 in "${topic}".
        Here is the full transcript of their assessment:
        ---
        ${transcript}
        ---
        Based on this transcript, provide a blunt, direct, and analytical evaluation. Do not use any reassuring, encouraging, or polite language.
        Your output MUST be a single, valid JSON object. Do not include markdown formatting or any other text outside the JSON object.
        The JSON object must have the following exact keys: "competenceEstimate", "criticalMissingKnowledge", "misconceptions", "fixPlan".

        - "competenceEstimate": A number between 0 and 100, representing their actual competence. Be highly critical and unforgiving in your assessment.
        - "criticalMissingKnowledge": An array of strings. Each string must list a specific, critical knowledge area the user is demonstrably missing.
        - "misconceptions": An array of strings. Each string must describe a clear misconception or flawed understanding evident from their answers. If they grossly overestimated their skill, state it bluntly as the first point.
        - "fixPlan": An object with exactly four keys: "hours_0_3", "hours_3_6", "hours_6_9", "hours_9_12". Each key's value should be a string containing a ruthless, direct, and actionable learning task for that 3-hour block to fix the identified gaps.
    `;
    // FIX: Replaced raw text generation with structured JSON output using responseSchema for robustness.
    const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    competenceEstimate: { type: Type.NUMBER },
                    criticalMissingKnowledge: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                    },
                    misconceptions: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                    },
                    fixPlan: {
                        type: Type.OBJECT,
                        properties: {
                            hours_0_3: { type: Type.STRING },
                            hours_3_6: { type: Type.STRING },
                            hours_6_9: { type: Type.STRING },
                            hours_9_12: { type: Type.STRING },
                        },
                        required: ['hours_0_3', 'hours_3_6', 'hours_6_9', 'hours_9_12'],
                    },
                },
                required: [
                    'competenceEstimate',
                    'criticalMissingKnowledge',
                    'misconceptions',
                    'fixPlan',
                ],
            },
        },
    });
    
    const rawText = response.text;
    if (!rawText) {
        throw new Error('Empty response from API for analysis');
    }

    try {
        const report = JSON.parse(rawText);
        // Add validation for the report structure here if needed
        return report as AnalysisReport;
    } catch (e) {
        console.error("Failed to parse report JSON:", rawText);
        throw new Error(`Could not parse the analysis report from the model's response.`);
    }
}
