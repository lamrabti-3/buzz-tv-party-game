import { describe, expect, test } from "bun:test";
import {
  authorizePlayerAction,
  gameReducer,
  initialState,
  type GameAction,
} from "../index";

describe("LAMRABTI CONSOLE game reducer", () => {
  test("only the first valid reaction tap wins a round", () => {
    const started = gameReducer(initialState, {
      type: "HOST_START_GAME",
      gameId: "reaction",
    } as GameAction);
    const first = gameReducer(started, {
      type: "PLAYER_TAP",
      playerId: "player-1",
    } as GameAction);
    const second = gameReducer(first, {
      type: "PLAYER_TAP",
      playerId: "player-2",
    } as GameAction);

    expect(first.reactionWinnerId).toBe("player-1");
    expect(first.scores["player-1"]).toBe(1);
    expect(second.reactionWinnerId).toBe("player-1");
    expect(second.scores["player-2"]).toBeUndefined();
  });

  test("a quiz player can answer only once per question", () => {
    const started = gameReducer(initialState, {
      type: "HOST_START_GAME",
      gameId: "quiz",
    } as GameAction);
    const answered = gameReducer(started, {
      type: "QUIZ_ANSWER",
      choice: 1,
      playerId: "player-1",
    } as GameAction);
    const duplicate = gameReducer(answered, {
      type: "QUIZ_ANSWER",
      choice: 0,
      playerId: "player-1",
    } as GameAction);

    expect(answered.quizAnswers["player-1"]).toBe(1);
    expect(answered.scores["player-1"]).toBe(1);
    expect(duplicate).toEqual(answered);
  });

  test("player authorization rejects host-only actions", () => {
    const result = authorizePlayerAction(
      { type: "HOST_BACK_TO_LIBRARY" } as GameAction,
      "player-1",
      initialState,
    );
    expect("reject" in result).toBe(true);
  });
});
