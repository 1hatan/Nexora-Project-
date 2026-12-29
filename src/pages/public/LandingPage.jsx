import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Briefcase,
  CreditCard,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  BellRing,
  BarChart3,
  CheckCircle2,
  Mail,
  Phone,
  MapPin,
  Lock
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import Button from '../../components/Button';
import { FormField } from '../../components/FormField';
import { useToast } from '../../context/ToastContext';

const FEATURES = [
  {
    icon: Users,
    title: 'Client Management',
    desc: 'Organize every client profile, contact person, organization detail, active service, and payment history in one clean directory.'
  },
  {
    icon: Briefcase,
    title: 'Project Management',
    desc: 'Track websites, web apps, mobile builds, hosting, domains, and retainers with configurable service categories and clear timelines.'
  },
  {
    icon: CreditCard,
    title: 'Payment Management',
    desc: 'Record full, partial, and pending payments accurately with transaction references, dates, methods, and live revenue rollups.'
  },
  {
    icon: RefreshCw,
    title: 'Renewal Management',
    desc: 'Automatically monitor renewal dates daily with 7-day, 1-day, due-today, and overdue alerts—while keeping renewals manual and auditable.'
  }
];

export default function LandingPage() {
  const toast = useToast();
  const [contact, setContact] = useState({ name: '', email: '', company: '', message: '' });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (!contact.name.trim()) next.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) next.email = 'Please enter a valid email address.';
    if (contact.message.trim().length < 10) next.message = 'Please share a short message (at least 10 characters).';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSent(true);
    toast.success('Thank you! Your inquiry has been received.');
    setContact({ name: '', email: '', company: '', message: '' });
  };

  return (
    <PublicLayout>
      {/* Hero */}
      <section id="home" className="hero">
        <div className="pub-container">
          <div className="hero-pill">
            <ShieldCheck size={15} />
            <span>Smart Business & Service Management Platform</span>
          </div>
          <h1>Everything Your Business Needs. All in One Flow.</h1>
          <p className="hero-desc">
            NEXORA centralizes your clients, service contracts, project deliveries, payment ledgers, and automated renewal
            reminders inside one secure admin workspace—built to help your organization manage smarter and grow further.
          </p>
          <div className="hero-cta">
            <a href="#features" className="btn btn-primary btn-lg">
              Explore Features <ArrowRight size={17} />
            </a>
            <Link to="/login" className="btn btn-secondary btn-lg">
              <Lock size={16} /> Admin Login
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="pub-section">
        <div className="pub-container">
          <div className="section-head">
            <h2>Built Around Your Daily Operations</h2>
            <p>Four connected modules designed to replace scattered spreadsheets and missed renewal deadlines.</p>
          </div>
          <div className="feature-grid">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="feature-card">
                <div className="feature-icon">
                  <Icon size={22} />
                </div>
                <h3 style={{ fontSize: 18, marginBottom: 8 }}>{title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14.5 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Product Preview (illustrative UI mockup - no real admin data exposed) */}
      <section id="preview" className="pub-section">
        <div className="pub-container">
          <div className="section-head">
            <h2>Unified Command Center</h2>
            <p>A calm, uncluttered dark interface that surfaces what needs attention first.</p>
          </div>

          <div className="preview-shell" aria-label="Illustrative product preview">
            <div className="preview-dots">
              <span />
              <span />
              <span />
            </div>
            <div className="grid-3" style={{ marginBottom: 18 }}>
              {[
                { label: 'Centralized Tracking', value: 'Clients & Services', note: 'Linked relational history' },
                { label: 'Automated Checks', value: 'Daily Alerts', note: '7-day · 1-day · Due Today' },
                { label: 'Accurate Finance', value: 'Partial & Paid', note: 'Decimal-precision ledger' }
              ].map((item) => (
                <div key={item.label} className="card" style={{ padding: 18 }}>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{item.label}</div>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 600, marginTop: 4 }}>
                    {item.value}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--cyan)', marginTop: 4 }}>{item.note}</div>
                </div>
              ))}
            </div>

            <div className="grid-2">
              <div className="card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <BellRing size={18} color="#38BDF8" />
                  <strong style={{ fontSize: 14.5 }}>Renewal Workflow Stages</strong>
                </div>
                {[
                  { stage: '7 Days Remaining', tag: 'Upcoming Reminder', color: '#38BDF8' },
                  { stage: '1 Day Remaining', tag: 'Final Reminder', color: '#60A5FA' },
                  { stage: 'Renewal Date', tag: 'Due Today', color: '#F59E0B' },
                  { stage: 'Past End Date', tag: 'Expired (Manual Renewal)', color: '#EF4444' }
                ].map((r) => (
                  <div
                    key={r.stage}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '9px 0',
                      borderBottom: '1px solid var(--border)',
                      fontSize: 13.5
                    }}
                  >
                    <span className="text-muted">{r.stage}</span>
                    <span style={{ color: r.color, fontWeight: 500 }}>{r.tag}</span>
                  </div>
                ))}
              </div>

              <div className="card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <BarChart3 size={18} color="#22C55E" />
                  <strong style={{ fontSize: 14.5 }}>Executive Insights</strong>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 14 }}>
                  Monitor revenue trends, service category distribution, overdue renewals, and client billing health with
                  exportable CSV reports and date filters.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                      <span>Web & App Development</span>
                      <span className="text-cyan">Recurring & SLA</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: '78%' }} />
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                      <span>Hosting, Domains & Maintenance</span>
                      <span className="text-success">Tracked Daily</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: '64%', background: 'var(--success)' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="pub-section">
        <div className="pub-container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 36 }}>
            <div>
              <span className="badge badge-blue" style={{ marginBottom: 14 }}>About NEXORA</span>
              <h2 style={{ fontSize: 'clamp(26px, 3vw, 34px)', marginBottom: 14 }}>
                Manage Smarter. Grow Further.
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 15.5, marginBottom: 18 }}>
                Service agencies and growing businesses juggle dozens of recurring hosting plans, maintenance retainers,
                domain renewals, and milestone payments. NEXORA was crafted to give leadership a single, reliable source of
                truth—without bloating the interface.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  'Private, admin-only workspace protected by encrypted sessions',
                  'Non-destructive archival preserves full financial and renewal audits',
                  'Ready for future Email and WhatsApp reminder channel integrations'
                ].map((pt) => (
                  <div key={pt} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14.5 }}>
                    <CheckCircle2 size={18} color="#22C55E" style={{ flexShrink: 0 }} />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card" style={{ padding: 28 }}>
              <h3 style={{ fontSize: 18, marginBottom: 12 }}>Security & Privacy First</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14.5, marginBottom: 18 }}>
                Public visitors never see client lists, project records, revenue totals, or renewal schedules. All admin
                APIs require authenticated HTTP-only session verification and parameterized MySQL queries.
              </p>
              <Link to="/login" className="btn btn-primary">
                Access Admin Console <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="pub-section">
        <div className="pub-container">
          <div className="section-head">
            <h2>Get in Touch</h2>
            <p>Have a question about NEXORA for your organization? Send us a message.</p>
          </div>
          <div className="grid-2" style={{ gap: 28 }}>
            <div className="card" style={{ padding: 28 }}>
              <h3 style={{ fontSize: 18, marginBottom: 16 }}>Contact Information</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, color: 'var(--text-secondary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Mail size={18} color="#38BDF8" />
                  <span>hello@nexora.io</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Phone size={18} color="#38BDF8" />
                  <span>+1 (555) 019-2040</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <MapPin size={18} color="#38BDF8" />
                  <span>Business Operations Suite · Global SaaS</span>
                </div>
              </div>
              <div className="callout" style={{ marginTop: 24 }}>
                Authorized team administrators can sign in directly using the <strong>Admin Login</strong> button in the navigation bar.
              </div>
            </div>

            <form className="card" style={{ padding: 28 }} onSubmit={handleSubmit} noValidate>
              {sent && (
                <div className="callout" style={{ marginBottom: 16, borderColor: 'rgba(34,197,94,0.4)' }}>
                  Your inquiry has been noted. Our team will respond shortly.
                </div>
              )}
              <div className="form-grid">
                <FormField label="Your Name" htmlFor="c-name" required error={errors.name}>
                  <input
                    id="c-name"
                    className={`form-control ${errors.name ? 'has-error' : ''}`}
                    placeholder="Alex Morgan"
                    value={contact.name}
                    onChange={(e) => setContact({ ...contact, name: e.target.value })}
                  />
                </FormField>
                <FormField label="Email Address" htmlFor="c-email" required error={errors.email}>
                  <input
                    id="c-email"
                    type="email"
                    className={`form-control ${errors.email ? 'has-error' : ''}`}
                    placeholder="alex@company.com"
                    value={contact.email}
                    onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  />
                </FormField>
                <FormField label="Organization" htmlFor="c-company" className="col-span-2">
                  <input
                    id="c-company"
                    className="form-control"
                    placeholder="Company or agency name (optional)"
                    value={contact.company}
                    onChange={(e) => setContact({ ...contact, company: e.target.value })}
                  />
                </FormField>
                <FormField label="Message" htmlFor="c-msg" required error={errors.message} className="col-span-2">
                  <textarea
                    id="c-msg"
                    className={`form-control ${errors.message ? 'has-error' : ''}`}
                    placeholder="Tell us how we can help..."
                    value={contact.message}
                    onChange={(e) => setContact({ ...contact, message: e.target.value })}
                  />
                </FormField>
              </div>
              <div style={{ marginTop: 18 }}>
                <Button type="submit" variant="primary">
                  Send Message
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
