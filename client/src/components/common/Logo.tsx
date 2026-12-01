export function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo.jpg"
        alt="AgriConnect AI"
        className="w-9 h-9 rounded-full object-cover shadow-sm border border-emerald-400/50 shrink-0"
      />
      <div>
        <span className={`font-bold text-lg tracking-tight ${light ? 'text-white' : 'text-[#1B4332]'}`}>
          AgriConnect <span className={light ? 'text-[#B7E4C7]' : 'text-[#40916C]'}>AI</span>
        </span>
      </div>
    </div>
  );
}
