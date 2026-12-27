import { IS_PREVIEW } from "./channel";
import { Sheet } from "./ui";

// Patch notes: what changed in each released version, newest first. Written
// for players. New notes go in the draft at the top while work is under way
// (the user's call, 2026-11-12): live players never see a draft, while preview
// builds (`pnpm run phone`) and dev show it. Only when the user says the
// changes are done does the draft become a release: give it the version (bump
// package.json to match) and the date, and drop `draft`.

interface Release { version: string; date: string; notes: string[]; draft?: boolean }

export const PATCH_NOTES: Release[] = [
  {
    version: "0.2.3",
    date: "2026-12-27",
    notes: [
      "Flames on burning bricks now sit on the brick's real edge, whatever its shape.",
      "Your last shot is clear to see: a red Last shot banner over the board and pulsing shot markers.",
      "Running out of shots no longer stops the game with a sheet: a note says you lost a life and how many shots you got, and you play straight on.",
      "Tap a stop on the map to see it before you go: the stage's picture and modifiers, or the boss and every move it can make. Then Play or Back.",
      "Easier-to-read map: bigger labels on paper chips, solid icons, and the path lines stay behind them.",
    ],
  },
  {
    version: "0.2.2",
    date: "2026-12-27",
    notes: [
      "The Paper Sea and The Paper Sky now have their own stages: 36 new pictures, six for every act. Lighthouses, coral and shipwrecks at sea; rooftops, hot-air balloons, rockets and a spiral galaxy in the sky.",
    ],
  },
  {
    version: "0.2.1",
    date: "2026-12-27",
    notes: [
      "Basic balls are now dark ink with a light rim, and every ball leaves a short trail, so they're easy to follow on the paper.",
      "Burning bricks glow orange with little flames, and each ball fired puffs at the launcher.",
      "Your relics stay on screen during a shot (speed and Recall float above the tray).",
      "New Bag: tap the tray to see every relic and ball with what it does, the firing order as a strip, and move ball types up or down. Balls slide into their new place as you reorder them.",
      "The Daily Fold is new: one line of stages with no choices and a gift after each stage, several bosses, and a calendar where every day is easy, medium or hard. Play past days and see your result for each.",
      "When the last brick tears, the stage ends at once; balls still flying are called back, and pickups left on the board are collected.",
      "Two new worlds to pick when you start a run: The Paper Sea (Hermit Crab, Moon Jelly, Paper Whale, then The Undertow) and The Paper Sky (Paper Owl, Storm Cloud, Moon Moth, then The Eclipse). Six new bosses with new moves.",
      "Each world has its own scenery, changing act by act: the Sea goes from sunlit harbour with paper waves to a reef of seaweed and coral to the dark deep; the Sky from rooftops to clouds to a starry night with a paper moon.",
      "Moving pieces: the new Drift stages slide bricks back and forth while your balls are in the air, the Moon Jelly's tentacles sway and the Moon Moth's stars circle it.",
      "Wind now comes in gusts. The aim line bends with the wind and sways as it rises and falls, and a meter shows how strong it is: fire when the gust suits you.",
      "Brick guide: every kind of brick and what it does, from the menu or the pause menu.",
    ],
  },
  {
    version: "0.2.0",
    date: "2026-12-26",
    notes: [
      "Runs now have an ending: three acts (The Desk, The Garden, The Temple), each a branching map that ends in a boss, then the final boss, The Folding.",
      "Map stops: fights, elites with a twist, shops, Workshops (mend, upgrade a ball, or +1 shot), events, and treasure.",
      "Bosses show what they'll do next: fold their wings into card stock, call in chicks, turn the pond, breathe firecrackers, hide behind lanterns.",
      "Running out of shots now costs a heart and gives you 2 more shots. The damage you did stays.",
      "24 new pictures (36 in all), 8 new brick types (folded, foil, ink, coin purse, seed packet, ghost paper, mirror, key), 6 new balls, ball upgrades, and 40 relics in four rarities.",
      "The Workshop on the menu: spend shards from runs on new balls, relic packs, starting loadouts and Endless styles.",
      "Creases 1–10: harder runs, unlocked one at a time by winning.",
      "The Album collects every picture you've torn, bosses beaten and 30 achievements. The Daily Fold is the same run for everyone that day.",
      "Endless: gold boss rows every 25 turns, special bricks from turn 30, a boss relic every 50 turns, and new styles (Triangles, Hex, Speed).",
      "Aiming reworked: drag down anywhere and the balls fly the opposite way (the angle follows your finger exactly, and lifting your finger no longer nudges it). Prefer pointing? Settings → Aim → Aim at finger.",
      "Balls fly about a third slower, so you can follow every bounce.",
      "Difficulty rebalanced so every act is a fair fight: a gentler first act, later acts that keep up with your growing volley, and the hardest pictures evened out.",
      "Feel: a faint line for your last shot, long shots speed up on their own, a combo counter, confetti, and a tiny pause on each tear.",
      "A short tutorial on your first run, a Settings page (sound, music, speed, aim, left-handed, motion), and optional quiet music.",
    ],
  },
  { version: "0.1.0", date: "2026-12-23", notes: ["First release: Run and Endless modes, 12 pictures, 6 balls, 9 relics."] },
];

const SEEN_KEY = "rr.notesSeen";
const RELEASED = PATCH_NOTES.filter((r) => !r.draft);
const SHOWN = PATCH_NOTES.filter((r) => !r.draft || ((IS_PREVIEW || import.meta.env.DEV) && r.notes.length > 0));

export function hasUnseenNotes(): boolean {
  try { return localStorage.getItem(SEEN_KEY) !== RELEASED[0]?.version && RELEASED.length > 1; } catch { return false; }
}

export function PatchNotes({ onClose }: { onClose: () => void }) {
  try { localStorage.setItem(SEEN_KEY, RELEASED[0]?.version ?? ""); } catch { /* ignore */ }
  return (
    <Sheet title="What's new" onClose={onClose}>
      <div className="notes">
        {SHOWN.map((r) => (
          <section key={r.version} className={r.draft ? "notes-draft" : ""}>
            <h3>{r.draft ? "Coming next" : r.version} <small>{r.draft ? "draft · not on the live site yet" : r.date}</small></h3>
            <ul>{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          </section>
        ))}
      </div>
      <div className="row"><button className="btn" onClick={onClose}>Close</button></div>
    </Sheet>
  );
}
