export interface CreateOrderPaymentDTO {
  eventId: string;
  quantity: number;
  ticketTypeIndex: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
}

export interface OrderPaymentResponse {
  success: boolean;
  data: {
    orderId: string;
    paymentLink: any;
  };
}
