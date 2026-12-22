import React from 'react';
import Link from 'next/link';
import styles from '@/app/(marketing)/landing.module.css';

export function MarketingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerBrand}>
        <span className={styles.brandDot} />
        Tennis Suite
        <span className={styles.footerTagline}>Professional Tournament Engine</span>
      </div>
      <div className={styles.footerLinks}>
        <Link href="/about" className={styles.footerLink}>About Us</Link>
        <Link href="/pricing" className={styles.footerLink}>Pricing</Link>
        <Link href="/contact" className={styles.footerLink}>Contact</Link>
        <Link href="/terms" className={styles.footerLink}>Terms of Service</Link>
        <Link href="/privacy" className={styles.footerLink}>Privacy Policy</Link>
      </div>
    </footer>
  );
}
