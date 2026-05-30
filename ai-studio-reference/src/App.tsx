import React, { useState, useEffect } from 'react';
import SplashView from './components/SplashView';
import AuthView from './components/AuthView';
import OnboardingView from './components/OnboardingView';
import DashboardView from './components/DashboardView';
import ChatView from './components/ChatView';
import BreatheView from './components/BreatheView';
import ProfileView from './components/ProfileView';
import SettingsView from './components/SettingsView';
import JournalView from './components/JournalView';
import CareView from './components/CareView';
import { ActiveView, MoodLog, Reminder, SmartInsight, UserProfile } from './types';
import { Home, MessageSquare, Heart, User, Bell, Compass, Book, Play, Pause, X, Volume2 } from 'lucide-react';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('splash');

  // Theme Mode Management
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'system'>(() => {
    return (localStorage.getItem('mindwell-theme') as 'light' | 'dark' | 'system') || 'system';
  });

  useEffect(() => {
    const applyTheme = (mode: 'light' | 'dark' | 'system') => {
      localStorage.setItem('mindwell-theme', mode);
      const isDark = mode === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : mode === 'dark';
      
      const resolved = isDark ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', resolved);
      
      // Update browser chrome theme-color
      const themeColor = isDark ? '#0E1230' : '#FAF7F2';
      let meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', themeColor);
    };

    applyTheme(themeMode);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      if (localStorage.getItem('mindwell-theme') === 'system') {
        applyTheme('system');
      }
    };
    mediaQuery.addEventListener('change', handleSystemThemeChange);
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
  }, [themeMode]);
  
  // State for user profile statistics
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: 'Kavitha',
    email: 'kavitha@gmindwell.com',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
    stressLevel: 4,
    goals: ['Sleep better', 'Find calm'],
    experience: 'Beginner'
  });

  // Track sessions count metrics
  const [totalSessionsCompleted, setTotalSessionsCompleted] = useState(1);

  // Audio and micro media integration states
  const [playingAudio, setPlayingAudio] = useState<{ id: string; title: string; duration: string; cover: string } | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(35); // simulated scrub index
  const [activeVideo, setActiveVideo] = useState<{ id: string; title: string; youtubeId: string } | null>(null);
  const [isMoodSheetOpen, setIsMoodSheetOpen] = useState(false);

  // Initial predefined logs based on high-fidelity designs
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([
    {
      id: 'log1',
      mood: 'Happy',
      note: 'Evening wind down after warm chamomile tea.',
      timestamp: '7:30 PM'
    },
    {
      id: 'log2',
      mood: 'Calm',
      note: 'Afternoon post-walk recovery breathing.',
      timestamp: '5:00 PM'
    },
    {
      id: 'log3',
      mood: 'Tired',
      note: 'Extended work meetings and screen strain.',
      timestamp: '3:15 PM'
    },
    {
      id: 'log4',
      mood: 'Stressed',
      note: 'Morning backlog overload and priority shifts.',
      timestamp: '1:00 PM'
    }
  ]);

  // Alarms schedules state
  const [reminders, setReminders] = useState<Reminder[]>([
    {
      id: 'rem1',
      title: 'Morning Check-in',
      time: '08:00',
      active: true,
      type: 'light_mode',
      details: 'Mood tracking • Daily at sunrise'
    },
    {
      id: 'rem2',
      title: 'Midday Pause',
      time: '12:00',
      active: false,
      type: 'wb_sunny',
      details: 'Breathing exercise • Re-center system'
    },
    {
      id: 'rem3',
      title: 'Night Reflection',
      time: '21:00',
      active: true,
      type: 'dark_mode',
      details: 'Journal prompt • Detone and unwind'
    }
  ]);

  // Smart Insights triggers
  const [smartInsights, setSmartInsights] = useState<SmartInsight[]>([
    {
      id: 'in1',
      title: 'Breathing Prompt',
      description: 'You seemed stressed yesterday morning. Try a 2-minute breathing reset today.',
      active: true,
      icon: 'air'
    },
    {
      id: 'in2',
      title: 'Journaling Focus',
      description: 'It\'s been over 24 hours since your last conscious journal entry.',
      active: true,
      icon: 'book_5'
    },
    {
      id: 'in3',
      title: 'Mood Momentum',
      description: 'Your mood variability is stabilizing — keep this daily cycle going.',
      active: true,
      icon: 'trending_up'
    }
  ]);

  // Load state from localStorage on mount (for persistent user experience)
  useEffect(() => {
    try {
      const storedLogs = localStorage.getItem('mindwell_mood_logs');
      const storedProfile = localStorage.getItem('mindwell_profile');
      const storedSessions = localStorage.getItem('mindwell_sessions_count');
      
      if (storedLogs) setMoodLogs(JSON.parse(storedLogs));
      if (storedProfile) setUserProfile(JSON.parse(storedProfile));
      if (storedSessions) setTotalSessionsCompleted(parseInt(storedSessions));
    } catch (e) {
      console.warn("Storage loading failed:", e);
    }
  }, []);

  // Save changes locally helpers
  const saveMoodLogsLocally = (updated: MoodLog[]) => {
    setMoodLogs(updated);
    try {
      localStorage.setItem('mindwell_mood_logs', JSON.stringify(updated));
    } catch (e) {}
  };

  const handleAddMoodLog = (mood: MoodLog['mood'], note: string) => {
    const timeFormatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const nextLog: MoodLog = {
      id: String(Date.now()),
      mood,
      note,
      timestamp: timeFormatted
    };
    const updated = [nextLog, ...moodLogs];
    saveMoodLogsLocally(updated);
  };

  const handleToggleReminder = (id: string) => {
    setReminders(reminders.map(r => r.id === id ? { ...r, active: !r.active } : r));
  };

  const handleToggleInsight = (id: string) => {
    setSmartInsights(smartInsights.map(i => i.id === id ? { ...i, active: !i.active } : i));
  };

  const handleUpdateReminderTime = (id: string, newTime: string, newTitle: string) => {
    setReminders(reminders.map(r => r.id === id ? { ...r, time: newTime, title: newTitle } : r));
  };

  const handleOnboardingComplete = (updatedData: Partial<UserProfile>) => {
    const updated = { ...userProfile, ...updatedData };
    setUserProfile(updated);
    try {
      localStorage.setItem('mindwell_profile', JSON.stringify(updated));
    } catch (e) {}
    setActiveView('dashboard');
  };

  const handleSessionComplete = (minutes: number) => {
    const nextVal = totalSessionsCompleted + 1;
    setTotalSessionsCompleted(nextVal);
    try {
      localStorage.setItem('mindwell_sessions_count', String(nextVal));
    } catch (e) {}
    
    // Add positive Calm log automatically to timeline!
    handleAddMoodLog('Calm', 'Mindful Box breathing session completed.');
  };

  const handleSignOut = () => {
    localStorage.removeItem('mindwell_mood_logs');
    localStorage.removeItem('mindwell_profile');
    localStorage.removeItem('mindwell_sessions_count');
    // reset defaults
    setTotalSessionsCompleted(1);
    setActiveView('auth');
  };

  // Render active layout views router
  const renderActiveView = () => {
    switch (activeView) {
      case 'splash':
        return <SplashView onComplete={() => setActiveView('auth')} />;
      case 'auth':
        return <AuthView onBack={() => setActiveView('splash')} onLogin={(profile) => {
          setUserProfile(profile);
          setActiveView('onboarding');
        }} />;
      case 'onboarding':
        return <OnboardingView onBack={() => setActiveView('auth')} onComplete={handleOnboardingComplete} />;
      case 'dashboard':
        return (
          <DashboardView 
            user={userProfile}
            moodLogs={moodLogs}
            onAddMoodLog={handleAddMoodLog}
            onNavigate={(view) => setActiveView(view)}
            onSignOut={handleSignOut}
            onPlayAudio={(audio) => {
              setPlayingAudio(audio);
              setIsAudioPlaying(true);
            }}
            onPlayVideo={(video) => {
              setActiveVideo(video);
            }}
            onMoodSheetOpenChange={(open) => {
              setIsMoodSheetOpen(open);
            }}
          />
        );
      case 'chat':
        return (
          <ChatView 
            onBack={() => setActiveView('dashboard')}
            onNavigate={(view) => setActiveView(view)}
            user={userProfile}
          />
        );
      case 'breathe':
        return (
          <BreatheView 
            onBack={() => setActiveView('dashboard')}
            onSessionComplete={handleSessionComplete}
            user={userProfile}
          />
        );
      case 'profile':
        return (
          <ProfileView 
            user={userProfile}
            totalSessionsCompleted={totalSessionsCompleted}
            onBack={() => setActiveView('dashboard')}
            onNavigate={(view) => setActiveView(view)}
            moodLogs={moodLogs}
            onUpdateProfile={(updated) => {
              const profile = { ...userProfile, ...updated };
              setUserProfile(profile);
              try {
                localStorage.setItem('mindwell_profile', JSON.stringify(profile));
              } catch (e) {}
            }}
          />
        );
      case 'settings':
        return (
          <SettingsView 
            reminders={reminders}
            smartInsights={smartInsights}
            onToggleReminder={handleToggleReminder}
            onToggleInsight={handleToggleInsight}
            onUpdateReminderTime={handleUpdateReminderTime}
            onBack={() => setActiveView('dashboard')}
            onSignOut={handleSignOut}
            onNavigate={(view) => setActiveView(view)}
            user={userProfile}
            onUpdateProfile={(updated) => {
              const profile = { ...userProfile, ...updated };
              setUserProfile(profile);
              try {
                localStorage.setItem('mindwell_profile', JSON.stringify(profile));
              } catch (e) {}
            }}
            themeMode={themeMode}
            onThemeChange={(mode) => setThemeMode(mode)}
          />
        );
      case 'journal':
        return (
          <JournalView 
            onBack={() => setActiveView('dashboard')}
            onNavigate={(view) => setActiveView(view)}
          />
        );
      case 'care':
        return (
          <CareView 
            onBack={() => setActiveView('dashboard')}
            user={userProfile}
          />
        );
      default:
        return <SplashView onComplete={() => setActiveView('auth')} />;
    }
  };

  // Determine if we should show the floating bottom navigation bar
  const displayBottomNav = ['dashboard', 'chat', 'breathe', 'profile', 'settings', 'journal', 'care'].includes(activeView);

  return (
    <div className="min-h-screen bg-[#080a08] flex flex-col items-center justify-start overflow-x-hidden">
      
      {/* Root Screen Viewport */}
      <div className="app-container flex flex-col justify-between overflow-x-hidden">
        {renderActiveView()}

        {/* Mini-player slides up above bottom navigation */}
        {playingAudio && (
          <div 
            className="absolute bottom-16 left-0 w-full bg-bg-surface-2 border-t border-b border-border-subtle h-[60px] flex items-center justify-between px-4 z-40 shadow-lg animate-in slide-in-from-bottom"
            style={{ bottom: displayBottomNav && !isMoodSheetOpen ? '64px' : '0px' }}
          >
            {/* Cover and details */}
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${playingAudio.cover} flex-shrink-0 animate-pulse border border-border-subtle flex items-center justify-center`}>
                <Volume2 className="w-4.5 h-4.5 text-accent-primary" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-semibold text-text-high truncate">{playingAudio.title}</h4>
                <p className="text-[9px] text-text-low uppercase tracking-wider font-mono">Ambient Audio • Playing</p>
              </div>
            </div>

            {/* Simulated progress scrub bar background */}
            <div className="hidden xs:block flex-1 mx-4 max-w-[100px] h-1 bg-bg-base rounded-full overflow-hidden relative">
              <div className="h-full bg-accent-primary" style={{ width: `${audioProgress}%` }} />
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsAudioPlaying(!isAudioPlaying)}
                className="w-8 h-8 rounded-full bg-accent-primary-soft hover:bg-accent-primary-soft/80 flex items-center justify-center text-accent-primary cursor-pointer active:scale-90 transition-all font-sans"
              >
                {isAudioPlaying ? <Pause className="w-4 h-4 text-accent-primary" /> : <Play className="w-4 h-4 fill-current text-accent-primary ml-0.5" />}
              </button>
              <button 
                onClick={() => {
                  setPlayingAudio(null);
                  setIsAudioPlaying(false);
                }}
                className="w-8 h-8 rounded-full bg-bg-surface-1 hover:bg-bg-elevated flex items-center justify-center text-text-mid hover:text-text-high cursor-pointer active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* YouTube Embedded video iFrame overlay modal */}
      {activeVideo && (
        <div 
          className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-[100] flex flex-col items-center justify-center p-6"
          onClick={() => setActiveVideo(null)}
        >
          <div 
            className="bg-bg-surface-1 border border-border-subtle rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl relative overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <div className="space-y-0.5 pr-4">
                <span className="text-[10px] font-bold text-accent-primary uppercase tracking-widest block">Mindful Video Focus</span>
                <h4 className="text-xs font-semibold text-text-high truncate">{activeVideo.title}</h4>
              </div>
              <button 
                onClick={() => setActiveVideo(null)}
                className="w-8 h-8 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high flex items-center justify-center cursor-pointer active:scale-95 transition-all flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Embedded Responsive Container */}
            <div className="relative w-full rounded-2xl overflow-hidden aspect-video border border-border-subtle bg-[#000]">
              <iframe
                title={activeVideo.title}
                src={`https://www.youtube.com/embed/${activeVideo.youtubeId}?autoplay=1&mute=1&controls=1&rel=0`}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="no-referrer"
              />
            </div>

            <p className="text-[11px] text-text-low leading-relaxed italic text-center font-serif">
              Take a slow, deep breath as you follow this calming visual path.
            </p>
          </div>
        </div>
      )}

      {/* Persistent Bottom High-Fidelity Navigation bar */}
      {displayBottomNav && (
        <nav className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] md:max-w-[420px] h-16 z-50 bg-bg-surface-1/95 backdrop-blur-lg border-t border-border-subtle shadow-md flex justify-around items-center px-4 pb-[env(safe-area-inset-bottom)] select-none transition-all duration-300 ${
          isMoodSheetOpen ? 'opacity-30 pointer-events-none' : 'opacity-100'
        }`}>
          
          {/* Home Tab */}
          <button 
            onClick={() => setActiveView('dashboard')}
            className={`flex flex-col items-center justify-center p-1 transition-all cursor-pointer relative ${
              ['dashboard', 'breathe', 'care'].includes(activeView) ? 'text-accent-primary font-bold scale-105' : 'text-text-low hover:text-accent-primary'
            }`}
          >
            <Home className="w-[22px] h-[22px] mb-0.5" fill={['dashboard', 'breathe', 'care'].includes(activeView) ? "currentColor" : "none"} />
            <span className="text-[11px] tracking-wide font-sans">Home</span>
            {['dashboard', 'breathe', 'care'].includes(activeView) && (
              <div className="w-1 h-1 rounded-full bg-accent-primary mt-0.5 animate-pulse" />
            )}
          </button>

          {/* Chat Tab */}
          <button 
            onClick={() => setActiveView('chat')}
            className={`flex flex-col items-center justify-center p-1 transition-all cursor-pointer relative ${
              activeView === 'chat' ? 'text-accent-primary font-bold scale-105' : 'text-text-low hover:text-accent-primary'
            }`}
          >
            <MessageSquare className="w-[22px] h-[22px] mb-0.5" fill={activeView === 'chat' ? "currentColor" : "none"} />
            <span className="text-[11px] tracking-wide font-sans">Chat</span>
            {activeView === 'chat' && (
              <div className="w-1 h-1 rounded-full bg-accent-primary mt-0.5 animate-pulse" />
            )}
          </button>

          {/* Journal Tab */}
          <button 
            onClick={() => setActiveView('journal')}
            className={`flex flex-col items-center justify-center p-1 transition-all cursor-pointer relative ${
              activeView === 'journal' ? 'text-accent-primary font-bold scale-105' : 'text-text-low hover:text-accent-primary'
            }`}
          >
            <Book className="w-[22px] h-[22px] mb-0.5" fill={activeView === 'journal' ? "currentColor" : "none"} />
            <span className="text-[11px] tracking-wide font-sans">Journal</span>
            {activeView === 'journal' && (
              <div className="w-1 h-1 rounded-full bg-accent-primary mt-0.5 animate-pulse" />
            )}
          </button>

          {/* Profile Tab */}
          <button 
            onClick={() => setActiveView('profile')}
            className={`flex flex-col items-center justify-center p-1 transition-all cursor-pointer relative ${
              ['profile', 'settings'].includes(activeView) ? 'text-accent-primary font-bold scale-105' : 'text-text-low hover:text-accent-primary'
            }`}
          >
            <User className="w-[22px] h-[22px] mb-0.5" fill={['profile', 'settings'].includes(activeView) ? "currentColor" : "none"} />
            <span className="text-[11px] tracking-wide font-sans">Profile</span>
            {['profile', 'settings'].includes(activeView) && (
              <div className="w-1 h-1 rounded-full bg-accent-primary mt-0.5 animate-pulse" />
            )}
          </button>

        </nav>
      )}

    </div>
  );
}
