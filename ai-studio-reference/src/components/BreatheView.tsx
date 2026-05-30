import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, RotateCcw, Play, Pause, Check, HelpCircle, X, Brain, Volume2, VolumeX, Sparkles
} from 'lucide-react';
import { BreathTechnique, UserProfile } from '../types';

interface BreatheViewProps {
  onBack: () => void;
  onSessionComplete: (durationMinutes: number) => void;
  user: UserProfile;
}

const TECHNIQUES = [
  {
    id: 'box',
    name: 'Box Breathing',
    label: '4-4-4-4',
    description: 'Elite responders use this to lower fight-or-flight heart spikes and lock deep focus.',
    inhale: 4,
    hold1: 4,
    exhale: 4,
    hold2: 4,
  },
  {
    id: '478',
    name: '4-7-8 Relaxation',
    label: '4-7-8',
    description: 'A natural tranquilizer for the nervous system, encouraging parasympathetic rest.',
    inhale: 4,
    hold1: 7,
    exhale: 8,
    hold2: 0,
  },
  {
    id: 'sigh',
    name: 'Physiological Sigh',
    label: '4-1-6',
    description: 'Double quick inhalation followed by a long lazy sigh to instantly purge carbon-dioxide.',
    inhale: 4,
    hold1: 1,
    exhale: 6,
    hold2: 0,
  }
];

type BreathPhase = 'INHALE' | 'HOLD' | 'EXHALE' | 'REST';

