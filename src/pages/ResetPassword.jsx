import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { HeartPulse, Lock } from 'lucide-react';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const navigate = useNavigate();

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanPassword = password.trim();
    const cleanConfirm = confirmPassword.trim();

    if (cleanPassword !== cleanConfirm) {
      setErrorMsg("Passwords do not match.");
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: cleanPassword
      });

      if (error) throw error;

      setSuccessMsg("Password successfully updated! Redirecting to dashboard...");
      
      // Give the user a moment to read the success message before redirecting
      setTimeout(() => {
        navigate('/'); // App.jsx will automatically route them to their role dashboard
      }, 2000);

    } catch (err) {
      console.error("Reset Password Error:", err);
      setErrorMsg(err.message || "Failed to update password. Your reset link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '1.5rem', background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)' }}>
      <div className="card fade-in" style={{ maxWidth: '440px', width: '100%', padding: '3.5rem 2.5rem', boxShadow: 'var(--shadow-xl)' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ display: 'inline-flex', padding: '1rem', background: 'var(--primary-light)', borderRadius: '50%', marginBottom: '1rem' }}>
            <HeartPulse size={32} color="var(--primary)" />
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            Reset Password
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>Enter your new secure password below.</p>
        </div>

        {errorMsg && (
          <div style={{ background: '#fef2f2', borderLeft: '4px solid var(--danger)', padding: '0.75rem 1rem', marginBottom: '1.5rem', color: 'var(--danger)', fontSize: '0.9rem', borderRadius: 'var(--radius-sm)' }}>
             {errorMsg}
          </div>
        )}
        
        {successMsg && (
          <div style={{ background: '#f0fdf4', borderLeft: '4px solid var(--success)', padding: '0.75rem 1rem', marginBottom: '1.5rem', color: 'var(--success-dark)', fontSize: '0.9rem', borderRadius: 'var(--radius-sm)' }}>
             {successMsg}
          </div>
        )}

        <form onSubmit={handleReset}>
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <div style={{ position: 'absolute', left: '1.25rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', zIndex: 10 }}>
              <Lock size={20} />
            </div>
            <input 
              type="password" 
              className="form-control" 
              placeholder=" " 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength="6"
            />
            <label className="floating-label">New Password</label>
          </div>

          <div className="form-group" style={{ marginBottom: '2.5rem' }}>
            <div style={{ position: 'absolute', left: '1.25rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', zIndex: 10 }}>
              <Lock size={20} />
            </div>
            <input 
              type="password" 
              className="form-control" 
              placeholder=" " 
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength="6"
            />
            <label className="floating-label">Confirm Password</label>
          </div>

          <button type="submit" className="btn btn-primary btn-large" disabled={loading || successMsg} style={{ width: '100%', marginBottom: '1rem' }}>
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
