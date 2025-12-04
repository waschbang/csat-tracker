// frontend/src/pages/dashboard/admin/department/[service].js
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import useProtectedRoute from "../../../../components/ProtectedRoute";
import Layout from "../../../../components/Layout";
import api from "../../../../lib/api";

// Helpers must be defined at module scope so JSX can reference them
function toLabel(k) {
  if (!k) return '';
  const map = {
    overallSatisfaction: 'Overall Satisfaction',
    likelihoodToRecommend: 'Likelihood To Recommend',
    northStarMetric: 'North Star Metrics',
    seniorLeadershipInvolvement: 'Senior LeaderShip Involvement',
    strategyExecution: 'Strategy Execution',
    brandUnderstanding: 'Brand Understanding',
    dataEffectiveness: 'Data Effectiveness',
    meetingBusinessGoals: 'Meeting Business Goals',
    qualityOfDesignAndVideo: 'Quality Of Design And Video',
    qualityOfIdeas: 'Quality Of Ideas',
    whatsappNumber: 'Whatsapp Number',
    additionalComments: 'Additional Comments',
  };
  if (map[k]) return map[k];
  return String(k)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^./, (s) => s.toUpperCase());
}

// Heuristic to detect ObjectId-like strings
function looksLikeId(val) {
  return typeof val === 'string' && /^[a-f0-9]{24}$/i.test(val);
}

function DetailKV({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-3">
      <div className="text-[10px] uppercase text-slate-500 mb-1">{label}</div>
      <div className="text-slate-200 break-words">{value}</div>
    </div>
  );
}

