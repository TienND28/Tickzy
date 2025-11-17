import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const EmailVerificationHandler: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      navigate("/?error=missing_token", { replace: true });
      return;
    }

    const newParams = new URLSearchParams(searchParams);
    navigate(`/verify-email?${newParams.toString()}`, { replace: true });
  }, [navigate, searchParams]);

  return (
    <div
      style={{
        minHeight: "60vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--font-family, Arial, sans-serif)",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: "32px", marginBottom: "12px" }}>🔄</div>
        <p style={{ fontSize: "16px", color: "#444" }}>
          Đang chuyển hướng đến trang xác thực...
        </p>
      </div>
    </div>
  );
};

export default EmailVerificationHandler;

