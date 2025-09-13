import { useState } from "react";
import { useHistory } from "react-router-dom";
import Header from "../Header/Header";
import axios from "axios";

const HealthEntry = () => {
  const history = useHistory();
  const [policyNumber, setPolicyNumber] = useState("");
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    const trimmed = policyNumber.trim();
    if (!trimmed) {
      setError("Enter your insurance/policy number");
      return;
    }
    setError("");
    localStorage.setItem("ackoHealthPolicyNumber", trimmed);
    const customerId = typeof window !== 'undefined' ? localStorage.getItem('ackoUserId') : null;
    if (!customerId) { history.push('/login'); return; }
    try {
      const { data } = await axios.post('http://localhost:8080/sessions', { customerId, policyNumber: trimmed });
      if (data && data._id) {
        history.push(`/customer-wait?session=${encodeURIComponent(data._id)}`);
        return;
      }
    } catch (e) {}
    history.push(`/customer-wait`);
  };

  return (
    <div>
      <Header />
      <div style={{ maxWidth: 520, margin: "32px auto", padding: "0 16px" }}>
        <h2>Start Health MER</h2>
        <p style={{ color: "#555", marginTop: 8 }}>
          Enter your insurance/policy number to proceed.
        </p>
        <form onSubmit={onSubmit} style={{ marginTop: 16 }}>
          <input
            type="text"
            placeholder="Insurance / Policy Number"
            value={policyNumber}
            onChange={(e) => setPolicyNumber(e.target.value)}
            style={{
              width: "100%",
              height: 44,
              border: "1px solid #DCDDE9",
              borderRadius: 6,
              padding: "0 12px",
            }}
          />
          {error && (
            <div style={{ color: "#d00", marginTop: 8 }}>{error}</div>
          )}
          <div style={{ marginTop: 16 }}>
            <button
              type="submit"
              className="continuebtn"
              style={{
                width: "100%",
                height: 44,
                background: "#522ED3",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Continue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default HealthEntry;
