
import { useMemo, useCallback } from "react";
import { CircleAlert } from "lucide-react";

import { useAuthContext } from "../../context/AuthContext";
import useVendorDashboard from "../../hooks/vendor/useVendorDashboard";
import useCurrency from "../../hooks/useCurrency";

import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";
import DashboardSkeleton from "../../components/vendor/dashboard/DashboardSkeleton";
import SalesMetricsCarousel from "../../components/vendor/dashboard/SalesMetricsCarousel";
import BusinessProfileAside from "../../components/vendor/dashboard/BusinessProfileAside";
import QuickActions from "../../components/vendor/dashboard/QuickActions";
import RecentSales from "../../components/vendor/dashboard/RecentSales";

import { calculateSalesAnalytics } from "../../utils/vendor/salesAnalytics";
import { isBusinessProfileComplete } from "../../utils/vendor/businessProfile";
import { getCurrencyCode } from "../../utils/vendor/currency";
import StatBannerSection from "../../components/vendor/dashboard/StatBannerSection";
import SalesChartSection from "../../components/vendor/dashboard/SalesChartSection";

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
      <CircleAlert size={18} className="mt-0.5 shrink-0 text-muted" />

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
    user?.userId ??
    user?.id ??
    user?.user_id ??
    null;

  const {
    dashboard,
    loading,
    error,
    refresh,
  } = useVendorDashboard(userId);

  const firstName = useMemo(
    () => getUserName(user, dashboard.profile),
    [user, dashboard.profile]
  );

  const businessProfile = useMemo(
    () => ({
      ...user,
      ...dashboard.profile,
      ...dashboard.business,
    }),
    [user, dashboard.profile, dashboard.business]
  );

  const profileDetails =
    businessProfile.businessProfile ?? businessProfile;

  const isComplete = useMemo(
    () => isBusinessProfileComplete(profileDetails),
    [profileDetails]
  );

  const baseCurrency = getCurrencyCode(
    dashboard.business?.businessProfile?.base_currency
  );

  const { displayCurrency } = useCurrency(baseCurrency);

  const currency = displayCurrency || baseCurrency || "NGN";

  const analytics = useMemo(
    () => calculateSalesAnalytics(dashboard.sales),
    [dashboard.sales]
  );

  const handleRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="min-h-screen bg-surface">
      <DashboardHeader
        firstName={firstName}
        notificationCount={dashboard.notifications}
      />

      <main className="mx-auto max-w-360 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <DashboardError
          message={error}
          onRetry={handleRefresh}
        />

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <div className="grid grid-cols-1 items-start gap-6  xl:gap-8">

            {/* Main dashboard */}

            <StatBannerSection dashboard={dashboard} />

            <SalesChartSection
              sales={dashboard.sales ?? []}
              currency={currency}
              baseCurrency={baseCurrency}
            />


            {/* <SalesMetricsCarousel
              analytics={analytics}
              currency={currency}
              baseCurrency={baseCurrency}
            /> */}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,0.7fr)]">

              <RecentSales
                sales={dashboard.sales}
                currency={currency}
                baseCurrency={baseCurrency}
              /><QuickActions isComplete={isComplete} />
            </div>

            <footer className="flex flex-col justify-between gap-2 border-t border-line pt-5 text-xs text-muted sm:flex-row">
              <span>Insanjo Vendor Workspace</span>
              <span>Manage your business in one place.</span>
            </footer>
          </div>




        )}
      </main>
    </div>
  );
}
