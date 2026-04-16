import { useState } from 'react';
import { Settings as SettingsIcon, Download } from 'lucide-react';
import { useSettings } from './hooks/useSettings';
import { SettingsModal } from './components/SettingsModal';
import { MicColumn } from './components/MicColumn';
import { SuggestionsColumn } from './components/SuggestionsColumn';
import { ChatColumn } from './components/ChatColumn';
import type { TranscriptChunk, SuggestionBatch, ChatMessage } from './lib/types';
import './index.css';

function App() {
  const { settings, setSettings } = useSettings();
  const [isSettingsOpen, setIsSettingsOpen] = useState(!settings.groqApiKey);

  const [transcriptChunks, setTranscriptChunks] = useState<TranscriptChunk[]>([]);
  const [suggestionBatches, setSuggestionBatches] = useState<SuggestionBatch[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const exportSession = () => {
    const sessionData = {
      timestamp: new Date().toISOString(),
      transcriptChunks,
      suggestionBatches,
      chatMessages
    };

    const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `twinmind-session-${new Date().getTime()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-brand">TwinMind — Live Suggestions Web App</div>
        <div className="header-actions">
          <div className="text-muted text-sm" style={{ display: 'flex', alignItems: 'center', marginRight: '1rem' }}>
            3-column layout • Transcript • Live Suggestions • Chat
          </div>
          <button className="btn-outline" onClick={exportSession} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Download size={16} /> Export Session
          </button>
          <button className="btn-outline" onClick={() => setIsSettingsOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <SettingsIcon size={16} /> Settings
          </button>
        </div>
      </header>
      
      <main className="main-content">
        <MicColumn 
          settings={settings} 
          transcriptChunks={transcriptChunks} 
          setTranscriptChunks={setTranscriptChunks} 
        />
        
        <SuggestionsColumn 
          settings={settings}
          transcriptChunks={transcriptChunks}
          suggestionBatches={suggestionBatches}
          setSuggestionBatches={setSuggestionBatches}
          onSuggestionClick={(sugg) => {
            // Little trick here, let's pass an external event to chat. Actually, we should lift handleSend, but we can do a hack where we set a state and chat reacts to it. 
            // We'll update the ChatColumn to accept clickedSuggestion.
            document.dispatchEvent(new CustomEvent('suggestionClicked', { detail: sugg }));
          }}
        />
        
        <ChatColumn 
          settings={settings}
          transcriptChunks={transcriptChunks}
          chatMessages={chatMessages}
          setChatMessages={setChatMessages}
        />
      </main>

      <SettingsModal 
        settings={settings} 
        onSave={setSettings} 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />
    </div>
  );
}

export default App;
