import type { SVGProps } from "react";

const base = (props: SVGProps<SVGSVGElement>) => ({
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  ...props,
});

export function BambooIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M8 3v18M16 3v18" />
      <path d="M5 7h6M13 7h6M5 12h6M13 12h6M5 17h6M13 17h6" />
    </svg>
  );
}

export function ClockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.6V12l3 1.9" />
    </svg>
  );
}

export function CalendarIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <rect x="3.6" y="5" width="16.8" height="15" rx="2.4" />
      <path d="M3.6 10h16.8M8.4 3.4v3.2M15.6 3.4v3.2" />
      <path d="M8 14h2.2M13.8 14H16M8 17.2h2.2" />
    </svg>
  );
}

export function VolumeOnIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M4 9.5h3l4-3.2v11.4l-4-3.2H4z" />
      <path d="M15.4 9.2a4 4 0 0 1 0 5.6M18 7a7.4 7.4 0 0 1 0 10" />
    </svg>
  );
}

export function VolumeOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M4 9.5h3l4-3.2v11.4l-4-3.2H4z" />
      <path d="M15.2 10l4 4M19.2 10l-4 4" />
    </svg>
  );
}

export function PauseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <rect x="7.4" y="5.4" width="3.4" height="13.2" rx="1.1" />
      <rect x="13.2" y="5.4" width="3.4" height="13.2" rx="1.1" />
    </svg>
  );
}

export function PlayIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M8 5.4 18.4 12 8 18.6z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CloseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M6.4 6.4l11.2 11.2M17.6 6.4L6.4 17.6" />
    </svg>
  );
}

export function BookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M4.4 5.2c2.6-.9 5.1-.9 7.6.6 2.5-1.5 5-1.5 7.6-.6v13c-2.6-.9-5.1-.9-7.6.6-2.5-1.5-5-1.5-7.6-.6z" />
      <path d="M12 5.8v13" />
    </svg>
  );
}

export function RestartIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M20 12a8 8 0 1 1-2.6-5.9" />
      <path d="M20.2 4.4v4.2h-4.2" />
    </svg>
  );
}

export function HomeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M4.4 10.6 12 4.2l7.6 6.4" />
      <path d="M6.4 9.8V20h11.2V9.8" />
      <path d="M10 20v-5.4h4V20" />
    </svg>
  );
}

export function ArrowIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M5 12h13M13 6.6 18.4 12 13 17.4" />
    </svg>
  );
}

export function TrophyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M8 4.4h8v4.2a4 4 0 0 1-8 0z" />
      <path d="M8 5.4H5.4v1.8A3.2 3.2 0 0 0 8.6 10M16 5.4h2.6v1.8a3.2 3.2 0 0 1-3.2 3" />
      <path d="M12 12.6V16M8.6 19.6h6.8M10 16h4" />
    </svg>
  );
}

export function SparkIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.6l1.7 4.7 4.7 1.7-4.7 1.7L12 16.4l-1.7-4.7L5.6 10l4.7-1.7z" />
      <path d="M18.6 15.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
    </svg>
  );
}

export function InfoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 11v5.4M12 7.8h.01" />
    </svg>
  );
}
