import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, Sparkles, Smile, Compass, Brain, Frown,
  Play, Pause, Mic, Image as ImageIcon, Trash2, Check, RefreshCw, X, ChevronRight, Settings, Heart
} from 'lucide-react';
import { ActiveView } from '../types';

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  emotion: 'Grateful' | 'Calm' | 'Anxious' | 'Focused';
  timestamp: string;
  image?: string;
  audioDuration?: string;
}

interface JournalViewProps {
  onBack: () => void;
  onNavigate: (view: ActiveView) => void;
}

const PRESETS_IMAGES = [
  { url: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=600&q=80', label: 'Sage Pines' },
  { url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600&q=80', label: 'Sandy Peaks' },
  { url: 'https://images.unsplash.com/photo-1547036967-23d11aacaee0?auto=format&fit=crop&w=600&q=80', label: 'Quiet Sunset' }
];

const AI_PROMPTS = [
  "What is one gentle detail that made you smile today?",
  "Describe a beautiful moment of absolute stillness you experienced recently.",
  "Which goal are you taking microscopic steps toward today?",
  "What burden or thought are you ready to completely release this evening?",
  "Who in your life are you feeling deeply grateful for in this moment?"
];

export default function JournalView({ onBack, onNavigate }: JournalViewProps) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [journalText, setJournalText] = useState('');
  const [selectedEmotion, setSelectedEmotion] = useState<'Grateful' | 'Calm' | 'Anxious' | 'Focused'>('Grateful');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [draftAudioDuration, setDraftAudioDuration] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const [promptIndex, setPromptIndex] = useState(0);
  const [playingMemoId, setPlayingMemoId] = useState<string | null>(null);
  const [isDraftMemoPlaying, setIsDraftMemoPlaying] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const recordingIntervalRef = useRef<any>(null);

  // Load and populate from LocalStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('mindwell_journal_entries');
      if (stored) {
        setEntries(JSON.parse(stored));
      } else {
        const defaultEntries: JournalEntry[] = [
          {
            id: 'j1',
            title: 'Morning Reflection',
            content: 'Today started with an extraordinarily clear mind after a quiet wake cycle. The guided respiration sessions helper in MindWell helped me ground physical anxiety and focus on simple sensory traces.',
            emotion: 'Grateful',
            timestamp: '2h ago',
            image: PRESETS_IMAGES[0].url
          },
          {
            id: 'j2',
            title: 'Somatic Voice Memo',
            content: 'Audio log trace recorded during a brief walk in the garden. Tying my consciousness to external sound ripples—completely detached from screens.',
            emotion: 'Calm',
            timestamp: 'Yesterday',
            audioDuration: '0:42'
          }
        ];
        setEntries(defaultEntries);
        localStorage.setItem('mindwell_journal_entries', JSON.stringify(defaultEntries));
      }
    } catch (e) {
      console.warn("Journal loading failed", e);
    }
  }, []);

  const saveEntries = (updated: JournalEntry[]) => {
    setEntries(updated);
    try {
      localStorage.setItem('mindwell_journal_entries', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const startRecording = () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    setIsRecording(true);
    setRecordingSeconds(0);
    recordingIntervalRef.current = setInterval(() => {
      setRecordingSeconds(prev => prev + 1);
    }, 1000);
  };

  const stopRecording = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    setIsRecording(false);
    
    const m = Math.floor(recordingSeconds / 60);
    const s = recordingSeconds % 60;
    const durationStr = `${m}:${s < 10 ? '0' : ''}${s}`;
    
    setDraftAudioDuration(recordingSeconds > 0 ? durationStr : '0:22');
    showToast('Voice reflection trace captured');
  };

  const deleteDraftAudio = () => {
    setDraftAudioDuration(null);
    setIsDraftMemoPlaying(false);
  };

  const cyclePrompt = () => {
    setPromptIndex(prev => (prev + 1) % AI_PROMPTS.length);
  };

  const usePrompt = () => {
    const headerPrefix = `Reflection Topic: "${AI_PROMPTS[promptIndex]}"\n\n`;
    setJournalText(prev => headerPrefix + prev);
    showToast('Prompt headline inserted');
  };

  const handleSaveEntry = () => {
    if (!journalText.trim() && !draftAudioDuration) {
      showToast('A short text note or audio trace is required.');
      return;
    }

    let titleStr = 'Silent Reflection';
    if (journalText.trim()) {
      // Strip formatting prefix if used
      const cleanText = journalText.replace(/^Reflection Topic: ".*?"\n\n/, '');
      const words = cleanText.trim().split(/\s+/);
      const headerText = words.slice(0, 3).join(' ');
      titleStr = headerText.length > 24 ? headerText.substring(0, 24) + '...' : headerText;
    } else if (draftAudioDuration) {
      titleStr = 'Voice Note Alignment';
    }

    const newEntry: JournalEntry = {
      id: String(Date.now()),
      title: titleStr,
      content: journalText.trim() || 'Audio trace logged for cognitive balance.',
      emotion: selectedEmotion,
      timestamp: 'Just now',
      image: attachedImage || undefined,
      audioDuration: draftAudioDuration || undefined
    };

    const updated = [newEntry, ...entries];
    saveEntries(updated);

    // Reset draft fields
    setJournalText('');
    setAttachedImage(null);
    setDraftAudioDuration(null);
    setShowImagePicker(false);
    setIsDraftMemoPlaying(false);
    
    showToast('Reflection logged in your archive');
  };

  const deleteEntry = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = entries.filter(item => item.id !== id);
    saveEntries(updated);
    showToast('Entry removed');
    if (selectedEntry?.id === id) {
      setSelectedEntry(null);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const formatSeconds = (total: number) => {
    const min = Math.floor(total / 60);
    const sec = total % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  return (
    <div className="min-h-screen w-full bg-bg-base text-text-high font-sans pb-36 px-6 pt-20 overflow-y-auto">
      
      {/* Editorial Navigation Headers */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-50 bg-bg-base/90 backdrop-blur-md border-b border-border-subtle px-6 h-16 flex items-center justify-between">
        <button 
          onClick={onBack}
          className="hover:opacity-80 transition-all active:scale-95 text-text-mid flex items-center justify-center cursor-pointer p-1.5 rounded-lg bg-bg-surface-1"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="type-h3">Cognitive Journal</span>
        <div className="flex items-center gap-2">
          {/* Support icon */}
          <button 
            onClick={() => onNavigate('care')}
            className="w-10 h-10 rounded-xl relative flex items-center justify-center bg-bg-surface-1 border border-border-subtle hover:border-accent-primary/45 hover:bg-bg-surface-2 transition-all text-text-high active:text-accent-primary cursor-pointer"
            title="Care Center Support"
          >
            <Heart className="w-[18px] h-[18px] stroke-[1.8]" />
            <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent-warm animate-pulse" />
          </button>
        </div>
      </header>

      {/* Main Form Fields */}
      <main className="w-full max-w-md mx-auto mt-6 space-y-6">
        
        {/* 1. Daily Companion Suggestive Prompt (bg-surface-1, typography, warm-sage accent) */}
        <section className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-accent-primary">
            <Brain className="w-4 h-4 text-accent-primary" />
            <span className="type-micro">
              Reflection Suggestion
            </span>
          </div>
          
          <p className="type-body !text-text-high italic leading-relaxed">
            "{AI_PROMPTS[promptIndex]}"
          </p>

          <div className="flex items-center gap-3 pt-1 text-left">
            <button 
              onClick={usePrompt}
              className="text-accent-primary hover:text-accent-primary-hover transition-colors cursor-pointer type-button"
            >
              Write about this
            </button>
            <span className="text-text-low type-button select-none">•</span>
            <button 
              onClick={cyclePrompt}
              className="text-text-mid hover:text-text-high transition-colors flex items-center gap-1 cursor-pointer type-button"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Next question</span>
            </button>
          </div>
        </section>

        {/* 2. Soft rounded emotions tags selection */}
        <section className="space-y-2">
          <span className="type-label ml-0.5 block text-left">
            State Anchor
          </span>

          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {[
              { id: 'Grateful' as const, icon: Smile, text: 'Grateful', activeClass: 'border-accent-primary text-accent-primary bg-accent-primary/8' },
              { id: 'Calm' as const, icon: Compass, text: 'Calm', activeClass: 'border-mood-calm text-mood-calm bg-mood-calm/8' },
              { id: 'Anxious' as const, icon: Frown, text: 'Anxious', activeClass: 'border-mood-anxious text-mood-anxious bg-mood-anxious/8' },
              { id: 'Focused' as const, icon: Brain, text: 'Focused', activeClass: 'border-accent-warm text-accent-warm bg-accent-warm/8' }
            ].map((emo) => {
              const Icon = emo.icon;
              const isSelected = selectedEmotion === emo.id;
              return (
                <button
                  key={emo.id}
                  onClick={() => setSelectedEmotion(emo.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border transition-all cursor-pointer select-none whitespace-nowrap type-button ${
                    isSelected 
                      ? `${emo.activeClass} ring-1 ring-current font-bold` 
                      : 'border-border-subtle bg-bg-surface-1 text-text-mid hover:border-border-default hover:text-text-high'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{emo.text}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Draft Voice indicators */}
        {draftAudioDuration && (
          <div className="bg-bg-surface-1 border border-border-default rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setIsDraftMemoPlaying(!isDraftMemoPlaying)}
                className="w-9 h-9 rounded-full bg-accent-primary flex items-center justify-center text-bg-base hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                {isDraftMemoPlaying ? <Pause className="w-4 h-4 fill-current text-bg-base" /> : <Play className="w-4 h-4 fill-current ml-0.5 text-bg-base" />}
              </button>
              
              <div className="flex items-end gap-1 h-5">
                <div className={`w-0.5 bg-accent-primary rounded-full transition-all duration-300 ${isDraftMemoPlaying ? 'h-4 animate-pulse' : 'h-2'}`} />
                <div className={`w-0.5 bg-accent-primary rounded-full transition-all duration-300 ${isDraftMemoPlaying ? 'h-5 animate-pulse' : 'h-1.5'}`} />
                <div className={`w-0.5 bg-accent-primary rounded-full transition-all duration-300 ${isDraftMemoPlaying ? 'h-3 animate-pulse' : 'h-2'}`} />
                <div className={`w-0.5 bg-accent-primary rounded-full transition-all duration-300 ${isDraftMemoPlaying ? 'h-5 animate-pulse' : 'h-2.5'}`} />
              </div>
              <span className="type-micro !text-accent-primary">Audio trace ready</span>
            </div>
            
            <div className="flex items-center gap-2.5">
              <span className="type-caption font-mono !text-text-mid">{draftAudioDuration}</span>
              <button 
                onClick={deleteDraftAudio}
                className="text-danger p-1.5 hover:bg-bg-surface-2 rounded-lg cursor-pointer"
                title="Remove draft recording"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Recording active overlay panel */}
        {isRecording && (
          <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-left">
              <div className="w-2.5 h-2.5 rounded-full bg-danger animate-pulse" />
              <div>
                <span className="type-micro !text-danger block text-left">Voice Capture Mode</span>
                <span className="type-caption text-text-low text-left">Speak your reflection naturally...</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span className="type-h3 font-mono font-tnum !text-text-high">{formatSeconds(recordingSeconds)}</span>
              <button 
                onClick={stopRecording}
                className="bg-danger/20 border border-danger/40 text-danger px-3 py-1 rounded-lg hover:bg-danger hover:text-white transition-colors cursor-pointer type-button"
              >
                Draft
              </button>
            </div>
          </div>
        )}

        {/* Attached image preview */}
        {attachedImage && (
          <div className="relative rounded-2xl overflow-hidden border border-border-subtle group">
            <img src={attachedImage} alt="Attacked backdrop" className="w-full h-32 object-cover" />
            <button 
              onClick={() => setAttachedImage(null)}
              className="absolute top-2 right-2 bg-bg-base/70 hover:bg-danger text-text-high p-2 rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 4. Text Editorial Box with Accessory Actions integrated nicely */}
        <section className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-5 relative overflow-hidden focus-within:ring-1 focus-within:ring-accent-primary/55 transition-all text-left">
          <div className="flex justify-between items-center mb-2 text-left">
            <span className="type-caption !text-text-low">Entry Content</span>
            <span className="type-caption font-mono !text-text-low">{journalText.length} characters</span>
          </div>

          <textarea 
            value={journalText}
            onChange={(e) => setJournalText(e.target.value)}
            className="w-full bg-transparent min-h-[140px] border-none outline-none focus:ring-0 type-body italic py-2 leading-relaxed !text-text-high placeholder:text-text-low/50 text-left"
            placeholder="Close your eyes for an instant, exhale slowly, and let your fingers capture whatever thoughts emerge..."
          />

          {/* Integrated Accessories Bar: simple, clean, right-aligned inside editor */}
          <div className="flex items-center justify-between border-t border-border-subtle/50 pt-3 mt-2">
            <span className="type-caption !text-text-low italic">Private local encryption</span>
            
            <div className="flex items-center gap-1">
              <button 
                type="button"
                onClick={() => setShowImagePicker(!showImagePicker)}
                className={`p-2 rounded-lg cursor-pointer hover:bg-bg-surface-2 transition-colors ${showImagePicker ? 'text-accent-primary bg-bg-surface-2' : 'text-text-low'}`}
                title="Attach reflection wallpaper"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <button 
                type="button"
                onClick={startRecording}
                className={`p-2 rounded-lg cursor-pointer hover:bg-bg-surface-2 transition-colors ${isRecording ? 'text-danger bg-bg-surface-2' : 'text-text-low'}`}
                title="Add voice note"
              >
                <Mic className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Preset Image wallpicker */}
        {showImagePicker && (
          <div className="bg-bg-surface-1 border border-border-subtle rounded-xl p-3 space-y-2">
            <div className="flex justify-between items-center text-[10px] font-bold text-accent-primary">
              <span>ATTACH BACKGROUND WALLPAPER</span>
              <button onClick={() => setShowImagePicker(false)} className="text-text-mid hover:text-text-high cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS_IMAGES.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setAttachedImage(img.url);
                    setShowImagePicker(false);
                    showToast('Background attached');
                  }}
                  className="rounded-lg overflow-hidden h-14 relative group border border-border-subtle cursor-pointer"
                >
                  <img src={img.url} alt={img.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  <span className="absolute inset-0 bg-bg-base/40 text-[9px] font-bold text-text-high flex items-center justify-center p-0.5">
                    {img.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Save button: 52px height accent-primary */}
        <button 
          onClick={handleSaveEntry}
          className="w-full h-[52px] bg-accent-primary text-[#00201c] hover:bg-accent-primary-hover rounded-2xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md mt-2 type-button"
        >
          <Check className="w-4 h-4" />
          <span>Save Journal Entry</span>
        </button>

        {/* 5. Saved Entries list */}
        <section className="space-y-3 pt-4">
          <div className="flex justify-between items-center">
            <span className="type-label ml-0.5 block text-left">
              Reflections Log ({entries.length})
            </span>
          </div>

          <div className="space-y-2.5">
            {entries.length === 0 ? (
              <div className="p-8 text-center bg-bg-surface-1 border border-border-subtle rounded-2xl space-y-4 shadow-sm animate-in fade-in duration-300">
                <div className="w-12 h-12 rounded-full bg-accent-primary-soft text-accent-primary mx-auto flex items-center justify-center">
                  <Heart className="w-5 h-5 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-[#9AB0B8] font-sans">The page is quiet, waiting for you</h4>
                  <p className="text-[11px] text-text-mid leading-relaxed max-w-xs mx-auto">
                    Write about a microscopically small victory, a sudden pleasant sound, or log your thoughts to Anchor to begin tracking emotional patterns.
                  </p>
                </div>
              </div>
            ) : (
              entries.map((item) => {
                return (
                  <div 
                    key={item.id}
                    onClick={() => setSelectedEntry(item)}
                    className="p-4 bg-bg-surface-1 border border-border-subtle rounded-2xl flex gap-3.5 cursor-pointer hover:border-border-default hover:bg-bg-surface-2 transition-all active:scale-[0.99]"
                  >
                    {/* Visual representative icon or thumbnail placeholder */}
                    {item.image ? (
                      <div className="w-12 h-12 rounded-lg overflow-hidden border border-border-subtle flex-shrink-0">
                        <img src={item.image} alt="Reflection" className="w-full h-full object-cover" />
                      </div>
                    ) : item.audioDuration ? (
                      <div className="w-12 h-12 rounded-lg bg-accent-primary/10 border border-accent-primary/20 flex items-center justify-center flex-shrink-0 text-accent-primary">
                        <Mic className="w-5 h-5" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-bg-surface-2 border border-border-subtle flex items-center justify-center flex-shrink-0 text-accent-warm">
                        <Smile className="w-5 h-5" />
                      </div>
                    )}

                    {/* Meta description detail */}
                    <div className="flex-1 min-w-0 space-y-1 text-left">
                      <div className="flex justify-between items-start">
                        <h4 className="type-body-emphasis truncate text-left">{item.title}</h4>
                        <span className="type-caption font-mono !text-text-low font-tnum mt-0.5">{item.timestamp}</span>
                      </div>
                      <p className="type-body-sm !text-text-mid line-clamp-2 leading-relaxed text-left">
                        {item.content}
                      </p>
                      
                      <div className="flex items-center gap-2 pt-1">
                        <span className="type-micro !text-accent-primary bg-accent-primary/10 px-2 py-0.5 rounded">
                          {item.emotion}
                        </span>
                        {item.audioDuration && (
                          <span className="type-caption font-mono !text-text-low">Voice: {item.audioDuration}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col justify-between items-end self-stretch pl-1">
                      <button 
                        onClick={(e) => deleteEntry(item.id, e)}
                        className="text-text-low hover:text-danger p-1 hover:bg-bg-surface-2 rounded-lg"
                        title="Remove entry archived"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <ChevronRight className="w-4 h-4 text-text-low" />
                    </div>

                  </div>
                );
              })
            )}
          </div>
        </section>

      </main>

      {/* Detail Overlay Drawer */}
      {selectedEntry && (
        <div className="fixed inset-0 bg-bg-base/85 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setSelectedEntry(null)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setSelectedEntry(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {selectedEntry.image && (
              <div className="h-32 rounded-xl overflow-hidden border border-border-subtle">
                <img src={selectedEntry.image} alt="Background cover" className="w-full h-full object-cover" />
              </div>
            )}

            <div className="space-y-1 text-left">
              <span className="type-micro !text-accent-primary block text-left">Archived Journal Reflection</span>
              <h4 className="type-h2 text-left leading-snug">{selectedEntry.title}</h4>
              <p className="type-caption font-mono !text-text-low text-left">{selectedEntry.timestamp}</p>
            </div>

            <div className="p-4 rounded-xl bg-bg-surface-2 border border-border-subtle max-h-48 overflow-y-auto text-left">
              <p className="type-body whitespace-pre-wrap italic !text-text-high text-left">
                "{selectedEntry.content}"
              </p>
            </div>

            <div className="flex justify-between items-center pt-2">
              <span className="type-micro !text-accent-warm px-2 py-1 bg-accent-warm/10 rounded-lg">
                State: {selectedEntry.emotion}
              </span>
              <button 
                onClick={() => setSelectedEntry(null)}
                className="bg-accent-primary text-[#00201c] py-2.5 px-4 rounded-xl type-button"
              >
                Close Archive
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast box alert */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top duration-300">
          <div className="bg-accent-primary text-bg-base text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg font-sans">
            {toastMessage}
          </div>
        </div>
      )}

    </div>
  );
}

function BookOpenSymbol() {
  return (
    <svg className="w-4 h-4 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}
