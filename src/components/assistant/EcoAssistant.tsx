import { ComponentType, useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { closeAssistant, openAssistant } from "../../redux/features/assistant/assistantSlice";
import { shouldPlayIntro } from "../../utils/intro";
import AssistantLauncher from "./AssistantLauncher";
import type TAssistantPanel from "./AssistantPanel";

// Where people browse, and the cart. Checkout, sign-in and dashboards stay undisturbed.
const BROWSING = /^\/(?:$|products(?:\/|$)|shops\/?$|about\/?$|contact\/?$|cart\/?$)/;

const ARRIVE_DELAY = 600;
// the home intro covers the page for about this long
const ARRIVE_AFTER_INTRO = 3300;

const EcoAssistant = () => {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const isOpen = useAppSelector((state) => state.assistant.isOpen);
  const conversation = useAppSelector((state) => state.assistant.conversation);
  const isBrowsing = BROWSING.test(pathname);

  // The panel carries the AI SDK, so it is downloaded when the chat is first opened.
  // (Not React.lazy: a failed download would take the whole page down, and could not be retried.)
  const [Panel, setPanel] = useState<ComponentType<Parameters<typeof TAssistantPanel>[0]> | null>(null);
  useEffect(() => {
    if (!isOpen || Panel) return;
    import("./AssistantPanel")
      .then((module) => setPanel(() => module.default))
      .catch(() => {
        toast.error("Eco AI could not be loaded. Please try again.");
        dispatch(closeAssistant());
      });
  }, [isOpen, Panel, dispatch]);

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

  // Once loaded, the panel stays mounted on every page, hidden where it isn't wanted, so the
  // conversation survives closing it and moving around. Logout starts a new one.
  return (
    <>
      {isBrowsing && (
        <AssistantLauncher
          ref={launcherRef}
          isOpen={isOpen}
          arriveDelay={arriveDelay}
          onOpen={() => dispatch(openAssistant())}
        />
      )}
      {Panel && <Panel key={conversation} isOpen={isOpen && isBrowsing} onClose={close} />}
    </>
  );
};

export default EcoAssistant;
