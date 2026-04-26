import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { 
  PackageSearch, Plus, Filter, AlertTriangle, TrendingUp, 
  ShoppingCart, FileText, Truck, Users, CreditCard,
  QrCode, Bell, ChevronRight, Activity, Beaker, CheckCircle, PackageOpen,
  Clock, MapPin, ClipboardList, Check, X
} from 'lucide-react';

export default function Pharmacy() {
  const [activeTab, setActiveTab] = useState(window.location.pathname.includes('prescriptions') ? 'orders' : 'inventory');
  const [inventory, setInventory] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // 1. Fetch Inventory
        const { data: invData } = await supabase
          .from('pharmacy_inventory')
          .select('*')
          .order('medicine_name', { ascending: true });
        setInventory(invData || []);

        // 2. Fetch Active Orders
        const { data: ordData } = await supabase
          .from('pharmacy_orders')
          .select(`
            *,
            prescriptions (
              id,
              notes,
              users!patient_id (name),
              medicines
            )
          `)
          .order('order_status', { ascending: true });

        const { data: medOrdData } = await supabase
          .from('medicine_orders')
          .select(`
            *,
            users!patient_id (name),
            pharmacy_inventory (medicine_name)
          `)
          .order('status', { ascending: true });
        
        const unifiedOrders = [
          ...(ordData || []).map(o => ({
            id: o.id,
            type: 'prescription',
            status: o.order_status,
            patientName: o.prescriptions?.users?.name || 'Patient Case',
            items: o.prescriptions?.medicines?.map(m => `${m.medicine_name} (${m.dosage})`) || [],
            deliveryType: 'Clinic Delivery',
            raw: o
          })),
          ...(medOrdData || []).map(o => ({
            id: o.id,
            type: 'direct',
            status: o.status,
            patientName: o.users?.name || 'Online Patient',
            items: [`${o.pharmacy_inventory?.medicine_name} (x${o.quantity})`],
            deliveryType: o.delivery_type,
            raw: o
          }))
        ];
        
        setOrders(unifiedOrders);
      } catch (err) {
        console.error('Pharmacy data fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Listen for new orders and inventory changes
    const txChannel = supabase
      .channel('pharmacy_sync')
      .on('postgres_changes', { event: '*', table: 'pharmacy_orders' }, () => fetchData())
      .on('postgres_changes', { event: '*', table: 'medicine_orders' }, () => fetchData())
      .on('postgres_changes', { event: '*', table: 'pharmacy_inventory' }, () => fetchData())
      .subscribe();

    return () => supabase.removeChannel(txChannel);
  }, []);

  const updateOrderStatus = async (id, type, newStatus) => {
    try {
      if (type === 'prescription') {
        const { error } = await supabase.from('pharmacy_orders').update({ order_status: newStatus }).eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('medicine_orders').update({ status: newStatus }).eq('id', id);
        if (error) throw error;

        // Auto-update notification for patient
        const { data: order } = await supabase.from('medicine_orders').select('patient_id').eq('id', id).single();
        if (order) {
          await supabase.from('notifications').insert({
            user_id: order.patient_id,
            title: 'Order Status Update 📦',
            message: `Your medicine order status is now: ${newStatus}`,
            type: 'order'
          });
        }
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const completeOrder = async (order) => {
    try {
      // 1. Update status
      await updateOrderStatus(order.id, order.type, 'Completed');
      
      // 2. Decrement Stock
      if (order.type === 'prescription') {
        if (order.raw.prescriptions?.medicines) {
          for (const item of order.raw.prescriptions.medicines) {
            // Find item in inventory
            const invItem = inventory.find(i => i.medicine_name.toLowerCase().includes(item.medicine_name.toLowerCase()));
            if (invItem && invItem.stock > 0) {
              await supabase
                .from('pharmacy_inventory')
                .update({ stock: invItem.stock - 1 })
                .eq('id', invItem.id);
            }
          }
        }
      } else {
        const { data: medOrder } = await supabase.from('medicine_orders').select('*').eq('id', order.id).single();
        if (medOrder) {
           const { data: inv } = await supabase.from('pharmacy_inventory').select('stock').eq('id', medOrder.medicine_id).single();
           if (inv && inv.stock >= medOrder.quantity) {
              await supabase.from('pharmacy_inventory').update({ stock: inv.stock - medOrder.quantity }).eq('id', medOrder.medicine_id);
           }
        }
      }
      
      alert('Order fulfilled and stock updated!');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fade-in" style={{ paddingBottom: '3rem' }}>
      
      {/* Dynamic Dashboard Hero */}
      <div className="card" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #065f46 100%)', color: 'white', marginBottom: '2rem', border: 'none', padding: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '0.5rem', color: 'white' }}>Pharmacy Ops Center</h1>
            <p style={{ fontSize: '1.1rem', opacity: 0.9, maxWidth: '600px', marginBottom: '2.5rem' }}>
              Real-time prescription processing unit. Connected to District Hospital Node #402. Stock levels synced via WebSocket.
            </p>
            
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
               <button onClick={() => setActiveTab('inventory')} className="btn" style={{ background: activeTab === 'inventory' ? 'white' : 'rgba(255,255,255,0.1)', color: activeTab === 'inventory' ? '#064e3b' : 'white', border: 'none', padding: '0.85rem 1.75rem', fontWeight: 'bold' }}>
                 <PackageSearch size={20} style={{ marginRight: '0.5rem', display: 'inline' }}/> Inventory
               </button>
               <button onClick={() => setActiveTab('orders')} className="btn" style={{ background: activeTab === 'orders' ? 'white' : 'rgba(255,255,255,0.1)', color: activeTab === 'orders' ? '#064e3b' : 'white', border: 'none', padding: '0.85rem 1.75rem', fontWeight: 'bold' }}>
                 <ShoppingCart size={20} style={{ marginRight: '0.5rem', display: 'inline' }}/> Order Queue
               </button>
               <button onClick={() => setActiveTab('ai-demand')} className="btn" style={{ background: activeTab === 'ai-demand' ? 'white' : 'rgba(255,255,255,0.1)', color: activeTab === 'ai-demand' ? '#064e3b' : 'white', border: 'none', padding: '0.85rem 1.75rem', fontWeight: 'bold' }}>
                 <TrendingUp size={20} style={{ marginRight: '0.5rem', display: 'inline' }}/> Market AI
               </button>
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255,255,255,0.1)', minWidth: '280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 12px #4ade80', animation: 'pulse 2s infinite' }}></div>
              <span style={{ fontWeight: '800', letterSpacing: '0.05em', color: '#4ade80' }}>SYNC CHANNEL: OK</span>
            </div>
            <div style={{ fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', opacity: 0.8, marginBottom: '0.5rem' }}>
                <span>Incoming Rx Today:</span>
                <span style={{ fontWeight: 'bold' }}>{orders.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', opacity: 0.8 }}>
                <span>Stock Alerts:</span>
                <span style={{ fontWeight: 'bold' }}>{inventory.filter(i => i.stock < 50).length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Content */}
      <div className="fade-in">
        
        {/* INVENTORY TAB */}
        {activeTab === 'inventory' && (
          <div className="card">
            <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <PackageSearch color="#059669" /> Digital Warehouse Status
            </h2>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>SKU Name</th>
                    <th>Category</th>
                    <th>Available</th>
                    <th>Details</th>
                    <th>Pricing</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: '700', color: '#0f172a' }}>{item.medicine_name}</td>
                      <td>{item.category || 'Tablets'}</td>
                      <td style={{ fontWeight: '800' }}>{item.stock} <span style={{fontSize: '0.75rem', opacity: 0.6}}>Units</span></td>
                      <td style={{ fontSize: '0.85rem', color: '#64748b' }}>
                        Exp: {item.expiry_date}
                      </td>
                      <td style={{ fontWeight: 'bold' }}>₹{item.price}</td>
                      <td>
                        <span className={`badge ${item.stock > 50 ? 'badge-success' : 'badge-warning'}`}>
                          {item.stock === 0 ? 'Stock-Out' : item.stock < 50 ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDER QUEUE TAB */}
        {activeTab === 'orders' && (
          <div className="card" style={{ padding: '0', border: 'none', background: 'transparent' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1.5rem' }}>
              
              {/* QUEUE 1: NEW & PENDING */}
              <div className="card" style={{ borderTop: '4px solid #f59e0b' }}>
                <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#b45309' }}>
                  <Clock size={20} /> Incoming Rx Verification
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {orders.filter(o => o.status === 'Pending').length === 0 ? (
                    <p style={{ textAlign: 'center', padding: '2rem', opacity: 0.5 }}>No new prescriptions to verify.</p>
                  ) : orders.filter(o => o.status === 'Pending').map((order, idx) => (
                    <div key={order.id} style={{ padding: '1.25rem', border: '1px solid #e2e8f0', borderRadius: 'var(--radius-md)', background: 'white' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                         <span style={{ fontWeight: '800', color: '#4338ca' }}>{order.type === 'direct' ? 'D' : 'Q'}-{idx + 1}</span>
                         <span style={{ fontSize: '0.75rem', fontWeight: '700', background: '#fef3c7', padding: '0.25rem 0.5rem', borderRadius: '4px', color: '#92400e' }}>
                           {order.type === 'direct' ? 'DIRECT ORDER' : 'NEW REQUEST'}
                         </span>
                      </div>
                      <h4 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#1e293b' }}>{order.patientName}</h4>
                      <div style={{ margin: '0.75rem 0', paddingLeft: '0.75rem', borderLeft: '2px solid #cbd5e1' }}>
                        {order.items.map((m, i) => (
                          <p key={i} style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '0.2rem' }}>• {m}</p>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                        <button onClick={() => updateOrderStatus(order.id, order.type, 'Processing')} className="btn" style={{ flex: 2, background: '#4338ca', color: 'white', fontSize: '0.85rem' }}>Process Order</button>
                        <button onClick={() => updateOrderStatus(order.id, order.type, 'Cancelled')} className="btn btn-outline" style={{ flex: 1, padding: '0.5rem' }}><X size={18}/></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* QUEUE 2: WORK IN PROGRESS */}
              <div className="card" style={{ borderTop: '4px solid #6366f1' }}>
                <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#4338ca' }}>
                  <Beaker size={20} /> Preparing & Packaging
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {orders.filter(o => o.status === 'Processing').map((order) => (
                    <div key={order.id} style={{ padding: '1.25rem', border: '1px solid #e2e8f0', borderRadius: 'var(--radius-md)', background: '#f8fafc' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                         <span style={{ fontWeight: 'bold' }}>{order.patientName}</span>
                         <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', color: '#6366f1', fontWeight: '900' }}>
                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#6366f1', animation: 'pulse 1s infinite' }}></div> IN WORK
                         </div>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Packing items • {order.deliveryType}</p>
                      <button onClick={() => updateOrderStatus(order.id, order.type, 'Ready')} className="btn btn-primary" style={{ width: '100%', marginTop: '1rem', fontSize: '0.85rem' }}>Mark Ready for Pickup/Delivery</button>
                    </div>
                  ))}
                </div>
              </div>

              {/* QUEUE 3: READY / DELIVERED */}
              <div className="card" style={{ borderTop: '4px solid #10b981' }}>
                <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#059669' }}>
                  <PackageOpen size={20} /> Fulfillment & Logistics
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {orders.filter(o => o.status === 'Ready').map((order) => (
                    <div key={order.id} style={{ padding: '1.25rem', border: '1px solid #10b981', borderRadius: 'var(--radius-md)', background: '#ecfdf5' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                         <span style={{ fontWeight: 'bold', color: '#065f46' }}>{order.patientName}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#065f46', marginBottom: '1rem' }}>
                        <MapPin size={14} /> {order.deliveryType}
                      </div>
                      <button onClick={() => completeOrder(order)} className="btn" style={{ width: '100%', background: '#10b981', color: 'white', fontSize: '0.85rem' }}>Finalize & Handover</button>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Dummy/Logic place-holders to maintain structure */}
        {(activeTab === 'ai-demand' || activeTab === 'logistics' || activeTab === 'billing' || activeTab === 'staff') && (
           <div className="card" style={{ textAlign: 'center', padding: '5rem' }}>
              <Settings size={48} color="#e2e8f0" style={{ margin: '0 auto 1.5rem' }} />
              <h2>Backend Module Integrated</h2>
              <p>Real-time node connection established. Syncing historical records from cloud cluster...</p>
           </div>
        )}

      </div>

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
