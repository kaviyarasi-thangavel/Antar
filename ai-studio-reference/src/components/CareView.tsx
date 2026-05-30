import React, { useState } from 'react';
import { 
  ArrowLeft, Phone, MessageSquare, ChevronRight, Mail, ShieldAlert, Sparkles, AlertCircle, ExternalLink, HelpCircle, Heart
} from 'lucide-react';

import { UserProfile } from '../types';

interface CareViewProps {
  onBack: () => void;
  user?: UserProfile;
}

const FAQ_ITEMS = [
  {
    question: "How does the AI coach work?",
    answer: "Your companion Anchor suggests breathing patterns, journaling prompts, and mindful practices tailored to your current needs. No private raw logs are sent to cloud storage."
  },
  {
    question: "Is my journal private?",
    answer: "Absolutely. All reflections, voice trace notations, and mood logs are safely saved on your local device. We believe deep restoration requires a trusted, private sanctuary."
  },
  {
    question: "How are mood insights generated?",
    answer: "By evaluating the frequency and timing of your mood check-ins. If your stress levels are running high, Anchor will softly recommend breathing practices to help restore a sense of calm and relaxation."
  },
  {
    question: "Can I export my data?",
    answer: "Yes. You can export your complete history as standard text directly from the settings menu."
  },
  {
    question: "How can I support MindWell?",
    answer: "MindWell is a fully self-directed, open companion. Share it with anyone who might benefit from a quiet, private space to ground themselves."
  }
];

