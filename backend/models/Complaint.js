import mongoose from 'mongoose';

export const COMPLAINT_CATEGORIES = [
  'Water Supply',
  'Road Maintenance',
  'Electricity',
  'Sanitation',
  'Drainage',
  'Street Lights',
  'Healthcare',
  'Education',
  'Public Property',
  'Other',
];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Rejected',
];

const remarkSchema = new mongoose.Schema(
  {
    status: { type: String, enum: COMPLAINT_STATUSES },
    message: { type: String, required: true, trim: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedByName: { type: String, trim: true },
    updatedByRole: { type: String, trim: true },
    images: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    citizenName: { type: String, trim: true },
    citizenPhone: { type: String, trim: true },
    citizenEmail: { type: String, trim: true },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    village: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    images: {
      type: [String],
      default: [],
    },
    resolutionImages: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Submitted',
      index: true,
    },
    assignedTo: {
      employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
      employeeId: { type: String, trim: true },
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      department: { type: String, trim: true },
      assignedAt: { type: Date },
      assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    dueDate: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    remarksHistory: {
      type: [remarkSchema],
      default: [],
    },
    feedback: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true, maxlength: 1000 },
      submittedAt: { type: Date },
    },
    resolvedAt: { type: Date },
    closedAt: { type: Date },
    rejectedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

complaintSchema.virtual('isOverdue').get(function isOverdueGetter() {
  if (['Resolved', 'Closed', 'Rejected'].includes(this.status)) {
    return false;
  }
  return Boolean(this.dueDate && new Date() > new Date(this.dueDate));
});

const Complaint = mongoose.model('Complaint', complaintSchema);

export default Complaint;
