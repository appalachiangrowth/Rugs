export type Message = {
  id: number;
  type: "contact" | "pickup" | "jewelry";
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  service: string | null;
  preferredDate: string | null;
  preferredTime: string | null;
  message: string | null;
  done: boolean;
  createdAt: string;
};
