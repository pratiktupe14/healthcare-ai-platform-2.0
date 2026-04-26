import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { 
  Video, Phone, MessageSquare, CalendarCheck, Search, Clock, 
  Filter, ChevronRight, X, Calendar as CalendarIcon, Star, CheckCircle,
  FileText, Languages, GraduationCap, Award, Stethoscope
} from 'lucide-react';

const TIME_SLOTS = ["09:00 AM", "10:00 AM", "11:30 AM", "02:00 PM", "04:00 PM", "06:30 PM"];

export default function DoctorConsultation() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filtering States
  const [filterDept, setFilterDept] = useState('All');
  const [filterFee, setFilterFee] = useState('All');
  
  // Modal States
  const [selectedProfile, setSelectedProfile] = useState(null); // Shows Doctor Profile
  const [bookingDoctor, setBookingDoctor] = useState(null); // Shows Booking Modal
  
  // Booking Form States
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [consultType, setConsultType] = useState('video');
  const [symptoms, setSymptoms] = useState('');
  const [notes, setNotes] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoading(true);
        // Fetch doctors with their profiles
        const { data, error } = await supabase
          .from('users')
          .select(`
            id, name, role,
            doctor_profiles (
              specialization, qualification, experience, fee, rating, languages, about, education, reviews
            )
          `)
          .eq('role', 'doctor');
        
        if (error) throw error;

        const formattedDoctors = data
          .filter(doc => doc.doctor_profiles) // Ensure profile exists
          .map(doc => {
            const profile = doc.doctor_profiles;
            return {
              id: doc.id,
              name: doc.name,
              specialty: profile.specialization || 'General Physician',
              qualification: profile.qualification || 'MBBS',
              exp: profile.experience || '5 Yrs',
              fee: profile.fee || 500,
              rating: profile.rating || 4.5,
              languages: profile.languages || 'English',
              about: profile.about || `Dr. ${doc.name} is a dedicated healthcare professional.`,
              education: profile.education || 'Medical Degree',
              reviews: profile.reviews || 0,
              img: `https://i.pravatar.cc/150?u=${doc.id}`,
              available: 'Available Today'
            };
          });
        
        setDoctors(formattedDoctors);
      } catch (err) {
        console.error('Error fetching doctors:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
    
    const today = new Date().toISOString().split('T')[0];
    setSelectedDate(today);
  }, []);

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!bookingDoctor || !selectedDate || !selectedTime) return;
    
    setIsBooking(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please log in to book appointments.");

      const bookingId = `RH-${Math.floor(1000 + Math.random() * 9000)}`;

      // 1. Insert into appointments
      const { error: aptError } = await supabase
        .from('appointments')
        .insert({
          patient_id: user.id,
          doctor_id: bookingDoctor.id,
          appointment_date: selectedDate,
          appointment_time: selectedTime,
          consultation_type: consultType,
          symptoms: symptoms,
          notes: notes,
          status: 'Waiting'
        });

      if (aptError) throw aptError;
      
      // 2. Notify Patient
      await supabase.from('notifications').insert({
        user_id: user.id,
        title: 'Appointment Booked! ✅',
        message: `Your session with ${bookingDoctor.name} is confirmed (#${bookingId}).`,
        type: 'appointment'
      });

      // 3. Notify Doctor
      await supabase.from('notifications').insert({
        user_id: bookingDoctor.id,
        title: 'New Appointment Alert 📅',
        message: `A new ${consultType} consultation has been booked for ${selectedDate} at ${selectedTime}.`,
        type: 'appointment'
      });

      setBookingSuccess(true);
      setTimeout(() => {
        setBookingSuccess(false);
        setBookingDoctor(null);
        setSelectedTime('');
        setSymptoms('');
        setNotes('');
      }, 4000);
      
    } catch (err) {
      alert("Booking failed. (Did you run the SQL migration?): " + err.message);
    } finally {
      setIsBooking(false);
    }
  };

  const filteredDoctors = doctors.filter(doc => {
    let matchDept = filterDept === 'All' ? true : doc.specialty.includes(filterDept);
    let matchFee = true;
    if (filterFee === 'Under 500') matchFee = doc.fee < 500;
    if (filterFee === '500-1000') matchFee = doc.fee >= 500 && doc.fee <= 1000;
    if (filterFee === 'Over 1000') matchFee = doc.fee > 1000;
    return matchDept && matchFee;
  });

  return (
    <div className="fade-in" style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '3rem' }}>
      
      {/* Page Header */}
      <div className="page-header text-center" style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 className="page-title">Find & Book Top Doctors</h1>
        <p className="page-subtitle">Video, Audio, or Chat consultations with verified specialists.</p>
      </div>

      {/* Smart Filters */}
      <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '2rem', padding: '1rem 2rem', flexWrap: 'wrap' }}>
        <Filter color="var(--text-secondary)" />
        <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>Filters:</span>
        
        <select 
          className="form-control" 
          style={{ width: 'auto', marginBottom: 0, padding: '0.5rem 1rem' }}
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)}
        >
          <option value="All">All Specialties</option>
          <option value="Cardiologist">Cardiology</option>
          <option value="Dermatologist">Dermatology</option>
          <option value="Neurologist">Neurology</option>
          <option value="Orthopedic">Orthopedics</option>
          <option value="Pediatrician">Pediatrics</option>
          <option value="General Physician">General Physician</option>
        </select>
        
        <select 
          className="form-control" 
          style={{ width: 'auto', marginBottom: 0, padding: '0.5rem 1rem' }}
          value={filterFee}
          onChange={(e) => setFilterFee(e.target.value)}
        >
          <option value="All">Any Fee</option>
          <option value="Under 500">Under ₹500</option>
          <option value="500-1000">₹500 - ₹1000</option>
          <option value="Over 1000">Over ₹1000</option>
        </select>

        <div style={{ flex: 1 }}></div>
        <div style={{ position: 'relative', width: '250px' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input type="text" className="form-control" placeholder="Search doctor name..." style={{ marginBottom: 0, paddingLeft: '2.5rem' }} />
        </div>
      </div>

      {/* Doctor Listing Grid */}
      {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem' }}>Loading verified doctors...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
          {filteredDoctors.length === 0 ? (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              No doctors found for this criteria.
            </div>
          ) : filteredDoctors.map(doc => (
            <div key={doc.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.5rem' }}>
              
              {/* Top Row: Info */}
              <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'flex-start', cursor: 'pointer' }} onClick={() => setSelectedProfile(doc)}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '80px', borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary-dark)', border: '3px solid var(--primary-light)' }}>
                  <Stethoscope size={36} />
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>{doc.name}</h3>
                  <p style={{ color: 'var(--primary)', fontWeight: '600', fontSize: '0.9rem', margin: 0 }}>{doc.specialty}</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>{doc.qualification}</p>
                  
                  <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: '#fef3c7', color: '#b45309', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
                      <Star size={12} fill="currentColor" /> {doc.rating} ({doc.reviews})
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Award size={14} /> {doc.exp}</span>
                  </div>
                </div>
              </div>

              {/* Middle Row: Meta */}
              <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <div>
                  <div style={{ color: 'var(--text-secondary)' }}>Consultation Fee</div>
                  <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', fontSize: '1rem' }}>₹{doc.fee}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: 'var(--text-secondary)' }}>Next Available</div>
                  <div style={{ fontWeight: 'bold', color: '#10b981' }}><Clock size={12} style={{display:'inline'}}/> Today</div>
                </div>
              </div>
              
              {/* Bottom Row: Actions */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <button 
                  onClick={() => setSelectedProfile(doc)}
                  className="btn btn-outline" 
                  style={{ width: '100%', fontSize: '0.9rem' }}
                >
                  View Profile
                </button>
                <button 
                  onClick={() => setBookingDoctor(doc)}
                  className="btn btn-primary" 
                  style={{ width: '100%', fontSize: '0.9rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
                >
                  <CalendarCheck size={16} /> Book Slot
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DOCTOR PROFILE MODAL */}
      {selectedProfile && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="card fade-in" style={{ width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto', padding: 0, position: 'relative' }}>
            
            {/* Header Cover */}
            <div style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)', padding: '2rem 2rem 4rem 2rem', position: 'relative' }}>
              <button 
                onClick={() => setSelectedProfile(null)}
                style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'rgba(255,255,255,0.2)', border: 'none', cursor: 'pointer', color: 'white', borderRadius: '50%', padding: '0.5rem' }}
              >
                <X size={20} />
              </button>
              <h2 style={{ color: 'white', margin: 0, fontSize: '1.5rem' }}>Doctor Profile</h2>
            </div>

            {/* Profile Content */}
            <div style={{ padding: '0 2rem 2rem 2rem', marginTop: '-3rem' }}>
              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-end', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100px', height: '100px', borderRadius: '50%', border: '4px solid white', background: 'var(--primary-light)', color: 'var(--primary-dark)', boxShadow: 'var(--shadow-sm)' }}>
                  <Stethoscope size={48} />
                </div>
                <div style={{ paddingBottom: '0.5rem' }}>
                  <h1 style={{ fontSize: '1.5rem', margin: 0, color: 'var(--text-primary)' }}>{selectedProfile.name}</h1>
                  <p style={{ color: 'var(--primary)', fontWeight: 'bold', margin: 0 }}>{selectedProfile.specialty}</p>
                </div>
              </div>

              <div className="grid-2" style={{ gap: '1rem', marginBottom: '2rem' }}>
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}><Award size={16}/> Experience</div>
                  <div style={{ fontWeight: 'bold' }}>{selectedProfile.exp}</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}><Star size={16} color="#f59e0b"/> Rating</div>
                  <div style={{ fontWeight: 'bold' }}>{selectedProfile.rating} / 5.0 ({selectedProfile.reviews} reviews)</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}><GraduationCap size={16}/> Qualification</div>
                  <div style={{ fontWeight: 'bold' }}>{selectedProfile.qualification}</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}><Languages size={16}/> Languages</div>
                  <div style={{ fontWeight: 'bold' }}>{selectedProfile.languages}</div>
                </div>
              </div>

              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>About Doctor</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '1.5rem' }}>{selectedProfile.about}</p>

              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Education & Training</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '2rem' }}>{selectedProfile.education}</p>

              <button 
                onClick={() => {
                  setBookingDoctor(selectedProfile);
                  setSelectedProfile(null);
                }}
                className="btn btn-primary btn-large" 
                style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
              >
                <CalendarCheck size={20} /> Book Appointment (₹{selectedProfile.fee})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOOKING MODAL */}
      {bookingDoctor && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="card fade-in" style={{ width: '100%', maxWidth: '550px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem', position: 'relative' }}>
            <button 
              onClick={() => { setBookingDoctor(null); setBookingSuccess(false); }}
              style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
            >
              <X size={24} />
            </button>
            
            {bookingSuccess ? (
              <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                <div style={{ width: '80px', height: '80px', background: '#ecfdf5', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
                  <CheckCircle size={48} color="#10b981" />
                </div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a', marginBottom: '0.5rem' }}>Booking Confirmed!</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Your {consultType} consultation with {bookingDoctor.name} is scheduled for {selectedDate} at {selectedTime}.</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--primary)', fontWeight: '600' }}>You can view details in Appointment History.</p>
              </div>
            ) : (
              <>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CalendarIcon color="var(--primary)" /> Book Slot
                </h2>
                
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-light)', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '50px', height: '50px', borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary-dark)' }}>
                    <Stethoscope size={24} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', margin: 0 }}>{bookingDoctor.name}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>{bookingDoctor.specialty} • ₹{bookingDoctor.fee}</p>
                  </div>
                </div>

                <form onSubmit={handleBookAppointment}>
                  <div className="grid-2" style={{ gap: '1rem' }}>
                    <div className="form-group">
                      <label>Select Date</label>
                      <input 
                        type="date" 
                        className="form-control" 
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Consultation Type</label>
                      <select 
                        className="form-control"
                        value={consultType}
                        onChange={(e) => setConsultType(e.target.value)}
                      >
                        <option value="video">📹 Video Call</option>
                        <option value="audio">📞 Audio Call</option>
                        <option value="chat">💬 Live Chat</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Available Time Slots</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
                      {TIME_SLOTS.map(time => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setSelectedTime(time)}
                          style={{
                            padding: '0.75rem 0.5rem',
                            background: selectedTime === time ? 'var(--primary)' : '#f8fafc',
                            color: selectedTime === time ? 'white' : 'var(--text-primary)',
                            border: selectedTime === time ? '1px solid var(--primary)' : '1px solid var(--border-light)',
                            borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            transition: 'var(--transition)'
                          }}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Describe your symptoms/issue <span style={{ color: 'var(--text-secondary)', fontWeight: 'normal' }}>(required)</span></label>
                    <textarea 
                      className="form-control" 
                      placeholder="E.g. I have been experiencing severe headaches for 3 days..."
                      value={symptoms}
                      onChange={(e) => setSymptoms(e.target.value)}
                      rows="3"
                      required
                    ></textarea>
                  </div>
                  
                  <div className="form-group">
                    <label>Additional Notes <span style={{ color: 'var(--text-secondary)', fontWeight: 'normal' }}>(optional)</span></label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Any current medications or medical history..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                  
                  <div className="form-group" style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      <FileText size={18} /> Attach Health Report (Optional)
                    </div>
                    <input type="file" style={{ marginTop: '0.5rem', fontSize: '0.85rem' }} />
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary btn-large" 
                    disabled={isBooking || !selectedTime || !symptoms}
                    style={{ width: '100%', marginTop: '1rem', fontSize: '1rem' }}
                  >
                    {isBooking ? 'Processing...' : `Confirm Booking • ₹${bookingDoctor.fee}`}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
