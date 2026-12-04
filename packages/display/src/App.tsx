import { useEffect, useState, useSyncExternalStore } from "react";
import QRCode from "react-qr-code";
import {
  gameCatalog,
  gameReducer,
  initialState,
  quizQuestions,
  type ConsoleGameState,
  type GameAction,
  type GameId,
} from "@my-game/shared";
import {
  RelayDisplayHost,
  RelayError,
  type RelayDisplayStatus,
} from "@couch-kit/display";

const RELAY_URL =
  import.meta.env.VITE_RELAY_URL ??
  "wss://couch-kit-relay.faluciano.workers.dev";

const CONTROLLER_URL = import.meta.env.VITE_CONTROLLER_URL ?? "";

const colors = {
  bg: "#080a0f",
  panel: "#11151e",
  card: "#191f2b",
  gold: "#d9b45b",
  text: "#f5f5f5",
  muted: "#929aaa",
  border: "#293244",
};

const buttonStyle = (secondary = false): React.CSSProperties => ({
  border: secondary ? `1px solid ${colors.border}` : "none",
  borderRadius: 14,
  padding: "14px 22px",
  background: secondary ? colors.card : colors.gold,
  color: secondary ? colors.text : "#111",
  fontSize: 17,
  fontWeight: 800,
  cursor: "pointer",
  minWidth: 150,
});

function describeError(error: Error): string {
  if (error instanceof RelayError) {
    switch (error.code) {
      case "SERVER_BUSY":
        return "السيرفر مشغول. حاول مجدداً.";
      case "RATE_LIMITED":
        return "تم إرسال رسائل كثيرة وأُغلقت الغرفة.";
      default:
        return error.message;
    }
  }
  return error.message || "انقطع الاتصال بالسيرفر.";
}

export default function App() {
  const [session, setSession] = useState(0);
  return <Display key={session} onNewRoom={() => setSession(n => n + 1)} />;
}

