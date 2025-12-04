// frontend/src/pages/dashboard/sbu/my-brand/[brandId].js
import { useRouter } from 'next/router';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import useProtectedRoute from '../../../../components/ProtectedRoute';
import Layout from '../../../../components/Layout';
import api from '../../../../lib/api';

export default function SBUMyBrandDetail() {
  const router = useRouter();
  const { brandId } = router.query;
  const { user, loading } = useProtectedRoute();

  const [brand, setBrand] = useState(null);
  const [sbuUsers, setSbuUsers] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [selectedCycle, setSelectedCycle] = useState('');
  const [service, setService] = useState('');
  const [overview, setOverview] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pocsDraft, setPocsDraft] = useState([]);
  const [spocsDraft, setSpocsDraft] = useState([]);
  const [metaDraft, setMetaDraft] = useState({ type: 'Retainer', status: 'Active', startDate: '', exitDate: '', notes: '', sbuId: '' });

  // Load all brands assigned to this SBU and pick the one by brandId
  useEffect(() => {
    if (!loading && user?.role === 'SBU' && brandId) {
      console.log('[SBU MyBrand] fetching /sbu/my-brands');
      api.get('/sbu/my-brands')
        .then((res) => {
          console.log('[SBU MyBrand] /sbu/my-brands response:', res.data);
          const found = (res.data || []).find((b) => b._id === brandId);
          setBrand(found || null);
          if (found && !service) {
            // pick first active service from serviceDetails
            const firstActive = Array.isArray(found.serviceDetails)
              ? found.serviceDetails.find((sd) => sd?.active)
              : null;
            if (firstActive?.service) setService(firstActive.service);
          }
        })
        .catch((err) => console.log('[SBU MyBrand] my-brands error:', err));
    }
  }, [loading, user, brandId]);

  // Load SBU users for mapping sbuId -> name
  useEffect(() => {
    if (!loading) {
      api
        .get('/admin/sbu-users')
        .then((res) => {
          console.log('[SBU MyBrand] /admin/sbu-users response:', res.data);
          setSbuUsers(res.data || []);
        })
        .catch(() => {});
    }
  }, [loading]);

  // Load cycles where this brand is assigned to current SBU
  useEffect(() => {
    if (!loading && user?.role === 'SBU' && brandId) {
      api.get(`/sbu/brand/${brandId}/cycles`)
        .then((res) => {
          console.log('[SBU MyBrand] /sbu/brand/:brandId/cycles response:', res.data);
          setCycles(res.data || []);
          if (!selectedCycle && res.data?.length) setSelectedCycle(res.data[0]._id);
        })
        .catch((e) => console.log('[SBU MyBrand] brand-cycles load error:', e));
    }
  }, [loading, user, brandId]);

  // Load overview for selected brand + cycle to view latest approved response
  useEffect(() => {
    if (!loading && brand && selectedCycle) {
      console.log('[SBU MyBrand] fetching overview for', { brandId, selectedCycle });
      api
        .get(`/sbu/brand/${brandId}/cycle/${selectedCycle}/overview`)
        .then((res) => {
          console.log('[SBU MyBrand] overview response:', res.data);
          setOverview(res.data);
          if (!service) {
            const first = (res.data?.services || [])[0]?.key;
            if (first) setService(first);
          }
        })
        .catch((e) => {
          console.log('[SBU MyBrand] overview error:', e);
          setOverview(null);
          if (e?.response?.status && e.response.status !== 404) toast.error('Failed to load brand overview');
        });
    }
  }, [loading, brand, brandId, selectedCycle]);

  const serviceRows = useMemo(() => {
    if (!brand) return [];
    const details = Array.isArray(brand.serviceDetails) ? brand.serviceDetails : [];
    const inCycleKeys = new Set((overview?.services || []).map((s) => s.key));
    const rows = details.map((sd) => {
      const sbu = sbuUsers.find((u) => u._id === sd.sbuId);
      const pocs = Array.isArray(sd.pocs) ? sd.pocs : (sd.poc ? [sd.poc] : []);
      const spocs = Array.isArray(sd.spocs) ? sd.spocs : (sd.spoc ? [sd.spoc] : []);
      // status from serviceDetails; filled computed via overview presence
      const active = !!sd.active;
      const inCycle = overview ? inCycleKeys.has(sd.service) : true;
      const filled = overview ? inCycle && inCycleKeys.has(sd.service) : false;
      return { ...sd, sbu, pocs, spocs, active, filled, inCycle };
    });
    // If overview exists (selected cycle), only keep services that are in this cycle
    return overview ? rows.filter((r) => r.inCycle) : rows;
  }, [brand, sbuUsers, overview]);

  if (loading || !user) return null;
  if (!brand) {
    return (
      <Layout user={user}>
        <button onClick={() => router.back()} className="mb-3 text-xs text-slate-400 hover:text-slate-200">← Back</button>
        <div className="text-sm text-slate-400">Brand not found for your account.</div>
      </Layout>
    );
  }

  return (
    <Layout user={user}>
      <button onClick={() => router.back()} className="mb-3 text-xs text-slate-400 hover:text-slate-200">← Back</button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-50">{brand.name}</h1>
        <p className="text-sm text-slate-400">Services and assignments</p>
      </div>

      {/* Cycle + Service selectors for viewing latest approved response */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 mb-6 flex items-center gap-4">
        <div>
          <label className="text-xs text-slate-400 mr-2">Cycle</label>
          <select
            className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1 text-sm"
            value={selectedCycle}
            onChange={(e) => setSelectedCycle(e.target.value)}
          >
            {cycles.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>
        {overview?.services?.length ? (
          <div>
          <label className="text-xs text-slate-400 mr-2">Service</label>
          <select
            className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1 text-sm"
            value={service}
            onChange={(e) => setService(e.target.value)}
          >
            {(overview?.services || []).map((s) => (
              <option key={s.key} value={s.key}>{s.key.toUpperCase()}</option>
            ))}
          </select>
          </div>
        ) : (
          <div className="text-xs text-slate-400">Not assigned in this cycle.</div>
        )}
      </div>

      {/* Latest Approved Response for selected cycle/service */}
      {overview && (
      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 mb-6">
        <h2 className="text-sm font-semibold text-emerald-400 mb-3">Latest Approved Response</h2>
        {(() => {
          const record = (overview?.services || []).find((s) => s.key === service)?.latestApproved;
          if (!record) return <p className="text-sm text-slate-400">No approved data yet.</p>;
          return (
            <div className="text-sm">
              <DetailRow label="Overall Satisfaction">{record.data?.overallSatisfaction ?? '-'}</DetailRow>
              <DetailRow label="Likelihood To Recommend">{record.data?.likelihoodToRecommend ?? '-'}</DetailRow>
              <DetailRow label="North Star Metric">{record.data?.northStarMetric ?? '-'}</DetailRow>
              <DetailRow label="Created At">{new Date(record.createdAt).toLocaleString()}</DetailRow>
              {record.data?.additionalComments && (
                <DetailRow label="Additional Comments">{record.data.additionalComments}</DetailRow>
              )}
            </div>
          );
        })()}
      </div>
      )}

      {/* Request Change: POCs / SPOCs for selected service */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 mb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-pink-400">Request Change • {service?.toUpperCase()} POCs / SPOCs</h2>
          <button
            onClick={() => {
              const current = serviceRows.find((r) => r.service === service);
              setPocsDraft(Array.isArray(current?.pocs) ? JSON.parse(JSON.stringify(current.pocs)) : []);
              setSpocsDraft(Array.isArray(current?.spocs) ? JSON.parse(JSON.stringify(current.spocs)) : []);
              setMetaDraft({
                type: current?.type || 'Retainer',
                status: current?.status || 'Active',
                startDate: current?.startDate ? current.startDate.substring(0, 10) : '',
                exitDate: current?.exitDate ? current.exitDate.substring(0, 10) : '',
                notes: current?.notes || '',
                sbuId: current?.sbuId || ''
              });
              setEditOpen((v) => !v);
            }}
            className="text-xs px-2 py-1 rounded bg-slate-200 text-slate-900 hover:bg-white"
          >
            {editOpen ? 'Close' : 'Open'}
          </button>
        </div>

        {editOpen && (
          <div className="mt-3 text-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-[11px] uppercase text-slate-500">Service Meta</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Type</label>
                    <select className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1" value={metaDraft.type} onChange={(e) => setMetaDraft({ ...metaDraft, type: e.target.value })}>
                      <option value="Retainer">Retainer</option>
                      <option value="Project">Project</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Status</label>
                    <select className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1" value={metaDraft.status} onChange={(e) => setMetaDraft({ ...metaDraft, status: e.target.value })}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Start Date</label>
                    <input type="date" className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1" value={metaDraft.startDate} onChange={(e) => setMetaDraft({ ...metaDraft, startDate: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Exit Date</label>
                    <input type="date" className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1" value={metaDraft.exitDate} onChange={(e) => setMetaDraft({ ...metaDraft, exitDate: e.target.value })} />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">Notes</label>
                    <textarea rows={3} className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1" value={metaDraft.notes} onChange={(e) => setMetaDraft({ ...metaDraft, notes: e.target.value })} />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">SBU</label>
                    <select className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1" value={metaDraft.sbuId} onChange={(e) => setMetaDraft({ ...metaDraft, sbuId: e.target.value })}>
                      <option value="">Select SBU</option>
                      {sbuUsers.map((u) => (
                        <option key={u._id} value={u._id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase text-slate-500 mb-2">POCs</div>
                {pocsDraft.map((p, idx) => (
                  <div key={idx} className="mb-2 p-2 rounded border border-slate-800 bg-slate-900/50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <input className="rounded bg-slate-900 border border-slate-700 px-2 py-1" placeholder="Name" value={p?.name || ''} onChange={(e) => {
                        const next = [...pocsDraft]; next[idx] = { ...next[idx], name: e.target.value }; setPocsDraft(next);
                      }} />
                      <input className="rounded bg-slate-900 border border-slate-700 px-2 py-1" placeholder="Email" value={p?.email || ''} onChange={(e) => {
                        const next = [...pocsDraft]; next[idx] = { ...next[idx], email: e.target.value }; setPocsDraft(next);
                      }} />
                      <input className="rounded bg-slate-900 border border-slate-700 px-2 py-1" placeholder="Designation" value={p?.designation || ''} onChange={(e) => {
                        const next = [...pocsDraft]; next[idx] = { ...next[idx], designation: e.target.value }; setPocsDraft(next);
                      }} />
                      <input className="rounded bg-slate-900 border border-slate-700 px-2 py-1" placeholder="Phone" value={p?.phone || ''} onChange={(e) => {
                        const next = [...pocsDraft]; next[idx] = { ...next[idx], phone: e.target.value }; setPocsDraft(next);
                      }} />
                    </div>
                    <div className="text-right mt-2">
                      <button onClick={() => setPocsDraft(pocsDraft.filter((_, i) => i !== idx))} className="text-xs text-red-400 hover:text-red-300">Remove</button>
                    </div>
                  </div>
                ))}
                <button onClick={() => setPocsDraft([...(pocsDraft || []), { name: '', email: '', designation: '', phone: '' }])} className="text-xs px-2 py-1 rounded border border-slate-700 hover:bg-slate-800">+ Add POC</button>
              </div>

              <div>
                <div className="text-[11px] uppercase text-slate-500 mb-2">SPOCs</div>
                {spocsDraft.map((s, idx) => (
                  <div key={idx} className="mb-2 p-2 rounded border border-slate-800 bg-slate-900/50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <input className="rounded bg-slate-900 border border-slate-700 px-2 py-1" placeholder="Name" value={s?.name || ''} onChange={(e) => {
                        const next = [...spocsDraft]; next[idx] = { ...next[idx], name: e.target.value }; setSpocsDraft(next);
                      }} />
                      <input className="rounded bg-slate-900 border border-slate-700 px-2 py-1" placeholder="Email" value={s?.email || ''} onChange={(e) => {
                        const next = [...spocsDraft]; next[idx] = { ...next[idx], email: e.target.value }; setSpocsDraft(next);
                      }} />
                      <input className="rounded bg-slate-900 border border-slate-700 px-2 py-1" placeholder="Designation" value={s?.designation || ''} onChange={(e) => {
                        const next = [...spocsDraft]; next[idx] = { ...next[idx], designation: e.target.value }; setSpocsDraft(next);
                      }} />
                      <input className="rounded bg-slate-900 border border-slate-700 px-2 py-1" placeholder="Phone" value={s?.phone || ''} onChange={(e) => {
                        const next = [...spocsDraft]; next[idx] = { ...next[idx], phone: e.target.value }; setSpocsDraft(next);
                      }} />
                    </div>
                    <div className="text-right mt-2">
                      <button onClick={() => setSpocsDraft(spocsDraft.filter((_, i) => i !== idx))} className="text-xs text-red-400 hover:text-red-300">Remove</button>
                    </div>
                  </div>
                ))}
                <button onClick={() => setSpocsDraft([...(spocsDraft || []), { name: '', email: '', designation: '', phone: '' }])} className="text-xs px-2 py-1 rounded border border-slate-700 hover:bg-slate-800">+ Add SPOC</button>
              </div>
            </div>

            <button
              onClick={async () => {
                try {
                  if (!overview?.brandCycle?._id) {
                    toast.error('This brand is not assigned for the selected cycle');
                    return;
                  }
                  setSubmitting(true);
                  await api.post('/requests', {
                    brandCycleId: overview.brandCycle._id,
                    service,
                    data: {
                      pocs: pocsDraft,
                      spocs: spocsDraft,
                      type: metaDraft.type,
                      status: metaDraft.status,
                      startDate: metaDraft.startDate || undefined,
                      exitDate: metaDraft.exitDate || undefined,
                      notes: metaDraft.notes,
                      sbuId: metaDraft.sbuId || undefined
                    }
                  });
                  toast.success('Edit request sent');
                  setEditOpen(false);
                } catch (err) {
                  console.log('Edit request error', err);
                  toast.error(err?.response?.data?.message || 'Failed to send request');
                } finally {
                  setSubmitting(false);
                }
              }}
              disabled={submitting}
              className={`mt-3 rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-pink-400 ${submitting ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              {submitting ? 'Sending...' : 'Send Edit Request'}
            </button>
          </div>
        )}
      </div>

      {/* Services summary */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 mb-6">
        <h2 className="text-sm font-semibold text-slate-100 mb-2">Active Services</h2>
        <div className="flex flex-wrap gap-2 text-xs">
          {serviceRows
            .filter((r) => r.active && (!overview || r.inCycle))
            .map((r) => (
              <span key={r.service} className={`px-2 py-1 rounded-full border ${r.filled ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-slate-400'}`}>
                {r.service?.toUpperCase()} {r.filled ? '• Filled' : ''}
              </span>
            ))}
          {serviceRows.filter((r) => r.active && (!overview || r.inCycle)).length === 0 && (
            <span className="text-slate-500">No active services</span>
          )}
        </div>
      </div>

      {/* Service details */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <h2 className="text-sm font-semibold text-slate-100 mb-3">Assignments • POCs • SPOCs</h2>
        {serviceRows.length === 0 && (
          <p className="text-sm text-slate-400">No service assignments found.</p>
        )}
        <div className="grid grid-cols-1 gap-4">
          {serviceRows.map((row, idx) => (
            <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase text-slate-400">{row.service?.toUpperCase()}</div>
                <div className="text-[11px] text-slate-400">{row.active ? (row.filled ? 'Filled' : 'Pending') : 'Inactive'}</div>
              </div>

              <DetailRow label="SBU">{row.sbu?.name || '-'}</DetailRow>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                <div>
                  <div className="text-[11px] uppercase text-slate-500 mb-1">POCs</div>
                  {row.pocs.length === 0 && <div className="text-slate-400 text-sm">-</div>}
                  {row.pocs.map((p, i) => (
                    <div key={i} className="mb-2 text-sm">
                      <div className="text-slate-200">{p?.name || '-'}</div>
                      <div className="text-slate-400">{p?.email || '-'}</div>
                      <div className="text-slate-400">{p?.designation || '-'}</div>
                      <div className="text-slate-400">{p?.phone || '-'}</div>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-[11px] uppercase text-slate-500 mb-1">SPOCs</div>
                  {row.spocs.length === 0 && <div className="text-slate-400 text-sm">-</div>}
                  {row.spocs.map((s, i) => (
                    <div key={i} className="mb-2 text-sm">
                      <div className="text-slate-200">{s?.name || '-'}</div>
                      <div className="text-slate-400">{s?.email || '-'}</div>
                      <div className="text-slate-400">{s?.designation || '-'}</div>
                      <div className="text-slate-400">{s?.phone || '-'}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}

export const DetailRow = ({ label, children }) => {
  return (
    <div className="flex items-start justify-between py-1">
      <span className="text-xs text-slate-400 w-1/3">{label}</span>
      <div className="text-slate-200 w-2/3 text-right">{children}</div>
    </div>
  );
};
