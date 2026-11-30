// رسومات SVG الزخرفية لتصاميم الشهادات. كلها مرسومة يدويًا داخل الكود (لا صور خارجية)
// حتى تُطبع بدقة عالية وتعمل في تحميل PDF من دون مشاكل في المصادر.

function starPoints(cx: number, cy: number, outer: number, inner = outer * 0.45, points = 5, rotation = -90) {
  const result: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = ((rotation + (i * 180) / points) * Math.PI) / 180;
    result.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return result.join(" ");
}

// مولد أرقام ثابت حتى تكون الزخارف متطابقة بين الخادم والمتصفح وفي كل الشهادات.
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

const KID_COLORS = ["#ff5d73", "#ffb703", "#3ec1d3", "#8ac926", "#9b5de5", "#ff8c42", "#2a9df4"];

/** حقل مستطيل (297×210) مع ترك منطقة المحتوى في الوسط خالية من الزخارف. */
function scatter(count: number, seed: number) {
  const rand = seeded(seed);
  const items: Array<{ x: number; y: number; r: number; color: string; rot: number; kind: number }> = [];
  let guard = 0;
  while (items.length < count && guard < count * 30) {
    guard += 1;
    const x = 6 + rand() * 285;
    const y = 6 + rand() * 198;
    const insideContent = x > 30 && x < 267 && y > 24 && y < 203;
    if (insideContent) continue;
    items.push({ x, y, r: 1.4 + rand() * 3.6, color: KID_COLORS[Math.floor(rand() * KID_COLORS.length)], rot: rand() * 360, kind: Math.floor(rand() * 3) });
  }
  return items;
}

export function KidsStarsArt() {
  const items = scatter(70, 17);
  return (
    <svg className="cert-art" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true">
      <rect x="0" y="0" width="297" height="210" fill="#fff8e6" />
      <rect x="5" y="5" width="287" height="200" rx="12" fill="#fffdf7" stroke="#ffb703" strokeWidth="2.4" strokeDasharray="7 4" />
      <rect x="9" y="9" width="279" height="192" rx="9" fill="none" stroke="#3ec1d3" strokeWidth="1.2" />
      {items.map((item, index) =>
        item.kind === 0 ? (
          <polygon key={index} points={starPoints(item.x, item.y, item.r + 1.2)} fill={item.color} />
        ) : item.kind === 1 ? (
          <circle key={index} cx={item.x} cy={item.y} r={item.r * 0.55} fill={item.color} />
        ) : (
          <rect key={index} x={item.x} y={item.y} width={item.r * 1.4} height={item.r * 0.55} rx="0.5" fill={item.color} transform={`rotate(${item.rot.toFixed(0)} ${item.x} ${item.y})`} />
        ),
      )}
      {/* ميدالية في الزاوية */}
      <g transform="translate(262 165)">
        <path d="M-6 -2 l-5 22 l7 -4 l4 7 l4 -20z" fill="#3ec1d3" />
        <path d="M6 -2 l5 22 l-7 -4 l-4 7 l-4 -20z" fill="#ff5d73" />
        <circle r="13" fill="#ffb703" stroke="#ff8c42" strokeWidth="1.6" />
        <polygon points={starPoints(0, 0, 8.5)} fill="#fff8e6" />
      </g>
      <g transform="translate(35 165)">
        <polygon points={starPoints(0, 0, 14)} fill="#ffb703" stroke="#ff8c42" strokeWidth="1.2" />
        <circle cx="-4" cy="-1" r="1.3" fill="#5a3a00" />
        <circle cx="4" cy="-1" r="1.3" fill="#5a3a00" />
        <path d="M-4 3.5 q4 4 8 0" stroke="#5a3a00" strokeWidth="1.1" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff" stroke="#cfe6f7" strokeWidth="0.8">
      <ellipse cx="0" cy="0" rx="14" ry="8" />
      <ellipse cx="-9" cy="2" rx="9" ry="6" />
      <ellipse cx="10" cy="2" rx="10" ry="6.5" />
      <ellipse cx="2" cy="-5" rx="8" ry="6.5" />
    </g>
  );
}

