import type { IAction, IGameState } from "@couch-kit/core";

/**
 * LAMRABTI CONSOLE game catalog.
 * Add a new game by adding its ID/metadata here, then implement its state,
 * reducer cases and host/controller views in the corresponding packages.
 */
export const gameCatalog = [
  {
    id: "reaction",
    title: "سباق الضغط",
    subtitle: "من الأسرع في الضغط؟",
    description: "اضغط بأسرع ما يمكن. أول لاعب يرسل ضغطته الصحيحة يفوز بالجولة.",
    icon: "⚡",
    players: "2–8 لاعبين",
    category: "سرعة",
  },
  {
    id: "quiz",
    title: "تحدي المعرفة",
    subtitle: "اختبر معلوماتك",
    description: "أجب عن الأسئلة واجمع النقاط قبل بقية اللاعبين.",
    icon: "🧠",
    players: "2–8 لاعبين",
    category: "ثقافة عامة",
  },
  {
    id: "word",
    title: "خمن الكلمة",
    subtitle: "اكتشف الكلمة السرية",
    description: "شاهد التلميحات واكتب الكلمة الصحيحة في هاتفك قبل بقية اللاعبين.",
    icon: "🔤",
    players: "2–8 لاعبين",
    category: "ذكاء",
  },
  {
    id: "impostor",
    title: "اكتشف المتخفي",
    subtitle: "من اللاعب المختلف؟",
    description: "يحصل اللاعبون على كلمات سرية، ويحاول الجميع اكتشاف اللاعب المتخفي.",
    icon: "🕵️",
    players: "3–8 لاعبين",
    category: "غموض",
  },
  {
    id: "truefalse",
    title: "صح أم خطأ",
    subtitle: "اختبر معلوماتك بسرعة",
    description: "اقرأ العبارة على الشاشة واختر صح أو خطأ من هاتفك.",
    icon: "⚖️",
    players: "2–8 لاعبين",
    category: "ثقافة عامة",
  },
  {
    id: "math",
    title: "تحدي الحساب",
    subtitle: "من الأسرع في الحل؟",
    description: "حل مسائل حسابية متدرجة واجمع النقاط قبل انتهاء التحدي.",
    icon: "➗",
    players: "2–8 لاعبين",
    category: "رياضيات",
  },
  {
    id: "mostlikely",
    title: "من الأكثر؟",
    subtitle: "صوّت لأحد اللاعبين",
    description: "أجب عن أسئلة ممتعة بالتصويت للاعب الذي يناسب السؤال.",
    icon: "🗳️",
    players: "3–8 لاعبين",
    category: "اجتماعية",
  },
] as const;

export type GameId = (typeof gameCatalog)[number]["id"];
export type GamePhase = "lobby" | "playing" | "round-complete" | "finished";

export const quizQuestions = [
  {
    question: "ما عاصمة المغرب؟",
    options: ["الدار البيضاء", "الرباط", "مراكش", "فاس"],
    correctIndex: 1,
  },
  {
    question: "كم ضلعاً للمثلث؟",
    options: ["ضلعان", "ثلاثة أضلاع", "أربعة أضلاع", "خمسة أضلاع"],
    correctIndex: 1,
  },
  {
    question: "ما الكوكب المعروف بالكوكب الأحمر؟",
    options: ["الزهرة", "المشتري", "المريخ", "عطارد"],
    correctIndex: 2,
  },
  {
    question: "ما اختصار لغة HTML؟",
    options: [
      "HyperText Markup Language",
      "HighText Machine Language",
      "Home Tool Markup Language",
      "Hyper Transfer Main Link",
    ],
    correctIndex: 0,
  },
  {
    question: "كم دقيقة في الساعة الواحدة؟",
    options: ["30", "45", "60", "90"],
    correctIndex: 2,
  },
] as const;

export interface ConsoleGameState extends IGameState {
  activeGameId: GameId | null;
  gamePhase: GamePhase;
  round: number;
  reactionWinnerId: string | null;
  quizIndex: number;
  quizAnswers: Record<string, number>;
  scores: Record<string, number>;
}

type HostAction =
  | { type: "HOST_START_GAME"; gameId: GameId }
  | { type: "HOST_BACK_TO_LIBRARY" }
  | { type: "HOST_NEXT_ROUND" }
  | { type: "HOST_NEXT_QUESTION" }
  | { type: "HOST_RESTART_GAME" };

type PlayerAction =
  | { type: "PLAYER_TAP" }
  | { type: "QUIZ_ANSWER"; choice: number };

