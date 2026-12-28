/* A ring of letters circling the sun, drawn with plain WebGL2 so the page needs no 3D library.
   Shape, place and movement all come from the vertex number, so nothing is uploaded but the uniforms.
   Units are CSS pixels: a letter at depth 0 sits exactly where the page would put it. */

const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uView, uCenter, uTilt, uTargets[4];
uniform float uTime, uIntro, uDive, uRadius, uSize;
out vec2 vUv; out vec3 vPosition; flat out vec4 vSeed; flat out int vTopic;
const float DEPTH = 1000.;
vec4 seed(float n) { return fract(sin(n * vec4(12.9898, 78.233, 37.719, 93.989) + 1.7) * 43758.5453); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
void main() {
  vec4 h = seed(float(gl_InstanceID) + 1.);
  vSeed = h; vTopic = gl_InstanceID % 4;
  vec2 uv = vec2(float(gl_VertexID / 2) / 4. - 1., float(gl_VertexID % 2) * 2. - 1.);
  vUv = uv;

  float dive = clamp(uDive * 1.7 - h.x * .7, 0., 1.);
  float fall = dive * dive * (3. - 2. * dive);

  // Both halves of the envelope beat like wings.
  float beat = sin(uTime * (3.5 + 3. * h.y) + h.z * 6.28) * .55 + .15;
  vec3 p = vec3(uv.x * cos(beat), uv.y * .69, -abs(uv.x) * sin(beat));
  p *= uSize * (.65 + .75 * h.w) * smoothstep(0., .5, uIntro) * (1. - smoothstep(.86, 1., dive));

  float angle = 6.2832 * h.x + uTime * (.13 + .05 * h.y) - (1. - uIntro) * 2.5;
  p.xy = turn((h.y - .5) * 1.1 + fall * 6.2832) * p.xy;
  p.yz = turn((h.z - .5) * 1. + sin(uTime * .7 + h.w * 9.) * .25) * p.yz;
  p.xz = turn((angle - 1.5708) * (1. - fall)) * p.xz;

  float radius = uRadius * (.72 + .62 * h.z * h.z + .1 * sin(uTime * .4 + h.y * 9.)) * uIntro;
  vec3 ring = vec3(cos(angle) * radius, (h.w - .5) * uRadius * .22, sin(angle) * radius);
  ring.yz = turn(-.3 + uTilt.y) * ring.yz;
  ring.xy = turn(-.2 + uTilt.x) * ring.xy;
  ring.xy += uCenter;

  vec3 target = vec3(uTargets[vTopic], 0.);
  vec3 place = mix(ring, target, fall);
  place += sin(fall * 3.1416) * vec3((h.y - .5) * 260., -40. * h.z, 240. * h.w);
  p += place;
  vPosition = p;

  float w = 1. - p.z / DEPTH;
  vec2 screen = p.xy - uCenter + (uCenter - uView * .5) * w;
  gl_Position = vec4(screen * vec2(2., -2.) / uView, -p.z / 2000. * w, w);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vPosition; flat in vec4 vSeed; flat in int vTopic;
uniform vec3 uHaze; uniform float uLight;
out vec4 color;
const vec3 PAPER[4] = vec3[4](vec3(.706,.827,.667), vec3(.702,.784,.918), vec3(.922,.729,.808), vec3(.89,.812,.573));
const vec3 WAX[4] = vec3[4](vec3(.184,.42,.239), vec3(.184,.353,.573), vec3(.659,.196,.31), vec3(.604,.416,.078));
float fill(float d) { return smoothstep(fwidth(d), -fwidth(d), d); }
float box(vec2 p, vec2 size) { vec2 d = abs(p) - size; return max(d.x, d.y); }
void main() {
  vec2 p = vUv * vec2(1., .69);
  bool airmail = vSeed.y > .5;
  vec3 paper = airmail ? vec3(.992, .973, .93) : PAPER[vTopic];
  vec3 ink = paper;
  if (gl_FrontFacing) {
    float flap = p.y - .69 + (1. - abs(p.x)) * .78;
    ink = mix(ink, paper * .92, fill(-flap));
    ink = mix(ink, paper * .72, fill(abs(flap) - .012));
    ink = mix(ink, WAX[vTopic], fill(length(p + vec2(0., .09)) - .17));
    ink = mix(ink, WAX[vTopic] * 1.35, fill(abs(length(p + vec2(0., .09)) - .11) - .012));
  } else {
    ink = mix(ink, WAX[vTopic], fill(box(p - vec2(-.72, .4), vec2(.13, .16))));
    ink = mix(ink, paper * .66, fill(min(box(p - vec2(.1, .02), vec2(.42, .02)), box(p - vec2(.02, -.16), vec2(.34, .02)))));
  }
  if (airmail) {
    float edge = max(abs(p.x) - .92, abs(p.y) - .61);
    float stripe = fract((p.x + p.y) * 2.6);
    vec3 band = stripe < .32 ? vec3(.867, .525, .447) : stripe > .5 && stripe < .82 ? vec3(.498, .624, .761) : paper;
    ink = mix(ink, band, fill(-edge));
  }
  vec3 normal = normalize(cross(dFdx(vPosition), dFdy(vPosition)));
  ink *= .74 + .32 * abs(dot(normal, normalize(vec3(.35, -.6, .72))));
  ink = mix(ink, uHaze, clamp(-vPosition.z / 900., 0., .5));
  color = vec4(ink * uLight, 1.);
}`;

const INTRO_MS = 1900;
const DIVE_MS = 1700;
const VERTICES = 18;

export interface FlockScene {
  /** The sun the letters circle. */
  sun: HTMLElement;
  /** Everything above the desk. Nothing is drawn once it has scrolled away. */
  sky: HTMLElement;
  /** The envelopes on the desk, in the order of the topics. */
  envelopes: () => HTMLElement[];
  /** The device took the drawing surface back, so the drawn letters should return. */
  onLost: () => void;
}

function build(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Starts the letters. Returns null when the device cannot draw them, and the drawn ones stay instead. */
export function startLetterFlock(canvas: HTMLCanvasElement, { sun, sky, envelopes, onLost }: FlockScene) {
  const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "low-power" });
  const program = gl && build(gl);
  if (!gl || !program) return null;
  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    view: at("uView"), center: at("uCenter"), tilt: at("uTilt"), targets: at("uTargets"), time: at("uTime"), intro: at("uIntro"),
    dive: at("uDive"), radius: at("uRadius"), size: at("uSize"), haze: at("uHaze"), light: at("uLight"),
  };
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);

  let frame = 0;
  let last = 0;
  let time = 0;
  let intro = 0;
  let dive = 0;
  let goal = 0;
  let paused = false;
  let delivered = false;
  let width = 0;
  let height = 0;
  const pointer = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  const targets = new Float32Array(8);

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    wake();
  }

  /** The letters leave for the envelopes once those are in view, and come back at the top of the page. */
  function aim() {
    const first = envelopes().at(0)?.getBoundingClientRect();
    if (scrollY < 24) goal = 0;
    else if (scrollY > 60 && first && first.top + first.height / 2 < innerHeight) goal = 1;
  }

  function draw(now: number) {
    frame = 0;
    const step = Math.min(now - last, 50);
    last = now;
    time += step / 1000;
    intro = Math.min(1, intro + step / INTRO_MS);
    dive = goal > dive ? Math.min(1, dive + step / DIVE_MS) : Math.max(goal, dive - step / DIVE_MS);
    tilt.x += (pointer.x - tilt.x) * 0.05;
    tilt.y += (pointer.y - tilt.y) * 0.05;

    const boxes = envelopes().map((envelope) => envelope.getBoundingClientRect());
    boxes.slice(0, 4).forEach((box, index) => targets.set([box.x + box.width / 2, box.y + box.height * 0.45], index * 2));
    // A quiet topic has no envelope, so its letters go to the first one.
    for (let index = boxes.length; index < 4; index += 1) targets.copyWithin(index * 2, 0, 2);
    if (goal && dive > 0.62 && !delivered) {
      delivered = true;
      envelopes().forEach((envelope, index) => {
        envelope.querySelector(".wax-seal")?.animate([{ scale: 1 }, { scale: 1.32, offset: 0.3 }, { scale: 0.94, offset: 0.65 }, { scale: 1 }], { duration: 620, delay: index * 90, easing: "ease-out" });
      });
    } else if (!goal) delivered = false;

    const circle = sun.getBoundingClientRect();
    const styles = getComputedStyle(sky);
    const haze = styles.getPropertyValue("--flock-haze").split(" ").map(Number);
    // In front of the page only while they dive, so a letter never rests on top of the words.
    canvas.style.zIndex = goal && dive < 1 ? "3" : "0";
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    const ease = 1 - (1 - intro) ** 3;
    gl!.uniform2f(uniforms.view, width, height);
    gl!.uniform2f(uniforms.center, circle.x + circle.width / 2, circle.y + circle.height / 2);
    gl!.uniform2f(uniforms.tilt, tilt.x, tilt.y);
    gl!.uniform2fv(uniforms.targets, targets);
    gl!.uniform1f(uniforms.time, time);
    gl!.uniform1f(uniforms.intro, ease);
    gl!.uniform1f(uniforms.dive, dive);
    gl!.uniform1f(uniforms.radius, circle.width * 1.75);
    gl!.uniform1f(uniforms.size, circle.width * 0.125);
    gl!.uniform3f(uniforms.haze, haze[0], haze[1], haze[2]);
    gl!.uniform1f(uniforms.light, Number(styles.getPropertyValue("--flock-light")));
    if (dive < 1) gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, VERTICES, width < 640 ? 72 : 150);
    if (dive !== goal || (dive < 1 && sky.getBoundingClientRect().bottom > 0)) wake();
  }

  function wake() {
    if (paused || frame) return;
    frame = requestAnimationFrame((now) => { if (now - last > 100) last = now - 16; draw(now); });
  }

  const onScroll = () => { aim(); wake(); };
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = (event.clientX / width - 0.5) * 0.22;
    pointer.y = (event.clientY / height - 0.5) * -0.3;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("pointermove", onPointer, { passive: true });
  canvas.addEventListener("webglcontextlost", onLost);
  aim();
  dive = goal;

  function dispose() {
    paused = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    removeEventListener("scroll", onScroll);
    removeEventListener("pointermove", onPointer);
    canvas.removeEventListener("webglcontextlost", onLost);
  }

  return {
    pause(value: boolean) { paused = value; cancelAnimationFrame(frame); frame = 0; wake(); },
    dispose,
  };
}