function Display({ onNewRoom }: { onNewRoom: () => void }) {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [status, setStatus] = useState<RelayDisplayStatus>("connecting");
  const [lastError, setLastError] = useState<string | null>(null);

  const [display] = useState(
    () =>
      new RelayDisplayHost<ConsoleGameState, GameAction>({
        url: RELAY_URL,
        onRoomCode: setRoomId,
        onStatusChange: setStatus,
        onError: error => {
          console.error("[LAMRABTI CONSOLE]", error);
          setLastError(describeError(error));
        },
        reducer: gameReducer,
        initialState,
      }),
  );

  useEffect(() => () => display.stop(), [display]);

  const state = useSyncExternalStore(display.subscribe, display.getState);
  const players = Object.values(state.players).filter(p => p.connected);
  const activeGame = gameCatalog.find(g => g.id === state.activeGameId);

  const joinUrl =
    CONTROLLER_URL && roomId
      ? `${CONTROLLER_URL}${CONTROLLER_URL.includes("?") ? "&" : "?"}room=${roomId}`
      : null;

  const startGame = (gameId: GameId) => {
    display.dispatch({ type: "HOST_START_GAME", gameId });
  };

  const hostAction = (type:
    | "HOST_NEXT_ROUND"
    | "HOST_NEXT_QUESTION"
    | "HOST_RESTART_GAME"
    | "HOST_BACK_TO_LIBRARY"
  ) => {
    display.dispatch({ type } as GameAction);
  };

  const panel: React.CSSProperties = {
    background: colors.panel,
    border: `1px solid ${colors.border}`,
    borderRadius: 20,
    padding: 24,
  };

  const heading: React.CSSProperties = {
    fontSize: "clamp(28px, 4vw, 44px)",
    fontWeight: 900,
    margin: "8px 0",
  };

  const muted: React.CSSProperties = {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 1.8,
  };

  const eyebrow: React.CSSProperties = {
    color: colors.gold,
    fontWeight: 800,
    fontSize: 14,
    letterSpacing: 2,
  };

  const connectedCount = players.length;

  return (
    <main
      dir="rtl"
      style={{
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: "24px clamp(14px, 3vw, 42px)",
        background: colors.bg,
        color: colors.text,
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <style>{`
        * { box-sizing: border-box; }
        button { transition: .15s ease; }
        button:hover { filter: brightness(1.15); transform: translateY(-2px); }
        button:focus-visible { outline: 3px solid #fff; outline-offset: 4px; }
        .game-card:hover { border-color: #d9b45b !important; transform: translateY(-4px); }
        .game-card:focus-visible { outline: 3px solid #d9b45b; outline-offset: 4px; }
        @media(max-width: 800px) {
          .main-layout { grid-template-columns: 1fr !important; }
          .game-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      <header style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 16,
        marginBottom: 26,
      }}>
        <div>
          <div style={{
            fontSize: 24,
            fontWeight: 950,
            letterSpacing: 2,
            direction: "ltr",
            textAlign: "right",
          }}>
            LAMRABTI <span style={{ color: colors.gold }}>CONSOLE</span>
          </div>
          <div style={{ color: colors.muted, marginTop: 4 }}>
            منصّة الألعاب الجماعية
          </div>
        </div>

        <div style={{
          background: colors.panel,
          border: `1px solid ${colors.border}`,
          borderRadius: 30,
          padding: "10px 18px",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}>
          <span style={{
            width: 9,
            height: 9,
            borderRadius: 20,
            background: status === "connected" ? "#45d483" : "#e5b94f",
          }} />
          <span>{connectedCount} لاعب متصل</span>
        </div>
      </header>

      {status === "reconnecting" && (
        <div style={{
          ...panel,
          marginBottom: 18,
          color: "#f5c451",
          textAlign: "center",
        }}>
          الاتصال انقطع مؤقتاً. جارٍ إعادة الاتصال...
        </div>
      )}

      {status === "closed" ? (
        <section style={{ ...panel, maxWidth: 600, margin: "80px auto", textAlign: "center" }}>
          <h2>تعذّر الاتصال بالغرفة</h2>
          <p style={muted}>{lastError ?? "تحقق من اتصال الشبكة."}</p>
          <button style={buttonStyle()} onClick={onNewRoom}>
            {roomId ? "إنشاء غرفة جديدة" : "إعادة المحاولة"}
          </button>
        </section>
      ) : (
        <div
          className="main-layout"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) 300px",
            gap: 20,
            alignItems: "start",
          }}
        >
          <section style={{ ...panel, minHeight: 540 }}>
            {!activeGame ? (
              <>
                <div style={eyebrow}>مكتبة الألعاب</div>
                <h1 style={heading}>اختر لعبتك التالية</h1>
                <p style={muted}>
                  اختر لعبة من التلفاز. سينضم أصدقاؤك من هواتفهم ويتحكمون باللعبة مباشرة.
                </p>

                <div
                  className="game-grid"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: 16,
                    marginTop: 28,
                  }}
                >
                  {gameCatalog.map((game, index) => (
                    <button
                      key={game.id}
                      className="game-card"
                      autoFocus={index === 0}
                      onClick={() => startGame(game.id)}
                      style={{
                        textAlign: "right",
                        padding: 24,
                        borderRadius: 18,
                        border: `1px solid ${colors.border}`,
                        background: colors.card,
                        color: colors.text,
                        cursor: "pointer",
                        minHeight: 230,
                      }}
                    >
                      <div style={{ fontSize: 44 }}>{game.icon}</div>
                      <div style={{ color: colors.gold, fontSize: 13, marginTop: 12 }}>
                        {game.category}
                      </div>
                      <div style={{ fontSize: 25, fontWeight: 900, marginTop: 5 }}>
                        {game.title}
                      </div>
                      <div style={{ ...muted, marginTop: 7 }}>
                        {game.subtitle}
                      </div>
                      <div style={{ marginTop: 18, fontWeight: 800, color: colors.gold }}>
                        ابدأ اللعبة ←
                      </div>
                    </button>
                  ))}
                </div>
              </>
            ) : activeGame.id === "reaction" ? (
              <div style={{ textAlign: "center", padding: "24px 8px" }}>
                <div style={eyebrow}>لعبة السرعة</div>
                <h1 style={heading}>{activeGame.title}</h1>
                <div style={{ color: colors.gold, fontSize: 18, marginTop: 10 }}>
                  الجولة {state.round}
                </div>

                {state.reactionWinnerId ? (
                  <div style={{
                    ...panel,
                    background: "#1b2a24",
                    margin: "30px auto",
                    maxWidth: 500,
                  }}>
                    <div style={{ fontSize: 18, color: "#75dba1" }}>
                      الفائز بهذه الجولة
                    </div>
                    <div style={{ fontSize: 38, fontWeight: 950, margin: 12 }}>
                      {state.players[state.reactionWinnerId]?.name ?? "لاعب"}
                    </div>
                    <div style={{ color: colors.gold }}>+1 نقطة</div>
                  </div>
                ) : (
                  <div style={{
                    ...panel,
                    margin: "30px auto",
                    maxWidth: 500,
                    padding: 40,
                  }}>
                    <div style={{ fontSize: 70 }}>⚡</div>
                    <div style={{ fontSize: 34, fontWeight: 900 }}>استعد!</div>
                    <p style={muted}>
                      أول لاعب يضغط على الزر في هاتفه يفوز بالجولة.
                    </p>
                    <div style={{ color: colors.gold, marginTop: 12 }}>
                      بانتظار ضغطات اللاعبين...
                    </div>
                  </div>
                )}

                <div style={{
                  display: "flex",
                  justifyContent: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  marginTop: 24,
                }}>
                  {state.gamePhase === "round-complete" && (
                    <button
                      style={buttonStyle()}
                      onClick={() => hostAction("HOST_NEXT_ROUND")}
                    >
                      الجولة التالية
                    </button>
                  )}
                  <button
                    style={buttonStyle(true)}
                    onClick={() => hostAction("HOST_BACK_TO_LIBRARY")}
                  >
                    العودة إلى المكتبة
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "20px 8px" }}>
                <div style={eyebrow}>لعبة الأسئلة</div>
                <h1 style={heading}>{activeGame.title}</h1>

                {state.gamePhase === "finished" ? (
                  <>
                    <div style={{
                      ...panel,
                      maxWidth: 550,
                      margin: "25px auto",
                    }}>
                      <div style={{ fontSize: 35 }}>🏆</div>
                      <h2>النتائج النهائية</h2>
                      {players
                        .slice()
                        .sort((a, b) =>
                          (state.scores[b.id] ?? 0) - (state.scores[a.id] ?? 0)
                        )
                        .map(player => (
                          <div
                            key={player.id}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              padding: 12,
                              borderBottom: `1px solid ${colors.border}`,
                              fontSize: 18,
                            }}
                          >
                            <span>{player.avatar ?? "🙂"} {player.name}</span>
                            <strong style={{ color: colors.gold }}>
                              {state.scores[player.id] ?? 0} نقطة
                            </strong>
                          </div>
                        ))}
                    </div>
                    <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
                      <button
                        style={buttonStyle()}
                        onClick={() => hostAction("HOST_RESTART_GAME")}
                      >
                        إعادة اللعبة
                      </button>
                      <button
                        style={buttonStyle(true)}
                        onClick={() => hostAction("HOST_BACK_TO_LIBRARY")}
                      >
                        المكتبة
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ color: colors.gold, fontSize: 18, margin: "15px 0" }}>
                      السؤال {state.quizIndex + 1} من {quizQuestions.length}
                    </div>
                    <div style={{
                      ...panel,
                      maxWidth: 650,
                      margin: "20px auto",
                      padding: 30,
                    }}>
                      <div style={{ fontSize: 25, fontWeight: 850, lineHeight: 1.7 }}>
                        {quizQuestions[state.quizIndex]?.question}
                      </div>
                      <div style={{ color: colors.muted, marginTop: 20 }}>
                        {Object.keys(state.quizAnswers).length} من {connectedCount} أجابوا
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
                      <button
                        style={buttonStyle()}
                        disabled={connectedCount === 0}
                        onClick={() => hostAction("HOST_NEXT_QUESTION")}
                      >
                        {state.quizIndex + 1 >= quizQuestions.length
                          ? "عرض النتائج"
                          : "السؤال التالي"}
                      </button>
                      <button
                        style={buttonStyle(true)}
                        onClick={() => hostAction("HOST_RESTART_GAME")}
                      >
                        إعادة اللعبة
                      </button>
                      <button
                        style={buttonStyle(true)}
                        onClick={() => hostAction("HOST_BACK_TO_LIBRARY")}
                      >
                        العودة للمكتبة
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>

          <aside style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <section style={{ ...panel, textAlign: "center" }}>
              <div style={{ fontWeight: 900, fontSize: 19 }}>انضم من هاتفك</div>
              <p style={muted}>امسح الرمز أو أدخل رمز الغرفة</p>

              {joinUrl && (
                <div style={{
                  background: "#fff",
                  padding: 12,
                  borderRadius: 12,
                  display: "inline-block",
                  margin: "8px 0",
                }}>
                  <QRCode value={joinUrl} size={170} />
                </div>
              )}

              <div style={{ color: colors.muted, marginTop: 12, fontSize: 14 }}>
                {!roomId ? "جارٍ إنشاء الغرفة..." : "رمز الغرفة"}
              </div>
              <div style={{
                fontSize: 42,
                fontWeight: 950,
                letterSpacing: 5,
                color: colors.gold,
                direction: "ltr",
                margin: "8px 0",
              }}>
                {roomId ?? "······"}
              </div>

              {joinUrl && (
                <div style={{ fontSize: 11, color: colors.muted, overflowWrap: "anywhere" }}>
                  {joinUrl}
                </div>
              )}
            </section>

            <section style={panel}>
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 16,
              }}>
                <strong style={{ fontSize: 19 }}>اللاعبون</strong>
                <span style={{ color: colors.gold }}>{connectedCount}</span>
              </div>

              {players.length === 0 ? (
                <p style={muted}>بانتظار أول لاعب...</p>
              ) : (
                players.map(player => (
                  <div
                    key={player.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "11px 0",
                      borderBottom: `1px solid ${colors.border}`,
                    }}
                  >
                    <span style={{ fontSize: 23 }}>{player.avatar ?? "🙂"}</span>
                    <span style={{ flex: 1, fontWeight: 700 }}>{player.name}</span>
                    <strong style={{ color: colors.gold }}>
                      {state.scores[player.id] ?? 0}
                    </strong>
                  </div>
                ))
              )}
            </section>

            <section style={{
              ...panel,
              textAlign: "center",
              background: "#171b25",
            }}>
              <div style={{ color: colors.muted, fontSize: 13 }}>مجموع النقاط</div>
              <div style={{ color: colors.gold, fontSize: 34, fontWeight: 950 }}>
                {Object.values(state.scores).reduce((total, score) => total + score, 0)}
              </div>
            </section>
          </aside>
        </div>
      )}

      <footer style={{
        textAlign: "center",
        color: "#667080",
        fontSize: 12,
        marginTop: 24,
        direction: "ltr",
      }}>
        LAMRABTI CONSOLE • LOCAL PARTY GAMING
      </footer>
    </main>
  );
}
