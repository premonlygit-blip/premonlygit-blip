/* Premonly site configuration. Edit values here; no rebuild needed.
   Everything marked OWNER TO CONFIRM must be verified before launch. */
window.PREMONLY_SITE = {
  discordUrl: "https://discord.gg/sxxYK4DYwJ",
  supportEmail: "support@premonly.com",
  // OWNER TO CONFIRM: starting price and currency. If confirmed is not true, every price callout is hidden.
  startingPrice: { amount: 350, currency: "USD", confirmed: true },
  // OWNER TO CONFIRM: member count shown on the About page and footer CTA.
  community: { members: 3000, confirmed: true },
  // Videos (intro + Reused Content appeal; YouTube privacy-enhanced embeds). autoplayOnLoad:true = each player loads as
  // the visitor scrolls to it and starts muted on its own, with no play button (plus a "Tap for sound" button).
  // false = every video loads only after the visitor presses play (nothing is requested from YouTube before that).
  // See OWNER_CONFIRMATION_REQUIRED.md (consent trade-off).
  video: { autoplayOnLoad: true },
  // Optional site-wide notice (off by default). Use only for confirmed, current information.
  notice: { enabled: false, text: "", linkText: "", url: "" },
  // Analytics (Google Analytics 4). Empty measurementId = no analytics code, no cookies, no consent banner.
  // Set the ID in tools/seo_config.json and rebuild, so the Privacy and Cookie pages are updated to match.
  analytics: { measurementId: "" }
};