export default function DepartmentView() {
  const router = useRouter();
  const { service } = router.query;

  const initialCycle = router.query.cycleId;

  const { user, loading } = useProtectedRoute();

  const [cycles, setCycles] = useState([]);
  const [selectedCycle, setSelectedCycle] = useState(initialCycle || "");

  const [sbus, setSbus] = useState([]);
  const [loadingSbus, setLoadingSbus] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [sbuMap, setSbuMap] = useState({}); // id -> name

  /* ------------------------------------------------------------
     LOAD CYCLES (ADMIN)
  ------------------------------------------------------------ */
  useEffect(() => {
    if (!loading && user?.role === "ADMIN") {
      api
        .get("/admin/cycles")
        .then((res) => {
          setCycles(res.data);
          if (!initialCycle && res.data.length > 0) {
            setSelectedCycle(res.data[0]._id);
          }
        })
        .catch((err) => console.error("Admin cycles error:", err));
    }
  }, [loading, user]);

  // Load SBU users once to map IDs -> names for display fallbacks
  useEffect(() => {
    if (!loading && user?.role === 'ADMIN') {
      api.get('/admin/sbu-users')
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : [];
          const map = {};
          list.forEach(u => { if (u?._id) map[u._id] = u.name || u.email || 'SBU'; });
          setSbuMap(map);
        })
        .catch(() => {});
    }
  }, [loading, user]);

  /* ------------------------------------------------------------
     LOAD SBUs + RECORDS
  ------------------------------------------------------------ */
  const loadData = () => {
    if (!service || !selectedCycle) return;
    setLoadingSbus(true);
    api
      .get(`/admin/department/${service}`, { params: { cycleId: selectedCycle } })
      .then((res) => {
        console.log('[Admin Department] /admin/department response:', res.data);
        const list = Array.isArray(res.data) ? res.data : (res.data?.sbus || []);
        setSbus(list);
      })
      .catch((err) => {
        console.error("Department SBUs error:", err);
        setSbus([]);
      })
      .finally(() => { setLoadingSbus(false); });
  };

  // Group SBUs by their brands
  const groupSbusByBrands = (sbusData) => {
    const brandGroups = {};
    
    sbusData.forEach(sbu => {
      const brandKey = sbu.brandCount + '-' + sbu.brandIds?.sort().join(',');
      if (!brandGroups[brandKey]) {
        brandGroups[brandKey] = {
          sbuLabels: [sbu.sbuLabel],
          brandCount: sbu.brandCount,
          totalScore: sbu.avgScore * (sbu.responses || 1),
          totalResponses: sbu.responses || 0,
          brandIds: sbu.brandIds || []
        };
      } else {
        brandGroups[brandKey].sbuLabels.push(sbu.sbuLabel);
        brandGroups[brandKey].totalScore += sbu.avgScore * (sbu.responses || 1);
        brandGroups[brandKey].totalResponses += sbu.responses || 0;
      }
    });

    return Object.values(brandGroups).map(group => ({
      sbuLabel: group.sbuLabels.join(' + '),
      brandCount: group.brandCount,
      avgScore: group.totalResponses > 0 ? (group.totalScore / group.totalResponses).toFixed(2) : '0.00',
      responses: group.totalResponses,
      brandIds: group.brandIds
    }));
  };

  useEffect(() => {
    if (!loading && selectedCycle) loadData();
  }, [loading, selectedCycle, service]);

  // No grouping: show SBUs individually per current schema

  /* ------------------------------------------------------------
     CHANGE CYCLE → UPDATE URL + RELOAD
  ------------------------------------------------------------ */
  const handleCycleChange = (newCycleId) => {
    setSelectedCycle(newCycleId);

    router.replace(
      `/dashboard/admin/department/${service}?cycleId=${newCycleId}`,
      undefined,
      { shallow: true }
    );
  };

  /* ------------------------------------------------------------ */

  if (loading || !user) return null;

  const titleService = service ? service.toUpperCase() : "";

  return (
    <Layout user={user}>
      <button
        onClick={() => router.back()}
        className="mb-4 text-sm text-slate-400 hover:text-slate-200"
      >
        ← Back
      </button>

      {/* HEADER WITH CYCLE FILTER */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-slate-50">
          SBUs in {titleService}
        </h1>

        {/* CYCLE DROPDOWN */}
        <div>
          <label className="text-xs text-slate-400 mr-1">Cycle</label>
          <select
            className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
            value={selectedCycle}
            onChange={(e) => handleCycleChange(e.target.value)}
          >
            {cycles.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

      {/* DETAIL MODAL */}
      {detailOpen && detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-3xl rounded-2xl bg-slate-950 border border-slate-800 p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-100">Filled Department Details</h3>
              <button onClick={() => setDetailOpen(false)} className="text-xs rounded bg-slate-200 text-slate-900 px-2 py-1">Close</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4 text-sm">
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
                <div className="text-[10px] uppercase text-slate-500 mb-1">Brand</div>
                <div className="text-slate-100">{detail.brand}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
                <div className="text-[10px] uppercase text-slate-500 mb-1">POC</div>
                <div className="text-slate-100">{detail.poc}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
                <div className="text-[10px] uppercase text-slate-500 mb-1">Phone</div>
                <div className="text-slate-100">{detail.phone}</div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 mb-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-semibold">{detail.service}</div>
                <div className="text-xs flex items-center gap-3">
                  <span className="inline-flex items-center rounded-full bg-emerald-600/20 text-emerald-300 px-2 py-0.5">{detail.filled}</span>
                  <span className="text-slate-400">Last Updated {detail.lastUpdated ? new Date(detail.lastUpdated).toLocaleString() : '-'}</span>
                </div>
              </div>
              <div className="divide-y divide-slate-800">
                {Object.entries(detail.data || {}).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between py-2 text-sm">
                    <div className="text-slate-200">{toLabel(k)}</div>
                    <div className="text-amber-300 font-semibold">
                      {typeof v === 'number' ? `${v.toFixed ? v.toFixed(2) : v}/5` : String(v)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <DetailKV label="CreatedAt" value={detail.lastUpdated ? new Date(detail.lastUpdated).toLocaleString() : '-'} />
              <DetailKV label="Whatsapp Number" value={detail.meta?.whatsappNumber || '-'} />
              <DetailKV label="Additional Comments" value={detail.meta?.additionalComments || '-'} />
              <DetailKV label="Brand Name" value={detail.meta?.brandName || '-'} />
              <DetailKV label="Brand POC Name" value={detail.meta?.brandPOCName || '-'} />
              <DetailKV label="Phone Number" value={detail.meta?.phoneNumber || '-'} />
              <DetailKV label="Schbang SPOC" value={detail.meta?.schbangSPOC || '-'} />
              <DetailKV label="Email ID" value={detail.meta?.emailId || '-'} />
              <DetailKV label="__dept" value={detail.meta?.__dept || '-'} />
              <DetailKV label="Additional Comments" value={detail.meta?.additionalComments || '-'} />
            </div>
          </div>
        </div>
      )}
      </div>

      {/* SBUs LIST (individual) */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/60 mb-8">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-900/70">
            <tr>
              <th className="px-4 py-3 text-left text-slate-400 font-medium">
                SBU
              </th>
              <th className="px-4 py-3 text-left text-slate-400 font-medium">
                Brands
              </th>
              <th className="px-4 py-3 text-left text-slate-400 font-medium">
                Satisfaction
              </th>
              <th className="px-4 py-3 text-left text-slate-400 font-medium">
                Responses
              </th>
            </tr>
          </thead>
          <tbody>
            {loadingSbus && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center">
                  <div className="inline-block animate-spin rounded-full h-6 w-6 border-t-2 border-pink-500"></div>
                </td>
              </tr>
            )}
            {!loadingSbus && sbus.map((sbu, index) => {
              const idList = Array.isArray(sbu.sbuIds) && sbu.sbuIds.length
                ? sbu.sbuIds
                : (sbu.sbuId ? [sbu.sbuId] : []);
              const sbuDisplay = idList.length
                ? idList.map(id => sbuMap[id] || 'Unknown').join(' + ')
                : 'Unknown';
              const sbuLinkPart = encodeURIComponent(sbuDisplay);
              return (
              <tr
                key={index}
                className="border-t border-slate-800 hover:bg-slate-900/70 cursor-pointer"
                onClick={() => {
                  const idList = Array.isArray(sbu.sbuIds) && sbu.sbuIds.length
                    ? sbu.sbuIds
                    : (sbu.sbuId ? [sbu.sbuId] : []);
                  const idsParam = idList.length ? `&sbuId=${encodeURIComponent(idList.join(','))}` : '';
                  router.push(
                    `/dashboard/admin/department/${service}/sbu/${sbuLinkPart}?cycleId=${selectedCycle}${idsParam}`
                  );
                }}
              >
                <td className="px-4 py-3 text-slate-100">{sbuDisplay}</td>
                <td className="px-4 py-3 text-slate-200">
                  {Array.isArray(sbu.brandNames) && sbu.brandNames.length
                    ? sbu.brandNames.join(', ')
                    : `${sbu.brandCount} brand${sbu.brandCount !== 1 ? 's' : ''}`}
                </td>
                <td className="px-4 py-3 text-slate-200">{sbu.avgScore}/5</td>
                <td className="px-4 py-3 text-slate-200">
                  {sbu.responses} response{sbu.responses !== 1 ? 's' : ''}
                </td>
              </tr>
              );
            })}

            {!loadingSbus && !sbus.length && (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-6 text-center text-slate-500"
                >
                  No SBUs found for this department / cycle.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
