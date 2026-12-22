// Plays a saved match (a Gauntlet fight, a daily challenge) to its end, CPU
// against CPU: \`bot\` plays your side. Shared by \`pnpm gauntlet\` and \`pnpm daily\`.
import { cloneBoard } from "../src/engine/board";
import { resolveRound } from "../src/engine/combat";
import type { Side } from "../src/engine/types";
import { rollRarity, type AugmentState } from "../src/game/augments";
import { earnRound } from "../src/game/economy";
import { aiEvent, dealEvent, isEventRound, takeEvent } from "../src/game/events";
import { aiEconomyCommit, aiTakeAugment, isAugmentRound, refreshForRound, startHpOf, upgradeTier, type Difficulty } from "../src/game/match";
import { settleRound, settleTrade } from "../src/game/roundEnd";
import type { SavedMatch } from "../src/game/save";

const SIDES: Side[] = ["player", "enemy"];

export function playMatch(m: SavedMatch, bot: Difficulty) {
  let board = m.board;
  const aug: Record<Side, AugmentState> = { player: m.player, enemy: m.enemy };
  const skill: Record<Side, Difficulty> = { player: bot, enemy: m.difficulty! };
  const upgrades = board.rules?.upgrades !== false;
  for (let round = 1; round <= 80; round++) {
    const c = cloneBoard(board);
    const rarityOf = (side: Side) => rollRarity(m.seed!, upgradeTier(round), aug[side]);
    // Round 1's gold is already in both purses.
    if (round > 1) for (const s of SIDES) earnRound(aug[s]);
    if (isEventRound(round)) {
      const deal = dealEvent(m.seed!, round, c, aug.player, aug.enemy, startHpOf(c, "player"), true, upgrades);
      let left = deal.ids;
      for (const s of [deal.first, deal.first === "player" ? "enemy" : "player"] as Side[]) {
        const id = aiEvent(left, c, s, aug[s], round, startHpOf(c, s));
        left = left.filter((x) => x !== id);
        takeEvent(id, deal, c, s, aug[s], startHpOf(c, s));
      }
    }
    const had = { player: structuredClone(aug.player), enemy: structuredClone(aug.enemy) };
    for (const s of SIDES) if (upgrades && isAugmentRound(round, aug[s])) aiTakeAugment(c, s, aug[s], rarityOf(s), skill[s], had[s === "player" ? "enemy" : "player"]);
    refreshForRound(c, aug.player, aug.enemy);
    const scout = cloneBoard(c);
    for (const s of SIDES) aiEconomyCommit(c, s, aug[s], round, { difficulty: skill[s], oppAug: aug[s === "player" ? "enemy" : "player"], scout }, upgrades ? rarityOf(s) : undefined);
    refreshForRound(c, aug.player, aug.enemy);
    const res = resolveRound(c);
    for (const s of SIDES) settleRound(res, s, aug[s], c);
    settleTrade(res, c, aug.player, aug.enemy);
    if (res.matchWinner) return { won: res.matchWinner === "player", hp: res.board.hp.player, rounds: round, board: c, player: aug.player };
    board = cloneBoard(c);
    board.hp = { ...res.board.hp };
  }
  return { won: false, hp: 0, rounds: 80, board, player: aug.player };
}

