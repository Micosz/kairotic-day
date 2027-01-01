import { React, css } from "uebersicht";
import { SPRING } from "./theme.js";

// One river runs behind all three widgets: tasks are paper boats folded from lecture sheets,
// to-dos are floating lanterns, and the calendar shows the real sun or moon above the water.
// Only HTML wrappers move, and only by transform/opacity, so the compositor does the work
// (WebKit animates elements inside an <svg> on the main thread).
const river = css`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 104px;
  z-index: 0;
  pointer-events: none;
  transform-origin: 50% 100%;
  transition: transform 1.6s ${SPRING};

  /* Close-up while the companion starts; the camera pulls back once data arrives. */
  &[data-close="true"] { transform: scale(1.75); }

  .drift {
    position: absolute;
    inset: 0;
    transition: transform 0.6s ${SPRING};
  }
  .far { transform: translateX(calc(var(--px, 0) * -4px)); }
  .mid { transform: translateX(calc(var(--px, 0) * -9px)); }
  .near { transform: translateX(calc(var(--px, 0) * -16px)); }

  .wave {
    position: absolute;
    left: -20px;
    bottom: 0;
    width: calc(200% + 80px);
    animation: tf-wave 17s linear infinite;
  }
  .wave svg { display: block; width: 100%; height: 100%; }
  .wave.w1 { height: 48px; color: rgba(222, 236, 208, 0.15); animation-duration: 29s; animation-direction: reverse; }
  .wave.w2 { height: 41px; color: rgba(222, 236, 208, 0.16); animation-duration: 21s; }
  .wave.w3 { height: 33px; color: rgba(8, 58, 28, 0.38); animation-duration: 14s; }

  .glint {
    position: absolute;
    height: 1.5px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.75);
    opacity: 0;
    animation: tf-twinkle 5s ease-in-out infinite;
  }

  .spot { position: absolute; bottom: 33px; transition: left 1.4s ${SPRING}; }
  .spot.back { bottom: 38px; }
  .bob { transform-origin: 50% 90%; animation: tf-bob 4.6s ease-in-out infinite; }
  .bob svg { display: block; overflow: visible; }

  .arrive { animation: tf-arrive 1.8s ${SPRING} both; }
  .sail { transition: transform 1s cubic-bezier(0.5, 0, 0.8, 0.4), opacity 0.4s ease-in 0.6s; }
  .sail.gone { transform: translateX(420px); opacity: 0; }

  .crossing { position: absolute; inset: 0; animation: tf-cross 9s linear infinite; }
  .crossing .spot { left: 44%; }
  .wake {
    position: absolute;
    right: 88%;
    bottom: 2px;
    width: 74px;
    height: 2px;
    border-radius: 2px;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.7));
  }

  .lantern { transition: transform 2.4s cubic-bezier(0.3, 0, 0.3, 1), opacity 1.1s ease-in 1.1s; }
  .lantern.up { transform: translate(18px, -150px) scale(0.6); opacity: 0; }
  .halo {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 62px;
    height: 62px;
    margin: -31px 0 0 -31px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 190, 110, 0.52) 0%, rgba(255, 170, 90, 0.16) 42%, transparent 70%);
    animation: tf-flicker 3.4s ease-in-out infinite;
  }

  .orb {
    position: absolute;
    bottom: 25px;
    width: 25px;
    margin-left: -12.5px;
    transition: left 2s ${SPRING};
  }
  .orb .rise { animation: tf-rise 2.2s ${SPRING} both; }
  .orb svg { display: block; overflow: visible; }
  .orb .aura {
    position: absolute;
    left: -38px;
    top: -38px;
    width: 102px;
    height: 102px;
    border-radius: 50%;
    animation: tf-flicker 7s ease-in-out infinite;
  }
  .orb .path {
    position: absolute;
    left: 4.5px;
    top: 27px;
    width: 16px;
    display: grid;
    justify-items: center;
    gap: 4px;
  }
  .orb .path i { height: 1.5px; border-radius: 2px; background: currentColor; animation: tf-shimmer 3.2s ease-in-out infinite; }

  @keyframes tf-wave { to { transform: translateX(-50%); } }
  @keyframes tf-bob {
    0%, 100% { transform: translateY(0) rotate(-2.6deg); }
    50% { transform: translateY(2.5px) rotate(2.6deg); }
  }
  @keyframes tf-arrive { from { transform: translateX(-160px); opacity: 0; } }
  @keyframes tf-cross { from { transform: translateX(-65%); } to { transform: translateX(75%); } }
  @keyframes tf-rise { from { transform: translateY(34px); opacity: 0; } }
  @keyframes tf-flicker { 0%, 100% { opacity: 0.72; } 45% { opacity: 1; } 60% { opacity: 0.84; } }
  @keyframes tf-shimmer { 0%, 100% { transform: scaleX(1); opacity: 0.55; } 50% { transform: scaleX(0.55); opacity: 0.25; } }
  @keyframes tf-twinkle { 0%, 70%, 100% { opacity: 0; transform: scaleX(0.4); } 85% { opacity: 0.7; transform: scaleX(1); } }
`;

