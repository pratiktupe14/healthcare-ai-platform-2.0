import { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { BellRing, CheckCircle, Clock, XCircle } from 'lucide-react';

export default function ReminderService() {
  const [activeReminders, setActiveReminders] = useState([]);
  const audioRef = useRef(null);

  useEffect(() => {
    // Check reminders every 30 seconds
    const checkInterval = setInterval(checkReminders, 30000);
    // Initial check
    checkReminders();

    return () => clearInterval(checkInterval);
  }, []);

  const checkReminders = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const now = new Date();
      // Format as YYYY-MM-DD
      const currentDate = now.toISOString().split('T')[0];
      // Format as HH:MM
      const currentTime = now.toTimeString().slice(0, 5);

      const { data, error } = await supabase
        .from('medicine_reminders')
        .select('*')
        .eq('patient_id', user.id)
        .eq('status', 'Pending')
        .lte('reminder_date', currentDate); // Allow today or past days

      if (error) throw error;

      if (data && data.length > 0) {
        const triggered = data.filter(rem => {
          // If it's today, check time. If past day, it's overdue so trigger anyway.
          if (rem.reminder_date < currentDate) return true;
          return rem.reminder_time <= currentTime;
        });

        if (triggered.length > 0) {
          // Filter out ones already active in state to prevent re-triggering audio if already ringing
          setActiveReminders(prev => {
            const newReminders = triggered.filter(t => !prev.find(p => p.id === t.id));
            if (newReminders.length > 0) {
              playAlarm();
              showBrowserNotification(newReminders);
              return [...prev, ...newReminders];
            }
            return prev;
          });
        }
      }
    } catch (err) {
      console.error('Reminder Check Error:', err);
    }
  };

  const playAlarm = () => {
    if (!audioRef.current) {
      // Using a highly reliable public domain alarm sound from Google
      audioRef.current = new Audio('https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg');
      audioRef.current.loop = true;
    }
    audioRef.current.play().catch(e => {
      console.log('Audio play blocked by browser. User must interact first.', e);
      alert("Medicine Time! (Audio was blocked by your browser)");
    });
  };

  const stopAlarm = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  const showBrowserNotification = (reminders) => {
    if (!("Notification" in window)) return;
    
    if (Notification.permission === "granted") {
      reminders.forEach(async (rem) => {
        new Notification(`Medicine Reminder: ${rem.medicine_name}`, {
          body: `Time to take your ${rem.dosage}. Note: ${rem.note || 'None'}`,
          icon: 'https://cdn-icons-png.flaticon.com/512/3024/3024310.png'
        });

        // Save to Database Notifications
        await supabase.from('notifications').insert({
          user_id: rem.patient_id,
          title: `Medicine Time: ${rem.medicine_name} 💊`,
          message: `It's time for your ${rem.dosage}. Instructions: ${rem.note || 'Take as directed'}.`,
          type: 'reminder'
        });
      });
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then(permission => {
        if (permission === "granted") {
          showBrowserNotification(reminders);
        }
      });
    }
  };

  const handleAction = async (reminder, action) => {
    try {
      if (action === 'Taken' || action === 'Missed') {
        // Update status in DB
        await supabase.from('medicine_reminders').update({ status: action }).eq('id', reminder.id);
        
        // Remove from active
        setActiveReminders(prev => {
          const next = prev.filter(r => r.id !== reminder.id);
          if (next.length === 0) stopAlarm();
          return next;
        });
      } else if (action === 'Snooze') {
        // Add 10 mins to time
        const [hours, minutes] = reminder.reminder_time.split(':').map(Number);
        const dateObj = new Date();
        dateObj.setHours(hours, minutes + 10);
        const newTime = dateObj.toTimeString().slice(0, 5);
        
        await supabase.from('medicine_reminders').update({ reminder_time: newTime }).eq('id', reminder.id);
        
        // Remove from active, will trigger again later
        setActiveReminders(prev => {
          const next = prev.filter(r => r.id !== reminder.id);
          if (next.length === 0) stopAlarm();
          return next;
        });
      }
    } catch (err) {
      alert('Error updating reminder: ' + err.message);
    }
  };

  if (activeReminders.length === 0) return null;

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="fade-in" style={{ width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {activeReminders.map(rem => (
          <div key={rem.id} className="card" style={{ background: 'white', borderTop: '4px solid var(--danger)', animation: 'shake 0.5s ease-in-out infinite alternate' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ background: '#fef2f2', color: 'var(--danger)', padding: '1rem', borderRadius: '50%' }}>
                <BellRing size={32} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem', color: 'var(--danger)' }}>Medicine Time!</h3>
                <p style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{rem.medicine_name} - {rem.dosage}</p>
                {rem.note && <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{rem.note}</p>}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <button onClick={() => handleAction(rem, 'Taken')} className="btn btn-success" style={{ width: '100%', padding: '1rem', fontSize: '1rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                <CheckCircle size={20} /> I took it
              </button>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button onClick={() => handleAction(rem, 'Snooze')} className="btn btn-warning" style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                  <Clock size={18} /> Snooze (10m)
                </button>
                <button onClick={() => handleAction(rem, 'Missed')} className="btn btn-outline" style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                  <XCircle size={18} /> Skip
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <style>{`
        @keyframes shake {
          0% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          50% { transform: translateX(5px); }
          75% { transform: translateX(-5px); }
          100% { transform: translateX(5px); }
        }
      `}</style>
    </div>
  );
}
