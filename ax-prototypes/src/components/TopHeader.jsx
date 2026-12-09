/**
 * AX Prototypes — TopHeader (the single sticky bar at the top of every page)
 * Lives in the app layout, above <Outlet/>, and sticks to the top of the
 * scrolling content area. Left: a route-derived breadcrumb. Right: global
 * search, quick-action icons and the user avatar. It sits on the page
 * background (bgPage) — no white card.
 */
import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DS } from '../utils/designSystem';
import Ico from '../utils/icons';
import { MenuItem, MenuSection } from './MenuItem';
import { HeaderSearch } from './Field';
import faviconLogo from '../assets/logo_2026_favicon.svg';

const ACCENT = '#3B6FF5';

// Route segment → human label (English copy).
const LABELS = {
  home: 'Home',
  contacts: 'Contacts',
  overview: 'Overview',
  acquisition: 'Acquisition',
  structures: 'Structures',
  'lists-v3': 'Lists',
  'consents-v3': 'Consents',
  arenaform: 'Arenaform',
  'performances-v3': 'Performances',
  sms: 'SMS Management',
  academy: 'Academy',
  support: 'Support',
  admin: 'Admin console',
  'arenapulse-studio': 'ArenaPulse studio',
  raange: 'Raange SMS',
  googleads: 'Google Ads',
  meta: 'Meta Ads',
  // Hand-over batch — one name per page: sidebar = breadcrumb = page title.
  'use-cases': 'Segmentation use cases',
  b2c: 'B2C Admin',
  'contact-fields': 'Contact fields',
  new: 'New',
  edit: 'Edit',
};

const labelFor = (seg) =>
  LABELS[seg] ?? seg.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

