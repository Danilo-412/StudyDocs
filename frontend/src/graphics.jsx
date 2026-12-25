import React from 'react';
const paths = {
  library: 'M4 5h4v14H4z M11 5h4v14h-4z M16 6l3-1 3 13-3 1z',
  disk: 'M3 9.5 6 4h12l3 5.5V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 11h18 M15 15h.01 M18 15h.01',
  book: 'M3 5c4-1 6-1 9 2 3-3 5-3 9-2v14c-4-1-6-1-9 2-3-3-5-3-9-2z M12 7v14',
  search: 'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  plus: 'M12 5v14 M5 12h14',
  cross: 'M6 6l12 12 M18 6 6 18',
  arrow: 'm9 6 6 6-6 6',
  up: 'M12 16V4 M7 9l5-5 5 5 M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  down: 'M12 4v12 M7 11l5 5 5-5 M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  remove: 'M4 6h16 M9 6V3h6v3 M6 6l1 14h10l1-14 M10 10v6 M14 10v6',
  file: 'M5 3h8l6 6v12H5z M13 3v6h6 M8 13h8 M8 16h6',
  check: 'm4 12 5 5L20 6',
  menu: 'M3 6h18 M3 12h18 M3 18h18',
  xfile: 'M5 3h8l6 6v12H5z M13 3v6h6 M9 12l5 5 M14 12l-5 5',
  bars: 'M4 20V12h3v8z M10 20V7h3v13z M16 20V3h3v17z',
  clock: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18 M12 7v5l3 2',
  stack: 'm3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  list: 'M4 6h2 M9 6h11 M4 12h2 M9 12h11 M4 18h2 M9 18h11',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3',
  folder: 'M3 6h7l2 3h9v10H3z',
  info: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18 M12 11v5 M12 7h.01',
};
export function Icon({ name, size = 18 }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function FileGlyph({ ext }) {
  return (
    <span className={'fileglyph ' + ext.toLowerCase()} aria-hidden="true">
      <svg viewBox="0 0 42 46" fill="none">
        <path d="M7 2h18l10 10v30H7z" stroke="currentColor" strokeWidth="1.6" />
        <path d="M25 2v10h10M12 18h16M12 21h10" stroke="currentColor" strokeWidth="1.5" />
        <rect x="3" y="25" width="32" height="13" rx="2" fill="currentColor" />
        <text
          x="19"
          y="34"
          textAnchor="middle"
          fill="white"
          fontFamily="Arial,sans-serif"
          fontWeight="bold"
          fontSize="8.5"
          letterSpacing=".4"
        >
          {ext}
        </text>
      </svg>
    </span>
  );
}
export function ArchiveArt() {
  return (
    <svg className="archive-art" aria-hidden="true" viewBox="0 0 380 205" fill="none">
      <defs>
        <pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".65" fill="#ece7ff" opacity=".38" />
        </pattern>
      </defs>
      <rect x="230" y="7" width="128" height="183" fill="url(#dots)" />
      <g stroke="#c4bfff" opacity=".50" strokeWidth=".8">
        <ellipse cx="187" cy="110" rx="160" ry="48" transform="rotate(-15 187 110)" />
        <ellipse
          cx="194"
          cy="106"
          rx="100"
          ry="48"
          transform="rotate(44 194 106)"
          strokeDasharray="3 5"
        />
      </g>
      <g className="paper-float">
        <g transform="translate(7 5)">
          <path
            d="m65 118 102-52 120 56v8l-102 55-120-57z"
            fill="#222039"
            stroke="#232139"
            strokeWidth="1.6"
          />
          <path d="m65 118 102-52 120 56-102 55z" fill="#b9b1fd" stroke="#232139" strokeWidth="1.8" />
          <path
            d="m79 106 91-50 113 55v7l-91 51-113-55z"
            fill="#efebd8"
            stroke="#24233c"
            strokeWidth="1.8"
          />
          <path d="m79 106 91-50 113 55-91 51z" fill="#fbf8e9" stroke="#24233c" strokeWidth="1.8" />
          <path
            d="m72 94 98-57 105 53 5 9-101 57-107-55z"
            fill="#9d93ed"
            stroke="#24233c"
            strokeWidth="1.8"
          />
          <path d="m72 94 99-56 104 52-100 57z" fill="#cec7ff" stroke="#24233c" strokeWidth="1.8" />
          <path
            d="m88 82 92-58 96 53v5l-93 59-95-52z"
            fill="#babe85"
            stroke="#24233c"
            strokeWidth="1.8"
          />
          <path d="m88 82 92-58 96 53-93 58z" fill="#dce893" stroke="#24233c" strokeWidth="1.8" />
          <path d="m103 81 26-17 37 20-26 16z" fill="#27273e" />
          <g stroke="#27273e" strokeWidth="1.6">
            <path d="m138 64 36-22 M143 67l24-15 M185 113l47-30 M191 116l26-17" />
          </g>
          <path d="m243 60 17 9-33 21-16-9z" fill="#f3a965" stroke="#24233c" strokeWidth="1.4" />
        </g>
      </g>
      <g stroke="#e0e98f" strokeWidth="1.3">
        <path d="M47 64h12m-6-6v12 M295 153h15m-7.5-7.5v15" />
      </g>
      <g stroke="#f8f6e8" strokeWidth=".8" opacity=".7">
        <path d="m269 49 18-16h39 M178 177l-10 12h-44" />
      </g>
    </svg>
  );
}
