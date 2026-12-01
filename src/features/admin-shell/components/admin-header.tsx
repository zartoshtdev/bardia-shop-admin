"use client";

import { useState } from "react";
import Link from "next/link";

import { ChevronLeft, Menu } from "lucide-react";

import { AdminAccountMenu } from "./admin-account-menu";

type AdminHeaderProps = {
  title: string;
  onOpenMobileMenu: () => void;
};

export function AdminHeader({ title, onOpenMobileMenu }: AdminHeaderProps) {
  const isRootTitle = title === "پنل مدیریت";

  const [logoStage, setLogoStage] = useState<0 | 1 | 2 | 3>(0);

  return (
    <header
      className="
        sticky top-0 z-30
        grid min-h-16 w-full
        grid-cols-[minmax(0,1fr)_auto_auto] items-center lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]
        gap-2
        border-b border-border
        bg-surface/95
        px-2.5
        backdrop-blur-sm
        sm:min-h-20 sm:gap-3 sm:px-6
        lg:px-8
      "
    >
      {/* Right side: mobile menu and page title */}

      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="باز کردن منوی اصلی"
          aria-controls="admin-mobile-navigation"
          className="
            flex size-9 shrink-0
            items-center justify-center
            rounded-lg
            text-ink
            transition-colors
            hover:bg-canvas
            focus-visible:outline-2
            focus-visible:outline-brand
            sm:size-11 sm:rounded-xl
            lg:hidden
          "
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        {/* Breadcrumb and title */}

        <div className="min-w-0 flex-1 overflow-hidden">
          <nav
            aria-label="مسیر صفحه"
            className="
              mb-0.5
              flex min-w-0
              items-center gap-1
              overflow-hidden
              text-[10px] leading-4
              text-muted
              sm:mb-1 sm:text-xs
            "
          >
            <Link
              href="/dashboard"
              aria-current={isRootTitle ? "page" : undefined}
              className="
                max-w-[78px]
                shrink-0 truncate
                hover:text-brand
                sm:max-w-none
              "
            >
              پنل مدیریت
            </Link>

            {!isRootTitle && (
              <>
                <ChevronLeft size={12} aria-hidden="true" className="shrink-0 sm:size-[13px]" />

                <span
                  aria-current="page"
                  title={title}
                  className="
                    min-w-0 flex-1
                    truncate
                  "
                >
                  {title}
                </span>
              </>
            )}
          </nav>

          <h1
            title={title}
            className="
              truncate
              text-sm font-bold
              leading-6 text-ink
              sm:text-lg sm:leading-7
              lg:text-xl
            "
          >
            {title}
          </h1>
        </div>
      </div>

      {/* Center: store logo */}
      <Link
        href="/dashboard"
        aria-label="رفتن به داشبورد"
        className="
          flex shrink-0
          items-center justify-center
          rounded-xl
          focus-visible:outline-2
          focus-visible:outline-brand
          lg:flex
        "
      >
        {logoStage === 3 ? (
          <span className="whitespace-nowrap text-[10px] font-extrabold text-brand sm:text-sm lg:text-lg">
            بردیا شاپ
          </span>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={logoStage}
            src={
              logoStage === 0
                ? "/brand/bardia-admin-v1/logo-192.webp"
                : logoStage === 1
                  ? "/brand/bardia-admin-v1/logo-192.png"
                  : "/brand/bardia-admin-v1/logo-96.png"
            }
            alt="لوگوی بردیا شاپ"
            width={192}
            height={192}
            decoding="async"
            onError={() => {
              setLogoStage((current) => (current < 3 ? ((current + 1) as 0 | 1 | 2 | 3) : 3));
            }}
            className="block size-9 shrink-0 object-contain sm:size-12 lg:size-[72px]"
          />
        )}
      </Link>

      {/* Left side: account menu */}

      <div className="shrink-0 justify-self-end">
        <AdminAccountMenu />
      </div>
    </header>
  );
}
