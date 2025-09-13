import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useHistory } from "react-router-dom";
import axios from "axios";
import Navbar from "../homepage/Navbar";
import styles from "./mer.module.css";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

const DoctorConsole = () => {
  const query = useQuery();
  const history = useHistory();
  const policy = query.get("policy") || localStorage.getItem("ackoHealthPolicyNumber") || "";
  const [language, setLanguage] = useState("en"); // 'en' | 'hi'
  const [isRecording, setIsRecording] = useState(false);
  const [finalLines, setFinalLines] = useState([]); // array of strings
  const [interimText, setInterimText] = useState("");
  const [autoDetect, setAutoDetect] = useState(false);
  const recognitionRef = useRef(null);
  const lastSwitchTsRef = useRef(0);
  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [videoMuted, setVideoMuted] = useState(true);
  const [micMuted, setMicMuted] = useState(true);
  const [sessionId, setSessionId] = useState("");
  const transcriptPollRef = useRef(null);
  const [suggestions, setSuggestions] = useState([]);
  const [sentiment, setSentiment] = useState('Neutral');
  const [isToggling, setIsToggling] = useState(false);

  const supported = typeof window !== 'undefined' && (
    (window.SpeechRecognition || window.webkitSpeechRecognition)
  );

  const currentLangCode = language === 'hi' ? 'hi-IN' : 'en-IN';

  const stopRecognition = () => {
    try {
      const r = recognitionRef.current;
      if (r) {
        r.onresult = null;
        r.onend = null;
        r.onerror = null;
        r.stop();
        r.abort();
      }
    } catch {}
    recognitionRef.current = null;
    setIsRecording(false);
    setInterimText("");
  };

  const startRecognition = () => {
    if (!supported) return;
    // restart cleanly
    stopRecognition();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR();
    r.lang = currentLangCode;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;

    r.onresult = (event) => {
      let interim = "";
      let newFinalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0]?.transcript || "";
        if (res.isFinal) {
          newFinalChunk += (txt + " ");
          const line = txt.trim();
          if (sessionId && line) {
            const speakerName = (typeof window !== 'undefined' && localStorage.getItem('ackoRole') === 'doctor') ? 'Doctor' : 'User';
            axios.post(`http://localhost:8080/sessions/${sessionId}/transcript`, { speaker: 'doctor', speakerName, text: line, lang: currentLangCode }).catch(()=>{});
            // Let server-side updates handle transcript display to avoid duplicates
          }
        } else {
          interim += txt;
        }
      }
      setInterimText(interim.trim());

      // Simple language auto-detection based on Devanagari script ratio
      if (autoDetect) {
        const sample = (newFinalChunk || interim).trim();
        if (sample) {
          const detected = detectLang(sample);
          const now = Date.now();
          if (detected !== language && now - lastSwitchTsRef.current > 3000) {
            lastSwitchTsRef.current = now;
            setLanguage(detected);
          }
        }
      }
    };
    r.onerror = () => {
      // fail softly; keep controls usable
    };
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

  const handleStart = () => {
    startRecognition();
  };

  const handleStop = () => {
    stopRecognition();
  };

  useEffect(() => {
    // Auto-start only when session is first established and mic is not muted
    if (supported && sessionId && !micMuted && !recognitionRef.current) {
      const timer = setTimeout(() => startRecognition(), 200);
      return () => clearTimeout(timer);
    }
    // Don't automatically stop on state changes - let button handle it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  function detectLang(text) {
    // Count Devanagari code points (U+0900–U+097F) as Hindi signal
    let dev = 0, latin = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c >= 0x0900 && c <= 0x097F) dev++;
      else if ((c >= 0x0041 && c <= 0x007A) || (c >= 0x00C0 && c <= 0x024F)) latin++;
    }
    if (dev > latin * 1.2) return 'hi';
    if (latin > dev * 1.2) return 'en';
    // fallback to current selection if inconclusive
    return language;
  }

  // Session join and transcript sync
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get('session');
    if (sid) {
      setSessionId(sid);
      axios.post(`http://localhost:8080/sessions/${sid}/join`, { role: 'doctor' }).catch(()=>{});
      // subscribe to SSE for real-time updates
      try {
        const es = new EventSource(`http://localhost:8080/sessions/${sid}/stream`);
        es.addEventListener('final', (evt) => {
          try {
            const entry = JSON.parse(evt.data);
            const line = `${entry.speakerName || entry.speaker}: ${entry.text}`;
            setFinalLines((prev) => [...prev, line]);
          } catch {}
        });
        es.addEventListener('suggestions', (evt) => {
          try {
            const payload = JSON.parse(evt.data);
            if (Array.isArray(payload.suggestions)) setSuggestions(payload.suggestions);
            if (payload.sentiment) setSentiment(payload.sentiment);
          } catch {}
        });
        // no partial UI for video/audio mode
        // optional: handle partials later for UI typing effect
        es.onerror = () => {};
        // cleanup on unmount
        return () => { try { es.close(); } catch {} };
      } catch {}
      if (transcriptPollRef.current) clearInterval(transcriptPollRef.current);
      const poll = async () => {
        try {
          const [tres, sres] = await Promise.all([
            axios.get(`http://localhost:8080/sessions/${sid}/transcript`),
            axios.get(`http://localhost:8080/sessions/${sid}`)
          ]);
          const data = tres.data;
          if (Array.isArray(data)) {
            // Render as "Name: text" if available, else role key
            const lines = data.map(e => `${e.speakerName || e.speaker}: ${e.text}`);
            setFinalLines(lines);
          }
          // Fetch suggestions & sentiment
          try {
            const { data: sug } = await axios.get(`http://localhost:8080/sessions/${sid}/suggestions`);
            if (sug && Array.isArray(sug.suggestions)) setSuggestions(sug.suggestions);
            if (sug && sug.sentiment) setSentiment(sug.sentiment);
          } catch {}
          if (sres.data && sres.data.status === 'completed') {
            alert('Customer ended the session.');
            clearInterval(transcriptPollRef.current);
            history.push('/doctor');
          }
        } catch {}
      };
      poll();
      transcriptPollRef.current = setInterval(poll, 400);
    }
    return () => { if (transcriptPollRef.current) clearInterval(transcriptPollRef.current); };
  }, []);

  const endSession = async () => {
    if (!sessionId) return;
    try {
      await axios.post(`http://localhost:8080/sessions/${sessionId}/complete`);
    } catch {}
    try { stopCamera(); } catch {}
    alert('Session ended.');
    history.push('/doctor');
  };

  const refreshSuggestions = async () => {
    if (!sessionId) return;
    try {
      const { data } = await axios.post(`http://localhost:8080/sessions/${sessionId}/suggest`);
      if (data && Array.isArray(data.suggestions)) setSuggestions(data.suggestions);
      if (data && data.sentiment) setSentiment(data.sentiment);
    } catch {}
  };

  const acceptSuggestion = async (id) => {
    if (!sessionId) return;
    try { await axios.post(`http://localhost:8080/sessions/${sessionId}/suggestions/${id}/accept`); refreshSuggestions(); } catch {}
  };

  const deleteSuggestion = async (id) => {
    if (!sessionId) return;
    try { await axios.post(`http://localhost:8080/sessions/${sessionId}/suggestions/${id}/delete`); refreshSuggestions(); } catch {}
  };

  const editSuggestion = async (id) => {
    const text = prompt('Edit question text');
    if (!text) return;
    try { await axios.post(`http://localhost:8080/sessions/${sessionId}/suggestions/${id}/edit`, { text }); refreshSuggestions(); } catch {}
  };

  // Video helpers
  const startCamera = async () => {
    try {
      if (mediaStreamRef.current) return;
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      mediaStreamRef.current = stream;
      // start with mic muted to avoid feedback on same system
      stream.getAudioTracks().forEach(t => (t.enabled = !micMuted));
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsCameraOn(true);
      setVideoMuted(true);
    } catch (e) {
      // ignore for now
    }
  };

  const stopCamera = () => {
    try {
      const s = mediaStreamRef.current;
      if (s) {
        s.getTracks().forEach(t => t.stop());
      }
    } catch {}
    mediaStreamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
  };

  const toggleMute = () => {
    setVideoMuted((m) => !m);
  };

  const toggleMic = async () => {
    if (isToggling) return; // Prevent rapid clicks
    setIsToggling(true);
    
    const next = !micMuted;
    
    try {
      // If we don't have camera stream yet, request mic permission for transcription
      if (!mediaStreamRef.current && !next) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          // We only need this for permission, can stop it immediately for transcription-only mode
          stream.getTracks().forEach(t => t.stop());
        } catch (e) {
          console.warn('Microphone permission denied');
          return;
        }
      }
      
      const s = mediaStreamRef.current;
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
    } finally {
      setTimeout(() => setIsToggling(false), 500); // Reset toggle flag after 500ms
    }
  };

  return (
    <div className={styles.shell}>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.headerRow}>
          <div className={styles.title}>MER Session</div>
          <div className={styles.meta}>Policy: {policy || "—"}</div>
        </div>
        <div className={styles.grid}>
          <div className={styles.left}>
            <div className={styles.panel}>
              {/* <div className={styles.panelTitle}>MER Session</div> */}
              <video ref={videoRef} muted={videoMuted} playsInline className={styles.doctorVideo} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
                <button className={styles.btn} onClick={startCamera} disabled={isCameraOn}>Start</button>
                <button className={styles.btn} onClick={stopCamera} disabled={!isCameraOn}>Stop</button>
                <button
                  className={`${styles.iconBtn} ${!micMuted ? styles.iconBtnActive : ''}`}
                  onClick={toggleMic}
                  disabled={isToggling}
                  title={micMuted ? 'Enable transcription (unmute mic)' : 'Disable transcription (mute mic)'}
                >
                  {isToggling ? '⏳' : (micMuted ? '🎤' : '🔇')}
                </button>
                <button
                  className={`${styles.iconBtn} ${!videoMuted ? styles.iconBtnActive : ''}`}
                  onClick={toggleMute}
                  disabled={!isCameraOn}
                  title={videoMuted ? 'Unmute preview' : 'Mute preview'}
                >
                  {videoMuted ? '🔈' : '🔊'}
                </button>
              </div>
            </div>

            <div className={styles.panel}>
              <div className={styles.panelTitle} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Reflexive Suggestions</span>
                <button className={styles.btn} style={{ marginLeft: 'auto' }} onClick={refreshSuggestions}>Refresh</button>
              </div>
              <ul className={styles.suggestions}>
                {suggestions.length === 0 && (
                  <li style={{ color: '#666' }}>No suggestions yet. Click Refresh to generate.</li>
                )}
                {suggestions.map((s) => (
                  <li key={s.id}>
                    {s.text}
                    <div className={styles.actions}>
                      <button className={styles.link} onClick={() => acceptSuggestion(s.id)}>Accept</button>
                      <button className={styles.link} onClick={() => editSuggestion(s.id)}>Edit</button>
                      <button className={styles.link} onClick={() => deleteSuggestion(s.id)}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.panel}>
              <div className={styles.panelTitle}>Sentiment</div>
              <div className={styles.sentiment}>{sentiment}</div>
            </div>
          </div>

          <div className={styles.right}>
            <div className={styles.panel}>
              <div className={styles.panelTitle} style={{ display: 'flex', alignItems: 'center' }}>
                <span style={{ marginRight: 'auto' }}>Live Transcript</span>
                <span style={{ 
                  marginRight: '10px', 
                  fontSize: '12px', 
                  padding: '2px 8px', 
                  borderRadius: '12px',
                  backgroundColor: isRecording ? '#4CAF50' : '#f44336',
                  color: 'white'
                }}>
                  {isRecording ? '🔴 Recording' : '⏹️ Stopped'}
                </span>
                <button className={styles.btn} onClick={endSession}>End Session</button>
              </div>
              <div className={styles.transcript} style={{ overflowY: 'auto' }}>
                {finalLines.length === 0 && (
                  <div>
                    <p>Transcripts will appear here…</p>
                    {!isRecording && (
                      <p style={{ color: '#666', fontSize: '14px', marginTop: '10px' }}>
                        💡 <strong>To start transcription:</strong> Click the microphone button (🎤) above to enable voice transcription. Camera is optional.
                      </p>
                    )}
                  </div>
                )}
                {finalLines.map((line, idx) => (
                  <p key={idx} style={{ margin: '6px 0' }}>{line}</p>
                ))}
                {interimText && (
                  <p style={{ margin: '6px 0', color: '#999', fontStyle: 'italic' }}>
                    {interimText}...
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorConsole;
