import db from '../config/db.js'; // Your mysql2/promise pool

export const getDashboardSummary = async (req, res) => {
  try {
    const [[funds]] = await db.query(`
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0) AS availableFunds,
        COALESCE(SUM(CASE WHEN type = 'expense' AND MONTH(created_at) = MONTH(CURRENT_DATE()) THEN amount ELSE 0 END), 0) AS monthlySpent
      FROM transactions
    `);

    const [[inventory]] = await db.query(`
      SELECT 
        COALESCE(SUM(total_qty), 0) AS totalInventory,
        COALESCE(SUM(available_qty), 0) AS availableInventory,
        COALESCE(SUM(total_qty - available_qty), 0) AS borrowedInventory
      FROM inventory_items
    `);

    const [[projects]] = await db.query(`
      SELECT 
        COUNT(*) AS activeProjects,
        COALESCE(SUM(CASE WHEN status = 'On track' THEN 1 ELSE 0 END), 0) AS onTrackProjects,
        COALESCE(SUM(CASE WHEN status = 'At risk' THEN 1 ELSE 0 END), 0) AS attentionProjects
      FROM projects
      WHERE status != 'Completed'
    `);

    const [[requests]] = await db.query(`
      SELECT 
        COUNT(*) AS pendingRequests,
        COALESCE(SUM(CASE WHEN approver_role = 'Executive Director' OR approver_role = 'President' THEN 1 ELSE 0 END), 0) AS urgentReviews
      FROM resource_requests
      WHERE status = 'Pending'
    `);

    res.json({
      availableFunds: funds.availableFunds,
      monthlySpent: funds.monthlySpent,
      totalInventory: inventory.totalInventory,
      availableInventory: inventory.availableInventory,
      borrowedInventory: inventory.borrowedInventory,
      activeProjects: projects.activeProjects,
      onTrackProjects: projects.onTrackProjects,
      attentionProjects: projects.attentionProjects,
      pendingRequests: requests.pendingRequests,
      urgentReviews: requests.urgentReviews,
    });
  } catch (error) {
    console.error('Error loading dashboard summary:', error);
    res.status(500).json({ message: 'Server error loading dashboard summary' });
  }
};

export const getRequests = async (req, res) => {
  try {
    const { status } = req.query;
    let sql = `
      SELECT id, request_code, title, requester, resource, status, approver_role AS approver
      FROM resource_requests
    `;
    const params = [];

    if (status && status !== 'All') {
      sql += ' WHERE status = ?';
      params.push(status);
    }

    sql += ' ORDER BY created_at DESC LIMIT 20';

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ message: 'Server error fetching requests' });
  }
};

export const updateRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Pending', 'Approved', 'Rejected', 'Completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    await db.query('UPDATE resource_requests SET status = ? WHERE id = ?', [
      status,
      id,
    ]);

    res.json({ message: 'Request status updated', id, status });
  } catch (error) {
    console.error('Error updating request status:', error);
    res.status(500).json({ message: 'Server error updating request status' });
  }
};