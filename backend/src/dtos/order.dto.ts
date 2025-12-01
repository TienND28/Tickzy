import { IsString, IsInt, IsEmail, IsOptional, Min, IsNotEmpty, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateOrderDto {
  @IsString()
  @IsNotEmpty({ message: 'Event ID is required' })
  eventId!: string;

  @IsInt({ message: 'Quantity must be an integer' })
  @Min(1, { message: 'Quantity must be at least 1' })
  @Transform(({ value }) => parseInt(value))
  quantity!: number;

  @IsInt({ message: 'Ticket type index must be an integer' })
  @Min(0, { message: 'Ticket type index must be non-negative' })
  @Transform(({ value }) => parseInt(value))
  ticketTypeIndex!: number;

  @IsString()
  @IsNotEmpty({ message: 'Buyer name is required' })
  buyerName!: string;

  @IsEmail({}, { message: 'Invalid email format' })
  @IsNotEmpty({ message: 'Buyer email is required' })
  buyerEmail!: string;

  @IsString()
  @IsNotEmpty({ message: 'Buyer phone is required' })
  @Matches(/^[0-9]{9,11}$/, { message: 'Phone must be 9-11 digits' })
  @Transform(({ value }) => value?.replace(/\s/g, ''))
  buyerPhone!: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

// Giữ nguyên các interface khác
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
