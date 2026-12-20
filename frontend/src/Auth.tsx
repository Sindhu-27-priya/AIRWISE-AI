
import { useState } from "react";
import { supabase } from "./supabase";

interface AuthProps {
  onLogin: () => void;
}

export default function Auth({ onLogin }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setRegistrationSuccess(false);
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        onLogin();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
          },
        });

        if (error) throw error;

        if (data.session) {
          onLogin();
        } else {
          setRegistrationSuccess(true);
          setMessage(
            `We've sent a verification email to ${email}. Please open your inbox and click the Confirm Email link to activate your AIRWISE AI account.`
          );
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "linear-gradient(135deg, #e8f5ed, #e5f2ff)",
      padding: "20px",
      fontFamily: "Arial, sans-serif"
    }}>
      <div style={{
        width: "100%",
        maxWidth: "440px",
        background: "#ffffff",
        padding: "35px",
        borderRadius: "20px",
        boxShadow: "0 12px 40px rgba(30,80,60,0.12)"
      }}>
        <div style={{ textAlign: "center", marginBottom: "25px" }}>
          <div style={{ fontSize: "42px" }}>🌿</div>
          <h1 style={{ color: "#176b50", marginBottom: "5px" }}>
            AIRWISE AI
          </h1>
          <p style={{ color: "#64748b" }}>
            Your personal air quality companion
          </p>
        </div>

        {registrationSuccess ? (
          <div style={{
            textAlign: "center",
            padding: "15px 5px"
          }}>
            <div style={{ fontSize: "55px" }}>📩</div>

            <h2 style={{ color: "#176b50" }}>
              Check Your Email!
            </h2>

            <p style={{
              color: "#334155",
              lineHeight: "1.7",
              overflowWrap: "anywhere"
            }}>
              Your AIRWISE AI account has been created successfully.
              We've sent a verification email to:
            </p>

            <strong style={{ color: "#16845c" }}>
              {email}
            </strong>

            <p style={{
              color: "#475569",
              lineHeight: "1.7",
              marginTop: "15px"
            }}>
              Please check your inbox and click the
              <strong> Confirm Email </strong>
              link to activate your account.
            </p>

            <p style={{
              color: "#64748b",
              fontSize: "13px"
            }}>
              Didn't receive the email? Check your Spam or Junk folder.
            </p>

            <button
              type="button"
              onClick={() => {
                setIsLogin(true);
                setRegistrationSuccess(false);
                setMessage("");
                setPassword("");
              }}
              style={{
                width: "100%",
                padding: "14px",
                background: "#16845c",
                color: "white",
                border: "none",
                borderRadius: "10px",
                fontSize: "16px",
                fontWeight: "bold",
                cursor: "pointer",
                marginTop: "15px"
              }}
            >
              Go to Login
            </button>
          </div>
        ) : (
          <>
            <h2 style={{ color: "#244b3b" }}>
              {isLogin ? "Welcome Back!" : "Create Your Account"}
            </h2>

            <form onSubmit={handleSubmit}>
              {!isLogin && (
                <input
                  required
                  type="text"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={inputStyle}
                />
              )}

              <input
                required
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={inputStyle}
              />

              <input
                required
                type="password"
                minLength={6}
                placeholder="Password (minimum 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={inputStyle}
              />

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "14px",
                  background: "#16845c",
                  color: "white",
                  border: "none",
                  borderRadius: "10px",
                  fontSize: "16px",
                  fontWeight: "bold",
                  cursor: loading ? "not-allowed" : "pointer",
                  marginTop: "10px"
                }}
              >
                {loading
                  ? "Please wait..."
                  : isLogin ? "Login" : "Register"}
              </button>
            </form>

            {message && (
              <p style={{
                color: "#dc2626",
                marginTop: "15px",
                lineHeight: "1.5"
              }}>
                {message}
              </p>
            )}

            <p style={{
              textAlign: "center",
              color: "#64748b",
              marginTop: "20px"
            }}>
              {isLogin ? "New to AIRWISE AI?" : "Already have an account?"}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setMessage("");
                }}
                style={{
                  border: "none",
                  background: "none",
                  color: "#16845c",
                  fontWeight: "bold",
                  cursor: "pointer",
                  marginLeft: "5px"
                }}
              >
                {isLogin ? "Register" : "Login"}
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "13px",
  marginBottom: "15px",
  border: "1px solid #cbd5e1",
  borderRadius: "9px",
  fontSize: "15px",
  boxSizing: "border-box"
};
