
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import { API_BASE_URL } from '../../utils/api';
import './Register.css';

const Register = () => {
  const { t } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loginType, setLoginType] = useState('citizen');

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    village: '',
    password: '',
    confirmPassword: '',
    designation: '',
    employeeId: '',
    district: ''
  });

  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      alert(t('auth.passwordMismatch'));
      return;
    }

    const endpoint =
      loginType === 'citizen'
        ? `${API_BASE_URL}/api/auth/register/citizen`
        : `${API_BASE_URL}/api/auth/register/admin`;

    const designationRoleMap = {
      grampanchayat_official: 'sarpanch',
      block_development_officer: 'gramsevak',
    };

    const payload =
      loginType === 'citizen'
        ? {
            fullName: formData.fullName,
            email: formData.email,
            phone: formData.phone,
            village: formData.village,
            password: formData.password,
            confirmPassword: formData.confirmPassword,
            role: 'user',
          }
        : {
            fullName: formData.fullName,
            email: formData.email,
            designation: formData.designation,
            employeeId: formData.employeeId,
            district: formData.district,
            password: formData.password,
            confirmPassword: formData.confirmPassword,
            role: designationRoleMap[formData.designation] || 'official',
          };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        alert(data.message || 'Registration successful!');
        navigate('/login');
      } else {
        alert(data.message || 'Registration failed.');
      }
    } catch (error) {
      console.error('Registration error:', error);
      alert('Something went wrong. Please try again later.');
    }
  };

  return (
    <div className="register-page">
      <header className="register-header">GramConnect</header>

      <main className="register-main">
        <div className="register-card">
          <div className="register-card-header">
            <h2 className="register-card-title">
              {t('auth.createAccount')}
            </h2>
            <p className="register-card-description">
              {t('auth.registerSubtitle')}
            </p>
          </div>

          <div className="tabs">
            <div className="tabs-list">
              <button
                className={`tab-button ${loginType === 'citizen' ? 'active' : ''}`}
                onClick={() => setLoginType('citizen')}
                type="button"
              >
                {t('auth.citizen')}
              </button>

              <button
                className={`tab-button ${loginType === 'official' ? 'active' : ''}`}
                onClick={() => setLoginType('official')}
                type="button"
              >
                {t('auth.official')}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="register-form">

              <div className="form-group">
                <label htmlFor="fullName" className="form-label">
                  {t('auth.fullName')}
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  className="form-input"
                  placeholder={t('auth.fullName')}
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="email" className="form-label">
                  {loginType === 'citizen'
                    ? t('auth.email')
                    : t('auth.officialEmail')}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="form-input"
                  placeholder={t('auth.enterEmail')}
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              {loginType === 'citizen' && (
                <>
                  <div className="form-group">
                    <label htmlFor="phone" className="form-label">
                      {t('auth.phone')}
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      className="form-input"
                      placeholder={t('auth.phone')}
                      value={formData.phone}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="village" className="form-label">
                      {t('auth.village')}
                    </label>
                    <input
                      id="village"
                      name="village"
                      type="text"
                      className="form-input"
                      placeholder={t('auth.village')}
                      value={formData.village}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </>
              )}

              {loginType === 'official' && (
                <>
                  <div className="form-group">
                    <label htmlFor="designation" className="form-label">
                      {t('auth.designation')}
                    </label>
                    <select
                      id="designation"
                      name="designation"
                      className="form-select"
                      value={formData.designation}
                      onChange={handleChange}
                      required
                    >
                      <option value="">
                        {t('auth.selectDesignation')}
                      </option>
                      <option value="grampanchayat_official">
                        sarpanch
                      </option>
                      <option value="block_development_officer">
                        gramsevak
                      </option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="employeeId" className="form-label">
                      {t('auth.employeeId')}
                    </label>
                    <input
                      id="employeeId"
                      name="employeeId"
                      type="text"
                      className="form-input"
                      placeholder={t('auth.employeeId')}
                      value={formData.employeeId}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="district" className="form-label">
                      {t('auth.district')}
                    </label>
                    <input
                      id="district"
                      name="district"
                      type="text"
                      className="form-input"
                      placeholder={t('auth.district')}
                      value={formData.district}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </>
              )}

              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  {t('auth.password')}
                </label>
                <div className="input-wrapper">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    placeholder={t('auth.enterPassword')}
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? t('auth.hide') : t('auth.show')}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword" className="form-label">
                  {t('auth.confirmPassword')}
                </label>
                <div className="input-wrapper">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    className="form-input"
                    placeholder={t('auth.confirmPassword')}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                  >
                    {showConfirmPassword ? t('auth.hide') : t('auth.show')}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-primary">
                {t('nav.register')}
              </button>

              <p className="register-link">
                {t('auth.haveAccount')}{' '}
                <Link to="/login">{t('nav.login')}</Link>
              </p>

            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Register;