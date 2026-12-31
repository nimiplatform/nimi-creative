import { useLayoutEffect, useRef } from 'react'

// The clips follow the fixed rocks and banks in the 960 × 540 island painting.
// Each wave is drawn in local coordinates, with the sea towards positive Y.
const shores = [
  {
    id: 'reef',
    bank: 'M300 434 Q317 426 310 416 Q315 411 322 407 Q343 406 351 394 L360 379 391 367 409 359 Q431 365 446 359 L470 351 501 358 522 369 Q533 378 545 377 L562 389 Q565 408 583 409 Q582 420 595 424 Q593 438 611 437 Q615 453 624 453 Q625 464 649 462 L670 473 710 492 724 540 H300 L310 510 320 491 Q308 467 321 460 Q315 442 300 434Z',
    frame: 'translate(0 360)',
    crest:
      'M284 74 Q311 44 334 42 C355 42 357 25 381 25 S405 5 427 9 Q442 12 454 5 T479 4 C501 13 500 5 517 13 S538 16 551 27 Q554 33 572 37 C586 40 580 55 605 58 Q616 58 624 77 T659 94 L718 125',
    bed: 'V174 H284Z',
    foam: 'M315 57q11 -8 24 -8t21 -8 M374 34q18 2 34 -10t24 -7 M445 17q22 -13 43 -4 M506 20q19 11 28 8t20 11 M569 47q12 5 16 15t22 9',
    ripples:
      'M328 89q17 -6 26 -1t22 -3 M363 65q17 2 28 -6t32 -4 M407 40q10 -7 26 -6 M447 50q14 -8 26 -4t29 -3 M496 65q12 6 24 0t24 1 M546 57q8 -2 14 4 M549 84q14 -7 30 3t24 2 M367 112q16 -9 34 -4t26 -2 M458 101q19 -11 31 -6t24 -3 M595 114q17 -5 22 0',
  },
  {
    id: 'strand',
    bank: 'M0 0H423L409 31 391 53 380 55 362 83 352 89 327 88 310 106 268 110 255 104 221 101 201 96 198 32 165 25 158 99 114 119 0 130Z',
    frame: 'translate(423 0) rotate(145)',
    crest:
      'M-22 27 Q5 5 18 0 C28 -4 30 -20 58 -17 S83 -33 108 -27 Q117 -25 129 -17 C146 -9 150 -24 173 -8 S190 4 220 38',
    bed: 'V78 H-22Z',
    foam: 'M17 8q6 -3 16 -12t26 -6 M69 -10q10 0 19 -6t20 -3 M127 -9q12 8 28 1t27 10',
    ripples: 'M40 21q10 -7 29 -4t23 -6 M93 -2q12 -4 24 2 M126 19q21 -5 30 -1t15 -1 M182 36q8 -3 17 4',
  },
  {
    id: 'inlet',
    bank: 'M0 371L44 396 55 418 90 425 105 436 142 443 172 461 193 460 204 479 198 492 168 506 136 512 107 540H0Z',
    frame: 'translate(204 434) rotate(90)',
    crest: 'M-52 178 Q-13 141 8 76 C18 44 23 44 29 24 Q35 7 48 10 T68 30 Q76 51 96 83 L121 124',
    bed: 'V225 H-52Z',
    foam: 'M6 112q3 -27 17 -46 M32 39q8 -25 19 -19t15 28 M78 72q7 4 15 26',
    ripples: 'M22 134q-3 -20 4 -29t7 -19 M43 66q11 -21 18 8 M72 97q-1 10 8 21',
  },
]

export function IslandTide({ high, paused }: { high: boolean; paused: boolean }) {
  const tide = useRef<SVGSVGElement>(null)
  const previousHigh = useRef(high)
  useLayoutEffect(() => {
    // Pause a moving shoreline in place. A new choice while paused shows its final water level.
    for (const motion of tide.current!.getAnimations({ subtree: true })) {
      if (!(motion instanceof CSSTransition)) continue
      if (paused && previousHigh.current !== high) motion.finish()
      else if (paused) motion.pause()
      else if (motion.playState === 'paused') motion.play()
    }
    previousHigh.current = high
  }, [high, paused])

  return (
    <svg
      ref={tide}
      className="life-tide"
      data-high={high}
      data-paused={paused}
      viewBox="0 0 960 540"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tidal-water" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#baf9e6" stopOpacity=".8" />
          <stop offset=".23" stopColor="#56e0d5" stopOpacity=".86" />
          <stop offset=".48" stopColor="#19c8ce" stopOpacity=".68" />
          <stop offset=".75" stopColor="#009fc3" stopOpacity=".32" />
          <stop offset="1" stopColor="#0384ae" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tide-ends">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".12" stopColor="white" />
          <stop offset=".7" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="tide-blend" maskContentUnits="objectBoundingBox">
          <rect width="1" height="1" fill="url(#tide-ends)" stroke="none" />
        </mask>
        {shores.map(({ id, bank }) => (
          <clipPath id={'tide-' + id} key={id}>
            <path d={bank} />
          </clipPath>
        ))}
      </defs>
      {shores.map(({ id, frame, crest, bed, foam, ripples }) => (
        <g key={id} clipPath={`url(#tide-${id})`}>
          <g transform={frame}>
            <g className="tide-front" mask="url(#tide-blend)">
              <g className="tide-swell">
                <path d={crest + bed} fill="url(#tidal-water)" stroke="none" />
                <path d={crest} stroke="#c4fff5" strokeWidth="8" opacity=".42" />
                <path d={crest} strokeWidth="2.7" />
                <path d={crest} strokeWidth="5" strokeDasharray="2 9 1 6 12 22" opacity=".75" />
                <path d={foam} strokeWidth="1.6" strokeDasharray="18 4 3 6 8 2" />
                <path d={ripples} className="tide-glints" strokeWidth="1.6" strokeDasharray="21 4 7 3" />
              </g>
            </g>
          </g>
        </g>
      ))}
      <g className="tide-wash" strokeWidth="1.8">
        <path d="M93 222q-13 8 -21 21t25 12q-9 20 9 24t20 17 M80 247q7 3 12 2 M53 262q9 10 26 6" />
        <path d="M41 409q5 19 34 14t24 7 M64 444q9 16 30 4 M148 457q11 8 19 7" />
        <path d="M314 413q12 -5 21 -3t17 -9 M585 425q-2 12 23 16t19 15 M628 463q11 11 22 5t29 7" />
        <path d="M672 451q9 8 19 0 M707 471q11 6 20 -1 M735 454q10 6 19 0 M835 469q8 5 15 0 M861 478q8 6 16 0 M897 462q9 6 16 0" />
      </g>
    </svg>
  )
}
