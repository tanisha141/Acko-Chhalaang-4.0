import { useEffect, useState } from "react";
import { useHistory } from "react-router-dom";
import Navbar from "../homepage/Navbar";
import axios from "axios";

const CustomerHealthDashboard = () => {
  const history = useHistory();
  const [sessions, setSessions] = useState([]);
  const customerId = typeof window !== 'undefined' ? localStorage.getItem('ackoUserId') : null;

  useEffect(() => {
    let timer = null;
    const fetchHistory = async () => {
      try {
        const { data } = await axios.get('http://localhost:8080/sessions?status=completed');
        const mine = (data || []).filter((s) => s.customerId === customerId);
        setSessions(mine);
      } catch {}
    };
    fetchHistory();
    timer = setInterval(fetchHistory, 3000);
    return () => { if (timer) clearInterval(timer); };
  }, [customerId]);

  return (
    <div>
      <Navbar />
      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 16, padding: 16 }}>
        <div style={{ border: '1px solid #eee', borderRadius: 8, padding: 12 }}>
          <h3>Your Health Claims</h3>
          <div>
            {sessions.length === 0 && (
              <div style={{ color: '#888', fontSize: 13 }}>No past MER sessions</div>
            )}
            {sessions.map((s) => (
              <div key={s._id} style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ fontSize: 13, color: '#555' }}>Policy: {s.policyNumber}</div>
                <div style={{ fontSize: 12, color: '#666' }}>Session: {s._id}</div>
                <div style={{ fontSize: 12, color: '#666' }}>Status: {s.status}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16 }}>
            <button
              onClick={async () => {
                const customerId = typeof window !== 'undefined' ? localStorage.getItem('ackoUserId') : null;
                if (!customerId) { history.push('/login'); return; }
                const policyNumber = typeof window !== 'undefined' ? (localStorage.getItem('ackoHealthPolicyNumber') || '') : '';
                try {
                  const { data } = await axios.post('http://localhost:8080/sessions', { customerId, policyNumber });
                  if (data && data._id) {
                    history.push(`/customer-wait?session=${encodeURIComponent(data._id)}`);
                  } else {
                    alert('Failed to start session');
                  }
                } catch (e) {
                  alert('Failed to start session');
                }
              }}
              style={{ padding: '10px 12px', background: '#522ED3', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
            >
              Start MER Session
            </button>
          </div>
        </div>
        <div style={{ border: '1px solid #eee', borderRadius: 8, padding: 12 }}>
          <h3>Overview</h3>
          <div style={{ color: '#666' }}>View your claim history and start a new MER session when needed.</div>
        </div>
      </div>
    </div>
  );
};

export default CustomerHealthDashboard;
