import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar, TopBar } from './Navigation';
import { ToastContainer } from '@/components/ui';
import { cn } from '@/lib/utils';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('cybershield_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  function toggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('cybershield_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  return (
    <div className={cn('app-layout', collapsed && 'sidebar-is-collapsed')}>
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />
      <div className="main-content">
        <TopBar onMenuClick={() => setSidebarOpen(true)} />
        <main>
          <div className="page-content">
            <Outlet />
          </div>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}
