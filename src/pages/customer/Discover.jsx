import { Loader2 } from "lucide-react";
import FindStores from "../FindStores";
import FindItems from "../FindItems";
import { useCustomerLocation } from "../../context/CustomerLocationContext";

/* Dashboard hosts for the store map and item search: both search around the
   customer's chosen location (changeable from the location modal). */

function WaitForLocation({ children }) {
  const { location, ready } = useCustomerLocation();
  if (!ready || !location) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <Loader2 size={30} className="animate-spin text-accent" strokeWidth={1.5} />
        <p className="mt-3 text-sm text-muted">Finding you…</p>
      </div>
    );
  }
  return children(location);
}

export function CustomerStores() {
  const { openLocationPicker } = useCustomerLocation();
  return (
    <WaitForLocation>
      {(location) => (
        <FindStores isCustomerProtected embedded origin={location} originLabel={location.label} onChangeLocation={openLocationPicker} />
      )}
    </WaitForLocation>
  );
}

export function CustomerItems() {
  const { openLocationPicker } = useCustomerLocation();
  return (
    <WaitForLocation>
      {(location) => (
        <FindItems embedded origin={location} originLabel={location.label} onChangeLocation={openLocationPicker} />
      )}
    </WaitForLocation>
  );
}
