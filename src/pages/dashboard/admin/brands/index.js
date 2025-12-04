// frontend/src/pages/dashboard/admin/brands/index.js
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import useProtectedRoute from '../../../../components/ProtectedRoute';
import Layout from '../../../../components/Layout';
import api from '../../../../lib/api';
import toast from 'react-hot-toast';

const SERVICE_KEYS = ['solutions', 'media', 'tech', 'seo', 'martech', 'fluence', 'smp'];

export default function BrandsIndex() {
  const { user, loading } = useProtectedRoute();
  const router = useRouter();

  const [brands, setBrands] = useState([]);
  const [sbuUsers, setSbuUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [cycles, setCycles] = useState([]);
  const [deletingId, setDeletingId] = useState('');

  // Filters/search for listing
  const [search, setSearch] = useState('');
  const [viewCycleId, setViewCycleId] = useState('');
  const [filterSbuId, setFilterSbuId] = useState('');

  const [form, setForm] = useState({
    name: '',
    cycleId: '',
    serviceDetails: [
      {
        service: '',
        sbuId: '',
        active: true,
        type: 'Retainer',
        status: 'Active',
        startDate: '',
        exitDate: '',
        notes: '',
        pocs: [{ name: '', email: '', designation: '', phone: '' }],
        spocs: [{ name: '', email: '', designation: '', phone: '' }],
      },
    ],
  });

  const resetForm = () => {
    setForm({
      name: '',
      cycleId: '',
      serviceDetails: [
        {
          service: '',
          sbuId: '',
          active: true,
          type: 'Retainer',
          status: 'Active',
          startDate: '',
          exitDate: '',
          notes: '',
          pocs: [{ name: '', email: '', designation: '', phone: '' }],
          spocs: [{ name: '', email: '', designation: '', phone: '' }],
        },
      ],
    });
  };

  const handleDelete = async (brandId, brandName) => {
    if (!brandId) return;
    const ok = window.confirm(`Delete brand "${brandName || ''}"? This will remove its cycle mappings too.`);
    if (!ok) return;
    try {
      setDeletingId(brandId);
      await api.delete(`/admin/brands/${brandId}`);
      toast.success('Brand deleted');
      loadBrands();
    } catch (err) {
      console.error('Delete brand error:', err.response?.data || err);
      toast.error(err.response?.data?.message || 'Error deleting brand');
    } finally {
      setDeletingId('');
    }
  };

  const loadBrands = () => {
    api.get('/admin/brands').then((res) => setBrands(res.data));
  };

  useEffect(() => {
    if (!loading && user) {
      loadBrands();

      // load SBU users for assignment
      api.get('/admin/sbu-users').then((res) => setSbuUsers(res.data));

      // load cycles for selection
      api.get('/admin/cycles').then((res) => {
        setCycles(res.data || []);
        if ((res.data || []).length && !form.cycleId) {
          setForm((prev) => ({ ...prev, cycleId: res.data[0]._id }));
        }
        // default the view filter also
        if ((res.data || []).length && !viewCycleId) {
          setViewCycleId(res.data[0]._id);
        }
      });
    }
  }, [loading, user]);

  // Derived filtered list
  const filteredBrands = useMemo(() => {
    let list = Array.isArray(brands) ? brands : [];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((b) => (b.name || '').toLowerCase().includes(q));
    }
    if (viewCycleId) {
      list = list.filter((b) => Array.isArray(b.cycles) && b.cycles.map(String).includes(String(viewCycleId)));
    }
    if (filterSbuId) {
      list = list.filter((b) => Array.isArray(b.serviceDetails) && b.serviceDetails.some((sd) => String(sd?.sbuId || '') === String(filterSbuId)));
    }
    return list;
  }, [brands, search, viewCycleId, filterSbuId]);

  const handleServiceDetailChange = (index, field, value) => {
    setForm((prev) => {
      const updated = [...prev.serviceDetails];
      updated[index][field] = value;
      return { ...prev, serviceDetails: updated };
    });
  };

  const handlePocChange = (svcIdx, pocIdx, field, value) => {
    setForm((prev) => {
      const updated = [...prev.serviceDetails];
      const pocs = [...(updated[svcIdx].pocs || [])];
      pocs[pocIdx] = { ...pocs[pocIdx], [field]: value };
      updated[svcIdx].pocs = pocs;
      return { ...prev, serviceDetails: updated };
    });
  };

  const handleSpocChange = (svcIdx, spocIdx, field, value) => {
    setForm((prev) => {
      const updated = [...prev.serviceDetails];
      const spocs = [...(updated[svcIdx].spocs || [])];
      spocs[spocIdx] = { ...spocs[spocIdx], [field]: value };
      updated[svcIdx].spocs = spocs;
      return { ...prev, serviceDetails: updated };
    });
  };

  const addPoc = (svcIdx) => {
    setForm((prev) => {
      const updated = [...prev.serviceDetails];
      updated[svcIdx].pocs = [...(updated[svcIdx].pocs || []), { name: '', email: '', designation: '', phone: '' }];
      return { ...prev, serviceDetails: updated };
    });
  };

  const removePoc = (svcIdx, pocIdx) => {
    setForm((prev) => {
      const updated = [...prev.serviceDetails];
      updated[svcIdx].pocs = (updated[svcIdx].pocs || []).filter((_, i) => i !== pocIdx);
      if (!updated[svcIdx].pocs.length) updated[svcIdx].pocs = [{ name: '', email: '', designation: '', phone: '' }];
      return { ...prev, serviceDetails: updated };
    });
  };

  const addSpoc = (svcIdx) => {
    setForm((prev) => {
      const updated = [...prev.serviceDetails];
      updated[svcIdx].spocs = [...(updated[svcIdx].spocs || []), { name: '', email: '', designation: '', phone: '' }];
      return { ...prev, serviceDetails: updated };
    });
  };

  const removeSpoc = (svcIdx, spocIdx) => {
    setForm((prev) => {
      const updated = [...prev.serviceDetails];
      updated[svcIdx].spocs = (updated[svcIdx].spocs || []).filter((_, i) => i !== spocIdx);
      if (!updated[svcIdx].spocs.length) updated[svcIdx].spocs = [{ name: '', email: '', designation: '', phone: '' }];
      return { ...prev, serviceDetails: updated };
    });
  };

  const handleServiceAdd = () => {
    setForm((prev) => ({
      ...prev,
      serviceDetails: [
        ...prev.serviceDetails,
        {
          service: '',
          sbuId: '',
          active: true,
          type: 'Retainer',
          status: 'Active',
          startDate: '',
          exitDate: '',
          notes: '',
          pocs: [{ name: '', email: '', designation: '', phone: '' }],
          spocs: [{ name: '', email: '', designation: '', phone: '' }],
        },
      ],
    }));
  };

  const handleServiceRemove = (index) => {
    setForm((prev) => ({
      ...prev,
      serviceDetails: prev.serviceDetails.filter((_, i) => i !== index),
    }));
  };

  const submitBrand = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const brandData = {
        name: form.name,
        cycleId: form.cycleId,
        serviceDetails: form.serviceDetails,
      };
      await api.post('/admin/brands', brandData);
      setShowModal(false);
      resetForm();
      loadBrands();
      toast.success('Brand created successfully');
    } catch (err) {
      console.error('Create brand error:', err.response?.data || err);
      toast.error(err.response?.data?.message || 'Error creating brand');
    } finally {
      setFormLoading(false);
    }
  };

  if (loading || !user) return null;

  return (
    <Layout user={user}>
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-6">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-50">Brands</h1>
          <p className="text-sm text-slate-400">
            Manage brands, their services, and assigned SBUs.
          </p>
        </div>
        <div className="flex flex-col md:flex-row gap-2 md:items-center">
          <input
            placeholder="Search brands"
            className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
            value={viewCycleId}
            onChange={(e) => setViewCycleId(e.target.value)}
          >
            {(cycles || []).map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
          <select
            className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
            value={filterSbuId}
            onChange={(e) => setFilterSbuId(e.target.value)}
          >
            <option value="">All SBUs</option>
            {sbuUsers.map((u) => (
              <option key={u._id} value={u._id}>{u.name}</option>
            ))}
          </select>
          <button
            onClick={() => setShowModal(true)}
            className="rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-pink-400"
          >
            + Add Brand
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {filteredBrands.map((b) => (
          <div key={b._id} className="w-full rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 hover:bg-slate-900/80">
            <div className="flex items-start justify-between gap-3">
              <button
                onClick={() => router.push(`/dashboard/admin/brands/${b._id}`)}
                className="flex-1 text-left"
              >
                <div className="text-base font-semibold text-slate-50">{b.name}</div>
                <div className="text-xs text-slate-400">{b.clientName || '—'}</div>
              </button>
              <button
                onClick={() => handleDelete(b._id, b.name)}
                disabled={deletingId === b._id}
                className={`text-xs px-3 py-1 rounded-lg border border-red-500/60 text-red-300 hover:bg-red-500/10 ${deletingId === b._id ? 'opacity-60 cursor-not-allowed' : ''}`}
                title="Delete brand"
              >
                {deletingId === b._id ? 'Deleting…' : 'Delete'}
              </button>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              {b.serviceDetails?.length ? (
                <div className="space-y-0.5">
                  {b.serviceDetails.map((sd, i) => {
                    const sbu = sbuUsers.find((u) => String(u._id) === String(sd?.sbuId || ''));
                    return (
                      <div key={i}>
                        {sd.service?.toUpperCase()}: {sbu?.name || '-'}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <span>No services assigned</span>
              )}
            </div>
          </div>
        ))}

        {!filteredBrands.length && (
          <p className="text-sm text-slate-500">No brands created yet.</p>
        )}
      </div>

      {/* ADD BRAND MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-3xl rounded-2xl bg-slate-950 p-6 border border-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-50">Add Brand</h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="text-slate-400 hover:text-slate-200"
              >
                ×
              </button>
            </div>

            <form onSubmit={submitBrand} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Brand Name
                  </label>
                  <input
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2"
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Cycle
                  </label>
                  <select
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-200"
                    value={form.cycleId}
                    onChange={(e) => setForm((prev) => ({ ...prev, cycleId: e.target.value }))}
                    required
                  >
                    {(cycles || []).map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* SERVICE DETAILS */}
              {form.serviceDetails.map((detail, index) => (
                <div key={index} className="border-t border-slate-800 pt-4">
                  <h3 className="text-sm font-medium text-slate-200 mb-3">
                    {`Service Details for ${detail.service || 'New Service'}`}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">
                        Service
                      </label>
                      <select
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-200"
                        value={detail.service}
                        onChange={(e) => handleServiceDetailChange(index, 'service', e.target.value)}
                      >
                        <option value="">Select a service</option>
                        {SERVICE_KEYS.map((key) => (
                          <option key={key} value={key}>
                            {key.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">
                        SBU
                      </label>
                      <select
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-200"
                        value={detail.sbuId}
                        onChange={(e) => handleServiceDetailChange(index, 'sbuId', e.target.value)}
                      >
                        <option value="">Select an SBU</option>
                        {sbuUsers.map((sbu) => (
                          <option key={sbu._id} value={sbu._id}>
                            {sbu.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* TYPE / STATUS */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Type</label>
                      <select
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-200"
                        value={detail.type || 'Retainer'}
                        onChange={(e) => handleServiceDetailChange(index, 'type', e.target.value)}
                      >
                        <option value="Retainer">Retainer</option>
                        <option value="Project">Project</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Status</label>
                      <select
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-200"
                        value={detail.status || 'Active'}
                        onChange={(e) => handleServiceDetailChange(index, 'status', e.target.value)}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>

                  {/* POC DETAILS */}
                  <div className="mt-4">
                    <h4 className="text-xs font-medium text-slate-400 mb-2">POC</h4>
                    {(detail.pocs || []).map((p, pIdx) => (
                      <div key={pIdx} className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">POC Name</label>
                          <input
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2"
                            value={p.name}
                            onChange={(e) => handlePocChange(index, pIdx, 'name', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">POC Email</label>
                          <input
                            type="email"
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2"
                            value={p.email}
                            onChange={(e) => handlePocChange(index, pIdx, 'email', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">POC Designation</label>
                          <input
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2"
                            value={p.designation}
                            onChange={(e) => handlePocChange(index, pIdx, 'designation', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">POC Phone</label>
                          <input
                            type="tel"
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2"
                            value={p.phone}
                            onChange={(e) => handlePocChange(index, pIdx, 'phone', e.target.value)}
                          />
                        </div>
                        {detail.pocs.length > 1 && pIdx > 0 && (
                          <div className="md:col-span-2">
                            <button type="button" onClick={() => removePoc(index, pIdx)} className="text-[11px] text-red-400 hover:text-red-300">Remove POC</button>
                          </div>
                        )}
                      </div>
                    ))}
                    <button type="button" onClick={() => addPoc(index)} className="text-[11px] text-blue-400 hover:text-blue-300">+ Add more POC</button>
                  </div>

                  {/* SPOC DETAILS */}
                  <div className="mt-4">
                    <h4 className="text-xs font-medium text-slate-400 mb-2">SPOC</h4>
                    {(detail.spocs || []).map((s, sIdx) => (
                      <div key={sIdx} className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">SPOC Name</label>
                          <input
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2"
                            value={s.name}
                            onChange={(e) => handleSpocChange(index, sIdx, 'name', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">SPOC Email</label>
                          <input
                            type="email"
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2"
                            value={s.email}
                            onChange={(e) => handleSpocChange(index, sIdx, 'email', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">SPOC Designation</label>
                          <input
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2"
                            value={s.designation}
                            onChange={(e) => handleSpocChange(index, sIdx, 'designation', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">SPOC Phone</label>
                          <input
                            type="tel"
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2"
                            value={s.phone}
                            onChange={(e) => handleSpocChange(index, sIdx, 'phone', e.target.value)}
                          />
                        </div>
                        {detail.spocs.length > 1 && sIdx > 0 && (
                          <div className="md:col-span-2">
                            <button type="button" onClick={() => removeSpoc(index, sIdx)} className="text-[11px] text-red-400 hover:text-red-300">Remove SPOC</button>
                          </div>
                        )}
                      </div>
                    ))}
                    <button type="button" onClick={() => addSpoc(index)} className="text-[11px] text-blue-400 hover:text-blue-300">+ Add more SPOC</button>
                  </div>

                  {form.serviceDetails.length > 1 && index > 0 && (
                    <button
                      type="button"
                      onClick={() => handleServiceRemove(index)}
                      className="mt-4 text-xs text-red-400 hover:text-red-300"
                    >
                      Remove Service
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={handleServiceAdd}
                className="mt-4 w-full text-xs text-blue-400 hover:text-blue-300"
              >
                + Add Another Service
              </button>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-xs rounded-lg border border-slate-600 text-slate-200 hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-xs rounded-lg bg-pink-500 text-slate-950 font-semibold hover:bg-pink-400 ${formLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={formLoading}
                >
                  {formLoading ? 'Saving...' : 'Save Brand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
