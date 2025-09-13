import { useEffect, useState } from "react";
import { useLocation, useHistory } from "react-router-dom";
import Navbar from "../homepage/Navbar";
import axios from "axios";

const CustomerWait = () => {
  const history = useHistory();
  const location = useLocation();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sessionId = params.get('session');
    if (!sessionId) { setLoading(false); return; }
    let timer = null;
    const fetchStatus = async () => {
      try {
        const { data } = await axios.get(`http://localhost:8080/sessions/${sessionId}`);
        setSession(data);
        if (data && data.status === 'active') {
          history.push(`/customer-mer?session=${encodeURIComponent(sessionId)}`);
        }
      } catch {}
    };
    fetchStatus();
    timer = setInterval(fetchStatus, 2000);
    return () => { if (timer) clearInterval(timer); };
  }, [location.search, history]);

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: 520, margin: "32px auto", padding: "0 16px" }}>
        <h2>Waiting for Doctor</h2>
        <p style={{ color: '#555' }}>We have created your MER session. A doctor will join shortly.</p>
        <div style={{ marginTop: 12, fontSize: 14, color: '#666' }}>
          {session ? (
            <>
              <div>Session ID: {session._id}</div>
              <div>Status: {session.status}</div>
              <div>Policy: {session.policyNumber}</div>
            </>
          ) : (
            <div>Creating session...</div>
          )}
        </div>
        <div style={{ marginTop: 20 }}>
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setSubmitting(true);
              try {
                const params = new URLSearchParams(location.search);
                const sessionId = params.get('session') || (session && session._id);
                if (!sessionId) { history.push('/customer-health'); return; }
                await axios.post(`http://localhost:8080/sessions/${sessionId}/complete`, { reason: 'cancelled_by_customer' });
              } catch {}
              setSubmitting(false);
              history.push('/customer-health');
            }}
            style={{ padding: '10px 12px', background: '#E53E3E', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
          >
            {submitting ? 'Cancelling...' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomerWait;
