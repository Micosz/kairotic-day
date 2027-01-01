// Bundled open-source WOFF2 fonts (SIL OFL 1.1): IBM Plex Sans Thai + Newsreader.
// Served statically by Übersicht from /taskflow.widget/lib/fonts/.
const BASE = "/taskflow.widget/lib/fonts";

const THAI_RANGE = "U+02D7, U+0303, U+0331, U+0E01-0E5B, U+200C-200D, U+25CC";
const LATIN_RANGE =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";

export const FONT_FACE_CSS = `
@font-face {
  font-family: "TF Plex Thai";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("${BASE}/plex-thai-400-normal.woff2") format("woff2");
  unicode-range: ${THAI_RANGE};
}
@font-face {
  font-family: "TF Plex Thai";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("${BASE}/plex-latin-400-normal.woff2") format("woff2");
  unicode-range: ${LATIN_RANGE};
}
@font-face {
  font-family: "TF Plex Thai";
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url("${BASE}/plex-thai-500-normal.woff2") format("woff2");
  unicode-range: ${THAI_RANGE};
}
@font-face {
  font-family: "TF Plex Thai";
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url("${BASE}/plex-latin-500-normal.woff2") format("woff2");
  unicode-range: ${LATIN_RANGE};
}
@font-face {
  font-family: "TF Plex Thai";
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url("${BASE}/plex-thai-600-normal.woff2") format("woff2");
  unicode-range: ${THAI_RANGE};
}
@font-face {
  font-family: "TF Plex Thai";
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url("${BASE}/plex-latin-600-normal.woff2") format("woff2");
  unicode-range: ${LATIN_RANGE};
}
@font-face {
  font-family: "TF Newsreader";
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url("${BASE}/newsreader-latin-500-normal.woff2") format("woff2");
  unicode-range: ${LATIN_RANGE};
}
@font-face {
  font-family: "TF Newsreader";
  font-style: italic;
  font-weight: 400;
  font-display: swap;
  src: url("${BASE}/newsreader-latin-400-italic.woff2") format("woff2");
  unicode-range: ${LATIN_RANGE};
}
`;