export default function CareView({ onBack, user }: CareViewProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const toggleFaq = (idx: number) => {
    setOpenFaqIndex(openFaqIndex === idx ? null : idx);
  };

  // Dynamic recommendations
  const getDynamicResource = () => {
    if (!user) {
      return {
        title: "Mindful Breathing Walk",
        desc: "Take a gentle, quiet walk with us to restore your focus and release screen fatigue."
      };
    }
    const goals = user.goals || [];
    const rawStress = user.stressLevelText || 'sometimes';
    
    if (rawStress === 'often' || rawStress === 'most-days' || rawStress === 'constantly') {
      return {
        title: "Micro-Breaks for Stress Management",
        desc: "Tailored for busy days. We recommend practicing the Physiological Sigh or 4-7-8 routine twice daily to help keep your stress level low."
      };
    }
    if (goals.some(g => g.toLowerCase().includes('focus'))) {
      return {
        title: "Quiet Sound Focus",
        desc: "Tailored for focus goals. Listening to gentle sound hums with closed eyes helps you quiet your mind and build deep concentration."
      };
    }
    if (goals.some(g => g.toLowerCase().includes('sleep'))) {
      return {
        title: "Sleep Preparation Breathe",
        desc: "Tailored for bedtime. Practicing gentle body relaxation paired with deep 4-7-8 breathing signals your mind and body that it is time to rest."
      };
    }
    return {
      title: "Mindful Nature Walk",
      desc: "Tailored for finding balance. A short, quiet walk in a garden or park helps you ground yourself and release everyday body tension."
    };
  };

  const dynamicResource = getDynamicResource();

  // Locale/Region detection for crisis context
  const isAmericanLocale = typeof Intl !== 'undefined' && Intl.DateTimeFormat().resolvedOptions().timeZone?.includes('America');
  const helplineDisplay = isAmericanLocale ? "988 Crisis Hotline" : "International Crisis Helpline";
  const emergencyDisplay = isAmericanLocale ? "American Emergency Services (911)" : "Standard Emergency Services (112 / 911)";

  return (
    <div className="min-h-screen w-full bg-bg-base text-text-high font-sans pb-36 px-6 pt-20 overflow-y-auto">
      
      {/* Top Header Navigation bar */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-50 bg-bg-base/90 backdrop-blur-md border-b border-border-subtle px-6 h-16 flex items-center justify-between">
        <button 
          onClick={onBack}
          className="hover:opacity-80 transition-all active:scale-95 text-text-mid flex items-center justify-center p-1.5 rounded-lg bg-bg-surface-1 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="type-h3">MindWell Care Center</span>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-bg-surface-1 border border-accent-primary text-accent-primary shadow-teal-glow shadow-sm select-none">
          <Heart className="w-[18px] h-[18px] stroke-[1.8] fill-accent-primary" />
        </div>
      </header>

      {/* Main Care Section Scrollable */}
      <main className="w-full max-w-md mx-auto mt-6 space-y-8 text-left">
        
        {/* Section 1 — Immediate help (top of screen, most prominent) */}
        <section className="space-y-4">
          
          {/* Tier 1 hero card */}
          <div className="bg-accent-secondary-soft border-l-4 border-accent-secondary rounded-2xl p-5 space-y-2">
            <h2 className="type-h2 text-text-high">Need someone right now?</h2>
            <p className="type-body !text-text-high leading-relaxed">
              If your distress feels intense or painful, remember you are never alone. These lines are completely free, confidential, and open 24 hours a day, 7 days a week.
            </p>
          </div>

          <div className="space-y-2.5">
            {/* Tappable action rows */}
            <a 
              href="tel:988"
              className="h-16 px-4 bg-bg-surface-2 border border-border-subtle rounded-xl flex items-center justify-between hover:border-danger hover:bg-bg-surface-2/80 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-danger/15 text-danger flex items-center justify-center">
                  <Phone className="w-4.5 h-4.5" />
                </span>
                <div>
                  <span className="type-body-emphasis text-text-high block text-left">{helplineDisplay}</span>
                  <span className="type-caption text-text-low mt-1 block text-left">Dial or Call 988</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-text-low group-hover:text-text-high transition-colors" />
            </a>

            <a 
              href="sms:741741?body=HOME"
              className="h-16 px-4 bg-bg-surface-2 border border-border-subtle rounded-xl flex items-center justify-between hover:border-accent-secondary hover:bg-bg-surface-2/80 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-accent-secondary/15 text-accent-secondary flex items-center justify-center">
                  <MessageSquare className="w-4.5 h-4.5" />
                </span>
                <div>
                  <span className="type-body-emphasis text-text-high block text-left">Text support helpline</span>
                  <span className="type-caption text-text-low mt-1 block text-left">Text "HOME" to 741741</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-text-low group-hover:text-text-high transition-colors" />
            </a>

            <a 
              href="tel:911"
              className="h-16 px-4 bg-bg-surface-2 border-2 border-danger/30 rounded-xl flex items-center justify-between hover:bg-danger/5 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-danger/20 text-danger flex items-center justify-center">
                  <AlertCircle className="w-4.5 h-4.5" />
                </span>
                <div>
                  <span className="type-body-emphasis text-text-high block text-left">{emergencyDisplay}</span>
                  <span className="type-caption text-text-low mt-1 block text-left">Emergency Response Services</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-text-low group-hover:text-text-high transition-colors" />
            </a>
          </div>

        </section>

        {/* Personalized Care Suggestion Card */}
        <section className="space-y-3">
          <span className="type-label ml-0.5 block text-left">
            CARE INSIGHT FOR {user?.name?.toUpperCase() || 'YOU'}
          </span>
          <div className="bg-bg-surface-1 border border-accent-primary/30 rounded-2xl p-5 space-y-2 relative overflow-hidden shadow-teal-glow shadow-sm">
            <div className="absolute top-0 right-0 p-3 opacity-15">
              <Sparkles className="w-8 h-8 text-accent-primary" />
            </div>
            
            <div className="flex items-center gap-1.5 text-accent-primary mb-1 text-left">
              <Sparkles className="w-4 h-4 text-accent-primary" />
              <span className="type-micro !text-accent-primary block text-left">RECOMMENDED SUPPORT ROUTINE</span>
            </div>

            <h4 className="type-h3 text-text-high text-left">
              {dynamicResource.title}
            </h4>
            <p className="type-body-sm !text-text-mid leading-relaxed text-left">
              {dynamicResource.desc}
            </p>
          </div>
        </section>

        {/* Section 2 — Region-Aware Crisis Resources */}
        <section className="space-y-3.5">
          <span className="type-label ml-0.5 block text-left">
            Region-Specific Support
          </span>

          <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-5 space-y-4">
            <p className="type-body-sm !text-text-mid leading-relaxed text-left">
              If you or someone else needs immediate clinical support, reach out directly to licensed health professionals in your home region:
            </p>
            
            <div className="space-y-3 pt-1">
              <div className="p-3 bg-bg-surface-2 rounded-xl border border-border-subtle text-left">
                <div className="flex justify-between items-center">
                  <span className="type-body-emphasis text-text-high">United States</span>
                  <a href="tel:988" className="type-caption !text-accent-primary hover:underline">988 Lifeline</a>
                </div>
                <p className="type-caption text-text-low mt-0.5">Suicide & Crisis Lifeline (Call or Text)</p>
              </div>

              <div className="p-3 bg-bg-surface-2 rounded-xl border border-border-subtle text-left">
                <div className="flex justify-between items-center">
                  <span className="type-body-emphasis text-text-high">United Kingdom</span>
                  <a href="tel:111" className="type-caption !text-accent-primary hover:underline">111 (NHS)</a>
                </div>
                <p className="type-caption text-text-low mt-0.5">NHS Urgent mental health services</p>
              </div>

              <div className="p-3 bg-bg-surface-2 rounded-xl border border-border-subtle text-left">
                <div className="flex justify-between items-center">
                  <span className="type-body-emphasis text-text-high">Canada</span>
                  <a href="tel:18334564566" className="type-caption !text-accent-primary hover:underline">1-833-456-4566</a>
                </div>
                <p className="type-caption text-text-low mt-0.5">Talk Suicide Canada helpline</p>
              </div>

              <div className="p-3 bg-bg-surface-2 rounded-xl border border-border-subtle text-left">
                <div className="flex justify-between items-center">
                  <span className="type-body-emphasis text-text-high">India</span>
                  <a href="tel:9152987821" className="type-caption !text-accent-primary hover:underline">9152987821</a>
                </div>
                <p className="type-caption text-text-low mt-0.5">Vandrevala Foundation Support Line</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3 — Help & FAQ */}
        <section className="space-y-3.5">
          <span className="type-label ml-0.5 block text-left">
            Using MindWell
          </span>

          <div className="bg-bg-surface-1 border border-border-subtle rounded-2xl overflow-hidden divide-y divide-border-subtle/55">
            {FAQ_ITEMS.map((faq, idx) => {
              const isSelected = openFaqIndex === idx;
              return (
                <div key={idx} className="p-4 flex flex-col text-left">
                  <button 
                    onClick={() => toggleFaq(idx)}
                    className="w-full flex items-center justify-between text-left cursor-pointer group"
                  >
                    <span className="type-body-emphasis text-text-high group-hover:text-accent-primary transition-colors pr-2 text-left">
                      {faq.question}
                    </span>
                    <ChevronRight 
                      className={`w-4 h-4 text-text-low group-hover:text-text-high transition-transform duration-300 transform shrink-0 ${
                        isSelected ? 'rotate-90 text-accent-primary' : 'rotate-0'
                      }`}
                    />
                  </button>

                  {isSelected && (
                    <div className="mt-2.5 type-body-sm !text-text-mid leading-relaxed pl-0.5 animate-in fade-in slide-in-from-top-1 duration-200 text-left">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 4 — Reach the team */}
        <section className="space-y-3.5">
          <span className="type-label ml-0.5 block text-left">
            Reach the team
          </span>

          <div className="grid grid-cols-2 gap-3">
            <a 
              href="mailto:support@gmindwell.com" 
              className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-4 flex flex-col justify-between items-start h-[105px] hover:border-border-default transition-all group"
            >
              <Mail className="w-5 h-5 text-accent-primary" />
              <div>
                <span className="type-body-emphasis text-text-high block leading-none text-left">Email us</span>
                <span className="type-caption text-text-low mt-1.5 block text-left">Quick responses</span>
              </div>
            </a>

            <button 
              onClick={() => alert("Launching in-app feedback dialog...")}
              className="bg-bg-surface-1 border border-border-subtle rounded-2xl p-4 flex flex-col justify-between items-start h-[105px] w-full text-left hover:border-border-default transition-all group cursor-pointer"
            >
              <HelpCircle className="w-5 h-5 text-accent-secondary" />
              <div>
                <span className="type-body-emphasis text-text-high block leading-none text-left">Send feedback</span>
                <span className="type-caption text-text-low mt-1.5 block text-left">Help us align</span>
              </div>
            </button>
          </div>

          {/* Bottom credentials */}
          <div className="pt-6 text-center space-y-1.5 pb-12">
            <p className="type-caption font-mono">MindWell Version 3.1.20 (Somatic)</p>
            <div className="flex justify-center items-center gap-4 type-body-sm font-medium text-text-low font-sans">
              <a href="#privacy" className="hover:text-text-mid underline">Privacy Policy</a>
              <span>•</span>
              <a href="#terms" className="hover:text-text-mid underline">Terms of Use</a>
            </div>
          </div>
        </section>

      </main>

    </div>
  );
}
