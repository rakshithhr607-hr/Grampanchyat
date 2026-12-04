import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import './ContactPage.css';

const ContactPage = () => {
  const { t } = useLanguage();
  return (
    <div className="contact-container">
      <h2 className="contact-title">{t('contact.title')}</h2>

      <div className="contact-grid">
        {/* Contact Form */}
        <div className="contact-card">
          <h3>{t('contact.sendMessage')}</h3>
          <form className="contact-form">
            <div className="form-group">
              <label>{t('auth.fullName')}</label>
              <input type="text" placeholder={t('auth.fullName')} required />
            </div>
            <div className="form-group">
              <label>{t('auth.email')}</label>
              <input type="email" placeholder="example@email.com" required />
            </div>
            <div className="form-group">
              <label>{t('contact.subject')}</label>
              <input type="text" placeholder={t('contact.subject')} required />
            </div>
            <div className="form-group">
              <label>{t('contact.message')}</label>
              <textarea rows="4" placeholder={t('contact.message')} required></textarea>
            </div>
            <button type="submit">{t('contact.sendBtn')}</button>
          </form>
        </div>

        {/* Contact Information */}
        <div className="contact-card contact-info">
          <h3>{t('contact.detailsTitle')}</h3>
          <ul>
            <li>
              📞 <strong>{t('auth.phone')}:</strong> <a href="tel:+919876543210">+91 98765 43210</a>
            </li>
            <li>
              📧 <strong>{t('auth.email')}:</strong>{' '}
              <a href="mailto:support@tourplanner.com">support@tourplanner.com</a>
            </li>
            <li>
              📍 <strong>Address:</strong> Bengaluru, Karnataka, India
            </li>
            <li>
              🕒 <strong>{t('contact.workingHours')}</strong> Mon - Sat, 9:00 AM - 6:00 PM
            </li>
          </ul>
          <div className="contact-map">
            <iframe
              title="Our Location"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d241317.11609979974!2d72.7410996322075!3d19.08219783960869!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be7b63c0fdd39bb%3A0x8423e1a48a4d99c1!2sMumbai%2C%20Maharashtra!5e0!3m2!1sen!2sin!4v1689782495413!5m2!1sen!2sin"
              allowFullScreen
              loading="lazy"
            ></iframe>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
