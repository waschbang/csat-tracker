// frontend/src/pages/dashboard/sbu/index.js
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import useProtectedRoute from '../../../components/ProtectedRoute';
import Layout from '../../../components/Layout';
import BrandCard from '../../../components/BrandCard';
import api from '../../../lib/api';
import { useRouter } from 'next/router';

export default function SBUDashboard() {
  const { user, loading } = useProtectedRoute();
  const [cycles, setCycles] = useState([]);
  const [selectedCycle, setSelectedCycle] = useState('');
  const [brands, setBrands] = useState([]);
  const [visibleBrands, setVisibleBrands] = useState([]);
  const router = useRouter();

  // Fetch cycles FOR SBU via correct endpoint (/sbu/cycles)
  useEffect(() => {
    if (!loading && user?.role === 'SBU') {
      api.get('/sbu/cycles')
        .then((res) => {
          console.log('[SBU] /sbu/cycles response:', res.data);
          setCycles(res.data);
          if (res.data.length > 0) setSelectedCycle(res.data[0]._id);
        })
        .catch((err) => {
          console.log("Cycle fetch error:", err);
          toast.error('Failed to load cycles');
        });
    }
  }, [loading, user]);

  // Fetch brands assigned to this SBU via new schema
  useEffect(() => {
    if (!loading && user?.role === 'SBU') {
      console.log('[SBU] fetching /sbu/my-brands');
      api
        .get('/sbu/my-brands')
        .then((res) => {
          console.log('[SBU] /sbu/my-brands response:', res.data);
          setBrands(res.data || []);
        })
        .catch((err) => {
          console.log("My brands fetch error:", err);
          toast.error('Failed to load brands');
        });
    }
  }, [loading, user]);

  // When cycle changes, fetch brand-cycles for that cycle and filter brands list
  useEffect(() => {
    if (!loading && user?.role === 'SBU' && selectedCycle) {
      console.log('[SBU] fetching /sbu/dashboard for cycle filter:', selectedCycle);
      api
        .get('/sbu/dashboard', { params: { cycleId: selectedCycle } })
        .then((res) => {
          console.log('[SBU] /sbu/dashboard response (for filter):', res.data);
          const allowedIds = new Set((res.data || []).map((bc) => bc.brand?._id));
          const filtered = (brands || []).filter((b) => allowedIds.has(b._id));
          setVisibleBrands(filtered);
        })
        .catch((err) => {
          console.log('Cycle filter fetch error:', err);
          setVisibleBrands([]);
          toast.error('Failed to apply cycle filter');
        });
    }
  }, [loading, user, selectedCycle, brands]);

  if (loading || !user) return null;

  return (
    <Layout user={user}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">My Brands • Current Cycle</h1>
          <p className="text-sm text-slate-400">
            You can view and request edits only for the brands assigned to you.
          </p>
        </div>

        <div>
          <label className="text-xs text-slate-400 mr-2">Cycle</label>
          <select
            className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1 text-sm"
            value={selectedCycle}
            onChange={(e) => setSelectedCycle(e.target.value)}
          >
            {cycles.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visibleBrands.map((b) => (
          <BrandCard key={b._id} brand={b} onClick={() => router.push(`/dashboard/sbu/my-brand/${b._id}`)} />
        ))}

        {visibleBrands.length === 0 && (
          <p className="text-slate-400 text-sm col-span-full">
            No brands assigned for this cycle.
          </p>
        )}
      </div>
    </Layout>
  );
}
