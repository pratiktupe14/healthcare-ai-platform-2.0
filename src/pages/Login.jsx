import { useState } from 'react';
import { ShieldCheck, UserCircle, Stethoscope, Pill, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Login({ setRole }) {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(null);

  const handleLogin = (role) => {
    setSelectedRole(role);
    // Simulate short network delay for OTP login
    setTimeout(() => {
      setRole(role);
      navigate(`/${role}`);
    }, 800);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--background)', padding: '2rem' }}>
      
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '80px', background: 'white', borderRadius: 'var(--radius-full)', boxShadow: 'var(--shadow-md)', marginBottom: '1rem' }}>
          <Activity size={40} color="var(--primary)" />
        </div>
        <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Rural Health AI</h1>
        <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>Secure login to your healthcare portal</p>
      </div>

      <div style={{ background: 'white', padding: '3rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', width: '100%', maxWidth: '800px' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-primary)' }}>Select Your Role</h2>
        
        <div className="grid-2">
          {/* Patient Role */}
          <button 
            onClick={() => handleLogin('patient')}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '2rem', background: '#f8fafc', border: '2px solid transparent', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'var(--transition)' }}
            onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
            onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}
          >
            <UserCircle size={48} color="var(--primary)" />
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>Patient</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Access health check, order meds, emergency</p>
          </button>

          {/* Doctor Role */}
          <button 
            onClick={() => handleLogin('doctor')}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '2rem', background: '#f8fafc', border: '2px solid transparent', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'var(--transition)' }}
            onMouseOver={(e) => e.currentTarget.style.borderColor = '#8b5cf6'}
            onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}
          >
            <Stethoscope size={48} color="#8b5cf6" />
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>Doctor</h3>
            <p style={{ color: 'var(--text-secondary)' }}>View appointments, consulting, prescriptions</p>
          </button>

          {/* Pharmacy Role */}
          <button 
            onClick={() => handleLogin('pharmacy')}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '2rem', background: '#f8fafc', border: '2px solid transparent', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'var(--transition)' }}
            onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--secondary)'}
            onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}
          >
            <Pill size={48} color="var(--secondary)" />
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>Pharmacy</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Inventory tracking, sales, prescriptions</p>
          </button>

          {/* Admin Role */}
          <button 
            onClick={() => handleLogin('admin')}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '2rem', background: '#f8fafc', border: '2px solid transparent', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'var(--transition)' }}
            onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--accent)'}
            onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}
          >
            <ShieldCheck size={48} color="var(--accent)" />
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>Admin</h3>
            <p style={{ color: 'var(--text-secondary)' }}>System control, verify users, analytics</p>
          </button>
        </div>

        {selectedRole && (
          <div style={{ marginTop: '2rem', textAlign: 'center', color: 'var(--primary)', fontWeight: 'bold' }}>
            Authenticating securely with OTP...
          </div>
        )}
      </div>
    </div>
  );
}
