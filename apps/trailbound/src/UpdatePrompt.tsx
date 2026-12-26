import { useState } from "react";
import { update, usePwaUpdate } from "./pwa";

/** Toast offering a newer build once it has downloaded. Your progress is saved. */
export function UpdatePrompt() {
  const ready = usePwaUpdate();
  const [dismissed, setDismissed] = useState(false);
  if (!ready || dismissed) return null;
  return (
    <div className="toast" role="status">
      <span>A new version is ready</span>
      <button className="btn btn--primary btn--sm" onClick={update}>Update</button>
      <button className="btn btn--ghost btn--sm" onClick={() => setDismissed(true)}>Later</button>
    </div>
  );
}
