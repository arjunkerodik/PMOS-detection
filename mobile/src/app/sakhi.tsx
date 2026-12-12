import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { useScreening } from '@/context/ScreeningContext';
import {
  CycleInsight,
  PeriodEntry,
  computeInsights,
  loadPeriodEntries,
} from '@/services/periodTracker';
import {
  ChatMessage,
  INITIAL_MESSAGES,
  INITIAL_SUGGESTIONS,
  askSakhiAI,
} from '@/services/sakhi';
import { MaxContentWidth, MinTouchTarget, Radii, Spacing } from '@/constants/theme';

export default function SakhiScreen() {
  const theme = useTheme();
  const { user, result, patientData } = useScreening();
  const scrollViewRef = useRef<any>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [periodEntries, setPeriodEntries] = useState<PeriodEntry[]>([]);
  const [cycleInsights, setCycleInsights] = useState<CycleInsight>(() => computeInsights([]));

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadPeriodEntries().then((entries) => {
        if (active) {
          setPeriodEntries(entries);
          setCycleInsights(computeInsights(entries));
        }
      });
      return () => {
        active = false;
      };
    }, [])
  );

  // Active suggestions from latest message or initial
  const activeSuggestions =
    messages[messages.length - 1]?.suggestions || INITIAL_SUGGESTIONS;

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text,
      timestamp: Date.now(),
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInputText('');
    setIsTyping(true);

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      const response = await askSakhiAI(text, nextMessages, {
        userName: user?.name,
        prediction: result?.prediction,
        confidence: result?.confidence,
        pcosProb: result?.probabilities?.pcos,
        normalProb: result?.probabilities?.normal,
        age: patientData?.age,
        weight: patientData?.weight,
        symptoms: patientData?.symptoms,
        cycleInsights,
        recentPeriods: periodEntries.slice(0, 5),
      });

      const sakhiMessage: ChatMessage = {
        id: `sakhi_${Date.now()}`,
        sender: 'sakhi',
        text: response.reply,
        timestamp: Date.now(),
        suggestions: response.suggestions,
        source: response.source,
      };

      setMessages((prev) => [...prev, sakhiMessage]);
    } finally {
      setIsTyping(false);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handleResetChat = () => {
    setMessages(INITIAL_MESSAGES);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.container}>
        {/* Top Companion Header Bar */}
        <View
          style={[
            styles.headerBar,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.headerLeft}>
            <View style={[styles.avatarCircle, { backgroundColor: theme.primaryLight }]}>
              <LinearGradient
                colors={['#8B5CF6', '#EC4899']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.avatarGradient}
              >
                <Ionicons name="sparkles" size={18} color="#FFFFFF" />
              </LinearGradient>
            </View>
            <View>
              <Text style={[styles.companionName, { color: theme.text }]}>
                Sakhi (सखी)
              </Text>
              <View style={styles.statusRow}>
                <View style={[styles.onlineDot, { backgroundColor: theme.success }]} />
                <Text style={[styles.statusText, { color: theme.textSecondary }]}>
                  Your PCOS Health Companion • Always Here
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleResetChat}
            style={[styles.resetButton, { borderColor: theme.border }]}
            accessibilityRole="button"
            accessibilityLabel="Reset conversation"
          >
            <Ionicons name="refresh-outline" size={16} color={theme.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Synced Records Context Banner */}
        {(result || cycleInsights.totalCycles > 0 || user) && (
          <View
            style={[
              styles.contextNotice,
              { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
            ]}
          >
            <Ionicons name="document-text-outline" size={14} color={theme.primary} />
            <Text style={[styles.contextText, { color: theme.textSecondary }]}>
              Synced records{user ? ` (${user.name})` : ''}:{' '}
              <Text style={{ fontWeight: '700', color: theme.text }}>
                {result ? `${result.prediction} (${result.confidence.toFixed(1)}%)` : 'No scan yet'}
              </Text>
              {' • '}
              <Text style={{ fontWeight: '700', color: theme.text }}>
                {cycleInsights.totalCycles} cycle(s)
              </Text>
              . Ask Sakhi about your reports!
            </Text>
          </View>
        )}

        {/* Messages Scroll Area */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesScroll}
          contentContainerStyle={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((item) => {
            const isUser = item.sender === 'user';
            return (
              <View
                key={item.id}
                style={[
                  styles.messageRow,
                  isUser ? styles.userRow : styles.sakhiRow,
                ]}
              >
                {!isUser && (
                  <View style={[styles.botAvatarMini, { backgroundColor: theme.primaryLight }]}>
                    <Ionicons name="sparkles" size={12} color={theme.primary} />
                  </View>
                )}

                {isUser ? (
                  <LinearGradient
                    colors={['#8B5CF6', '#EC4899']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.userBubble}
                  >
                    <Text style={styles.userText}>{item.text}</Text>
                  </LinearGradient>
                ) : (
                  <View
                    style={[
                      styles.sakhiBubble,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.sakhiText, { color: theme.text }]}>
                      {item.text}
                    </Text>
                  </View>
                )}
              </View>
            );
          })}

          {/* Typing Indicator */}
          {isTyping && (
            <View style={[styles.messageRow, styles.sakhiRow]}>
              <View style={[styles.botAvatarMini, { backgroundColor: theme.primaryLight }]}>
                <Ionicons name="sparkles" size={12} color={theme.primary} />
              </View>
              <View
                style={[
                  styles.typingBubble,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <ActivityIndicator size="small" color={theme.primary} />
                <Text style={[styles.typingText, { color: theme.textSecondary }]}>
                  Sakhi is writing...
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Suggestion Chips */}
        {activeSuggestions && activeSuggestions.length > 0 && (
          <View style={styles.suggestionsWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestionsContainer}
            >
              {activeSuggestions.map((suggestion, index) => (
                <TouchableOpacity
                  key={`sug_${index}`}
                  onPress={() => handleSendMessage(suggestion)}
                  disabled={isTyping}
                  style={[
                    styles.suggestionChip,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                  accessibilityRole="button"
                >
                  <Ionicons name="help-circle-outline" size={13} color={theme.primary} style={{ marginRight: 4 }} />
                  <Text style={[styles.suggestionText, { color: theme.text }]}>
                    {suggestion}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Chat Input Bar */}
        <View
          style={[
            styles.inputBar,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Ask Sakhi about diet, symptoms, ultrasound..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.textInput,
              { backgroundColor: theme.surfaceSubtle, color: theme.text, borderColor: theme.border },
            ]}
            returnKeyType="send"
            onSubmitEditing={() => handleSendMessage()}
            editable={!isTyping}
          />

          <TouchableOpacity
            onPress={() => handleSendMessage()}
            disabled={!inputText.trim() || isTyping}
            style={[
              styles.sendButton,
              inputText.trim() && !isTyping
                ? { backgroundColor: theme.primary }
                : { backgroundColor: theme.border },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Send message to Sakhi"
          >
            <Ionicons
              name="send"
              size={18}
              color={inputText.trim() && !isTyping ? '#FFFFFF' : theme.textMuted}
            />
          </TouchableOpacity>
        </View>

        {/* Non-Diagnostic Footer Disclaimer */}
        <View style={styles.disclaimerBar}>
          <Text style={[styles.disclaimerText, { color: theme.textMuted }]}>
            Sakhi is an educational health companion, not a replacement for clinical diagnosis.
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  headerBar: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  companionName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
  },
  resetButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contextNotice: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  contextText: {
    fontSize: 12,
    flex: 1,
  },
  messagesScroll: {
    flex: 1,
    width: '100%',
  },
  messagesContainer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginVertical: 2,
  },
  userRow: {
    justifyContent: 'flex-end',
  },
  sakhiRow: {
    justifyContent: 'flex-start',
  },
  botAvatarMini: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  userBubble: {
    maxWidth: '82%',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radii.lg,
    borderBottomRightRadius: 4,
    shadowColor: '#EC4899',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  sakhiBubble: {
    maxWidth: '85%',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radii.lg,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  sakhiText: {
    fontSize: 14,
    lineHeight: 21,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  typingText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  suggestionsWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingVertical: 6,
  },
  suggestionsContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
    borderWidth: 1,
    minHeight: 34,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  inputBar: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    borderTopWidth: 1,
  },
  textInput: {
    flex: 1,
    minHeight: MinTouchTarget,
    borderRadius: Radii.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    fontSize: 14,
  },
  sendButton: {
    width: MinTouchTarget,
    height: MinTouchTarget,
    borderRadius: MinTouchTarget / 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disclaimerBar: {
    paddingVertical: 4,
    paddingHorizontal: Spacing.lg,
  },
  disclaimerText: {
    fontSize: 11,
    textAlign: 'center',
  },
});
