import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  Video, 
  Image as ImageIcon, 
  Upload, 
  Sparkles, 
  Loader2, 
  Download, 
  Play, 
  Settings2, 
  CheckCircle2, 
  AlertCircle,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateVideo, pollOperation, fetchVideoBlob } from '../lib/gemini';

interface VideoGeneration {
  id: string;
  prompt: string;
  status: 'generating' | 'completed' | 'failed';
  videoUrl?: string;
  error?: string;
  aspectRatio: '16:9' | '9:16';
  resolution: '720p' | '1080p';
  thumbnail?: string;
}

export default function VideoGenerator() {
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<{ data: string; mimeType: string } | null>(null);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [resolution, setResolution] = useState<'720p' | '1080p'>('1080p');
  const [generations, setGenerations] = useState<VideoGeneration[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        setImage({ data: base64, mimeType: file.type });
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] as string[] },
    multiple: false
  } as any);

  const handleGenerate = async () => {
    if (!prompt && !image) return;
    
    setIsGenerating(true);
    const id = Math.random().toString(36).substring(7);
    
    const newGeneration: VideoGeneration = {
      id,
      prompt: prompt || 'Image animation',
      status: 'generating',
      aspectRatio,
      resolution,
      thumbnail: image ? `data:${image.mimeType};base64,${image.data}` : undefined
    };
    
    setGenerations(prev => [newGeneration, ...prev]);
    
    try {
      let operation = await generateVideo({
        prompt,
        image: image || undefined,
        config: { resolution, aspectRatio }
      });

      // Polling
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await pollOperation(operation);
      }

      if (operation.response?.generatedVideos?.[0]?.video?.uri) {
        const downloadLink = operation.response.generatedVideos[0].video.uri;
        const videoBlob = await fetchVideoBlob(downloadLink);
        const videoUrl = URL.createObjectURL(videoBlob);
        
        setGenerations(prev => prev.map(gen => 
          gen.id === id ? { ...gen, status: 'completed', videoUrl } : gen
        ));
      } else {
        throw new Error('No video generated');
      }
    } catch (error: any) {
      console.error('Generation failed:', error);
      let errorMessage = error.message;
      
      // Handle specific key-related errors
      if (errorMessage.includes('API_KEY_MISSING')) {
        errorMessage = 'No API key selected. Please click "Select API Key" to choose a paid Google Cloud key.';
      } else if (errorMessage.includes('PERMISSION_DENIED') || errorMessage.includes('Requested entity was not found')) {
        errorMessage = 'Permission denied. Please ensure your API key has billing enabled and access to Veo. You may need to re-select your key.';
      }

      setGenerations(prev => prev.map(gen => 
        gen.id === id ? { ...gen, status: 'failed', error: errorMessage } : gen
      ));
    } finally {
      setIsGenerating(false);
      setPrompt('');
      setImage(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0502] text-white font-sans selection:bg-orange-500/30">
      {/* Atmospheric Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-900/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-orange-600/10 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <header className="mb-16 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 text-xs font-medium tracking-widest uppercase mb-6"
          >
            <Sparkles className="w-3 h-3 text-orange-500" />
            Powered by Veo 3.1
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-light tracking-tighter mb-6"
          >
            Cinematic <span className="italic serif text-orange-500">Motion</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-white/50 text-lg max-w-2xl mx-auto"
          >
            Transform your imagination into high-fidelity video. 
            From text prompts to image animations, experience the future of generative media.
          </motion.p>
        </header>

        {/* Generator UI */}
        <section className="mb-24">
          <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[32px] p-8 md:p-12 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              {/* Left Column: Input */}
              <div className="space-y-8">
                <div className="space-y-4">
                  <label className="text-xs font-semibold tracking-widest uppercase text-white/40">Prompt</label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe the scene you want to generate..."
                    className="w-full h-40 bg-white/5 border border-white/10 rounded-2xl p-6 text-lg focus:outline-none focus:border-orange-500/50 transition-colors resize-none placeholder:text-white/20"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold tracking-widest uppercase text-white/40">Animate Image (Optional)</label>
                    {image && (
                      <button 
                        onClick={() => setImage(null)}
                        className="text-xs text-orange-500 hover:text-orange-400 transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  
                  <div 
                    {...getRootProps()} 
                    className={`relative h-48 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-4
                      ${isDragActive ? 'border-orange-500 bg-orange-500/5' : 'border-white/10 hover:border-white/20 bg-white/5'}
                      ${image ? 'border-solid border-orange-500/50' : ''}
                    `}
                  >
                    <input {...getInputProps()} />
                    {image ? (
                      <div className="absolute inset-0 p-2">
                        <img 
                          src={`data:${image.mimeType};base64,${image.data}`} 
                          alt="Upload preview" 
                          className="w-full h-full object-cover rounded-xl opacity-50"
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <CheckCircle2 className="w-8 h-8 text-orange-500" />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                          <Upload className="w-6 h-6 text-white/40" />
                        </div>
                        <p className="text-sm text-white/40">Drop an image or click to upload</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Settings & Action */}
              <div className="flex flex-col justify-between">
                <div className="space-y-8">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-medium">Settings</h3>
                    <Settings2 className="w-5 h-5 text-white/40" />
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-3">
                      <label className="text-xs font-semibold tracking-widest uppercase text-white/40">Aspect Ratio</label>
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          onClick={() => setAspectRatio('16:9')}
                          className={`py-3 rounded-xl border transition-all flex items-center justify-center gap-2
                            ${aspectRatio === '16:9' ? 'bg-orange-500 border-orange-500 text-black' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'}
                          `}
                        >
                          <div className="w-4 h-2.5 border border-current rounded-sm" />
                          16:9 Landscape
                        </button>
                        <button
                          onClick={() => setAspectRatio('9:16')}
                          className={`py-3 rounded-xl border transition-all flex items-center justify-center gap-2
                            ${aspectRatio === '9:16' ? 'bg-orange-500 border-orange-500 text-black' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'}
                          `}
                        >
                          <div className="w-2.5 h-4 border border-current rounded-sm" />
                          9:16 Portrait
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="text-xs font-semibold tracking-widest uppercase text-white/40">Resolution</label>
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          onClick={() => setResolution('720p')}
                          className={`py-3 rounded-xl border transition-all
                            ${resolution === '720p' ? 'bg-orange-500 border-orange-500 text-black' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'}
                          `}
                        >
                          720p
                        </button>
                        <button
                          onClick={() => setResolution('1080p')}
                          className={`py-3 rounded-xl border transition-all
                            ${resolution === '1080p' ? 'bg-orange-500 border-orange-500 text-black' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'}
                          `}
                        >
                          1080p
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || (!prompt && !image)}
                  className={`w-full py-6 rounded-2xl text-xl font-semibold tracking-tight transition-all flex items-center justify-center gap-3 mt-12
                    ${isGenerating || (!prompt && !image) 
                      ? 'bg-white/5 text-white/20 cursor-not-allowed' 
                      : 'bg-orange-500 hover:bg-orange-400 text-black shadow-[0_0_40px_rgba(249,115,22,0.3)]'}
                  `}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Play className="w-6 h-6 fill-current" />
                      Generate Video
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Results Section */}
        <section className="space-y-12">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-light tracking-tight">Your <span className="italic serif">Generations</span></h2>
            <div className="text-xs font-semibold tracking-widest uppercase text-white/40">
              {generations.length} total
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <AnimatePresence mode="popLayout">
              {generations.map((gen) => (
                <motion.div
                  key={gen.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="group relative bg-white/5 border border-white/10 rounded-[32px] overflow-hidden flex flex-col"
                >
                  {/* Video Preview Area */}
                  <div className={`relative aspect-[${gen.aspectRatio === '16:9' ? '16/9' : '9/16'}] bg-black/40 flex items-center justify-center overflow-hidden`}>
                    {gen.status === 'completed' ? (
                      <video 
                        src={gen.videoUrl} 
                        controls 
                        className="w-full h-full object-cover"
                        poster={gen.thumbnail}
                      />
                    ) : gen.status === 'generating' ? (
                      <div className="flex flex-col items-center gap-6 p-12 text-center">
                        <div className="relative">
                          <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
                          <div className="absolute inset-0 blur-xl bg-orange-500/20 rounded-full animate-pulse" />
                        </div>
                        <div className="space-y-2">
                          <p className="text-lg font-medium">Crafting your vision...</p>
                          <p className="text-sm text-white/40 max-w-[200px]">This usually takes 1-2 minutes. We'll notify you when it's ready.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-4 p-12 text-center text-red-400">
                        <AlertCircle className="w-12 h-12" />
                        <div className="space-y-1">
                          <p className="font-medium">Generation Failed</p>
                          <p className="text-xs opacity-60 max-w-[250px] mx-auto">{gen.error || 'Unknown error occurred'}</p>
                        </div>
                        {(gen.error?.includes('Permission') || gen.error?.includes('PERMISSION_DENIED') || gen.error?.includes('API key selected')) && (
                          <button
                            onClick={() => window.aistudio.openSelectKey()}
                            className="mt-4 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all"
                          >
                            Select API Key
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Info Area */}
                  <div className="p-8 space-y-4">
                    <div className="flex justify-between items-start gap-4">
                      <p className="text-white/80 line-clamp-2 text-sm leading-relaxed">
                        {gen.prompt}
                      </p>
                      {gen.status === 'completed' && (
                        <a 
                          href={gen.videoUrl} 
                          download={`veo-video-${gen.id}.mp4`}
                          className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                        >
                          <Download className="w-5 h-5" />
                        </a>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-4 pt-4 border-t border-white/5">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase text-white/30">
                        <Settings2 className="w-3 h-3" />
                        {gen.resolution} · {gen.aspectRatio}
                      </div>
                      <div className={`ml-auto px-2 py-0.5 rounded text-[10px] font-bold tracking-widest uppercase
                        ${gen.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500' : 
                          gen.status === 'generating' ? 'bg-orange-500/10 text-orange-500' : 
                          'bg-red-500/10 text-red-500'}
                      `}>
                        {gen.status}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {generations.length === 0 && (
              <div className="col-span-full py-32 flex flex-col items-center justify-center text-center space-y-6 border-2 border-dashed border-white/5 rounded-[40px]">
                <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center">
                  <Video className="w-10 h-10 text-white/10" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-medium text-white/40">No generations yet</h3>
                  <p className="text-sm text-white/20">Start by entering a prompt above</p>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-12 mt-24">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
              <Video className="w-5 h-5 text-black" />
            </div>
            <span className="font-semibold tracking-tight">Veo AI</span>
          </div>
          <p className="text-white/20 text-sm">© 2026 Cinematic Motion Labs. All rights reserved.</p>
          <div className="flex gap-8 text-xs font-medium tracking-widest uppercase text-white/40">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">API</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
