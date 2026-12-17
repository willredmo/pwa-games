import { useEffect, useState } from "react";
import { emptyDraft, sendFeedback, type Draft, type Where } from "./feedback";

/** What was typed outlives closing the form, until it's sent. */
let saved: Draft = emptyDraft();

const KINDS = [
  { id: "bug", name: "🐞 Problem", ask: "What went wrong?", hint: "My ants stopped moving on…" },
  { id: "idea", name: "💡 Idea", ask: "What would you like to see?", hint: "It would be fun if…" },
] as const;

/** Form for a bug report or an idea. `where` is taken as it opens, before it covers the game. */
export function FeedbackSheet({ where, onClose }: { where: Where; onClose: () => void }) {
  const [draft, setDraft] = useState(saved);
  const [withShot, setWithShot] = useState(true);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  useEffect(() => {
    saved = state === "sent" ? emptyDraft() : draft;
  }, [draft, state]);

  const kind = KINDS.find((k) => k.id === draft.kind)!;
  const ready = draft.text.trim().length > 0 && state !== "sending";
  const send = async () => {
    if (!ready) return;
    setState("sending");
    try {
      await sendFeedback(draft, { ...where, shot: withShot ? where.shot : null });
      setState("sent");
    } catch {
      setState("failed");
    }
  };

  if (state === "sent") {
    return (
      <div className="overlay">
        <div className="sheet" role="dialog" aria-label="Feedback sent">
          <h2>Thank you!</h2>
          <p className="muted">{draft.kind === "bug" ? "Your report is in." : "Your idea is in."}</p>
          <button className="btn btn--primary" onClick={onClose}>Done</button>
        </div>
      </div>
    );
  }
  return (
    <div className="overlay overlay--form">
      <form className="sheet feedback" role="dialog" aria-label="Send feedback" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <h2>Send feedback</h2>
        <div className="feedback__kinds" role="group" aria-label="Kind of feedback">
          {KINDS.map((k) => (
            <button key={k.id} type="button" className={`feedback__kind ${draft.kind === k.id ? "feedback__kind--on" : ""}`} aria-pressed={draft.kind === k.id} onClick={() => setDraft({ ...draft, kind: k.id })}>
              {k.name}
            </button>
          ))}
        </div>
        <label className="feedback__field">
          {kind.ask}
          <textarea rows={4} maxLength={2000} placeholder={kind.hint} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
        </label>
        <label className="feedback__field">
          <span>Contact <small className="muted">(optional, if you'd like a reply)</small></span>
          <input type="text" maxLength={120} autoCapitalize="none" autoCorrect="off" value={draft.contact} onChange={(e) => setDraft({ ...draft, contact: e.target.value })} />
        </label>
        {where.shot && (
          <label className="toggle feedback__shot">
            <input type="checkbox" checked={withShot} onChange={(e) => setWithShot(e.target.checked)} />
            Include this picture
            <img src={where.shot} alt="The board when you opened this form" />
          </label>
        )}
        <p className="muted feedback__note">Also sends the game version, your level, your device type and a random ID for this install.</p>
        {state === "failed" && <p className="feedback__error" role="alert">That didn't send. Check your connection and try again: your message is kept.</p>}
        <button type="submit" className="btn btn--primary" disabled={!ready}>{state === "sending" ? "Sending…" : "Send"}</button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
      </form>
    </div>
  );
}
