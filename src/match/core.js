  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TIERS = ['beginner', 'regular', 'strong'], KITS = ['loaded', 'body', 'minimal'];
  const TIER_NAME = { beginner: 'Beginner', regular: 'Regular', strong: 'Strong' };
  const KIT_NAME = { loaded: 'Loaded', body: 'Bodyweight', minimal: 'Minimal' };
