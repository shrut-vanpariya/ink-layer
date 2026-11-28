interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-6 h-6' }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="inkMarkBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#18181B" />
          <stop offset="100%" stopColor="#232329" />
        </linearGradient>
        <linearGradient id="inkMarkStroke" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#6965DB" />
          <stop offset="100%" stopColor="#A8A5FF" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="12"
        fill="url(#inkMarkBg)"
        stroke="#46464F"
        strokeWidth="2.5"
      />
      <rect
        x="11"
        y="13"
        width="30"
        height="23"
        rx="5"
        fill="#1E1E24"
        stroke="#5C5C68"
        strokeWidth="2"
      />
      <rect
        x="17"
        y="20"
        width="34"
        height="27"
        rx="5"
        fill="#121216"
        stroke="#A8A5FF"
        strokeWidth="2"
      />
      <path
        d="M 22 40 C 27 41, 28 30, 34 31 C 39 32, 39 38, 45 33"
        fill="none"
        stroke="url(#inkMarkStroke)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <g transform="translate(45, 32) rotate(-40)">
        <polygon points="0,0 3.2,-7.5 -3.2,-7.5" fill="#A8A5FF" />
        <rect x="-3.4" y="-23" width="6.8" height="15.5" rx="2" fill="#E3E3E8" />
      </g>
    </svg>
  );
}