export function KidsRainbowArt() {
  const bands = ["#ff5d73", "#ff8c42", "#ffd23f", "#8ac926", "#3ec1d3", "#2a9df4", "#9b5de5"];
  return (
    <svg className="cert-art" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="kr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e3f4ff" />
          <stop offset="1" stopColor="#fdfcff" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="297" height="210" fill="url(#kr-sky)" />
      {/* قوس قزح في الزاوية اليسرى السفلى */}
      <g>
        {bands.map((color, index) => (
          <path key={color} d={`M ${-4 + index * 2.4} 210 A ${33 - index * 2.4} ${33 - index * 2.4} 0 0 1 ${62 - index * 2.4} 210`} fill="none" stroke={color} strokeWidth="2.7" />
        ))}
      </g>
      {/* الشمس */}
      <g transform="translate(26 26)">
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1="0" y1="-14" x2="0" y2="-19" stroke="#ffb703" strokeWidth="2" strokeLinecap="round" transform={`rotate(${i * 30})`} />
        ))}
        <circle r="11.5" fill="#ffd23f" stroke="#ffb703" strokeWidth="1.2" />
        <circle cx="-3.8" cy="-2" r="1.3" fill="#7a4b00" />
        <circle cx="3.8" cy="-2" r="1.3" fill="#7a4b00" />
        <path d="M-4 3 q4 4 8 0" stroke="#7a4b00" strokeWidth="1.1" fill="none" strokeLinecap="round" />
      </g>
      <Cloud x={20} y={203} s={0.75} />
      <Cloud x={272} y={190} s={1.05} />
      <Cloud x={22} y={110} s={0.6} />
      <Cloud x={276} y={70} s={0.55} />
      <Cloud x={250} y={22} s={0.5} />
      {/* بالونات */}
      {[
        [270, 140, "#ff5d73"],
        [282, 150, "#2a9df4"],
        [258, 152, "#8ac926"],
      ].map(([x, y, color]) => (
        <g key={String(color)}>
          <path d={`M ${x} ${Number(y) + 8} q -3 10 2 22`} stroke="#8aa" strokeWidth="0.5" fill="none" />
          <ellipse cx={Number(x)} cy={Number(y)} rx="6" ry="8" fill={String(color)} />
          <ellipse cx={Number(x) - 2} cy={Number(y) - 3} rx="1.4" ry="2.2" fill="#fff" opacity="0.6" />
        </g>
      ))}
      <rect x="6" y="6" width="285" height="198" rx="14" fill="none" stroke="#2a9df4" strokeWidth="2" />
      <rect x="10" y="10" width="277" height="190" rx="11" fill="none" stroke="#ffd23f" strokeWidth="1.2" strokeDasharray="3 3" />
    </svg>
  );
}

export function KidsSpaceArt() {
  const rand = seeded(5);
  const stars = Array.from({ length: 55 }, () => ({ x: rand() * 297, y: rand() * 210, r: 0.6 + rand() * 1.8 })).filter((s) => !(s.x > 36 && s.x < 261 && s.y > 26 && s.y < 204));
  return (
    <svg className="cert-art" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="ks-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef0ff" />
          <stop offset="1" stopColor="#f6efff" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="297" height="210" fill="url(#ks-bg)" />
      {stars.map((star, index) => (
        <polygon key={index} points={starPoints(star.x, star.y, star.r + 0.8, (star.r + 0.8) * 0.42)} fill={index % 3 === 0 ? "#ffb703" : index % 3 === 1 ? "#9b5de5" : "#2a9df4"} />
      ))}
      {/* كوكب بحلقة */}
      <g transform="translate(30 172) rotate(-18)">
        <circle r="17" fill="#ff8c42" />
        <path d="M-15 -6 q15 6 30 0" stroke="#ffb07a" strokeWidth="3" fill="none" />
        <ellipse rx="29" ry="6.5" fill="none" stroke="#9b5de5" strokeWidth="2.6" />
      </g>
      <circle cx="268" cy="28" r="10" fill="#3ec1d3" />
      <circle cx="265" cy="25" r="2.2" fill="#8fe3ee" />
      <circle cx="272" cy="31" r="1.6" fill="#8fe3ee" />
      <circle cx="24" cy="30" r="6" fill="#ffd23f" />
      {/* صاروخ */}
      <g transform="translate(262 168) rotate(35)">
        <path d="M0 -30 C 9 -20 10 0 8 14 L -8 14 C -10 0 -9 -20 0 -30 Z" fill="#ffffff" stroke="#5b5f97" strokeWidth="1.3" />
        <path d="M0 -30 C 5 -25 7 -20 7.6 -16 L -7.6 -16 C -7 -20 -5 -25 0 -30 Z" fill="#ff5d73" />
        <circle cy="-4" r="4.6" fill="#3ec1d3" stroke="#5b5f97" strokeWidth="1.2" />
        <path d="M-8 4 L -16 18 L -8 14 Z" fill="#ff5d73" />
        <path d="M8 4 L 16 18 L 8 14 Z" fill="#ff5d73" />
        <path d="M-5 14 Q 0 32 5 14 Z" fill="#ffb703" />
        <path d="M-2.6 14 Q 0 24 2.6 14 Z" fill="#ff5d73" />
      </g>
      <path d="M 225 205 q 15 -20 20 -32" stroke="#c9b8f0" strokeWidth="1" strokeDasharray="2 2" fill="none" />
      <rect x="6" y="6" width="285" height="198" rx="12" fill="none" stroke="#5b5f97" strokeWidth="2" />
      <rect x="10" y="10" width="277" height="190" rx="9" fill="none" stroke="#9b5de5" strokeWidth="0.9" strokeDasharray="1 2.4" strokeLinecap="round" />
    </svg>
  );
}

