export type ActiveView = 'splash' | 'auth' | 'onboarding' | 'dashboard' | 'chat' | 'breathe' | 'profile' | 'settings' | 'journal' | 'care';

export interface MoodLog {
  id: string;
  mood: 'Calm' | 'Stressed' | 'Anxious' | 'Happy' | 'Angry' | 'Tired';
  note: string;
  timestamp: string; // e.g. "7:30 PM"
}

export interface Reminder {
  id: string;
  title: string;
  time: string; // e.g. "08:00"
  active: boolean;
  type: 'light_mode' | 'wb_sunny' | 'dark_mode';
  details: string; // e.g. "Mood tracking • Daily at sunrise"
}

export interface SmartInsight {
  id: string;
  title: string;
  description: string;
  active: boolean;
  icon: 'air' | 'book_5' | 'trending_up';
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
  media?: {
    title: string;
    duration: string;
    image: string;
    type: 'video' | 'audio';
  };
  player?: {
    title: string;
    subtitle: string;
    icon: string;
  };
  typing?: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
  stressLevel: number; // 1 to 10
  goals: string[]; // e.g. ["Reduce anxiety", "Sleep better"]
  experience: 'Beginner' | 'Intermediate' | 'Advanced';
  stressLevelText?: 'rarely' | 'sometimes' | 'often' | 'most-days' | 'constantly';
}

export interface BreathTechnique {
  id: string;
  name: string;
  description: string;
  inhale: number; // in seconds
  hold1: number;  // in seconds
  exhale: number; // in seconds
  hold2: number;  // in seconds
}
