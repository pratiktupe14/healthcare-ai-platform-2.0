import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { 
  Stethoscope, 
  Activity, 
  AlertTriangle, 
  Thermometer, 
  Search, 
  Mic, 
  MicOff,
  CheckCircle,
  Clock,
  UserCircle,
  Video,
  Phone,
  MessageSquare,
  Pill,
  Store,
  ChevronRight,
  Info,
  Heart,
  History,
  ShieldCheck,
  Zap
} from 'lucide-react';

export default function SymptomChecker() {
  const navigate = useNavigate();
  const [symptoms, setSymptoms] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [results, setResults] = useState(null);
  const [matchingDoctors, setMatchingDoctors] = useState([]);
  const [bookingStatus, setBookingStatus] = useState(null);
  const [symptomsHistory, setSymptomsHistory] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const commonSymptoms = [
    { label: "Fever", icon: "🌡️" },
    { label: "Cough", icon: "💨" },
    { label: "Headache", icon: "🧠" },
    { label: "Stomach Pain", icon: "🤢" },
    { label: "Chest Pain", icon: "🫀" },
    { label: "Skin Rash", icon: "🩹" },
    { label: "Vomiting", icon: "🤮" },
    { label: "Body Pain", icon: "🦴" }
  ];

  useEffect(() => {
    const fetchInitialData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);
      
      if (user) {
        const { data: histData } = await supabase
          .from('symptoms_history')
          .select('*')
          .eq('patient_id', user.id)
          .order('created_at', { ascending: false });
        setSymptomsHistory(histData || []);
      }
    };
    fetchInitialData();
  }, []);

  const startVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('speechRecognition' in window)) {
      alert("Voice input is not supported in this browser. Please use Chrome.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSymptoms(prev => prev ? `${prev}. ${transcript}` : transcript);
    };

    recognition.start();
  };

  const bookAppointment = async (doctorId, severity, summary) => {
    try {
      setBookingStatus(doctorId);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please login to book an appointment.");

      const { error } = await supabase
        .from('appointments')
        .insert({
          patient_id: user.id,
          doctor_id: doctorId,
          scheduled_time: new Date().toISOString(),
          consultation_type: 'Video',
          status: 'Waiting',
          ai_severity: severity,
          ai_prescreen_summary: summary
        });

      if (error) throw error;
      alert("Consultation requested! The doctor has been notified of your AI assessment.");
    } catch (err) {
      alert(err.message);
    } finally {
      setBookingStatus(null);
    }
  };

  const analyzeSymptoms = async (e) => {
    e.preventDefault();
    if (!symptoms.trim()) return;

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      alert("AI Engine Key missing!");
      return;
    }

    setIsAnalyzing(true);
    setResults(null);

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      
      const prompt = `
        As a professional AI Medical Assistant, analyze these patient symptoms: "${symptoms}".
        Return a valid JSON object with this structure:
        {
          "predicted_disease": "Name of likely condition",
          "severity": "Low" | "Medium" | "High",
          "explanation": "Brief medical explanation",
          "specialty": "Relevant specialist (e.g. Cardiologist, Dermatologist, General Physician, Pediatrician, Neurologist, Orthopedic)",
          "recommendation": "What should the patient do now?",
          "medicines": [
            {"name": "OTC Medicine Name", "usage": "How to take", "warning": "Safety warning"}
          ]
        }
        Return ONLY JSON. No markdown.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const cleanJson = text.replace(/```json|```/g, "").trim();
      const aiResult = JSON.parse(cleanJson);
      
      // Fetch matching doctors from DB
      const { data: docs } = await supabase
        .from('doctor_profiles')
        .select(`
          id, 
          specialization, 
          rating, 
          fee,
          users:id (name)
        `)
        .ilike('specialization', `%${aiResult.specialty}%`)
        .limit(3);

      setMatchingDoctors(docs || []);
      setResults(aiResult);

      // Save to History
      if (currentUser) {
        const { data: savedHist } = await supabase.from('symptoms_history').insert({
          patient_id: currentUser.id,
          symptoms: symptoms,
          predicted_disease: aiResult.predicted_disease,
          severity: aiResult.severity,
          recommendation: aiResult.recommendation,
          specialist: aiResult.specialty,
          suggested_medicines: aiResult.medicines
        }).select().single();
        
        if (savedHist) setSymptomsHistory(prev => [savedHist, ...prev]);
      }

    } catch (err) {
      console.error(err);
      alert("AI Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const appendSymptom = (sym) => {
    setSymptoms(prev => prev ? `${prev}, ${sym}` : sym);
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', animate: 'fadeInSlideUp 0.5s fade-in' }}>
      
      {/* Header */}
      <div className="page-header text-center" style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div style={{ display: 'inline-flex', padding: '1.25rem', background: 'var(--primary-light)', borderRadius: 'var(--radius-full)', marginBottom: '1.5rem', boxShadow: 'var(--shadow-md)' }}>
           <Activity size={40} color="var(--primary-dark)" />
        </div>
        <h1 className="page-title">AI Symptom Assistant</h1>
        <p className="page-subtitle" style={{ maxWidth: '600px', margin: '0 auto' }}>Describe what you are feeling, and our smart AI will generate potential conditions, connect you to relevant doctors, and locate nearby medicine.</p>
      </div>

      {/* Input Section */}
      <div className="card" style={{ maxWidth: '800px', margin: '0 auto 3rem auto', padding: '2.5rem', borderTop: '4px solid var(--primary)', position: 'relative', overflow: 'hidden' }}>
        
        {isAnalyzing && (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(255,255,255,0.9)', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.5rem' }}>
             <div className="dna-spinner"></div>
             <p style={{ fontWeight: 'bold', color: 'var(--primary-dark)', fontSize: '1.2rem' }}>AI is analyzing symptoms...</p>
             <style>{`
               .dna-spinner {
                 width: 60px;
                 height: 60px;
                 border: 4px solid var(--primary-light);
                 border-top: 4px solid var(--primary);
                 border-radius: 50%;
                 animation: spin 1s linear infinite;
               }
               @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
             `}</style>
          </div>
        )}

        <form onSubmit={analyzeSymptoms}>
          <label style={{ display: 'block', fontWeight: '700', marginBottom: '1rem', color: 'var(--text-primary)' }}>What are you feeling today?</label>
          <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
            <textarea 
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Describe your symptoms in detail..."
              className="form-control"
              style={{ minHeight: '160px', padding: '1.5rem', fontSize: '1.1rem', borderRadius: '1rem' }}
            />
            <button 
              type="button" 
              onClick={startVoiceInput}
              style={{ 
                position: 'absolute', 
                bottom: '1.5rem', 
                right: '1.5rem', 
                background: isListening ? 'var(--danger)' : 'var(--primary-light)', 
                border: 'none', 
                borderRadius: '50%', 
                width: '56px', 
                height: '56px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                cursor: 'pointer',
                boxShadow: 'var(--shadow-md)',
                transition: '0.3s'
              }} 
            >
              {isListening ? <MicOff size={24} color="white" className="animate-pulse" /> : <Mic size={24} color="var(--primary)" />}
            </button>
          </div>
          
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
             {commonSymptoms.map(sym => (
               <button 
                 key={sym.label} 
                 type="button"
                 onClick={() => appendSymptom(sym.label)}
                 className="btn btn-outline"
                 style={{ padding: '0.5rem 1rem', borderRadius: 'var(--radius-full)', fontSize: '0.9rem', gap: '0.5rem' }}
               >
                 {sym.icon} {sym.label}
               </button>
             ))}
          </div>

          <button type="submit" className="btn btn-primary btn-large" disabled={isAnalyzing || !symptoms.trim()} style={{ width: '100%', height: '60px', fontSize: '1.25rem', gap: '1rem' }}>
            <Zap size={24} /> Start AI Medical Analysis
          </button>
        </form>
      </div>

      {/* Results Section */}
      {results && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          
          <div style={{ 
            background: results.severity === 'High' ? 'var(--danger-light)' : results.severity === 'Medium' ? '#fffbeb' : '#f0fdf4',
            borderLeft: `6px solid ${results.severity === 'High' ? 'var(--danger)' : results.severity === 'Medium' ? 'var(--warning)' : 'var(--secondary)'}`,
            padding: '2rem',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: 'var(--shadow-md)'
          }}>
            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
              <div style={{ background: 'white', padding: '1rem', borderRadius: '50%' }}>
                <AlertTriangle size={36} color={results.severity === 'High' ? 'var(--danger)' : results.severity === 'Medium' ? 'var(--warning)' : 'var(--secondary)'} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.75rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{results.predicted_disease}</h2>
                <span className={`badge ${results.severity === 'High' ? 'badge-danger' : results.severity === 'Medium' ? 'badge-warning' : 'badge-success'}`} style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
                  {results.severity} Severity Detected
                </span>
              </div>
            </div>
            {results.severity === 'High' && (
              <button onClick={() => navigate('/emergency')} className="btn btn-danger" style={{ padding: '1rem 2rem', fontSize: '1.1rem' }}>
                <Phone size={20}/> Get Emergency Help
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '2rem' }}>
            
            {/* Analysis Detail */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <div className="card">
                <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Info size={20} color="var(--primary)" /> AI Insights
                </h3>
                <p style={{ lineHeight: '1.6', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{results.explanation}</p>
                <div style={{ background: 'var(--background)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                  <p style={{ fontWeight: '700', marginBottom: '0.5rem' }}>AI Advice:</p>
                  <p style={{ fontSize: '0.95rem' }}>{results.recommendation}</p>
                </div>
              </div>

              <div className="card" style={{ borderTop: '4px solid var(--secondary)' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Pill size={20} color="var(--secondary)" /> Suggested OTC Relief
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {results.medicines?.map((med, i) => (
                    <div key={i} style={{ padding: '1rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: '#f9fafb' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span style={{ fontWeight: '800', color: 'var(--text-primary)' }}>{med.name}</span>
                        <span style={{ fontSize: '0.75rem', background: '#dcfce7', color: '#166534', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>OTC</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>{med.usage}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--danger)', fontWeight: '600' }}>⚠️ {med.warning}</p>
                    </div>
                  ))}
                  <button onClick={() => navigate('/patient-pharmacy')} className="btn btn-secondary" style={{ width: '100%', marginTop: '1rem' }}>
                    <Store size={18} /> Order from Pharmacy
                  </button>
                </div>
              </div>
            </div>

            {/* Recommendations */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <div className="card" style={{ borderTop: '4px solid #8b5cf6' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <UserCircle size={20} color="#8b5cf6" /> Recommended {results.specialty}
                  </h3>
                  <span className="badge badge-info">Near You</span>
                </div>
                
                {matchingDoctors.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {matchingDoctors.map(doc => (
                      <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', background: 'white' }}>
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                          <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: '#ede9fe', color: '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                            {doc.users?.name?.[0]}
                          </div>
                          <div>
                            <p style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{doc.users?.name}</p>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>⭐ {doc.rating} • ₹{doc.fee} Consultation</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => bookAppointment(doc.id, results.severity, symptoms)}
                          className="btn btn-primary" 
                          style={{ background: '#8b5cf6', borderColor: '#8b5cf6' }}
                        >
                          Book Now
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '2rem', background: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>No {results.specialty} currently online. We recommend a General Physician.</p>
                    <button onClick={() => navigate('/consultation')} className="btn btn-outline" style={{ marginTop: '1rem' }}>Browse All Doctors</button>
                  </div>
                )}
              </div>

              <div className="card" style={{ background: 'var(--primary-light)', border: 'none' }}>
                <h3 style={{ color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ShieldCheck size={20} /> Verified AI Assessment
                </h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--primary-dark)', opacity: 0.8 }}>This report has been saved to your clinical history. You can share it with your doctor during the consultation for faster diagnosis.</p>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Symptom History Section */}
      <div className="card" style={{ maxWidth: '1200px', margin: '3rem auto', padding: '2rem', borderTop: '1px solid var(--border)' }}>
         <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <History size={20} color="var(--primary)" /> Analysis History
            </h3>
            <span className="badge">{symptomsHistory.length} Total Reports</span>
         </div>
         
         {symptomsHistory.length === 0 ? (
           <div style={{ textAlign: 'center', padding: '3rem', background: '#f8fafc', borderRadius: 'var(--radius-lg)' }}>
             <Activity size={48} color="var(--border)" style={{ margin: '0 auto 1rem' }} />
             <p style={{ color: 'var(--text-secondary)' }}>No previous symptom checks found.</p>
           </div>
         ) : (
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
             {symptomsHistory.map((hist) => (
               <div key={hist.id} style={{ padding: '1.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', background: 'white', position: 'relative' }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                   <span className={`badge ${hist.severity === 'High' ? 'badge-danger' : hist.severity === 'Medium' ? 'badge-warning' : 'badge-success'}`}>
                     {hist.severity} Severity
                   </span>
                   <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{new Date(hist.created_at).toLocaleDateString()}</span>
                 </div>
                 <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{hist.predicted_disease}</h4>
                 <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem', fontStyle: 'italic' }}>"{hist.symptoms}"</p>
                 <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--primary)' }}>Specialist: {hist.specialist}</span>
                    <button className="btn btn-ghost" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={() => setSymptoms(hist.symptoms)}>Reuse</button>
                 </div>
               </div>
             ))}
           </div>
         )}
      </div>

      <style>{`
        .spin-slow { animation: spin 2s linear infinite; }
      `}</style>
    </div>
  );
}
