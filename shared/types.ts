// how someone can pay. Bachs has two: a card in dollars, or a bank transfer in naira
export type Method = "polar" | "bachs_card" | "bachs_transfer";

export interface Payment {
  provider: "polar" | "bachs";
  id: string;
}

export interface MethodOption {
  id: Method;
  price: string;
}

export interface Config {
  price: string;
  publicKey: string;
  methods: MethodOption[];
  supportEmail: string;
}
