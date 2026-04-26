import { useState, useEffect } from 'react';
import { useNavigate, useOutletContext, useLocation } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { 
  Stethoscope, Calendar, PhoneCall, Pill, FileText, 
  Clock, Bell, ChevronRight, Activity, MessageCircle, AlertCircle, Download, CheckCircle, XCircle
} from 'lucide-react';
import VideoCall from '../components/VideoCall';

export default function PatientDashboard() {
  const navigate = useNavigate();
  const { lang } = useOutletContext() || { lang: 'en' };
  
  const location = useLocation();
  const [profile, setProfile] = useState(null);
  const [appointment, setAppointment] = useState(null);
  const [healthRecords, setHealthRecords] = useState([]);
  const [medicineReminders, setMedicineReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCall, setActiveCall] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editProfile, setEditProfile] = useState({ name: '', blood_group: '', dob: '', allergies: '', conditions: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // 1. Fetch Profile (Columns exist directly in 'users' table)
        const { data: profileData } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        
        setProfile(profileData);
        if (profileData) {
          setEditProfile({
            name: profileData.name || '',
            blood_group: profileData.blood_group || '',
            dob: profileData.dob || '',
            allergies: profileData.allergies || '',
            conditions: profileData.conditions || ''
          });
        }

        // 2. Fetch Latest Upcoming Appointment
        const { data: aptData } = await supabase
          .from('appointments')
          .select('*, users!doctor_id(name)')
          .eq('patient_id', user.id)
          .gte('appointment_date', new Date().toISOString())
          .order('appointment_date', { ascending: true })
          .limit(1)
          .maybeSingle();
        
        setAppointment(aptData);

        // 3. Fetch Recent Health Records
        const { data: recordsData } = await supabase
          .from('health_records')
          .select('*')
          .eq('patient_id', user.id)
          .order('created_at', { ascending: false })
          .limit(3);
        
        setHealthRecords(recordsData || []);

        // 4. Fetch Medicine Reminders
        const { data: medData } = await supabase
          .from('medicine_reminders')
          .select('*')
          .eq('patient_id', user.id)
          .order('reminder_time', { ascending: true })
          .limit(5);
        
        setMedicineReminders(medData || []);
      } catch (err) {
        console.error('Dashboard Data Fetch Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Handle URL hash triggers (e.g. #profile from sidebar)
  useEffect(() => {
    if (location.hash === '#profile') {
      setIsProfileModalOpen(true);
    }
  }, [location.hash]);

  const handleUpdateReminder = async (id, status) => {
    try {
      await supabase.from('medicine_reminders').update({ status }).eq('id', id);
      setMedicineReminders(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Update all data in users table (since schema has columns in users)
      const { error } = await supabase
        .from('users')
        .update({ 
          name: editProfile.name,
          blood_group: editProfile.blood_group,
          dob: editProfile.dob,
          allergies: editProfile.allergies,
          conditions: editProfile.conditions
        })
        .eq('id', user.id);

      if (error) throw error;

      setProfile({ ...profile, ...editProfile });
      setIsProfileModalOpen(false);
      alert('Profile updated successfully!');
    } catch (err) {
      alert('Error updating profile: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const translations = {
    en: {
      welcome: "Welcome back,",
      subtitle: "Here is your health overview for today.",
      upcoming: "Upcoming Appointment",
      noApt: "No upcoming appointments",
      joinVideo: "Join Video Call",
      chatDoctor: "Chat with Doctor",
      aiSymptom: "AI Symptom Checker",
      aiDesc: "Analyze symptoms instantly.",
      checkNow: "Check Now",
      medReminders: "Medicine Reminders",
      takeDose: "Take Dose",
      records: "Recent Health Records",
      viewAll: "View All",
      prescriptions: "Prescriptions & Reports",
      orderMeds: "Order Medicines",
      findPharmacy: "Find nearest pharmacies",
      bookApt: "Book Appointment",
      emergency: "108 Emergency"
    },
    hi: {
      welcome: "वापसी पर स्वागत है,",
      subtitle: "यहाँ आज के लिए आपका स्वास्थ्य अवलोकन है।",
      upcoming: "आगामी नियुक्ति",
      noApt: "कोई आगामी नियुक्ति नहीं",
      joinVideo: "वीडियो कॉल से जुड़ें",
      chatDoctor: "डॉक्टर से बात करें",
      aiSymptom: "AI लक्षण चेकर",
      aiDesc: "तुरंत लक्षणों का विश्लेषण करें।",
      checkNow: "अभी जांचें",
      medReminders: "दवा अनुस्मारक",
      takeDose: "खुराक लें",
      records: "हाल के स्वास्थ्य रिकॉर्ड",
      viewAll: "सभी देखें",
      prescriptions: "नुस्खे और रिपोर्ट",
      orderMeds: "दवाइयां मंगाएं",
      findPharmacy: "निकटतम फार्मेसी खोजें",
      bookApt: "अपॉइंटमेंट बुक करें",
      emergency: "108 आपात स्थिति"
    },
    mr: {
      welcome: "परत आल्याबद्दल स्वागत आहे,",
      subtitle: "येथे आजसाठी आपला आरोग्य अहवाल आहे.",
      upcoming: "आगामी नियुक्ती",
      noApt: "कोणतीही आगामी नियुक्ती नाही",
      joinVideo: "व्हिडिओ कॉलमध्ये सामील व्हा",
      chatDoctor: "डॉक्टरांशी गप्पा मारा",
      aiSymptom: "AI लक्षण तपासक",
      aiDesc: "ताबडतोब लक्षणांचे विश्लेषण करा.",
      checkNow: "आता तपासा",
      medReminders: "औषध स्मरणपत्रे",
      takeDose: "डोस घ्या",
      records: "अलीकडील आरोग्य नोंदी",
      viewAll: "सर्व पहा",
      prescriptions: "प्रिस्क्रिप्शन आणि अहवाल",
      orderMeds: "औषधे मागवा",
      findPharmacy: "जवळचे फार्मसी शोधा",
      bookApt: "अपॉइंटमेंट बुक करा",
      emergency: "108 आणीबाणी"
    }
  };

  const t = translations[lang] || translations['en'];

  return (
    <div className="fade-in" style={{ paddingBottom: '3rem' }}>
      
      {/* Header Profile Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">{t.welcome} {profile?.name || 'User'}</h1>
          <p className="page-subtitle">{t.subtitle}</p>
        </div>

        {/* EMERGENCY SOS BUTTON */}
        <div 
          onClick={() => navigate('/emergency')}
          className="card scale-in" 
          style={{ 
            background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)', 
            color: 'white', 
            border: 'none', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            padding: '1.25rem 1.5rem',
            cursor: 'pointer',
            width: '100%',
            maxWidth: '500px',
            boxShadow: '0 10px 15px -3px rgba(239, 68, 68, 0.4)',
            borderRadius: 'var(--radius-lg)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ background: 'rgba(255,255,255,0.2)', padding: '0.5rem', borderRadius: '50%' }}>
              <PhoneCall size={28} className="animate-pulse" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: 0 }}>EMERGENCY SOS</h2>
              <p style={{ margin: 0, opacity: 0.9, fontSize: '0.8rem' }}>Instant Ambulance & Medical Support</p>
            </div>
          </div>
          <ChevronRight size={24} />
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-outline" style={{ background: 'var(--surface)' }}><Bell size={20} /> <span className="badge badge-danger" style={{marginLeft: '-10px', marginTop: '-10px', padding: '2px 6px'}}>2</span></button>
          <button onClick={() => navigate('/emergency')} className="btn btn-danger" style={{ fontWeight: 'bold' }}>
            <AlertCircle size={20} /> {t.emergency}
          </button>
        </div>
      </div>

      <div className="grid-2">
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Upcoming Appointments Card */}
          <div className="card" style={{ background: appointment ? 'linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)' : '#f8fafc', color: appointment ? 'white' : 'var(--text-secondary)', border: appointment ? 'none' : '1px dashed var(--border)', minHeight: '180px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {appointment ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.2)', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.9rem', fontWeight: 'bold', color: 'white' }}>
                    <Calendar size={16} /> {t.upcoming}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <span style={{ fontWeight: 'bold', color: 'white' }}>{new Date(appointment.appointment_date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    <span style={{ fontSize: '0.8rem', background: 'white', color: 'var(--primary-dark)', padding: '0.1rem 0.5rem', borderRadius: 'var(--radius-sm)', marginTop: '0.25rem', fontWeight: 'bold' }}>{appointment.status}</span>
                  </div>
                </div>
                
                <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem', color: 'white' }}>{appointment.users?.name || 'Specialist'}</h2>
                <p style={{ opacity: 0.9, marginBottom: '1.5rem', color: 'white' }}>Village Health Network Consultation</p>
                
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button onClick={() => setActiveCall(appointment)} className="btn" style={{ background: 'white', color: 'var(--primary-dark)', flex: 1, padding: '0.75rem' }}>
                    <PhoneCall size={18} /> {t.joinVideo}
                  </button>
                  <button className="btn" style={{ background: 'rgba(255,255,255,0.2)', color: 'white', flex: 1, padding: '0.75rem' }}>
                    <MessageCircle size={18} /> {t.chatDoctor}
                  </button>
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <Calendar size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                <p>{t.noApt}</p>
                <button onClick={() => navigate('/consultation')} className="btn btn-primary" style={{ marginTop: '1rem' }}>{t.bookApt}</button>
              </div>
            )}
          </div>

          {/* Health Summary Card */}
          <div className="card">
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
               <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem' }}>
                 <Activity color="var(--primary)" size={20} /> Health Summary
               </h3>
               <button onClick={() => setIsProfileModalOpen(true)} className="btn btn-outline" style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}>Edit Profile</button>
             </div>
             
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Blood Group</p>
                  <p style={{ fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--danger)' }}>{profile?.blood_group || 'Not set'}</p>
                </div>
                <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Age</p>
                  <p style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                    {profile?.dob ? Math.floor((new Date() - new Date(profile.dob).getTime()) / 3.15576e+10) + ' yrs' : 'Not set'}
                  </p>
                </div>
                <div style={{ gridColumn: '1 / -1', padding: '1rem', background: '#fef2f2', borderRadius: 'var(--radius-md)' }}>
                  <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '0.25rem', fontWeight: 'bold' }}>Allergies</p>
                  <p style={{ fontSize: '0.9rem' }}>{profile?.allergies || 'None recorded'}</p>
                </div>
                <div style={{ gridColumn: '1 / -1', padding: '1rem', background: '#eff6ff', borderRadius: 'var(--radius-md)' }}>
                  <p style={{ color: 'var(--primary)', fontSize: '0.85rem', marginBottom: '0.25rem', fontWeight: 'bold' }}>Chronic Conditions</p>
                  <p style={{ fontSize: '0.9rem' }}>{profile?.conditions || 'None recorded'}</p>
                </div>
             </div>
          </div>

          {/* Quick Action Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
             
             {/* AI Symptom Checker */}
             <div onClick={() => navigate('/patient-symptoms')} className="card card-interactive" style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
                <div style={{ background: 'var(--primary-light)', color: 'var(--primary-dark)', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                  <Stethoscope size={24} />
                </div>
                <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>{t.aiSymptom}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t.aiDesc}</p>
             </div>

             {/* Book Appointment Alternative */}
             <div onClick={() => navigate('/consultation')} className="card card-interactive" style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
                <div style={{ background: 'var(--secondary-light)', color: 'var(--secondary-dark)', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                  <Calendar size={24} />
                </div>
                <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>{t.bookApt}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Top doctors near you</p>
             </div>

             {/* Order Medicines */}
             <div onClick={() => navigate('/patient-pharmacy')} className="card card-interactive" style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
                <div style={{ background: '#fef3c7', color: '#b45309', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                  <Pill size={24} />
                </div>
                <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>{t.orderMeds}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t.findPharmacy}</p>
             </div>

             {/* Health Records */}
             <div onClick={() => navigate('/records')} className="card card-interactive" style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
                <div style={{ background: 'var(--accent-light)', color: 'var(--accent)', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                  <FileText size={24} />
                </div>
                <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>{t.records}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>EHR & lab reports</p>
             </div>

          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
           
           {/* Medicine Reminders */}
           <div className="card">
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
               <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem' }}>
                 <Clock color="var(--warning)" size={20} /> {t.medReminders}
               </h3>
               <button onClick={() => navigate('/reminders')} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>
                 Manage
               </button>
             </div>
             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {medicineReminders.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    No reminders found. Add from Pharmacy.
                  </div>
                ) : (
                  medicineReminders.map(rem => (
                    <div key={rem.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: rem.status === 'Taken' ? '#ecfdf5' : rem.status === 'Missed' ? '#fef2f2' : '#f8fafc' }}>
                       <div>
                         <p style={{ fontWeight: 'bold', textDecoration: rem.status === 'Taken' ? 'line-through' : 'none' }}>{rem.medicine_name}</p>
                         <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{rem.reminder_time ? rem.reminder_time.slice(0,5) : ''} • {rem.status}</p>
                       </div>
                       {rem.status === 'Pending' && (
                         <div style={{ display: 'flex', gap: '0.5rem' }}>
                           <button onClick={() => handleUpdateReminder(rem.id, 'Taken')} className="btn btn-success" style={{ padding: '0.4rem', borderRadius: '50%' }} title="Take Dose">
                             <CheckCircle size={16} />
                           </button>
                           <button onClick={() => handleUpdateReminder(rem.id, 'Missed')} className="btn btn-danger" style={{ padding: '0.4rem', borderRadius: '50%' }} title="Skip Dose">
                             <XCircle size={16} />
                           </button>
                         </div>
                       )}
                    </div>
                  ))
                )}
             </div>
           </div>

           {/* Health Records Mini-view */}
           <div className="card">
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
               <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem' }}>
                 <FileText color="var(--accent)" size={20} /> {t.prescriptions}
               </h3>
               <span onClick={() => navigate('/records')} style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 'bold', cursor: 'pointer' }}>{t.viewAll} <ChevronRight size={14} style={{display:'inline', verticalAlign:'middle'}}/></span>
             </div>
             
             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {healthRecords.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    No recent records.
                  </div>
                ) : (
                  healthRecords.map(rec => (
                    <div key={rec.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
                       <div style={{ background: 'var(--accent-light)', padding: '0.5rem', borderRadius: 'var(--radius-md)' }}>
                         <FileText size={20} color="var(--accent)" />
                       </div>
                       <div style={{ flex: 1 }}>
                         <p style={{ fontWeight: 'bold', fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px' }}>{rec.record_type}</p>
                         <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{new Date(rec.created_at).toLocaleDateString()}</p>
                       </div>
                       <a href={rec.file_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', padding: '0.5rem', background: 'var(--primary-light)', borderRadius: '50%' }}>
                         <Download size={14} />
                       </a>
                    </div>
                  ))
                )}
             </div>
           </div>

        </div>
      </div>

      {/* Video Call Overlay */}
      {activeCall && (
        <VideoCall 
          appointment={activeCall} 
          onEnd={() => setActiveCall(null)} 
        />
      )}

      {/* Profile Edit Modal */}
      {isProfileModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card scale-in" style={{ width: '100%', maxWidth: '500px', background: 'white' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
               <h2 style={{ margin: 0 }}>Edit Your Profile</h2>
               <button onClick={() => setIsProfileModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}><XCircle size={24}/></button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
               <div className="form-group">
                  <label>Full Name</label>
                  <input type="text" className="form-control" value={editProfile.name} onChange={(e) => setEditProfile({...editProfile, name: e.target.value})} />
               </div>
               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                     <label>Blood Group</label>
                     <select className="form-control" value={editProfile.blood_group} onChange={(e) => setEditProfile({...editProfile, blood_group: e.target.value})}>
                        <option value="">Select</option>
                        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                     </select>
                  </div>
                  <div className="form-group">
                     <label>Date of Birth</label>
                     <input type="date" className="form-control" value={editProfile.dob} onChange={(e) => setEditProfile({...editProfile, dob: e.target.value})} />
                  </div>
               </div>
               <div className="form-group">
                  <label>Known Allergies</label>
                  <textarea className="form-control" style={{ minHeight: '80px' }} value={editProfile.allergies} onChange={(e) => setEditProfile({...editProfile, allergies: e.target.value})} placeholder="e.g. Peanuts, Penicillin..."></textarea>
               </div>
               <div className="form-group">
                  <label>Chronic Conditions</label>
                  <textarea className="form-control" style={{ minHeight: '80px' }} value={editProfile.conditions} onChange={(e) => setEditProfile({...editProfile, conditions: e.target.value})} placeholder="e.g. Diabetes, Hypertension..."></textarea>
               </div>
               
               <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                  <button onClick={() => setIsProfileModalOpen(false)} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
                  <button onClick={handleSaveProfile} disabled={saving} className="btn btn-primary" style={{ flex: 2 }}>
                    {saving ? 'Updating...' : 'Save Changes'}
                  </button>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
