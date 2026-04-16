import { useState, useEffect } from "react";
import type { Settings } from "../lib/types";

const DEFAULT_SETTINGS: Settings = {
  groqApiKey: "",
  systemPromptLiveSuggestions: `You are an AI meeting copilot. 
Analyze the provided transcript segment and generate exactly 3 highly useful suggestions for the user. 
The suggestions can be combinations of:
1. "FACT-CHECK": if someone states a fact that might be subtly wrong or needs validation.
2. "QUESTION TO ASK": an insightful question the user can ask the other speakers to clarify or dig deeper.
3. "TALKING POINT": a good point to bring up based on the flow.
4. "CLARIFICATION": clarifying complex info mentioned.

Output MUST be valid JSON in this exact structure:
{
  "suggestions": [
    { "type": "FACT-CHECK" | "QUESTION TO ASK" | "TALKING POINT" | "CLARIFICATION", "content": "The suggestion text here" }
  ]
}`,
  systemPromptChat: `You are an AI meeting copilot. You are provided with the meeting transcript so far. 
The user will either ask a direct question or click a suggestion they found interesting.
Use the transcript context to provide a highly detailed, accurate, and insightful response.`,
  contextWindowLiveSuggestions: 15, // Include last 15 chunks
  contextWindowChat: 50 // Include last 50 chunks for deep context
};

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = localStorage.getItem("twinmind_settings");
    if (saved) {
      try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      } catch (e) {
        return DEFAULT_SETTINGS;
      }
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    localStorage.setItem("twinmind_settings", JSON.stringify(settings));
  }, [settings]);

  return { settings, setSettings };
}
