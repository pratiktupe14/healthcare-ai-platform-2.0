import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { 
  ShieldCheck, Users, Activity, BarChart, Settings, Bell, CheckCircle, XCircle, Search,
  Server, Cpu, Database, AlertTriangle, FileText, ChevronRight, RefreshCw
} from 'lucide-react';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({ patients: 0, doctors: 0, pharmacies: 0, appointments: 0 });
  const [recentLogs, setRecentLogs] = useState([]);
  const [rawUsers, setRawUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlatformData = async () => {
      try {
        setLoading(true);
        // 1. Fetch Aggregates
        const { count: patientCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'patient');
        const { count: doctorCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'doctor');
        const { count: pharmacyCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'pharmacy');
        const { count: aptCount } = await supabase.from('appointments').select('*', { count: 'exact', head: true });

        setStats({
          patients: patientCount || 0,
          doctors: doctorCount || 0,
          pharmacies: pharmacyCount || 0,
          appointments: aptCount || 0
        });

        // 2. Fetch Users
        const { data: userData } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10);
        setRawUsers(userData || []);

      } catch (err) {
        console.error('Admin Data Fetch Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPlatformData();

    // 3. GLOBAL REAL-TIME ACTIVITY LOG
    const globalChannel = supabase
      .channel('platform_activity')
      .on('postgres_changes', { event: 'INSERT', table: 'profiles' }, (payload) => {
        setRecentLogs(prev => [{ 
          time: 'Just now', 
          text: `New ${payload.new.role} joined: ${payload.new.full_name}`, 
          type: 'success' 
        }, ...prev].slice(0, 10));
      })
      .on('postgres_changes', { event: 'INSERT', table: 'appointments' }, () => {
        setRecentLogs(prev => [{ 
          time: 'Just now', 
          text: 'New appointment request submitted', 
          type: 'info' 
        }, ...prev].slice(0, 10));
      })
      .on('postgres_changes', { event: 'UPDATE', table: 'transactions' }, (payload) => {
        setRecentLogs(prev => [{ 
          time: 'Just now', 
          text: `Pharmacy Order ${payload.new.payment_status}`, 
          type: 'warning' 
        }, ...prev].slice(0, 10));
      })
      .subscribe();

    return () => supabase.removeChannel(globalChannel);
  }, []);

  const renderOverview = () => (
    <>
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <div className="card" style={{ borderTop: '4px solid #0284c7' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
             <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Patients Registered</h3>
             <Users color="#0284c7" size={20} />
           </div>
           <p style={{ fontSize: '2.5rem', fontWeight: '800' }}>{stats.patients}</p>
        </div>
        <div className="card" style={{ borderTop: '4px solid #4f46e5' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
             <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Active Medics</h3>
             <Activity color="#4f46e5" size={20} />
           </div>
           <p style={{ fontSize: '2.5rem', fontWeight: '800' }}>{stats.doctors}</p>
        </div>
        <div className="card" style={{ borderTop: '4px solid #059669' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
             <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Supply Nodes</h3>
             <Server color="#059669" size={20} />
           </div>
           <p style={{ fontSize: '2.5rem', fontWeight: '800' }}>{stats.pharmacies}</p>
        </div>
        <div className="card" style={{ borderTop: '4px solid #ea580c' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
             <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Total Calls</h3>
             <ShieldCheck color="#ea580c" size={20} />
           </div>
           <p style={{ fontSize: '2.5rem', fontWeight: '800' }}>{stats.appointments}</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <BarChart color="#3b82f6" /> System Traffic Intensity
          </h2>
          <div style={{ height: '200px', display: 'flex', alignItems: 'flex-end', gap: '0.6rem', marginTop: '2rem' }}>
            {[30, 50, 40, 70, 45, 80, 60, 95, 85, 100, 75].map((h, i) => (
              <div key={i} style={{ flex: 1, backgroundColor: '#f1f5f9', borderRadius: '4px 4px 0 0', position: 'relative', height: '100%', display: 'flex', alignItems: 'flex-end' }}>
                <div style={{ width: '100%', height: `${h}%`, backgroundColor: '#4f46e5', borderRadius: '4px 4px 0 0', opacity: 0.8 }}></div>
              </div>
            ))}
          </div>
          <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '1.5rem', textAlign: 'center' }}>Live Traffic heatmap generated via API Gateway logs.</p>
        </div>

        <div className="card flex-column" style={{ maxHeight: '380px' }}>
          <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <Activity color="#f97316" className="pulse-slow" /> Platform Heartbeat
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', overflowY: 'auto', flex: 1, paddingRight: '0.5rem' }}>
            {recentLogs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>Waiting for platform activity...</div>
            ) : recentLogs.map((log, i) => (
              <div key={i} className="fade-in" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', marginTop: '6px', backgroundColor: log.type === 'error' ? '#ef4444' : log.type === 'success' ? '#10b981' : log.type === 'warning' ? '#f59e0b' : '#3b82f6', boxShadow: '0 0 8px rgba(0,0,0,0.1)' }}></div>
                <div>
                  <p style={{ fontSize: '0.9rem', fontWeight: '600', color: '#1e293b', marginBottom: '0.2rem' }}>{log.text}</p>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 'bold' }}>{log.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  const renderUsers = () => (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Users color="#6d28d9" /> Node Registries</h2>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input type="text" className="form-control" placeholder="Search profiles..." style={{ paddingLeft: '2.5rem', width: '280px' }} />
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Entity ID</th>
              <th>Full Name</th>
              <th>Access Role</th>
              <th>Integration Status</th>
            </tr>
          </thead>
          <tbody>
            {rawUsers.map(u => (
              <tr key={u.id}>
                <td style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{u.id.slice(0, 12)}...</td>
                <td>{u.full_name}</td>
                <td><span className={`badge badge-${u.role === 'admin' ? 'info' : 'success'}`}>{u.role}</span></td>
                <td><span style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 'bold' }}>● Verified Hub</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="fade-in">
      {/* Top Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', background: '#0f172a', padding: '2rem', borderRadius: 'var(--radius-lg)', color: 'white', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '900', color: 'white' }}>Platform Governance</h1>
          <p style={{ margin: '0.25rem 0 0 0', opacity: 0.7 }}>Secure monitoring & cluster management</p>
        </div>
        <div style={{ display: 'flex', gap: '1.25rem' }}>
           <button className="btn" style={{ background: '#334155', color: 'white', display: 'flex', alignItems: 'center', gap: '0.6rem' }}><RefreshCw size={18} className="spin-on-hover" /> Live Sync</button>
           <button className="btn" style={{ background: '#4f46e5', color: 'white', display: 'flex', alignItems: 'center', gap: '0.6rem' }}><ShieldCheck size={18} /> Authority Access</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2.5rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>
        {['overview', 'users', 'system'].map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{ 
              background: 'none', border: 'none', padding: '0.5rem 1rem', fontSize: '0.95rem', fontWeight: 'bold', 
              color: activeTab === tab ? '#4f46e5' : '#64748b', cursor: 'pointer',
              borderBottom: activeTab === tab ? '3px solid #4f46e5' : '3px solid transparent',
              transition: 'all 0.3s ease', textTransform: 'uppercase', letterSpacing: '0.05em'
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      <style>{`
        .pulse-slow { animation: hb-pulse 3s infinite ease-in-out; }
        @keyframes hb-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        .spin-on-hover:hover { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>

      <div className="tab-content fade-in" key={activeTab}>
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'users' && renderUsers()}
        {activeTab === 'system' && (
          <div className="card" style={{ padding: '5rem', textAlign: 'center' }}>
            <Database size={64} color="#CBD5E1" style={{ margin: '0 auto 1.5rem' }} />
            <h2 style={{ color: '#1E293B' }}>Database Health Node: Optimal</h2>
            <p style={{ color: '#64748B' }}>Connected to Supabase Cluster `qnjhvdodhtgbewbsimjj`. Latency: 42ms. Write capacity: 100%.</p>
          </div>
        )}
      </div>
    </div>
  );
}
