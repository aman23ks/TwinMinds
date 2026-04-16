import { useState, useRef, useEffect } from "react";
import { Mic, Square } from "lucide-react";
import type { TranscriptChunk, Settings } from "../lib/types";
import { v4 as uuidv4 } from "uuid";
import { transcribeAudioChunk } from "../lib/groq";

interface MicColumnProps {
  settings: Settings;
  transcriptChunks: TranscriptChunk[];
  setTranscriptChunks: React.Dispatch<React.SetStateAction<TranscriptChunk[]>>;
}

export function MicColumn({ settings, transcriptChunks, setTranscriptChunks }: MicColumnProps) {
  const [isRecording, setIsRecording] = useState(false);
  const isRecordingRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Auto-scroll transcript
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcriptChunks]);

  const recordNextChunk = (stream: MediaStream) => {
    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorderRef.current = mediaRecorder;
    const localChunks: Blob[] = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) localChunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      if (localChunks.length === 0) return;
      
      const currentMimeType = mediaRecorder.mimeType || 'audio/webm';
      const audioBlob = new Blob(localChunks, { type: currentMimeType });
      
      try {
        const text = await transcribeAudioChunk(audioBlob, settings.groqApiKey);
        // Filter out obvious Whisper hallucinations on empty audio/noise
        const lowerText = text.trim().toLowerCase();
        const hallucinations = ["thank you.", "thanks for watching.", "thanks.", "subscribe", "thank you so much", "thank you very much."];
        
        if (text.trim() && !hallucinations.includes(lowerText)) {
          const time = new Date();
          setTranscriptChunks(prev => [...prev, {
            id: uuidv4(),
            text: text.trim(),
            timestamp: time.toLocaleTimeString(),
            rawTime: time.getTime()
          }]);
        }
      } catch (error) {
        console.error("Transcription error:", error);
      }
    };

    mediaRecorder.start(1000);

    timeoutRef.current = window.setTimeout(() => {
      if (mediaRecorder.state === "recording") {
        mediaRecorder.stop();
        if (isRecordingRef.current) recordNextChunk(stream);
      }
    }, 30000);
  };

  const startRecording = async () => {
    if (!settings.groqApiKey) {
      alert("Please configure your Groq API Key in settings first.");
      return;
    }
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      streamRef.current = stream;
      setIsRecording(true);
      isRecordingRef.current = true;
      
      recordNextChunk(stream);
    } catch (err) {
      console.error("Error accessing microphone", err);
      alert("Error accessing microphone.");
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    isRecordingRef.current = false;
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    
    // Delay stopping tracks so MediaRecorder can finish flushing data
    setTimeout(() => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    }, 500);
  };

  return (
    <div className="column">
      <div className="column-header">
        <span>1. Mic & Transcript</span>
        <span>{isRecording ? "RECORDING" : "IDLE"}</span>
      </div>
      <div className="column-body">
        <div className="mic-status-card">
          <button 
            className={`mic-button ${isRecording ? 'recording' : ''}`}
            onClick={isRecording ? stopRecording : startRecording}
          >
            {isRecording ? <Square size={20} fill="currentColor" /> : <Mic size={20} />}
          </button>
          <div>
            <div style={{ fontWeight: 600 }}>{isRecording ? "Listening..." : "Stopped."}</div>
            <div className="text-sm text-muted">
              {isRecording ? "Transcribing in 30s chunks." : "Click to resume."}
            </div>
          </div>
        </div>

        <div style={{ flex: 1, backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '1rem', overflowY: 'auto' }}>
          {transcriptChunks.length === 0 ? (
            <div className="text-muted text-sm text-center mt-4">
              The transcript will appear here.
            </div>
          ) : (
            transcriptChunks.map((chunk) => (
              <div key={chunk.id} className="transcript-message">
                <div className="transcript-time">{chunk.timestamp}</div>
                <div style={{ fontSize: '0.95rem', lineHeight: 1.5 }}>{chunk.text}</div>
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>
      </div>
    </div>
  );
}
