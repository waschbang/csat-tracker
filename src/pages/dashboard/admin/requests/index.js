import { useEffect, useState } from 'react';
import useProtectedRoute from '../../../../components/ProtectedRoute';
import Layout from '../../../../components/Layout';
import api from '../../../../lib/api';
import toast from 'react-hot-toast';

export default function AdminRequestsPage() {
  const { user, loading } = useProtectedRoute();
  const [status, setStatus] = useState('PENDING');
  const [requests, setRequests] = useState([]);
  const [actingId, setActingId] = useState(null);

  const load = () => {
    api
      .get('/requests', { params: { status } })
      .then((res) => setRequests(res.data.requests || res.data.data || []))
      .catch((err) => {
        console.error(err);
        toast.error('Failed to load requests');
      });
  };

  useEffect(() => {
    if (!loading && (user?.role === 'ADMIN' || user?.role === 'BI')) {
      load();
    }
  }, [loading, user, status]);

  const act = async (id, type) => {
    try {
      setActingId(id + ':' + type);
      const endpoint = type === 'approve' ? 'approve' : 'reject';
      await api.post(`/requests/${id}/${endpoint}`);
      toast.success(type === 'approve' ? 'Approved' : 'Rejected');
      load();
    } catch (e) {
      console.error(e);
      toast.error('Action failed');
    } finally {
      setActingId(null);
    }
  };

  if (loading || !user) return null;

  return (
    <Layout user={user}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Change Requests</h1>
          <p className="text-sm text-slate-400">
            SBU requests to update CSAT data. You can approve or reject here.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-400">Status</label>
          <select
            className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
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
                <th className="px-3 py-2 text-left">Requested By</th>
                <th className="px-3 py-2 text-left">Created At</th>
                <th className="px-3 py-2 text-left">Changes</th>
                <th className="px-3 py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => {
                const bc = r.brandCycle;
                const brandName = bc?.brand?.name || 'N/A';
                const cycleName = bc?.cycle?.name || r.cycle?.name || 'N/A';

                return (
                  <tr key={r._id} className="border-t border-slate-800">
                    <td className="px-3 py-2">{brandName}</td>
                    <td className="px-3 py-2">{cycleName}</td>
                    <td className="px-3 py-2">{r.service?.toUpperCase()}</td>
                    <td className="px-3 py-2">
                      {r.requestedBy?.name} ({r.requestedBy?.email})
                    </td>
                    <td className="px-3 py-2">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 max-w-xl">
                      {(() => {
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

                        const keys = Object.keys(r.requestedData || {});
                        if (!keys.length) return <span className="text-slate-500">-</span>;
                        return (
                          <div className="space-y-3">
                            {keys.map((k) => {
                              const prev = r.previousData?.[k];
                              const next = r.requestedData?.[k];
                              return (
                                <div key={k}>
                                  <div className="text-[11px] uppercase text-slate-500 mb-1">{k}</div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div>
                                      <div className="text-[10px] text-slate-400 mb-1">Previous</div>
                                      <div className="line-through decoration-slate-600">{renderVal(prev)}</div>
                                    </div>
                                    <div>
                                      <div className="text-[10px] text-slate-400 mb-1">Requested</div>
                                      <div>{renderVal(next)}</div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-3 py-2 space-x-2">
                      {status === 'PENDING' ? (
                        <>
                          <button
                            onClick={() => act(r._id, 'approve')}
                            disabled={actingId === r._id + ':approve'}
                            className={`px-2 py-1 rounded bg-emerald-500/80 hover:bg-emerald-400 text-slate-950 ${actingId === r._id + ':approve' ? 'opacity-60 cursor-not-allowed' : ''}`}
                          >
                            {actingId === r._id + ':approve' ? 'Approving…' : 'Approve'}
                          </button>
                          <button
                            onClick={() => act(r._id, 'reject')}
                            disabled={actingId === r._id + ':reject'}
                            className={`px-2 py-1 rounded bg-red-500/80 hover:bg-red-400 text-slate-950 ${actingId === r._id + ':reject' ? 'opacity-60 cursor-not-allowed' : ''}`}
                          >
                            {actingId === r._id + ':reject' ? 'Rejecting…' : 'Reject'}
                          </button>
                        </>
                      ) : (
                        <span className="text-slate-400">{status}</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {!requests.length && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-3 py-4 text-center text-slate-500"
                  >
                    No requests for this status.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