export type GameAction = IAction & (HostAction | PlayerAction);

export const initialState: ConsoleGameState = {
  status: "lobby",
  players: {},
  activeGameId: null,
  gamePhase: "lobby",
  round: 1,
  reactionWinnerId: null,
  quizIndex: 0,
  quizAnswers: {},
  scores: {},
};

function resetGame(state: ConsoleGameState): ConsoleGameState {
  return {
    ...state,
    gamePhase: "lobby",
    round: 1,
    reactionWinnerId: null,
    quizIndex: 0,
    quizAnswers: {},
    scores: {},
  };
}

export const gameReducer = (
  state: ConsoleGameState,
  action: GameAction,
): ConsoleGameState => {
  switch (action.type) {
    case "HOST_START_GAME": {
      const exists = gameCatalog.some((game) => game.id === action.gameId);
      if (!exists) return state;
      return {
        ...resetGame(state),
        activeGameId: action.gameId,
        gamePhase: "playing",
      };
    }

    case "HOST_BACK_TO_LIBRARY":
      return {
        ...resetGame(state),
        activeGameId: null,
      };

    case "HOST_NEXT_ROUND":
      if (
        state.activeGameId !== "reaction" ||
        state.gamePhase !== "round-complete"
      ) {
        return state;
      }
      return {
        ...state,
        round: state.round + 1,
        reactionWinnerId: null,
        gamePhase: "playing",
      };

    case "HOST_NEXT_QUESTION":
      if (state.activeGameId !== "quiz" || state.gamePhase !== "playing") {
        return state;
      }
      if (state.quizIndex + 1 >= quizQuestions.length) {
        return { ...state, gamePhase: "finished" };
      }
      return {
        ...state,
        quizIndex: state.quizIndex + 1,
        quizAnswers: {},
      };

    case "HOST_RESTART_GAME":
      if (state.activeGameId !== "quiz") return state;
      return {
        ...resetGame(state),
        activeGameId: "quiz",
        gamePhase: "playing",
      };

    case "PLAYER_TAP": {
      const playerId = action.playerId;
      if (
        state.activeGameId !== "reaction" ||
        state.gamePhase !== "playing" ||
        state.reactionWinnerId !== null ||
        !playerId
      ) {
        return state;
      }
      return {
        ...state,
        gamePhase: "round-complete",
        reactionWinnerId: playerId,
        scores: {
          ...state.scores,
          [playerId]: (state.scores[playerId] ?? 0) + 1,
        },
      };
    }

    case "QUIZ_ANSWER": {
      const playerId = action.playerId;
      const question = quizQuestions[state.quizIndex];
      if (
        state.activeGameId !== "quiz" ||
        state.gamePhase !== "playing" ||
        !playerId ||
        !question ||
        Object.prototype.hasOwnProperty.call(state.quizAnswers, playerId) ||
        !Number.isInteger(action.choice) ||
        action.choice < 0 ||
        action.choice >= question.options.length
      ) {
        return state;
      }
      const correct = action.choice === question.correctIndex;
      return {
        ...state,
        quizAnswers: {
          ...state.quizAnswers,
          [playerId]: action.choice,
        },
        scores: correct
          ? {
              ...state.scores,
              [playerId]: (state.scores[playerId] ?? 0) + 1,
            }
          : state.scores,
      };
    }

    default:
      return state;
  }
};

/** Restrict phone-originated actions to the active game's valid inputs. */
export function authorizePlayerAction(
  action: GameAction,
  playerId: string,
  state: ConsoleGameState,
): GameAction | { reject: string } {
  if (action.type === "PLAYER_TAP") {
    if (
      state.activeGameId === "reaction" &&
      state.gamePhase === "playing" &&
      state.reactionWinnerId === null
    ) {
      return { ...action, playerId };
    }
    return { reject: "هذه الجولة لا تقبل ضغطات جديدة الآن." };
  }

  if (action.type === "QUIZ_ANSWER") {
    if (
      state.activeGameId === "quiz" &&
      state.gamePhase === "playing" &&
      !Object.prototype.hasOwnProperty.call(state.quizAnswers, playerId)
    ) {
      return { ...action, playerId };
    }
    return { reject: "لقد أجبت بالفعل أو أن السؤال غير نشط." };
  }

  return { reject: "هذا الإجراء متاح لمضيف اللعبة فقط." };
}

export function getPlayerName(
  players: ConsoleGameState["players"],
  playerId: string | null,
): string {
  if (!playerId) return "لاعب";
  return players[playerId]?.name ?? "لاعب";
}
