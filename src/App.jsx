
import React from "react";
import { Routes, Route } from "react-router-dom";
import ProductDetails from "./pages/vendor/ProductDetails";
import BusinessProfile from "./pages/vendor/BusinessProfile";
import DeleteAccount from "./pages/vendor/DeleteAccount";
import Support from "./pages/vendor/Support";
import TrackSupport from "./pages/vendor/TrackSupport";

import Home from "./pages/Home";
import TransactionDetails from "./pages/vendor/TransactionDetails";
import Receipt from "./pages/vendor/Receipt";
import ReturnSales from "./pages/vendor/ReturnSales";
import Notifications from "./pages/vendor/Notifications";
import NotificationSettings from "./pages/vendor/NotificationSettings";


import Sales from "./pages/vendor/Sales";
import NewSale from "./pages/vendor/NewSale";
import CustomerReactivateAccount from "./pages/customer/CustomerReactivateAccount";
import CustomerResetPassword from "./pages/CustomerResetPassword";
import VendorResetPassword from "./pages/VendorResetPassword";
import Settings from "./pages/vendor/Settings";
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
import FindItems from "./pages/FindItems";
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
import Activity from "./pages/vendor/Activity";

import ProtectedRoute from "./components/ProtectedRoute";
import VendorLayout from "./components/vendor/VendorLayout";

// Customer web auth
import GuestRoute from "./components/auth/GuestRoute";
import AccountType from "./pages/auth/AccountType";
import CustomerGetStarted from "./pages/customer/GetStarted";
import CustomerLogin from "./pages/customer/Login";
import CustomerSignup from "./pages/customer/Signup";
import CustomerForgotPassword from "./pages/customer/ForgotPassword";
import CustomerResetPasswordForm from "./pages/customer/ResetPassword";
import CustomerHome from "./pages/customer/Home";
import CustomerLayout from "./components/customer/CustomerLayout";
import { CustomerItems, CustomerStores } from "./pages/customer/Discover";
import CustomerFavorites from "./pages/customer/Favorites";
import CustomerSettings from "./pages/customer/Settings";
import CustomerSupport from "./pages/customer/Support";
import VendorGetStarted from "./pages/vendor/GetStarted";
import CusStore from "./pages/customer/Store";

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
        <Route path="/items" element={<FindItems />} />
        <Route path="/download" element={<Download />} />

        <Route path="/auth.html" element={<VendorSignup />} />
        <Route path="/signup" element={<VendorSignup />} />
        <Route path="/login" element={<Login />} />

        <Route path="/device-approval" element={<DeviceApproval />} />

        {/* Guest authentication routes */}
        <Route element={<GuestRoute role="customer" />}>
          <Route path="/get-started" element={<AccountType />} />
          <Route path="/vendor/get-started" element={<VendorGetStarted />} />
          <Route path="/customer" element={<CustomerGetStarted />} />
          <Route path="/customer/login" element={<CustomerLogin />} />
          <Route path="/customer/signup" element={<CustomerSignup />} />
          <Route
            path="/customer/forgot-password"
            element={<CustomerForgotPassword />}
          />
          <Route
            path="/customer/reactivate-account"
            element={<CustomerReactivateAccount />}
          />
        </Route>

        {/* Customer routes */}
        <Route
          path="/customer/reset-password"
          element={<CustomerResetPasswordForm />}
        />

        {/* Customer dashboard (signed-in customers) */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute role="customer">
              <CustomerLayout />
            </ProtectedRoute>
          }
        >
          <Route path="home" element={<CustomerHome />} />
          <Route path="stores" element={<CustomerStores />} />
          <Route path="items" element={<CustomerItems />} />
          <Route path="favorites" element={<CustomerFavorites />} />
          <Route path="settings" element={<CustomerSettings />} />
          <Route path="support" element={<CustomerSupport />} />
          <Route path="storeDetails/:storeId" element={<CusStore />} />

        </Route>

        {/* Referral and invitation routes */}
        <Route path="/auth/cus" element={<CustomerReferral />} />
        <Route path="/auth/ven" element={<VendorReferral />} />
        <Route path="/invite" element={<InviteVendors />} />

        {/* Password management */}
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

        {/* Legal pages */}
        <Route
          path="/legal/account-deletion"
          element={<AccountDeletion />}
        />
        <Route
          path="/legal/terms-and-privacy"
          element={<TermsAndPrivacy />}
        />

        {/* Protected vendor workspace */}
        <Route
          path="/vendor"
          element={
            <ProtectedRoute>
              <VendorLayout />
            </ProtectedRoute>
          }

        >
          <Route path="activity" element={<Activity />} />
          <Route path="returns" element={<ReturnSales />} />
          <Route path="dashboard" element={<VendorHome />} />

          <Route path="sales" element={<Sales />} />
          <Route path="sales/new" element={<NewSale />} />
          <Route
            path="sales/:saleId"
            element={<TransactionDetails documentType="sale" />}
          />
          <Route path="notifications" element={<Notifications />} />
          <Route
            path="returns/:returnId"
            element={<TransactionDetails documentType="return" />}
          />
          <Route path="receipt" element={<Receipt />} />

          <Route path="products" element={<VendorInventory />} />
          <Route path="products/add" element={<AddNewItem />} />
          <Route path="products/share" element={<ShareInventory />} />
          <Route path="products/:productPublicId" element={<ProductDetails />} />
          <Route path="settings" element={<Settings />} />

          <Route path="business-profile" element={<BusinessProfile />} />
          <Route path="support" element={<Support />} />
          <Route path="settings/delete-account" element={<DeleteAccount />} />
          <Route path="support/track" element={<TrackSupport />} />
          <Route path="notifications/settings" element={<NotificationSettings />} />
        </Route>

        {/* Public store and product pages */}
        <Route path="/store/:storeId" element={<PublicStore />} />
        <Route path="/product/:productId" element={<ViewProduct />} />


        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
};

export default App;
