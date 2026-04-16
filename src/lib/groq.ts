export async function fetchLiveSuggestions(
  transcriptContext: string,
  systemPrompt: string,
  apiKey: string
): Promise<any> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Here is the recent transcript:\n\n${transcriptContext}` }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq API Error: ${response.statusText}`);
  }

  const data = await response.json();
  try {
    return JSON.parse(data.choices[0].message.content);
  } catch (e) {
    console.error("Failed to parse JSON from Groq:", e);
    return { suggestions: [] };
  }
}

export async function fetchChatStream(
  transcriptContext: string,
  systemPrompt: string,
  chatHistory: {role: string, content: string}[],
  apiKey: string,
  onToken: (token: string) => void
): Promise<void> {
  const messages = [
    { role: "system", content: systemPrompt + `\n\nFull Transcript Context:\n${transcriptContext}` },
    ...chatHistory.map(m => ({
      role: m.role,
      content: m.content
    }))
  ];

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages,
      stream: true,
      temperature: 0.5,
      max_tokens: 1000,
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq API Error: ${response.statusText}`);
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder("utf-8");

  if (!reader) return;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split("\n").filter((line) => line.trim() !== "");

    for (const line of lines) {
      if (line.replace(/^data: /, "") === "[DONE]") {
        return;
      }
      try {
        const parsed = JSON.parse(line.replace(/^data: /, ""));
        const token = parsed.choices[0]?.delta?.content;
        if (token) onToken(token);
      } catch (e) {}
    }
  }
}

export async function transcribeAudioChunk(
  audioBlob: Blob,
  apiKey: string
): Promise<string> {
  const formData = new FormData();
  let extension = "webm";
  if (audioBlob.type.includes("mp4")) extension = "mp4";
  else if (audioBlob.type.includes("ogg")) extension = "ogg";
  else if (audioBlob.type.includes("wav")) extension = "wav";

  formData.append("file", audioBlob, `chunk.${extension}`);
  formData.append("model", "whisper-large-v3");
  formData.append("response_format", "json");
  formData.append("temperature", "0.2");
  formData.append("language", "en");

  const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Groq Whisper Error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.text || "";
}
