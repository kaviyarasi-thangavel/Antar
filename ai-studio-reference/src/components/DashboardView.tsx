import React, { useState, useEffect } from 'react';
import { 
  Bell, Heart, Sparkles, Smile, MessageSquare, Waves, Flame, 
  Activity, Moon, Brain, Play, ShieldAlert, X, Compass, Check, BookOpen, Volume2, Video, Camera, Mic,
  Calendar, ChevronRight, ArrowLeft
} from 'lucide-react';
import { MoodLog, UserProfile, ActiveView } from '../types';
import { useMoodRecommendations } from '../hooks/useMoodRecommendations';

interface DashboardViewProps {
  user: UserProfile;
  moodLogs: MoodLog[];
  onAddMoodLog: (mood: MoodLog['mood'], note: string) => void;
  onNavigate: (view: ActiveView) => void;
  onSignOut: () => void;
  onPlayAudio?: (audio: { id: string; title: string; duration: string; cover: string }) => void;
  onPlayVideo?: (video: { id: string; title: string; youtubeId: string }) => void;
  onMoodSheetOpenChange?: (open: boolean) => void;
}

const moodSuggestedActions: Record<string, { heading: string; suggestedName: string; suggestedDesc: string; suggestedAction: ActiveView }> = {
  calm: { heading: "Let's protect this.", suggestedName: "Gratitude journal", suggestedDesc: "Capture what is nourishing you in this state.", suggestedAction: 'journal' },
  stressed: { heading: "Let's work through this.", suggestedName: "4-7-8 breathing", suggestedDesc: "Slow your nervous system in 3 minutes.", suggestedAction: 'breathe' },
  anxious: { heading: "You're not alone in this.", suggestedName: "Grounding exercise", suggestedDesc: "Re-center with five sensory cues.", suggestedAction: 'breathe' },
  happy: { heading: "Capture this feeling.", suggestedName: "Quick journal entry", suggestedDesc: "Keep a record of your light moments.", suggestedAction: 'journal' },
  angry: { heading: "Let's release some pressure.", suggestedName: "Physiological sigh", suggestedDesc: "Two quick inhales, one long exhale.", suggestedAction: 'breathe' },
  tired: { heading: "Let's reset gently.", suggestedName: "Sleep wind-down", suggestedDesc: "Rest. Your cognitive load was high today.", suggestedAction: 'breathe' }
};

