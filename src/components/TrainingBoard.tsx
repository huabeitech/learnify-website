import {
  BookOpen,
  NotebookPen,
  ListChecks,
  GraduationCap,
  ChartColumn,
  FileCheck2,
} from "lucide-react";

const tiles = [
  [181, 79, BookOpen, "#202123"],
  [463, 79, NotebookPen, "#ea734b"],
  [66, 218, ListChecks, "#008d76"],
  [578, 218, GraduationCap, "#5468ff"],
  [164, 365, ChartColumn, "#f18112"],
  [480, 365, FileCheck2, "#191a1b"],
] as const;
const traces = [
  "M181 79L322 151L463 79",
  "M66 218L142 180Q153 175 165 181L254 226",
  "M578 218L502 180Q491 175 479 181L390 226",
  "M164 365L274 310Q283 305 283 292",
  "M480 365L370 310Q361 305 361 292",
];
const lid =
  "M-112 -12 L-24 -57 Q0 -69 24 -57 L112 -12 Q136 0 112 12 L24 57 Q0 69 -24 57 L-112 12 Q-136 0 -112 -12Z";
const side =
  "M-124 0 Q-124 6 -112 12 L-24 57 Q0 69 24 57 L112 12 Q124 6 124 0 V21 Q124 27 112 33 L24 78 Q0 90 -24 78 L-112 33 Q-124 27 -124 21Z";

export default function TrainingBoard() {
  return (
    <svg className="training-board" viewBox="0 0 644 465" aria-hidden="true">
      <defs>
        <pattern
          id="mesh"
          width="100"
          height="50"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0L100 50M0 50L100 0"
            stroke="var(--mesh)"
            fill="none"
            strokeWidth=".7"
          />
        </pattern>
        <radialGradient id="fade">
          <stop offset="48%" stopColor="white" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask
          id="edges"
          maskUnits="userSpaceOnUse"
          x="-135"
          y="-70"
          width="914"
          height="610"
        >
          <ellipse cx="322" cy="232" rx="457" ry="305" fill="url(#fade)" />
        </mask>
        <linearGradient id="ceramic">
          <stop stopColor="#bbb9b3" />
          <stop offset=".05" stopColor="#f4f3ed" />
          <stop offset=".46" stopColor="#dfdeda" />
          <stop offset=".52" stopColor="#aaa9a3" />
          <stop offset=".94" stopColor="#d0cfc9" />
          <stop offset="1" stopColor="#f9f8f3" />
        </linearGradient>
        <linearGradient id="metal">
          <stop stopColor="#171718" />
          <stop offset=".06" stopColor="#39393a" />
          <stop offset=".46" stopColor="#181819" />
          <stop offset=".52" stopColor="#080809" />
          <stop offset=".91" stopColor="#272728" />
          <stop offset="1" stopColor="#111112" />
        </linearGradient>
        <linearGradient id="top" x2="1" y2=".5">
          <stop stopColor="#49494a" />
          <stop offset="1" stopColor="#202022" />
        </linearGradient>
        <filter id="shadow" x="-50%" width="200%" y="-80%" height="300%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id="lit" x="-50%" width="200%" y="-100%" height="300%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
      </defs>
      <g mask="url(#edges)">
        <rect x="-135" y="-70" width="914" height="610" fill="url(#mesh)" />
        <g fill="none" stroke="#96958f" opacity=".38">
          <path d="M-40 -17L181 93L322 23L463 93L684 -17M66 231L-12 270M578 231L690 287M164 378L322 457L480 378" />
          <path
            d="M-20 96L155 184M684 95L505 181M322 345V489M50 308L190 238M455 238L597 309"
            strokeDasharray="3 4"
          />
          {[
            [322, 23],
            [155, 184],
            [505, 181],
            [322, 353],
            [56, 305],
            [588, 305],
          ].map(([cx, cy]) => (
            <circle
              key={cx + "-" + cy}
              cx={cx}
              cy={cy}
              r="3"
              fill="var(--paper)"
            />
          ))}
        </g>
      </g>
      {traces.map((d, i) => (
        <g key={d} fill="none" stroke="#ff6600" strokeLinecap="round">
          <path d={d} strokeWidth="4" filter="url(#lit)" opacity=".35" />
          <path d={d} strokeWidth="1.4" opacity=".85" />
          <path
            d={d}
            strokeWidth="3"
            className="packet"
            style={{ animationDelay: -i * 0.6 + "s" }}
          />
        </g>
      ))}
      {tiles.map(([x, y, Icon, color]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g transform="scale(.47 .49)">
            <path
              d={lid}
              transform="translate(0 36)"
              fill="#161408"
              opacity=".32"
              filter="url(#shadow)"
            />
            <path d={side} fill="url(#ceramic)" stroke="#bdbcb6" />
            <path d={lid} fill="#fff" stroke="#c3c2bc" strokeWidth="1.4" />
          </g>
          <g transform="scale(1 .57) rotate(-9)">
            <Icon x="-24" y="-24" size={48} strokeWidth={2.5} color={color} />
          </g>
        </g>
      ))}
      <g transform="translate(322 192)">
        <path
          d={lid}
          transform="translate(0 84)"
          opacity=".46"
          filter="url(#shadow)"
        />
        {[52, 26, 0].map((y, i) => (
          <g key={y} transform={`translate(0 ${y})`}>
            <path d={lid} fill="#101011" />
            <path d={side} fill="url(#metal)" stroke="#09090a" />
            {i !== 2 && (
              <g fill="none" strokeLinejoin="round">
                <path
                  d={lid}
                  stroke="#ff6600"
                  strokeWidth="7"
                  filter="url(#lit)"
                />
                <path d={lid} stroke="#ff6500" strokeWidth="3.7" />
                <path d={lid} stroke="#ffcf8a" strokeWidth="1.2" />
              </g>
            )}
            {i === 0 && (
              <g stroke="#060606" strokeWidth="2">
                {Array.from({ length: 21 }, (_, n) => (
                  <path key={n} d={`M${-108 + n * 4} ${19 + n * 2.04}v10`} />
                ))}
              </g>
            )}
          </g>
        ))}
        <path d={lid} fill="url(#top)" stroke="#57575a" />
        <path
          d={lid}
          transform="scale(.96 .95)"
          stroke="#565658"
          strokeWidth=".6"
          fill="none"
        />
        <image
          href="/img/logo.svg"
          x="-50"
          y="-50"
          width="100"
          height="100"
          transform="scale(1 .57) rotate(-14)"
          style={{ filter: "brightness(0) invert(1)" }}
        />
        <g transform="translate(-102 25) skewY(27)">
          <rect width="52" height="7" rx="3.5" fill="#060607" />
          <path stroke="#ffa133" strokeWidth="1.6" d="M4 3.5h10" />
          {[20, 26, 32, 38, 44].map((x) => (
            <circle key={x} cx={x} cy="3.5" r=".85" fill="#bbb" />
          ))}
        </g>
      </g>
    </svg>
  );
}
