import React from "react";

interface PaymentLogoProps {
  methodId: string;
  className?: string;
}

const PaymentLogos: React.FC<PaymentLogoProps> = ({ methodId, className = "" }) => {
  const renderLogo = () => {
    switch (methodId) {
      case "vnpay":
        return (
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <rect width="48" height="48" rx="8" fill="#FFFFFF"/>
            {/* VNPAY Logo với thiết kế thẻ chồng nhau */}
            <g transform="translate(8, 8)">
              <rect x="0" y="0" width="32" height="20" rx="2" fill="#E53935" opacity="0.9"/>
              <rect x="4" y="4" width="32" height="20" rx="2" fill="#1976D2" opacity="0.9"/>
              <rect x="8" y="8" width="24" height="16" rx="2" fill="#E53935"/>
              <text x="16" y="20" fontSize="7" fill="#FFFFFF" fontWeight="bold">VNPAY</text>
              <text x="16" y="28" fontSize="5" fill="#FFFFFF">Cho cuộc sống</text>
            </g>
          </svg>
        );
      case "vietqr":
        return (
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <rect width="48" height="48" rx="8" fill="#FFFFFF"/>
            <text x="24" y="20" fontSize="10" fill="#E53935" fontWeight="bold" textAnchor="middle" fontFamily="Arial, sans-serif">VIETQR</text>
            {/* V stylized với checkmark */}
            <path d="M16 28L20 32L24 28" stroke="#E53935" strokeWidth="2" fill="none" strokeLinecap="round"/>
            <path d="M20 32L24 28" stroke="#E53935" strokeWidth="2" fill="none" strokeLinecap="round"/>
          </svg>
        );
      case "shopeepay":
        return (
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <rect width="48" height="48" rx="8" fill="#FFFFFF"/>
            <rect x="10" y="10" width="28" height="28" rx="4" fill="#EE4D2D"/>
            {/* S stylized như shopping bag */}
            <path d="M18 16C18 14 20 12 24 12C28 12 30 14 30 16C30 18 28 20 24 20C20 20 18 22 18 24C18 26 20 28 24 28C28 28 30 26 30 24" 
                  stroke="#FFFFFF" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
            <path d="M24 12V16M24 28V32" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
        );
      case "zalopay":
        return (
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <rect width="48" height="48" rx="8" fill="#FFFFFF"/>
            <text x="10" y="18" fontSize="11" fill="#00C300" fontWeight="bold" fontFamily="Arial, sans-serif">Zalo</text>
            <circle cx="34" cy="14" r="2" fill="#0068FF"/>
            <text x="10" y="30" fontSize="9" fill="#0068FF" fontWeight="bold" fontFamily="Arial, sans-serif">pay</text>
          </svg>
        );
      default:
        return null;
    }
  };

  return <div className="payment-logo-wrapper">{renderLogo()}</div>;
};

export default PaymentLogos;

