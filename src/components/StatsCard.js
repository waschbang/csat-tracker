// frontend/src/components/StatsCard.js
export default function StatsCard({ title, subtitle, value, onClick }) {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer rounded-2xl border border-slate-800 bg-slate-950/70 p-4 hover:border-pink-500 hover:shadow-lg hover:shadow-pink-500/20 transition"
    >
      <p className="text-xs uppercase tracking-wide text-slate-400">{subtitle}</p>
      <h2 className="mt-1 text-lg font-semibold text-slate-50">{title}</h2>
      <p className="mt-4 text-3xl font-bold text-pink-400">{value}</p>
    </div>
  );
}
