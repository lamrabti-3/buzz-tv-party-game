import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  GameHostProvider,
  useExtractAssets,
  useGameHost,
} from "@couch-kit/host";
import QRCode from "react-native-qrcode-svg";
import manifest from "./src/www-manifest.json";
import {
  authorizePlayerAction,
  gameCatalog,
  gameReducer,
  initialState,
  quizQuestions,
  type ConsoleGameState,
  type GameAction,
  type GameId,
} from "@my-game/shared";

function ActionButton({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.actionButton,
        secondary && styles.actionButtonSecondary,
        pressed && styles.pressedButton,
        disabled && styles.disabledButton,
      ]}
    >
      <Text style={[styles.actionButtonText, secondary && styles.secondaryText]}>
        {label}
      </Text>
    </Pressable>
  );
}

function GameScreen() {
  const {
    state,
    dispatch,
    serverUrl,
    serverError,
    wsError,
  } = useGameHost<ConsoleGameState, GameAction>();

  const clientUrl = serverUrl ? `${serverUrl}/index` : null;
  const connectedPlayers = Object.values(state.players).filter(
    (player) => player.connected,
  );
  const activeGame = gameCatalog.find((game) => game.id === state.activeGameId);
  const winnerName = state.reactionWinnerId
    ? state.players[state.reactionWinnerId]?.name ?? "لاعب"
    : null;

  useEffect(() => {
    if (!__DEV__) return;
    console.log("[LAMRABTI CONSOLE] controller URL:", clientUrl ?? "starting");
    if (serverError) console.warn("[LAMRABTI CONSOLE] HTTP server:", serverError.message);
    if (wsError) console.warn("[LAMRABTI CONSOLE] WebSocket server:", wsError.message);
  }, [clientUrl, serverError, wsError]);

  const startupError = serverError ?? wsError;
  if (startupError) {
    return (
      <View style={styles.errorScreen}>
        <Text style={styles.brand}>LAMRABTI CONSOLE</Text>
        <Text style={styles.errorTitle}>تعذّر تشغيل خادم اللعب</Text>
        <Text style={styles.errorText}>{startupError.message}</Text>
        <Text style={styles.muted}>تحقق من اتصال التلفاز بالشبكة ثم أعد تشغيل التطبيق.</Text>
      </View>
    );
  }

  const startGame = (gameId: GameId) => {
    dispatch({ type: "HOST_START_GAME", gameId });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>LAMRABTI CONSOLE</Text>
          <Text style={styles.brandArabic}>منصّة ألعاب جماعية</Text>
        </View>
        <View style={styles.playerPill}>
          <View style={styles.onlineDot} />
          <Text style={styles.playerPillText}>{connectedPlayers.length} متصل</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.mainPanel}>
          {!activeGame ? (
            <ScrollView contentContainerStyle={styles.libraryContent}>
              <Text style={styles.eyebrow}>مكتبة الألعاب</Text>
              <Text style={styles.heading}>اختر لعبتك التالية</Text>
              <Text style={styles.description}>
                اختر لعبة بالريموت. سينضم أصدقاؤك من هواتفهم بمسح رمز QR.
              </Text>
              <View style={styles.gameGrid}>
                {gameCatalog.map((game, index) => (
                  <Pressable
                    key={game.id}
                    onPress={() => startGame(game.id)}
                    hasTVPreferredFocus={index === 0}
                    style={({ pressed }) => [
                      styles.gameCard,
                      pressed && styles.pressedButton,
                    ]}
                  >
                    <Text style={styles.gameIcon}>{game.icon}</Text>
                    <Text style={styles.gameCategory}>{game.category}</Text>
                    <Text style={styles.gameTitle}>{game.title}</Text>
                    <Text style={styles.gameSubtitle}>{game.subtitle}</Text>
                    <Text style={styles.gamePlayers}>{game.players}</Text>
                    <Text style={styles.playLabel}>ابدأ اللعبة ←</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.libraryFootnote}>
                يمكن إضافة ألعاب جديدة من مجلدات الألعاب في المشروع.
              </Text>
            </ScrollView>
          ) : activeGame.id === "reaction" ? (
            <View style={styles.gameStage}>
              <Text style={styles.eyebrow}>لعبة السرعة</Text>
              <Text style={styles.heading}>{activeGame.title}</Text>
              <Text style={styles.roundText}>الجولة {state.round}</Text>
              {winnerName ? (
                <View style={styles.winnerBox}>
                  <Text style={styles.winnerCaption}>الفائز بهذه الجولة</Text>
                  <Text style={styles.winnerName}>{winnerName}</Text>
                  <Text style={styles.winnerCaption}>+1 نقطة</Text>
                </View>
              ) : (
                <View style={styles.waitingBox}>
                  <Text style={styles.waitingIcon}>⚡</Text>
                  <Text style={styles.waitingTitle}>استعد!</Text>
                  <Text style={styles.description}>أول لاعب يضغط على الزر في هاتفه يفوز.</Text>
                </View>
              )}
              <View style={styles.hostControls}>
                {state.gamePhase === "round-complete" && (
                  <ActionButton
                    label="الجولة التالية"
                    onPress={() => dispatch({ type: "HOST_NEXT_ROUND" })}
                  />
                )}
                <ActionButton
                  label="العودة إلى المكتبة"
                  secondary
                  onPress={() => dispatch({ type: "HOST_BACK_TO_LIBRARY" })}
                />
              </View>
            </View>
          ) : (
            <View style={styles.gameStage}>
              <Text style={styles.eyebrow}>لعبة الأسئلة</Text>
              <Text style={styles.heading}>{activeGame.title}</Text>
              {state.gamePhase === "finished" ? (
                <View style={styles.winnerBox}>
                  <Text style={styles.winnerCaption}>انتهت الأسئلة</Text>
                  <Text style={styles.winnerName}>النتائج النهائية</Text>
                  {connectedPlayers
                    .slice()
                    .sort((a, b) => (state.scores[b.id] ?? 0) - (state.scores[a.id] ?? 0))
                    .map((player) => (
                      <Text key={player.id} style={styles.scoreLine}>
                        {player.name} — {state.scores[player.id] ?? 0} نقطة
                      </Text>
                    ))}
                </View>
              ) : (
                <>
                  <Text style={styles.roundText}>
                    السؤال {state.quizIndex + 1} من {quizQuestions.length}
                  </Text>
                  <View style={styles.questionCard}>
                    <Text style={styles.questionText}>
                      {quizQuestions[state.quizIndex]?.question}
                    </Text>
                    <Text style={styles.answerCount}>
                      {Object.keys(state.quizAnswers).length} / {connectedPlayers.length} أجابوا
                    </Text>
                  </View>
                  <View style={styles.hostControls}>
                    <ActionButton
                      label={state.quizIndex + 1 >= quizQuestions.length ? "عرض النتائج" : "السؤال التالي"}
                      onPress={() => dispatch({ type: "HOST_NEXT_QUESTION" })}
                      disabled={connectedPlayers.length === 0}
                    />
                    <ActionButton
                      label="إعادة اللعبة"
                      secondary
                      onPress={() => dispatch({ type: "HOST_RESTART_GAME" })}
                    />
                    <ActionButton
                      label="العودة إلى المكتبة"
                      secondary
                      onPress={() => dispatch({ type: "HOST_BACK_TO_LIBRARY" })}
                    />
                  </View>
                </>
              )}
              {state.gamePhase === "finished" && (
                <View style={styles.hostControls}>
                  <ActionButton
                    label="إعادة اللعبة"
                    onPress={() => dispatch({ type: "HOST_RESTART_GAME" })}
                  />
                  <ActionButton
                    label="العودة إلى المكتبة"
                    secondary
                    onPress={() => dispatch({ type: "HOST_BACK_TO_LIBRARY" })}
                  />
                </View>
              )}
            </View>
          )}
        </View>

        <View style={styles.sidePanel}>
          <Text style={styles.sideTitle}>انضم من هاتفك</Text>
          <Text style={styles.sideHint}>امسح الرمز بكاميرا الهاتف</Text>
          <View style={styles.qrFrame}>
            {clientUrl ? (
              <QRCode value={clientUrl} size={176} color="#08090C" backgroundColor="#FFFFFF" />
            ) : (
              <View style={styles.qrPlaceholder}>
                <ActivityIndicator size="large" color="#D9B45B" />
              </View>
            )}
          </View>
          <Text style={styles.urlText}>{clientUrl ?? "جارٍ تشغيل الخادم المحلي..."}</Text>
          <View style={styles.divider} />
          <Text style={styles.sideTitle}>اللاعبون</Text>
          {connectedPlayers.length === 0 ? (
            <Text style={styles.sideHint}>بانتظار أول لاعب...</Text>
          ) : (
            connectedPlayers.map((player) => (
              <View key={player.id} style={styles.playerRow}>
                <Text style={styles.playerAvatar}>{player.avatar ?? "🙂"}</Text>
                <Text style={styles.playerName}>{player.name}</Text>
                <Text style={styles.playerScore}>{state.scores[player.id] ?? 0}</Text>
              </View>
            ))
          )}
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>LOCAL PLAY • NO ACCOUNT • NO SUBSCRIPTION</Text>
        <Text style={styles.footerText}>LAMRABTI / 01</Text>
      </View>
    </View>
  );
}

export default function App() {
  const { staticDir, loading, error } = useExtractAssets(manifest);

  if (loading) {
    return (
      <View style={styles.errorScreen}>
        <ActivityIndicator size="large" color="#D9B45B" />
        <Text style={styles.muted}>جارٍ تجهيز ملفات الألعاب...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorScreen}>
        <Text style={styles.errorTitle}>تعذّر تجهيز ملفات الألعاب</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <GameHostProvider
      config={{
        reducer: gameReducer,
        initialState,
        staticDir,
        debug: __DEV__,
        authorizeAction: authorizePlayerAction,
        maxMessageBytes: 32 * 1024,
      }}
    >
      <GameScreen />
    </GameHostProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#08090C", paddingHorizontal: 34, paddingTop: 24, paddingBottom: 16 },
  topBar: { minHeight: 58, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#25262B", paddingBottom: 12 },
  brand: { color: "#D9B45B", fontSize: 19, fontWeight: "900", letterSpacing: 2 },
  brandArabic: { color: "#92939A", fontSize: 13, marginTop: 3, writingDirection: "rtl" },
  playerPill: { flexDirection: "row", alignItems: "center", backgroundColor: "#17191F", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  onlineDot: { width: 8, height: 8, borderRadius: 5, backgroundColor: "#55D69E", marginRight: 8 },
  playerPillText: { color: "#E8E8EA", fontSize: 13, writingDirection: "rtl" },
  content: { flex: 1, flexDirection: "row", paddingTop: 20, paddingBottom: 12 },
  mainPanel: { flex: 1, backgroundColor: "#101116", borderRadius: 18, borderWidth: 1, borderColor: "#24252B", marginRight: 20, overflow: "hidden" },
  libraryContent: { padding: 26, alignItems: "flex-start" },
  eyebrow: { color: "#D9B45B", fontSize: 14, fontWeight: "800", marginBottom: 8, writingDirection: "rtl" },
  heading: { color: "#F4F4F5", fontSize: 31, fontWeight: "900", marginBottom: 8, writingDirection: "rtl", textAlign: "right" },
  description: { color: "#A5A6AD", fontSize: 15, lineHeight: 23, writingDirection: "rtl", textAlign: "right", maxWidth: 650 },
  gameGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 26 },
  gameCard: { width: 230, minHeight: 228, backgroundColor: "#181A21", borderWidth: 1, borderColor: "#2A2C34", borderRadius: 16, padding: 18, marginRight: 16, marginBottom: 16 },
  gameCardFocused: { borderColor: "#D9B45B", borderWidth: 3, backgroundColor: "#222127", transform: [{ scale: 1.03 }] },
  gameIcon: { fontSize: 36, marginBottom: 8 },
  gameCategory: { color: "#D9B45B", fontSize: 11, fontWeight: "800", marginBottom: 7, writingDirection: "rtl" },
  gameTitle: { color: "#FFFFFF", fontSize: 21, fontWeight: "900", writingDirection: "rtl", textAlign: "right" },
  gameSubtitle: { color: "#A5A6AD", fontSize: 13, marginTop: 5, writingDirection: "rtl", textAlign: "right" },
  gamePlayers: { color: "#777982", fontSize: 12, marginTop: 13, writingDirection: "rtl" },
  playLabel: { color: "#D9B45B", fontSize: 13, fontWeight: "800", marginTop: 12, writingDirection: "rtl", textAlign: "right" },
  libraryFootnote: { color: "#777982", fontSize: 12, marginTop: 8, writingDirection: "rtl" },
  sidePanel: { width: 278, backgroundColor: "#121319", borderRadius: 18, borderWidth: 1, borderColor: "#292A31", padding: 18, alignItems: "center" },
  sideTitle: { color: "#F4F4F5", fontSize: 18, fontWeight: "800", writingDirection: "rtl", marginBottom: 5 },
  sideHint: { color: "#92939A", fontSize: 12, writingDirection: "rtl", marginBottom: 14, textAlign: "center" },
  qrFrame: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 10, minWidth: 196, minHeight: 196, alignItems: "center", justifyContent: "center" },
  qrPlaceholder: { width: 176, height: 176, alignItems: "center", justifyContent: "center" },
  urlText: { color: "#777982", fontSize: 10, textAlign: "center", marginTop: 10 },
  divider: { height: 1, backgroundColor: "#2A2C34", width: "100%", marginVertical: 16 },
  playerRow: { width: "100%", flexDirection: "row", alignItems: "center", backgroundColor: "#1B1D24", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, marginTop: 6 },
  playerAvatar: { fontSize: 18, marginRight: 8 },
  playerName: { color: "#E8E8EA", fontSize: 13, flex: 1 },
  playerScore: { color: "#D9B45B", fontSize: 13, fontWeight: "800" },
  footer: { minHeight: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  footerText: { color: "#62646D", fontSize: 9, letterSpacing: 1.2 },
  gameStage: { flex: 1, padding: 28, alignItems: "center", justifyContent: "center" },
  roundText: { color: "#D9B45B", fontSize: 17, fontWeight: "800", marginBottom: 18 },
  winnerBox: { width: "80%", backgroundColor: "#202127", borderWidth: 1, borderColor: "#D9B45B", borderRadius: 18, padding: 24, alignItems: "center", marginVertical: 16 },
  winnerCaption: { color: "#B3B4BA", fontSize: 14, writingDirection: "rtl" },
  winnerName: { color: "#D9B45B", fontSize: 36, fontWeight: "900", marginVertical: 10, writingDirection: "rtl" },
  waitingBox: { alignItems: "center", backgroundColor: "#181A21", padding: 28, borderRadius: 18, marginVertical: 16, width: "80%" },
  waitingIcon: { fontSize: 48 },
  waitingTitle: { color: "#FFFFFF", fontSize: 30, fontWeight: "900", marginVertical: 8, writingDirection: "rtl" },
  hostControls: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: 14 },
  actionButton: { backgroundColor: "#D9B45B", paddingHorizontal: 20, paddingVertical: 13, borderRadius: 10, marginHorizontal: 6, marginVertical: 5, minWidth: 150, alignItems: "center" },
  actionButtonSecondary: { backgroundColor: "#252730", borderWidth: 1, borderColor: "#42444E" },
  actionButtonText: { color: "#101116", fontSize: 14, fontWeight: "900", writingDirection: "rtl" },
  secondaryText: { color: "#E6E6E8" },
  focusedButton: { borderColor: "#FFFFFF", borderWidth: 3, transform: [{ scale: 1.04 }] },
  pressedButton: { opacity: 0.78 },
  disabledButton: { opacity: 0.4 },
  questionCard: { width: "88%", backgroundColor: "#191B22", borderRadius: 16, borderWidth: 1, borderColor: "#363842", padding: 22, alignItems: "center", marginVertical: 10 },
  questionText: { color: "#FFFFFF", fontSize: 23, fontWeight: "800", textAlign: "center", writingDirection: "rtl" },
  answerCount: { color: "#D9B45B", fontSize: 13, marginTop: 12, writingDirection: "rtl" },
  scoreLine: { color: "#F4F4F5", fontSize: 18, marginTop: 6, writingDirection: "rtl" },
  errorScreen: { flex: 1, backgroundColor: "#08090C", alignItems: "center", justifyContent: "center", padding: 32 },
  errorTitle: { color: "#FFFFFF", fontSize: 25, fontWeight: "900", marginVertical: 12, writingDirection: "rtl" },
  errorText: { color: "#FCA5A5", fontSize: 15, textAlign: "center" },
  muted: { color: "#92939A", fontSize: 14, marginTop: 16, writingDirection: "rtl" },
});
