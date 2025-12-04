// frontend/src/components/BrandCard.js
export default function BrandCard({ brandCycle, brand: brandProp, onClick }) {
  const brand = brandProp || brandCycle?.brand || brandCycle;
  const sbuName = brandCycle?.sbuName;

  const activeServices = Array.isArray(brand?.serviceDetails)
    ? brand.serviceDetails.filter((sd) => sd?.active).map((sd) => sd.service)
    : [];

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition ${onClick ? 'cursor-pointer hover:border-pink-500 hover:shadow-lg hover:shadow-pink-500/20' : ''}`}
    >
      <h3 className="text-lg font-semibold text-slate-50">{brand?.name}</h3>
      {sbuName !== undefined && (
        <p className="text-xs text-slate-400 mt-1">SBU: {sbuName || 'N/A'}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {activeServices.map((name) => (
          <span
            key={name}
            className={`px-2 py-1 rounded-full border border-slate-700 text-slate-400`}
          >
            {name?.toUpperCase?.()}
          </span>
        ))}
        {activeServices.length === 0 && (
          <span className="text-slate-500">No active services</span>
        )}
      </div>
    </div>
  );
}
