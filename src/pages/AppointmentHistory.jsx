import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Calendar, Clock, Video, Phone, MessageSquare, XCircle, CheckCircle, RefreshCw, PlusCircle } from 'lucide-react';
import VideoCall from '../components/VideoCall';

export default function AppointmentHistory() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming', 'completed', 'cancelled'
  const [activeCall, setActiveCall] = useState(null);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('appointments')
        .select('*, doctor:users!doctor_id(name)')
        .eq('patient_id', user.id)
        .order('appointment_date', { ascending: false });

      if (error) throw error;
      setAppointments(data || []);
    } catch (err) {
      console.error("Error fetching appointments:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleCancel = async (id) => {
    if (!confirm("Are you sure you want to cancel this appointment?")) return;
    try {
      await supabase.from('appointments').update({ status: 'Cancelled' }).eq('id', id);
      fetchAppointments();
    } catch (err) {
      alert("Failed to cancel: " + err.message);
    }
  };

  const getFilteredAppointments = () => {
    const today = new Date();
    today.setHours(0,0,0,0);

    return appointments.filter(apt => {
      const aptDate = new Date(apt.appointment_date);
      if (activeTab === 'upcoming') {
        return (apt.status === 'Waiting' || apt.status === 'In Progress') && aptDate >= today;
      }
      if (activeTab === 'completed') return apt.status === 'Completed';
      if (activeTab === 'cancelled') return apt.status === 'Cancelled';
      return false;
    });
  };

  const filtered = getFilteredAppointments();

  const getConsultIcon = (type) => {
    if (type === 'video') return <Video size={16} />;
    if (type === 'audio') return <Phone size={16} />;
    return <MessageSquare size={16} />;
  };

  return (
    <div className="fade-in" style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '3rem' }}>
      <div className="page-header" style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Appointment History</h1>
          <p className="page-subtitle">Manage your upcoming and past medical consultations.</p>
        </div>
        <button onClick={() => navigate('/consultation')} className="btn btn-primary" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', height: 'fit-content' }}>
          <PlusCircle size={18} /> Book New Appointment
        </button>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '2px solid var(--border)', paddingBottom: '1rem' }}>
        <button 
          onClick={() => setActiveTab('upcoming')}
          style={{ background: 'none', border: 'none', padding: '0.5rem 1rem', fontSize: '1rem', fontWeight: activeTab === 'upcoming' ? 'bold' : 'normal', color: activeTab === 'upcoming' ? 'var(--primary)' : 'var(--text-secondary)', cursor: 'pointer', position: 'relative' }}
        >
          Upcoming
          {activeTab === 'upcoming' && <div style={{ position: 'absolute', bottom: '-18px', left: 0, right: 0, height: '4px', background: 'var(--primary)', borderRadius: '4px 4px 0 0' }}></div>}
        </button>
        <button 
          onClick={() => setActiveTab('completed')}
          style={{ background: 'none', border: 'none', padding: '0.5rem 1rem', fontSize: '1rem', fontWeight: activeTab === 'completed' ? 'bold' : 'normal', color: activeTab === 'completed' ? 'var(--primary)' : 'var(--text-secondary)', cursor: 'pointer', position: 'relative' }}
        >
          Completed
          {activeTab === 'completed' && <div style={{ position: 'absolute', bottom: '-18px', left: 0, right: 0, height: '4px', background: 'var(--primary)', borderRadius: '4px 4px 0 0' }}></div>}
        </button>
        <button 
          onClick={() => setActiveTab('cancelled')}
          style={{ background: 'none', border: 'none', padding: '0.5rem 1rem', fontSize: '1rem', fontWeight: activeTab === 'cancelled' ? 'bold' : 'normal', color: activeTab === 'cancelled' ? 'var(--primary)' : 'var(--text-secondary)', cursor: 'pointer', position: 'relative' }}
        >
          Cancelled
          {activeTab === 'cancelled' && <div style={{ position: 'absolute', bottom: '-18px', left: 0, right: 0, height: '4px', background: 'var(--primary)', borderRadius: '4px 4px 0 0' }}></div>}
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>Loading history...</div>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
            <Calendar size={48} style={{ opacity: 0.2, margin: '0 auto 1rem' }} />
            <p style={{ marginBottom: '1.5rem' }}>No {activeTab} appointments found.</p>
            {activeTab === 'upcoming' && (
              <button onClick={() => navigate('/consultation')} className="btn btn-primary" style={{ margin: '0 auto' }}>
                Book Your First Appointment
              </button>
            )}
          </div>
        ) : (
          filtered.map(apt => (
            <div key={apt.id} className="card fade-in" style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}>
              
              <div style={{ background: 'var(--primary-light)', padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center', minWidth: '100px' }}>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--primary-dark)', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  {new Date(apt.appointment_date).toLocaleString('default', { month: 'short' })}
                </p>
                <p style={{ margin: 0, fontSize: '2rem', color: 'var(--primary)', fontWeight: '800', lineHeight: 1 }}>
                  {new Date(apt.appointment_date).getDate()}
                </p>
              </div>

              <div style={{ flex: 1, minWidth: '250px' }}>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>{apt.doctor?.name || 'Doctor'}</h3>
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Clock size={14} /> {apt.appointment_time || 'TBD'}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', textTransform: 'capitalize' }}>
                    {getConsultIcon(apt.consultation_type)} {apt.consultation_type || 'Video'} Consult
                  </span>
                  {apt.symptoms && (
                    <span style={{ background: '#f1f5f9', padding: '0.1rem 0.5rem', borderRadius: '4px' }}>
                      Issue: {apt.symptoms.substring(0, 30)}{apt.symptoms.length > 30 ? '...' : ''}
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: '150px' }}>
                {activeTab === 'upcoming' && (
                  <>
                    <button 
                      onClick={() => setActiveCall(apt)}
                      className="btn btn-primary" 
                      style={{ width: '100%' }}
                      disabled={apt.status !== 'In Progress'}
                    >
                      {apt.status === 'In Progress' ? 'Join Now' : 'Waiting for Doctor'}
                    </button>
                    <button 
                      onClick={() => handleCancel(apt.id)}
                      className="btn btn-outline" 
                      style={{ width: '100%', borderColor: 'var(--danger)', color: 'var(--danger)' }}
                    >
                      Cancel
                    </button>
                  </>
                )}
                {activeTab === 'completed' && (
                  <>
                    <button className="btn" style={{ background: '#ecfdf5', color: '#10b981', border: '1px solid #10b981', cursor: 'default' }}>
                      <CheckCircle size={16} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'middle' }} /> Completed
                    </button>
                    <button onClick={() => navigate('/consultation')} className="btn btn-primary" style={{ width: '100%' }}>
                      <RefreshCw size={16} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'middle' }} /> Rebook
                    </button>
                  </>
                )}
                {activeTab === 'cancelled' && (
                  <button className="btn" style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #ef4444', cursor: 'default' }}>
                    <XCircle size={16} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'middle' }} /> Cancelled
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {activeCall && (
        <VideoCall 
          appointment={activeCall} 
          onEnd={() => setActiveCall(null)}
          isDoctor={false}
        />
      )}
    </div>
  );
}
