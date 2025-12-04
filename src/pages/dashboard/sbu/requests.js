// frontend/src/pages/dashboard/sbu/requests.js
import { useEffect, useState } from 'react';
import useProtectedRoute from '../../../components/ProtectedRoute';
import Layout from '../../../components/Layout';
import api from '../../../lib/api';
import toast from 'react-hot-toast';

export default function SBURequestsPage() {
  const { user, loading } = useProtectedRoute();
  const [status, setStatus] = useState(''); // All by default
  const [requests, setRequests] = useState([]);
  const [loadingList, setLoadingList] = useState(false);

  const load = async () => {
    try {
      setLoadingList(true);
      const res = await api.get('/requests/my', { params: { status: status || undefined } });
      setRequests(res.data.requests || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load your requests');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (!loading && user?.role === 'SBU') load();
  }, [loading, user, status]);

  if (loading || !user) return null;

  const renderVal = (val) => {
    if (Array.isArray(val)) {
      if (!val.length) return <span className="text-slate-500">-</span>;
      return (
        <ul className="list-disc list-inside space-y-1">
          {val.map((o, idx) => (
            <li key={idx} className="text-[11px] text-slate-300">
              {(o?.name || '-')} {o?.email ? `(${o.email})` : ''}
              {o?.designation ? `, ${o.designation}` : ''}
              {o?.phone ? `, ${o.phone}` : ''}
            </li>
          ))}
        </ul>
      );
    }
    if (val && typeof val === 'object') {
      return (
        <pre className="text-[10px] text-slate-400 bg-slate-900/60 p-2 rounded border border-slate-800 overflow-x-auto">{JSON.stringify(val, null, 2)}</pre>
      );
    }
    const text = val === null || val === undefined || val === '' ? '-' : String(val);
    return <span className="text-slate-300">{text}</span>;
  };

  return (
    <Layout user={user}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">My Requests</h1>
          <p className="text-sm text-slate-400">Track your change requests and their status.</p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-400">Status</label>
          <select
            className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <div className="overflow-x-auto text-xs">
          <table className="min-w-full">
            <thead className="bg-slate-900">
              <tr>
                <th className="px-3 py-2 text-left">Brand</th>
                <th className="px-3 py-2 text-left">Cycle</th>
                <th className="px-3 py-2 text-left">Service</th>
                <th className="px-3 py-2 text-left">Created</th>
                <th className="px-3 py-2 text-left">Changes</th>
                <th className="px-3 py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {loadingList && (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-500">Loading...</td>
                </tr>
              )}

              {!loadingList && requests.map((r) => (
                <tr key={r._id} className="border-t border-slate-800">
                  <td className="px-3 py-2">{r.brandCycle?.brand?.name || '-'}</td>
                  <td className="px-3 py-2">{r.brandCycle?.cycle?.name || '-'}</td>
                  <td className="px-3 py-2">{r.service?.toUpperCase?.() || '-'}</td>
                  <td className="px-3 py-2">{new Date(r.createdAt).toLocaleString()}</td>
                  <td className="px-3 py-2 max-w-xl">
                    {(() => {
                      const keys = Object.keys(r.requestedData || {});
                      if (!keys.length) return <span className="text-slate-500">-</span>;
                      return (
                        <div className="space-y-3">
                          {keys.map((k) => (
                            <div key={k}>
                              <div className="text-[11px] uppercase text-slate-500 mb-1">{k}</div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <div className="text-[10px] text-slate-400 mb-1">Previous</div>
                                  <div className="line-through decoration-slate-600">{renderVal(r.previousData?.[k])}</div>
                                </div>
                                <div>
                                  <div className="text-[10px] text-slate-400 mb-1">Requested</div>
                                  <div>{renderVal(r.requestedData?.[k])}</div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`text-[11px] px-2 py-0.5 rounded ${r.status === 'APPROVED' ? 'bg-emerald-600/20 text-emerald-300' : r.status === 'REJECTED' ? 'bg-red-600/20 text-red-300' : 'bg-yellow-600/20 text-yellow-300'}`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}

              {!loadingList && !requests.length && (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-500">No requests found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
