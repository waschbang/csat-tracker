// frontend/src/pages/dashboard/admin/department/[service]/sbu/[name].js
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import useProtectedRoute from "../../../../../../components/ProtectedRoute";
import Layout from "../../../../../../components/Layout";
import Modal from "../../../../../../components/Modal";
import FieldDisplay from "../../../../../../components/FieldDisplay";
import ResponseModal from "../../../../../../components/ResponseModal";
import api from "../../../../../../lib/api";

// helper: detect a Mongo ObjectId string
const looksLikeId = (val) => typeof val === 'string' && /^[a-f0-9]{24}$/i.test(val);

export default function SbuDetailPage() {
  const router = useRouter();
  const { service, name, cycleId } = router.query;

  const { user, loading } = useProtectedRoute();
  const [brands, setBrands] = useState([]); // brands with responses
  const [loadingBrands, setLoadingBrands] = useState(false);
  const [selected, setSelected] = useState(null); // full response for modal
  const [selectedResponseId, setSelectedResponseId] = useState(null);

  // Fetch brands and their responses for this SBU
  useEffect(() => {
    if (!loading && service && name && cycleId) {
      setLoadingBrands(true);
      const sbuIdParam = router.query.sbuId || (looksLikeId(String(name)) ? String(name) : undefined);
      console.log('[SBU Detail] fetching', { service, name, cycleId, sbuId: sbuIdParam });
      api
        .get(`/admin/department/${service}/sbu/${name}`, {
          params: { cycleId, sbuId: sbuIdParam },
        })
        .then((res) => {
          const data = res.data || [];
          setBrands(data);
        })
        .catch((err) => {
          console.error("[SBU Detail] error:", err);
          setBrands([]);
        })
        .finally(() => setLoadingBrands(false));
    }
  }, [loading, service, name, cycleId, router.query.sbuId]);

  // Fetch full response details when a response is selected
  useEffect(() => {
    if (selectedResponseId) {
      api
        .get(`/admin/responses/${selectedResponseId}`)
        .catch((err) => console.error("Full response error:", err));
    }
  }, [selectedResponseId]);

  const openResponse = async (responseId) => {
    try {
      const res = await api.get(`/admin/responses/${responseId}`);
      console.log('[SBU Detail] full response', res.data);
      setSelected(res.data);
    } catch (e) {
      console.error("Full response error:", e);
    }
  };

  if (loading || !user) return null;

  const titleName = name ? decodeURIComponent(name) : "";
  const deptLabel = service ? service.toUpperCase() : "";

  const responded = brands.filter((r) => typeof r.score === 'number' || typeof r.csat === 'number');
  const totalResponses = responded.length;
  const avgCsat = totalResponses > 0
    ? (responded.reduce((sum, r) => sum + (typeof r.score === 'number' ? r.score : (r.csat || 0)), 0) / totalResponses).toFixed(2)
    : "0.00";

  return (
    <Layout user={user}>
      <button
        onClick={() => router.back()}
        className="mb-4 text-sm text-slate-400 hover:text-slate-200"
      >
        ← Back to {deptLabel}
      </button>

      <h1 className="text-xl font-semibold text-slate-50 mb-2">
        SBU: {titleName}
      </h1>
      <p className="text-sm text-slate-400 mb-4">
        {totalResponses} responses • Avg {avgCsat}/5 CSAT
      </p>

      {/* BRANDS & RESPONSES TABLE */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
        <table className="min-w-full text-xs md:text-sm">
          <thead className="bg-slate-900/70">
            <tr>
              <th className="px-3 py-2 text-left">View</th>
              <th className="px-3 py-2 text-left">Brand</th>
              <th className="px-3 py-2 text-left">POC</th>
              <th className="px-3 py-2 text-left">Phone</th>
              <th className="px-3 py-2 text-left">Date</th>
              <th className="px-3 py-2 text-left">Score</th>
              <th className="px-3 py-2 text-left">CSAT</th>
              <th className="px-3 py-2 text-left">NPS</th>
              <th className="px-3 py-2 text-left">Comment</th>
            </tr>
          </thead>
          <tbody>
            {loadingBrands && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center">
                  <div className="inline-block animate-spin rounded-full h-6 w-6 border-t-2 border-pink-500"></div>
                </td>
              </tr>
            )}
            {!loadingBrands && brands.map((r) => (
              <tr
                key={`${r.brandId || 'brand'}:${r.responseId || 'noresp'}`}
                className="border-t border-slate-800 hover:bg-slate-900/70"
              >
                <td className="px-3 py-2">
                  <button
                    onClick={() => r.responseId && openResponse(r.responseId)}
                    disabled={!r.responseId}
                    className={`text-xs px-2 py-1 rounded ${r.responseId ? 'bg-slate-200 text-slate-900 hover:bg-white' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}`}
                  >
                    View
                  </button>
                </td>
                <td className="px-3 py-2 text-slate-100">{r.brand}</td>
                <td className="px-3 py-2 text-slate-200">{r.poc}</td>
                <td className="px-3 py-2 text-slate-200">{r.phone}</td>
                <td className="px-3 py-2 text-slate-300">
                  {r.date ? new Date(r.date).toLocaleString() : "-"}
                </td>
                <td className="px-3 py-2 text-slate-100">{typeof r.score === 'number' ? `${r.score}/5` : (typeof r.csat === 'number' ? `${r.csat}/5` : '-' )}</td>
                <td className="px-3 py-2 text-slate-100">{typeof r.csat === 'number' ? `${r.csat}/5` : '-'}</td>
                <td className="px-3 py-2 text-slate-100">
                  {typeof r.nps === 'number' ? `${r.nps}/5` : "-"}
                </td>
                <td className="px-3 py-2 text-slate-200 max-w-xs truncate">
                  {r.comment || "-"}
                </td>
              </tr>
            ))}

            {!loadingBrands && !brands.length && (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-6 text-center text-slate-500"
                >
                  No brands found for this SBU in this department.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* FULL RESPONSE MODAL */}
      <ResponseModal
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        response={selected}
        brandName={selected?.brandCycle?.brand?.name}
        service={service}
      />
    </Layout>
  );
}
