import { useState, useCallback, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { THEMES } from './data/themes';
import confetti from 'canvas-confetti';
import { StoryBook } from './components/StoryBook';
import { VoiceInterface } from './components/VoiceInterface';
import { ActionButtons } from './components/ActionButtons';
import { BigHeartLogo } from './components/BigHeartLogo';
import { chatWithSparky } from './services/geminiService';
import { generateStoryImage } from './services/imageService';
import { getSpeechData } from './services/ttsService';
import { StoryPageData, SparkyResponse } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, PartyPopper, Volume2 } from 'lucide-react';

const STEPS = [
  { label: "Hero", desc: "Design character", num: 1, range: [0, 1] },
  { label: "Setting", desc: "Place & mood", num: 2, range: [2, 3] },
  { label: "Problem", desc: "Define problem", num: 3, range: [4] },
  { label: "Attempts", desc: "Hero acts", num: 4, range: [5, 6, 7] },
  { label: "Ending", desc: "Happy resolution", num: 5, range: [8, 9] },
  { label: "Review", desc: "Finish book", num: 6, range: [10] }
];

export default function App() {
  const [isStarted, setIsStarted] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [pages, setPages] = useState<StoryPageData[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [isAwaitingSparky, setIsAwaitingSparky] = useState(false);
  const [isImageGenerating, setIsImageGenerating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingState, setSpeakingState] = useState<'idle' | 'preparing' | 'speaking'>('idle');
  const [sparkyVoice, setSparkyVoice] = useState("");
  const [speechQueue, setSpeechQueue] = useState<{ text: string, voiceType: 'guide' | 'narrator' }[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [currentSuggestions, setCurrentSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  // Track which voice is currently speaking to show/hide bubbles on specific pages
  const [currentSpeaker, setCurrentSpeaker] = useState<'guide' | 'narrator' | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // New states for the theme-specific multi-step co-creation
  const [selectedThemeId, setSelectedThemeId] = useState<string>("courage");
  const [bookTitle, setBookTitle] = useState<string>("My Magical Adventure");

  // User settings and narration options
  const [narrationSpeed, setNarrationSpeed] = useState<'slow' | 'medium' | 'fast'>(() => {
    return (localStorage.getItem('sparky_speed') as 'slow' | 'medium' | 'fast') || 'medium';
  });
  const [isAssistedMode, setIsAssistedMode] = useState<boolean>(() => {
    return localStorage.getItem('sparky_assisted') === 'true';
  });
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [inputMode, setInputMode] = useState<'audio' | 'text'>(() => {
    return (localStorage.getItem('sparky_input_mode') as 'audio' | 'text') || 'audio';
  });
  const [isAudioDisabled, setIsAudioDisabled] = useState<boolean>(() => {
    return localStorage.getItem('sparky_audio_disabled') === 'true';
  });
  const [artStyle, setArtStyle] = useState<'claymation' | 'flat_vector' | 'watercolor' | 'crayon'>(() => {
    return (localStorage.getItem('sparky_art_style') as 'claymation' | 'flat_vector' | 'watercolor' | 'crayon') || 'claymation';
  });

  const handleSetArtStyle = (style: 'claymation' | 'flat_vector' | 'watercolor' | 'crayon') => {
    setArtStyle(style);
    localStorage.setItem('sparky_art_style', style);
  };

  // Word highlights tracking
  const [highlightText, setHighlightText] = useState<string | null>(null);
  const [activeWordIndex, setActiveWordIndex] = useState<number | null>(null);

  // Assisted mode timer state
  const [showAssistedOverlay, setShowAssistedOverlay] = useState(false);

  const handleSetInputMode = (mode: 'audio' | 'text') => {
    setInputMode(mode);
    localStorage.setItem('sparky_input_mode', mode);
  };

  const handleSetAudioDisabled = (val: boolean) => {
    setIsAudioDisabled(val);
    localStorage.setItem('sparky_audio_disabled', String(val));
    if (val) {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    }
  };

  const handleSetNarrationSpeed = (speed: 'slow' | 'medium' | 'fast') => {
    setNarrationSpeed(speed);
    localStorage.setItem('sparky_speed', speed);
  };

  const handleSetAssistedMode = (val: boolean) => {
    setIsAssistedMode(val);
    localStorage.setItem('sparky_assisted', String(val));
    if (!val) setShowAssistedOverlay(false);
  };

  // Assisted Mode overlay tracker
  useEffect(() => {
    if (!isAssistedMode || !isListening || isAwaitingSparky || isImageGenerating || isFinished) {
      setShowAssistedOverlay(false);
      return;
    }

    // Start 5s inactivity timer
    const timer = setTimeout(() => {
      setShowAssistedOverlay(true);
    }, 5000);

    return () => clearTimeout(timer);
  }, [isAssistedMode, isListening, isAwaitingSparky, isImageGenerating, isFinished, currentPage, sparkyVoice]);

  const handleStart = async () => {
    // Prime the audio context - MUST be first and direct
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance("Let's go!");
      utter.volume = 0.01; // Tiny but audible to "unlock" the browser audio
      utter.rate = 10; // Very fast
      window.speechSynthesis.speak(utter);
      window.speechSynthesis.resume(); // Ensure it's not paused
    }
    
    setIsStarted(true);
    setIsInitialLoading(true);
    setIsAwaitingSparky(true);
    try {
      const theme = THEMES.find(t => t.id === selectedThemeId) || THEMES[0];
      const starterPrompt = `Please start the storybook adventure by outputting Page 0.
Under this theme: "${theme.title}" (${theme.subtitle}), Sparky MUST introduce himself exactly like this: "Hi! I'm Sparky! Let's make a story together! Our theme today is ${theme.title}." followed immediately by a short sentence of the theme.
Then, Sparky must ask the child what kind of character should be our hero!
The "suggestions" array MUST include exactly these 3 options: ["Sunny the brave dinosaur", "Pip the shiny happy robot", "Luna the magical flying puppy"].
Output current_page as 0.`;
      
      const response = await chatWithSparky(starterPrompt, selectedThemeId, []);
      processSparkyResponse(response);
    } catch (error: any) {
      console.error(error);
      if (error?.message === "QUOTA_EXCEEDED") {
        setGlobalError("QUOTA_EXCEEDED");
      }
    } finally {
      setIsAwaitingSparky(false);
    }
  };

  const isAnyProcessing = isAwaitingSparky || isImageGenerating;

  const processSparkyResponse = async (response: SparkyResponse) => {
    // 1. Enter generation phase
    setIsImageGenerating(true);
    
    // Clear current voice to refresh UI during transition
    setSparkyVoice("");
    
    try {
      // 2. Parallel generation of all assets
      const previousPageCount = response.current_page - 1;
      const previousPage = pages.find(p => p.pageNumber === previousPageCount);
      
      const [imageUrl, narratorAudio, guideAudio] = await Promise.all([
        (response.image_description && response.current_page > 0) ? generateStoryImage(response.image_description, previousPage?.image_url || undefined, artStyle) : Promise.resolve(null),
        (!isAudioDisabled && response.current_page > 0) ? getSpeechData(response.display_text, 'narrator', narrationSpeed) : Promise.resolve(null),
        !isAudioDisabled ? getSpeechData(response.voice_prompt, 'guide', narrationSpeed) : Promise.resolve(null)
      ]);

      // 3. Prepare final page data
      const finalPage: StoryPageData = {
        pageNumber: response.current_page,
        text: response.display_text,
        voice_prompt: response.voice_prompt,
        image_url: imageUrl || "",
        image_description: response.image_description,
      };

      // 4. Reveal everything AT ONCE
      setPages(prev => {
        const filtered = prev.filter(p => p.pageNumber !== response.current_page);
        return [...filtered, finalPage].sort((a, b) => a.pageNumber - b.pageNumber);
      });
      
      setCurrentPage(response.current_page);
      setCurrentSuggestions(response.suggestions || []);
      setShowSuggestions(false);

      // 6. Trigger narration with pre-generated audio
      const newQueue = [];
      if (response.current_page > 0) {
        newQueue.push({ text: response.display_text, voiceType: 'narrator' as const, audioData: narratorAudio || undefined });
      }
      newQueue.push({ text: response.voice_prompt, voiceType: 'guide' as const, audioData: guideAudio || undefined });
      setSpeechQueue(newQueue);

      // 7. Handle story completion
      if (response.is_story_finished || response.current_page === 10) {
        setIsFinished(true);
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    } catch (error) {
      console.error("Asset generation error:", error);
    } finally {
      setIsImageGenerating(false);
      setIsInitialLoading(false);
    }

    // Update history for context
    setHistory(prev => [
      ...prev,
      { role: "user", parts: [{ text: "..." }] }, 
      { role: "model", parts: [{ text: JSON.stringify(response) }] }
    ]);
  };

  const handleSpeechResult = async (text: string) => {
    if (isAwaitingSparky) return;
    
    setIsListening(false);
    setShowSuggestions(false);
    setIsAwaitingSparky(true);
    try {
      const response = await chatWithSparky(text, selectedThemeId, history);
      
      // Update history with child's real words
      setHistory(prev => {
        const h = [...prev];
        // Replace the placeholder if last was placeholder, or just append
        h.push({ role: "user", parts: [{ text }] });
        return h;
      });

      processSparkyResponse(response);
    } catch (error: any) {
      if (error?.message === "QUOTA_EXCEEDED") {
        setGlobalError("QUOTA_EXCEEDED");
      } else {
        setSparkyVoice("Oh pickles! I got a bit lost. Can you say that again?");
      }
    } finally {
      setIsAwaitingSparky(false);
    }
  };

  const handleRestart = () => {
    setPages([]);
    setCurrentPage(0);
    setIsFinished(false);
    setIsAwaitingSparky(false);
    setIsImageGenerating(false);
    setHistory([]);
    setIsStarted(false);
    setSparkyVoice("");
    window.location.reload(); 
  };

  const handleSavePDF = async () => {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'px',
      format: [1000, 750]
    });

    const storyPages = pages.filter(p => p.pageNumber > 0);
    const bgUrl = "https://images.unsplash.com/photo-1544822688-c6f3914488b1?auto=format&fit=crop&q=80&w=2000";
    
    // ============================================
    // DRAW COVER PAGE
    // ============================================
    try {
      // Draw background texture
      doc.addImage(bgUrl, 'JPEG', 0, 0, 1000, 750, undefined, 'FAST');
      // Overlay white/cream vintage layer
      doc.setFillColor(253, 250, 243);
      doc.setGState(new (doc as any).GState({ opacity: 0.9 }));
      doc.rect(0, 0, 1000, 750, 'F');
      doc.setGState(new (doc as any).GState({ opacity: 1.0 }));
    } catch (e) {
      doc.setFillColor(253, 250, 243);
      doc.rect(0, 0, 1000, 750, 'F');
    }

    // Outer border frame
    doc.setDrawColor(139, 69, 19);
    doc.setLineWidth(5);
    doc.rect(40, 40, 920, 670);
    doc.setLineWidth(1.5);
    doc.rect(46, 46, 908, 658);

    // Cover stars/decorations
    doc.setTextColor(255, 215, 0); // Gold
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(60);
    doc.text("✨", 120, 160);
    doc.text("✨", 880, 160);
    doc.text("✨", 120, 620);
    doc.text("✨", 880, 620);

    // Book Title
    doc.setFont('times', 'bold');
    doc.setFontSize(54);
    doc.setTextColor(44, 24, 16);
    const coverTitle = (bookTitle || "My Magical Adventure").toUpperCase();
    const wrappedCoverTitle = doc.splitTextToSize(coverTitle, 750);
    doc.text(wrappedCoverTitle, 500, 300, { align: 'center' });

    // Subtitle & theme details
    const selectedTheme = THEMES.find(t => t.id === selectedThemeId) || THEMES[0];
    doc.setFont('times', 'italic');
    doc.setFontSize(26);
    doc.setTextColor(139, 69, 19);
    doc.text(`A Adventure of ${selectedTheme.title} (${selectedTheme.subtitle})`, 500, 410, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(139, 69, 19, 0.6);
    doc.text("CO-CREATED BY ME & MY STORYTELLER SPARKY", 500, 500, { align: 'center' });

    // ============================================
    // DRAW STORY PAGES
    // ============================================
    for (let i = 0; i < storyPages.length; i++) {
      const page = storyPages[i];
      doc.addPage();

      // 1. Background
      try {
        // Draw the background texture
        doc.addImage(bgUrl, 'JPEG', 0, 0, 1000, 750, undefined, 'FAST');
        // Overlay with 80% opacity cream to make it look like a book interior
        doc.setFillColor(253, 250, 243);
        doc.setGState(new (doc as any).GState({ opacity: 0.85 }));
        doc.rect(0, 0, 1000, 750, 'F');
        doc.setGState(new (doc as any).GState({ opacity: 1.0 }));
      } catch (e) {
        doc.setFillColor(253, 250, 243);
        doc.rect(0, 0, 1000, 750, 'F');
      }

      // Middle spine shadow
      doc.setFillColor(0, 0, 0);
      doc.setGState(new (doc as any).GState({ opacity: 0.1 }));
      doc.rect(495, 0, 10, 750, 'F');
      doc.setGState(new (doc as any).GState({ opacity: 1.0 }));

      // 2. Left side - Sparky's Prompt (The Companion)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(139, 69, 19, 0.5);
      doc.text("SPARKY'S COMPANION", 250, 100, { align: 'center' });

      doc.setFont('times', 'italic');
      doc.setFontSize(28);
      doc.setTextColor(139, 69, 19);
      const sparkyText = doc.splitTextToSize(`"${page.voice_prompt}"`, 350);
      doc.text(sparkyText, 250, 300, { align: 'center' });

      // Page marker
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(139, 69, 19, 0.3);
      doc.text(`${page.pageNumber}`, 250, 700, { align: 'center' });

      // 3. Right side - Story (Image + Text)
      // Image (Square)
      if (page.image_url) {
        doc.setFillColor(255, 255, 255);
        doc.rect(545, 75, 410, 410, 'F'); // White border/frame
        doc.addImage(page.image_url, 'PNG', 550, 80, 400, 400); 
      }

      // Story Text under image
      doc.setFont('times', 'bold');
      doc.setTextColor(30, 41, 59);
      
      // Dynamic scaling for font size
      let fontSize = 32;
      if (page.text.length > 300) fontSize = 18;
      else if (page.text.length > 200) fontSize = 22;
      else if (page.text.length > 100) fontSize = 28;
      
      doc.setFontSize(fontSize);
      const wrappedText = doc.splitTextToSize(page.text, 380);
      doc.text(wrappedText, 750, 530, { align: 'center' });

      // Decorative corner star
      doc.setFontSize(40);
      doc.setTextColor(255, 215, 0); // Gold
      doc.text("✨", 950, 50);
    }

    const cleanFilename = (bookTitle || "my-magical-storybook")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    
    doc.save(`${cleanFilename}.pdf`);
  };

  const handleReplay = useCallback(() => {
    // We clear and reset to trigger the useEffect in VoiceInterface
    const currentQueue = [...speechQueue];
    setSpeechQueue([]);
    setTimeout(() => {
      setSpeechQueue(currentQueue);
    }, 50);
  }, [speechQueue]);

  return (
    <div className="h-screen w-screen bg-[#fdfaf3] flex flex-col overflow-hidden relative select-none">
      {/* Global Error Modal */}
      <AnimatePresence>
        {globalError === "QUOTA_EXCEEDED" && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl">
              <div className="text-5xl mb-4">🏮</div>
              <h3 className="text-2xl font-black text-brand-deep mb-2">SPENDING CAP REACHED</h3>
              <p className="text-[#8b4513]/70 mb-6 text-sm">
                Sparky's magic dust is low! You've reached your monthly spending cap for AI features.
              </p>
              <div className="flex flex-col gap-3">
                <p className="text-[10px] uppercase tracking-widest font-bold text-[#8b4513]/40">How to fix this:</p>
                <ol className="text-left text-xs text-[#8b4513]/80 space-y-2 mb-6 ml-4 list-decimal">
                  <li>Go to your AI Studio dashboard</li>
                  <li>Click on "Spend" or "Billing"</li>
                  <li>Increase your monthly spending cap</li>
                </ol>
                <button 
                  onClick={() => setGlobalError(null)}
                  className="w-full bg-brand-accent text-brand-deep font-black py-4 rounded-xl shadow-lg border-b-4 border-black/10 active:border-b-0 transition-all font-mono"
                >
                  OKAY, I'LL CHECK!
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full screen Immersive Book Container */}
      <div className="relative w-full h-full flex-1 bg-[#fdfaf3] overflow-hidden flex flex-col">
        {/* Floating Options/Settings trigger */}
        <div className="absolute top-4 right-4 z-40">
          <motion.button
            whileHover={{ scale: 1.1, rotate: 45 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsOptionsOpen(true)}
            className="w-10 h-10 rounded-full bg-white/95 border border-[#8b4513]/10 shadow-md flex items-center justify-center text-lg text-brand-deep focus:outline-none hover:bg-brand-accent/25 transition-colors cursor-pointer"
            title="Options Menu"
            id="options-button"
          >
            ⚙️
          </motion.button>
        </div>

        {/* Immersive vintage options modal */}
        <AnimatePresence>
          {isOptionsOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 pointer-events-auto"
            >
              <motion.div
                initial={{ scale: 0.95, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 20 }}
                className="bg-[#fefcf8] border-8 border-[#8b4513]/25 rounded-[40px] p-8 max-w-md w-full shadow-2xl relative"
              >
                {/* Outer decorative borders */}
                <div className="absolute inset-2 border border-[#8b4513]/10 rounded-[34px] pointer-events-none" />
                
                <button
                  onClick={() => setIsOptionsOpen(false)}
                  className="absolute top-6 right-6 w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center font-black text-brand-deep cursor-pointer"
                >
                  ✕
                </button>

                <div className="text-center mb-6">
                  <span className="text-3xl">⚙️</span>
                  <h3 className="text-2xl font-black text-brand-deep mt-2 tracking-tight uppercase">Adventure Options</h3>
                  <p className="text-[#8b4513]/60 text-[10px] font-bold">Personalize your magical narration speed and guide assistance</p>
                </div>

                <div className="space-y-6">
                  {/* Speed selection */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-black uppercase text-brand-deep/80 tracking-widest flex items-center gap-1.5">
                      🗣️ Voice Speed
                    </label>
                    <div className="grid grid-cols-3 gap-2 mt-1">
                      {(['slow', 'medium', 'fast'] as const).map((spd) => {
                        const isActive = narrationSpeed === spd;
                        const labels = {
                          slow: { title: "🐢 Slow", voice: "Aoede & Fenrir" },
                          medium: { title: "🐕 Medium", voice: "Puck & Charon" },
                          fast: { title: "⚡ Fast", voice: "Kore & Aoede" }
                        };
                        return (
                          <button
                            key={spd}
                            onClick={() => handleSetNarrationSpeed(spd)}
                            className={`p-3 rounded-2xl border-2 transition-all text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                              isActive
                                ? 'bg-brand-accent/25 border-brand-accent text-brand-deep font-black scale-102 shadow-md'
                                : 'bg-white border-black/5 text-brand-deep/80 hover:bg-white/90'
                            }`}
                          >
                            <span className="text-xs font-black">{labels[spd].title}</span>
                            <span className="text-[7.5px] font-bold text-[#8b4513]/60 leading-none mt-0.5">{labels[spd].voice}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <hr className="border-black/5" />

                  {/* Assisted Mode selection */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 w-[75%]">
                      <label className="text-xs font-black uppercase text-brand-deep/80 tracking-widest">
                        📖 Assisted Mode
                      </label>
                      <p className="text-[10px] text-brand-deep/50 font-bold leading-normal">
                        Highlights keys & suggests directions automatically after 5 inactivity seconds.
                      </p>
                    </div>
                    <button
                      onClick={() => handleSetAssistedMode(!isAssistedMode)}
                      className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 cursor-pointer flex items-center ${
                        isAssistedMode ? 'bg-emerald-500 justify-end' : 'bg-black/10 justify-start'
                      }`}
                    >
                      <motion.div
                        layout
                        className="w-6 h-6 rounded-full bg-white shadow-md cursor-pointer"
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    </button>
                  </div>

                  <hr className="border-black/5" />

                  {/* Input Mode selection */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 w-[70%]">
                      <label className="text-xs font-black uppercase text-brand-deep/80 tracking-widest">
                        ⌨️ Input Mode
                      </label>
                      <p className="text-[10px] text-brand-deep/50 font-bold leading-normal">
                        Talk with your microphone or type your responses.
                      </p>
                    </div>
                    <div className="flex bg-[#8b4513]/5 p-0.5 rounded-xl border border-[#8b4513]/10 shrink-0">
                      <button
                        onClick={() => handleSetInputMode('audio')}
                        className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all cursor-pointer ${
                          inputMode === 'audio' ? 'bg-brand-accent text-brand-deep shadow-sm font-black' : 'text-brand-deep/50 hover:text-brand-deep font-bold'
                        }`}
                      >
                        VOICE
                      </button>
                      <button
                        onClick={() => handleSetInputMode('text')}
                        className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all cursor-pointer ${
                          inputMode === 'text' ? 'bg-brand-accent text-brand-deep shadow-sm font-black' : 'text-brand-deep/50 hover:text-brand-deep font-bold'
                        }`}
                      >
                        TEXT
                      </button>
                    </div>
                  </div>

                  <hr className="border-black/5" />

                  {/* Audio Generation selection */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 w-[75%]">
                      <label className="text-xs font-black uppercase text-brand-deep/80 tracking-widest">
                        🔊 Spoken Audio
                      </label>
                      <p className="text-[10px] text-brand-deep/50 font-bold leading-normal">
                        Speak the story out loud using Sparky's magical preview voice.
                      </p>
                    </div>
                    <button
                      onClick={() => handleSetAudioDisabled(!isAudioDisabled)}
                      className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 cursor-pointer flex items-center ${
                        !isAudioDisabled ? 'bg-emerald-500 justify-end' : 'bg-black/10 justify-start'
                      }`}
                    >
                      <motion.div
                        layout
                        className="w-6 h-6 rounded-full bg-white shadow-md cursor-pointer"
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    </button>
                  </div>

                  <hr className="border-black/5" />

                  {/* Art Style selection */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-black uppercase text-brand-deep/80 tracking-widest flex items-center gap-1.5">
                      🎨 Storybook Art Style
                    </label>
                    <p className="text-[10px] text-brand-deep/50 font-bold leading-normal">
                      Choose your favorite artistic look for the generated story illustrations.
                    </p>
                    <div className="relative mt-1">
                      <select
                        value={artStyle}
                        onChange={(e) => handleSetArtStyle(e.target.value as any)}
                        className="w-full bg-white text-brand-deep font-bold px-4 py-2.5 pr-10 rounded-xl border border-brand-accent/20 appearance-none focus:outline-none focus:ring-2 focus:ring-brand-accent shadow-sm text-xs"
                      >
                        <option value="claymation" className="text-brand-deep">🧸 3D Papercraft Claymation (Default)</option>
                        <option value="flat_vector" className="text-brand-deep">❤️ Flat Vector (Big Heart elements)</option>
                        <option value="watercolor" className="text-brand-deep">🎨 Watercolor Fairy Tale</option>
                        <option value="crayon" className="text-brand-deep">🖍️ Cute Pastel Crayon Drawing</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-brand-deep/60">
                        ▼
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8">
                  <button
                    onClick={() => setIsOptionsOpen(false)}
                    className="w-full bg-brand-accent hover:brightness-105 active:scale-98 text-brand-deep font-black py-3 rounded-2xl shadow-lg transition-all text-xs tracking-widest uppercase border-b-2 border-black/10 cursor-pointer"
                  >
                    Save & Close ✨
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Background Image Layer */}
        <div 
          className="absolute inset-0 z-0 opacity-100 pointer-events-none bg-cover bg-center bg-no-repeat transition-opacity duration-1000"
          style={{ 
            backgroundImage: 'url("/input_file_0.png"), url("https://images.unsplash.com/photo-1544822688-c6f3914488b1?auto=format&fit=crop&q=80&w=2000")' 
          }}
        />

        {/* Sub-textures for realism */}
        <div className="absolute inset-0 z-0 opacity-20 pointer-events-none bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.1),transparent)]" />
        <div className="absolute inset-y-0 left-1/2 w-16 -ml-8 bg-gradient-to-r from-transparent via-black/20 to-transparent z-10 pointer-events-none" />

        {/* Step Indicator - Toggles on when book starts */}
        {isStarted && !isInitialLoading && (
          <div className="bg-white/90 backdrop-blur-md border-b border-[#8b4513]/10 px-6 py-3 flex items-center justify-between z-30 shrink-0">
            <div className="flex gap-2 items-center w-full max-w-4xl mx-auto overflow-x-auto no-scrollbar scroll-smooth">
              {STEPS.map((step, idx) => {
                const isCurrent = step.range.includes(currentPage);
                const isCompleted = step.range[step.range.length - 1] < currentPage;
                return (
                  <div key={idx} className="flex items-center flex-shrink-0">
                    {idx > 0 && <div className="h-0.5 w-3 md:w-6 bg-[#8b4513]/10 mx-2" />}
                    <div className={`flex items-center gap-2 transition-all duration-300 ${isCurrent ? 'opacity-100 scale-102 font-bold' : isCompleted ? 'opacity-85' : 'opacity-40'}`}>
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                        isCurrent 
                          ? 'bg-brand-accent text-brand-deep ring-2 ring-brand-accent/45' 
                          : isCompleted 
                            ? 'bg-emerald-500 text-white' 
                            : 'bg-black/10 text-brand-deep/60'
                      }`}>
                        {isCompleted ? "✓" : step.num}
                      </span>
                      <div className="flex flex-col text-left">
                        <span className="text-[10px] leading-tight text-brand-deep">
                          {step.label}
                        </span>
                        <span className="text-[8px] leading-tight text-brand-deep/40 hidden sm:inline">
                          {step.desc}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex-1 h-full flex overflow-hidden relative">
          <AnimatePresence mode="wait">
            {!isStarted ? (
              <motion.div 
                key="start-screen"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 flex items-center justify-center pointer-events-auto"
              >
                <div className="text-center flex flex-col items-center gap-5 p-8 md:p-10 bg-white/60 backdrop-blur-md rounded-[40px] border border-white/40 shadow-xl max-w-sm md:max-w-md w-full mx-4">
                  
                  <div>
                    <h1 className="text-3xl font-black tracking-tight text-[#E53E3E] leading-tight">THE MAGIC<br/>STORYBOOK</h1>
                    <p className="text-brand-deep/60 text-sm font-medium mt-1">Create your own adventure with Sparky!</p>
                  </div>

                  {/* THEME SELECTION DROPDOWN */}
                  <div className="flex flex-col gap-1.5 w-full text-left bg-white/45 p-4 rounded-2xl border border-black/5 mt-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-brand-deep/75">Choose your Story Theme:</label>
                    <div className="relative">
                      <select
                        value={selectedThemeId}
                        onChange={(e) => setSelectedThemeId(e.target.value)}
                        className="w-full bg-white text-brand-deep font-bold px-4 py-3 pr-10 rounded-xl border border-brand-accent/20 appearance-none focus:outline-none focus:ring-2 focus:ring-brand-accent shadow-sm text-sm"
                      >
                        {THEMES.map((t) => (
                          <option key={t.id} value={t.id} className="text-brand-deep">
                            {t.icon} {t.title} ({t.subtitle})
                          </option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-brand-deep/60">
                        ▼
                      </div>
                    </div>
                    <p className="text-[11px] text-brand-deep/60 text-center leading-normal mt-1.5 italic font-semibold">
                      "{THEMES.find(t => t.id === selectedThemeId)?.subtitle}"
                    </p>
                  </div>

                  <button 
                    onClick={handleStart}
                    disabled={isAwaitingSparky}
                    className="w-full bg-brand-accent text-brand-deep font-black py-4 rounded-2xl shadow-xl hover:scale-102 active:scale-98 transition-all text-xl tracking-widest uppercase flex items-center justify-center gap-3 border-b-4 border-black/10"
                  >
                    {isAwaitingSparky ? "Waking up..." : "START STORY"}
                  </button>
                </div>
              </motion.div>
            ) : isInitialLoading ? (
              <motion.div
                key="initial-loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 flex items-center justify-center bg-[#fdfaf3]/60 backdrop-blur-sm pointer-events-none"
              >
                <div className="flex flex-col items-center gap-8">
                  <motion.div
                    animate={{ 
                      rotateY: [0, 180, 360],
                      scale: [1, 1.1, 1],
                      y: [0, -20, 0]
                    }}
                    transition={{ 
                      duration: 3, 
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className="w-32 h-32 bg-brand-accent rounded-[40px] shadow-2xl flex items-center justify-center text-6xl"
                  >
                    📖
                  </motion.div>
                  <div className="flex flex-col items-center gap-2">
                    <h2 className="text-2xl font-black text-brand-deep tracking-wider uppercase">Preparing Magic...</h2>
                    <div className="flex gap-2">
                      {[0, 1, 2].map(i => (
                        <motion.div
                          key={i}
                          animate={{ opacity: [0.2, 1, 0.2] }}
                          transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                          className="w-3 h-3 bg-brand-accent rounded-full"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-[#8b4513]/60 font-medium italic animate-pulse">Sparky is getting the pages ready!</p>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="game-interface"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="relative z-10 w-full h-full flex"
              >
                {/* LEFT PAGE - Sparky, Companion Voice & suggestions */}
                <div className="flex-1 h-full flex flex-col p-8 md:p-12 relative bg-[#fffdf6] overflow-hidden">
                  {/* Focus Overlay - when narrator is speaking, dim left page */}
                  <AnimatePresence>
                    {(speakingState === 'speaking' || speakingState === 'preparing') && currentSpeaker === 'narrator' && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/45 backdrop-blur-[0.5px] z-30 pointer-events-none"
                      />
                    )}
                  </AnimatePresence>
                  
                  {/* Assisted Mode instruction overlay */}
                  <AnimatePresence>
                    {showAssistedOverlay && (
                      <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="absolute bottom-36 left-4 right-4 z-40 bg-[#fefdfa] border-4 border-brand-accent rounded-3xl p-5 text-center shadow-2xl flex flex-col items-center gap-2 pointer-events-auto cursor-pointer"
                        onClick={() => setShowAssistedOverlay(false)}
                      >
                        <div className="text-2xl animate-bounce">👉 🎙️ 👈</div>
                        <p className="text-xs md:text-sm text-brand-deep font-black uppercase tracking-wider">
                          Need some help?
                        </p>
                        <p className="text-[11px] text-[#8b4513]/80 font-bold leading-normal">
                          Tap Sparky's microphone or select one of the suggested story steps below to choose what happens next!
                        </p>
                        {/* Soft pulse around microphone button */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-20 w-32 h-32 rounded-full border-4 border-dashed border-brand-accent animate-ping pointer-events-none opacity-45" />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <header className="mb-6 border-b border-[#8b4513]/10 pb-4">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center justify-between w-full"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-brand-accent flex items-center justify-center text-base shadow-sm font-black">
                          ✨
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="font-black tracking-widest uppercase text-[10px] text-brand-deep">SPARKY</span>
                          <span className="text-[8px] font-bold text-[#8b4513]/60 uppercase tracking-wider">Magic Story Assistant</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 bg-[#8b4513]/5 px-2 py-1 rounded-full border border-[#8b4513]/5">
                        <div className={`w-1.5 h-1.5 rounded-full ${speakingState === 'speaking' && currentSpeaker === 'guide' ? 'bg-amber-400 animate-pulse' : 'bg-brand-deep/30'}`} />
                        <span className="text-[7.5px] font-black uppercase tracking-wider text-brand-deep/50">
                          {speakingState === 'speaking' && currentSpeaker === 'guide' ? "SPEAKING" : "LISTENING"}
                        </span>
                      </div>
                    </motion.div>
                  </header>

                  <div className="flex-1 flex flex-col justify-center items-center">
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="w-full flex flex-col gap-6"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-brand-accent rounded-2xl flex items-center justify-center text-3xl shadow-lg border-2 border-white">
                          {currentSpeaker === 'guide' ? "🗣️" : "🐶"}
                        </div>
                        <div className="flex flex-col">
                           <h2 className="text-xl font-bold tracking-tight text-brand-deep">Sparky says...</h2>
                          {(speakingState === 'preparing' || isImageGenerating) && currentSpeaker === 'guide' && (
                            <span className="text-[10px] uppercase tracking-widest text-[#8b4513] font-black animate-pulse">
                              Thinking...
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="bg-white/40 backdrop-blur-sm p-6 rounded-2xl border border-black/5 min-h-[120px] flex items-center relative shadow-sm">
                         {speakingState === 'speaking' && currentSpeaker === 'guide' && (
                            <div className="absolute -top-1 -right-1 flex gap-1">
                              <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity }} className="w-1.5 h-1.5 bg-brand-accent rounded-full" />
                            </div>
                         )}
                         <p className="text-lg md:text-xl leading-relaxed text-brand-deep font-medium italic flex flex-wrap gap-x-1 justify-start">
                          {(isAwaitingSparky || isImageGenerating) ? (
                            "Sparky is thinking..."
                          ) : sparkyVoice ? (
                            <>
                              {sparkyVoice.split(/\s+/).map((word, idx) => {
                                const isHighlighted = isAssistedMode && highlightText === sparkyVoice && activeWordIndex === idx;
                                return (
                                  <span
                                    key={idx}
                                    className={`transition-all duration-150 rounded px-1 ${
                                      isHighlighted
                                        ? 'bg-brand-accent text-brand-deep font-black scale-108 ring-2 ring-brand-accent/40 shadow-sm'
                                        : ''
                                    }`}
                                  >
                                    {word}
                                  </span>
                                );
                              })}
                            </>
                          ) : (
                            "Say something to Sparky!"
                          )}
                         </p>
                      </div>

                      <AnimatePresence>
                        {/* Suggestions are handled in the VoiceInterface below */}
                      </AnimatePresence>
                    </motion.div>
                  </div>

                  <div className="mt-8 flex justify-center">
                    <VoiceInterface 
                      onSpeechResult={handleSpeechResult}
                      isListening={isListening}
                      setIsListening={setIsListening}
                      speechQueue={speechQueue}
                      onSpeakingStateChange={setSpeakingState}
                      onNarrationStarted={(text, voiceType) => {
                        setCurrentSpeaker(voiceType);
                        if (voiceType === 'guide') {
                          setSparkyVoice(text);
                        }
                      }}
                      onNarrationFinished={() => {
                        setCurrentSpeaker(null);
                        if (!isFinished && currentPage < 10) {
                           setIsListening(true);
                         }
                      }}
                      onNoSpeechDetected={() => {
                        if (isStarted && !isFinished && !isAwaitingSparky && !isImageGenerating && currentPage < 10) {
                          setShowSuggestions(true);
                        }
                      }}
                      disabled={isAwaitingSparky || isImageGenerating || speakingState === 'preparing' || isFinished || currentPage === 10}
                      speed={narrationSpeed}
                      onWordHighlight={(text, wordIdx) => {
                        setHighlightText(text);
                        setActiveWordIndex(wordIdx);
                      }}
                      inputMode={inputMode}
                      isAudioDisabled={isAudioDisabled}
                      suggestions={currentSuggestions}
                    />
                  </div>
                </div>

                {/* Book Spine Center Crease Divider */}
                <div className="hidden md:flex flex-col items-center justify-between py-12 relative w-6 h-full select-none pointer-events-none shrink-0 z-20 bg-gradient-to-r from-[#eae4d3] via-[#d3c9b1] to-[#eae4d3]">
                  <div className="absolute inset-y-0 left-0 w-2 bg-black/[0.04]" />
                  <div className="absolute inset-y-0 right-0 w-2 bg-black/[0.04]" />
                  <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#8b4513]/20" />
                  <div className="h-10 w-3 bg-[#8b4513]/15 rounded-md border-l border-r border-[#8b4513]/25 shadow-inner" />
                  <div className="h-10 w-3 bg-[#8b4513]/15 rounded-md border-l border-r border-[#8b4513]/25 shadow-inner" />
                </div>

                {/* RIGHT PAGE - Story Content (Image + Narrative) */}
                <div className="flex-1 h-full flex flex-col p-8 md:p-12 relative bg-[#fffdfb] overflow-hidden">
                  {/* Focus Overlay - when Sparky is speaking, dim right page */}
                  <AnimatePresence>
                    {(speakingState === 'speaking' || speakingState === 'preparing') && currentSpeaker === 'guide' && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/45 backdrop-blur-[0.5px] z-30 pointer-events-none"
                      />
                    )}
                  </AnimatePresence>

                  <header className="mb-6 border-b border-[#8b4513]/10 pb-4">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center justify-between w-full"
                    >
                      <div className="flex items-center gap-1.5 bg-[#8b4513]/5 px-2 py-1 rounded-full border border-[#8b4513]/5">
                        <div className={`w-1.5 h-1.5 rounded-full ${speakingState === 'speaking' && currentSpeaker === 'narrator' ? 'bg-amber-400 animate-pulse' : 'bg-brand-deep/30'}`} />
                        <span className="text-[7.5px] font-black uppercase tracking-wider text-brand-deep/50">
                          {speakingState === 'speaking' && currentSpeaker === 'narrator' ? "NARRATING" : "IDLE"}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {isFinished && currentPage < 10 && (
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setCurrentPage(10)}
                            className="bg-brand-accent hover:brightness-105 text-brand-deep font-black text-[8px] uppercase tracking-widest px-2.5 py-1 rounded-full shadow-sm transition-all flex items-center gap-1 border border-black/5"
                          >
                            📖 Back to Review
                          </motion.button>
                        )}
                        <span className="font-mono text-[10px] tracking-widest text-brand-deep uppercase font-black">
                          {currentPage === 0 ? "Introduction" : `Page ${currentPage} / 10`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="flex flex-col text-right">
                          <span className="font-black tracking-widest uppercase text-[10px] text-brand-deep">THE NARRATOR</span>
                          <span className="text-[8px] font-bold text-[#8b4513]/60 uppercase tracking-wider">Official Storyteller</span>
                        </div>
                        <div className="w-8 h-8 rounded-xl bg-[#8b4513]/5 flex items-center justify-center text-sm shadow-sm font-black border border-[#8b4513]/5">
                          📖
                        </div>
                      </div>
                    </motion.div>

                    {/* Miniature Page Navigator Dots */}
                    <div className="flex justify-center gap-1 mt-3">
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((idx) => (
                        <div 
                          key={idx}
                          className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                            idx === currentPage ? 'bg-brand-accent w-3' : 'bg-[#8b4513]/10 w-1.5'
                          }`} 
                        />
                      ))}
                    </div>
                  </header>

                  <div className="flex-1 flex flex-col items-center justify-center">
                    {currentPage === 10 ? (
                      <div className="w-full flex flex-col gap-6 items-center">
                        <div className="text-center">
                          <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="inline-block text-4xl mb-2">🎉</motion.div>
                          <h2 className="text-2xl font-black text-brand-deep leading-tight font-serif uppercase tracking-wider">Book is Ready!</h2>
                          <p className="text-brand-deep/50 text-xs font-semibold mt-1">Review your story and personalize your magical cover title!</p>
                        </div>

                        {/* Title Input */}
                        <div className="bg-white/60 backdrop-blur-md p-5 rounded-2xl border border-brand-accent/20 w-full max-w-sm shadow-sm flex flex-col gap-2">
                          <label className="text-[10px] font-black uppercase text-brand-deep/70 tracking-widest">Give your book a beautiful title:</label>
                          <div className="relative">
                            <input
                              type="text"
                              value={bookTitle}
                              onChange={(e) => setBookTitle(e.target.value)}
                              placeholder="e.g. Sparky's Brave Quest"
                              className="w-full bg-white text-brand-deep font-extrabold px-4 py-3 rounded-xl border border-black/5 focus:outline-none focus:ring-2 focus:ring-brand-accent text-base shadow-sm"
                            />
                            <div className="absolute right-3 top-3 text-brand-accent">✍️</div>
                          </div>
                        </div>

                        {/* Slide Flip Navigation */}
                        <div className="flex flex-col items-center gap-2 w-full mt-2">
                          <p className="text-[9px] uppercase tracking-wider font-extrabold text-brand-deep/40">Flip back to read finished pages:</p>
                          <div className="flex flex-wrap gap-1.5 justify-center">
                            {pages.filter(p => p.pageNumber > 0).map((p) => (
                              <button
                                key={p.pageNumber}
                                onClick={() => setCurrentPage(p.pageNumber)}
                                className="w-7 h-7 rounded-full border border-brand-accent/15 bg-brand-accent/5 hover:bg-brand-accent/20 text-brand-deep font-black text-xs transition-all shadow-sm flex items-center justify-center"
                              >
                                {p.pageNumber}
                              </button>
                            ))}
                            <button
                              onClick={() => setCurrentPage(10)}
                              className="px-3 h-7 rounded-full bg-brand-accent text-brand-deep font-black text-xs transition-all shadow-md flex items-center justify-center"
                            >
                              Review
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full flex flex-col items-center">
                        <StoryBook 
                          pages={pages} 
                          currentPage={currentPage}
                          isProcessing={isImageGenerating || isAwaitingSparky || (speakingState === 'preparing' && currentSpeaker === 'narrator')}
                          onReplay={handleReplay}
                          showNarratorActive={currentSpeaker === 'narrator'}
                          activeWordIndex={activeWordIndex}
                          highlightText={highlightText}
                          isAssistedMode={isAssistedMode}
                        />
                        {isFinished && (
                          <div className="mt-4 flex flex-col items-center gap-2 w-full">
                            <p className="text-[9px] uppercase tracking-wider font-extrabold text-brand-deep/45">Flipping book pages:</p>
                            <div className="flex flex-wrap gap-1.5 justify-center items-center">
                              {pages.filter(p => p.pageNumber > 0).map((p) => (
                                <button
                                  key={p.pageNumber}
                                  onClick={() => setCurrentPage(p.pageNumber)}
                                  className={`w-7 h-7 rounded-full border text-xs font-black transition-all flex items-center justify-center shadow-sm ${
                                    p.pageNumber === currentPage
                                      ? 'bg-brand-accent border-brand-accent text-brand-deep font-black scale-105 shadow-md'
                                      : 'bg-white/80 border-[#8b4513]/10 text-brand-deep/60 hover:bg-white'
                                  }`}
                                >
                                  {p.pageNumber}
                                </button>
                              ))}
                              <button
                                onClick={() => setCurrentPage(10)}
                                className="px-3 h-7 rounded-full bg-brand-accent text-brand-deep font-black text-xs transition-all shadow-md flex items-center justify-center hover:bg-brand-accent/80 ml-1"
                              >
                                Review Cover & Save PDF 📖
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <footer className="mt-6 flex justify-end gap-2">
                    <ActionButtons 
                      isFinished={isFinished}
                      isStarted={isStarted}
                      isProcessing={isAnyProcessing}
                      onRestart={handleRestart}
                      onSavePDF={handleSavePDF}
                      onStart={handleStart}
                    />
                  </footer>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <footer className="absolute bottom-4 left-1/2 -translate-x-1/2 opacity-20 text-[9px] font-mono uppercase tracking-[0.4em] text-brand-deep pointer-events-none">
        Sparky's Magic Flipbook
      </footer>
    </div>
  );
}
