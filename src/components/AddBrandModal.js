// frontend/src/components/AddBrandModal.js
import { useEffect, useState } from "react";
import api from "../lib/api";

export default function AddBrandModal({
  open,
  onClose,
  selectedCycleId,   // 👈 pass current cycle from Brands page
  onCreated,         // refresh list after create
}) {
  const [brandName, setBrandName] = useState("");
  const [clientName, setClientName] = useState("");
  const [services, setServices] = useState({
    solutions: false,
    media: false,
    tech: false,
    seo: false,
    martech: false,
    fluence: false,
    smp: false,
  });
  const [sbus, setSbus] = useState([]);          // all SBU users
  const [selectedSbuIds, setSelectedSbuIds] = useState([]); // selected SBUs

  // POC fields (for BrandCycle)
  const [sbuBrandPOCName, setSbuBrandPOCName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [schbangSPOC, setSchbangSPOC] = useState("");
  const [emailId, setEmailId] = useState("");
  const [designation, setDesignation] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load SBU users for checkbox list
  useEffect(() => {
    if (!open) return;

    api
      .get("/admin/users", { params: { role: "SBU" } })
      .then((res) => setSbus(res.data || []))
      .catch((err) => console.log("SBU load error:", err));
  }, [open]);

  const toggleService = (key) => {
    setServices((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleSbu = (id) => {
    setSelectedSbuIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const resetForm = () => {
    setBrandName("");
    setClientName("");
    setServices({
      solutions: false,
      media: false,
      tech: false,
      seo: false,
      martech: false,
      fluence: false,
      smp: false,
    });
    setSelectedSbuIds([]);
    setSbuBrandPOCName("");
    setPhoneNumber("");
    setSchbangSPOC("");
    setEmailId("");
    setDesignation("");
    setError("");
  };

  const handleSave = async () => {
    setError("");

    if (!brandName || !clientName) {
      setError("Brand name and Client name are required.");
      return;
    }
    if (!selectedCycleId) {
      setError("No cycle selected. Please select a cycle first.");
      return;
    }

    const servicesTaken = Object.entries(services)
      .filter(([_, v]) => v)
      .map(([k]) => k);

    if (servicesTaken.length === 0) {
      setError("Select at least one service.");
      return;
    }

    setSaving(true);
    try {
      const body = {
        name: brandName,
        clientName,
        servicesTaken,
        sbuUserIds: selectedSbuIds,
        cycleId: selectedCycleId,
        sbuBrandPOCName,
        phoneNumber,
        schbangSPOC,
        emailId,
        designation,
      };

      const res = await api.post("/admin/brands", body);

      if (onCreated) onCreated(res.data);
      resetForm();
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Error creating brand.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-4xl rounded-3xl bg-slate-950 border border-slate-800 p-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-50">Add Brand</h2>
            <p className="text-xs text-slate-400">
              Creating brand and mapping it to the current cycle in one step.
            </p>
          </div>
          <button
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="text-slate-400 hover:text-slate-200 text-lg"
          >
            ✕
          </button>
        </div>

        {/* Basic fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Brand Name</label>
            <input
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Client Name</label>
            <input
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
            />
          </div>
        </div>

        {/* Services taken (for this cycle) */}
        <div className="mb-6">
          <p className="text-xs font-semibold text-slate-400 mb-2">
            Services Active (for this cycle)
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              ["solutions", "SOLUTIONS"],
              ["media", "MEDIA"],
              ["tech", "TECH"],
              ["seo", "SEO"],
              ["martech", "MARTECH"],
              ["fluence", "FLUENCE"],
              ["smp", "SMP"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleService(key)}
                className={`px-4 py-1 rounded-full text-xs font-semibold border ${
                  services[key]
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                    : "bg-slate-900 border-slate-700 text-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Assign SBUs */}
        <div className="mb-6">
          <p className="text-xs font-semibold text-slate-400 mb-2">
            Assign SBUs (team for this brand)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-2xl bg-slate-950/60 border border-slate-800 p-4 max-h-60 overflow-y-auto">
            {sbus.map((u) => (
              <label
                key={u._id}
                className="flex items-start gap-2 text-xs text-slate-200"
              >
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={selectedSbuIds.includes(u._id)}
                  onChange={() => toggleSbu(u._id)}
                />
                <div>
                  <div className="font-medium">{u.name}</div>
                  <div className="text-slate-400 text-[11px]">{u.email}</div>
                </div>
              </label>
            ))}

            {!sbus.length && (
              <p className="text-slate-500 text-xs col-span-full">
                No SBU users found.
              </p>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Selected SBUs will be grouped as one team for this brand in this cycle.
          </p>
        </div>

        {/* POC details for BrandCycle */}
        <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              SBU Brand POC Name
            </label>
            <input
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={sbuBrandPOCName}
              onChange={(e) => setSbuBrandPOCName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Phone Number</label>
            <input
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Schbang SPOC</label>
            <input
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={schbangSPOC}
              onChange={(e) => setSchbangSPOC(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={emailId}
              onChange={(e) => setEmailId(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-400 mb-1">Designation</label>
            <input
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-400 mb-2">{error}</p>}

        {/* Footer buttons */}
        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="px-4 py-2 rounded-lg text-sm bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-lg text-sm font-semibold bg-pink-500 text-slate-950 hover:bg-pink-400 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Brand"}
          </button>
        </div>
      </div>
    </div>
  );
}
