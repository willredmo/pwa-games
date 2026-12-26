// Is this build the Firebase preview channel (ricochet-rogue-game--phone-<hash>.web.app)?
// Preview builds show the draft patch notes; the live site doesn't.
export const IS_PREVIEW = typeof location !== "undefined" && location.hostname.includes("--");
