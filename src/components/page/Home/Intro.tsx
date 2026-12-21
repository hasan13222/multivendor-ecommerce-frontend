import { useEffect, useRef } from "react";
import { brandColors } from "../../../constants/brandColors";
import { markIntroSeen } from "../../../utils/intro";

const WORD = "EcoHub";
// how each letter arrives on the current: from the right, bobbing and turned
const DRIFT_Y = [-22, 16, -10, 24, -16, 12];
const DRIFT_TURN = [-28, 18, -12, 24, -20, 14];

type TIntroProps = {
  // the hero stone is in place: its heading may rise
  onHeroReady: () => void;
  // the intro is over: remove it
  onDone: () => void;
};

// The home page's opening, about 2.5 seconds, once per session:
// the letters of EcoHub drift in like leaves and settle; a slate pebble swells
// behind them and grows into the hero stone; the featured stones drop in and
// land with a ripple; the menu and search surface last.
// The page underneath stays usable, and any click, key, scroll or touch skips
// straight to the end. Purely visual: hidden from assistive tech.
const Intro = ({ onHeroReady, onDone }: TIntroProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onHeroReady, onDone });
  useEffect(() => {
    callbacks.current = { onHeroReady, onDone };
  }, [onHeroReady, onDone]);

  useEffect(() => {
    markIntroSeen();
    let cancelled = false;
    let skip = () => {};
    let restore = () => {};
    let kill = () => {};
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    const onInput = () => skip();
    events.forEach((name) => window.addEventListener(name, onInput, { passive: true }));

    import("gsap")
      .then(({ gsap }) => {
        const root = rootRef.current;
        if (cancelled || !root) return;
        const q = <T extends Element>(sel: string, scope: ParentNode = document) =>
          [...scope.querySelectorAll<T>(sel)];

        const letters = q<HTMLElement>(".intro-letter", root);
        const word = root.querySelector<HTMLElement>(".intro-word");
        const pool = root.querySelector<HTMLElement>(".intro-stone");
        const ripples = q<HTMLElement>(".intro-ripple", root);
        const heroStone = document.querySelector<HTMLElement>(".hero .stone-slate");
        const surfacing = [...q<HTMLElement>(".topbar, body header"), ...q<HTMLElement>(".hero [data-intro-ui]")];
        let dropping: HTMLElement[] = [];
        let drops: { progress(value: number): unknown; kill(): unknown } | null = null;
        if (!word || !pool || !heroStone) {
          callbacks.current.onHeroReady();
          callbacks.current.onDone();
          return;
        }

        restore = () => {
          document.documentElement.classList.remove("intro-drop-wait");
          gsap.set([heroStone, ...surfacing, ...dropping], { clearProps: "opacity,transform" });
        };
        const finish = () => {
          drops?.progress(1);
          restore();
          callbacks.current.onHeroReady();
          callbacks.current.onDone();
        };

        // opacity only, so links and the search stay reachable underneath;
        // the real hero stone waits until the travelling pebble lands on it
        gsap.set(heroStone, { opacity: 0 });
        gsap.set(surfacing, { opacity: 0, y: 14 });
        // featured stones, whenever their products arrive, wait above the page
        document.documentElement.classList.add("intro-drop-wait");
        const around = () => {
          const r = word.getBoundingClientRect();
          return { left: r.left - 56, top: r.top - 40, width: r.width + 112, height: r.height + 80 };
        };
        gsap.set(pool, { ...around(), opacity: 0 });

        const tl = gsap.timeline({ onComplete: finish });
        tl.from(letters, {
          opacity: 0,
          x: (i: number) => 80 + i * 16,
          y: (i: number) => DRIFT_Y[i % DRIFT_Y.length],
          rotation: (i: number) => DRIFT_TURN[i % DRIFT_TURN.length],
          duration: 0.95,
          ease: "power3.out",
          stagger: 0.07,
        })
          .fromTo(pool, { scale: 0, opacity: 1 }, { scale: 1, duration: 0.5, ease: "back.out(1.6)" }, 0.7)
          .to(letters, { color: brandColors.shell, duration: 0.3 }, 0.8)
          .addLabel("grow", 1.2)
          // measured as the move starts, in case the products loaded meanwhile
          .to(
            pool,
            {
              left: () => heroStone.getBoundingClientRect().left,
              top: () => heroStone.getBoundingClientRect().top,
              width: () => heroStone.offsetWidth,
              height: () => heroStone.offsetHeight,
              duration: 0.8,
              ease: "power3.inOut",
            },
            "grow"
          )
          .to(word, { opacity: 0, scale: 0.92, duration: 0.35, ease: "power2.in" }, "grow")
          .to(root, { backgroundColor: "rgba(230, 234, 225, 0)", duration: 0.6 }, "grow+=0.15")
          .call(() => callbacks.current.onHeroReady(), [], "grow+=0.8")
          .set(heroStone, { opacity: 1 }, "grow+=0.8")
          .set(pool, { opacity: 0 }, "grow+=0.8")
          .to(surfacing, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.06 }, "grow+=0.7");

        // each featured stone there at that moment drops in and lands with a ripple
        // (stones whose products arrive later simply surface on their own)
        const drop = () => {
          document.documentElement.classList.remove("intro-drop-wait");
          const articles = q<HTMLElement>(".hero article");
          dropping = articles.flatMap((a) => [...a.children] as HTMLElement[]);
          const dl = gsap.timeline();
          articles.forEach((article, i) => {
            const land = i * 0.12 + 0.5;
            dl.fromTo(
              [...article.children],
              { opacity: 0, y: -180 },
              { opacity: 1, y: 0, duration: 0.5, ease: "power2.in" },
              land - 0.5
            );
            const ripple = ripples[i];
            if (!ripple) return;
            const r = article.getBoundingClientRect();
            dl.fromTo(
              ripple,
              { left: r.left + r.width / 2, top: r.bottom - 8, scale: 0.3, opacity: 0.6 },
              // ripples appear only as their stone lands
              { scale: 2.2, opacity: 0, duration: 0.7, ease: "power2.out", immediateRender: false },
              land
            );
          });
          drops = dl;
        };
        tl.call(drop, [], "grow+=0.55")
          // let the last ripple finish before the overlay goes
          .set({}, {}, 3.2);

        skip = () => tl.progress(1);
        kill = () => {
          tl.kill();
          drops?.kill();
        };
      })
      .catch(() => {
        callbacks.current.onHeroReady();
        callbacks.current.onDone();
      });

    return () => {
      cancelled = true;
      events.forEach((name) => window.removeEventListener(name, onInput));
      skip = () => {};
      kill();
      restore();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="intro pointer-events-none fixed inset-0 z-[300] overflow-hidden bg-bgColor"
    >
      <div className="intro-stone stone-slate absolute opacity-0" />
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="intro-ripple absolute -ml-20 -mt-3 h-6 w-40 rounded-[50%] border-2 border-slate/50 opacity-0"
        />
      ))}
      <div className="absolute inset-0 flex items-center justify-center">
        <p className="intro-word font-display text-[clamp(3.5rem,11vw,8.5rem)] font-extrabold leading-none tracking-[-0.04em] text-txtColor">
          {[...WORD].map((ch, i) => (
            <span key={i} className="intro-letter inline-block">
              {ch}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
};

export default Intro;
