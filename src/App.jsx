
import React from "react";
import { Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import CustomerReactivateAccount from './pages/customer/CustomerReactivateAccount';
import CustomerResetPassword from "./pages/CustomerResetPassword";
import VendorResetPassword from "./pages/VendorResetPassword";
import VendorForgotpassword from "./pages/vendor/Forgotpassword";
import ReactivateAccount from "./pages/vendor/ReactivateAccount";
import AccountDeletion from "./pages/AccountDeletion";
import TermsAndPrivacy from "./pages/TermsAndPrivacy";
import PublicStore from "./pages/PublicStore";
import ViewProduct from "./pages/ViewProduct";
import Analytics from "./components/Analytics";
import HashScrollHandler from "./components/HashScrollHandler";
import CustomerSetPassword from "./pages/CustomerSetPassword";
import VendorSetPassword from "./pages/VendorSetPassword";
import Newtest from "./pages/newtest";
import FindStores from "./pages/FindStores";
import Download from "./pages/Download";
import VendorSignup from "./pages/VendorSignup";
import InviteVendors from "./pages/InviteVendors";
import Login from "./pages/Login";
import CustomerReferral from "./pages/CustomerReferral";
import VendorReferral from "./pages/VendorReferral";
import DeviceApproval from "./pages/vendor/DeviceApproval";

import VendorHome from "./pages/vendor/VendorHome";
import VendorInventory from "./pages/vendor/VendorInventory";
import AddNewItem from "./pages/vendor/AddNewItem";
import ShareInventory from "./pages/vendor/ShareInventory";

import ProtectedRoute from "./components/ProtectedRoute";

// Customer web auth (mirrors the mobile app)
import GuestRoute from "./components/auth/GuestRoute";
import AccountType from "./pages/auth/AccountType";
import CustomerGetStarted from "./pages/customer/GetStarted";
import CustomerLogin from "./pages/customer/Login";
import CustomerSignup from "./pages/customer/Signup";
import CustomerForgotPassword from "./pages/customer/ForgotPassword";
import CustomerResetPasswordForm from "./pages/customer/ResetPassword";
import CustomerHome from "./pages/customer/Home";
import VendorGetStarted from "./pages/vendor/GetStarted";

const App = () => {
  return (
    <>
      <Analytics />
      <HashScrollHandler />

      <Routes>
        {/* Public pages */}
        <Route path="/" element={<Home />} />
        <Route path="/test" element={<Newtest />} />
        <Route path="/stores" element={<FindStores />} />
        <Route path="/download" element={<Download />} />

        <Route path="/auth.html" element={<VendorSignup />} />
        <Route path="/signup" element={<VendorSignup />} />
        <Route path="/login" element={<Login />} />

        <Route path="/device-approval" element={<DeviceApproval />} />

        {/* Customer web auth: guests only (signed-in customers go home) */}
        <Route element={<GuestRoute role="customer" />}>
          <Route path="/get-started" element={<AccountType />} />
          <Route path="/vendor/get-started" element={<VendorGetStarted />} />
          <Route path="/customer" element={<CustomerGetStarted />} />
          <Route path="/customer/login" element={<CustomerLogin />} />
          <Route path="/customer/signup" element={<CustomerSignup />} />
          <Route path="/customer/forgot-password" element={<CustomerForgotPassword />} />
          <Route
  path="/customer/reactivate-account"
  element={<CustomerReactivateAccount />}
/>
        </Route>

        {/* Reached from the reset email, so it works signed in or not */}
        <Route path="/customer/reset-password" element={<CustomerResetPasswordForm />} />

        <Route
          path="/customer/home"
          element={
            <ProtectedRoute role="customer">
              <CustomerHome />
            </ProtectedRoute>
          }
        />

        <Route path="/auth/cus" element={<CustomerReferral />} />
        <Route path="/auth/ven" element={<VendorReferral />} />

        <Route path="/invite" element={<InviteVendors />} />

        <Route
          path="/customers/reset-password"
          element={<CustomerResetPassword />}
        />

        <Route
          path="/vendors/reset-password"
          element={<VendorResetPassword />}
        />

        <Route
          path="/reactivate-account"
          element={<ReactivateAccount />}
        />

        <Route
          path="/vendors/forgot-password"
          element={<VendorForgotpassword />}
        />

        <Route
          path="/customers/set-password"
          element={<CustomerSetPassword />}
        />

        <Route
          path="/vendors/set-password"
          element={<VendorSetPassword />}
        />

        <Route
          path="/legal/account-deletion"
          element={<AccountDeletion />}
        />

        <Route
          path="/legal/terms-and-privacy"
          element={<TermsAndPrivacy />}
        />

        {/* Protected vendor pages */}
        <Route
          path="/vendor/dashboard"
          element={
            <ProtectedRoute>
              <VendorHome />
            </ProtectedRoute>
          }
        />

        <Route
          path="/vendor/products"
          element={
            <ProtectedRoute>
              <VendorInventory />
            </ProtectedRoute>
          }
        />

        <Route
          path="/vendor/products/add"
          element={
            <ProtectedRoute>
              <AddNewItem />
            </ProtectedRoute>
          }
        />

        <Route
          path="/vendor/products/share"
          element={
            <ProtectedRoute>
              <ShareInventory />
            </ProtectedRoute>
          }
        />

        {/* Public store and product pages */}
        <Route path="/store/:storeId" element={<PublicStore />} />
        <Route path="/product/:productId" element={<ViewProduct />} />

        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
};

export default App;
