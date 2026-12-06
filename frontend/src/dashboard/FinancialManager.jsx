import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Scale,
  Share2,
  FileSpreadsheet,
  FileText,
  PlusCircle,
  Plus,
  X,
  Receipt,
  HandCoins,
  Trash2,
  Pencil,
  Image as ImageIcon,
  Save,
  Upload,
} from 'lucide-react';
import { financialService } from '../services/financialService';

const GENERAL_LABEL = 'General / Org-wide';
const STORAGE_KEY = 'puyo_connect_financial_records_v1';
const API_ORIGIN = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/api\/?$/, '');

const CATEGORY_LABELS = {
  solicitation: 'Solicitation',
  donation: 'Donation',
  inbound: 'Inbound',
  purchase: 'Purchase (Expense)',
  outbound: 'Outbound (Expense)',
};

const PAYMENT_METHODS = [
  'Cash',
  'GCash',
  'Maya',
  'Bank Transfer',
  'Check',
  'In-Kind / Voucher',
];

const EXPENSE_UNITS = [
  'pcs',
  'box',
  'pack',
  'pax',
  'set',
  'bot',
  'kg',
  'ream',
  'lot',
  'trip',
];

const INBOUND_MONEY_UNITS = [
  'PHP',
  'solicitation',
  'donation',
  'pledge',
  'remittance',
  'cash_batch',
  'voucher',
];

const inputStyle = {
  padding: '8px 10px',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  fontSize: '0.82rem',
  background: '#ffffff',
};

const cardCompactStyle = {
  padding: '16px',
};

const ledgerScrollBoxStyle = {
  maxHeight: '340px',
  overflowY: 'auto',
  padding: '16px',
  borderRadius: '12px',
  border: '1px solid #e2e8f0',
  background: '#f8fafc',
};

function computeLineTotal(qtyRaw, unitPriceRaw) {
  const q = Number(qtyRaw);
  const p = Number(unitPriceRaw);
  const validQty = Number.isFinite(q) && q > 0 ? q : 0;
  const validPrice = Number.isFinite(p) && p >= 0 ? p : 0;
  return Number((validQty * validPrice).toFixed(2));
}

function getRowFinalAmount(row) {
  const qty = Number(row.quantity) > 0 ? Number(row.quantity) : 1;
  const unitPrice = Number(row.unit_price);
  if (Number.isFinite(unitPrice) && unitPrice > 0) {
    return Number((qty * unitPrice).toFixed(2));
  }
  const amt = Number(row.amount);
  return Number.isFinite(amt) && amt > 0 ? Number(amt.toFixed(2)) : 0;
}

function createExpenseRow() {
  return {
    uid: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    entry_category: 'purchase',
    description: '',
    quantity: '1',
    unit: 'pcs',
    unit_price: '',
    amount: '',
    party_name: '',
    reference_no: '',
    payment_method: 'Cash',
    notes: '',
    evidenceFile: null,
  };
}

function createInboundRow() {
  return {
    uid: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    entry_category: 'solicitation',
    description: '',
    quantity: '1',
    unit: 'PHP',
    unit_price: '',
    amount: '',
    party_name: '',
    reference_no: '',
    payment_method: 'Cash',
    notes: '',
    evidenceFile: null,
  };
}

function formatPeso(val) {
  const num = Number(val) || 0;
  return `₱${num.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatQtyUnit(qty, unit, fallbackUnit = 'pcs') {
  const q = Number(qty);
  const cleanQty = Number.isFinite(q) && q > 0 ? q : 1;
  const cleanUnit = String(unit || fallbackUnit).trim() || fallbackUnit;
  return `${cleanQty} ${cleanUnit}`;
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function csvCell(value) {
  const clean = String(value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
  return `"${clean.replace(/"/g, '""')}"`;
}

function resolveEvidenceUrl(evidencePath) {
  if (!evidencePath) return '';
  if (/^(https?:\/\/|data:|blob:)/i.test(evidencePath)) return evidencePath;
  const normalized = evidencePath.startsWith('/') ? evidencePath : `/${evidencePath}`;
  return `${API_ORIGIN}${normalized}`;
}

function computeTotalsFromRows(rows) {
  let totalIncome = 0;
  let totalOutcome = 0;

  for (const r of rows) {
    const amt = Number(r.amount) || 0;
    const flow = String(r.flow_type || '').toLowerCase().trim();
    if (flow === 'income') {
      totalIncome += amt;
    } else if (flow === 'outcome') {
      totalOutcome += amt;
    }
  }

  const net = Number((totalIncome - totalOutcome).toFixed(2));
  return {
    totalFunds: net,
    totalIncome: Number(totalIncome.toFixed(2)),
    totalOutcome: Number(totalOutcome.toFixed(2)),
    overallNet: net,
  };
}

function readLocalRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalRecords(rows) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // Ignore storage quota errors
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    if (!file) return resolve('');
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function EvidenceUploadButton({ file, onSelect, label = 'Upload Evidence' }) {
  const inputRef = useRef(null);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          onSelect(e.target.files?.[0] || null);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 11px',
          borderRadius: '9px',
          border: file ? '1px solid #059669' : '1px solid #2563eb',
          background: file ? '#ecfdf5' : '#eff6ff',
          color: file ? '#065f46' : '#1d4ed8',
          fontWeight: 700,
          fontSize: '0.75rem',
          cursor: 'pointer',
        }}
      >
        <Upload size={13} />
        {file ? 'Change Evidence' : label}
      </button>

      {file ? (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.73rem',
            fontWeight: 600,
            color: '#065f46',
            background: '#d1fae5',
            padding: '3px 8px',
            borderRadius: '999px',
            maxWidth: '210px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={file.name}
        >
          <ImageIcon size={12} />
          {file.name}
          <button
            type="button"
            onClick={() => onSelect(null)}
            title="Remove selected image"
            style={{
              border: 'none',
              background: 'transparent',
              color: '#065f46',
              cursor: 'pointer',
              padding: 0,
              display: 'inline-flex',
            }}
          >
            <X size={12} />
          </button>
        </span>
      ) : (
        <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Optional photo</span>
      )}
    </div>
  );
}

