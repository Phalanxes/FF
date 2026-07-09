import React from 'react';
import { Download, RefreshCw, Play } from 'lucide-react';
import { motion } from 'motion/react';

interface ActionButtonsProps {
  isFinished: boolean;
  onRestart: () => void;
  onSavePDF: () => void;
  onStart: () => void;
  isStarted: boolean;
  isProcessing: boolean;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({ 
  isFinished, 
  onRestart, 
  onSavePDF, 
  onStart,
  isStarted,
  isProcessing
}) => {
  if (!isStarted) {
    return (
      <motion.button
        whileHover={isProcessing ? {} : { scale: 1.05, y: -5 }}
        whileTap={isProcessing ? {} : { scale: 0.95 }}
        onClick={onStart}
        disabled={isProcessing}
        className="flex items-center gap-4 bg-brand-accent text-brand-deep px-12 py-6 rounded-[32px] font-black text-2xl shadow-[0_15px_30px_rgba(250,204,21,0.3)] hover:shadow-[0_20px_40px_rgba(250,204,21,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        id="start-story-btn"
      >
        <Play className={`w-8 h-8 fill-current ${isProcessing ? 'animate-pulse' : ''}`} />
        START OUR STORY!
      </motion.button>
    );
  }

  return (
    <div className="flex gap-3 items-center">
      <motion.button
        whileHover={isProcessing ? {} : { scale: 1.05 }}
        whileTap={isProcessing ? {} : { scale: 0.95 }}
        onClick={onRestart}
        disabled={isProcessing}
        className="px-6 py-2 rounded-xl bg-black/5 border border-black/5 text-[10px] font-black uppercase tracking-widest text-[#8b4513]/50 hover:bg-black/10 transition-all disabled:opacity-50"
        id="restart-btn"
      >
        <div className="flex items-center gap-2">
          <RefreshCw className={`w-3 h-3 ${isProcessing ? 'animate-spin' : ''}`} />
          <span>New Story</span>
        </div>
      </motion.button>

      {isFinished && (
        <motion.button
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={isProcessing ? {} : { scale: 1.05 }}
          whileTap={isProcessing ? {} : { scale: 0.95 }}
          onClick={onSavePDF}
          disabled={isProcessing}
          className="flex items-center gap-2 bg-brand-accent text-brand-deep px-8 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md disabled:opacity-50"
          id="save-pdf-btn"
        >
          <Download className="w-4 h-4" />
          Get PDF!
        </motion.button>
      )}

      {!isFinished && (
         <div className="px-8 py-2 rounded-xl bg-black/5 text-[#8b4513]/30 font-black uppercase tracking-widest text-[10px] border border-black/5">
           Waiting...
         </div>
      )}
    </div>
  );
};
