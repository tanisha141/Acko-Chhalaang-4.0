import { useEffect, useRef, useState } from "react";
import { useLocation, useHistory } from "react-router-dom";
import Navbar from "../homepage/Navbar";
import axios from "axios";
import styles from "./mer.module.css";

const CustomerConsole = () => {
  const location = useLocation();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const history = useHistory();
  const [micMuted, setMicMuted] = useState(true);
  const [previewMuted, setPreviewMuted] = useState(true);
  const [sessionId, setSessionId] = useState("");
  const recognitionRef = useRef(null);
  const [language, setLanguage] = useState('en');
  const [interimText, setInterimText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sessionId = params.get('session');
    if (sessionId) {
      setSessionId(sessionId);
      axios.post(`http://localhost:8080/sessions/${sessionId}/join`, { role: 'customer' }).catch(()=>{});
    }
    // Basic camera preview for customer
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        streamRef.current = stream;
        stream.getAudioTracks().forEach(t => (t.enabled = !micMuted));
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch {}
    })();
  }, [location.search]);

  const stopRecognition = () => {
    try {
      const r = recognitionRef.current;
      if (r) {
        r.onresult = null;
        r.onerror = null;
        r.onend = null;
        r.stop();
        r.abort();
      }
    } catch {}
    recognitionRef.current = null;
    setInterimText("");
    setIsRecording(false);
  };

  const startRecognition = () => {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR || !sessionId) return;
    stopRecognition();
    const r = new SR();
    r.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0]?.transcript || '';
        if (res.isFinal) {
          const line = txt.trim();
          if (line) {
            const speakerName = 'Customer';
            axios.post(`http://localhost:8080/sessions/${sessionId}/transcript`, { speaker: 'customer', speakerName, text: line, lang: r.lang }).catch(()=>{});
            // Let server-side updates handle transcript display to avoid duplicates
          }
        } else {
          interim += txt;
        }
      }
      const partial = interim.trim();
      setInterimText(partial);
    };
    r.onerror = () => {};
    r.onend = () => {
      if (recognitionRef.current === r) {
        recognitionRef.current = null;
        setIsRecording(false);
        // Only auto-restart if mic is still unmuted, session active, and not manually stopped
        if (sessionId && !micMuted) {
          setTimeout(() => {
            if (sessionId && !micMuted && !recognitionRef.current) {
              startRecognition();
            }
          }, 1000);
        }
      }
    };
    recognitionRef.current = r;
    r.start();
    setIsRecording(true);
  };

  useEffect(() => {
    // Auto-start only when session is first established and mic is not muted
    if (sessionId && !micMuted && !recognitionRef.current) {
      const timer = setTimeout(() => startRecognition(), 200);
      return () => clearTimeout(timer);
    }
    // Don't automatically stop on state changes - let button handle it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // Separate effect for session polling to avoid interfering with recognition
  useEffect(() => {
    if (!sessionId) return;
    const poll = setInterval(async () => {
      try {
        const { data } = await axios.get(`http://localhost:8080/sessions/${sessionId}`);
        if (data && data.status === 'completed') {
          try { const s = streamRef.current; if (s) s.getTracks().forEach(t=>t.stop()); } catch {}
          alert('Doctor ended the session.');
          clearInterval(poll);
          // stop recognition
          try { stopRecognition(); } catch {}
          // go home
          window.location.href = '/customer-health';
        }
      } catch {}
    }, 1500);
    return () => clearInterval(poll);
  }, [sessionId]);

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: 900, margin: '16px auto', padding: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h2>MER Session</h2>
          <span style={{ 
            fontSize: '12px', 
            padding: '2px 8px', 
            borderRadius: '12px',
            backgroundColor: isRecording ? '#4CAF50' : '#f44336',
            color: 'white'
          }}>
            {isRecording ? '🔴 Recording' : '⏹️ Stopped'}
          </span>
        </div>
        <div style={{ fontSize: 13, color: '#666' }}>Your session is now active.</div>
        <div style={{ marginTop: 12 }}>
          <video ref={videoRef} autoPlay playsInline muted={previewMuted} className={styles.customerVideo} />
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
            <button
              className={`${styles.iconBtn} ${!micMuted ? styles.iconBtnActive : ''}`}
              title={micMuted ? 'Enable transcription (unmute mic)' : 'Disable transcription (mute mic)'}
              disabled={isToggling}
              onClick={() => {
                if (isToggling) return; // Prevent rapid clicks
                setIsToggling(true);
                
                const s = streamRef.current; 
                const next = !micMuted; 
                if (s) s.getAudioTracks().forEach(t => (t.enabled = !next)); 
                
                // Update state and directly control recognition
                setMicMuted(next); 
                
                if (next) { // muting - stop recognition
                  stopRecognition();
                } else { // unmuting - start recognition
                  if (sessionId) {
                    setTimeout(() => startRecognition(), 100);
                  }
                }
                
                setTimeout(() => setIsToggling(false), 500); // Reset toggle flag after 500ms
              }}
            >
              {isToggling ? '⏳' : (micMuted ? '🎤' : '🔇')}
            </button>
            <button
              className={`${styles.iconBtn} ${!previewMuted ? styles.iconBtnActive : ''}`}
              title={previewMuted ? 'Unmute preview' : 'Mute preview'}
              onClick={() => setPreviewMuted(m => !m)}
            >
              {previewMuted ? '🔈' : '🔊'}
            </button>
            <button className={styles.btn} onClick={async ()=>{ try { if (sessionId) await axios.post(`http://localhost:8080/sessions/${sessionId}/complete`); } catch {}; try { const s=streamRef.current; if (s) s.getTracks().forEach(t=>t.stop()); } catch {}; alert('Session ended.'); history.push('/customer-health'); }}>End Session</button>
          </div>
          {/* Voice transcription feedback */}
          {!isRecording && (
            <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '8px', fontSize: '14px', color: '#666' }}>
              💡 <strong>To speak click on microphone</strong>
            </div>
          )}
          {interimText && (
            <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#e8f5e8', borderRadius: '8px' }}>
              <strong>Speaking:</strong> <em style={{ color: '#666' }}>{interimText}...</em>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerConsole;
