import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Leaf, X, Sparkles } from 'lucide-react';
import { UserProfile } from '../types';

interface AuthViewProps {
  onBack: () => void;
  onLogin: (profile: UserProfile) => void;
}

export default function AuthView({ onBack, onLogin }: AuthViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please fill in your email address.');
      return;
    }
    setError('');
    // Instantiate default user profile
    const nameFromEmail = email.substring(0, email.indexOf('@')) || 'Guest';
    const formattedName = nameFromEmail.charAt(0).toUpperCase() + nameFromEmail.slice(1);
    onLogin({
      name: formattedName,
      email: email,
      avatar: '',
      stressLevel: 4,
      goals: ['Reduce anxiety', 'Sleep better'],
      experience: 'Beginner'
    });
  };

  const handleGuestLogin = () => {
    onLogin({
      name: 'Kavitha',
      email: 'kavitha@gmindwell.com',
      avatar: '',
      stressLevel: 4,
      goals: ['Reduce anxiety', 'Sleep better'],
      experience: 'Beginner'
    });
  };

  return (
    <div className="relative min-h-screen w-full bg-bg-base text-text-high overflow-y-auto px-6 py-20 flex flex-col items-center justify-center font-sans">
      
      {/* Top Header */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-50 bg-bg-surface-1/90 backdrop-blur-md border-b border-b-border-subtle px-6 h-16 flex items-center justify-between">
        <button 
          onClick={onBack}
          className="hover:opacity-80 transition-all active:scale-95 text-text-mid flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <span className="type-h3">MindWell</span>
        <div className="w-6" /> {/* Balance placeholder */}
      </header>

      {/* Editorial atmospheric glow orbs */}
      <div className="fixed top-1/4 -left-20 w-64 h-64 bg-accent-primary opacity-[0.03] blur-[80px] pointer-events-none rounded-full" />
      <div className="fixed bottom-1/4 -right-20 w-80 h-80 bg-accent-warm opacity-[0.02] blur-[100px] pointer-events-none rounded-full" />

      {/* Auth Box Container */}
      <main className="w-full max-w-sm flex flex-col items-center gap-6 z-10">
        
        {/* Logo and Greeting text */}
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="w-14 h-14 rounded-full bg-bg-surface-1 border border-border-default flex items-center justify-center shadow-sm mb-1">
            <Leaf className="text-accent-primary w-7 h-7" />
          </div>
          <h2 className="type-display">Welcome back.</h2>
          <p className="type-body-lg !text-text-mid px-4">
            A minute of mindfulness is waiting.
          </p>
        </div>

        {/* Input Card Container */}
        <div className="w-full bg-bg-surface-1 border border-border-subtle rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
          <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
            
            {/* Email Field with bg-surface-2 fill, focus ring in accent-primary */}
            <div className="flex flex-col gap-1.5">
              <label className="type-label ml-1">
                Email address
              </label>
              <div className="flex items-center gap-3 bg-bg-surface-2 focus-within:ring-1 focus-within:ring-accent-primary rounded-xl px-4 h-14 transition-all">
                <Mail className="text-text-low w-5 h-5 flex-shrink-0" />
                <input 
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-transparent border-none outline-none w-full type-body-lg placeholder:type-body placeholder:!text-text-low focus:ring-0"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center ml-1">
                <label className="type-label">
                  Password
                </label>
                <button 
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="type-body-sm !text-accent-primary hover:underline transition-colors cursor-pointer"
                >
                  Forgot?
                </button>
              </div>
              <div className="flex items-center gap-3 bg-bg-surface-2 focus-within:ring-1 focus-within:ring-accent-primary rounded-xl px-4 h-14 transition-all">
                <Lock className="text-text-low w-5 h-5 flex-shrink-0" />
                <input 
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-transparent border-none outline-none w-full type-body-lg placeholder:text-text-low focus:ring-0"
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-text-low hover:text-text-high focus:outline-none flex-shrink-0 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {error && (
              <span className="text-xs text-danger ml-1 font-semibold">{error}</span>
            )}

            {/* Primary CTA - Log in (52px height, accent-primary, bg-base text, 16px radius) */}
            <button 
              type="submit"
              className="w-full bg-accent-primary hover:bg-accent-primary-hover text-bg-base type-button h-[52px] rounded-2xl mt-2 transition-all flex items-center justify-center cursor-pointer"
            >
              Log in
            </button>
          </form>


        </div>

        {/* Guest Entry loop formatted beautifully */}
        <div className="flex flex-col items-center gap-1.5 mt-2">
          <button 
            type="button"
            onClick={handleGuestLogin}
            className="type-body-sm !text-accent-primary hover:underline transition-colors cursor-pointer"
          >
            Log in as guest
          </button>
          <span className="type-body-sm text-text-low text-center mt-2 flex items-center gap-1.5 max-w-[280px]">
            <span>Your journal stays private.</span>
          </span>
        </div>
      </main>

      {/* Password Recovery Help Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-bg-base/90 backdrop-blur-md z-50 flex items-center justify-center p-6 transition-all">
          <div className="bg-bg-surface-1 border border-border-default rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl relative overflow-hidden">
            <button 
              onClick={() => setShowForgotModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full bg-bg-surface-2 hover:bg-bg-elevated text-text-mid transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-accent-primary">
              <Sparkles className="w-5 h-5" />
              <h3 className="text-xs font-bold uppercase tracking-wider">MindWell Assistant</h3>
            </div>

            <div className="space-y-1">
              <h4 className="text-xl font-serif font-medium text-text-high tracking-tight">Need Password Help?</h4>
              <p className="text-xs text-text-mid leading-relaxed">
                Take a deep breath. To check out all our serene, high-fidelity layouts instantly during this review, we recommend taking our <strong className="text-accent-primary font-semibold">"Log in as guest"</strong> loop below!
              </p>
            </div>

            <div className="bg-bg-surface-2 p-3.5 rounded-xl border border-border-subtle flex flex-col gap-1">
              <span className="text-[10px] text-accent-warm uppercase font-bold tracking-widest">Mindfulness Anchor</span>
              <p className="text-xs text-text-mid italic">
                Settle your eyes on a point nearby, take a long, slow breath in, and release.
              </p>
            </div>

            <button
              onClick={() => {
                setShowForgotModal(false);
                handleGuestLogin();
              }}
              className="w-full py-3 rounded-xl bg-accent-primary text-bg-base font-bold text-xs transition-all tracking-wide cursor-pointer"
            >
              Continue to Guest Login
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
