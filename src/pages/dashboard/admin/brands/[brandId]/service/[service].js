// frontend/src/pages/dashboard/admin/brands/[brandId]/service/[service].js
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import useProtectedRoute from '../../../../../../components/ProtectedRoute';
import Layout from '../../../../../../components/Layout';
import api from '../../../../../../lib/api';

export default function BrandServiceSBUs() {
  const router = useRouter();
  const { brandId, service } = router.query;
  const cycleId = router.query.cycleId;

  const { user, loading } = useProtectedRoute();
  const [brand, setBrand] = useState(null);
  const [sbus, setSbus] = useState([]);
  const [brandCycleId, setBrandCycleId] = useState(null);

  useEffect(() => {
    if (!loading && brandId && service && cycleId) {
      api
        .get(`/admin/brands/${brandId}/services/${service}/sbus`, {
          params: { cycleId },
        })
        .then((res) => {
          setBrand(res.data.brand);
          setSbus(res.data.sbus || []);
          setBrandCycleId(res.data.brandCycleId);
        })
        .catch((err) => console.error('Brand service SBU error:', err));
    }
  }, [loading, brandId, service, cycleId]);

  if (loading || !user) return null;

  const deptLabel = service ? service.toUpperCase() : '';

  return (
    <Layout user={user}>
      <button
        onClick={() => router.back()}
        className="mb-3 text-xs text-slate-400 hover:text-slate-200"
      >
        ← Back to {brand?.name || 'Brand'}
      </button>

      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-50 mb-1">
            {brand?.name} • {deptLabel}
          </h1>
          <p className="text-xs text-slate-400">
            SBUs working on this brand for {deptLabel} in the selected cycle.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
        <table className="min-w-full text-xs md:text-sm">
          <thead className="bg-slate-900/70">
            <tr>
              <th className="px-3 py-2 text-left">SBU</th>
              <th className="px-3 py-2 text-left">Email</th>
              <th className="px-3 py-2 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sbus.map((s) => (
              <tr
                key={s._id}
                className="border-t border-slate-800 hover:bg-slate-900/70"
              >
                <td className="px-3 py-2 text-slate-100">{s.name}</td>
                <td className="px-3 py-2 text-slate-300">{s.email}</td>
                <td className="px-3 py-2 space-x-2">
                  <button
                    onClick={() =>
                      router.push(
                        `/dashboard/admin/department/${service}/sbu/${encodeURIComponent(
                          s.name
                        )}?cycleId=${cycleId}&brandId=${brandId}`
                      )
                    }
                    className="px-3 py-1 text-xs rounded bg-slate-200 text-slate-900 hover:bg-white"
                  >
                    View Responses
                  </button>

                  {brandCycleId && (
                    <button
                      onClick={() =>
                        router.push(
                          `/dashboard/admin/brand/${brandCycleId}/history?service=${service}`
                        )
                      }
                      className="px-3 py-1 text-xs rounded bg-pink-500 text-slate-950 hover:bg-pink-400"
                    >
                      History
                    </button>
                  )}
                </td>
              </tr>
            ))}

            {!sbus.length && (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-6 text-center text-slate-500"
                >
                  No SBUs found for this brand & service in this cycle.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
