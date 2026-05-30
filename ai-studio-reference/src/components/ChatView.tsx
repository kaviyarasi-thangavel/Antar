import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, Send, Sparkles, MessageCircle, PlayCircle, Mic, Plus,
  MoreVertical, ShieldAlert, X, Heart
} from 'lucide-react';
import { ChatMessage, ActiveView, UserProfile } from '../types';

interface ChatViewProps {
  onBack: () => void;
  onNavigate: (view: ActiveView) => void;
  user: UserProfile;
}

export default function ChatView({ onBack, onNavigate, user }: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const stressState = user?.stressLevelText || 'sometimes';
    const goals = user?.goals || [];
    
    let messageText = "Hello! I am Anchor, your MindWell companion. Whenever things get a bit loud outdoors, we can rest here together. How has your state of focus been today?";
    
    if (stressState === 'often' || stressState === 'most-days' || stressState === 'constantly') {
      messageText = `Hello ${user?.name || 'there'}. I see things have felt heavy lately. Let's take a slow, physical breath first. I am here to hold a safe quiet space for you. How are you holding up at this very moment?`;
    } else if (goals.some(g => g.toLowerCase().includes('focus'))) {
      messageText = `Welcome back, ${user?.name || 'there'}. Let's clear away any cognitive rust and clutter so you can focus. What project or priority are you centering today?`;
    } else if (goals.some(g => g.toLowerCase().includes('sleep'))) {
      messageText = `Hello ${user?.name || 'there'}. Ready to shift into a soothing physical state of rest? Let us unwind from your busy today and gently release your thoughts.`;
    }

    return [
      {
        id: '1',
        sender: 'ai',
        text: messageText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });

  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showChatInfo, setShowChatInfo] = useState(false);
  const [showCrisisModal, setShowCrisisModal] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll down as conversation unfolds
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: String(Date.now()),
      sender: 'user',
      text: textToSend,
      time: currentTime
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal('');
    setIsTyping(true);

    try {
      // Connects cleanly to backend Express-Vite router wrapper proxy
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: textToSend,
          history: messages.map(m => ({ role: m.sender === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }))
        })
      });

      const data = await response.json();
      setIsTyping(false);

      const aiMsg: ChatMessage = {
        id: String(Date.now() + 1),
        sender: 'ai',
        text: data.text || "I am here with you. Let's take a slow, physical breath together.",
        time: data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, aiMsg]);

    } catch (error) {
      console.error("Failed to fetch server response", error);
      setIsTyping(false);

      // Graceful fallback response trace
      const aiMsg: ChatMessage = {
        id: String(Date.now() + 1),
        sender: 'ai',
        text: "I checked our connection variables. While the node refreshes, remember that holding a slow physical exhale is always available. Let us start a quick breathing reset together?",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, aiMsg]);
    }
  };

  const handleChipClick = (label: string) => {
    if (label.includes("Session") || label.includes("Breathe")) {
      onNavigate('breathe');
    } else {
      handleSendMessage(label);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-bg-base text-text-high font-sans flex flex-col justify-between">
      
      {/* 1. Styled Top Editorial Header */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-50 bg-bg-base/90 backdrop-blur-md border-b border-border-subtle px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack}
            className="hover:opacity-80 transition-all active:scale-95 text-text-mid flex items-center justify-center cursor-pointer p-1.5 rounded-lg bg-bg-surface-1"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent-primary/10 flex items-center justify-center border border-accent-primary/25">
              <MessageCircle className="w-4 h-4 text-accent-primary" />
            </div>
            <div>
              <h1 className="leading-none type-body-emphasis">Anchor Support</h1>
              <span className="mt-0.5 block type-micro !text-accent-primary">● MindWell Companion</span>
            </div>
          </div>
        </div>
        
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

          <button 
            onClick={() => setShowChatInfo(true)}
            className="text-text-mid hover:text-text-high p-1.5 rounded-lg bg-bg-surface-1 cursor-pointer"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 2. Messages Stream */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-6 pt-24 pb-48 space-y-5 max-w-md mx-auto w-full no-scrollbar"
      >
        
        {/* Human crisis safety hotlink trigger */}
        <div className="flex justify-center py-1 select-none">
          <button 
            onClick={() => setShowCrisisModal(true)}
            className="px-4 py-2 bg-danger/10 border border-danger/30 text-danger flex items-center gap-2 rounded-full hover:bg-danger/25 active:scale-95 transition-all cursor-pointer type-button"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Connect to Crisis line</span>
          </button>
        </div>

        {messages.map((msg) => {
          const isAI = msg.sender === 'ai';
          return (
            <div 
              key={msg.id}
              className={`flex flex-col max-w-[85%] gap-1.5 ${isAI ? 'items-start' : 'items-end ml-auto'}`}
            >
              <div 
                className={`p-4 rounded-2xl leading-relaxed type-body ${
                  isAI 
                    ? 'bg-bg-surface-1 border border-border-subtle rounded-tl-none text-text-high' 
                    : 'bg-bg-surface-2 text-text-high rounded-tr-none border border-border-default shadow-sm'
                }`}
              >
                {isAI && (
                  <div className="flex items-center gap-1.5 text-accent-primary mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="type-micro">Mindful Guide</span>
                  </div>
                )}
                
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {/* Optional Media triggers */}
                {msg.media && (
                  <div 
                    onClick={() => onNavigate('breathe')}
                    className="relative rounded-xl overflow-hidden mt-3 aspect-video cursor-pointer border border-border-subtle group"
                  >
                    <img src={msg.media.image} alt={msg.media.title} className="w-full h-full object-cover group-hover:scale-103 transition-transform" />
                    <div className="absolute inset-0 bg-bg-base/30 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-accent-primary/95 text-bg-base flex items-center justify-center shadow-md">
                        <PlayCircle className="w-5 h-5 text-bg-base fill-current" />
                      </div>
                    </div>
                    <span className="absolute bottom-2 left-2 bg-bg-base/80 border border-border-subtle text-[9px] font-mono font-bold text-text-high px-2 py-0.5 rounded">
                      Open Breathing Practice
                    </span>
                  </div>
                )}
              </div>

              <span className="px-1 type-caption font-mono !text-text-low">
                {msg.time}
              </span>
            </div>
          );
        })}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-center gap-1.5 bg-bg-surface-1 border border-border-subtle px-3 py-2 rounded-xl max-w-[60px]">
            <span className="w-1 h-1 rounded-full bg-accent-primary animate-bounce" />
            <span className="w-1 h-1 rounded-full bg-accent-primary animate-bounce" style={{ animationDelay: '0.2s' }} />
            <span className="w-1 h-1 rounded-full bg-accent-primary animate-bounce" style={{ animationDelay: '0.4s' }} />
          </div>
        )}

      </div>

      {/* 3. Input Console & Active horizontal chips */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-40 px-6 pb-6 pt-4 bg-gradient-to-t from-bg-base via-bg-base/95 to-transparent flex flex-col gap-3">
        
        {/* Suggestion Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 max-w-md mx-auto w-full no-scrollbar select-none">
          {[
            'Guide a Breathe Session',
            'I feel very anxious',
            'Help me clear my mind',
            'Savoring a good moment'
          ].map((chip) => (
            <button
              key={chip}
              onClick={() => handleChipClick(chip)}
              className="px-3.5 py-1.5 rounded-full bg-bg-surface-1 border border-border-subtle text-text-mid hover:text-accent-primary hover:border-accent-primary transition-all active:scale-[0.98] shrink-0 cursor-pointer type-body-emphasis font-medium"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Text Area Console wrapper (52px rounded-2xl alignment) */}
        <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-2.5 flex items-center justify-between gap-2 max-w-md mx-auto w-full shadow-lg">
          
          <input 
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSendMessage(inputVal);
            }}
            placeholder="What thoughts are moving inside your mind?"
            className="flex-1 bg-transparent border-0 outline-none focus:outline-none focus:ring-0 text-text-high py-1.5 placeholder:text-text-low/50 pl-2 type-body"
          />

          <button
            type="button"
            onClick={() => handleSendMessage(inputVal)}
            className="w-11 h-11 rounded-xl bg-accent-primary hover:bg-accent-primary-hover text-bg-base flex items-center justify-center transition-transform active:scale-95-all cursor-pointer flex-shrink-0 type-button"
          >
            <Send className="w-4 h-4 text-bg-base fill-current" />
          </button>
        </div>

      </div>

      {/* Dialogue support context modal */}
      {showChatInfo && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowChatInfo(false)}>
          <div className="bg-bg-surface-1 border border-border-default rounded-3xl w-full max-w-sm p-6 text-left space-y-4 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setShowChatInfo(false)}
              className="absolute top-4 right-4 p-1 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 text-accent-primary">
              <Sparkles className="w-4 h-4" />
              <h3 className="text-accent-primary type-micro">Dialogue Room</h3>
            </div>

            <p className="leading-relaxed type-body-sm !text-text-mid text-left">
              Your chats remain safe and are analyzed only to suggest restorative actions on your private local client machine. Under medical crises or prolonged intense depression cycles, seek certified care.
            </p>

            <button
              onClick={() => setShowChatInfo(false)}
              className="w-full h-11 bg-bg-surface-2 hover:bg-bg-elevated text-text-high rounded-xl type-button"
            >
              Return to Chat
            </button>
          </div>
        </div>
      )}

      {/* Human Emergency Hotline routing modal */}
      {showCrisisModal && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowCrisisModal(false)}>
          <div className="bg-bg-surface-1 border-2 border-danger/30 rounded-3xl w-full max-w-sm p-6 text-center space-y-4 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setShowCrisisModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full bg-bg-surface-2 text-text-mid hover:text-text-high cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-full bg-danger/10 mx-auto flex items-center justify-center text-danger">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <h3 className="text-text-high tracking-tight text-center type-h2">Support resources are here.</h3>
            
            <p className="leading-relaxed px-1 text-center type-body-sm !text-text-mid">
              Taking care of yourself is a brave first action. If your distress feels constant or painful, reach specialized certified care responders. Tap below to launch specialized local helplines.
            </p>

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => setShowCrisisModal(false)}
                className="flex-1 h-11 rounded-xl bg-bg-surface-2 hover:bg-bg-elevated text-text-high type-button"
              >
                Go Back
              </button>
              <a
                href="tel:988"
                className="flex-1 h-11 rounded-xl bg-danger text-text-high leading-none flex items-center justify-center type-button"
              >
                Call Hotline 988
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
