import { useState } from "react";
import { useHistory } from "react-router-dom";
import axios from "axios";
import Header from "../Header/Header";

const Login = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [registerPassword, setRegisterPassword] = useState("");
    const [loginPassword, setLoginPassword] = useState("");
    const [role, setRole] = useState("doctor"); // doctor | customer
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [authMode, setAuthMode] = useState("register"); // 'register' | 'login'
    const history = useHistory();

    const handleEmailLogin = async () => {
        setError("");
        if (!email) { setError("Enter email"); return; }
        if (!loginPassword) { setError("Enter password"); return; }
        setLoading(true);
        try {
            const { data } = await axios.post("http://localhost:8080/auth/login", { email, password: loginPassword });
            if (data && data.user && data.token) {
                localStorage.setItem("ackoToken", data.token);
                localStorage.setItem("ackoUserId", data.user._id);
                localStorage.setItem("ackoRole", data.user.role || role);
                history.push((data.user.role || role) === 'doctor' ? '/doctor' : '/customerhome');
            }
        } catch (err) {
            console.error('Login error:', err);
            const errorMsg = err.response?.data?.message || err.message || "Email login failed";
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    const handleEmailRegister = async () => {
        setError("");
        if (!name) { setError("Enter full name"); return; }
        if (!email) { setError("Enter email"); return; }
        if (!registerPassword || registerPassword.length < 6) { setError("Password must be 6+ chars"); return; }
        setLoading(true);
        try {
            console.log('Attempting registration with:', { email, username: name, role });
            const response = await axios.post("http://localhost:8080/auth/register", { 
                email, 
                password: registerPassword, 
                username: name, 
                role 
            });
            console.log('Registration response:', response.data);
            const data = response.data;
            if (data && data.user && data.token) {
                localStorage.setItem("ackoToken", data.token);
                localStorage.setItem("ackoUserId", data.user._id);
                localStorage.setItem("ackoRole", data.user.role);
                history.push((data.user.role) === 'doctor' ? '/doctor' : '/customerhome');
            } else {
                setError("Invalid response from server");
            }
        } catch (err) {
            console.error('Registration error:', err);
            console.error('Error response:', err.response);
            const errorMsg = err.response?.data?.message || err.message || "Registration failed";
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <Header />
            <div style={{ maxWidth: 480, margin: "24px auto", padding: 16 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <button type="button" onClick={()=> setAuthMode('register')} style={{ padding: '6px 12px', borderRadius: 4, border: '1px solid #ccc', background: authMode==='register' ? '#EEE' : '#FFF' }}>Register</button>
                <button type="button" onClick={()=> setAuthMode('login')} style={{ padding: '6px 12px', borderRadius: 4, border: '1px solid #ccc', background: authMode==='login' ? '#EEE' : '#FFF' }}>Login</button>
            </div>

            {authMode === 'register' ? (
                <>
                <h2>Register</h2>
                <div style={{ marginTop: 8 }}>
                  <label style={{ fontSize: 12, color: '#444' }}>Role</label>
                  <select value={role} onChange={(e)=> setRole(e.target.value)} style={{ width: '100%', height: 40, padding: '0 8px', border: '1px solid #DCDDE9', borderRadius: 6 }}>
                    <option value="doctor">Doctor</option>
                    <option value="customer">Customer</option>
                  </select>
                </div>
                <div style={{ marginTop: 16 }}>
                    <input
                        type="text"
                        placeholder="Full Name"
                        value={name}
                        onChange={(e)=> setName(e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 8px" }}
                    />
                </div>
                <div style={{ marginTop: 12 }}>
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e)=> setEmail(e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 8px" }}
                    />
                </div>
                <div style={{ marginTop: 12 }}>
                    <input
                        type="password"
                        placeholder="Password"
                        value={registerPassword}
                        onChange={(e)=> setRegisterPassword(e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 8px" }}
                    />
                </div>
                <div style={{ marginTop: 16 }}>
                    <button type="button" disabled={loading} onClick={handleEmailRegister} style={{ width: "100%", height: 40, background: "#522ED3", color: "#fff", border: "none", borderRadius: 4 }}>
                        {loading ? "Registering..." : "Register"}
                    </button>
                </div>
                </>
            ) : (
                <>
                <h2>Login</h2>
                <div style={{ marginTop: 8 }}>
                  <label style={{ fontSize: 12, color: '#444' }}>Role</label>
                  <select value={role} onChange={(e)=> setRole(e.target.value)} style={{ width: '100%', height: 40, padding: '0 8px', border: '1px solid #DCDDE9', borderRadius: 6 }}>
                    <option value="doctor">Doctor</option>
                    <option value="customer">Customer</option>
                  </select>
                </div>
                <div style={{ marginTop: 16 }}>
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e)=> setEmail(e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 8px" }}
                    />
                </div>
                <div style={{ marginTop: 12 }}>
                    <input
                        type="password"
                        placeholder="Password"
                        value={loginPassword}
                        onChange={(e)=> setLoginPassword(e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 8px" }}
                    />
                </div>
                <div style={{ marginTop: 16 }}>
                    <button type="button" disabled={loading} onClick={handleEmailLogin} style={{ width: "100%", height: 40, background: "#522ED3", color: "#fff", border: "none", borderRadius: 4 }}>
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </div>
                </>
            )}
            {error && <div style={{ color: "#d00", marginTop: 8 }}>{error}</div>}
            </div>
        </div>
    );
}

export default Login;
