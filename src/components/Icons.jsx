const iconProps = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

export function StoreIcon({ size = 20 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M4 9.5 5.5 4h13L20 9.5" />
      <path d="M4 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 6 0 2.5 2.5 0 0 0 5 0" />
      <path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" />
      <path d="M10 20v-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4" />
    </svg>
  );
}

export function RegisterIcon({ size = 22 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M8 9h8" />
      <path d="M8 13h2" />
      <path d="M14 13h2" />
      <path d="M8 16h2" />
      <path d="M14 16h2" />
    </svg>
  );
}

export function HistoryIcon({ size = 22 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M6 3h12v18l-2.5-1.6L13 21l-1-.6L11 21l-2.5-1.6L6 21V3Z" />
      <path d="M9.5 8h5" />
      <path d="M9.5 12h5" />
      <path d="M9.5 16h3" />
    </svg>
  );
}

export function BoxIcon({ size = 22 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
      <path d="M12 12 4 7.5" />
      <path d="M12 12l8-4.5" />
      <path d="M12 12v9" />
    </svg>
  );
}

export function ReportIcon({ size = 22 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 16v-4" />
      <path d="M12 16v-7" />
      <path d="M16 16v-2" />
      <path d="M8 7h8" />
    </svg>
  );
}

export function LogoutIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M10 17l-1 0a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4h1" />
      <path d="M15 16l4-4-4-4" />
      <path d="M19 12H9" />
    </svg>
  );
}

export function EyeIcon({ size = 20 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.75" />
    </svg>
  );
}

export function EyeOffIcon({ size = 20 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M3 3l18 18" />
      <path d="M10.5 10.6a2.75 2.75 0 0 0 3.9 3.9" />
      <path d="M9.4 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.1 4.1" />
      <path d="M6.4 7.7A16.8 16.8 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.3 0 2.5-.3 3.6-.7" />
    </svg>
  );
}

export function LockIcon({ size = 22 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function InfoIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </svg>
  );
}

export function AlertIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M12 3.5 21 19.5H3L12 3.5Z" />
      <path d="M12 10v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

export function ArrowRightIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

export function PlusIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function EditIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M4 20h4l10.5-10.5a2.12 2.12 0 0 0-3-3L5 17v3Z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}

export function BanIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <circle cx="12" cy="12" r="9" />
      <path d="M6.5 6.5l11 11" />
    </svg>
  );
}

export function CheckCircleIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.5l2.5 2.5 4.5-5" />
    </svg>
  );
}

export function CloseIcon({ size = 20 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function RefreshIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4v4h-4" />
    </svg>
  );
}

export function SearchIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}

export function MinusIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M5 12h14" />
    </svg>
  );
}

export function TrashIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M4 7h16" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <path d="M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </svg>
  );
}

export function CartIcon({ size = 20 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <circle cx="9" cy="19" r="1.5" />
      <circle cx="17" cy="19" r="1.5" />
      <path d="M3 5h2.5l2.2 10h10.5l2-7.5H6.2" />
    </svg>
  );
}

export function DownloadIcon({ size = 18 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M12 4v11" />
      <path d="M7.5 10.5 12 15l4.5-4.5" />
      <path d="M5 19h14" />
    </svg>
  );
}
