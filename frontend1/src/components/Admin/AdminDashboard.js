import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './AdminDashboard.css';
import { API_BASE_URL, clearStoredAuth, getStoredToken, isOfficialUser, verifySession } from '../../utils/api';
import { useLanguage } from '../../i18n/LanguageContext';

import {
  FileText,
  ClipboardList,
  CheckCircle2,
  XCircle,
  AlertCircle,
  AlertTriangle,
  ShieldCheck,
  Users,
  Megaphone,
  CalendarCheck,
} from 'lucide-react';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [applications, setApplications] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [complaintStats, setComplaintStats] = useState({
    total: 0,
    pending: 0,
    resolvedTotal: 0,
    overdue: 0,
    rejected: 0,
  });
  const [schemes, setSchemes] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [error, setError] = useState(null);

  const fetchApplications = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('https://gramconnect.onrender.com/api/certificates/all', {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      const data = await res.json();
      return data.certificates || [];
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  };

  const fetchGrievances = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('https://gramconnect.onrender.com/api/grievances/counts', {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      const data = await res.json();
      let arr = [];
      for (let i = 0; i < (data.pending || 0); i++) arr.push({ status: 'pending' });
      for (let i = 0; i < (data.resolved || 0); i++) arr.push({ status: 'resolved' });
      for (let i = 0; i < (data['in-progress'] || 0); i++) arr.push({ status: 'in-progress' });
      for (let i = 0; i < (data.rejected || 0); i++) arr.push({ status: 'rejected' });
      return arr;
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  };

  const fetchComplaintStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/complaints/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return { total: 0, pending: 0, resolvedTotal: 0, overdue: 0, rejected: 0 };
      return await res.json();
    } catch {
      return { total: 0, pending: 0, resolvedTotal: 0, overdue: 0, rejected: 0 };
    }
  };

  const fetchSchemes = async () => [];
  const fetchNotices = async () => [];

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [apps, grievancesData, complaintsData, schemesData, noticesData] = await Promise.all([
        fetchApplications(),
        fetchGrievances(),
        fetchComplaintStats(),
        fetchSchemes(),
        fetchNotices(),
      ]);
      setApplications(apps);
      setGrievances(grievancesData);
      setComplaintStats(complaintsData);
      setSchemes(schemesData);
      setNotices(noticesData);
    } catch {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initDashboard = async () => {
      const token = getStoredToken();
      if (!token) {
        navigate('/login', { replace: true });
        return;
      }

      const session = await verifySession();
      if (!active) return;

      if (session.status === 'unauthenticated' || session.status === 'unauthorized') {
        clearStoredAuth();
        navigate('/login', { replace: true });
        return;
      }

      if (!isOfficialUser(session.user)) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }

      await loadAllData();
    };

    initDashboard();
    return () => {
      active = false;
    };
  }, [loadAllData, navigate]);

  const stats = {
    applications: {
      total: applications.length,
      pending: applications.filter(app => app.status === 'Pending').length,
      approved: applications.filter(app => app.status === 'Approved').length,
      rejected: applications.filter(app => app.status === 'Rejected').length,
    },
    grievances: {
      total: grievances.length,
      pending: grievances.filter(g => g.status === 'pending').length,
      resolved: grievances.filter(g => g.status === 'resolved').length,
      inProgress: grievances.filter(g => g.status === 'in-progress').length,
    },
    schemes: {
      total: schemes.length,
      active: schemes.filter(s => s.status === 'active').length,
      inactive: schemes.filter(s => s.status === 'inactive').length,
    },
    community: {
      totalNotices: notices.length,
      activeNotices: notices.filter(n => n.status === 'active').length,
      meetings: notices.filter(n => n.type === 'meeting').length,
    },
  };

  if (loading) {
    return <div className="admin-dashboard"><p>{t('admin.loading')}</p></div>;
  }

  if (accessDenied) {
    return (
      <div className="admin-dashboard">
        <div className="admin-panel" style={{ maxWidth: '520px', margin: '3rem auto', textAlign: 'center', minHeight: 'auto' }}>
          <div className="panel-content">
            <h3><ShieldCheck size={22} /> {t('admin.officialRequired')}</h3>
            <p>{t('admin.citizenDeniedDesc')}</p>
          </div>
          <Link to="/complaints" className="admin-button">{t('admin.goCitizenPortal')}</Link>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="admin-dashboard"><p>{error}</p></div>;
  }

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <h1><ShieldCheck size={28} /> {t('admin.dashboardTitle')}</h1>
        <p>{t('admin.dashboardSubtitle')}</p>
      </div>

      <div className="stats-section">
        <div className="stat-card bg-blue">
          <FileText size={32} className="card-icon" />
          <h2>{stats.applications.total}</h2>
          <p>{t('admin.applications')}</p>
          <span>{stats.applications.pending} {t('admin.pending')}</span>
        </div>
        <div className="stat-card bg-red">
          <AlertCircle size={32} className="card-icon" />
          <h2>{stats.grievances.total}</h2>
          <p>{t('admin.grievances')}</p>
          <span>{stats.grievances.pending} {t('admin.pending')}</span>
        </div>
        <div className="stat-card bg-green">
          <ClipboardList size={32} className="card-icon" />
          <h2>{stats.schemes.total}</h2>
          <p>{t('admin.schemes')}</p>
          <span>{stats.schemes.active} {t('admin.active')}</span>
        </div>
        <div className="stat-card bg-purple">
          <Megaphone size={32} className="card-icon" />
          <h2>{stats.community.totalNotices}</h2>
          <p>{t('admin.notices')}</p>
          <span>{stats.community.meetings} {t('admin.meetings')}</span>
        </div>
        <div className="stat-card bg-red">
          <AlertTriangle size={32} className="card-icon" />
          <h2>{complaintStats.total || 0}</h2>
          <p>{t('admin.complaints')}</p>
          <span>{complaintStats.overdue || 0} {t('admin.overdue')}</span>
        </div>
      </div>

      <div className="management-section">
        <div className="admin-panel">
          <div className="panel-content">
            <h3><FileText size={20} /> {t('admin.certApps')}</h3>
            <ul>
              <li><AlertCircle size={16} /> {t('admin.pending')}: {stats.applications.pending}</li>
              <li><CheckCircle2 size={16} /> {t('admin.approved')}: {stats.applications.approved}</li>
              <li><XCircle size={16} /> {t('admin.rejected')}: {stats.applications.rejected}</li>
            </ul>
          </div>
          <Link to="/admin/admindocuments" className="admin-button">{t('admin.manageApps')}</Link>
        </div>

        <div className="admin-panel">
          <div className="panel-content">
            <h3><AlertCircle size={20} /> {t('admin.grievanceMgmt')}</h3>
            <ul>
              <li><Users size={16} /> {t('admin.total')}: {stats.grievances.total}</li>
              <li><AlertCircle size={16} /> {t('admin.pending')}: {stats.grievances.pending}</li>
              <li><ClipboardList size={16} /> {t('admin.inProgress')}: {stats.grievances.inProgress}</li>
              <li><CheckCircle2 size={16} /> {t('admin.resolved')}: {stats.grievances.resolved}</li>
            </ul>
          </div>
          <Link to="/admin/grievances" className="admin-button">{t('admin.manageGrievances')}</Link>
        </div>

        <div className="admin-panel">
          <div className="panel-content">
            <h3><ClipboardList size={20} /> {t('admin.schemeAdmin')}</h3>
            <ul>
              <li><Users size={16} /> {t('admin.total')}: {stats.schemes.total}</li>
              <li><CheckCircle2 size={16} /> {t('admin.active')}: {stats.schemes.active}</li>
              <li><XCircle size={16} /> {t('admin.inactive')}: {stats.schemes.inactive}</li>
            </ul>
          </div>
          <Link to="/admin/schemes" className="admin-button">{t('admin.manageSchemes')}</Link>
        </div>

        <div className="admin-panel">
          <div className="panel-content">
            <h3><Megaphone size={20} /> {t('admin.communityNotices')}</h3>
            <ul>
              <li><Users size={16} /> {t('admin.total')}: {stats.community.totalNotices}</li>
              <li><CheckCircle2 size={16} /> {t('admin.active')}: {stats.community.activeNotices}</li>
              <li><CalendarCheck size={16} /> {t('admin.meetings')}: {stats.community.meetings}</li>
            </ul>
          </div>
          <Link to="/admin/notices" className="admin-button">{t('admin.manageNotices')}</Link>
        </div>

        <div className="admin-panel">
          <div className="panel-content">
            <h3><AlertTriangle size={20} /> {t('admin.manageComplaints')}</h3>
            <ul>
              <li><Users size={16} /> {t('admin.total')}: {complaintStats.total || 0}</li>
              <li><AlertCircle size={16} /> {t('admin.pending')}: {complaintStats.pending || 0}</li>
              <li><CheckCircle2 size={16} /> {t('admin.resolved')}: {complaintStats.resolvedTotal || 0}</li>
              <li><XCircle size={16} /> {t('admin.overdue')}: {complaintStats.overdue || 0}</li>
            </ul>
          </div>
          <Link to="/admin/complaints" className="admin-button">{t('admin.manageComplaints')}</Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
