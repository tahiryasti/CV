export type Session = {
  accountId: string;
  email: string;
  name: string;
};

export type Line = {
  label: string;
  amountKurus: number;
};

export type Quote = {
  id: string;
  publicId: string;
  title: string;
  clientName: string;
  note: string;
  validUntil: string | null;
  status: "sent" | "accepted" | "declined";
  acceptedName: string;
  acceptedAt: Date | null;
  createdAt: Date;
  ownerName: string;
  lines: Line[];
};
