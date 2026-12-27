import { useEffect, useRef } from "react";
import { Sheet } from "./ui";
import { Renderer } from "./game/render";
import { type Brick, makeBrick } from "./game/engine";
import { PAPER, type BrickType } from "./game/stages";
import { SPECIAL_COLORS } from "./game/run";
import type { Vec } from "./game/geom";

const SQ: Vec[] = [[0, 0], [40, 0], [40, 30], [0, 30]];
const HEX: Vec[] = Array.from({ length: 6 }, (_, i) => [24 + 22 * Math.cos((i * Math.PI) / 3), 22 + 22 * Math.sin((i * Math.PI) / 3)] as Vec);

interface Entry { name: string; desc: string; make: () => Brick }
const brick = (type: BrickType | undefined, hp: number, color: string, pts: Vec[] = SQ, f?: (b: Brick) => void) => () => {
  const b = makeBrick(1, pts.map(([x, y]) => [x, y] as Vec), hp, color, type);
  f?.(b);
  return b;
};

/** Every look a brick can have, with what it does. */
export const GUIDE: { group: string; items: Entry[] }[] = [
  { group: "Bricks", items: [
    { name: "Paper", desc: "The number is how many hits it takes. Most hits take 1; Heavy and Bomb take more.", make: brick(undefined, 6, PAPER.teal) },
    { name: "Card stock", desc: "Grey and striped. Always loses just 1 per hit (Heavy and Bomb 2), however strong the ball.", make: brick("arm", 4, SPECIAL_COLORS.arm!) },
    { name: "Firecracker", desc: "Black with a ✸. Explodes when torn, hurting everything nearby.", make: brick("tnt", 3, SPECIAL_COLORS.tnt!) },
    { name: "Coin purse", desc: "Drops coins when torn. Spend them in shops.", make: brick("purse", 4, SPECIAL_COLORS.purse!) },
    { name: "Folded paper", desc: "Heals back up after any shot that doesn't hit it.", make: brick("regen", 5, PAPER.pink) },
    { name: "Foil", desc: "The shiny edge blocks hits from that side. Hit it from the dull side.", make: brick("foil", 5, SPECIAL_COLORS.foil!, SQ, (b) => { b.shield = [0, 1]; }) },
    { name: "Ink", desc: "While any ink stands, your aim line is short.", make: brick("ink", 4, SPECIAL_COLORS.ink!) },
    { name: "Seed packet", desc: "Sprouts three small bricks when torn.", make: brick("seed", 3, SPECIAL_COLORS.seed!) },
    { name: "Ghost paper", desc: "Only solid every other shot. When it shows as a dashed outline, balls pass through.", make: brick("ghost", 4, PAPER.sky) },
    { name: "Ghost paper (off)", desc: "This shot it's not there: balls go straight through.", make: brick("ghost", 4, PAPER.sky, SQ, (b) => { b.ghostOn = false; }) },
    { name: "Mirror", desc: "The first ball to hit it each shot splits in two.", make: brick("mirror", 4, SPECIAL_COLORS.mirror!) },
    { name: "Key", desc: "Tear it to unlock the chest on the board, then hit the chest for a relic.", make: brick("key", 3, SPECIAL_COLORS.key!) },
    { name: "Wall", desc: "Can't be torn. Use it to bank shots.", make: brick("wall", 1, PAPER.kraft) },
    { name: "Spinner", desc: "Turns around its pin after every shot.", make: brick(undefined, 5, PAPER.orange, HEX, (b) => { b.pivot = [24, 22]; b.spin = 0.3; }) },
    { name: "Drifter", desc: "Marked ⇆. Slides back and forth while your balls are in the air, so lead your shot. On a Drift stage the whole picture may sway too.", make: brick(undefined, 5, PAPER.blue, [[0, 15], [20, 0], [40, 15], [20, 30]], (b) => { b.role = "drifter"; b.drift = { ax: 1, ay: 0, amp: 0, w: 0, t: 0, base: b.pts }; }) },
  ] },
  { group: "Bosses and elites", items: [
    { name: "Gold core", desc: "The heart of an elite or boss. Tear it to win the stage, whatever else is left.", make: brick("gold", 20, PAPER.gold, HEX) },
    { name: "Shielded core", desc: "Something is guarding the core: tear what the boss bar says first.", make: brick("gold", 20, PAPER.gold, HEX, (b) => { b.immune = true; }) },
    { name: "Folded shut", desc: "A boss folded these: card stock (1 per hit) for this shot.", make: brick(undefined, 6, PAPER.plum, SQ, (b) => { b.tempArm = 1; }) },
  ] },
  { group: "Effects", items: [
    { name: "Burning", desc: "Set alight by an Ember. Loses health after each shot for a few shots.", make: brick(undefined, 8, PAPER.mint, SQ, (b) => { b.burn = 2; }) },
    { name: "Lit", desc: "Lit by a Lantern: every hit does 1 extra damage while it glows.", make: brick(undefined, 8, PAPER.mint, SQ, (b) => { b.lit = 2; }) },
  ] },
];

function Icon({ e }: { e: Entry }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const r = new Renderer(c), b = e.make();
    let raf = 0, live = true;
    const t0 = performance.now();
    const draw = () => {
      if (!live) return;
      r.icon(b, 64, 52, window.devicePixelRatio || 1, (performance.now() - t0) / 1000);
      if (b.burn > 0 || b.lit > 0) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { live = false; cancelAnimationFrame(raf); };
  }, [e]);
  return <canvas ref={ref} className="guide-icon" style={{ width: 64, height: 52 }} aria-hidden="true" />;
}

export function BrickGuide({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Brick guide" sub="What every piece on the board does." onClose={onClose} wide>
      {GUIDE.map((g) => (
        <section key={g.group}>
          <h3 className="bag-h">{g.group}</h3>
          <ul className="guide-rows">
            {g.items.map((e) => (
              <li key={e.name} className="guide-row">
                <Icon e={e} />
                <span className="order-body"><b>{e.name}</b><span>{e.desc}</span></span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <h3 className="bag-h">On the board</h3>
      <ul className="guide-rows">
        <li className="guide-row"><span className="guide-pick plus">+1</span><span className="order-body"><b>+1 square</b><span>Roll a ball through it for one more Basic ball, kept for the rest of the run.</span></span></li>
        <li className="guide-row"><span className="guide-pick coin">●</span><span className="order-body"><b>Coin</b><span>Pick it up with a ball for coins.</span></span></li>
      </ul>
      <div className="row"><button className="btn" onClick={onClose}>Done</button></div>
    </Sheet>
  );
}
