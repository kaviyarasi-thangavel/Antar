import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Flame, Heart, Compass, Settings, Sparkles, BookOpen, 
  Wind, X, ChevronRight, HelpCircle, Check
} from 'lucide-react';
import { UserProfile, ActiveView, MoodLog } from '../types';

interface ProfileViewProps {
  user: UserProfile;
  totalSessionsCompleted: number;
  onBack: () => void;
  onNavigate: (view: ActiveView) => void;
  moodLogs: MoodLog[];
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
}

// 30 days of simulated activity scores
interface ActivityCell {
  dayNum: number;
  intensity: 0 | 25 | 50 | 75 | 100;
  mood: string;
  activities: string;
}

const INITIAL_30_DAYS: ActivityCell[] = [
  { dayNum: 1, intensity: 25, mood: "Tired", activities: "Breathing pause" },
  { dayNum: 2, intensity: 50, mood: "Calm", activities: "Morning meditation & Journal log" },
  { dayNum: 3, intensity: 0, mood: "Not logged", activities: "No activity records" },
  { dayNum: 4, intensity: 75, mood: "Happy", activities: "2x breathing sequences, daily journal" },
  { dayNum: 5, intensity: 100, mood: "Calm", activities: "Deep Box breathe complete, journal reflections" },
  { dayNum: 6, intensity: 25, mood: "Stressed", activities: "Short emergency breathe" },
  { dayNum: 7, intensity: 50, mood: "Normal", activities: "Afternoon check-in" },
  { dayNum: 8, intensity: 75, mood: "Happy", activities: "Reflected in Journal, evening check-in" },
  { dayNum: 9, intensity: 50, mood: "Calm", activities: "Morning stretch & breath" },
  { dayNum: 10, intensity: 0, mood: "Not logged", activities: "No activity records" },
  { dayNum: 11, intensity: 25, mood: "Anxious", activities: "Quiet breathing focus" },
  { dayNum: 12, intensity: 100, mood: "Calm", activities: "Complete recovery session, 1 journal log" },
  { dayNum: 13, intensity: 75, mood: "Happy", activities: "Morning checklist completed" },
  { dayNum: 14, intensity: 50, mood: "Tired", activities: "Unwind exercise before bed" },
  { dayNum: 15, intensity: 25, mood: "Stressed", activities: "Midday reset session" },
  { dayNum: 16, intensity: 100, mood: "Calm", activities: "Deep focus breathe & journal entries" },
  { dayNum: 17, intensity: 75, mood: "Happy", activities: "Consistent mood logs, 1 breathing reset" },
  { dayNum: 18, intensity: 0, mood: "Not logged", activities: "No activity records" },
  { dayNum: 19, intensity: 50, mood: "Happy", activities: "1x meditation trace" },
  { dayNum: 20, intensity: 75, mood: "Calm", activities: "Dual session breathing, locked journal" },
  { dayNum: 21, intensity: 25, mood: "Tired", activities: "Light breathing tracking" },
  { dayNum: 22, intensity: 100, mood: "Happy", activities: "Deep breathing practice, journal entry" },
  { dayNum: 23, intensity: 50, mood: "Calm", activities: "Affirmations complete" },
  { dayNum: 24, intensity: 75, mood: "Calm", activities: "Highly steady breathing check-in" },
  { dayNum: 25, intensity: 50, mood: "Tired", activities: "Mindful breathing exercises" },
  { dayNum: 26, intensity: 25, mood: "Anxious", activities: "Focus sequence breathing pause" },
  { dayNum: 27, intensity: 100, mood: "Happy", activities: "Extended chamomile pause, 2 journals" },
  { dayNum: 28, intensity: 75, mood: "Calm", activities: "Sustained evening check-in breathing" },
  { dayNum: 29, intensity: 50, mood: "Calm", activities: "Checked morning indicators" },
  { dayNum: 30, intensity: 100, mood: "Calm", activities: "Today's steady box-breathe, 1 journal entry" }, // Today
];

