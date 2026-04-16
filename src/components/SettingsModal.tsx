import { X } from "lucide-react";
import type { Settings } from "../lib/types";

interface SettingsModalProps {
  settings: Settings;
  onSave: (newSettings: Settings) => void;
  onClose: () => void;
  isOpen: boolean;
}

export function SettingsModal({ settings, onSave, onClose, isOpen }: SettingsModalProps) {
  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newSettings: Settings = {
      groqApiKey: formData.get("groqApiKey") as string,
      systemPromptLiveSuggestions: formData.get("systemPromptLiveSuggestions") as string,
      systemPromptChat: formData.get("systemPromptChat") as string,
      contextWindowLiveSuggestions: parseInt(formData.get("contextWindowLiveSuggestions") as string) || 15,
      contextWindowChat: parseInt(formData.get("contextWindowChat") as string) || 50,
    };
    onSave(newSettings);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>TwinMind Settings</h2>
          <button onClick={onClose}><X size={24} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="groqApiKey">Groq API Key (required)</label>
            <input 
              type="password" 
              name="groqApiKey" 
              id="groqApiKey" 
              defaultValue={settings.groqApiKey} 
              placeholder="gsk_..." 
              required 
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="systemPromptLiveSuggestions">Live Suggestions Prompt</label>
            <textarea 
              name="systemPromptLiveSuggestions" 
              id="systemPromptLiveSuggestions" 
              defaultValue={settings.systemPromptLiveSuggestions}
              rows={6}
            />
          </div>

          <div className="form-group">
            <label htmlFor="systemPromptChat">Chat (Detailed Answer) Prompt</label>
            <textarea 
              name="systemPromptChat" 
              id="systemPromptChat" 
              defaultValue={settings.systemPromptChat}
              rows={4}
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label htmlFor="contextWindowLiveSuggestions">Suggestions Context Window (chunks)</label>
              <input 
                type="number" 
                name="contextWindowLiveSuggestions" 
                id="contextWindowLiveSuggestions"
                defaultValue={settings.contextWindowLiveSuggestions}
                min={1}
              />
            </div>
            
            <div className="form-group" style={{ flex: 1 }}>
              <label htmlFor="contextWindowChat">Chat Context Window (chunks)</label>
              <input 
                type="number" 
                name="contextWindowChat" 
                id="contextWindowChat"
                defaultValue={settings.contextWindowChat}
                min={1}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">Save Settings</button>
          </div>
        </form>
      </div>
    </div>
  );
}
