import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StoryPageData } from '../types';
import { Star, Wand2, Sparkles, Volume2 } from 'lucide-react';

interface StoryBookProps {
  pages: StoryPageData[];
  currentPage: number;
  isProcessing: boolean;
  onReplay?: () => void;
  showNarratorActive?: boolean;
  activeWordIndex?: number | null;
  highlightText?: string | null;
  isAssistedMode?: boolean;
}

export const StoryBook: React.FC<StoryBookProps> = ({ 
  pages, 
  currentPage, 
  isProcessing, 
  onReplay, 
  showNarratorActive,
  activeWordIndex,
  highlightText,
  isAssistedMode = false
}) => {
  const activePage = pages.find(p => p.pageNumber === currentPage) || pages[pages.length - 1];

  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPage}
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -20, opacity: 0 }}
          className="w-full flex flex-col items-center"
        >
          {/* Image Container on Right Page */}
          <div className={`w-full max-w-sm aspect-square rounded-2xl p-4 shadow-lg mb-6 border-4 transition-all duration-700 flex items-center justify-center relative overflow-hidden ${
            isProcessing 
              ? 'bg-brand-accent/10 border-brand-accent shadow-[0_0_30px_rgba(250,204,21,0.4)] animate-pulse' 
              : 'bg-white/40 border-white/20'
          }`}>
            {isProcessing ? (
              <div className="flex flex-col items-center gap-4 text-brand-deep">
                <div className="relative">
                  <Wand2 className="w-12 h-12 animate-bounce" />
                  <Sparkles className="absolute -top-1 -right-1 w-5 h-5 animate-pulse" />
                </div>
                <p className="font-black text-xs uppercase tracking-widest animate-pulse text-center">Painting...</p>
              </div>
            ) : activePage?.image_url ? (
              <img
                src={activePage.image_url}
                alt={activePage.image_description}
                className="w-full h-full object-cover rounded-xl"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex flex-col items-center text-center gap-4 p-8">
                <Star className="w-16 h-16 text-brand-accent/40 animate-pulse" />
                <p className="text-brand-deep/30 font-bold text-[10px] uppercase tracking-widest leading-relaxed text-center">
                  {currentPage === 0 ? "Let's Get Ready for our adventure!" : "Drawing your adventure..."}
                </p>
              </div>
            )}
            
            {/* Narrator active indicator */}
            {showNarratorActive && (
              <div className="absolute top-2 right-2 flex gap-1">
                <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity }} className="w-2 h-2 bg-brand-accent rounded-full shadow-sm" />
              </div>
            )}
          </div>

          {/* Story Text on Right Page */}
          {activePage && !isProcessing && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="text-center w-full px-2"
            >
              <h2 className="font-serif text-xl md:text-2xl text-brand-deep/90 italic leading-relaxed flex flex-wrap justify-center gap-x-1.5 gap-y-1">
                <span>"</span>
                {activePage.text.split(/\s+/).map((word, idx) => {
                  const isHighlighted = isAssistedMode && highlightText === activePage.text && activeWordIndex === idx;
                  return (
                    <span
                      key={idx}
                      className={`inline-block transition-all duration-150 rounded px-1 ${
                        isHighlighted
                          ? 'bg-brand-accent text-brand-deep font-black scale-108 shadow-sm ring-2 ring-brand-accent/40'
                          : ''
                      }`}
                    >
                      {word}
                    </span>
                  );
                })}
                <span>"</span>
              </h2>
            </motion.div>
          )}

          {!activePage && !isProcessing && (
            <div className="flex flex-col items-center gap-4 text-brand-deep/20">
              <Star className="w-20 h-20" />
              <p className="font-bold text-lg uppercase tracking-[0.3em]">The magic begins...</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
