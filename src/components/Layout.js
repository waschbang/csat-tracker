// frontend/src/components/Layout.js
import Sidebar from './Sidebar';

export default function Layout({ children, user }) {
  return (
    <div className="min-h-screen flex">
      <Sidebar user={user} />
      <main className="flex-1 p-6 bg-slate-900">{children}</main>
    </div>
  );
}
