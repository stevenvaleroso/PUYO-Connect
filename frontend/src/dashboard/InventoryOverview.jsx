import React, { useEffect, useState } from 'react';
import { inventoryService } from '../services/inventoryService';

export default function InventoryOverview() {
  const [data, setData] = useState({
    items: [],
    pendingRequestCount: 0,
    pendingRetrievalCount: 0,
    pendingNotificationsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await inventoryService.getOverview();
        if (!active) return;
        setData({
          items: Array.isArray(res?.items) ? res.items : [],
          pendingRequestCount: Number(res?.pendingRequestCount || 0),
          pendingRetrievalCount: Number(res?.pendingRetrievalCount || 0),
          pendingNotificationsCount: Number(res?.pendingNotificationsCount || 0),
        });
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Failed to load inventory overview');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="puyo-card">Loading inventory overview...</div>;
  }

  if (error) {
    return (
      <div className="puyo-card" style={{ color: '#991b1b', background: '#fef2f2' }}>
        {error}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <section className="puyo-grid-2" style={{ gap: '12px' }}>
        <div className="puyo-card">
          <strong>Total Items:</strong> {data.items.length}
        </div>
        <div className="puyo-card">
          <strong>Pending Requests:</strong> {data.pendingRequestCount}
        </div>
        <div className="puyo-card">
          <strong>Pending Retrievals:</strong> {data.pendingRetrievalCount}
        </div>
      </section>

      <section className="puyo-card">
        <h3 className="puyo-section-title">Inventory Stock Summary</h3>
        <div className="puyo-table-wrap">
          <table className="puyo-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Location</th>
                <th>Quantity</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.sku}</strong></td>
                  <td>{item.name}</td>
                  <td>{item.storage_location || 'Main Storage Room'}</td>
                  <td><strong>{item.total_quantity}</strong> {item.unit}</td>
                </tr>
              ))}
              {data.items.length === 0 && (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', color: '#64748b' }}>
                    No inventory items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}