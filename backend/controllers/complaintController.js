import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import Complaint, {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
} from '../models/Complaint.js';
import Employee from '../models/Employee.js';

const cleanupUploadedFiles = (files) => {
  if (!Array.isArray(files)) return;
  for (const file of files) {
    if (file?.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Ignore cleanup failures
      }
    }
  }
};

const WORKFLOW_ORDER = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const csvEscape = (value) => {
  const str = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
};

const generateUniqueComplaintId = async () => {
  const year = new Date().getFullYear();
  for (let i = 0; i < 8; i += 1) {
    const code = crypto.randomBytes(3).toString('hex').toUpperCase();
    const candidate = `CMP-${year}-${code}`;
    const exists = await Complaint.exists({ complaintId: candidate });
    if (!exists) return candidate;
  }
  return `CMP-${year}-${Date.now().toString(36).toUpperCase()}`;
};

const findComplaintByIdOrCode = async (idOrCode) => {
  const query = mongoose.Types.ObjectId.isValid(idOrCode)
    ? { $or: [{ _id: idOrCode }, { complaintId: idOrCode }] }
    : { complaintId: idOrCode };
  return Complaint.findOne(query);
};

const buildAdminFilter = ({ search, category, village, status, view }) => {
  const filter = {};
  const now = new Date();

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { complaintId: regex },
      { title: regex },
      { citizenName: regex },
      { location: regex },
    ];
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (village && village !== 'all') {
    filter.village = new RegExp(`^${escapeRegex(village.trim())}$`, 'i');
  }

  if (status && status !== 'all') {
    filter.status = status;
  } else if (view && view !== 'all') {
    if (view === 'pending') {
      filter.status = { $in: ['Submitted', 'Under Review', 'Assigned', 'In Progress'] };
    } else if (view === 'resolved') {
      filter.status = { $in: ['Resolved', 'Closed'] };
    } else if (view === 'overdue') {
      filter.status = { $nin: ['Resolved', 'Closed', 'Rejected'] };
      filter.dueDate = { $lt: now };
    } else if (view === 'rejected') {
      filter.status = 'Rejected';
    }
  }

  return filter;
};

// POST /api/complaints (Citizen submits complaint with optional multiple images)
export const createComplaint = async (req, res) => {
  try {
    const { title, category, description, location, village } = req.body;
    const resolvedVillage = (village || req.user.village || '').trim();

    if (!title || !category || !description || !location || !resolvedVillage) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        message: 'Title, category, description, location, and village are required.',
      });
    }

    if (!COMPLAINT_CATEGORIES.includes(category)) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ message: 'Invalid complaint category selected.' });
    }

    const uploadedImages = Array.isArray(req.files)
      ? req.files.map((file) => `/uploads/complaints/${file.filename}`)
      : [];

    const complaintId = await generateUniqueComplaintId();

    const complaint = await Complaint.create({
      complaintId,
      citizen: req.user._id,
      citizenName: req.user.fullName,
      citizenPhone: req.user.phone || '',
      citizenEmail: req.user.email || '',
      title: title.trim(),
      category,
      description: description.trim(),
      village: resolvedVillage,
      location: location.trim(),
      images: uploadedImages,
      status: 'Submitted',
      remarksHistory: [
        {
          status: 'Submitted',
          message: 'Complaint registered and awaiting Gram Panchayat review.',
          updatedBy: req.user._id,
          updatedByName: req.user.fullName,
          updatedByRole: req.user.role,
          createdAt: new Date(),
        },
      ],
    });

    return res.status(201).json({
      message: 'Complaint registered successfully.',
      complaint,
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to register complaint.',
      error: err.message,
    });
  }
};

// GET /api/complaints/my (Citizen fetches only their own complaints)
export const getMyComplaints = async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = { citizen: req.user._id };

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ complaintId: regex }, { title: regex }, { location: regex }];
    }

    const complaints = await Complaint.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ complaints });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to fetch your complaints.',
      error: err.message,
    });
  }
};

// GET /api/complaints/my/:id (Citizen tracks one of their own complaints)
export const getMyComplaintById = async (req, res) => {
  try {
    const complaint = await findComplaintByIdOrCode(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    if (complaint.citizen.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Access denied: you can only view your own complaints.',
      });
    }

    return res.status(200).json({ complaint });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to fetch complaint details.',
      error: err.message,
    });
  }
};

