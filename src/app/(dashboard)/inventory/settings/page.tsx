"use client";

/*
 * ==================================================
 * 01. IMPORTS
 * ==================================================
 */

import {
  useState,
} from "react";

import Link from "next/link";

import {
  InventorySettingsPanel,
} from "@/features/inventory/components/inventory-settings-panel";

import {
  InventoryExpiryOverview,
} from "@/features/inventory/components/inventory-expiry-overview";

/*
 * ==================================================
 * 02. SETTINGS PAGE
 * ==================================================
 */

export default function InventorySettingsPage() {
  const [
    expiryRefreshToken,
    setExpiryRefreshToken,
  ] = useState(0);

  return (
    <div className="space-y-6">
      {/*
       * ============================================
       * 03. BACK NAVIGATION
       * ============================================
       */}

      <div>
        <Link
          href="/inventory"
          className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium text-ink"
        >
          بازگشت به مدیریت انبار
        </Link>
      </div>

      {/*
       * ============================================
       * 04. SETTINGS FORM
       * ============================================
       */}

      <InventorySettingsPanel
        onSaved={() =>
          setExpiryRefreshToken(
            (value) => value + 1,
          )
        }
      />

      {/*
       * ============================================
       * 05. UPDATED EXPIRY OVERVIEW
       * ============================================
       */}

      <InventoryExpiryOverview
        refreshToken={
          expiryRefreshToken
        }
      />
    </div>
  );
}