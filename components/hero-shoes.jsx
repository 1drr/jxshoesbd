/*
 * Hand-drawn transparent-background SVG shoe illustrations for the hero.
 * One per slide theme: sneaker (new arrivals), oxford (school/formal), pump (women).
 * Each is self-contained (unique gradient ids) and renders with NO background —
 * the hero stage provides shadows/rings so the shoe floats freely.
 */

export function SneakerSVG(props) {
  const laceA = [
    [214, 150],
    [250, 164],
    [286, 179],
    [322, 194],
    [358, 209],
  ];
  const laceB = [
    [210, 172],
    [246, 187],
    [282, 203],
    [318, 218],
    [354, 233],
  ];
  return (
    <svg viewBox="0 0 640 420" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="sn-upper" x1="120" y1="130" x2="560" y2="280" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4f8ef7" />
          <stop offset="0.5" stopColor="#2563eb" />
          <stop offset="1" stopColor="#1e40af" />
        </linearGradient>
        <linearGradient id="sn-counter" x1="86" y1="140" x2="210" y2="290" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#141f4d" />
        </linearGradient>
        <linearGradient id="sn-stripe" x1="110" y1="270" x2="470" y2="200" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fbbf24" />
          <stop offset="0.45" stopColor="#fb923c" />
          <stop offset="1" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id="sn-sole" x1="90" y1="240" x2="545" y2="340" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#f3efe6" />
          <stop offset="1" stopColor="#e3ddcf" />
        </linearGradient>
      </defs>

      {/* heel pull tab */}
      <path d="M120 140 C114 128 120 116 132 114 C142 112 150 118 152 128 L144 134 C142 126 136 122 130 126 C124 130 124 136 128 142 Z" fill="#1e40af" />

      {/* main upper */}
      <path d="M94 290 C86 246 90 196 110 162 C120 144 136 132 154 130 C166 129 178 134 188 144 L214 168 C258 200 320 218 384 224 C420 228 452 234 478 242 C506 252 526 262 534 272 C538 278 536 282 528 284 L120 292 C108 292 98 292 94 290 Z" fill="url(#sn-upper)" />

      {/* heel counter */}
      <path d="M94 290 C88 250 92 200 112 164 C120 148 132 138 146 134 L154 138 C140 158 130 184 126 216 C122 250 126 276 136 292 Z" fill="url(#sn-counter)" />
      <path d="M98 282 C94 248 98 206 114 172" stroke="#bfdbfe" strokeWidth="2" strokeDasharray="6 5" strokeLinecap="round" opacity="0.55" />

      {/* collar opening + padded rim */}
      <path d="M158 142 C164 132 178 128 192 132 C200 136 202 142 200 148 C188 156 168 156 160 150 C156 147 156 145 158 142 Z" fill="#0f1c46" />
      <path d="M146 134 C158 124 178 122 196 130" stroke="#93c5fd" strokeWidth="7" strokeLinecap="round" opacity="0.9" />

      {/* tongue sliver peeking above the lace slope */}
      <path d="M196 134 C210 144 226 156 244 166 L234 177 C214 168 198 152 190 140 Z" fill="#1d4ed8" />
      <path d="M198 136 C210 145 224 156 240 165" stroke="#60a5fa" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />

      {/* energy stripe sweeping above the sole line */}
      <path d="M104 268 C220 256 340 234 448 206 C458 203 466 204 470 208 L456 222 C420 238 350 252 270 260 C210 266 150 270 108 268 Z" fill="url(#sn-stripe)" />
      <path d="M112 262 C226 250 344 228 448 202" stroke="#fff7ed" strokeWidth="2" strokeDasharray="6 5" strokeLinecap="round" opacity="0.75" />

      {/* toe mesh arcs */}
      <path d="M402 246 C434 238 468 240 494 250" stroke="#dbeafe" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" opacity="0.6" />
      <path d="M398 258 C434 250 472 252 500 262" stroke="#dbeafe" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" opacity="0.45" />
      <path d="M394 270 C434 262 476 264 506 274" stroke="#dbeafe" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" opacity="0.3" />

      {/* toe sheen */}
      <ellipse cx="466" cy="256" rx="38" ry="9" transform="rotate(-6 466 256)" fill="#ffffff" opacity="0.16" />

      {/* eyelets */}
      {[...laceA, ...laceB].map(([x, y], idx) => (
        <circle key={idx} cx={x} cy={y} r="3" fill="#0f1c46" stroke="#93c5fd" strokeWidth="1.2" />
      ))}

      {/* criss-cross laces */}
      <path
        d={`M${laceA[0]} L${laceB[1]} L${laceA[1]} L${laceB[2]} L${laceA[2]} L${laceB[3]} L${laceA[3]} L${laceB[4]} L${laceA[4]}`}
        stroke="#94a3b8"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.45"
      />
      <path
        d={`M${laceB[0]} L${laceA[1]} L${laceB[1]} L${laceA[2]} L${laceB[2]} L${laceA[3]} L${laceB[3]} L${laceA[4]}`}
        stroke="#f8fafc"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* lace bar across top */}
      <rect x="206" y="146" width="46" height="10" rx="5" transform="rotate(-24 229 151)" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />

      {/* midsole */}
      <path d="M86 272 C76 296 84 318 112 324 C120 326 130 327 144 327 L440 330 C488 330 526 318 540 294 C546 282 542 270 530 262 L500 252 C420 242 240 246 150 258 C120 262 96 264 86 272 Z" fill="url(#sn-sole)" />
      {/* midsole ridge */}
      <path d="M94 286 C110 280 140 276 176 274 L460 264 C494 262 516 266 528 274" stroke="#d8d2c2" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      {/* heel air windows */}
      <rect x="108" y="300" width="54" height="16" rx="8" fill="#e3ddcf" />
      <rect x="170" y="303" width="54" height="16" rx="8" fill="#e3ddcf" opacity="0.7" />
      {/* outsole */}
      <path d="M96 320 C108 327 140 330 180 330 L436 332 C486 332 520 322 536 298" stroke="#23242b" strokeWidth="11" strokeLinecap="round" />
    </svg>
  );
}

export function OxfordSVG(props) {
  return (
    <svg viewBox="0 0 640 420" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="ox-leather" x1="100" y1="180" x2="540" y2="280" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4a423c" />
          <stop offset="0.55" stopColor="#332d29" />
          <stop offset="1" stopColor="#1b1815" />
        </linearGradient>
        <linearGradient id="ox-sole" x1="80" y1="270" x2="560" y2="320" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4c443d" />
          <stop offset="1" stopColor="#2a2521" />
        </linearGradient>
      </defs>

      {/* main upper — low formal collar */}
      <path d="M92 290 C84 258 92 224 114 200 C132 182 156 176 176 180 C186 182 196 188 204 196 L232 216 C272 238 322 246 376 250 C428 254 484 262 520 274 C530 278 534 282 532 285 C530 288 522 289 512 289 L130 292 C112 292 100 292 92 290 Z" fill="url(#ox-leather)" />

      {/* heel counter seam */}
      <path d="M96 288 C90 258 96 226 114 202 C122 192 132 185 142 182 L150 186 C138 202 130 226 128 254 C126 274 130 286 136 290 Z" fill="#141210" opacity="0.85" />
      <path d="M100 284 C96 256 102 226 118 204" stroke="#6b625a" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" opacity="0.6" />

      {/* collar opening */}
      <path d="M162 196 C170 184 188 179 204 184 C212 188 216 195 214 200 C198 209 176 209 166 203 C160 199 160 199 162 196 Z" fill="#0c0a09" />
      <path d="M158 186 C166 177 180 173 196 177 L190 187 C178 183 168 185 162 192 Z" fill="#57534e" opacity="0.9" />

      {/* lace throat panel */}
      <path d="M204 196 L236 220 C264 238 296 248 328 252 L320 263 C286 259 250 247 220 227 C212 219 206 207 204 196 Z" fill="#241f1c" opacity="0.9" />

      {/* brogue toe cap seam — kept inside the silhouette */}
      <path d="M392 252 C432 250 472 258 498 270" stroke="#8a7f74" strokeWidth="2" strokeDasharray="7 5" strokeLinecap="round" opacity="0.85" />
      {[398, 414, 430, 446, 462, 478, 494].map((x, idx) => (
        <circle key={x} cx={x} cy={255 + idx * 2.2} r="1.8" fill="#6b625a" opacity="0.8" />
      ))}

      {/* gloss highlights */}
      <ellipse cx="466" cy="258" rx="44" ry="11" transform="rotate(-6 466 258)" fill="#ffffff" opacity="0.14" />
      <ellipse cx="198" cy="234" rx="18" ry="30" transform="rotate(16 198 234)" fill="#ffffff" opacity="0.08" />

      {/* eyelets + laces */}
      {[216, 244, 272, 300].map((x, idx) => (
        <g key={x}>
          <circle cx={x + 4} cy={214 + idx * 12} r="4.2" fill="#0c0a09" stroke="#a8a29e" strokeWidth="2" />
          <circle cx={x + 4} cy={214 + idx * 12} r="1.6" fill="#d6d3d1" />
        </g>
      ))}
      <path d="M222 220 L250 229 M252 234 L278 242 M280 246 L306 254" stroke="#e7e5e4" strokeWidth="3.6" strokeLinecap="round" opacity="0.95" />
      <path d="M224 232 L248 222 M254 245 L276 236 M282 258 L304 248" stroke="#b8b2aa" strokeWidth="3.6" strokeLinecap="round" opacity="0.9" />
      {/* lace bar top */}
      <rect x="212" y="204" width="40" height="9" rx="4.5" transform="rotate(-17 232 208)" fill="#e7e5e4" stroke="#a8a29e" strokeWidth="1" />

      {/* topline stitch */}
      <path d="M180 186 C200 180 220 184 234 198" stroke="#8a7f74" strokeWidth="1.8" strokeDasharray="5 4" strokeLinecap="round" opacity="0.7" />

      {/* sole */}
      <path d="M84 288 C76 293 78 304 98 308 L466 312 C508 311 536 300 543 284 C546 275 538 269 522 269 L140 281 C114 284 92 285 84 288 Z" fill="url(#ox-sole)" />
      <path d="M92 290 C118 287 160 285 210 284 L470 280" stroke="#6b625a" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
      {/* heel block */}
      <path d="M88 291 C86 299 88 306 98 308 L128 308 L126 291 Z" fill="#171412" />
      {/* welt stitch */}
      <path d="M100 302 L452 305 C500 303 528 295 538 284" stroke="#a8a29e" strokeWidth="1.8" strokeDasharray="6 4" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export function PumpSVG(props) {
  return (
    <svg viewBox="0 0 640 420" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="pm-body" x1="150" y1="200" x2="570" y2="310" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fb7185" />
          <stop offset="0.45" stopColor="#e11d48" />
          <stop offset="1" stopColor="#9f1239" />
        </linearGradient>
      </defs>

      {/* main silhouette: heel back -> topline dip -> vamp -> pointed toe -> sole edge -> arch -> stiletto */}
      <path
        d="M164 204
           C 190 232 250 248 300 248
           C 380 256 470 272 566 296
           C 480 304 380 308 280 304
           C 230 300 196 288 176 262
           C 168 286 160 312 152 328
           L 138 330
           C 146 300 152 272 156 244
           C 158 226 160 214 164 204 Z"
        fill="url(#pm-body)"
      />

      {/* inner opening shading along topline */}
      <path d="M170 212 C200 236 254 247 302 248 C258 246 212 234 180 214 Z" fill="#4c0519" opacity="0.75" />

      {/* topline stitch */}
      <path d="M170 208 C205 234 258 246 304 247" stroke="#fecdd3" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" opacity="0.9" />

      {/* sole edge line hugging the bottom */}
      <path d="M188 272 C240 296 340 306 440 303 C500 300 540 296 560 294" stroke="#fecdd3" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />

      {/* vamp gloss */}
      <ellipse cx="430" cy="282" rx="64" ry="10" transform="rotate(6 430 282)" fill="#ffffff" opacity="0.18" />
      <ellipse cx="350" cy="272" rx="30" ry="7" transform="rotate(4 350 272)" fill="#ffffff" opacity="0.12" />

      {/* stiletto column gloss */}
      <path d="M160 250 C158 276 154 304 148 324 L156 325 C161 305 164 278 165 252 Z" fill="#ffffff" opacity="0.2" />
      {/* heel tip */}
      <path d="M138 330 L152 328 L155 336 L141 338 Z" fill="#1c1917" />

      {/* delicate bow at throat */}
      <g transform="translate(302 246) rotate(-6)">
        <path d="M0 0 C -14 -12 -30 -12 -34 -2 C -36 6 -26 12 -14 10 C -6 8 -2 4 0 0 Z" fill="#fda4af" opacity="0.95" />
        <path d="M0 0 C 14 -12 30 -12 34 -2 C 36 6 26 12 14 10 C 6 8 2 4 0 0 Z" fill="#fda4af" opacity="0.95" />
        <circle cx="0" cy="0" r="4.5" fill="#e11d48" stroke="#fecdd3" strokeWidth="1.4" />
      </g>
    </svg>
  );
}
