// The eight step drawings, in the idiom of PlatterDrawing: 2:1 isometric, 2px ink keylines, flat fills.
// Each one shows the earlier state ghosted in plate gray, the new part solid (the belt in brick red),
// a dashed outline where the part goes, and an arrow. Labels are HTML (see DrawingFrame).
import type { ReactNode } from "react";
import type { DrawingKey } from "../lib/step-groups";
import { Badge } from "./Evidence";
import { DrawingFrame } from "./DrawingFrame";
import type { DrawingLabel } from "./DrawingFrame";
import { VerdictMark } from "./Marks";

const INK = "#111111";
const PAPER = "#FFFFFF";
const PLATE = "#D9D9D9";
const BRICK = "#E53935";
const SKY = "#AEE1FF";
const DASH = "7 6";

type P = [number, number];
type Look = "ghost" | "solid" | "dashed";

const EX: P = [2, 1];
const EY: P = [-2, 1];
const add = (p: P, q: P, k = 1): P => [p[0] + q[0] * k, p[1] + q[1] * k];
const pts = (...ps: P[]): string => ps.map((p) => `${p[0]},${p[1]}`).join(" ");
const r1 = (n: number): number => Math.round(n * 10) / 10;

function dashProps(look: Look) {
  return look === "dashed" ? { fill: "none", strokeDasharray: DASH } : {};
}

/** A block seen from above: `k` is the back corner of the top face, `a` runs down-right, `b` down-left. */
function Box({ k, a, b, h, look }: { k: P; a: number; b: number; h: number; look: Look }) {
  const A = add(k, EX, a);
  const B = add(A, EY, b);
  const C = add(k, EY, b);
  const down = (p: P): P => [p[0], p[1] + h];
  const fill = (solid: string): string => (look === "ghost" ? PLATE : solid);
  const d = dashProps(look);
  return (
    <g>
      <polygon points={pts(C, B, down(B), down(C))} fill={fill(PAPER)} {...d} />
      <polygon points={pts(A, B, down(B), down(A))} fill={fill(PLATE)} {...d} />
      <polygon points={pts(k, A, B, C)} fill={fill(PAPER)} {...d} />
    </g>
  );
}

/** A round part: `cy` is the centre of the top face. */
function Cyl({ cx, cy, rx, ry, h, look, top }: { cx: number; cy: number; rx: number; ry: number; h: number; look: Look; top?: string }) {
  const fill = (solid: string): string => (look === "ghost" ? PLATE : solid);
  const d = dashProps(look);
  return (
    <g>
      <path
        d={`M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy} L${cx + rx} ${cy + h} A${rx} ${ry} 0 0 1 ${cx - rx} ${cy + h} Z`}
        fill={fill(PLATE)}
        {...d}
      />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill(top ?? PAPER)} {...d} />
    </g>
  );
}

function Arrow({ x1, y1, x2, y2, dashed = true }: { x1: number; y1: number; x2: number; y2: number; dashed?: boolean }) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const len = 16;
  const spread = 0.5;
  const head = `M${r1(x2 - len * Math.cos(ang - spread))} ${r1(y2 - len * Math.sin(ang - spread))} L${x2} ${y2} L${r1(x2 - len * Math.cos(ang + spread))} ${r1(y2 - len * Math.sin(ang + spread))}`;
  return (
    <g strokeWidth="2.5">
      <path d={`M${x1} ${y1} L${x2} ${y2}`} {...(dashed ? { strokeDasharray: "9 8" } : {})} />
      <path d={head} />
    </g>
  );
}

/** A finger or thumb: a rounded bar from (x1,y1) to (x2,y2). */
function Digit({ x1, y1, x2, y2, r, look }: { x1: number; y1: number; x2: number; y2: number; r: number; look: Look }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <rect
      x={r1((x1 + x2) / 2 - len / 2 - r)}
      y={r1((y1 + y2) / 2 - r)}
      width={r1(len + 2 * r)}
      height={2 * r}
      rx={r}
      transform={`rotate(${r1(deg)} ${r1((x1 + x2) / 2)} ${r1((y1 + y2) / 2)})`}
      fill={look === "dashed" ? "none" : look === "ghost" ? PLATE : PAPER}
      {...(look === "dashed" ? { strokeDasharray: DASH } : {})}
    />
  );
}

/** A belt line: ink keyline round a brick red band, as in the main drawing. */
function BeltPath({ d, width = 7 }: { d: string; width?: number }) {
  return (
    <g>
      <path d={d} strokeWidth={width + 5} />
      <path d={d} stroke={BRICK} strokeWidth={width} />
    </g>
  );
}

