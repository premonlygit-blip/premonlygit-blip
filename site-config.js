// Premonly website settings. Edit this file to update the site; no other file needs touching.
// Use only information you can verify. Anything left blank/unverified is hidden from visitors.
window.PREMONLY_SITE = Object.freeze({
  discordUrl: 'https://discord.gg/sxxYK4DYwJ',
  supportEmail: 'support@premonly.com',

  // Shown as "3,000+ members". Update the number as the server grows.
  community: { members: 3000, confirmed: true },

  // Appeal approval rate. Hidden unless every value is filled in and verified: true.
  // Example: { approved: 16, reviewed: 20, period: 'Jan–Sep 2026', verified: true }
  appealOutcomes: { approved: null, reviewed: null, period: '', verified: false },

  // Top announcement bar + "From $" price. Set enabled: false when stock runs out.
  promo: {
    enabled: true,
    confirmed: true,          // set false until you have verified stock and the price
    badge: 'NEW STOCK',
    message: 'Premonetized YouTube channels available',
    startingPriceUSD: 249,
    linkText: 'Get channel details',
    url: ''                   // empty = opens your Discord
  },

  // Short status line shown on each service card.
  availability: {
    updatedAt: '',            // e.g. '2026-11-29' (shows "Stock last updated")
    channels: 'New stock available',
    gmail: 'Ask for current stock',
    appeals: 'Ask for a slot'
  }
});
