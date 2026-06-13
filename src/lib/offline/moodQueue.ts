import AsyncStorage from "@react-native-async-storage/async-storage";

import type { MoodId } from "@/constants/moods";

const QUEUE_KEY = "antar_mood_queue";

/**
 * A mood check-in captured while offline, waiting to be written to Supabase.
 * `localId` is a client-generated id used to reconcile the optimistic in-memory
 * entry with this queued record (Supabase assigns the real id on sync).
 */
export interface QueuedMoodLog {
  localId: string;
  mood_id: MoodId;
  note: string | null;
  completed_actions: string[];
  created_at: string;
}

function makeLocalId(): string {
  return `local_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

// Serializes read-modify-write access to the queue. enqueue/remove/clear each
// do a get → mutate → setItem; without this, two concurrent callers could read
// the same snapshot and the second setItem would clobber the first, silently
// dropping a queued check-in. A chained promise acts as a tiny write mutex.
let writeChain: Promise<unknown> = Promise.resolve();
function serialize<T>(op: () => Promise<T>): Promise<T> {
  const result = writeChain.then(op, op);
  // Keep the chain alive regardless of whether an op resolves or rejects.
  writeChain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

/** Returns every pending mood log, oldest first. Never throws. */
export async function getQueue(): Promise<QueuedMoodLog[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedMoodLog[]) : [];
  } catch {
    return [];
  }
}

/**
 * Saves a pending mood log locally and returns the stored record (with its
 * generated `localId`) so the caller can mirror it into the in-memory state.
 */
export async function enqueue(
  log: Omit<QueuedMoodLog, "localId" | "created_at"> & { created_at?: string },
): Promise<QueuedMoodLog> {
  return serialize(async () => {
    const item: QueuedMoodLog = {
      localId: makeLocalId(),
      mood_id: log.mood_id,
      note: log.note ?? null,
      completed_actions: log.completed_actions ?? [],
      // Capture the real check-in time so the synced row keeps its original
      // date rather than the (later) sync time. The caller passes its own value
      // so the optimistic in-memory item's timestamp stays identical.
      created_at: log.created_at ?? new Date().toISOString(),
    };
    const queue = await getQueue();
    queue.push(item);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    return item;
  });
}

/** Removes a single pending log after it has synced successfully. */
export async function removeFromQueue(localId: string): Promise<void> {
  await serialize(async () => {
    const queue = await getQueue();
    const next = queue.filter((q) => q.localId !== localId);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  });
}

/** Wipes the entire queue. Intended for testing / reset. */
export async function clearQueue(): Promise<void> {
  await serialize(async () => {
    await AsyncStorage.removeItem(QUEUE_KEY);
  });
}
