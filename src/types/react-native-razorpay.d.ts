declare module 'react-native-razorpay' {
  type RazorpayOptions = {
    key: string;
    amount: string | number;
    currency: string;
    name: string;
    description?: string;
    image?: string;
    order_id: string;
    prefill?: {
      name?: string | null;
      email?: string | null;
      contact?: string | null;
      vpa?: string | null;
    };
    theme?: { color?: string };
    method?: Record<string, boolean>;
  };

  type RazorpaySuccess = {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    razorpay_vpa?: string;
  };

  const RazorpayCheckout: {
    open(options: RazorpayOptions): Promise<RazorpaySuccess>;
  };

  export default RazorpayCheckout;
}
