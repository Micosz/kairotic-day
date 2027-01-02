import { css } from "uebersicht";

// Apple Liquid Glass design tokens (macOS 26 / VisionOS translucent glass aesthetic).
// High-clarity refractive glass over rich desktop wallpapers, keeping Kairotic Day's course inks & semantic cues.
const glass = {
  GLASS_BG_TOP: "rgba(255, 255, 255, 0.16)",
  GLASS_BG_MID: "rgba(255, 255, 255, 0.08)",
  GLASS_BG_BOT: "rgba(18, 12, 16, 0.24)",
  GLASS_SCRIM: "rgba(16, 11, 14, 0.22)",
  SURFACE: "rgba(255, 255, 255, 0.09)",
  SURFACE_HOVER: "rgba(255, 255, 255, 0.16)",
  SURFACE_STRONG: "rgba(255, 255, 255, 0.14)",
  TRACK: "rgba(0, 0, 0, 0.20)",
  THUMB: "rgba(255, 255, 255, 0.24)",
  RIM_TOP: "rgba(255, 255, 255, 0.44)",
  RIM_LEFT: "rgba(255, 255, 255, 0.24)",
  RIM_BOT: "rgba(255, 255, 255, 0.10)",
  BORDER: "rgba(255, 255, 255, 0.17)",
  BORDER_STRONG: "rgba(255, 255, 255, 0.28)",
  DIVIDER: "rgba(255, 255, 255, 0.11)",
  INK: "#ffffff",
  INK_SOFT: "rgba(255, 255, 255, 0.88)",
  QUIET: "rgba(255, 255, 255, 0.62)",
  FAINT: "rgba(255, 255, 255, 0.36)",
  ORB_BG: "rgba(255, 255, 255, 0.95)",
  ORB_INK: "#1b1416",
  ACCENT: "#b7c6a9",
  ACCENT_BG: "rgba(183, 198, 169, 0.24)",
  ACCENT_BORDER: "rgba(183, 198, 169, 0.42)",
  WARM_INK: "#ffd0b8",
  WARM_BG: "rgba(232, 112, 74, 0.30)",
  WARM_BORDER: "rgba(255, 166, 132, 0.42)",
  SUN_INK: "#ffb5a8",
  SHADOW_DEEP: "rgba(0, 0, 0, 0.46)",
  SHADOW_SOFT: "rgba(0, 0, 0, 0.22)",
};

const vars = (p) => Object.entries(p).map(([k, v]) => `--${k}: ${v};`).join("\n");

// Native Apple SF Pro for Latin & tabular numerals; crisp bundled IBM Plex Sans Thai for Thai glyphs.
export const FONT = `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "TF Plex Thai", "Sukhumvit Set", sans-serif`;
export const DISPLAY = `-apple-system, BlinkMacSystemFont, "SF Pro Display", "TF Plex Thai", "Sukhumvit Set", sans-serif`;

export const SPRING = "cubic-bezier(0.22, 1, 0.36, 1)";
export const BOUNCE = "cubic-bezier(0.34, 1.56, 0.64, 1)";

