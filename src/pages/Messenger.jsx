import { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { 
  Send, Paperclip, Check, CheckCheck, 
  Circle, FileText, Download, UserCircle, Image as ImageIcon, MessageSquare
} from 'lucide-react';

export default function Messenger() {
  const { role } = useOutletContext();
  const [currentUser, setCurrentUser] = useState(null);
  
  // State
  const [contacts, setContacts] = useState([]);
  const [activeContact, setActiveContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState({});
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const roomChannelRef = useRef(null);
  const presenceChannelRef = useRef(null);

  useEffect(() => {
    const initChat = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setCurrentUser(user);

      // Fetch contacts based on real appointments AND previous chat history
      const fetchContacts = async () => {
        try {
          // 1. Get IDs from appointments
          const { data: apts } = await supabase
            .from('appointments')
            .select('doctor_id, patient_id')
            .or(`patient_id.eq.${user.id},doctor_id.eq.${user.id}`);
          
          const aptContactIds = new Set();
          apts?.forEach(a => {
            if (a.doctor_id !== user.id) aptContactIds.add(a.doctor_id);
            if (a.patient_id !== user.id) aptContactIds.add(a.patient_id);
          });

          // 2. Get IDs from previous chat messages
          const { data: msgs } = await supabase
            .from('chat_messages')
            .select('sender_id, receiver_id')
            .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);
          
          const chatContactIds = new Set();
          msgs?.forEach(m => {
            if (m.sender_id !== user.id) chatContactIds.add(m.sender_id);
            if (m.receiver_id !== user.id) chatContactIds.add(m.receiver_id);
          });

          // 3. Combine unique IDs
          const allContactIds = Array.from(new Set([...aptContactIds, ...chatContactIds]));

          if (allContactIds.length === 0) {
            setContacts([]);
            return;
          }

          // 4. Fetch user details for these IDs
          const { data: usersData } = await supabase
            .from('users')
            .select('id, name, role')
            .in('id', allContactIds);
          
          setContacts(usersData || []);
        } catch (err) {
          console.error('Error fetching contacts:', err);
        }
      };

      await fetchContacts();

      // 1. Setup Presence (Online Status)
      const presenceChannel = supabase.channel('online-users', {
        config: { presence: { key: user.id } }
      });

      presenceChannel.on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const onlineMap = {};
        for (const [key, _] of Object.entries(state)) {
          onlineMap[key] = true;
        }
        setOnlineUsers(onlineMap);
      }).subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({ online_at: new Date().toISOString() });
        }
      });
      presenceChannelRef.current = presenceChannel;

      // 2. Setup Global Message Listener for unread badges (optional enhancement)
      const msgChannel = supabase.channel('global-messages')
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'chat_messages',
          filter: `receiver_id=eq.${user.id}`
        }, (payload) => {
          // If the message is from someone we are NOT actively chatting with, we could show a badge
          // Here we just re-fetch messages if it belongs to the active chat
          if (activeContact && payload.new.sender_id === activeContact.id) {
            setMessages(prev => [...prev, payload.new]);
            markAsRead(payload.new.id);
          } else {
             // Basic browser notification if they are not active
             if (Notification.permission === 'granted') {
               new Notification('New Message', { body: payload.new.message_text || 'Sent an attachment' });
             }

             // Save to Database Notifications
             supabase.from('notifications').insert({
               user_id: user.id,
               title: 'New Message 💬',
               message: payload.new.message_text || 'You received a new attachment.',
               type: 'message'
             }).then();
          }
        })
      // 3. Setup Appointment Listener to refresh contacts on new bookings
      const aptChannel = supabase.channel('apt-listener')
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'appointments',
          filter: `patient_id=eq.${user.id}`
        }, () => {
          fetchContacts();
        })
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'appointments',
          filter: `doctor_id=eq.${user.id}`
        }, () => {
          fetchContacts();
        })
        .subscribe();
        
      roomChannelRef.current = msgChannel;
      // We'll store both in a way they can be cleaned up, or just add to an array
    };

    initChat();

    return () => {
      if (presenceChannelRef.current) supabase.removeChannel(presenceChannelRef.current);
      if (roomChannelRef.current) supabase.removeChannel(roomChannelRef.current);
      supabase.channel('apt-listener').unsubscribe();
    };
  }, [role, activeContact]);

  // Fetch messages when a contact is selected
  useEffect(() => {
    if (!currentUser || !activeContact) return;

    const fetchMessages = async () => {
      const { data } = await supabase
        .from('chat_messages')
        .select('*')
        .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${activeContact.id}),and(sender_id.eq.${activeContact.id},receiver_id.eq.${currentUser.id})`)
        .order('created_at', { ascending: true });
        
      setMessages(data || []);
      
      // Mark received messages as read
      const unreadIds = data?.filter(m => m && m.receiver_id === currentUser.id && !m.read_status).map(m => m.id) || [];
      if (unreadIds.length > 0) {
        unreadIds.forEach(id => markAsRead(id));
      }
    };

    fetchMessages();
  }, [activeContact, currentUser]);

  useEffect(() => {
    // Auto scroll to bottom
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const markAsRead = async (messageId) => {
    await supabase.from('chat_messages').update({ read_status: true }).eq('id', messageId);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeContact || !currentUser) return;

    const msg = {
      sender_id: currentUser.id,
      receiver_id: activeContact.id,
      message_text: newMessage,
      message_type: 'text'
    };

    setNewMessage(''); // optimistic clear
    
    // Optimistic UI update
    const tempId = Date.now().toString();
    setMessages(prev => [...prev, { ...msg, id: tempId, created_at: new Date().toISOString() }]);

    const { data, error } = await supabase.from('chat_messages').insert(msg).select().single();
    if (error) {
       console.error('Send error', error);
       // Revert or show error
    } else {
       // Replace optimistic message with real one
       setMessages(prev => prev.map(m => m.id === tempId ? data : m));
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeContact || !currentUser) return;
    
    try {
      setIsUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${currentUser.id}_${Date.now()}.${fileExt}`;
      const filePath = `${activeContact.id}/${fileName}`;

      // Upload
      const { error: uploadError } = await supabase.storage
        .from('chat_files')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get URL
      const { data: { publicUrl } } = supabase.storage
        .from('chat_files')
        .getPublicUrl(filePath);

      // Determine type
      const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExt.toLowerCase());

      const msg = {
        sender_id: currentUser.id,
        receiver_id: activeContact.id,
        message_text: file.name,
        file_url: publicUrl,
        message_type: isImage ? 'image' : 'file'
      };

      const { data, error: dbError } = await supabase.from('chat_messages').insert(msg).select().single();
      if (dbError) throw dbError;
      
      setMessages(prev => [...prev, data]);

    } catch (err) {
      alert('Error uploading file: ' + err.message);
    } finally {
      setIsUploading(false);
      // reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 120px)', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden' }}>
      
      {/* Sidebar - Contacts */}
      <div style={{ width: '300px', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', background: 'white' }}>
          <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Chats</h2>
        </div>
        
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {contacts.map(contact => {
            const isOnline = !!onlineUsers[contact.id];
            return (
              <div 
                key={contact.id} 
                onClick={() => setActiveContact(contact)}
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', 
                  cursor: 'pointer', borderBottom: '1px solid var(--border-light)',
                  background: activeContact?.id === contact.id ? 'var(--primary-light)' : 'transparent',
                  transition: 'background 0.2s'
                }}
              >
                <div style={{ position: 'relative' }}>
                  {contact.avatar_url ? (
                    <img src={contact.avatar_url} alt={contact.name} style={{ width: '45px', height: '45px', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '45px', height: '45px', borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <UserCircle size={30} color="var(--text-secondary)" />
                    </div>
                  )}
                  <span style={{ 
                    position: 'absolute', bottom: 0, right: 0, width: '12px', height: '12px', 
                    borderRadius: '50%', background: isOnline ? 'var(--success)' : 'var(--text-secondary)',
                    border: '2px solid white'
                  }}></span>
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>{contact.name || 'Unknown'}</h4>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: isOnline ? 'var(--success)' : 'var(--text-secondary)' }}>
                    {isOnline ? 'Online' : 'Offline'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Chat Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#eff6ff' }}>
        {activeContact ? (
          <>
            {/* Chat Header */}
            <div style={{ padding: '1rem 1.5rem', background: 'white', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {activeContact.avatar_url ? (
                <img src={activeContact.avatar_url} alt={activeContact.name} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <UserCircle size={40} color="var(--text-secondary)" />
              )}
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{activeContact.name}</h3>
                <span style={{ fontSize: '0.85rem', color: onlineUsers[activeContact.id] ? 'var(--success)' : 'var(--text-secondary)' }}>
                  {onlineUsers[activeContact.id] ? 'Online now' : 'Offline'}
                </span>
              </div>
            </div>

            {/* Chat History */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {messages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)', opacity: 0.7 }}>
                  <MessageSquare size={48} style={{ margin: '0 auto 1rem auto' }} />
                  <p>Start the conversation with {activeContact.name}</p>
                </div>
              ) : (
                messages.map(msg => {
                  const isMe = msg.sender_id === currentUser.id;
                  
                  return (
                    <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                      <div style={{ 
                        maxWidth: '70%', 
                        padding: msg.message_type === 'image' ? '0.5rem' : '0.75rem 1rem', 
                        background: isMe ? 'var(--primary)' : 'white', 
                        color: isMe ? 'white' : 'var(--text-primary)',
                        borderRadius: isMe ? '1rem 1rem 0 1rem' : '1rem 1rem 1rem 0',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                      }}>
                        
                        {msg.message_type === 'text' && (
                          <p style={{ margin: 0, wordBreak: 'break-word' }}>{msg.message_text}</p>
                        )}
                        
                        {msg.message_type === 'image' && (
                          <img src={msg.file_url} alt="Attachment" style={{ maxWidth: '100%', borderRadius: '0.5rem', display: 'block' }} />
                        )}

                        {msg.message_type === 'file' && (
                          <a href={msg.file_url} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: isMe ? 'white' : 'var(--primary)', textDecoration: 'none' }}>
                            <div style={{ background: isMe ? 'rgba(255,255,255,0.2)' : 'var(--primary-light)', padding: '0.5rem', borderRadius: '50%' }}>
                              <FileText size={20} />
                            </div>
                            <span style={{ fontSize: '0.9rem', textDecoration: 'underline' }}>{msg.message_text}</span>
                            <Download size={16} />
                          </a>
                        )}

                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {isMe && (
                          msg.read_status ? <CheckCheck size={14} color="var(--primary)" /> : <Check size={14} />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div style={{ padding: '1rem', background: 'white', borderTop: '1px solid var(--border)' }}>
              <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  style={{ display: 'none' }} 
                />
                <button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()} 
                  disabled={isUploading}
                  className="btn btn-outline" 
                  style={{ padding: '0.75rem', borderRadius: '50%', color: 'var(--text-secondary)', border: 'none', background: '#f8fafc' }}
                  title="Attach File"
                >
                  <Paperclip size={20} />
                </button>
                
                <input 
                  type="text" 
                  value={newMessage} 
                  onChange={e => setNewMessage(e.target.value)} 
                  placeholder={isUploading ? "Uploading..." : "Type a message..."} 
                  disabled={isUploading}
                  style={{ flex: 1, padding: '0.75rem 1.25rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-full)', outline: 'none' }} 
                />
                
                <button 
                  type="submit" 
                  disabled={(!newMessage.trim() && !isUploading)} 
                  className="btn btn-primary" 
                  style={{ padding: '0.75rem', borderRadius: '50%' }}
                >
                  <Send size={20} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <div style={{ background: 'white', padding: '2rem', borderRadius: '50%', display: 'inline-block', marginBottom: '1rem', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
              <MessageSquare size={64} color="var(--primary-light)" />
            </div>
            <h2>Healthcare Messenger</h2>
            <p>Select a contact from the left to start communicating securely.</p>
          </div>
        )}
      </div>
    </div>
  );
}
