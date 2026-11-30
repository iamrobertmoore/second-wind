// The twelve step drawings, in the idiom of PlatterDrawing: 2:1 isometric, 2px ink keylines, flat fills.
// Each one shows the earlier state ghosted in plate gray, the new part solid (the belt in brick red),
// a dashed outline where the part goes, and an arrow. Labels are HTML (see DrawingFrame).
import type { ReactNode } from "react";
import type { NewPartView } from "../lib/home-case";
import { citationLabel } from "../lib/home-case";
import type { DrawingKey } from "../lib/step-groups";
import { Badge } from "./Evidence";
import { DrawingFrame } from "./DrawingFrame";
import type { DrawingLabel, DrawingPrint } from "./DrawingFrame";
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
function Scene({
  id,
  title,
  desc,
  labels,
  prints,
  height,
  children,
}: {
  id: string;
  title: string;
  desc: string;
  labels?: DrawingLabel[];
  prints?: DrawingPrint[];
  /** Drawing units down, for a drawing shorter than the shared 440. */
  height?: number;
  children: ReactNode;
}) {
  return (
    <DrawingFrame
      id={id}
      title={title}
      desc={desc}
      className="step-drawing"
      drawing={id.split("-").slice(-1)[0] ?? id}
      {...(labels ? { labels } : {})}
      {...(prints ? { prints } : {})}
      {...(height ? { height } : {})}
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
        { x: 60, y: 100, to: [190, 258], children: "Turntable" },
        { x: 470, y: 62, align: "end", to: [510, 222], children: "Pull the plug out" },
        { x: 680, y: 400, align: "end", to: [596, 282], children: "Wall socket" },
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
        { x: 60, y: 236, to: [236, 236], children: "Platter" },
        { x: 680, y: 60, align: "end", to: [540, 96], children: "Straight up" },
        { x: 680, y: 400, align: "end", to: [520, 336], children: "Deck and spindle" },
      ]}
    >
      <Deck />
      <Cyl cx={360} cy={236} rx={130} ry={65} h={20} look="solid" />
      <ellipse cx="360" cy="236" rx="6" ry="3" fill={INK} stroke="none" />
      <Cyl cx={360} cy={66} rx={130} ry={65} h={20} look="dashed" />
      <Arrow x1={540} y1={236} x2={540} y2={90} />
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
        { x: 100, y: 300, to: [150, 192], children: "Right way up" },
        { x: 680, y: 60, align: "end", to: [560, 150], children: "Rim faces you" },
        { x: 680, y: 300, align: "end", to: [600, 224], children: "Upside down" },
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
        { x: 200, y: 100, align: "end", to: [246, 100], children: "New belt" },
        { x: 680, y: 60, align: "end", to: [480, 236], children: "Platter, upside down" },
        { x: 680, y: 300, align: "end", to: [404, 308], children: "Inner rim" },
      ]}
    >
      <Underside uid={`${id}-u`} cx={330} cy={300} s={0.9} look="ghost" />
      <ellipse cx="330" cy="302" rx="76" ry="38" strokeDasharray={DASH} />
      <Arrow x1={330} y1={150} x2={330} y2={252} />
      <BeltPath d="M250 100 A80 40 0 1 0 410 100 A80 40 0 1 0 250 100 Z" />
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
        { x: 60, y: 60, to: [172, 248], children: "Belt on the rim" },
        { x: 680, y: 120, align: "end", to: [490, 195], children: "Thumb" },
        { x: 680, y: 400, align: "end", to: [636, 352], children: "Finger from the other side" },
      ]}
    >
      <Underside uid={`${id}-u`} cx={250} cy={250} s={0.95} look="ghost" />
      <BeltPath d="M170 252 A80 40 0 1 0 330 252 A80 40 0 1 0 170 252 Z" />
      <BeltPath d="M310 274 C 345 288, 360 292, 370 300 C 355 305, 335 300, 305 288" width={6} />
      <Digit x1={480} y1={200} x2={380} y2={292} r={13} look="solid" />
      <Digit x1={620} y1={360} x2={410} y2={322} r={13} look="dashed" />
      <Arrow x1={600} y1={300} x2={500} y2={282} />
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
        { x: 50, y: 60, to: [425, 62], children: "Loop on a finger" },
        { x: 680, y: 60, align: "end", to: [612, 104], children: "Straight down" },
        { x: 680, y: 340, align: "end", to: [366, 284], children: "Spindle" },
      ]}
    >
      <Deck />
      <Cyl cx={360} cy={236} rx={130} ry={65} h={20} look="dashed" />
      <Cyl cx={360} cy={80} rx={130} ry={65} h={20} look="solid" />
      <ellipse cx="360" cy="80" rx="6" ry="3" fill={INK} stroke="none" />
      <ellipse cx="438" cy="106" rx="16" ry="8" fill={SKY} />
      <Digit x1={438} y1={104} x2={438} y2={52} r={9} look="solid" />
      <BeltPath d="M416 66 A22 11 0 1 0 460 66 A22 11 0 1 0 416 66 Z" width={5} />
      <Arrow x1={610} y1={110} x2={610} y2={250} />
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
        {
          x: 190,
          y: 350,
          align: "middle",
          children: (
            <>
              Flat belt <Badge result="fits" />
            </>
          ),
        },
        {
          x: 550,
          y: 350,
          align: "middle",
          children: (
            <>
              Twisted belt <Badge result="does_not_fit" />
            </>
          ),
        },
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
      title="Put the mat and covers back, then plug in last"
      desc="The turntable, in gray, has its mat on the platter. The plug is out of the wall socket. A dashed outline in the socket shows where it goes, with a dashed arrow towards it."
      labels={[
        { x: 60, y: 100, to: [225, 236], children: "Mat on the platter" },
        { x: 60, y: 400, to: [120, 319], children: "Turntable" },
        { x: 680, y: 400, align: "end", to: [544, 246], children: "Plug in last" },
      ]}
    >
      <Box k={[260, 200]} a={90} b={90} h={18} look="ghost" />
      <Cyl cx={260} cy={262} rx={100} ry={50} h={14} look="ghost" />
      <ellipse cx="260" cy="262" rx="84" ry="42" fill={PAPER} />
      <ellipse cx="260" cy="262" rx="5" ry="2.5" fill={INK} stroke="none" />
      <Wall />
      <path d="M518 272 C 520 360, 470 330, 440 296" />
      <Plug k={SEATED} look="dashed" />
      <Plug k={OUT} look="solid" />
      <Arrow x1={470} y1={238} x2={548} y2={206} />
    </Scene>
  );
}

function StrobeDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      title="Check the speed with the strobe disc"
      desc="The turntable, in gray, has a strobe disc on its platter, drawn as rings. One ring is drawn solid: the ring that should stand still under mains light. A curved arrow shows the platter turning."
      labels={[
        { x: 60, y: 100, to: [200, 250], children: "Strobe disc" },
        { x: 680, y: 100, align: "end", to: [314, 262], children: "Ring stands still" },
        { x: 680, y: 400, align: "end", children: "If it drifts, unplug and stop" },
      ]}
    >
      <Box k={[260, 200]} a={90} b={90} h={18} look="ghost" />
      <Cyl cx={260} cy={262} rx={100} ry={50} h={14} look="ghost" />
      <ellipse cx="260" cy="262" rx="84" ry="42" fill={PAPER} />
      <ellipse cx="260" cy="262" rx="70" ry="35" strokeDasharray="2 6" strokeWidth="3" />
      <ellipse cx="260" cy="262" rx="54" ry="27" strokeWidth="4" />
      <ellipse cx="260" cy="262" rx="38" ry="19" strokeDasharray="2 6" strokeWidth="3" />
      <ellipse cx="260" cy="262" rx="22" ry="11" strokeDasharray="2 6" strokeWidth="3" />
      <g strokeWidth="2.5">
        <path d="M392 214 C 430 226, 436 262, 410 286" strokeDasharray="9 8" />
        <path d="M424 280 L410 286 L412 270" />
      </g>
    </Scene>
  );
}

function PlateDrawing({ id }: { id: string }) {
  const rows = [105, 195, 285];
  return (
    <Scene
      id={id}
      height={380}
      title="Read the rating plate and rule out the other types"
      desc="A rating plate prints the model PL-225, a supply range of 220 to 240 volts and a BEAB mark. Three lines lead from it to three small marks. Type RD has a red X: the single supply range rules it out. Type WEM has a red X: the BEAB mark rules it out. Type WB has a blue tick: it is the one left."
      prints={[
        { x: 70, y: 105, children: "220-240V~" },
        { x: 125, y: 195, align: "middle", children: "BEAB" },
        { x: 70, y: 285, children: "PL-225" },
      ]}
      labels={[
        {
          x: 540,
          y: 105,
          short: "RD out: range",
          children: "Type RD is ruled out by the single supply range on your plate",
        },
        { x: 540, y: 195, short: "WEM out: BEAB", children: "Type WEM is ruled out by the BEAB mark" },
        { x: 540, y: 285, short: "WB left", children: "Type WB is the one left" },
      ]}
    >
      <rect x="40" y="50" width="360" height="290" rx="18" fill={PAPER} data-ground="" />
      {[66, 374].flatMap((x) => [76, 314].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill={PLATE} />))}
      <path d="M64 150 L376 150 M64 240 L376 240" />
      <rect x="70" y="170" width="110" height="50" rx="8" />
      {rows.map((y) => (
        <path key={y} d={`M400 ${y} L448 ${y}`} strokeDasharray={DASH} />
      ))}
      <g transform="translate(452 77)">
        <VerdictMark result="does_not_fit" size={56} />
      </g>
      <g transform="translate(452 167)">
        <VerdictMark result="does_not_fit" size={56} />
      </g>
      <g transform="translate(452 257)">
        <VerdictMark result="fits" size={56} />
      </g>
    </Scene>
  );
}

