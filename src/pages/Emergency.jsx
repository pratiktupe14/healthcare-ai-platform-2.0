import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { Ambulance, MapPin, AlertCircle, Phone, Navigation } from 'lucide-react';

export default function Emergency() {
  // Simulate dynamic database fetching
  const [phoneNumber] = useState('108');
  const [callMessage, setCallMessage] = useState('');
  const [location, setLocation] = useState(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const getLiveLocation = () => {
    setIsGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setLocation({ latitude, longitude });
          setIsGettingLocation(false);
          setCallMessage('Location captured! 📍');
        },
        () => {
          setIsGettingLocation(false);
          setCallMessage('Could not get location.');
        }
      );
    } else {
      setIsGettingLocation(false);
    }
  };

  const handleCall = async () => {
    setCallMessage('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('emergency_alerts').insert({
          patient_id: user.id,
          latitude: location?.latitude || null,
          longitude: location?.longitude || null,
          status: 'Active'
        });
        
        await supabase.from('notifications').insert({
          user_id: user.id,
          title: 'SOS Alert Triggered! 🚨',
          message: 'Emergency logged. Support on the way.',
          type: 'alert'
        });
      }
    } catch (e) {
      console.error(e);
    }

    const isMobile = /iPhone|iPad|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = `tel:${phoneNumber}`;
    } else {
      setCallMessage('Call available on mobile only. Please dial 108.');
    }
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title" style={{ color: 'var(--danger)' }}>Emergency Support</h1>
        <p className="page-subtitle">Get immediate medical assistance</p>
      </div>

      <div className="card" style={{ background: 'var(--danger)', color: 'white', border: 'none', textAlign: 'center', padding: '3rem 2rem', marginBottom: '2rem' }}>
        <Ambulance size={80} style={{ margin: '0 auto 1.5rem', animation: 'pulse 1.5s infinite' }} />
        <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem', fontWeight: '800' }}>Call {phoneNumber} Ambulance</h2>
        <p style={{ fontSize: '1.25rem', marginBottom: '2rem', opacity: 0.9 }}>
          {location ? `📍 Location Shared: ${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : 'Tap to share your live location for faster response.'}
        </p>

        {!location && (
          <button 
            onClick={getLiveLocation}
            disabled={isGettingLocation}
            style={{ marginBottom: '2rem', background: 'rgba(255,255,255,0.2)', border: '1px solid white', color: 'white', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 'bold' }}
          >
            {isGettingLocation ? 'Fetching GPS...' : '📍 Share Live Location'}
          </button>
        )}
        
        {callMessage && (
          <div style={{ background: 'rgba(255, 255, 255, 0.2)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontWeight: 'bold' }}>
            {callMessage}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
          <button 
            onClick={handleCall}
          className="btn" 
          style={{ 
            background: 'white', 
            color: 'var(--danger)', 
            fontSize: '1.5rem', 
            padding: '1.5rem 3rem',
            borderRadius: 'var(--radius-full)',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}
        >
          <Phone size={28} /> Call Now ({phoneNumber})
        </button>
      </div>

        <style>{`
          @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.1); }
            100% { transform: scale(1); }
          }
        `}</style>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MapPin color="var(--primary)" /> Nearest Health Centers
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ border: '1px solid var(--border)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h4 style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>District Civil Hospital</h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Open 24/7 • Trauma Center Available</p>
                </div>
                <span className="badge badge-success">4.2 km</span>
              </div>
              <button className="btn btn-outline" style={{ width: '100%', marginTop: '0.5rem' }}><Navigation size={16} /> Get Directions</button>
            </div>
            
            <div style={{ border: '1px solid var(--border)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h4 style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>Village Primary Health Center (PHC)</h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Open 9 AM - 5 PM • First Aid Only</p>
                </div>
                <span className="badge badge-success">1.5 km</span>
              </div>
              <button className="btn btn-outline" style={{ width: '100%', marginTop: '0.5rem' }}><Navigation size={16} /> Get Directions</button>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle color="var(--primary)" /> Offline Helplines
          </h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            No internet? You can use SMS to book emergency services. Send <strong>EMERGENCY</strong> to <strong>54321</strong>.
          </p>

          <table className="data-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Number</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Ambulance</strong></td>
                <td style={{ fontSize: '1.25rem', color: 'var(--primary)', fontWeight: 'bold' }}>108</td>
              </tr>
              <tr>
                <td><strong>Police</strong></td>
                <td style={{ fontSize: '1.25rem', color: 'var(--primary)', fontWeight: 'bold' }}>100</td>
              </tr>
              <tr>
                <td><strong>Women Helpline</strong></td>
                <td style={{ fontSize: '1.25rem', color: 'var(--primary)', fontWeight: 'bold' }}>1091</td>
              </tr>
              <tr>
                <td><strong>Local Asha Worker</strong></td>
                <td style={{ fontSize: '1.25rem', color: 'var(--primary)', fontWeight: 'bold' }}>+91 98765 43210</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
