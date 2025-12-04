// frontend/src/components/ResponseModal.js
import Modal from './Modal';
import FieldDisplay from './FieldDisplay';

export default function ResponseModal({ isOpen, onClose, response, brandName, service }) {
  const svcLabel = service ? String(service).toUpperCase() : '';
  const data = response?.data || {};
  const entries = Object.entries(data || {});

  // Debug logs
  if (isOpen) {
    // eslint-disable-next-line no-console
    console.log('[ResponseModal] open', { service, brandName, response });
  }

  return (
    <Modal isOpen={isOpen} title={`Response • ${svcLabel}`} onClose={onClose} maxWidth="max-w-4xl">
      <div className="text-xs text-slate-400 mb-3">
        <span className="mr-2">Brand: {brandName || '-'}</span>
        <span className="mr-2">Status: {response?.status || '-'}</span>
        <span>Created: {response?.createdAt ? new Date(response.createdAt).toLocaleString() : '-'}</span>
      </div>

      {entries.length === 0 && (
        <div className="text-sm text-slate-400">No response data.</div>
      )}

      {entries.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs md:text-sm">
          {entries.map(([k, v]) => (
            <FieldDisplay key={k} label={k} value={typeof v === 'object' ? JSON.stringify(v) : v} />
          ))}
        </div>
      )}
    </Modal>
  );
}
