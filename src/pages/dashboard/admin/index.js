// frontend/src/pages/dashboard/admin/index.js
import { useEffect, useMemo, useState } from 'react';
import useProtectedRoute from '../../../components/ProtectedRoute';
import Layout from '../../../components/Layout';
import api from '../../../lib/api';
import { useRouter } from 'next/router';
import toast from 'react-hot-toast';
import ExcelJS from 'exceljs';

export default function AdminDashboard() {
  const { user, loading } = useProtectedRoute();
  const router = useRouter();

  const [cycles, setCycles] = useState([]);
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [overview, setOverview] = useState([]);
  const [stats, setStats] = useState({
    totalResponses: 0,
    totalPOCFilled: 0,
    overallCSAT: 0,
    brandsFilled: 0
  });

  const [pocList, setPocList] = useState([]);
  const [pocFilledList, setPocFilledList] = useState([]);
  const [pocPendingList, setPocPendingList] = useState([]);
  const [pocTab, setPocTab] = useState('filled');
  const [brandList, setBrandList] = useState([]);
  const [showPocList, setShowPocList] = useState(false);
  const [showBrandList, setShowBrandList] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  // Modals opened from actions or sidebar
  const [showPocModal, setShowPocModal] = useState(false);
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [showManageCyclesModal, setShowManageCyclesModal] = useState(false);
  const [tempSelectedCycleId, setTempSelectedCycleId] = useState('');
  const [isChangingCycleInModal, setIsChangingCycleInModal] = useState(false);
  const [cycleModalLoading, setCycleModalLoading] = useState(false);
  const [isApplyingFilters, setIsApplyingFilters] = useState(false);
  const [filtersModalLoading, setFiltersModalLoading] = useState(false);

  // Filters
  const SERVICE_KEYS = ['all', 'solutions', 'media', 'tech', 'seo', 'martech', 'fluence', 'smp'];
  const [filterDept, setFilterDept] = useState('all');
  const [filterYear, setFilterYear] = useState('');
  const [filterCycle, setFilterCycle] = useState('');
  const [showUnmappedOnly, setShowUnmappedOnly] = useState(false);

  // Temp filters used inside Filters modal; committed only on Apply
  const [tempFilterDept, setTempFilterDept] = useState('all');
  const [tempFilterYear, setTempFilterYear] = useState('');
  const [tempFilterCycle, setTempFilterCycle] = useState('');
  const [tempShowUnmappedOnly, setTempShowUnmappedOnly] = useState(false);


  const [showNewCycleModal, setShowNewCycleModal] = useState(false);
  const [newCycleName, setNewCycleName] = useState('');
  const [newCycleStart, setNewCycleStart] = useState('');
  const [newCycleEnd, setNewCycleEnd] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [endingCycle, setEndingCycle] = useState(false);
  const [showNewCycleInline, setShowNewCycleInline] = useState(false);
  const [submittingNewCycle, setSubmittingNewCycle] = useState(false);

  // Load cycles on mount (ADMIN and BI can view cycles)
  useEffect(() => {
    if (!loading && (user?.role === 'ADMIN' || user?.role === 'BI')) {
      api
        .get('/admin/cycles')
        .then((res) => {
          setCycles(res.data);
          if (res.data.length > 0) {
            setSelectedCycleId(res.data[0]._id);
          }
        })
        .catch((err) => console.error('Cycles error:', err));
    }
  }, [loading, user]);

  // Load overview + stats whenever cycle changes
  useEffect(() => {
    if (!selectedCycleId || !user) return;
    if (!isChangingCycleInModal && !isApplyingFilters) setLoadingData(true);
    Promise.all([
      api.get('/admin/overview', { params: { cycleId: selectedCycleId } }),
      api.get('/admin/overview-stats', { params: { cycleId: selectedCycleId } }),
    ])
      .then(([ovRes, stRes]) => {
        console.log('[Admin Overview] /admin/overview response:', ovRes.data);
        console.log('[Admin Overview] /admin/overview-stats response:', stRes.data);
        setOverview(ovRes.data || []);
        setStats(stRes.data || {});
      })
      .catch((err) => console.error('Dashboard load error:', err))
      .finally(() => {
        if (isChangingCycleInModal) {
          setCycleModalLoading(false);
          setIsChangingCycleInModal(false);
        } else if (isApplyingFilters) {
          setFiltersModalLoading(false);
          setIsApplyingFilters(false);
          setShowFiltersModal(false);
          // clear query param quietly
          router.replace('/dashboard/admin', undefined, { shallow: true });
        } else {
          setLoadingData(false);
        }
      });
  }, [selectedCycleId, user]);

  // Open modals when navigating from sidebar via query params
  useEffect(() => {
    const q = router.query || {};
    if (q.filters) setShowFiltersModal(true);
    if (q.manageCycles) setShowManageCyclesModal(true);
  }, [router.query]);

  // Initialize temp selection when Manage Cycles opens
  useEffect(() => {
    if (showManageCyclesModal) {
      setTempSelectedCycleId(selectedCycleId || (cycles[0]?._id || ''));
    }
  }, [showManageCyclesModal]);

  // Initialize temp filters when Filters modal opens
  useEffect(() => {
    if (showFiltersModal) {
      setTempFilterDept(filterDept);
      setTempFilterYear(filterYear);
      setTempFilterCycle(filterCycle || selectedCycleId || '');
      setTempShowUnmappedOnly(showUnmappedOnly);
    }
  }, [showFiltersModal]);

  // Derived filter helpers
  const years = useMemo(() => {
    const ys = new Set();
    (cycles || []).forEach((c) => {
      if (c.startDate) ys.add(new Date(c.startDate).getFullYear());
    });
    return Array.from(ys).sort((a, b) => b - a);
  }, [cycles]);

  const cyclesForYear = useMemo(() => {
    if (!filterYear) return cycles;
    return (cycles || []).filter(
      (c) => c.startDate && new Date(c.startDate).getFullYear() === Number(filterYear)
    );
  }, [cycles, filterYear]);

  const filteredOverview = useMemo(() => {
    let list = overview || [];
    if (filterDept && filterDept !== 'all') list = list.filter((o) => o.service === filterDept);
    if (showUnmappedOnly) list = list.filter((o) => o.activeCount > 0 && o.filledCount < o.activeCount);
    return list;
  }, [overview, filterDept, showUnmappedOnly]);

  const endCycleEarly = async () => {
    if (!selectedCycleId) return;
    if (!window.confirm('End this cycle now?')) return;
    setActionMessage('');
    setEndingCycle(true);
    try {
      await api.post(`/admin/cycles/${selectedCycleId}/end`);
      setActionMessage('Cycle ended.');
      // Reload cycles and keep selection
      const cyclesRes = await api.get('/admin/cycles');
      setCycles(cyclesRes.data);
      // Refresh overview and stats for the same cycle id
      try {
        const [ovRes, stRes] = await Promise.all([
          api.get('/admin/overview', { params: { cycleId: selectedCycleId } }),
          api.get('/admin/overview-stats', { params: { cycleId: selectedCycleId } })
        ]);
        setOverview(ovRes.data);
        setStats(stRes.data);
      } catch (_) {}
    } catch (err) {
      setActionMessage(err.response?.data?.message || 'Error ending cycle');
    } finally {
      setEndingCycle(false);
    }
  };

  // ---------------------------
  // EXPORT HELPERS
  // ---------------------------
  const SERVICES = ['solutions', 'media', 'tech', 'seo', 'martech', 'fluence', 'smp'];

  const writeAndDownload = async (workbook, filename) => {
    const buf = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const exportBrandInfo = async () => {
    if (!selectedCycleId) return;
    try {
      // Load three data sources to build the matrix and POCs
      const [brandsRes, pocFilledRes, pocPendingRes] = await Promise.all([
        api.get('/admin/overview/brands-filled-list', { params: { cycleId: selectedCycleId } }),
        api.get('/admin/overview/poc-filled-list', { params: { cycleId: selectedCycleId } }),
        api.get('/admin/overview/poc-pending-list', { params: { cycleId: selectedCycleId } })
      ]);

      const brands = Array.isArray(brandsRes.data) ? brandsRes.data : [];
      const pocFilled = Array.isArray(pocFilledRes.data) ? pocFilledRes.data : [];
      const pocPending = Array.isArray(pocPendingRes.data) ? pocPendingRes.data : [];

      // Build filled map per brand -> service -> 'Y'|'N'
      const filledMap = new Map();
      for (const b of brands) {
        const name = b.brandName || b.name || '-';
        const active = Array.isArray(b.servicesActive) ? b.servicesActive : [];
        const filled = new Set(Array.isArray(b.servicesFilled) ? b.servicesFilled : []);
        const svcMap = new Map();
        SERVICES.forEach((s) => {
          if (active.map((x) => String(x).toLowerCase()).includes(s)) {
            svcMap.set(s, filled.has(s) ? 'Y' : 'N');
          } else {
            svcMap.set(s, '');
          }
        });
        filledMap.set(name, svcMap);
      }

      // Build POC map per brand -> service -> [{name, phone}]
      const pocMap = new Map();
      const ingest = (arr) => {
        for (const item of arr) {
          const brandName = item?.brandName || item?.brand?.name || '-';
          const svc = String(item?.service || '').toLowerCase();
          const pocsArr = Array.isArray(item?.pocs) && item.pocs.length ? item.pocs : [item?.poc || null];
          if (!pocMap.has(brandName)) pocMap.set(brandName, new Map());
          const inner = pocMap.get(brandName);
          if (!inner.has(svc)) inner.set(svc, []);
          const list = inner.get(svc);
          pocsArr.forEach((p) => {
            if (!p) return;
            list.push({ name: p?.name || '-', phone: p?.phone || '' });
          });
        }
      };
      ingest(pocFilled);
      ingest(pocPending);

      // Build workbook
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Brandinfo');
      // Header
      const header = ['Brands', 'Brand POC Name', 'Phone Number'];
      SERVICES.forEach((svc) => {
        header.push(svc.toUpperCase());
        header.push('Filled');
      });
      ws.addRow(header);

      // Rows: For each brand, for each service POC (if multiple) output row, otherwise at least one row with blank POC
      for (const b of brands) {
        const brandName = b.brandName || b.name || '-';
        const svcMap = filledMap.get(brandName) || new Map();
        // Collect union of POCs across all services to ensure multiple rows if needed
        const brandPocByService = pocMap.get(brandName) || new Map();
        // If there are no POCs at all, still emit one row
        const servicesPocLists = SERVICES.map((s) => brandPocByService.get(s) || []);
        const maxRows = Math.max(1, ...servicesPocLists.map((l) => l.length));
        for (let i = 0; i < maxRows; i++) {
          const row = [brandName];
          // Pick a representative POC: if multiple services have entries, prefer the service having i-th POC; else blank
          let pocName = '';
          let pocPhone = '';
          for (const s of SERVICES) {
            const arr = brandPocByService.get(s) || [];
            if (arr[i]) { pocName = arr[i].name || pocName; pocPhone = arr[i].phone || pocPhone; }
          }
          row.push(pocName || '-');
          row.push(pocPhone || '');
          for (const s of SERVICES) {
            // Service taken Y/N: brand has active service OR the i-th POC belongs to this service
            const pocAtIndex = !!(brandPocByService.get(s) || [])[i];
            const activeOrPoc = pocAtIndex || (svcMap.has(s) && svcMap.get(s) !== '');
            row.push(activeOrPoc ? 'Y' : 'N');
            // Filled Y/N from svcMap ('' if service not active on brand)
            const filledYN = svcMap.get(s) || (activeOrPoc ? 'N' : '');
            row.push(filledYN);
          }
          ws.addRow(row);
        }
      }

      await writeAndDownload(wb, `brandinfo_${selectedCycleId}.xlsx`);
    } catch (err) {
      console.error('Export Brandinfo error:', err);
      toast.error('Failed to export Brandinfo');
    }
  };

  const exportPending = async () => {
    if (!selectedCycleId) return;
    try {
      const res = await api.get('/admin/overview/poc-pending-list', { params: { cycleId: selectedCycleId } });
      const data = Array.isArray(res.data) ? res.data : [];

      // For each POC (name + normalized phone), collect pending brands (comma-separated). Also collect SBU names seen.
      const pocMap = new Map(); // key: pocName|phone -> { brands:Set, sbuNames:Set }
      data.forEach((item) => {
        const brandName = item?.brandName || '-';
        const sbuSet = new Set(Array.isArray(item?.sbuNames) ? item.sbuNames : (item?.sbuNames ? [item.sbuNames] : []));
        const pocs = Array.isArray(item?.pocs) && item.pocs.length ? item.pocs : [item?.poc || null];
        pocs.forEach((p) => {
          if (!p) return;
          let phone = p?.phone || '';
          const digits = (phone || '').replace(/\D/g, '');
          phone = digits ? (digits.startsWith('91') ? digits : `91${digits.slice(-10)}`) : '';
          const key = `${p?.name || '-'}|${phone}`;
          if (!pocMap.has(key)) pocMap.set(key, { brands: new Set(), sbuNames: new Set() });
          const entry = pocMap.get(key);
          entry.brands.add(brandName);
          for (const s of sbuSet) entry.sbuNames.add(s);
        });
      });

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Pending');
      ws.addRow(['POC Name', 'Phone (91 prefix)', 'SBU Name', 'Pending Brands']);
      for (const [key, obj] of pocMap.entries()) {
        const [pocName, phone] = key.split('|');
        const brandsCsv = Array.from(obj.brands).filter(Boolean).join(', ');
        const sbuCsv = Array.from(obj.sbuNames).filter(Boolean).join(' + ');
        ws.addRow([pocName, phone || '', sbuCsv || '', brandsCsv]);
      }

      await writeAndDownload(wb, `pending_${selectedCycleId}.xlsx`);
    } catch (err) {
      console.error('Export Pending error:', err);
      toast.error('Failed to export Pending list');
    }
  };

  const openNewCycleModal = () => {
    setNewCycleName('');
    setNewCycleStart('');
    setNewCycleEnd('');
    setActionMessage('');
    setShowNewCycleModal(true);
  };

  const createNewCycle = async (e) => {
    e.preventDefault();
    if (!newCycleName || !newCycleStart || !newCycleEnd) {
      setActionMessage('Please fill all cycle fields.');
      return;
    }

    try {
      const res = await api.post('/admin/cycles/start-from-previous', {
        name: newCycleName,
        startDate: newCycleStart,
        endDate: newCycleEnd,
        fromCycleId: selectedCycleId
      });

      const newCycle = res.data.cycle;

      // reload cycles list
      const cyclesRes = await api.get('/admin/cycles');
      setCycles(cyclesRes.data);
      setSelectedCycleId(newCycle._id);
      setShowNewCycleModal(false);
      setShowNewCycleInline(false);
      setActionMessage(`New cycle "${newCycle.name}" created & data cloned.`);
      toast.success('New cycle created and cloned from previous');
    } catch (err) {
      const msg = err.response?.data?.message || 'Error starting new cycle';
      setActionMessage(msg);
      toast.error(msg);
    }
  };

  const createNewCycleInline = async (e) => {
    e.preventDefault();
    if (!newCycleName || !newCycleStart || !newCycleEnd) {
      setActionMessage('Please fill all cycle fields.');
      return;
    }
    setSubmittingNewCycle(true);
    try {
      const res = await api.post('/admin/cycles/start-from-previous', {
        name: newCycleName,
        startDate: newCycleStart,
        endDate: newCycleEnd,
        fromCycleId: selectedCycleId
      });
      const newCycle = res.data.cycle;
      const cyclesRes = await api.get('/admin/cycles');
      setCycles(cyclesRes.data);
      setSelectedCycleId(newCycle._id);
      setShowNewCycleInline(false);
      setShowManageCyclesModal(false);
      setActionMessage(`New cycle "${newCycle.name}" created & data cloned.`);
      toast.success('New cycle created and cloned from previous');
    } catch (err) {
      const msg = err.response?.data?.message || 'Error starting new cycle';
      setActionMessage(msg);
      toast.error(msg);
    } finally {
      setSubmittingNewCycle(false);
    }
  };

  const deleteCycle = async () => {
    if (!selectedCycleId) return;
    if (!window.confirm('Delete this cycle? This will remove brand-cycle data and responses in this cycle.')) return;
    try {
      await api.delete(`/admin/cycles/${selectedCycleId}`);
      toast.success('Cycle deleted');
      // reload cycles list
      const cyclesRes = await api.get('/admin/cycles');
      setCycles(cyclesRes.data);
      setSelectedCycleId(cyclesRes.data[0]?._id || '');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error deleting cycle');
    }
  };

  const loadPocList = async () => {
    if (!selectedCycleId) return;
    try {
      const res = await api.get('/admin/overview/poc-filled-list', {
        params: { cycleId: selectedCycleId }
      });
      console.log('[Admin Overview] /admin/overview/poc-filled-list response:', res.data);
      setPocList(res.data);
      setPocFilledList(Array.isArray(res.data) ? res.data : []);
      setPocTab('filled');
      setShowPocList(true);
      setShowBrandList(false);
      setShowPocModal(true);
    } catch (err) {
      console.error('POC list error:', err);
    }
  };

  const loadPocPendingList = async () => {
    if (!selectedCycleId) return;
    try {
      const res = await api.get('/admin/overview/poc-pending-list', {
        params: { cycleId: selectedCycleId }
      });
      console.log('[Admin Overview] /admin/overview/poc-pending-list response:', res.data);
      setPocPendingList(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('POC pending list error:', err);
      setPocPendingList([]);
    } finally {
      setPocTab('pending');
      setShowPocList(true);
      setShowBrandList(false);
      setShowPocModal(true);
    }
  };

  const loadBrandList = async () => {
    if (!selectedCycleId) return;
    try {
      const res = await api.get('/admin/overview/brands-filled-list', {
        params: { cycleId: selectedCycleId }
      });
      console.log('[Admin Overview] /admin/overview/brands-filled-list response:', res.data);
      setBrandList(res.data);
      setShowBrandList(true);
      setShowPocList(false);
      setShowBrandModal(true);
    } catch (err) {
      console.error('Brand list error:', err);
    }
  };

  if (loading || !user) return null;
  if (user.role !== 'ADMIN' && user.role !== 'BI') {
    return (
      <Layout user={user}>
        <p className="text-slate-300 text-sm">Access denied.</p>
      </Layout>
    );
  }

  const currentCycle = cycles.find((c) => c._id === selectedCycleId);
  const now = new Date();
  const isEnded = currentCycle ? new Date(currentCycle.endDate) <= now : false;
  const pageLoading = (!selectedCycleId || loadingData)
    && !showManageCyclesModal
    && !showFiltersModal
    && !isChangingCycleInModal
    && !isApplyingFilters;

  return (
    <Layout user={user}>
      {pageLoading ? (
        <div className="flex items-center justify-center py-24">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-pink-500"></div>
        </div>
      ) : (
      <>
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Admin Overview</h1>
          <p className="text-sm text-slate-400">
            Monitor CSAT performance across services, brands and SBUs.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-2 items-start md:items-center">
          <div>
            <label className="text-xs text-slate-400 mr-2">Cycle</label>
            <select
              className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1 text-sm"
              value={selectedCycleId}
              onChange={(e) => setSelectedCycleId(e.target.value)}
            >
              {cycles.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 mt-2 md:mt-0">
            <button
              onClick={exportBrandInfo}
              className="text-xs px-3 py-1 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800"
            >
              Export Brandinfo
            </button>
            <button
              onClick={exportPending}
              className="text-xs px-3 py-1 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800"
            >
              Export Pending
            </button>
          </div>
        </div>
      </div>

      {currentCycle && (
        <p className="text-xs text-slate-500 mb-4">
          {new Date(currentCycle.startDate).toLocaleDateString()} — {new Date(currentCycle.endDate).toLocaleDateString()}
        </p>
      )}

      {actionMessage && (
        <div className="mb-4 text-xs text-emerald-300 bg-emerald-900/30 border border-emerald-700 px-3 py-2 rounded-lg">
          {actionMessage}
        </div>
      )}

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total Responses"
          value={stats.totalResponses}
          sub="Responses in this cycle"
        />
        <StatCard
          label="Total POC Filled"
          value={stats.totalPOCFilled}
          clickable
          onClick={loadPocList}
          sub={`POCs filled (${stats.totalPOCFilled || 0} / ${stats.totalActivePOCs || 0})`}
        />
        <StatCard
          label="Overall CSAT"
          value={stats.overallCSAT.toFixed ? stats.overallCSAT.toFixed(2) : stats.overallCSAT}
          sub="Average overall satisfaction"
        />
        <StatCard
          label="Brands Filled"
          value={stats.brandsFilled}
          clickable
          onClick={loadBrandList}
          sub={`Brands filled (${stats.brandsFilled || 0} / ${stats.totalActiveBrands || 0})`}
        />
      </div>

      {/* Detailed Lists — modals */}
      {showPocModal && showPocList && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-5xl rounded-2xl bg-slate-950 border border-slate-800 p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-sm font-semibold text-slate-100">POC Details</h2>
              <button onClick={() => { setShowPocModal(false); setShowPocList(false); }} className="text-xs text-slate-400 hover:text-slate-200">✕ Close</button>
            </div>
            <div className="flex items-center gap-2 mb-3">
              <button onClick={loadPocList} className={`text-xs px-2 py-1 rounded border ${pocTab==='filled' ? 'border-pink-500/60 text-pink-300' : 'border-slate-700 text-slate-300'}`}>Filled</button>
              <button onClick={loadPocPendingList} className={`text-xs px-2 py-1 rounded border ${pocTab==='pending' ? 'border-pink-500/60 text-pink-300' : 'border-slate-700 text-slate-300'}`}>Pending</button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-slate-900/80">
                  <tr>
                    <th className="text-left px-3 py-2">#</th>
                    <th className="text-left px-3 py-2">Brand</th>
                    <th className="text-left px-3 py-2">Service</th>
                    <th className="text-left px-3 py-2">SBU</th>
                    <th className="text-left px-3 py-2">POC</th>
                    <th className="text-left px-3 py-2">POC Email</th>
                    <th className="text-left px-3 py-2">POC Phone</th>
                    <th className="text-left px-3 py-2">SPOC(s)</th>
                    <th className="text-left px-3 py-2">Last Updated</th>
                    <th className="text-left px-3 py-2">CSAT</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const data = pocTab === 'filled' ? pocFilledList : pocPendingList;
                    const rows = [];
                    data.forEach((item) => {
                      const spocNames = Array.isArray(item?.spocs) ? item.spocs.map(s => s?.name).filter(Boolean).join(', ') : '';
                      const pocsArr = Array.isArray(item?.pocs) && item.pocs.length ? item.pocs : [null];
                      pocsArr.forEach((p) => {
                        rows.push({
                          brandName: item?.brandName || '-',
                          service: item?.service || '-',
                          sbuNames: item?.sbuNames || '-',
                          pocName: p?.name || '-',
                          pocEmail: p?.email || '-',
                          pocPhone: p?.phone || '-',
                          spocs: spocNames || '-',
                          lastUpdated: item?.lastUpdated ? new Date(item.lastUpdated).toLocaleString() : '-',
                          csat: typeof item?.csat === 'number' ? item.csat.toFixed(2) : (item?.csat || '-')
                        });
                      });
                    });
                    return rows.length ? rows.map((r, idx) => (
                      <tr key={idx} className="border-t border-slate-800">
                        <td className="px-3 py-2">{idx + 1}</td>
                        <td className="px-3 py-2">{r.brandName}</td>
                        <td className="px-3 py-2">{r.service}</td>
                        <td className="px-3 py-2">{r.sbuNames}</td>
                        <td className="px-3 py-2">{r.pocName}</td>
                        <td className="px-3 py-2">{r.pocEmail}</td>
                        <td className="px-3 py-2">{r.pocPhone}</td>
                        <td className="px-3 py-2">{r.spocs}</td>
                        <td className="px-3 py-2">{r.lastUpdated}</td>
                        <td className="px-3 py-2">{r.csat}</td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={10} className="px-3 py-4 text-center text-slate-500">{pocTab==='filled' ? 'No POCs with filled info for this cycle.' : 'No pending POCs for this cycle.'}</td>
                      </tr>
                    );
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showBrandModal && showBrandList && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-5xl rounded-2xl bg-slate-950 border border-slate-800 p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-sm font-semibold text-slate-100">Brands Filled List</h2>
              <button onClick={() => { setShowBrandModal(false); setShowBrandList(false); }} className="text-xs text-slate-400 hover:text-slate-200">✕ Close</button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-slate-900/80">
                  <tr>
                    <th className="text-left px-3 py-2">#</th>
                    <th className="text-left px-3 py-2">Brand</th>
                    <th className="text-left px-3 py-2">Services Filled</th>
                    <th className="text-left px-3 py-2">Services Pending</th>
                  </tr>
                </thead>
                <tbody>
                  {brandList.map((row, idx) => (
                    <tr key={idx} className="border-t border-slate-800">
                      <td className="px-3 py-2">{idx + 1}</td>
                      <td className="px-3 py-2">{row?.brandName || row?.name || '-'}</td>
                      <td className="px-3 py-2">{Array.isArray(row?.servicesFilled) && row.servicesFilled.length ? row.servicesFilled.join(', ') : '-'}</td>
                      <td className="px-3 py-2">{
                        (() => {
                          const active = Array.isArray(row?.servicesActive) ? row.servicesActive : [];
                          const filled = Array.isArray(row?.servicesFilled) ? row.servicesFilled : [];
                          const pending = active.filter((s) => !filled.includes(s));
                          return pending.length ? pending.join(', ') : '-';
                        })()
                      }</td>
                    </tr>
                  ))}
                  {!brandList.length && (
                    <tr>
                      <td colSpan={4} className="px-3 py-4 text-center text-slate-500">No brands with filled services for this cycle.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Existing per-department cards (SOLUTIONS / MEDIA / TECH...) */}
      <h2 className="text-lg font-semibold text-slate-100 mb-3">
        Departments in Current Cycle
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filteredOverview.map((svc) => {
          const filledPct =
            svc.activeCount > 0
              ? Math.round((svc.filledCount / svc.activeCount) * 100)
              : 0;
          const responses = svc.responses || 0;
          const avg = typeof svc.avgScore === 'number' ? Number(svc.avgScore).toFixed(2) : (svc.avgScore || '0.00');

          return (
            <button
              key={svc.service}
              onClick={() =>
                router.push(
                  `/dashboard/admin/department/${svc.service}?cycleId=${selectedCycleId}`
                )
              }
              className="text-left rounded-2xl border border-slate-800 bg-slate-950/60 p-4 hover:bg-slate-900/80 transition"
            >
              <div className="flex items-start justify-between mb-1">
                <div className="text-xs text-slate-400 uppercase tracking-wide">Department</div>
                <div className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-300 border border-yellow-500/30">{filledPct}%</div>
              </div>
              <div className="text-lg font-semibold text-slate-50 mb-2">{svc.service.toUpperCase()}</div>

              <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                <div className="rounded-lg border border-slate-800 bg-slate-900/30 p-2">
                  <div className="text-[10px] uppercase text-slate-500">Responses</div>
                  <div className="text-slate-200 font-semibold">{responses}</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/30 p-2">
                  <div className="text-[10px] uppercase text-slate-500">Avg. Score</div>
                  <div className="text-slate-200 font-semibold">{avg}</div>
                </div>
              </div>

              <div className="text-xs text-slate-400 mb-2">
                {svc.filledCount}/{svc.activeCount} POCs filled
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div className="h-2 rounded-full bg-pink-500" style={{ width: `${filledPct}%` }}></div>
              </div>
              <div className="mt-2 text-[11px] text-slate-500">Click to view SBUs and brand-level details.</div>
            </button>
          );
        })}

        {!filteredOverview.length && (
          <p className="text-slate-500 text-sm col-span-full">
            No department data for this cycle yet.
          </p>
        )}
      </div>

      {/* New Cycle Modal */}
      {showNewCycleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-2xl bg-slate-950 border border-slate-800 p-5">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-semibold text-slate-100">
                Start New Cycle
              </h3>
              <button
                onClick={() => setShowNewCycleModal(false)}
                className="text-slate-400 hover:text-slate-100 text-sm"
              >
                ✕
              </button>
            </div>
            <form onSubmit={createNewCycle} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Cycle Name
                </label>
                <input
                  type="text"
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                  value={newCycleName}
                  onChange={(e) => setNewCycleName(e.target.value)}
                  placeholder="e.g. CSAT Cycle 2026 Q1"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                    value={newCycleStart}
                    onChange={(e) => setNewCycleStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                    value={newCycleEnd}
                    onChange={(e) => setNewCycleEnd(e.target.value)}
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                All brand setups (services, POCs, SBUs) from the currently
                selected cycle will be cloned into the new cycle. Filled status
                will reset.
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCycleModal(false)}
                  className="text-xs px-3 py-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs px-3 py-1 rounded-lg bg-pink-500 text-slate-950 font-semibold hover:bg-pink-400"
                >
                  Create Cycle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Cycles Modal (from sidebar) */}
      {showManageCyclesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-2xl bg-slate-950 border border-slate-800 p-5">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-semibold text-slate-100">Manage Cycles</h3>
              <button onClick={() => { setShowManageCyclesModal(false); router.replace('/dashboard/admin', undefined, { shallow: true }); }} className="text-slate-400 hover:text-slate-100 text-sm">✕</button>
            </div>
            {currentCycle && (
              <p className="text-xs text-slate-500 mb-3">Current: {currentCycle.name} • {new Date(currentCycle.startDate).toLocaleDateString()} — {new Date(currentCycle.endDate).toLocaleDateString()}</p>
            )}
            <div className="mb-3">
              <label className="block text-xs text-slate-400 mb-1">Switch Cycle</label>
              <select
                value={selectedCycleId}
                onChange={(e) => { setIsChangingCycleInModal(true); setCycleModalLoading(true); setSelectedCycleId(e.target.value); }}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-sm"
              >
                {cycles.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            {cycleModalLoading && (
              <div className="flex items-center justify-center py-2">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-pink-500"></div>
              </div>
            )}
            <div className="space-y-2">
              <button onClick={endCycleEarly} disabled={endingCycle} className="w-full text-xs px-3 py-2 rounded-lg border border-red-500/60 text-red-300 hover:bg-red-500/10">{endingCycle ? 'Ending…' : 'End Cycle'}</button>
              <button
                onClick={() => {
                  setActionMessage('');
                  setNewCycleName('');
                  setNewCycleStart('');
                  setNewCycleEnd('');
                  setShowNewCycleInline(true);
                }}
                className="w-full text-xs px-3 py-2 rounded-lg border border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/10"
              >Start New Cycle</button>
              <button onClick={deleteCycle} className="w-full text-xs px-3 py-2 rounded-lg border border-slate-600 text-slate-200 hover:bg-slate-800">Delete Cycle</button>
            </div>
            {showNewCycleInline && (
              <div className="mt-4 border-t border-slate-800 pt-4">
                <h4 className="text-xs font-semibold text-slate-200 mb-2">New Cycle Details</h4>
                {actionMessage && (
                  <div className="mb-2 text-[11px] text-amber-300">{actionMessage}</div>
                )}
                <form onSubmit={createNewCycleInline} className="space-y-3 text-sm">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Cycle Name</label>
                    <input
                      type="text"
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                      value={newCycleName}
                      onChange={(e) => setNewCycleName(e.target.value)}
                      placeholder="e.g. CSAT Cycle 2026 Q1"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Start Date</label>
                      <input
                        type="date"
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                        value={newCycleStart}
                        onChange={(e) => setNewCycleStart(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">End Date</label>
                      <input
                        type="date"
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                        value={newCycleEnd}
                        onChange={(e) => setNewCycleEnd(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => { setShowNewCycleInline(false); setActionMessage(''); }}
                      className="text-xs px-3 py-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                    >Cancel</button>
                    <button
                      type="submit"
                      disabled={submittingNewCycle}
                      className="text-xs px-3 py-1 rounded-lg bg-pink-500 text-slate-950 font-semibold hover:bg-pink-400 disabled:opacity-60"
                    >{submittingNewCycle ? 'Creating…' : 'Create Cycle'}</button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filters Modal */}
      {showFiltersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-2xl bg-slate-950 border border-slate-800 p-5">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-semibold text-slate-100">Filters</h3>
              <button onClick={() => { setShowFiltersModal(false); router.replace('/dashboard/admin', undefined, { shallow: true }); }} className="text-slate-400 hover:text-slate-100 text-sm">✕</button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <div className="text-xs text-slate-400 mb-1">Department</div>
                <select value={tempFilterDept} onChange={(e)=>setTempFilterDept(e.target.value)} className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1">
                  {SERVICE_KEYS.map((k)=> (
                    <option key={k} value={k}>{k === 'all' ? 'All Departments' : k.toUpperCase()}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1">Time Period</div>
                <select disabled className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1">
                  <option>Cycle</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs text-slate-400 mb-1">Year</div>
                  <select value={tempFilterYear} onChange={(e)=>setTempFilterYear(e.target.value)} className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1">
                    <option value="">All</option>
                    {years.map((y)=> (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="text-xs text-slate-400 mb-1">Cycle</div>
                  <select value={tempFilterCycle} onChange={(e)=>{ setTempFilterCycle(e.target.value); }} className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1">
                    <option value="">All</option>
                    {cyclesForYear.map((c)=> (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={tempShowUnmappedOnly} onChange={(e)=>setTempShowUnmappedOnly(e.target.checked)} />
                Show Unmapped Only
              </label>

              {filtersModalLoading && (
                <div className="flex items-center justify-center py-1">
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-pink-500"></div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button onClick={()=>{ setTempFilterDept('all'); setTempFilterYear(''); setTempFilterCycle(''); setTempShowUnmappedOnly(false); }} className="text-xs px-3 py-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800">Reset</button>
                <button
                  disabled={filtersModalLoading}
                  onClick={()=> {
                    // Commit UI-only filters immediately
                    setFilterDept(tempFilterDept);
                    setFilterYear(tempFilterYear);
                    setFilterCycle(tempFilterCycle);
                    setShowUnmappedOnly(tempShowUnmappedOnly);

                    // If cycle changed, refresh via effect but keep modal open with spinner
                    const cycleChanged = !!tempFilterCycle && tempFilterCycle !== selectedCycleId;
                    if (cycleChanged) {
                      setIsApplyingFilters(true);
                      setFiltersModalLoading(true);
                      setSelectedCycleId(tempFilterCycle);
                    } else {
                      // No data fetch needed; close quietly
                      setShowFiltersModal(false);
                      router.replace('/dashboard/admin', undefined, { shallow: true });
                    }
                  }}
                  className="text-xs px-3 py-1 rounded-lg bg-pink-500 text-slate-950 font-semibold hover:bg-pink-400 disabled:opacity-60"
                >{filtersModalLoading ? 'Applying…' : 'Apply'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </Layout>
  );
}

function StatCard({ label, value, sub, clickable, onClick }) {
  const baseClasses =
    'rounded-2xl border border-slate-800 bg-slate-950/60 p-4 flex flex-col justify-between';
  const hoverClasses = clickable ? ' cursor-pointer hover:bg-slate-900/80' : '';

  return (
    <div className={baseClasses + hoverClasses} onClick={clickable ? onClick : undefined}>
      <div className="text-xs text-slate-400 uppercase tracking-wide mb-1">
        {label}
      </div>
      <div className="text-2xl font-semibold text-slate-50 mb-1">{value}</div>
      <div className="text-[11px] text-slate-500">{sub}</div>
    </div>
  );
}
