import { Link, NavLink, Outlet } from 'react-router';
import styles from './Layout.module.css';
import { StatusBanners } from './StatusBanners';

const NAV_ITEMS = [
  { to: '/', label: 'مجموعه‌ها' },
  { to: '/cards', label: 'همه کارت‌ها' },
  { to: '/settings', label: 'تنظیمات' },
] as const;

export function Layout() {
  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            جعبه لایتنر
          </Link>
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
