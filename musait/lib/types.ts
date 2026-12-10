export type Session = {
  accountId: string;
  email: string;
  businessId: string;
  businessName: string;
  slug: string;
  autoConfirm: boolean;
};

export type Business = {
  id: string;
  accountId: string;
  name: string;
  slug: string;
  tagline: string;
  about: string;
  phone: string;
  address: string;
  slotMinutes: number;
  autoConfirm: boolean;
  isDemo: boolean;
};

export type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  priceLabel: string;
  active: boolean;
  sortOrder: number;
};

export type HoursRow = { weekday: number; start: number; end: number };

export type Booking = {
  id: string;
  serviceName: string;
  guestName: string;
  guestPhone: string;
  guestNote: string;
  startsAt: Date;
  endsAt: Date;
  status: "pending" | "confirmed" | "cancelled" | "done";
};

export type ManagedBooking = Booking & {
  businessName: string;
  slug: string;
  isDemo: boolean;
};
