import Sparkline from './Sparkline.jsx'

// One statistics card: icon box + label + big value + live sparkline.
//   value   – number shown big. Falls back to the latest history point if omitted.
//   points  – [{ label, value }] history that drives the sparkline.
export default function StatCard({
  label,
  value,
  icon: Icon,
  iconBg = 'bg-[#8f72f7]',
  color = '#7c5cff',
  points = [],
  formatValue = (v) => String(v),
  formatTooltip,
  className = '',
}) {
  const latest = points.length ? points[points.length - 1]?.value : undefined
  const current = value ?? latest
  const display = Number.isFinite(current) ? formatValue(current) : '--'

  return (
    <article
      className={`relative flex min-h-[6rem] min-w-0 items-center gap-4 border-2 border-[#111] bg-white p-3 shadow-[8px_8px_0_#111] max-[1100px]:min-h-[4.75rem] max-[1100px]:gap-2.5 max-[1100px]:p-2 max-[450px]:min-h-[3.5rem] max-[450px]:flex-col max-[450px]:justify-center max-[450px]:gap-0.5 max-[450px]:p-1 [@media(max-height:700px)]:min-h-[4rem] [@media(max-height:700px)]:gap-2 [@media(max-height:700px)]:p-1`}
    >
      <div
        className={`grid h-[68px] w-[76px] shrink-0 place-items-center border-2 border-[#111] text-[#111] ${iconBg} max-[1100px]:h-12 max-[1100px]:w-12 max-[1100px]:border max-[450px]:h-5 max-[450px]:w-5 [@media(max-height:700px)]:h-9 [@media(max-height:700px)]:w-9`}
      >
        <Icon aria-hidden="true" className="h-9 w-9 stroke-[2] max-[1100px]:h-7 max-[1100px]:w-7 max-[450px]:h-3 max-[450px]:w-3 [@media(max-height:700px)]:h-5 [@media(max-height:700px)]:w-5" />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="min-w-0 text-base font-extrabold uppercase leading-none tracking-tight sm:text-lg max-[1100px]:text-[clamp(0.75rem,1.3vw,1rem)] max-[450px]:line-clamp-2 max-[450px]:text-[0.58rem] max-[450px]:text-center">
          {label}
        </h3>
        <div className="mt-1.5 flex min-w-0 items-end justify-between gap-2 max-[1100px]:mt-1 max-[450px]:justify-center">
          <p className="text-[42px] font-black leading-none tracking-tight max-[1100px]:text-[clamp(1.25rem,3vh,2rem)] max-[450px]:text-[0.9rem]">{display}</p>
          <Sparkline
            points={points}
            color={color}
            label={label}
            formatTooltip={formatTooltip || formatValue}
            className="!h-9 !w-24 max-[1100px]:!h-8 max-[1100px]:!w-16 max-[450px]:hidden"
          />
        </div>
      </div>
    </article>
  )
}
