import { useEffect, useState } from 'react';
import useProtectedRoute from '../../../../components/ProtectedRoute';
import Layout from '../../../../components/Layout';
import api from '../../../../lib/api';

export default function AdminUsersPage() {
  const { user, loading } = useProtectedRoute();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'SBU'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

  const loadUsers = () => {
    api.get('/admin/users').then((res) => setUsers(res.data));
  };

  useEffect(() => {
    if (!loading && user?.role === 'ADMIN') {
      loadUsers();
    }
  }, [loading, user]);

  const createUser = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await api.post('/admin/users', form);
      setForm({ name: '', email: '', password: '', role: 'SBU' });
      setMessage('User created');
      loadUsers();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error creating user');
    }
  };

  const changeRole = async (id, role) => {
    await api.patch(`/admin/users/${id}`, { role });
    loadUsers();
  };

  const removeUser = async (id) => {
    if (!confirm('Delete this user?')) return;
    await api.delete(`/admin/users/${id}`);
    loadUsers();
  };

  if (loading || !user) return null;

  return (
    <Layout user={user}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Users</h1>
          <p className="text-sm text-slate-400">Create and manage ADMIN / BI / SBU users.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create user */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
          <h2 className="text-lg font-semibold text-pink-400 mb-3">Create User</h2>
          <form onSubmit={createUser} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Name</label>
              <input
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Email</label>
              <input
                type="email"
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 pr-10"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Role</label>
              <select
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="SBU">SBU</option>
                <option value="BI">BI</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            {message && <p className="text-xs text-slate-300">{message}</p>}
            <button
              type="submit"
              className="mt-1 rounded-lg bg-pink-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-pink-400"
            >
              Create
            </button>
          </form>
        </div>

        {/* List users */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
          <h2 className="text-lg font-semibold text-emerald-400 mb-3">Existing Users</h2>
          <div className="max-h-[400px] overflow-y-auto text-xs">
            <table className="min-w-full">
              <thead className="bg-slate-900 sticky top-0">
                <tr>
                  <th className="px-2 py-2 text-left">Name</th>
                  <th className="px-2 py-2 text-left">Email</th>
                  <th className="px-2 py-2 text-left">Role</th>
                  <th className="px-2 py-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-t border-slate-800">
                    <td className="px-2 py-1">{u.name}</td>
                    <td className="px-2 py-1">{u.email}</td>
                    <td className="px-2 py-1">
                      <select
                        value={u.role}
                        onChange={(e) => changeRole(u._id, e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded px-1 py-0.5"
                      >
                        <option value="SBU">SBU</option>
                        <option value="BI">BI</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="px-2 py-1">
                      <button
                        onClick={() => removeUser(u._id)}
                        className="text-red-400 hover:text-red-300"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}

                {!users.length && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-2 py-4 text-center text-slate-500"
                    >
                      No users yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
