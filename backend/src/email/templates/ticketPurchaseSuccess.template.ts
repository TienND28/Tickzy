export function createTicketPurchaseSuccessTemplate(params: {
    buyerName: string;
    eventName: string;
    ticketTypeName: string;
    quantity: number;
    ticketPrice: number;
    totalAmount: number;
    ticketCode: string;
    eventStartTime?: Date;
    eventEndTime?: Date;
    venueName?: string;
    orderCode?: string;
    purchasedAt?: Date;
    currency?: string;
}) {
    const {
        buyerName,
        eventName,
        ticketTypeName,
        quantity,
        ticketPrice,
        totalAmount,
        ticketCode,
        eventStartTime,
        eventEndTime,
        venueName,
        orderCode,
        purchasedAt,
        currency = "VND",
    } = params;

    const formatAmount = (v: number) => v.toLocaleString("en-US");
    const formatDateTime = (date?: Date) => {
        if (!date) return "N/A";
        return new Date(date).toLocaleString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const purchaseTime = purchasedAt
        ? formatDateTime(purchasedAt)
        : formatDateTime(new Date());

    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">🎉 Ticket Purchase Confirmed!</h1>
      </div>

      <!-- Main Content -->
      <div style="background-color: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
          Hello <strong>${buyerName}</strong>,
        </p>

        <p style="font-size: 16px; color: #333; margin-bottom: 30px;">
          Thank you for your purchase! Your ticket has been confirmed. Here are your ticket details:
        </p>

        <!-- Event Details Card -->
        <div style="background-color: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin-bottom: 25px; border-radius: 5px;">
          <h2 style="color: #667eea; margin-top: 0; margin-bottom: 15px; font-size: 20px;">📅 Event Details</h2>
          
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600; width: 40%;">Event Name:</td>
              <td style="padding: 8px 0; color: #333;"><strong>${eventName}</strong></td>
            </tr>
            ${eventStartTime
            ? `
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600;">Start Time:</td>
              <td style="padding: 8px 0; color: #333;">${formatDateTime(eventStartTime)}</td>
            </tr>
            `
            : ""
        }
            ${eventEndTime
            ? `
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600;">End Time:</td>
              <td style="padding: 8px 0; color: #333;">${formatDateTime(eventEndTime)}</td>
            </tr>
            `
            : ""
        }
            ${venueName
            ? `
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600;">Venue:</td>
              <td style="padding: 8px 0; color: #333;">${venueName}</td>
            </tr>
            `
            : ""
        }
          </table>
        </div>

        <!-- Ticket Details Card -->
        <div style="background-color: #f8f9fa; border-left: 4px solid #764ba2; padding: 20px; margin-bottom: 25px; border-radius: 5px;">
          <h2 style="color: #764ba2; margin-top: 0; margin-bottom: 15px; font-size: 20px;">🎫 Ticket Information</h2>
          
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600; width: 40%;">Ticket Code:</td>
              <td style="padding: 8px 0; color: #333;"><strong style="font-size: 18px; color: #667eea;">${ticketCode}</strong></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600;">Ticket Type:</td>
              <td style="padding: 8px 0; color: #333;">${ticketTypeName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600;">Quantity:</td>
              <td style="padding: 8px 0; color: #333;">${quantity}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600;">Price per ticket:</td>
              <td style="padding: 8px 0; color: #333;">${formatAmount(ticketPrice)} ${currency}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666; font-weight: 600; border-top: 2px solid #ddd; padding-top: 12px;">Total Amount:</td>
              <td style="padding: 8px 0; color: #333; border-top: 2px solid #ddd; padding-top: 12px;">
                <strong style="font-size: 20px; color: #28a745;">${formatAmount(totalAmount)} ${currency}</strong>
              </td>
            </tr>
          </table>
        </div>

        <!-- Purchase Details -->
        <div style="background-color: #f8f9fa; padding: 15px; margin-bottom: 25px; border-radius: 5px;">
          ${orderCode ? `<p style="margin: 5px 0; color: #666;">Order Code: <strong>${orderCode}</strong></p>` : ""}
          <p style="margin: 5px 0; color: #666;">Purchase Time: <strong>${purchaseTime}</strong></p>
        </div>

        <!-- Important Notice -->
        <div style="background-color: #fff3cd; border: 1px solid #ffc107; padding: 15px; margin-bottom: 25px; border-radius: 5px;">
          <p style="margin: 0; color: #856404; font-size: 14px;">
            <strong>📌 Important:</strong> Please keep this ticket code safe. You will need to present it (via QR code in your account) at the event entrance.
          </p>
        </div>

        <!-- Call to Action -->
        <div style="text-align: center; margin: 30px 0;">
          <p style="color: #666; margin-bottom: 15px;">View your ticket with QR code in your account:</p>
          <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/my-tickets" 
             style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; font-size: 16px;">
            View My Tickets
          </a>
        </div>

        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;"/>

        <!-- Footer -->
        <p style="color: #999; font-size: 14px; text-align: center; margin-bottom: 10px;">
          If you have any questions or did not make this purchase, please contact our support team immediately.
        </p>
        
        <p style="color: #333; font-size: 14px; text-align: center; margin-top: 20px;">
          Best regards,<br/>
          <strong style="color: #667eea;">Tickzy Team</strong>
        </p>
      </div>

      <!-- Footer Note -->
      <div style="text-align: center; margin-top: 20px; padding: 15px;">
        <p style="color: #999; font-size: 12px; margin: 0;">
          This is an automated email. Please do not reply to this message.
        </p>
      </div>
    </div>
  `;
}
