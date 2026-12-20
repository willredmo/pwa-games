import { useState } from "react";
import { sendFeedback } from "./feedback";
import { canVibrate, deviceFacts, hasSwitch, tick, testSwitchClick, testVibrate } from "./haptics";

type Felt = "yes" | "no";

interface Test {
  id: string;
  name: string;
  about: string;
  /** Unset: the test is a real switch the player toggles. */
  run?: () => void;
  off?: boolean;
}

/**
 * Tries each way the game can buzz, one at a time, and asks whether it was
 * felt, so we can tell which one a phone ignores. The answers can be sent as
 * a feedback report.
 */
export function VibrationSheet({ haptics, onClose }: { haptics: boolean; onClose: () => void }) {
  const [felt, setFelt] = useState<Record<string, Felt>>({});
  const [own, setOwn] = useState(false);
  const [sent, setSent] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [waiting, setWaiting] = useState(0);

  const tests: Test[] = [
    { id: "finger", name: "1. Flip this switch", about: "Your own finger on an iPhone switch. If this one doesn't buzz, the phone's own setting is off: Settings › Sounds & Haptics › System Haptics.", off: !hasSwitch() },
    { id: "now", name: "2. Game taps a switch, during your tap", about: "How a tile tap buzzes on iPhones.", run: testSwitchClick, off: !hasSwitch() },
    ...[100, 300, 1000].map((ms, k) => ({
      id: `later${ms}`,
      name: `${3 + k}. Game taps a switch, ${ms / 1000} s after your tap`,
      about: k === 2 ? "How ants buzz when they drop a block: not during a tap. Hold still and wait for it." : "Finds how long after a tap an iPhone still lets the game buzz.",
      run: () => {
        setWaiting(ms);
        window.setTimeout(() => { testSwitchClick(); setWaiting(0); }, ms);
      },
      off: !hasSwitch(),
    })),
    { id: "vibrate", name: "6. Phone vibration", about: "Android phones. iPhones don't have this.", run: () => testVibrate([200, 100, 200]), off: !canVibrate() },
    { id: "tick", name: "7. In-game buzz", about: haptics ? "Exactly what the game does when you tap a tile." : "Vibration is turned off in the pause menu, so this does nothing.", run: () => tick("strong") },
  ];

  const report = () =>
    [
      "Vibration test",
      ...deviceFacts(),
      `Vibration setting: ${haptics ? "on" : "off"}`,
      ...tests.map((t) => `${t.name}: ${t.off ? "not supported" : felt[t.id] === "yes" ? "felt" : felt[t.id] === "no" ? "NOT felt" : "not tried"}`),
    ].join("\n");

  const send = async () => {
    setSent("sending");
    try {
      await sendFeedback({ kind: "bug", text: report(), contact: "" }, { ctx: "Vibration test", shot: null });
      setSent("sent");
    } catch {
      setSent("failed");
    }
  };

  return (
    <div className="overlay">
      <div className="sheet vibe" role="dialog" aria-label="Test vibration">
        <h2>Test vibration</h2>
        <p className="muted vibe__facts">{deviceFacts().join(" · ")}</p>
        <div className="vibe__list">
          {tests.map((t) => (
            <section key={t.id} className={`vibe__test ${t.off ? "vibe__test--off" : ""}`}>
              <strong>{t.name}</strong>
              <span className="muted">{t.off ? "This phone can't do this one." : t.about}</span>
              {!t.off && (
                <div className="vibe__row">
                  {t.run ? (
                    <button className="btn btn--soft vibe__try" onClick={t.run} disabled={waiting > 0 && t.id === `later${waiting}`}>{waiting > 0 && t.id === `later${waiting}` ? "Wait…" : "Try it"}</button>
                  ) : (
                    <label className="toggle vibe__try">
                      <input type="checkbox" {...{ switch: "" }} checked={own} onChange={(e) => setOwn(e.target.checked)} />
                      Flip me
                    </label>
                  )}
                  <span className="vibe__ask">Felt it?</span>
                  {(["yes", "no"] as const).map((f) => (
                    <button key={f} className={`vibe__felt ${felt[t.id] === f ? "vibe__felt--on" : ""}`} aria-pressed={felt[t.id] === f} onClick={() => setFelt({ ...felt, [t.id]: f })}>
                      {f === "yes" ? "Yes" : "No"}
                    </button>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
        {sent === "sent" ? (
          <p className="vibe__sent" role="status">Results sent. Thank you!</p>
        ) : (
          <button className="btn btn--soft" onClick={() => void send()} disabled={sent === "sending" || !Object.keys(felt).length}>
            {sent === "sending" ? "Sending…" : "Send results"}
          </button>
        )}
        {sent === "failed" && <p className="feedback__error" role="alert">That didn't send. Check your connection and try again.</p>}
        <button className="btn btn--primary" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}
