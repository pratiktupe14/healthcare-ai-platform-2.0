import { Link } from 'react-router-dom';
import { 
  HeartPulse, 
  Stethoscope, 
  Search, 
  PhoneCall,
  LogIn
} from 'lucide-react';

export default function Landing() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)' }}>
      
      {/* Header element for Guest Screen */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem 2rem', background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <HeartPulse size={36} color="var(--primary)" />
          <h1 style={{ fontSize: '1.5rem', fontWeight: '800', margin: 0, color: 'var(--primary)' }}>Rural Health AI</h1>
        </div>
        <Link to="/auth" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          <LogIn size={20} /> Login / Sign Up
        </Link>
      </header>

      {/* Hero Section */}
      <main style={{ padding: '3rem 2rem', maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontSize: '3rem', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '1rem' }}>
          Your Digital Healthcare Companion
        </h2>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto 3rem auto' }}>
          Connecting rural communities with advanced AI diagnostics, trusted doctors, and local pharmacies—even on low-bandwidth networks.
        </p>

        <div className="grid-3">
          {/* Try AI Symptom Checker */}
          <Link to="/symptoms" style={{ textDecoration: 'none' }}>
            <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1.5rem', transition: 'var(--transition)' }}>
              <div style={{ width: '80px', height: '80px', background: 'var(--primary)', borderRadius: 'var(--radius-full)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', color: 'white' }}>
                <Stethoscope size={40} />
              </div>
              <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Try AI Symptom Checker</h3>
              <p style={{ color: 'var(--text-secondary)' }}>Describe your symptoms and let our AI suggest possible conditions (Guest Mode)</p>
            </div>
          </Link>

          {/* Search Doctors & Pharmacies */}
          <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1.5rem', transition: 'var(--transition)', opacity: 0.8 }}>
            <div style={{ width: '80px', height: '80px', background: 'var(--surface)', border: '2px solid var(--border)', borderRadius: 'var(--radius-full)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
              <Search size={40} />
            </div>
            <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Search Doctors & Pharmacies</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Find nearest health professionals</p>
            <span className="badge badge-warning">Login Required</span>
          </div>

          {/* Emergency Call */}
          <Link to="/emergency" style={{ textDecoration: 'none' }}>
            <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1.5rem', transition: 'var(--transition)', border: '2px solid var(--danger)' }}>
              <div style={{ width: '80px', height: '80px', background: 'var(--danger)', borderRadius: 'var(--radius-full)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', color: 'white', animation: 'pulse 1.5s infinite' }}>
                <PhoneCall size={40} />
              </div>
              <h3 style={{ fontSize: '1.5rem', color: 'var(--danger)', marginBottom: '0.5rem' }}>Emergency Call 108</h3>
              <p style={{ color: 'var(--text-secondary)' }}>Immediate ambulance and hospital routing support</p>
            </div>
          </Link>
        </div>
      </main>

      <style>{`
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
