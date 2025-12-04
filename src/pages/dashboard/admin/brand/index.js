import { useEffect, useState } from 'react';
import useProtectedRoute from '../../../../components/ProtectedRoute';
import Layout from '../../../../components/Layout';
import api from '../../../../lib/api';

export default function AdminBrandsPage() {
  const { user, loading } = useProtectedRoute();
  const [brands, setBrands] = useState([]);
  const [users, setUsers] = useState([]);

  const [brandForm, setBrandForm] = useState({
    name: '',
    clientName: '',
    services: {
      solutions: { active: false, filled: false },
      media: { active: false, filled: false },
      tech: { active: false, filled: false },
      seo: { active: false, filled: false },
      martech: { active: false, filled: false },
      fluence: { active: false, filled: false },
      smp: { active: false, filled: false }
    },
    sbuTeams: []
  });

  const [message, setMessage] = useState('');

  const load = () => {
    api.get('/admin/brands').then((res) => setBrands(res.data));
    api.get('/admin/users').then((res) => setUsers(res.data.filter((u) => u.role === 'SBU')));
  };

  useEffect(() => {
    if (!loading && user?.role === 'ADMIN') {
      load();
    }
  }, [loading, user]);

  const toggleService = (key) => {
    setBrandForm((prev) => ({
      ...prev,
      services: {
        ...prev.services,
        [key]: {
          ...prev.services[key],
          active: !prev.services[key].active
        }
      }
    }));
  };

  const addTeam = () => {
    setBrandForm((prev) => ({
      ...prev,
      sbuTeams: [...prev.sbuTeams, { teamName: '', users: [] }]
    }));
  };

  const updateTeamName = (idx, value) => {
    const copy = [...brandForm.sbuTeams];
    copy[idx].teamName = value;
    setBrandForm({ ...brandForm, sbuTeams: copy });
  };

  const updateTeamUsers = (idx, values) => {
    const copy = [...brandForm.sbuTeams];
    copy[idx].users = values;
    setBrandForm({ ...brandForm, sbuTeams: copy });
  };

  const removeTeam = (idx) => {
    const copy = [...brandForm.sbuTeams];
    copy.splice(idx, 1);
    setBrandForm({ ...brandForm, sbuTeams: copy });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      await api.post('/admin/brands', brandForm);
      setMessage('Brand created');
      setBrandForm({
        name: '',
        clientName: '',
        services: {
          solutions: { active: false, filled: false },
          media: { active: false, filled: false },
          tech: { active: false, filled: false },
          seo: { active: false, filled: false },
          martech: { active: false, filled: false },
          fluence: { active: false, filled: false },
          smp: { active: false, filled: false }
        },
        sbuTeams: []
      });
      load();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error creating brand');
    }
  };

  if (loading || !user) return null;

  const serviceKeys = [
    'solutions',
    'media',
    'tech',
    'seo',
    'martech',
    'fluence',
    'smp'
  ];

  return (
    <Layout user={user}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Brands</h1>
          <p className="text-sm text-slate-400">
            Create brands, configure services and attach SBU teams.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create brand */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
          <h2 className="text-lg font-semibold text-pink-400 mb-3">Create Brand</h2>
          <form onSubmit={handleSubmit} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Brand Name</label>
              <input
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                value={brandForm.name}
                onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Client Name (optional)</label>
              <input
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                value={brandForm.clientName}
                onChange={(e) =>
                  setBrandForm({ ...brandForm, clientName: e.target.value })
                }
              />
            </div>

            {/* Services */}
            <div>
              <label className="block text-xs text-slate-300 mb-2">Services Active</label>
              <div className="flex flex-wrap gap-2">
                {serviceKeys.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleService(key)}
                    className={`px-3 py-1 rounded-full text-xs border ${
                      brandForm.services[key].active
                        ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                        : 'border-slate-700 text-slate-400 bg-slate-900'
                    }`}
                  >
                    {key.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* SBU Teams */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs text-slate-300">
                  SBU Teams (e.g. Dhruv + Jainik)
                </label>
                <button
                  type="button"
                  onClick={addTeam}
                  className="text-xs text-pink-400 hover:text-pink-300"
                >
                  + Add Team
                </button>
              </div>

              <div className="space-y-3">
                {brandForm.sbuTeams.map((team, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-700 rounded-xl p-2 bg-slate-900/60"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <input
                        placeholder="Team name (e.g. Dhruv + Jainik)"
                        className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-xs"
                        value={team.teamName}
                        onChange={(e) => updateTeamName(idx, e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => removeTeam(idx)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Remove
                      </button>
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-400 mb-1">
                        Assign SBU users to this team
                      </p>
                      <select
                        multiple
                        className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-xs h-20"
                        value={team.users}
                        onChange={(e) =>
                          updateTeamUsers(
                            idx,
                            Array.from(e.target.selectedOptions, (o) => o.value)
                          )
                        }
                      >
                        {users.map((u) => (
                          <option key={u._id} value={u._id}>
                            {u.name} ({u.email})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}

                {!brandForm.sbuTeams.length && (
                  <p className="text-[11px] text-slate-500">
                    No teams yet. Click &quot;+ Add Team&quot; to add SBU teams for this
                    brand.
                  </p>
                )}
              </div>
            </div>

            {message && <p className="text-xs text-slate-300">{message}</p>}

            <button
              type="submit"
              className="rounded-lg bg-pink-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-pink-400"
            >
              Create Brand
            </button>
          </form>
        </div>

        {/* Brand list */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
          <h2 className="text-lg font-semibold text-emerald-400 mb-3">Existing Brands</h2>
          <div className="max-h-[480px] overflow-y-auto text-xs">
            {brands.map((b) => (
              <div
                key={b._id}
                className="border border-slate-800 rounded-xl p-3 mb-3 bg-slate-900/60"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-50">{b.name}</p>
                    <p className="text-[11px] text-slate-400">{b.clientName}</p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {serviceKeys
                    .filter((k) => b.services?.[k]?.active)
                    .map((k) => (
                      <span
                        key={k}
                        className="px-2 py-0.5 rounded-full border border-slate-700 text-[10px] text-slate-300"
                      >
                        {k.toUpperCase()}
                      </span>
                    ))}
                </div>
                <div className="mt-2">
                  <p className="text-[11px] text-slate-400 mb-1">SBU Teams:</p>
                  {b.sbuTeams?.length ? (
                    <ul className="pl-4 list-disc space-y-1">
                      {b.sbuTeams.map((t) => (
                        <li key={t._id}>
                          <span className="text-[11px] text-slate-200">{t.teamName}</span>
                          {t.users?.length > 0 && (
                            <span className="text-[10px] text-slate-500">
                              {' '}
                              –{' '}
                              {t.users
                                .map((u) => `${u.name} (${u.email})`)
                                .join(', ')}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-slate-500">No SBU teams configured.</p>
                  )}
                </div>
              </div>
            ))}

            {!brands.length && (
              <p className="text-[11px] text-slate-500">No brands yet.</p>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
