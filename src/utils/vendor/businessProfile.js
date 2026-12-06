
export const BUSINESS_PROFILE_FIELDS = [
  "businessName",
  "businessEmail",
  "businessPhone",
  "businessAddress",
  "openingTime",
  "closingTime",
];

export const BUSINESS_PROFILE_LABELS = {
  businessName: "Business name",
  businessEmail: "Business email",
  businessPhone: "Phone number",
  businessAddress: "Business address",
  openingTime: "Opening time",
  closingTime: "Closing time",
};

function hasValue(value) {
  return typeof value === "string"
    ? value.trim().length > 0
    : Boolean(value);
}

export function getBusinessName(business) {
  return (
    business?.businessName ??
    business?.business_name ??
    business?.storeName ??
    business?.store_name ??
    business?.name ??
    business?.business?.name ??
    null
  );
}

export function getProfileCompletion(user) {
  if (!user) return 0;

  const completed = BUSINESS_PROFILE_FIELDS.filter((field) =>
    hasValue(user[field]),
  ).length;

  return Math.round(
    (completed / BUSINESS_PROFILE_FIELDS.length) * 100,
  );
}

export function getMissingProfileFields(user) {
  return BUSINESS_PROFILE_FIELDS.filter(
    (field) => !hasValue(user?.[field]),
  );
}

export function isBusinessProfileComplete(user) {
  return getProfileCompletion(user) === 100;
}
