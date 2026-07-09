import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateSpeech } from '../services/ttsService';

import { playPcmBase64 } from '../services/ttsService';

const badWords = [
  'fuck', 'shit', 'bitch', 'ass', 'damn', 'bastard', 'cunt', 'dick', 'pussy', 'slut', 'whore', 'piss', 'crap'
];

export function maskProfanities(text: string): string {
  if (!text) return "";
  let masked = text;
  for (const word of badWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    masked = masked.replace(regex, (match) => '*'.repeat(match.length));
  }
  return masked;
}

interface SpeechItem {
  text: string;
  voiceType: 'guide' | 'narrator';
  audioData?: string; // Pre-generated base64 PCM
}

interface VoiceInterfaceProps {
  onSpeechResult: (text: string) => void;
  isListening: boolean;
  setIsListening: (val: boolean) => void;
  speechQueue?: SpeechItem[];
  onSpeakingStateChange?: (state: 'idle' | 'preparing' | 'speaking') => void;
  onNarrationStarted?: (text: string, voiceType: 'guide' | 'narrator') => void;
  onNarrationFinished?: () => void;
  onNoSpeechDetected?: () => void;
  disabled?: boolean;
  speed?: 'slow' | 'medium' | 'fast';
  onWordHighlight?: (text: string | null, wordIndex: number | null, voiceType: 'guide' | 'narrator' | null) => void;
  inputMode?: 'audio' | 'text';
  isAudioDisabled?: boolean;
  suggestions?: string[];
}

