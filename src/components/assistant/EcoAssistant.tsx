import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { closeAssistant, openAssistant } from "../../redux/features/assistant/assistantSlice";
import { shouldPlayIntro } from "../../utils/intro";
import AssistantLauncher from "./AssistantLauncher";
import AssistantPanel from "./AssistantPanel";

// Where people browse. Cart, checkout, sign-in and dashboards stay undisturbed.
const BROWSING = /^\/(?:$|products(?:\/|$)|shops\/?$|about\/?$|contact\/?$)/;

const ARRIVE_DELAY = 600;
// the home intro covers the page for about this long
const ARRIVE_AFTER_INTRO = 3300;

const EcoAssistant = () => {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const isOpen = useAppSelector((state) => state.assistant.isOpen);
  const isBrowsing = BROWSING.test(pathname);

  const [arriveDelay] = useState(() =>
    pathname === "/" && shouldPlayIntro() ? ARRIVE_AFTER_INTRO : ARRIVE_DELAY
  );

  const launcherRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const returnFocus = useRef(false);

  // the panel focuses its input in its own effect, so note the opener before that
  const wasOpen = useRef(isOpen);
  if (isOpen !== wasOpen.current) {
    wasOpen.current = isOpen;
    if (isOpen) opener.current = document.activeElement as HTMLElement | null;
  }

  const close = useCallback(() => {
    returnFocus.current = true;
    dispatch(closeAssistant());
  }, [dispatch]);

  // closing hands focus back to whatever opened the chat
  useEffect(() => {
    if (isOpen || !returnFocus.current) return;
    returnFocus.current = false;
    const target = opener.current;
    const usable = target && target !== document.body && target.isConnected;
    (usable ? target : launcherRef.current)?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    if (!isBrowsing) dispatch(closeAssistant());
  }, [isBrowsing, dispatch]);

  // the panel stays mounted while browsing so the conversation survives closing it
  if (!isBrowsing) return null;
  return (
    <>
      <AssistantLauncher
        ref={launcherRef}
        isOpen={isOpen}
        arriveDelay={arriveDelay}
        onOpen={() => dispatch(openAssistant())}
      />
      <AssistantPanel isOpen={isOpen} onClose={close} />
    </>
  );
};

export default EcoAssistant;
