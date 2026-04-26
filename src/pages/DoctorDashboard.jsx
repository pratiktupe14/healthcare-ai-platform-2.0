import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { 
  Users, Video, Phone, CheckCircle, Clock, Search, FileText, 
  AlertCircle, Activity, Star, CalendarCheck, Settings, 
  Send, XCircle, Play, Check, ChevronRight, MapPin, User, Save, Plus,
  UserCircle, FileSignature, Calendar
} from 'lucide-react';
import VideoCall from '../components/VideoCall';

export default function DoctorDashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const activeTab = queryParams.get('tab') || 'home';

  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ earnings: 0, total: 0, checked: 0, urgent: 0 });
  
  // Form States
  const [selectedApt, setSelectedApt] = useState(null);
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [medicineInput, setMedicineInput] = useState('');
  const [activeCall, setActiveCall] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Profile Edit State
  const [editProfile, setEditProfile] = useState({ name: '', specialization: '', fee: 500, about: '' });

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // 1. Fetch Appointments (Today)
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const { data: aptData } = await supabase
          .from('appointments')
          .select('*, users!patient_id(id, name, email)')
          .eq('doctor_id', user.id)
          .gte('appointment_date', today.toISOString())
          .order('appointment_date', { ascending: true });
        
        setAppointments(aptData || []);

        // 2. Fetch Unique Patients for this doctor
        const { data: patientData } = await supabase
          .from('appointments')
          .select('users!patient_id(id, name, email)')
          .eq('doctor_id', user.id);
        
        // Fix: Added filter(p => p.users) to avoid crashes if an appointment has no associated user
        const validPatientRecords = patientData?.filter(p => p.users) || [];
        const uniquePatients = Array.from(new Map(validPatientRecords.map(p => [p.users.id, p.users])).values());
        setPatients(uniquePatients);

        // 3. Fetch Doctor Profile
        const { data: profileData } = await supabase
          .from('doctor_profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        setProfile(profileData);
        if (profileData) {
          setEditProfile({
            name: profileData.name || '',
            specialization: profileData.specialization || '',
            fee: profileData.fee || 500,
            about: profileData.about || ''
          });
        }

        // 4. Fetch Availability
        const { data: availData } = await supabase
          .from('doctor_availability')
          .select('*')
          .eq('doctor_id', user.id);
        setAvailability(availData || []);

        // Calculate Stats
        const completed = aptData?.filter(a => a.status === 'Completed').length || 0;
        setStats({
          earnings: completed * (profileData?.fee || 500),
          total: aptData?.length || 0,
          checked: completed,
          urgent: aptData?.filter(a => a.status === 'Waiting').length || 0
        });

      // Real-time listener for doctor's queue
      const channel = supabase.channel(`doctor_queue_${user.id}`)
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'appointments',
          filter: `doctor_id=eq.${user.id}`
        }, (payload) => {
          console.log("New appointment received:", payload.new);
          fetchAllData();
        })
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'appointments',
          filter: `doctor_id=eq.${user.id}`
        }, fetchAllData)
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };

    } catch (err) {
      console.error("Fetch Error:", err);
      setLoading(false);
    } finally {
      setLoading(false);
    }
  };

  fetchAllData();
}, [activeTab]);

  const updateAptStatus = async (id, status) => {
    try {
      const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
      if (error) throw error;
      
      const apt = appointments.find(a => a.id === id);
      if (apt) {
        if (status === 'In Progress') setActiveCall(apt);
        
        // Notify patient
        await supabase.from('notifications').insert({
          user_id: apt.patient_id,
          title: `Consultation: ${status}`,
          message: `Your appointment with Dr. ${profile?.name || 'Physician'} is now ${status}.`,
          type: 'appointment'
        });
      }
    } catch (err) { alert(err.message); }
  };

  const handleCreateRx = async (e) => {
    e.preventDefault();
    if (!selectedApt) return;
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const medicines = medicineInput.split('\n').map(m => {
        const parts = m.split(',');
        return { name: parts[0]?.trim(), dosage: parts[1]?.trim() || '1-0-1', duration: parts[2]?.trim() || '5 days' };
      });

      const { data: rx } = await supabase.from('prescriptions').insert({
        doctor_id: user.id,
        patient_id: selectedApt.patient_id,
        notes: clinicalNotes,
        medicines
      }).select().single();

      await supabase.from('appointments').update({ status: 'Completed' }).eq('id', selectedApt.id);
      
      alert('Prescription sent to Patient & Pharmacy!');
      setSelectedApt(null);
      setClinicalNotes('');
      setMedicineInput('');
    } catch (err) { alert(err.message); }
    finally { setLoading(false); }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Update Doctor Professional Profile (No 'name' column here)
      const { error: profileError } = await supabase
        .from('doctor_profiles')
        .upsert({
          id: user.id,
          specialization: editProfile.specialization,
          fee: editProfile.fee,
          about: editProfile.about
        });

      if (profileError) throw profileError;
      
      // 2. Update Global User Table (Where 'name' actually lives)
      const { error: userError } = await supabase
        .from('users')
        .update({ name: editProfile.name })
        .eq('id', user.id);

      if (userError) throw userError;
      
      setProfile({ ...profile, ...editProfile });
      alert('Profile updated successfully!');
    } catch (err) {
      alert('Failed to save profile: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Render Functions
  const renderHome = () => (
    <div className="fade-in">
      {/* Hero Welcome */}
      <div className="card" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: 'white', border: 'none', padding: '2rem', marginBottom: '2rem' }}>
        <h1 style={{ color: 'white', marginBottom: '0.5rem' }}>Good Day, Dr. {profile?.name || 'Physician'}</h1>
        <p style={{ opacity: 0.8 }}>You have {stats.total} patients scheduled for today. {stats.urgent} are waiting in the queue.</p>
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
           <button onClick={() => navigate('/doctor?tab=queue')} className="btn btn-primary">Open Queue</button>
           <button onClick={() => navigate('/chat')} className="btn btn-outline" style={{ color: 'white', borderColor: 'white' }}>Quick Messages</button>
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: '2rem' }}>
        <div className="card" style={{ borderLeft: '4px solid #10b981' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>Today's Revenue</span>
              <Activity size={20} color="#10b981" />
           </div>
           <h2 style={{ fontSize: '2rem', margin: '0.5rem 0' }}>₹{stats.earnings}</h2>
           <p style={{ fontSize: '0.8rem', color: '#10b981' }}>↑ 12% from yesterday</p>
        </div>
        <div className="card" style={{ borderLeft: '4px solid #3b82f6' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>Patients Handled</span>
              <Users size={20} color="#3b82f6" />
           </div>
           <h2 style={{ fontSize: '2rem', margin: '0.5rem 0' }}>{stats.checked} / {stats.total}</h2>
           <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Avg: 15m per patient</p>
        </div>
        <div className="card" style={{ borderLeft: '4px solid #f59e0b' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>Active Consultations</span>
              <Video size={20} color="#f59e0b" />
           </div>
           <h2 style={{ fontSize: '2rem', margin: '0.5rem 0' }}>{appointments.filter(a => a.status === 'In Progress').length}</h2>
           <p style={{ fontSize: '0.8rem', color: '#f59e0b' }}>Live on Secure WebSocket</p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1.5rem' }}>Recent Activity</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
           {appointments.slice(0, 3).map(a => (
             <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--background)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                   <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'var(--primary-dark)' }}>{a.users?.name?.[0]}</div>
                   <div>
                      <p style={{ fontWeight: 'bold', margin: 0 }}>{a.users?.name}</p>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>{a.symptoms?.slice(0, 40)}...</p>
                   </div>
                </div>
                <span className={`badge ${a.status === 'Waiting' ? 'badge-warning' : 'badge-success'}`}>{a.status}</span>
             </div>
           ))}
        </div>
      </div>
    </div>
  );

  const renderQueue = () => (
    <div className="card fade-in" style={{ padding: 0 }}>
       <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Live Patient Queue</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
             <button className="badge badge-info">All ({appointments.length})</button>
             <button className="badge badge-warning">Waiting ({stats.urgent})</button>
          </div>
       </div>
       <div className="table-container" style={{ padding: '0 1.5rem' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Patient</th>
                <th>Symptom/Reason</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map(a => (
                <tr key={a.id}>
                  <td><strong>{a.appointment_time || 'Now'}</strong></td>
                  <td>
                    <div style={{ fontWeight: 'bold' }}>{a.users?.name}</div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>{a.consultation_type}</div>
                  </td>
                  <td><div style={{ maxWidth: '200px', fontSize: '0.85rem' }}>{a.symptoms}</div></td>
                  <td>
                     {a.status === 'Waiting' || a.status === 'In Progress' ? (
                       <div style={{ display: 'flex', gap: '0.5rem' }}>
                         {a.consultation_type === 'video' ? (
                           <button 
                             onClick={() => updateAptStatus(a.id, 'In Progress')} 
                             className="btn btn-primary" 
                             style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: '#3b82f6' }}
                           >
                             <Video size={14}/> Start Video Consultation
                           </button>
                         ) : (
                           <button 
                             onClick={() => updateAptStatus(a.id, 'In Progress')} 
                             className="btn btn-primary" 
                             style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                           >
                             <Play size={14}/> Start Session
                           </button>
                         )}
                       </div>
                     ) : (
                       <span className={`badge ${a.status === 'Completed' ? 'badge-success' : ''}`}>{a.status}</span>
                     )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
       </div>
    </div>
  );

  const renderPatients = () => (
    <div className="fade-in">
       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2>Patient Registry</h2>
          <div style={{ position: 'relative', width: '300px' }}>
             <Search size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
             <input 
               type="text" 
               placeholder="Search by name..." 
               className="form-control" 
               style={{ paddingLeft: '2.5rem' }} 
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
             />
          </div>
       </div>
       <div className="grid-3">
          {patients.filter(p => p?.name?.toLowerCase().includes(searchQuery.toLowerCase())).map(p => (
            <div key={p.id} className="card card-interactive">
               <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                  <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold', margin: '0 auto 1rem' }}>{p?.name?.[0] || '?'}</div>
                  <h3 style={{ marginBottom: '0.25rem' }}>{p?.name || 'Unknown Patient'}</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{p?.email || 'No email'}</p>
               </div>
               <button className="btn btn-outline" style={{ width: '100%' }}><FileText size={16}/> View History</button>
            </div>
          ))}
       </div>
    </div>
  );

  const renderEarnings = () => (
    <div className="card fade-in">
       <h2 style={{ marginBottom: '2rem' }}>Financial Analytics</h2>
       <div className="grid-2" style={{ marginBottom: '2rem' }}>
          <div style={{ background: '#f8fafc', padding: '2rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
             <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Gross Monthly Income</p>
             <h1 style={{ fontSize: '3rem', color: 'var(--primary-dark)' }}>₹{stats.earnings * 20}</h1>
             <p style={{ fontSize: '0.9rem', color: '#10b981' }}>+ ₹{stats.earnings} Today</p>
          </div>
          <div style={{ background: '#f8fafc', padding: '2rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
             <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Payout Efficiency</p>
             <h1 style={{ fontSize: '3rem', color: 'var(--secondary-dark)' }}>98%</h1>
             <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Direct to rural account</p>
          </div>
       </div>
       <h3>Transaction History</h3>
       <table className="data-table">
          <thead>
             <tr>
                <th>Date</th>
                <th>Patient</th>
                <th>Service</th>
                <th>Amount</th>
                <th>Status</th>
             </tr>
          </thead>
          <tbody>
             {appointments.filter(a => a.status === 'Completed').map(a => (
               <tr key={a.id}>
                  <td>{new Date(a.appointment_date).toLocaleDateString()}</td>
                  <td>{a.users?.name}</td>
                  <td>Consultation</td>
                  <td><strong>₹{profile?.fee || 500}</strong></td>
                  <td><span className="badge badge-success">Paid</span></td>
               </tr>
             ))}
          </tbody>
       </table>
    </div>
  );

  const renderAvailability = () => (
    <div className="card fade-in">
       <h2 style={{ marginBottom: '1.5rem' }}>Consultation Schedule</h2>
       <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Set your weekly hours for rural patients to book slots.</p>
       
       <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => {
            const dayAvail = availability.find(a => a.day_of_week === day);
            return (
              <div key={day} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', width: '150px' }}>
                    <Calendar size={18} color="var(--primary)" />
                    <span style={{ fontWeight: 'bold' }}>{day}</span>
                 </div>
                 <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <input type="time" defaultValue={dayAvail?.start_time || '09:00'} className="form-control" style={{ width: '130px' }} />
                    <span>to</span>
                    <input type="time" defaultValue={dayAvail?.end_time || '17:00'} className="form-control" style={{ width: '130px' }} />
                 </div>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="checkbox" defaultChecked={dayAvail?.is_available !== false} />
                    <span style={{ fontSize: '0.9rem' }}>Active</span>
                 </div>
              </div>
            );
          })}
       </div>
       <button className="btn btn-primary" style={{ marginTop: '2rem' }}><Save size={18}/> Update Schedule</button>
    </div>
  );

  const renderProfile = () => (
    <div className="card fade-in" style={{ maxWidth: '800px' }}>
       <h2 style={{ marginBottom: '2rem' }}>Professional Profile</h2>
       <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '3rem' }}>
          <div style={{ textAlign: 'center' }}>
             <div style={{ width: '150px', height: '150px', borderRadius: '50%', background: 'var(--primary-light)', margin: '0 auto 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <UserCircle size={80} color="var(--primary)" />
             </div>
             <button className="btn btn-outline" style={{ width: '100%' }}>Change Photo</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
             <div className="form-group">
                <label>Full Professional Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={editProfile.name} 
                  onChange={(e) => setEditProfile({...editProfile, name: e.target.value})}
                />
             </div>
             <div className="form-group">
                <label>Specialization</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={editProfile.specialization} 
                  onChange={(e) => setEditProfile({...editProfile, specialization: e.target.value})}
                />
             </div>
             <div className="form-group">
                <label>Consultation Fee (₹)</label>
                <input 
                  type="number" 
                  className="form-control" 
                  value={editProfile.fee} 
                  onChange={(e) => setEditProfile({...editProfile, fee: parseInt(e.target.value)})}
                />
             </div>
             <div className="form-group">
                <label>About / Bio</label>
                <textarea 
                  className="form-control" 
                  style={{ minHeight: '120px' }} 
                  value={editProfile.about} 
                  onChange={(e) => setEditProfile({...editProfile, about: e.target.value})}
                ></textarea>
             </div>
             <button onClick={handleSaveProfile} disabled={loading} className="btn btn-primary">
               <Save size={18}/> {loading ? 'Saving...' : 'Save Changes'}
             </button>
          </div>
       </div>
    </div>
  );

  return (
    <div className="doctor-dashboard">
       {/* Breadcrumbs / Page Indicator */}
       <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          <Activity size={16} /> 
          <span>Doctor Portal</span>
          <ChevronRight size={14} />
          <span style={{ color: 'var(--text-primary)', fontWeight: 'bold', textTransform: 'capitalize' }}>{activeTab}</span>
       </div>

       {loading && activeTab === 'home' ? (
         <div style={{ textAlign: 'center', padding: '5rem' }}>
            <Activity size={48} className="animate-pulse" color="var(--primary)" style={{ margin: '0 auto' }} />
            <p style={{ marginTop: '1rem', fontWeight: 'bold' }}>Initializing Doctor Control Center...</p>
         </div>
       ) : (
         <>
           {activeTab === 'home' && renderHome()}
           {activeTab === 'queue' && renderQueue()}
           {activeTab === 'patients' && renderPatients()}
           {activeTab === 'earnings' && renderEarnings()}
           {activeTab === 'availability' && renderAvailability()}
           {activeTab === 'profile' && renderProfile()}
           
           {/* Reuse existing views for simplicity but keep tabs logic */}
           {activeTab === 'prescriptions' && (
             <div className="fade-in">
               <div className="card">
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
                   <FileSignature color="var(--primary)" />
                   <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>Digital Prescription Console</h2>
                 </div>
                 
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                     <h3 style={{ fontSize: '1rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Select Active Patient</h3>
                     {appointments.filter(a => a.status === 'In Progress' || a.status === 'Waiting').map(a => (
                       <div 
                         key={a.id} 
                         onClick={() => setSelectedApt(a)}
                         className="card card-interactive" 
                         style={{ borderLeft: selectedApt?.id === a.id ? '4px solid var(--primary)' : '1px solid var(--border)', background: selectedApt?.id === a.id ? 'var(--primary-light)' : 'white' }}
                       >
                         <p style={{ fontWeight: 'bold' }}>{a.users?.name}</p>
                         <p style={{ fontSize: '0.8rem', opacity: 0.7 }}>{a.appointment_time || 'No time set'}</p>
                       </div>
                     ))}
                   </div>

                   <div className="card" style={{ background: '#f8fafc' }}>
                     {selectedApt ? (
                       <form onSubmit={handleCreateRx}>
                         <h3 style={{ marginBottom: '1.5rem' }}>Rx for {selectedApt.users?.name}</h3>
                         <textarea 
                           className="form-control" 
                           style={{ minHeight: '120px', marginBottom: '1rem', background: 'white' }}
                           value={clinicalNotes}
                           onChange={(e) => setClinicalNotes(e.target.value)}
                           placeholder="Symptoms, Diagnosis..."
                           required
                         />
                         <textarea 
                           className="form-control" 
                           style={{ minHeight: '100px', marginBottom: '1rem', background: 'white' }}
                           value={medicineInput}
                           onChange={(e) => setMedicineInput(e.target.value)}
                           placeholder="Medicine, Dosage, Duration (One per line)"
                           required
                         />
                         <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Issue Digital Rx</button>
                       </form>
                     ) : (
                       <div style={{ textAlign: 'center', padding: '4rem' }}>
                         <Users size={48} color="var(--border)" style={{ margin: '0 auto 1rem' }} />
                         <p style={{ color: 'var(--text-secondary)' }}>Select a patient to start.</p>
                       </div>
                     )}
                   </div>
                 </div>
               </div>
             </div>
           )}

           {activeTab === 'consultations' && (
              <div className="card fade-in" style={{ textAlign: 'center', padding: '5rem' }}>
                 <Video size={64} color="var(--primary)" style={{ margin: '0 auto 2rem', opacity: 0.2 }} />
                 <h2 style={{ marginBottom: '1rem' }}>Tele-Consultation Room</h2>
                 <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 2rem' }}>Start an appointment from the queue to open the secure video and chat consultation environment.</p>
                 <button onClick={() => navigate('/doctor?tab=queue')} className="btn btn-primary">Go to Queue</button>
              </div>
           )}
         </>
       )}

       {/* Video Call Overlay */}
       {activeCall && (
         <VideoCall 
           appointment={activeCall} 
           onEnd={() => setActiveCall(null)} 
           isDoctor={true}
         />
       )}

       <style>{`
         @keyframes pulse {
           0% { transform: scale(1); opacity: 1; }
           50% { transform: scale(1.5); opacity: 0.5; }
           100% { transform: scale(1); opacity: 1; }
         }
       `}</style>
    </div>
  );
}

