// The home intro plays once per browser session, and only when the session
// starts on the home page (MainLayout marks the session as seen after the
// first page renders, so later visits to home skip it).
export const INTRO_SEEN_KEY = "ecohub-intro-seen";

export function shouldPlayIntro() {
  try {
    if (sessionStorage.getItem(INTRO_SEEN_KEY)) return false;
  } catch {
    return false;
  }
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return false;
  }
  return true;
}

export function markIntroSeen() {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {
    // storage blocked: the intro simply may play again
  }
}
