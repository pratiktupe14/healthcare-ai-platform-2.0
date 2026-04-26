import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Clock, Plus, Trash2, CheckCircle, XCircle, AlertCircle, Calendar, Activity } from 'lucide-react';

export default function MedicineReminders() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form State
  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [reminderDate, setReminderDate] = useState(new Date().toISOString().split('T')[0]);
  const [reminderTime, setReminderTime] = useState('');
  const [repeatType, setRepeatType] = useState('Once');
  const [note, setNote] = useState('');

  useEffect(() => {
    fetchReminders();
    
    // Auto populate next minute for testing convenience
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1);
    setReminderTime(now.toTimeString().slice(0, 5));
  }, []);

  const fetchReminders = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('medicine_reminders')
        .select('*')
        .eq('patient_id', user.id)
        .order('reminder_date', { ascending: false })
        .order('reminder_time', { ascending: false });

      if (error) throw error;
      setReminders(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReminder = async (e) => {
    e.preventDefault();
    if (!medicineName || !dosage || !reminderDate || !reminderTime) return;

    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase.from('medicine_reminders').insert({
        patient_id: user.id,
        medicine_name: medicineName,
        dosage,
        reminder_date: reminderDate,
        reminder_time: reminderTime,
        repeat_type: repeatType,
        note
      });

      if (error) throw error;

      alert('Reminder saved successfully!');
      setShowAddForm(false);
      
      // Reset form
      setMedicineName('');
      setDosage('');
      setNote('');
      
      fetchReminders();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this reminder?')) return;
    try {
      await supabase.from('medicine_reminders').delete().eq('id', id);
      setReminders(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const calculateAdherence = () => {
    const past = reminders.filter(r => r.status !== 'Pending');
    if (past.length === 0) return { taken: 0, missed: 0, percent: 0 };
    const taken = past.filter(r => r.status === 'Taken').length;
    const missed = past.filter(r => r.status === 'Missed').length;
    return { taken, missed, percent: Math.round((taken / past.length) * 100) };
  };

  const stats = calculateAdherence();

  return (
    <div className="fade-in" style={{ paddingBottom: '3rem', maxWidth: '1000px', margin: '0 auto' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Medicine Reminders</h1>
          <p className="page-subtitle">Track your medication and adhere to your prescriptions.</p>
        </div>
        <button onClick={() => setShowAddForm(!showAddForm)} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {showAddForm ? <XCircle size={20} /> : <Plus size={20} />}
          {showAddForm ? 'Cancel' : 'Add Reminder'}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleSaveReminder} className="card fade-in" style={{ marginBottom: '2rem', borderTop: '4px solid var(--primary)' }}>
          <h3 style={{ marginBottom: '1.5rem' }}>Create New Reminder</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div className="form-control">
              <label>Medicine Name *</label>
              <input type="text" value={medicineName} onChange={e => setMedicineName(e.target.value)} required placeholder="e.g. Paracetamol" />
            </div>
            <div className="form-control">
              <label>Dosage *</label>
              <input type="text" value={dosage} onChange={e => setDosage(e.target.value)} required placeholder="e.g. 500mg, 1 Tablet" />
            </div>
            <div className="form-control">
              <label>Date *</label>
              <input type="date" value={reminderDate} onChange={e => setReminderDate(e.target.value)} required />
            </div>
            <div className="form-control">
              <label>Time *</label>
              <input type="time" value={reminderTime} onChange={e => setReminderTime(e.target.value)} required />
            </div>
            <div className="form-control">
              <label>Repeat Mode</label>
              <select value={repeatType} onChange={e => setRepeatType(e.target.value)}>
                <option value="Once">Just Once</option>
                <option value="Daily">Daily</option>
              </select>
            </div>
          </div>
          
          <div className="form-control" style={{ marginBottom: '1.5rem' }}>
            <label>Instructions / Note</label>
            <input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Take after food" />
          </div>

          <div style={{ textAlign: 'right' }}>
            <button type="submit" disabled={saving} className="btn btn-primary" style={{ padding: '0.75rem 2rem' }}>
              {saving ? 'Saving...' : 'Save Reminder'}
            </button>
          </div>
        </form>
      )}

      {/* Adherence Tracking */}
      {!loading && reminders.length > 0 && (
        <div className="grid-3" style={{ marginBottom: '2rem' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
             <div style={{ background: 'var(--success-light)', color: 'var(--success)', padding: '1rem', borderRadius: '50%' }}>
               <CheckCircle size={32} />
             </div>
             <div>
               <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Doses Taken</p>
               <h2 style={{ fontSize: '2rem', margin: 0 }}>{stats.taken}</h2>
             </div>
          </div>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
             <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '1rem', borderRadius: '50%' }}>
               <XCircle size={32} />
             </div>
             <div>
               <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Missed Doses</p>
               <h2 style={{ fontSize: '2rem', margin: 0 }}>{stats.missed}</h2>
             </div>
          </div>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'var(--primary-dark)', color: 'white' }}>
             <div style={{ background: 'rgba(255,255,255,0.2)', padding: '1rem', borderRadius: '50%' }}>
               <Activity size={32} />
             </div>
             <div>
               <p style={{ opacity: 0.8, fontSize: '0.9rem' }}>Adherence Score</p>
               <h2 style={{ fontSize: '2rem', margin: 0 }}>{stats.percent}%</h2>
             </div>
          </div>
        </div>
      )}

      {/* Reminder History */}
      <div className="card">
        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Calendar size={20} /> Your Schedule</h3>
        
        {loading ? (
          <p>Loading...</p>
        ) : reminders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', opacity: 0.5 }}>
            <Clock size={48} style={{ margin: '0 auto 1rem auto' }} />
            <p>No reminders setup. Click "Add Reminder" to start tracking.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Dosage</th>
                  <th>Schedule</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {reminders.map(rem => (
                  <tr key={rem.id}>
                    <td style={{ fontWeight: 'bold' }}>{rem.medicine_name}</td>
                    <td>{rem.dosage}</td>
                    <td>
                      {rem.reminder_date} at {rem.reminder_time ? rem.reminder_time.slice(0, 5) : ''} 
                      <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{rem.repeat_type}</span>
                    </td>
                    <td>
                      <span className={`badge ${rem.status === 'Taken' ? 'badge-success' : rem.status === 'Missed' ? 'badge-danger' : 'badge-warning'}`}>
                        {rem.status}
                      </span>
                    </td>
                    <td>
                      <button onClick={() => handleDelete(rem.id)} className="btn btn-outline" style={{ padding: '0.4rem', color: 'var(--danger)', borderColor: 'var(--danger)' }}>
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
