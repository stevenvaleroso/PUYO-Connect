import db from '../config/db.js';

export async function getInventoryOverview(req, res) {
  res.set('Cache-Control', 'no-store');
  try {
    const [items] = await db.query(
      `SELECT id, sku, name, category, unit, storage_location, total_quantity, reorder_level, updated_at
       FROM inventory_items
       ORDER BY name ASC`
    );

    const [requestRows] = await db.query(
      `SELECT b.id AS batch_id, b.project_name, b.requested_by, b.notes, b.created_at,
              ri.id AS request_item_id, ri.item_id, i.name AS item_name, i.sku, i.unit,
              i.storage_location, ri.requested_qty, ri.condition_remarks, ri.approved_qty, ri.status,
              ri.reviewed_by, ri.reviewed_at
       FROM project_request_batches b
       JOIN project_request_items ri ON ri.batch_id = b.id
       JOIN inventory_items i ON i.id = ri.item_id
       ORDER BY b.created_at DESC, ri.id ASC`
    );

    const [retrievalRows] = await db.query(
      `SELECT rb.id AS batch_id, rb.project_name, rb.returned_by, rb.remarks, rb.created_at,
              reti.id AS retrieval_item_id, reti.item_id, i.name AS item_name, i.sku, i.unit,
              i.storage_location, reti.quantity, reti.condition_remarks, reti.status,
              reti.reviewed_by, reti.reviewed_at
       FROM retrieval_batches rb
       JOIN retrieval_items reti ON reti.batch_id = rb.id
       JOIN inventory_items i ON i.id = reti.item_id
       ORDER BY rb.created_at DESC, reti.id ASC`
    );

    const [movements] = await db.query(
      `SELECT m.id, m.item_id, i.name AS item_name, i.unit, i.storage_location,
              m.project_name, m.movement_type, m.quantity_delta, m.actor_name,
              m.remarks, m.created_at
       FROM inventory_movements m
       JOIN inventory_items i ON i.id = m.item_id
       ORDER BY m.created_at DESC
       LIMIT 40`
    );

    const pendingRequestCount = requestRows.filter(
      (r) => String(r.status || '').toLowerCase() === 'pending'
    ).length;

    const pendingRetrievalCount = retrievalRows.filter(
      (r) => String(r.status || '').toLowerCase() === 'pending'
    ).length;

    const pendingNotificationsCount = pendingRequestCount + pendingRetrievalCount;

    res.json({
      items,
      requestItems: requestRows,
      retrievalItems: retrievalRows,
      movements,
      pendingRequestCount,
      pendingRetrievalCount,
      pendingNotificationsCount,
    });
  } catch (err) {
    console.error('getInventoryOverview error:', err);
    res.status(500).json({ message: 'Failed to load inventory overview' });
  }
}