function GoldCorner() {
  return (
    <g fill="none" stroke="#b08a2e" strokeWidth="0.9" strokeLinecap="round">
      <path d="M0 26 C 0 10 10 0 26 0" />
      <path d="M4 34 C 4 14 14 4 34 4" />
      <path d="M8 8 c 6 0 10 4 10 10 c -6 0 -10 -4 -10 -10 z" fill="#c9a548" stroke="none" />
      <path d="M18 18 c 8 -2 14 2 18 8" />
      <path d="M18 18 c -2 8 2 14 8 18" />
      <circle cx="38" cy="28" r="1.4" fill="#b08a2e" stroke="none" />
      <circle cx="28" cy="38" r="1.4" fill="#b08a2e" stroke="none" />
      <path d="M26 10 q 8 -3 16 1" />
      <path d="M10 26 q -3 8 1 16" />
    </g>
  );
}

export function FormalGoldArt() {
  return (
    <svg className="cert-art" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true">
      <rect x="0" y="0" width="297" height="210" fill="#fffdf6" />
      <rect x="6" y="6" width="285" height="198" fill="none" stroke="#1f3a5a" strokeWidth="2.2" />
      <rect x="9.5" y="9.5" width="278" height="191" fill="none" stroke="#c9a548" strokeWidth="1.1" />
      <rect x="12" y="12" width="273" height="186" fill="none" stroke="#c9a548" strokeWidth="0.4" />
      <g transform="translate(12 12) scale(0.62)"><GoldCorner /></g>
      <g transform="translate(285 12) scale(-1 1) scale(0.62)"><GoldCorner /></g>
      <g transform="translate(12 198) scale(1 -1) scale(0.62)"><GoldCorner /></g>
      <g transform="translate(285 198) scale(-1 -1) scale(0.62)"><GoldCorner /></g>
      {/* زخرفة وسط الحافة العلوية والسفلية */}
      {[12, 198].map((y) => (
        <g key={y} transform={`translate(148.5 ${y})${y > 100 ? " scale(1 -1)" : ""}`} fill="#c9a548">
          <path d="M-22 0 q 11 7 22 0 q 11 7 22 0 q -11 3 -22 0 q -11 3 -22 0z" />
          <circle cy="4.5" r="1.6" />
        </g>
      ))}
    </svg>
  );
}

