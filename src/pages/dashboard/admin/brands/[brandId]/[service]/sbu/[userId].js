// frontend/src/pages/dashboard/admin/brands/[brandId]/[service]/sbu/[userId].js
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import useProtectedRoute from '../../../../../../../components/ProtectedRoute';
import Layout from '../../../../../../../components/Layout';
import api from '../../../../../../../lib/api';

export default function BrandServiceSbuResponsesPage() {
  const router = useRouter();
  const { brandId, service, userId } = router.query;
  const cycleId = router.query.cycleId;

  const { user, loading } = useProtectedRoute();
  const [rows, setRows] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!loading && brandId && service && userId && cycleId) {
      api
        .get(
          `/admin/brands/${brandId}/service/${service}/sbu/${userId}/responses`,
          { params: { cycleId } }
        )
        .then((res) => setRows(res.data))
        .catch((e) => console.error('SBU responses error:', e));
    }
  }, [loading, brandId, service, userId, cycleId]);

  if (loading || !user) return null;

  const first = rows[0];
  const brandName = first?.brandCycle?.brand?.name || 'Brand';
  const sbuName = first?.createdBy?.name || 'SBU';

  const openRow = (r) => {
    setSelected(r);
    setModalOpen(true);
  };

  return (
    <Layout user={user}>
      <button
        onClick={() =>
          router.push(
            `/dashboard/admin/brands/${brandId}/${service}?cycleId=${cycleId}`
          )
        }
        className="mb-4 text-xs text-slate-400 hover:text-slate-200"
      >
        ← Back to {brandName} • {service?.toUpperCase()}
      </button>

      <h1 className="text-xl font-semibold text-slate-50 mb-1">
        {brandName} • {service?.toUpperCase()}
      </h1>
      <p className="text-sm text-slate-400 mb-4">SBU: {sbuName}</p>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70">
        <table className="min-w-full text-xs md:text-sm">
          <thead className="bg-slate-900/70 text-slate-400">
            <tr>
              <th className="px-3 py-2 text-left">Date</th>
              <th className="px-3 py-2 text-left">CSAT</th>
              <th className="px-3 py-2 text-left">NPS</th>
              <th className="px-3 py-2 text-left">Comment</th>
              <th className="px-3 py-2 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r._id}
                className="border-t border-slate-800 hover:bg-slate-900/70"
              >
                <td className="px-3 py-2 text-slate-300">
                  {new Date(r.createdAt).toLocaleString()}
                </td>
                <td className="px-3 py-2 text-slate-100">
                  {r.data?.overallSatisfaction}
                </td>
                <td className="px-3 py-2 text-slate-100">
                  {r.data?.likelihoodToRecommend}
                </td>
                <td className="px-3 py-2 text-slate-200 max-w-xs truncate">
                  {r.data?.additionalComments || '-'}
                </td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => openRow(r)}
                    className="text-xs px-3 py-1 rounded bg-slate-200 text-slate-900 hover:bg-white"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}

            {!rows.length && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-6 text-center text-slate-500"
                >
                  No responses for this SBU yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-slate-950 p-6 border border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-slate-50">
                Full Response
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-100"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Brand: {brandName} • Service: {service?.toUpperCase()} • SBU:{' '}
              {sbuName}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs md:text-sm">
              <Field
                label="Whatsapp Number"
                value={selected.data?.whatsappNumber}
              />
              <Field
                label="Overall Satisfaction"
                value={selected.data?.overallSatisfaction}
              />
              <Field
                label="Likelihood To Recommend"
                value={selected.data?.likelihoodToRecommend}
              />
              <Field
                label="North Star Metric"
                value={selected.data?.northStarMetric}
              />
              <Field
                label="Senior Leadership Involvement"
                value={selected.data?.seniorLeadershipInvolvement}
              />
              <Field
                label="Strategy Execution"
                value={selected.data?.strategyExecution}
              />
              <Field
                label="Team Responsiveness"
                value={selected.data?.teamResponsiveness}
              />
              <Field
                label="Brand Understanding"
                value={selected.data?.brandUnderstanding}
              />
              <Field
                label="Data Effectiveness"
                value={selected.data?.dataEffectiveness}
              />
              <Field
                label="Team Proactivity"
                value={selected.data?.teamProactivity}
              />
              <Field
                label="Meeting Business Goals"
                value={selected.data?.meetingBusinessGoals}
              />
              <Field
                label="Quality Of Design And Video"
                value={selected.data?.qualityOfDesignAndVideo}
              />
              <Field
                label="Quality Of Ideas"
                value={selected.data?.qualityOfIdeas}
              />
              <Field
                label="Created At"
                value={new Date(selected.createdAt).toLocaleString()}
              />
            </div>

            <div className="mt-4">
              <div className="text-xs font-semibold text-slate-400 mb-1">
                Additional Comments
              </div>
              <div className="rounded-lg bg-slate-900/70 px-3 py-2 text-slate-100 text-xs md:text-sm">
                {selected.data?.additionalComments || '-'}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

function Field({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-900/70 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-slate-500 mb-1">
        {label}
      </div>
      <div className="text-slate-100 break-words">
        {value !== undefined && value !== null && value !== '' ? value : '-'}
      </div>
    </div>
  );
}
