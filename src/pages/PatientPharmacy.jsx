import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { 
  Search, MapPin, Filter, Star, Truck, ShoppingBag, 
  Clock, Map, List, Navigation, Info, ArrowRight,
  ShieldCheck, AlertCircle, QrCode, Crosshair, CheckCircle
} from 'lucide-react';

export default function PatientPharmacy() {
  const { lang } = useOutletContext() || { lang: 'en' };
  
  const [searchQuery, setSearchQuery] = useState('Paracetamol 500mg');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'map'
  const [selectedPharmacy, setSelectedPharmacy] = useState(null);
  const [reservationToken, setReservationToken] = useState(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [deliveryType, setDeliveryType] = useState('Home Delivery');
  const [placingOrder, setPlacingOrder] = useState(false);

  const translations = {
    en: {
      title: "Find Medicines",
      subtitle: "Search and order from local verified pharmacies.",
      searchPlaceholder: "Search medicines, symptoms, or brands...",
      detectLocation: "Use current location",
      filters: "Filters",
      distance: "Distance",
      price: "Price",
      openNow: "Open Now",
      results: "Nearby Pharmacies",
      inStock: "In Stock",
      outOfStock: "Out of Stock",
      delivery: "Order Delivery",
      pickup: "Self Pickup",
      alternative: "Cheaper alternative available",
      reserve: "Reserve for Pickup",
      ready: "Ready in 30 mins",
      token: "Pickup Token Generated"
    },
    hi: {
      title: "दवाइयां खोजें",
      subtitle: "स्थानीय सत्यापित फार्मेसियों से खोजें और ऑर्डर करें।",
      searchPlaceholder: "दवाइयां, लक्षण या ब्रांड खोजें...",
      detectLocation: "वर्तमान स्थान का उपयोग करें",
      filters: "फ़िल्टर",
      distance: "दूरी",
      price: "मूल्य",
      openNow: "अभी खुला है",
      results: "आसपास की फार्मेसियां",
      inStock: "स्टॉक में",
      outOfStock: "स्टॉक से बाहर",
      delivery: "डिलीवरी ऑर्डर करें",
      pickup: "स्वयं पिकअप",
      alternative: "सस्ता विकल्प उपलब्ध है",
      reserve: "पिकअप के लिए आरक्षित करें",
      ready: "30 मिनट में तैयार",
      token: "पिकअप टोकन जेनरेट किया गया"
    },
    mr: {
      title: "औषधे शोधा",
      subtitle: "स्थानिक सत्यापित फार्मसीमधून शोधा आणि ऑर्डर करा.",
      searchPlaceholder: "औषधे, लक्षणे किंवा ब्रँड शोधा...",
      detectLocation: "सध्याचे स्थान वापरा",
      filters: "फिल्टर",
      distance: "अंतर",
      price: "किंमत",
      openNow: "आता उघडा",
      results: "जवळपासचे फार्मसी",
      inStock: "स्टॉकमध्ये",
      outOfStock: "स्टॉक संपला",
      delivery: "वितरण ऑर्डर करा",
      pickup: "स्वतः पिकअप",
      alternative: "स्वस्त पर्याय उपलब्ध आहे",
      reserve: "पिकअपसाठी आरक्षित करा",
      ready: "30 मिनिटांत तयार",
      token: "पिकअप टोकन व्युत्पन्न केले"
    }
  };

  const t = translations[lang];

  const [pharmacies, setPharmacies] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLocalLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      setLocalLoading(true);
      const { data, error } = await supabase
        .from('pharmacy_inventory')
        .select(`
          *,
          users (name)
        `);
      
      if (error) throw error;
      
      const mappedData = data.map(item => ({
        id: item.id,
        pharmacy_id: item.pharmacy_id,
        name: item.medicine_name,
        type: item.medicine_type,
        pharmacy_name: item.users?.name || "District Supply Hub",
        address: "Verified Health Node",
        distance: `${(Math.random() * 5).toFixed(1)} km`,
        price: item.price,
        rating: 4.8,
        reviews: Math.floor(Math.random() * 200) + 50,
        stockStatus: item.stock > 0 ? "in-stock" : "out-of-stock",
        stock: item.stock,
        deliveryEta: "30-45 mins",
      }));

      // Basic client-side filtering
      const filtered = mappedData.filter(m => m.name.toLowerCase().includes(searchQuery.toLowerCase()));
      setPharmacies(searchQuery ? filtered : mappedData);
    } catch (err) {
      console.error('Inventory Fetch Error:', err);
    } finally {
      setLocalLoading(false);
    }
  };

  const [myOrders, setMyOrders] = useState([]);

  const syncPrescriptions = async () => {
    try {
      setIsSyncing(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('prescriptions')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPrescriptions(data || []);
      
      // Also fetch live medicine orders
      const { data: ordData } = await supabase
        .from('medicine_orders')
        .select(`
          *,
          pharmacy_inventory ( medicine_name, price )
        `)
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false });
        
      setMyOrders(ordData || []);

      if (data && data.length > 0) {
        // Automatically search for the first medicine in the latest prescription
        const firstMed = data[0].medicines?.[0]?.medicine_name;
        if (firstMed) setSearchQuery(firstMed);
      }
    } catch (err) {
      alert('Sync failed: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleReserve = (pharmacy, type) => {
    setSelectedMedicine(pharmacy);
    setDeliveryType(type);
    setOrderQuantity(1);
    setOrderModalOpen(true);
  };

  const confirmOrder = async () => {
    if (!selectedMedicine) return;
    try {
      setPlacingOrder(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Authentication required");

      const { error } = await supabase.from('medicine_orders').insert({
        patient_id: user.id,
        pharmacy_id: selectedMedicine.pharmacy_id,
        medicine_id: selectedMedicine.id,
        quantity: orderQuantity,
        delivery_type: deliveryType
      });

      if (error) throw error;
      
      // 2. Notify the user
      await supabase.from('notifications').insert({
        user_id: user.id,
        title: 'Order Placed! 🛒',
        message: `Your order for ${selectedMedicine.medicine_name} has been placed successfully.`,
        type: 'order'
      });
      
      // Auto-update UI without waiting for sync
      alert('Order placed successfully!');
      setOrderModalOpen(false);
      setSelectedMedicine(null);
      syncPrescriptions(); // Refresh history
      fetchInventory(); // Refresh stock visually
    } catch (err) {
      alert('Order failed: ' + err.message);
    } finally {
      setPlacingOrder(false);
    }
  };

  const cancelOrder = async (orderId) => {
    try {
      const { error } = await supabase.from('medicine_orders').update({ status: 'Cancelled' }).eq('id', orderId);
      if (error) throw error;
      syncPrescriptions();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fade-in" style={{ paddingBottom: '3rem' }}>
      
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="page-title">{t.title}</h1>
        <p className="page-subtitle">{t.subtitle}</p>
      </div>

      {/* Global Search Bar */}
      <div className="card" style={{ marginBottom: '2rem', padding: '1.5rem', background: '#f8fafc', border: '1px solid var(--border)' }}>
         <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 2fr) minmax(200px, 1fr) auto', gap: '1rem', alignItems: 'center' }}>
            
            <div className="form-control" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1rem', margin: 0, background: 'white' }}>
               <Search size={20} color="var(--text-secondary)" />
               <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder} 
                  style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '1rem' }} 
               />
            </div>

            <div className="form-control" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1rem', margin: 0, background: 'white' }}>
               <MapPin size={20} color="var(--primary)" />
               <input 
                  type="text" 
                  defaultValue="Sector 4, Pune"
                  style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '1rem' }} 
               />
               <Crosshair size={18} color="var(--text-secondary)" style={{ cursor: 'pointer' }} title={t.detectLocation} />
            </div>

            <button className="btn btn-primary" style={{ padding: '0.75rem 1.5rem', height: '100%' }}>
               {t.title}
            </button>
         </div>

         <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
               <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}><Filter size={14} style={{marginRight: '4px'}}/> {t.filters}:</span>
               <button className="badge" style={{ border: '1px solid var(--border)', background: 'white', cursor: 'pointer' }}>{t.distance} ↓</button>
               <button className="badge" style={{ border: '1px solid var(--border)', background: 'white', cursor: 'pointer' }}>{t.price}</button>
               <button className="badge" style={{ border: '1px solid var(--border)', background: 'white', cursor: 'pointer' }}>{t.openNow}</button>
               <button className="badge" style={{ border: '1px solid var(--border)', background: 'var(--primary-light)', color: 'var(--primary-dark)', cursor: 'pointer' }}>Alternatives ✓</button>
            </div>

            <div style={{ display: 'flex', background: 'var(--border-light)', borderRadius: 'var(--radius-md)', padding: '0.25rem' }}>
               <button 
                  onClick={() => setViewMode('list')}
                  style={{ border: 'none', background: viewMode === 'list' ? 'white' : 'transparent', padding: '0.4rem 0.75rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', boxShadow: viewMode === 'list' ? 'var(--shadow-sm)' : 'none' }}
               >
                 <List size={16} /> List
               </button>
               <button 
                  onClick={() => setViewMode('map')}
                  style={{ border: 'none', background: viewMode === 'map' ? 'white' : 'transparent', padding: '0.4rem 0.75rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', boxShadow: viewMode === 'map' ? 'var(--shadow-sm)' : 'none' }}
               >
                 <Map size={16} /> Map
               </button>
            </div>
         </div>
      </div>

      <div className="grid-2">
         
         {/* Left Side: Results */}
         <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h2 style={{ fontSize: '1.25rem' }}>{t.results} ({pharmacies.length})</h2>
              <span style={{ color: 'var(--secondary-dark)', fontSize: '0.85rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                 <ShieldCheck size={16}/> Syncing Live Stock
              </span>
            </div>

            {pharmacies.map(pharmacy => (
              <div key={pharmacy.id} className="card" style={{ padding: '1.25rem', opacity: pharmacy.stockStatus === 'in-stock' ? 1 : 0.6 }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.15rem', marginBottom: '0.25rem' }}>{pharmacy.name}</h3>
                      <p style={{ fontSize: '0.9rem', color: 'var(--primary-dark)', fontWeight: 'bold', marginBottom: '0.4rem' }}>{pharmacy.pharmacy_name}</p>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                         <MapPin size={14} /> {pharmacy.address} • {pharmacy.distance}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                       <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--primary-dark)', display: 'block' }}>₹{pharmacy.price}</span>
                       <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', background: '#fef9c3', color: '#a16207', padding: '0.1rem 0.4rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                         {pharmacy.rating} <Star size={10} fill="#ca8a04" color="#ca8a04"/> ({pharmacy.reviews})
                       </span>
                    </div>
                 </div>

                 <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
                    <span className={`badge ${pharmacy.stockStatus === 'in-stock' ? 'badge-success' : 'badge-danger'}`}>
                       {pharmacy.stockStatus === 'in-stock' ? t.inStock : t.outOfStock}
                    </span>
                    {pharmacy.id === 2 && (
                       <span className="badge badge-info"><Info size={12}/> {t.alternative}</span>
                    )}
                 </div>

                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <button 
                       disabled={pharmacy.stockStatus !== 'in-stock'}
                       className="btn btn-outline" 
                       style={{ padding: '0.6rem', fontSize: '0.9rem', borderColor: pharmacy.stockStatus === 'in-stock' ? 'var(--primary)' : 'var(--border)' }}
                    >
                       <Truck size={16} /> {t.delivery} <span style={{fontSize:'0.75rem', marginLeft:'0.25rem', opacity:0.8}}>({pharmacy.deliveryEta})</span>
                    </button>
                    <button 
                       disabled={pharmacy.stockStatus !== 'in-stock'}
                       onClick={() => handleReserve(pharmacy)}
                       className="btn btn-secondary" 
                       style={{ padding: '0.6rem', fontSize: '0.9rem', opacity: pharmacy.stockStatus === 'in-stock' ? 1 : 0.5 }}
                    >
                       <ShoppingBag size={16} /> {t.pickup}
                    </button>
                 </div>
              </div>
            ))}
         </div>

         {/* Right Side: Map View or Reservation Ticket */}
         <div>
            {viewMode === 'map' && !reservationToken && (
               <div className="card" style={{ height: '100%', minHeight: '500px', padding: 0, position: 'relative', overflow: 'hidden' }}>
                  <img src="https://images.unsplash.com/photo-1524661135-423995f22d0b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Map View" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(0.5)' }} />
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(14, 165, 233, 0.1)' }}></div>
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', padding: '1rem', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)' }}>
                     <p style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><MapPin color="var(--danger)"/> Apollo Rural Pharmacy</p>
                  </div>
               </div>
            )}

            {reservationToken && selectedPharmacy && (
               <div className="card" style={{ borderTop: '4px solid var(--secondary)', position: 'sticky', top: '100px' }}>
                  <div style={{ background: 'var(--secondary-light)', color: 'var(--secondary-dark)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', textAlign: 'center' }}>
                     <CheckCircle size={32} style={{ margin: '0 auto 0.5rem auto' }} />
                     <h2 style={{ fontSize: '1.25rem' }}>{t.token}</h2>
                     <p style={{ fontSize: '0.9rem' }}>Show this token at the billing counter.</p>
                  </div>

                  <div style={{ border: '2px dashed var(--border)', borderRadius: 'var(--radius-md)', padding: '1.5rem', textAlign: 'center', marginBottom: '1.5rem', background: '#f8fafc' }}>
                     <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>RESERVATION ID</p>
                     <h1 style={{ fontSize: '2.5rem', letterSpacing: '0.1em', color: 'var(--text-primary)', marginBottom: '1rem' }}>{reservationToken}</h1>
                     <div style={{ display: 'flex', justifyContent: 'center', opacity: 0.5 }}>
                        <QrCode size={80} />
                     </div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                     <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>{t.pickup} At</h4>
                     <p style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{selectedPharmacy.name}</p>
                     <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{selectedPharmacy.address}</p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#fffbeb', color: '#b45309', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
                     <Clock size={24} />
                     <div>
                        <p style={{ fontWeight: 'bold' }}>{t.ready}</p>
                        <p style={{ fontSize: '0.8rem' }}>Please collect before store closing.</p>
                     </div>
                  </div>

                  <button className="btn btn-primary" style={{ width: '100%', padding: '1rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                     <Navigation size={18} /> Direct me to Store
                  </button>
                  <button onClick={() => setReservationToken(null)} className="btn btn-outline" style={{ width: '100%', marginTop: '0.75rem' }}>
                     Close
                  </button>
               </div>
            )}

            {!viewMode !== 'map' && !reservationToken && (
               <div className="card" style={{ background: 'var(--primary-light)', border: 'none', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                  <img src="https://cdn-icons-png.flaticon.com/512/3024/3024310.png" alt="Pharmacy" style={{ width: '120px', opacity: 0.7, marginBottom: '1.5rem' }} />
                  <h3 style={{ color: 'var(--primary-dark)', marginBottom: '0.5rem' }}>Smart Prescription Sync</h3>
                  <p style={{ color: 'var(--text-secondary)', maxWidth: '300px' }}>Did you recently consult a doctor? We can automatically load your prescribed medicines.</p>
                  
                  {prescriptions.length > 0 ? (
                    <div style={{ width: '100%', marginTop: '1.5rem', textAlign: 'left' }}>
                      <p style={{ fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Live Pharmacy Orders:</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {myOrders.map(o => (
                          <div key={o.id} style={{ background: 'white', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 'bold' }}>Order #{o.id.slice(0,6).toUpperCase()}</span>
                                <span className={`badge ${o.status === 'Pending' ? 'badge-warning' : o.status === 'Processing' ? 'badge-info' : o.status === 'Cancelled' ? 'badge-danger' : 'badge-success'}`}>
                                  {o.status}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                {o.pharmacy_inventory?.medicine_name} (x{o.quantity}) - {o.delivery_type}
                                <div style={{ marginTop: '0.25rem', fontWeight: 'bold' }}>₹{(o.pharmacy_inventory?.price * o.quantity).toFixed(2)}</div>
                              </div>
                              {o.status === 'Pending' && (
                                <button onClick={() => cancelOrder(o.id)} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', color: 'var(--danger)', borderColor: 'var(--danger)', marginTop: '0.5rem' }}>Cancel Order</button>
                              )}
                           </div>
                         ))}
                       </div>
                      
                      <p style={{ fontWeight: 'bold', fontSize: '0.9rem', marginTop: '1.5rem', marginBottom: '0.5rem' }}>Recent Prescriptions Found:</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {prescriptions.slice(0, 2).map(p => (
                          <div key={p.id} onClick={() => setSearchQuery(p.medicines?.[0]?.medicine_name || '')} style={{ background: 'white', padding: '0.75rem', borderRadius: 'var(--radius-md)', cursor: 'pointer', border: '1px solid var(--primary-dark)', display: 'flex', justifyContent: 'space-between' }}>
                             <span style={{ fontWeight: 'bold' }}>Rx-{p.id.slice(0,4)}</span>
                             <span style={{ fontSize: '0.8rem' }}>{new Date(p.created_at).toLocaleDateString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button 
                      onClick={syncPrescriptions} 
                      disabled={isSyncing}
                      className="btn btn-primary" 
                      style={{ marginTop: '1.5rem' }}
                    >
                      {isSyncing ? 'Syncing...' : 'Sync E-Prescription'}
                    </button>
                  )}
               </div>
            )}
         </div>

      </div>

      {/* Order Modal */}
      {orderModalOpen && selectedMedicine && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card fade-in" style={{ width: '100%', maxWidth: '400px', background: 'white' }}>
            <h3 style={{ marginBottom: '1rem' }}>Confirm Order</h3>
            
            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
              <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{selectedMedicine.name}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{selectedMedicine.pharmacy_name}</div>
              <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 'bold', color: 'var(--primary-dark)' }}>₹{selectedMedicine.price} per unit</span>
                <span className="badge badge-success">{selectedMedicine.stock} in stock</span>
              </div>
            </div>

            <div className="form-control" style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Quantity</label>
              <input 
                type="number" 
                min="1" 
                max={selectedMedicine.stock} 
                value={orderQuantity} 
                onChange={(e) => setOrderQuantity(Math.max(1, Math.min(selectedMedicine.stock, parseInt(e.target.value) || 1)))}
                className="form-control" 
                style={{ width: '100%' }}
              />
            </div>

            <div className="form-control" style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Delivery Mode</label>
              <select value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)} className="form-control" style={{ width: '100%' }}>
                <option value="Home Delivery">Home Delivery</option>
                <option value="Self Pickup">Self Pickup</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', padding: '1rem 0', borderTop: '1px solid var(--border)' }}>
              <span style={{ fontWeight: 'bold' }}>Total Estimate:</span>
              <span style={{ fontWeight: 'bold', fontSize: '1.25rem', color: 'var(--primary-dark)' }}>₹{(selectedMedicine.price * orderQuantity).toFixed(2)}</span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={() => setOrderModalOpen(false)} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
              <button onClick={confirmOrder} disabled={placingOrder} className="btn btn-primary" style={{ flex: 2 }}>
                {placingOrder ? 'Confirming...' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

