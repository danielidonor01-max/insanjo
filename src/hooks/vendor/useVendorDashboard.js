
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { getVendorDashboardData } from "../../services/vendor/dashboardService";

const INITIAL_DASHBOARD = {
  profile: null,
  business: null,
  products: [],
  sales: [],
  notifications: 0,
};

function getDashboardError(errors = []) {
  if (!errors.length) return "";

  if (errors.length === 5) {
    return "We couldn't load your dashboard. Please check your connection and try again.";
  }

  return "Some dashboard information couldn't be loaded. Refresh to try again.";
}

export function useVendorDashboard(userId) {
  const [dashboard, setDashboard] = useState(INITIAL_DASHBOARD);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const requestId = useRef(0);

  const loadDashboard = useCallback(
    async ({ refresh = false } = {}) => {
      const currentRequestId = ++requestId.current;

      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const result = await getVendorDashboardData(userId);

        console.log("Dashboard result:", result);

        // Ignore outdated requests.
        if (currentRequestId !== requestId.current) {
          return;
        }

        setDashboard({
          profile: result.profile,
          business: result.business,
          products: result.products,
          sales: result.sales,
          notifications: result.notifications,
        });

        setError(getDashboardError(result.errors));
      } catch (err) {
        if (currentRequestId !== requestId.current) {
          return;
        }

        setError(
          err?.userMessage ||
            err?.message ||
            "Something went wrong while loading your dashboard."
        );
      } finally {
        if (currentRequestId === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [userId]
  );

  useEffect(() => {
    loadDashboard();

    return () => {
      // Invalidate any request still in progress.
      requestId.current += 1;
    };
  }, [loadDashboard]);

  const refresh = useCallback(() => {
    return loadDashboard({ refresh: true });
  }, [loadDashboard]);

  return {
    dashboard,
    loading,
    refreshing,
    error,
    refresh,
    reload: loadDashboard,
  };
}

export default useVendorDashboard;