// ── Icons ─────────────────────────────────────────────────────────────────────
// DS icon library (46:102) · fi-br-home (515:9387). The chevron, bell and
// sliders below are already its angle-small-right, bell and settings-sliders.
const IconHome = ({ c }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
    <path d="M19.1458 7.24494L13.2408 1.33995C11.4496 -0.44665 8.55039 -0.44665 6.75918 1.33995L0.854189 7.24494C0.30544 7.79076 -0.00213725 8.53341 1.11799e-05 9.30743V17.9557C0.00184711 19.0846 0.917002 19.999 2.04587 19.9999H17.9542C19.083 19.999 19.9981 19.0846 20 17.9557V9.30743C20.0022 8.53341 19.6946 7.79076 19.1458 7.24494ZM17.5 17.4999H13.3333V14.8482C13.3333 13.0911 11.9089 11.6666 10.1517 11.6666H9.84835C8.09117 11.6666 6.66668 13.0911 6.66668 14.8482V17.4999H2.50001V9.30743C2.50028 9.19693 2.54395 9.09099 2.62169 9.01243L8.52668 3.10745C9.34015 2.29374 10.6592 2.29358 11.473 3.10705C11.4731 3.10717 11.4732 3.10733 11.4733 3.10745L17.3783 9.01243C17.456 9.09099 17.4997 9.19693 17.5 9.30743V17.4999H17.5Z" fill={c} />
  </svg>
);
const IconChevron = ({ c }) => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
    <path d="M13.125 7.93761L9.30335 4.11594C9.06885 3.88155 8.75086 3.74992 8.41931 3.75C8.08776 3.75008 7.76982 3.88186 7.53543 4.11636C7.30105 4.35085 7.16942 4.66885 7.16949 5.0004C7.16957 5.33195 7.30136 5.64989 7.53585 5.88427L11.3575 9.70511C11.3963 9.74381 11.4271 9.78979 11.4481 9.84041C11.4691 9.89103 11.4799 9.9453 11.4799 10.0001C11.4799 10.0549 11.4691 10.1092 11.4481 10.1598C11.4271 10.2104 11.3963 10.2564 11.3575 10.2951L7.53585 14.1159C7.30136 14.3503 7.16957 14.6683 7.16949 14.9998C7.16942 15.3314 7.30105 15.6494 7.53543 15.8839C7.76982 16.1184 8.08776 16.2501 8.41931 16.2502C8.75086 16.2503 9.06885 16.1187 9.30335 15.8843L13.125 12.0626C13.671 11.5151 13.9777 10.7734 13.9777 10.0001C13.9777 9.22684 13.671 8.48514 13.125 7.93761Z" fill={c} />
  </svg>
);
const IconApps = ({ c }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M19.28 15.7125C18.8853 15.5996 18.5258 15.3881 18.2355 15.0978C17.9452 14.8075 17.7337 14.448 17.6208 14.0533C17.5615 13.8461 17.4363 13.6637 17.2641 13.534C17.092 13.4042 16.8822 13.334 16.6666 13.334C16.4511 13.334 16.2413 13.4042 16.0692 13.534C15.897 13.6637 15.7718 13.8461 15.7125 14.0533C15.5996 14.448 15.3881 14.8075 15.0978 15.0978C14.8075 15.3881 14.448 15.5996 14.0533 15.7125C13.8461 15.7718 13.6637 15.897 13.534 16.0692C13.4042 16.2413 13.334 16.4511 13.334 16.6666C13.334 16.8822 13.4042 17.092 13.534 17.2641C13.6637 17.4363 13.8461 17.5615 14.0533 17.6208C14.448 17.7337 14.8075 17.9452 15.0978 18.2355C15.3881 18.5258 15.5996 18.8853 15.7125 19.28C15.7718 19.4872 15.897 19.6695 16.0692 19.7993C16.2413 19.9291 16.4511 19.9993 16.6666 19.9993C16.8822 19.9993 17.092 19.9291 17.2641 19.7993C17.4363 19.6695 17.5615 19.4872 17.6208 19.28C17.7337 18.8853 17.9452 18.5258 18.2355 18.2355C18.5258 17.9452 18.8853 17.7337 19.28 17.6208C19.4872 17.5615 19.6695 17.4363 19.7993 17.2641C19.9291 17.092 19.9993 16.8822 19.9993 16.6666C19.9993 16.4511 19.9291 16.2413 19.7993 16.0692C19.6695 15.897 19.4872 15.7718 19.28 15.7125Z" fill={c}/>
    <path d="M12.6142 2.37917C12.2193 2.26643 11.8597 2.05493 11.5692 1.76463C11.2788 1.47433 11.0671 1.11481 10.9542 0.720001C10.8949 0.512738 10.7696 0.330432 10.5975 0.200651C10.4253 0.0708696 10.2156 0.000671387 10 0.000671387C9.78443 0.000671387 9.5747 0.0708696 9.40255 0.200651C9.2304 0.330432 9.10519 0.512738 9.04585 0.720001C8.93299 1.11471 8.72144 1.47417 8.43115 1.76446C8.14086 2.05475 7.7814 2.26631 7.38669 2.37917C7.17943 2.4385 6.99712 2.56372 6.86734 2.73587C6.73756 2.90802 6.66736 3.11774 6.66736 3.33333C6.66736 3.54892 6.73756 3.75865 6.86734 3.9308C6.99712 4.10295 7.17943 4.22816 7.38669 4.2875C7.7814 4.40036 8.14086 4.61192 8.43115 4.90221C8.72144 5.1925 8.93299 5.55195 9.04585 5.94667C9.10519 6.15393 9.2304 6.33624 9.40255 6.46602C9.5747 6.5958 9.78443 6.666 10 6.666C10.2156 6.666 10.4253 6.5958 10.5975 6.46602C10.7696 6.33624 10.8949 6.15393 10.9542 5.94667C11.067 5.55195 11.2786 5.1925 11.5689 4.90221C11.8592 4.61192 12.2186 4.40036 12.6134 4.2875C12.8206 4.22825 13.003 4.10312 13.1329 3.93103C13.2627 3.75893 13.333 3.54924 13.3331 3.33365C13.3332 3.11806 13.2631 2.9083 13.1334 2.73609C13.0037 2.56389 12.8214 2.4386 12.6142 2.37917Z" fill={c}/>
    <path d="M0.719157 17.6208C1.11387 17.7337 1.47333 17.9452 1.76362 18.2355C2.05391 18.5258 2.26546 18.8853 2.37832 19.28C2.43766 19.4872 2.56287 19.6695 2.73502 19.7993C2.90717 19.9291 3.1169 19.9993 3.33249 19.9993C3.54808 19.9993 3.75781 19.9291 3.92996 19.7993C4.10211 19.6695 4.22732 19.4872 4.28666 19.28C4.39952 18.8853 4.61107 18.5258 4.90136 18.2355C5.19165 17.9452 5.55111 17.7337 5.94582 17.6208C6.15309 17.5615 6.33539 17.4363 6.46517 17.2641C6.59496 17.092 6.66515 16.8822 6.66515 16.6666C6.66515 16.4511 6.59496 16.2413 6.46517 16.0692C6.33539 15.897 6.15309 15.7718 5.94582 15.7125C5.55111 15.5996 5.19165 15.3881 4.90136 15.0978C4.61107 14.8075 4.39952 14.448 4.28666 14.0533C4.22732 13.8461 4.10211 13.6637 3.92996 13.534C3.75781 13.4042 3.54808 13.334 3.33249 13.334C3.1169 13.334 2.90717 13.4042 2.73502 13.534C2.56287 13.6637 2.43766 13.8461 2.37832 14.0533C2.26554 14.4479 2.05411 14.8073 1.76397 15.0976C1.47384 15.3879 1.11455 15.5995 0.719991 15.7125C0.512702 15.7717 0.330341 15.8969 0.200485 16.069C0.0706282 16.241 0.000338379 16.4507 0.000244235 16.6663C0.000150091 16.8819 0.0702567 17.0917 0.199963 17.2639C0.329669 17.4361 0.51192 17.5614 0.719157 17.6208Z" fill={c}/>
    <path d="M4.58331 12.5C5.27367 12.5 5.83331 11.9404 5.83331 11.25C5.83331 10.5596 5.27367 10 4.58331 10C3.89296 10 3.33331 10.5596 3.33331 11.25C3.33331 11.9404 3.89296 12.5 4.58331 12.5Z" fill={c}/>
    <path d="M1.25 9.16669C1.94036 9.16669 2.5 8.60704 2.5 7.91669C2.5 7.22633 1.94036 6.66669 1.25 6.66669C0.559644 6.66669 0 7.22633 0 7.91669C0 8.60704 0.559644 9.16669 1.25 9.16669Z" fill={c}/>
    <path d="M4.58331 5.83331C5.27367 5.83331 5.83331 5.27367 5.83331 4.58331C5.83331 3.89296 5.27367 3.33331 4.58331 3.33331C3.89296 3.33331 3.33331 3.89296 3.33331 4.58331C3.33331 5.27367 3.89296 5.83331 4.58331 5.83331Z" fill={c}/>
    <path d="M1.25 2.5C1.94036 2.5 2.5 1.94036 2.5 1.25C2.5 0.559644 1.94036 0 1.25 0C0.559644 0 0 0.559644 0 1.25C0 1.94036 0.559644 2.5 1.25 2.5Z" fill={c}/>
    <path d="M18.75 12.5C19.4404 12.5 20 11.9404 20 11.25C20 10.5596 19.4404 10 18.75 10C18.0596 10 17.5 10.5596 17.5 11.25C17.5 11.9404 18.0596 12.5 18.75 12.5Z" fill={c}/>
    <path d="M15.4167 9.16669C16.107 9.16669 16.6667 8.60704 16.6667 7.91669C16.6667 7.22633 16.107 6.66669 15.4167 6.66669C14.7263 6.66669 14.1667 7.22633 14.1667 7.91669C14.1667 8.60704 14.7263 9.16669 15.4167 9.16669Z" fill={c}/>
    <path d="M18.75 5.83331C19.4404 5.83331 20 5.27367 20 4.58331C20 3.89296 19.4404 3.33331 18.75 3.33331C18.0596 3.33331 17.5 3.89296 17.5 4.58331C17.5 5.27367 18.0596 5.83331 18.75 5.83331Z" fill={c}/>
    <path d="M15.4167 2.5C16.107 2.5 16.6667 1.94036 16.6667 1.25C16.6667 0.559644 16.107 0 15.4167 0C14.7263 0 14.1667 0.559644 14.1667 1.25C14.1667 1.94036 14.7263 2.5 15.4167 2.5Z" fill={c}/>
    <path d="M12.0833 20C12.7737 20 13.3333 19.4404 13.3333 18.75C13.3333 18.0596 12.7737 17.5 12.0833 17.5C11.393 17.5 10.8333 18.0596 10.8333 18.75C10.8333 19.4404 11.393 20 12.0833 20Z" fill={c}/>
    <path d="M8.75 16.6667C9.44036 16.6667 10 16.107 10 15.4167C10 14.7263 9.44036 14.1667 8.75 14.1667C8.05964 14.1667 7.5 14.7263 7.5 15.4167C7.5 16.107 8.05964 16.6667 8.75 16.6667Z" fill={c}/>
    <path d="M12.0833 13.3333C12.7737 13.3333 13.3333 12.7737 13.3333 12.0833C13.3333 11.393 12.7737 10.8333 12.0833 10.8333C11.393 10.8333 10.8333 11.393 10.8333 12.0833C10.8333 12.7737 11.393 13.3333 12.0833 13.3333Z" fill={c}/>
    <path d="M8.75 10C9.44036 10 10 9.44036 10 8.75C10 8.05964 9.44036 7.5 8.75 7.5C8.05964 7.5 7.5 8.05964 7.5 8.75C7.5 9.44036 8.05964 10 8.75 10Z" fill={c}/>
  </svg>
);
const IconBell = ({ c }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M18.7934 11.0083L17.3333 5.76335C16.8624 4.07331 15.8402 2.58912 14.4291 1.54659C13.018 0.504061 11.2989 -0.0370099 9.54512 0.00933999C7.7913 0.0556899 6.10326 0.686802 4.7492 1.80241C3.39514 2.91801 2.45272 4.45412 2.07168 6.16668L0.943349 11.2408C0.794494 11.9108 0.797974 12.6056 0.953534 13.274C1.10909 13.9424 1.41276 14.5673 1.84213 15.1026C2.27149 15.638 2.81559 16.0701 3.43427 16.367C4.05296 16.664 4.73043 16.8182 5.41668 16.8183H5.75002C6.01521 17.7354 6.57121 18.5415 7.33429 19.1152C8.09736 19.6889 9.02618 19.9991 9.98085 19.9991C10.9355 19.9991 11.8643 19.6889 12.6274 19.1152C13.3905 18.5415 13.9465 17.7354 14.2117 16.8183H14.3725C15.0791 16.8184 15.7762 16.6551 16.4092 16.3412C17.0423 16.0273 17.5942 15.5713 18.0218 15.0087C18.4494 14.4462 18.7412 13.7924 18.8743 13.0985C19.0074 12.4045 18.9783 11.6892 18.7892 11.0083H18.7934ZM16.0359 13.495C15.8424 13.7519 15.5917 13.96 15.3037 14.103C15.0156 14.2459 14.6982 14.3196 14.3767 14.3183H5.41668C5.10477 14.3183 4.79686 14.2482 4.51566 14.1132C4.23446 13.9782 3.98715 13.7819 3.79199 13.5385C3.59683 13.2952 3.45879 13.0112 3.38807 12.7074C3.31734 12.4036 3.31573 12.0878 3.38335 11.7833L4.51168 6.70001C4.77078 5.53007 5.4138 4.48043 6.33839 3.71817C7.26297 2.95591 8.41598 2.52485 9.61386 2.49361C10.8117 2.46237 11.9856 2.83275 12.9487 3.54577C13.9118 4.2588 14.6086 5.2735 14.9283 6.42835L16.385 11.6733C16.4729 11.9832 16.4871 12.3093 16.4265 12.6256C16.3658 12.9419 16.2321 13.2396 16.0359 13.495Z" fill={c}/>
  </svg>
);
const IconSliders = ({ c }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M8.91668 2.18751C8.23484 0.737748 6.50684 0.115248 5.05711 0.797084C4.44586 1.08458 3.95414 1.5763 3.66668 2.18751H1.25C0.559648 2.18751 0 2.74716 0 3.43751C0 4.12787 0.559648 4.68751 1.25 4.68751H3.6625C4.34434 6.13728 6.07234 6.75978 7.52207 6.07794C8.13328 5.79048 8.625 5.29872 8.9125 4.68751H18.75C19.4404 4.68751 20 4.12787 20 3.43751C20 2.74716 19.4404 2.18751 18.75 2.18751H8.91668Z" fill={c}/>
    <path d="M13.7125 7.08334C12.5889 7.08534 11.5668 7.73409 11.0867 8.75002H1.25C0.559648 8.75002 0 9.30967 0 10C0 10.6904 0.559648 11.25 1.25 11.25H11.0833C11.7652 12.6998 13.4932 13.3223 14.9429 12.6405C15.5541 12.353 16.0458 11.8612 16.3333 11.25H18.75C19.4404 11.25 20 10.6904 20 10C20 9.30967 19.4404 8.75002 18.75 8.75002H16.3375C15.8575 7.73436 14.8359 7.08569 13.7125 7.08334Z" fill={c}/>
    <path d="M6.2875 13.6458C5.16414 13.6481 4.14246 14.2969 3.6625 15.3125H1.25C0.559648 15.3125 0 15.8722 0 16.5625C0 17.2529 0.559648 17.8125 1.25 17.8125H3.6625C4.34434 19.2623 6.07234 19.8848 7.52207 19.203C8.13328 18.9155 8.625 18.4237 8.9125 17.8125H18.75C19.4404 17.8125 20 17.2529 20 16.5625C20 15.8722 19.4404 15.3125 18.75 15.3125H8.91668C8.43605 14.2955 7.41234 13.6466 6.2875 13.6458Z" fill={c}/>
  </svg>
);

