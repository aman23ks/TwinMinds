export interface Settings {
  groqApiKey: string;
  systemPromptLiveSuggestions: string;
  systemPromptChat: string;
  contextWindowLiveSuggestions: number;
  contextWindowChat: number;
}

export interface TranscriptChunk {
  id: string;
  text: string;
  timestamp: string; // ISO string or simple time string
  rawTime: number;
}

export type SuggestionType = "FACT-CHECK" | "QUESTION TO ASK" | "TALKING POINT" | "CLARIFICATION";

export interface Suggestion {
  id: string;
  type: SuggestionType;
  content: string;
}

export interface SuggestionBatch {
  id: string;
  timestamp: string;
  suggestions: Suggestion[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}
