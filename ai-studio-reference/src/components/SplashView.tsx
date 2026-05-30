import React, { useEffect } from 'react';
import { Moon, Leaf } from 'lucide-react';

interface SplashViewProps {
  onComplete: () => void;
}

export default function SplashView({ onComplete }: SplashViewProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 3200);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="relative min-h-screen w-full bg-bg-base overflow-hidden flex flex-col items-center justify-center select-none">
      {/* Editorial glowing background orbs */}
      <div className="absolute top-1/4 left-1/3 w-80 h-80 bg-accent-primary opacity-5 rounded-full blur-[110px] animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent-warm opacity-[0.03] rounded-full blur-[110px] animate-pulse" />

      <div className="flex flex-col items-center gap-8 relative z-10">
        {/* Loading Ring & Glowing Leaf-Moon Centerpiece */}
        <div className="relative flex items-center justify-center w-40 h-40">
          
          {/* Animated custom ring on sage palette */}
          <div className="absolute w-36 h-36 border-2 border-transparent border-t-accent-primary rounded-full animate-spin duration-1000" />
          <div className="absolute w-30 h-30 border-2 border-transparent border-b-accent-warm rounded-full animate-spin duration-[1500ms] opacity-40" />
          
          {/* Main centerpiece */}
          <div className="w-24 h-24 bg-bg-surface-2 rounded-full flex items-center justify-center border border-border-default shadow-[0_4px_30px_rgba(168,197,160,0.15)] transform transition-transform duration-500 hover:scale-105">
            <div className="relative flex items-center justify-center">
              <Moon className="text-accent-warm w-10 h-10 fill-accent-warm/10" />
              <Leaf className="absolute text-accent-primary w-6 h-6 -bottom-1 -right-1 rotate-12" />
            </div>
          </div>
        </div>

        {/* Heading styling and subtitle */}
        <div className="text-center space-y-1">
          <h1 className="type-display text-center">
            MindWell
          </h1>
          <p className="type-micro !text-accent-primary opacity-90 tracking-widest text-center">
            WELLNESS REIMAGINED
          </p>
        </div>
      </div>

      {/* Understated bottom text */}
      <div className="absolute bottom-12 text-center w-full">
        <span className="type-body-sm text-text-low block text-center">
          Your journal stays private.
        </span>
      </div>
    </div>
  );
}

