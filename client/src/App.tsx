import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import {
  FarmerDashboardLayout,
  BuyerDashboardLayout,
  AdminDashboardLayout,
  RoleAwareLayout,
} from './components/layout/RoleDashboardLayouts';
import { ChatBot } from './components/ai/ChatBot';
import { ProtectedRoute } from './components/common/ProtectedRoute';

import { Home } from './pages/public/Home';
import { About, HowItWorks, Contact, Privacy, Terms } from './pages/public/InfoPages';
import { Login } from './pages/auth/Login';
import { FarmerRegister } from './pages/auth/FarmerRegister';
import { BuyerRegister } from './pages/auth/BuyerRegister';
import { LanguageSelect } from './pages/auth/LanguageSelect';
import { ProfileSettings } from './pages/auth/ProfileSettings';
import { FarmerDashboard } from './pages/farmer/FarmerDashboard';
import { CreateListing } from './pages/farmer/CreateListing';
import { ListingDetail } from './pages/farmer/ListingDetail';
import { FarmerRewards } from './pages/farmer/FarmerRewards';
import { BuyerDashboard } from './pages/buyer/BuyerDashboard';
import { Marketplace } from './pages/buyer/Marketplace';
import { ProductDetail } from './pages/buyer/ProductDetail';
import { BuyerWallet } from './pages/buyer/BuyerWallet';
import { MarketDashboard } from './pages/market/MarketDashboard';
import { MarketIntelligence } from './pages/market/MarketIntelligence';
import { TransactionHistory } from './pages/transactions/TransactionHistory';
import { EquipmentShop } from './pages/equipment/EquipmentShop';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminEquipmentManage } from './pages/admin/AdminEquipmentManage';
import { InvoicesAndPayments } from './pages/invoices/InvoicesAndPayments';
import { AdminTransactionReports } from './pages/admin/AdminTransactionReports';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <SocketProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Standalone Pages */}
                <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
                <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
                <Route path="/how-it-works" element={<PublicLayout><HowItWorks /></PublicLayout>} />
                <Route path="/privacy" element={<PublicLayout><Privacy /></PublicLayout>} />
                <Route path="/terms" element={<PublicLayout><Terms /></PublicLayout>} />
                <Route path="/login" element={<PublicLayout><Login /></PublicLayout>} />
                <Route path="/register/farmer" element={<PublicLayout><FarmerRegister /></PublicLayout>} />
                <Route path="/register/buyer" element={<PublicLayout><BuyerRegister /></PublicLayout>} />

                {/* Role-Aware Shared Pages (stay inside persistent sidebar when logged in) */}
                <Route path="/language" element={<RoleAwareLayout><LanguageSelect /></RoleAwareLayout>} />
                <Route path="/contact" element={<RoleAwareLayout><Contact /></RoleAwareLayout>} />
                <Route path="/buyer/marketplace" element={<RoleAwareLayout><Marketplace /></RoleAwareLayout>} />
                <Route path="/buyer/marketplace/:id" element={<RoleAwareLayout><ProductDetail /></RoleAwareLayout>} />
                <Route path="/market" element={<RoleAwareLayout><MarketDashboard /></RoleAwareLayout>} />
                <Route path="/equipment" element={<RoleAwareLayout><EquipmentShop /></RoleAwareLayout>} />
                <Route
                  path="/transactions"
                  element={
                    <ProtectedRoute roles={['farmer', 'buyer', 'admin']}>
                      <RoleAwareLayout><TransactionHistory /></RoleAwareLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute roles={['farmer', 'buyer', 'admin']}>
                      <RoleAwareLayout><ProfileSettings /></RoleAwareLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Persistent Farmer Portal Nested Routes */}
                <Route
                  path="/farmer"
                  element={
                    <ProtectedRoute roles={['farmer']}>
                      <FarmerDashboardLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<FarmerDashboard />} />
                  <Route path="listings/new" element={<CreateListing />} />
                  <Route path="listings/:id" element={<ListingDetail />} />
                  <Route path="rewards" element={<FarmerRewards />} />
                  <Route path="transactions" element={<TransactionHistory />} />
                  <Route path="sales" element={<InvoicesAndPayments />} />
                  <Route path="marketplace" element={<Marketplace />} />
                  <Route path="marketplace/:id" element={<ProductDetail />} />
                  <Route path="market" element={<MarketDashboard />} />
                  <Route path="market-intelligence" element={<MarketIntelligence />} />
                  <Route path="equipment" element={<EquipmentShop />} />
                  <Route path="profile" element={<ProfileSettings />} />
                  <Route path="support" element={<Contact />} />
                </Route>

                {/* Persistent Buyer Portal Nested Routes */}
                <Route
                  path="/buyer"
                  element={
                    <ProtectedRoute roles={['buyer']}>
                      <BuyerDashboardLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<BuyerDashboard />} />
                  <Route path="wallet" element={<BuyerWallet />} />
                  <Route path="transactions" element={<TransactionHistory />} />
                  <Route path="invoices" element={<InvoicesAndPayments />} />
                  <Route path="market" element={<MarketDashboard />} />
                  <Route path="market-intelligence" element={<MarketIntelligence />} />
                  <Route path="equipment" element={<EquipmentShop />} />
                  <Route path="profile" element={<ProfileSettings />} />
                  <Route path="support" element={<Contact />} />
                </Route>

                {/* Persistent Admin Portal Nested Routes */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute roles={['admin']}>
                      <AdminDashboardLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="transactions" element={<TransactionHistory />} />
                  <Route path="invoices" element={<InvoicesAndPayments />} />
                  <Route path="reports" element={<AdminTransactionReports />} />
                  <Route path="marketplace" element={<Marketplace />} />
                  <Route path="marketplace/:id" element={<ProductDetail />} />
                  <Route path="market" element={<MarketDashboard />} />
                  <Route path="market-intelligence" element={<MarketIntelligence />} />
                  <Route path="equipment-manage" element={<AdminEquipmentManage />} />
                  <Route path="profile" element={<ProfileSettings />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>

              <ChatBot />
              <Toaster position="top-right" />
            </BrowserRouter>
          </SocketProvider>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
