import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Database, CheckCircle, XCircle, Trash2, RefreshCw, FileEdit, Plus } from 'lucide-react';

export default function TestCRUD() {
  const [session, setSession] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        addLog("success", "Authenticated Session Found: " + session.user.email);
        fetchReminders(session.user.id);
      } else {
        addLog("error", "No Active Session. RLS will block CRUD operations. Please log in first.");
      }
    });
  }, []);

  const addLog = (type, message) => {
    setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), type, message }]);
  };

  const fetchReminders = async (userId) => {
    setLoading(true);
    addLog("info", "READ: Fetching medicine_reminders for current user...");
    try {
      const { data, error } = await supabase
        .from('medicine_reminders')
        .select('*')
        .eq('patient_id', userId);

      if (error) throw error;
      setReminders(data || []);
      addLog("success", `READ: Fetched ${data?.length || 0} records successfully.`);
    } catch (err) {
      addLog("error", "READ Failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const createReminder = async () => {
    if (!session) return;
    setLoading(true);
    addLog("info", "CREATE: Inserting new medicine_reminder...");
    try {
      const { data, error } = await supabase
        .from('medicine_reminders')
        .insert({
          patient_id: session.user.id,
          medicine_name: "Test Aspirin " + Math.floor(Math.random() * 100),
          reminder_time: "08:00:00",
          status: "Active"
        })
        .select();

      if (error) throw error;
      addLog("success", `CREATE: Inserted record ID ${data[0].id}.`);
      setReminders(prev => [...prev, data[0]]);
    } catch (err) {
      addLog("error", "CREATE Failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateReminder = async (id) => {
    setLoading(true);
    addLog("info", `UPDATE: Modifying record ID ${id}...`);
    try {
      const newTime = `0${Math.floor(Math.random() * 9)}:00:00`;
      const { data, error } = await supabase
        .from('medicine_reminders')
        .update({ reminder_time: newTime })
        .eq('id', id)
        .select();

      if (error) throw error;
      addLog("success", `UPDATE: Changed reminder_time to ${newTime}.`);
      setReminders(prev => prev.map(r => r.id === id ? data[0] : r));
    } catch (err) {
      addLog("error", "UPDATE Failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteReminder = async (id) => {
    setLoading(true);
    addLog("info", `DELETE: Removing record ID ${id}...`);
    try {
      const { error } = await supabase
        .from('medicine_reminders')
        .delete()
        .eq('id', id);

      if (error) throw error;
      addLog("success", `DELETE: Record removed successfully.`);
      setReminders(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      addLog("error", "DELETE Failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <Database size={32} color="var(--primary)" />
        <h1 style={{ margin: 0, color: 'var(--text-primary)' }}>Phase 3: Database & RLS Testing</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        
        {/* Control Panel */}
        <div className="card" style={{ padding: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>CRUD Operations</h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <button className="btn btn-primary" onClick={createReminder} disabled={loading || !session} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <Plus size={18} /> CREATE: Add Mock Reminder
            </button>
            <button className="btn btn-outline" onClick={() => fetchReminders(session?.user?.id)} disabled={loading || !session} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <RefreshCw size={18} /> READ: Refresh Data
            </button>
          </div>

          <h3 style={{ marginTop: '2rem', marginBottom: '1rem', fontSize: '1.1rem' }}>Current Data:</h3>
          {reminders.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No records found. Create one above.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {reminders.map(r => (
                <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--background)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                  <div>
                    <strong style={{ display: 'block' }}>{r.medicine_name}</strong>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{r.reminder_time} | {r.status}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button onClick={() => updateReminder(r.id)} disabled={loading} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer' }}><FileEdit size={16} /></button>
                    <button onClick={() => deleteReminder(r.id)} disabled={loading} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}><Trash2 size={16} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Logs */}
        <div className="card" style={{ padding: '2rem', background: '#0f172a', color: '#f8fafc' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', color: 'white' }}>Execution Logs</h2>
          <div style={{ height: '400px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {logs.map((log, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', fontSize: '0.9rem', borderBottom: '1px solid #1e293b', paddingBottom: '0.5rem' }}>
                <span style={{ color: '#64748b', whiteSpace: 'nowrap' }}>[{log.time}]</span>
                {log.type === 'success' && <CheckCircle size={16} color="#22c55e" style={{ flexShrink: 0, marginTop: '2px' }} />}
                {log.type === 'error' && <XCircle size={16} color="#ef4444" style={{ flexShrink: 0, marginTop: '2px' }} />}
                {log.type === 'info' && <RefreshCw size={16} color="#3b82f6" style={{ flexShrink: 0, marginTop: '2px' }} />}
                <span style={{ color: log.type === 'error' ? '#ef4444' : '#e2e8f0', wordBreak: 'break-word' }}>{log.message}</span>
              </div>
            ))}
            <div style={{ float:"left", clear: "both" }}></div>
          </div>
        </div>

      </div>
    </div>
  );
}
