
import { useMemo, useCallback } from "react";
import { CircleAlert } from "lucide-react";

import { useAuthContext } from "../../context/AuthContext";
import useVendorDashboard from "../../hooks/vendor/useVendorDashboard";

import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";
import DashboardSkeleton from "../../components/vendor/dashboard/DashboardSkeleton";
import ProfileCompletionCard from "../../components/vendor/dashboard/ProfileCompletionCard";
import SalesMetricsCarousel from "../../components/vendor/dashboard/SalesMetricsCarousel";
import QuickActions from "../../components/vendor/dashboard/QuickActions";
import RecentSales from "../../components/vendor/dashboard/RecentSales";

import { calculateSalesAnalytics } from "../../utils/vendor/salesAnalytics";
import {
  getBusinessName,
  getProfileCompletion,
  isBusinessProfileComplete,
} from "../../utils/vendor/businessProfile";

import { getCurrencyCode } from "../../utils/vendor/currency";

function getUserName(...sources) {
  for (const user of sources) {
    const name =
      user?.firstName ||
      user?.first_name ||
      user?.firstname ||
      user?.name?.split(" ")?.[0] ||
      user?.fullName?.split(" ")?.[0] ||
      user?.full_name?.split(" ")?.[0];

    if (name) return name;
  }

  return "there";
}

function DashboardError({ message, onRetry }) {
  if (!message) return null;

  return (
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
      <CircleAlert
        size={18}
        className="mt-0.5 shrink-0 text-muted"
      />

      <p className="min-w-0 flex-1 text-sm text-ink">
        {message}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 text-sm font-medium text-accent hover:underline"
      >
        Retry
      </button>
    </div>
  );
}

export default function VendorHome() {
  const { user } = useAuthContext();

  const userId =
    user?._id ??
    user?.id ??
    user?.userId ??
    user?.user_id ??
    null;

  const {
    dashboard,
    loading,
    refreshing,
    error,
    refresh,
  } = useVendorDashboard(userId);

  const firstName = useMemo(
    () => getUserName(user, dashboard.profile),
    [user, dashboard.profile]
  );

  const businessName = useMemo(
    () => getBusinessName(dashboard.business),
    [dashboard.business]
  );


const businessProfile = useMemo(
  () => ({
    ...user,
    ...dashboard.profile,
    ...dashboard.business,
  }),
  [user, dashboard.profile, dashboard.business]
);

const profileCompletion = useMemo(
  () => getProfileCompletion(businessProfile),
  [businessProfile]
);

const isComplete = useMemo(
  () => isBusinessProfileComplete(businessProfile),
  [businessProfile]
);


  const currency = useMemo(
    () =>
      getCurrencyCode(
        dashboard.business?.currency,
        dashboard.business?.business?.currency,
        dashboard.profile?.currency
      ),
    [dashboard.business, dashboard.profile]
  );

  const analytics = useMemo(
    () => calculateSalesAnalytics(dashboard.sales),
    [dashboard.sales]
  );

  const handleRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="min-h-screen bg-canvas">
      <DashboardHeader
        firstName={firstName}
        notificationCount={dashboard.notifications}
      />

      <main className="mx-auto max-w-360 px-4 py-8 sm:px-6 lg:px-8">
        <DashboardError
          message={error}
          onRetry={handleRefresh}
        />

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* <ProfileCompletionCard
              percentage={profileCompletion}
            /> */}

            <SalesMetricsCarousel
              analytics={analytics}
              currency={currency}
            />

            <QuickActions
              isComplete={isComplete}
            />

            <RecentSales
              sales={dashboard.sales}
              currency={currency}
            />

            <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-line pt-5 text-xs text-muted sm:flex-row">
              <span>Insanjo Vendor Workspace</span>
              <span>Manage your business in one place.</span>
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
