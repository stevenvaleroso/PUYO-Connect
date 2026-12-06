import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Send,
  RotateCcw,
  FileSpreadsheet,
  FileText,
  Printer,
  AlertTriangle,
  PackagePlus,
  Search,
} from 'lucide-react';
import { inventoryService } from '../services/inventoryService';

const CATEGORIES = [
  'General',
  'Event & Sound',
  'Audio/Tech',
  'Event Gear',
  'Programs',
  'Furniture & Seating',
  'Office & School Supplies',
  'Medical & First Aid',
  'Sports & Recreation',
  'Electrical & Tools',
];

const inputStyle = {
  padding: '8px 11px',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  fontSize: '0.84rem',
  background: '#ffffff',
};

const cardCompactStyle = {
  padding: '16px',
};

const scrollBoxStyle = {
  maxHeight: '240px',
  overflowY: 'auto',
  padding: '10px',
  borderRadius: '12px',
  border: '1px solid #e2e8f0',
  background: '#f8fafc',
};

const lineBoxStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  padding: '10px',
  borderRadius: '10px',
  background: '#ffffff',
  border: '1px solid #e2e8f0',
};

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getConditionRemarks(row, batchNote) {
  const conditionRemarks = String(row.condition_remarks || '').trim();
  if (conditionRemarks) return conditionRemarks;

  const legacyBatchNote = String(batchNote || '').trim();
  return legacyBatchNote ? `Batch note: ${legacyBatchNote}` : 'Not recorded';
}

function hasPersistedConditionRemarks(rows, batchId, submittedItems) {
  if (batchId == null) return false;

  const savedRows = rows.filter((row) => String(row.batch_id) === String(batchId));
  return (
    savedRows.length === submittedItems.length &&
    savedRows.every(
      (row, index) =>
        Number(row.item_id) === submittedItems[index].item_id &&
        String(row.condition_remarks || '').trim() === submittedItems[index].condition_remarks
    )
  );
}

