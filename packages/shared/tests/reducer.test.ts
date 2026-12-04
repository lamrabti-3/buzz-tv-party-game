import { describe, expect, test } from "bun:test";
import { createGameReducer, InternalActionTypes } from "@couch-kit/core";
import {
  gameReducer,
  initialState,
  type GameAction,
} from "../index";

describe("LAMRABTI CONSOLE reducer", () => {
  test("starts the reaction game", () => {
    const state = gameReducer(initialState, {
      type: "HOST_START_GAME",
      gameId: "reaction",
    });
    expect(state.activeGameId).toBe("reaction");
    expect(state.gamePhase).toBe("playing");
  });

  test("only the first player wins the reaction round", () => {
    const started = gameReducer(initialState, {
      type: "HOST_START_GAME",
      gameId: "reaction",
    });
    const first = gameReducer(started, {
      type: "PLAYER_TAP",
      playerId: "p1",
    });
    const second = gameReducer(first, {
      type: "PLAYER_TAP",
      playerId: "p2",
    });
    expect(first.reactionWinnerId).toBe("p1");
    expect(first.scores.p1).toBe(1);
    expect(second).toBe(first);
  });

  test("resets the reaction round", () => {
    const started = gameReducer(initialState, {
      type: "HOST_START_GAME",
      gameId: "reaction",
    });
    const won = gameReducer(started, {
      type: "PLAYER_TAP",
      playerId: "p1",
    });
    const next = gameReducer(won, { type: "HOST_NEXT_ROUND" });
    expect(next.gamePhase).toBe("playing");
    expect(next.reactionWinnerId).toBeNull();
    expect(next.round).toBe(2);
  });

  test("a quiz player can answer only once", () => {
    const started = gameReducer(initialState, {
      type: "HOST_START_GAME",
      gameId: "quiz",
    });
    const answered = gameReducer(started, {
      type: "QUIZ_ANSWER",
      playerId: "p1",
      choice: 1,
    });
    const repeated = gameReducer(answered, {
      type: "QUIZ_ANSWER",
      playerId: "p1",
      choice: 0,
    });
    expect(answered.scores.p1).toBe(1);
    expect(repeated).toBe(answered);
  });

  test("rejects invalid game actions", () => {
    const bogus = { type: "NOPE" } as unknown as GameAction;
    expect(gameReducer(initialState, bogus)).toBe(initialState);
  });

  test("does not mutate the previous state", () => {
    const before = structuredClone(initialState);
    gameReducer(initialState, {
      type: "HOST_START_GAME",
      gameId: "reaction",
    });
    expect(initialState).toEqual(before);
  });
});

describe("Couch Kit host integration", () => {
  const reducer = createGameReducer(gameReducer);

  test("tracks players through internal actions", () => {
    let state = reducer(initialState, {
      type: InternalActionTypes.PLAYER_JOINED,
      payload: { id: "p1", name: "Ada", avatar: "🐝" },
    });
    expect(state.players.p1).toMatchObject({
      name: "Ada",
      connected: true,
    });

    state = reducer(state, {
      type: InternalActionTypes.PLAYER_LEFT,
      payload: { playerId: "p1" },
    });
    expect(state.players.p1?.connected).toBe(false);
  });

  test("a player cannot forge PLAYER_JOINED", () => {
    const forged = {
      type: "PLAYER_JOINED",
      payload: { id: "ghost", name: "Ghost" },
    } as unknown as GameAction;
    expect(reducer(initialState, forged).players).toEqual({});
  });

  test("game actions preserve connected players", () => {
    const joined = reducer(initialState, {
      type: InternalActionTypes.PLAYER_JOINED,
      payload: { id: "p1", name: "Ada" },
    });
    const started = reducer(joined, {
      type: "HOST_START_GAME",
      gameId: "reaction",
    });
    expect(started.players.p1).toBeDefined();
    expect(started.activeGameId).toBe("reaction");
  });
});
