import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/contexts/CartContext";
import { AuthProvider } from "@/hooks/useAuth";
import { LanguageProvider } from "@/i18n/LanguageContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Catalog from "./pages/Catalog";
import Categories from "./pages/Categories";
import Stores from "./pages/Stores";
import Deals from "./pages/Deals";
import Wishlist from "./pages/Wishlist";
import Checkout from "./pages/Checkout";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Login from "./pages/Login";
import Register from "./pages/Register";
import SellerRegister from "./pages/SellerRegister";
import OrderConfirmation from "./pages/OrderConfirmation";
import Tracking from "./pages/Tracking";
import Admin from "./pages/Admin";
import UserDashboard from "./pages/UserDashboard";
import SellerDashboard from "./pages/SellerDashboard";
import DriverDashboard from "./pages/DriverDashboard";
import DriverRegister from "./pages/DriverRegister";
import DriverLogin from "./pages/DriverLogin";
import StaffPanel from "./pages/StaffPanel";
import StaffAddProduct from "./pages/StaffAddProduct";
import SupplierPanel from "./pages/SupplierPanel";
import SupervisorPanel from "./pages/SupervisorPanel";
import AdminLogin from "./pages/AdminLogin";
import StaffLogin from "./pages/StaffLogin";
import DistributorLogin from "./pages/DistributorLogin";
import SupervisorLogin from "./pages/SupervisorLogin";
import BusinessTypes from "./pages/BusinessTypes";
import Services from "./pages/Services";
import ServiceDetail from "./pages/ServiceDetail";
import ServiceProviderRegister from "./pages/ServiceProviderRegister";
import ServiceProviderLogin from "./pages/ServiceProviderLogin";
import ServiceProviderDashboard from "./pages/ServiceProviderDashboard";
import SuperAdminLogin from "./pages/SuperAdminLogin";
import SuperAdminPanel from "./pages/SuperAdminPanel";
import WarehouseLogin from "./pages/WarehouseLogin";
import WarehouseDashboard from "./pages/WarehouseDashboard";
import NotFound from "./pages/NotFound";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Chatbot from "./components/Chatbot";
import FloatingQR from "./components/FloatingQR";
import CookieConsent from "./components/CookieConsent";
import Messages from "./pages/Messages";
import AIProductAgent from "./pages/AIProductAgent";
import PlatformIntelligence from "./pages/PlatformIntelligence";
import AgentControlCenter from "./pages/AgentControlCenter";
import AnalyticsTracker from "./components/AnalyticsTracker";
import VerifyGATags from "./pages/VerifyGATags";
import SellerEarnings from "./pages/SellerEarnings";
import AdminPayouts from "./pages/AdminPayouts";
import PayPalE2ETest from "./pages/PayPalE2ETest";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <LanguageProvider>
        <AuthProvider>
          <CartProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AnalyticsTracker />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/marketplace" element={<Catalog />} />
              <Route path="/pay" element={<Checkout />} />
              <Route path="/dashboard" element={<UserDashboard />} />
              <Route path="/seller/earnings" element={
                <ProtectedRoute requiredRole="seller" redirectTo="/login">
                  <SellerEarnings />
                </ProtectedRoute>
              } />
              <Route path="/admin/payouts" element={
                <ProtectedRoute requiredRole="admin" redirectTo="/admin-login">
                  <AdminPayouts />
                </ProtectedRoute>
              } />
              <Route path="/admin/paypal-e2e" element={
                <ProtectedRoute requiredRole="admin" redirectTo="/admin-login">
                  <PayPalE2ETest />
                </ProtectedRoute>
              } />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/stores" element={<Stores />} />
              <Route path="/business-types" element={<BusinessTypes />} />
              <Route path="/deals" element={<Deals />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/seller/register" element={<SellerRegister />} />
              <Route path="/order-confirmation" element={<OrderConfirmation />} />
              <Route path="/tracking" element={<Tracking />} />
              <Route path="/admin-login" element={<AdminLogin />} />
              <Route path="/super-admin-login" element={<SuperAdminLogin />} />
              <Route path="/staff-login" element={<StaffLogin />} />
              <Route path="/distributor-login" element={<DistributorLogin />} />
              <Route path="/supervisor-login" element={<SupervisorLogin />} />
              <Route path="/service-provider-login" element={<ServiceProviderLogin />} />
              <Route path="/warehouse-login" element={<WarehouseLogin />} />
              <Route path="/services" element={<Services />} />
              <Route path="/service/:id" element={<ServiceDetail />} />
              <Route path="/service-provider/register" element={<ServiceProviderRegister />} />
              <Route path="/driver/register" element={<DriverRegister />} />
              <Route path="/driver/login" element={<DriverLogin />} />
              <Route path="/admin" element={
                <ProtectedRoute requiredRole="admin" redirectTo="/admin-login">
                  <Admin />
                </ProtectedRoute>
              } />
              <Route path="/super-admin" element={
                <ProtectedRoute requiredRole="super_admin" redirectTo="/super-admin-login">
                  <SuperAdminPanel />
                </ProtectedRoute>
              } />
              <Route path="/staff" element={
                <ProtectedRoute requiredRole="staff" redirectTo="/staff-login">
                  <StaffPanel />
                </ProtectedRoute>
              } />
              <Route path="/staff/add-product" element={
                <ProtectedRoute requiredRole="staff" redirectTo="/staff-login">
                  <StaffAddProduct />
                </ProtectedRoute>
              } />
              <Route path="/warehouse" element={
                <ProtectedRoute requiredRole="staff" redirectTo="/warehouse-login">
                  <WarehouseDashboard />
                </ProtectedRoute>
              } />
              <Route path="/supplier" element={
                <ProtectedRoute requiredRole="supplier" redirectTo="/distributor-login">
                  <SupplierPanel />
                </ProtectedRoute>
              } />
              <Route path="/supervisor" element={
                <ProtectedRoute requiredRole="supervisor" redirectTo="/supervisor-login">
                  <SupervisorPanel />
                </ProtectedRoute>
              } />
              <Route path="/seller/dashboard" element={
                <ProtectedRoute requiredRole="seller" redirectTo="/login">
                  <SellerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/driver/dashboard" element={
                <ProtectedRoute requiredRole="driver" redirectTo="/login">
                  <DriverDashboard />
                </ProtectedRoute>
              } />
              <Route path="/service-provider/dashboard" element={
                <ProtectedRoute requiredRole="service_provider" redirectTo="/service-provider-login">
                  <ServiceProviderDashboard />
                </ProtectedRoute>
              } />
              <Route path="/messages" element={<Messages />} />
              <Route path="/ai-agent" element={
                <ProtectedRoute requiredRole="staff" redirectTo="/staff-login">
                  <AIProductAgent />
                </ProtectedRoute>
              } />
              <Route path="/platform-intelligence" element={
                <ProtectedRoute requiredRole="admin" redirectTo="/admin-login">
                  <PlatformIntelligence />
                </ProtectedRoute>
              } />
              <Route path="/agent-control" element={
                <ProtectedRoute requiredRole="admin" redirectTo="/admin-login">
                  <AgentControlCenter />
                </ProtectedRoute>
              } />
              <Route path="/dashboard" element={<UserDashboard />} />
              <Route path="/verify-ga" element={
                <ProtectedRoute requiredRole="admin" redirectTo="/admin-login">
                  <VerifyGATags />
                </ProtectedRoute>
              } />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <Chatbot />
            <FloatingQR />
            <CookieConsent />
          </BrowserRouter>
          </CartProvider>
        </AuthProvider>
      </LanguageProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
