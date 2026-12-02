declare module 'react-native-razorpay' {
  export type Receipt = {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  };
  const checkout: {
    open(options: {
      key: string; order_id: string; amount: number; currency: string; name: string;
      description: string; prefill: { name: string; email: string; contact?: string };
      theme: { color: string };
    }): Promise<Receipt>;
  };
  export default checkout;
}
