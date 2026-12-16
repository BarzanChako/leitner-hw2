import { Link, NavLink, Outlet } from 'react-router';
import { useAppData } from '../state/useAppData';
import { Badge } from './Badge';
import styles from './Layout.module.css';
import { StatusBanners } from './StatusBanners';

const NAV_ITEMS = [
  { to: '/', label: 'مجموعه‌ها' },
  { to: '/cards', label: 'همه کارت‌ها' },
  { to: '/settings', label: 'تنظیمات' },
] as const;

export function Layout() {
  const { data } = useAppData();

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brandRow}>
            <Link to="/" className={styles.brand}>
              جعبه لایتنر
            </Link>
            {data.settings.intervalUnit === 'minute' && (
              <Link
                to="/settings"
                className={styles.modeLink}
                title="فاصله مرورها بر حسب دقیقه است. تغییر در تنظیمات"
              >
                <Badge tone="danger">حالت آزمایشی</Badge>
              </Link>
            )}
          </div>
          <nav className={styles.nav} aria-label="ناوبری اصلی">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end
                className={({ isActive }) =>
                  isActive ? `${styles.navLink} ${styles.active}` : styles.navLink
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className={styles.main}>
        <StatusBanners />
        <Outlet />
      </main>
    </>
  );
}
