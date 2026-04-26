import { ShieldCheck, UserCircle, Stethoscope, Pill, Globe, ArrowRight, HeartPulse } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';

export default function RoleSelection({ setRole }) {
  const navigate = useNavigate();
  const [lang, setLang] = useState('en');

  const handleRoleSelect = (selectedRole) => {
    if (selectedRole === 'guest') {
      setRole('guest');
      navigate('/guest');
    } else {
      setRole(selectedRole);
      navigate('/auth');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '2rem', position: 'relative' }}>
      
      {/* Background decoration */}
      <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(14,165,233,0.1) 0%, rgba(255,255,255,0) 70%)', zIndex: -1 }}></div>
      <div style={{ position: 'absolute', bottom: '-10%', right: '-10%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, rgba(255,255,255,0) 70%)', zIndex: -1 }}></div>

      {/* Language Selector */}
      <div className="fade-in" style={{ position: 'absolute', top: '2rem', right: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(10px)', padding: '0.5rem 1.25rem', borderRadius: 'var(--radius-full)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border-light)' }}>
        <Globe size={18} color="var(--primary)" />
        <select 
          value={lang} 
          onChange={(e) => setLang(e.target.value)}
          style={{ border: 'none', background: 'transparent', outline: 'none', fontWeight: '600', cursor: 'pointer', color: 'var(--text-primary)', fontFamily: 'Poppins' }}
        >
          <option value="en">English</option>
          <option value="hi">हिंदी (Hindi)</option>
          <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
        </select>
      </div>

      <div className="fade-in" style={{ textAlign: 'center', marginBottom: '3rem', marginTop: '2rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', background: 'white', borderRadius: 'var(--radius-full)', boxShadow: 'var(--shadow-glow)', marginBottom: '1.5rem' }}>
          <HeartPulse size={36} color="var(--primary)" />
        </div>
        <h1 style={{ fontSize: '3rem', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '0.5rem', letterSpacing: '-0.03em' }}>Rural Health AI</h1>
        <h2 style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', fontWeight: '400', maxWidth: '400px', margin: '0 auto' }}>Select your role to access personalized healthcare services.</h2>
      </div>

      <div style={{ width: '100%', maxWidth: '900px', display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        <div className="grid-2">
          {/* Patient Role */}
          <button 
            onClick={() => handleRoleSelect('patient')}
            className="card card-interactive fade-in delay-1"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '1.25rem', textAlign: 'left', background: 'white' }}
          >
            <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ padding: '1rem', background: 'var(--primary-light)', borderRadius: 'var(--radius-md)' }}>
                <UserCircle size={36} color="var(--primary-dark)" />
              </div>
              <ArrowRight size={24} color="var(--text-secondary)" style={{ opacity: 0.3 }} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>Patient</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.5' }}>Access health services, check symptoms remotely, and book appointments</p>
            </div>
          </button>

          {/* Doctor Role */}
          <button 
            onClick={() => handleRoleSelect('doctor')}
            className="card card-interactive fade-in delay-2"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '1.25rem', textAlign: 'left', background: 'white' }}
          >
            <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
               <div style={{ padding: '1rem', background: 'var(--accent-light)', borderRadius: 'var(--radius-md)' }}>
                <Stethoscope size={36} color="var(--accent)" />
              </div>
              <ArrowRight size={24} color="var(--text-secondary)" style={{ opacity: 0.3 }} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>Doctor</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.5' }}>Manage incoming patients, video consultations, and digital prescriptions</p>
            </div>
          </button>

          {/* Pharmacy Role */}
          <button 
            onClick={() => handleRoleSelect('pharmacy')}
            className="card card-interactive fade-in delay-3"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '1.25rem', textAlign: 'left', background: 'white' }}
          >
            <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
               <div style={{ padding: '1rem', background: 'var(--secondary-light)', borderRadius: 'var(--radius-md)' }}>
                <Pill size={36} color="var(--secondary-dark)" />
              </div>
              <ArrowRight size={24} color="var(--text-secondary)" style={{ opacity: 0.3 }} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>Pharmacy</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.5' }}>Manage real-time inventory, low stock alerts, and medicine orders</p>
            </div>
          </button>

          {/* Admin Role */}
          <button 
            onClick={() => handleRoleSelect('admin')}
            className="card card-interactive fade-in delay-3"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '1.25rem', textAlign: 'left', background: 'white' }}
          >
            <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
               <div style={{ padding: '1rem', background: '#fef3c7', borderRadius: 'var(--radius-md)' }}>
                <ShieldCheck size={36} color="#d97706" />
              </div>
              <ArrowRight size={24} color="var(--text-secondary)" style={{ opacity: 0.3 }} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>Admin</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.5' }}>Manage platform ecosystem, user verification, and usage analytics</p>
            </div>
          </button>
        </div>

        {/* Guest Continue */}
        <div className="fade-in delay-3" style={{ textAlign: 'center', marginTop: '1rem' }}>
          <button 
            onClick={() => handleRoleSelect('guest')}
            className="btn btn-outline" 
            style={{ padding: '1.25rem 3rem', background: 'white' }}
          >
            Continue as Guest
          </button>
        </div>
      </div>
    </div>
  );
}