function PartDrawing({ id, part }: { id: string; part?: NewPartView }) {
  const fits = part !== undefined && part.result === "fits";
  const labels: DrawingLabel[] = fits
    ? [
        { x: 70, y: 360, children: <Badge result="fits" /> },
        {
          x: 210,
          y: 360,
          short: (
            <a className="cite" href={part.citation.url}>
              {part.citation.manual}, page {part.citation.page}
            </a>
          ),
          children: (
            <a className="cite" href={part.citation.url}>
              {citationLabel(part.citation, part.number)}
            </a>
          ),
        },
      ]
    : [
        { x: 70, y: 360, children: <Badge result="unknown" /> },
        { x: 210, y: 360, children: "Photograph your rating plate first" },
      ];
  return (
    <Scene
      id={id}
      height={400}
      title="Get the belt that fits"
      desc="A call-out box shows the new belt, in red, at its real size, marked 1 to 1. A dashed line joins the box to the same belt on the rim of a gray platter, turned upside down."
      prints={[
        { x: 84, y: 88, children: "1:1" },
        ...(part ? [{ x: 230, y: 276, align: "middle" as const, children: part.number }] : []),
      ]}
      labels={labels}
    >
      <rect x="60" y="60" width="340" height="240" rx="18" fill={PAPER} data-ground="" />
      {fits ? (
        <BeltPath d="M120 185 A110 55 0 1 0 340 185 A110 55 0 1 0 120 185 Z" />
      ) : (
        <ellipse cx="230" cy="185" rx="110" ry="55" strokeWidth="7" strokeDasharray={DASH} />
      )}
      <path d="M400 160 L516 190" strokeDasharray={DASH} />
      <Underside uid={`${id}-u`} cx={560} cy={190} s={0.5} look="ghost" />
      <BeltPath d="M518 192 A42 21 0 1 0 602 192 A42 21 0 1 0 518 192 Z" width={4} />
    </Scene>
  );
}

function SizeDrawing({ id }: { id: string }) {
  return (
    <Scene
      id={id}
      height={400}
      title="The manual gives no size for the belt"
      desc="The new belt, in red, sits inside a dashed outline that marks a size nobody has given. A dashed measuring line runs beneath it with a yellow question mark in the middle: the size is unknown."
      labels={[
        { x: 680, y: 110, align: "end", to: [338, 182], children: "Belt" },
        { x: 680, y: 330, align: "end", to: [392, 330], children: "Size not in the manual" },
      ]}
    >
      <ellipse cx="240" cy="200" rx="150" ry="78" strokeDasharray={DASH} />
      <BeltPath d="M140 200 A100 50 0 1 0 340 200 A100 50 0 1 0 140 200 Z" />
      <path d="M90 330 L390 330 M90 316 L90 344 M390 316 L390 344" strokeDasharray={DASH} />
      <g transform="translate(205 295)">
        <VerdictMark result="unknown" size={70} />
      </g>
    </Scene>
  );
}

const DRAWINGS: Record<DrawingKey, (props: { id: string; part?: NewPartView }) => ReactNode> = {
  unplug: UnplugDrawing,
  variant: PlateDrawing,
  part: PartDrawing,
  dimensions: SizeDrawing,
  lift: LiftDrawing,
  turn: TurnDrawing,
  rim: RimDrawing,
  loop: LoopDrawing,
  lower: LowerDrawing,
  release: ReleaseDrawing,
  plug: PlugDrawing,
  strobe: StrobeDrawing,
};

/** The drawing for one move. `idPrefix` keeps the SVG ids unique when a page shows the drawings twice. */
export function StepDrawing({ kind, idPrefix = "sd", part }: { kind: DrawingKey; idPrefix?: string; part?: NewPartView }) {
  const Drawing = DRAWINGS[kind];
  return <Drawing id={`${idPrefix}-${kind}`} {...(part ? { part } : {})} />;
}
