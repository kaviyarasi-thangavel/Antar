import { useState, useEffect } from 'react';

export interface RecommendationItem {
  id: string;
  type: 'audio' | 'video';
  title: string;
  duration: string;
  cover: string;
  youtubeId?: string;
  src?: string;
}

export const forYouByMood: Record<string, { title: string; items: RecommendationItem[] }> = {
  calm: {
    title: "Keep the calm going",
    items: [
      { id: 'calm_1', type: 'audio', title: 'Gratitude reflection', duration: '5 min', cover: 'from-teal-600/30 to-blue-900/30', src: '/audio/gratitude.mp3' },
      { id: 'calm_2', type: 'video', title: 'Mindful walking guide', duration: '8 min', cover: 'from-emerald-600/30 to-teal-900/20', youtubeId: 'inpok4MKVLM' },
      { id: 'calm_3', type: 'audio', title: 'Soft piano focus', duration: '20 min', cover: 'from-teal-700/20 to-teal-950' },
      { id: 'calm_4', type: 'video', title: 'Sunset breathing', duration: '6 min', cover: 'from-cyan-600/30 to-indigo-900', youtubeId: 'O-6f5wQXSu8' }
    ]
  },
  stressed: {
    title: "Let's release some tension",
    items: [
      { id: 'stress_1', type: 'audio', title: '4-7-8 breathing session', duration: '4 min', cover: 'from-blue-600/30 to-cyan-900/40' },
      { id: 'stress_2', type: 'video', title: 'Quick stress relief', duration: '5 min', cover: 'from-teal-600/30 to-blue-900', youtubeId: 'inpok4MKVLM' },
      { id: 'stress_3', type: 'audio', title: 'Ocean waves', duration: '15 min', cover: 'from-slate-500/30 to-slate-900' },
      { id: 'stress_4', type: 'video', title: 'Tension release stretch', duration: '7 min', cover: 'from-teal-500/30 to-blue-950', youtubeId: 'O-6f5wQXSu8' }
    ]
  },
  anxious: {
    title: "Grounding for anxious moments",
    items: [
      { id: 'anx_1', type: 'audio', title: '5-4-3-2-1 grounding', duration: '3 min', cover: 'from-emerald-600/30 to-teal-950' },
      { id: 'anx_2', type: 'video', title: 'Anxiety relief meditation', duration: '10 min', cover: 'from-teal-700/30 to-purple-900', youtubeId: 'O-6f5wQXSu8' },
      { id: 'anx_3', type: 'audio', title: 'Forest sounds', duration: '20 min', cover: 'from-teal-800/20 to-indigo-900' },
      { id: 'anx_4', type: 'video', title: 'Body scan for anxiety', duration: '8 min', cover: 'from-emerald-500/30 to-emerald-900', youtubeId: 'inpok4MKVLM' }
    ]
  },
  happy: {
    title: "Carry this feeling forward",
    items: [
      { id: 'hap_1', type: 'audio', title: 'Gratitude journal prompt', duration: '3 min', cover: 'from-amber-500/30 to-orange-950' },
      { id: 'hap_2', type: 'video', title: 'Joyful movement', duration: '6 min', cover: 'from-teal-600/20 to-blue-900', youtubeId: 'inpok4MKVLM' },
      { id: 'hap_3', type: 'audio', title: 'Uplifting ambient', duration: '15 min', cover: 'from-emerald-600/20 to-emerald-950' },
      { id: 'hap_4', type: 'video', title: 'Sharing joy meditation', duration: '5 min', cover: 'from-teal-500/30 to-pink-900', youtubeId: 'O-6f5wQXSu8' }
    ]
  },
  angry: {
    title: "Let's release the heat",
    items: [
      { id: 'ang_1', type: 'audio', title: 'Physiological sigh practice', duration: '3 min', cover: 'from-sky-700/30 to-slate-900' },
      { id: 'ang_2', type: 'video', title: 'Anger release breathing', duration: '6 min', cover: 'from-teal-600/25 to-slate-900', youtubeId: 'O-6f5wQXSu8' },
      { id: 'ang_3', type: 'audio', title: 'Rain on roof', duration: '20 min', cover: 'from-purple-800/30 to-slate-950' },
      { id: 'ang_4', type: 'video', title: 'Cooling visualization', duration: '8 min', cover: 'from-emerald-500/20 to-slate-900', youtubeId: 'inpok4MKVLM' }
    ]
  },
  tired: {
    title: "Gentle reset",
    items: [
      { id: 'tir_1', type: 'audio', title: 'Energy restore breathing', duration: '4 min', cover: 'from-amber-900/30 to-stone-950' },
      { id: 'tir_2', type: 'video', title: 'Quick power nap guide', duration: '10 min', cover: 'from-indigo-950/40 to-blue-950', youtubeId: 'inpok4MKVLM' },
      { id: 'tir_3', type: 'audio', title: 'Brown noise focus', duration: '25 min', cover: 'from-emerald-800/20 to-neutral-900' },
      { id: 'tir_4', type: 'video', title: 'Evening wind-down', duration: '12 min', cover: 'from-indigo-900/30 to-slate-950', youtubeId: 'O-6f5wQXSu8' }
    ]
  }
};

export function useMoodRecommendations(mood: string | null) {
  const norm = mood ? mood.toLowerCase() : 'calm';
  const rec = forYouByMood[norm] || forYouByMood.calm;
  return rec;
}