/** The platter turned upside down. Centre of the outer rim is (cx, cy); `s` scales the whole part. */
function Underside({ uid, cx, cy, s, look }: { uid: string; cx: number; cy: number; s: number; look: Look }) {
  const face = (solid: string): string => (look === "ghost" ? PLATE : solid);
  const d = dashProps(look);
  const dashed = look === "dashed";
  return (
    <g transform={`translate(${r1(cx - 250 * s)} ${r1(cy - 268 * s)}) scale(${s})`}>
      {dashed ? null : (
        <defs>
          <clipPath id={`${uid}-in`}>
            <ellipse cx="250" cy="268" rx="188" ry="94" />
          </clipPath>
          <clipPath id={`${uid}-hub`}>
            <ellipse cx="250" cy="270" rx="70" ry="35" />
          </clipPath>
        </defs>
      )}
      <path d="M50 268 A200 100 0 0 0 450 268 L450 298 A200 100 0 0 1 50 298 Z" fill={face(PLATE)} {...d} />
      <ellipse cx="250" cy="268" rx="200" ry="100" fill={face(PAPER)} {...d} />
      <ellipse cx="250" cy="268" rx="188" ry="94" fill={face(PLATE)} {...d} />
      {dashed ? null : (
        <g clipPath={`url(#${uid}-in)`}>
          <ellipse cx="250" cy="290" rx="188" ry="94" fill={face(PAPER)} />
        </g>
      )}
      {dashed ? null : <ellipse cx="250" cy="268" rx="188" ry="94" />}
      {dashed ? null : <ellipse cx="374" cy="318" rx="17" ry="8.5" fill={SKY} />}
      <path d="M166 270 A84 42 0 0 0 334 270 L334 290 A84 42 0 0 1 166 290 Z" fill={face(PLATE)} {...d} />
      <ellipse cx="250" cy="270" rx="84" ry="42" fill={face(PAPER)} {...d} />
      <ellipse cx="250" cy="270" rx="70" ry="35" fill={face(PLATE)} {...d} />
      {dashed ? null : (
        <g clipPath={`url(#${uid}-hub)`}>
          <ellipse cx="250" cy="284" rx="70" ry="35" fill={face(PAPER)} />
        </g>
      )}
      {dashed ? null : <ellipse cx="250" cy="270" rx="70" ry="35" />}
      {dashed ? null : <ellipse cx="250" cy="290" rx="10" ry="5" fill={INK} stroke="none" />}
    </g>
  );
}

/** The deck with its spindle and motor pulley, all ghosted. */
function Deck() {
  return (
    <g>
      <Box k={[360, 170]} a={120} b={120} h={18} look="ghost" />
      <Cyl cx={540} cy={272} rx={12} ry={6} h={28} look="ghost" />
      <Cyl cx={360} cy={256} rx={7} ry={3.5} h={34} look="ghost" />
    </g>
  );
}

const SEATED: P = [556, 226];
const OUT: P = [476, 266];

/** The wall and its socket, ghosted. */
function Wall() {
  return (
    <g>
      <Box k={[500, 70]} a={90} b={8} h={200} look="ghost" />
      <polygon points="540,206 600,236 600,286 540,256" fill={PAPER} />
      <path d="M556 228 L556 244 M582 241 L582 257" strokeWidth="3" />
    </g>
  );
}

function Plug({ k, look }: { k: P; look: Look }) {
  return <Box k={k} a={14} b={26} h={26} look={look} />;
}

/** Marker for the shared look of all step drawings. */
function Scene({ id, title, desc, labels, children }: { id: string; title: string; desc: string; labels?: DrawingLabel[]; children: ReactNode }) {
  return (
    <DrawingFrame
      id={id}
      title={title}
      desc={desc}
      className="step-drawing"
      drawing={id.split("-").slice(-1)[0] ?? id}
      {...(labels ? { labels } : {})}
    >
      {children}
    </DrawingFrame>
  );
}

function UnplugDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      title="Unplug the turntable at the wall"
      desc="The turntable, in gray, stands on the left. On the right a plug sits in a wall socket. A dashed arrow shows the plug pulled out, and a dashed outline marks where it ends up."
      labels={[
        { x: 20, y: 424, children: "Turntable" },
        { x: 700, y: 330, align: "end", children: "Wall socket" },
        { x: 300, y: 214, align: "end", children: "Pull the plug out" },
      ]}
    >
      <Box k={[190, 250]} a={70} b={70} h={22} look="ghost" />
      <Cyl cx={190} cy={300} rx={88} ry={44} h={14} look="ghost" />
      <Wall />
      <path d="M518 272 C 520 360, 400 380, 332 330" />
      <Plug k={OUT} look="dashed" />
      <Plug k={SEATED} look="solid" />
      <Arrow x1={548} y1={206} x2={470} y2={238} />
    </Scene>
  );
}

function LiftDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      title="Lift the platter straight up off the spindle"
      desc="The deck, spindle and motor pulley are gray. The platter sits on the spindle. A dashed outline shows the platter lifted straight up, with a dashed arrow beside it."
      labels={[
        { x: 360, y: 424, align: "middle", children: "Deck and spindle" },
        { x: 560, y: 150, children: "Straight up" },
        { x: 150, y: 236, align: "end", children: "Platter" },
      ]}
    >
      <Deck />
      <Cyl cx={360} cy={236} rx={130} ry={65} h={20} look="solid" />
      <ellipse cx="360" cy="236" rx="6" ry="3" fill={INK} stroke="none" />
      <Cyl cx={360} cy={66} rx={130} ry={65} h={20} look="dashed" />
      <Arrow x1={540} y1={236} x2={540} y2={90} />
      <path d="M150 236 L228 236" />
    </Scene>
  );
}

function TurnDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      title="Turn the platter upside down"
      desc="The deck is gray. The platter, right way up, is on the left. A dashed outline on the right shows it upside down, with the drive rim facing you. A curved arrow joins them."
      labels={[
        { x: 170, y: 214, align: "middle", children: "Right way up" },
        { x: 540, y: 300, align: "middle", children: "Upside down" },
        { x: 360, y: 424, align: "middle", children: "Rim faces you" },
      ]}
    >
      <Box k={[360, 270]} a={70} b={70} h={16} look="ghost" />
      <Cyl cx={360} cy={306} rx={7} ry={3.5} h={34} look="ghost" />
      <Cyl cx={170} cy={120} rx={110} ry={55} h={20} look="solid" />
      <ellipse cx="170" cy="120" rx="6" ry="3" fill={INK} stroke="none" />
      <Underside uid={`${id}-u`} cx={540} cy={170} s={0.55} look="dashed" />
      <g strokeWidth="2.5">
        <path d="M300 60 C 360 10, 440 20, 480 60" strokeDasharray="9 8" />
        <path d="M462 56 L482 62 L478 42" />
      </g>
    </Scene>
  );
}

function RimDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      title="Put the belt round the inner rim"
      desc="The platter, upside down and gray, shows its drive rim. The new belt, in red, is above it. A dashed outline round the rim marks where the belt goes, with a dashed arrow down to it."
      labels={[
        { x: 60, y: 60, children: "New belt" },
        { x: 640, y: 330, align: "end", children: "Inner rim" },
        { x: 40, y: 424, children: "Platter, upside down" },
      ]}
    >
      <Underside uid={`${id}-u`} cx={330} cy={300} s={0.9} look="ghost" />
      <ellipse cx="330" cy="302" rx="76" ry="38" strokeDasharray={DASH} />
      <Arrow x1={330} y1={150} x2={330} y2={252} />
      <BeltPath d="M250 100 A80 40 0 1 0 410 100 A80 40 0 1 0 250 100 Z" />
      <path d="M560 330 L420 312" />
    </Scene>
  );
}

function LoopDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      title="Pull a loop of belt through the hole"
      desc="The platter, upside down and gray, has the red belt on its rim. A thumb goes into the finger hole and draws a loop of belt through it. A dashed outline shows a finger coming up from the other side to take the loop."
      labels={[
        { x: 700, y: 150, align: "end", children: "Thumb" },
        { x: 700, y: 424, align: "end", children: "Finger from the other side" },
        { x: 40, y: 424, children: "Belt on the rim" },
      ]}
    >
      <Underside uid={`${id}-u`} cx={290} cy={280} s={0.95} look="ghost" />
      <BeltPath d="M210 282 A80 40 0 1 0 370 282 A80 40 0 1 0 210 282 Z" />
      <BeltPath d="M350 304 C 385 318, 400 322, 410 330 C 395 335, 375 330, 345 318" width={6} />
      <Digit x1={520} y1={230} x2={420} y2={322} r={13} look="solid" />
      <Digit x1={660} y1={390} x2={450} y2={352} r={13} look="dashed" />
      <Arrow x1={640} y1={330} x2={540} y2={312} />
    </Scene>
  );
}

function LowerDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      title="Lower the platter onto the spindle"
      desc="The deck, spindle and pulley are gray. The platter hangs above the spindle with a finger through its hole, holding a loop of red belt. A dashed outline shows the platter seated on the spindle, with a dashed arrow down."
      labels={[
        { x: 20, y: 70, children: "Finger holds the loop" },
        { x: 700, y: 330, align: "end", children: "Spindle" },
        { x: 700, y: 60, align: "end", children: "Straight down" },
      ]}
    >
      <Deck />
      <Cyl cx={360} cy={236} rx={130} ry={65} h={20} look="dashed" />
      <Cyl cx={360} cy={80} rx={130} ry={65} h={20} look="solid" />
      <ellipse cx="360" cy="80" rx="6" ry="3" fill={INK} stroke="none" />
      <ellipse cx="438" cy="106" rx="16" ry="8" fill={SKY} />
      <Digit x1={438} y1={104} x2={438} y2={52} r={9} look="solid" />
      <BeltPath d="M416 66 A22 11 0 1 0 460 66 A22 11 0 1 0 416 66 Z" width={5} />
      <Arrow x1={610} y1={100} x2={610} y2={250} />
      <path d="M120 70 L250 70 M390 330 L640 330" />
    </Scene>
  );
}

function ReleaseScene({ x, twisted }: { x: number; twisted: boolean }) {
  const flat = "M100 205 L270 243 A18 9 0 0 1 270 261 L100 267 A62 31 0 0 1 100 205 Z";
  const twist = "M100 205 L270 261 A18 9 0 0 0 270 243 L100 267 A62 31 0 0 1 100 205 Z";
  return (
    <g transform={`translate(${x} 0)`}>
      <Cyl cx={100} cy={222} rx={62} ry={31} h={30} look="ghost" />
      <Cyl cx={270} cy={228} rx={18} ry={9} h={34} look="solid" />
      <BeltPath d={twisted ? twist : flat} />
      {twisted ? null : <ellipse cx="270" cy="252" rx="26" ry="13" strokeDasharray={DASH} />}
      {twisted ? null : <Arrow x1={200} y1={150} x2={262} y2={218} />}
    </g>
  );
}

function ReleaseDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      title="Release the belt onto the pulley, flat and untwisted"
      desc="Two small scenes. On the left the red belt runs flat from the gray platter hub round the pulley, marked as correct with a tick. On the right the belt is twisted into a figure of eight and crossed out with a red X marked incorrect."
      labels={[
        { x: 190, y: 360, align: "middle", children: <Badge result="fits" /> },
        { x: 550, y: 360, align: "middle", children: <Badge result="does_not_fit" /> },
        { x: 190, y: 120, align: "middle", children: "Flat on the pulley" },
        { x: 550, y: 120, align: "middle", children: "Twisted" },
      ]}
    >
      <ReleaseScene x={20} twisted={false} />
      <ReleaseScene x={380} twisted />
      <g transform="translate(542 160)">
        <VerdictMark result="does_not_fit" size={56} />
      </g>
      <path d="M360 90 L360 400" strokeDasharray="3 8" />
    </Scene>
  );
}

function PlugDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      title="Plug in, then check the speed with the strobe disc"
      desc="The turntable, in gray, has a strobe disc on its platter. The plug is out of the wall socket. A dashed outline in the socket shows where it goes, with a dashed arrow towards it."
      labels={[
        { x: 20, y: 424, children: "Strobe disc on the platter" },
        { x: 700, y: 330, align: "end", children: "Plug in last" },
        { x: 20, y: 120, children: "Check the speed" },
      ]}
    >
      <Box k={[260, 200]} a={90} b={90} h={18} look="ghost" />
      <Cyl cx={260} cy={262} rx={100} ry={50} h={14} look="ghost" />
      <ellipse cx="260" cy="262" rx="84" ry="42" fill={PAPER} />
      <ellipse cx="260" cy="262" rx="66" ry="33" strokeDasharray="2 6" strokeWidth="3" />
      <ellipse cx="260" cy="262" rx="50" ry="25" strokeDasharray="2 6" strokeWidth="3" />
      <ellipse cx="260" cy="262" rx="34" ry="17" strokeDasharray="2 6" strokeWidth="3" />
      <Wall />
      <path d="M518 272 C 520 360, 470 330, 440 296" />
      <Plug k={SEATED} look="dashed" />
      <Plug k={OUT} look="solid" />
      <Arrow x1={470} y1={238} x2={548} y2={206} />
    </Scene>
  );
}

const DRAWINGS: Record<DrawingKey, (props: { id: string }) => ReactNode> = {
  unplug: UnplugDrawing,
  lift: LiftDrawing,
  turn: TurnDrawing,
  rim: RimDrawing,
  loop: LoopDrawing,
  lower: LowerDrawing,
  release: ReleaseDrawing,
  plug: PlugDrawing,
};

/** The drawing for one move. `idPrefix` keeps the SVG ids unique when a page shows the drawings twice. */
export function StepDrawing({ kind, idPrefix = "sd" }: { kind: DrawingKey; idPrefix?: string }) {
  const Drawing = DRAWINGS[kind];
  return <Drawing id={`${idPrefix}-${kind}`} />;
}
