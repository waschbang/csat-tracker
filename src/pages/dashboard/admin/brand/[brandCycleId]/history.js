// frontend/src/pages/dashboard/admin/brand/[brandCycleId]/history.js

import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import Layout from '../../../../../components/Layout';
import useProtectedRoute from '../../../../../components/ProtectedRoute';
import api from '../../../../../lib/api';

export default function VersionHistory() {
  const router = useRouter();
  const { brandCycleId } = router.query;
  const service = router.query.service || "solutions";

  const { user, loading } = useProtectedRoute();

  const [versions, setVersions] = useState([]);
  const [activeTab, setActiveTab] = useState(null);

  const loadHistory = () => {
    api
      .get(`/admin/brand-cycles/${brandCycleId}/versions`, {
        params: { service }
      })
      .then((res) => {
        const arr = Array.isArray(res.data) ? res.data : [];
        setVersions(arr);

        if (arr.length > 0) {
          setActiveTab(arr[arr.length - 1].version); // latest
        }
      })
      .catch((err) => {
        console.log("History error:", err);
        setVersions([]);
      });
  };

  useEffect(() => {
    if (!loading && brandCycleId) loadHistory();
  }, [loading, brandCycleId]);

  if (loading || !user) return null;

  const activeVersion =
    Array.isArray(versions) && activeTab
      ? versions.find((v) => v.version === activeTab)
      : null;

  // ----------------------------------------------
  // Extract POC fields from version snapshot
  // ----------------------------------------------
  const poc = activeVersion?.brandCycleSnapshot || {};

  const POC_FIELDS = {
    sbuBrandPOCName: "POC Name",
    emailId: "Email",
    phoneNumber: "Phone / WhatsApp",
    schbangSPOC: "Schbang SPOC",
    designation: "Designation",
    sbu: "SBU / POD",
    brand: "Brand Name"
  };

  const csatData = activeVersion?.data || {};

  return (
    <Layout user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-50">
          Version History • {service.toUpperCase()}
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          All changes approved for this brand-cycle.
        </p>

        <button
          onClick={() => router.back()}
          className="mt-3 text-xs text-pink-400 underline"
        >
          ← Back
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {versions.length > 0 ? (
          versions.map((v) => (
            <button
              key={v._id}
              onClick={() => setActiveTab(v.version)}
              className={`px-4 py-2 rounded-lg text-sm border ${
                activeTab === v.version
                  ? "bg-pink-500 text-black border-pink-400"
                  : "bg-slate-900 text-slate-300 border-slate-700"
              }`}
            >
              V{v.version}
            </button>
          ))
        ) : (
          <p className="text-slate-500 text-sm">No versions yet.</p>
        )}
      </div>

      {/* Version Section */}
      {activeVersion ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
          <h2 className="text-lg font-semibold text-emerald-400 mb-4">
            Version V{activeVersion.version}
          </h2>

          {/* Meta */}
          <div className="text-xs text-slate-400 mb-6 grid grid-cols-2 md:grid-cols-4 gap-3">
            <Detail label="Created By" value={activeVersion.createdBy?.name} />
            <Detail label="Approved By" value={activeVersion.approvedBy?.name} />
            <Detail
              label="Created At"
              value={new Date(activeVersion.createdAt).toLocaleString()}
            />
            <Detail label="Status" value={activeVersion.status} />
          </div>

          {/* ------------------------------------------------------------
              NEW: POC DETAILS SNAPSHOT
          ------------------------------------------------------------ */}
          <h3 className="text-md font-semibold text-pink-400 mb-2">
            POC Details (Version Snapshot)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-8 p-4 rounded-xl bg-slate-900 border border-slate-800">
            {Object.entries(POC_FIELDS).map(([key, label]) => (
              <Detail key={key} label={label} value={poc[key] || "-"} />
            ))}
          </div>

          {/* ------------------------------------------------------------
              CSAT / RESPONSE DATA
          ------------------------------------------------------------ */}
          <h3 className="text-md font-semibold text-emerald-400 mb-2">
            CSAT Response Data
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            {Object.entries(csatData).map(([key, value]) => (
              <Detail key={key} label={key} value={value || "-"} />
            ))}
          </div>
        </div>
      ) : (
        <p className="text-slate-500 text-sm">Select a version</p>
      )}
    </Layout>
  );
}

// Small detail component
function Detail({ label, value }) {
  return (
    <div>
      <span className="text-xs text-slate-400">{label}</span>
      <p className="text-slate-200">{value ?? "-"}</p>
    </div>
  );
}