// PATCH /api/complaints/my/:id/feedback (Citizen submits feedback after resolution)
export const submitComplaintFeedback = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Please provide a rating between 1 and 5.' });
    }

    const complaint = await findComplaintByIdOrCode(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    if (complaint.citizen.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Access denied: you can only review your own complaints.',
      });
    }

    if (!['Resolved', 'Closed'].includes(complaint.status)) {
      return res.status(400).json({
        message: 'Feedback can only be submitted after the complaint is Resolved or Closed.',
      });
    }

    complaint.feedback = {
      rating: numericRating,
      comment: (comment || '').trim(),
      submittedAt: new Date(),
    };

    await complaint.save();

    return res.status(200).json({
      message: 'Thank you for your feedback.',
      complaint,
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to submit feedback.',
      error: err.message,
    });
  }
};

// GET /api/complaints/admin/all (Official lists & filters all complaints)
export const getAllComplaintsAdmin = async (req, res) => {
  try {
    const filter = buildAdminFilter(req.query);
    const [complaints, villages] = await Promise.all([
      Complaint.find(filter)
        .populate('citizen', 'fullName email phone village')
        .sort({ createdAt: -1 }),
      Complaint.distinct('village'),
    ]);

    return res.status(200).json({
      complaints,
      villages: villages.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to fetch complaints.',
      error: err.message,
    });
  }
};

// GET /api/complaints/admin/stats (Official dashboard statistics)
export const getComplaintStatsAdmin = async (_req, res) => {
  try {
    const now = new Date();
    const [
      total,
      submitted,
      underReview,
      assigned,
      inProgress,
      resolved,
      closed,
      rejected,
      overdue,
    ] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: 'Submitted' }),
      Complaint.countDocuments({ status: 'Under Review' }),
      Complaint.countDocuments({ status: 'Assigned' }),
      Complaint.countDocuments({ status: 'In Progress' }),
      Complaint.countDocuments({ status: 'Resolved' }),
      Complaint.countDocuments({ status: 'Closed' }),
      Complaint.countDocuments({ status: 'Rejected' }),
      Complaint.countDocuments({
        status: { $nin: ['Resolved', 'Closed', 'Rejected'] },
        dueDate: { $lt: now },
      }),
    ]);

    const pending = submitted + underReview + assigned + inProgress;

    return res.status(200).json({
      total,
      pending,
      submitted,
      underReview,
      assigned,
      inProgress,
      resolved,
      closed,
      resolvedTotal: resolved + closed,
      rejected,
      overdue,
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to fetch complaint statistics.',
      error: err.message,
    });
  }
};

// GET /api/complaints/admin/employees
export const getEmployeesAdmin = async (_req, res) => {
  try {
    const employees = await Employee.find({ active: true }).sort({ name: 1 });
    return res.status(200).json({ employees });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to fetch employees.',
      error: err.message,
    });
  }
};

// POST /api/complaints/admin/employees
export const createEmployeeAdmin = async (req, res) => {
  try {
    const { name, employeeId, department, phone, village } = req.body;
    if (!name || !employeeId || !department || !phone) {
      return res.status(400).json({
        message: 'Name, Employee ID, department, and phone are required.',
      });
    }

    const existing = await Employee.findOne({ employeeId: employeeId.trim() });
    if (existing) {
      return res.status(400).json({ message: 'Employee ID already exists.' });
    }

    const employee = await Employee.create({
      name: name.trim(),
      employeeId: employeeId.trim(),
      department: department.trim(),
      phone: phone.trim(),
      village: (village || '').trim(),
    });

    return res.status(201).json({
      message: 'Employee added successfully.',
      employee,
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to add employee.',
      error: err.message,
    });
  }
};