export default function ProfileView({ 
  user, 
  totalSessionsCompleted, 
  onBack, 
  onNavigate, 
  moodLogs = [],
  onUpdateProfile
}: ProfileViewProps) {
  // Freezes Left State (For Forgiveness Mechanic)
  const [freezesCount, setFreezesCount] = useState(2);
  const [freezeActive, setFreezeActive] = useState(false);

  // Profile editing
  const [showEdit, setShowEdit] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editEmail, setEditEmail] = useState(user.email || 'kavitha@gmindwell.com');

  // Tooltip & details states
  const [selectedCell, setSelectedCell] = useState<ActivityCell | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<'streak' | 'checks' | 'sessions' | 'reflections' | null>(null);

  // Total journal counts computed from localStorage
  const [journalLogsCount, setJournalLogsCount] = useState(4);

  // Date selections
  const [selectedDayOffset, setSelectedDayOffset] = useState(0);

  // Active profile view sub-tab selection
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'stats'>(() => {
    try {
      const saved = localStorage.getItem('mindwell_profile_tab');
      if (saved) {
        localStorage.removeItem('mindwell_profile_tab');
        return saved as 'overview' | 'history' | 'stats';
      }
    } catch (_) {}
    return 'overview';
  });

  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return {
      offset: i,
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayLetter: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
      dateNum: d.getDate(),
      dateString: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    };
  });

  const groupLogsByTimeOfDay = (logs: MoodLog[]) => {
    return logs.map(log => {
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

  useEffect(() => {
    try {
      const storedJournals = localStorage.getItem('mindwell_journal_entries');
      if (storedJournals) {
        const parsed = JSON.parse(storedJournals);
        if (Array.isArray(parsed)) {
          setJournalLogsCount(parsed.length);
        }
      }
    } catch (e) {}
  }, []);

  const handleEditSave = () => {
    onUpdateProfile({ name: editName, email: editEmail });
    setShowEdit(false);
  };

  const handleUseFreeze = () => {
    if (freezesCount > 0 && !freezeActive) {
      setFreezesCount(freezesCount - 1);
      setFreezeActive(true);
      alert("Streak Freeze Activated! Your daily streak is safe even if you miss a check-in today.");
    } else if (freezeActive) {
      alert("Streak Freeze is already active for today's check-in.");
    } else {
      alert("No freeze tokens left.");
    }
  };

  const getInitials = (name: string) => {
    return name.slice(0, 2).toUpperCase() || 'MW';
  };


  return (
    <div className="min-h-screen w-full bg-bg-base text-text-high font-sans pb-36 px-6 pt-20 overflow-y-auto">
      
      {/* 1. Header Navigation segments */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-50 bg-bg-base/90 backdrop-blur-md border-b border-border-subtle px-6 h-14 flex items-center justify-between">
        <button 
          onClick={onBack}
          className="hover:opacity-80 transition-all active:scale-95 text-text-mid flex items-center justify-center p-1.5 rounded-lg bg-bg-surface-1 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="type-h3">Profile</span>
        <button 
          onClick={() => onNavigate('settings')}
          className="p-1.5 rounded-lg text-text-mid hover:text-text-high hover:bg-bg-surface-1 active:scale-95 transition-all cursor-pointer"
          title="Open Settings & Reminders"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Main Container */}
      <main className="w-full max-w-md mx-auto mt-4 space-y-8 text-left">
        
        {/* 2. Identity block */}
        <section className="flex flex-col items-center justify-center text-center pt-2">
          <div className="w-[88px] h-[88px] rounded-full bg-accent-primary-soft border-[1.5px] border-accent-primary flex items-center justify-center shadow-teal-glow relative">
            <span className="type-h2 !text-accent-primary select-none p-2 mt-0.5 text-center block w-full">
              {getInitials(user.name)}
            </span>
          </div>

          <h1 className="type-h1 mt-4 leading-tight text-center">
            {user.name}
          </h1>
          
          <p className="type-body-sm !text-text-mid mt-1 text-center">
            With MindWell since March 2025
          </p>

          <button 
            type="button"
            onClick={() => {
              setEditName(user.name);
              setEditEmail(user.email || 'kavitha@gmindwell.com');
              setShowEdit(true);
            }}
            className="text-accent-primary hover:underline mt-1.5 cursor-pointer leading-none type-button"
          >
            Edit Profile
          </button>
        </section>

        {/* Tab switch buttons */}
        <div className="flex border-b border-border-subtle w-full max-w-sm mx-auto">
          {(['overview', 'history', 'stats'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-center text-sm font-medium transition-all duration-200 cursor-pointer border-b-2 hover:text-text-high relative font-display capitalize ${
                activeTab === tab 
                  ? 'border-accent-primary text-text-high font-bold' 
                  : 'border-transparent text-text-mid font-medium'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* 2.1 Tab Contents: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* 3. Streak ribbon card with forgiveness trigger */}
            <section className="p-4 rounded-2xl bg-accent-primary-soft border border-accent-primary/45 flex items-center justify-between shadow-sm text-left">
              <div className="flex items-center gap-3.5 text-left">
                <div className="w-12 h-12 rounded-xl bg-accent-primary/10 flex items-center justify-center shrink-0">
                  <Flame className="w-8 h-8 text-accent-primary drop-shadow-[0_0_8px_rgba(79,209,197,0.5)] animate-pulse" />
                </div>
                <div className="text-left">
                  <h3 className="type-h2 leading-tight text-left">5-day streak</h3>
                  <p className="type-body-sm !text-text-mid mt-0.5 text-left">Your longest yet</p>
                </div>
              </div>

              <button 
                onClick={handleUseFreeze}
                className={`px-3 py-1.5 rounded-lg transition-all active:scale-95 cursor-pointer type-button ${
                  freezeActive 
                    ? 'bg-bg-surface-2 text-text-low border border-border-subtle cursor-not-allowed' 
                    : 'bg-bg-base text-[#00201c] hover:bg-bg-surface-2 border border-accent-primary/30 font-bold'
                }`}
              >
                {freezeActive ? 'Active' : `Freeze (${freezesCount} left)`}
              </button>
            </section>

            {/* 3.5 Core Mindfulness Focus Goals Editor segment */}
            <section className="space-y-3">
              <div className="flex justify-between items-center text-left">
                <span className="type-label block text-left">
                  YOUR FOCUS GOALS
                </span>
                <span className="type-micro !text-accent-primary text-right block">
                  TAP TO TOGGLE
                </span>
              </div>

              <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-4 space-y-2.5">
                {[
                  'Reduce anxiety', 'Improve focus', 'Sleep better', 'Find calm', 'Build a habit', 'Track moods'
                ].map((goal) => {
                  const matches = user.goals?.includes(goal) || false;
                  return (
                    <button
                      key={goal}
                      onClick={() => {
                        let updatedGoals = [...(user.goals || [])];
                        if (updatedGoals.includes(goal)) {
                          updatedGoals = updatedGoals.filter(g => g !== goal);
                        } else {
                          updatedGoals.push(goal);
                        }
                        onUpdateProfile({ goals: updatedGoals });
                      }}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                        matches 
                          ? 'bg-accent-primary-soft border-accent-primary/45 text-text-high' 
                          : 'bg-bg-surface-2 border-border-subtle text-text-mid hover:border-border-default hover:text-text-high'
                      }`}
                    >
                      <span className="type-body-emphasis text-left">{goal}</span>
                      {matches ? (
                        <span className="w-5 h-5 rounded-full bg-accent-primary/20 text-accent-primary flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="w-5 h-5 rounded-full bg-bg-surface-1 border border-border-subtle flex items-center justify-center text-text-low text-[13px] font-bold">
                          +
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* 2.2 Tab Contents: History */}
        {activeTab === 'history' && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* 4.5 YOUR DAYS Timeline Section */}
            <section className="space-y-4 text-left">
              <div className="flex flex-col gap-1 text-left">
                <span className="type-label block text-left">
                  YOUR DAYS
                </span>
                <p className="type-body-sm !text-text-mid block text-left">
                  Tap a day to see what happened
                </p>
              </div>

              {/* Date selection strip */}
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory rounded-2xl pb-1">
                {last7Days.map((day) => {
                  const isSelected = selectedDayOffset === day.offset;
                  return (
                    <button
                      key={day.offset}
                      onClick={() => setSelectedDayOffset(day.offset)}
                      className={`snap-start min-w-[56px] w-[56px] h-[78px] rounded-xl border flex flex-col items-center justify-center p-2 transition-all cursor-pointer select-none ${
                        isSelected
                          ? 'bg-accent-primary border-accent-primary text-[#00201c] shadow-[0_0_12px_rgba(79,209,197,0.35)] scale-105'
                          : 'bg-bg-surface-1 border-border-subtle hover:border-border-default text-text-mid hover:text-text-high'
                      }`}
                    >
                      <span className={`type-micro tracking-wider ${isSelected ? 'text-[#00201c]/80' : 'text-text-low'}`}>
                        {day.dayName}
                      </span>
                      <span className="type-h2 mt-1 leading-none">
                        {day.dateNum}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Timeline displays */}
              <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-5 space-y-5">
                <div className="space-y-4 relative pr-1">
                  
                  {(() => {
                    // Determine logs to show. Offset 0 displays actual live session logs!
                    const dayLogs = selectedDayOffset === 0 ? moodLogs : [];
                    const logsWithGrouping = groupLogsByTimeOfDay(dayLogs);

                    const moodTokenConfigs: Record<string, { color: string }> = {
                      Calm: { color: 'var(--color-mood-calm)' },
                      Stressed: { color: 'var(--color-mood-stressed)' },
                      Anxious: { color: 'var(--color-mood-anxious)' },
                      Happy: { color: 'var(--color-mood-happy)' },
                      Angry: { color: 'var(--color-mood-angry)' },
                      Tired: { color: 'var(--color-mood-tired)' }
                    };

                    if (dayLogs.length === 0) {
                      return (
                        <div className="text-center py-6 space-y-2">
                          <div className="w-8 h-8 rounded-full bg-bg-surface-2 text-text-low flex items-center justify-center mx-auto text-xs font-serif font-bold italic">
                            ~
                          </div>
                          <p className="text-xs text-text-low italic leading-normal">
                            No check-ins recorded for this day yet.
                          </p>
                        </div>
                      );
                    }

                    return ['Morning', 'Afternoon', 'Evening'].map((groupTitle) => {
                      const groupLogs = logsWithGrouping.filter(l => l.grouping === groupTitle);
                      if (groupLogs.length === 0) return null;

                      return (
                        <div key={groupTitle} className="space-y-3 text-left">
                          <div className="flex items-center gap-2 text-left">
                            <span className="type-micro !text-accent-primary">{groupTitle}</span>
                            <div className="h-[1px] bg-border-subtle flex-grow" />
                          </div>

                          <div className="space-y-2 text-left">
                            {groupLogs.map((log) => {
                              const styleConfig = moodTokenConfigs[log.mood] || { color: 'var(--color-accent-primary)' };
                              return (
                                <div 
                                  key={log.id} 
                                  className="p-3.5 rounded-xl bg-bg-surface-2 border border-border-subtle flex items-start gap-4 relative text-left"
                                  style={{ borderLeft: `3.5px solid ${styleConfig.color}` }}
                                >
                                  <div className="flex-1 min-w-0 text-left">
                                    <div className="flex justify-between items-center mb-1">
                                      <span className="type-body-emphasis text-text-high leading-none">
                                        {log.mood}
                                      </span>
                                      <span className="type-caption font-mono !text-text-low font-tnum">
                                        {log.timestamp}
                                      </span>
                                    </div>
                                    <p className="type-body-sm !text-text-mid leading-relaxed italic truncate text-left">
                                      {log.note || 'No custom notes written for this log entry.'}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </section>

            {/* 7. Recent reflections (timeline list matches logs) */}
            <section className="space-y-3">
              <div className="flex justify-between items-center text-left">
                <span className="type-label block text-left">
                  RECENT REFLECTIONS
                </span>
                <button 
                  onClick={() => onNavigate('journal')}
                  className="text-accent-primary hover:underline cursor-pointer type-button"
                >
                  See all
                </button>
              </div>

              <div className="space-y-2.5">
                {moodLogs.slice(0, 3).map((log) => {
                  let borderCol = 'border-l-accent-primary';
                  if (log.mood.toLowerCase() === 'calm') borderCol = 'border-l-[#8EB5E8]';
                  else if (log.mood.toLowerCase() === 'stressed') borderCol = 'border-l-[#FF8A75]';
                  else if (log.mood.toLowerCase() === 'anxious') borderCol = 'border-l-[#E8C36B]';
                  else if (log.mood.toLowerCase() === 'tired') borderCol = 'border-l-[#9F95D4]';

                  return (
                    <div 
                      key={log.id} 
                      className={`bg-bg-surface-1 border border-border-subtle ${borderCol} border-l-4 rounded-xl p-3.5 flex items-start gap-3 w-full shadow-sm text-left`}
                    >
                      <div className="flex-1 space-y-1 text-left min-w-0">
                        <div className="flex justify-between items-center text-left">
                          <span className="type-body-emphasis text-text-high block truncate text-left">{log.mood} Check-in</span>
                          <span className="type-caption text-text-low font-mono font-tnum shrink-0">{log.timestamp}</span>
                        </div>
                        <p className="type-body-sm !text-text-mid leading-relaxed truncate block text-left">
                          {log.note || 'No custom notes written for this log entry.'}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {moodLogs.length === 0 && (
                  <div className="text-center py-4 text-xs text-text-low bg-bg-surface-1 border border-border-subtle rounded-xl font-medium">
                    No recent check-ins logged today.
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* 2.3 Tab Contents: Stats */}
        {activeTab === 'stats' && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* 4. 30-day Grid progress timeline (Subtle light/dark opacity steps) */}
            <section className="space-y-3">
              <span className="type-label ml-0.5 block text-left">
                LAST 30 DAYS
              </span>

              <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-5 shadow-sm">
                <div className="grid grid-cols-6 gap-2 w-full max-w-[280px] mx-auto">
                  {INITIAL_30_DAYS.map((cell) => {
                    const isToday = cell.dayNum === 30;
                    
                    let opacityClass = 'bg-bg-surface-2 text-text-mid';
                    let borderClass = 'border border-transparent';
                    let shadowClass = '';

                    if (cell.intensity === 25) {
                      opacityClass = 'bg-accent-primary/10 text-accent-primary';
                    } else if (cell.intensity === 50) {
                      opacityClass = 'bg-accent-primary/20 text-accent-primary font-medium';
                    } else if (cell.intensity === 75) {
                      opacityClass = 'bg-accent-primary/40 text-accent-primary font-semibold';
                    } else if (cell.intensity === 100) {
                      opacityClass = 'bg-accent-primary/60 text-[#00201c] font-black';
                      borderClass = 'border border-accent-primary/40';
                      shadowClass = 'shadow-[0_0_8px_rgba(79,209,197,0.25)]';
                    } else {
                      opacityClass = 'bg-bg-surface-2/45 text-text-low hover:bg-bg-surface-2';
                    }

                    return (
                      <button
                        key={cell.dayNum}
                        onClick={() => setSelectedCell(cell)}
                        className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center transition-all hover:scale-105 cursor-pointer relative type-caption font-mono ${opacityClass} ${borderClass} ${shadowClass} ${
                          isToday ? 'ring-2 ring-accent-primary' : ''
                        }`}
                      >
                        {cell.dayNum}
                        {isToday && (
                          <span className="absolute bottom-0 w-1.5 h-1.5 rounded-full bg-accent-primary translate-y-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Interactive Tooltip underneath */}
                {selectedCell ? (
                  <div className="mt-4 p-3.5 bg-bg-surface-2 border border-border-subtle rounded-xl animate-in fade-in slide-in-from-top-1 flex justify-between items-start text-left">
                    <div className="space-y-1 text-left">
                      {selectedCell.intensity === 0 ? (
                        <>
                          <span className="type-micro !text-text-low block text-left">
                            Day {selectedCell.dayNum} (Not Logged)
                          </span>
                          <span className="type-body-emphasis text-accent-primary block text-left">
                            Tap any mood on the Home Screen
                          </span>
                          <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                            You didn't check in on this day. Taking a quick breathing pause tomorrow keeps your momentum going!
                          </p>
                        </>
                      ) : (
                        <>
                          <span className="type-micro !text-accent-primary block text-left">
                            Day {selectedCell.dayNum} Activity
                          </span>
                          <span className="type-body-emphasis text-text-high block text-left">
                            Mood: <span className="text-accent-primary">{selectedCell.mood}</span>
                          </span>
                          <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                            {selectedCell.activities}
                          </p>
                        </>
                      )}
                    </div>
                    <button 
                      onClick={() => setSelectedCell(null)}
                      className="p-1 rounded-full bg-bg-surface-1 text-text-mid hover:text-text-high cursor-pointer ml-2 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 text-center type-body-sm !text-text-low italic leading-relaxed">
                    Tap a progress cell block to view logs and session traces.
                  </div>
                )}

                {/* Legend label */}
                <div className="flex justify-between items-center mt-4 pt-3 border-t border-border-subtle/50 type-caption font-mono !text-text-low text-left">
                  <span className="font-bold text-left">Intensity Scale</span>
                  <div className="flex items-center gap-1.5">
                    <span>Less</span>
                    <span className="w-2.5 h-2.5 rounded-sm bg-bg-surface-2 border border-border-subtle" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-accent-primary/10" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-accent-primary/20" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-accent-primary/40" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-accent-primary/60" />
                    <span className="font-bold">More</span>
                  </div>
                </div>
              </div>
            </section>

            {/* 5. Highlights grid (2x2 metrics cards) */}
            <section className="space-y-3">
              <span className="type-label ml-0.5 block text-left">
                YOUR PROGRESS HIGHLIGHTS
              </span>

              <div className="grid grid-cols-2 gap-3.5">
                {/* Login Streak */}
                <button 
                  onClick={() => setSelectedMetric('streak')}
                  className="bg-bg-surface-1 border border-border-subtle hover:border-accent-primary p-4 rounded-2xl flex flex-col items-start gap-1 justify-between text-left transition-all hover:scale-[1.02] shadow-sm cursor-pointer group"
                >
                  <Flame className="w-6 h-6 text-accent-primary group-hover:scale-110 transition-transform" />
                  <div className="pt-2 text-left">
                    <span className="type-h1 leading-none block font-tnum text-left">
                      5 days
                    </span>
                    <span className="type-body-sm !text-text-mid font-sans mt-1.5 block text-left">Login streak</span>
                  </div>
                </button>

                {/* Mood Check-ins */}
                <button 
                  onClick={() => setSelectedMetric('checks')}
                  className="bg-bg-surface-1 border border-border-subtle hover:border-accent-primary p-4 rounded-2xl flex flex-col items-start gap-1 justify-between text-left transition-all hover:scale-[1.02] shadow-sm cursor-pointer group"
                >
                  <Heart className="w-6 h-6 text-accent-primary group-hover:scale-110 transition-transform" />
                  <div className="pt-2 text-left">
                    <span className="type-h1 leading-none block font-tnum text-left">
                      {moodLogs.length || 12}
                    </span>
                    <span className="type-body-sm !text-text-mid font-sans mt-1.5 block text-left">Mood check-ins</span>
                  </div>
                </button>

                {/* Breathing Sessions */}
                <button 
                  onClick={() => setSelectedMetric('sessions')}
                  className="bg-bg-surface-1 border border-border-subtle hover:border-accent-primary p-4 rounded-2xl flex flex-col items-start gap-1 justify-between text-left transition-all hover:scale-[1.02] shadow-sm cursor-pointer group"
                >
                  <Wind className="w-6 h-6 text-accent-primary group-hover:scale-110 transition-transform" />
                  <div className="pt-2 text-left">
                    <span className="type-h1 leading-none block font-tnum text-left">
                      {totalSessionsCompleted}
                    </span>
                    <span className="type-body-sm !text-text-mid font-sans mt-1.5 block text-left">Breathing logs</span>
                  </div>
                </button>

                {/* Journal Entries */}
                <button 
                  onClick={() => setSelectedMetric('reflections')}
                  className="bg-bg-surface-1 border border-border-subtle hover:border-accent-primary p-4 rounded-2xl flex flex-col items-start gap-1 justify-between text-left transition-all hover:scale-[1.02] shadow-sm cursor-pointer group"
                >
                  <BookOpen className="w-6 h-6 text-accent-primary group-hover:scale-110 transition-transform" />
                  <div className="pt-2 text-left">
                    <span className="type-h1 leading-none block font-tnum text-left">
                      {journalLogsCount}
                    </span>
                    <span className="type-body-sm !text-text-mid font-sans mt-1.5 block text-left">Journal entries</span>
                  </div>
                </button>
              </div>
            </section>

            {/* 6. This Week honest stat list block */}
            <section className="bg-bg-surface-1 border border-border-subtle p-6 rounded-3xl space-y-4 shadow-sm text-left">
              <span className="type-label block text-left">
                This Week's Activity
              </span>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between p-3.5 bg-bg-surface-2 rounded-xl border border-border-subtle hover:scale-[1.01] transition-all duration-150">
                  <span className="text-xs text-text-mid font-medium">Check-ins logged</span>
                  <span className="font-mono text-xs font-bold text-accent-primary">{moodLogs.length} days</span>
                </div>
                <div className="flex items-center justify-between p-3.5 bg-bg-surface-2 rounded-xl border border-border-subtle hover:scale-[1.01] transition-all duration-150">
                  <span className="text-xs text-text-mid font-medium">Breathing sessions</span>
                  <span className="font-mono text-xs font-bold text-accent-primary">{totalSessionsCompleted} completed</span>
                </div>
                <div className="flex items-center justify-between p-3.5 bg-bg-surface-2 rounded-xl border border-border-subtle hover:scale-[1.01] transition-all duration-150">
                  <span className="text-xs text-text-mid font-medium">Journal reflections</span>
                  <span className="font-mono text-xs font-bold text-accent-primary">{journalLogsCount} entries</span>
                </div>
                <div className="flex items-center justify-between p-3.5 bg-bg-surface-2 rounded-xl border border-border-subtle hover:scale-[1.01] transition-all duration-150">
                  <span className="text-xs text-text-mid font-medium">Daily streak</span>
                  <span className="font-mono text-xs font-bold text-accent-primary">5 days running</span>
                </div>
              </div>
            </section>
          </div>
        )}

      </main>

      {/* Reusable profile edit modal */}
      {showEdit && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowEdit(false)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-elevated text-left" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center text-left">
              <h4 className="type-micro !text-text-high text-left">Edit user profile</h4>
              <button onClick={() => setShowEdit(false)} className="p-1.5 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 pt-1 text-left">
              <div className="space-y-1 text-left">
                <label className="type-caption !text-text-low text-left block">Your Name</label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-11 bg-bg-surface-2 border border-border-subtle rounded-xl px-3 text-xs text-text-high focus:outline-none"
                />
              </div>

              <div className="space-y-1 text-left">
                <label className="type-caption !text-text-low text-left block">Email address</label>
                <input 
                  type="email" 
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full h-11 bg-bg-surface-2 border border-border-subtle rounded-xl px-3 text-xs text-text-high focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setShowEdit(false)}
                className="h-11 rounded-xl bg-bg-surface-2 text-text-high cursor-pointer type-button"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                className="h-11 rounded-xl bg-accent-primary text-[#00201c] font-bold cursor-pointer type-button"
              >
                Save Edits
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Metrics breakdown dynamic dialog modal */}
      {selectedMetric && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setSelectedMetric(null)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-elevated text-left" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center text-left">
              <span className="type-micro !text-text-low text-left">METRIC DISCLOSURE</span>
              <button onClick={() => setSelectedMetric(null)} className="p-1 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 pt-1 text-left">
              {selectedMetric === 'streak' && (
                <>
                  <h3 className="type-h2 text-left">Daily Momentum</h3>
                  <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                    You've kept active check-ins for 5 days in a row! Consistently logging your feelings helps you recognize stress patterns early.
                  </p>
                </>
              )}
              {selectedMetric === 'checks' && (
                <>
                  <h3 className="type-h2 text-left font-display">Mindful Check-Ins</h3>
                  <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                    You logged {moodLogs.length || 12} check-ins. Taking a brief moment to note your mood helps build self-awareness and keeps your daily focus on track.
                  </p>
                </>
              )}
              {selectedMetric === 'sessions' && (
                <>
                  <h3 className="type-h2 text-left">Breathing Sessions</h3>
                  <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                    You completed {totalSessionsCompleted} breathing sessions. Practicing slow, controlled breaths has a direct calming effect on your body and mind during stressful moments.
                  </p>
                </>
              )}
              {selectedMetric === 'reflections' && (
                <>
                  <h3 className="type-h2 text-left">Journal reflections</h3>
                  <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                    You added {journalLogsCount} entries to your private journal. Writing down your thoughts helps clear your mind and supports emotional balance over time.
                  </p>
                </>
              )}
            </div>

            <button
              onClick={() => setSelectedMetric(null)}
              className="w-full h-11 rounded-xl bg-bg-surface-2 text-text-high cursor-pointer mt-2 type-button"
            >
              Dismiss Breakdown
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
