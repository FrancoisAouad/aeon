import { useState, useMemo } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../../components/molecules/side-bar/side-bar';
import { TopNavBar } from '../../components/molecules/top-bar/top-bar';
import './pages-layout.css';

const getTitleFromPath = (pathname: string): string => {
  if (pathname === '/') return '';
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
  return 'Aeon Portal';
};

export const PagesLayout = () => {
  const [selectedPage, setSelectedPage] = useState(0);
  const location = useLocation();
  const pageTitle = useMemo(() => getTitleFromPath(location.pathname), [location.pathname]);

  return (
    // Full-viewport shell — sidebar sits fixed on the left, everything else
    // flows in the area to the right of it.
    <div className="layout">

      {/* PrimeReact sidebar — stays fixed at left: 0, width: 60px */}
      <Sidebar onPressItem={setSelectedPage} selectedPage={selectedPage} />

      {/* Content column — occupies the space right of the sidebar */}
      <div className="layout__content">

        {/* TopNavBar is fixed (left: 60px via SCSS) so we need a spacer
            of the same height to stop page content from sliding under it */}
        <TopNavBar pageTitle={pageTitle} />
        <div className="layout__topbar-spacer" aria-hidden="true" />

        <main className="layout__main">
          <Outlet />
        </main>

      </div>
    </div>
  );
};