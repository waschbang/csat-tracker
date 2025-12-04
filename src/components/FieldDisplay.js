// frontend/src/components/FieldDisplay.js
export default function FieldDisplay({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-900/70 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-slate-500 mb-1">
        {label}
      </div>
      <div className="text-slate-100 break-words">
        {value !== undefined && value !== null && value !== "" ? value : "-"}
      </div>
    </div>
  );
}
