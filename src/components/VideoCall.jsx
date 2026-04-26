import { useState, useEffect, useRef } from 'react';
import { Camera, Mic, MicOff, Video, VideoOff, PhoneOff, Send, FileText, User, Paperclip, MessageCircle } from 'lucide-react';
import Peer from 'peerjs';
import { supabase } from '../supabaseClient';

export default function VideoCall({ appointment, onEnd, isDoctor }) {
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [timer, setTimer] = useState(0);
  
  // Chat state
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  
  // Doctor notes state
  const [notes, setNotes] = useState(appointment?.notes || '');
  const [savingNotes, setSavingNotes] = useState(false);

  // Peer & Stream refs
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [remotePeerId, setRemotePeerId] = useState(null);

  // Timer logic
  useEffect(() => {
    const interval = setInterval(() => setTimer(prev => prev + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // PeerJS Implementation
  useEffect(() => {
    const initPeer = async () => {
      // 1. Get User Media
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        // 2. Initialize Peer with Appointment ID as the Base
        // Format: appointmentId_role
        const myPeerId = `${appointment.id}_${isDoctor ? 'doctor' : 'patient'}`;
        const targetPeerId = `${appointment.id}_${isDoctor ? 'patient' : 'doctor'}`;
        
        peerRef.current = new Peer(myPeerId, {
          debug: 2,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' }
            ]
          }
        });

        peerRef.current.on('open', (id) => {
          console.log('My peer ID is: ' + id);
          // Try to call the other person if we are not the first one
          setTimeout(() => {
            const call = peerRef.current.call(targetPeerId, stream);
            if (call) handleCall(call);
          }, 2000);
        });

        peerRef.current.on('call', (call) => {
          call.answer(stream);
          handleCall(call);
        });

        // 3. Listen for Chat Messages via Supabase Realtime (Alternative to Socket.io)
        const channel = supabase.channel(`chat_${appointment.id}`)
          .on('postgres_changes', { 
            event: 'INSERT', 
            schema: 'public', 
            table: 'chat_messages',
            filter: `receiver_id=eq.${appointment.id}` // Using room-based filtering
          }, (payload) => {
            setMessages(prev => [...prev, payload.new]);
          })
          .subscribe();

        return () => {
          supabase.removeChannel(channel);
        };

      } catch (err) {
        console.error("Media Error:", err);
        alert("Camera/Mic access required for consultation.");
      }
    };

    const handleCall = (call) => {
      call.on('stream', (remoteStream) => {
        setRemoteConnected(true);
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
      });
      call.on('close', () => setRemoteConnected(false));
    };

    initPeer();

    return () => {
      if (localStreamRef.current) localStreamRef.current.getTracks().forEach(t => t.stop());
      if (peerRef.current) peerRef.current.destroy();
    };
  }, [appointment.id]);

  const toggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => track.enabled = isMuted);
      setIsMuted(!isMuted);
    }
  };

  const toggleCamera = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => track.enabled = isCameraOff);
      setIsCameraOff(!isCameraOff);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('chat_messages').insert({
        sender_id: user.id,
        receiver_id: appointment.id, // Using appointment ID as room ID
        message_text: newMessage,
        message_type: 'text'
      });
      setNewMessage('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await supabase.from('appointments').update({ notes }).eq('id', appointment.id);
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setSavingNotes(false), 800);
    }
  };

  const handleEndCall = async () => {
    if (localStreamRef.current) localStreamRef.current.getTracks().forEach(t => t.stop());
    if (peerRef.current) peerRef.current.destroy();
    
    try {
      await supabase.from('appointments').update({ status: 'Completed' }).eq('id', appointment.id);
      
      // Also send a final notification
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('notifications').insert({
        user_id: isDoctor ? appointment.patient_id : appointment.doctor_id,
        title: 'Consultation Ended',
        message: 'The doctor has ended the consultation session.',
        type: 'appointment'
      });
    } catch(e) {}

    onEnd();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#0f172a', zIndex: 9999,
      display: 'flex', flexDirection: 'column', color: 'white', overflow: 'hidden'
    }}>
      {/* Top Header */}
      <div style={{
        padding: '1rem 2rem', background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 10px #10b981' }}></div>
              <span style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#94a3b8' }}>LIVE CONSULTATION</span>
           </div>
           <div style={{ background: 'rgba(255,255,255,0.05)', padding: '0.4rem 1rem', borderRadius: '4px', fontSize: '1.1rem', fontFamily: 'monospace', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              {formatTime(timer)}
           </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
           <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Connected as:</span>
           <span style={{ background: 'var(--primary)', color: 'white', padding: '0.3rem 0.8rem', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold' }}>
              {isDoctor ? 'Doctor' : 'Patient'}
           </span>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        
        {/* Left: Video Area */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '1.5rem', gap: '1.5rem' }}>
           
           {/* Primary Video Window */}
           <div style={{
             flex: 1, background: '#1e293b', borderRadius: '1.5rem', position: 'relative', overflow: 'hidden',
             display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.05)',
             boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)'
           }}>
              {/* Remote Video */}
              <video 
                ref={remoteVideoRef} 
                autoPlay 
                playsInline 
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: remoteConnected ? 'block' : 'none' }}
              />

              {!remoteConnected && (
                <div style={{ textAlign: 'center', animation: 'pulse 2s infinite' }}>
                   <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
                      <User size={50} color="rgba(255,255,255,0.2)" />
                   </div>
                   <h3 style={{ color: '#94a3b8' }}>Waiting for {isDoctor ? 'Patient' : 'Doctor'}...</h3>
                   <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.5rem' }}>The session will start automatically when they join.</p>
                </div>
              )}

              {/* Local Self-View (PiP) */}
              <div style={{
                position: 'absolute', bottom: '1.5rem', right: '1.5rem', width: '240px', height: '150px',
                background: '#0f172a', borderRadius: '1rem', border: '2px solid rgba(255,255,255,0.1)',
                overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.5)', zIndex: 20
              }}>
                 <video 
                   ref={localVideoRef} 
                   autoPlay 
                   muted 
                   playsInline 
                   style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} 
                 />
                 {isCameraOff && (
                    <div style={{ position: 'absolute', inset: 0, background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                       <VideoOff size={32} color="#64748b" />
                    </div>
                 )}
                 <div style={{ position: 'absolute', bottom: '0.5rem', left: '0.5rem', background: 'rgba(0,0,0,0.5)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem' }}>YOU</div>
              </div>
           </div>

           {/* Controls Container */}
           <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '2rem' }}>
              <button 
                onClick={toggleMute}
                style={{ width: '60px', height: '60px', borderRadius: '50%', background: isMuted ? '#ef4444' : 'rgba(255,255,255,0.1)', border: 'none', color: 'white', cursor: 'pointer', transition: '0.3s' }}
              >
                {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
              </button>

              <button 
                onClick={handleEndCall}
                style={{ width: '75px', height: '75px', borderRadius: '50%', background: '#ef4444', border: 'none', color: 'white', cursor: 'pointer', boxShadow: '0 0 20px rgba(239, 68, 68, 0.4)', transition: '0.3s' }}
              >
                <PhoneOff size={30} />
              </button>

              <button 
                onClick={toggleCamera}
                style={{ width: '60px', height: '60px', borderRadius: '50%', background: isCameraOff ? '#ef4444' : 'rgba(255,255,255,0.1)', border: 'none', color: 'white', cursor: 'pointer', transition: '0.3s' }}
              >
                {isCameraOff ? <VideoOff size={24} /> : <Video size={24} />}
              </button>
           </div>
        </div>

        {/* Right: Interaction Panel */}
        <div style={{ width: '400px', background: '#1e293b', borderLeft: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column' }}>
           
           {/* Section 1: Clinical Notes (Doctor Only) */}
           {isDoctor && (
             <div style={{ padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: '#3b82f6' }}>
                   <FileText size={18} />
                   <span style={{ fontWeight: 'bold', fontSize: '0.9rem', textTransform: 'uppercase' }}>Clinical Observations</span>
                </div>
                <textarea 
                   value={notes}
                   onChange={(e) => setNotes(e.target.value)}
                   placeholder="Type symptoms, diagnosis, and advice..."
                   style={{ width: '100%', height: '150px', background: 'rgba(15, 23, 42, 0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '0.75rem', color: 'white', padding: '1rem', fontSize: '0.9rem', resize: 'none', outline: 'none', marginBottom: '1rem' }}
                />
                <button 
                   onClick={handleSaveNotes}
                   disabled={savingNotes}
                   style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', background: '#3b82f6', color: 'white', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}
                >
                   {savingNotes ? 'Syncing...' : 'Save Notes'}
                </button>
             </div>
           )}

           {/* Section 2: Live Chat */}
           <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '1.5rem', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: '#94a3b8' }}>
                 <MessageCircle size={18} />
                 <span style={{ fontWeight: 'bold', fontSize: '0.9rem', textTransform: 'uppercase' }}>Consultation Chat</span>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingRight: '0.5rem' }}>
                 {messages.length === 0 ? (
                    <div style={{ textAlign: 'center', color: '#475569', marginTop: '3rem' }}>
                       <p style={{ fontSize: '0.85rem' }}>Start typing to chat securely with the {isDoctor ? 'patient' : 'doctor'}.</p>
                    </div>
                 ) : (
                    messages.map((msg, i) => {
                       const isMe = msg.sender_id === appointment.patient_id ? !isDoctor : isDoctor;
                       return (
                          <div key={i} style={{ alignSelf: isMe ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                             <div style={{ 
                                background: isMe ? '#3b82f6' : '#334155', 
                                padding: '0.75rem 1rem', 
                                borderRadius: '1rem', 
                                borderBottomRightRadius: isMe ? '0' : '1rem',
                                borderBottomLeftRadius: isMe ? '1rem' : '0',
                                fontSize: '0.9rem',
                                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
                             }}>
                                {msg.message_text}
                             </div>
                             <div style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '0.4rem', textAlign: isMe ? 'right' : 'left' }}>
                                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                             </div>
                          </div>
                       );
                    })
                 )}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendMessage} style={{ marginTop: '1.5rem', position: 'relative' }}>
                 <input 
                    type="text" 
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Send a message..."
                    style={{ width: '100%', background: 'rgba(15, 23, 42, 0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '2rem', padding: '0.85rem 3.5rem 0.85rem 1.25rem', color: 'white', outline: 'none' }}
                 />
                 <button 
                    type="submit" 
                    style={{ position: 'absolute', right: '0.5rem', top: '50%', transform: 'translateY(-50%)', width: '35px', height: '35px', borderRadius: '50%', background: '#3b82f6', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                 >
                    <Send size={16} />
                 </button>
              </form>
           </div>
        </div>
      </div>

      <style>{`
         @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.6; }
         }
      `}</style>
    </div>
  );
}