// ── Icon button ────────────────────────────────────────────────────────────────
function IconBtn({ children, title }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      title={title}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: 40, height: 40, borderRadius: 10, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: hovered ? '#EEF3FF' : 'transparent',
        border: '1px solid transparent',
        cursor: 'pointer', transition: `all ${DS.durFast} ${DS.ease}`,
      }}
    >
      {children}
    </button>
  );
}

// ── Breadcrumb ───────────────────────────────────────────────────────────────
function Breadcrumb({ admin }) {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);
  // In admin the home crumb is the console itself, so its icon leads there.
  const homeTo = admin ? '/admin' : '/home';
  const atHome = admin ? segments.length <= 1 : segments.length === 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, fontFamily: DS.ff }}>
      <Link to={homeTo} title={admin ? 'Admin console' : 'Home'}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 9, textDecoration: 'none' }}>
        <IconHome c={atHome ? ACCENT : '#8A93A6'} />
      </Link>
      {segments.map((seg, i) => {
        const isLast = i === segments.length - 1;
        const to = '/' + segments.slice(0, i + 1).join('/');
        return (
          <React.Fragment key={to}>
            <IconChevron c="#C2CAD6" />
            <Link to={to}
              style={{
                fontSize: 15,
                fontWeight: isLast ? 600 : 500,
                color: isLast ? ACCENT : '#5A6273',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}>
              {labelFor(seg)}
            </Link>
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── Account menu (avatar, top right) ────────────────────────────────────────
// Shared DS MenuItem (Kind=WithIcon) rows and a label-less MenuSection.
function AccountMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    const f = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', f);
    return () => document.removeEventListener('mousedown', f);
  }, []);
  const go = (to) => { setOpen(false); navigate(to); };

  return (
    <div ref={ref} style={{ position: 'relative', marginLeft: 4 }}>
      {/* Avatar — 2026 brand favicon logo with initials overlaid */}
      <button type="button" aria-label="Account" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        style={{
          position: 'relative', display: 'block', padding: 0, border: 'none', background: 'none',
          width: 40, height: 40, borderRadius: '50%', flexShrink: 0, cursor: 'pointer',
          boxShadow: open ? `0 0 0 3px ${DS.brandPrimarySubtle}, 0 1px 3px rgba(20,30,60,0.25)` : '0 1px 3px rgba(20,30,60,0.25)',
        }}>
        <img
          src={faviconLogo}
          alt=""
          style={{
            width: '100%', height: '100%', borderRadius: '50%',
            objectFit: 'cover', display: 'block',
          }}
        />
        <span style={{
          position: 'absolute', inset: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: DS.white, fontSize: 13, fontWeight: 700, letterSpacing: '0.3px',
          textShadow: '0 1px 2px rgba(20,30,60,0.45)',
          pointerEvents: 'none',
        }}>
          MB
        </span>
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 40, width: 240,
          background: DS.surfaceCanvas, border: `1px solid ${DS.borderSection}`,
          borderRadius: DS.radiusLg, boxShadow: DS.shadowMd, padding: 6,
          display: 'flex', flexDirection: 'column', gap: 2,
        }}>
          <MenuItem icon={<Ico.Sparkle />} label="ArenaPulse studio"
            selected={pathname === '/arenapulse-studio'} onClick={() => go('/arenapulse-studio')} />
          <MenuSection />
          <MenuItem icon={<Ico.Logout />} label="Log out" onClick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────
/* Admin only: the tenant being worked on, top right — it used to sit in the
   sidebar footer. Same identity tile as the client card. */
function TenantBadge() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
        <span style={{ fontSize: 11, lineHeight: '14px', color: DS.textSecondary, fontFamily: DS.ff }}>Tenant</span>
        <span style={{ fontSize: 14, lineHeight: '18px', fontWeight: 600, color: DS.textStrong, fontFamily: DS.ff }}>Nom du client</span>
      </div>
      <div style={{
        width: 38, height: 38, borderRadius: 8, background: '#180636', flexShrink: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        color: DS.white, lineHeight: '8px',
      }}>
        <span style={{ fontSize: 7, fontWeight: 700, letterSpacing: '0.5px' }}>PARIS</span>
        <span style={{ fontSize: 7, fontWeight: 700, letterSpacing: '0.5px' }}>MUSÉES</span>
      </div>
    </div>
  );
}

/* `admin` — the CS back-office variant: breadcrumb + tenant only. Search,
   AI, notifications, preferences and the avatar belong to the client app. */
export default function TopHeader({ admin = false }) {
  const [q, setQ] = useState('');

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 30,
      background: DS.white,
      borderBottom: '1px solid #EAECEF',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      // DS Organisms/TopBar is 72 tall (mockup 2052:38178). Was 14px/68.
      gap: 16, padding: '16px 32px', minHeight: 72,
      fontFamily: DS.ff,
    }}>
      <Breadcrumb admin={admin} />

      {admin ? <TenantBadge /> : (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {/* Search — Molecules/SearchBar (171:44), the header-only search. The
            rest of the app uses SearchField (Atoms/SearchInput). */}
        <HeaderSearch
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Quick search…"
        />

        <IconBtn title="AI"><IconApps c={ACCENT} /></IconBtn>
        <IconBtn title="Notifications"><IconBell c={ACCENT} /></IconBtn>
        <IconBtn title="Preferences"><IconSliders c={ACCENT} /></IconBtn>

        <AccountMenu />
      </div>
      )}
    </header>
  );
}
