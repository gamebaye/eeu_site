export function EeuLogo({ size = 40, showWordmark = true }) {
  return (
    <div className="eeu-brand">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Ethiopian Electric Utility emblem"
        className="eeu-brand-mark"
      >
        <defs>
          <clipPath id="eeu-badge-clip">
            <circle cx="32" cy="32" r="30" />
          </clipPath>
        </defs>

        <g clipPath="url(#eeu-badge-clip)">
          {/* Green lower terrain/grid base */}
          <rect x="0" y="0" width="64" height="64" fill="#69BF70" />

          {/* Orange upper sky arc */}
          <polygon points="0,0 64,0 64,17 0,29" fill="#F9A34C" />

          {/* Three angled transmission lines */}
          <line
            x1="0"
            y1="29"
            x2="64"
            y2="17"
            stroke="#FFFFFF"
            strokeWidth="2.3"
          />
          <line
            x1="0"
            y1="41"
            x2="64"
            y2="29"
            stroke="#FFFFFF"
            strokeWidth="2.3"
          />
          <line
            x1="0"
            y1="53"
            x2="64"
            y2="41"
            stroke="#FFFFFF"
            strokeWidth="2.3"
          />

          {/* Curved insulator arms */}
          <path
            d="M25.5 28 C29 28 30 26.5 30 24.5"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M20.5 40.5 C17 40.5 16 39 16 37"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M25.5 49.5 C29 49.5 30 48 30 46"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Insulators */}
          <g fill="#FFFFFF">
            {/* Top-right insulator */}
            <rect x="28" y="21" width="4" height="5" rx="1.5" />
            <rect x="27" y="22.2" width="6" height="1.3" rx="0.6" />
            <rect x="27.3" y="24.2" width="5.4" height="1.3" rx="0.6" />

            {/* Middle-left insulator */}
            <rect x="14" y="33.5" width="4" height="5" rx="1.5" />
            <rect x="13" y="34.7" width="6" height="1.3" rx="0.6" />
            <rect x="13.3" y="36.7" width="5.4" height="1.3" rx="0.6" />

            {/* Bottom-right insulator */}
            <rect x="28" y="42.5" width="4" height="5" rx="1.5" />
            <rect x="27" y="43.7" width="6" height="1.3" rx="0.6" />
            <rect x="27.3" y="45.7" width="5.4" height="1.3" rx="0.6" />
          </g>

          {/* Vertical utility pole */}
          <rect x="20.5" y="13.5" width="5" height="50.5" rx="2.5" fill="#FFFFFF" />
        </g>

        <circle
          cx="32"
          cy="32"
          r="30"
          stroke="#2f7a38"
          strokeOpacity="0.18"
          strokeWidth="1.2"
        />
      </svg>

      {showWordmark && (
        <div className="eeu-brand-text">
          <span className="eeu-brand-title">EEU</span>
          <span className="eeu-brand-sub">Site Category</span>
        </div>
      )}
    </div>
  );
}
