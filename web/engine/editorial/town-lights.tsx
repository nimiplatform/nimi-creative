// Coordinates are in the town painting's 960 × 540 view box.
const posts = [
  [336, 366, 419],
  [497, 452, 502],
  [667, 406, 447],
  [673, 326, 383],
  [523, 246, 302],
] as const

// Centres and radii of the light falling on buildings, paving and the wooden stage.
const pools = [
  [297, 53, 54, 62],
  [265, 161, 107, 78],
  [492, 115, 136, 107],
  [709, 83, 117, 83],
  [120, 283, 112, 68],
  [98, 461, 93, 73],
  [265, 441, 91, 62],
  [377, 288, 108, 77],
  [868, 407, 100, 63],
  [626, 278, 75, 45],
] as const

const groveBulbs = [
  [686, 349],
  [698, 359],
  [709, 369],
  [721, 373],
  [733, 375],
  [745, 375],
  [757, 373],
  [769, 372],
  [781, 369],
  [792, 365],
  [804, 361],
  [817, 344],
  [828, 349],
  [840, 346],
  [852, 341],
  [862, 346],
  [872, 353],
  [881, 360],
  [891, 367],
  [900, 369],
  [916, 395],
  [923, 408],
  [931, 415],
  [940, 420],
  [955, 430],
] as const

// Place each hanging lantern on the same quadratic curve as its cable.
function Garland({ from, to, sag }: { from: number; to: number; sag: number }) {
  const [x, y] = posts[from]!
  const [endX, endY] = posts[to]!
  const midX = (x + endX) / 2
  const midY = (y + endY) / 2 + sag * 2
  return (
    <g>
      <path
        d={`M${x} ${y} Q${midX} ${midY} ${endX} ${endY}`}
        fill="none"
        stroke="#51281e"
        strokeWidth="1.6"
      />
      {Array.from({ length: 7 }, (_, i) => {
        const t = (i + 1) / 8
        const cx = x + t * (endX - x)
        const cy = y + t * (endY - y) + 4 * sag * t * (1 - t)
        return <use key={i} href={i % 2 ? '#town-bulb' : '#town-lantern'} x={cx} y={cy} />
      })}
    </g>
  )
}

