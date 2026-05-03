/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Music, 
  Trophy, 
  RotateCcw,
  Volume2,
  Gamepad2,
  Sparkles
} from 'lucide-react';

// --- AI Setup ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// --- Types ---

interface Point {
  x: number;
  y: number;
}

interface Track {
  id: number;
  title: string;
  artist: string;
  duration: string;
  cover: string;
  color: string;
}

// --- Constants ---

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Point = { x: 0, y: -1 };
const GAME_SPEED = 80;

const TRACKS: Track[] = [
  {
    id: 1,
    title: "Neon Pulse",
    artist: "SynthAura AI",
    duration: "3:45",
    cover: "https://picsum.photos/seed/synth1/400/400",
    color: "bg-neon-pink"
  },
  {
    id: 2,
    title: "Cyber Sunset",
    artist: "RetroDrive",
    duration: "4:20",
    cover: "https://picsum.photos/seed/synth2/400/400",
    color: "bg-neon-cyan"
  },
  {
    id: 3,
    title: "Digital Drift",
    artist: "Vector Void",
    duration: "2:58",
    cover: "https://picsum.photos/seed/synth3/400/400",
    color: "bg-neon-green"
  }
];

// --- Components ---

export default function App() {
  // Game State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);

  // Music State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackInsight, setTrackInsight] = useState<string>("");
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);
  const currentTrack = TRACKS[currentTrackIndex];

  // AI Logic: Generate Track Insight
  useEffect(() => {
    const fetchInsight = async () => {
      if (!process.env.GEMINI_API_KEY) return;
      setIsGeneratingInsight(true);
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: `Describe the vibe and instrumentation of a synthwave track titled "${currentTrack.title}" by "${currentTrack.artist}". Keep it short (1-2 sentences), futuristic, and cool.`,
        });
        setTrackInsight(response.text || "SCANNING_SIGNAL...");
      } catch (err) {
        console.error("AI Insight failed", err);
        setTrackInsight(`HIGH_FREQUENCY_OSCILLATORS_DETECTED:VINTAGE_PATTERN_SYNC_FAIL.`);
      } finally {
        setIsGeneratingInsight(false);
      }
    };

    fetchInsight();
  }, [currentTrack]);

  // Refs for game loop
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // --- Logic ---

  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setFood({ x: 5, y: 5 });
    setIsGameOver(false);
    setScore(0);
    setIsPaused(false);
  };

  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = {
        x: (head.x + direction.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + direction.y + GRID_SIZE) % GRID_SIZE,
      };

      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 32);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, isGameOver, isPaused, generateFood]);

  // Game loop
  useEffect(() => {
    if (!isPaused && !isGameOver) {
      gameLoopRef.current = setInterval(moveSnake, GAME_SPEED);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [moveSnake, isPaused, isGameOver]);

  // Input handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          if (direction.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
          if (direction.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
          if (direction.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
          if (direction.x === 0) setDirection({ x: 1, y: 0 });
          break;
        case ' ':
          setIsPaused(p => !p);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  // Update High Score
  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);

  // Music Controls
  const nextTrack = () => setCurrentTrackIndex(prev => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIndex(prev => (prev - 1 + TRACKS.length) % TRACKS.length);
  const togglePlay = () => setIsPlaying(!isPlaying);

  return (
    <div className="min-h-screen flex flex-col md:flex-row items-center justify-center p-8 gap-12 bg-void-black selection:bg-neon-magenta relative">
      {/* Visual Artifacts */}
      <div className="noise-overlay" />
      <div className="scanlines" />
      <div className="tear-line top-[20%] opacity-20" />
      <div className="tear-line top-[60%] opacity-10" />

      {/* Audio Downlink Panel */}
      <motion.div 
        initial={{ x: -50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="relative z-10 w-full md:w-96 card-terminal p-8 overflow-hidden"
        id="audio-downlink"
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Music className="w-4 h-4 text-neon-magenta animate-pulse" />
            <h2 className="font-pixel text-[10px] tracking-widest text-neon-magenta uppercase glitch-text">Audio_Downlink</h2>
          </div>
          <span className="text-[10px] font-mono opacity-50">SYNC_OK</span>
        </div>

        {/* Binary Overlay Effect */}
        <div className="absolute top-0 right-0 p-2 opacity-5 font-mono text-[8px] leading-tight select-none pointer-events-none">
          {Array.from({length: 10}).map((_, i) => (
            <div key={i}>{Math.random().toString(2).substring(2, 20)}</div>
          ))}
        </div>

        {/* Track Display */}
        <div className="mb-10 text-center">
          <div className="relative group mb-6 mx-auto w-48 h-48 border-2 border-neon-cyan/30">
            <div className="absolute -inset-1 bg-neon-magenta/20 blur opacity-0 group-hover:opacity-100 transition-opacity" />
            <img 
              src={currentTrack.cover} 
              alt={currentTrack.title} 
              className={`w-full h-full object-cover grayscale brightness-75 contrast-125 ${isPlaying ? 'animate-pulse' : ''}`}
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-neon-cyan/10 mix-blend-color" />
          </div>

          <h3 className="font-pixel text-[12px] text-neon-cyan mb-2 tracking-tighter uppercase whitespace-nowrap overflow-hidden">
            {currentTrack.title}
          </h3>
          <p className="font-mono text-[10px] text-white/40 uppercase tracking-[0.2em]">
            PRODUCER::{currentTrack.artist}
          </p>
        </div>

        {/* AI Insight Terminal */}
        <div className="bg-void-black/90 border-l-2 border-neon-magenta p-4 mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-3 h-3 text-neon-magenta" />
            <span className="text-[8px] font-pixel text-neon-magenta opacity-80">MACHINE_THOUGHTS</span>
          </div>
          <p className={`text-[10px] leading-relaxed font-mono opacity-60 min-h-[40px] uppercase ${isGeneratingInsight ? 'animate-pulse' : ''}`}>
            {trackInsight}
          </p>
        </div>

        {/* Downlink Controls */}
        <div className="flex items-center justify-center gap-8 mb-8">
          <button onClick={prevTrack} className="text-neon-cyan hover:text-white transition-colors">
            <SkipBack className="w-6 h-6" />
          </button>
          <button 
            onClick={togglePlay} 
            className="w-16 h-16 rounded-full border-4 border-neon-magenta bg-transparent flex items-center justify-center shadow-[0_0_15px_var(--color-neon-magenta)] hover:scale-110 active:scale-95 transition-all group"
          >
            {isPlaying ? (
              <Pause className="w-8 h-8 text-neon-magenta fill-current group-hover:scale-110" />
            ) : (
              <Play className="w-8 h-8 text-neon-magenta fill-current ml-1 group-hover:scale-110" />
            )}
          </button>
          <button onClick={nextTrack} className="text-neon-cyan hover:text-white transition-colors">
            <SkipForward className="w-6 h-6" />
          </button>
        </div>

        <div className="h-1 bg-white/5 relative">
          <motion.div 
            animate={isPlaying ? { width: '100%' } : { width: '40%' }}
            transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
            className="h-full bg-neon-cyan shadow-[0_0_10px_var(--color-neon-cyan)]"
          />
        </div>
      </motion.div>

      {/* Kinetic Subsystem (Snake) */}
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative z-10 card-terminal p-2 overflow-hidden"
        id="kinetic-subsystem"
      >
        <div className="bg-void-black p-8">
          {/* Status HUD */}
          <div className="flex justify-between items-end mb-8">
            <div>
              <span className="block font-pixel text-[8px] text-white/30 mb-2 uppercase tracking-widest">Data_Fragments_Recovered</span>
              <div className="flex items-baseline gap-2">
                <span className="font-pixel text-4xl text-neon-magenta glitch-text select-none">
                  {score.toString().padStart(4, '0')}
                </span>
                <span className="font-mono text-xs opacity-30">HEX_BITS</span>
              </div>
            </div>
            <div className="text-right">
              <span className="block font-pixel text-[8px] text-white/30 mb-2 uppercase tracking-widest">Peak_Storage_Limit</span>
              <span className="font-mono text-xl text-neon-cyan font-bold opacity-80 tracking-tighter">
                {highScore.toString().padStart(4, '0')}
              </span>
            </div>
          </div>

          {/* Grid Terminal */}
          <div 
            className="grid gap-[2px] bg-white/5 border border-white/10 p-[2px]"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              width: 'min(85vw, 420px)',
              aspectRatio: '1/1'
            }}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              const snakeIndex = snake.findIndex(s => s.x === x && s.y === y);
              const isSnake = snakeIndex !== -1;
              const isHead = snakeIndex === 0;
              const isFood = food.x === x && food.y === y;
              const trailOpacity = isSnake ? Math.max(0.2, 1 - (snakeIndex / snake.length)) : 1;

              return (
                <div 
                  key={i}
                  className={`
                    relative transition-all duration-100 uppercase font-mono text-[6px] flex items-center justify-center
                    ${isHead ? 'bg-neon-cyan z-20 shadow-[0_0_15px_var(--color-neon-cyan)]' : 
                      isSnake ? 'bg-neon-magenta/60' : 
                      isFood ? 'bg-white brightness-150 animate-pulse' : 
                      'bg-transparent'}
                  `}
                  style={isSnake && !isHead ? { opacity: trailOpacity } : {}}
                >
                    {isHead && <span className="text-void-black font-bold">X</span>}
                    {isFood && <span className="text-neon-magenta font-bold">!</span>}
                </div>
              );
            })}
          </div>

          {/* Overlay States */}
          <AnimatePresence>
            {(isGameOver || isPaused) && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 bg-void-black/95 flex flex-col items-center justify-center p-12 text-center"
              >
                {isGameOver ? (
                  <motion.div
                    animate={{ x: [-2, 2, -2], filter: ['hue-rotate(0deg)', 'hue-rotate(90deg)', 'hue-rotate(0deg)'] }}
                    transition={{ repeat: Infinity, duration: 0.1 }}
                  >
                    <h2 className="font-pixel text-4xl text-neon-magenta mb-4 tracking-tighter">FATAL_ERROR</h2>
                    <p className="font-mono text-xs opacity-50 mb-10">CORE_DUMP_SCORE::{score}</p>
                    <button onClick={resetGame} className="btn-glitch">
                      INITIATE_REBOOT
                    </button>
                  </motion.div>
                ) : (
                  <div>
                    <h2 className="font-pixel text-3xl text-white opacity-40 mb-2 tracking-tighter">PROCESS_HALTED</h2>
                    <p className="font-mono text-[10px] text-white/30 mb-8 uppercase tracking-[0.3em]">Awaiting_Input_Signal</p>
                    <button onClick={() => setIsPaused(false)} className="btn-glitch">
                      RESUME_UPLINK
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Hardware Status Markers */}
        <div className="absolute bottom-4 left-4 right-4 flex justify-between font-mono text-[7px] text-white/20 uppercase tracking-[0.5em] pointer-events-none">
          <span>PORT_777_LISTEN</span>
          <span>ENCR_SYN_02</span>
          <span>MEM_ALLOC_0%</span>
        </div>
      </motion.div>

      {/* Global Interface Meta */}
      <div className="fixed top-8 right-8 font-mono text-[8px] text-neon-magenta/40 flex flex-col items-end gap-1 select-none pointer-events-none">
        <p>TERMINAL_ID::X-99</p>
        <p>GEO_LOC::UNKNOWN</p>
        <p>TIME::{(new Date()).toISOString()}</p>
      </div>

      <div className="fixed bottom-8 left-8 font-mono text-[8px] text-neon-cyan/40 max-w-[200px] leading-relaxed select-none pointer-events-none">
        WARNING: SYSTEM INSTABILITY DETECTED. DO NOT ATTEMPT TO TERMINATE THE PROCESS. DATA FRAGMENTS MUST BE SECURED.
      </div>
    </div>
  );
}