export default function DashboardView({ 
  user, 
  moodLogs, 
  onAddMoodLog, 
  onNavigate,
  onSignOut,
  onPlayAudio,
  onPlayVideo,
  onMoodSheetOpenChange
}: DashboardViewProps) {
  
  const [selectedSheetMood, setSelectedSheetMood] = useState<MoodLog['mood'] | null>(null);
  const [sheetNoteText, setSheetNoteText] = useState('');
  const [isCompletedState, setIsCompletedState] = useState(false);
  const [showCrisisSheet, setShowCrisisSheet] = useState(false);

  // Guided check-in tracking state variables
  const [firstCheckInStep, setFirstCheckInStep] = useState<number>(() => {
    return parseInt(localStorage.getItem('mindwell_first_checkin_step') || '0');
  });
  const [hasJournal, setHasJournal] = useState(false);
  const [hasBreathing, setHasBreathing] = useState(false);

  useEffect(() => {
    try {
      const storedJournals = localStorage.getItem('mindwell_journal_entries');
      if (storedJournals) {
        const parsed = JSON.parse(storedJournals);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setHasJournal(true);
        }
      }
      const sessions = parseInt(localStorage.getItem('mindwell_sessions_count') || '1');
      if (sessions > 1) {
        setHasBreathing(true);
      }
    } catch (e) {}
  }, []);

  // Performance skeleton loader state
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 550);
    return () => clearTimeout(timer);
  }, []);

  // Sunday recap states
  const [showWeeklyRecapModal, setShowWeeklyRecapModal] = useState(false);
  const [copiedRecap, setCopiedRecap] = useState(false);
  const [weeklyRecapDismissed, setWeeklyRecapDismissed] = useState(() => {
    return localStorage.getItem('mindwell_recap_dismissed') === 'true';
  });

  // Active mood filter on Home
  const [activeHomeMood, setActiveHomeMood] = useState<string | null>(null);

  const getOnboardingFallbackMood = () => {
    if (user.stressLevel && user.stressLevel >= 4) {
      return 'stressed';
    }
    if (user.goals && user.goals?.includes('Sleep better')) {
      return 'tired';
    }
    return 'calm';
  };

  // Notify shell of bottom sheet open state to dim/deactivate bottom navigation
  useEffect(() => {
    if (onMoodSheetOpenChange) {
      onMoodSheetOpenChange(!!selectedSheetMood);
    }
    return () => {
      if (onMoodSheetOpenChange) {
        onMoodSheetOpenChange(false);
      }
    };
  }, [selectedSheetMood, onMoodSheetOpenChange]);

  const moodTokenConfigs: Record<MoodLog['mood'], { title: string; color: string; bg: string; actionDesc: string }> = {
    Calm: { title: 'Calm', color: 'var(--color-mood-calm)', bg: 'rgba(107, 182, 196, 0.12)', actionDesc: 'Enjoy guided reflection.' },
    Stressed: { title: 'Stressed', color: 'var(--color-mood-stressed)', bg: 'rgba(240, 128, 112, 0.12)', actionDesc: 'Let\'s breathe together.' },
    Anxious: { title: 'Anxious', color: 'var(--color-mood-anxious)', bg: 'rgba(244, 184, 96, 0.12)', actionDesc: 'Re-anchor your focus.' },
    Happy: { title: 'Happy', color: 'var(--color-mood-happy)', bg: 'rgba(126, 212, 168, 0.12)', actionDesc: 'Savor the moment.' },
    Angry: { title: 'Angry', color: 'var(--color-mood-angry)', bg: 'rgba(224, 104, 104, 0.12)', actionDesc: 'Gently release steam.' },
    Tired: { title: 'Tired', color: 'var(--color-mood-tired)', bg: 'rgba(143, 160, 196, 0.12)', actionDesc: 'Give yourself rest.' }
  };

  const handleMoodClick = (mood: MoodLog['mood']) => {
    setSelectedSheetMood(mood);
    setSheetNoteText('');
    setIsCompletedState(false);
  };

  const handleSaveCheckIn = () => {
    if (!selectedSheetMood) return;
    const logNote = sheetNoteText.trim() ? sheetNoteText.trim() : `${selectedSheetMood}`;
    onAddMoodLog(selectedSheetMood, logNote);
    setIsCompletedState(true);
    setTimeout(() => {
      setSelectedSheetMood(null);
      if (firstCheckInStep === 1) {
        setFirstCheckInStep(2);
        localStorage.setItem('mindwell_first_checkin_step', '2');
      }
    }, 450);
  };

  const handleSheetActionSubmit = (viewToShow: ActiveView) => {
    if (!selectedSheetMood) return;
    const logNote = `${selectedSheetMood} — started ${viewToShow === 'breathe' ? 'breathing' : viewToShow === 'journal' ? 'journaling' : 'chat'}`;
    onAddMoodLog(selectedSheetMood, logNote);
    setSelectedSheetMood(null);
    if (firstCheckInStep === 1) {
      setFirstCheckInStep(2);
      localStorage.setItem('mindwell_first_checkin_step', '2');
    }
    onNavigate(viewToShow);
  };

  const handleJustLogShort = () => {
    if (!selectedSheetMood) return;
    onAddMoodLog(selectedSheetMood, `${selectedSheetMood}`);
    setSelectedSheetMood(null);
    if (firstCheckInStep === 1) {
      setFirstCheckInStep(2);
      localStorage.setItem('mindwell_first_checkin_step', '2');
    }
  };

  const getRecapMetrics = () => {
    const checkIns = moodLogs.length;
    const sessions = localStorage.getItem('mindwell_sessions_count') || '0';
    
    let journalCount = 0;
    try {
      const journals = localStorage.getItem('mindwell_journal_entries');
      if (journals) {
        journalCount = JSON.parse(journals).length;
      }
    } catch (_) {}

    const moodCounts: Record<string, number> = {};
    moodLogs.forEach(l => {
      moodCounts[l.mood] = (moodCounts[l.mood] || 0) + 1;
    });

    let dominantMood = 'Calm';
    let maxCount = 0;
    Object.entries(moodCounts).forEach(([mood, count]) => {
      if (count > maxCount) {
        maxCount = count;
        dominantMood = mood;
      }
    });

    let patternAI = "Anchor detected steady and beautiful balance. Your daily indicators showed consistent stable scores and mindfulness patterns.";
    let recommendation = "Physiological Sigh & Quiet Walk. Practice Box Breathing (4-4-4-4) daily to reinforce these stable stress patterns.";

    if (dominantMood === 'Stressed' || dominantMood === 'Anxious' || dominantMood === 'Angry') {
      patternAI = "Anchor detected slightly higher stress indicators. Waves of strain and agitation were registered in your logs.";
      recommendation = "4-7-8 Breathing & Reflective Journaling. Focus on releasing muscle strain, extending exhales, and unloading thoughts with Anchor.";
    } else if (dominantMood === 'Tired') {
      patternAI = "Slower sleep patterns indicated rest was heavily requested. Recovery tiredness was clear in your logs.";
      recommendation = "Box Breathing & Sleep Protocols. Settle your attention, dim screens early, and allow resting cycles to restore your energy.";
    }

    return {
      checkIns,
      sessions,
      journalCount,
      dominantMood,
      patternAI,
      recommendation
    };
  };

  const getTodayContextText = () => {
    if (moodLogs.length > 0) {
      const latest = moodLogs[0].mood;
      if (latest === 'Stressed' || latest === 'Anxious' || latest === 'Angry') {
        return `You logged high stress recently. Your companion Anchor recommends the 4-7-8 Breathing Technique.`;
      }
    }
    const goals = user.goals || [];
    if (goals.some(g => g.toLowerCase().includes('focus'))) {
      return "Based on your focus/calm onboarding goal, we recommend trying a Box Breathing session today.";
    }
    if (goals.some(g => g.toLowerCase().includes('sleep'))) {
      return "Based on your focus/calm onboarding goal, we recommend a Physiological Sigh session to transition to restful sleep.";
    }
    return "Based on your focus/calm onboarding goal, we recommend trying a Box Breathing session today.";
  };

  // Group timeline mood logs into Morning (6am-12pm), Afternoon (12pm-6pm), Evening (6pm-6am)
  const groupLogsByTimeOfDay = () => {
    return moodLogs.map(log => {
      const lower = log.timestamp.toLowerCase();
      let grouping: 'Morning' | 'Afternoon' | 'Evening' = 'Evening';
      
      if (lower.includes('am')) {
        const hour = parseInt(log.timestamp.split(':')[0]);
        if (hour >= 6 && hour < 12) grouping = 'Morning';
        else grouping = 'Evening';
      } else {
        const hour = parseInt(log.timestamp.split(':')[0]);
        if (hour === 12 || hour < 6) grouping = 'Afternoon';
        else grouping = 'Evening';
      }
      return { ...log, grouping };
    });
  };

  const logsWithGrouping = groupLogsByTimeOfDay();

  const getInitials = (fullName: string) => {
    return fullName.slice(0, 2).toUpperCase() || 'MW';
  };

  const getGreetingSub = () => {
    const rawStress = user.stressLevelText || (user.stressLevel <= 2 ? 'rarely' : user.stressLevel <= 4 ? 'sometimes' : user.stressLevel <= 6 ? 'often' : user.stressLevel <= 8 ? 'most-days' : 'constantly');
    switch (rawStress) {
      case 'rarely': return "You're in a steady season — let's protect it.";
      case 'sometimes': return "Some waves today. We're here for it.";
      case 'often': return "Heavy lately. One small step at a time.";
      case 'most-days': return "We see you. Let's lighten the load.";
      case 'constantly': return "You're carrying a lot. We'll go gently today.";
      default: return "Some waves today. We're here for it.";
    }
  };

  const getGoalBasedRecommendation = () => {
    const goals = user.goals || [];
    const currentHour = new Date().getHours();
    const isNight = currentHour >= 21 || currentHour < 5;

    if (goals.includes('Sleep better') && isNight) {
      return {
        type: 'Sleep',
        title: 'Midnight Ocean & Rain Wind-down',
        desc: 'Soothe your nervous system and prepare your mind for deep, restorative sleep with physical brown noise.',
        duration: '15 mins path',
        bgGradient: 'from-blue-900/30 to-bg-surface-2',
        actionText: 'Begin Deep Sleep Walk',
        actionRoute: 'breathe' as ActiveView
      };
    }

    if (goals.includes('Reduce anxiety')) {
      return {
        type: 'GROUNDING & BREATHING',
        title: '4-7-8 Somatic Grounding Exercise',
        desc: 'De-escalate rapid shallow breaths and anchor your heartbeat in the present. Excellent for situational stress.',
        duration: '5 mins path',
        bgGradient: 'from-accent-primary-dim/25 to-bg-surface-2',
        actionText: 'Begin Calming Session',
        actionRoute: 'breathe' as ActiveView
      };
    }

    if (goals.includes('Improve focus')) {
      return {
        type: 'FOCUS SOUNDSCAPES',
        title: 'Isometric Box Breathing Wave',
        desc: 'Stabilize cognitive loops and boost visual task concentration using bilateral click-pacing audio.',
        duration: '8 mins path',
        bgGradient: 'from-accent-warm-soft to-bg-surface-2',
        actionText: 'Start Box Breathing',
        actionRoute: 'breathe' as ActiveView
      };
    }

    if (goals.includes('Sleep better')) {
      return {
        type: 'SLEEP SOUNDSCAPES',
        title: 'Warm Autumn Campfire Sleepstory',
        desc: 'Ambient natural crackling paired with sub-bass drone triggers to quiet racing over-analysis.',
        duration: '18 mins path',
        bgGradient: 'from-indigo-950/20 to-bg-surface-2',
        actionText: 'Listen to Unwind Story',
        actionRoute: 'breathe' as ActiveView
      };
    }

    if (goals.includes('Find calm')) {
      return {
        type: 'AMBIENT MEDITATION',
        title: 'Distant Piano & Forest Dawn',
        desc: 'Gently float above visual stimulation with organic acoustics recorded at 432Hz tuning.',
        duration: '10 mins path',
        bgGradient: 'from-teal-900/20 to-bg-surface-2',
        actionText: 'Begin Silent Forest Walk',
        actionRoute: 'breathe' as ActiveView
      };
    }

    if (goals.includes('Build a habit')) {
      return {
        type: 'HABIT STREAK NUDGE',
        title: 'The Daily Double-Minute Win',
        desc: 'Your streak of checking in creates deep neuroplastic progress. Achieve your milestone with a double-minute placeholder.',
        duration: '2 mins check-in',
        bgGradient: 'from-accent-warm/15 to-bg-surface-2',
        actionText: 'Start breathing session',
        actionRoute: 'breathe' as ActiveView
      };
    }

    if (goals.includes('Track moods')) {
      return {
        type: 'MOOD PATTERN INSIGHT',
        title: 'Weekly Mood Variance Balance',
        desc: 'Your logged notes reveal a strong trend of stabilizing energy when checking in post-evening. Let’s keep tracking.',
        duration: '1 min read',
        bgGradient: 'from-accent-primary-soft to-bg-surface-2',
        actionText: 'Refresh Mood Timeline',
        actionRoute: 'journal' as ActiveView
      };
    }

    return {
      type: 'RESTORATIVE INSIGHT',
      title: 'Forest Bathing Grounding Walk',
      desc: 'A calming sound walk to release screen strain and rest your focus.',
      duration: '12 mins path',
      bgGradient: 'from-accent-primary-dim/20 to-bg-surface-2',
      actionText: 'Begin Restorative Pause',
      actionRoute: 'breathe' as ActiveView
    };
  };

  const currentMoodToFilter = activeHomeMood || (moodLogs.length > 0 ? moodLogs[0].mood : getOnboardingFallbackMood());
  const recommendations = useMoodRecommendations(currentMoodToFilter);
  const activeCopy = selectedSheetMood ? moodSuggestedActions[selectedSheetMood.toLowerCase()] : null;
  const activeSheetRecommendations = useMoodRecommendations(selectedSheetMood);

  const calculateDominantMood = () => {
    if (moodLogs.length === 0) return '';
    const counts: Record<string, number> = {};
    moodLogs.forEach(l => {
      counts[l.mood] = (counts[l.mood] || 0) + 1;
    });
    let dom = 'Calm';
    let max = 0;
    Object.entries(counts).forEach(([m, c]) => {
      if (c > max) {
        max = c;
        dom = m;
      }
    });
    return dom.toLowerCase();
  };

  return (
    <div className="relative min-h-screen w-full bg-bg-base text-text-high font-sans pb-36 selection:bg-accent-primary/20">
      
      {/* 1. Header Bar */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] md:max-w-[420px] z-50 bg-bg-base/90 backdrop-blur-md border-b border-border-subtle px-4 h-[56px] flex items-center justify-between shadow-sm">
        <h1 
          className="font-serif font-bold text-[17px] tracking-tight text-text-high cursor-pointer flex items-center gap-1.5"
          onClick={() => onNavigate('dashboard')}
        >
          <span>MindWell</span>
        </h1>
        
        {/* Actions header and support/care access */}
        <div className="flex items-center gap-2">
          {/* Care heart icon matching spec 22px, text-high default, primary on tap */}
          <button 
            onClick={() => onNavigate('care')}
            className="w-8 h-8 rounded-lg relative flex items-center justify-center bg-bg-surface-1 border border-border-subtle hover:border-accent-primary/45 hover:bg-bg-surface-2 transition-all text-text-high active:text-accent-primary cursor-pointer"
            title="Care Center Support"
          >
            <Heart className="w-[18px] h-[18px] stroke-[1.8]" />
            <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent-warm animate-pulse" />
          </button>
          
          <button 
            onClick={() => onNavigate('settings')}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-bg-surface-1 border border-border-subtle hover:bg-bg-surface-2 transition-all text-text-mid hover:text-text-high cursor-pointer"
            title="Notification Reminders settings"
          >
            <Bell className="w-[18px] h-[18px] stroke-[1.8]" />
          </button>

          <button 
            onClick={() => onNavigate('profile')}
            className="w-7 h-7 rounded-lg bg-accent-warm hover:scale-105 active:scale-95 transition-all flex items-center justify-center text-bg-base font-bold text-[11px]"
          >
            {getInitials(user.name)}
          </button>
        </div>
      </header>

      {/* Primary scrollable container */}
      <main className="w-full max-w-md mx-auto px-responsive pt-16 space-y-[clamp(20px,5vw,32px)] text-left pb-24">
        
        {isLoading ? (
          /* SKELETON PLACEHOLDER BONES WITH ROTATING PULSE GLOW */
          <div className="space-y-8 animate-pulse text-left pt-2 pb-16">
            {/* Header / Welcome Bone */}
            <div className="space-y-2">
              <div className="h-4 bg-bg-surface-2 rounded-md w-24" />
              <div className="h-8 bg-bg-surface-2 rounded-lg w-52" />
              <div className="h-3.5 bg-bg-surface-2 rounded-md w-36" />
            </div>

            {/* Recommendation Card Bone */}
            <div className="bg-bg-surface-1 border border-border-subtle rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-center">
                <div className="h-3.5 bg-bg-surface-2 rounded-md w-28" />
                <div className="h-3.5 bg-bg-surface-2 rounded-md w-14" />
              </div>
              <div className="space-y-2">
                <div className="h-5 bg-bg-surface-2 rounded-md w-44" />
                <div className="h-3.5 bg-bg-surface-2 rounded-md w-full" />
                <div className="h-3.5 bg-bg-surface-2 rounded-md w-4/5" />
              </div>
              <div className="h-11 bg-bg-surface-2 rounded-xl w-full" />
            </div>

            {/* Today's focus bone */}
            <div className="border-l-2 border-bg-surface-2 pl-4 py-2 space-y-1.5">
              <div className="h-3 bg-bg-surface-2 rounded-md w-20" />
              <div className="h-3.5 bg-bg-surface-2 rounded-md w-full" />
            </div>

            {/* Mood grid bones - 6 blocks */}
            <div className="space-y-3">
              <div className="flex justify-between">
                <div className="h-3.5 bg-bg-surface-2 rounded-md w-16" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="bg-bg-surface-1 border border-border-subtle rounded-2xl h-[100px] flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-bg-surface-2" />
                  </div>
                ))}
              </div>
            </div>

            {/* Activity blocks bone */}
            <div className="space-y-3">
              <div className="h-3.5 bg-bg-surface-2 rounded-md w-20" />
              <div className="grid grid-cols-3 gap-3">
                <div className="h-16 bg-bg-surface-1 border border-border-subtle rounded-2xl" />
                <div className="h-16 bg-bg-surface-1 border border-border-subtle rounded-2xl" />
                <div className="h-16 bg-bg-surface-1 border border-border-subtle rounded-2xl" />
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* 2. Greeting Banner */}
            <section className="space-y-1.5 pt-2 text-left">
              <p className="type-body-sm !text-text-mid">
                Good morning, {user.name}
              </p>
              <h1 className="type-h1">
                How are you feeling?
              </h1>
            </section>

            {/* 3. Mood grid */}
            <section className="grid grid-cols-3 gap-3" id="mood-grid">
              {[
                { label: 'Calm' as const, icon: Compass, color: 'text-mood-calm' },
                { label: 'Stressed' as const, icon: Brain, color: 'text-mood-stressed' },
                { label: 'Anxious' as const, icon: Waves, color: 'text-mood-anxious' },
                { label: 'Happy' as const, icon: Smile, color: 'text-mood-happy' },
                { label: 'Angry' as const, icon: Flame, color: 'text-mood-angry' },
                { label: 'Tired' as const, icon: Moon, color: 'text-mood-tired' }
              ].map((item) => {
                const Icon = item.icon;
                const isLastLogged = moodLogs.length > 0 && moodLogs[0].mood === item.label;
                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      handleMoodClick(item.label);
                      setActiveHomeMood(item.label);
                    }}
                    className={`flex flex-col items-center justify-center gap-2.5 h-[100px] rounded-2xl border transition-all duration-300 cursor-pointer select-none active:scale-[0.98] ${
                      isLastLogged 
                        ? 'border-accent-primary bg-accent-primary-soft text-text-high font-semibold' 
                        : 'bg-bg-surface-1 border-border-subtle hover:border-border-default text-text-mid hover:text-text-high'
                    }`}
                  >
                    <Icon className={`w-6 h-6 transition-transform hover:scale-110 ${isLastLogged ? 'text-accent-primary' : item.color}`} />
                    <span className="type-body-sm font-medium">{item.label}</span>
                  </button>
                );
              })}
            </section>

            {/* 3.5 Today so far connector chip (Dynamic plains copy) */}
            {(() => {
              const count = moodLogs.length;
              if (count === 0) return null;
              
              const lastMood = moodLogs[0].mood.toLowerCase();
              const dominantMood = calculateDominantMood().toLowerCase() || lastMood;
              let displayText = '';
              if (count === 1) {
                displayText = `1 check-in today, feeling ${lastMood}`;
              } else if (count <= 5) {
                displayText = `${count} check-ins today, mostly ${dominantMood}`;
              } else {
                displayText = `Busy day — ${count} check-ins, mostly ${dominantMood}`;
              }

              return (
                <button 
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="w-full flex items-center justify-between p-3 bg-bg-surface-1 hover:bg-bg-surface-2 border border-border-subtle rounded-xl transition-all text-left group cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-accent-primary-soft border border-accent-primary/20 flex items-center justify-center text-[10px] font-bold text-accent-primary shrink-0 select-none">
                      A
                    </div>
                    <span className="type-body-sm font-medium text-text-high leading-none text-left">
                      Today so far: <span className="text-accent-primary">{displayText}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-accent-primary type-body-sm font-medium">
                    <span>View</span>
                    <ChevronRight className="w-4 h-4 text-accent-primary group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })()}

            {/* 4. Quick Actions Row */}
            <section className="space-y-3">
              <h3 className="type-label ml-0.5">
                Quick Actions
              </h3>

              <div className="grid grid-cols-3 gap-3">
                <button 
                  onClick={() => onNavigate('breathe')}
                  className="p-4 rounded-2xl bg-bg-surface-1 border border-border-subtle hover:border-accent-primary/40 text-left transition-all active:scale-95 group focus:outline-none cursor-pointer"
                >
                  <Heart className="w-5 h-5 text-accent-primary mb-2 transition-transform group-hover:scale-110" />
                  <h4 className="type-body-sm font-medium text-text-high">Breathe</h4>
                  <span className="type-caption block mt-0.5">Release focus</span>
                </button>

                <button 
                  onClick={() => onNavigate('journal')}
                  className="p-4 rounded-2xl bg-bg-surface-1 border border-border-subtle hover:border-accent-primary/40 text-left transition-all active:scale-95 group focus:outline-none cursor-pointer"
                >
                  <BookOpen className="w-5 h-5 text-accent-warm mb-2 transition-transform group-hover:scale-110" />
                  <h4 className="type-body-sm font-medium text-text-high">Journal</h4>
                  <span className="type-caption block mt-0.5 font-sans">Record thoughts</span>
                </button>

                <button 
                  onClick={() => onNavigate('chat')}
                  className="p-4 rounded-2xl bg-bg-surface-1 border border-border-subtle hover:border-accent-primary/40 text-left transition-all active:scale-95 group focus:outline-none cursor-pointer"
                >
                  <MessageSquare className="w-5 h-5 text-[#c4b5fd] mb-2 transition-transform group-hover:scale-110" />
                  <h4 className="type-body-sm font-medium text-text-high">AI Chat</h4>
                  <span className="type-caption block mt-0.5">Talk with Anchor</span>
                </button>
              </div>
            </section>

            {/* Sunday Weekly Recap Banner (Conditional) */}
            {(() => {
              const now = new Date();
              const isSundayEvening = now.getDay() === 0 && now.getHours() >= 17;
              const showWeeklyRecapBanner = isSundayEvening && !weeklyRecapDismissed;
              
              if (!showWeeklyRecapBanner) return null;

              return (
                <section className="bg-bg-surface-1 border border-border-subtle rounded-3xl p-6 relative overflow-hidden space-y-4 shadow-sm text-left">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2 text-accent-primary">
                      <Calendar className="w-4 h-4 text-accent-primary" />
                      <h3 className="text-[11px] font-sans font-bold uppercase tracking-widest text-[#9AB0B8]">
                        Weekly Summary
                      </h3>
                    </div>
                    <button 
                      onClick={() => {
                        localStorage.setItem('mindwell_recap_dismissed', 'true');
                        setWeeklyRecapDismissed(true);
                      }}
                      className="text-text-low hover:text-text-high p-1 rounded-full hover:bg-bg-surface-2 transition-colors cursor-pointer"
                      aria-label="Dismiss banner"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-1 text-left">
                    <h4 className="text-base font-serif font-bold text-text-high">Your week is ready</h4>
                    <p className="text-xs text-text-mid leading-relaxed">
                      See your patterns from the last 7 days.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setShowWeeklyRecapModal(true);
                      setCopiedRecap(false);
                      localStorage.setItem('mindwell_recap_dismissed', 'true');
                      setWeeklyRecapDismissed(true);
                    }}
                    className="w-full h-11 bg-bg-surface-2 hover:bg-bg-elevated border border-border-subtle rounded-xl font-bold flex items-center justify-center gap-1.5 text-xs transition-all cursor-pointer text-text-high type-button"
                  >
                    <span>View recap</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </section>
              );
            })()}

            {/* 5. Today's Reflection */}
            <section className="bg-bg-surface-1 border border-border-subtle rounded-3xl p-6 relative overflow-hidden space-y-3.5 shadow-sm text-left">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent-primary animate-pulse" />
                <h3 className="type-h2">
                  Today's Reflection
                </h3>
              </div>
              <div className="space-y-2 max-w-[60ch] text-left">
                <p className="type-body-lg italic font-medium leading-relaxed">
                  "Growth happens in the warm, silent pauses between your busy thoughts. Notice them today."
                </p>
                <p className="type-body !text-text-mid leading-relaxed">
                  Today, try to register moments of quiet transition. Taking a short path of absolute stillness prepares the mind to return into balance.
                </p>
              </div>
            </section>

            {/* 6. Dynamic For You Section */}
            <section className="space-y-4 text-left">
              <div className="space-y-1">
                <h3 className="type-label select-none text-left">
                  {activeHomeMood ? `For when you're feeling ${activeHomeMood.toLowerCase()}` : 'For your day'}
                </h3>
                <p className="type-body-sm !text-[#9AB0B8] text-left">
                  {recommendations.items.length} suggestions matched to how you feel
                </p>
              </div>

              <div className="flex gap-3.5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory rounded-2xl pb-1">
                {recommendations.items.map((sound) => {
                  const isVideo = sound.type === 'video';
                  return (
                    <div
                      key={sound.id}
                      onClick={() => {
                        // Log mood using natural description
                        const logNote = `${currentMoodToFilter} — listened to ${sound.title}`;
                        onAddMoodLog(currentMoodToFilter, logNote);
                        // Play media
                        if (isVideo && sound.youtubeId && onPlayVideo) {
                          onPlayVideo({
                            id: sound.id,
                            title: sound.title,
                            youtubeId: sound.youtubeId
                          });
                        } else if (!isVideo && onPlayAudio) {
                          onPlayAudio({
                            id: sound.id,
                            title: sound.title,
                            duration: sound.duration,
                            cover: sound.cover
                          });
                        }
                      }}
                      className="snap-start min-w-[155px] w-[155px] h-[190px] rounded-2xl relative flex flex-col justify-between p-3.5 border border-border-subtle hover:border-border-default hover:scale-[1.02] active:scale-[0.99] transition-all select-none text-left cursor-pointer overflow-hidden bg-bg-surface-1"
                    >
                      {/* Card cover background */}
                      <div className="absolute inset-0 z-0">
                        {isVideo && sound.youtubeId ? (
                          <div className="relative w-full h-full">
                            <img 
                              src={`https://img.youtube.com/vi/${sound.youtubeId}/mqdefault.jpg`} 
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover brightness-[0.65]" 
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-bg-base/80 via-transparent to-transparent" />
                          </div>
                        ) : (
                          <div className={`w-full h-full bg-gradient-to-br ${sound.cover} opacity-40`} />
                        )}
                      </div>

                      <div className="flex justify-between items-start z-10 w-full relative">
                        <span className="type-micro !text-text-high z-10 scale-90">
                          {sound.type}
                        </span>
                        <span className="type-caption !text-text-high bg-bg-base/60 px-1.5 py-0.5 rounded backdrop-blur-sm scale-90 z-10">
                          {sound.duration}
                        </span>
                      </div>

                      <div className="space-y-1.5 z-10 w-full relative">
                        <h5 className="type-h3 !text-white text-[12px] leading-tight line-clamp-2">
                          {sound.title}
                        </h5>
                        
                        <div className="flex justify-end">
                          <div className="w-6 h-6 rounded-full bg-accent-warm hover:scale-105 active:scale-95 flex items-center justify-center text-bg-base shadow transition-all">
                            <Play className="w-2.5 h-2.5 fill-current text-bg-base ml-0.5" />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button 
                type="button"
                onClick={() => onNavigate('care')}
                className="text-xs font-semibold text-accent-primary hover:underline block text-left pt-1"
              >
                See all for {currentMoodToFilter.toLowerCase()} →
              </button>
            </section>
          </>
        )}

      </main>

      {/* FULL WEEKLY RECAP MODAL OVERLAY */}
      {showWeeklyRecapModal && (() => {
        const metrics = getRecapMetrics();
        const shareableText = `🌿 MY WEEKLY PROGRESS SUMMARY
- App: MindWell Companion
- Days active: ${user.experience === 'Beginner' ? '1' : '5'} Days
- Completed Check-Ins: ${metrics.checkIns}
- Slow Breathing Sessions: ${metrics.sessions}
- Dominant Emotion Node: ${metrics.dominantMood}
- Practice focus: ${metrics.recommendation}
"Bound in calm connection." — Anchor Companion`;

        const handleCopyShareable = () => {
          try {
            navigator.clipboard.writeText(shareableText);
            setCopiedRecap(true);
            setTimeout(() => setCopiedRecap(false), 2000);
          } catch (err) {
            alert(shareableText);
          }
        };

        return (
          <div className="fixed inset-0 bg-bg-base/95 backdrop-blur-md z-[60] flex flex-col justify-between font-sans overflow-y-auto no-scrollbar pb-12 pt-16 px-6">
            
            {/* Modal Header */}
            <header className="fixed top-0 left-0 w-full bg-bg-base/90 backdrop-blur-md border-b border-border-subtle px-6 h-16 flex items-center justify-between z-50">
              <button 
                onClick={() => setShowWeeklyRecapModal(false)}
                className="hover:opacity-80 transition-all p-1.5 rounded-lg bg-bg-surface-1 border border-border-subtle cursor-pointer text-text-mid"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <span className="font-serif font-medium text-base text-text-high">Weekly Progress Analysis</span>
              <div className="w-8" />
            </header>

            {/* Modal Body */}
            <div className="w-full max-w-sm mx-auto space-y-7 mt-8 text-left pb-16">
              
              {/* Top Title Card */}
              <div className="bg-bg-surface-1 border border-border-subtle rounded-3xl p-6 space-y-2 relative overflow-hidden shadow-sm">
                <div className="absolute right-0 top-0 p-3 opacity-10">
                  <Activity className="w-16 h-16 text-accent-primary" />
                </div>
                <div className="flex items-center gap-1.5 text-accent-primary mb-1">
                  <Sparkles className="w-4 h-4 text-accent-primary" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-accent-primary">AI COMPANION — ANCHOR</span>
                </div>
                <h2 className="text-2xl font-serif font-bold text-text-high leading-tight">Your Progress Recap</h2>
                <p className="text-xs text-text-mid leading-relaxed">
                  Anchor parses your offline logs on Sundays to construct a private summary of your mental states. No raw text is ever uploaded to external servers.
                </p>
              </div>

              {/* Grid block of real activity metrics */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-4 text-center space-y-1">
                  <span className="text-[10px] text-text-low font-bold uppercase tracking-wide block">Check-ins</span>
                  <span className="text-2xl font-serif font-bold text-accent-primary block tracking-tight font-mono">{metrics.checkIns}</span>
                  <span className="text-[9px] text-text-mid font-medium block">Logs recorded</span>
                </div>

                <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-4 text-center space-y-1">
                  <span className="text-[10px] text-text-low font-bold uppercase tracking-wide block">Breaths</span>
                  <span className="text-2xl font-serif font-bold text-accent-primary block tracking-tight font-mono">{metrics.sessions}</span>
                  <span className="text-[9px] text-text-mid font-medium block">Active loops</span>
                </div>

                <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-4 text-center space-y-1">
                  <span className="text-[10px] text-text-low font-bold uppercase tracking-wide block">Reflections</span>
                  <span className="text-2xl font-serif font-bold text-accent-primary block tracking-tight font-mono">{metrics.journalCount}</span>
                  <span className="text-[9px] text-text-mid font-medium block">Reflections logged</span>
                </div>
              </div>

              {/* synthesized Mood patterns card */}
              <div className="bg-bg-surface-1 border border-border-subtle rounded-3xl p-6 space-y-3.5 text-left">
                <div className="flex items-center gap-2">
                  <Activity className="w-4.5 h-4.5 text-accent-warm" />
                  <span className="text-[11px] font-sans font-bold uppercase tracking-widest text-[#9AB0B8]">Weekly Stress Patterns</span>
                </div>
                
                <p className="text-sm font-serif text-text-high leading-relaxed bg-bg-surface-2/65 p-4 rounded-xl border border-border-subtle">
                  "{metrics.patternAI}"
                </p>

                <div className="flex justify-between items-center bg-bg-base/50 p-3 rounded-lg border border-border-subtle/40 text-xs text-text-mid">
                  <span>Dominant Emotion State</span>
                  <span className="font-bold text-accent-primary">{metrics.dominantMood}</span>
                </div>
              </div>

              {/* Recommendations Card */}
              <div className="bg-bg-surface-2 border border-border-subtle rounded-3xl p-6 space-y-3 text-left">
                <div className="flex items-center gap-2 text-accent-primary">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                  <span className="text-[11px] font-sans font-bold uppercase tracking-widest text-accent-primary">RECOMMENDED WORK</span>
                </div>

                <h4 className="text-base font-serif font-bold text-text-high">Practicing Quiet Recovers</h4>
                <p className="text-xs text-text-mid leading-relaxed">
                  {metrics.recommendation}
                </p>
              </div>

              {/* Beautiful Shareable block */}
              <div className="bg-bg-surface-1 border border-border-subtle rounded-3xl p-6 space-y-3.5">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-sans font-bold uppercase tracking-widest text-text-low">SHARE PROGRESS SUMMARY</span>
                  <span className="text-[10px] text-accent-warm font-bold font-mono">Anchor v3.1</span>
                </div>

                <pre className="p-4 bg-bg-surface-2 border border-border-subtle rounded-2xl text-[11px] font-mono text-text-mid leading-relaxed whitespace-pre-wrap select-all">
                  {shareableText}
                </pre>

                <button
                  onClick={handleCopyShareable}
                  className="w-full h-11 bg-accent-primary hover:bg-accent-primary-hover text-[#00201c] rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-teal-glow select-none"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{copiedRecap ? 'Summary Copied! ✓' : 'Copy Shareable Summary'}</span>
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* Dynamic Redesigned Bottom Sheet Dialog */}
      {selectedSheetMood && activeCopy && (
        <div 
          className="fixed inset-0 bg-bg-base/80 backdrop-blur-sm z-50 transition-opacity duration-300"
          onClick={() => setSelectedSheetMood(null)}
        >
          <div 
            className="fixed bottom-16 left-1/2 -translate-x-1/2 w-full max-w-lg bg-bg-surface-1 rounded-t-[28px] border-t border-border-default pb-8 z-50 pointer-events-auto h-[82vh] overflow-y-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
            style={{ animation: 'slideUp 350ms cubic-bezier(0.32, 0.72, 0, 1)' }}
          >
            {/* Top handle bar */}
            <div className="sticky top-0 bg-bg-surface-1 pt-3 pb-1 z-10">
              <div 
                className="w-9 h-1.5 bg-border-default rounded-full mx-auto cursor-pointer opacity-70 hover:opacity-100" 
                onClick={() => setSelectedSheetMood(null)}
              />
            </div>

            <div className="px-6 space-y-6 text-left pb-12">
              
              {/* Header Zone */}
              <div className="flex justify-between items-start pt-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-2.5 h-2.5 rounded-full" 
                      style={{ backgroundColor: moodTokenConfigs[selectedSheetMood]?.color || 'var(--accent-primary)' }}
                    />
                    <span className="type-micro !text-[#9AB0B8]">
                      Feeling {selectedSheetMood.toLowerCase()}
                    </span>
                  </div>
                  <h3 className="type-h1 text-text-high">
                    {activeCopy.heading}
                  </h3>
                  <p className="type-body-sm !text-text-low">
                    Pick something that fits, or just sit with it.
                  </p>
                </div>
                
                <button 
                  onClick={() => setSelectedSheetMood(null)}
                  className="w-9 h-9 rounded-xl bg-bg-surface-2 border border-border-subtle flex items-center justify-center text-text-mid hover:text-text-high transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 3. Suggested action card (Tier 1 hero) */}
              <div className="bg-accent-primary-soft/40 border border-accent-primary/20 rounded-2xl p-5 relative overflow-hidden space-y-3.5">
                <div className="flex justify-between items-start">
                  <span className="type-micro !text-accent-primary bg-accent-primary-soft/50 px-2 py-0.5 rounded-md">
                    SUGGESTED FOR YOU
                  </span>
                </div>
                
                <div className="space-y-1">
                  <h4 className="type-h3">
                    {activeCopy.suggestedName}
                  </h4>
                  <p className="type-body !text-text-mid">
                    {activeCopy.suggestedDesc}
                  </p>
                </div>

                <button 
                  onClick={() => handleSheetActionSubmit(activeCopy.suggestedAction)}
                  className="w-full h-11 bg-accent-primary hover:bg-accent-primary-hover text-[#00201c] rounded-xl flex items-center justify-center gap-1.5 type-button cursor-pointer"
                >
                  <span>Start now</span>
                  <span className="text-sm">→</span>
                </button>
              </div>

              {/* 4. Sound & Video list inside Horizontal Scroll */}
              <div className="space-y-2.5">
                <span className="type-label block text-left">
                  SOUNDS & VIDEO FOR THIS MOOD
                </span>

                <div className="flex gap-3.5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory rounded-2xl pb-1">
                  {activeSheetRecommendations.items.map((sound) => {
                    const isVideo = sound.type === 'video';
                    return (
                      <div
                        key={sound.id}
                        onClick={() => {
                          // 1. Save check-in immediately so one single tap logs + plays!
                          const logNote = `Checked in feeling ${selectedSheetMood}. Commenced listening to: ${sound.title}`;
                          onAddMoodLog(selectedSheetMood, logNote);

                          // 2. Play media
                          if (isVideo && sound.youtubeId && onPlayVideo) {
                            onPlayVideo({
                              id: sound.id,
                              title: sound.title,
                              youtubeId: sound.youtubeId
                            });
                          } else if (!isVideo && onPlayAudio) {
                            onPlayAudio({
                              id: sound.id,
                              title: sound.title,
                              duration: sound.duration,
                              cover: sound.cover
                            });
                          }

                          // 3. Close bottom sheet
                          setSelectedSheetMood(null);
                          if (firstCheckInStep === 1) {
                            setFirstCheckInStep(2);
                            localStorage.setItem('mindwell_first_checkin_step', '2');
                          }
                        }}
                        className="snap-start min-w-[155px] w-[155px] h-[190px] rounded-2xl relative flex flex-col justify-between p-3.5 border border-border-subtle cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.99] select-none text-left overflow-hidden bg-bg-surface-1"
                      >
                        {/* Artwork/gradient/video thumbnail block */}
                        <div className="absolute inset-0 z-0">
                          {isVideo && sound.youtubeId ? (
                            <div className="relative w-full h-full">
                              <img 
                                src={`https://img.youtube.com/vi/${sound.youtubeId}/mqdefault.jpg`} 
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover brightness-[0.65]" 
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-bg-base/80 via-transparent to-transparent" />
                            </div>
                          ) : (
                            <div className={`w-full h-full bg-gradient-to-br ${sound.cover} opacity-40`} />
                          )}
                        </div>

                        {/* Top action indicator icon */}
                        <div className="flex justify-between items-start z-10 relative">
                          <span className="p-1.5 rounded-lg bg-bg-surface-2/80 text-text-high border border-border-subtle">
                            {isVideo ? <Video className="w-3.5 h-3.5 text-accent-warm" /> : <Volume2 className="w-3.5 h-3.5 text-accent-primary" />}
                          </span>
                          
                          {isVideo && (
                            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-red-600 text-white uppercase tracking-wider scale-95">YT</span>
                          )}
                        </div>

                        {/* Bottom typography details */}
                        <div className="space-y-1.5 z-10 relative">
                          <h5 className="type-h3 !text-white text-[12px] leading-tight line-clamp-2">
                            {sound.title}
                          </h5>
                          
                          <div className="flex justify-between items-center type-caption !text-text-high font-medium">
                            <span>{sound.duration}</span>
                            <div className="w-5 h-5 rounded-full bg-accent-primary/25 text-accent-primary flex items-center justify-center">
                              <Play className="w-2.5 h-2.5 fill-current text-accent-primary" />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div 
                  onClick={() => {
                    setSelectedSheetMood(null);
                    onNavigate('care');
                  }}
                  className="text-right"
                >
                  <span className="type-body-sm !text-accent-primary hover:underline cursor-pointer font-medium">
                    See all for {selectedSheetMood.toLowerCase()} mood →
                  </span>
                </div>
              </div>

              {/* 5. Reflection notes section with Voice / camera items inside */}
              <div className="space-y-2">
                <span className="type-label block text-left">
                  WANT TO NOTE WHY?
                </span>
                
                <div className="relative flex items-center bg-bg-surface-2 border border-border-subtle focus-within:border-accent-primary/50 rounded-2xl px-3.5 h-12 transition-all">
                  <input 
                    type="text"
                    value={sheetNoteText}
                    onChange={(e) => setSheetNoteText(e.target.value)}
                    placeholder="What's behind this feeling..."
                    className="w-full bg-transparent type-body-sm text-text-high placeholder:text-text-low/60 focus:outline-none pr-14 text-left"
                  />
                  <div className="absolute right-3 flex items-center gap-2 text-text-mid">
                    <button type="button" className="p-1 hover:text-accent-primary transition-colors cursor-pointer" title="Camera snapshot">
                      <Camera className="w-4 h-4" />
                    </button>
                    <button type="button" className="p-1 hover:text-accent-primary transition-colors cursor-pointer" title="Record snippet">
                      <Mic className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 6. Bottom Sticky Actions */}
              <div className="space-y-3.5 pt-1.5">
                <button 
                  onClick={handleSaveCheckIn}
                  className="w-full h-[52px] bg-accent-primary hover:bg-accent-primary-hover text-[#00201c] rounded-2xl transition-all shadow-teal-glow cursor-pointer flex items-center justify-center type-button"
                >
                  {isCompletedState ? 'Saved' : 'Save check-in'}
                </button>
                
                <div className="text-center">
                  <button 
                    type="button"
                    onClick={handleJustLogShort}
                    className="type-body-sm !text-text-mid hover:!text-text-high transition-colors cursor-pointer font-medium"
                  >
                    Just log the mood, skip the rest
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
