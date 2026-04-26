import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { 
  HeartPulse, Activity, Menu, X, Users, LogOut, Globe, Bell, Search, Clock, MessageCircle, FileText, Stethoscope, Pill, Home, Calendar, ShoppingBag, AlarmClock, AlertCircle, User
} from 'lucide-react';

export default function ProtectedLayout({ role, onLogout, onSwitchRole }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lang, setLang] = useState(localStorage.getItem('rh_lang') || 'en');
  const [userProfile, setUserProfile] = useState(null);
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        
        // Profile
        const { data } = await supabase.from('users').select('*').eq('id', user.id).maybeSingle();
        setUserProfile(data);

        // Notifications
        const fetchNotifs = async () => {
          const { data: notifData } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(10);
          setNotifications(notifData || []);
          setUnreadCount(notifData?.filter(n => !n.is_read).length || 0);
        };
        fetchNotifs();

        // Real-time listener for notifications
        const channel = supabase.channel(`notifs_${user.id}`)
          .on('postgres_changes', { 
            event: 'INSERT', 
            schema: 'public', 
            table: 'notifications',
            filter: `user_id=eq.${user.id}` 
          }, (payload) => {
             setNotifications(prev => [payload.new, ...prev.slice(0, 9)]);
             setUnreadCount(c => c + 1);
             // Optional: Browser Notification
             if (Notification.permission === 'granted') {
               new Notification(payload.new.title, { body: payload.new.message });
             }
          })
          .subscribe();

        return () => supabase.removeChannel(channel);
      } catch (err) {
        console.error("Initialization error:", err);
      }
    };
    fetchProfile();
  }, []);

  const markAllRead = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const handleLogoutClick = () => {
    onLogout();
    navigate('/auth');
  };

  const safeRole = (role || 'user').toLowerCase();

  return (
    <div className="app-container" style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Simple Sidebar */}
      <aside style={{ 
        width: sidebarOpen ? '260px' : '0', 
        transition: '0.3s', 
        overflow: 'hidden',
        background: '#f8fafc',
        borderRight: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        top: 0, bottom: 0, left: 0, zIndex: 50
      }} className={sidebarOpen ? 'sidebar-open' : ''}>
         <div style={{ padding: '2rem', borderBottom: '1px solid #e2e8f0' }}>
            <h2 style={{ margin: 0, color: 'var(--primary)', fontSize: '1.2rem' }}>Rural Health</h2>
            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{safeRole.toUpperCase()} PORTAL</span>
         </div>
         <nav style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
            <NavLink to="/patient" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Home size={18} /> Home
            </NavLink>
            
            {safeRole === 'doctor' && (
              <>
                <NavLink to="/doctor?tab=queue" className="nav-item">Queue</NavLink>
                <NavLink to="/doctor?tab=patients" className="nav-item">Patients</NavLink>
                <NavLink to="/chat" className="nav-item">Messages</NavLink>
                <NavLink to="/doctor?tab=profile" className="nav-item">Profile</NavLink>
              </>
            )}

            {safeRole === 'patient' && (
              <>
                <NavLink to="/patient-symptoms" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Activity size={18} /> AI Symptom Checker
                </NavLink>
                <NavLink to="/history" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Calendar size={18} /> Appointments
                </NavLink>
                <NavLink to="/records" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <FileText size={18} /> Health Records
                </NavLink>
                <NavLink to="/patient-pharmacy" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <ShoppingBag size={18} /> Pharmacy / Medicines
                </NavLink>
                <NavLink to="/reminders" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <AlarmClock size={18} /> Medicine Reminders
                </NavLink>
                <NavLink to="/chat" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <MessageCircle size={18} /> Messenger
                </NavLink>
                <NavLink to="/patient#notifications" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Bell size={18} /> Notifications
                </NavLink>
                <NavLink to="/patient-emergency" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <AlertCircle size={18} /> Emergency
                </NavLink>
                <NavLink to="profile" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <User size={18} /> Profile
                </NavLink>
              </>
            )}
         </nav>
         <div style={{ padding: '1rem', borderTop: '1px solid #e2e8f0' }}>
            <button onClick={onSwitchRole} className="btn btn-outline" style={{ width: '100%', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <Users size={16} /> Switch Role
            </button>
            <button onClick={handleLogoutClick} className="btn btn-outline" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--danger)', borderColor: 'var(--danger-light)' }}>
              <LogOut size={16} /> Logout
            </button>
         </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, marginLeft: sidebarOpen ? '260px' : '0', transition: '0.3s' }}>
         <header style={{ padding: '1rem 2rem', background: 'white', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 40 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="btn btn-ghost" style={{ padding: '0.5rem' }}>
                 {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold' }}>Dashboard</h2>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
               {/* Language selector */}
               <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f1f5f9', padding: '0.4rem 0.8rem', borderRadius: '2rem' }}>
                  <Globe size={16} />
                  <select 
                    value={lang} 
                    onChange={(e) => { setLang(e.target.value); localStorage.setItem('rh_lang', e.target.value); }}
                    style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.85rem' }}
                  >
                    <option value="en">EN</option>
                    <option value="hi">HI</option>
                    <option value="mr">MR</option>
                  </select>
               </div>

               {/* Notifications */}
               <div style={{ position: 'relative' }}>
                  <button 
                    onClick={() => { setNotifOpen(!notifOpen); if(!notifOpen) markAllRead(); }} 
                    className="btn btn-ghost" 
                    style={{ padding: '0.5rem', position: 'relative' }}
                  >
                    <Bell size={24} />
                    {unreadCount > 0 && (
                      <span style={{ position: 'absolute', top: '2px', right: '2px', background: 'var(--danger)', color: 'white', fontSize: '0.65rem', padding: '2px 5px', borderRadius: '10px', fontWeight: 'bold', minWidth: '18px', textAlign: 'center', border: '2px solid white' }}>
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="card fade-in" style={{ position: 'fixed', top: '70px', right: '20px', width: '320px', zIndex: 100, padding: 0, boxShadow: '0 10px 25px rgba(0,0,0,0.1)', border: '1px solid var(--border-light)', background: 'white' }}>
                      <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h4 style={{ margin: 0 }}>Notifications</h4>
                        <button onClick={() => setNotifOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}><X size={16} /></button>
                      </div>
                      <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        {notifications.length === 0 ? (
                          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No notifications yet.</div>
                        ) : (
                          notifications.map(n => (
                            <div key={n.id} style={{ padding: '1rem', borderBottom: '1px solid #f1f5f9', background: n.is_read ? 'white' : '#f8fafc', transition: '0.2s' }}>
                              <div style={{ fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--text-primary)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: n.type === 'appointment' ? 'var(--primary)' : n.type === 'order' ? 'var(--success)' : 'var(--info)', flexShrink: 0 }}></div>
                                {n.title}
                              </div>
                              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0.5rem 0.9rem', lineHeight: '1.4' }}>{n.message}</p>
                              <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginLeft: '0.9rem' }}>{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                            </div>
                          ))
                        )}
                      </div>
                      {notifications.length > 0 && (
                        <div style={{ padding: '0.75rem', textAlign: 'center', borderTop: '1px solid var(--border-light)' }}>
                          <button onClick={() => { setNotifOpen(false); navigate(`/${safeRole}#notifications`); }} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer' }}>View All Notifications</button>
                        </div>
                      )}
                    </div>
                  )}
               </div>

               {/* Profile */}
               <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ textAlign: 'right' }} className="hidden md:block">
                     <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>{userProfile?.name || 'User'}</div>
                     <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{safeRole.toUpperCase()}</div>
                  </div>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                     <Users size={20} color="var(--primary)" />
                  </div>
               </div>
            </div>
         </header>
         <div style={{ padding: '2rem' }}>
            <Outlet context={{ lang, role: safeRole }} />
         </div>
      </main>

      <style>{`
        .nav-item {
          padding: 0.75rem 1rem;
          text-decoration: none;
          color: #475569;
          border-radius: 0.5rem;
          display: block;
          transition: 0.2s;
        }
        .nav-item:hover { background: #f1f5f9; color: var(--primary); }
        .nav-item.active { background: var(--primary-light); color: var(--primary); font-weight: 600; }
        @media (max-width: 768px) {
          main { margin-left: 0 !important; }
        }
      `}</style>
    </div>
  );
}
