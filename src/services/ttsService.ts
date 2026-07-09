import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

let audioContext: AudioContext | null = null;

export async function generateSpeech(text: string, options?: { onStart?: () => void, voiceType?: 'guide' | 'narrator', speed?: 'slow' | 'medium' | 'fast', onProgress?: (elapsed: number, duration: number) => void }): Promise<void> {
  if (!text) return;

  try {
    const isNarrator = options?.voiceType === 'narrator';
    const speed = options?.speed || 'medium';
    const ttsPrompt = isNarrator 
      ? `Narrate this story text with wonder and magic: ${text}`
      : `Say this slowly, warmly, and very clearly for a 5-year-old child: ${text}`;

    let voiceName = isNarrator ? 'Charon' : 'Puck';
    if (isNarrator) {
      if (speed === 'slow') voiceName = 'Fenrir';
      else if (speed === 'fast') voiceName = 'Aoede';
    } else {
      if (speed === 'slow') voiceName = 'Aoede';
      else if (speed === 'fast') voiceName = 'Kore';
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: ttsPrompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { 
              voiceName: voiceName 
            },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      if (options?.onStart) options.onStart();
      await playPcmBase64(base64Audio, { speed, onProgress: options?.onProgress });
    }
  } catch (error: any) {
    console.error("TTS Generation Error:", error);
    if (error?.message?.includes("429") || error?.status === "RESOURCE_EXHAUSTED" || error?.message?.includes("RESOURCE_EXHAUSTED")) {
      throw new Error("QUOTA_EXCEEDED");
    }
    throw error;
  }
}

export async function getSpeechData(text: string, voiceType: 'guide' | 'narrator' = 'guide', speed: 'slow' | 'medium' | 'fast' = 'medium'): Promise<string | null> {
  if (!text) return null;
  try {
    const isNarrator = voiceType === 'narrator';
    const ttsPrompt = isNarrator 
      ? `Narrate this story text with wonder and magic: ${text}`
      : `Say this slowly, warmly, and very clearly for a 5-year-old child: ${text}`;

    let voiceName = isNarrator ? 'Charon' : 'Puck';
    if (isNarrator) {
      if (speed === 'slow') voiceName = 'Fenrir';
      else if (speed === 'fast') voiceName = 'Aoede';
    } else {
      if (speed === 'slow') voiceName = 'Aoede';
      else if (speed === 'fast') voiceName = 'Kore';
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: ttsPrompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { 
              voiceName: voiceName 
            },
          },
        },
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
  } catch (error) {
    console.error("Pre-generation failed:", error);
    return null;
  }
}

let activeSources: AudioBufferSourceNode[] = [];

export async function playPcmBase64(
  base64: string, 
  options?: { 
    speed?: 'slow' | 'medium' | 'fast', 
    onProgress?: (elapsed: number, duration: number) => void 
  }
) {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }

  if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  // Gemini TTS usually returns mono 16-bit PCM at 24kHz
  const float32Data = new Float32Array(bytes.length / 2);
  for (let i = 0; i < float32Data.length; i++) {
    const int16 = (bytes[i * 2 + 1] << 8) | bytes[i * 2];
    // Convert to signed 16-bit if necessary and normalize to -1.0 to 1.0
    const signedInt16 = int16 >= 0x8000 ? int16 - 0x10000 : int16;
    float32Data[i] = signedInt16 / 32768.0;
  }

  const audioBuffer = audioContext.createBuffer(1, float32Data.length, 24000);
  audioBuffer.getChannelData(0).set(float32Data);

  const source = audioContext.createBufferSource();
  source.buffer = audioBuffer;
  
  const speed = options?.speed || 'medium';
  const playbackRate = speed === 'slow' ? 0.72 : speed === 'fast' ? 1.3 : 1.0;
  source.playbackRate.value = playbackRate;

  source.connect(audioContext.destination);
  
  let progressInterval: any = null;
  if (options?.onProgress) {
    const startTime = audioContext.currentTime;
    const playedDuration = audioBuffer.duration / playbackRate;
    progressInterval = setInterval(() => {
      if (!audioContext) return;
      const elapsed = audioContext.currentTime - startTime;
      if (elapsed >= playedDuration) {
        clearInterval(progressInterval);
        options.onProgress(playedDuration, playedDuration);
      } else {
        options.onProgress(elapsed, playedDuration);
      }
    }, 45);
  }

  activeSources.push(source);

  return new Promise<void>((resolve) => {
    source.onended = () => {
      if (progressInterval) {
        clearInterval(progressInterval);
      }
      activeSources = activeSources.filter(s => s !== source);
      resolve();
    };
    try {
      source.start();
    } catch (e) {
      console.warn("Failed to start audio source", e);
      resolve();
    }
  });
}

/**
 * Utility to stop any ongoing speech if we were to manage it here.
 */
export function stopSpeech() {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
  activeSources.forEach(source => {
    try {
      source.stop();
    } catch (e) {
      // already stopped or not started
    }
  });
  activeSources = [];
}
