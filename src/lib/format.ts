export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function formatAddress(address: {
  street1: string;
  city: string;
  state: string;
  zip: string;
}) {
  return `${address.street1}, ${address.city}, ${address.state} ${address.zip}`;
}

export function formatCount(value: number, label: string) {
  return `${value} ${label}${value === 1 ? "" : "s"}`;
}
