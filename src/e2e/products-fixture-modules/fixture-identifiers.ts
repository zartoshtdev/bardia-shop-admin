export const UI =
  "http://127.0.0.1:3111";

export const MOCK =
  "http://127.0.0.1:3198";

export const ID = {
  category:
    "00000000-0000-4000-8000-000000000101",

  brandA:
    "00000000-0000-4000-8000-000000000201",

  brandB:
    "00000000-0000-4000-8000-000000000202",

  cream:
    "00000000-0000-4000-8000-000000000301",

  sun:
    "00000000-0000-4000-8000-000000000302",

  creamVariant:
    "00000000-0000-4000-8000-000000000401",

  sunVariant:
    "00000000-0000-4000-8000-000000000402",

  lot:
    "00000000-0000-4000-8000-000000000501",

  media:
    "00000000-0000-4000-8000-000000000601",
};

export const now =
  "2026-10-12T10:00:00.000Z";

export const after = (days: number) =>
  new Date(
    Date.now() +
      days * 86400_000,
  ).toISOString();

export const dayAfter = (
  days: number,
) =>
  after(days).slice(
    0,
    10,
  );