export default function InventoryManager() {
  const [items, setItems] = useState([]);
  const [requestItems, setRequestItems] = useState([]);
  const [retrievalItems, setRetrievalItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [reqProjectName, setReqProjectName] = useState('');
  const [requestedBy, setRequestedBy] = useState('');
  const [reqNotes, setReqNotes] = useState('');
  const [reqLines, setReqLines] = useState([
    { search: '', item_id: '', quantity: 1, condition_remarks: '' },
  ]);

  const [retProjectName, setRetProjectName] = useState('');
  const [returnedBy, setReturnedBy] = useState('');
  const [retRemarks, setRetRemarks] = useState('');
  const [retLines, setRetLines] = useState([
    { search: '', item_id: '', quantity: 1, condition_remarks: '' },
  ]);

  const [newItemForm, setNewItemForm] = useState({
    sku: '',
    name: '',
    category: CATEGORIES[0],
    unit: 'pcs',
    storage_location: 'Main Storage Room',
    total_quantity: '',
    reorder_level: '3',
  });

  const [reportType, setReportType] = useState(null);
  const [selectedProject, setSelectedProject] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await inventoryService.getOverview();
      const loadedItems = Array.isArray(data.items) ? data.items : [];

      setItems(loadedItems);
      setRequestItems(Array.isArray(data.requestItems) ? data.requestItems : []);
      setRetrievalItems(Array.isArray(data.retrievalItems) ? data.retrievalItems : []);
      setMovements(Array.isArray(data.movements) ? data.movements : []);

      if (loadedItems.length > 0) {
        const firstId = String(loadedItems[0].id);
        setReqLines((prev) =>
          prev.map((line) => (line.item_id ? line : { ...line, item_id: firstId }))
        );
        setRetLines((prev) =>
          prev.map((line) => (line.item_id ? line : { ...line, item_id: firstId }))
        );
      }
      return data;
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Failed to fetch inventory from backend.',
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        (it.name || '').toLowerCase().includes(q) ||
        (it.sku || '').toLowerCase().includes(q) ||
        (it.category || '').toLowerCase().includes(q) ||
        (it.storage_location || '').toLowerCase().includes(q)
    );
  }, [items, searchTerm]);

  const filterSelectableItems = (query) => {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        (it.name || '').toLowerCase().includes(q) ||
        (it.sku || '').toLowerCase().includes(q) ||
        (it.storage_location || '').toLowerCase().includes(q)
    );
  };

  const availableProjects = useMemo(() => {
    const sourceRows = reportType === 'retrieved' ? retrievalItems : requestItems;
    const names = sourceRows
      .map((r) => (r.project_name || '').trim())
      .filter(Boolean);
    return Array.from(new Set(names));
  }, [reportType, requestItems, retrievalItems]);

  const filteredProjectReportRows = useMemo(() => {
    if (!reportType || !selectedProject) return [];
    const sourceRows = reportType === 'retrieved' ? retrievalItems : requestItems;

    return sourceRows.filter((r) => {
      const proj = (r.project_name || '').trim();
      const matchesProject = proj === selectedProject;
      const rowStatus = String(r.status || '').toLowerCase();
      const matchesStatus = statusFilter === 'all' || rowStatus === statusFilter;
      return matchesProject && matchesStatus;
    });
  }, [reportType, selectedProject, statusFilter, requestItems, retrievalItems]);

  const addReqLine = () => {
    const defaultItem = items[0] ? String(items[0].id) : '';
    setReqLines((prev) => [
      ...prev,
      { search: '', item_id: defaultItem, quantity: 1, condition_remarks: '' },
    ]);
  };
  const removeReqLine = (idx) => {
    setReqLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };
  const updateReqLine = (idx, field, value) => {
    setReqLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const updated = { ...line, [field]: value };
        if (field === 'search') {
          const matches = filterSelectableItems(value);
          if (matches.length > 0 && !matches.some((m) => String(m.id) === String(updated.item_id))) {
            updated.item_id = String(matches[0].id);
          }
        }
        return updated;
      })
    );
  };

  const addRetLine = () => {
    const defaultItem = items[0] ? String(items[0].id) : '';
    setRetLines((prev) => [
      ...prev,
      { search: '', item_id: defaultItem, quantity: 1, condition_remarks: '' },
    ]);
  };
  const removeRetLine = (idx) => {
    setRetLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };
  const updateRetLine = (idx, field, value) => {
    setRetLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const updated = { ...line, [field]: value };
        if (field === 'search') {
          const matches = filterSelectableItems(value);
          if (matches.length > 0 && !matches.some((m) => String(m.id) === String(updated.item_id))) {
            updated.item_id = String(matches[0].id);
          }
        }
        return updated;
      })
    );
  };

  const handleSubmitRequestBatch = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const submittedItems = reqLines.map(({ item_id, quantity, condition_remarks }) => ({
        item_id: Number(item_id),
        quantity: Number(quantity) || 1,
        condition_remarks: condition_remarks.trim(),
      }));
      const result = await inventoryService.createRequestBatch({
        project_name: reqProjectName.trim(),
        requested_by: requestedBy.trim(),
        notes: reqNotes.trim(),
        items: submittedItems,
      });
      const refreshedOverview = await loadData();
      if (
        !hasPersistedConditionRemarks(
          refreshedOverview?.requestItems || [],
          result.batchId,
          submittedItems
        )
      ) {
        setFeedback({
          type: 'error',
          text: `Request batch #${result.batchId || 'unknown'} was accepted, but the saved item remarks could not be verified. Check the deployed backend and its database connection.`,
        });
        return;
      }

      setFeedback({
        type: 'success',
        text: `Project request submitted with item remarks verified (Batch #${result.batchId}).`,
      });
      setReqProjectName('');
      setReqNotes('');
      setReqLines([
        {
          search: '',
          item_id: items[0] ? String(items[0].id) : '',
          quantity: 1,
          condition_remarks: '',
        },
      ]);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleSubmitRetrievalBatch = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const submittedItems = retLines.map(({ item_id, quantity, condition_remarks }) => ({
        item_id: Number(item_id),
        quantity: Number(quantity) || 1,
        condition_remarks: condition_remarks.trim(),
      }));
      const result = await inventoryService.createRetrievalBatch({
        project_name: retProjectName.trim() || 'General / Unspecified Project',
        returned_by: returnedBy.trim(),
        remarks: retRemarks.trim(),
        items: submittedItems,
      });
      const refreshedOverview = await loadData();
      if (
        !hasPersistedConditionRemarks(
          refreshedOverview?.retrievalItems || [],
          result.batchId,
          submittedItems
        )
      ) {
        setFeedback({
          type: 'error',
          text: `Retrieval batch #${result.batchId || 'unknown'} was accepted, but the saved item remarks could not be verified. Check the deployed backend and its database connection.`,
        });
        return;
      }

      setFeedback({
        type: 'success',
        text: `Retrieval submitted with item remarks verified (Batch #${result.batchId}).`,
      });
      setRetProjectName('');
      setRetRemarks('');
      setRetLines([
        {
          search: '',
          item_id: items[0] ? String(items[0].id) : '',
          quantity: 1,
          condition_remarks: '',
        },
      ]);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleAddInventoryItem = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const qtyNum = Number(newItemForm.total_quantity);
    const reorderNum = Number(newItemForm.reorder_level);

    if (!Number.isFinite(qtyNum) || qtyNum < 0) {
      setFeedback({ type: 'error', text: 'Enter a valid quantity (0 or higher).' });
      return;
    }

    try {
      await inventoryService.addItem({
        sku: newItemForm.sku.trim(),
        name: newItemForm.name.trim(),
        category: newItemForm.category,
        unit: newItemForm.unit.trim() || 'pcs',
        storage_location: newItemForm.storage_location.trim() || 'Main Storage Room',
        total_quantity: qtyNum,
        reorder_level: Number.isFinite(reorderNum) && reorderNum >= 0 ? reorderNum : 3,
      });
      setFeedback({ type: 'success', text: 'New inventory item added to database.' });
      setNewItemForm({
        sku: '',
        name: '',
        category: CATEGORIES[0],
        unit: 'pcs',
        storage_location: 'Main Storage Room',
        total_quantity: '',
        reorder_level: '3',
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleDeleteInventoryItem = async (itemId, itemName) => {
    setFeedback(null);
    try {
      await inventoryService.deleteItem(itemId);
      setFeedback({ type: 'success', text: `Deleted "${itemName}" from inventory.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to delete inventory item.' });
    }
  };

  const openReportBuilder = (type) => {
    setFeedback(null);
    setReportType(type);
    setSelectedProject('');
    setStatusFilter('all');
  };

  const formatDateOnly = (dateVal) => {
    if (!dateVal) return '—';
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return String(dateVal).slice(0, 10);
    return d.toISOString().slice(0, 10);
  };

  const csvCell = (value) => {
    const clean = String(value ?? '')
      .replace(/[\r\n]+/g, ' ')
      .trim();
    return `"${clean.replace(/"/g, '""')}"`;
  };

  const handleExportFormalProjectPdf = () => {
    if (!reportType) {
      setFeedback({ type: 'error', text: 'Choose Requested or Retrieved report first.' });
      return;
    }
    if (!selectedProject) {
      setFeedback({
        type: 'error',
        text: 'Please select a project first before generating the PDF report.',
      });
      return;
    }

    const isRequested = reportType === 'requested';
    const todayStr = new Date().toISOString().slice(0, 10);
    const statusLabel =
      statusFilter === 'all'
        ? 'All Statuses'
        : statusFilter === 'rejected'
        ? 'Denied'
        : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1);

    let sumRequested = 0;
    let sumApproved = 0;
    let sumRetrieved = 0;
    let approvedCount = 0;
    let deniedCount = 0;
    let pendingCount = 0;

    filteredProjectReportRows.forEach((r) => {
      const st = String(r.status || '').toLowerCase();
      if (st === 'approved') approvedCount += 1;
      else if (st === 'rejected') deniedCount += 1;
      else pendingCount += 1;

      if (isRequested) {
        sumRequested += Number(r.requested_qty) || 0;
        if (st === 'approved') sumApproved += Number(r.approved_qty) || 0;
      } else {
        sumRetrieved += Number(r.quantity) || 0;
      }
    });

    const win = window.open('', '_blank', 'width=1060,height=780');
    if (!win) {
      setFeedback({
        type: 'error',
        text: 'Pop-up blocked. Allow pop-ups to open the formatted PDF report.',
      });
      return;
    }

    const bannerGradient = isRequested
      ? 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 58%, #312e81 100%)'
      : 'linear-gradient(135deg, #064e3b 0%, #047857 58%, #0f766e 100%)';

    const headerBg = isRequested ? '#1e293b' : '#065f46';

    const rowsHtml = filteredProjectReportRows
      .map((r, idx) => {
        const st = String(r.status || '').toLowerCase();
        const badgeText = st === 'rejected' ? 'DENIED' : (st || 'PENDING').toUpperCase();
        const badgeStyle =
          st === 'approved'
            ? 'background:#d1fae5;color:#065f46;border:1px solid #6ee7b7;'
            : st === 'rejected'
            ? 'background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;'
            : 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;';

        const conditionRemarks = getConditionRemarks(r, isRequested ? r.notes : r.remarks);
        const hasItemCondition = Boolean(String(r.condition_remarks || '').trim());
        const detailNote = isRequested
          ? hasItemCondition
            ? r.notes || 'Project material requisition entry'
            : 'Project material requisition entry'
          : hasItemCondition
            ? r.remarks || 'Returned project material entry'
            : 'Returned project material entry';

        if (isRequested) {
          const reqQty = Number(r.requested_qty) || 0;
          const appQty = st === 'approved' ? Number(r.approved_qty) || 0 : 0;
          return `
            <tr>
              <td class="center">${idx + 1}</td>
              <td class="center">${escapeHtml(formatDateOnly(r.created_at))}</td>
              <td class="center"><strong>#${escapeHtml(r.batch_id)}</strong></td>
              <td class="justify">
                <div class="item-title">${escapeHtml(r.item_name || '—')} <span class="sku">(${escapeHtml(
                  r.sku || 'SKU'
                )})</span></div>
                <div class="item-sub">${escapeHtml(detailNote)}</div>
              </td>
              <td class="justify condition-remarks">${escapeHtml(conditionRemarks)}</td>
              <td class="center">${escapeHtml(r.storage_location || 'Main Storage Room')}</td>
              <td class="center"><strong>${escapeHtml(reqQty)}</strong> ${escapeHtml(
                r.unit || 'pcs'
              )}</td>
              <td class="center" style="color:#047857;"><strong>${escapeHtml(
                appQty
              )}</strong> ${escapeHtml(r.unit || 'pcs')}</td>
              <td class="center"><span class="pill" style="${badgeStyle}">${escapeHtml(
                badgeText
              )}</span></td>
              <td class="center">${escapeHtml(r.requested_by || '—')}</td>
            </tr>
          `;
        }

        const retQty = Number(r.quantity) || 0;
        return `
          <tr>
            <td class="center">${idx + 1}</td>
            <td class="center">${escapeHtml(formatDateOnly(r.created_at))}</td>
            <td class="center"><strong>#${escapeHtml(r.batch_id)}</strong></td>
            <td class="justify">
              <div class="item-title">${escapeHtml(r.item_name || '—')} <span class="sku">(${escapeHtml(
                r.sku || 'SKU'
              )})</span></div>
              <div class="item-sub">${escapeHtml(detailNote)}</div>
            </td>
            <td class="justify condition-remarks">${escapeHtml(conditionRemarks)}</td>
            <td class="center">${escapeHtml(r.storage_location || 'Main Storage Room')}</td>
            <td class="center" style="color:#047857;"><strong>+${escapeHtml(
              retQty
            )}</strong> ${escapeHtml(r.unit || 'pcs')}</td>
            <td class="center"><span class="pill" style="${badgeStyle}">${escapeHtml(
              badgeText
            )}</span></td>
            <td class="center">${escapeHtml(r.returned_by || '—')}</td>
            <td class="center">${escapeHtml(r.reviewed_by || 'Pending Review')}</td>
          </tr>
        `;
      })
      .join('');

    const summaryCardsHtml = isRequested
      ? `
        <div class="stat c-blue">
          <div class="stat-lbl">Total Requested Qty</div>
          <div class="stat-val">${escapeHtml(sumRequested)} units</div>
        </div>
        <div class="stat c-green">
          <div class="stat-lbl">Total Approved Qty</div>
          <div class="stat-val">${escapeHtml(sumApproved)} units</div>
        </div>
        <div class="stat c-amber">
          <div class="stat-lbl">Status Breakdown</div>
          <div class="stat-sub-val">${escapeHtml(approvedCount)} Approved • ${escapeHtml(
            pendingCount
          )} Pending • ${escapeHtml(deniedCount)} Denied</div>
        </div>
      `
      : `
        <div class="stat c-green">
          <div class="stat-lbl">Total Retrieved Qty</div>
          <div class="stat-val">+${escapeHtml(sumRetrieved)} units</div>
        </div>
        <div class="stat c-blue">
          <div class="stat-lbl">Line Items Recorded</div>
          <div class="stat-val">${escapeHtml(filteredProjectReportRows.length)} items</div>
        </div>
        <div class="stat c-amber">
          <div class="stat-lbl">Status Breakdown</div>
          <div class="stat-sub-val">${escapeHtml(approvedCount)} Approved • ${escapeHtml(
            pendingCount
          )} Pending • ${escapeHtml(deniedCount)} Denied</div>
        </div>
      `;

    const tableHeadHtml = isRequested
      ? `
        <tr>
          <th>#</th>
          <th>Date</th>
          <th>Batch</th>
          <th>Item Particulars &amp; Notes</th>
          <th>Condition / Remarks</th>
          <th>Storage</th>
          <th>Requested</th>
          <th>Approved</th>
          <th>Status</th>
          <th>Requested By</th>
        </tr>
      `
      : `
        <tr>
          <th>#</th>
          <th>Date</th>
          <th>Batch</th>
          <th>Item Particulars &amp; Remarks</th>
          <th>Condition / Remarks</th>
          <th>Storage</th>
          <th>Retrieved</th>
          <th>Status</th>
          <th>Returned By</th>
          <th>Reviewed By</th>
        </tr>
      `;

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>PUYO Connect — ${isRequested ? 'Requested' : 'Retrieved'} Inventory Report</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #eef2f6;
      margin: 0;
      padding: 18px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      max-width: 1120px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid #cbd5e1;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12);
    }
    .banner {
      background: ${bannerGradient};
      color: #ffffff;
      padding: 22px 26px;
      text-align: center;
    }
    .org {
      font-size: 11px;
      letter-spacing: 2px;
      text-transform: uppercase;
      font-weight: 700;
      opacity: 0.9;
    }
    .title {
      font-size: 22px;
      font-weight: 800;
      margin: 6px 0 5px;
    }
    .meta {
      font-size: 12px;
      opacity: 0.94;
    }
    .toolbar {
      display: flex;
      justify-content: center;
      padding: 11px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
    }
    .print-btn {
      background: ${headerBg};
      color: #ffffff;
      border: none;
      padding: 8px 20px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
    }
    .content {
      padding: 20px 24px 26px;
    }
    .cards {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-bottom: 18px;
    }
    .stat {
      border-radius: 10px;
      padding: 12px 14px;
      text-align: center;
      border: 1px solid #e2e8f0;
    }
    .stat.c-blue { background: #eff6ff; border-color: #93c5fd; color: #1e3a8a; }
    .stat.c-green { background: #ecfdf5; border-color: #6ee7b7; color: #065f46; }
    .stat.c-amber { background: #fffbeb; border-color: #fcd34d; color: #92400e; }
    .stat-lbl {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      opacity: 0.85;
    }
    .stat-val {
      font-size: 19px;
      font-weight: 800;
      margin-top: 4px;
    }
    .stat-sub-val {
      font-size: 12.5px;
      font-weight: 700;
      margin-top: 6px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    thead th {
      background: ${headerBg};
      color: #ffffff;
      padding: 9px 8px;
      text-align: center;
      font-weight: 700;
      border: 1px solid #334155;
    }
    tbody td {
      padding: 8px;
      border: 1px solid #cbd5e1;
      vertical-align: middle;
    }
    tbody tr:nth-child(even) {
      background: #f8fafc;
    }
    .center { text-align: center; }
    .justify { text-align: justify; }
    .condition-remarks { overflow-wrap: anywhere; white-space: pre-wrap; }
    .item-title { font-weight: 700; color: #0f172a; }
    .sku { font-size: 11px; font-weight: 600; color: #64748b; }
    .item-sub { font-size: 11px; color: #475569; margin-top: 2px; }
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 700;
    }
    .sign-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 36px;
      margin-top: 26px;
      padding-top: 14px;
      border-top: 1px dashed #cbd5e1;
      text-align: center;
      font-size: 12px;
    }
    .sign-line {
      border-top: 1px solid #475569;
      margin: 26px auto 6px;
      width: 75%;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { box-shadow: none; border: none; border-radius: 0; max-width: 100%; }
      .toolbar { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="banner">
      <div class="org">Potrero United Youth Organization • PUYO Connect</div>
      <div class="title">${
        isRequested
          ? 'Project Inventory Requisition Report'
          : 'Project Inventory Retrieval &amp; Return Report'
      }</div>
      <div class="meta">
        Project: <strong>${escapeHtml(selectedProject)}</strong> &nbsp;|&nbsp;
        Status: <strong>${escapeHtml(statusLabel)}</strong> &nbsp;|&nbsp;
        Generated: <strong>${escapeHtml(todayStr)}</strong>
      </div>
    </div>
    <div class="toolbar">
      <button class="print-btn" onclick="window.print()">Save as PDF / Print Report</button>
    </div>
    <div class="content">
      <div class="cards">${summaryCardsHtml}</div>
      <table>
        <thead>${tableHeadHtml}</thead>
        <tbody>
          ${
            rowsHtml ||
            '<tr><td colspan="10" class="center">No records matched the selected project and status.</td></tr>'
          }
        </tbody>
      </table>
      <div class="sign-grid">
        <div>
          <div class="sign-line"></div>
          <strong>Prepared By</strong>
          <div style="color:#64748b;font-size:11px;">PUYO Inventory Officer</div>
        </div>
        <div>
          <div class="sign-line"></div>
          <strong>Verified &amp; Approved By</strong>
          <div style="color:#64748b;font-size:11px;">Executive Director</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const handleDownloadFormalProjectCsv = () => {
    if (!reportType) {
      setFeedback({ type: 'error', text: 'Choose Requested or Retrieved report first.' });
      return;
    }
    if (!selectedProject) {
      setFeedback({
        type: 'error',
        text: 'Please select a project first before downloading the CSV report.',
      });
      return;
    }

    const isRequested = reportType === 'requested';
    const todayStr = new Date().toISOString().slice(0, 10);
    const statusLabel =
      statusFilter === 'all'
        ? 'ALL (APPROVED, DENIED, PENDING)'
        : statusFilter === 'rejected'
        ? 'DENIED'
        : statusFilter.toUpperCase();

    const lines = [];

    lines.push([csvCell('POTRERO UNITED YOUTH ORGANIZATION (PUYO CONNECT)')].join(','));
    lines.push(
      [
        csvCell(
          isRequested
            ? 'FORMAL PROJECT INVENTORY REQUEST REPORT'
            : 'FORMAL PROJECT INVENTORY RETRIEVAL REPORT'
        ),
      ].join(',')
    );
    lines.push(
      [
        csvCell('Project Name'),
        csvCell(selectedProject),
        csvCell('Report Date'),
        csvCell(todayStr),
      ].join(',')
    );
    lines.push(
      [
        csvCell('Status Filter'),
        csvCell(statusLabel),
        csvCell('Total Line Items'),
        csvCell(filteredProjectReportRows.length),
      ].join(',')
    );
    lines.push('');

    const headers = isRequested
      ? [
          'No.',
          'Project Name',
          'Date',
          'Batch ID',
          'SKU',
          'Item Name',
          'Condition / Remarks',
          'Storage Location',
          'Unit',
          'Requested Qty',
          'Approved Qty',
          'Status',
          'Requested By',
          'Reviewed By',
        ]
      : [
          'No.',
          'Project Name',
          'Date',
          'Batch ID',
          'SKU',
          'Item Name',
          'Condition / Remarks',
          'Storage Location',
          'Unit',
          'Retrieved Qty',
          'Status',
          'Returned By',
          'Reviewed By',
        ];

    lines.push(headers.map(csvCell).join(','));

    let sumRequested = 0;
    let sumApproved = 0;
    let sumRetrieved = 0;

    filteredProjectReportRows.forEach((r, index) => {
      const normalizedStatus =
        String(r.status || '').toLowerCase() === 'rejected'
          ? 'DENIED'
          : String(r.status || '').toUpperCase();
      const conditionRemarks = getConditionRemarks(r, isRequested ? r.notes : r.remarks);

      if (isRequested) {
        const reqQty = Number(r.requested_qty) || 0;
        const appQty =
          String(r.status || '').toLowerCase() === 'approved' ? Number(r.approved_qty) || 0 : 0;
        sumRequested += reqQty;
        sumApproved += appQty;

        lines.push(
          [
            index + 1,
            selectedProject,
            formatDateOnly(r.created_at),
            `#${r.batch_id}`,
            r.sku || '—',
            r.item_name || '—',
            conditionRemarks,
            r.storage_location || 'Main Storage Room',
            r.unit || 'pcs',
            reqQty,
            appQty,
            normalizedStatus,
            r.requested_by || '—',
            r.reviewed_by || 'Pending Review',
          ]
            .map(csvCell)
            .join(',')
        );
      } else {
        const retQty = Number(r.quantity) || 0;
        sumRetrieved += retQty;

        lines.push(
          [
            index + 1,
            selectedProject,
            formatDateOnly(r.created_at),
            `#${r.batch_id}`,
            r.sku || '—',
            r.item_name || '—',
            conditionRemarks,
            r.storage_location || 'Main Storage Room',
            r.unit || 'pcs',
            retQty,
            normalizedStatus,
            r.returned_by || '—',
            r.reviewed_by || 'Pending Review',
          ]
            .map(csvCell)
            .join(',')
        );
      }
    });

    lines.push('');

    if (isRequested) {
      lines.push(
        [
          '',
          'PROJECT TOTALS',
          selectedProject,
          '',
          '',
          '',
          '',
          '',
          '',
          sumRequested,
          sumApproved,
          statusLabel,
          '',
          '',
        ]
          .map(csvCell)
          .join(',')
      );
    } else {
      lines.push(
        [
          '',
          'PROJECT TOTALS',
          selectedProject,
          '',
          '',
          '',
          '',
          '',
          '',
          sumRetrieved,
          statusLabel,
          '',
          '',
        ]
          .map(csvCell)
          .join(',')
      );
    }

    lines.push('');
    lines.push(
      [
        csvCell('Prepared By'),
        csvCell('PUYO Inventory System'),
        csvCell('Approved By'),
        csvCell('Executive Director'),
      ].join(',')
    );

    const projectSlug = selectedProject
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const statusSlug = statusFilter === 'rejected' ? 'denied' : statusFilter;

    const csvWithBom = `\uFEFF${lines.join('\r\n')}`;
    const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `puyo-${reportType}-${projectSlug}-${statusSlug}-${todayStr}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {feedback && (
        <div
          className="puyo-card"
          style={{
            padding: '10px 16px',
            borderLeft: `4px solid ${feedback.type === 'error' ? '#dc2626' : '#059669'}`,
            color: feedback.type === 'error' ? '#991b1b' : '#065f46',
            fontWeight: 700,
            fontSize: '0.84rem',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* COMPACT PER-PROJECT REPORT BAR */}
      <section className="puyo-reports-banner" style={{ padding: '14px 16px' }}>
        <div>
          <h2 className="puyo-section-title">Per-Project Inventory Reports</h2>
          <p className="puyo-section-sub">
            Select report type, pick a <strong>Project</strong> and <strong>Status</strong> (Approved, Denied, Pending), then export PDF or CSV
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            className={reportType === 'requested' ? 'puyo-btn-primary' : 'puyo-btn-secondary'}
            onClick={() => openReportBuilder('requested')}
          >
            <FileText size={15} /> Requested Report
          </button>
          <button
            type="button"
            className={reportType === 'retrieved' ? 'puyo-btn-primary' : 'puyo-btn-secondary'}
            onClick={() => openReportBuilder('retrieved')}
          >
            <FileText size={15} /> Retrieved Report
          </button>
          {reportType && (
            <button
              type="button"
              className="puyo-btn-secondary"
              onClick={() => {
                setReportType(null);
                setSelectedProject('');
                setStatusFilter('all');
              }}
            >
              Close
            </button>
          )}
        </div>
      </section>

      {/* PROJECT & STATUS SELECTOR + SCROLLABLE PREVIEW */}
      {reportType && (
        <section className="puyo-card" style={cardCompactStyle}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              marginBottom: '12px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', flex: '1 1 380px' }}>
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  flex: '1 1 210px',
                }}
              >
                1. Project (Required)
                <select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">-- Choose a project first --</option>
                  {availableProjects.map((proj) => (
                    <option key={proj} value={proj}>
                      {proj}
                    </option>
                  ))}
                </select>
              </label>

              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  flex: '0 1 160px',
                }}
              >
                2. Status
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={inputStyle}
                >
                  <option value="all">All Statuses</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Denied</option>
                  <option value="pending">Pending</option>
                </select>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="puyo-btn-primary"
                disabled={!selectedProject}
                style={{
                  opacity: selectedProject ? 1 : 0.5,
                  cursor: selectedProject ? 'pointer' : 'not-allowed',
                }}
                onClick={handleExportFormalProjectPdf}
              >
                <FileText size={15} /> PDF Report
              </button>
              <button
                type="button"
                className="puyo-btn-secondary"
                disabled={!selectedProject}
                style={{
                  opacity: selectedProject ? 1 : 0.5,
                  cursor: selectedProject ? 'pointer' : 'not-allowed',
                }}
                onClick={handleDownloadFormalProjectCsv}
              >
                <FileSpreadsheet size={15} /> Download CSV
              </button>
              {selectedProject && filteredProjectReportRows.length > 0 && (
                <button
                  type="button"
                  className="puyo-btn-secondary"
                  onClick={() => window.print()}
                >
                  <Printer size={15} /> Print
                </button>
              )}
            </div>
          </div>

          {!selectedProject ? (
            <p className="puyo-section-sub">
              Select a project above to preview and enable PDF or CSV export.
            </p>
          ) : (
            <div style={scrollBoxStyle}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '8px',
                  marginBottom: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                <span>Project: {selectedProject}</span>
                <span>Date: {new Date().toISOString().slice(0, 10)}</span>
                <span>
                  Status:{' '}
                  {statusFilter === 'all'
                    ? 'All'
                    : statusFilter === 'rejected'
                    ? 'Denied'
                    : statusFilter}
                </span>
              </div>

              <div className="puyo-table-wrap">
                <table className="puyo-table">
                  <thead>
                    {reportType === 'requested' ? (
                      <tr>
                        <th>Date</th>
                        <th>Item</th>
                        <th>Condition / Remarks</th>
                        <th>Storage</th>
                        <th>Requested</th>
                        <th>Approved</th>
                        <th>Status</th>
                        <th>By</th>
                      </tr>
                    ) : (
                      <tr>
                        <th>Date</th>
                        <th>Item</th>
                        <th>Condition / Remarks</th>
                        <th>Storage</th>
                        <th>Retrieved</th>
                        <th>Status</th>
                        <th>By</th>
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {filteredProjectReportRows.map((r) => {
                      const st = String(r.status || '').toLowerCase();
                      const displayStatus = st === 'rejected' ? 'denied' : st;
                      const conditionRemarks = getConditionRemarks(
                        r,
                        reportType === 'requested' ? r.notes : r.remarks
                      );

                      return reportType === 'requested' ? (
                        <tr key={r.request_item_id}>
                          <td>{formatDateOnly(r.created_at)}</td>
                          <td>{r.item_name}</td>
                          <td>{conditionRemarks}</td>
                          <td>{r.storage_location || 'Main Storage Room'}</td>
                          <td>
                            {r.requested_qty} {r.unit}
                          </td>
                          <td>
                            {st === 'approved' ? (r.approved_qty ?? 0) : 0} {r.unit}
                          </td>
                          <td>
                            <span
                              className={`puyo-pill ${
                                st === 'approved'
                                  ? 'pill-approved'
                                  : st === 'rejected'
                                  ? 'pill-risk'
                                  : 'pill-pending'
                              }`}
                            >
                              {displayStatus}
                            </span>
                          </td>
                          <td>{r.requested_by}</td>
                        </tr>
                      ) : (
                        <tr key={r.retrieval_item_id}>
                          <td>{formatDateOnly(r.created_at)}</td>
                          <td>{r.item_name}</td>
                          <td>{conditionRemarks}</td>
                          <td>{r.storage_location || 'Main Storage Room'}</td>
                          <td>
                            <strong>+{r.quantity}</strong> {r.unit}
                          </td>
                          <td>
                            <span
                              className={`puyo-pill ${
                                st === 'approved'
                                  ? 'pill-approved'
                                  : st === 'rejected'
                                  ? 'pill-risk'
                                  : 'pill-pending'
                              }`}
                            >
                              {displayStatus}
                            </span>
                          </td>
                          <td>{r.returned_by}</td>
                        </tr>
                      );
                    })}
                    {filteredProjectReportRows.length === 0 && (
                      <tr>
                        <td
                          colSpan={reportType === 'requested' ? 8 : 7}
                          style={{ textAlign: 'center', color: '#64748b' }}
                        >
                          No records for {selectedProject}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 1. ALL INVENTORY ITEMS (SCROLLABLE PADDING CONTAINER) */}
      <section className="puyo-card" style={cardCompactStyle}>
        <div className="puyo-section-head" style={{ marginBottom: '10px' }}>
          <div>
            <h2 className="puyo-section-title">All Inventory Items</h2>
            <p className="puyo-section-sub">
              Stock deducts on approved requests and adds on approved retrievals
            </p>
          </div>
          <input
            type="text"
            placeholder="Search item, SKU, location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ ...inputStyle, width: '220px' }}
          />
        </div>

        {loading ? (
          <p className="puyo-section-sub">Loading inventory from backend...</p>
        ) : (
          <div style={{ ...scrollBoxStyle, maxHeight: '360px' }}>
            <div className="puyo-table-wrap">
              <table className="puyo-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Item Name</th>
                    <th>Category</th>
                    <th>Storage Location</th>
                    <th>Stock</th>
                    <th>Reorder</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((it) => {
                    const isLow = Number(it.total_quantity) <= Number(it.reorder_level);
                    return (
                      <tr key={it.id}>
                        <td>
                          <strong>{it.sku}</strong>
                        </td>
                        <td>{it.name}</td>
                        <td>{it.category}</td>
                        <td>
                          <strong>{it.storage_location || 'Main Storage Room'}</strong>
                        </td>
                        <td>
                          <strong>{it.total_quantity}</strong> {it.unit}
                        </td>
                        <td>
                          {it.reorder_level} {it.unit}
                        </td>
                        <td>
                          {isLow ? (
                            <span className="puyo-pill pill-risk">
                              <AlertTriangle size={13} /> Low
                            </span>
                          ) : (
                            <span className="puyo-pill pill-approved">In Stock</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="puyo-btn-secondary"
                            style={{ padding: '5px 8px', fontSize: '0.74rem' }}
                            onClick={() => handleDeleteInventoryItem(it.id, it.name)}
                            title={`Delete ${it.name}`}
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', color: '#64748b' }}>
                        No inventory items found in database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 2. MULTI-ITEM REQUEST & RETRIEVAL FORMS */}
      <section className="puyo-grid-2" style={{ gap: '14px' }}>
        <form className="puyo-card" style={cardCompactStyle} onSubmit={handleSubmitRequestBatch}>
          <div className="puyo-section-head" style={{ marginBottom: '10px' }}>
            <div>
              <h3 className="puyo-section-title">Request Project Materials</h3>
              <p className="puyo-section-sub">Add each requested item with its condition or remarks.</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input
                type="text"
                required
                placeholder="Project Name (e.g., Project Turo)"
                value={reqProjectName}
                onChange={(e) => setReqProjectName(e.target.value)}
                style={inputStyle}
              />
              <input
                type="text"
                required
                placeholder="Requested By"
                value={requestedBy}
                onChange={(e) => setRequestedBy(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Items Needed</span>
              <button type="button" className="puyo-link-btn" onClick={addReqLine}>
                <Plus size={14} /> Add Item
              </button>
            </div>
            <p className="puyo-section-sub" style={{ margin: '-6px 0 0', fontSize: '0.72rem' }}>
              Condition or remarks are required for each item.
            </p>

            <div
              style={{
                ...scrollBoxStyle,
                maxHeight: '280px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              {reqLines.map((line, idx) => {
                const selectable = filterSelectableItems(line.search);
                return (
                  <div key={idx} style={lineBoxStyle}>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <Search
                        size={13}
                        style={{
                          position: 'absolute',
                          left: '9px',
                          color: '#64748b',
                          pointerEvents: 'none',
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Search item or storage..."
                        value={line.search}
                        onChange={(e) => updateReqLine(idx, 'search', e.target.value)}
                        style={{ ...inputStyle, padding: '6px 10px 6px 28px', fontSize: '0.78rem' }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <select
                        required
                        value={line.item_id}
                        onChange={(e) => updateReqLine(idx, 'item_id', e.target.value)}
                        style={{ ...inputStyle, flex: 1 }}
                      >
                        {selectable.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.name} ({it.total_quantity} {it.unit} •{' '}
                            {it.storage_location || 'Main Storage Room'})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        required
                        value={line.quantity}
                        onChange={(e) => updateReqLine(idx, 'quantity', e.target.value)}
                        style={{ ...inputStyle, width: '78px' }}
                      />
                      {reqLines.length > 1 && (
                        <button
                          type="button"
                          className="puyo-btn-secondary"
                          style={{ padding: '7px 8px' }}
                          onClick={() => removeReqLine(idx)}
                          title="Remove item"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    <label
                      style={{
                        display: 'grid',
                        gap: '4px',
                        color: '#475569',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                      }}
                    >
                      Condition / Remarks
                      <textarea
                        required
                        maxLength={500}
                        rows={2}
                        value={line.condition_remarks}
                        onChange={(e) =>
                          updateReqLine(idx, 'condition_remarks', e.target.value)
                        }
                        placeholder="Describe this item's condition or request details"
                        aria-label={`Condition or remarks for requested item ${idx + 1}`}
                        style={{
                          ...inputStyle,
                          minHeight: '54px',
                          resize: 'vertical',
                          fontFamily: 'inherit',
                        }}
                      />
                    </label>
                  </div>
                );
              })}
            </div>

            <input
              type="text"
              placeholder="Purpose / Notes (optional)"
              value={reqNotes}
              onChange={(e) => setReqNotes(e.target.value)}
              style={inputStyle}
            />

            <button type="submit" className="puyo-btn-primary">
              <Send size={15} /> Submit Request Batch
            </button>
          </div>
        </form>

        <form className="puyo-card" style={cardCompactStyle} onSubmit={handleSubmitRetrievalBatch}>
          <div className="puyo-section-head" style={{ marginBottom: '10px' }}>
            <div>
              <h3 className="puyo-section-title">Retrieve / Return Materials</h3>
              <p className="puyo-section-sub">Add each returned item with its condition or remarks.</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input
                type="text"
                placeholder="Project Name (e.g., Project Turo)"
                value={retProjectName}
                onChange={(e) => setRetProjectName(e.target.value)}
                style={inputStyle}
              />
              <input
                type="text"
                required
                placeholder="Returned By"
                value={returnedBy}
                onChange={(e) => setReturnedBy(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Items Returned</span>
              <button type="button" className="puyo-link-btn" onClick={addRetLine}>
                <Plus size={14} /> Add Item
              </button>
            </div>
            <p className="puyo-section-sub" style={{ margin: '-6px 0 0', fontSize: '0.72rem' }}>
              Condition or remarks are required for each item.
            </p>

            <div
              style={{
                ...scrollBoxStyle,
                maxHeight: '280px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              {retLines.map((line, idx) => {
                const selectable = filterSelectableItems(line.search);
                return (
                  <div key={idx} style={lineBoxStyle}>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <Search
                        size={13}
                        style={{
                          position: 'absolute',
                          left: '9px',
                          color: '#64748b',
                          pointerEvents: 'none',
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Search item or storage..."
                        value={line.search}
                        onChange={(e) => updateRetLine(idx, 'search', e.target.value)}
                        style={{ ...inputStyle, padding: '6px 10px 6px 28px', fontSize: '0.78rem' }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <select
                        required
                        value={line.item_id}
                        onChange={(e) => updateRetLine(idx, 'item_id', e.target.value)}
                        style={{ ...inputStyle, flex: 1 }}
                      >
                        {selectable.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.name} ({it.unit} • {it.storage_location || 'Main Storage Room'})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        required
                        value={line.quantity}
                        onChange={(e) => updateRetLine(idx, 'quantity', e.target.value)}
                        style={{ ...inputStyle, width: '78px' }}
                      />
                      {retLines.length > 1 && (
                        <button
                          type="button"
                          className="puyo-btn-secondary"
                          style={{ padding: '7px 8px' }}
                          onClick={() => removeRetLine(idx)}
                          title="Remove item"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    <label
                      style={{
                        display: 'grid',
                        gap: '4px',
                        color: '#475569',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                      }}
                    >
                      Condition / Remarks
                      <textarea
                        required
                        maxLength={500}
                        rows={2}
                        value={line.condition_remarks}
                        onChange={(e) =>
                          updateRetLine(idx, 'condition_remarks', e.target.value)
                        }
                        placeholder="Describe this item's condition or return details"
                        aria-label={`Condition or remarks for returned item ${idx + 1}`}
                        style={{
                          ...inputStyle,
                          minHeight: '54px',
                          resize: 'vertical',
                          fontFamily: 'inherit',
                        }}
                      />
                    </label>
                  </div>
                );
              })}
            </div>

            <input
              type="text"
              placeholder="Batch return notes (optional)"
              value={retRemarks}
              onChange={(e) => setRetRemarks(e.target.value)}
              style={inputStyle}
            />

            <button type="submit" className="puyo-btn-primary">
              <RotateCcw size={15} /> Submit Retrieval Batch
            </button>
          </div>
        </form>
      </section>

      {/* 3. ADD NEW INVENTORY ITEM + RECENT STOCK MOVEMENTS */}
      <section className="puyo-grid-2" style={{ gap: '14px' }}>
        <form className="puyo-card" style={cardCompactStyle} onSubmit={handleAddInventoryItem}>
          <div className="puyo-section-head" style={{ marginBottom: '12px' }}>
            <div>
              <h3 className="puyo-section-title">Add New Inventory Item</h3>
              <p className="puyo-section-sub">
                Enter SKU, item name, category, unit, storage location, quantity, and reorder level
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '10px' }}>
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                SKU Code
                <input
                  type="text"
                  required
                  placeholder="Enter SKU code"
                  value={newItemForm.sku}
                  onChange={(e) => setNewItemForm({ ...newItemForm, sku: e.target.value })}
                  style={inputStyle}
                />
              </label>

              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                Item Name
                <input
                  type="text"
                  required
                  placeholder="Enter item name"
                  value={newItemForm.name}
                  onChange={(e) => setNewItemForm({ ...newItemForm, name: e.target.value })}
                  style={inputStyle}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '10px' }}>
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                Category
                <select
                  value={newItemForm.category}
                  onChange={(e) => setNewItemForm({ ...newItemForm, category: e.target.value })}
                  style={inputStyle}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                Unit
                <input
                  type="text"
                  required
                  placeholder="pcs, box, set"
                  value={newItemForm.unit}
                  onChange={(e) => setNewItemForm({ ...newItemForm, unit: e.target.value })}
                  style={inputStyle}
                />
              </label>
            </div>

            <label
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                fontSize: '0.76rem',
                fontWeight: 700,
              }}
            >
              Storage Location
              <input
                type="text"
                required
                placeholder="Enter storage location"
                value={newItemForm.storage_location}
                onChange={(e) =>
                  setNewItemForm({ ...newItemForm, storage_location: e.target.value })
                }
                style={inputStyle}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                Quantity (Initial Stock)
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  placeholder="Enter quantity"
                  value={newItemForm.total_quantity}
                  onChange={(e) =>
                    setNewItemForm({ ...newItemForm, total_quantity: e.target.value })
                  }
                  style={inputStyle}
                />
              </label>

              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                Reorder Alert Level
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  placeholder="Enter reorder level"
                  value={newItemForm.reorder_level}
                  onChange={(e) =>
                    setNewItemForm({ ...newItemForm, reorder_level: e.target.value })
                  }
                  style={inputStyle}
                />
              </label>
            </div>

            <button
              type="submit"
              className="puyo-btn-primary"
              style={{ marginTop: '4px' }}
            >
              <PackagePlus size={15} /> Add Item to Inventory
            </button>
          </div>
        </form>

        <div className="puyo-card" style={cardCompactStyle}>
          <div className="puyo-section-head" style={{ marginBottom: '10px' }}>
            <div>
              <h3 className="puyo-section-title">Recent Stock Movements</h3>
              <p className="puyo-section-sub">Audit log of approved deductions and returns</p>
            </div>
          </div>

          <div style={{ ...scrollBoxStyle, maxHeight: '285px' }}>
            <div className="puyo-table-wrap">
              <table className="puyo-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>By</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m) => {
                    const delta = Number(m.quantity_delta ?? m.quantity_change ?? 0);
                    const isNegative =
                      delta < 0 || String(m.movement_type || '').includes('deduct');
                    return (
                      <tr key={m.id}>
                        <td>
                          <span
                            className={`puyo-pill ${isNegative ? 'pill-risk' : 'pill-approved'}`}
                          >
                            {m.movement_type}
                          </span>
                        </td>
                        <td>{m.item_name}</td>
                        <td>
                          <strong>{delta > 0 ? `+${delta}` : delta}</strong>
                        </td>
                        <td>{m.actor_name || m.performed_by || '—'}</td>
                      </tr>
                    );
                  })}
                  {movements.length === 0 && (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', color: '#64748b' }}>
                        No stock movements recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}