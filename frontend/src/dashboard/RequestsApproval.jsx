import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { inventoryService } from '../services/inventoryService';

export default function RequestsApproval({
  searchQuery = '',
  onPendingCountChange,
  preview = false,
  onViewAll,
}) {
  const [requestItems, setRequestItems] = useState([]);
  const [retrievalItems, setRetrievalItems] = useState([]);
  const [approvedQtyMap, setApprovedQtyMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const pendingRequestCount = useMemo(
    () => requestItems.filter((r) => String(r.status || '').toLowerCase() === 'pending').length,
    [requestItems]
  );

  const pendingRetrievalCount = useMemo(
    () => retrievalItems.filter((r) => String(r.status || '').toLowerCase() === 'pending').length,
    [retrievalItems]
  );

  const totalPendingNotifications = pendingRequestCount + pendingRetrievalCount;

  const loadReviewItems = async () => {
    setLoading(true);
    try {
      const data = await inventoryService.getOverview();
      const reqRows = data.requestItems || [];
      const retRows = data.retrievalItems || [];

      setRequestItems(reqRows);
      setRetrievalItems(retRows);

      const backendTotal =
        typeof data.pendingNotificationsCount === 'number'
          ? data.pendingNotificationsCount
          : reqRows.filter((r) => String(r.status || '').toLowerCase() === 'pending').length +
            retRows.filter((r) => String(r.status || '').toLowerCase() === 'pending').length;

      if (typeof onPendingCountChange === 'function') {
        onPendingCountChange(backendTotal);
      }

      setApprovedQtyMap((prev) => {
        const next = { ...prev };
        for (const r of reqRows) {
          if (r.status === 'pending' && next[r.request_item_id] === undefined) {
            next[r.request_item_id] = r.requested_qty;
          }
        }
        return next;
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load review items' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviewItems();
  }, []);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return requestItems;
    return requestItems.filter(
      (r) =>
        (r.project_name || '').toLowerCase().includes(q) ||
        (r.item_name || '').toLowerCase().includes(q) ||
        (r.requested_by || '').toLowerCase().includes(q) ||
        (r.storage_location || '').toLowerCase().includes(q)
    );
  }, [requestItems, searchQuery]);

  const filteredRetrievals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return retrievalItems;
    return retrievalItems.filter(
      (r) =>
        (r.project_name || '').toLowerCase().includes(q) ||
        (r.item_name || '').toLowerCase().includes(q) ||
        (r.returned_by || '').toLowerCase().includes(q) ||
        (r.storage_location || '').toLowerCase().includes(q)
    );
  }, [retrievalItems, searchQuery]);

  const handleReviewRequestItem = async (requestItemId, decision, fallbackQty) => {
    setFeedback(null);
    const qtyToApprove = Number(approvedQtyMap[requestItemId] ?? fallbackQty);
    try {
      await inventoryService.reviewRequestItem(requestItemId, {
        decision,
        approved_qty: qtyToApprove,
        reviewer_name: 'Executive Director',
      });
      setFeedback({
        type: 'success',
        text:
          decision === 'approved'
            ? `Approved ${qtyToApprove} unit(s) and deducted from inventory.`
            : 'Requested item rejected.',
      });
      await loadReviewItems();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleReviewRetrievalItem = async (retrievalItemId, decision) => {
    setFeedback(null);
    try {
      await inventoryService.reviewRetrievalItem(retrievalItemId, {
        decision,
        reviewer_name: 'Executive Director',
      });
      setFeedback({
        type: 'success',
        text:
          decision === 'approved'
            ? 'Retrieval item approved and added back to inventory.'
            : 'Retrieval item rejected.',
      });
      await loadReviewItems();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  if (preview) {
    const renderPreviewRows = (title, rows, isRetrieval) => (
      <div style={{ display: 'grid', gap: 8 }}>
        <h3 style={{ margin: 0, color: '#334155', fontSize: '0.82rem', fontWeight: 800 }}>
          {title}
        </h3>
        {rows.length ? rows.slice(0, 2).map((row) => {
          const isPending = String(row.status || '').toLowerCase() === 'pending';
          const statusClass = row.status === 'approved'
            ? 'pill-approved'
            : row.status === 'rejected'
              ? 'pill-risk'
              : 'pill-pending';
          const quantity = isRetrieval ? row.quantity : row.requested_qty;
          const detail = `${row.item_name || 'Item'} · ${quantity || 0} ${row.unit || ''}`;

          return (
            <article
              key={isRetrieval ? row.retrieval_item_id : row.request_item_id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '10px 12px',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                background: '#f8fafc',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ color: '#0f172a', fontSize: '0.84rem', fontWeight: 750, overflowWrap: 'anywhere' }}>
                  {row.project_name || 'Organization request'}
                </div>
                <div style={{ color: '#64748b', fontSize: '0.74rem', marginTop: 3 }}>
                  {detail}
                </div>
              </div>
              <span className={`puyo-pill ${statusClass}`}>
                {isPending ? 'Pending' : row.status}
              </span>
            </article>
          );
        }) : (
          <p className="puyo-section-sub" style={{ margin: 0 }}>No items to preview.</p>
        )}
      </div>
    );

    return (
      <section className="puyo-card">
        <div className="puyo-section-head">
          <div>
            <h2 className="puyo-section-title">Requests &amp; returns</h2>
            <p className="puyo-section-sub">
              {totalPendingNotifications} item{totalPendingNotifications === 1 ? '' : 's'} awaiting review
            </p>
          </div>
          <button type="button" className="puyo-link-btn" onClick={onViewAll}>
            Review all <ArrowRight size={14} />
          </button>
        </div>

        {feedback && (
          <p role="status" style={{ margin: '0 0 10px', color: '#991b1b', fontSize: '0.84rem' }}>
            {feedback.text}
          </p>
        )}
        {loading ? (
          <p className="puyo-section-sub">Loading requests...</p>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {renderPreviewRows('Requests', filteredRequests, false)}
            {renderPreviewRows('Returns', filteredRetrievals, true)}
          </div>
        )}
      </section>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {feedback && (
        <div
          className="puyo-card"
          style={{
            padding: '12px 18px',
            borderLeft: `5px solid ${feedback.type === 'error' ? '#dc2626' : '#059669'}`,
            color: feedback.type === 'error' ? '#991b1b' : '#065f46',
            fontWeight: 700,
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* BACKEND-DRIVEN PENDING SUMMARY */}
      <div
        className="puyo-card"
        style={{
          padding: '12px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div>
          <strong>Pending Notifications: {totalPendingNotifications}</strong>
          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
            {pendingRequestCount} pending request item(s) + {pendingRetrievalCount} pending retrieval item(s)
          </div>
        </div>
        <span className="puyo-pill pill-pending">{totalPendingNotifications} pending</span>
      </div>

      {/* REQUESTED ITEMS REVIEW */}
      <section className="puyo-card">
        <div className="puyo-section-head">
          <div>
            <h3 className="puyo-section-title">Executive Director Review — Requested Items</h3>
            <p className="puyo-section-sub">
              Modify the approved quantity per product if needed and approve/reject each item individually (approving deducts stock)
            </p>
          </div>
          <span className="puyo-pill pill-pending">{pendingRequestCount} pending</span>
        </div>

        {loading ? (
          <p className="puyo-section-sub">Loading requested items...</p>
        ) : (
          <div className="puyo-table-wrap">
            <table className="puyo-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Product</th>
                  <th>Storage Location</th>
                  <th>Requested</th>
                  <th>ED Approved Qty</th>
                  <th>Status</th>
                  <th>Executive Director Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((r) => (
                  <tr key={r.request_item_id}>
                    <td>
                      <strong>{r.project_name}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        By {r.requested_by}
                      </div>
                    </td>
                    <td>{r.item_name}</td>
                    <td>{r.storage_location || 'Main Storage Room'}</td>
                    <td>
                      <strong>{r.requested_qty}</strong> {r.unit}
                    </td>
                    <td>
                      {r.status === 'pending' ? (
                        <input
                          type="number"
                          min="1"
                          value={approvedQtyMap[r.request_item_id] ?? r.requested_qty}
                          onChange={(e) =>
                            setApprovedQtyMap((prev) => ({
                              ...prev,
                              [r.request_item_id]: e.target.value,
                            }))
                          }
                          style={{
                            width: '76px',
                            padding: '6px 8px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                          }}
                        />
                      ) : (
                        <span>
                          {r.approved_qty ?? 0} {r.unit}
                        </span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`puyo-pill ${
                          r.status === 'approved'
                            ? 'pill-approved'
                            : r.status === 'rejected'
                            ? 'pill-risk'
                            : 'pill-pending'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td>
                      {r.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="puyo-btn-primary"
                            style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                            onClick={() =>
                              handleReviewRequestItem(
                                r.request_item_id,
                                'approved',
                                r.requested_qty
                              )
                            }
                          >
                            <Check size={14} /> Approve &amp; Deduct
                          </button>
                          <button
                            type="button"
                            className="puyo-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                            onClick={() =>
                              handleReviewRequestItem(r.request_item_id, 'rejected', 0)
                            }
                          >
                            <X size={14} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                          {r.reviewed_by || 'Reviewed'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredRequests.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', color: '#64748b' }}>
                      No requested project items yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* RETRIEVED ITEMS REVIEW */}
      <section className="puyo-card">
        <div className="puyo-section-head">
          <div>
            <h3 className="puyo-section-title">Executive Director Review — Retrieved Items</h3>
            <p className="puyo-section-sub">
              Approve each retrieved item individually to add it back into inventory
            </p>
          </div>
          <span className="puyo-pill pill-pending">{pendingRetrievalCount} pending</span>
        </div>

        {loading ? (
          <p className="puyo-section-sub">Loading retrieved items...</p>
        ) : (
          <div className="puyo-table-wrap">
            <table className="puyo-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Product</th>
                  <th>Storage Location</th>
                  <th>Retrieved Qty</th>
                  <th>Returned By</th>
                  <th>Status</th>
                  <th>Executive Director Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRetrievals.map((r) => (
                  <tr key={r.retrieval_item_id}>
                    <td>
                      <strong>{r.project_name}</strong>
                    </td>
                    <td>{r.item_name}</td>
                    <td>{r.storage_location || 'Main Storage Room'}</td>
                    <td>
                      <strong>+{r.quantity}</strong> {r.unit}
                    </td>
                    <td>{r.returned_by}</td>
                    <td>
                      <span
                        className={`puyo-pill ${
                          r.status === 'approved'
                            ? 'pill-approved'
                            : r.status === 'rejected'
                            ? 'pill-risk'
                            : 'pill-pending'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td>
                      {r.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="puyo-btn-primary"
                            style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                            onClick={() => handleReviewRetrievalItem(r.retrieval_item_id, 'approved')}
                          >
                            <Check size={14} /> Approve &amp; Add
                          </button>
                          <button
                            type="button"
                            className="puyo-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                            onClick={() => handleReviewRetrievalItem(r.retrieval_item_id, 'rejected')}
                          >
                            <X size={14} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                          {r.reviewed_by || 'Reviewed'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredRetrievals.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', color: '#64748b' }}>
                      No retrieval items submitted yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}