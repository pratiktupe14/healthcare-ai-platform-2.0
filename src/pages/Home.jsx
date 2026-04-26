import { Link } from 'react-router-dom';
import { 
  Stethoscope, 
  Pill, 
  PhoneCall, 
  Calendar,
  CloudLightning,
  Activity
} from 'lucide-react';

export default function Home() {
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Welcome to Rural Health AI</h1>
        <p className="page-subtitle">Your digital healthcare companion</p>
      </div>

      <div className="grid-3">
        {/* Quick Actions */}
        <Link to="/symptoms" style={{ textDecoration: 'none' }}>
          <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '2rem' }}>
            <div className="stat-icon" style={{ width: '80px', height: '80px', marginBottom: '1rem', background: 'var(--primary)', color: 'white' }}>
              <Stethoscope size={40} />
            </div>
            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Check Symptoms</h3>
            <p style={{ color: 'var(--text-secondary)' }}>AI-powered disease prediction</p>
          </div>
        </Link>

        <Link to="/pharmacy" style={{ textDecoration: 'none' }}>
          <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '2rem' }}>
            <div className="stat-icon" style={{ width: '80px', height: '80px', marginBottom: '1rem', background: 'var(--secondary)', color: 'white' }}>
              <Pill size={40} />
            </div>
            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Order Medicines</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Check nearby pharmacy stock</p>
          </div>
        </Link>
        
        <Link to="/emergency" style={{ textDecoration: 'none' }}>
          <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '2rem', border: '2px solid var(--danger)' }}>
            <div className="stat-icon" style={{ width: '80px', height: '80px', marginBottom: '1rem', background: 'var(--danger)', color: 'white' }}>
              <PhoneCall size={40} />
            </div>
            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--danger)' }}>Emergency Help</h3>
            <p style={{ color: 'var(--text-secondary)' }}>One-click ambulance (108)</p>
          </div>
        </Link>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Activity color="var(--primary)" /> 
          Health Updates & Alerts
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ padding: '1rem', background: '#fef2f2', borderLeft: '4px solid var(--danger)', borderRadius: 'var(--radius-sm)' }}>
            <h4 style={{ color: 'var(--danger)', marginBottom: '0.25rem' }}>Dengue Alert</h4>
            <p style={{ fontSize: '0.95rem' }}>High cases of dengue reported in your district. Please ensure there is no stagnant water near your home.</p>
          </div>
          <div style={{ padding: '1rem', background: '#f0fdf4', borderLeft: '4px solid var(--secondary)', borderRadius: 'var(--radius-sm)' }}>
            <h4 style={{ color: 'var(--secondary)', marginBottom: '0.25rem' }}>Pharmacy Stock Refilled</h4>
            <p style={{ fontSize: '0.95rem' }}>Paracetamol and ORS are now back in stock at the primary health center.</p>
          </div>
        </div>
      </div>
    </>
  );
}
