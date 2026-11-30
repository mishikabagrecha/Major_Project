import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Navigation';
import { TopBar } from './Navigation';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-layout">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-content">
        <TopBar onMenuClick={() => setSidebarOpen(true)} />
        <main>
          <div className="page-content">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