export const VoiceInterface: React.FC<VoiceInterfaceProps> = ({ 
  onSpeechResult, 
  isListening, 
  setIsListening,
  speechQueue = [],
  onSpeakingStateChange,
  onNarrationStarted,
  onNarrationFinished,
  onNoSpeechDetected,
  disabled,
  speed = 'medium',
  onWordHighlight,
  inputMode = 'audio',
  isAudioDisabled = false,
  suggestions = []
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [typedInput, setTypedInput] = useState("");
  const lastProcessedQueue = useRef<string>("");
  const hasReceivedResult = useRef<boolean>(false);
  const isInternalSpeaking = useRef(false);

  useEffect(() => {
    if (isPreparing) {
      onSpeakingStateChange?.('preparing');
    } else if (isSpeaking) {
      onSpeakingStateChange?.('speaking');
    } else {
      onSpeakingStateChange?.('idle');
    }
  }, [isSpeaking, isPreparing, onSpeakingStateChange]);

  const recognitionRef = useRef<any>(null);
  const silenceTimerRef = useRef<any>(null);

  const stopRecognition = useCallback((keepState = false) => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      console.log("Stopping voice recognition...");
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch (e) {
        console.warn("Error stopping recognition:", e);
      }
      recognitionRef.current = null;
      if (!keepState) {
        setIsListening(false);
      }
    }
  }, [setIsListening]);

  const startListening = useCallback(() => {
    if (inputMode === 'text') return;
    if (isSpeaking || isPreparing || disabled) {
      console.warn("Start listening blocked: isSpeaking=", isSpeaking, "isPreparing=", isPreparing, "disabled=", disabled);
      return;
    }
    
    if (!('webkitSpeechRecognition' in window)) {
      alert("Oops! Your browser doesn't support talking yet. Try Chrome!");
      return;
    }

    console.log("Initiating voice recognition...");

    // Stop any existing session but keep the state 'true' if we're recycling
    stopRecognition(true);

    try {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        console.log("Voice recognition started successfully");
        setIsListening(true);
        setLiveTranscript("");
        hasReceivedResult.current = false;
      };

      recognition.onspeechstart = () => {
        console.log("Speech detected...");
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = 0; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const currentTranscript = (finalTranscript + interimTranscript).trim();
        const masked = maskProfanities(currentTranscript);
        if (masked) {
          setLiveTranscript(masked);
        }

        // Reset silence timer on any speech result to allow pausing mid-sentence
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }

        if (masked) {
          silenceTimerRef.current = setTimeout(() => {
            console.log("Custom silence threshold reached. Submitting text:", masked);
            hasReceivedResult.current = true;
            onSpeechResult(masked);
            stopRecognition();
            setTimeout(() => setLiveTranscript(""), 1500);
          }, 3500); // 3.5 seconds of silence allowed before auto-submission
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Voice recognition error:", event.error);
        
        if (event.error === 'not-allowed') {
          alert("Sparky can't hear you! Please allow microphone access in your browser settings.");
        }
        
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        console.log("Voice recognition session ended");
        setIsListening(false);
        recognitionRef.current = null;
        
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }
        
        if (!hasReceivedResult.current) {
          console.log("No speech result received before session ended");
          onNoSpeechDetected?.();
        }
      };

      recognition.start();
    } catch (error) {
      console.error("Failed to start speech recognition:", error);
      setIsListening(false);
    }
  }, [isSpeaking, isPreparing, disabled, onSpeechResult, setIsListening, onNoSpeechDetected, stopRecognition]);

  useEffect(() => {
    return () => {
      stopRecognition();
    };
  }, [stopRecognition]);

  useEffect(() => {
    if (disabled && recognitionRef.current) {
      stopRecognition();
    }
  }, [disabled, stopRecognition]);

  useEffect(() => {
    if (!isListening && recognitionRef.current) {
      stopRecognition();
    }
  }, [isListening, stopRecognition]);

  const speakFallback = useCallback((text: string, voiceType: 'guide' | 'narrator' = 'guide') => {
    if (!text || !window.speechSynthesis) return;
    
    // Cancel any previous speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    
    // Attempt to differentiate voices even in fallback
    let voice;
    if (voiceType === 'narrator') {
      // Look for a deeper or more formal voice for narrator
      voice = voices.find(v => v.name.includes('Premium') && v.lang.startsWith('en')) ||
              voices.find(v => v.name.includes('Male') && v.lang.startsWith('en')) ||
              voices.find(v => v.lang.startsWith('en-GB'));
    } else {
      // Look for a friendlier voice for Sparky
      voice = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en')) ||
              voices.find(v => (v.name.includes('Female') || v.name.includes('Natural')) && v.lang.startsWith('en'));
    }

    if (voice) utterance.voice = voice;
    utterance.rate = voiceType === 'narrator' ? 0.85 : 0.8; 
    utterance.pitch = voiceType === 'narrator' ? 0.9 : 1.1;
    
    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPreparing(false);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPreparing(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPreparing(false);
    };
    
    window.speechSynthesis.speak(utterance);
  }, []);

  const processQueue = useCallback(async (items: SpeechItem[]) => {
    if (!items.length || isInternalSpeaking.current) return;
    
    const queueId = JSON.stringify(items);
    if (queueId === lastProcessedQueue.current) return;
    lastProcessedQueue.current = queueId;

    isInternalSpeaking.current = true;
    setIsPreparing(true);
    
    try {
      for (const item of items) {
        if (!item.text) continue;
        
        onNarrationStarted?.(item.text, item.voiceType);
        onWordHighlight?.(item.text, 0, item.voiceType);
        
        if (isAudioDisabled) {
          setIsPreparing(false);
          setIsSpeaking(false);
          onWordHighlight?.(item.text, null, item.voiceType);
          await new Promise(r => setTimeout(r, 450));
          continue;
        }
        
        try {
          if (item.audioData) {
            setIsPreparing(false);
            setIsSpeaking(true);
            await playPcmBase64(item.audioData, {
              speed: speed as 'slow' | 'medium' | 'fast',
              onProgress: (elapsed, duration) => {
                const words = item.text.split(/\s+/).filter(Boolean);
                const ratio = elapsed / duration;
                const wordIdx = Math.min(Math.floor(ratio * words.length), words.length - 1);
                onWordHighlight?.(item.text, wordIdx, item.voiceType);
              }
            });
          } else {
            await generateSpeech(item.text, {
              voiceType: item.voiceType,
              speed: speed as 'slow' | 'medium' | 'fast',
              onStart: () => {
                setIsPreparing(false);
                setIsSpeaking(true);
              },
              onProgress: (elapsed, duration) => {
                const words = item.text.split(/\s+/).filter(Boolean);
                const ratio = elapsed / duration;
                const wordIdx = Math.min(Math.floor(ratio * words.length), words.length - 1);
                onWordHighlight?.(item.text, wordIdx, item.voiceType);
              }
            });
          }
        } catch (e) {
          console.warn(`TTS failed for ${item.voiceType}, falling back`, e);
          await new Promise<void>((resolve) => {
            const utterance = new SpeechSynthesisUtterance(item.text);
            
            const voices = window.speechSynthesis.getVoices();
            const voice = item.voiceType === 'narrator' 
              ? voices.find(v => v.lang.startsWith('en-GB')) 
              : voices.find(v => v.lang.startsWith('en-US'));
            if (voice) utterance.voice = voice;

            // Set rates based on speed setting
            const fallbackRate = speed === 'slow' ? 0.65 : speed === 'fast' ? 1.3 : 0.95;
            utterance.rate = fallbackRate;

            utterance.onstart = () => { 
              setIsPreparing(false); 
              setIsSpeaking(true); 
            };
            utterance.onboundary = (event) => {
              if (event.name === 'word') {
                const textBeforeChar = item.text.substring(0, event.charIndex);
                const wordsBefore = textBeforeChar.trim().split(/\s+/).filter(Boolean);
                onWordHighlight?.(item.text, wordsBefore.length, item.voiceType);
              }
            };
            utterance.onend = () => resolve();
            utterance.onerror = () => resolve();
            window.speechSynthesis.speak(utterance);
          });
        }
        
        onWordHighlight?.(null, null, null);
        setIsSpeaking(false);
        // Small gap between speakers
        await new Promise(r => setTimeout(r, 450));
      }
      
      onNarrationFinished?.();
    } finally {
      isInternalSpeaking.current = false;
      setIsSpeaking(false);
      setIsPreparing(false);
      onWordHighlight?.(null, null, null);
    }
  }, [onNarrationStarted, onNarrationFinished, speed, onWordHighlight, isAudioDisabled]);

  useEffect(() => {
    if (speechQueue.length > 0) {
      processQueue(speechQueue);
    } else {
      lastProcessedQueue.current = "";
    }
  }, [speechQueue, processQueue]);

  useEffect(() => {
    if (isAudioDisabled) {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    }
  }, [isAudioDisabled]);

  useEffect(() => {
    // Keep alive for Web Speech fallback
    const loadVoices = () => window.speechSynthesis.getVoices();
    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  useEffect(() => {
    // Auto-trigger recognition if the parent sets isListening to true
    if (isListening && !isSpeaking && !isPreparing && !disabled && inputMode !== 'text') {
      // Small timeout to ensure everything is ready
      const timer = setTimeout(() => {
        try {
          startListening();
        } catch (e) {
          console.warn("Recognition already started or failed:", e);
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isListening, isSpeaking, isPreparing, disabled, startListening, inputMode]);

  if (inputMode === 'text') {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (typedInput.trim()) {
            const masked = maskProfanities(typedInput);
            onSpeechResult(masked);
            setTypedInput("");
          }
        }}
        className="w-full max-w-sm px-4 flex flex-col items-center gap-3"
      >
        {suggestions && suggestions.length > 0 && !disabled && !isSpeaking && !isPreparing && (
          <div className="w-full flex flex-col items-center gap-1.5 mb-1">
            <span className="text-[9px] font-black uppercase text-[#8b4513]/50 tracking-wider">Tap to choose:</span>
            <div className="flex flex-wrap justify-center gap-1.5 max-h-24 overflow-y-auto py-1">
              {suggestions.map((suggestion, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const masked = maskProfanities(suggestion);
                    onSpeechResult(masked);
                  }}
                  className="bg-brand-accent hover:brightness-105 border border-black/5 px-3 py-1.5 rounded-xl text-[10px] font-black text-brand-deep shadow-sm transition-all cursor-pointer transform hover:scale-[1.03] active:scale-[0.97]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="relative w-full flex items-center bg-white/95 border-4 border-brand-accent/20 rounded-2xl p-1.5 focus-within:border-brand-accent shadow-md transition-all duration-300">
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            disabled={disabled || isSpeaking || isPreparing}
            placeholder={disabled ? "Sparky is building the next page..." : "Type your story ideas..."}
            className="flex-1 bg-transparent px-3 py-2 text-sm font-semibold text-brand-deep outline-none placeholder-brand-deep/40"
            maxLength={120}
          />
          <button
            type="submit"
            disabled={disabled || isSpeaking || isPreparing || !typedInput.trim()}
            className="bg-red-500 hover:bg-red-600 disabled:opacity-40 text-white font-black h-9 px-4 rounded-xl text-xs tracking-widest uppercase border-b-2 border-black/10 active:scale-95 transition-all flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>SEND</span> ⭐
          </button>
        </div>
        <div className="text-center min-h-[3rem] flex flex-col items-center justify-center">
          <span className="text-[10px] uppercase tracking-[0.3em] font-black text-[#8b4513]/40">
            {isSpeaking || isPreparing ? "Sparky is speaking..." : "Type any thoughts or ideas and press enter"}
          </span>
          {(isSpeaking || isPreparing) && (
            <div className="mt-2 flex gap-1">
               <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-brand-accent rounded-full" />
               <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.3 }} className="w-1.5 h-1.5 bg-brand-accent rounded-full" />
               <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.6 }} className="w-1.5 h-1.5 bg-brand-accent rounded-full" />
            </div>
          )}
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-sm">
      {!isListening && suggestions && suggestions.length > 0 && !disabled && !isSpeaking && !isPreparing && (
        <div className="w-full flex flex-col items-center gap-1.5 mb-1 text-center">
          <span className="text-[9px] font-black uppercase text-[#8b4513]/55 tracking-widest bg-[#8b4513]/5 px-3 py-1 rounded-full border border-[#8b4513]/10">💡 Story Ideas</span>
          <div className="flex flex-wrap justify-center gap-2 py-1 max-h-24 overflow-y-auto">
            {suggestions.map((suggestion, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  const masked = maskProfanities(suggestion);
                  onSpeechResult(masked);
                }}
                className="bg-brand-accent hover:brightness-105 border border-black/5 px-3 py-1.5 rounded-xl text-[10px] font-extrabold text-[#5c2c16] shadow-sm transition-all cursor-pointer transform hover:scale-[1.03] active:scale-[0.97]"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="relative group">
        {/* Pulsing Aura */}
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: [1, 1.3, 1] }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="absolute inset-0 bg-red-500 rounded-full blur-2xl opacity-40 pointer-events-none"
              transition={{ duration: 2, repeat: Infinity }}
            />
          )}
        </AnimatePresence>

        <button
          onClick={(e) => {
            e.preventDefault();
            if (isListening) {
              if (liveTranscript && liveTranscript.trim().length > 0) {
                console.log("User manually stopped recording. Submitting text:", liveTranscript);
                hasReceivedResult.current = true;
                onSpeechResult(liveTranscript);
              }
              stopRecognition();
              setLiveTranscript("");
            } else {
              startListening();
            }
          }}
          disabled={!isListening && (isSpeaking || isPreparing || disabled)}
          className={`relative w-28 h-28 flex items-center justify-center rounded-full border-8 border-white/20 transition-all duration-300 shadow-2xl ${
            isListening 
              ? 'bg-white shadow-[0_0_40px_rgba(255,255,255,0.4)] scale-110' 
              : 'bg-red-500/80 hover:bg-red-500 hover:scale-105 active:scale-95'
          } disabled:opacity-30 disabled:cursor-not-allowed`}
          id="mic-button"
        >
          <AnimatePresence mode="wait">
            {isListening ? (
              <motion.div
                key="mic-on"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="w-10 h-10 bg-red-500 rounded-md flex items-center justify-center shadow-lg"
              >
                <div className="w-5 h-5 bg-white rounded-sm" />
              </motion.div>
            ) : (
              <motion.div
                key="mic-off"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
              >
                <Mic className="text-white w-10 h-10" />
              </motion.div>
            )}
          </AnimatePresence>
        </button>
      </div>

      <div className="text-center min-h-[4rem] flex flex-col items-center justify-center">
        <AnimatePresence>
          {liveTranscript && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-black/5 backdrop-blur-md px-4 py-2 rounded-xl border border-black/10 text-brand-deep font-bold mb-4 max-w-xs text-center italic shadow-sm"
            >
              "{liveTranscript}"
            </motion.div>
          )}
        </AnimatePresence>

        <span className="text-xs uppercase tracking-[0.4em] font-black text-[#8b4513]/40">
          {isListening ? (disabled ? "Waiting..." : "Listening...") : (isSpeaking || isPreparing) ? "Sparky is talking" : "Tap to talk"}
        </span>
        
        {isListening && !disabled && (
          <div className="flex flex-col items-center gap-3 mt-3">
             <div className="flex justify-center gap-1.5 h-8 items-center">
              {[1, 2, 3, 4, 5, 4, 3, 2, 1].map((h, i) => (
                <motion.div
                  key={i}
                  className="w-1 bg-[#8b4513]/40 rounded-full"
                  animate={{ height: ['40%', '100%', '40%'] }}
                  transition={{ 
                    duration: 0.5, 
                    repeat: Infinity, 
                    delay: i * 0.05,
                    ease: "easeInOut"
                  }}
                />
              ))}
            </div>
            <p className="text-[10px] text-[#8b4513]/60 uppercase tracking-widest font-black">Sparky is listening...</p>
          </div>
        )}

        {(isSpeaking || isPreparing) && (
          <div className="mt-4 flex flex-col items-center gap-2">
            <div className="flex gap-1">
               <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-brand-accent rounded-full" />
               <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.3 }} className="w-1.5 h-1.5 bg-brand-accent rounded-full" />
               <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.6 }} className="w-1.5 h-1.5 bg-brand-accent rounded-full" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
