"use client";
// VIEW: ảnh xe vẽ bằng SVG — đúng kiểu thân xe và đúng màu của từng chiếc (không phụ thuộc ảnh ngoài)
import { useId, useState } from "react";
import { carPhoto } from "@/lib/images";
import type { Vehicle } from "@/models/vehicle.model";

type Body = "sedan" | "hatch" | "suv" | "mpv" | "van";

const COLOURS: Record<string, string> = {
  silver: "#b9c0cb", black: "#20242c", white: "#f3f4f7", grey: "#7c8490", gray: "#7c8490",
  blue: "#2a56c6", red: "#c9282f", green: "#2f6b4b", gold: "#c9a24a", orange: "#e0762b", yellow: "#e3b82a", brown: "#6b4a34", navy: "#1c2f66",
};

const SHAPE: Record<Body, { body: string; win: string[]; wheel: number; wy: number }> = {
  sedan: {
    body: "M30 128 L30 112 Q30 104 44 101 L100 92 L135 66 Q142 60 152 60 L238 60 Q250 60 258 67 L288 92 L350 100 Q372 104 372 120 L372 128 Z",
    win: ["M142 88 L154 69 Q156 66 160 66 L204 66 L204 88 Z", "M212 66 L240 66 Q246 66 250 71 L274 88 L212 88 Z"],
    wheel: 24, wy: 130,
  },
  hatch: {
    body: "M32 128 L32 108 Q32 100 46 98 L82 90 L116 64 Q124 58 138 58 L232 58 Q246 58 256 66 L290 92 L350 100 Q372 104 372 120 L372 128 Z",
    win: ["M94 88 L122 66 Q126 63 132 63 L204 63 L204 88 Z", "M212 63 L238 63 Q244 63 248 68 L276 88 L212 88 Z"],
    wheel: 24, wy: 130,
  },
  suv: {
    body: "M30 134 L30 98 Q30 90 42 88 L66 84 L78 46 Q82 38 92 38 L262 38 Q274 38 282 48 L306 86 L352 94 Q374 98 374 118 L374 134 Z",
    win: ["M90 80 L96 47 Q98 45 102 45 L182 45 L182 80 Z", "M190 45 L258 45 Q264 45 268 50 L296 80 L190 80 Z"],
    wheel: 28, wy: 134,
  },
  mpv: {
    body: "M32 130 L32 96 Q32 86 46 84 L84 76 L108 50 Q112 46 120 46 L270 46 Q284 46 290 56 L312 86 L352 94 Q374 98 374 116 L374 130 Z",
    win: ["M112 80 L124 54 L170 54 L170 80 Z", "M178 54 L226 54 L226 80 L178 80 Z", "M234 54 L268 54 Q274 54 278 60 L300 80 L234 80 Z"],
    wheel: 25, wy: 131,
  },
  van: {
    body: "M30 132 L30 52 Q30 42 42 42 L276 42 Q286 42 292 50 L330 90 L356 96 Q374 100 374 116 L374 132 Z",
    win: ["M46 52 L112 52 L112 78 L46 78 Z", "M120 52 L190 52 L190 78 L120 78 Z", "M198 52 L270 52 L270 78 L198 78 Z", "M278 52 L284 52 Q288 52 291 56 L318 88 L278 88 Z"],
    wheel: 26, wy: 132,
  },
};

export function bodyOf(v: Pick<Vehicle, "type" | "name" | "seats">): Body {
  const t = (v.type ?? "").toLowerCase();
  const n = v.name.toLowerCase();
  if (t === "van" || /sprinter|transit|caravelle|vito/.test(n)) return "van";
  if (t === "suv" || /model x|xc90|range rover|discovery/.test(n)) return "suv";
  if (t === "mpv" || /galaxy|sharan|alhambra|v-class/.test(n)) return "mpv";
  if (t === "hybrid" || /prius|corolla|civic|niro|ioniq/.test(n)) return "hatch";
  return v.seats >= 7 ? "mpv" : "sedan";
}

export const colourHex = (c: string) => {
  const k = c.trim().toLowerCase();
  return COLOURS[k] ?? (/^#[0-9a-f]{3,8}$/.test(k) || /^[a-z]+$/.test(k) ? k : COLOURS.grey);
};

export default function CarArt({ vehicle, className = "" }: { vehicle: Pick<Vehicle, "type" | "name" | "seats" | "colour"> & { id?: string }; className?: string }) {
  const id = useId().replace(/:/g, "");
  const [bad, setBad] = useState(false);
  const photo = bad ? "" : carPhoto(vehicle.id);
  if (photo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt={`${vehicle.colour} ${vehicle.name}`} loading="lazy" onError={() => setBad(true)} className={`object-cover ${className}`} />;
  const s = SHAPE[bodyOf(vehicle)];
  const fill = colourHex(vehicle.colour);
  const dark = ["black", "navy"].includes(vehicle.colour.trim().toLowerCase());
  const wheels = [100, 304];
  return (
    <div className={`relative overflow-hidden bg-[radial-gradient(ellipse_at_50%_30%,#ffffff,#e3e8f2_70%,#d3dae8)] ${className}`}>
      <svg viewBox="12 28 376 146" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${vehicle.colour} ${vehicle.name}`}>
        <defs>
          <clipPath id={`c${id}`}><path d={s.body} /></clipPath>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity={dark ? 0.28 : 0.5} />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient id={`w${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#cfe3f5" />
            <stop offset="1" stopColor="#6f8aa6" />
          </linearGradient>
        </defs>
        <ellipse cx="200" cy="162" rx="170" ry="9" fill="#0f1733" opacity="0.22" />
        <path d={s.body} fill={fill} />
        <g clipPath={`url(#c${id})`}>
          <rect x="0" y="30" width="400" height="120" fill={`url(#g${id})`} />
          <path d="M20 108 L380 100 L380 106 L20 114 Z" fill="#fff" opacity={dark ? 0.16 : 0.35} />
          <rect x="0" y={s.wy - 6} width="400" height="14" fill="#000" opacity="0.28" />
        </g>
        <path d={s.body} fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="1.5" />
        {s.win.map((d, i) => (
          <path key={i} d={d} fill={`url(#w${id})`} stroke="#000" strokeOpacity="0.35" strokeWidth="1.5" />
        ))}
        <rect x="355" y={s.wy - 28} width="16" height="6" rx="3" fill="#fff6c8" stroke="#000" strokeOpacity="0.25" />
        <rect x="30" y={s.wy - 26} width="9" height="8" rx="2" fill="#d83a3a" />
        {wheels.map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy={s.wy} r={s.wheel + 5} fill="#10131c" />
            <circle cx={cx} cy={s.wy} r={s.wheel} fill="#23262e" />
            <circle cx={cx} cy={s.wy} r={s.wheel * 0.62} fill="#c9cfd9" />
            <circle cx={cx} cy={s.wy} r={s.wheel * 0.26} fill="#5d6471" />
            {[0, 72, 144, 216, 288].map((a) => (
              <line key={a} x1={cx} y1={s.wy} x2={cx + Math.cos((a * Math.PI) / 180) * s.wheel * 0.6} y2={s.wy + Math.sin((a * Math.PI) / 180) * s.wheel * 0.6} stroke="#5d6471" strokeWidth="2.5" />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
