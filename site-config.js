/* Premonly site configuration. Edit values here; no rebuild needed.
   Everything marked OWNER TO CONFIRM must be verified before launch. */
window.PREMONLY_SITE = {
  discordUrl: "https://discord.gg/sxxYK4DYwJ",
  supportEmail: "support@premonly.com",
  // OWNER TO CONFIRM: starting price and currency. If confirmed is not true, every price callout is hidden.
  startingPrice: { amount: 350, currency: "USD", confirmed: true },
  // OWNER TO CONFIRM: member count shown on the About page and footer CTA.
  community: { members: 3000, confirmed: true },
  // Optional site-wide notice (off by default). Use only for confirmed, current information.
  notice: { enabled: false, text: "", linkText: "", url: "" }
};