// PATCH /api/complaints/admin/:id/assign (Official assigns complaint to employee)
export const assignComplaintAdmin = async (req, res) => {
  try {
    const { employeeDbId, name, employeeId, phone, department, remark, dueDate } = req.body;

    const complaint = await findComplaintByIdOrCode(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    if (['Rejected', 'Closed'].includes(complaint.status)) {
      return res.status(400).json({
        message: `Cannot assign a complaint that is already ${complaint.status}.`,
      });
    }

    let assignee = null;
    if (employeeDbId) {
      const emp = await Employee.findById(employeeDbId);
      if (!emp) {
        return res.status(404).json({ message: 'Selected employee not found.' });
      }
      assignee = {
        employee: emp._id,
        employeeId: emp.employeeId,
        name: emp.name,
        phone: emp.phone,
        department: emp.department,
      };
    } else if (name && department) {
      assignee = {
        employee: null,
        employeeId: (employeeId || '').trim(),
        name: name.trim(),
        phone: (phone || '').trim(),
        department: department.trim(),
      };
    } else {
      return res.status(400).json({
        message: 'Please select an employee or provide employee name and department.',
      });
    }

    complaint.assignedTo = {
      ...assignee,
      assignedAt: new Date(),
      assignedBy: req.user._id,
    };

    if (dueDate) {
      const parsedDue = new Date(dueDate);
      if (!Number.isNaN(parsedDue.getTime())) {
        complaint.dueDate = parsedDue;
      }
    }

    if (['Submitted', 'Under Review'].includes(complaint.status)) {
      complaint.status = 'Assigned';
    }

    const remarkText =
      (remark && remark.trim()) ||
      `Assigned to ${assignee.name} (${assignee.department}${assignee.employeeId ? `, ID: ${assignee.employeeId}` : ''}).`;

    complaint.remarksHistory.push({
      status: complaint.status,
      message: remarkText,
      updatedBy: req.user._id,
      updatedByName: req.user.fullName,
      updatedByRole: req.user.role,
      createdAt: new Date(),
    });

    await complaint.save();
    await complaint.populate('citizen', 'fullName email phone village');

    return res.status(200).json({
      message: 'Complaint assigned successfully.',
      complaint,
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to assign complaint.',
      error: err.message,
    });
  }
};

// PATCH /api/complaints/admin/:id/status (Update status, remarks, and upload resolution images)
export const updateComplaintStatusAdmin = async (req, res) => {
  try {
    const { status, remark } = req.body;
    const complaint = await findComplaintByIdOrCode(req.params.id);

    if (!complaint) {
      cleanupUploadedFiles(req.files);
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    if (complaint.status === 'Rejected') {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        message: 'Rejected complaints cannot be moved back into the active workflow.',
      });
    }

    const nextStatus = status || complaint.status;
    if (!WORKFLOW_ORDER.includes(nextStatus)) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        message: `Invalid status. Allowed workflow statuses: ${WORKFLOW_ORDER.join(' -> ')}`,
      });
    }

    const currentIdx = WORKFLOW_ORDER.indexOf(complaint.status);
    const nextIdx = WORKFLOW_ORDER.indexOf(nextStatus);
    if (currentIdx !== -1 && nextIdx < currentIdx) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        message: `Cannot move status backward from ${complaint.status} to ${nextStatus}.`,
      });
    }

    if (nextStatus === 'Assigned' && !complaint.assignedTo?.name) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        message: 'Please assign an employee before marking the complaint as Assigned.',
      });
    }

    const uploadedResolutionImages = Array.isArray(req.files)
      ? req.files.map((file) => `/uploads/complaints/${file.filename}`)
      : [];

    if (uploadedResolutionImages.length > 0) {
      complaint.resolutionImages.push(...uploadedResolutionImages);
    }

    const remarkText = (remark && remark.trim()) || '';
    if (
      nextStatus === complaint.status &&
      !remarkText &&
      uploadedResolutionImages.length === 0
    ) {
      return res.status(400).json({
        message: 'Provide a new status, official remark, or resolution images.',
      });
    }

    complaint.status = nextStatus;
    if (nextStatus === 'Resolved' && !complaint.resolvedAt) {
      complaint.resolvedAt = new Date();
    }
    if (nextStatus === 'Closed' && !complaint.closedAt) {
      complaint.closedAt = new Date();
    }

    const historyMessage =
      remarkText ||
      (uploadedResolutionImages.length > 0
        ? `Status updated to ${nextStatus} with ${uploadedResolutionImages.length} resolution photo(s).`
        : `Status updated to ${nextStatus}.`);

    complaint.remarksHistory.push({
      status: nextStatus,
      message: historyMessage,
      updatedBy: req.user._id,
      updatedByName: req.user.fullName,
      updatedByRole: req.user.role,
      images: uploadedResolutionImages,
      createdAt: new Date(),
    });

    await complaint.save();
    await complaint.populate('citizen', 'fullName email phone village');

    return res.status(200).json({
      message: `Complaint updated to ${nextStatus}.`,
      complaint,
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to update complaint status.',
      error: err.message,
    });
  }
};

// PATCH /api/complaints/admin/:id/reject (Reject invalid complaint with mandatory reason)
export const rejectComplaintAdmin = async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({
        message: 'A rejection reason is required when rejecting a complaint.',
      });
    }

    const complaint = await findComplaintByIdOrCode(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    if (['Resolved', 'Closed'].includes(complaint.status)) {
      return res.status(400).json({
        message: `Cannot reject a complaint that is already ${complaint.status}.`,
      });
    }

    const cleanReason = rejectionReason.trim();
    complaint.status = 'Rejected';
    complaint.rejectionReason = cleanReason;
    complaint.rejectedAt = new Date();

    complaint.remarksHistory.push({
      status: 'Rejected',
      message: `Complaint rejected: ${cleanReason}`,
      updatedBy: req.user._id,
      updatedByName: req.user.fullName,
      updatedByRole: req.user.role,
      createdAt: new Date(),
    });

    await complaint.save();
    await complaint.populate('citizen', 'fullName email phone village');

    return res.status(200).json({
      message: 'Complaint rejected successfully.',
      complaint,
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to reject complaint.',
      error: err.message,
    });
  }
};

