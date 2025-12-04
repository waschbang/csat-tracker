// frontend/src/pages/dashboard/admin/brand/[brandCycleId].js

import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import useProtectedRoute from "../../../../components/ProtectedRoute";
import Layout from "../../../../components/Layout";
import api from "../../../../lib/api";

export default function AdminBrandDetail() {
  const router = useRouter();
  const { brandCycleId } = router.query;
  const service = router.query.service;
  const cycleId = router.query.cycleId;

  const { user, loading } = useProtectedRoute();

  const [versions, setVersions] = useState([]);
  const [brandCycle, setBrandCycle] = useState(null);
  const [latestApproved, setLatestApproved] = useState(null);
  const [activeTab, setActiveTab] = useState(null);
  const [diffMode, setDiffMode] = useState(true);

  /** ---------------------------------------------
   * LOAD ALL REQUIRED DATA
   * ---------------------------------------------*/
  useEffect(() => {
    if (!loading && brandCycleId && service) {
      // Load versions
      api
        .get(`/admin/brand-cycles/${brandCycleId}/versions`, {
          params: { service },
        })
        .then((res) => {
          const arr = res.data.versions || res.data;
          setVersions(arr);
          if (arr.length > 0) setActiveTab(arr[arr.length - 1].version);
        });

      // Load brand metadata
      api.get(`/admin/brand-cycles/${brandCycleId}`).then((res) => {
        setBrandCycle(res.data);
      });

      // Load latest approved
      api
        .get(`/admin/brand-cycles/${brandCycleId}/latest-approved`, {
          params: { service, cycleId },
        })
        .then((res) => setLatestApproved(res.data));
    }
  }, [loading, brandCycleId, service]);

  /** ---------------------------------------------
   * ADMIN ACTIONS (Approve/Reject)
   * ---------------------------------------------*/
  const act = async (id, type) => {
    await api.post(`/admin/versions/${id}/${type}`);
    const res = await api.get(`/admin/brand-cycles/${brandCycleId}/versions`, {
      params: { service },
    });
    const arr = res.data.versions || res.data;
    setVersions(arr);
  };

  /** ---------------------------------------------
   * DIFF HELPER
   * ---------------------------------------------*/
  const getDiffClass = (prev, current) => {
    if (!diffMode) return "";
    if (prev === current) return "";
    if (current > prev) return "text-emerald-400 font-semibold";
    return "text-red-400 font-semibold";
  };

  if (loading || !user) return null;

  const activeVersion = versions.find((v) => v.version === activeTab);
  const prevVersion = versions.find((v) => v.version === activeTab - 1);

  return (
    <Layout user={user}>
      {/* HEADER + HISTORY BUTTON */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-50">
          Admin View • {service?.toUpperCase()}
        </h1>

        <button
          onClick={() =>
            router.push(
              `/dashboard/admin/brand/${brandCycleId}/history?service=${service}`
            )
          }
          className="rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-pink-400"
        >
          View History
        </button>
      </div>

      {/* --------------------------- */}
      {/* TABLE 1 - LATEST APPROVED   */}
      {/* --------------------------- */}
      {latestApproved && (
        <div className="mb-8 p-4 rounded-xl border border-slate-800 bg-slate-950/70">
          <h2 className="text-lg font-semibold text-pink-400 mb-3">
            Latest Approved Client Response
          </h2>

          <table className="min-w-full text-sm">
            <tbody>
              {Object.entries({
                "Whatsapp Number": latestApproved.data.whatsappNumber,
                "Overall Satisfaction":
                  latestApproved.data.overallSatisfaction,
                "Likelihood To Recommend":
                  latestApproved.data.likelihoodToRecommend,
                "North Star Metrics": latestApproved.data.northStarMetric,
                "Created At": new Date(
                  latestApproved.createdAt
                ).toLocaleString(),
                "Additional Comments":
                  latestApproved.data.additionalComments || "-",
              }).map(([k, v]) => (
                <tr key={k} className="border-t border-slate-800">
                  <td className="px-3 py-2 font-medium text-slate-300">{k}</td>
                  <td className="px-3 py-2 text-slate-400">{v ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* --------------------------- */}
      {/* TABLE 2 - BRAND METADATA    */}
      {/* --------------------------- */}
      {brandCycle && (
        <div className="mb-8 p-4 rounded-xl border border-slate-800 bg-slate-950/70">
          <h2 className="text-lg font-semibold text-pink-400 mb-3">
            Brand Metadata
          </h2>

          <table className="min-w-full text-sm">
            <tbody>
              {[
                ["Brand Name", brandCycle.brand?.name],
                ["SBU Brand POC Name", brandCycle.sbuBrandPOCName],
                ["Phone Number", brandCycle.phoneNumber],
                ["Schbang SPOC", brandCycle.schbangSPOC],
                ["Email ID", brandCycle.emailId],
                ["Designation", brandCycle.designation],
              ].map(([k, v]) => (
                <tr key={k} className="border-t border-slate-800">
                  <td className="px-3 py-2 font-medium text-slate-300">{k}</td>
                  <td className="px-3 py-2 text-slate-400">{v ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* --------------------------------------------- */}
      {/* VERSION TABS (V1 | V2 | V3 ...)               */}
      {/* --------------------------------------------- */}
      {versions.length > 0 && (
        <div className="flex gap-2 mb-4">
          {versions.map((v) => (
            <button
              key={v._id}
              onClick={() => setActiveTab(v.version)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                activeTab === v.version
                  ? "bg-pink-500 text-black"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              v{v.version}
            </button>
          ))}

          {/* DIFF MODE TOGGLE */}
          <label className="ml-4 flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={diffMode}
              onChange={() => setDiffMode(!diffMode)}
            />
            Highlight Differences
          </label>
        </div>
      )}

      {/* --------------------------------------------- */}
      {/* ACTIVE VERSION DETAILS WITH DIFF              */}
      {/* --------------------------------------------- */}
      {activeVersion && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 mb-10">
          <h2 className="text-lg font-semibold text-emerald-400 mb-4">
            Version v{activeVersion.version}
          </h2>

          <table className="min-w-full text-sm">
            <tbody>
              {Object.entries(activeVersion.data).map(([k, v]) => {
                const prev = prevVersion?.data?.[k] ?? v;
                const diffClass = getDiffClass(prev, v);

                return (
                  <tr key={k} className="border-t border-slate-800">
                    <td className="px-3 py-2 font-medium text-slate-300">
                      {k.replace(/([A-Z])/g, " $1")}
                    </td>

                    <td className={`px-3 py-2 ${diffClass}`}>
                      {v ?? "-"}
                      {diffMode && prev !== v && (
                        <span className="ml-2 text-xs text-slate-500">
                          (prev: {prev || "-"})
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* APPROVE / REJECT BUTTONS */}
          <div className="mt-4 flex gap-3">
            <button
              onClick={() => act(activeVersion._id, "approve")}
              className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-black text-xs"
            >
              Approve
            </button>
            <button
              onClick={() => act(activeVersion._id, "reject")}
              className="px-3 py-1 rounded bg-red-500 hover:bg-red-400 text-black text-xs"
            >
              Reject
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
}
