// Sec-Fetch-Site is the check the browser can prove. Do not compare Origin to
// Host: on the published host those values differ, and the comparison would
// reject every real form post.
export function crossSiteDecision(site: string | null, origin: string | null): "allow" | "deny" {
  if (site === "same-origin" || site === "none") return "allow";
  if (site) return "deny";
  if (!origin || origin === "null") return "deny";
  return "allow";
}