// Two identical 400-unit periods per half, so shifting by half the width loops without a seam.
const WAVE = [0, 200, 400, 600].map((x) => `C${x + 50} 0 ${x + 60} 0 ${x + 100} 7 S${x + 150} 14 ${x + 200} 7`).join(" ");
const Wave = ({ className }) => (
  <div className={`wave ${className}`}>
    <svg viewBox="0 0 800 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M0 7 ${WAVE} V40 H0 Z`} fill="currentColor" />
    </svg>
  </div>
);

const GLINTS = [[8, 29, 14], [48, 14, 20], [62, 24, 12], [76, 11, 16], [90, 21, 12]];

export function River({ close, sky, children }) {
  return (
    <div className={river} data-close={!!close} aria-hidden="true">
      {sky}
      <div className="drift far"><Wave className="w1" /></div>
      <div className="drift mid">
        <Wave className="w2" />
        {children}
      </div>
      <div className="drift near">
        <Wave className="w3" />
        {GLINTS.map(([left, bottom, width], i) => (
          <i key={left} className="glint" style={{ left: `${left}%`, bottom, width, animationDelay: `${i * -1.3}s` }} />
        ))}
      </div>
    </div>
  );
}

function PaperBoat({ size, flag, warm }) {
  const paper = warm ? ["#fff1df", "#ffd3ab", "#f3b483"] : ["#ffffff", "#e3ecd9", "#bfd0b1"];
  return (
    <svg width={size} height={size * 0.66} viewBox="0 0 64 42">
      {flag && <path d="M32 3V-9l12 4.5L32 0" fill={flag} stroke="#fff" strokeWidth="0.8" strokeLinejoin="round" />}
      <path d="M32 3 16 28h16Z" fill={paper[0]} />
      <path d="M32 3 48 28H32Z" fill={paper[2]} />
      <path d="M2 17 32 27 17 40Z" fill={paper[0]} />
      <path d="M62 17 32 27 47 40Z" fill={paper[2]} />
      <path d="M32 27 17 40h30Z" fill={paper[1]} />
    </svg>
  );
}

export function Boat({ left, size = 34, back, flag, warm, gone, delay = 0 }) {
  return (
    <div className={`spot${back ? " back" : ""}`} style={{ left }}>
      <div className="arrive" style={{ animationDelay: `${delay}ms` }}>
        <div className={`sail${gone ? " gone" : ""}`}>
          <div className="bob" style={{ animationDelay: `${delay * -7}ms` }}>
            <PaperBoat size={size} flag={flag} warm={warm} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CrossingBoat() {
  return (
    <div className="crossing">
      <div className="spot">
        <i className="wake" />
        <div className="bob"><PaperBoat size={36} /></div>
      </div>
    </div>
  );
}

export function Lantern({ left, up, delay = 0 }) {
  return (
    <div className="spot" style={{ left }}>
      <div className={`lantern${up ? " up" : ""}`}>
        <div className="bob" style={{ animationDelay: `${-delay}ms` }}>
          <i className="halo" style={{ animationDelay: `${-delay}ms` }} />
          <svg width="17" height="21" viewBox="0 0 17 21" style={{ position: "relative" }}>
            <path d="M3 3Q8.500 0 14 3L15.500 17H1.500Z" fill="#ffcf8f" />
            <path d="M8.500 1.600Q12 1.600 14 3L15.500 17H8.500Z" fill="#f2a55f" />
            <ellipse cx="8.500" cy="13" rx="3" ry="4" fill="#fff4d6" />
            <path d="M0 17h17l-2 4H2Z" fill="#5d7f4c" />
          </svg>
        </div>
      </div>
    </div>
  );
}

const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
// 0 = new, 0.5 = full, seen from the northern hemisphere.
export const moonPhase = (now) => ((((now - NEW_MOON) / 86400000) % SYNODIC) + SYNODIC) % SYNODIC / SYNODIC;

export function litMoon(phase, r = 15) {
  const waxing = phase < 0.5;
  const k = Math.cos(phase * 2 * Math.PI); // 1 at new, -1 at full
  const crescent = k > 0;
  return `M${r} 0A${r} ${r} 0 0 ${waxing ? 1 : 0} ${r} ${2 * r}`
    + `A${(Math.abs(k) * r).toFixed(2)} ${r} 0 0 ${waxing === crescent ? 0 : 1} ${r} 0Z`;
}

// shortcut: day is fixed at 06:00-18:00, use the location's real sunrise if that ever looks wrong.
export function Orb({ now }) {
  const date = new Date(now);
  const hour = date.getHours() + date.getMinutes() / 60;
  const day = hour >= 6 && hour < 18;
  const progress = ((hour + (day ? 18 : 6)) % 24) / 12;
  const color = day ? "#ffe2a0" : "#f4f1dc";
  return (
    <div className="orb" style={{ left: `${28 + progress * 44}%`, color }}>
      <div className="rise">
        <i className="aura" style={{ background: `radial-gradient(circle, ${day ? "rgba(255,214,130,.42)" : "rgba(240,244,214,.32)"}, transparent 68%)` }} />
        <svg width="25" height="25" viewBox="0 0 30 30">
          <circle cx="15" cy="15" r="15" fill={color} opacity={day ? 1 : 0.16} />
          {!day && <path d={litMoon(moonPhase(now))} fill={color} />}
        </svg>
        <span className="path">
          {[15, 10, 6].map((w, i) => <i key={w} style={{ width: w, animationDelay: `${i * -0.7}s` }} />)}
        </span>
      </div>
    </div>
  );
}
