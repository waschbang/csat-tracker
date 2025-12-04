// frontend/src/components/Modal.js
export default function Modal({ isOpen, title, onClose, children, maxWidth = 'max-w-3xl' }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className={`w-full ${maxWidth} rounded-2xl bg-slate-950 border border-slate-800 p-5 max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-100 text-xl"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
