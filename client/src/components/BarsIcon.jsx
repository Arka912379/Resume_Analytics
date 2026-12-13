export default function BarsIcon({ className = 'h-6 w-6', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <rect x="3" y="13" width="4.5" height="8" rx="1" fill="#6B2BF0" stroke="#111" strokeWidth="1.25" />
      <rect x="9.75" y="8" width="4.5" height="13" rx="1" fill="#936EFC" stroke="#111" strokeWidth="1.25" />
      <rect x="16.5" y="3" width="4.5" height="18" rx="1" fill="#B290FF" stroke="#111" strokeWidth="1.25" />
    </svg>
  )
}
