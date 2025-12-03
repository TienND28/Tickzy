export function createWalletDepositSuccessTemplate(params: {
    name: string;
    amount: number;
    currency?: string;
    newBalance?: number;
    orderCode?: string;
    paidAt?: Date;
}) {
    const { name, amount, currency = "VND", newBalance, orderCode, paidAt } = params;
    const formatAmount = (v: number) => v.toLocaleString("en-US");
    const paidTime = paidAt ? paidAt.toLocaleString("en-US") : new Date().toLocaleString("en-US");

    return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 16px;">
    <h2 style="margin-bottom: 8px;">Wallet deposit confirmed</h2>
    <p>Hello ${name || "there"},</p>
    <p>You successfully paid via PayOS and <strong>${formatAmount(amount)} ${currency}</strong> has been added to your wallet.</p>
        ${orderCode ? `<p>Order code: <strong>${orderCode}</strong></p>` : ""}
        <p>Time: ${paidTime}</p>
        ${typeof newBalance === "number" ? `<p>Current balance: <strong>${formatAmount(newBalance)} ${currency}</strong></p>` : ""}
        <hr style="margin: 16px 0; border: none; border-top: 1px solid #eee;"/>
        <p>If you did not make this transaction, please contact support immediately.</p>
        <p>Best regards,<br/>Tickzy Team</p>
    </div>
    `;
}
