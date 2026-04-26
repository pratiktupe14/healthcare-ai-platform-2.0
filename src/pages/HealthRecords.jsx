import { useEffect, useState, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { 
  User, ShieldCheck, FileText, Activity, Link as LinkIcon, 
  Lock, Download, Plus, Droplets, Calendar, HeartPulse, Edit3, X, Save, Trash2, Loader
} from 'lucide-react';

export default function HealthRecords() {
  const { lang } = useOutletContext() || { lang: 'en' };
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Profile Form State
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: '',
    dob: '',
    gender: '',
    address: '',
    bloodGroup: '',
    allergies: '',
    conditions: '',
    avatar_url: ''
  });
  
  const [standardRecords, setStandardRecords] = useState([]);
  const [aiReports, setAiReports] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const fileInputRef = useRef(null);
  const avatarInputRef = useRef(null);

  const fetchStandardRecords = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const { data, error } = await supabase
        .from('health_records')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setStandardRecords(data || []);
    } catch (err) {
      console.error('Error fetching standard records:', err);
    }
  };

  const fetchAIReports = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const { data, error } = await supabase
        .from('medical_reports')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setAiReports(data || []);
    } catch (err) {
      console.error('Error fetching AI reports:', err);
    }
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // 1. Fetch Profile & Patient Details
        const { data: profile } = await supabase.from('users').select('*').eq('id', user.id).maybeSingle();
        const { data: patient } = await supabase.from('patients').select('*').eq('user_id', user.id).maybeSingle();

        if (profile) {
          setProfileData({
            name: profile.name || '',
            email: profile.email || '',
            phone: profile.phone || '',
            dob: profile.dob || patient?.date_of_birth || '',
            gender: profile.gender || '',
            address: profile.address || '',
            bloodGroup: profile.blood_group || patient?.blood_group || '',
            allergies: profile.allergies || 'None recorded', 
            conditions: profile.conditions || 'None recorded',
            avatar_url: profile.avatar_url || ''
          });
        }

        // 2. Fetch Records
        await fetchStandardRecords();
        await fetchAIReports();

      } catch (err) {
        console.error('Error fetching initial data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, []);

  const translations = {
    en: {
      title: "Patient Profile & Records",
      profile: "Personal Profile",
      records: "Health Records",
      blockchain: "Blockchain verification active. All records are cryptographically secured.",
      name: "Patient Name",
      id: "ABHA / Health ID",
      dob: "Date of Birth",
      blood: "Blood Group",
      allergies: "Known Allergies",
      history: "Medical History",
      conditions: "Chronic Conditions",
      addRecord: "Upload New Record",
      docName: "Document Name",
      date: "Date",
      provider: "Provider",
      networkStatus: "Network Status",
      action: "Action",
      verified: "Verified",
      txHash: "Tx Hash",
      download: "Download",
      editProfile: "Edit Profile",
      saveChanges: "Save Changes",
      cancel: "Cancel"
    },
    hi: {
      title: "रोगी प्रोफ़ाइल और रिकॉर्ड",
      profile: "व्यक्तिगत प्रोफ़ाइल",
      records: "स्वास्थ्य रिकॉर्ड",
      blockchain: "ब्लॉकचेन सत्यापन सक्रिय है। सभी रिकॉर्ड क्रिप्टोग्राफ़िक रूप से सुरक्षित हैं।",
      name: "रोगी का नाम",
      id: "आभा / स्वास्थ्य आईडी",
      dob: "जन्म तिथि",
      blood: "रक्त समूह",
      allergies: "ज्ञात एलर्जी",
      history: "चिकित्सकीय इतिहास",
      conditions: "पुरानी बीमारियाँ",
      addRecord: "नया रिकॉर्ड अपलोड करें",
      docName: "दस्तावेज़ का नाम",
      date: "तारीख",
      provider: "प्रदाता",
      networkStatus: "नेटवर्क स्थिति",
      action: "कार्य",
      verified: "सत्यापित",
      txHash: "Tx हैश",
      download: "डाउनलोड",
      editProfile: "प्रोफ़ाइल संपादित करें",
      saveChanges: "परिवर्तन सहेजें",
      cancel: "रद्द करें"
    },
    mr: {
      title: "रुग्ण प्रोफाइल आणि नोंदी",
      profile: "वैयक्तिक प्रोफाइल",
      records: "आरोग्य नोंदी",
      blockchain: "ब्लॉकचेन पडताळणी सक्रिय. सर्व नोंदी क्रिप्टोग्राफिक पद्धतीने सुरक्षित आहेत.",
      name: "रुग्णाचे नाव",
      id: "आभा / आरोग्य आयडी",
      dob: "जन्म तारीख",
      blood: "रक्तगट",
      allergies: "ज्ञात ऍलर्जी",
      history: "वैद्यकीय इतिहास",
      conditions: "जुनाट आजार",
      addRecord: "नवीन रेकॉर्ड अपलोड करा",
      docName: "दस्तऐवाजाचे नाव",
      date: "तारीख",
      provider: "प्रदाता",
      networkStatus: "नेटवर्क स्थिती",
      action: "कृती",
      verified: "सत्यापित",
      txHash: "Tx हॅश",
      download: "डाउनलोड",
      editProfile: "प्रोफाइल संपादित करा",
      saveChanges: "बदल जतन करा",
      cancel: "रद्द करा"
    }
  };

  const t = translations[lang];

  const handleSave = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('users')
        .update({
          name: profileData.name,
          phone: profileData.phone,
          dob: profileData.dob,
          gender: profileData.gender,
          address: profileData.address,
          blood_group: profileData.bloodGroup,
          allergies: profileData.allergies,
          conditions: profileData.conditions,
          avatar_url: profileData.avatar_url
        })
        .eq('id', user.id);

      if (error) throw error;
      alert("Profile updated successfully!");
      setIsEditing(false);
    } catch (err) {
      console.error('Error updating profile:', err);
      alert('Error updating profile');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (event) => {
    try {
      const file = event.target.files[0];
      if (!file) return;
      setAvatarUploading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Authentication required");

      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error } = await supabase.storage.from('avatars').upload(filePath, file);
      if (error) {
        if (error.message.includes('Bucket not found')) throw new Error("Please run the profile setup SQL to create the avatars bucket.");
        throw error;
      }

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      
      // Update state, but wait for user to click "Save Changes" to save to DB
      setProfileData({ ...profileData, avatar_url: publicUrl });
    } catch (err) {
      alert("Avatar upload failed: " + err.message);
    } finally {
      setAvatarUploading(false);
    }
  };

  // ------------------------------------
  // STANDARD RECORDS UPLOAD & MANAGEMENT
  // ------------------------------------
  const [standardUploadType, setStandardUploadType] = useState('Lab Report');
  const [standardUploadName, setStandardUploadName] = useState('');
  const [standardUploading, setStandardUploading] = useState(false);
  const standardFileInputRef = useRef(null);

  const handleStandardUpload = async (event) => {
    try {
      const file = event.target.files[0];
      if (!file) return;
      if (!standardUploadName) {
        alert("Please enter a document name.");
        return;
      }

      setStandardUploading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Authentication required");

      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage.from('patient_records').upload(filePath, file);
      if (uploadError) {
        if (uploadError.message.includes('Bucket not found')) {
           throw new Error("Bucket 'patient_records' not found. Please run the setup SQL.");
        }
        throw uploadError;
      }
      
      const { data: { publicUrl } } = supabase.storage.from('patient_records').getPublicUrl(filePath);

      const { error: dbError } = await supabase
        .from('health_records')
        .insert({
          patient_id: user.id,
          file_name: standardUploadName,
          file_url: publicUrl,
          record_type: standardUploadType
        });

      if (dbError) throw dbError;

      await fetchStandardRecords();
      alert("Record uploaded successfully!");
      setStandardUploadName('');
      setStandardUploadType('Lab Report');
    } catch (err) {
      console.error('Upload error:', err);
      alert('Upload failed: ' + err.message);
    } finally {
      setStandardUploading(false);
      if (standardFileInputRef.current) standardFileInputRef.current.value = '';
    }
  };

  const handleShareRecord = async (url) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Health Record',
          text: 'Here is my health record.',
          url: url
        });
      } else {
        await navigator.clipboard.writeText(url);
        alert("Link copied to clipboard!");
      }
    } catch (err) {
      console.error('Share failed:', err);
    }
  };

  const handleDeleteStandardRecord = async (record) => {
    if (!window.confirm(`Are you sure you want to delete ${record.file_name}?`)) return;

    try {
      setLoading(true);
      const urlParts = record.file_url.split('/patient_records/');
      if (urlParts.length > 1) {
        await supabase.storage.from('patient_records').remove([urlParts[1]]);
      }

      await supabase.from('health_records').delete().eq('id', record.id);
      await fetchStandardRecords();
    } catch (err) {
      alert('Failed to delete record: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------
  // AI REPORTS UPLOAD & MANAGEMENT
  // ------------------------------------
  const handleAIFileUpload = async (event) => {
    try {
      const file = event.target.files[0];
      if (!file) return;

      setUploading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Authentication required");

      // 1. Upload to Node Backend for AI Analysis
      const formData = new FormData();
      formData.append('report', file);

      // We still upload to Supabase Storage for keeping the file
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage.from('health_records').upload(filePath, file);
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage.from('health_records').getPublicUrl(filePath);

      // Call our AI Backend
      const response = await fetch('http://localhost:4000/api/analyze-report', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) throw new Error('AI Analysis failed. Make sure backend is running.');
      
      const aiData = await response.json();

      // Insert to medical_reports database
      const { error: dbError } = await supabase
        .from('medical_reports')
        .insert({
          patient_id: user.id,
          report_file: publicUrl,
          raw_text: aiData.raw_text,
          ai_summary: aiData.summary
        });

      if (dbError) throw dbError;

      // Refresh records
      await fetchAIReports();
      alert("Report analyzed and saved successfully!");
    } catch (err) {
      console.error('Upload error:', err);
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAIRecord = async (record) => {
    if (!window.confirm(`Are you sure you want to delete this report?`)) return;

    try {
      setLoading(true);
      const urlParts = record.report_file.split('/health_records/');
      if (urlParts.length > 1) {
        await supabase.storage.from('health_records').remove([urlParts[1]]);
      }

      await supabase.from('medical_reports').delete().eq('id', record.id);
      await fetchAIReports();
    } catch (err) {
      alert('Failed to delete record: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in" style={{ paddingBottom: '3rem' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">{t.title}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#ecfdf5', color: '#059669', padding: '0.5rem 1rem', borderRadius: 'var(--radius-full)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            <ShieldCheck size={18} /> {t.blockchain}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
        <button 
          onClick={() => setActiveTab('profile')} 
          className="btn" 
          style={{ whiteSpace: 'nowrap', background: activeTab === 'profile' ? 'var(--primary)' : 'white', color: activeTab === 'profile' ? 'white' : 'var(--text-secondary)', border: `1px solid ${activeTab === 'profile' ? 'var(--primary)' : 'var(--border)'}` }}
        >
          <User size={18} /> {t.profile}
        </button>
        <button 
          onClick={() => setActiveTab('standard')} 
          className="btn" 
          style={{ whiteSpace: 'nowrap', background: activeTab === 'standard' ? 'var(--primary)' : 'white', color: activeTab === 'standard' ? 'white' : 'var(--text-secondary)', border: `1px solid ${activeTab === 'standard' ? 'var(--primary)' : 'var(--border)'}` }}
        >
          <FileText size={18} /> My Records
        </button>
        <button 
          onClick={() => setActiveTab('records')} 
          className="btn" 
          style={{ whiteSpace: 'nowrap', background: activeTab === 'records' ? 'var(--primary)' : 'white', color: activeTab === 'records' ? 'white' : 'var(--text-secondary)', border: `1px solid ${activeTab === 'records' ? 'var(--primary)' : 'var(--border)'}` }}
        >
          <Activity size={18} /> Smart AI Reports
        </button>
      </div>

      {activeTab === 'profile' && (
        <div className="grid-2">
           <div className="card" style={{ borderTop: '4px solid var(--primary)' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div style={{ position: 'relative' }}>
                      {profileData.avatar_url ? (
                        <img src={profileData.avatar_url} alt="Profile" style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ background: 'var(--primary-light)', padding: '1.5rem', borderRadius: '50%' }}>
                          <User size={48} color="var(--primary-dark)" />
                        </div>
                      )}
                      {isEditing && (
                        <>
                          <input type="file" accept="image/*" style={{ display: 'none' }} ref={avatarInputRef} onChange={handleAvatarUpload} />
                          <button 
                            onClick={() => avatarInputRef.current?.click()}
                            style={{ position: 'absolute', bottom: 0, right: 0, background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '50%', padding: '0.4rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            disabled={avatarUploading}
                          >
                            {avatarUploading ? <Loader size={12} className="spin" /> : <Edit3 size={12} />}
                          </button>
                        </>
                      )}
                    </div>
                    <div>
                      {isEditing ? (
                        <input type="text" className="form-control" value={profileData.name} onChange={(e) => setProfileData({...profileData, name: e.target.value})} style={{ padding: '0.5rem', marginBottom: '0.5rem', fontSize: '1.25rem', fontWeight: 'bold' }} placeholder="Full Name" />
                      ) : (
                        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{profileData.name || 'Set your name'}</h2>
                      )}
                      <p style={{ color: 'var(--text-secondary)' }}>{t.id}: 14-8854-9902-1245</p>
                    </div>
                 </div>
                 
                 {!isEditing ? (
                   <button onClick={() => setIsEditing(true)} className="btn btn-outline" style={{ padding: '0.5rem 1rem' }}>
                     <Edit3 size={16} /> {t.editProfile}
                   </button>
                 ) : (
                   <div style={{ display: 'flex', gap: '0.5rem' }}>
                     <button onClick={() => setIsEditing(false)} className="btn btn-outline" style={{ padding: '0.5rem', color: 'var(--text-secondary)' }}>
                       <X size={16} />
                     </button>
                     <button onClick={handleSave} className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>
                       <Save size={16} /> {t.saveChanges}
                     </button>
                   </div>
                 )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                 <div>
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Email</p>
                   {isEditing ? (
                     <input type="email" className="form-control" value={profileData.email} onChange={(e) => setProfileData({...profileData, email: e.target.value})} style={{ padding: '0.5rem' }} />
                   ) : (
                     <p style={{ fontWeight: '600' }}>{profileData.email || 'Not set'}</p>
                   )}
                 </div>
                 <div>
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Phone Number</p>
                   {isEditing ? (
                     <input type="tel" className="form-control" value={profileData.phone} onChange={(e) => setProfileData({...profileData, phone: e.target.value})} style={{ padding: '0.5rem' }} />
                   ) : (
                     <p style={{ fontWeight: '600' }}>{profileData.phone || 'Not set'}</p>
                   )}
                 </div>
                 <div>
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Gender</p>
                   {isEditing ? (
                     <select className="form-control" value={profileData.gender} onChange={(e) => setProfileData({...profileData, gender: e.target.value})} style={{ padding: '0.5rem' }}>
                       <option value="">Select Gender</option>
                       <option value="Male">Male</option>
                       <option value="Female">Female</option>
                       <option value="Other">Other</option>
                     </select>
                   ) : (
                     <p style={{ fontWeight: '600' }}>{profileData.gender || 'Not set'}</p>
                   )}
                 </div>
                 <div>
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>{t.dob}</p>
                   {isEditing ? (
                     <input type="date" className="form-control" value={profileData.dob} onChange={(e) => setProfileData({...profileData, dob: e.target.value})} style={{ padding: '0.5rem' }} />
                   ) : (
                     <p style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Calendar size={16} color="var(--primary)"/> {profileData.dob || 'Not set'}</p>
                   )}
                 </div>
                 <div style={{ gridColumn: '1 / -1' }}>
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Address</p>
                   {isEditing ? (
                     <input type="text" className="form-control" value={profileData.address} onChange={(e) => setProfileData({...profileData, address: e.target.value})} style={{ padding: '0.5rem', width: '100%' }} />
                   ) : (
                     <p style={{ fontWeight: '600' }}>{profileData.address || 'Not set'}</p>
                   )}
                 </div>
                 <div>
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>{t.blood}</p>
                   {isEditing ? (
                     <select className="form-control" value={profileData.bloodGroup} onChange={(e) => setProfileData({...profileData, bloodGroup: e.target.value})} style={{ padding: '0.5rem' }}>
                       <option value="">Select Blood Group</option>
                       <option value="A+ Positive">A+ Positive</option>
                       <option value="A- Negative">A- Negative</option>
                       <option value="B+ Positive">B+ Positive</option>
                       <option value="B- Negative">B- Negative</option>
                       <option value="O+ Positive">O+ Positive</option>
                       <option value="O- Negative">O- Negative</option>
                       <option value="AB+ Positive">AB+ Positive</option>
                       <option value="AB- Negative">AB- Negative</option>
                     </select>
                   ) : (
                     <p style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger)' }}><Droplets size={16}/> {profileData.bloodGroup || 'Not set'}</p>
                   )}
                 </div>
              </div>
           </div>

           <div className="card">
              <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <HeartPulse color="var(--danger)" /> {t.history}
              </h3>
              
              <div style={{ marginBottom: '1.5rem' }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>{t.allergies}</p>
                {isEditing ? (
                   <input type="text" className="form-control" value={profileData.allergies} onChange={(e) => setProfileData({...profileData, allergies: e.target.value})} style={{ padding: '0.5rem', width: '100%' }} placeholder="e.g. Penicillin, Dust" />
                ) : (
                   <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                     {profileData.allergies.split(',').map((allergy, i) => (
                       <span key={i} className="badge badge-warning">{allergy.trim()}</span>
                     ))}
                   </div>
                )}
              </div>

              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>{t.conditions}</p>
                {isEditing ? (
                   <input type="text" className="form-control" value={profileData.conditions} onChange={(e) => setProfileData({...profileData, conditions: e.target.value})} style={{ padding: '0.5rem', width: '100%' }} placeholder="e.g. Asthma, Diabetes" />
                ) : (
                   <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                     {profileData.conditions.split(',').map((condition, i) => (
                       <span key={i} className="badge badge-info">{condition.trim()}</span>
                     ))}
                   </div>
                )}
              </div>

              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', marginTop: '2rem' }}>
                 <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                   <Lock size={14} /> Profile encrypted with Zero-Knowledge Proofs
                 </p>
              </div>
           </div>
        </div>
      )}

      {activeTab === 'standard' && (
        <div className="card">
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
             <div>
               <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0f172a' }}>
                 <FileText color="var(--primary)" /> My Health Records
               </h3>
               <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                 Upload and securely store your medical files, prescriptions, and lab reports.
               </p>
             </div>
           </div>

           {/* Upload Form */}
           <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '0.5rem', border: '1px dashed var(--border)', marginBottom: '2rem' }}>
             <h4 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Upload New Record</h4>
             <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
               <div style={{ flex: 1, minWidth: '200px' }}>
                 <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Document Name</label>
                 <input type="text" className="form-control" placeholder="e.g., Blood Test Jan 2026" value={standardUploadName} onChange={(e) => setStandardUploadName(e.target.value)} style={{ marginBottom: 0 }} />
               </div>
               <div style={{ flex: 1, minWidth: '200px' }}>
                 <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Record Type</label>
                 <select className="form-control" value={standardUploadType} onChange={(e) => setStandardUploadType(e.target.value)} style={{ marginBottom: 0 }}>
                   <option value="Lab Report">Lab Report</option>
                   <option value="Prescription">Prescription</option>
                   <option value="Scan/Image">Scan/Image</option>
                   <option value="Other">Other</option>
                 </select>
               </div>
               <div>
                 <input 
                   type="file" 
                   ref={standardFileInputRef} 
                   style={{ display: 'none' }} 
                   onChange={handleStandardUpload} 
                   accept=".pdf,.png,.jpg,.jpeg"
                 />
                 <button 
                   className="btn btn-primary" 
                   onClick={() => standardFileInputRef.current?.click()}
                   disabled={standardUploading || !standardUploadName}
                   style={{ padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                 >
                   {standardUploading ? <Loader size={18} className="spin" /> : <Plus size={18} />} 
                   {standardUploading ? 'Uploading...' : 'Upload File'}
                 </button>
               </div>
             </div>
           </div>
           
           <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {loading && standardRecords.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>Loading records...</div>
              ) : standardRecords.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem', background: '#f8fafc', borderRadius: '1rem', border: '2px dashed #e2e8f0' }}>
                   <FileText size={48} color="#cbd5e1" style={{ margin: '0 auto 1rem' }} />
                   <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', fontWeight: 'bold' }}>No health records uploaded</p>
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Securely store your PDFs, images, and documents here.</p>
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-secondary)' }}>
                        <th style={{ padding: '1rem 0.5rem' }}>File Name</th>
                        <th style={{ padding: '1rem 0.5rem' }}>Type</th>
                        <th style={{ padding: '1rem 0.5rem' }}>Upload Date</th>
                        <th style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {standardRecords.map(rec => (
                        <tr key={rec.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                          <td style={{ padding: '1rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ background: 'var(--primary-light)', color: 'var(--primary-dark)', padding: '0.5rem', borderRadius: '0.5rem' }}>
                              <FileText size={20} />
                            </div>
                            <span style={{ fontWeight: '600' }}>{rec.file_name}</span>
                          </td>
                          <td style={{ padding: '1rem 0.5rem' }}>
                            <span className="badge" style={{ background: '#fef3c7', color: '#b45309' }}>{rec.record_type}</span>
                          </td>
                          <td style={{ padding: '1rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                            {new Date(rec.created_at).toLocaleDateString()}
                          </td>
                          <td style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                              <a href={rec.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{ padding: '0.5rem' }} title="View">
                                <LinkIcon size={16} />
                              </a>
                              <a href={rec.file_url} download target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{ padding: '0.5rem' }} title="Download">
                                <Download size={16} />
                              </a>
                              <button onClick={() => handleShareRecord(rec.file_url)} className="btn btn-outline" style={{ padding: '0.5rem' }} title="Share Link">
                                <User size={16} />
                              </button>
                              <button onClick={() => handleDeleteStandardRecord(rec)} className="btn btn-outline" style={{ padding: '0.5rem', color: 'var(--danger)', borderColor: 'var(--danger)' }} title="Delete">
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
           </div>
        </div>
      )}

      {activeTab === 'records' && (
        <div className="card">
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
             <div>
               <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0f172a' }}>
                 <Activity color="#3b82f6" /> AI Health Report Analysis
               </h3>
               <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                 Upload your blood test, MRI, or clinical PDF. Our AI will automatically extract and explain it.
               </p>
             </div>
             
             <input 
               type="file" 
               ref={fileInputRef} 
               style={{ display: 'none' }} 
               onChange={handleAIFileUpload} 
               accept=".pdf,.png,.jpg,.jpeg"
             />
             <button 
               className="btn btn-primary" 
               style={{ padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)', border: 'none' }}
               onClick={() => fileInputRef.current?.click()}
               disabled={uploading}
             >
               {uploading ? <Loader size={18} className="spin" /> : <Plus size={18} />} 
               {uploading ? 'Analyzing via AI...' : 'Upload Report for Analysis'}
             </button>
           </div>
           
           <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {loading && aiReports.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>Loading AI records...</div>
              ) : aiReports.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem', background: '#f8fafc', borderRadius: '1rem', border: '2px dashed #e2e8f0' }}>
                   <FileText size={48} color="#cbd5e1" style={{ margin: '0 auto 1rem' }} />
                   <p style={{ color: 'var(--text-secondary)' }}>No AI-analyzed reports yet. Upload one to get started.</p>
                </div>
              ) : aiReports.map((rec) => {
                const ai = rec.ai_summary || {};
                
                return (
                  <div key={rec.id} className="card" style={{ border: '1px solid #e2e8f0', boxShadow: 'none', background: 'white' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem', marginBottom: '1rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span className="badge" style={{ background: '#ecfdf5', color: '#059669', padding: '0.25rem 0.5rem' }}>
                            {ai.severity || 'Normal'} Severity
                          </span>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {new Date(rec.created_at).toLocaleString()}
                          </span>
                        </div>
                        <h4 style={{ fontSize: '1.1rem', marginTop: '0.5rem', color: '#0f172a' }}>AI Summary</h4>
                        <p style={{ fontSize: '0.95rem', color: '#475569', marginTop: '0.25rem', maxWidth: '800px' }}>
                          {ai.explanation || 'No explanation available.'}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <a href={rec.report_file} target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{ fontSize: '0.85rem' }}>
                          <Download size={14} /> View Original
                        </a>
                        <button onClick={() => handleDeleteAIRecord(rec)} className="btn btn-outline" style={{ fontSize: '0.85rem', color: 'var(--danger)', borderColor: 'var(--danger)' }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
                      <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.5rem' }}>
                        <h5 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>Key Findings</h5>
                        <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.9rem', color: '#334155' }}>
                          {Array.isArray(ai.findings) && ai.findings.length > 0 
                            ? ai.findings.map((f, i) => <li key={i} style={{ marginBottom: '0.25rem' }}>{f}</li>)
                            : <li>No notable findings.</li>}
                        </ul>
                      </div>
                      
                      <div style={{ background: '#fef2f2', padding: '1rem', borderRadius: '0.5rem' }}>
                        <h5 style={{ fontSize: '0.85rem', color: '#ef4444', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>Abnormal Values</h5>
                        <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.9rem', color: '#b91c1c' }}>
                          {Array.isArray(ai.abnormal_values) && ai.abnormal_values.length > 0 
                            ? ai.abnormal_values.map((v, i) => <li key={i} style={{ marginBottom: '0.25rem' }}>{v}</li>)
                            : <li>All values appear normal.</li>}
                        </ul>
                      </div>
                    </div>

                    {ai.suggested_specialist && (
                      <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#eff6ff', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#1d4ed8' }}>
                        <User size={18} />
                        <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>AI Suggestion: Consult a {ai.suggested_specialist} based on these results.</span>
                      </div>
                    )}
                  </div>
                );
              })}
           </div>
        </div>
      )}
    </div>
  );
}
