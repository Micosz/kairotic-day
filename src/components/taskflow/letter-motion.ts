/** The moving pieces of an opened envelope. Rear, pocket and flap always travel together. */
export interface LetterParts {
  dim: HTMLElement;
  rear: HTMLElement;
  pocket: HTMLElement;
  flap: HTMLElement;
  /** The letter while it is folded: three panels that carry copies of the page. */
  fold: HTMLElement;
  /** The page that is read and scrolled once everything is still. */
  letter: HTMLElement;
}

type Styles = Record<string, string | number>;

const EASE_OUT = "cubic-bezier(.22,.8,.3,1)";
const EASE_BOTH = "cubic-bezier(.6,.05,.3,1)";
const OPEN_SPEED = 1.2;
const CLOSE_SPEED = 1.6;
const FLAT = "rotateX(0deg) translateZ(0px)";
const TOP_FOLDED = "rotateX(-180deg) translateZ(-2px)";
const BOTTOM_FOLDED = "rotateX(180deg) translateZ(-1px)";
const DROPPED = "translateY(100vh)";
const FLAP_OPEN = "rotateX(180deg)";
const FLAP_SHUT = "rotateX(0deg)";

/** Takes the letter out of `origin`, unfolds it, and puts everything back on close. */
export function createLetterMotion(parts: LetterParts, origin: HTMLElement) {
  const { dim, rear, pocket, flap, fold, letter } = parts;
  const envelope = [rear, pocket, flap];
  const panels = [...fold.children] as HTMLElement[];
  const running = new Set<Animation>();
  const timers = new Set<number>();
  let speed = OPEN_SPEED;
  let disposed = false;

  const set = (element: HTMLElement, styles: Styles) => Object.assign(element.style, styles);

  async function move(element: HTMLElement, from: Styles, to: Styles, ms: number, easing = EASE_OUT) {
    if (disposed) return;
    const animation = element.animate([from, to], { duration: ms / speed, easing, fill: "both" });
    running.add(animation);
    await animation.finished.catch(() => undefined);
    running.delete(animation);
    if (disposed) return;
    set(element, to);
    animation.cancel();
  }

  const wait = (ms: number) => new Promise<void>((resolve) => {
    const timer = window.setTimeout(() => { timers.delete(timer); resolve(); }, ms / speed);
    timers.add(timer);
  });

  const moveEnvelope = async (from: string, to: string, ms: number) => {
    set(flap, { transformOrigin: "50% 50%" });
    await Promise.all(envelope.map((part) => move(part, { transform: from }, { transform: to }, ms)));
    set(flap, { transformOrigin: "50% 0" });
  };

  const stack = (flapBehindLetter: boolean) => set(flap, { zIndex: flapBehindLetter ? 2 : 5 });

  /** Where the folded letter sits inside and above the envelope, and where the envelope lies on the desk. */
  function measure() {
    const letterWidth = letter.offsetWidth;
    const letterHeight = letter.offsetHeight;
    const width = rear.offsetWidth;
    const height = rear.offsetHeight;
    const scale = Math.min((0.9 * width) / letterWidth, (0.84 * height) / (letterHeight / 3));
    const half = (scale * letterHeight) / 6;
    const place = (y: number) => `translateY(${y - letter.offsetTop - letterHeight / 2}px) scale(${scale})`;
    const box = origin.getBoundingClientRect();
    const dx = box.x + box.width / 2 - (rear.offsetLeft + width / 2);
    const dy = box.y + box.height / 2 - (rear.offsetTop + height / 2);
    return {
      inside: place(rear.offsetTop + height * 0.95 - half),
      above: place(rear.offsetTop - half + height * 0.12),
      flat: "translateY(0px) scale(1)",
      home: `translate(${dx}px, ${dy}px) rotate(${getComputedStyle(origin).rotate === "none" ? "0deg" : getComputedStyle(origin).rotate}) scale(${origin.offsetWidth / width}, ${origin.offsetHeight / height})`,
      center: "translate(0px, 0px) rotate(0deg) scale(1, 1)",
    };
  }

  /** Each panel shows its own third of the page, at the point it is scrolled to. */
  function copyPage() {
    const scroller = letter.querySelector<HTMLElement>("[data-letter-page]");
    if (!scroller) return;
    const third = letter.offsetHeight / 3;
    panels.forEach((panel, index) => {
      const copy = scroller.cloneNode(true) as HTMLElement;
      copy.removeAttribute("data-letter-page");
      copy.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
      set(copy, { height: "auto", overflow: "visible", transform: `translateY(${-index * third - scroller.scrollTop}px)` });
      panel.firstElementChild?.replaceChildren(copy);
    });
  }

  // No fading here: opacity flattens the flap, and its outside would show through the lining.
  const moveAside = (part: HTMLElement, out: boolean, ms: number) => {
    const turn = part === flap ? ` ${FLAP_OPEN}` : "";
    const here = { transform: `translateY(0vh)${turn}` };
    const gone = { transform: `${DROPPED}${turn}` };
    return out ? move(part, here, gone, ms, "ease-in") : move(part, gone, here, ms);
  };

  async function open(still: boolean) {
    if (still) {
      set(dim, { opacity: 1 });
      set(letter, { visibility: "visible" });
      return;
    }
    const at = measure();
    copyPage();
    const [top, , bottom] = panels;
    set(top, { transform: TOP_FOLDED });
    set(bottom, { transform: BOTTOM_FOLDED });
    set(fold, { transform: at.inside, zIndex: 3 });
    stack(false);
    envelope.forEach((part) => set(part, { visibility: "visible", transform: at.home }));
    set(origin, { visibility: "hidden" });
    void move(dim, { opacity: 0 }, { opacity: 1 }, 420);
    await moveEnvelope(at.home, at.center, 430);
    set(fold, { visibility: "visible" });
    await move(flap, { transform: FLAP_SHUT }, { transform: FLAP_OPEN }, 340, EASE_BOTH);
    stack(true);
    await move(fold, { transform: at.inside }, { transform: at.above }, 420);
    set(fold, { zIndex: 6 });
    await Promise.all([
      move(fold, { transform: at.above }, { transform: at.flat }, 430, EASE_BOTH),
      ...envelope.map((part) => moveAside(part, true, 380)),
      wait(170).then(() => move(top, { transform: TOP_FOLDED }, { transform: FLAT }, 470, EASE_BOTH)),
      wait(320).then(() => move(bottom, { transform: BOTTOM_FOLDED }, { transform: FLAT }, 470, EASE_BOTH)),
    ]);
    if (disposed) return;
    set(letter, { visibility: "visible" });
    set(fold, { visibility: "hidden" });
  }

  async function close(still: boolean) {
    if (still || disposed) return;
    speed = CLOSE_SPEED;
    const at = measure();
    copyPage();
    const [top, , bottom] = panels;
    set(top, { transform: FLAT });
    set(bottom, { transform: FLAT });
    set(fold, { visibility: "visible", transform: at.flat, zIndex: 6 });
    set(letter, { visibility: "hidden" });
    set(origin, { visibility: "hidden" });
    envelope.forEach((part) => set(part, { visibility: "visible", transform: `${DROPPED}${part === flap ? ` ${FLAP_OPEN}` : ""}` }));
    stack(true);
    await Promise.all([
      move(bottom, { transform: FLAT }, { transform: BOTTOM_FOLDED }, 330, EASE_BOTH),
      wait(80).then(() => move(top, { transform: FLAT }, { transform: TOP_FOLDED }, 330, EASE_BOTH)),
      wait(120).then(() => Promise.all([
        move(fold, { transform: at.flat }, { transform: at.above }, 400, EASE_BOTH),
        ...envelope.map((part) => moveAside(part, false, 400)),
      ])),
    ]);
    set(fold, { zIndex: 3 });
    await move(fold, { transform: at.above }, { transform: at.inside }, 300, EASE_BOTH);
    stack(false);
    await move(flap, { transform: FLAP_OPEN }, { transform: FLAP_SHUT }, 260, EASE_BOTH);
    set(fold, { visibility: "hidden" });
    await Promise.all([moveEnvelope(at.center, at.home, 380), move(dim, { opacity: 1 }, { opacity: 0 }, 380)]);
  }

  function dispose() {
    disposed = true;
    timers.forEach((timer) => window.clearTimeout(timer));
    running.forEach((animation) => animation.cancel());
    [dim, ...envelope, fold, letter, ...panels].forEach((element) => element.removeAttribute("style"));
    origin.style.removeProperty("visibility");
  }

  return { open, close, dispose };
}
