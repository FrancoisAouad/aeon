import { useState, useMemo } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../../components/molecules/side-bar/side-bar';
import { TopNavBar } from '../../components/molecules/top-bar/top-bar';
import './pages-layout.css';

const getTitleFromPath = (pathname: string): string => {
  if (pathname === '/') return 'Home Dashboard';
  if (pathname === '/inventories') return 'Inventory';
  if (pathname === '/aws-alarms') return 'CloudWatch Alarms';
  if (pathname === '/metrics') return 'System Metrics';
  if (pathname === '/jira') return 'Jira Tickets';
  if (pathname === '/jenkins') return 'Jenkins Builds';
  if (pathname === '/astora') return 'Astora';
  if (pathname === '/products') return 'Products';
  if (pathname === '/workflows') return 'Workflows';
  if (pathname === '/composer') return 'Infrastructure Composer';


  if (pathname.startsWith('/products/')) return 'Product Details';
  return 'aeon Portal';
};

export const PagesLayout = () => {
  const [selectedPage, setSelectedPage] = useState(0);
  const location = useLocation();

  const pageTitle = useMemo(() => getTitleFromPath(location.pathname), [location.pathname]);

  return (
    <div id="screen-container" className="screen-container">
      <Sidebar onPressItem={setSelectedPage} selectedPage={selectedPage} />
      <TopNavBar pageTitle={pageTitle} />
      <div style={{ width: '60px', height: '100vh' }}></div>
      <main id="screen-content" className="screen-content-with-nav">
        <Outlet />
      </main>
    </div>
  );
};
