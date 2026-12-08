import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { setFavorite } from "../../hooks/useFavorites";
import { cn } from "../../utils/cn";

/**
 * Heart toggle for a product or store, saved to the customer's account.
 * Signed-out visitors (and vendors) are sent to customer log in first, then
 * brought back here. `initial` is the server's `isFavorited` flag.
 */
export default function FavoriteButton({ type, id, initial = false, name, size = "md", className, onChange }) {
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [saved, setSaved] = useState(Boolean(initial));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => setSaved(Boolean(initial)), [initial]);

  const toggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!id || busy) return;
    if (!isAuthenticated || role !== "customer") {
      const next = `${location.pathname}${location.search}`;
      navigate(`/customer/login?next=${encodeURIComponent(next)}`, {
        state: { notice: "Log in as a customer to save favorites." },
      });
      return;
    }
    const target = !saved;
    setSaved(target);
    setBusy(true);
    setFailed(false);
    const ok = await setFavorite(type, id, target);
    if (!ok) {
      setSaved(!target);
      setFailed(true);
    } else {
      onChange?.(target);
    }
    setBusy(false);
  };

  const label = `${saved ? "Remove" : "Save"} ${name || (type === "store" ? "store" : "item")} ${saved ? "from" : "to"} favorites`;
  const iconSize = size === "sm" ? 14 : 18;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={label}
      title={failed ? "Couldn't update favorites. Try again." : label}
      disabled={busy}
      className={cn(
        "grid shrink-0 place-items-center rounded-full border transition-colors disabled:cursor-wait",
        size === "sm" ? "h-8 w-8" : "h-10 w-10",
        saved
          ? "border-red-500/30 bg-red-500/10 text-red-500"
          : "border-line bg-surface/90 text-muted backdrop-blur hover:text-red-500",
        failed && "ring-2 ring-red-500/40",
        className,
      )}
    >
      <Heart size={iconSize} className={saved ? "fill-current" : ""} aria-hidden="true" />
    </button>
  );
}
