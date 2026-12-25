'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MarketingNavbar } from '@/components/marketing/MarketingNavbar';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import styles from '../landing.module.css';

export default function ContactPage() {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('Something went wrong. Please try again later.');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('Something went wrong. Please try again later.');
    
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      if (!res.ok) {
        let serverError = 'Something went wrong. Please try again later.';
        try {
          const data = await res.json();
          if (data?.error && typeof data.error === 'string') {
            serverError = data.error;
          }
        } catch {
          // keep generic fallback
        }
        setErrorMessage(serverError);
        setStatus('error');
        return;
      }
      
      setStatus('success');
      setFormData({ name: '', email: '', message: '' });
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className={styles.page}>
      {/* ── Sticky Navbar ── */}
      <MarketingNavbar />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '120px 24px', position: 'relative' }}>
        <div className={styles.heroBg} />
        <div className={styles.heroGlow} />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          style={{ maxWidth: '600px', width: '100%', position: 'relative', zIndex: 2 }}
        >
          <h1 className={styles.headline} style={{ textAlign: 'center', marginBottom: '16px' }}>
            Get in <span className={styles.headlineAccent}>Touch</span>
          </h1>

          <p className={styles.subhead} style={{ textAlign: 'center', marginBottom: '48px' }}>
            Have questions about hosting your next tournament? Reach out below and our team will be in touch.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px', background: 'rgba(22, 27, 34, 0.6)', padding: '40px', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
            
            {status === 'success' && (
              <div style={{ padding: '16px', background: 'rgba(126, 231, 135, 0.1)', color: '#7ee787', borderRadius: '8px', border: '1px solid rgba(126, 231, 135, 0.2)', textAlign: 'center', marginBottom: '16px' }}>
                Message received! We will be in touch shortly.
              </div>
            )}

            {status === 'error' && (
              <div style={{ padding: '16px', background: 'rgba(248, 81, 73, 0.1)', color: '#f85149', borderRadius: '8px', border: '1px solid rgba(248, 81, 73, 0.2)', textAlign: 'center', marginBottom: '16px' }}>
                {errorMessage}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label htmlFor="contact-name" style={{ fontSize: '0.9rem', color: '#8b949e', fontWeight: 600 }}>Name</label>
              <input 
                id="contact-name"
                type="text" 
                required 
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                style={{ padding: '12px 16px', borderRadius: '8px', background: '#0d1117', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#f0f6fc', fontSize: '1rem', outline: 'none' }}
                onFocus={(e) => e.target.style.borderColor = '#58a6ff'}
                onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.1)'}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label htmlFor="contact-email" style={{ fontSize: '0.9rem', color: '#8b949e', fontWeight: 600 }}>Email Address</label>
              <input 
                id="contact-email"
                type="email" 
                required 
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                style={{ padding: '12px 16px', borderRadius: '8px', background: '#0d1117', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#f0f6fc', fontSize: '1rem', outline: 'none' }}
                onFocus={(e) => e.target.style.borderColor = '#58a6ff'}
                onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.1)'}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label htmlFor="contact-message" style={{ fontSize: '0.9rem', color: '#8b949e', fontWeight: 600 }}>Message</label>
              <textarea 
                id="contact-message"
                required 
                rows={5}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                style={{ padding: '12px 16px', borderRadius: '8px', background: '#0d1117', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#f0f6fc', fontSize: '1rem', outline: 'none', resize: 'vertical' }}
                onFocus={(e) => e.target.style.borderColor = '#58a6ff'}
                onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.1)'}
              />
            </div>

            <motion.button 
              type="submit"
              disabled={status === 'loading'}
              className={styles.primaryCta}
              whileTap={{ scale: status === 'loading' ? 1 : 0.98 }}
              style={{ marginTop: '16px', width: '100%', justifyContent: 'center', opacity: status === 'loading' ? 0.7 : 1 }}
            >
              {status === 'loading' ? 'Sending...' : 'Send Message'}
            </motion.button>

          </form>
        </motion.div>
      </main>

      {/* ── Footer ── */}
      <MarketingFooter />
    </div>
  );
}