export default function FinancialManager() {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    totalFunds: 0,
    totalIncome: 0,
    totalOutcome: 0,
    overallNet: 0,
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [previewEvidenceUrl, setPreviewEvidenceUrl] = useState('');

  const [expenseHeader, setExpenseHeader] = useState({
    fund_scope: 'project',
    project_name: '',
    entry_date: todayStr,
    recorded_by: '',
  });
  const [expenseRows, setExpenseRows] = useState([createExpenseRow()]);

  const [inboundHeader, setInboundHeader] = useState({
    fund_scope: 'project',
    project_name: '',
    entry_date: todayStr,
    recorded_by: '',
  });
  const [inboundRows, setInboundRows] = useState([createInboundRow()]);

  const [editingRecord, setEditingRecord] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [selectedScopeTarget, setSelectedScopeTarget] = useState('');
  const [flowFilter, setFlowFilter] = useState('all');

  const applyRecordsState = (rows, apiSummary) => {
    setRecords(rows);
    setSummary(apiSummary || computeTotalsFromRows(rows));
  };

  const loadFinancials = async () => {
    setLoading(true);
    try {
      const data = await financialService.getOverview();
      const rows = data.records || [];
      writeLocalRecords(rows);
      applyRecordsState(rows, data.summary);
    } catch {
      const localRows = readLocalRecords();
      applyRecordsState(localRows, null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinancials();
  }, []);

  const updateRowWithAutoCalc = (setter, uid, field, val) => {
    setter((prev) =>
      prev.map((row) => {
        if (row.uid !== uid) return row;
        const next = { ...row, [field]: val };
        if (field === 'quantity' || field === 'unit_price') {
          const nextQty = field === 'quantity' ? val : next.quantity;
          const nextPrice = field === 'unit_price' ? val : next.unit_price;
          if (String(nextPrice).trim() !== '') {
            const total = computeLineTotal(nextQty, nextPrice);
            next.amount = total > 0 ? String(total) : '';
          }
        }
        return next;
      })
    );
  };

  const updateExpenseRow = (uid, field, val) => {
    updateRowWithAutoCalc(setExpenseRows, uid, field, val);
  };

  const removeExpenseRow = (uid) => {
    setExpenseRows((prev) => (prev.length > 1 ? prev.filter((row) => row.uid !== uid) : prev));
  };

  const updateInboundRow = (uid, field, val) => {
    updateRowWithAutoCalc(setInboundRows, uid, field, val);
  };

  const removeInboundRow = (uid) => {
    setInboundRows((prev) => (prev.length > 1 ? prev.filter((row) => row.uid !== uid) : prev));
  };

  const saveBatchWithFallback = async (payload, rawRows, defaultUnit) => {
    try {
      const res = await financialService.createBatch(payload);
      await loadFinancials();
      return res.message;
    } catch (err) {
      if (rawRows.some((row) => row.evidenceFile)) {
        throw err;
      }

      const existing = readLocalRecords();
      const baseId = existing.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0);
      const created = await Promise.all(
        rawRows.map(async (r, i) => {
          const previewData = r.evidenceFile ? await fileToDataUrl(r.evidenceFile) : '';
          return {
            id: baseId + i + 1,
            fund_scope: payload.fund_scope,
            project_name: payload.project_name,
            flow_type: payload.flow_type,
            entry_category: r.entry_category,
            description: r.description,
            quantity: Number(r.quantity) > 0 ? Number(r.quantity) : 1,
            unit: String(r.unit || defaultUnit).trim() || defaultUnit,
            party_name: r.party_name || '',
            reference_no: r.reference_no || '',
            payment_method: r.payment_method || 'Cash',
            amount: getRowFinalAmount(r),
            entry_date: payload.entry_date,
            recorded_by: payload.recorded_by,
            notes: r.notes || '',
            evidence_path: previewData,
          };
        })
      );
      const nextRows = [...created, ...existing];
      writeLocalRecords(nextRows);
      applyRecordsState(nextRows, null);
      return `Saved ${created.length} item(s) locally under ${payload.project_name}.`;
    }
  };

  const handleSaveExpenseBatch = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const isGeneral = expenseHeader.fund_scope === 'general';
    const projName = isGeneral ? GENERAL_LABEL : expenseHeader.project_name.trim();

    if (!isGeneral && !projName) {
      setFeedback({ type: 'error', text: 'Enter a project name or switch scope to General.' });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fund_scope: isGeneral ? 'general' : 'project',
        project_name: projName,
        flow_type: 'outcome',
        entry_date: expenseHeader.entry_date,
        recorded_by: expenseHeader.recorded_by,
        items: expenseRows.map((r) => ({
          entry_category: r.entry_category,
          description: r.description,
          quantity: Number(r.quantity) > 0 ? Number(r.quantity) : 1,
          unit: String(r.unit || 'pcs').trim() || 'pcs',
          amount: getRowFinalAmount(r),
          party_name: r.party_name,
          reference_no: r.reference_no,
          payment_method: r.payment_method,
          notes: r.notes,
          evidenceFile: r.evidenceFile || null,
        })),
      };

      const msg = await saveBatchWithFallback(payload, expenseRows, 'pcs');
      setFeedback({
        type: 'success',
        text: msg || `Liquidated ${expenseRows.length} expense item(s) under ${projName}.`,
      });
      setExpenseRows([createExpenseRow()]);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveInboundBatch = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const isGeneral = inboundHeader.fund_scope === 'general';
    const projName = isGeneral ? GENERAL_LABEL : inboundHeader.project_name.trim();

    if (!isGeneral && !projName) {
      setFeedback({
        type: 'error',
        text: 'Enter a project name or choose General for org-wide inbound funds.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fund_scope: isGeneral ? 'general' : 'project',
        project_name: projName,
        flow_type: 'income',
        entry_date: inboundHeader.entry_date,
        recorded_by: inboundHeader.recorded_by,
        items: inboundRows.map((r) => ({
          entry_category: r.entry_category,
          description: r.description,
          quantity: Number(r.quantity) > 0 ? Number(r.quantity) : 1,
          unit: String(r.unit || 'PHP').trim() || 'PHP',
          amount: getRowFinalAmount(r),
          party_name: r.party_name,
          reference_no: r.reference_no,
          payment_method: r.payment_method,
          notes: r.notes,
          evidenceFile: r.evidenceFile || null,
        })),
      };

      const msg = await saveBatchWithFallback(payload, inboundRows, 'PHP');
      setFeedback({
        type: 'success',
        text: msg || `Recorded ${inboundRows.length} inbound item(s) under ${projName}.`,
      });
      setInboundRows([createInboundRow()]);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (record) => {
    const isGen =
      record.fund_scope === 'general' ||
      !record.project_name ||
      record.project_name === GENERAL_LABEL;
    const flow = record.flow_type || 'outcome';
    const qtyVal = record.quantity ? Number(record.quantity) : 1;
    const amtVal = Number(record.amount) || 0;
    const derivedUnitPrice = qtyVal > 0 && amtVal > 0 ? Number((amtVal / qtyVal).toFixed(2)) : '';

    setEditingRecord({
      id: record.id,
      fund_scope: isGen ? 'general' : 'project',
      project_name: isGen ? '' : record.project_name,
      flow_type: flow,
      entry_category: record.entry_category || (flow === 'income' ? 'solicitation' : 'purchase'),
      description: record.description || '',
      quantity: String(qtyVal),
      unit: record.unit || (flow === 'income' ? 'PHP' : 'pcs'),
      unit_price: derivedUnitPrice ? String(derivedUnitPrice) : '',
      amount: amtVal ? String(amtVal) : '',
      party_name: record.party_name || '',
      reference_no: record.reference_no || '',
      payment_method: record.payment_method || 'Cash',
      entry_date: String(record.entry_date || todayStr).slice(0, 10),
      recorded_by: record.recorded_by || '',
      notes: record.notes || '',
      evidence_path: record.evidence_path || '',
      remove_evidence: false,
      evidenceFile: null,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingRecord) return;
    setFeedback(null);

    const isGeneral = editingRecord.fund_scope === 'general';
    const projName = isGeneral ? GENERAL_LABEL : editingRecord.project_name.trim();

    if (!isGeneral && !projName) {
      setFeedback({ type: 'error', text: 'Enter a project name or switch scope to General.' });
      return;
    }

    const defaultUnit = editingRecord.flow_type === 'income' ? 'PHP' : 'pcs';
    const cleanPayload = {
      fund_scope: isGeneral ? 'general' : 'project',
      project_name: projName,
      flow_type: editingRecord.flow_type,
      entry_category: editingRecord.entry_category,
      description: editingRecord.description,
      quantity: Number(editingRecord.quantity) > 0 ? Number(editingRecord.quantity) : 1,
      unit: String(editingRecord.unit || defaultUnit).trim() || defaultUnit,
      amount: getRowFinalAmount(editingRecord),
      party_name: editingRecord.party_name,
      reference_no: editingRecord.reference_no,
      payment_method: editingRecord.payment_method,
      entry_date: editingRecord.entry_date,
      recorded_by: editingRecord.recorded_by,
      notes: editingRecord.notes,
      remove_evidence: editingRecord.remove_evidence,
      evidenceFile: editingRecord.evidenceFile || null,
    };

    setSavingEdit(true);
    try {
      await financialService.updateRecord(editingRecord.id, cleanPayload);
      setFeedback({ type: 'success', text: `Updated record #${editingRecord.id}.` });
      setEditingRecord(null);
      await loadFinancials();
    } catch (err) {
      if (editingRecord.evidenceFile) {
        setFeedback({
          type: 'error',
          text: err?.message || 'Failed to upload financial evidence.',
        });
        return;
      }

      const nextEv = editingRecord.evidenceFile
        ? await fileToDataUrl(editingRecord.evidenceFile)
        : editingRecord.remove_evidence
          ? ''
          : editingRecord.evidence_path;
      const updated = records.map((r) =>
        r.id === editingRecord.id
          ? {
              ...r,
              ...cleanPayload,
              evidence_path: nextEv,
            }
          : r
      );
      writeLocalRecords(updated);
      applyRecordsState(updated, null);
      setFeedback({ type: 'success', text: `Updated record #${editingRecord.id} locally.` });
      setEditingRecord(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteRecord = async (id, desc) => {
    setFeedback(null);
    try {
      await financialService.deleteRecord(id);
      setFeedback({ type: 'success', text: `Deleted "${desc}".` });
      await loadFinancials();
    } catch {
      const remaining = records.filter((r) => r.id !== id);
      writeLocalRecords(remaining);
      applyRecordsState(remaining, null);
      setFeedback({ type: 'success', text: `Deleted "${desc}" locally.` });
    }
  };

  const knownProjects = useMemo(() => {
    const names = records
      .filter(
        (r) => r.fund_scope === 'project' && r.project_name && r.project_name !== GENERAL_LABEL
      )
      .map((r) => r.project_name.trim());
    return Array.from(new Set(names));
  }, [records]);

  const reportTargets = useMemo(() => {
    const list = [];
    if (records.some((r) => r.fund_scope === 'general' || r.project_name === GENERAL_LABEL)) {
      list.push(GENERAL_LABEL);
    }
    for (const p of knownProjects) {
      if (!list.includes(p)) list.push(p);
    }
    return list;
  }, [records, knownProjects]);

  const targetRows = useMemo(() => {
    if (!selectedScopeTarget) return [];
    return records.filter((r) => {
      const targetMatch =
        selectedScopeTarget === GENERAL_LABEL
          ? r.fund_scope === 'general' || r.project_name === GENERAL_LABEL
          : (r.project_name || '').trim() === selectedScopeTarget;
      const flowMatch = flowFilter === 'all' || r.flow_type === flowFilter;
      return targetMatch && flowMatch;
    });
  }, [records, selectedScopeTarget, flowFilter]);

  const targetTotals = useMemo(() => {
    let income = 0;
    let outcome = 0;
    for (const r of targetRows) {
      const amt = Number(r.amount) || 0;
      if (r.flow_type === 'income') income += amt;
      if (r.flow_type === 'outcome') outcome += amt;
    }
    return { income, outcome, net: income - outcome };
  }, [targetRows]);

  const expenseBatchTotal = useMemo(
    () => expenseRows.reduce((sum, r) => sum + getRowFinalAmount(r), 0),
    [expenseRows]
  );

  const inboundBatchTotal = useMemo(
    () => inboundRows.reduce((sum, r) => sum + getRowFinalAmount(r), 0),
    [inboundRows]
  );

  const buildGeneralLiquidationText = () => {
    return [
      `PUYO CONNECT — GENERAL FINANCIAL LIQUIDATION (${todayStr})`,
      `• Available Funds: ${formatPeso(summary.totalFunds)}`,
      `• Total Income: ${formatPeso(summary.totalIncome)}`,
      `• Total Expenses / Outcome: ${formatPeso(summary.totalOutcome)}`,
      `• Overall Org Net: ${formatPeso(summary.overallNet)}`,
      `• Total Entries: ${records.length}`,
    ].join('\n');
  };

  const handleShareGeneralLiquidation = async () => {
    const text = buildGeneralLiquidationText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setFeedback({
          type: 'success',
          text: 'General liquidation copied to clipboard — ready to share.',
        });
      }
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: 'PUYO General Financial Liquidation',
          text,
        });
      }
    } catch {
      // Clipboard feedback remains visible
    }
  };

  const handleDownloadTargetCsv = () => {
    if (!selectedScopeTarget) {
      setFeedback({ type: 'error', text: 'Select a project or General scope to export CSV.' });
      return;
    }

    const lines = [
      [csvCell('POTRERO UNITED YOUTH ORGANIZATION (PUYO CONNECT)')].join(','),
      [csvCell('OFFICIAL FINANCIAL LIQUIDATION STATEMENT (CSV)')].join(','),
      [
        csvCell('Scope / Project'),
        csvCell(selectedScopeTarget),
        csvCell('Generated Date'),
        csvCell(todayStr),
      ].join(','),
      [
        csvCell('Flow Filter'),
        csvCell(flowFilter.toUpperCase()),
        csvCell('Total Entries'),
        csvCell(targetRows.length),
      ].join(','),
      [
        csvCell('Total Income (PHP)'),
        csvCell(targetTotals.income.toFixed(2)),
        csvCell('Total Expenses (PHP)'),
        csvCell(targetTotals.outcome.toFixed(2)),
        csvCell('Net Balance (PHP)'),
        csvCell(targetTotals.net.toFixed(2)),
      ].join(','),
      '',
      [
        'Item #',
        'Date',
        'Project / Fund Scope',
        'Flow Type',
        'Category',
        'Qty',
        'Unit',
        'Ref / OR #',
        'Payment Method',
        'Particulars / Description',
        'Donor / Payee / Party',
        'Amount (PHP)',
        'Financial Officer',
        'Evidence',
        'Audit Notes',
      ]
        .map(csvCell)
        .join(','),
    ];

    targetRows.forEach((r, idx) => {
      const isInc = r.flow_type === 'income';
      const signed = isInc
        ? Math.abs(Number(r.amount) || 0)
        : -Math.abs(Number(r.amount) || 0);

      lines.push(
        [
          idx + 1,
          String(r.entry_date || '').slice(0, 10),
          r.project_name,
          isInc ? 'INCOME' : 'EXPENSE',
          CATEGORY_LABELS[r.entry_category] || r.entry_category,
          Number(r.quantity) > 0 ? Number(r.quantity) : 1,
          r.unit || (isInc ? 'PHP' : 'pcs'),
          r.reference_no || '—',
          r.payment_method || 'Cash',
          r.description,
          r.party_name || '—',
          signed.toFixed(2),
          r.recorded_by,
          r.evidence_path ? 'Attached' : 'None',
          r.notes || '',
        ]
          .map(csvCell)
          .join(',')
      );
    });

    const slug = selectedScopeTarget
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `puyo-liquidation-${slug}-${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportStyledPdf = () => {
    const scopeLabel = selectedScopeTarget || 'All Projects & General (Organization-wide)';
    const rowsToPrint = selectedScopeTarget ? targetRows : records;
    const reportTotals = computeTotalsFromRows(rowsToPrint);
    const totalsToPrint = selectedScopeTarget
      ? targetTotals
      : {
          income: reportTotals.totalIncome,
          outcome: reportTotals.totalOutcome,
          net: reportTotals.overallNet,
        };

    const win = window.open('', '_blank', 'width=1024,height=760');
    if (!win) {
      setFeedback({
        type: 'error',
        text: 'Pop-up blocked. Allow pop-ups to open the formatted PDF report.',
      });
      return;
    }

    const tableRowsHtml = rowsToPrint
      .map((r, i) => {
        const isInc = r.flow_type === 'income';
        const badgeColor = isInc ? '#065f46' : '#9a3412';
        const badgeBg = isInc ? '#d1fae5' : '#ffedd5';
        const amtFormatted = `${isInc ? '+' : '-'}${formatPeso(r.amount)}`;
        const qtyUnitStr = formatQtyUnit(r.quantity, r.unit, isInc ? 'PHP' : 'pcs');
        const notesAndParty = [
          r.party_name ? `Party: ${r.party_name}` : '',
          r.notes ? `Note: ${r.notes}` : '',
        ]
          .filter(Boolean)
          .join(' • ');

        return `
          <tr>
            <td class="center">${i + 1}</td>
            <td class="center">${escapeHtml(String(r.entry_date || '').slice(0, 10))}</td>
            <td class="center"><span class="pill" style="background:${badgeBg};color:${badgeColor};">${escapeHtml(
              CATEGORY_LABELS[r.entry_category] || r.entry_category
            )}</span></td>
            <td class="center">${escapeHtml(r.reference_no || '—')}</td>
            <td class="center">${escapeHtml(r.payment_method || 'Cash')}</td>
            <td class="justify">
              <div class="desc-title">${escapeHtml(r.description)}</div>
              <div class="desc-sub">${escapeHtml(r.project_name)}${
                notesAndParty ? ` — ${escapeHtml(notesAndParty)}` : ''
              }</div>
            </td>
            <td class="center"><strong>${escapeHtml(qtyUnitStr)}</strong></td>
            <td class="center">${escapeHtml(r.recorded_by)}</td>
            <td class="right ${isInc ? 'inc-text' : 'exp-text'}"><strong>${escapeHtml(
              amtFormatted
            )}</strong></td>
          </tr>
        `;
      })
      .join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>PUYO Connect Financial Liquidation Report</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #f1f5f9;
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
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.12);
      border: 1px solid #cbd5e1;
    }
    .banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #047857 100%);
      color: #ffffff;
      padding: 22px 26px;
      text-align: center;
    }
    .banner-org {
      font-size: 11px;
      letter-spacing: 2px;
      text-transform: uppercase;
      opacity: 0.9;
      font-weight: 700;
    }
    .banner-title {
      font-size: 22px;
      font-weight: 800;
      margin: 6px 0 4px;
    }
    .banner-meta {
      font-size: 12px;
      opacity: 0.92;
    }
    .toolbar {
      display: flex;
      justify-content: center;
      gap: 10px;
      padding: 12px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
    }
    .print-btn {
      background: #1d4ed8;
      color: #fff;
      border: none;
      padding: 8px 18px;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
      font-size: 13px;
    }
    .body-pad { padding: 20px 24px 26px; }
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
    .stat.inc { background: #ecfdf5; border-color: #6ee7b7; }
    .stat.exp { background: #fff7ed; border-color: #fdba74; }
    .stat.net { background: #eff6ff; border-color: #93c5fd; }
    .stat-lbl { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #475569; }
    .stat-val { font-size: 18px; font-weight: 800; margin-top: 4px; }
    .inc .stat-val { color: #047857; }
    .exp .stat-val { color: #c2410c; }
    .net .stat-val { color: #1d4ed8; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    thead th {
      background: #1e293b;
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
    tbody tr:nth-child(even) { background: #f8fafc; }
    .center { text-align: center; }
    .right { text-align: right; }
    .justify { text-align: justify; }
    .inc-text { color: #047857; }
    .exp-text { color: #c2410c; }
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 700;
    }
    .desc-title { font-weight: 700; color: #0f172a; }
    .desc-sub { font-size: 11px; color: #475569; margin-top: 2px; }
    .sign-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 48px;
      max-width: 760px;
      margin: 34px auto 0;
      text-align: center;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .sign-line {
      width: 78%;
      margin: 24px auto 8px;
      border-top: 1px solid #475569;
    }
    .sign-grid strong { display: block; font-size: 12px; }
    .sign-role { margin-top: 3px; color: #475569; font-size: 11px; }
    .footer-note {
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px dashed #cbd5e1;
      text-align: center;
      font-size: 11.5px;
      color: #475569;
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
      <div class="banner-org">Potrero United Youth Organization • PUYO Connect</div>
      <div class="banner-title">Financial Liquidation &amp; Fund Statement</div>
      <div class="banner-meta">
        Scope: <strong>${escapeHtml(scopeLabel)}</strong> &nbsp;|&nbsp;
        Filter: <strong>${escapeHtml(flowFilter.toUpperCase())}</strong> &nbsp;|&nbsp;
        Date: <strong>${escapeHtml(todayStr)}</strong>
      </div>
    </div>
    <div class="toolbar">
      <button class="print-btn" onclick="window.print()">Save as PDF / Print Report</button>
    </div>
    <div class="body-pad">
      <div class="cards">
        <div class="stat inc">
          <div class="stat-lbl">Total Income / Funds In</div>
          <div class="stat-val">${escapeHtml(formatPeso(totalsToPrint.income))}</div>
        </div>
        <div class="stat exp">
          <div class="stat-lbl">Total Expenses / Liquidation Out</div>
          <div class="stat-val">${escapeHtml(formatPeso(totalsToPrint.outcome))}</div>
        </div>
        <div class="stat net">
          <div class="stat-lbl">Net Balance</div>
          <div class="stat-val">${escapeHtml(formatPeso(totalsToPrint.net))}</div>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Date</th>
            <th>Category</th>
            <th>Ref / OR #</th>
            <th>Method</th>
            <th>Particulars &amp; Details</th>
            <th>Qty &amp; Unit</th>
            <th>Officer</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${
            tableRowsHtml ||
            '<tr><td colspan="9" class="center">No financial records found for this selection.</td></tr>'
          }
        </tbody>
      </table>
      <div class="sign-grid">
        <div>
          <div class="sign-line"></div>
          <strong>Prepared By</strong>
          <div class="sign-role">PUYO Financial Officer</div>
        </div>
        <div>
          <div class="sign-line"></div>
          <strong>Verified &amp; Approved By</strong>
          <div class="sign-role">Executive Director</div>
        </div>
      </div>
      <div class="footer-note">
        Generated via PUYO Connect Financial Ledger on ${escapeHtml(
          todayStr
        )} — Use "Save as PDF" in the print dialog to keep a formatted PDF copy.
      </div>
    </div>
  </div>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {feedback && (
        <div
          className="puyo-card"
          style={{
            padding: '12px 16px',
            borderLeft: `4px solid ${feedback.type === 'error' ? '#dc2626' : '#059669'}`,
            color: feedback.type === 'error' ? '#991b1b' : '#065f46',
            fontWeight: 700,
            fontSize: '0.84rem',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* 1. OVERALL ORG SUMMARY & EXPORT ACTIONS */}
      <section className="puyo-card" style={cardCompactStyle}>
        <div className="puyo-section-head" style={{ marginBottom: '12px' }}>
          <div>
            <h2 className="puyo-section-title">Financial Overview &amp; General Liquidation</h2>
            <p className="puyo-section-sub">
              Organization funds, total income, total expenses/outcome, and overall net
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button type="button" className="puyo-btn-primary" onClick={handleExportStyledPdf}>
              <FileText size={15} /> Export Styled PDF
            </button>
            <button
              type="button"
              className="puyo-btn-secondary"
              onClick={handleShareGeneralLiquidation}
            >
              <Share2 size={15} /> Share Summary
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '10px',
          }}
        >
          <div
            style={{
              padding: '12px',
              borderRadius: '12px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.76rem',
                color: '#475569',
                fontWeight: 700,
              }}
            >
              <Wallet size={14} /> AVAILABLE FUNDS
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: '4px' }}>
              {formatPeso(summary.totalFunds)}
            </div>
          </div>

          <div
            style={{
              padding: '12px',
              borderRadius: '12px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.76rem',
                color: '#047857',
                fontWeight: 700,
              }}
            >
              <TrendingUp size={14} /> TOTAL INCOME
            </div>
            <div
              style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#065f46',
                marginTop: '4px',
              }}
            >
              {formatPeso(summary.totalIncome)}
            </div>
          </div>

          <div
            style={{
              padding: '12px',
              borderRadius: '12px',
              background: '#fff7ed',
              border: '1px solid #fed7aa',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.76rem',
                color: '#c2410c',
                fontWeight: 700,
              }}
            >
              <TrendingDown size={14} /> TOTAL EXPENSES / OUTCOME
            </div>
            <div
              style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#9a3412',
                marginTop: '4px',
              }}
            >
              {formatPeso(summary.totalOutcome)}
            </div>
          </div>

          <div
            style={{
              padding: '12px',
              borderRadius: '12px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.76rem',
                color: '#1d4ed8',
                fontWeight: 700,
              }}
            >
              <Scale size={14} /> OVERALL NET
            </div>
            <div
              style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: summary.overallNet >= 0 ? '#1e3a8a' : '#b91c1c',
                marginTop: '4px',
              }}
            >
              {formatPeso(summary.overallNet)}
            </div>
          </div>
        </div>
      </section>

      {/* 2. MULTI-ITEM EXPENSE LIQUIDATION & INBOUND TEMPLATES */}
      <section className="puyo-grid-2" style={{ gap: '16px', alignItems: 'start' }}>
        {/* Expense Liquidation Template */}
        <form className="puyo-card" style={cardCompactStyle} onSubmit={handleSaveExpenseBatch}>
          <div className="puyo-section-head" style={{ marginBottom: '10px' }}>
            <div>
              <h3
                className="puyo-section-title"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Receipt size={17} /> Expense Liquidation Template
              </h3>
              <p className="puyo-section-sub">
                Enter quantity &amp; unit price to auto-multiply total, with OR/ref # &amp; evidence
              </p>
            </div>
            <button
              type="button"
              className="puyo-btn-secondary"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={() => setExpenseRows((prev) => [...prev, createExpenseRow()])}
            >
              <Plus size={14} /> Add Row
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.3fr', gap: '8px' }}>
              <select
                value={expenseHeader.fund_scope}
                onChange={(e) => setExpenseHeader({ ...expenseHeader, fund_scope: e.target.value })}
                aria-label="Expense scope"
                style={inputStyle}
              >
                <option value="project">Per Project</option>
                <option value="general">General / Org-wide</option>
              </select>

              <input
                type="text"
                list="puyo-known-projects"
                disabled={expenseHeader.fund_scope === 'general'}
                required={expenseHeader.fund_scope === 'project'}
                placeholder={
                  expenseHeader.fund_scope === 'general'
                    ? GENERAL_LABEL
                    : 'Project Name (e.g., Project Turo)'
                }
                value={
                  expenseHeader.fund_scope === 'general'
                    ? GENERAL_LABEL
                    : expenseHeader.project_name
                }
                onChange={(e) =>
                  setExpenseHeader({ ...expenseHeader, project_name: e.target.value })
                }
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input
                type="date"
                required
                value={expenseHeader.entry_date}
                onChange={(e) =>
                  setExpenseHeader({ ...expenseHeader, entry_date: e.target.value })
                }
                style={inputStyle}
              />
              <input
                type="text"
                required
                placeholder="Financial Officer / Liquidated By"
                value={expenseHeader.recorded_by}
                onChange={(e) =>
                  setExpenseHeader({ ...expenseHeader, recorded_by: e.target.value })
                }
                style={inputStyle}
              />
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                maxHeight: '300px',
                overflowY: 'auto',
                padding: '4px',
              }}
            >
              {expenseRows.map((row, idx) => {
                const lineTotal = getRowFinalAmount(row);
                return (
                  <div
                    key={row.uid}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: '#475569',
                      }}
                    >
                      <span>
                        Expense Item #{idx + 1} •{' '}
                        <strong>{formatQtyUnit(row.quantity, row.unit, 'pcs')}</strong> • Total:{' '}
                        <strong style={{ color: '#c2410c' }}>{formatPeso(lineTotal)}</strong>
                      </span>
                      {expenseRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeExpenseRow(row.uid)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#dc2626',
                            cursor: 'pointer',
                            padding: 2,
                          }}
                          title="Remove row"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: '6px' }}>
                      <select
                        value={row.entry_category}
                        onChange={(e) =>
                          updateExpenseRow(row.uid, 'entry_category', e.target.value)
                        }
                        style={inputStyle}
                      >
                        <option value="purchase">Purchase</option>
                        <option value="outbound">Outbound Expense</option>
                      </select>

                      <input
                        type="text"
                        required
                        placeholder="Item / product / service description"
                        value={row.description}
                        onChange={(e) =>
                          updateExpenseRow(row.uid, 'description', e.target.value)
                        }
                        style={inputStyle}
                      />
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '0.75fr 0.85fr 1fr 1fr',
                        gap: '6px',
                      }}
                    >
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        placeholder="Qty"
                        value={row.quantity}
                        onChange={(e) => updateExpenseRow(row.uid, 'quantity', e.target.value)}
                        style={inputStyle}
                      />
                      <input
                        type="text"
                        list="puyo-expense-units"
                        required
                        placeholder="Unit (pcs)"
                        value={row.unit}
                        onChange={(e) => updateExpenseRow(row.uid, 'unit', e.target.value)}
                        style={inputStyle}
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Unit Price ₱"
                        value={row.unit_price}
                        onChange={(e) => updateExpenseRow(row.uid, 'unit_price', e.target.value)}
                        style={inputStyle}
                      />
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        placeholder="Total ₱"
                        value={row.amount}
                        onChange={(e) => updateExpenseRow(row.uid, 'amount', e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.9fr 1fr', gap: '6px' }}>
                      <input
                        type="text"
                        placeholder="Payee / Merchant / Supplier"
                        value={row.party_name}
                        onChange={(e) => updateExpenseRow(row.uid, 'party_name', e.target.value)}
                        style={inputStyle}
                      />
                      <input
                        type="text"
                        placeholder="OR / Voucher / Ref #"
                        value={row.reference_no}
                        onChange={(e) =>
                          updateExpenseRow(row.uid, 'reference_no', e.target.value)
                        }
                        style={inputStyle}
                      />
                      <select
                        value={row.payment_method}
                        onChange={(e) =>
                          updateExpenseRow(row.uid, 'payment_method', e.target.value)
                        }
                        style={inputStyle}
                      >
                        {PAYMENT_METHODS.map((pm) => (
                          <option key={pm} value={pm}>
                            {pm}
                          </option>
                        ))}
                      </select>
                    </div>

                    <input
                      type="text"
                      placeholder="Audit Notes (optional)"
                      value={row.notes}
                      onChange={(e) => updateExpenseRow(row.uid, 'notes', e.target.value)}
                      style={inputStyle}
                    />

                    <EvidenceUploadButton
                      file={row.evidenceFile}
                      onSelect={(f) => updateExpenseRow(row.uid, 'evidenceFile', f)}
                      label="Upload Receipt / Evidence"
                    />
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.82rem',
                fontWeight: 700,
                paddingTop: '2px',
              }}
            >
              <span>Items: {expenseRows.length}</span>
              <span style={{ color: '#c2410c' }}>
                Batch Expenses: {formatPeso(expenseBatchTotal)}
              </span>
            </div>

            <button type="submit" className="puyo-btn-primary" disabled={submitting}>
              <PlusCircle size={15} />{' '}
              {submitting
                ? 'Saving...'
                : `Liquidate ${expenseRows.length} Expense Item(s)`}
            </button>
          </div>
        </form>

        {/* Inbound Funds Template (Solicitation & Money Units) */}
        <form className="puyo-card" style={cardCompactStyle} onSubmit={handleSaveInboundBatch}>
          <div className="puyo-section-head" style={{ marginBottom: '10px' }}>
            <div>
              <h3
                className="puyo-section-title"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <HandCoins size={17} /> Inbound Template (Solicitation &amp; Money)
              </h3>
              <p className="puyo-section-sub">
                Record solicitations, donations, or inbound funds using money &amp; solicitation units
              </p>
            </div>
            <button
              type="button"
              className="puyo-btn-secondary"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={() => setInboundRows((prev) => [...prev, createInboundRow()])}
            >
              <Plus size={14} /> Add Row
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.3fr', gap: '8px' }}>
              <select
                value={inboundHeader.fund_scope}
                onChange={(e) => setInboundHeader({ ...inboundHeader, fund_scope: e.target.value })}
                aria-label="Inbound scope"
                style={inputStyle}
              >
                <option value="project">Per Project</option>
                <option value="general">General (Org-wide)</option>
              </select>

              <input
                type="text"
                list="puyo-known-projects"
                disabled={inboundHeader.fund_scope === 'general'}
                required={inboundHeader.fund_scope === 'project'}
                placeholder={
                  inboundHeader.fund_scope === 'general'
                    ? GENERAL_LABEL
                    : 'Project Name (e.g., Hydro Party)'
                }
                value={
                  inboundHeader.fund_scope === 'general'
                    ? GENERAL_LABEL
                    : inboundHeader.project_name
                }
                onChange={(e) =>
                  setInboundHeader({ ...inboundHeader, project_name: e.target.value })
                }
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input
                type="date"
                required
                value={inboundHeader.entry_date}
                onChange={(e) =>
                  setInboundHeader({ ...inboundHeader, entry_date: e.target.value })
                }
                style={inputStyle}
              />
              <input
                type="text"
                required
                placeholder="Financial Officer / Received By"
                value={inboundHeader.recorded_by}
                onChange={(e) =>
                  setInboundHeader({ ...inboundHeader, recorded_by: e.target.value })
                }
                style={inputStyle}
              />
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                maxHeight: '300px',
                overflowY: 'auto',
                padding: '4px',
              }}
            >
              {inboundRows.map((row, idx) => {
                const lineTotal = getRowFinalAmount(row);
                return (
                  <div
                    key={row.uid}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: '#475569',
                      }}
                    >
                      <span>
                        Inbound Item #{idx + 1} •{' '}
                        <strong>{formatQtyUnit(row.quantity, row.unit, 'PHP')}</strong> • Total:{' '}
                        <strong style={{ color: '#047857' }}>{formatPeso(lineTotal)}</strong>
                      </span>
                      {inboundRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeInboundRow(row.uid)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#dc2626',
                            cursor: 'pointer',
                            padding: 2,
                          }}
                          title="Remove row"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: '6px' }}>
                      <select
                        value={row.entry_category}
                        onChange={(e) =>
                          updateInboundRow(row.uid, 'entry_category', e.target.value)
                        }
                        style={inputStyle}
                      >
                        <option value="solicitation">Solicitation</option>
                        <option value="donation">Donation</option>
                        <option value="inbound">Inbound</option>
                      </select>

                      <input
                        type="text"
                        required
                        placeholder="Solicitation / fund source description"
                        value={row.description}
                        onChange={(e) =>
                          updateInboundRow(row.uid, 'description', e.target.value)
                        }
                        style={inputStyle}
                      />
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '0.75fr 1fr 1fr 1fr',
                        gap: '6px',
                      }}
                    >
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        placeholder="Count"
                        value={row.quantity}
                        onChange={(e) => updateInboundRow(row.uid, 'quantity', e.target.value)}
                        style={inputStyle}
                      />
                      <select
                        value={row.unit}
                        onChange={(e) => updateInboundRow(row.uid, 'unit', e.target.value)}
                        aria-label="Solicitation or money unit"
                        style={inputStyle}
                      >
                        {INBOUND_MONEY_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Value / Rate ₱"
                        value={row.unit_price}
                        onChange={(e) => updateInboundRow(row.uid, 'unit_price', e.target.value)}
                        style={inputStyle}
                      />
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        placeholder="Total ₱"
                        value={row.amount}
                        onChange={(e) => updateInboundRow(row.uid, 'amount', e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.9fr 1fr', gap: '6px' }}>
                      <input
                        type="text"
                        placeholder="Donor / Sponsor / Solicitor"
                        value={row.party_name}
                        onChange={(e) => updateInboundRow(row.uid, 'party_name', e.target.value)}
                        style={inputStyle}
                      />
                      <input
                        type="text"
                        placeholder="Receipt / Ref #"
                        value={row.reference_no}
                        onChange={(e) =>
                          updateInboundRow(row.uid, 'reference_no', e.target.value)
                        }
                        style={inputStyle}
                      />
                      <select
                        value={row.payment_method}
                        onChange={(e) =>
                          updateInboundRow(row.uid, 'payment_method', e.target.value)
                        }
                        style={inputStyle}
                      >
                        {PAYMENT_METHODS.map((pm) => (
                          <option key={pm} value={pm}>
                            {pm}
                          </option>
                        ))}
                      </select>
                    </div>

                    <input
                      type="text"
                      placeholder="Remarks / Notes (optional)"
                      value={row.notes}
                      onChange={(e) => updateInboundRow(row.uid, 'notes', e.target.value)}
                      style={inputStyle}
                    />

                    <EvidenceUploadButton
                      file={row.evidenceFile}
                      onSelect={(f) => updateInboundRow(row.uid, 'evidenceFile', f)}
                      label="Upload Proof / Evidence"
                    />
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.82rem',
                fontWeight: 700,
                paddingTop: '2px',
              }}
            >
              <span>Items: {inboundRows.length}</span>
              <span style={{ color: '#047857' }}>
                Batch Income: {formatPeso(inboundBatchTotal)}
              </span>
            </div>

            <button type="submit" className="puyo-btn-primary" disabled={submitting}>
              <PlusCircle size={15} />{' '}
              {submitting ? 'Saving...' : `Save ${inboundRows.length} Inbound Item(s)`}
            </button>
          </div>
        </form>

        <datalist id="puyo-known-projects">
          {knownProjects.map((proj) => (
            <option key={proj} value={proj} />
          ))}
        </datalist>

        <datalist id="puyo-expense-units">
          {EXPENSE_UNITS.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </section>

      {/* 3. PER-PROJECT / GENERAL CSV & PDF REPORT EXPORT */}
      <section className="puyo-card" style={cardCompactStyle}>
        <div className="puyo-section-head" style={{ marginBottom: '10px' }}>
          <div>
            <h3 className="puyo-section-title">Per-Project / General Report Export (CSV &amp; PDF)</h3>
            <p className="puyo-section-sub">
              Export formatted CSV or open a color-coded, centered &amp; justified PDF statement
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="puyo-btn-secondary"
              onClick={handleExportStyledPdf}
            >
              <FileText size={15} /> Formatted PDF
            </button>
            <button
              type="button"
              className="puyo-btn-primary"
              disabled={!selectedScopeTarget}
              style={{
                opacity: selectedScopeTarget ? 1 : 0.5,
                cursor: selectedScopeTarget ? 'pointer' : 'not-allowed',
              }}
              onClick={handleDownloadTargetCsv}
            >
              <FileSpreadsheet size={15} /> Download CSV
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.4fr 1fr',
            gap: '8px',
            marginBottom: '10px',
          }}
        >
          <select
            value={selectedScopeTarget}
            onChange={(e) => setSelectedScopeTarget(e.target.value)}
            aria-label="Choose project or general"
            style={inputStyle}
          >
            <option value="">-- Choose Project or General --</option>
            {reportTargets.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={flowFilter}
            onChange={(e) => setFlowFilter(e.target.value)}
            aria-label="Filter report flow"
            style={inputStyle}
          >
            <option value="all">All (Income &amp; Expenses)</option>
            <option value="income">Income Only</option>
            <option value="outcome">Expenses Only</option>
          </select>
        </div>

        {!selectedScopeTarget ? (
          <div
            style={{
              maxHeight: '140px',
              overflowY: 'auto',
              padding: '14px',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#64748b',
              fontSize: '0.82rem',
            }}
          >
            Select a project or General above to preview totals and download CSV, or click Formatted PDF anytime.
          </div>
        ) : (
          <div
            style={{
              maxHeight: '190px',
              overflowY: 'auto',
              padding: '14px',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '0.78rem',
                fontWeight: 700,
                marginBottom: '8px',
              }}
            >
              <span style={{ color: '#065f46' }}>Income: {formatPeso(targetTotals.income)}</span>
              <span style={{ color: '#9a3412' }}>Expenses: {formatPeso(targetTotals.outcome)}</span>
              <span style={{ color: '#1e3a8a' }}>Net: {formatPeso(targetTotals.net)}</span>
            </div>

            <div className="puyo-table-wrap">
              <table className="puyo-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Qty &amp; Unit</th>
                    <th>Particulars</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {targetRows.map((r) => {
                    const isInc = r.flow_type === 'income';
                    return (
                      <tr key={r.id}>
                        <td>{String(r.entry_date || '').slice(0, 10)}</td>
                        <td>{CATEGORY_LABELS[r.entry_category] || r.entry_category}</td>
                        <td>{formatQtyUnit(r.quantity, r.unit, isInc ? 'PHP' : 'pcs')}</td>
                        <td>{r.description}</td>
                        <td>
                          <strong style={{ color: isInc ? '#047857' : '#c2410c' }}>
                            {isInc ? '+' : '-'}
                            {formatPeso(r.amount)}
                          </strong>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 4. DETAILED FINANCIAL & LIQUIDATION LEDGER */}
      <section className="puyo-card" style={cardCompactStyle}>
        <div className="puyo-section-head" style={{ marginBottom: '12px' }}>
          <div>
            <h3 className="puyo-section-title">Detailed Financial &amp; Liquidation Ledger</h3>
            <p className="puyo-section-sub">
              Editable anytime by the financial officer — includes quantity, unit, payment method, evidence photos, and notes
            </p>
          </div>
        </div>

        {loading ? (
          <p className="puyo-section-sub">Loading financial records...</p>
        ) : (
          <div style={ledgerScrollBoxStyle}>
            <div className="puyo-table-wrap">
              <table className="puyo-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Project / Scope</th>
                    <th>Category &amp; Method</th>
                    <th>Particulars / Qty / Party / Ref #</th>
                    <th>Evidence</th>
                    <th>Amount</th>
                    <th>Officer</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => {
                    const isInc = r.flow_type === 'income';
                    const evUrl = resolveEvidenceUrl(r.evidence_path);
                    return (
                      <tr key={r.id}>
                        <td>{String(r.entry_date || '').slice(0, 10)}</td>
                        <td>
                          <strong>{r.project_name}</strong>
                        </td>
                        <td>
                          <div>
                            <span
                              className={`puyo-pill ${isInc ? 'pill-approved' : 'pill-risk'}`}
                            >
                              {CATEGORY_LABELS[r.entry_category] || r.entry_category}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: 3 }}>
                            {r.payment_method || 'Cash'}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {r.description}{' '}
                            <span style={{ color: '#1d4ed8', fontWeight: 700 }}>
                              ({formatQtyUnit(r.quantity, r.unit, isInc ? 'PHP' : 'pcs')})
                            </span>
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {[
                              r.party_name ? `Party: ${r.party_name}` : '',
                              r.reference_no ? `Ref: ${r.reference_no}` : '',
                            ]
                              .filter(Boolean)
                              .join(' • ') || '—'}
                          </div>
                          {r.notes && (
                            <div
                              style={{
                                fontSize: '0.71rem',
                                color: '#475569',
                                fontStyle: 'italic',
                              }}
                            >
                              {r.notes}
                            </div>
                          )}
                        </td>
                        <td>
                          {evUrl ? (
                            <button
                              type="button"
                              className="puyo-btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '0.73rem' }}
                              onClick={() => setPreviewEvidenceUrl(evUrl)}
                            >
                              <ImageIcon size={13} /> View
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.73rem', color: '#94a3b8' }}>None</span>
                          )}
                        </td>
                        <td>
                          <strong style={{ color: isInc ? '#047857' : '#c2410c' }}>
                            {isInc ? '+' : '-'}
                            {formatPeso(r.amount)}
                          </strong>
                        </td>
                        <td>{r.recorded_by}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="puyo-btn-secondary"
                              style={{ padding: '5px 8px', fontSize: '0.74rem' }}
                              onClick={() => openEditModal(r)}
                              title={`Edit ${r.description}`}
                            >
                              <Pencil size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              className="puyo-btn-secondary"
                              style={{ padding: '5px 8px', fontSize: '0.74rem' }}
                              onClick={() => handleDeleteRecord(r.id, r.description)}
                              title={`Delete ${r.description}`}
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {records.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', color: '#64748b' }}>
                        No financial or liquidation entries yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* EDIT RECORD MODAL */}
      {editingRecord && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <form
            className="puyo-card"
            onSubmit={handleSaveEdit}
            style={{
              width: '100%',
              maxWidth: '580px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div className="puyo-section-head">
              <div>
                <h3 className="puyo-section-title">Edit Financial Record #{editingRecord.id}</h3>
                <p className="puyo-section-sub">
                  Update details, quantity, unit, amounts, or evidence photo anytime
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '8px' }}>
              <select
                value={editingRecord.fund_scope}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, fund_scope: e.target.value })
                }
                style={inputStyle}
              >
                <option value="project">Per Project</option>
                <option value="general">General / Org-wide</option>
              </select>

              <input
                type="text"
                list="puyo-known-projects"
                disabled={editingRecord.fund_scope === 'general'}
                required={editingRecord.fund_scope === 'project'}
                placeholder={
                  editingRecord.fund_scope === 'general' ? GENERAL_LABEL : 'Project Name'
                }
                value={
                  editingRecord.fund_scope === 'general'
                    ? GENERAL_LABEL
                    : editingRecord.project_name
                }
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, project_name: e.target.value })
                }
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '8px' }}>
              <select
                value={editingRecord.flow_type}
                onChange={(e) => {
                  const nextFlow = e.target.value;
                  const nextCat =
                    nextFlow === 'income'
                      ? ['solicitation', 'donation', 'inbound'].includes(
                          editingRecord.entry_category
                        )
                        ? editingRecord.entry_category
                        : 'solicitation'
                      : ['purchase', 'outbound'].includes(editingRecord.entry_category)
                        ? editingRecord.entry_category
                        : 'purchase';
                  setEditingRecord({
                    ...editingRecord,
                    flow_type: nextFlow,
                    entry_category: nextCat,
                    unit: nextFlow === 'income' ? 'PHP' : 'pcs',
                  });
                }}
                style={inputStyle}
              >
                <option value="outcome">Expense / Outcome</option>
                <option value="income">Inbound / Income</option>
              </select>

              <select
                value={editingRecord.entry_category}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, entry_category: e.target.value })
                }
                style={inputStyle}
              >
                {editingRecord.flow_type === 'income' ? (
                  <>
                    <option value="solicitation">Solicitation</option>
                    <option value="donation">Donation</option>
                    <option value="inbound">Inbound</option>
                  </>
                ) : (
                  <>
                    <option value="purchase">Purchase</option>
                    <option value="outbound">Outbound Expense</option>
                  </>
                )}
              </select>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '0.7fr 0.9fr 1fr 1fr',
                gap: '8px',
              }}
            >
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="Qty"
                value={editingRecord.quantity}
                onChange={(e) => {
                  const nextQty = e.target.value;
                  const total = computeLineTotal(nextQty, editingRecord.unit_price);
                  setEditingRecord({
                    ...editingRecord,
                    quantity: nextQty,
                    amount: total > 0 ? String(total) : editingRecord.amount,
                  });
                }}
                style={inputStyle}
              />

              {editingRecord.flow_type === 'income' ? (
                <select
                  value={editingRecord.unit}
                  onChange={(e) => setEditingRecord({ ...editingRecord, unit: e.target.value })}
                  style={inputStyle}
                >
                  {INBOUND_MONEY_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  list="puyo-expense-units"
                  required
                  placeholder="Unit"
                  value={editingRecord.unit}
                  onChange={(e) => setEditingRecord({ ...editingRecord, unit: e.target.value })}
                  style={inputStyle}
                />
              )}

              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Unit Price ₱"
                value={editingRecord.unit_price}
                onChange={(e) => {
                  const nextPrice = e.target.value;
                  const total = computeLineTotal(editingRecord.quantity, nextPrice);
                  setEditingRecord({
                    ...editingRecord,
                    unit_price: nextPrice,
                    amount: total > 0 ? String(total) : editingRecord.amount,
                  });
                }}
                style={inputStyle}
              />

              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="Total ₱"
                value={editingRecord.amount}
                onChange={(e) => setEditingRecord({ ...editingRecord, amount: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '8px' }}>
              <input
                type="text"
                required
                placeholder="Particulars / Description"
                value={editingRecord.description}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, description: e.target.value })
                }
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Donor / Sponsor / Payee"
                value={editingRecord.party_name}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, party_name: e.target.value })
                }
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              <input
                type="text"
                placeholder="OR / Voucher / Ref #"
                value={editingRecord.reference_no}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, reference_no: e.target.value })
                }
                style={inputStyle}
              />
              <select
                value={editingRecord.payment_method}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, payment_method: e.target.value })
                }
                style={inputStyle}
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={editingRecord.entry_date}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, entry_date: e.target.value })
                }
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '8px' }}>
              <input
                type="text"
                required
                placeholder="Financial Officer"
                value={editingRecord.recorded_by}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, recorded_by: e.target.value })
                }
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Audit / Liquidation Notes"
                value={editingRecord.notes}
                onChange={(e) => setEditingRecord({ ...editingRecord, notes: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div
              style={{
                padding: '10px',
                borderRadius: '10px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px' }}>
                Evidence Attachment (Optional)
              </div>
              {editingRecord.evidence_path && !editingRecord.remove_evidence && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '8px',
                    fontSize: '0.76rem',
                  }}
                >
                  <a
                    href={resolveEvidenceUrl(editingRecord.evidence_path)}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: '#1d4ed8', fontWeight: 600 }}
                  >
                    Current Evidence Image
                  </a>
                  <button
                    type="button"
                    className="puyo-btn-secondary"
                    style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                    onClick={() =>
                      setEditingRecord({
                        ...editingRecord,
                        remove_evidence: true,
                        evidenceFile: null,
                      })
                    }
                  >
                    Remove Image
                  </button>
                </div>
              )}
              <EvidenceUploadButton
                file={editingRecord.evidenceFile}
                onSelect={(f) =>
                  setEditingRecord({
                    ...editingRecord,
                    evidenceFile: f,
                    remove_evidence: false,
                  })
                }
                label="Upload Replacement Photo"
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                className="puyo-btn-secondary"
                onClick={() => setEditingRecord(null)}
              >
                Cancel
              </button>
              <button type="submit" className="puyo-btn-primary" disabled={savingEdit}>
                <Save size={15} /> {savingEdit ? 'Saving Changes...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EVIDENCE IMAGE PREVIEW LIGHTBOX */}
      {previewEvidenceUrl && (
        <div
          onClick={() => setPreviewEvidenceUrl('')}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '16px',
          }}
        >
          <div
            className="puyo-card"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '680px', maxHeight: '88vh', padding: '14px', overflow: 'auto' }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px',
              }}
            >
              <strong>Financial Evidence Preview</strong>
              <button
                type="button"
                className="puyo-btn-secondary"
                style={{ padding: '4px 8px' }}
                onClick={() => setPreviewEvidenceUrl('')}
              >
                <X size={15} /> Close
              </button>
            </div>
            <img
              src={previewEvidenceUrl}
              alt="Financial evidence"
              style={{
                maxWidth: '100%',
                maxHeight: '72vh',
                borderRadius: '8px',
                display: 'block',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}