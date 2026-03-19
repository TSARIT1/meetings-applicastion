import React from 'react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer-bar">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section">
            <h4 className="footer-title">About Meet Fusion</h4>
            <p className="footer-text">
              Premium meeting platform inspired by Meet, Teams, and Zoom.
            </p>
          </div>

          <div className="footer-section">
            <h4 className="footer-title">TSAR IT SERVICES</h4>
            <div className="footer-links">
              <a href="https://www.tsaritservices.com" target="_blank" rel="noopener noreferrer" className="footer-link">
                www.tsaritservices.com
              </a>
              <a href="mailto:info@tsaritservices.com" className="footer-link">
                info@tsaritservices.com
              </a>
            </div>
          </div>
        </div>

        <div className="footer-divider"></div>

        <div className="footer-bottom">
          <p className="footer-copyright">
            &copy; {currentYear} TSAR IT SERVICES. All rights reserved. | Designed and developed by TSAR IT SERVICES
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
