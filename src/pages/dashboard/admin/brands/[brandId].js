// frontend/src/pages/dashboard/admin/brands/[brandId].js
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import useProtectedRoute from '../../../../components/ProtectedRoute';
import Layout from '../../../../components/Layout';
import api from '../../../../lib/api';
import ResponseModal from '../../../../components/ResponseModal';

export default function AdminBrandDetail() {
  const router = useRouter();
  const { brandId } = router.query;

  const { user, loading } = useProtectedRoute();

  const [cycles, setCycles] = useState([]);
  const [brand, setBrand] = useState(null);
  const [cycleServices, setCycleServices] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [sbuUsers, setSbuUsers] = useState([]);
  const [respOpen, setRespOpen] = useState(false);
  const [respData, setRespData] = useState(null);
  const [respService, setRespService] = useState(null);

  // Load brand and cycles
  useEffect(() => {
    if (!loading && brandId) {
      setIsLoading(true);
      
      // Load brand details
      api.get(`/admin/brands/${brandId}`)
        .then((brandRes) => {
          setBrand(brandRes.data);
          // Load all cycles
          return api.get('/admin/cycles');
        })
        .then((cyclesRes) => {
          const cyclesData = cyclesRes.data || [];
          setCycles(cyclesData);
          
          // Load services for each cycle
          return Promise.all(
            cyclesData.map(cycle => 
              api.get(`/admin/brands/${brandId}/services-overview`, {
                params: { cycleId: cycle._id }
              })
              .then(res => ({
                cycleId: cycle._id,
                data: res.data
              }))
              .catch(err => {
                console.error(`Error loading services for cycle ${cycle._id}:`, err);
                return { cycleId: cycle._id, data: { services: [] } };
              })
            )
          );
        })
        .then(servicesData => {
          const servicesByCycle = {};
          servicesData.forEach(({ cycleId, data }) => {
            const apiServices = data?.services || [];
            if (apiServices.length > 0) {
              servicesByCycle[cycleId] = {
                brandCycleId: data?.brandCycleId || null,
                services: apiServices
              };
              return;
            }
            // Fallback: derive from brand.serviceDetails so cards are still visible and clickable
            const svcRows = Array.isArray(brand?.serviceDetails) ? brand.serviceDetails : [];
            servicesByCycle[cycleId] = {
              brandCycleId: null,
              services: svcRows
                .filter((sd) => sd?.active)
                .map((sd) => ({
                  key: sd.service,
                  label: (sd.service || '').toUpperCase(),
                  responses: 0,
                  filled: !!sd.filled,
                  avgScore: 0
                }))
            };
          });
          setCycleServices(servicesByCycle);
        })
        .catch(err => console.error('Error loading brand data:', err))
        .finally(() => setIsLoading(false));
    }
  }, [loading, brandId]);

  // Load SBU users for mapping sbuId -> name in serviceDetails
  useEffect(() => {
    if (!loading) {
      api.get('/admin/sbu-users')
        .then((res) => setSbuUsers(res.data || []))
        .catch((e) => console.error('SBU users load error:', e));
    }
  }, [loading]);

  if (loading || !user) return null;
  
  if (isLoading) {
    return (
      <Layout user={user}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-pink-500"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout user={user}>
      <button
        onClick={() => router.back()}
        className="mb-3 text-xs text-slate-400 hover:text-slate-200"
      >
        ← Back to Brands
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-50">
          {brand?.name || 'Brand'}
        </h1>
        <p className="text-sm text-slate-400">
          Services and SBUs for all cycles
        </p>
      </div>

      {/* Initial details: services taken with SBU, POC, SPOC */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 mb-8">
        <h2 className="text-sm font-semibold text-slate-100 mb-3">Current Service Assignments</h2>
        {!brand?.serviceDetails?.length && (
          <p className="text-sm text-slate-500">No services assigned.</p>
        )}
        {brand?.serviceDetails?.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {brand.serviceDetails.map((sd, idx) => {
              const sbu = sbuUsers.find((u) => String(u._id) === String(sd.sbuId));
              const active = !!sd?.active;
              if (!active) return null; // show only active services
              const currentCycleId = brand?.currentCycle || (cycles?.[0]?._id);
              const pocList = Array.isArray(sd.pocs) ? sd.pocs : (sd.poc ? [sd.poc] : []);
              const spocList = Array.isArray(sd.spocs) ? sd.spocs : (sd.spoc ? [sd.spoc] : []);
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 hover:bg-slate-900/70 cursor-pointer"
                  onClick={() => {
                    if (currentCycleId) {
                      openServiceResponse(currentCycleId, sd.service);
                    }
                  }}
                >
                  <div className="text-xs uppercase text-slate-400 mb-1">{sd.service?.toUpperCase()}</div>
                  <div className="text-slate-100 text-sm mb-2">SBU: {sbu?.name || '-'}</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 mb-1">POC</div>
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
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 mb-1">SPOC</div>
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
                  <div className="mt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (currentCycleId) {
                          openServiceResponse(currentCycleId, sd.service);
                        }
                      }}
                      className="text-[11px] px-2 py-1 rounded border border-slate-700 hover:bg-slate-800"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (currentCycleId) {
                          router.push(`/dashboard/admin/brands/${brandId}/service/${sd.service}?cycleId=${currentCycleId}&openHistory=1`);
                        }
                      }}
                      className="text-[11px] px-2 py-1 rounded border border-slate-700 hover:bg-slate-800"
                    >
                      History
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {cycles.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-slate-400 mb-2">No cycles found for this brand.</p>
          <button
            onClick={() => router.push('/dashboard/admin/cycles')}
            className="text-pink-400 hover:text-pink-300 text-sm"
          >
            Create a cycle to get started
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {cycles.map((cycle) => {
            const row = cycleServices[cycle._id] || {};
            const services = row.services || [];
            const cycleDate = cycle.startDate 
              ? new Date(cycle.startDate).toLocaleDateString() + 
                (cycle.endDate ? ` - ${new Date(cycle.endDate).toLocaleDateString()}` : '')
              : '';
            
            return (
              <div key={cycle._id} className="border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-900/50">
                  <h3 className="font-medium text-slate-100">{cycle.name}</h3>
                  {cycleDate && (
                    <p className="text-xs text-slate-400 mt-1">
                      {cycleDate}
                    </p>
                  )}
                </div>
                
                <div className="p-4 bg-slate-950/50">
                  {services.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4 text-center">
                      No services found for this cycle.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {services.map((s) => (
                        <div
                          key={s.key}
                          onClick={() => openServiceResponse(cycle._id, s.key)}
                          className="cursor-pointer rounded-xl border border-slate-800 bg-slate-950/70 p-4 hover:bg-slate-900/80 transition-colors"
                        >
                          <div className="text-xs uppercase text-slate-400 mb-1">
                            {s.label}
                          </div>
                          <div className="text-2xl font-bold text-pink-400 mb-2">
                            {s.avgScore ? (s.avgScore.toFixed ? s.avgScore.toFixed(2) : s.avgScore) : '-'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            <div>Responses: {s.responses || 0}</div>
                            <div>Filled: {s.filled ? 'Yes' : 'No'}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <ResponseModal
        isOpen={respOpen}
        onClose={() => setRespOpen(false)}
        response={respData}
        brandName={brand?.name}
        service={respService}
      />
    </Layout>
  );
}
