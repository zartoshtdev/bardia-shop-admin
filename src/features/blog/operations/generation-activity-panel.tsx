"use client";

import { useEffect, useState } from "react";
import styles from "./generation-activity.module.css";

function remaining(target: string | null, now: number): string | null {
  const when = target ? Date.parse(target) : Number.NaN;

  if (!Number.isFinite(when)) return null;

  const seconds = Math.max(0, Math.ceil((when - now) / 1000));

  const pad = (value: number) => String(value).padStart(2, "0");

  return [
    pad(Math.floor(seconds / 3600)),
    pad(Math.floor((seconds % 3600) / 60)),
    pad(seconds % 60),
  ].join(":");
}

function RobotPortrait({ awake }: { awake: boolean }) {
  return (
    <svg
      role="img"
      aria-label={awake ? "ربات بیدار و فعال" : "ربات خوابیده و غیرفعال"}
      viewBox="0 0 360 260"
      className={`${styles.robot} ${awake ? styles.robotAwake : styles.robotSleep}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="studioBotBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffaf3" />
          <stop offset=".48" stopColor="#d6c4bf" />
          <stop offset="1" stopColor="#aa9392" />
        </linearGradient>

        <linearGradient id="studioBotFace" x1="0" y1="0" x2=".9" y2="1">
          <stop offset="0" stopColor="#373842" />
          <stop offset="1" stopColor="#1e242d" />
        </linearGradient>

        <linearGradient id="studioBotChest" x1=".1" y1="0" x2=".9" y2="1">
          <stop offset="0" stopColor="#fffdf7" />
          <stop offset="1" stopColor="#c0a9a6" />
        </linearGradient>

        <radialGradient id="studioBotHalo">
          <stop offset="0" stopColor="#df9b9d" stopOpacity=".65" />
          <stop offset="1" stopColor="#df9b9d" stopOpacity="0" />
        </radialGradient>

        <filter id="studioBotShadow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      <ellipse
        cx="180"
        cy="232"
        rx="121"
        ry="16"
        fill="#6b585b"
        opacity=".2"
        filter="url(#studioBotShadow)"
      />

      <circle cx="180" cy="128" r="124" fill="url(#studioBotHalo)" className={styles.halo} />

      <g className={styles.robotBody}>
        <path
          d="
            M124 195
            C121 167 145 154 180 154
            C215 154 239 167 236 195
            L229 234
            Q180 252 131 234 Z
          "
          fill="url(#studioBotChest)"
          stroke="#8b777a"
          strokeWidth="3"
        />

        <path
          d="
            M129 187
            C108 181 103 202 105 219
            Q108 230 121 227
            L137 215 Z
          "
          fill="#b7a2a1"
          stroke="#806b6f"
          strokeWidth="3"
        />

        <path
          d="
            M231 187
            C252 181 257 202 255 219
            Q252 230 239 227
            L223 215 Z
          "
          fill="#b7a2a1"
          stroke="#806b6f"
          strokeWidth="3"
        />

        <path
          d="M146 204 Q180 213 214 204"
          fill="none"
          stroke="#aa9693"
          strokeWidth="2.4"
          opacity=".55"
        />

        <circle
          cx="180"
          cy="220"
          r="9"
          fill={awake ? "#d87989" : "#958f91"}
          stroke="#fff2e6"
          strokeWidth="3"
          className={styles.powerLight}
        />
      </g>

      <g className={styles.robotHead}>
        <path d="M180 46 V27" fill="none" stroke="#85747b" strokeWidth="7" strokeLinecap="round" />

        <circle
          cx="180"
          cy="23"
          r="9"
          fill={awake ? "#d96d83" : "#b8abad"}
          stroke="#fff9f1"
          strokeWidth="3"
          className={styles.antenna}
        />

        <rect
          x="83"
          y="62"
          width="195"
          height="120"
          rx="47"
          fill="url(#studioBotBody)"
          stroke="#8e7a7c"
          strokeWidth="3"
        />

        <rect
          x="98"
          y="77"
          width="165"
          height="92"
          rx="33"
          fill="url(#studioBotFace)"
          stroke="#fff8f1"
          strokeWidth="4"
        />

        <path
          d="M119 87 C145 80 195 81 214 86"
          fill="none"
          stroke="#fff"
          strokeOpacity=".16"
          strokeWidth="6"
          strokeLinecap="round"
        />

        <rect
          x="72"
          y="103"
          width="16"
          height="34"
          rx="8"
          fill="#c9acaa"
          stroke="#8e777a"
          strokeWidth="2"
        />

        <rect
          x="273"
          y="103"
          width="16"
          height="34"
          rx="8"
          fill="#c9acaa"
          stroke="#8e777a"
          strokeWidth="2"
        />

        {awake ? (
          <g className={styles.awakeFeatures}>
            <ellipse cx="144" cy="121" rx="10" ry="16" fill="#ffd8cf" />

            <ellipse cx="217" cy="121" rx="10" ry="16" fill="#ffd8cf" />

            <circle cx="147" cy="117" r="3.5" fill="white" />

            <circle cx="220" cy="117" r="3.5" fill="white" />

            <path
              d="M165 145 Q181 159 196 145"
              fill="none"
              stroke="#f0a4b2"
              strokeWidth="5"
              strokeLinecap="round"
            />

            <circle cx="117" cy="146" r="8" fill="#cf7e91" opacity=".42" />

            <circle cx="244" cy="146" r="8" fill="#cf7e91" opacity=".42" />
          </g>
        ) : (
          <g className={styles.sleepFeatures}>
            <path
              d="
                M130 124 Q144 136 158 124
                M203 124 Q217 136 231 124
              "
              fill="none"
              stroke="#d9bbb9"
              strokeWidth="6"
              strokeLinecap="round"
            />

            <path
              d="M174 150 Q180 145 187 150"
              fill="none"
              stroke="#c09da1"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        )}
      </g>

      {!awake && (
        <g fill="#8d707a" fontFamily="sans-serif" fontWeight="700">
          <text x="275" y="71" fontSize="21">
            z
          </text>
          <text x="294" y="52" fontSize="29" opacity=".65">
            z
          </text>
          <text x="317" y="28" fontSize="39" opacity=".35">
            z
          </text>
        </g>
      )}

      {awake && (
        <g fill="none" stroke="#b9667c" strokeLinecap="round" className={styles.robotSignals}>
          <path
            d="
              M60 82 L43 70
              M60 120 H37
              M300 85 L318 69
              M300 119 H325
            "
            strokeWidth="4"
          />

          <circle cx="41" cy="159" r="4" fill="#d695a4" stroke="none" />

          <circle cx="315" cy="156" r="4" fill="#d695a4" stroke="none" />
        </g>
      )}
    </svg>
  );
}

export function GenerationActivityPanel({
  active,
  offline = false,
  quotaExhausted,
  availableAt,
  canCancel,
  cancelling,
  onCancel,
  notice,
}: {
  active: boolean;
  offline?: boolean;
  quotaExhausted: boolean;
  availableAt: string | null;
  canCancel: boolean;
  cancelling: boolean;
  onCancel: () => void;
  notice?: { tone: "ok" | "error"; text: string } | null;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!quotaExhausted) return;

    const timer = window.setInterval(() => setNow(Date.now()), 1000);

    return () => window.clearInterval(timer);
  }, [quotaExhausted, availableAt]);

  const animated = active && !quotaExhausted && !offline;

  const time = remaining(availableAt, now);

  return (
    <section
      aria-label="فضای تولید هوش مصنوعی"
      data-ai-active={String(animated)}
      data-ai-quota-exhausted={String(quotaExhausted)}
      data-ai-offline={String(offline)}
      className={styles.shell}
    >
      <div
        className={`
          ${styles.frame}
          ${animated ? styles.frameOn : ""}
        `}
      >
        <div
          className={`
            ${styles.canvas}
            ${animated ? styles.canvasOn : ""}
            ${quotaExhausted ? styles.canvasLimit : ""}
          `}
        >
          <div aria-hidden="true" className={styles.softGrid} />

          <span aria-hidden="true" className={`${styles.ambient} ${styles.ambientLeft}`} />

          <span aria-hidden="true" className={`${styles.ambient} ${styles.ambientRight}`} />

          <span aria-hidden="true" className={`${styles.mote} ${styles.moteOne}`} />

          <span aria-hidden="true" className={`${styles.mote} ${styles.moteTwo}`} />

          <span aria-hidden="true" className={`${styles.mote} ${styles.moteThree}`} />

          <RobotPortrait awake={animated} />

          <div className={styles.center}>
            {notice && (
              <div
                role="alert"
                className={`${styles.feedback} ${
                  notice.tone === "ok" ? styles.feedbackOk : styles.feedbackError
                }`}
              >
                <strong>{notice.text}</strong>
              </div>
            )}

            {quotaExhausted && (
              <div className={styles.limit}>
                <strong>سقف روزانه تولید مقاله به پایان رسیده است.</strong>

                <span>زمان باقی‌مانده تا بازشدن سهمیه</span>

                {time ? (
                  <time role="timer" aria-live="off" dir="ltr" className={styles.timer}>
                    {time}
                  </time>
                ) : (
                  <span>زمان دقیق از سرور دریافت نشده است.</span>
                )}
              </div>
            )}

            {canCancel && (
              <button
                type="button"
                disabled={cancelling || offline}
                onClick={onCancel}
                className={styles.cancel}
              >
                {cancelling ? "در حال لغو درخواست..." : "لغو درخواست"}
              </button>
            )}
          </div>
        </div>

        {animated && (
          <svg className={styles.racingBorder} aria-hidden="true" focusable="false">
            <rect x="0" y="0" width="100%" height="100%" rx="24" pathLength="100" />
          </svg>
        )}
      </div>

      <p className={styles.quota}>سقف روزانه: ۵ تلاش</p>
    </section>
  );
}