export const sheet = css`
  ${vars(glass)}
  position: relative;
  box-sizing: border-box;
  font-family: ${FONT};
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--INK);
  background:
    linear-gradient(150deg, var(--GLASS_BG_TOP) 0%, var(--GLASS_BG_MID) 44%, var(--GLASS_BG_BOT) 100%),
    var(--GLASS_SCRIM);
  backdrop-filter: blur(30px) saturate(1.75) brightness(1.03);
  -webkit-backdrop-filter: blur(30px) saturate(1.75) brightness(1.03);
  border-radius: 26px;
  box-shadow:
    inset 0 1px 0 0 var(--RIM_TOP),
    inset 1px 0 0 0 var(--RIM_LEFT),
    inset 0 -1px 0 0 var(--RIM_BOT),
    0 0 0 1px var(--BORDER),
    0 24px 50px -16px var(--SHADOW_DEEP),
    0 4px 16px -4px var(--SHADOW_SOFT);
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
  animation: tf-enter 0.95s ${SPRING} both;

  /* Top-left liquid glass curved lens highlight */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: radial-gradient(120% 70% at var(--mx, 12%) var(--my, 0%), rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.02) 48%, transparent 72%);
    pointer-events: none;
    z-index: 1;
  }

  /* Specular glass light sweep on hover */
  &::after {
    content: "";
    position: absolute;
    top: -30%;
    left: -75%;
    width: 55%;
    height: 160%;
    background: linear-gradient(
      105deg,
      transparent 0%,
      rgba(255, 255, 255, 0.03) 35%,
      rgba(255, 255, 255, 0.14) 50%,
      rgba(255, 255, 255, 0.03) 65%,
      transparent 100%
    );
    transform: translateX(0) skewX(-18deg);
    opacity: 0;
    pointer-events: none;
    z-index: 2;
  }

  &:hover {
    box-shadow:
      inset 0 1px 0 0 rgba(255, 255, 255, 0.56),
      inset 1px 0 0 0 rgba(255, 255, 255, 0.30),
      inset 0 -1px 0 0 rgba(255, 255, 255, 0.12),
      0 0 0 1px var(--BORDER_STRONG),
      0 28px 56px -16px rgba(0, 0, 0, 0.52),
      0 6px 20px -4px var(--SHADOW_SOFT);
  }
  &:hover::after {
    animation: tf-glint 0.95s ${SPRING} forwards;
  }

  * { box-sizing: border-box; }
  p { margin: 0; }
  button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; padding: 0; }
  button:disabled { cursor: default; opacity: 0.42; }
  button:focus-visible { outline: 2px solid rgba(255, 255, 255, 0.85); outline-offset: 2px; border-radius: 10px; }
  &:hover .aux, &:focus-within .aux { opacity: 1; transform: translateY(0); pointer-events: auto; }

  @media (prefers-reduced-motion: no-preference) {
    transition: box-shadow 0.32s ${SPRING};
    button {
      transition:
        background-color 0.18s ${SPRING},
        border-color 0.18s ${SPRING},
        color 0.18s ${SPRING},
        transform 0.22s ${BOUNCE},
        box-shadow 0.22s ${SPRING},
        opacity 0.18s ease-out;
    }
    button:active:not(:disabled) { transform: scale(0.93); }
    .aux { transition: opacity 0.24s ${SPRING}, transform 0.28s ${SPRING}; }
    .busy svg { animation: tf-spin 0.85s linear infinite; }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    &:hover::after { animation: none; }
    * { animation: none !important; transition: none !important; }
  }

  @keyframes tf-enter {
    from { opacity: 0; transform: perspective(900px) translateY(34px) rotateX(-16deg) scale(0.96); }
    to { opacity: 1; transform: perspective(900px) translateY(0) rotateX(0) scale(1); }
  }
  @keyframes tf-glint {
    0% { opacity: 0; transform: translateX(0) skewX(-18deg); }
    20% { opacity: 1; }
    100% { opacity: 0; transform: translateX(340%) skewX(-18deg); }
  }
  @keyframes tf-spin { to { transform: rotate(360deg); } }
`;

export const head = css`
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 17px 18px 11px 20px;

  .title-wrap {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  h1 {
    margin: 0;
    font-family: ${DISPLAY};
    font-weight: 600;
    font-size: 18px;
    line-height: 1.25;
    letter-spacing: -0.02em;
    color: var(--INK);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-shadow: 0 1px 10px rgba(0, 0, 0, 0.18);
  }
  .actions {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
  }
`;

export const bodyPane = css`
  position: relative;
  z-index: 3;
  padding: 0 18px 10px 18px;
`;

export const footerBar = css`
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 32px;
  padding: 0 14px 4px 20px;

  .foot-left {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-size: 11px;
    color: var(--FAINT);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .brand {
    font-weight: 600;
    letter-spacing: -0.015em;
    color: var(--FAINT);
    em { font-style: normal; color: var(--QUIET); }
  }
  .aux {
    display: flex;
    align-items: center;
    gap: 3px;
    padding: 2px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.12);
    opacity: 0;
    transform: translateY(4px);
    pointer-events: none;
  }
  .aux button {
    height: 22px;
    min-width: 24px;
    padding: 0 7px;
    border-radius: 99px;
    color: var(--INK_SOFT);
    font-size: 11px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
  }
  .aux button:hover:not(:disabled) {
    background: var(--SURFACE_HOVER);
    color: var(--INK);
  }
`;