export async function createInventoryItem(req, res) {
  const {
    sku,
    name,
    category = 'General',
    unit = 'pcs',
    storage_location = 'Main Storage Room',
    total_quantity = 0,
    reorder_level = 5,
  } = req.body;

  if (!sku || !name) {
    return res.status(400).json({ message: 'SKU and item name are required' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const qty = Math.max(0, Number(total_quantity) || 0);
    const reorder = Math.max(0, Number(reorder_level) || 0);
    const location = String(storage_location || '').trim() || 'Main Storage Room';

    const [result] = await conn.query(
      `INSERT INTO inventory_items (sku, name, category, unit, storage_location, total_quantity, reorder_level)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        String(sku).trim(),
        String(name).trim(),
        String(category).trim(),
        String(unit).trim(),
        location,
        qty,
        reorder,
      ]
    );

    if (qty > 0) {
      await conn.query(
        `INSERT INTO inventory_movements (item_id, movement_type, quantity_delta, actor_name, remarks)
         VALUES (?, 'restock', ?, 'Executive Director', ?)`,
        [result.insertId, qty, `Initial stock entry (${location})`]
      );
    }

    await conn.commit();
    res.status(201).json({ id: result.insertId, message: 'Inventory item added' });
  } catch (err) {
    await conn.rollback();
    console.error('createInventoryItem error:', err);
    res.status(500).json({ message: 'Failed to add inventory item' });
  } finally {
    conn.release();
  }
}

export async function updateInventoryLocation(req, res) {
  const itemId = Number(req.params.id);
  const { storage_location } = req.body;

  if (!itemId || !storage_location || !String(storage_location).trim()) {
    return res.status(400).json({ message: 'Valid item ID and storage location are required' });
  }

  try {
    const [result] = await db.query(
      `UPDATE inventory_items
       SET storage_location = ?
       WHERE id = ?`,
      [String(storage_location).trim(), itemId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    res.json({ message: 'Storage location updated' });
  } catch (err) {
    console.error('updateInventoryLocation error:', err);
    res.status(500).json({ message: 'Failed to update storage location' });
  }
}

export async function deleteInventoryItem(req, res) {
  const itemId = Number(req.params.id);

  if (!Number.isInteger(itemId) || itemId <= 0) {
    return res.status(400).json({ message: 'Invalid inventory item ID' });
  }

  try {
    const [result] = await db.query(
      `DELETE FROM inventory_items
       WHERE id = ?`,
      [itemId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    res.json({ message: 'Inventory item deleted', id: itemId });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        message:
          'Cannot delete this item because it is already linked to request, retrieval, or stock movement records.',
      });
    }
    console.error('deleteInventoryItem error:', err);
    res.status(500).json({ message: 'Failed to delete inventory item' });
  }
}

export async function createMultiItemRequest(req, res) {
  const { project_name, requested_by, notes = '', items = [] } = req.body;

  if (!project_name || !String(project_name).trim()) {
    return res.status(400).json({ message: 'Please type a project name' });
  }
  if (!requested_by || !String(requested_by).trim()) {
    return res.status(400).json({ message: 'Requester name is required' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Add at least one item to the request' });
  }

  const cleanedItems = items
    .map((row) => ({
      item_id: Number(row.item_id),
      requested_qty: Number(row.quantity),
      condition_remarks: String(row.condition_remarks || '').trim(),
    }))
    .filter((row) => row.item_id > 0 && row.requested_qty > 0);

  if (cleanedItems.length === 0) {
    return res
      .status(400)
      .json({ message: 'Each item must have a valid selection and quantity greater than 0' });
  }
  if (cleanedItems.some((row) => !row.condition_remarks)) {
    return res.status(400).json({
      message: 'Condition or remarks are required for every requested item.',
    });
  }
  if (cleanedItems.some((row) => row.condition_remarks.length > 500)) {
    return res.status(400).json({
      message: 'Condition or remarks must be 500 characters or fewer for each item.',
    });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [batchRes] = await conn.query(
      `INSERT INTO project_request_batches (project_name, requested_by, notes)
       VALUES (?, ?, ?)`,
      [String(project_name).trim(), String(requested_by).trim(), String(notes || '').trim()]
    );

    for (const row of cleanedItems) {
      await conn.query(
        `INSERT INTO project_request_items
          (batch_id, item_id, requested_qty, condition_remarks, status)
         VALUES (?, ?, ?, ?, 'pending')`,
        [batchRes.insertId, row.item_id, row.requested_qty, row.condition_remarks]
      );
    }

    await conn.commit();
    res.status(201).json({
      batchId: batchRes.insertId,
      message: 'Multi-item project material request submitted for Executive Director review',
    });
  } catch (err) {
    await conn.rollback();
    console.error('createMultiItemRequest error:', err);
    res.status(500).json({ message: 'Failed to submit project request' });
  } finally {
    conn.release();
  }
}

export async function reviewRequestItem(req, res) {
  const requestItemId = Number(req.params.id);
  const { decision, approved_qty, reviewer_name = 'Executive Director' } = req.body;

  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ message: 'Decision must be approved or rejected' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [[reqItem]] = await conn.query(
      `SELECT ri.id, ri.batch_id, ri.item_id, ri.requested_qty, ri.status, b.project_name
       FROM project_request_items ri
       JOIN project_request_batches b ON b.id = ri.batch_id
       WHERE ri.id = ? FOR UPDATE`,
      [requestItemId]
    );

    if (!reqItem) {
      await conn.rollback();
      return res.status(404).json({ message: 'Requested item row not found' });
    }
    if (reqItem.status !== 'pending') {
      await conn.rollback();
      return res.status(400).json({ message: `This item is already ${reqItem.status}` });
    }

    if (decision === 'rejected') {
      await conn.query(
        `UPDATE project_request_items
         SET status = 'rejected', approved_qty = 0, reviewed_by = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [reviewer_name, requestItemId]
      );
      await conn.commit();
      return res.json({ message: 'Item rejected; stock unchanged' });
    }

    const finalQty = Number(approved_qty ?? reqItem.requested_qty);
    if (!Number.isFinite(finalQty) || finalQty <= 0) {
      await conn.rollback();
      return res.status(400).json({ message: 'Approved quantity must be greater than 0' });
    }

    const [[invItem]] = await conn.query(
      `SELECT id, name, total_quantity FROM inventory_items WHERE id = ? FOR UPDATE`,
      [reqItem.item_id]
    );

    if (!invItem || invItem.total_quantity < finalQty) {
      await conn.rollback();
      return res.status(400).json({
        message: `Insufficient stock for ${invItem ? invItem.name : 'item'}. Available: ${
          invItem ? invItem.total_quantity : 0
        }`,
      });
    }

    await conn.query(
      `UPDATE inventory_items
       SET total_quantity = total_quantity - ?
       WHERE id = ?`,
      [finalQty, reqItem.item_id]
    );

    await conn.query(
      `UPDATE project_request_items
       SET status = 'approved', approved_qty = ?, reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [finalQty, reviewer_name, requestItemId]
    );

    await conn.query(
      `INSERT INTO inventory_movements (item_id, project_name, movement_type, quantity_delta, actor_name, remarks)
       VALUES (?, ?, 'deduct_project', ?, ?, ?)`,
      [
        reqItem.item_id,
        reqItem.project_name,
        -Math.abs(finalQty),
        reviewer_name,
        `Approved request item #${requestItemId} (requested ${reqItem.requested_qty}, approved ${finalQty})`,
      ]
    );

    await conn.commit();
    res.json({ message: `Approved ${finalQty} unit(s) and deducted from inventory` });
  } catch (err) {
    await conn.rollback();
    console.error('reviewRequestItem error:', err);
    res.status(500).json({ message: 'Failed to update requested item' });
  } finally {
    conn.release();
  }
}

