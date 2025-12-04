// frontend/src/components/Sidebar.js
import { useRouter } from 'next/router';

export default function Sidebar({ user }) {
  const router = useRouter();
  const go = (path) => () => router.push(path);

  return (
    <aside className="w-64 bg-slate-950 border-r border-slate-800 p-4 flex flex-col">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-pink-400">CSAT Dashboard</h1>
        <p className="text-sm text-slate-400 mt-1">{user?.name}</p>
        <p className="text-xs text-slate-500 uppercase">{user?.role}</p>
      </div>

      <nav className="space-y-2 flex-1">
        <button onClick={go('/dashboard')}
          className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
          Overview
        </button>

        {/* ADMIN */}
        {user?.role === 'ADMIN' && (
          <>
            <button onClick={go('/dashboard/admin/brands')}
              className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
              Brands
            </button>

            <button onClick={go('/dashboard/admin/users')}
              className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
              Users
            </button>

            <button onClick={go('/dashboard/admin/requests')}
              className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
              Requests
            </button>

            <button onClick={() => router.push('/dashboard/admin?filters=1', undefined, { shallow: true })}
              className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
              Filters
            </button>

            <button onClick={() => router.push('/dashboard/admin?manageCycles=1', undefined, { shallow: true })}
              className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
              Cycles
            </button>
          </>
        )}

        {/* BI */}
        {user?.role === 'BI' && (
          <>
            <button onClick={go('/dashboard/admin/requests')}
              className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
              Requests
            </button>

            <button onClick={() => router.push('/dashboard/admin?filters=1')}
              className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
              Filters
            </button>
          </>
        )}

        {/* SBU */}
        {user?.role === 'SBU' && (
          <>
            <button onClick={go('/dashboard/sbu')}
              className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
              My Brands
            </button>
            <button onClick={go('/dashboard/sbu/requests')}
              className="w-full text-left py-2 px-3 rounded-lg hover:bg-slate-800">
              Requests
            </button>
          </>
        )}
      </nav>

      <button
        onClick={() => {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          router.push('/');
        }}
        className="mt-4 py-2 px-3 rounded-lg bg-pink-500 text-sm font-medium hover:bg-pink-400"
      >
        Logout
      </button>
    </aside>
  );
}
