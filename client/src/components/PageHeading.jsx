export default function PageHeading({ title, eyebrow, subtitle, className = '', children }) {
  return (
    <header className={`relative min-w-0 shrink-0 py-6 text-[#111] ${className}`}>
      {children}
      <h1 className="relative flex flex-col items-start gap-1 font-black uppercase leading-none tracking-tight">
        {eyebrow && <span className="text-[clamp(1.15rem,2vw,1.7rem)]">{eyebrow}</span>}
        <span className="max-w-full border-[3px] border-[#111] bg-[#b290ff] px-3 py-1 text-[clamp(2rem,3.6vw,3.4rem)] wrap-anywhere shadow-[5px_5px_0_#111]">
          {title}
        </span>
      </h1>
      {subtitle && <p className="relative mt-3 text-[clamp(0.8rem,1vw,1rem)] font-medium leading-snug">{subtitle}</p>}
    </header>
  )
}
