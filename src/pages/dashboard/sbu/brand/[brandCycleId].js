// frontend/src/pages/dashboard/sbu/brand/[brandCycleId].js

import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import useProtectedRoute from '../../../../components/ProtectedRoute';
import Layout from '../../../../components/Layout';
import api from '../../../../lib/api';

export default function SBUBrandDetail() {
  const router = useRouter();
  const { brandCycleId } = router.query;

  const initialCycle = router.query.cycleId;
  const initialService = router.query.service || "solutions";

  const { user, loading } = useProtectedRoute();

  const [cycles, setCycles] = useState([]);
  const [selectedCycle, setSelectedCycle] = useState(initialCycle || "");
  const [service, setService] = useState(initialService);
  const [info, setInfo] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [message, setMessage] = useState("");
  const [sbuUsers, setSbuUsers] = useState([]);

  const [form, setForm] = useState({
    sbuBrandPOCName: "",
    phoneNumber: "",
    schbangSPOC: "",
    emailId: "",
    designation: "",
  });

  /* --------------------------------------------------------
     LOAD CYCLES
  -------------------------------------------------------- */
  useEffect(() => {
    if (!loading && user?.role === "SBU") {
      api.get("/sbu/cycles")
        .then((res) => {
          console.log('[SBU Brand] /sbu/cycles response:', res.data);
          setCycles(res.data);

          if (!initialCycle && res.data.length > 0) {
            setSelectedCycle(res.data[0]._id);
          }
        })
        .catch((err) => console.log("Cycle fetch error:", err));
    }
  }, [loading, user]);

  // Load SBU users for mapping sbuId to name (from Brand.serviceDetails)
  useEffect(() => {
    if (!loading) {
      api
        .get('/admin/sbu-users')
        .then((res) => {
          console.log('[SBU Brand] /admin/sbu-users response:', res.data);
          setSbuUsers(res.data || []);
        })
        .catch(() => {});
    }
  }, [loading]);

  /* --------------------------------------------------------
     LOAD BRAND DATA
  -------------------------------------------------------- */
  const loadData = () => {
    if (!brandCycleId || !selectedCycle || !service) return;

    api
      .get(`/sbu/brand-cycles/${brandCycleId}/current`, {
        params: { service, cycleId: selectedCycle },
      })
      .then((res) => {
        console.log('[SBU Brand] /sbu/brand-cycles/:id/current response:', res.data);
        setInfo(res.data);
        const bc = res.data.brandCycle;

        setForm({
          sbuBrandPOCName: bc.sbuBrandPOCName || "",
          phoneNumber: bc.phoneNumber || "",
          schbangSPOC: bc.schbangSPOC || "",
          emailId: bc.emailId || "",
          designation: bc.designation || "",
        });
      })
      .catch((err) => console.log("Brand detail error:", err));
  };

  useEffect(() => {
    if (!loading && brandCycleId && selectedCycle) loadData();
  }, [loading, brandCycleId, selectedCycle, service]);

  /* --------------------------------------------------------
     HANDLE CYCLE SWITCH → MOST IMPORTANT FIX
  -------------------------------------------------------- */
  const handleCycleChange = async (newCycleId) => {
    setSelectedCycle(newCycleId);

    const brandId = info?.brandCycle?.brand?._id;
    if (!brandId) return;

    // Fetch new brandCycleId for this brand + cycle
    console.log('[SBU Brand] fetching /sbu/brand/:brandId/cycle/:cycleId', brandId, newCycleId);
    const bcRes = await api.get(`/sbu/brand/${brandId}/cycle/${newCycleId}`);
    console.log('[SBU Brand] /sbu/brand/:brandId/cycle/:cycleId response:', bcRes.data);

    if (!bcRes.data.exists) {
      alert("This brand is not assigned in the selected cycle.");
      return;
    }

    const newBrandCycleId = bcRes.data.brandCycleId;

    // Navigate to NEW brandCycleId
    router.replace(
      `/dashboard/sbu/brand/${newBrandCycleId}?cycleId=${newCycleId}&service=${service}`,
      undefined,
      { shallow: false }
    );
  };

  /* --------------------------------------------------------
     SEND EDIT REQUEST
  -------------------------------------------------------- */
  const requestEdit = async () => {
    setMessage("");

    try {
      await api.post(`/sbu/brand-cycles/${brandCycleId}/request-edit`, {
        service,
        cycleId: selectedCycle,
        data: form,
      });

      setMessage("Edit request sent. Admin/BI will approve.");
      setEditMode(false);
    } catch (err) {
      setMessage(err.response?.data?.message || "Error sending request");
    }
  };

  if (loading || !user || !info) return null;

  const bc = info.brandCycle;
  const brand = bc.brand;
  const sd = Array.isArray(brand?.serviceDetails)
    ? brand.serviceDetails.find((d) => d.service === service)
    : null;
  const sbu = sd ? sbuUsers.find((u) => u._id === sd.sbuId) : null;
  const pocList = sd ? (Array.isArray(sd.pocs) ? sd.pocs : (sd.poc ? [sd.poc] : [])) : [];
  const spocList = sd ? (Array.isArray(sd.spocs) ? sd.spocs : (sd.spoc ? [sd.spoc] : [])) : [];
  console.log('[SBU Brand] mapping data', { brand, service, sd, sbu, pocList, spocList });
  const activeServices = Array.isArray(brand?.serviceDetails)
    ? brand.serviceDetails.filter((sd) => sd?.active).map((sd) => sd.service)
    : [];

  return (
    <Layout user={user}>
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-50">
          {bc.brand?.name} • {service.toUpperCase()}
        </h1>

        <div className="flex items-center gap-3">
          {/* SERVICE SELECT */}
          <div>
            <label className="text-xs text-slate-400 mr-1">Service</label>
            <select
              className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
              value={service}
              onChange={(e) => {
                setService(e.target.value);
                router.replace(
                  `/dashboard/sbu/brand/${brandCycleId}?cycleId=${selectedCycle}&service=${e.target.value}`,
                  undefined,
                  { shallow: true }
                );
              }}
            >
              {activeServices.map((key) => (
                <option key={key} value={key}>{key.toUpperCase()}</option>
              ))}
            </select>
          </div>

      {/* SERVICE ASSIGNMENT (from Brand.serviceDetails) */}
      <div className="mb-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <h2 className="text-lg font-semibold text-slate-100 mb-3">Service Assignment</h2>
        {!sd && (
          <p className="text-sm text-slate-400">This service is not configured on the brand.</p>
        )}
        {sd && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-400 mb-1">SBU</div>
              <div className="text-slate-200">{sbu?.name || '-'}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 mb-1">Service</div>
              <div className="text-slate-200">{sd.service?.toUpperCase()}</div>
            </div>

            <div className="md:col-span-1">
              <div className="text-xs text-slate-400 mb-1">POCs</div>
              {pocList.length === 0 && <div className="text-slate-400">-</div>}
              {pocList.map((p, i) => (
                <div key={i} className="mb-2">
                  <div className="text-slate-200">{p?.name || '-'}</div>
                  <div className="text-slate-400">{p?.email || '-'}</div>
                  <div className="text-slate-400">{p?.designation || '-'}</div>
                  <div className="text-slate-400">{p?.phone || '-'}</div>
                </div>
              ))}
            </div>
            <div className="md:col-span-1">
              <div className="text-xs text-slate-400 mb-1">SPOCs</div>
              {spocList.length === 0 && <div className="text-slate-400">-</div>}
              {spocList.map((s, i) => (
                <div key={i} className="mb-2">
                  <div className="text-slate-200">{s?.name || '-'}</div>
                  <div className="text-slate-400">{s?.email || '-'}</div>
                  <div className="text-slate-400">{s?.designation || '-'}</div>
                  <div className="text-slate-400">{s?.phone || '-'}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

          {/* CYCLE SELECT */}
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
        </div>
      </div>

      {/* APPROVED RESPONSE */}
      <div className="mb-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <h2 className="text-lg font-semibold text-emerald-400 mb-3">
          Latest Approved Response (Read Only)
        </h2>

        {info.latestApproved ? (
          <div className="text-sm">
            <DetailRow label="Overall Satisfaction">{info.latestApproved.data.overallSatisfaction}</DetailRow>
            <DetailRow label="Likelihood To Recommend">{info.latestApproved.data.likelihoodToRecommend}</DetailRow>
            <DetailRow label="North Star Metric">{info.latestApproved.data.northStarMetric}</DetailRow>
            <DetailRow label="Created At">{new Date(info.latestApproved.createdAt).toLocaleString()}</DetailRow>
            {info.latestApproved.data.additionalComments && (
              <DetailRow label="Additional Comments">{info.latestApproved.data.additionalComments}</DetailRow>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No approved data yet.</p>
        )}
      </div>

      {/* POC FORM */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 mb-20">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-pink-400">POC Details</h2>

          {!editMode && (
            <button
              onClick={() => setEditMode(true)}
              className="text-xs bg-slate-200 text-slate-900 px-3 py-1 rounded hover:bg-white"
            >
              ✎ Edit POC
            </button>
          )}
        </div>

        <form className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <FormInput label="SBU Brand POC" disabled={!editMode} value={form.sbuBrandPOCName} onChange={(v) => setForm({ ...form, sbuBrandPOCName: v })} />
          <FormInput label="Phone" disabled={!editMode} value={form.phoneNumber} onChange={(v) => setForm({ ...form, phoneNumber: v })} />
          <FormInput label="Schbang SPOC" disabled={!editMode} value={form.schbangSPOC} onChange={(v) => setForm({ ...form, schbangSPOC: v })} />
          <FormInput label="Email" disabled={!editMode} value={form.emailId} onChange={(v) => setForm({ ...form, emailId: v })} />
          <FormInput label="Designation" disabled={!editMode} value={form.designation} onChange={(v) => setForm({ ...form, designation: v })} />
        </form>

        {editMode && (
          <button
            onClick={requestEdit}
            className="mt-4 rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-pink-400"
          >
            Send Edit Request
          </button>
        )}

        {message && <p className="text-xs text-emerald-400 mt-2">{message}</p>}
      </div>
    </Layout>
  );
}

/* COMPONENTS */

function FormInput({ label, value, onChange, disabled }) {
  return (
    <div>
      <label className="block text-xs text-slate-300 mb-1">{label}</label>
      <input
        type="text"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 ${
          disabled ? "opacity-50 cursor-not-allowed" : ""
        }`}
      />
    </div>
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
