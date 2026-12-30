import { Link } from "react-router-dom";
import { useTheme } from "../hooks/useTheme";
import { divIcon } from "leaflet";

/** Insanjo icon mark (official asset). */
export function InsanjoMark({ size = 32, className = "" }) {
  return (
    <img
      src="/insanjo-icon.svg"
      alt=""
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    />
  );
}

/** Full Insanjo wordmark + mark (official asset). */
export default function Logo({ className = "", height = 28, deactivateLink = false }) {
  const { isDark } = useTheme();

  if (deactivateLink)
    return (
      <div className={`inline-flex items-center ${className}`}>   <img
        src={isDark ? "/insanjo-logo.svg" : "/insanjo-logo.svg"}
        alt="Insanjo"
        height={height}
        style={{ height  , filter: isDark? "brightness(200%)":""}}
        className="w-auto"
      /></div>)
  return (
    <Link
      to="/"
      className={`inline-flex items-center ${className}`}
      aria-label="Insanjo home"
    >
      <img
        src={isDark ? "/insanjo-logo.svg" : "/insanjo-logo.svg"}
        alt="Insanjo"
        height={height}
        style={{ height  , filter: isDark? "brightness(200%)":""}}
        className="w-auto"
      />
    </Link>
  );
}