import { useEffect, useRef, useState } from "react";
import { useHistory } from "react-router-dom";
import Navbar from "../homepage/Navbar";
import axios from "axios";

const DoctorDashboard = () => {
  const history = useHistory();
  const [pending, setPending] = useState([]);
  const [active, setActive] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [selected, setSelected] = useState(null);
  const [toasts, setToasts] = useState([]);
  const lastPendingRef = useRef(0);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('ackoToken') : null;
    const role = typeof window !== 'undefined' ? localStorage.getItem('ackoRole') : null;
    if (role !== 'doctor') {
      history.push('/');
      return;
    }
    let timer = null;
    const fetchData = async () => {
      try {
        const [p, a, c] = await Promise.all([
          axios.get('http://localhost:8080/sessions?status=pending', { headers: { Authorization: token ? `Bearer ${token}` : '' } }),
          axios.get('http://localhost:8080/sessions?status=active', { headers: { Authorization: token ? `Bearer ${token}` : '' } }),
          axios.get('http://localhost:8080/sessions?status=completed', { headers: { Authorization: token ? `Bearer ${token}` : '' } })
        ]);
        // Notify when new pending count increases (desktop + in-app toast)
        const newPendingCount = (p.data || []).length;
        if (newPendingCount > (lastPendingRef.current || 0)) {
          if (typeof window !== 'undefined' && window.Notification && Notification.permission === 'granted') {
            try { new Notification('New MER session', { body: 'A customer has started a session.' }); } catch {}
          }
          const toastId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          setToasts((prev) => [...prev, { id: toastId, message: 'New MER session started. Check Pending Sessions.' }]);
          // Auto-dismiss after 4s
          setTimeout(() => {
            setToasts((prev) => prev.filter(t => t.id !== toastId));
          }, 4000);
        }
        lastPendingRef.current = newPendingCount;
        setPending(p.data || []);
        setActive(a.data || []);
        setCompleted(c.data || []);
      } catch {}
    };
    fetchData();
    timer = setInterval(fetchData, 2000);
    return () => { if (timer) clearInterval(timer); };
  }, [history]);

  const acceptSession = async (id) => {
    const doctorId = typeof window !== 'undefined' ? localStorage.getItem('ackoUserId') : null;
    try {
      const { data } = await axios.post(`http://localhost:8080/sessions/${id}/accept`, { doctorId });
      if (data && data._id) {
        setSelected(data);
      }
    } catch {}
  };

  return (
    <div>
      <Navbar />
      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 16, padding: 16 }}>
        <div style={{ border: '1px solid #eee', borderRadius: 8, padding: 12 }}>
          <h3>Pending Sessions</h3>
          <div>
            {pending.map(s => (
              <div key={s._id} style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ fontSize: 13, color: '#555' }}>Policy: {s.policyNumber}</div>
                <div style={{ marginTop: 6 }}>
                  <button onClick={() => acceptSession(s._id)} style={{ padding: '6px 10px' }}>Accept</button>
                </div>
              </div>
            ))}
            {pending.length === 0 && <div style={{ color: '#888', fontSize: 13 }}>No pending sessions</div>}
          </div>

          <h3 style={{ marginTop: 16 }}>Active Sessions</h3>
          <div>
            {active.map(s => (
              <div key={s._id} onClick={() => setSelected(s)} style={{ padding: 8, borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}>
                <div style={{ fontSize: 13, color: '#555' }}>Policy: {s.policyNumber}</div>
                <div style={{ fontSize: 12, color: '#666' }}>Session: {s._id}</div>
                <div style={{ marginTop: 6, display: 'flex', gap: 8 }}>
                  <button onClick={(e) => { e.stopPropagation(); history.push(`/mer?session=${encodeURIComponent(s._id)}`); }} style={{ padding: '6px 10px' }}>Open MER</button>
                  <button onClick={(e) => { e.stopPropagation(); history.push(`/mer-summary?session=${encodeURIComponent(s._id)}`); }} style={{ padding: '6px 10px' }}>Summary</button>
                </div>
              </div>
            ))}
            {active.length === 0 && <div style={{ color: '#888', fontSize: 13 }}>No active sessions</div>}
          </div>

          <h3 style={{ marginTop: 16 }}>Past Sessions</h3>
          <div>
            {completed.map(s => (
              <div key={s._id} style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ fontSize: 13, color: '#555' }}>Policy: {s.policyNumber}</div>
                <div style={{ fontSize: 12, color: '#666' }}>Session: {s._id}</div>
                <div style={{ fontSize: 12, color: '#666' }}>Completed</div>
                <div style={{ marginTop: 6 }}>
                  <button onClick={() => history.push(`/mer-summary?session=${encodeURIComponent(s._id)}`)} style={{ padding: '6px 10px' }}>Summary</button>
                </div>
              </div>
            ))}
            {completed.length === 0 && <div style={{ color: '#888', fontSize: 13 }}>No past sessions</div>}
          </div>
        </div>

        <div style={{ border: '1px solid #eee', borderRadius: 8, padding: 12 }}>
          <h3>Session Details</h3>
          {!selected ? (
            <div style={{ color: '#888' }}>Select or accept a session to view details.</div>
          ) : (
            <div>
              <div><b>ID:</b> {selected._id}</div>
              <div><b>Status:</b> {selected.status}</div>
              <div><b>Policy:</b> {selected.policyNumber}</div>
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                <button onClick={() => history.push(`/mer?session=${encodeURIComponent(selected._id)}`)} style={{ padding: '8px 12px' }}>Open MER</button>
                <button onClick={() => history.push(`/mer-summary?session=${encodeURIComponent(selected._id)}`)} style={{ padding: '8px 12px' }}>Summary</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* In-app bottom-right toast notifications */}
      <div style={{ position: 'fixed', right: 16, bottom: 16, display: 'flex', flexDirection: 'column', gap: 8, zIndex: 9999 }}>
        {toasts.map((t) => (
          <div key={t.id} style={{ background: '#1A202C', color: '#fff', padding: '10px 12px', borderRadius: 8, boxShadow: '0 8px 18px rgba(0,0,0,0.15)', maxWidth: 320 }}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
};

export default DoctorDashboard;
