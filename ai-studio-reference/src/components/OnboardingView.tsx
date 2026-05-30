import React, { useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, ChevronRight, Moon, Target, Compass, Brain, Activity, Calendar } from 'lucide-react';
import { UserProfile } from '../types';

interface OnboardingViewProps {
  onBack: () => void;
  onComplete: (updatedData: Partial<UserProfile>) => void;
}

type StressType = 'rarely' | 'sometimes' | 'often' | 'most-days' | 'constantly';

export default function OnboardingView({ onBack, onComplete }: OnboardingViewProps) {
  const [step, setStep] = useState(1);
  const [selectedStress, setSelectedStress] = useState<StressType | null>(null);
  const [selectedGoals, setSelectedGoals] = useState<string[]>(['Reduce anxiety', 'Find calm']);

  const stressOptions: { value: StressType; label: string; desc: string }[] = [
    { value: 'rarely', label: 'Rarely', desc: "You're in a steady season — let's protect it." },
    { value: 'sometimes', label: 'Sometimes', desc: "Some waves today. We're here for it." },
    { value: 'often', label: 'Often', desc: "Heavy lately. One small step at a time." },
    { value: 'most-days', label: 'Most days', desc: "We see you. Let's lighten the load." },
    { value: 'constantly', label: 'Constantly', desc: "You're carrying a lot. We'll go gently." }
  ];

  const goalsPool = [
    { name: 'Reduce anxiety', desc: 'Soothe your nervous system' },
    { name: 'Sleep better', desc: 'Fall asleep with peaceful sounds' },
    { name: 'Improve focus', desc: 'Enhance productivity with box breathing' },
    { name: 'Find calm', desc: 'De-stress with micro-moments' },
    { name: 'Build a habit', desc: 'Stay consistent with streak incentives' },
    { name: 'Track moods', desc: 'Understand physical-emotional balance' }
  ];

  const handleSelectStress = (value: StressType) => {
    setSelectedStress(value);
    
    // Auto-advance after 400ms with a nice transition
    setTimeout(() => {
      setStep(2);
    }, 400);
  };

  const handleToggleGoal = (goalName: string) => {
    if (selectedGoals.includes(goalName)) {
      setSelectedGoals(selectedGoals.filter(g => g !== goalName));
    } else {
      setSelectedGoals([...selectedGoals, goalName]);
    }
  };

  const handleFinalize = () => {
    if (selectedGoals.length === 0) return;

    // Map stress to UserProfile compatibility
    let mappedStressNum = 4;
    if (selectedStress === 'rarely') mappedStressNum = 2;
    if (selectedStress === 'sometimes') mappedStressNum = 4;
    if (selectedStress === 'often') mappedStressNum = 6;
    if (selectedStress === 'most-days') mappedStressNum = 8;
    if (selectedStress === 'constantly') mappedStressNum = 10;

    const profileUpdates = {
      stressLevel: mappedStressNum,
      stressLevelText: selectedStress || 'sometimes',
      goals: selectedGoals,
      experience: 'Intermediate' as const
    };

    // Store in localStorage with both common keys for extreme resilience
    try {
      const storedObj = {
        stressLevel: selectedStress || 'sometimes',
        goals: selectedGoals,
        onboardedAt: new Date().toISOString()
      };
      localStorage.setItem('mindwell-profile', JSON.stringify(storedObj));
      localStorage.setItem('mindwell_profile', JSON.stringify({
        ...profileUpdates,
        name: 'Kavitha',
        email: 'kavitha@gmindwell.com',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200'
      }));
    } catch (e) {
      console.error(e);
    }

    onComplete(profileUpdates);
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      onBack();
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-bg-base text-text-high flex flex-col justify-between font-sans">
      
      {/* Top Bar with Static Progress Bar */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-50 bg-bg-base border-b border-border-subtle">
        {/* Progress indicator */}
        <div className="h-1 w-full bg-bg-surface-2">
          <div 
            className="h-full bg-accent-primary transition-all duration-300"
            style={{ width: `${(step / 2) * 100}%` }}
          />
        </div>

        {/* Header toolbar */}
        <div className="px-6 h-16 flex items-center justify-between bg-bg-base/90 backdrop-blur-md">
          <button 
            type="button"
            onClick={handleBack}
            className="hover:opacity-80 text-text-mid flex items-center justify-center cursor-pointer p-2 rounded-xl bg-bg-surface-1 border border-border-subtle"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <span className="type-micro font-tnum">
            Step {step} of 2
          </span>

          <button 
            type="button"
            onClick={() => {
              setSelectedStress('sometimes');
              setSelectedGoals(['Reduce anxiety', 'Find calm']);
              setStep(2);
              setTimeout(() => {
                handleFinalize();
              }, 50);
            }}
            className="type-body-sm !text-accent-primary hover:underline transition-all cursor-pointer font-semibold"
          >
            Skip
          </button>
        </div>
      </div>

      {/* Content wrapper */}
      <main className="flex-grow flex flex-col justify-center px-6 pt-24 pb-28">
        
        {step === 1 ? (
          <div className="space-y-6 animate-fade-in">
            <div className="space-y-1 text-left">
              <span className="type-micro !text-accent-primary block text-left">
                DAILY FLOW CUSTOMIZATION
              </span>
              <h2 className="type-h1 text-left">
                How's your stress lately?
              </h2>
              <p className="type-body !text-text-mid text-left">
                We'll personalize your daily flow dynamic guidelines.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {stressOptions.map((opt) => {
                const isSelected = selectedStress === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelectStress(opt.value)}
                    className={`w-full h-[60px] px-5 rounded-2xl border text-left flex items-center justify-between transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'border-accent-primary bg-accent-primary-soft text-text-high'
                        : 'border-border-subtle bg-bg-surface-1 hover:border-border-default text-text-mid hover:text-text-high'
                    }`}
                  >
                    <div className="flex flex-col justify-center text-left">
                      <span className="type-body-emphasis">{opt.label}</span>
                      <span className="type-body-sm !text-text-low truncate max-w-[280px]">{opt.desc}</span>
                    </div>
                    
                    <div className="flex items-center">
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                        isSelected ? 'border-accent-primary bg-accent-primary text-[#00201c]' : 'border-text-low'
                      }`}>
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            <div className="space-y-1 text-left">
              <span className="type-micro !text-accent-primary block text-left">
                FEED PERSONALIZATION
              </span>
              <h2 className="type-h1 text-left">
                What brings you here?
              </h2>
              <p className="type-body !text-text-mid text-left">
                Pick anything — change it anytime you want.
              </p>
            </div>

            {/* 2x3 grid of chip cards (6 options) */}
            <div className="grid grid-cols-2 gap-3.5 pt-2">
              {goalsPool.map((goal) => {
                const isSelected = selectedGoals.includes(goal.name);
                return (
                  <button
                    key={goal.name}
                    type="button"
                    onClick={() => handleToggleGoal(goal.name)}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between h-[110px] transition-all duration-200 cursor-pointer select-none ${
                      isSelected 
                        ? 'border-accent-primary bg-accent-primary-soft text-text-high shadow-teal-glow' 
                        : 'border-border-subtle bg-bg-surface-1 text-text-mid hover:border-border-default hover:text-text-high'
                    }`}
                  >
                    <div className="flex w-full justify-between items-start">
                      <span className={`p-1.5 rounded-lg transition-colors ${
                        isSelected ? 'bg-accent-primary/20 text-accent-primary' : 'bg-bg-surface-2 text-text-low'
                      }`}>
                        {goal.name === 'Reduce anxiety' && <Brain className="w-4.5 h-4.5" />}
                        {goal.name === 'Sleep better' && <Moon className="w-4.5 h-4.5" />}
                        {goal.name === 'Improve focus' && <Target className="w-4.5 h-4.5" />}
                        {goal.name === 'Find calm' && <Compass className="w-4.5 h-4.5" />}
                        {goal.name === 'Build a habit' && <Activity className="w-4.5 h-4.5" />}
                        {goal.name === 'Track moods' && <Calendar className="w-4.5 h-4.5" />}
                      </span>
                      {isSelected && (
                        <div className="w-4 h-4 rounded-full bg-accent-primary flex items-center justify-center text-[#00201c]">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div className="space-y-0.5 mt-2">
                      <span className="type-body-emphasis block truncate">{goal.name}</span>
                      <span className="type-body-sm !text-text-low block leading-tight truncate">{goal.desc}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </main>

      {/* Fixed bottom continue buttons: enabled only for step 2 on selected goals */}
      {step === 2 && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg p-6 bg-gradient-to-t from-bg-base via-bg-base/95 to-transparent z-40 flex justify-center">
          <button 
            onClick={handleFinalize}
            disabled={selectedGoals.length === 0}
            className={`w-full h-[52px] rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 type-button cursor-pointer ${
              selectedGoals.length > 0
                ? 'bg-accent-primary hover:bg-accent-primary-hover text-[#00201c] opacity-100'
                : 'bg-bg-surface-2 text-text-low border border-border-subtle cursor-not-allowed opacity-60'
            }`}
          >
            <span>Complete Personalization</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

    </div>
  );
}
