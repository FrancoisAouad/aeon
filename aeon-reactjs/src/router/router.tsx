import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
// --- Main Pages ---
import { HomePage } from '../pages/home/home';
import { Login } from '../pages/login/login';
import { ForgotPassword } from '../pages/forgot-password/forgot-password';
import { NotFound } from '../pages/not-found/not-found';
import { InventoryPage } from '../pages/inventory/inventory';
import { AwsAlarmsPage } from '../pages/aws-alarms/aws-alarms';
import { ProductsPage } from '../pages/products/products';
import { ProductDetail } from '../pages/product-detail/product-detail';
import { ProtectedRoute } from './protected-route';
import { AuthLayout } from './layouts/auth-layout';
import { PagesLayout } from './layouts/pages-layout';
import { DocsViewer } from '../pages/documentation/documentation';
import { ChatbotPage } from '../pages/chatbot/chatbot';
import 'react-toastify/dist/ReactToastify.css';
// --- Placeholder Pages ---
const JiraPage = () => <h1>Jira Tickets Page (WIP)</h1>;
const JenkinsPage = () => <h1>Jenkins Builds Page (WIP)</h1>;
const WorkflowsIntegration = () => <h1>Integration Interface (WIP)</h1>;
const SystemMetricsPage = () => <h1>System Metrics Dashboard (WIP)</h1>;
const WorkflowsPage = () => <h1>Workflows menu to integrate n8n as a microservice into aeon. Either add the canvas to our react UI, or create a custom page that would show logs, workflows and executions. Redirect to n8n in order to create new workflows or add an import workflow feature that would allows us to submit a json file and the backend would trigger the create api in n8n</h1>;
const InfrastructureComposerPage = () => <h1>Infrastructure Composer menu which will act a low code platform to create environments and instances</h1>;
const API_URL = import.meta.env.VITE_API_URL;
export const AppRouter = () => {
  // console.log(process.env.REACT_APP_BASEURL);
  return (
    <Router>
      <ToastContainer position="top-right" />
      <Routes>
        {/* === Public/Authentication Routes === */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>

        {/* === Protected Routes (Requires Login) === */}
        <Route element={<ProtectedRoute />}>
          <Route element={<PagesLayout />}>
            {/* 1. Core Pages */}
            <Route path="/" element={<HomePage />} />
            <Route path="/inventories" element={<InventoryPage />} />
            <Route path="/docs" element={<DocsViewer />} />
            {/* 2. CloudWatch Alarms Group */}
            <Route path="/aws-alarms" element={<AwsAlarmsPage />} />
            <Route path="/metrics" element={<SystemMetricsPage />} />
            {/* 3. Products Group */}
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            {/* 4. Other Sidebar Items */}
            {/* <Route path="/jira" element={<JiraPage />} /> */}
            {/* <Route path="/jenkins" element={<JenkinsPage />} /> */}
            <Route path="/astora" element={<ChatbotPage />} />
            <Route path="/workflows" element={<WorkflowsPage />} />
            <Route path="/workflows/integrations" element={<WorkflowsIntegration />} />
            {/* <Route path="/composer" element={<InfrastructureComposerPage />} /> */}
          </Route>
        </Route>

        {/* === Fallback Route === */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
};
