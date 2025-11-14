import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const DebugEmailVerification: React.FC = () => {
  const navigate = useNavigate();
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!token.trim()) {
      return;
    }

    const params = new URLSearchParams();
    params.set("token", token.trim());
    if (email.trim()) params.set("email", email.trim());
    if (source.trim()) params.set("source", source.trim());

    navigate(`/verify-email?${params.toString()}`);
  };

  return (
    <div style={{ maxWidth: "520px", margin: "40px auto", padding: "24px" }}>
      <h1 style={{ marginBottom: "16px" }}>Debug Email Verification</h1>
      <p style={{ marginBottom: "24px", color: "#666" }}>
        Dùng trang này để test nhanh luồng xác thực email bằng cách dán token
        và chuyển hướng trực tiếp đến `/verify-email`.
      </p>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: "16px" }}>
        <label style={{ display: "grid", gap: "8px" }}>
          <span>Token</span>
          <textarea
            rows={4}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="eyJhbGciOiJIUzI1NiIsInR5..."
            required
          />
        </label>

        <label style={{ display: "grid", gap: "8px" }}>
          <span>Email (tuỳ chọn)</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@example.com"
          />
        </label>

        <label style={{ display: "grid", gap: "8px" }}>
          <span>Source (tuỳ chọn)</span>
          <input
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="google"
          />
        </label>

        <button
          type="submit"
          style={{
            padding: "12px 18px",
            background:
              "linear-gradient(135deg, var(--primary-color, #4f46e5), #7c3aed)",
            color: "#fff",
            borderRadius: "8px",
            border: "none",
            cursor: "pointer",
          }}
        >
          Chuyển hướng tới /verify-email
        </button>
      </form>
    </div>
  );
};

export default DebugEmailVerification;

