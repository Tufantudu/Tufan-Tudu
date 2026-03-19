import React, { useState, useEffect } from 'react';
import VideoGenerator from './components/VideoGenerator';
import { Key, AlertCircle, ExternalLink, Video } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function App() {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  const checkKey = async () => {
    try {
      const result = await window.aistudio.hasSelectedApiKey();
      setHasKey(result);
    } catch (error) {
      console.error('Error checking API key:', error);
      setHasKey(false);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    await window.aistudio.openSelectKey();
    // Assume success and proceed to the app as per instructions
    setHasKey(true);
  };

  if (isChecking) {
    return (
      <div className="min-h-screen bg-[#0a0502] flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {!hasKey ? (
        <motion.div
          key="key-guard"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="min-h-screen bg-[#0a0502] text-white flex items-center justify-center p-6"
        >
          {/* Atmospheric Background */}
          <div className="fixed inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-900/20 blur-[120px] rounded-full" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-orange-600/10 blur-[120px] rounded-full" />
          </div>

          <div className="relative z-10 max-w-md w-full space-y-12 text-center">
            <div className="space-y-6">
              <div className="w-20 h-20 bg-orange-500 rounded-3xl mx-auto flex items-center justify-center shadow-[0_0_40px_rgba(249,115,22,0.3)]">
                <Video className="w-10 h-10 text-black" />
              </div>
              <div className="space-y-2">
                <h1 className="text-4xl font-light tracking-tight">Veo <span className="italic serif">Studio</span></h1>
                <p className="text-white/40 text-sm">Professional AI Video Generation</p>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-[32px] p-8 space-y-8 backdrop-blur-3xl">
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 text-orange-500">
                  <Key className="w-5 h-5" />
                  <span className="text-xs font-bold tracking-widest uppercase">API Key Required</span>
                </div>
                <p className="text-white/60 text-sm leading-relaxed">
                  To use the Veo 3.1 video generation model, you need to select a paid Google Cloud API key.
                </p>
              </div>

              <div className="space-y-4">
                <button
                  onClick={handleSelectKey}
                  className="w-full py-4 bg-orange-500 hover:bg-orange-400 text-black font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg"
                >
                  Select API Key
                </button>
                
                <a 
                  href="https://ai.google.dev/gemini-api/docs/billing" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-white/30 hover:text-white/60 transition-colors"
                >
                  Learn about billing <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="flex items-start gap-3 p-4 bg-white/5 rounded-2xl text-left border border-white/5">
                <AlertCircle className="w-5 h-5 text-orange-500/50 shrink-0" />
                <p className="text-[10px] text-white/40 leading-normal">
                  Note: If you encounter a "Requested entity was not found" error, please try selecting your key again.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="app-content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <VideoGenerator />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