export function FormalIslamicArt() {
  return (
    <svg className="cert-art" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="fi-star" width="11" height="11" patternUnits="userSpaceOnUse">
          <rect width="11" height="11" fill="#0f5a45" />
          <rect x="2.2" y="2.2" width="6.6" height="6.6" fill="none" stroke="#d4ad52" strokeWidth="0.55" />
          <rect x="2.2" y="2.2" width="6.6" height="6.6" fill="none" stroke="#d4ad52" strokeWidth="0.55" transform="rotate(45 5.5 5.5)" />
          <circle cx="5.5" cy="5.5" r="1.1" fill="#d4ad52" />
          <circle cx="0" cy="0" r="0.8" fill="#d4ad52" />
          <circle cx="11" cy="0" r="0.8" fill="#d4ad52" />
          <circle cx="0" cy="11" r="0.8" fill="#d4ad52" />
          <circle cx="11" cy="11" r="0.8" fill="#d4ad52" />
        </pattern>
        <pattern id="fi-bg" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#fbfaf4" />
          <rect x="7" y="7" width="10" height="10" fill="none" stroke="#f0ebd8" strokeWidth="0.35" />
          <rect x="7" y="7" width="10" height="10" fill="none" stroke="#f0ebd8" strokeWidth="0.4" transform="rotate(45 12 12)" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="297" height="210" fill="url(#fi-star)" />
      <rect x="11" y="11" width="275" height="188" fill="url(#fi-bg)" />
      <rect x="11" y="11" width="275" height="188" fill="none" stroke="#d4ad52" strokeWidth="1.4" />
      <rect x="14" y="14" width="269" height="182" fill="none" stroke="#0f5a45" strokeWidth="0.6" />
      {/* نجمة ثمانية في الأركان الداخلية */}
      {[[22, 22], [275, 22], [22, 188], [275, 188]].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <rect x="-5.5" y="-5.5" width="11" height="11" fill="#0f5a45" />
          <rect x="-5.5" y="-5.5" width="11" height="11" fill="#0f5a45" transform="rotate(45)" />
          <circle r="3" fill="#d4ad52" />
        </g>
      ))}
    </svg>
  );
}

export function FormalPalestineArt() {
  return (
    <svg className="cert-art" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true">
      <rect x="0" y="0" width="297" height="210" fill="#ffffff" />
      {/* العلم الفلسطيني عموديًا على الجانب الأيمن */}
      <rect x="267" y="0" width="10" height="210" fill="#000000" />
      <rect x="277" y="0" width="10" height="210" fill="#ffffff" />
      <rect x="287" y="0" width="10" height="210" fill="#007a3d" />
      <path d="M267 0 L 297 0 L 282 26 Z" fill="#ce1126" />
      <line x1="277" y1="0" x2="277" y2="210" stroke="#e6e6e6" strokeWidth="0.3" />
      <line x1="287" y1="0" x2="287" y2="210" stroke="#e6e6e6" strokeWidth="0.3" />
      {/* خطوط رفيعة يسارًا */}
      <rect x="10" y="10" width="250" height="190" fill="none" stroke="#1d1d1b" strokeWidth="0.5" />
      <path d="M10 22 L 10 10 L 22 10" stroke="#007a3d" strokeWidth="2.4" fill="none" />
      <path d="M10 188 L 10 200 L 22 200" stroke="#007a3d" strokeWidth="2.4" fill="none" />
      <path d="M248 10 L 260 10 L 260 22" stroke="#ce1126" strokeWidth="2.4" fill="none" />
      <path d="M248 200 L 260 200 L 260 188" stroke="#ce1126" strokeWidth="2.4" fill="none" />
      {/* تطريز فلسطيني بسيط أسفل الصفحة */}
      <g fill="#ce1126" opacity="0.85">
        {Array.from({ length: 21 }, (_, i) => (
          <g key={i} transform={`translate(${24 + i * 11} 204)`}>
            <rect x="-1.5" y="-4.5" width="3" height="3" transform="rotate(45 0 -3)" />
            <rect x="-4.5" y="-1.5" width="3" height="3" transform="rotate(45 -3 0)" fill="#007a3d" />
            <rect x="1.5" y="-1.5" width="3" height="3" transform="rotate(45 3 0)" fill="#007a3d" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function PalestineFlag({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 30" role="img" aria-label="علم فلسطين">
      <rect width="60" height="10" fill="#000" />
      <rect y="10" width="60" height="10" fill="#fff" />
      <rect y="20" width="60" height="10" fill="#007a3d" />
      <path d="M0 0 L 22 15 L 0 30 Z" fill="#ce1126" />
      <rect width="60" height="30" fill="none" stroke="#bbb" strokeWidth="0.4" />
    </svg>
  );
}
