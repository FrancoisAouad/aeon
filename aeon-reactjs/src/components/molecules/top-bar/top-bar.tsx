import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import { useNavigate } from 'react-router-dom';
import './top-bar.scss';
import { logout } from '../../../pages/login/login.service';

// ─── Types ────────────────────────────────────────────────────────────────────

interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  avatarUrl?: string;
}

interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  notifications: boolean;
  language: string;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'critical' | 'success';
  read: boolean;
  timestamp: Date;
}

// ─── Mock notifications ───────────────────────────────────────────────────────

const MOCK_NOTIFICATIONS: Notification[] = [
  { id: '1', title: 'Critical Alarm', message: 'API Gateway latency exceeded threshold', type: 'critical', read: false, timestamp: new Date(Date.now() - 1000 * 60 * 5) },
  { id: '2', title: 'Incident Resolved', message: 'DB connection pool issue has been resolved', type: 'success', read: false, timestamp: new Date(Date.now() - 1000 * 60 * 22) },
  { id: '3', title: 'SLA Warning', message: 'Auth Service availability dropped below 99.9%', type: 'warning', read: false, timestamp: new Date(Date.now() - 1000 * 60 * 61) },
  { id: '4', title: 'New Deployment', message: 'v2.4.1 deployed to production environment', type: 'info', read: true, timestamp: new Date(Date.now() - 1000 * 60 * 120) },
];

// ─── API ──────────────────────────────────────────────────────────────────────

const getUserId = (): string =>
  localStorage.getItem('userId') ?? sessionStorage.getItem('userId') ?? 'me';

async function fetchProfile(userId: string): Promise<UserProfile> {
  const res = await fetch(`/api/users/${userId}/profile`, { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to load profile');
  return res.json();
}

async function fetchSettings(userId: string): Promise<UserSettings> {
  const res = await fetch(`/api/users/${userId}/settings`, { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to load settings');
  return res.json();
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return 'just now';
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}

function initials(first = '', last = '') {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function useClickOutside(ref: React.RefObject<HTMLElement>, onClose: () => void) {
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, onClose]);
}

// ─── Notification Panel ───────────────────────────────────────────────────────

const NotificationPanel: React.FC<{
  notifications: Notification[];
  onMarkAllRead: () => void;
}> = ({ notifications, onMarkAllRead }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null!);
  useClickOutside(ref, () => setOpen(false));

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div ref={ref} className="topbar__anchor">
      <button
        className="topbar__icon-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications — ${unread} unread`}
        aria-expanded={open}
      >
        {/* Bell icon */}
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && (
          <span className="topbar__badge" aria-hidden="true">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="topbar__dropdown topbar__dropdown--notif" role="dialog" aria-label="Notifications">
          <div className="dd__header">
            <span className="dd__title">Notifications</span>
            {unread > 0 && (
              <button className="dd__action" onClick={onMarkAllRead}>Mark all read</button>
            )}
          </div>

          <ul className="notif-list" role="list">
            {notifications.length === 0 && (
              <li className="notif-list__empty">You're all caught up</li>
            )}
            {notifications.map((n) => (
              <li key={n.id} className={`notif-item notif-item--${n.type}${n.read ? ' notif-item--read' : ''}`}>
                <span className={`notif-dot notif-dot--${n.type}`} aria-hidden="true" />
                <div className="notif-item__body">
                  <p className="notif-item__title">{n.title}</p>
                  <p className="notif-item__msg">{n.message}</p>
                  <time className="notif-item__time">{timeAgo(n.timestamp)}</time>
                </div>
              </li>
            ))}
          </ul>

          <div className="dd__footer">
            <button className="dd__action" onClick={() => setOpen(false)}>View all activity</button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── User Menu ────────────────────────────────────────────────────────────────

const UserMenu: React.FC<{
  profile: UserProfile | null;
  loading: boolean;
  onLogout: () => void;
}> = ({ profile, loading, onLogout }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null!);
  const nav = useNavigate();
  useClickOutside(ref, () => setOpen(false));

  const userId = getUserId();

  const items = [
    {
      label: 'Profile',
      sub: 'View and edit your profile',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>,
      action: () => { nav(`/users/${userId}/profile`); setOpen(false); },
    },
    {
      label: 'Settings',
      sub: 'Preferences and configuration',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" /></svg>,
      action: () => { nav(`/users/${userId}/settings`); setOpen(false); },
    },
    {
      label: 'Billing',
      sub: 'Subscription and usage',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="5" rx="2" /><path d="M2 10h20" /></svg>,
      action: () => { nav('/billing'); setOpen(false); },
    },
  ];

  return (
    <div ref={ref} className="topbar__anchor">
      <button
        className="topbar__avatar-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="User menu"
        aria-expanded={open}
        aria-haspopup="true"
      >
        {loading ? (
          <span className="avatar avatar--skeleton" aria-hidden="true" />
        ) : profile?.avatarUrl ? (
          <img className="avatar" src={profile.avatarUrl} alt={`${profile.firstName} ${profile.lastName}`} />
        ) : (
          <span className="avatar avatar--initials" aria-hidden="true">
            {profile ? initials(profile.firstName, profile.lastName) : '?'}
          </span>
        )}
        <svg className="topbar__chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="topbar__dropdown topbar__dropdown--user" role="dialog" aria-label="User menu">
          {/* Profile header */}
          <div className="um-profile">
            {profile?.avatarUrl
              ? <img className="um-avatar" src={profile.avatarUrl} alt="" />
              : <span className="um-avatar um-avatar--initials">{profile ? initials(profile.firstName, profile.lastName) : '?'}</span>
            }
            <div className="um-info">
              <p className="um-name">{profile ? `${profile.firstName} ${profile.lastName}` : '—'}</p>
              <p className="um-email">{profile?.email ?? '—'}</p>
              <span className="um-role">{profile?.role ?? '—'}</span>
            </div>
          </div>

          <div className="dd__divider" role="separator" />

          <ul className="um-list" role="menu">
            {items.map((item) => (
              <li key={item.label} role="none">
                <button className="um-item" onClick={item.action} role="menuitem">
                  <span className="um-item__icon" aria-hidden="true">{item.icon}</span>
                  <span className="um-item__text">
                    <span className="um-item__label">{item.label}</span>
                    <span className="um-item__sub">{item.sub}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="dd__divider" role="separator" />

          <div className="um-footer">
            <button className="um-logout" onClick={onLogout} role="menuitem">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── TopNavBar ────────────────────────────────────────────────────────────────

export const TopNavBar: React.FC<{ pageTitle: string }> = ({ pageTitle }) => {
  const navigate = useNavigate();
  const userId = getUserId();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [prof] = await Promise.all([fetchProfile(userId), fetchSettings(userId)]);
        if (!cancelled) setProfile(prof);
      } catch { /* fallback to default */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [userId]);

  const handleLogout = useCallback(async () => {
    try { await logout(); } catch { /* ignore */ }
    navigate('/login', { replace: true });
  }, [navigate]);

  const handleMarkAllRead = useCallback(
    () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))),
    [],
  );

  return (
    <header className="topbar" role="banner">
      <div className="topbar__left">
        <h1 className="topbar__title">{pageTitle}</h1>
      </div>

      <div className="topbar__right">
        <NotificationPanel notifications={notifications} onMarkAllRead={handleMarkAllRead} />
        <div className="topbar__sep" aria-hidden="true" />
        <UserMenu profile={profile} loading={loading} onLogout={handleLogout} />
      </div>
    </header>
  );
};