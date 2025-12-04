// frontend/src/pages/dashboard/admin/brands/[brandId]/[service].js
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import useProtectedRoute from '../../../../../components/ProtectedRoute';
import Layout from '../../../../../components/Layout';
import api from '../../../../../lib/api';

export default function BrandServiceSBUsPage() {
  const router = useRouter();
  const { brandId, service } = router.query;
  const cycleId = router.query.cycleId;
  const openHistoryFlag = router.query.openHistory;

  const { user, loading } = useProtectedRoute();
  const [summary, setSummary] = useState(null); // from /brands/:id/summary
  const [sbuData, setSbuData] = useState(null); // from /brands/:id/service/:service/sbus
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyVersions, setHistoryVersions] = useState([]);

  useEffect(() => {
    if (!loading && brandId && service && cycleId) {
      api
        .get(`/admin/brands/${brandId}/summary`, { params: { cycleId } })
        .then((res) => setSummary(res.data))
        .catch((e) => console.error('Brand summary error:', e));

      api
        .get(`/admin/brands/${brandId}/service/${service}/sbus`, {
          params: { cycleId }
        })
        .then((res) => setSbuData(res.data))
        .catch((e) => console.error('Brand service sbus error:', e));
    }
  }, [loading, brandId, service, cycleId]);

  // Auto-open history if requested via query
  useEffect(() => {
    if (!loading && sbuData?.brandCycleId && openHistoryFlag) {
      openHistory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, sbuData?.brandCycleId, openHistoryFlag]);

  const svcSummary = summary?.services?.find((s) => s.key === service);
  const brandName = summary?.brand?.name || 'Brand';

  const openHistory = async () => {
    if (!sbuData?.brandCycleId) return;
    try {
      const res = await api.get(
        `/admin/brand-cycles/${sbuData.brandCycleId}/versions`,
        { params: { service } }
      );
      setHistoryVersions(res.data);
      setHistoryOpen(true);
    } catch (err) {
      console.error('History load error:', err);
    }
  };

  if (loading || !user) return null;

  return (
    <Layout user={user}>
      <button
        onClick={() => router.push(`/dashboard/admin/brands/${brandId}?cycleId=${cycleId}`)}
        className="mb-4 text-xs text-slate-400 hover:text-slate-200"
      >
        ← Back to {brandName}
      </button>

      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 mb-1">
            {brandName} • {service?.toUpperCase()}
          </h1>
          <p className="text-sm text-slate-400">
            SBUs working on this service for this brand in the selected cycle.
          </p>
        </div>

        <div>
          <button
            onClick={openHistory}
            disabled={!sbuData?.brandCycleId}
            className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50"
          >
            View Version History
          </button>
        </div>
      </div>

      {/* Service summary cards */}
      {svcSummary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card label="Total Responses" value={svcSummary.totalResponses} />
          <Card
            label="Avg CSAT"
            value={svcSummary.avgCsat.toFixed(2)}
            accent="text-emerald-400"
          />
          <Card
            label="Avg NPS"
            value={svcSummary.avgNps.toFixed(2)}
            accent="text-emerald-400"
          />
        </div>
      )}

      {/* SBU table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70">
        <table className="min-w-full text-xs md:text-sm">
          <thead className="bg-slate-900/70 text-slate-400">
            <tr>
              <th className="px-3 py-2 text-left">SBU</th>
              <th className="px-3 py-2 text-left">Email</th>
              <th className="px-3 py-2 text-left">Responses</th>
              <th className="px-3 py-2 text-left">Avg CSAT</th>
              <th className="px-3 py-2 text-left">Avg NPS</th>
              <th className="px-3 py-2 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {sbuData?.sbus?.map((s) => (
              <tr
                key={s.userId}
                className="border-t border-slate-800 hover:bg-slate-900/70"
              >
                <td className="px-3 py-2 text-slate-100">{s.name}</td>
                <td className="px-3 py-2 text-slate-300">{s.email}</td>
                <td className="px-3 py-2 text-slate-100">{s.responses}</td>
                <td className="px-3 py-2 text-emerald-400">
                  {s.avgCsat.toFixed(2)}
                </td>
                <td className="px-3 py-2 text-emerald-400">
                  {s.avgNps.toFixed(2)}
                </td>
                <td className="px-3 py-2">
                  <button
                    onClick={() =>
                      router.push(
                        `/dashboard/admin/brands/${brandId}/${service}/sbu/${s.userId}?cycleId=${cycleId}`
                      )
                    }
                    className="text-xs px-3 py-1 rounded bg-slate-200 text-slate-900 hover:bg-white"
                  >
                    View Responses
                  </button>
                </td>
              </tr>
            ))}

            {!sbuData?.sbus?.length && (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-4 text-center text-slate-500 text-sm"
                >
                  No SBUs found for this brand & service.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* History modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-slate-950 p-6 border border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-slate-50">
                Version History • {service?.toUpperCase()}
              </h2>
              <button
                onClick={() => setHistoryOpen(false)}
                className="text-slate-400 hover:text-slate-100"
              >
                ✕
              </button>
            </div>

            {historyVersions.length === 0 && (
              <p className="text-sm text-slate-400">No versions yet.</p>
            )}

            {historyVersions.length > 0 && (
              <div className="space-y-3 text-xs md:text-sm">
                {historyVersions.map((v) => (
                  <div
                    key={v._id}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <div>
                        <span className="text-[10px] uppercase text-slate-500 mr-2">
                          Version
                        </span>
                        <span className="text-slate-50 font-semibold">
                          v{v.version}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">
                        {v.status} •{' '}
                        {new Date(v.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                      <Field label="Overall CSAT" value={v.data?.overallSatisfaction} />
                      <Field
                        label="Likelihood To Recommend"
                        value={v.data?.likelihoodToRecommend}
                      />
                      <Field label="Created By" value={v.createdBy?.name} />
                      <Field label="Approved By" value={v.approvedBy?.name || '-'} />
                    </div>
                    {v.data?.additionalComments && (
                      <div className="mt-2">
                        <div className="text-[10px] uppercase text-slate-500 mb-1">
                          Comments
                        </div>
                        <div className="text-slate-100 text-xs">
                          {v.data.additionalComments}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}

function Card({ label, value, accent }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className={`text-xl font-semibold ${accent || 'text-slate-50'}`}>
        {value}
      </div>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <div className="text-[10px] uppercase text-slate-500 mb-1">{label}</div>
      <div className="text-slate-100">{value ?? '-'}</div>
    </div>
  );
}