export const glassPill = css`
  height: 28px;
  padding: 0 12px !important;
  border-radius: 99px;
  background: var(--SURFACE_STRONG);
  border: 1px solid var(--BORDER) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 2px 8px rgba(0, 0, 0, 0.16);
  color: var(--INK);
  font-size: 12px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  white-space: nowrap;
  &:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.22);
    border-color: var(--BORDER_STRONG) !important;
    transform: translateY(-1px);
  }
`;

export const glassCircleBtn = css`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--SURFACE);
  border: 1px solid var(--BORDER) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
  color: var(--INK_SOFT);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  &:hover:not(:disabled) {
    background: var(--SURFACE_HOVER);
    border-color: var(--BORDER_STRONG) !important;
    color: var(--INK);
    transform: scale(1.06);
  }
`;

export const primary = css`
  background: var(--ORB_BG) !important;
  color: var(--ORB_INK) !important;
  height: 30px;
  padding: 0 14px !important;
  border-radius: 99px;
  font-weight: 600;
  font-size: 12.5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  box-shadow: 0 4px 14px rgba(255, 255, 255, 0.22);
  &:hover:not(:disabled) {
    background: #ffffff !important;
    transform: translateY(-1px);
    box-shadow: 0 6px 18px rgba(255, 255, 255, 0.30);
  }
`;

export const statusCapsule = css`
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 11px;
  border-radius: 99px;
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  background: var(--SURFACE);
  border: 1px solid var(--BORDER);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  color: var(--INK_SOFT);
  &[data-warm="true"] {
    background: var(--WARM_BG);
    border-color: var(--WARM_BORDER);
    color: var(--WARM_INK);
  }
`;

export const moreBtn = css`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 10px;
  margin-top: 6px;
  border-radius: 99px;
  background: var(--SURFACE);
  border: 1px solid var(--DIVIDER) !important;
  color: var(--QUIET);
  font-size: 11.5px;
  font-weight: 500;
  &:hover {
    background: var(--SURFACE_HOVER);
    color: var(--INK);
    transform: translateY(-1px);
  }
`;

// Fades in late, so a normal quick load never flashes it.
// Pairs calm startup copy with soft Liquid Glass shimmer bars above the river scene.
export const startingNote = css`
  padding: 12px 2px 6px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: tf-late 0.55s ease-out 0.35s both;

  .shimmer-stack {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .shimmer-bar {
    display: block;
    height: 11px;
    border-radius: 99px;
    background: linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.08) 0%,
      rgba(255, 255, 255, 0.24) 50%,
      rgba(255, 255, 255, 0.08) 100%
    );
    background-size: 220% 100%;
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
    animation: tf-glass-shimmer 1.7s ease-in-out infinite;
  }
  .shimmer-bar.wide { width: 88%; height: 14px; }
  .shimmer-bar.mid { width: 64%; animation-delay: 0.18s; }
  .shimmer-bar.short { width: 42%; animation-delay: 0.36s; }

  @keyframes tf-late { from { opacity: 0; transform: translateY(6px); } }
  @keyframes tf-glass-shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
`;

export const quiet = css`
  color: var(--QUIET);
  font-size: 12.5px;
`;

// Apple Reminders-style circular glass checkbox with spring check-pop and stroke-draw animation.
export const check = css`
  flex: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.42) !important;
  background: rgba(255, 255, 255, 0.06) !important;
  display: grid;
  place-items: center;
  padding: 0;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);

  &:hover:not(:disabled) {
    border-color: rgba(255, 255, 255, 0.85) !important;
    background: rgba(255, 255, 255, 0.16) !important;
    transform: scale(1.1);
  }
  &[aria-checked="true"] {
    background: var(--ORB_BG) !important;
    border-color: var(--ORB_BG) !important;
    color: var(--ORB_INK);
    box-shadow: 0 0 12px rgba(255, 255, 255, 0.34);
    animation: tf-check-pop 0.34s ${BOUNCE};
  }
  svg path {
    stroke-dasharray: 16;
    stroke-dashoffset: 0;
    animation: tf-check-draw 0.24s ease-out both;
  }
  @keyframes tf-check-pop {
    0% { transform: scale(0.76); }
    55% { transform: scale(1.16); }
    100% { transform: scale(1); }
  }
  @keyframes tf-check-draw {
    from { stroke-dashoffset: 16; }
    to { stroke-dashoffset: 0; }
  }
`;