// GET /api/complaints/admin/report?format=csv|pdf&...
export const generateComplaintReportAdmin = async (req, res) => {
  try {
    const format = (req.query.format || 'csv').toLowerCase();
    const filter = buildAdminFilter(req.query);

    const complaints = await Complaint.find(filter)
      .populate('citizen', 'fullName email phone village')
      .sort({ createdAt: -1 });

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="gramconnect-complaints-report-${Date.now()}.pdf"`
      );

      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      doc.pipe(res);

      doc.fontSize(18).text('GramConnect - Village Complaint Management Report', {
        align: 'center',
      });
      doc.moveDown(0.3);
      doc
        .fontSize(10)
        .fillColor('#555555')
        .text(`Generated on: ${new Date().toLocaleString()} | Total Records: ${complaints.length}`, {
          align: 'center',
        });
      doc.moveDown(1);

      const pendingCount = complaints.filter((c) =>
        ['Submitted', 'Under Review', 'Assigned', 'In Progress'].includes(c.status)
      ).length;
      const resolvedCount = complaints.filter((c) =>
        ['Resolved', 'Closed'].includes(c.status)
      ).length;
      const overdueCount = complaints.filter((c) => c.isOverdue).length;
      const rejectedCount = complaints.filter((c) => c.status === 'Rejected').length;

      doc
        .fontSize(11)
        .fillColor('#111111')
        .text(
          `Summary: Pending: ${pendingCount}   |   Resolved/Closed: ${resolvedCount}   |   Overdue: ${overdueCount}   |   Rejected: ${rejectedCount}`
        );
      doc.moveDown(0.8);
      doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke('#cccccc');
      doc.moveDown(0.8);

      if (complaints.length === 0) {
        doc.fontSize(12).text('No complaints matched the selected filters.');
      } else {
        complaints.forEach((c, idx) => {
          if (doc.y > 720) {
            doc.addPage();
          }
          doc
            .fontSize(11)
            .fillColor('#1f2937')
            .text(
              `${idx + 1}. [${c.complaintId}] ${c.title} (${c.status}${c.isOverdue ? ' - OVERDUE' : ''})`,
              { continued: false }
            );
          doc
            .fontSize(9.5)
            .fillColor('#4b5563')
            .text(
              `Category: ${c.category} | Village: ${c.village} | Location: ${c.location}`
            );
          doc.text(
            `Citizen: ${c.citizen?.fullName || c.citizenName || 'N/A'} | Assigned To: ${
              c.assignedTo?.name ? `${c.assignedTo.name} (${c.assignedTo.department})` : 'Unassigned'
            } | Submitted: ${new Date(c.createdAt).toLocaleDateString()}`
          );
          if (c.rejectionReason) {
            doc.fillColor('#b91c1c').text(`Rejection Reason: ${c.rejectionReason}`);
          }
          doc.moveDown(0.6);
        });
      }

      doc.end();
      return;
    }

    const headers = [
      'Complaint ID',
      'Title',
      'Category',
      'Village',
      'Location',
      'Status',
      'Overdue',
      'Citizen Name',
      'Citizen Phone',
      'Assigned Employee',
      'Employee Department',
      'Submitted Date',
      'Due Date',
      'Resolved Date',
      'Rejection Reason',
      'Citizen Rating',
    ];

    const rows = complaints.map((c) => [
      csvEscape(c.complaintId),
      csvEscape(c.title),
      csvEscape(c.category),
      csvEscape(c.village),
      csvEscape(c.location),
      csvEscape(c.status),
      csvEscape(c.isOverdue ? 'Yes' : 'No'),
      csvEscape(c.citizen?.fullName || c.citizenName || ''),
      csvEscape(c.citizen?.phone || c.citizenPhone || ''),
      csvEscape(c.assignedTo?.name || 'Unassigned'),
      csvEscape(c.assignedTo?.department || ''),
      csvEscape(c.createdAt ? new Date(c.createdAt).toISOString().split('T')[0] : ''),
      csvEscape(c.dueDate ? new Date(c.dueDate).toISOString().split('T')[0] : ''),
      csvEscape(c.resolvedAt ? new Date(c.resolvedAt).toISOString().split('T')[0] : ''),
      csvEscape(c.rejectionReason || ''),
      csvEscape(c.feedback?.rating || ''),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="gramconnect-complaints-report-${Date.now()}.csv"`
    );
    return res.status(200).send(csvContent);
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to generate complaint report.',
      error: err.message,
    });
  }
};

export { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES };
