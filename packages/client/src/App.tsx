import { useMemo, useState } from "react";
import {
  createAutoTransport,
  useGameClient,
  useRelayRoom,
  type AutoTransport,
} from "@couch-kit/client";
import {
  gameReducer,
  gameCatalog,
  initialState,
  quizQuestions,
  type ConsoleGameState,
  type GameAction,
} from "@my-game/shared";
import { JoinScreen } from "./JoinScreen";

const RELAY_URL =
  (import.meta.env.VITE_RELAY_URL as string | undefined) ??
  "wss://couch-kit-relay.faluciano.workers.dev";
const HOST_WS_URL = import.meta.env.VITE_HOST_WS_URL as string | undefined;

export default function App() {
  const { roomId, setRoomId } = useRelayRoom();
  const [attempt, setAttempt] = useState(0);
  const transport = useMemo(
    () => createAutoTransport({ relayUrl: RELAY_URL, roomId: roomId ?? null, url: HOST_WS_URL }),
    [roomId],
  );

  const join = (code: string) => {
    setRoomId(code);
    setAttempt((value) => value + 1);
  };

  if (transport.kind === "none") {
    return <JoinScreen onJoin={join} />;
  }

  return (
    <Controller
      key={`${transport.connectionKey}#${attempt}`}
      transport={transport}
    />
  );
}

function Controller({
  transport,
}: {
  readonly transport: Exclude<AutoTransport, { kind: "none" }>;
}) {
  const {
    state,
    sendAction,
    status,
    playerId,
    reconnect,
  } = useGameClient<ConsoleGameState, GameAction>({
    reducer: gameReducer,
    initialState,
    createTransport: transport.createTransport,
    connectionKey: transport.connectionKey,
    name: "Player",
    avatar: "🎮",
  });

  const activeGame = gameCatalog.find((game) => game.id === state.activeGameId);
  const myAnswer = playerId ? state.quizAnswers[playerId] : undefined;
  const question = quizQuestions[state.quizIndex];
  const connected = status === "connected";
  const winnerName = state.reactionWinnerId
    ? state.players[state.reactionWinnerId]?.name ?? "لاعب"
    : null;
  const score = playerId ? state.scores[playerId] ?? 0 : 0;

  const send = (action: GameAction) => {
    if (connected) sendAction(action);
  };

  return (
    <main dir="rtl" lang="ar" style={styles.screen}>
      <header style={styles.header}>
        <div>
          <div style={styles.brand}>LAMRABTI CONSOLE</div>
          <div style={styles.brandSub}>يد التحكم الخاصة بك</div>
        </div>
        <div style={{ ...styles.connection, color: connected ? "#55D69E" : "#E7B85A" }}>
          <span style={{ ...styles.dot, background: connected ? "#55D69E" : "#E7B85A" }} />
          {status === "connected" ? "متصل" : status === "connecting" ? "جارٍ الاتصال" : status === "error" ? "مشكلة اتصال" : "غير متصل"}
        </div>
      </header>

      {!connected ? (
        <section style={styles.centerCard}>
          <div style={styles.largeIcon}>⌁</div>
          <h1 style={styles.title}>جارٍ الاتصال بالتلفاز</h1>
          <p style={styles.muted}>تأكد أن الهاتف والتلفاز على شبكة Wi-Fi نفسها.</p>
          {status === "disconnected" && <button style={styles.secondaryButton} onClick={reconnect}>إعادة الاتصال</button>}
        </section>
      ) : !activeGame ? (
        <section style={styles.centerCard}>
          <div style={styles.largeIcon}>📺</div>
          <h1 style={styles.title}>أنت متصل!</h1>
          <p style={styles.muted}>اختر لعبة من شاشة التلفاز، وستظهر أزرار التحكم هنا تلقائياً.</p>
          <div style={styles.scorePill}>نقاطك: {score}</div>
        </section>
      ) : activeGame.id === "reaction" ? (
        <section style={styles.gamePanel}>
          <div style={styles.gameTag}>⚡ لعبة السرعة • الجولة {state.round}</div>
          <h1 style={styles.title}>{activeGame.title}</h1>
          {winnerName ? (
            <div style={styles.resultCard}>
              <div style={styles.largeIcon}>{state.reactionWinnerId === playerId ? "🏆" : "⏱️"}</div>
              <h2 style={styles.resultTitle}>{state.reactionWinnerId === playerId ? "فزت بالجولة!" : `سبقك ${winnerName}`}</h2>
              <p style={styles.muted}>انتظر الجولة التالية على التلفاز.</p>
            </div>
          ) : (
            <>
              <p style={styles.muted}>عندما تكون جاهزاً، اضغط الزر الكبير. أول ضغطة تصل إلى التلفاز تفوز.</p>
              <button
                style={styles.buzzButton}
                onClick={() => send({ type: "PLAYER_TAP" })}
                disabled={!connected || state.gamePhase !== "playing"}
              >
                اضغط الآن
              </button>
              <div style={styles.hint}>اضغط مرة واحدة فقط</div>
            </>
          )}
        </section>
      ) : (
        <section style={styles.gamePanel}>
          <div style={styles.gameTag}>🧠 تحدي المعرفة • السؤال {state.quizIndex + 1}/{quizQuestions.length}</div>
          <h1 style={styles.title}>{activeGame.title}</h1>
          {state.gamePhase === "finished" ? (
            <div style={styles.resultCard}>
              <div style={styles.largeIcon}>🏁</div>
              <h2 style={styles.resultTitle}>انتهت اللعبة</h2>
              <div style={styles.scorePill}>نتيجتك: {score} نقطة</div>
              <p style={styles.muted}>شاهد الترتيب النهائي على شاشة التلفاز.</p>
            </div>
          ) : question ? (
            <>
              <div style={styles.question}>{question.question}</div>
              {myAnswer !== undefined ? (
                <div style={styles.resultCard}>
                  <div style={styles.largeIcon}>{myAnswer === question.correctIndex ? "✅" : "⏳"}</div>
                  <h2 style={styles.resultTitle}>{myAnswer === question.correctIndex ? "إجابة صحيحة!" : "تم تسجيل إجابتك"}</h2>
                  <p style={styles.muted}>انتظر بقية اللاعبين والسؤال التالي.</p>
                </div>
              ) : (
                <div style={styles.options}>
                  {question.options.map((option, index) => (
                    <button
                      key={`${state.quizIndex}-${index}`}
                      style={styles.optionButton}
                      onClick={() => send({ type: "QUIZ_ANSWER", choice: index })}
                      disabled={!connected || state.gamePhase !== "playing"}
                    >
                      <span style={styles.optionIndex}>{index + 1}</span>
                      {option}
                    </button>
                  ))}
                </div>
              )}
              <div style={styles.scorePill}>نقاطك: {score}</div>
            </>
          ) : null}
        </section>
      )}
      <footer style={styles.footer}>اللعب المحلي • لا حساب • لا اشتراك</footer>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  screen: {
    minHeight: "100dvh",
    boxSizing: "border-box",
    background: "radial-gradient(circle at top, #24202a 0%, #0b0c10 46%, #07080b 100%)",
    color: "#F5F5F6",
    padding: "20px 18px 24px",
    fontFamily: "system-ui, sans-serif",
    display: "flex",
    flexDirection: "column",
  },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #292a31", paddingBottom: 14 },
  brand: { color: "#D9B45B", fontSize: 14, fontWeight: 900, letterSpacing: 1.5, direction: "ltr" },
  brandSub: { color: "#92939A", fontSize: 11, marginTop: 3 },
  connection: { display: "flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 700 },
  dot: { display: "inline-block", width: 7, height: 7, borderRadius: 50 },
  centerCard: { width: "100%", maxWidth: 430, alignSelf: "center", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", padding: "30px 8px" },
  gamePanel: { width: "100%", maxWidth: 460, alignSelf: "center", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", padding: "28px 2px" },
  largeIcon: { fontSize: 54, marginBottom: 12 },
  title: { fontSize: 25, lineHeight: 1.3, margin: "8px 0 10px", fontWeight: 900, textAlign: "center" },
  muted: { color: "#A6A7AF", fontSize: 14, lineHeight: 1.7, margin: "7px 0 18px", textAlign: "center" },
  gameTag: { color: "#D9B45B", fontSize: 12, fontWeight: 800, marginBottom: 12 },
  buzzButton: { width: "min(78vw, 290px)", height: "min(78vw, 290px)", maxHeight: 290, borderRadius: 999, border: "8px solid #F8D77B", color: "#17130A", background: "linear-gradient(145deg, #F4D47E, #BD9139)", fontSize: 30, fontWeight: 1000, boxShadow: "0 14px 45px rgba(217,180,91,.2)", touchAction: "manipulation", marginTop: 16 },
  hint: { color: "#777982", fontSize: 12, marginTop: 16 },
  resultCard: { width: "100%", background: "#171820", border: "1px solid #37323A", borderRadius: 18, padding: "24px 18px", display: "flex", flexDirection: "column", alignItems: "center", marginTop: 14 },
  resultTitle: { color: "#F5F5F6", fontSize: 22, margin: "0 0 8px", fontWeight: 900 },
  question: { width: "100%", boxSizing: "border-box", background: "#191A22", border: "1px solid #363842", borderRadius: 16, padding: "22px 16px", fontSize: 21, fontWeight: 850, lineHeight: 1.5, margin: "12px 0 16px" },
  options: { width: "100%", display: "flex", flexDirection: "column", gap: 10 },
  optionButton: { display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "right", border: "1px solid #393A44", borderRadius: 13, padding: "15px 14px", color: "#F2F2F3", background: "#1A1B23", fontSize: 15, fontWeight: 700, minHeight: 56, touchAction: "manipulation" },
  optionIndex: { display: "inline-flex", width: 28, height: 28, borderRadius: 9, flexShrink: 0, justifyContent: "center", alignItems: "center", color: "#19150A", background: "#D9B45B", fontSize: 13, fontWeight: 900 },
  scorePill: { color: "#D9B45B", border: "1px solid #5D4C2C", borderRadius: 30, background: "rgba(217,180,91,.08)", padding: "8px 18px", fontSize: 13, fontWeight: 800, marginTop: 18 },
  secondaryButton: { background: "#262832", color: "white", border: "1px solid #464853", borderRadius: 12, padding: "12px 18px", fontWeight: 800 },
  footer: { color: "#62646D", fontSize: 10, textAlign: "center", letterSpacing: 1, marginTop: "auto", paddingTop: 16 },
};
