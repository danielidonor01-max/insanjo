export const BUSINESS_PROFILE_FIELDS = [
  "businessName",
  "businessEmail",
  "businessPhone",
  "businessAddress",
  "openingTime",
  "closingTime",
];

function hasValue(value) {
  return typeof value === "string" ? value.trim().length > 0 : Boolean(value);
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

  return Math.round((completed / BUSINESS_PROFILE_FIELDS.length) * 100);
}

export function isBusinessProfileComplete(user) {
  console.log("received", user);
  if (!user) return false;

  return BUSINESS_PROFILE_FIELDS.every((field) => hasValue(user[field]));
}
