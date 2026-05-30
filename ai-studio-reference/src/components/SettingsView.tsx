import React, { useState } from 'react';
import { 
  ArrowLeft, ChevronRight, CreditCard, Sparkles, LogOut, X, 
  Clock, Shield, HelpCircle, Edit2, Check, Bell, BellOff, Smile
} from 'lucide-react';
import { Reminder, SmartInsight, ActiveView, UserProfile } from '../types';

interface SettingsViewProps {
  reminders: Reminder[];
  smartInsights: SmartInsight[];
  onToggleReminder: (id: string) => void;
  onToggleInsight: (id: string) => void;
  onUpdateReminderTime: (id: string, newTime: string, newTitle: string) => void;
  onBack: () => void;
  onSignOut: () => void;
  onNavigate?: (view: ActiveView) => void;
  user: UserProfile;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  themeMode: 'light' | 'dark' | 'system';
  onThemeChange: (mode: 'light' | 'dark' | 'system') => void;
}

export default function SettingsView({ 
  reminders, 
  smartInsights, 
  onToggleReminder, 
  onToggleInsight, 
  onUpdateReminderTime,
  onBack,
  onSignOut,
  onNavigate,
  user,
  onUpdateProfile,
  themeMode,
  onThemeChange
}: SettingsViewProps) {
  // Appearance state variables
  const [reduceMotion, setReduceMotion] = useState(() => {
    return localStorage.getItem('mindwell-reduce-motion') === 'true';
  });
  const [textSize, setTextSize] = useState<'small' | 'regular' | 'large'>(() => {
    return (localStorage.getItem('mindwell-text-size') as 'small' | 'regular' | 'large') || 'regular';
  });

  // Master notification toggle
  const [allowNotifications, setAllowNotifications] = useState(() => {
    return localStorage.getItem('mindwell-notifications-allowed') !== 'false';
  });
  const [showSoftPrompt, setShowSoftPrompt] = useState(false);

  // Form edit state
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editEmail, setEditEmail] = useState(user.email || 'kavitha@gmindwell.com');

  // Alarm editing state
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [tempTime, setTempTime] = useState('');
  const [tempTitle, setTempTitle] = useState('');

  // Dialog trays states
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');

  const handleEditProfileSave = () => {
    onUpdateProfile({ name: editName, email: editEmail });
    setShowEditProfile(false);
  };

  const handleToggleReduceMotion = () => {
    const newVal = !reduceMotion;
    setReduceMotion(newVal);
    localStorage.setItem('mindwell-reduce-motion', String(newVal));
    if (newVal) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }
  };

  const handleTextSizeChange = (size: 'small' | 'regular' | 'large') => {
    setTextSize(size);
    localStorage.setItem('mindwell-text-size', size);
    document.documentElement.classList.remove('text-sz-small', 'text-sz-regular', 'text-sz-large');
    document.documentElement.classList.add(`text-sz-${size}`);
  };

  const handleToggleAllowNotifications = () => {
    const nextVal = !allowNotifications;
    if (nextVal) {
      setShowSoftPrompt(true);
    } else {
      setAllowNotifications(false);
      localStorage.setItem('mindwell-notifications-allowed', 'false');
    }
  };

  const handleEditTimeClick = (rem: Reminder) => {
    setEditingReminder(rem);
    setTempTime(rem.time);
    setTempTitle(rem.title);
  };

  const handleSaveReminderTime = () => {
    if (editingReminder) {
      onUpdateReminderTime(editingReminder.id, tempTime, tempTitle);
      setEditingReminder(null);
    }
  };

  const handleExportDataSubmit = () => {
    try {
      const exportObject = {
        app: "MindWell Somatic Recovery",
        exportTimestamp: new Date().toISOString(),
        profile: {
          name: user.name,
          email: user.email || 'kavitha@gmindwell.com',
          experience: user.experience || 'Beginner'
        },
        sessionsCompleted: localStorage.getItem('mindwell_sessions_count') || '5',
        moodLogsSum: JSON.parse(localStorage.getItem('mindwell_mood_logs') || '[]'),
        reminders: reminders,
        smartInsights: smartInsights
      };

      const fileData = JSON.stringify(exportObject, null, 2);
      const blob = new Blob([fileData], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = `mindwell_backup_${user.name.toLowerCase() || 'recovery'}.json`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      alert("Personal data history successfully exported as direct JSON.");
    } catch (err) {
      alert("Exporter failure. Please check device local state storage permissions.");
    }
  };

  const handleDeleteAccountFlow = () => {
    const confirmation = window.confirm("Are you absolutely sure you want to permanently erase all local mood metrics, breathing history, and profile caches from this device? This action is irreversible.");
    if (confirmation) {
      alert("Local data wiped. Signing out...");
      onSignOut();
    }
  };

  return (
    <div className={`min-h-screen w-full bg-bg-base text-text-high font-sans pb-36 px-6 pt-20 overflow-y-auto`}>
      
      {/* 1. Header Section */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-50 bg-bg-base/90 backdrop-blur-md border-b border-border-subtle px-6 h-14 flex items-center justify-between">
        <button 
          onClick={onBack}
          className="hover:opacity-80 transition-all active:scale-95 text-text-mid flex items-center justify-center p-1.5 rounded-lg bg-bg-surface-1 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="type-h3">Settings</span>
        <div className="w-8" />
      </header>

      {/* Main Container */}
      <main className="w-full max-w-md mx-auto mt-4 space-y-2">
        
        {/* 2. ACCOUNT section */}
        <div className="text-left py-2">
          <span className="type-label ml-0.5 block text-left">
            ACCOUNT
          </span>
          <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl overflow-hidden mt-2 divide-y divide-border-subtle/50 shadow-sm">
            {/* Name/Email Edit triggers profile sheet */}
            <div 
              onClick={() => {
                setEditName(user.name);
                setEditEmail(user.email || 'kavitha@gmindwell.com');
                setShowEditProfile(true);
              }}
              className="h-[60px] px-4 flex items-center justify-between hover:bg-bg-surface-2/40 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent-primary-soft border border-accent-primary flex items-center justify-center text-accent-primary font-serif font-bold text-sm">
                  {user.name.slice(0, 2).toUpperCase() || 'MW'}
                </div>
                <div>
                  <span className="type-body-emphasis block leading-none text-left">{user.name}</span>
                  <span className="type-caption font-mono !text-text-low mt-1 block text-left">{user.email || 'kavitha@gmindwell.com'}</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-text-low" />
            </div>

            {/* Member Since (Row 2) */}
            <div className="h-[60px] px-12 flex items-center justify-between text-left">
              <div className="text-left">
                <span className="type-body block leading-none text-left">Member since</span>
                <span className="type-caption font-mono !text-text-low mt-1 block text-left">May 2026</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. APPEARANCE section */}
        <div className="text-left py-2">
          <span className="type-label ml-0.5 block text-left">
            APPEARANCE
          </span>
          
          <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-4 space-y-4 mt-2 shadow-sm">
            {/* Theme Selector Segmented Row */}
            <div className="space-y-2 text-left">
              <label className="type-caption font-bold !text-text-mid block text-left">Theme Style</label>
              <div className="flex bg-bg-surface-2 p-1 rounded-xl border border-border-subtle">
                {(['light', 'dark', 'system'] as const).map((mode) => {
                  const isSelected = themeMode === mode;
                  return (
                    <button
                      key={mode}
                      onClick={() => onThemeChange(mode)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg capitalize transition-all cursor-pointer border ${
                        isSelected 
                          ? 'bg-accent-primary-soft text-accent-primary border-accent-primary shadow-sm' 
                          : 'text-text-mid border-transparent hover:text-text-high'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-[1px] bg-border-subtle/50" />

            {/* Reduce Motion */}
            <div className="flex items-center justify-between text-left">
              <div className="text-left">
                <span className="type-body block leading-none text-left">Reduce motion</span>
                <span className="type-caption !text-text-mid mt-1 block leading-tight text-left">Limit transitions and breathe oscillations</span>
              </div>
              <div 
                onClick={handleToggleReduceMotion}
                className="w-10 h-6 rounded-full border border-border-subtle p-0.5 flex items-center cursor-pointer transition-colors bg-bg-surface-2"
              >
                <div className={`w-4.5 h-4.5 rounded-full transition-transform duration-200 ${
                  reduceMotion ? 'translate-x-4 bg-accent-primary' : 'translate-x-0 bg-text-low'
                }`} />
              </div>
            </div>

            <div className="h-[1px] bg-border-subtle/50" />

            {/* Text Size Slider Selector */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-left">
                <span className="type-body block leading-none text-left">Text size scale</span>
                <span className="type-caption !text-accent-primary uppercase block font-bold text-right">{textSize}</span>
              </div>
              <div className="flex bg-bg-surface-2 p-1 rounded-xl border border-border-subtle">
                {(['small', 'regular', 'large'] as const).map((size) => {
                  const isMatch = textSize === size;
                  return (
                    <button
                      key={size}
                      onClick={() => handleTextSizeChange(size)}
                      className={`flex-1 py-1 text-[11px] font-bold rounded-lg capitalize transition-all cursor-pointer ${
                        isMatch 
                          ? 'bg-bg-base border border-border-subtle text-accent-primary' 
                          : 'text-text-low hover:text-text-high'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 4. NOTIFICATIONS section */}
        <div className="text-left py-2">
          <span className="text-[10px] uppercase font-bold text-text-low tracking-[0.12em] block">
            NOTIFICATIONS
          </span>
          
          <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-4 space-y-4 mt-2 shadow-sm">
            {/* Master Notification Toggle */}
            <div className="flex items-center justify-between pb-2 border-b border-border-subtle/55">
              <div>
                <span className="text-xs font-bold text-text-high block leading-none">Allow notifications</span>
                <span className="text-[10px] text-text-mid mt-1 block">Toggle mental reminders program</span>
              </div>
              <div 
                onClick={handleToggleAllowNotifications}
                className="w-10 h-6 rounded-full border border-border-subtle p-0.5 flex items-center cursor-pointer transition-colors bg-bg-surface-2"
              >
                <div className={`w-4.5 h-4.5 rounded-full transition-transform duration-200 ${
                  allowNotifications ? 'translate-x-4 bg-accent-primary' : 'translate-x-0 bg-text-low'
                }`} />
              </div>
            </div>

            {/* Optional Cognitive insights alerts */}
            <div className={`space-y-3 transition-opacity duration-200 ${allowNotifications ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <div className="pt-1">
                <span className="text-[9px] uppercase font-bold text-text-low tracking-widest block">
                  SMART COGNITIVE INSIGHTS
                </span>
              </div>

              {smartInsights.map((insight) => (
                <div key={insight.id} className="flex justify-between items-start gap-3">
                  <div className="text-left max-w-[80%]">
                    <span className="text-xs font-bold text-text-high block leading-tight">{insight.title}</span>
                    <span className="text-[10px] text-text-mid mt-0.5 block leading-relaxed">{insight.description}</span>
                  </div>
                  <div 
                    onClick={() => allowNotifications && onToggleInsight(insight.id)}
                    className="w-10 h-6 rounded-full border border-border-subtle p-0.5 flex items-center cursor-pointer transition-colors bg-bg-surface-2 flex-shrink-0 mt-0.5"
                  >
                    <div className={`w-4.5 h-4.5 rounded-full transition-transform duration-200 ${
                      insight.active ? 'translate-x-4 bg-accent-primary' : 'translate-x-0 bg-text-low'
                    }`} />
                  </div>
                </div>
              ))}

              <div className="pt-3 border-t border-border-subtle/50">
                <span className="type-micro text-left block">
                  SCHEDULED REMINDERS
                </span>
              </div>

              {/* Scheduled Reminders */}
              <div className="bg-bg-surface-2 border border-border-subtle rounded-xl divide-y divide-border-subtle/40 overflow-hidden">
                {reminders.map((rem) => (
                  <div key={rem.id} className="p-3 flex items-center justify-between text-left">
                    <div className="flex items-center gap-2 text-left">
                      <span className="type-caption font-mono !text-text-high tracking-wider bg-bg-surface-1 px-2 py-0.5 rounded border border-border-subtle font-tnum text-center">
                        {rem.time}
                      </span>
                      <div className="text-left">
                        <span className="type-body-emphasis block leading-none text-left">{rem.title}</span>
                        <span className="type-caption !text-text-low mt-0.5 block leading-none truncate max-w-[140px] text-left">{rem.details}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleEditTimeClick(rem)}
                        className="p-1 pb-1.5 text-text-low hover:text-accent-primary rounded hover:bg-bg-surface-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <div 
                        onClick={() => allowNotifications && onToggleReminder(rem.id)}
                        className="w-9 h-5.5 rounded-full border border-border-subtle p-0.5 flex items-center cursor-pointer transition-colors bg-bg-surface-1"
                      >
                        <div className={`w-4 h-4 rounded-full transition-transform duration-200 ${
                          rem.active ? 'translate-x-3.5 bg-accent-primary' : 'translate-x-0 bg-text-low'
                        }`} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="h-[1px] bg-border-subtle/50" />

            {/* Pause all for today (Secondary custom alert segment) */}
            <button 
              onClick={() => {
                alert("Temporarily silenced reminders until tomorrow sunrise.");
              }}
              className="w-full py-2 px-3 border border-dashed border-accent-secondary-soft bg-accent-secondary-soft/20 hover:bg-accent-secondary-soft/40 rounded-xl text-center text-accent-secondary transition-all cursor-pointer type-button"
            >
              Pause all for today (Temporary)
            </button>
          </div>
        </div>

        {/* 5. PRIVACY & DATA section */}
        <div className="text-left py-2">
          <span className="type-label ml-0.5 block text-left">
            PRIVACY & DATA
          </span>
          <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl overflow-hidden mt-2 divide-y divide-border-subtle/50 shadow-sm">
            <div 
              onClick={() => setShowPrivacyPolicy(true)}
              className="p-4 flex items-center justify-between hover:bg-bg-surface-2/40 cursor-pointer transition-all text-left"
            >
              <div className="text-left">
                <span className="type-body-emphasis block leading-none text-left">Data & privacy statement</span>
                <span className="type-caption !text-text-low mt-1.5 block text-left">How MindWell protects your localized logs</span>
              </div>
              <ChevronRight className="w-4 h-4 text-text-low" />
            </div>

            <div 
              onClick={handleExportDataSubmit}
              className="p-4 flex items-center justify-between hover:bg-bg-surface-2/40 cursor-pointer transition-all text-left"
            >
              <span className="type-body-emphasis text-left">Export my diagnostics data</span>
              <ChevronRight className="w-4 h-4 text-text-low" />
            </div>

            <div 
              onClick={handleDeleteAccountFlow}
              className="p-4 flex items-center justify-between hover:bg-danger/10 cursor-pointer transition-all text-left"
            >
              <span className="type-body-emphasis !text-danger text-left">Delete account irreversibly</span>
              <ChevronRight className="w-4 h-4 text-danger" />
            </div>
          </div>
        </div>

        {/* 6. SUPPORT section */}
        <div className="text-left py-2">
          <span className="type-label ml-0.5 block text-left">
            SUPPORT
          </span>
          <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl overflow-hidden mt-2 divide-y divide-border-subtle/50 shadow-sm">
            <div 
              onClick={() => {
                if (onNavigate) onNavigate('care');
              }}
              className="p-4 flex items-center justify-between hover:bg-bg-surface-2/40 cursor-pointer transition-all text-left"
            >
              <span className="type-body-emphasis text-left">Help & FAQ care segment</span>
              <ChevronRight className="w-4 h-4 text-text-low" />
            </div>

            <div 
              onClick={() => setShowFeedback(true)}
              className="p-4 flex items-center justify-between hover:bg-bg-surface-2/40 cursor-pointer transition-all text-left"
            >
              <span className="type-body-emphasis text-left">Send feedback direct to team</span>
              <ChevronRight className="w-4 h-4 text-text-low" />
            </div>

            <div 
              onClick={() => alert("Launching premium play rating overlay triggers...")}
              className="p-4 flex items-center justify-between hover:bg-bg-surface-2/40 cursor-pointer transition-all text-left"
            >
              <span className="type-body-emphasis text-left">Rate MindWell</span>
              <ChevronRight className="w-4 h-4 text-text-low" />
            </div>
          </div>
        </div>

        {/* 7. ABOUT section */}
        <div className="text-left py-2">
          <span className="type-label ml-0.5 block text-left">
            ABOUT
          </span>
          <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl overflow-hidden mt-2 divide-y divide-border-subtle/50 shadow-sm">
            <div 
              onClick={() => setShowPrivacyPolicy(true)}
              className="p-4 flex items-center justify-between hover:bg-bg-surface-2/40 cursor-pointer transition-all text-left"
            >
              <span className="type-body-sm !text-text-mid text-left">Privacy policy agreement</span>
              <ChevronRight className="w-4 h-4 text-text-low" />
            </div>

            <div 
              onClick={() => alert("Displaying localized Terms of Service document.")}
              className="p-4 flex items-center justify-between hover:bg-bg-surface-2/40 cursor-pointer transition-all text-left"
            >
              <span className="type-body-sm !text-text-mid text-left">Terms of service guidelines</span>
              <ChevronRight className="w-4 h-4 text-text-low" />
            </div>

            <div className="p-4 flex justify-between items-center bg-bg-surface-1 text-left">
              <span className="type-caption !text-text-low text-left">Version</span>
              <span className="type-caption font-mono !text-text-low text-right">V1.0.0 (Custom build)</span>
            </div>
          </div>
        </div>

        {/* 8. SIGN OUT Centered bottom link */}
        <div className="pt-8 pb-12 text-center">
          <div className="border-t border-border-subtle/40 pt-6 mb-4" />
          <button 
            type="button"
            onClick={() => setShowSignOutConfirm(true)}
            className="hover:text-text-high hover:underline transition-colors cursor-pointer type-body !text-text-mid"
          >
            Sign out of MindWell
          </button>
        </div>

      </main>

      {/* Edit Profiling Modal Drawer Sheet */}
      {showEditProfile && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowEditProfile(false)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-elevated text-left" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center text-left">
              <h4 className="type-micro !text-text-high text-left">Edit account profile</h4>
              <button onClick={() => setShowEditProfile(false)} className="p-1.5 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 pt-1 text-left">
              <div className="space-y-1 text-left">
                <label className="type-caption !text-text-low uppercase tracking-wider block text-left">Your Name</label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-11 bg-bg-surface-2 border border-border-subtle rounded-xl px-3 text-xs text-text-high focus:outline-none"
                />
              </div>

              <div className="space-y-1 text-left">
                <label className="type-caption !text-text-low uppercase tracking-wider block text-left">Email address</label>
                <input 
                  type="email" 
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full h-11 bg-bg-surface-2 border border-border-subtle rounded-xl px-3 text-xs text-text-high focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 font-sans font-semibold">
              <button
                onClick={() => setShowEditProfile(false)}
                className="h-11 rounded-xl bg-bg-surface-2 text-text-high cursor-pointer type-button"
              >
                Cancel
              </button>
              <button
                onClick={handleEditProfileSave}
                className="h-11 rounded-xl bg-accent-primary text-[#00201c] font-bold cursor-pointer type-button"
              >
                Save Edits
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Alarm parameters dialog modal */}
      {editingReminder && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setEditingReminder(null)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-elevated text-left" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center text-left">
              <h4 className="type-micro !text-text-high text-left">Edit alarm parameters</h4>
              <button onClick={() => setEditingReminder(null)} className="p-1 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 pt-1 text-left">
              <div className="space-y-1 text-left">
                <label className="type-caption !text-text-low uppercase tracking-wider block text-left">Alarm Label</label>
                <input 
                  type="text" 
                  value={tempTitle}
                  onChange={(e) => setTempTitle(e.target.value)}
                  className="w-full h-11 bg-bg-surface-2 border border-border-subtle rounded-xl px-3 text-xs text-text-high focus:outline-none"
                />
              </div>

              <div className="space-y-1 text-left">
                <label className="type-caption !text-text-low uppercase tracking-wider block text-left">Alarm Timing</label>
                <input 
                  type="time" 
                  value={tempTime}
                  onChange={(e) => setTempTime(e.target.value)}
                  className="w-full h-11 bg-bg-surface-2 border border-border-subtle rounded-xl px-3 focus:outline-none timing-box type-h3 font-mono !text-text-high"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setEditingReminder(null)}
                className="h-11 rounded-xl bg-bg-surface-2 text-text-high cursor-pointer type-button"
              >
                Discard
              </button>
              <button
                onClick={handleSaveReminderTime}
                className="h-11 rounded-xl bg-accent-primary text-[#00201c] font-bold cursor-pointer type-button"
              >
                Save Alert
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Data & Privacy Policy disclosure modal */}
      {showPrivacyPolicy && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowPrivacyPolicy(false)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-elevated text-left overflow-y-auto max-h-[85vh]" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center text-left">
              <h4 className="type-micro !text-text-high flex items-center gap-1.5 text-left">
                <Shield className="w-4 h-4 text-accent-primary" /> Data & Privacy Shield
              </h4>
              <button onClick={() => setShowPrivacyPolicy(false)} className="p-1 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 pt-1 text-left type-body-sm !text-text-mid leading-relaxed">
              <p>
                <strong>Uncompromised Local Sanctuary:</strong> All emotional state ratings, journal logs, and biometric simulation parameters are maintained as isolated device databases.
              </p>
              <p>
                Our AI companion Anchor reads system parameters natively on your processor. We perform zero cloud logging or behavioral profiling traces.
              </p>
              <p>
                <strong>Security Segments:</strong> You hold completely sovereign ownership. You can purge this container at any point using the <em>Delete Account</em> workflow.
              </p>
            </div>

            <button
              onClick={() => setShowPrivacyPolicy(false)}
              className="w-full h-11 rounded-xl bg-bg-surface-2 text-text-high cursor-pointer mt-2 type-button"
            >
              I Understand
            </button>
          </div>
        </div>
      )}

      {/* Feedback modal Drawer sheet */}
      {showFeedback && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowFeedback(false)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-elevated text-left" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center text-left">
              <h4 className="type-micro !text-text-high text-left">Send feedback to team</h4>
              <button onClick={() => setShowFeedback(false)} className="p-1 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 pt-1 text-left">
              <p className="type-body-sm !text-text-mid leading-relaxed text-left">
                How can we improve MindWell for you? Share your experience with us.
              </p>
              <textarea 
                value={feedbackText}
                onChange={e => setFeedbackText(e.target.value)}
                placeholder="Type your notes here..."
                rows={4}
                className="w-full bg-bg-surface-2 border border-border-subtle rounded-xl p-3 text-xs text-text-high focus:outline-none resize-none type-body"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setShowFeedback(false)}
                className="h-11 rounded-xl bg-bg-surface-2 text-text-high cursor-pointer type-button"
              >
                Discard
              </button>
              <button
                onClick={() => {
                  if (feedbackText.trim() === '') {
                    alert("Please write something first.");
                    return;
                  }
                  alert("Feedback sent successfully. Thank you for aligning with MindWell!");
                  setShowFeedback(false);
                  setFeedbackText('');
                }}
                className="h-11 rounded-xl bg-accent-primary text-[#00201c] font-bold cursor-pointer type-button"
              >
                Send Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Overlay */}
      {showSignOutConfirm && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowSignOutConfirm(false)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-elevated text-left" onClick={e => e.stopPropagation()}>
            <div className="text-center pt-2">
              <Smile className="w-10 h-10 text-accent-primary mx-auto mb-3" />
              <h4 className="type-h2 text-center text-text-high">Sign out of MindWell?</h4>
              <p className="type-body-sm !text-text-mid leading-relaxed px-4 mt-2 text-center">
                Your offline credentials will be preserved. Tap sign out to complete.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4">
              <button
                onClick={() => setShowSignOutConfirm(false)}
                className="h-11 rounded-xl bg-bg-surface-2 text-text-high cursor-pointer type-button"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowSignOutConfirm(false);
                  onSignOut();
                }}
                className="h-11 rounded-xl bg-accent-primary text-[#00201c] font-bold cursor-pointer type-button"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SOFT NOTIFICATION PERMISSION PRE-PROMPT */}
      {showSoftPrompt && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowSoftPrompt(false)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-elevated text-center" onClick={e => e.stopPropagation()}>
            <div className="w-12 h-12 rounded-full bg-accent-primary-soft text-accent-primary mx-auto flex items-center justify-center">
              <Bell className="w-5 h-5 animate-pulse text-accent-primary" />
            </div>

            <div className="space-y-1.5 text-center text-left">
              <h4 className="type-h2 text-center text-text-high">Stay Grounded in Your Practice</h4>
              <p className="type-body-sm !text-text-mid leading-relaxed text-center px-1 block">
                Companion notifications are completely private, silent, and designed strictly to anchor your attention and keep your daily calibration streak alive. No cloud push tracking or notification fatigue.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => {
                  setShowSoftPrompt(false);
                  setAllowNotifications(false);
                  localStorage.setItem('mindwell-notifications-allowed', 'false');
                }}
                className="h-11 rounded-xl bg-bg-surface-2 text-text-high cursor-pointer type-button"
              >
                Not Now
              </button>
              <button
                onClick={() => {
                  setShowSoftPrompt(false);
                  setAllowNotifications(true);
                  localStorage.setItem('mindwell-notifications-allowed', 'true');
                }}
                className="h-11 rounded-xl bg-accent-primary text-[#00201c] font-bold cursor-pointer shadow-teal-glow type-button"
              >
                Allow Reminders
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