export function TownLights({ lit, paused }: { lit: boolean; paused: boolean }) {
  return (
    <>
      <svg className="town-dusk" data-lit={lit} viewBox="0 0 960 540" aria-hidden="true">
        <defs>
          <linearGradient id="town-evening" x2="0" y2="1">
            <stop stopColor="#675fa0" />
            <stop offset=".45" stopColor="#46518e" />
            <stop offset="1" stopColor="#575894" />
          </linearGradient>
          <radialGradient id="town-pool">
            <stop stopColor="#fff4ce" />
            <stop offset=".33" stopColor="#ffca83" stopOpacity=".87" />
            <stop offset="1" stopColor="#ff9248" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="960" height="540" fill="url(#town-evening)" />
        <g fill="url(#town-pool)">
          {pools.map(([x, y, rx, ry]) => (
            <ellipse key={y} cx={x} cy={y} rx={rx} ry={ry} />
          ))}
          {posts.map(([x, , ground]) => (
            <ellipse key={x} cx={x} cy={ground} rx="65" ry="32" />
          ))}
        </g>
      </svg>
      <svg
        className="town-lights"
        data-lit={lit}
        data-paused={paused}
        viewBox="0 0 960 540"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="town-glow">
            <stop stopColor="#fff9a9" />
            <stop offset=".2" stopColor="#ffc135" stopOpacity=".75" />
            <stop offset=".55" stopColor="#ff8519" stopOpacity=".32" />
            <stop offset="1" stopColor="#ff7600" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="town-paper">
            <stop stopColor="#fffde1" />
            <stop offset=".58" stopColor="#ffdf60" />
            <stop offset="1" stopColor="#ff772b" />
          </radialGradient>
          <radialGradient id="town-fountain">
            <stop stopColor="#acffff" stopOpacity=".65" />
            <stop offset=".52" stopColor="#62efe9" stopOpacity=".4" />
            <stop offset="1" stopColor="#52deec" stopOpacity="0" />
          </radialGradient>
          <g id="town-bulb">
            <circle r="13" fill="url(#town-glow)" />
            <circle r="2.5" fill="#fffdd5" />
          </g>
          <g id="town-lantern">
            <circle cy="10" r="23" fill="url(#town-glow)" />
            <path d="M0 0v20 M-3 4h6 M-3 16h6" stroke="#8e3620" strokeWidth="2" />
            <ellipse cy="10" rx="6" ry="6.5" fill="url(#town-paper)" stroke="#ea6931" />
            <path d="M0 18v4" stroke="#ff9f34" strokeWidth="2" />
          </g>
        </defs>
        <g className="town-lamps">
          {posts.map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <circle r="34" fill="url(#town-glow)" />
              <path d="M-4 -4H4L2.7 4H-2.7Z" fill="#fffedf" />
            </g>
          ))}
          <ellipse cx="523" cy="388" rx="49" ry="32" fill="url(#town-fountain)" />
          <ellipse cx="523" cy="358" rx="21" ry="29" fill="url(#town-fountain)" />
          <path
            d="M492 390q0 9 14 12 M528 405q19 -2 25 -12 M509 364q10 7 25 1 M519 347q6 3 11 0"
            fill="none"
            stroke="#bfffff"
            strokeWidth="1.5"
            opacity=".85"
          />
        </g>
        <g className="town-windows">
          <ellipse cx="298" cy="50" rx="28" ry="34" fill="url(#town-glow)" opacity=".72" />
          <path d="M298 40v10l6 4" stroke="#582912" strokeWidth="2" fill="none" />
          <g fill="#ffce50" opacity=".61">
            <path d="M202 175v-20q6 -18 12 -3v25Z M255 181v-23q5 -14 9 -3v22Z M294 117v-21q5 -16 10 -4v20Z M330 144v-24q5 -12 9 -2v22Z" />
            <path d="M150 282l12 2v18l-12 -2Z M164 284l14 -8v18l-14 8Z M62 307l15 -8v17l-15 8Z M97 254l8 -5v12l-8 5Z" />
            <path d="M228 425l14 7v14l-14 -7Z M280 436l9 4v17l-9 -4Z M290 440l17 -9v16l-17 10Z M286 385l10 -5v13l-10 6Z" />
            <path d="M76 439l9 -6v13l-9 5Z M59 490l9 -6v18l-9 5Z M119 414l7 -4v12l-7 5Z" />
            <path d="M326 225l10 5v11l-10 -5Z M412 230l8 -5v11l-8 6Z M365 289h12v15h-12Z M390 284l43 -22v12l-43 23Z M308 266l33 17v11l-33 -17Z" />
            <path d="M633 59l17 9v18l-17 -10Z M782 73l10 -6v20l-10 6Z M681 39l10 -6v12l-10 6Z" />
          </g>
          <path
            d="M208 147v29 M202 159l12 2 M259 151v28 M299 88v27 M294 102l10 -4 M335 114v28 M156 284v17 M170 281v17 M150 291l12 2 16 -9 M69 304v15 M62 315l15 -8 M234 429v13 M283 437v17 M298 436v16 M280 445l9 4 18 -10 M371 289v15 M365 296h12 M398 280v13 M411 274v12 M424 267v12 M321 273v11 M333 279v11 M641 64v17 M633 68l17 9"
            fill="none"
            stroke="#974317"
            strokeWidth="1.5"
          />
          <g fill="url(#town-glow)" opacity=".78">
            <circle cx="163" cy="292" r="30" />
            <circle cx="292" cy="444" r="32" />
            <circle cx="410" cy="278" r="30" />
            <circle cx="649" cy="74" r="22" />
            <circle cx="299" cy="102" r="19" />
            <circle cx="208" cy="160" r="18" />
          </g>
          <path d="M406 83v24 M471 56v32 M517 95v27" stroke="#66391f" />
          <use href="#town-lantern" x="406" y="104" />
          <use href="#town-lantern" x="471" y="86" />
          <use href="#town-lantern" x="517" y="120" />
        </g>
        <g className="town-garlands">
          <Garland from={0} to={1} sag={25} />
          <Garland from={1} to={2} sag={27} />
          <Garland from={4} to={3} sag={24} />
        </g>
        <g className="town-stage">
          {groveBulbs.map(([x, y]) => (
            <use key={x} href="#town-bulb" x={x} y={y} />
          ))}
          <path
            d="M680 318h8 M684 322h11 M691 326h3 M718 339h10 M725 343h9 M743 351h6 M737 354h9 M762 352h6"
            fill="none"
            stroke="#ffe082"
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".65"
          />
        </g>
      </svg>
    </>
  )
}
