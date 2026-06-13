import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import SafeScreen from "@/components/layout/SafeScreen";
import CheckNetwork from "@/components/ui/CheckNetwork";
import Icon from "@/components/ui/Icon";
import AnimatedPressable from "@/components/ui/Pressable";
import Text from "@/components/ui/Text";
import MediaCard from "@/components/features/media/MediaCard";
import TypingDots from "@/components/features/chat/TypingDots";
import ChatSkeleton from "@/components/skeletons/ChatSkeleton";
import useTheme from "@/hooks/useTheme";
import { useIsOffline } from "@/stores/networkStore";
import { RADIUS, SPACING } from "@/constants/spacing";
import { FONTS } from "@/constants/typography";
import { useAuthStore } from "@/stores/authStore";
import {
  clearMessages,
  getMessages,
  getOrCreateSession,
  saveMessage,
  type ChatMessage,
} from "@/lib/supabase/chat";
import { generateText } from "@/lib/anchor/groq";
import { buildAnchorSystemPrompt } from "@/lib/anchor/anchorPrompt";
import { CRISIS_RESPONSE, detectCrisis } from "@/lib/anchor/safetyCheck";
import { buildGreeting } from "@/lib/anchor/greeting";
import { parseSuggestion } from "@/lib/anchor/parseSuggestion";
import { getValidVideoRecommendations } from "@/lib/recommendations/content";

