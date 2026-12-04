import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Plus,
  Search,
  ShieldAlert,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import {
  API_BASE_URL,
  COMPLAINT_CATEGORIES,
  COMPLAINT_WORKFLOW_STEPS,
  getAuthHeaders,
  getStoredToken,
  getStoredUser,
  isOfficialUser,
  resolveImageUrl,
  verifySession,
} from '../../utils/api';
import { useLanguage } from '../../i18n/LanguageContext';
import './AdminComplaints.css';

const AdminComplaints = () => {
  const { t, translateCategory, translateStatus } = useLanguage();
  const token = getStoredToken();
  const [currentUser, setCurrentUser] = useState(getStoredUser());
  const [authChecked, setAuthChecked] = useState(false);

  const [complaints, setComplaints] = useState([]);
  const [villages, setVillages] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    resolvedTotal: 0,
    overdue: 0,
    rejected: 0,
  });

  const [view, setView] = useState('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [villageFilter, setVillageFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [lightboxImage, setLightboxImage] = useState('');

  // Assign state
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [assignRemark, setAssignRemark] = useState('');
  const [assignDueDate, setAssignDueDate] = useState('');
  const [showNewEmployee, setShowNewEmployee] = useState(false);
  const [newEmployee, setNewEmployee] = useState({
    name: '',
    employeeId: '',
    department: '',
    phone: '',
    village: '',
  });

  // Status update + resolution photos
  const [nextStatus, setNextStatus] = useState('');
  const [statusRemark, setStatusRemark] = useState('');
  const [resolutionFiles, setResolutionFiles] = useState([]);
  const [resolutionPreviews, setResolutionPreviews] = useState([]);

  // Rejection state
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [exporting, setExporting] = useState('');

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (view && view !== 'all') params.set('view', view);
    if (search.trim()) params.set('search', search.trim());
    if (categoryFilter !== 'all') params.set('category', categoryFilter);
    if (villageFilter !== 'all') params.set('village', villageFilter);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    return params.toString();
  }, [view, search, categoryFilter, villageFilter, statusFilter]);

  const fetchStatsAndEmployees = useCallback(async () => {
    try {
      const [statsRes, empRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/complaints/admin/stats`, {
          headers: getAuthHeaders(),
        }),
        fetch(`${API_BASE_URL}/api/complaints/admin/employees`, {
          headers: getAuthHeaders(),
        }),
      ]);
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
      if (empRes.ok) {
        const empData = await empRes.json();
        setEmployees(empData.employees || []);
      }
    } catch {
      // Handled by main fetch
    }
  }, []);

  const fetchComplaints = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const qs = buildQueryString();
      const res = await fetch(
        `${API_BASE_URL}/api/complaints/admin/all${qs ? `?${qs}` : ''}`,
        { headers: getAuthHeaders() }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load complaints.');
      }
      setComplaints(data.complaints || []);
      setVillages(data.villages || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, buildQueryString]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!token) {
        if (active) {
          setAuthChecked(true);
          setLoading(false);
        }
        return;
      }
      const session = await verifySession();
      if (!active) return;
      if (session.status === 'unauthorized') {
        setCurrentUser(null);
        setAuthChecked(true);
        setLoading(false);
        return;
      }
      setCurrentUser(session.user);
      setAuthChecked(true);
      if (isOfficialUser(session.user)) {
        await fetchStatsAndEmployees();
      } else {
        setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [token, fetchStatsAndEmployees]);

  useEffect(() => {
    if (authChecked && isOfficialUser(currentUser)) {
      fetchComplaints();
    }
  }, [authChecked, currentUser, fetchComplaints]);

  useEffect(() => {
    return () => {
      resolutionPreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [resolutionPreviews]);

  const openManageModal = (complaint) => {
    setSelectedComplaint(complaint);
    setSelectedEmployeeId(complaint.assignedTo?.employee || '');
    setAssignRemark('');
    setAssignDueDate(
      complaint.dueDate ? new Date(complaint.dueDate).toISOString().split('T')[0] : ''
    );
    setNextStatus(
      complaint.status === 'Rejected' ? 'Submitted' : complaint.status
    );
    setStatusRemark('');
    setRejectionReason(complaint.rejectionReason || '');
    resolutionPreviews.forEach((u) => URL.revokeObjectURL(u));
    setResolutionFiles([]);
    setResolutionPreviews([]);
    setActionMsg('');
    setError('');
  };

  const handleResolutionFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const combined = [...resolutionFiles, ...files].slice(0, 6);
    resolutionPreviews.forEach((u) => URL.revokeObjectURL(u));
    setResolutionFiles(combined);
    setResolutionPreviews(combined.map((f) => URL.createObjectURL(f)));
    e.target.value = '';
  };

  const removeResolutionFile = (index) => {
    URL.revokeObjectURL(resolutionPreviews[index]);
    setResolutionFiles((prev) => prev.filter((_, i) => i !== index));
    setResolutionPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const refreshAfterMutation = async (updatedComplaint) => {
    setSelectedComplaint(updatedComplaint);
    await Promise.all([fetchStatsAndEmployees(), fetchComplaints()]);
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setSubmittingAction(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/complaints/admin/employees`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(newEmployee),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add employee.');
      setEmployees((prev) => [...prev, data.employee]);
      setSelectedEmployeeId(data.employee._id);
      setNewEmployee({ name: '', employeeId: '', department: '', phone: '', village: '' });
      setShowNewEmployee(false);
      setActionMsg(`Employee ${data.employee.name} added.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleAssignComplaint = async (e) => {
    e.preventDefault();
    if (!selectedComplaint || !selectedEmployeeId) {
      setError('Please select an employee to assign.');
      return;
    }
    setSubmittingAction(true);
    setError('');
    setActionMsg('');
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/complaints/admin/${selectedComplaint._id}/assign`,
        {
          method: 'PATCH',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            employeeDbId: selectedEmployeeId,
            remark: assignRemark,
            dueDate: assignDueDate || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to assign complaint.');
      await refreshAfterMutation(data.complaint);
      setNextStatus(data.complaint.status);
      setAssignRemark('');
      setActionMsg(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    setSubmittingAction(true);
    setError('');
    setActionMsg('');
    try {
      const payload = new FormData();
      payload.append('status', nextStatus);
      payload.append('remark', statusRemark);
      resolutionFiles.forEach((f) => payload.append('images', f));

      const res = await fetch(
        `${API_BASE_URL}/api/complaints/admin/${selectedComplaint._id}/status`,
        {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: payload,
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update complaint.');
      await refreshAfterMutation(data.complaint);
      setStatusRemark('');
      resolutionPreviews.forEach((u) => URL.revokeObjectURL(u));
      setResolutionFiles([]);
      setResolutionPreviews([]);
      setActionMsg(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleRejectComplaint = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    if (!rejectionReason.trim()) {
      setError('Please enter a rejection reason.');
      return;
    }

    setSubmittingAction(true);
    setError('');
    setActionMsg('');
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/complaints/admin/${selectedComplaint._id}/reject`,
        {
          method: 'PATCH',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ rejectionReason }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to reject complaint.');
      await refreshAfterMutation(data.complaint);
      setActionMsg(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleExportReport = async (format) => {
    setExporting(format);
    setError('');
    try {
      const qs = buildQueryString();
      const url = `${API_BASE_URL}/api/complaints/admin/report?format=${format}${
        qs ? `&${qs}` : ''
      }`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to generate report.');
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `gramconnect-complaints-report.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting('');
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'Submitted':
        return 'badge-submitted';
      case 'Under Review':
        return 'badge-review';
      case 'Assigned':
        return 'badge-assigned';
      case 'In Progress':
        return 'badge-progress';
      case 'Resolved':
        return 'badge-resolved';
      case 'Closed':
        return 'badge-closed';
      case 'Rejected':
        return 'badge-rejected';
      default:
        return 'badge-submitted';
    }
  };

  if (authChecked && (!token || !isOfficialUser(currentUser))) {
    return (
      <div className="admin-complaints-page">
        <div className="admin-guard-card">
          <ShieldAlert size={44} className="guard-alert-icon" />
          <h2>{t('admin.officialRequired')}</h2>
          <p>{t('adminComp.officialGuardDesc')}</p>
          <Link to="/login" className="admin-primary-btn">
            {t('adminComp.signInOfficial')}
          </Link>
        </div>
      </div>
    );
  }

  const currentWorkflowIdx = selectedComplaint
    ? COMPLAINT_WORKFLOW_STEPS.indexOf(selectedComplaint.status)
    : 0;

  return (
    <div className="admin-complaints-page">
      <section className="admin-complaints-hero">
        <div className="admin-complaints-container">
          <Link to="/admin/admindashboard" className="admin-back-link">
            <ArrowLeft size={16} /> {t('adminComp.backDashboard')}
          </Link>
          <div className="hero-title-row">
            <div>
              <h1>{t('adminComp.title')}</h1>
              <p>{t('adminComp.subtitle')}</p>
            </div>
            <div className="report-btn-group">
              <button
                type="button"
                className="report-btn csv"
                onClick={() => handleExportReport('csv')}
                disabled={Boolean(exporting)}
              >
                <FileSpreadsheet size={16} />
                {exporting === 'csv' ? t('adminComp.exporting') : t('adminComp.exportCsv')}
              </button>
              <button
                type="button"
                className="report-btn pdf"
                onClick={() => handleExportReport('pdf')}
                disabled={Boolean(exporting)}
              >
                <Download size={16} />
                {exporting === 'pdf' ? t('adminComp.generating') : t('adminComp.exportPdf')}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="admin-complaints-container admin-complaints-body">
        {/* Stats Cards */}
        <div className="admin-stats-grid">
          <div className="admin-stat-box blue">
            <FileText size={26} />
            <div>
              <h3>{stats.total || 0}</h3>
              <span>{t('adminComp.totalCard')}</span>
            </div>
          </div>
          <div className="admin-stat-box amber">
            <Clock size={26} />
            <div>
              <h3>{stats.pending || 0}</h3>
              <span>{t('adminComp.pendingCard')}</span>
            </div>
          </div>
          <div className="admin-stat-box green">
            <CheckCircle2 size={26} />
            <div>
              <h3>{stats.resolvedTotal || 0}</h3>
              <span>{t('adminComp.resolvedCard')}</span>
            </div>
          </div>
          <div className="admin-stat-box red">
            <AlertTriangle size={26} />
            <div>
              <h3>{stats.overdue || 0}</h3>
              <span>{t('adminComp.overdueCard')}</span>
            </div>
          </div>
        </div>

        {/* View Tabs */}
        <div className="admin-view-tabs">
          {[
            { id: 'all', label: `${t('complaints.filterAll')} (${stats.total || 0})` },
            { id: 'pending', label: `${t('admin.pending')} (${stats.pending || 0})` },
            { id: 'resolved', label: `${t('admin.resolved')} (${stats.resolvedTotal || 0})` },
            { id: 'overdue', label: `${t('admin.overdue')} (${stats.overdue || 0})` },
            { id: 'rejected', label: `${t('admin.rejected')} (${stats.rejected || 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`admin-view-tab ${view === tab.id ? 'active' : ''}`}
              onClick={() => {
                setView(tab.id);
                setStatusFilter('all');
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="admin-filters-bar">
          <div className="filter-search">
            <Search size={16} />
            <input
              type="text"
              placeholder={t('adminComp.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-selects">
            <div className="filter-item">
              <Filter size={15} />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="all">{t('adminComp.allCategories')}</option>
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateCategory(cat)}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={villageFilter}
              onChange={(e) => setVillageFilter(e.target.value)}
              aria-label="Filter by village"
            >
              <option value="all">{t('adminComp.allVillages')}</option>
              {villages.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="all">{t('adminComp.allStatuses')}</option>
              {[...COMPLAINT_WORKFLOW_STEPS, 'Rejected'].map((s) => (
                <option key={s} value={s}>
                  {translateStatus(s)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="admin-banner error">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Table */}
        <div className="admin-table-card">
          {loading ? (
            <p className="table-placeholder">{t('adminComp.loading')}</p>
          ) : complaints.length === 0 ? (
            <p className="table-placeholder">{t('adminComp.empty')}</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-complaints-table">
                <thead>
                  <tr>
                    <th>{t('adminComp.colId')}</th>
                    <th>{t('adminComp.colIssue')}</th>
                    <th>{t('adminComp.colCategory')}</th>
                    <th>{t('adminComp.colVillage')}</th>
                    <th>{t('adminComp.colCitizen')}</th>
                    <th>{t('adminComp.colAssigned')}</th>
                    <th>{t('adminComp.colStatus')}</th>
                    <th>{t('adminComp.colSubmitted')}</th>
                    <th>{t('adminComp.colAction')}</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <span className="complaint-code">{c.complaintId}</span>
                      </td>
                      <td>
                        <strong>{c.title}</strong>
                        <div className="sub-cell">{c.location}</div>
                      </td>
                      <td>{translateCategory(c.category)}</td>
                      <td>{c.village}</td>
                      <td>
                        {c.citizen?.fullName || c.citizenName || t('auth.citizen')}
                        <div className="sub-cell">{c.citizen?.phone || c.citizenPhone}</div>
                      </td>
                      <td>
                        {c.assignedTo?.name ? (
                          <>
                            <strong>{c.assignedTo.name}</strong>
                            <div className="sub-cell">{c.assignedTo.department}</div>
                          </>
                        ) : (
                          <span className="unassigned-text">{t('adminComp.unassigned')}</span>
                        )}
                      </td>
                      <td>
                        <div className="status-stack">
                          <span className={`status-badge ${getStatusClass(c.status)}`}>
                            {translateStatus(c.status)}
                          </span>
                          {c.isOverdue && <span className="status-badge badge-overdue">{translateStatus('Overdue')}</span>}
                        </div>
                      </td>
                      <td>
                        {new Date(c.createdAt).toLocaleDateString()}
                        <div className="sub-cell">
                          {t('adminComp.duePrefix')} {c.dueDate ? new Date(c.dueDate).toLocaleDateString() : 'N/A'}
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="manage-row-btn"
                          onClick={() => openManageModal(c)}
                        >
                          <Eye size={15} /> {t('adminComp.manageBtn')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Manage Complaint Modal */}
      {selectedComplaint && (
        <div
          className="admin-modal-overlay"
          onClick={() => setSelectedComplaint(null)}
        >
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <span className="complaint-code">{selectedComplaint.complaintId}</span>
                <h2>{selectedComplaint.title}</h2>
                <p>
                  {translateCategory(selectedComplaint.category)} • {selectedComplaint.village} —{' '}
                  {selectedComplaint.location}
                </p>
              </div>
              <button
                type="button"
                className="modal-x-btn"
                onClick={() => setSelectedComplaint(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="admin-modal-body">
              {actionMsg && (
                <div className="admin-banner success">
                  <CheckCircle2 size={18} />
                  <span>{actionMsg}</span>
                </div>
              )}
              {error && (
                <div className="admin-banner error">
                  <AlertTriangle size={18} />
                  <span>{error}</span>
                </div>
              )}

              <div className="admin-details-grid">
                <div className="detail-panel">
                  <h4>{t('adminComp.citizenDetails')}</h4>
                  <p>
                    <strong>{t('auth.fullName')}:</strong>{' '}
                    {selectedComplaint.citizen?.fullName || selectedComplaint.citizenName}
                  </p>
                  <p>
                    <strong>{t('auth.phone')}:</strong>{' '}
                    {selectedComplaint.citizen?.phone || selectedComplaint.citizenPhone || 'N/A'}
                  </p>
                  <p>
                    <strong>{t('auth.email')}:</strong>{' '}
                    {selectedComplaint.citizen?.email || selectedComplaint.citizenEmail || 'N/A'}
                  </p>
                  <p>
                    <strong>{t('auth.village')}:</strong> {selectedComplaint.village}
                  </p>
                  <p>
                    <strong>Location:</strong> {selectedComplaint.location}
                  </p>
                </div>

                <div className="detail-panel">
                  <h4>{t('adminComp.statusSla')}</h4>
                  <p>
                    <strong>{t('adminComp.colStatus')}:</strong>{' '}
                    <span className={`status-badge ${getStatusClass(selectedComplaint.status)}`}>
                      {translateStatus(selectedComplaint.status)}
                    </span>{' '}
                    {selectedComplaint.isOverdue && (
                      <span className="status-badge badge-overdue">{translateStatus('Overdue')}</span>
                    )}
                  </p>
                  <p>
                    <strong>{t('complaints.modalSubmitted')}</strong>{' '}
                    {new Date(selectedComplaint.createdAt).toLocaleString()}
                  </p>
                  <p>
                    <strong>{t('adminComp.duePrefix')}</strong>{' '}
                    {selectedComplaint.dueDate
                      ? new Date(selectedComplaint.dueDate).toLocaleDateString()
                      : 'N/A'}
                  </p>
                  <p>
                    <strong>{t('adminComp.colAssigned')}:</strong>{' '}
                    {selectedComplaint.assignedTo?.name
                      ? `${selectedComplaint.assignedTo.name} (${selectedComplaint.assignedTo.department})`
                      : t('adminComp.unassigned')}
                  </p>
                  {selectedComplaint.feedback?.rating && (
                    <p>
                      <strong>{t('complaints.feedbackTitle')}:</strong> {selectedComplaint.feedback.rating}/5{' '}
                      {selectedComplaint.feedback.comment
                        ? `— "${selectedComplaint.feedback.comment}"`
                        : ''}
                    </p>
                  )}
                </div>
              </div>

              <div className="detail-panel">
                <h4>{t('adminComp.complaintDesc')}</h4>
                <p>{selectedComplaint.description}</p>
              </div>

              {/* Citizen Images & Resolution Photos */}
              <div className="admin-photos-row">
                <div className="detail-panel">
                  <h4>{t('adminComp.citizenImages')} ({selectedComplaint.images?.length || 0})</h4>
                  {selectedComplaint.images?.length > 0 ? (
                    <div className="admin-photo-grid">
                      {selectedComplaint.images.map((img, i) => (
                        <img
                          key={`${img}-${i}`}
                          src={resolveImageUrl(img)}
                          alt={`Complaint ${i + 1}`}
                          onClick={() => setLightboxImage(resolveImageUrl(img))}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="muted-note">{t('adminComp.noCitizenImages')}</p>
                  )}
                </div>

                <div className="detail-panel">
                  <h4>
                    {t('adminComp.resPhotos')} ({selectedComplaint.resolutionImages?.length || 0})
                  </h4>
                  {selectedComplaint.resolutionImages?.length > 0 ? (
                    <div className="admin-photo-grid">
                      {selectedComplaint.resolutionImages.map((img, i) => (
                        <img
                          key={`${img}-${i}`}
                          src={resolveImageUrl(img)}
                          alt={`Resolution ${i + 1}`}
                          onClick={() => setLightboxImage(resolveImageUrl(img))}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="muted-note">{t('adminComp.noResPhotos')}</p>
                  )}
                </div>
              </div>

              {/* Action Forms (disabled for Closed/Rejected except view) */}
              {!['Rejected', 'Closed'].includes(selectedComplaint.status) && (
                <div className="admin-actions-grid">
                  {/* 1. Assign Employee */}
                  <div className="action-box">
                    <div className="action-box-header">
                      <h4>
                        <UserPlus size={17} /> {t('adminComp.assignTitle')}
                      </h4>
                      <button
                        type="button"
                        className="tiny-link-btn"
                        onClick={() => setShowNewEmployee((v) => !v)}
                      >
                        <Plus size={14} /> {showNewEmployee ? t('adminComp.cancel') : t('adminComp.newEmployee')}
                      </button>
                    </div>

                    {showNewEmployee && (
                      <form onSubmit={handleAddEmployee} className="new-employee-form">
                        <input
                          type="text"
                          placeholder="Employee Name *"
                          value={newEmployee.name}
                          onChange={(e) =>
                            setNewEmployee({ ...newEmployee, name: e.target.value })
                          }
                          required
                        />
                        <input
                          type="text"
                          placeholder="Employee ID *"
                          value={newEmployee.employeeId}
                          onChange={(e) =>
                            setNewEmployee({ ...newEmployee, employeeId: e.target.value })
                          }
                          required
                        />
                        <input
                          type="text"
                          placeholder="Department (e.g. Water Works) *"
                          value={newEmployee.department}
                          onChange={(e) =>
                            setNewEmployee({ ...newEmployee, department: e.target.value })
                          }
                          required
                        />
                        <input
                          type="tel"
                          placeholder="Phone *"
                          value={newEmployee.phone}
                          onChange={(e) =>
                            setNewEmployee({ ...newEmployee, phone: e.target.value })
                          }
                          required
                        />
                        <button
                          type="submit"
                          className="admin-secondary-btn"
                          disabled={submittingAction}
                        >
                          {t('adminComp.saveEmployee')}
                        </button>
                      </form>
                    )}

                    <form onSubmit={handleAssignComplaint} className="action-form">
                      <select
                        value={selectedEmployeeId}
                        onChange={(e) => setSelectedEmployeeId(e.target.value)}
                        required
                      >
                        <option value="">{t('adminComp.selectEmployee')}</option>
                        {employees.map((emp) => (
                          <option key={emp._id} value={emp._id}>
                            {emp.name} — {emp.department} ({emp.employeeId})
                          </option>
                        ))}
                      </select>

                      <label className="small-label">{t('adminComp.targetDueDate')}</label>
                      <input
                        type="date"
                        value={assignDueDate}
                        onChange={(e) => setAssignDueDate(e.target.value)}
                      />

                      <textarea
                        rows={2}
                        placeholder={t('adminComp.assignRemarkPlaceholder')}
                        value={assignRemark}
                        onChange={(e) => setAssignRemark(e.target.value)}
                      />

                      <button
                        type="submit"
                        className="admin-primary-btn"
                        disabled={submittingAction}
                      >
                        {t('adminComp.assignBtn')}
                      </button>
                    </form>
                  </div>

                  {/* 2. Update Status & Upload Resolution Photos */}
                  <div className="action-box">
                    <h4>
                      <CheckCircle2 size={17} /> {t('adminComp.updateTitle')}
                    </h4>
                    <form onSubmit={handleUpdateStatus} className="action-form">
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value)}
                      >
                        {COMPLAINT_WORKFLOW_STEPS.map((step, idx) => (
                          <option
                            key={step}
                            value={step}
                            disabled={idx < currentWorkflowIdx}
                          >
                            {translateStatus(step)}
                          </option>
                        ))}
                      </select>

                      <textarea
                        rows={2}
                        placeholder={t('adminComp.statusRemarkPlaceholder')}
                        value={statusRemark}
                        onChange={(e) => setStatusRemark(e.target.value)}
                      />

                      <label className="resolution-upload-btn">
                        <Camera size={16} /> {t('adminComp.uploadResPhotos')}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          multiple
                          onChange={handleResolutionFileChange}
                        />
                      </label>

                      {resolutionPreviews.length > 0 && (
                        <div className="resolution-preview-row">
                          {resolutionPreviews.map((url, idx) => (
                            <div key={url} className="res-thumb">
                              <img src={url} alt={`Resolution upload ${idx + 1}`} />
                              <button
                                type="button"
                                onClick={() => removeResolutionFile(idx)}
                                aria-label="Remove"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        type="submit"
                        className="admin-success-btn"
                        disabled={submittingAction}
                      >
                        {t('adminComp.saveProgress')}
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* 3. Reject Invalid Complaint */}
              {!['Resolved', 'Closed', 'Rejected'].includes(selectedComplaint.status) && (
                <div className="reject-box">
                  <h4>
                    <XCircle size={17} /> {t('adminComp.rejectTitle')}
                  </h4>
                  <form onSubmit={handleRejectComplaint} className="reject-form">
                    <textarea
                      rows={2}
                      placeholder={t('adminComp.rejectPlaceholder')}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="admin-danger-btn"
                      disabled={submittingAction}
                    >
                      {t('adminComp.rejectBtn')}
                    </button>
                  </form>
                </div>
              )}

              {/* Remarks Timeline */}
              <div className="detail-panel">
                <h4>{t('adminComp.timelineTitle')}</h4>
                <div className="admin-timeline">
                  {(selectedComplaint.remarksHistory || []).map((entry, i) => (
                    <div key={entry._id || i} className="admin-timeline-item">
                      <div className="timeline-head">
                        <span className={`status-badge ${getStatusClass(entry.status)}`}>
                          {translateStatus(entry.status)}
                        </span>
                        <span className="sub-cell">
                          {entry.updatedByName || 'System'} ({entry.updatedByRole || 'user'}) •{' '}
                          {new Date(entry.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p>{entry.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {lightboxImage && (
        <div className="lightbox-overlay" onClick={() => setLightboxImage('')}>
          <img src={lightboxImage} alt="Full preview" />
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightboxImage('')}
          >
            <X size={24} />
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminComplaints;
