import { useMemo } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../../components/molecules/side-bar/side-bar';
import { TopNavBar } from '../../components/molecules/top-bar/top-bar';
import './pages-layout.scss';

const PAGE_TITLES: Record<string, string> = {
  '/': '',
  '/inventories': 'Inventory',
  '/aws-alarms': 'CloudWatch Alarms',
  '/astora': 'Astora',
  '/products': 'Products',
  '/workflows': 'Workflows',
  '/workflows/integrations': 'Integrations',
  '/docs': 'Documentation',
};

const getPageTitle = (pathname: string): string => {
  if (PAGE_TITLES[pathname] !== undefined) return PAGE_TITLES[pathname];
  if (pathname.startsWith('/products/')) return 'Product Details';
  return 'Aeon Portal';
};

export const PagesLayout: React.FC = () => {
  const location = useLocation();
  const pageTitle = useMemo(() => getPageTitle(location.pathname), [location.pathname]);

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-layout__content">
        <TopNavBar pageTitle={pageTitle} />
        <div className="app-layout__topbar-spacer" aria-hidden="true" />
        <main className="app-layout__main">
          <Outlet />
        </main>
      </div>
    </div>
  );
};