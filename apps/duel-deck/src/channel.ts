// Which copy of the game this is. `pnpm run phone` deploys a build to a
// Firebase Hosting preview channel (duel-deck-game--phone-<hash>.web.app) to
// try on a phone before the live site gets it. Preview hosts are the only
// ones with "--" in them.
//
// A preview build shares the live database (accounts, rooms, feedback), since
// there is only one, but stays out of the balance numbers: telemetry is off,
// and feedback is tagged with the version as "x.y.z-preview".

export const IS_PREVIEW = typeof location !== "undefined" && location.hostname.includes("--");

/** The version as reports should record it. */
export const REPORT_VERSION = `${__APP_VERSION__}${IS_PREVIEW ? "-preview" : ""}`;
