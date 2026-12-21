// The public site (Overview, Dashboard, Resources, Case Studies, ...) stays hidden
// in deployed builds until its design is approved. While it is off, every path
// shows the Map Viewer, as the live site did before those pages were added.
//
// Turn it on with VITE_PUBLIC_SITE_ENABLED=true at build time. The dev server
// turns it on through .env.development; production builds never read that file.
export const PUBLIC_SITE_ENABLED = import.meta.env.VITE_PUBLIC_SITE_ENABLED === "true";

// Dailymotion has refused embeds without a Player ID since Q3 2026 (403
// "Forbidden"). With no ID set, hosted videos link out to dailymotion.com.
export const DAILYMOTION_PLAYER_ID = (import.meta.env.VITE_DAILYMOTION_PLAYER_ID ?? "").trim();