export async function createMultiItemRetrieval(req, res) {
  const {
    project_name = 'General / Unspecified Project',
    returned_by,
    remarks = '',
    items = [],
  } = req.body;

  if (!returned_by || !String(returned_by).trim()) {
    return res.status(400).json({ message: 'Person returning/retrieving items is required' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Add at least one item to retrieve/return' });
  }

  const cleanedItems = items
    .map((row) => ({
      item_id: Number(row.item_id),
      quantity: Number(row.quantity),
      condition_remarks: String(row.condition_remarks || '').trim(),
    }))
    .filter((row) => row.item_id > 0 && row.quantity > 0);

  if (cleanedItems.length === 0) {
    return res.status(400).json({
      message: 'Each retrieved item must have a valid selection and quantity greater than 0',
    });
  }
  if (cleanedItems.some((row) => !row.condition_remarks)) {
    return res.status(400).json({
      message: 'Condition or remarks are required for every retrieved item.',
    });
  }
  if (cleanedItems.some((row) => row.condition_remarks.length > 500)) {
    return res.status(400).json({
      message: 'Condition or remarks must be 500 characters or fewer for each item.',
    });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [batchRes] = await conn.query(
      `INSERT INTO retrieval_batches (project_name, returned_by, remarks)
       VALUES (?, ?, ?)`,
      [
        String(project_name || 'General / Unspecified Project').trim(),
        String(returned_by).trim(),
        String(remarks || '').trim(),
      ]
    );

    for (const row of cleanedItems) {
      await conn.query(
        `INSERT INTO retrieval_items
          (batch_id, item_id, quantity, condition_remarks, status)
         VALUES (?, ?, ?, ?, 'pending')`,
        [batchRes.insertId, row.item_id, row.quantity, row.condition_remarks]
      );
    }

    await conn.commit();
    res.status(201).json({
      batchId: batchRes.insertId,
      message: 'Retrieval entry submitted for Executive Director approval',
    });
  } catch (err) {
    await conn.rollback();
    console.error('createMultiItemRetrieval error:', err);
    res.status(500).json({ message: 'Failed to submit retrieval entry' });
  } finally {
    conn.release();
  }
}

export async function reviewRetrievalItem(req, res) {
  const retrievalItemId = Number(req.params.id);
  const { decision, reviewer_name = 'Executive Director' } = req.body;

  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ message: 'Decision must be approved or rejected' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [[retItem]] = await conn.query(
      `SELECT reti.id, reti.batch_id, reti.item_id, reti.quantity, reti.status, rb.project_name
       FROM retrieval_items reti
       JOIN retrieval_batches rb ON rb.id = reti.batch_id
       WHERE reti.id = ? FOR UPDATE`,
      [retrievalItemId]
    );

    if (!retItem) {
      await conn.rollback();
      return res.status(404).json({ message: 'Retrieval item row not found' });
    }
    if (retItem.status !== 'pending') {
      await conn.rollback();
      return res.status(400).json({ message: `This retrieval item is already ${retItem.status}` });
    }

    if (decision === 'rejected') {
      await conn.query(
        `UPDATE retrieval_items
         SET status = 'rejected', reviewed_by = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [reviewer_name, retrievalItemId]
      );
      await conn.commit();
      return res.json({ message: 'Retrieval item rejected; stock unchanged' });
    }

    await conn.query(
      `UPDATE inventory_items
       SET total_quantity = total_quantity + ?
       WHERE id = ?`,
      [retItem.quantity, retItem.item_id]
    );

    await conn.query(
      `UPDATE retrieval_items
       SET status = 'approved', reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [reviewer_name, retrievalItemId]
    );

    await conn.query(
      `INSERT INTO inventory_movements (item_id, project_name, movement_type, quantity_delta, actor_name, remarks)
       VALUES (?, ?, 'retrieve_return', ?, ?, ?)`,
      [
        retItem.item_id,
        retItem.project_name,
        Math.abs(retItem.quantity),
        reviewer_name,
        `Approved retrieval item #${retrievalItemId}`,
      ]
    );

    await conn.commit();
    res.json({
      message: `Approved retrieval of ${retItem.quantity} unit(s) and added to inventory`,
    });
  } catch (err) {
    await conn.rollback();
    console.error('reviewRetrievalItem error:', err);
    res.status(500).json({ message: 'Failed to update retrieval item' });
  } finally {
    conn.release();
  }
}