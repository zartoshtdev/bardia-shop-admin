import { CategoriesManager } from "@/features/categories/components/categories-manager";

import { CategoryAuditExplorer } from "@/features/audit/components/category-audit-explorer";

export default function CategoriesPage() {
  return (
    <div className="space-y-8">
      <CategoriesManager />

      <CategoryAuditExplorer />
    </div>
  );
}