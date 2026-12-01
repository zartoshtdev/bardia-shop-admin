import type { Metadata } from "next";

import Link from "next/link";

import {
  ArrowUpLeft,
  FolderTree,
  Package,
  ShoppingCart,
  Tags,
  Warehouse,
} from "lucide-react";

import styles from "./dashboard.module.css";

/*
 * ==========================================
 * PAGE METADATA
 * ==========================================
 */

export const metadata: Metadata = {
  title: "داشبورد | پنل مدیریت",
};

/*
 * ==========================================
 * MANAGEMENT CARDS
 * ==========================================
 *
 * Only existing and active routes.
 */

const managementCards = [
  {
    href: "/categories",
    title: "دسته‌بندی‌ها",
    icon: FolderTree,
    colorClass: styles.categories,
    positionClass: styles.positionTop,
  },
  {
    href: "/brands",
    title: "برندها",
    icon: Tags,
    colorClass: styles.brands,
    positionClass: styles.positionRight,
  },
  {
    href: "/products",
    title: "محصولات",
    icon: Package,
    colorClass: styles.products,
    positionClass: styles.positionBottom,
  },
  {
    href: "/inventory",
    title: "مدیریت انبار",
    icon: Warehouse,
    colorClass: styles.inventory,
    positionClass: styles.positionLeft,
  },
] as const;

/*
 * ==========================================
 * DASHBOARD PAGE
 * ==========================================
 */

export default function DashboardPage() {
  return (
    <main
      dir="rtl"
      className={styles.dashboard}
    >
      {/*
       * ======================================
       * ANIMATED DASHBOARD
       * ======================================
       */}

      <section
        aria-labelledby="dashboard-title"
        className={styles.animatedSection}
      >
        {/*
         * Background decorations
         */}

        <div
          aria-hidden="true"
          className={`${styles.backgroundCircle} ${styles.backgroundCircleOne}`}
        />

        <div
          aria-hidden="true"
          className={`${styles.backgroundCircle} ${styles.backgroundCircleTwo}`}
        />

        {/*
         * Dashboard heading
         */}

        <header className={styles.heading}>
          <span className={styles.headingBadge}>
            پنل مدیریت فروشگاه
          </span>

          <h1
            id="dashboard-title"
            className={styles.headingTitle}
          >
            به پنل مدیریت خوش آمدید
          </h1>
        </header>

        {/*
         * ======================================
         * ORBITAL CARDS
         * ======================================
         */}

        <div className={styles.orbitStage}>
          {/*
           * Center of the dashboard
           */}

          <div
            className={styles.orbitCenter}
            aria-hidden="true"
          >
            <div className={styles.centerContent}>
              <span className={styles.centerSubtitle}>
                مرکز مدیریت
              </span>

              <span className={styles.centerTitle}>
                فروشگاه
              </span>

              <span className={styles.centerDot} />
            </div>
          </div>

          {/*
           * Rotating orbit
           */}

          <div className={styles.orbitTrack}>
            {managementCards.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.href}
                  className={`${styles.orbitPosition} ${item.positionClass}`}
                >
                  {/*
                   * Opposite rotation:
                   * keeps card text upright.
                   */}

                  <div className={styles.counterRotation}>
                    {/*
                     * Gentle vertical floating.
                     */}

                    <div className={styles.floatingCard}>
                      <Link
                        href={item.href}
                        className={`${styles.featureCard} ${item.colorClass}`}
                      >
                        {/*
                         * Card icon
                         */}

                        <span className={styles.featureIcon}>
                          <Icon
                            size={27}
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        </span>

                        {/*
                         * Card title
                         */}

                        <span className={styles.featureTitle}>
                          {item.title}
                        </span>

                        {/*
                         * Card action
                         */}

                        <span className={styles.featureAction}>
                          <span>
                            ورود به بخش
                          </span>

                          <ArrowUpLeft
                            size={16}
                            aria-hidden="true"
                          />
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/*
       * ======================================
       * ORDERS MANAGEMENT
       * ======================================
       *
       * Full-width static card.
       *
       * This card does not rotate or float.
       */}

      <section
        aria-label="مدیریت سفارش‌ها"
        className={styles.ordersSection}
      >
        <Link
          href="/orders"
          className={styles.ordersCard}
        >
          {/*
           * Orders icon
           */}

          <span className={styles.ordersIcon}>
            <ShoppingCart
              size={32}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </span>

          {/*
           * Orders title
           */}

          <span className={styles.ordersContent}>
            <span className={styles.ordersLabel}>
              بخش فروش
            </span>

            <span className={styles.ordersTitle}>
              مدیریت سفارش‌ها
            </span>
          </span>

          {/*
           * Orders action
           */}

          <span className={styles.ordersAction}>
            <span>
              مشاهده سفارش‌ها
            </span>

            <ArrowUpLeft
              size={19}
              aria-hidden="true"
            />
          </span>
        </Link>
      </section>
    </main>
  );
}