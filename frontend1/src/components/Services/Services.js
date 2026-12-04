import React from 'react';
import {
  FileText, Award, MessageSquare, Users,
  ArrowRight, Clock, CheckCircle, AlertTriangle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import './Services.css';

const Services = () => {
  const { t } = useLanguage();
  const services = [
    {
      icon: FileText,
      title: t('home.docCardTitle'),
      description: t('services.docDesc'),
      colorClass: "orange-bg",
      iconColorClass: "orange-icon",
      documents: [
        "Birth Certificate",
        "Death Certificate",
        "Income Certificate",
        "Caste Certificate",
        "Residence Certificate"
      ],
      processingTime: t('services.docTime'),
      linkTo: "/documents"
    },
    {
      icon: Award,
      title: t('home.schemeCardTitle'),
      description: t('services.schemeDesc'),
      colorClass: "green-bg",
      iconColorClass: "green-icon",
      documents: [
        "PM-KISAN Scheme",
        "MNREGA Job Cards",
        "Pradhan Mantri Awas Yojana",
        "Ayushman Bharat",
        "Old Age Pension"
      ],
      processingTime: t('services.schemeTime'),
      linkTo: "/schemes"
    },
    {
      icon: MessageSquare,
      title: t('home.grievanceCardTitle'),
      description: t('services.grievanceDesc'),
      colorClass: "blue-bg",
      iconColorClass: "blue-icon",
      documents: [
        t('cat.Water Supply'),
        t('cat.Road Maintenance'),
        t('cat.Electricity'),
        t('cat.Healthcare'),
        t('cat.Government Services')
      ],
      processingTime: t('services.grievanceTime'),
      linkTo: "/grievances"
    },
    {
      icon: Users,
      title: t('home.communityCardTitle'),
      description: t('services.communityDesc'),
      colorClass: "purple-bg",
      iconColorClass: "purple-icon",
      documents: [
        "Village Meeting Minutes",
        "Development Project Updates",
        "Community Event Registration",
        "Volunteer Programs",
        "Local Announcements"
      ],
      processingTime: t('services.communityTime'),
      linkTo: "/notice-board"
    },
    {
      icon: AlertTriangle,
      title: t('services.complaintTitle'),
      description: t('services.complaintDesc'),
      colorClass: "orange-bg",
      iconColorClass: "orange-icon",
      documents: [
        t('complaints.tabRegister'),
        t('complaints.yourPhotos'),
        t('complaints.trackBtn'),
        t('complaints.timelineTitle'),
        t('complaints.feedbackTitle')
      ],
      processingTime: t('services.complaintTime'),
      linkTo: "/complaints"
    }
  ];

  return (
    <div className="services-page">
      <header className="header">
        <h2 className="header-title">{t('services.title')}</h2>
      </header>

      {/* <section className="hero-section">
        <div className="hero-container">
          <h1 className="hero-title">Our Services</h1>
          <p className="hero-description">
            Comprehensive digital services designed to make village administration 
            more efficient and accessible for every citizen
          </p>
        </div>
      </section> */}

      <section className="services-section">
        <div className="services-container">
          {services.map((service, idx) => {
            const Icon = service.icon;
            return (
              <div key={idx} className={`service-card ${service.colorClass}`}>
                <div className="service-header">
                  <div className={`service-icon-wrapper ${service.iconColorClass}`}>
                    <Icon className="service-icon" />
                  </div>
                  <div className="service-header-text">
                    <h2 className="service-title">{service.title}</h2>
                    <p className="service-description">{service.description}</p>
                  </div>
                </div>

                <div className="service-content">
                  <div className="service-documents">
                    <h3 className="section-heading">
                      <CheckCircle className="icon-green" />
                      {t('services.available')}
                    </h3>
                    <ul className="documents-list">
                      {service.documents.map((doc, i) => (
                        <li key={i} className="document-item">
                          <ArrowRight className="icon-arrow" />
                          {doc}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="service-extra">
                    <div className="processing-time">
                      <h3 className="section-heading">
                        <Clock className="icon-blue" />
                        {t('services.processingTime')}
                      </h3>
                      <p className="processing-text">{service.processingTime}</p>
                    </div>

                    <Link to={service.linkTo} className={`service-button ${service.iconColorClass}`}>
                      {t('services.accessService')}
                      <ArrowRight className="button-icon" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="footer">
        <p>{t('services.footer')}</p>
      </footer>
    </div>
  );
};

export default Services;
