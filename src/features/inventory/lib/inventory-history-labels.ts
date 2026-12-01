/*
 * ==================================================
 * 07. AUDIT ACTION TITLE
 * ==================================================
 */

export function getAuditActionTitle(
  action: string,
): string {
  switch (action) {
    case "lot.created":
      return "ثبت سری موجودی";

    case "lot.updated":
      return "ویرایش مشخصات سری";

    case "stock.adjusted":
      return "اصلاح تعداد فیزیکی";

    default:
      return action;
  }
}
