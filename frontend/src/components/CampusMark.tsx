type CampusMarkProps = {
  size?: number;
  inverse?: boolean;
};

/** Compact book and campus roof mark used wherever the product is identified. */
export default function CampusMark({ size = 40, inverse = false }: CampusMarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="46" height="46" rx="12" fill={inverse ? 'rgba(255,255,255,.14)' : '#214E42'} stroke={inverse ? 'rgba(255,255,255,.25)' : '#193F35'} />
      <path d="M10.5 19.5 24 11.5l13.5 8" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 21c4.5-1.9 8.1-1.4 11 1.5v12.8c-2.9-2.9-6.5-3.4-11-1.5V21Z" fill="white" />
      <path d="M35 21c-4.5-1.9-8.1-1.4-11 1.5v12.8c2.9-2.9 6.5-3.4 11-1.5V21Z" fill="white" fillOpacity=".82" />
      <path d="M24 22.5v12.8M11.5 38h25" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".8" />
    </svg>
  );
}
