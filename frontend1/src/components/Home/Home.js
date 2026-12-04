import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  FaUserFriends,
  FaUserShield,
  FaWhatsapp,
  FaUsers,
  FaFileAlt,
  FaAward,
  FaCommentDots,
  FaFile,
  FaRegComment,
  FaUsersCog,
  FaPhoneAlt,
  FaEnvelope,
  FaLightbulb,
  FaHandshake,
  FaShieldAlt
} from 'react-icons/fa';
import slide1 from '../../assets/1.jpeg';
import slide2 from '../../assets/slide2.avif';
import slide3 from '../../assets/5.png';
const dummyImages = [
  slide1,
  slide2,
  slide3
];

const Home = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) =>
        prevIndex === dummyImages.length - 1 ? 0 : prevIndex + 1
      );
    }, 3000); // 3 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      {/* Sliding Images Section */}
      <div className="Home1">
        <img
          src={dummyImages[currentIndex]}
          alt={`Slide ${currentIndex + 1}`}
          className="slide-image"
        />
      </div>

      {/* About GramConnect Section */}
      <div className="about-section">
        <div className="about-container">
          <div className="about-header">
            <h1 className="about-title">{t('home.aboutTitle')}</h1>
            <h2 className="about-subtitle">{t('home.aboutSubtitle')}</h2>
          </div>
          
          <div className="about-content">
            <div className="about-description">
              <p className="main-description">
                {t('home.mainDescription')}
              </p>
            </div>

            <div className="about-features">
              <div className="feature-grid">
                <div className="feature-item">
                  <div className="feature-icon">
                    <FaLightbulb />
                  </div>
                  <div className="feature-content">
                    <h3>{t('home.innovationTitle')}</h3>
                    <p>{t('home.innovationDesc')}</p>
                  </div>
                </div>
                
                <div className="feature-item">
                  <div className="feature-icon">
                    <FaHandshake />
                  </div>
                  <div className="feature-content">
                    <h3>{t('home.accessibilityTitle')}</h3>
                    <p>{t('home.accessibilityDesc')}</p>
                  </div>
                </div>
                
                <div className="feature-item">
                  <div className="feature-icon">
                    <FaShieldAlt />
                  </div>
                  <div className="feature-content">
                    <h3>{t('home.trustTitle')}</h3>
                    <p>{t('home.trustDesc')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="vision-mission">
              <div className="vision-mission-grid">
                <div className="vision-card">
                  <h3>{t('home.visionTitle')}</h3>
                  <p>
                    {t('home.visionDesc')}
                  </p>
                </div>
                
                <div className="mission-card">
                  <h3>{t('home.missionTitle')}</h3>
                  <p>
                    {t('home.missionDesc')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Section */}
      <div className="stats-section">
        <div className="stats-container">
          <div className="stat-card">
            <div className="stat-icon icon-blue"><FaUsers /></div>
            <h3 className="stat-number">10,000+</h3>
            <p className="stat-label">{t('home.statCitizens')}</p>
          </div>
          <div className="stat-card">
            <div className="stat-icon icon-green"><FaFileAlt /></div>
            <h3 className="stat-number">5,000+</h3>
            <p className="stat-label">{t('home.statDocuments')}</p>
          </div>
          <div className="stat-card">
            <div className="stat-icon icon-orange"><FaAward /></div>
            <h3 className="stat-number">50+</h3>
            <p className="stat-label">{t('home.statSchemes')}</p>
          </div>
          <div className="stat-card">
            <div className="stat-icon icon-purple"><FaCommentDots /></div>
            <h3 className="stat-number">95%</h3>
            <p className="stat-label">{t('home.statGrievances')}</p>
          </div>
        </div>
      </div>

      {/* Services Section */}
      <div className="services-grid">
        <div className="service-card orange-bg">
          <FaFile className="service-icon orange" />
          <div className="service-text">
            <h3>{t('home.docCardTitle')}</h3>
            <p>{t('home.docCardDesc')}</p>
            <button className="access-btn" onClick={() => navigate('/documents')}>{t('home.accessServiceArrow')}</button>
          </div>
        </div>
        <div className="service-card green-bg">
          <div className="green-circle" />
          <div className="service-text">
            <h3>{t('home.schemeCardTitle')}</h3>
            <p>{t('home.schemeCardDesc')}</p>
            <button className="access-btn" onClick={() => navigate('/schemes')}>{t('home.accessServiceArrow')}</button>
          </div>
        </div>
        <div className="service-card blue-bg">
          <FaRegComment className="service-icon blue" />
          <div className="service-text">
            <h3>{t('home.grievanceCardTitle')}</h3>
            <p>{t('home.grievanceCardDesc')}</p>
            <button className="access-btn" onClick={() => navigate('/grievances')}>{t('home.accessServiceArrow')}</button>
          </div>
        </div>
        <div className="service-card purple-bg">
          <FaUsersCog className="service-icon purple" />
          <div className="service-text">
            <h3>{t('home.communityCardTitle')}</h3>
            <p>{t('home.communityCardDesc')}</p>
            <button className="access-btn" onClick={() => navigate('/notice-board')}>{t('home.accessServiceArrow')}</button>
          </div>
        </div>
      </div>

      {/* Why Choose Section */}
      <div className="why-choose-section">
        <h2 className="why-choose-title">{t('home.whyTitle')}</h2>
        <div className="why-choose-cards">
          <div className="why-card">
            <div className="why-icon orange-bg"><FaPhoneAlt /></div>
            <h3>{t('home.why247Title')}</h3>
            <p>{t('home.why247Desc')}</p>
          </div>
          <div className="why-card">
            <div className="why-icon green-bg"><FaAward /></div>
            <h3>{t('home.whyTransparentTitle')}</h3>
            <p>{t('home.whyTransparentDesc')}</p>
          </div>
          <div className="why-card">
            <div className="why-icon blue-bg"><FaUsers /></div>
            <h3>{t('home.whyCommunityTitle')}</h3>
            <p>{t('home.whyCommunityDesc')}</p>
          </div>
        </div>
      </div>

      {/* Contact Section */}
      <div className="contact-section">
        <h2 className="contact-title">{t('home.contactTitle')}</h2>
        <p className="contact-subtitle">{t('home.contactSubtitle')}</p>
        <div className="contact-methods">
          <div className="contact-item">
            <div className="contact-icon icon-call">
              <FaPhoneAlt />
            </div>
            <div>
              <strong>{t('home.callUs')}</strong><br />
              1800-XX-XXXX
            </div>
          </div>
          <div className="contact-item">
            <div className="contact-icon icon-email">
              <FaEnvelope />
            </div>
            <div>
              <strong>{t('home.emailUs')}</strong><br />
              support@gramconnect.gov.in
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;