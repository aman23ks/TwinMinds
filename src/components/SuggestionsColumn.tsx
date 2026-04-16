import { useState, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import type { SuggestionBatch, TranscriptChunk, Settings, Suggestion } from "../lib/types";
import { fetchLiveSuggestions } from "../lib/groq";
import { v4 as uuidv4 } from "uuid";

interface SuggestionsColumnProps {
  settings: Settings;
  transcriptChunks: TranscriptChunk[];
  suggestionBatches: SuggestionBatch[];
  setSuggestionBatches: React.Dispatch<React.SetStateAction<SuggestionBatch[]>>;
  onSuggestionClick: (suggestion: Suggestion) => void;
}

export function SuggestionsColumn({ 
  settings, 
  transcriptChunks, 
  suggestionBatches, 
  setSuggestionBatches,
  onSuggestionClick
}: SuggestionsColumnProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [secondsToRefresh, setSecondsToRefresh] = useState(30);

  const performRefresh = async () => {
    if (!settings.groqApiKey) return;
    if (transcriptChunks.length === 0) return;
    
    setIsRefreshing(true);
    
    try {
      const recentChunks = transcriptChunks
        .slice(-settings.contextWindowLiveSuggestions)
        .map(c => c.text)
        .join("\n");

      const result = await fetchLiveSuggestions(
        recentChunks, 
        settings.systemPromptLiveSuggestions,
        settings.groqApiKey
      );

      if (result && result.suggestions && result.suggestions.length > 0) {
        const newBatch: SuggestionBatch = {
          id: uuidv4(),
          timestamp: new Date().toLocaleTimeString(),
          suggestions: result.suggestions.map((s: any) => ({
            id: uuidv4(),
            type: s.type || "TALKING POINT",
            content: s.content
          }))
        };
        
        setSuggestionBatches(prev => [newBatch, ...prev]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsRefreshing(false);
      setSecondsToRefresh(30);
    }
  };

  useEffect(() => {
    if (!settings.groqApiKey || transcriptChunks.length === 0) return;

    const timer = setInterval(() => {
      setSecondsToRefresh(prev => {
        if (prev <= 1) {
          performRefresh();
          return 30; // Will be reset by performRefresh anyway, but good safety
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [settings.groqApiKey, transcriptChunks]);

  const getTagClass = (type: string) => {
    if (type.includes("FACT")) return "tag-fact-check";
    if (type.includes("QUESTION")) return "tag-question";
    return "tag-point";
  };

  return (
    <div className="column">
      <div className="column-header">
        <span>2. Live Suggestions</span>
        <span>{suggestionBatches.length} Batches</span>
      </div>
      <div className="column-body" style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <button 
            className="btn-outline" 
            onClick={performRefresh}
            disabled={isRefreshing}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
            {isRefreshing ? "Refreshing..." : "Reload suggestions"}
          </button>
          
          <div className="text-xs text-muted">
            auto-refresh in {secondsToRefresh}s
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {suggestionBatches.length === 0 ? (
            <div className="text-muted text-sm text-center mt-8">
              Suggestions will appear here automatically based on context.
            </div>
          ) : (
            suggestionBatches.map((batch, index) => (
              <div key={batch.id}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {batch.suggestions.map((suggestion) => (
                    <div 
                      key={suggestion.id} 
                      className="suggestion-card"
                      onClick={() => onSuggestionClick(suggestion)}
                    >
                      <span className={`suggestion-tag ${getTagClass(suggestion.type)}`}>
                        {suggestion.type}
                      </span>
                      <div className="suggestion-content">
                        {suggestion.content}
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="suggestion-batch-divider">
                  <span>BATCH {suggestionBatches.length - index} • {batch.timestamp}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
