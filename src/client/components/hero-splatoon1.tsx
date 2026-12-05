import plazaImage from '../assets/splatoon1/inkopolis-plaza.png'

/**
 * Splatoon 1 (Inkopolis Plaza) hero scene.
 *
 * Uses CSS custom properties (`--splat-lime-solid` for the home team ink and
 * `--splat-secondary` for the rival ink) so switching between Team Orange and
 * Team Blue swaps every splash, tape stripe, turf bar, and hatch patch live.
 */
export function HeroSceneSplatoon1(): React.JSX.Element {
  return (
    <svg aria-hidden="true" className="splat-ui-hero__scene splat-ui-hero__scene--s1" viewBox="0 0 960 390" preserveAspectRatio="xMidYMin meet" fill="none">
      <defs>
        <pattern id="splat-s1-hatch-primary" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <line x1="0" y1="5" x2="10" y2="5" stroke="var(--splat-lime-solid, #ff8414)" strokeWidth="2.2" />
        </pattern>
        <pattern id="splat-s1-hatch-secondary" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="4" x2="8" y2="4" stroke="var(--splat-secondary, #1e46ff)" strokeWidth="2.2" />
        </pattern>
        <pattern id="splat-s1-dots-secondary" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="2.4" cy="2.4" r="1.5" fill="var(--splat-secondary, #1e46ff)" />
        </pattern>
        <linearGradient id="splat-s1-plaza-edge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".88" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="splat-s1-plaza-mask">
          <rect x="30" y="0" width="900" height="300" fill="url(#splat-s1-plaza-edge)" />
        </mask>
      </defs>

      {/* Left-side 90s skate-zine hatched scrap behind the roller swipe. */}
      <g className="splat-ui-hero__left-patch">
        <path d="m94 252 152-20-26 112-162 18 14-30-9-14 14-26-7-12Z" fill="var(--splat-lime-solid, #ff8414)" opacity={0.18} />
        <path d="m94 252 152-20-26 112-162 18 14-30-9-14 14-26-7-12Z" fill="url(#splat-s1-hatch-primary)" opacity={0.45} />
        <g stroke="var(--splat-secondary, #1e46ff)" strokeWidth="2.4" strokeLinecap="square" opacity={0.62}>
          <path d="M112 316h18m-9-9v18" />
          <circle cx="121" cy="316" r="12" fill="none" strokeDasharray="5 4" />
        </g>
      </g>

      {/* Left home-ink explosive splash + coarse roller brush swipe. */}
      <g fill="var(--splat-lime-solid, #ff8414)">
        <path d="M54 236c-12-3-22-11-18-18 4-7 13-3 20 3 6 5 11 2 9-7-3-11-11-24-2-28 9-4 14 14 21 20 8 6 14 2 17-9 2-9 9-12 13-6 4 6-2 15 5 20 10 7 32-1 54-4 46-7 92-3 134 5l-24 6 32 4c-38 3-74 10-112 20l26 4c-38 7-74 16-108 24-22 5-35 4-46 2-8-1-9 5-7 12 3 9-7 13-13 5-4-6-3-14-8-17-6-3-14 7-22 3-7-4-2-10 5-14 6-3 5-7-1-9-9-2-20 1-21-5-1-6 10-7 18-6 6 1 6-4 1-7Z" />
        {/* Dry-brush roller teeth & satellite shards. */}
        <path d="M226 232l44-4-12 7-36 3Z" />
        <path d="M240 248l52-6-16 8-40 4Z" />
        <path d="M40 202c-8-2-16-8-12-14 4-6 14 0 18 6 3 5 0 9-6 8ZM28 246c-5 4-13 3-14-2-1-6 7-8 12-6 5 1 6 5 2 8Z" />
        <polygon points="62,276 74,270 69,282 58,284" />
        <circle cx="96" cy="296" r="3.4" />
      </g>

      {/* Inkopolis Plaza black-ink line-art panorama (Great Zapfish & Inkopolis Tower intact). */}
      <image className="splat-ui-hero__city" href={plazaImage} x="30" y="0" width="900" height="300" mask="url(#splat-s1-plaza-mask)" />

      {/* Right rival-ink jagged burst & dry-brush tail. */}
      <g fill="var(--splat-secondary, #1e46ff)">
        <path d="M518 286c62-16 124-28 184-32 34-2 58-14 84-16 16-1 25-6 20-16-4-9-15-15-9-21 7-6 18 8 25 13 9 7 18 5 31-5 21-16 54-37 63-27 8 10-25 30-39 45-9 10-4 15 9 11 16-4 34-16 41-9 9 9-14 21-32 24-13 2-18 8-8 14 10 6 28 7 25 16-4 11-26-3-38-3-13 0-15 8-11 17 4 9-6 12-12 3-7-10-11-17-25-16-20 1-37 8-56 4-20-3-30-8-54-2-54 12-112 16-168 16-22 0-42 1-58-2l42-11-28 1Z" />
        <path d="M918 174c3-9 12-18 18-13 6 5-4 16-11 18-6 2-8-1-7-5ZM924 228c7-4 18-6 19 1 1 6-11 10-16 8-6-2-7-6-3-9ZM906 284c8 1 18 8 14 14-5 6-14-2-17-7-3-4-1-7 3-7Z" />
        <polygon points="940,148 952,142 948,155 938,157" />
        <circle cx="937" cy="264" r="2.8" />
      </g>

      {/* Retro Splatoon 1 central tower screen: "01" badge + Orange/Blue Turf War gauge. */}
      <g transform="translate(432 241)">
        <rect x="0" y="0" width="96" height="41" rx="2" fill="#141412" />
        {/* Turf bar split: 56% primary team vs 44% rival team with jagged clash seam. */}
        <path d="M5 25h49l-4 11H5Z" fill="var(--splat-lime-solid, #ff8414)" />
        <path d="M56 25h35v11H52Z" fill="var(--splat-secondary, #1e46ff)" />
        <path d="M53 24l3 5-4 2 3 6" stroke="#ffe119" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="5" y="25" width="86" height="11" stroke="#141412" strokeWidth="1.2" />
        <text x="48" y="21" textAnchor="middle" className="splat-ui-hero__billboard-text splat-ui-hero__billboard-text--s1">
          01
        </text>
        <circle cx="12" cy="12" r="2.8" fill="var(--splat-lime-solid, #ff8414)" />
        <circle cx="84" cy="12" r="2.8" fill="var(--splat-secondary, #1e46ff)" />
      </g>

      {/* Top-left torn black street tape with primary/secondary edge stripes. */}
      <g transform="translate(-12 24) rotate(-5.5 178 28)">
        <path d="m84 2 254 3-4 44-254 4 4-15-4-8 4-10Z" fill="var(--splat-lime-solid, #ff8414)" />
        <path d="M80 8h252l-5 12 4 7-4 9 3 18H80l4-13-4-8 4-9-3-7Z" className="splat-ui-hero__tape" />
        <path d="M80 8h15l1 46H80l4-13-4-8 4-9-3-7Z" fill="var(--splat-secondary, #1e46ff)" />
        <rect x="97" y="8" width="5" height="46" fill="var(--splat-lime-solid, #ff8414)" />
        <text x="216" y="39" textAnchor="middle" className="splat-ui-hero__tape-text">
          INKOPOLIS <tspan className="splat-ui-hero__tape-accent">PLAZA</tspan>
        </text>
      </g>

      {/* Right-side hatched halftone patch + Super Jump reticle & street star sticker. */}
      <g className="splat-ui-hero__stickers" transform="translate(0 144)">
        <rect x="758" y="96" width="92" height="82" fill="url(#splat-s1-hatch-secondary)" opacity={0.78} transform="rotate(-7 804 137)" />
        <rect x="778" y="114" width="66" height="58" fill="url(#splat-s1-dots-secondary)" opacity={0.55} transform="rotate(6 811 143)" />
        {/* Super Jump tactical crosshair reticle */}
        <g stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" opacity={0.86}>
          <circle cx="848" cy="112" r="16" strokeDasharray="8 5" />
          <path d="M848 90v10m0 24v10m-22-22h10m24 0h10" />
        </g>
        <circle cx="848" cy="112" r="4" fill="var(--splat-lime-solid, #ff8414)" />
        {/* Street sticker star */}
        <path d="m798 104 8 22 24 2-18 16 6 23-20-12-21 12 6-23-19-16 24-2Z" fill="currentColor" />
        <path d="m798 118 3.5 9.5 10.5 1-8 7 2.5 10-8.5-5-8.5 5 2.5-10-8-7 10.5-1Z" fill="var(--splat-lime-solid, #ff8414)" />
      </g>

      {/* Detached burst ink drops. */}
      <g fill="var(--splat-secondary, #1e46ff)">
        <path d="M132 118c-6-4-11-15-6-19 6-5 17 4 17 11 0 7-5 11-11 8ZM882 76c-8-3-12-10-8-17 5-10 25-18 30-11 4 7-5 24-13 28-3 2-6 2-9 0Z" />
        <ellipse cx="914" cy="42" rx="4.8" ry="2.8" transform="rotate(-40 914 42)" />
        <circle cx="870" cy="88" r="3" />
      </g>
      <g fill="var(--splat-lime-solid, #ff8414)">
        <path d="M895 304c-4-4-2-12 4-19 7-7 16-13 20-9 5 5-1 21-8 27-6 5-12 5-16 1Z" />
        <ellipse cx="924" cy="267" rx="4.5" ry="2.8" transform="rotate(-48 924 267)" />
      </g>
    </svg>
  )
}
