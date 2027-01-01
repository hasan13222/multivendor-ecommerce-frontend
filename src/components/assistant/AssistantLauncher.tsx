import { CSSProperties, forwardRef, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import EcoOrb from "./EcoOrb";

// after the orb has landed: a quiet moment, then the invitation
const INVITE_AFTER = 3500;
const INVITE_FOR = 3600;

type TAssistantLauncherProps = {
  isOpen: boolean;
  // ms before the orb appears (it waits for the home intro)
  arriveDelay: number;
  onOpen: () => void;
};

// The floating orb. It springs in once, unfolds into the "Ask Eco AI" pill once
// by itself, and after that only on hover or keyboard focus (in index.css).
const AssistantLauncher = forwardRef<HTMLButtonElement, TAssistantLauncherProps>(
  ({ isOpen, arriveDelay, onOpen }, ref) => {
    const reduceMotion = useReducedMotion();
    const [inviting, setInviting] = useState(false);
    const invited = useRef(false);

    useEffect(() => {
      // whoever has opened the chat needs no invitation
      if (isOpen) invited.current = true;
      if (invited.current || reduceMotion) return;
      let fold: number | undefined;
      const unfold = window.setTimeout(() => {
        invited.current = true;
        setInviting(true);
        fold = window.setTimeout(() => setInviting(false), INVITE_FOR);
      }, arriveDelay + INVITE_AFTER);
      return () => {
        window.clearTimeout(unfold);
        window.clearTimeout(fold);
        setInviting(false);
      };
    }, [isOpen, reduceMotion, arriveDelay]);

    return (
      <button
        ref={ref}
        type="button"
        aria-label="Ask Eco AI"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        data-expanded={inviting}
        onClick={onOpen}
        className="assistant-launcher"
        style={
          {
            "--arrive-delay": `${arriveDelay}ms`,
            visibility: isOpen ? "hidden" : "visible",
          } as CSSProperties
        }
      >
        <span className="assistant-launcher__orb">
          <EcoOrb />
        </span>
        <span aria-hidden="true" className="assistant-launcher__label">
          <span>
            <span className="block pl-2.5 pr-5">Ask Eco AI</span>
          </span>
        </span>
      </button>
    );
  }
);
AssistantLauncher.displayName = "AssistantLauncher";

export default AssistantLauncher;
