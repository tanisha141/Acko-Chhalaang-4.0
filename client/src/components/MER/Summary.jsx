import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import Navbar from "../homepage/Navbar";
import styles from "./mer.module.css";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

const Summary = () => {
  const query = useQuery();
  const sessionId = query.get('session') || '';
  const [summary, setSummary] = useState('');
  const [flags, setFlags] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    const run = async () => {
      setLoading(true);
      try {
        const { data } = await axios.get(`http://localhost:8080/sessions/${encodeURIComponent(sessionId)}/summary`);
        if (data && data.summary) setSummary(data.summary);
        if (data && Array.isArray(data.flags)) setFlags(data.flags);
      } catch {}
      setLoading(false);
    };
    run();
  }, [sessionId]);

  return (
    <div className={styles.shell}>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.headerRow}>
          <div className={styles.title}>Consultation Summary</div>
          <div className={styles.meta}>Session: {sessionId || '—'}</div>
        </div>

        <div className={styles.panel}>
          {loading && <div>Generating summary…</div>}
          {!loading && (
            <>
              {flags && flags.length > 0 && (
                <div style={{ marginBottom: 8 }}>
                  <b>Flags:</b> {flags.join(', ')}
                </div>
              )}
              <pre className={styles.transcript} style={{ minHeight: 180 }}>{summary || 'No summary available.'}</pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Summary;
