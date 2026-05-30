export type Tables = {
  profiles: {
    id: string;
    display_name: string | null;
    avatar_url: string | null;
    stress_level: "rarely" | "sometimes" | "often" | "most-days" | null;
    goals: string[];
    onboarded_at: string | null;
    is_anonymous: boolean;
    created_at: string;
    updated_at: string;
  };
  mood_logs: {
    id: string;
    user_id: string;
    mood_id: string;
    note: string | null;
    photo_url: string | null;
    created_at: string;
  };
  journal_entries: {
    id: string;
    user_id: string;
    content: string;
    mood_id: string | null;
    emotion_tags: string[];
    voice_memo_url: string | null;
    image_url: string | null;
    created_at: string;
    updated_at: string;
  };
  breathing_sessions: {
    id: string;
    user_id: string;
    technique: string;
    duration_seconds: number;
    completed: boolean;
    created_at: string;
  };
  user_settings: {
    user_id: string;
    theme_mode: string;
    reduce_motion: boolean;
    text_size: string;
    notifications_enabled: boolean;
    daily_reminder_time: string | null;
    smart_insights_enabled: boolean;
    updated_at: string;
  };
};
