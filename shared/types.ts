export interface Config {
  price: string;
  publicKey: string;
  // false until the payment keys are set
  canPay: boolean;
  supportEmail: string;
}