export default function BreatheView({ onBack, onSessionComplete, user }: BreatheViewProps) {
  // Dynamic default technique based on onboarding choices
  const getDefaultTechnique = () => {
    const goals = user?.goals || [];
    const rawStress = user?.stressLevelText || (user?.stressLevel ? (user.stressLevel >= 6 ? 'often' : 'sometimes') : 'sometimes');
    
    if (rawStress === 'often' || rawStress === 'most-days' || rawStress === 'constantly') {
      return TECHNIQUES.find(t => t.id === '478') || TECHNIQUES[1]; // 4-7-8 Relaxation
    }
    
    if (goals.some(g => g.toLowerCase().includes('focus'))) {
      return TECHNIQUES.find(t => t.id === 'box') || TECHNIQUES[0]; // Box Breathing
    }
    
    const currentHour = new Date().getHours();
    if (goals.some(g => g.toLowerCase().includes('sleep')) && (currentHour >= 18 || currentHour < 6)) {
      return TECHNIQUES.find(t => t.id === '478') || TECHNIQUES[1]; // 4-7-8 Relaxation
    }
    
    return TECHNIQUES.find(t => t.id === 'sigh') || TECHNIQUES[2]; // Physiological Sigh
  };

  const [activeTech, setActiveTech] = useState<typeof TECHNIQUES[0]>(() => getDefaultTechnique());
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Phase and counter states
  const [breathState, setBreathState] = useState<BreathPhase>('INHALE');
  const [secondsLeft, setSecondsLeft] = useState(activeTech.inhale);
  const [sessionTime, setSessionTime] = useState(300); // 5 mins total = 300s
  const [audioSelection, setAudioSelection] = useState<'silence' | 'rain' | 'forest'>('silence');
  const [isCompleted, setIsCompleted] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Honest source contextual message
  const [contextLine, setContextLine] = useState("A gentle reset for any time of day.");

  useEffect(() => {
    try {
      const storedLogs = localStorage.getItem('mindwell_mood_logs');
      if (storedLogs) {
        const parsed = JSON.parse(storedLogs);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const latestLog = parsed[0];
          const moodStr = latestLog.mood?.toLowerCase() || '';
          if (moodStr === 'stressed' || moodStr === 'anxious') {
            setContextLine("You logged stress this morning — try 4-7-8 to wind down.");
          } else {
            setContextLine("A gentle reset for any time of day.");
          }
        } else {
          setContextLine("A gentle reset for any time of day.");
        }
      } else {
        setContextLine("A gentle reset for any time of day.");
      }
    } catch (err) {
      setContextLine("A gentle reset for any time of day.");
    }
  }, []);

  // Audio state options
  const [voiceGuidance, setVoiceGuidance] = useState(false);
  const [transitionChimes, setTransitionChimes] = useState(true);

  // Web Audio Synth Chimes
  const playChime = (phase: BreathPhase) => {
    if (!transitionChimes) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (phase === 'INHALE') {
        osc.frequency.setValueAtTime(392.00, ctx.currentTime); // G4
        osc.frequency.exponentialRampToValueAtTime(587.33, ctx.currentTime + 0.35); // D5
        osc.type = 'triangle';
      } else if (phase === 'HOLD') {
        osc.frequency.setValueAtTime(493.88, ctx.currentTime); // B4
        osc.type = 'sine';
      } else if (phase === 'EXHALE') {
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.exponentialRampToValueAtTime(293.66, ctx.currentTime + 0.5); // D4
        osc.type = 'triangle';
      } else {
        osc.frequency.setValueAtTime(329.63, ctx.currentTime); // E4
        osc.type = 'sine';
      }
      
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (_) {}
  };

  // Browser TTS Speech Synthesis Voice Guidance
  const playVoiceGuidance = (phase: BreathPhase) => {
    if (!voiceGuidance) return;
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance();
        utterance.text = phase === 'INHALE' ? 'Inhale' : phase === 'HOLD' ? 'Hold' : phase === 'EXHALE' ? 'Exhale' : 'Rest';
        utterance.rate = 0.95;
        utterance.volume = 0.45;
        window.speechSynthesis.speak(utterance);
      }
    } catch (_) {}
  };

  // DOM Refs for animation
  const circleRef = useRef<HTMLDivElement | null>(null);
  const phaseStartTimeRef = useRef<number>(Date.now());
  const animationFrameIdRef = useRef<number | null>(null);

  // Audio system elements
  const rainAudioRef = useRef<HTMLAudioElement | null>(null);
  const forestAudioRef = useRef<HTMLAudioElement | null>(null);

  // Trigger phase change vibration haptics
  const triggerHaptic = (phase: BreathPhase) => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        if (phase === 'INHALE') {
          navigator.vibrate(10);
        } else if (phase === 'HOLD') {
          navigator.vibrate(5);
        } else if (phase === 'EXHALE') {
          navigator.vibrate(20);
        }
      } catch (err) {
        console.warn("Haptic failed", err);
      }
    }
  };

  // Sync timers when technique changes
  useEffect(() => {
    setSecondsLeft(activeTech.inhale);
    setBreathState('INHALE');
    setIsPlaying(false);
    phaseStartTimeRef.current = Date.now();
  }, [activeTech]);

  // Handle HTML Volume/Audio Elements
  useEffect(() => {
    if (!rainAudioRef.current) {
      rainAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2501/2501-84.wav');
      rainAudioRef.current.loop = true;
    }
    if (!forestAudioRef.current) {
      forestAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2568/2568-84.wav');
      forestAudioRef.current.loop = true;
    }

    const rain = rainAudioRef.current;
    const forest = forestAudioRef.current;

    if (isPlaying && !isCompleted) {
      if (audioSelection === 'rain') {
        rain.play().catch(() => {});
        forest.pause();
      } else if (audioSelection === 'forest') {
        forest.play().catch(() => {});
        rain.pause();
      } else {
        rain.pause();
        forest.pause();
      }
    } else {
      rain.pause();
      forest.pause();
    }

    return () => {
      rain.pause();
      forest.pause();
    };
  }, [isPlaying, audioSelection, isCompleted]);

  // Phase progression logic (Ticked precisely in a 1 second loop)
  useEffect(() => {
    let timer: any = null;

    if (isPlaying && !isCompleted) {
      timer = setInterval(() => {
        // 1. Session Duration Countdown
        setSessionTime((prev) => {
          if (prev <= 1) {
            setIsCompleted(true);
            setIsPlaying(false);
            return 0;
          }
          return prev - 1;
        });

        // 2. Count down seconds left of current phase
        setSecondsLeft((currSecs) => {
          if (currSecs <= 1) {
            // Determine the next phase and its duration
            let nextPhase: BreathPhase = 'INHALE';
            let nextDuration = 4;

            if (breathState === 'INHALE') {
              if (activeTech.hold1 > 0) {
                nextPhase = 'HOLD';
                nextDuration = activeTech.hold1;
              } else {
                nextPhase = 'EXHALE';
                nextDuration = activeTech.exhale;
              }
            } else if (breathState === 'HOLD') {
              nextPhase = 'EXHALE';
              nextDuration = activeTech.exhale;
            } else if (breathState === 'EXHALE') {
              if (activeTech.hold2 > 0) {
                nextPhase = 'REST';
                nextDuration = activeTech.hold2;
              } else {
                nextPhase = 'INHALE';
                nextDuration = activeTech.inhale;
              }
            } else if (breathState === 'REST') {
              nextPhase = 'INHALE';
              nextDuration = activeTech.inhale;
            }

            setBreathState(nextPhase);
            triggerHaptic(nextPhase);
            playChime(nextPhase);
            playVoiceGuidance(nextPhase);
            phaseStartTimeRef.current = Date.now();
            return nextDuration;
          }
          return currSecs - 1;
        });
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, breathState, activeTech, isCompleted]);

  // RequestAnimationFrame Circle scale loop (perfect visual binding without React state lag)
  useEffect(() => {
    const updateScale = () => {
      if (!circleRef.current) return;

      if (!isPlaying || isCompleted) {
        circleRef.current.style.transform = 'scale(0.54)';
        animationFrameIdRef.current = requestAnimationFrame(updateScale);
        return;
      }

      const elapsed = Date.now() - phaseStartTimeRef.current;
      const currentPhaseSeconds = 
        breathState === 'INHALE' ? activeTech.inhale :
        breathState === 'HOLD' ? activeTech.hold1 :
        breathState === 'EXHALE' ? activeTech.exhale :
        activeTech.hold2;

      const durationMs = currentPhaseSeconds * 1000;
      const ratio = Math.min(elapsed / (durationMs || 1000), 1.0);
      
      let scale = 0.54;
      if (breathState === 'INHALE') {
        // Expand from 0.54 to 1.0
        scale = 0.54 + ratio * (1.0 - 0.54);
      } else if (breathState === 'HOLD') {
        // Suspended high at 1.0
        scale = 1.0;
      } else if (breathState === 'EXHALE') {
        // Shrink from 1.0 to 0.54
        scale = 1.0 - ratio * (1.0 - 0.54);
      } else {
        // Rest suspended low at 0.54
        scale = 0.54;
      }

      circleRef.current.style.transform = `scale(${scale})`;
      animationFrameIdRef.current = requestAnimationFrame(updateScale);
    };

    animationFrameIdRef.current = requestAnimationFrame(updateScale);

    return () => {
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [isPlaying, breathState, activeTech, isCompleted]);

  // Quick helper to format standard clock times
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleReset = () => {
    setIsPlaying(false);
    setSecondsLeft(activeTech.inhale);
    setBreathState('INHALE');
    setSessionTime(300);
    setIsCompleted(false);
    phaseStartTimeRef.current = Date.now();
  };

  const handleEarlyComplete = () => {
    setIsCompleted(true);
    setIsPlaying(false);
  };

  return (
    <div 
      className="relative min-h-screen w-full text-text-high font-sans overflow-y-auto px-6 py-20 flex flex-col items-center justify-between"
      style={{
        background: 'radial-gradient(circle, var(--color-bg-surface-1) 0%, var(--color-bg-base) 100%)'
      }}
    >
      {/* Top Header Control layout */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-50 bg-bg-base/90 backdrop-blur-md border-b border-border-subtle px-6 h-16 flex items-center justify-between">
        <button 
          onClick={onBack}
          className="hover:opacity-80 transition-all active:scale-95 text-text-mid flex items-center justify-center cursor-pointer p-1.5 rounded-lg bg-bg-surface-1"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="type-h3">Respiration Studio</span>
        <button 
          onClick={() => setShowHelpModal(true)}
          className="hover:opacity-80 transition-all active:scale-95 text-text-mid p-1.5 rounded-lg bg-bg-surface-1 cursor-pointer"
          title="Clinical breath science info"
        >
          <HelpCircle className="w-5 h-5" />
        </button>
      </header>

      {/* Main Canvas Segment */}
      <div className="w-full max-w-md mx-auto flex flex-col items-center justify-center flex-1 my-auto space-y-7">
        
        {/* Context Information Line */}
        <p className="type-anchor bg-bg-surface-1 border border-border-subtle px-4.5 py-2 rounded-full shadow-sm text-center max-w-[325px] select-none text-left">
          {contextLine}
        </p>

        {/* Dynamic Circular Visualizer. Tapping the outer ring plays/pauses. */}
        <div 
          onClick={() => {
            if (isCompleted) handleReset();
            else {
              setIsPlaying(!isPlaying);
              phaseStartTimeRef.current = Date.now();
            }
          }}
          className="relative w-72 h-72 rounded-full flex items-center justify-center cursor-pointer select-none"
        >
          {/* Animated Halo Wave */}
          <div className="absolute inset-0 rounded-full border border-accent-primary/20 animate-ping opacity-15 pointer-events-none" style={{ animationDuration: '4s' }} />
          
          {/* Realtime Scaling Circle */}
          <div 
            ref={circleRef}
            className="absolute w-52 h-52 rounded-full bg-bg-surface-1 border border-accent-primary/50 shadow-[0_0_35px_rgba(79,209,197,0.15)] transition-transform duration-100 ease-out flex flex-col items-center justify-center"
          >
            {/* Center Typography Stack */}
            <span className="type-micro !text-accent-primary">
              {breathState}
            </span>
            <span className="type-num-hero">
              {secondsLeft}
            </span>
            <span className="type-caption !text-text-low animate-pulse">
              seconds
            </span>
          </div>
        </div>

        {/* 4. Session remaining count and mini progress slider bar */}
        <div className="flex flex-col items-center space-y-1.5">
          <span className="type-h3 font-mono font-tnum !text-text-mid">
            {formatTime(sessionTime)}
          </span>
          <div className="w-24 h-0.5 bg-bg-surface-2 rounded-full overflow-hidden">
            <div 
              className="h-full bg-accent-primary transition-all duration-300"
              style={{ width: `${(sessionTime / 300) * 100}%` }}
            />
          </div>
        </div>

        {/* 5. Styled Controls Alignment Bar */}
        <div className="flex items-center justify-center gap-8 w-full max-w-[280px]">
          {/* Left Reset button */}
          <button
            onClick={handleReset}
            className="w-11 h-11 rounded-xl bg-bg-surface-1 text-text-mid hover:text-text-high hover:border-border-default active:scale-90 transition-all cursor-pointer flex items-center justify-center shadow-sm"
            title="Reset timer"
          >
            <RotateCcw className="w-[18px] h-[18px]" />
          </button>

          {/* Central Peach Circle Play/Pause Anchor */}
          <button
            onClick={() => {
              if (isCompleted) handleReset();
              else {
                setIsPlaying(!isPlaying);
                phaseStartTimeRef.current = Date.now();
              }
            }}
            className="w-[72px] h-[72px] rounded-full bg-accent-primary text-bg-base flex items-center justify-center transition-transform active:scale-95 shadow-teal-glow shadow-lg cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-7 h-7 fill-current text-bg-base" />
            ) : (
              <Play className="w-7 h-7 fill-current text-bg-base ml-1" />
            )}
          </button>

          {/* Right Early Complete button */}
          <button
            onClick={handleEarlyComplete}
            className="w-11 h-11 rounded-xl bg-bg-surface-1 text-text-mid hover:text-text-high hover:border-border-default active:scale-90 transition-all cursor-pointer flex items-center justify-center shadow-sm"
            title="Succeed early"
          >
            <Check className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* 6. Technique pills - HIDDEN DURING ACTIVE BREATHING */}
        {!isPlaying && (
          <div className="w-full space-y-3.5 pt-2 animate-in fade-in duration-300">
            <div className="flex items-center gap-1.5 ml-0.5">
              <span className="type-label text-left">
                Mindfulness Routines
              </span>
            </div>

            <div className="space-y-2.5">
              {TECHNIQUES.map((tech) => {
                const isActive = activeTech.id === tech.id;
                return (
                  <button
                    key={tech.id}
                    onClick={() => setActiveTech(tech)}
                    className={`w-full p-3.5 rounded-2xl border text-left flex items-start justify-between gap-3 transition-all cursor-pointer select-none ${
                      isActive 
                        ? 'border-accent-primary bg-accent-primary-soft text-text-high shadow-md' 
                        : 'border-border-subtle bg-bg-surface-1 text-text-mid hover:border-border-default hover:text-text-high'
                    }`}
                  >
                    <div className="space-y-1 pr-2">
                      <h4 className="type-body-emphasis">
                        {tech.name}
                      </h4>
                      <p className="type-body-sm !text-text-mid leading-snug line-clamp-1">
                        {tech.description}
                      </p>
                    </div>
                    
                    <span className="type-caption bg-accent-secondary-soft !text-accent-secondary px-2.3 py-1 rounded-lg flex-shrink-0">
                      {tech.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 7. Sound selection controls - ONLY VISIBLE WHEN PAUSED */}
        {!isPlaying && (
          <div className="w-full space-y-2.5 pt-1 animate-in fade-in duration-300">
            <span className="type-label block text-center">
              AMBIENT
            </span>
            
            <div className="grid grid-cols-3 gap-2 bg-bg-surface-2 p-1 rounded-xl border border-border-subtle">
              {[
                { id: 'silence', label: 'Silence' },
                { id: 'rain', label: 'Soft rain' },
                { id: 'forest', label: 'Forest hum' }
              ].map((sound) => {
                const isSel = audioSelection === sound.id;
                return (
                  <button
                    key={sound.id}
                    onClick={() => setAudioSelection(sound.id as any)}
                    className={`py-1.5 text-xs font-semibold rounded-lg text-center transition-all cursor-pointer ${
                      isSel 
                        ? 'bg-accent-primary text-bg-base font-bold shadow-md' 
                        : 'text-text-mid hover:text-text-high hover:bg-bg-surface-1/40'
                    }`}
                  >
                    {sound.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Additional Audio Configuration Controls (Voice Guide & Chimes) */}
        {!isPlaying && (
          <div className="w-full grid grid-cols-2 gap-3 pt-1 text-left animate-in fade-in duration-300">
            {/* Transition Chimes Switch */}
            <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-3 flex items-center justify-between shadow-sm">
              <div className="text-left">
                <span className="text-[11px] font-bold text-text-high block leading-none font-sans">Chimes</span>
                <span className="text-[9px] text-text-low mt-1 block">Phase triggers sound</span>
              </div>
              <button
                onClick={() => setTransitionChimes(!transitionChimes)}
                className="w-10 h-6 rounded-full border border-border-subtle p-0.5 flex items-center cursor-pointer transition-colors bg-bg-surface-2 focus:outline-none"
              >
                <div className={`w-4.5 h-4.5 rounded-full transition-transform duration-200 ${
                  transitionChimes ? 'translate-x-4 bg-accent-primary' : 'translate-x-0 bg-text-low'
                }`} />
              </button>
            </div>

            {/* Voice Guidance Switch */}
            <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-3 flex items-center justify-between shadow-sm">
              <div className="text-left">
                <span className="text-[11px] font-bold text-text-high block leading-none font-sans">Voice Guide</span>
                <span className="text-[9px] text-text-low mt-1 block">Spoken directions</span>
              </div>
              <button
                onClick={() => setVoiceGuidance(!voiceGuidance)}
                className="w-10 h-6 rounded-full border border-border-subtle p-0.5 flex items-center cursor-pointer transition-colors bg-bg-surface-2 focus:outline-none"
              >
                <div className={`w-4.5 h-4.5 rounded-full transition-transform duration-200 ${
                  voiceGuidance ? 'translate-x-4 bg-accent-primary' : 'translate-x-0 bg-text-low'
                }`} />
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Completion Modal Overlay */}
      {isCompleted && (
        <div className="fixed inset-0 bg-bg-base/95 backdrop-blur-md z-50 flex items-center justify-center p-6">
          <div className="bg-bg-surface-1 border border-border-default rounded-3xl w-full max-w-sm p-6 text-center space-y-5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-accent-primary" />
            
            <div className="w-14 h-14 rounded-full bg-accent-primary/10 mx-auto flex items-center justify-center text-accent-primary mb-1">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>

            <div className="space-y-1">
              <h3 className="type-h2 text-center">Cycle Align Complete</h3>
              <p className="type-micro !text-accent-warm text-center">System Balanced</p>
            </div>

            <p className="type-body-sm !text-text-mid text-center">
              Gentle intentional breathing lowers cortical alarm thresholds. Your trace reflection and focus metrics have been securely saved locally.
            </p>

            <button
              onClick={() => {
                onSessionComplete(5);
                onBack();
              }}
              className="w-full h-12 rounded-xl bg-accent-primary text-[#00201c] transition-all cursor-pointer flex items-center justify-center shadow-teal-glow type-button"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Context Clinical Science Popup */}
      {showHelpModal && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowHelpModal(false)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-3xl w-full max-w-sm p-6 text-left space-y-4 shadow-2xl relative overflow-hidden" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setShowHelpModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 text-accent-primary">
              <Brain className="w-5 h-5 text-accent-primary" />
              <span className="text-[11px] font-sans font-bold uppercase tracking-widest text-accent-primary">The science of calm</span>
            </div>

            <div className="space-y-4 pt-1">
              <div className="space-y-1 text-left">
                <h4 className="type-body-emphasis">📦 Box Breathing (4-4-4-4)</h4>
                <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                  Elite task forces use this visual lock to quickly lower high sympathetic adrenaline loops and restore focus.
                </p>
              </div>

              <div className="space-y-1 text-left">
                <h4 className="type-body-emphasis">🛌 4-7-8 Relaxation</h4>
                <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                  Triggers an extreme shift into parasympathetic rest. Excellent for grounding before sleep.
                </p>
              </div>

              <div className="space-y-1 text-left">
                <h4 className="type-body-emphasis">🌬️ Physiological Sigh (4-1-6)</h4>
                <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                  Double quick inhale followed by a slow sigh. Forces lung expansion and purges toxic CO2 build-up instantly.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowHelpModal(false)}
              className="w-full h-11 rounded-xl bg-bg-surface-2 text-text-high font-bold text-xs"
            >
              Close Info
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
