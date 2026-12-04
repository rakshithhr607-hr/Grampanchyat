import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  FileCheck2,
  History,
  Image as ImageIcon,
  MapPin,
  MessageSquarePlus,
  Search,
  Send,
  Star,
  UserCheck,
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
import './Complaints.css';

const Complaints = () => {
  const navigate = useNavigate();
  const { t, translateCategory, translateStatus } = useLanguage();
  const [token, setToken] = useState(getStoredToken());

  const [currentUser, setCurrentUser] = useState(getStoredUser());
  const [activeTab, setActiveTab] = useState('register');
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successComplaint, setSuccessComplaint] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    category: '',
    village: getStoredUser()?.village || '',
    location: '',
    description: '',
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);

  const [trackId, setTrackId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [lightboxImage, setLightboxImage] = useState('');

  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const loadUserAndComplaints = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const session = await verifySession();
      if (session.status === 'unauthenticated' || session.status === 'unauthorized') {
        setToken(null);
        setCurrentUser(null);
        setLoading(false);
        return;
      }
      const user = session.user;
      setCurrentUser(user);
      if (user?.village) {
        setFormData((prev) => ({
          ...prev,
          village: prev.village || user.village,
        }));
      }
      if (isOfficialUser(user)) {
        setLoading(false);
        return;
      }

      const res = await fetch(`${API_BASE_URL}/api/complaints/my`, {
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        setToken(null);
        setCurrentUser(null);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load your complaints.');
      }
      setComplaints(data.complaints || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUserAndComplaints();
  }, [loadUserAndComplaints]);

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const combined = [...selectedFiles, ...files].slice(0, 6);
    if (selectedFiles.length + files.length > 6) {
      setError('You can attach a maximum of 6 images per complaint.');
    } else {
      setError('');
    }

    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    setSelectedFiles(combined);
    setPreviewUrls(combined.map((file) => URL.createObjectURL(file)));
    e.target.value = '';
  };

  const removeSelectedFile = (index) => {
    URL.revokeObjectURL(previewUrls[index]);
    const nextFiles = selectedFiles.filter((_, idx) => idx !== index);
    const nextUrls = previewUrls.filter((_, idx) => idx !== index);
    setSelectedFiles(nextFiles);
    setPreviewUrls(nextUrls);
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!token) {
      navigate('/login');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccessComplaint(null);

    try {
      const payload = new FormData();
      payload.append('title', formData.title.trim());
      payload.append('category', formData.category);
      payload.append('village', formData.village.trim());
      payload.append('location', formData.location.trim());
      payload.append('description', formData.description.trim());
      selectedFiles.forEach((file) => payload.append('images', file));

      const res = await fetch(`${API_BASE_URL}/api/complaints`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: payload,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to register complaint.');
      }

      setSuccessComplaint(data.complaint);
      setComplaints((prev) => [data.complaint, ...prev]);
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      setSelectedFiles([]);
      setPreviewUrls([]);
      setFormData({
        title: '',
        category: '',
        village: currentUser?.village || formData.village,
        location: '',
        description: '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackById = async (e) => {
    e.preventDefault();
    if (!trackId.trim()) return;
    setError('');

    try {
      const res = await fetch(
        `${API_BASE_URL}/api/complaints/my/${encodeURIComponent(trackId.trim())}`,
        { headers: getAuthHeaders() }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Complaint not found.');
      }
      openComplaintModal(data.complaint);
    } catch (err) {
      setError(err.message);
    }
  };

  const openComplaintModal = (complaint) => {
    setSelectedComplaint(complaint);
    setFeedbackRating(complaint.feedback?.rating || 5);
    setFeedbackComment(complaint.feedback?.comment || '');
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    setSubmittingFeedback(true);
    setError('');
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/complaints/my/${selectedComplaint.complaintId}/feedback`,
        {
          method: 'PATCH',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            rating: feedbackRating,
            comment: feedbackComment,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit feedback.');
      }
      setSelectedComplaint(data.complaint);
      setComplaints((prev) =>
        prev.map((c) => (c._id === data.complaint._id ? data.complaint : c))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingFeedback(false);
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

  const filteredComplaints = complaints.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (trackId.trim()) {
      const q = trackId.trim().toLowerCase();
      return (
        item.complaintId?.toLowerCase().includes(q) ||
        item.title?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const stats = {
    total: complaints.length,
    active: complaints.filter((c) =>
      ['Submitted', 'Under Review', 'Assigned', 'In Progress'].includes(c.status)
    ).length,
    resolved: complaints.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length,
    rejected: complaints.filter((c) => c.status === 'Rejected').length,
  };

  if (!token) {
    return (
      <div className="complaints-page">
        <div className="complaints-guard-card">
          <AlertCircle size={44} className="guard-icon" />
          <h2>{t('complaints.loginRequiredTitle')}</h2>
          <p>{t('complaints.loginRequiredDesc')}</p>
          <Link to="/login" className="complaint-primary-btn">
            {t('complaints.goToLogin')}
          </Link>
        </div>
      </div>
    );
  }

  if (isOfficialUser(currentUser)) {
    return (
      <div className="complaints-page">
        <div className="complaints-guard-card">
          <UserCheck size={44} className="guard-icon" />
          <h2>{t('complaints.officialGuardTitle')}</h2>
          <p>{t('complaints.officialGuardDesc')} ({currentUser?.role})</p>
          <div className="guard-actions">
            <Link to="/admin/complaints" className="complaint-primary-btn">
              {t('complaints.openManage')}
            </Link>
            <Link to="/admin/admindashboard" className="complaint-secondary-btn">
              {t('complaints.backDashboard')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeStepIndex = selectedComplaint
    ? COMPLAINT_WORKFLOW_STEPS.indexOf(selectedComplaint.status)
    : -1;

  return (
    <div className="complaints-page">
      <section className="complaints-hero">
        <div className="complaints-hero-inner">
          <div>
            <h1>{t('complaints.heroTitle')}</h1>
            <p>{t('complaints.heroSubtitle')}</p>
          </div>
          <div className="complaints-kpi-row">
            <div className="complaints-kpi-card">
              <span className="kpi-value">{stats.total}</span>
              <span className="kpi-label">{t('complaints.totalFiled')}</span>
            </div>
            <div className="complaints-kpi-card">
              <span className="kpi-value">{stats.active}</span>
              <span className="kpi-label">{t('complaints.inProgress')}</span>
            </div>
            <div className="complaints-kpi-card">
              <span className="kpi-value">{stats.resolved}</span>
              <span className="kpi-label">{t('complaints.resolved')}</span>
            </div>
            <div className="complaints-kpi-card">
              <span className="kpi-value">{stats.rejected}</span>
              <span className="kpi-label">{t('complaints.rejected')}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="complaints-container">
        <div className="complaints-tabs">
          <button
            type="button"
            className={`complaints-tab ${activeTab === 'register' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('register');
              setError('');
            }}
          >
            <MessageSquarePlus size={18} /> {t('complaints.tabRegister')}
          </button>
          <button
            type="button"
            className={`complaints-tab ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('history');
              setError('');
            }}
          >
            <History size={18} /> {t('complaints.tabHistory')} ({complaints.length})
          </button>
        </div>

        {error && (
          <div className="complaints-alert error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {successComplaint && (
          <div className="complaints-alert success">
            <CheckCircle2 size={20} />
            <div className="success-content">
              <strong>{t('complaints.regSuccessTitle')}</strong>
              <p>
                {t('complaints.regSuccessId')}{' '}
                <span className="complaint-id-pill">{successComplaint.complaintId}</span>.{' '}
                {t('complaints.regSuccessHint')}
              </p>
            </div>
            <button
              type="button"
              className="complaint-secondary-btn"
              onClick={() => {
                setActiveTab('history');
                openComplaintModal(successComplaint);
              }}
            >
              {t('complaints.trackNow')}
            </button>
          </div>
        )}

        {activeTab === 'register' && (
          <div className="complaints-card">
            <div className="complaints-card-header">
              <h2>{t('complaints.formTitle')}</h2>
              <p>{t('complaints.formSubtitle')}</p>
            </div>

            <form className="complaint-form" onSubmit={handleSubmitComplaint}>
              <div className="complaint-form-grid">
                <div className="complaint-field">
                  <label htmlFor="complaint-category">{t('complaints.categoryLabel')}</label>
                  <select
                    id="complaint-category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                  >
                    <option value="">{t('complaints.selectCategory')}</option>
                    {COMPLAINT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {translateCategory(cat)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="complaint-field">
                  <label htmlFor="complaint-village">{t('complaints.villageLabel')}</label>
                  <input
                    id="complaint-village"
                    type="text"
                    placeholder={t('complaints.villagePlaceholder')}
                    value={formData.village}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="complaint-form-grid">
                <div className="complaint-field">
                  <label htmlFor="complaint-title">{t('complaints.titleLabel')}</label>
                  <input
                    id="complaint-title"
                    type="text"
                    placeholder={t('complaints.titlePlaceholder')}
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    maxLength={200}
                    required
                  />
                </div>

                <div className="complaint-field">
                  <label htmlFor="complaint-location">{t('complaints.locationLabel')}</label>
                  <div className="input-with-icon">
                    <MapPin size={16} />
                    <input
                      id="complaint-location"
                      type="text"
                      placeholder={t('complaints.locationPlaceholder')}
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      maxLength={300}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="complaint-field">
                <label htmlFor="complaint-description">{t('complaints.descriptionLabel')}</label>
                <textarea
                  id="complaint-description"
                  rows={4}
                  placeholder={t('complaints.descriptionPlaceholder')}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  maxLength={3000}
                  required
                />
              </div>

              <div className="complaint-field">
                <label htmlFor="complaint-images">
                  {t('complaints.uploadLabel')}
                </label>
                <label htmlFor="complaint-images" className="upload-dropzone">
                  <Camera size={24} />
                  <span>{t('complaints.uploadDropzone')}</span>
                  <input
                    id="complaint-images"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    onChange={handleFileChange}
                  />
                </label>

                {previewUrls.length > 0 && (
                  <div className="image-preview-grid">
                    {previewUrls.map((url, idx) => (
                      <div key={url} className="preview-thumb">
                        <img src={url} alt={`Complaint preview ${idx + 1}`} />
                        <button
                          type="button"
                          className="remove-thumb-btn"
                          onClick={() => removeSelectedFile(idx)}
                          aria-label="Remove image"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-submit-row">
                <button type="submit" className="complaint-primary-btn" disabled={submitting}>
                  <Send size={16} />
                  {submitting ? t('complaints.submittingBtn') : t('complaints.submitBtn')}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="complaints-card">
            <div className="complaints-card-header history-header">
              <div>
                <h2>{t('complaints.historyTitle')}</h2>
                <p>{t('complaints.historySubtitle')}</p>
              </div>

              <form className="track-search-bar" onSubmit={handleTrackById}>
                <div className="input-with-icon">
                  <Search size={16} />
                  <input
                    type="text"
                    placeholder={t('complaints.trackPlaceholder')}
                    value={trackId}
                    onChange={(e) => setTrackId(e.target.value)}
                  />
                </div>
                <button type="submit" className="complaint-primary-btn">
                  {t('complaints.trackBtn')}
                </button>
              </form>
            </div>

            <div className="history-filters">
              {['all', ...COMPLAINT_WORKFLOW_STEPS, 'Rejected'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`status-filter-pill ${statusFilter === st ? 'active' : ''}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === 'all' ? t('complaints.filterAll') : translateStatus(st)}
                </button>
              ))}
            </div>

            {loading ? (
              <p className="empty-hint">{t('complaints.loading')}</p>
            ) : filteredComplaints.length === 0 ? (
              <div className="empty-complaints">
                <FileCheck2 size={42} />
                <h3>{t('complaints.emptyTitle')}</h3>
                <p>{t('complaints.emptyDesc')}</p>
                <button
                  type="button"
                  className="complaint-primary-btn"
                  onClick={() => setActiveTab('register')}
                >
                  {t('complaints.registerOne')}
                </button>
              </div>
            ) : (
              <div className="complaints-history-grid">
                {filteredComplaints.map((c) => (
                  <div key={c._id} className="history-item-card">
                    <div className="history-item-top">
                      <span className="complaint-id-pill">{c.complaintId}</span>
                      <div className="badge-group">
                        {c.isOverdue && <span className="status-badge badge-overdue">{translateStatus('Overdue')}</span>}
                        <span className={`status-badge ${getStatusClass(c.status)}`}>
                          {translateStatus(c.status)}
                        </span>
                      </div>
                    </div>

                    <h3 className="history-item-title">{c.title}</h3>
                    <p className="history-item-meta">
                      <strong>{translateCategory(c.category)}</strong> • {c.village} ({c.location})
                    </p>
                    <p className="history-item-desc">{c.description}</p>

                    <div className="history-item-footer">
                      <span className="history-date">
                        <Clock size={14} /> {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                      <span className="history-photos-count">
                        <ImageIcon size={14} /> {(c.images?.length || 0)} {t('complaints.photosCount')}
                      </span>
                      <button
                        type="button"
                        className="view-details-btn"
                        onClick={() => openComplaintModal(c)}
                      >
                        {t('complaints.trackRemarks')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Complaint Details & Status Tracker Modal */}
      {selectedComplaint && (
        <div className="complaint-modal-overlay" onClick={() => setSelectedComplaint(null)}>
          <div className="complaint-modal" onClick={(e) => e.stopPropagation()}>
            <div className="complaint-modal-header">
              <div>
                <span className="complaint-id-pill">{selectedComplaint.complaintId}</span>
                <h2>{selectedComplaint.title}</h2>
                <p>
                  {translateCategory(selectedComplaint.category)} • {selectedComplaint.village} —{' '}
                  {selectedComplaint.location}
                </p>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setSelectedComplaint(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="complaint-modal-body">
              {/* Status Tracker */}
              {selectedComplaint.status === 'Rejected' ? (
                <div className="rejected-banner">
                  <XCircle size={22} />
                  <div>
                    <strong>{t('complaints.modalRejected')}</strong>
                    <p>{t('complaints.modalReason')} {selectedComplaint.rejectionReason || 'Marked invalid by official.'}</p>
                  </div>
                </div>
              ) : (
                <div className="workflow-stepper">
                  {COMPLAINT_WORKFLOW_STEPS.map((step, index) => {
                    const completed = activeStepIndex >= index;
                    const current = activeStepIndex === index;
                    return (
                      <div
                        key={step}
                        className={`workflow-step ${completed ? 'completed' : ''} ${
                          current ? 'current' : ''
                        }`}
                      >
                        <div className="step-circle">{index + 1}</div>
                        <span className="step-label">{translateStatus(step)}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="modal-info-grid">
                <div className="modal-info-box">
                  <h4>{t('complaints.modalDesc')}</h4>
                  <p>{selectedComplaint.description}</p>
                </div>
                <div className="modal-info-box">
                  <h4>{t('complaints.modalAssignDates')}</h4>
                  <p>
                    <strong>{t('complaints.modalSubmitted')}</strong>{' '}
                    {new Date(selectedComplaint.createdAt).toLocaleString()}
                  </p>
                  <p>
                    <strong>{t('complaints.modalTargetDate')}</strong>{' '}
                    {selectedComplaint.dueDate
                      ? new Date(selectedComplaint.dueDate).toLocaleDateString()
                      : 'N/A'}
                  </p>
                  <p>
                    <strong>{t('complaints.modalAssignedEmp')}</strong>{' '}
                    {selectedComplaint.assignedTo?.name
                      ? `${selectedComplaint.assignedTo.name} (${selectedComplaint.assignedTo.department}${
                          selectedComplaint.assignedTo.phone
                            ? `, ${selectedComplaint.assignedTo.phone}`
                            : ''
                        })`
                      : t('complaints.notAssigned')}
                  </p>
                </div>
              </div>

              {/* Citizen Uploaded Images */}
              {selectedComplaint.images?.length > 0 && (
                <div className="modal-images-section">
                  <h4>{t('complaints.yourPhotos')}</h4>
                  <div className="modal-image-grid">
                    {selectedComplaint.images.map((img, i) => (
                      <img
                        key={`${img}-${i}`}
                        src={resolveImageUrl(img)}
                        alt={`Submitted evidence ${i + 1}`}
                        onClick={() => setLightboxImage(resolveImageUrl(img))}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Resolution Images */}
              {selectedComplaint.resolutionImages?.length > 0 && (
                <div className="modal-images-section">
                  <h4>{t('complaints.resPhotos')}</h4>
                  <div className="modal-image-grid">
                    {selectedComplaint.resolutionImages.map((img, i) => (
                      <img
                        key={`${img}-${i}`}
                        src={resolveImageUrl(img)}
                        alt={`Resolution proof ${i + 1}`}
                        onClick={() => setLightboxImage(resolveImageUrl(img))}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Remarks Timeline */}
              <div className="remarks-timeline-section">
                <h4>{t('complaints.timelineTitle')}</h4>
                <div className="remarks-timeline">
                  {(selectedComplaint.remarksHistory || []).map((entry, idx) => (
                    <div key={entry._id || idx} className="timeline-entry">
                      <div className="timeline-dot" />
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <span className={`status-badge ${getStatusClass(entry.status)}`}>
                            {translateStatus(entry.status)}
                          </span>
                          <span className="timeline-meta">
                            {entry.updatedByName || 'System'}{' '}
                            {entry.updatedByRole ? `(${entry.updatedByRole})` : ''} •{' '}
                            {new Date(entry.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p>{entry.message}</p>
                        {entry.images?.length > 0 && (
                          <div className="timeline-thumbs">
                            {entry.images.map((img, j) => (
                              <img
                                key={`${img}-${j}`}
                                src={resolveImageUrl(img)}
                                alt={`Update attachment ${j + 1}`}
                                onClick={() => setLightboxImage(resolveImageUrl(img))}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Citizen Feedback after Resolution */}
              {['Resolved', 'Closed'].includes(selectedComplaint.status) && (
                <div className="feedback-section">
                  <h4>{t('complaints.feedbackTitle')}</h4>
                  {selectedComplaint.feedback?.submittedAt ? (
                    <div className="feedback-submitted-box">
                      <div className="stars-display">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={18}
                            className={
                              star <= selectedComplaint.feedback.rating
                                ? 'star-filled'
                                : 'star-empty'
                            }
                          />
                        ))}
                        <span>({selectedComplaint.feedback.rating}/5)</span>
                      </div>
                      {selectedComplaint.feedback.comment && (
                        <p>{selectedComplaint.feedback.comment}</p>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitFeedback} className="feedback-form">
                      <div className="star-picker">
                        <span>{t('complaints.ratePrompt')}</span>
                        <div className="stars-row">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              className="star-btn"
                              onClick={() => setFeedbackRating(star)}
                            >
                              <Star
                                size={22}
                                className={
                                  star <= feedbackRating ? 'star-filled' : 'star-empty'
                                }
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        placeholder={t('complaints.feedbackPlaceholder')}
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="complaint-primary-btn"
                        disabled={submittingFeedback}
                      >
                        {submittingFeedback ? t('complaints.saving') : t('complaints.submitFeedback')}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full-size Image Lightbox */}
      {lightboxImage && (
        <div className="lightbox-overlay" onClick={() => setLightboxImage('')}>
          <img src={lightboxImage} alt="Complaint full view" />
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightboxImage('')}
            aria-label="Close image"
          >
            <X size={24} />
          </button>
        </div>
      )}
    </div>
  );
};

export default Complaints;
