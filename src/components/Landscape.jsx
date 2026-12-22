import { memo } from 'react';

// Seed the ridges and trees so switching screens keeps the same landscape.
function randomSequence(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function ridge(points, seed, roughness) {
  const random = randomSequence(seed);
  function segment([x, y], [end, h], amplitude) {
    if (end - x < 3) return 'L' + end + ' ' + h;
    const mid = [
      (x + end) / 2,
      Math.round((y + h) / 2 + (random() - 0.5) * amplitude),
    ];
    return (
      segment([x, y], mid, amplitude * 0.64) +
      segment(mid, [end, h], amplitude * 0.64)
    );
  }
  return (
    'M' +
    points[0].join(' ') +
    points
      .slice(1)
      .map((point, i) => segment(points[i], point, roughness))
      .join('')
  );
}

function forest(points, seed, scale) {
  const random = randomSequence(seed);
  const trees = [];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    for (let x = x0; x < x1; x += 3 + random() * 9) {
      const y = y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
      const h =
        scale *
        (0.13 + random() ** 3) *
        Math.max(0.18, Math.abs(x - 600) / 600);
      trees.push(
        <use
          key={x}
          href='#pine'
          x={x}
          y={y + 4 - h}
          width={h * 0.47}
          height={h}
        />,
      );
    }
  }
  return trees;
}

const ranges = [
  [
    [0, 102],
    [68, 137],
    [195, 93],
    [320, 168],
    [452, 142],
    [515, 161],
    [597, 125],
    [775, 188],
    [914, 135],
    [1000, 163],
    [1140, 82],
    [1200, 99],
  ],
  [
    [0, 80],
    [98, 118],
    [166, 161],
    [270, 195],
    [387, 174],
    [570, 214],
    [710, 182],
    [780, 203],
    [877, 161],
    [990, 195],
    [1093, 151],
    [1200, 110],
  ],
  [
    [0, 133],
    [86, 155],
    [152, 202],
    [226, 215],
    [319, 190],
    [425, 228],
    [548, 245],
    [721, 209],
    [794, 223],
    [874, 212],
    [951, 238],
    [1100, 164],
    [1200, 132],
  ],
];
const left = [
  [0, 140],
  [70, 190],
  [151, 213],
  [248, 270],
  [374, 292],
  [473, 317],
  [555, 333],
];
const right = [
  [635, 338],
  [734, 306],
  [808, 289],
  [881, 262],
  [955, 255],
  [1034, 209],
  [1118, 193],
  [1200, 175],
];
const nearLeft = [
  [0, 232],
  [60, 268],
  [145, 298],
  [219, 333],
  [280, 345],
  [371, 374],
];
const nearRight = [
  [824, 385],
  [890, 359],
  [960, 348],
  [1024, 296],
  [1122, 262],
  [1200, 221],
];

const Landscape = memo(function Landscape() {
  const random = randomSequence(48);
  return (
    <div
      className='landscape'
      aria-hidden='true'
    >
      <div className='sun' />
      <svg
        viewBox='0 0 1200 430'
        preserveAspectRatio='none'
      >
        <defs>
          <symbol
            id='pine'
            viewBox='0 0 48 100'
          >
            <path d='M24 0 18 23 21 21 13 36 17 34 10 46 15 44 9 54 3 60 12 58 6 67 1 71 11 70 0 84 9 81 6 86 22 82 22 100 26 100 26 82 43 87 39 81 48 84 38 69 47 72 36 57 44 61 33 44 38 47 31 34 35 36 27 21 30 23Z' />
          </symbol>
          <linearGradient
            id='mist'
            x2='0'
            y1='143'
            y2='273'
            gradientUnits='userSpaceOnUse'
          >
            <stop
              stopColor='var(--mist)'
              stopOpacity='0'
            />
            <stop
              offset='1'
              stopColor='var(--mist)'
              stopOpacity='.85'
            />
          </linearGradient>
          <linearGradient
            id='water'
            x2='0'
            y2='1'
          >
            <stop stopColor='var(--mist)' />
            <stop
              offset='1'
              stopColor='var(--water)'
            />
          </linearGradient>
          <path
            id='bird'
            d='M0 3Q5 1 10 7Q13 0 22 0 15 2 11 10Q5 4 0 3Z'
          />
        </defs>
        <g fill='var(--bird)'>
          <use
            href='#bird'
            transform='translate(1002 70) rotate(-9)'
          />
          <use
            href='#bird'
            transform='translate(1044 46) rotate(12) scale(.72)'
          />
          <use
            href='#bird'
            transform='translate(1070 64) rotate(4) scale(.47)'
          />
          <use
            href='#bird'
            transform='translate(152 49) rotate(4) scale(.64)'
          />
          <use
            href='#bird'
            transform='translate(182 66) rotate(10) scale(.46)'
          />
        </g>
        {ranges.map((points, i) => (
          <g key={i}>
            <path
              d={ridge(points, 8 + i, 39) + 'V273H0Z'}
              fill={'var(--ridge' + i + ')'}
            />
            <path
              d={ridge(points, 8 + i, 39) + 'V273H0Z'}
              fill='url(#mist)'
              opacity='.72'
            />
          </g>
        ))}
        <path
          fill='url(#water)'
          d='M0 273H1200V430H0Z'
        />
        <g
          fill='var(--ridge1)'
          opacity='.42'
        >
          {Array.from({ length: 90 }, (_, i) => (
            <rect
              key={i}
              x={random() * 1200}
              y={277 + random() * 151}
              width={10 + random() * 124}
              height={random() * 2}
              rx='1'
            />
          ))}
        </g>
        {[left, right, nearLeft, nearRight].map((points, i) => (
          <g
            key={i}
            fill={i < 2 ? 'var(--trees)' : 'var(--near)'}
          >
            <path
              d={
                ridge(points, 10 + i, 16) +
                [
                  'l16 4-153 5 32 2-153 5L0 382Z',
                  'V391L870 353l48-2-195-6 34-2-122-5Z',
                  'l6 3-121 5 26 4-94 8 51 2L0 429Z',
                  'V430l-216-26 35-4-126-10 21-1-90-4Z',
                ][i]
              }
            />
            {forest(points, 7 + i, i < 2 ? 36 : 93)}
          </g>
        ))}
        <g fill='var(--front)'>
          <path d='M0 291 82 341 140 356 241 398 309 415 347 430H0ZM1200 288 1130 305 1090 354 1028 381 934 430H1200Z' />
          {forest(
            [
              [0, 314],
              [108, 364],
              [210, 398],
              [305, 430],
            ],
            60,
            125,
          )}
          {forest(
            [
              [918, 430],
              [1048, 384],
              [1140, 325],
              [1200, 293],
            ],
            88,
            139,
          )}
          <use
            href='#pine'
            x='12'
            y='170'
            width='79'
            height='175'
          />
          <use
            href='#pine'
            x='1114'
            y='161'
            width='88'
            height='190'
          />
        </g>
      </svg>
    </div>
  );
});

export default Landscape;
