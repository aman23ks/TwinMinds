import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import type { ChatMessage, TranscriptChunk, Settings, Suggestion } from "../lib/types";
import { fetchChatStream } from "../lib/groq";
import { v4 as uuidv4 } from "uuid";

interface ChatColumnProps {
  settings: Settings;
  transcriptChunks: TranscriptChunk[];
  chatMessages: ChatMessage[];
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
}

export function ChatColumn({ settings, transcriptChunks, chatMessages, setChatMessages }: ChatColumnProps) {
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isTyping]);

  useEffect(() => {
    const handleSuggestionClicked = (e: Event) => {
      const customEvent = e as CustomEvent<Suggestion>;
      handleSend(customEvent.detail.content, true);
    };

    document.addEventListener("suggestionClicked", handleSuggestionClicked);
    return () => {
      document.removeEventListener("suggestionClicked", handleSuggestionClicked);
    };
  }, [settings, transcriptChunks, chatMessages]); // Ensure handleSend has fresh state references


  const handleSend = async (messageContent: string, isSuggestionClick = false) => {
    if (!settings.groqApiKey) {
      alert("Please configure your Groq API Key.");
      return;
    }

    const newLabel = isSuggestionClick ? `Detailed answer to: "${messageContent}"` : messageContent;

    const userMessage: ChatMessage = {
      id: uuidv4(),
      role: "user",
      content: isSuggestionClick ? messageContent : newLabel
    };

    setChatMessages(prev => [...prev, { ...userMessage, content: newLabel }]);
    setInputValue("");
    setIsTyping(true);

    const assistantMessageId = uuidv4();
    setChatMessages(prev => [...prev, { id: assistantMessageId, role: "assistant", content: "" }]);

    try {
      const recentChunksText = transcriptChunks
        .slice(-settings.contextWindowChat)
        .map(c => c.text)
        .join("\n");
      
      const promptToUse = isSuggestionClick 
        ? `${settings.systemPromptChat}\n\nThe user selected this suggestion: "${messageContent}". Give a highly detailed elaboration utilizing only facts found in the transcript.`
        : settings.systemPromptChat;

      await fetchChatStream(
        recentChunksText,
        promptToUse,
        chatMessages,
        settings.groqApiKey,
        (token) => {
          setChatMessages(prev => prev.map(m => 
            m.id === assistantMessageId ? { ...m, content: m.content + token } : m
          ));
        }
      );
    } catch (error) {
      console.error(error);
      setChatMessages(prev => prev.map(m => 
        m.id === assistantMessageId ? { ...m, content: "Error: Failed to fetch response." } : m
      ));
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputValue.trim()) {
      handleSend(inputValue.trim());
    }
  };

  return (
    <div className="column">
      <div className="column-header">
        <span>3. Chat (Detailed Answers)</span>
        <span>SESSION-ONLY</span>
      </div>
      
      <div className="chat-container">
        <div className="chat-messages">
          <div className="chat-bubble assistant" style={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Clicking a suggestion adds it to this chat and streams a detailed answer (separate prompt, more context). User can also type questions directly. One continuous chat per session — no login, no persistence.
          </div>

          {chatMessages.map(msg => (
            <div key={msg.id}>
              {msg.role === 'user' && (
                <div className="text-xs text-muted" style={{ marginBottom: '0.25rem', textAlign: 'right' }}>YOU</div>
              )}
              {msg.role === 'assistant' && (
                <div className="text-xs text-muted" style={{ marginBottom: '0.25rem' }}>ASSISTANT</div>
              )}
              <div className={`chat-bubble ${msg.role}`}>
                {msg.content || (msg.role === 'assistant' && isTyping && (
                  <span className="typing-indicator">
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="chat-input-container">
          <input 
            type="text" 
            className="chat-input" 
            placeholder="Ask anything..." 
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isTyping}
          />
          <button 
            className="btn-primary" 
            style={{ borderRadius: 'var(--border-radius-md)' }}
            disabled={!inputValue.trim() || isTyping}
            onClick={() => handleSend(inputValue.trim())}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
