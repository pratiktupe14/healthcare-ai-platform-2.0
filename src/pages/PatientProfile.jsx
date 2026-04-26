import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { User, Mail, Phone, Calendar, MapPin, Activity, Droplet, FileText, Save, Edit2, X, Camera, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PatientProfile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    dob: '',
    gender: '',
    address: '',
    blood_group: '',
    allergies: '',
    conditions: ''
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setProfile(data);
        setFormData({
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
          dob: data.dob || '',
          gender: data.gender || '',
          address: data.address || '',
          blood_group: data.blood_group || '',
          allergies: data.allergies || '',
          conditions: data.conditions || ''
        });
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('users')
        .update({
          name: formData.name,
          phone: formData.phone,
          dob: formData.dob,
          gender: formData.gender,
          address: formData.address,
          blood_group: formData.blood_group,
          allergies: formData.allergies,
          conditions: formData.conditions
        })
        .eq('id', user.id);

      if (error) throw error;

      setProfile({ ...profile, ...formData });
      setIsEditing(false);
      alert('Profile updated successfully!');
    } catch (err) {
      alert('Error updating profile: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="animate-spin" style={{ width: '40px', height: '40px', border: '4px solid var(--primary-light)', borderTopColor: 'var(--primary)', borderRadius: '50%' }}></div>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ maxWidth: '900px', margin: '0 auto', paddingBottom: '4rem' }}>
      
      {/* Header with Back Button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
         <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button onClick={() => navigate(-1)} className="btn btn-ghost" style={{ padding: '0.5rem' }}>
               <ArrowLeft size={24} />
            </button>
            <h1 style={{ margin: 0 }}>My Health Profile</h1>
         </div>
         {!isEditing ? (
            <button onClick={() => setIsEditing(true)} className="btn btn-primary">
               <Edit2 size={18} /> Edit Profile
            </button>
         ) : (
            <div style={{ display: 'flex', gap: '1rem' }}>
               <button onClick={() => setIsEditing(false)} className="btn btn-outline">
                  <X size={18} /> Cancel
               </button>
               <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                  <Save size={18} /> {saving ? 'Saving...' : 'Save Changes'}
               </button>
            </div>
         ) }
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
         
         {/* Left: Avatar & Identity */}
         <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
               <div style={{ position: 'relative', width: '150px', height: '150px', margin: '0 auto 1.5rem' }}>
                  <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '4rem', color: 'var(--primary)', fontWeight: 'bold', border: '4px solid white', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
                     {formData.name?.[0] || 'U'}
                  </div>
                  {isEditing && (
                     <button style={{ position: 'absolute', bottom: '5px', right: '5px', width: '40px', height: '40px', borderRadius: '50%', background: 'var(--primary)', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                        <Camera size={18} />
                     </button>
                  )}
               </div>
               <h2 style={{ marginBottom: '0.25rem' }}>{formData.name || 'Set Name'}</h2>
               <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{profile?.email}</p>
               <div style={{ display: 'inline-block', background: 'var(--primary-light)', color: 'var(--primary-dark)', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 'bold', marginTop: '1rem', textTransform: 'uppercase' }}>
                  Patient User
               </div>
            </div>

            <div className="card">
               <h3 style={{ fontSize: '1rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>Account Information</h3>
               <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                     <Mail size={18} color="var(--primary)" />
                     <div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Email Address</div>
                        <div style={{ fontSize: '0.9rem' }}>{profile?.email}</div>
                     </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                     <Phone size={18} color="var(--primary)" />
                     <div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Phone Number</div>
                        {isEditing ? (
                           <input type="tel" className="form-control" style={{ padding: '0.4rem', marginTop: '0.2rem' }} value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                        ) : (
                           <div style={{ fontSize: '0.9rem' }}>{formData.phone || 'Not provided'}</div>
                        )}
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* Right: Personal & Medical Details */}
         <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            <div className="card">
               <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
                  <User size={20} color="var(--primary)" /> Personal Details
               </h3>
               
               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  <div className="form-group">
                     <label>Full Name</label>
                     {isEditing ? (
                        <input type="text" className="form-control" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                     ) : (
                        <p style={{ fontWeight: '600' }}>{formData.name}</p>
                     )}
                  </div>

                  <div className="form-group">
                     <label>Gender</label>
                     {isEditing ? (
                        <select className="form-control" value={formData.gender} onChange={(e) => setFormData({...formData, gender: e.target.value})}>
                           <option value="">Select</option>
                           <option value="Male">Male</option>
                           <option value="Female">Female</option>
                           <option value="Other">Other</option>
                        </select>
                     ) : (
                        <p style={{ fontWeight: '600' }}>{formData.gender || 'Not specified'}</p>
                     )}
                  </div>

                  <div className="form-group">
                     <label>Date of Birth</label>
                     {isEditing ? (
                        <input type="date" className="form-control" value={formData.dob} onChange={(e) => setFormData({...formData, dob: e.target.value})} />
                     ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600' }}>
                           <Calendar size={16} /> {formData.dob || 'Not set'}
                        </div>
                     )}
                  </div>

                  <div className="form-group">
                     <label>Blood Group</label>
                     {isEditing ? (
                        <select className="form-control" value={formData.blood_group} onChange={(e) => setFormData({...formData, blood_group: e.target.value})}>
                           <option value="">Select</option>
                           {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                        </select>
                     ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', color: 'var(--danger)' }}>
                           <Droplet size={16} /> {formData.blood_group || 'Unknown'}
                        </div>
                     )}
                  </div>
               </div>

               <div className="form-group" style={{ marginTop: '1.5rem' }}>
                  <label>Current Address</label>
                  {isEditing ? (
                     <textarea className="form-control" style={{ minHeight: '80px' }} value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})}></textarea>
                  ) : (
                     <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontWeight: '500' }}>
                        <MapPin size={18} style={{ marginTop: '3px' }} /> {formData.address || 'No address provided'}
                     </div>
                  )}
               </div>
            </div>

            <div className="card">
               <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
                  <Activity size={20} color="var(--danger)" /> Medical History
               </h3>

               <div className="form-group">
                  <label style={{ color: 'var(--danger)', fontWeight: 'bold' }}>Allergies</label>
                  {isEditing ? (
                     <textarea className="form-control" placeholder="e.g. Peanuts, Penicillin..." style={{ minHeight: '100px' }} value={formData.allergies} onChange={(e) => setFormData({...formData, allergies: e.target.value})}></textarea>
                  ) : (
                     <div style={{ padding: '1rem', background: '#fef2f2', borderRadius: 'var(--radius-md)', border: '1px solid #fee2e2' }}>
                        {formData.allergies || 'No known allergies reported.'}
                     </div>
                  )}
               </div>

               <div className="form-group" style={{ marginTop: '1.5rem' }}>
                  <label style={{ color: 'var(--primary)', fontWeight: 'bold' }}>Chronic Conditions</label>
                  {isEditing ? (
                     <textarea className="form-control" placeholder="e.g. Diabetes, Asthma..." style={{ minHeight: '100px' }} value={formData.conditions} onChange={(e) => setFormData({...formData, conditions: e.target.value})}></textarea>
                  ) : (
                     <div style={{ padding: '1rem', background: '#eff6ff', borderRadius: 'var(--radius-md)', border: '1px solid #dbeafe' }}>
                        {formData.conditions || 'No chronic conditions reported.'}
                     </div>
                  )}
               </div>
            </div>

         </div>

      </div>

      <style>{`
         .form-group label {
            display: block;
            font-size: 0.8rem;
            color: #64748b;
            margin-bottom: 0.5rem;
            text-transform: uppercase;
            letter-spacing: 0.025em;
         }
      `}</style>
    </div>
  );
}
