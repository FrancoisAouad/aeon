import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Layouts
import { AuthLayout } from './layouts/auth-layout';
import { PagesLayout } from './layouts/pages-layout';
import { ProtectedRoute } from './protected-route';

// Pages
import { HomePage } from '../pages/home/home';
import { Login } from '../pages/login/login';
import { ForgotPassword } from '../pages/forgot-password/forgot-password';
import { NotFound } from '../pages/not-found/not-found';
import { InventoryPage } from '../pages/inventory/inventory';
import { AwsAlarmsPage } from '../pages/aws-alarms/aws-alarms';
import { ProductsPage } from '../pages/products/products';
import { ProductDetail } from '../pages/product-detail/product-detail';
import { ChatbotPage } from '../pages/chatbot/chatbot';
import { DocsViewer } from '../pages/documentation/documentation';

// Placeholder pages
const WorkflowsPage = () => <h1>Workflows (WIP)</h1>;
const WorkflowsIntegration = () => <h1>Integrations (WIP)</h1>;

export const AppRouter: React.FC = () => (
  <Router>
    <ToastContainer position="top-right" />
    <Routes>
      {/* ── Public ── */}
      {/* <Route element={<AuthLayout />}> */}
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      {/* </Route> */}

      {/* ── Protected ── */}
      <Route element={<ProtectedRoute />}>
        <Route element={<PagesLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/aws-alarms" element={<AwsAlarmsPage />} />
          <Route path="/inventories" element={<InventoryPage />} />
          <Route path="/astora" element={<ChatbotPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/workflows" element={<WorkflowsPage />} />
          <Route path="/workflows/integrations" element={<WorkflowsIntegration />} />
          <Route path="/docs" element={<DocsViewer />} />
        </Route>
      </Route>

      {/* ── 404 ── */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  </Router>
);