// Deterministic pick keyed off the AI message id — same message always
// surfaces the same video across re-renders (FlatList recycling, theme
// switches, keyboard show/hide). Variety still comes through because
// different messages hash to different indexes.
function stableIndex(seed: string, length: number): number {
  if (length <= 0) return 0;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % length;
}

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function ChatScreen() {
  const { colors } = useTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const isOffline = useIsOffline();

  // The KeyboardAvoidingView sits below the safe-area top inset AND the custom
  // header, so its frame doesn't start at window-top. Without telling it that
  // distance, Android's "height" behavior lifts too little and the input bar
  // stays partly under the keyboard. Offset = top inset + measured header height.
  const insets = useSafeAreaInsets();
  const [headerHeight, setHeaderHeight] = useState(0);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const flatListRef = useRef<FlatList<ChatMessage>>(null);

  const initSession = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    const { sessionId: sid, error: sessionError } =
      await getOrCreateSession(userId);
    if (sessionError) console.warn("[chat] session error", sessionError);
    if (sid) {
      setSessionId(sid);
      const { messages: msgs, error: messagesError } = await getMessages(sid);
      if (messagesError) console.warn("[chat] messages error", messagesError);

      if (msgs.length === 0) {
        const greeting = buildGreeting();
        const { message: greetMsg, error: greetErr } = await saveMessage(
          sid,
          userId,
          "assistant",
          greeting,
        );
        if (greetErr) console.warn("[chat] greeting save error", greetErr);
        setMessages(greetMsg ? [greetMsg] : []);
      } else {
        setMessages(msgs);
      }
    }
    setIsLoading(false);
  }, [userId]);

  useEffect(() => {
    // Stay put while offline — initSession() would fail and strand the screen.
    // Re-runs when the connection returns so the chat sets itself up then.
    if (!userId || isOffline) return;
    initSession();
  }, [userId, isOffline, initSession]);

  // Auto-scroll to bottom when messages arrive.
  useEffect(() => {
    if (messages.length === 0) return;
    const timer = setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
    return () => clearTimeout(timer);
  }, [messages]);

  function handleClearChat() {
    if (messages.length === 0) return;
    setShowClearConfirm(true);
  }

  async function confirmClearChat() {
    if (!sessionId || !userId) return;
    setShowClearConfirm(false);
    const { error: clearErr } = await clearMessages(sessionId);
    if (clearErr) console.warn("[chat] clear error", clearErr);
    const greeting = buildGreeting();
    const { message: greetMsg, error: greetErr } = await saveMessage(
      sessionId,
      userId,
      "assistant",
      greeting,
    );
    if (greetErr) console.warn("[chat] greeting save error", greetErr);
    setMessages(greetMsg ? [greetMsg] : []);
  }

  async function handleSend() {
    const text = inputText.trim();
    if (!text || !sessionId || !userId || isSending) return;

    setInputText("");
    setIsSending(true);

    // Save + show user message
    const { message: userMsg, error: userErr } = await saveMessage(
      sessionId,
      userId,
      "user",
      text,
    );
    if (userErr) console.warn("[chat] save user error", userErr);
    if (userMsg) {
      setMessages((prev) => [...prev, userMsg]);
    }

    // SAFETY CHECK FIRST — temporary keyword scan; Stage 3 replaces this.
    if (detectCrisis(text)) {
      const { message: crisisMsg, error: crisisErr } = await saveMessage(
        sessionId,
        userId,
        "assistant",
        CRISIS_RESPONSE,
      );
      if (crisisErr) console.warn("[chat] save crisis error", crisisErr);
      if (crisisMsg) setMessages((prev) => [...prev, crisisMsg]);
      setIsSending(false);
      return;
    }

    // Build conversation context — last 10 messages including the just-saved one.
    const recentMessages = [...messages, userMsg].filter(Boolean).slice(-10);
    const conversationContext = recentMessages
      .map((m) => `${m!.role === "user" ? "User" : "Anchor"}: ${m!.content}`)
      .join("\n");

    const systemPrompt = buildAnchorSystemPrompt();
    const userMessage = `Here is our recent conversation:\n\n${conversationContext}\n\nRespond as Anchor to the user's latest message. Keep it short, warm, and human.`;

    const startTime = Date.now();
    const { text: aiText, error } = await generateText(
      systemPrompt,
      userMessage,
      {
        temperature: 0.9,
        maxTokens: 200,
      },
    );

    // Enforce a minimum "composing" time so the reply doesn't snap in instantly.
    const elapsed = Date.now() - startTime;
    const minDelay = 1200;
    if (elapsed < minDelay) {
      await new Promise((resolve) => setTimeout(resolve, minDelay - elapsed));
    }

    if (error || !aiText) {
      const { message: errMsg, error: saveErr } = await saveMessage(
        sessionId,
        userId,
        "assistant",
        "I'm having trouble responding right now. Can you give me a moment and try again?",
      );
      if (saveErr) console.warn("[chat] save error message error", saveErr);
      if (errMsg) setMessages((prev) => [...prev, errMsg]);
      setIsSending(false);
      return;
    }

    const { message: aiMsg, error: aiErr } = await saveMessage(
      sessionId,
      userId,
      "assistant",
      aiText,
    );
    if (aiErr) console.warn("[chat] save assistant error", aiErr);
    if (aiMsg) setMessages((prev) => [...prev, aiMsg]);
    setIsSending(false);
  }

  const canSend = inputText.trim().length > 0 && !isSending && !!sessionId;

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === "user";

    if (isUser) {
      return (
        <View
          style={{
            alignSelf: "flex-end",
            maxWidth: "80%",
            backgroundColor: colors.accentPrimary,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            borderRadius: RADIUS.xl,
            borderBottomRightRadius: RADIUS.sm,
          }}
        >
          <Text variant="body" color={colors.bgBase}>
            {item.content}
          </Text>
        </View>
      );
    }

    const parsed = parseSuggestion(item.content);
    // VIDEO ONLY — getValidVideoRecommendations already filters out videos
    // whose youtubeId is still the "REPLACE_ME" placeholder. If no curated
    // videos exist for the suggested mood, suggestedTrack stays null and
    // no card renders.
    let suggestedTrack = null;
    if (parsed.suggestedMood) {
      const validVideos = getValidVideoRecommendations(parsed.suggestedMood);
      if (validVideos.length > 0) {
        suggestedTrack = validVideos[stableIndex(item.id, validVideos.length)];
      }
    }

    return (
      <View style={{ alignSelf: "flex-start", maxWidth: "85%", gap: SPACING.sm }}>
        <View
          style={{
            backgroundColor: colors.bgSurface2,
            borderRadius: RADIUS.xl,
            borderBottomLeftRadius: RADIUS.sm,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
          }}
        >
          <Text variant="body" color={colors.textHigh}>
            {parsed.text}
          </Text>
        </View>
        {suggestedTrack ? (
          <MediaCard recommendation={suggestedTrack} variant="compact" />
        ) : null}
      </View>
    );
  };

  const renderEmpty = () => {
    if (isLoading) return <ChatSkeleton />;
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: SPACING.xl,
        }}
      >
        <View style={{ opacity: 0.5 }}>
          <Icon name="Anchor" size="2xl" color={colors.textLow} />
        </View>
        <View style={{ height: SPACING.md }} />
        <Text variant="h3" color={colors.textHigh} align="center">
          Hi, I'm Anchor.
        </Text>
        <View style={{ height: SPACING.xs }} />
        <Text
          variant="bodySm"
          color={colors.textMid}
          align="center"
          style={{ maxWidth: 280 }}
        >
          A space to think out loud. Share what's on your mind, and we'll take
          it slow.
        </Text>
      </View>
    );
  };

  return (
    <SafeScreen edges={["top"]}>
      {/* Header */}
      <View
        onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: SPACING["2xl"],
          paddingVertical: SPACING.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderSubtle,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.md,
          }}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: hexToRgba(colors.accentPrimary, 0.15),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="Anchor" size="md" color={colors.accentPrimary} />
          </View>
          <View>
            <Text variant="bodyEmphasis" color={colors.textHigh}>
              Anchor
            </Text>
            <Text variant="caption" color={colors.textMid}>
              Here to listen
            </Text>
          </View>
        </View>
        <AnimatedPressable
          onPress={handleClearChat}
          haptic="light"
          hitSlop={8}
          accessibilityLabel="Clear conversation"
          style={{
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="Trash2" size="md" color={colors.textMid} />
        </AnimatedPressable>
      </View>

      {isOffline ? (
        <CheckNetwork
          title="Anchor needs a connection"
          subtitle="I'll be right here when you're back online."
        />
      ) : (
      <KeyboardAvoidingView
        // iOS doesn't resize its window, so it needs padding + the header/inset
        // offset. Android already resizes for the keyboard
        // (softwareKeyboardLayoutMode: "resize"); any KAV behavior there fights
        // that resize and mis-sizes — so disable the KAV on Android and let the
        // window resize handle it alone.
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={
          Platform.OS === "ios" ? insets.top + headerHeight : 0
        }
        style={{ flex: 1 }}
      >
        {/* Message list */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={{
            padding: SPACING.lg,
            gap: SPACING.md,
            flexGrow: 1,
          }}
          ListEmptyComponent={renderEmpty}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: false })
          }
        />

        {/* Typing indicator */}
        {isSending ? (
          <View
            style={{
              alignSelf: "flex-start",
              marginLeft: SPACING["2xl"],
              marginVertical: SPACING.sm,
              backgroundColor: colors.bgSurface2,
              borderRadius: RADIUS.xl,
              borderBottomLeftRadius: RADIUS.sm,
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
            }}
          >
            <TypingDots color={colors.textMid} />
          </View>
        ) : null}

        {/* Input bar */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            gap: SPACING.sm,
            paddingHorizontal: SPACING.lg,
            paddingTop: SPACING.sm,
            paddingBottom: SPACING.sm,
            borderTopWidth: 1,
            borderTopColor: colors.borderSubtle,
            backgroundColor: colors.bgBase,
          }}
        >
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Message Anchor..."
            placeholderTextColor={colors.textLow}
            multiline
            style={{
              flex: 1,
              backgroundColor: colors.bgSurface2,
              borderRadius: RADIUS["2xl"],
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              maxHeight: 120,
              color: colors.textHigh,
              fontFamily: FONTS.body,
              fontSize: 15,
              lineHeight: 22,
            }}
          />
          <Pressable
            onPress={handleSend}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            accessibilityState={{ disabled: !canSend }}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: canSend
                ? colors.accentPrimary
                : colors.bgSurface2,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon
              name="Send"
              size="sm"
              color={canSend ? colors.bgBase : colors.textLow}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      )}

      {/* Clear-chat confirmation modal */}
      <Modal
        animationType="fade"
        transparent
        visible={showClearConfirm}
        onRequestClose={() => setShowClearConfirm(false)}
      >
        <Pressable
          onPress={() => setShowClearConfirm(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.6)",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: SPACING["2xl"],
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: "100%",
              maxWidth: 360,
              backgroundColor: colors.bgSurface1,
              borderRadius: RADIUS["2xl"],
              padding: SPACING.xl,
              borderWidth: 1,
              borderColor: colors.borderSubtle,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: hexToRgba(colors.danger, 0.1),
                alignItems: "center",
                justifyContent: "center",
                alignSelf: "center",
                marginBottom: SPACING.md,
              }}
            >
              <Icon name="Trash2" size="md" color={colors.danger} />
            </View>

            <Text variant="h3" color={colors.textHigh} align="center">
              Clear this conversation?
            </Text>
            <Text
              variant="bodySm"
              color={colors.textMid}
              align="center"
              style={{ marginTop: SPACING.xs }}
            >
              All messages will be permanently deleted. This can't be undone.
            </Text>

            <View
              style={{
                flexDirection: "row",
                gap: SPACING.sm,
                marginTop: SPACING.xl,
              }}
            >
              <AnimatedPressable
                onPress={() => setShowClearConfirm(false)}
                haptic="none"
                accessibilityLabel="Cancel"
                style={{
                  flex: 1,
                  paddingVertical: SPACING.md,
                  borderRadius: RADIUS.lg,
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                  alignItems: "center",
                }}
              >
                <Text variant="bodyEmphasis" color={colors.textHigh}>
                  Cancel
                </Text>
              </AnimatedPressable>
              <AnimatedPressable
                onPress={confirmClearChat}
                haptic="light"
                accessibilityLabel="Clear conversation"
                style={{
                  flex: 1,
                  paddingVertical: SPACING.md,
                  borderRadius: RADIUS.lg,
                  backgroundColor: colors.danger,
                  alignItems: "center",
                }}
              >
                <Text variant="bodyEmphasis" color={colors.bgBase}>
                  Clear
                </Text>
              </AnimatedPressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeScreen>
  );
}
