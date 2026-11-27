export default function Bottle({
  kind = 'wine',
  large = false,
}: {
  kind?: string;
  large?: boolean;
}) {
  const champagne = kind === 'champagne',
    juice = kind === 'juice',
    spirit = kind === 'spirit';
  const colour = juice ? '#edb864' : spirit ? '#a6692d' : '#243c31';
  return (
    <svg
      viewBox="0 0 160 330"
      className={large ? 'bottle ui-bottle large' : 'bottle ui-bottle'}
      aria-hidden="true"
    >
      <path
        d="M66 13h28v85c0 19 32 31 32 60v144c0 12-9 18-18 18H52c-9 0-18-6-18-18V158c0-29 32-41 32-60Z"
        fill={colour}
      />
      <path
        d="M43 160c0-23 32-42 32-65V20"
        fill="none"
        stroke="white"
        opacity=".16"
        strokeWidth="7"
      />
      <rect
        x="64"
        y="10"
        width="32"
        height={champagne ? 69 : 33}
        rx="3"
        fill={champagne ? 'var(--sand)' : 'var(--accent)'}
      />
      <rect x="34" y="185" width="92" height="82" fill="var(--cream)" />
      <text
        x="80"
        y="212"
        textAnchor="middle"
        fontSize="10"
        letterSpacing="2"
        fill="var(--wine)"
      >
        WYN CITY
      </text>
      <path d="M70 224h20m-10-4v8" stroke="var(--accent)" />
      <text
        x="80"
        y="246"
        textAnchor="middle"
        fontFamily="Georgia,serif"
        fontSize="16"
        fill="#2e2025"
      >
        {juice
          ? 'Fresh'
          : spirit
            ? 'Reserve'
            : champagne
              ? 'Cuvée'
              : 'Collection'}
      </text>
    </svg>
  );
}
