"use client";

export function InventoryManagerInformation() {
  return (
    <>
          {/*
           * ========================================
           * 21. INVENTORY INFORMATION
           * ========================================
           */}

          <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">

            <h2 className="text-sm font-bold text-ink">
              راهنمای تعدادهای انبار
            </h2>

            <div className="mt-3 space-y-2 text-sm leading-7 text-muted">

              <p>

                <strong className="text-ink">
                  فیزیکی:
                </strong>{" "}

                تعداد واقعی کالا در انبار.

              </p>

              <p>

                <strong className="text-ink">
                  رزرو موقت:
                </strong>{" "}

                تعداد کنارگذاشته‌شده برای
                فرایند خرید مشتریان.

              </p>

              <p>

                <strong className="text-ink">
                  متعهد سفارش:
                </strong>{" "}

                تعداد تخصیص‌یافته به
                سفارش‌های ثبت‌شده و
                ارسال‌نشده.

              </p>

              <p>

                <strong className="text-ink">
                  موجودی آزاد سری:
                </strong>{" "}

                مقدار محاسبه‌شده توسط بک‌اند
                برای همین سری؛ لزوماً به معنی
                قابل خرید بودن تنوع در سایت نیست.

              </p>

            </div>

          </section>
    </>
  );
}
