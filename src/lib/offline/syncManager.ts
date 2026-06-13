import { createEntry } from "@/lib/supabase/journal";
import { logMood } from "@/lib/supabase/moods";

import {
  getQueue as getJournalQueue,
  removeFromQueue as removeFromJournalQueue,
} from "./journalQueue";
import { getQueue, removeFromQueue } from "./moodQueue";

// Re-entrancy guard. Network can flap rapidly; without this two overlapping
// drains could read the same queue and double-insert the same check-ins.
let isSyncing = false;
// Journal has its own single-flight guard, independent of mood's.
let isSyncingJournal = false;

export interface SyncResult {
  synced: number;
  remaining: number;
}

/**
 * Drains the pending mood-log queue: writes each queued check-in to Supabase
 * via the existing `logMood`, removing it from the queue on success. Items that
 * fail (still offline, server error) are left in place for the next attempt —
 * no retry limits, no backoff (v1).
 */
export async function syncMoodQueue(userId: string): Promise<SyncResult> {
  if (isSyncing) {
    return { synced: 0, remaining: (await getQueue()).length };
  }
  isSyncing = true;

  let synced = 0;
  try {
    const queue = await getQueue();
    for (const item of queue) {
      const { error } = await logMood(
        userId,
        item.mood_id,
        item.note,
        item.completed_actions,
        // Preserve the original check-in time captured at enqueue, not now.
        item.created_at,
      );
      if (error) {
        // Leave this (and the rest) queued; we'll retry on the next sync.
        break;
      }
      await removeFromQueue(item.localId);
      synced += 1;
    }
  } finally {
    isSyncing = false;
  }

  return { synced, remaining: (await getQueue()).length };
}

/**
 * Drains the pending journal-entry queue: writes each queued entry to Supabase
 * via the existing `createEntry`, preserving its authored `created_at`, and
 * removing it from the queue on success. Items that fail (still offline, server
 * error) are left in place for the next attempt — no retry limits, no backoff
 * (v1). Mirrors `syncMoodQueue` with its own re-entrancy guard.
 */
export async function syncJournalQueue(userId: string): Promise<SyncResult> {
  if (isSyncingJournal) {
    return { synced: 0, remaining: (await getJournalQueue()).length };
  }
  isSyncingJournal = true;

  let synced = 0;
  try {
    const queue = await getJournalQueue();
    for (const item of queue) {
      const { error } = await createEntry(userId, {
        content: item.content,
        mood_id: item.mood_id,
        image_url: item.image_url,
        voice_memo_url: item.voice_memo_url,
        // Preserve the original authored time captured at enqueue, not now.
        created_at: item.created_at,
      });
      if (error) {
        // Leave this (and the rest) queued; we'll retry on the next sync.
        break;
      }
      await removeFromJournalQueue(item.localId);
      synced += 1;
    }
  } finally {
    isSyncingJournal = false;
  }

  return { synced, remaining: (await getJournalQueue()).length };
}
