import { createServer } from "node:http";
import {
  createHash,
  randomUUID,
} from "node:crypto";

if (process.env.PRODUCTS_E2E_ONLY !== "1") {
  throw new Error(
    "Products mock must start from playwright.products.config.ts",
  );
}

const HOST = "127.0.0.1";
const PORT = 3198;

const TOKEN = /^[\w-]{43}$/;

const spaces = new Map();

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/U7cAAAAASUVORK5CYII=",
  "base64",
);

function json(res, status, value) {
  if (res.destroyed || res.writableEnded) {
    return;
  }

  res.writeHead(status, {
    "content-type":
      "application/json; charset=utf-8",

    "cache-control": "no-store",

    "x-products-e2e-mock": "1",
  });

  res.end(JSON.stringify(value));
}

function fail(res, status, code, message) {
  json(res, status, {
    code,
    message,
  });
}

function pageOf(items, query) {
  const page = Math.max(
    1,
    Math.min(
      100_000,
      Number(query.get("page")) || 1,
    ),
  );

  const requestedLimit = Number(
    query.get("limit"),
  );

  const limit = [10, 20, 50, 100].includes(
    requestedLimit,
  )
    ? requestedLimit
    : 20;

  return {
    items: items.slice(
      (page - 1) * limit,
      page * limit,
    ),

    total: items.length,
    page,
    limit,

    pages: Math.ceil(
      items.length / limit,
    ),
  };
}

async function readBody(req) {
  const parts = [];

  let size = 0;

  for await (const part of req) {
    size += part.length;

    if (size > 8 * 1024 * 1024) {
      throw new Error(
        "Body exceeds mock limit",
      );
    }

    parts.push(part);
  }

  if (size === 0) {
    return null;
  }

  return JSON.parse(
    Buffer.concat(parts).toString("utf8"),
  );
}

function record(space, req, url, body) {
  space.calls.push({
    method: req.method,

    path:
      url.pathname + url.search,

    body,
  });
}

async function applyFault(
  space,
  req,
  res,
  path,
) {
  const rule = space.rules.find(
    (item) =>
      item.times > 0 &&
      item.method === req.method &&
      item.path === path,
  );

  if (!rule) {
    return false;
  }

  rule.times--;

  if (rule.delayMs) {
    await new Promise((resolve) =>
      setTimeout(
        resolve,
        Math.min(
          rule.delayMs,
          10_000,
        ),
      ),
    );
  }

  if (rule.drop) {
    req.socket.destroy();
    return true;
  }

  if (rule.status) {
    json(
      res,
      rule.status,

      rule.body ?? {
        code:
          rule.code ?? "MOCK_ERROR",

        message:
          rule.message ??
          "Mock failure",
      },
    );

    return true;
  }

  return false;
}

function event(
  space,
  productId,
  action,
  before,
  after,
  reason = null,
) {
  space.audit.unshift({
    id: randomUUID(),

    actor: "e2e-admin",

    action,

    entity: "product",

    entity_id: productId,

    before_value: before,

    after_value: after,

    reason,

    created_at:
      new Date().toISOString(),
  });
}

function withPrice(variant) {
  const now = Date.now();

  const discounted =
    variant.discount_price_toman !== null &&
    variant.discount_start !== null &&
    variant.discount_end !== null &&
    Date.parse(
      variant.discount_start,
    ) <= now &&
    now <
      Date.parse(
        variant.discount_end,
      );

  const price = discounted
    ? variant.discount_price_toman
    : variant.price_toman;

  return {
    ...variant,

    current_price_toman: price,

    image_urls:
      variant.images.map(
        (id) => `/api/media/${id}`,
      ),
  };
}

function detail(product) {
  return {
    ...product,

    image_urls:
      product.images.map(
        (id) => `/api/media/${id}`,
      ),

    variants:
      product.variants.map(
        withPrice,
      ),
  };
}

function list(space, query) {
  const q = (
    query.get("q") ?? ""
  )
    .trim()
    .toLowerCase();

  const brands = (
    query.get("brand_id") ?? ""
  )
    .split(",")
    .filter(Boolean);

  const status =
    query.get("status");

  const categoryId =
    query.get("category_id");

  const stock =
    query.get("stock");

  const discount =
    query.get("discount");

  const min =
    query.get("min_price");

  const max =
    query.get("max_price");

  const expiry =
    query.get("expiry");

  const from =
    query.get("created_from");

  const to =
    query.get("created_to");

  const selected = [];

  for (const product of space.products) {
    if (
      status &&
      product.status !== status
    ) {
      continue;
    }

    if (
      brands.length &&
      !brands.includes(
        product.brand_id,
      )
    ) {
      continue;
    }

    if (
      categoryId &&
      product.category_id !== categoryId
    ) {
      continue;
    }

    const day =
      product.created_at.slice(
        0,
        10,
      );

    if (
      (from && day < from) ||
      (to && day > to)
    ) {
      continue;
    }

    const variants =
      product.variants.filter(
        (variant) => {
          if (!variant.active) {
            return false;
          }

          if (
            q &&
            !product.name
              .toLowerCase()
              .includes(q) &&
            !variant.sku
              .toLowerCase()
              .includes(q)
          ) {
            return false;
          }

          if (
            stock === "available" &&
            Number(
              variant.available,
            ) <= 0
          ) {
            return false;
          }

          if (
            stock === "out" &&
            Number(
              variant.available,
            ) !== 0
          ) {
            return false;
          }

          if (
            stock === "low" &&
            (
              variant.low_stock_threshold ===
                null ||
              Number(
                variant.available,
              ) >
                variant.low_stock_threshold
            )
          ) {
            return false;
          }

          const effective =
            withPrice(
              variant,
            ).current_price_toman;

          if (
            min &&
            BigInt(effective) <
              BigInt(min)
          ) {
            return false;
          }

          if (
            max &&
            BigInt(effective) >
              BigInt(max)
          ) {
            return false;
          }

          if (
            discount &&
            String(
              BigInt(effective) <
                BigInt(
                  variant.price_toman,
                ),
            ) !== discount
          ) {
            return false;
          }

          if (expiry) {
            const now =
              new Date()
                .toISOString()
                .slice(0, 10);

            const near =
              new Date(
                Date.now() +
                  30 * 86400_000,
              )
                .toISOString()
                .slice(0, 10);

            const hasLot =
              space.lots.some(
                (lot) =>
                  lot.variant_id ===
                    variant.id &&
                  lot.on_hand > 0 &&
                  (
                    expiry === "expired"
                      ? lot.expires_on < now
                      : lot.expires_on >= now &&
                        lot.expires_on <= near
                  ),
              );

            if (!hasLot) {
              return false;
            }
          }

          return true;
        },
      );

    if (!variants.length) {
      continue;
    }

    const matched_variants =
      variants.map(
        (variant) => ({
          id: variant.id,

          sku: variant.sku,

          options: variant.options,

          price_toman:
            withPrice(
              variant,
            ).current_price_toman,

          physical:
            Number(
              variant.physical,
            ),

          available:
            Number(
              variant.available,
            ),

          held:
            Number(
              variant.held,
            ),

          pending_dispatch:
            Number(
              variant.pending_dispatch,
            ),
        }),
      );

    const {
      variants: _variants,

      image_urls: _urls,

      ...recordFields
    } = detail(product);

    selected.push({
      ...recordFields,

      exact_sku_match:
        variants.some(
          (variant) =>
            variant.sku
              .toLowerCase() === q,
        ),

      matched_variants,
    });
  }

  const direction =
    query.get("sort") === "oldest"
      ? 1
      : -1;

  selected.sort(
    (a, b) =>
      direction *
      a.created_at.localeCompare(
        b.created_at,
      ),
  );

  if (q) {
    selected.sort(
      (a, b) =>
        Number(
          b.exact_sku_match,
        ) -
        Number(
          a.exact_sku_match,
        ),
    );
  }

  return pageOf(
    selected,
    query,
  );
}

function validWrite(
  body,
  updating = false,
) {
  const base = [
    "name",
    "description",
    "category_id",
    "brand_id",
    "status",
    "attributes",
    "images",
    "variants",
  ];

  const required = updating
    ? [
        ...base,
        "version",
      ]
    : base;

  if (
    !body ||
    typeof body !== "object" ||
    Object.keys(body)
      .sort()
      .join() !==
      required.sort().join()
  ) {
    return false;
  }

  if (
    typeof body.name !== "string" ||
    !body.name.trim() ||
    !Array.isArray(
      body.variants,
    ) ||
    body.variants.length < 1 ||
    body.variants.length > 64
  ) {
    return false;
  }

  if (
    !body.variants.some(
      (variant) =>
        variant.active === true,
    )
  ) {
    return false;
  }

  const fields = [
    "sku",
    "options",
    "price_toman",
    "discount_price_toman",
    "discount_start",
    "discount_end",
    "images",
    "active",
    "low_stock_threshold",
  ];

  for (const variant of body.variants) {
    const keys =
      Object.keys(
        variant,
      ).filter(
        (key) =>
          key !== "id",
      );

    if (
      keys.sort().join() !==
      fields.slice().sort().join()
    ) {
      return false;
    }

    if (
      !updating &&
      "id" in variant
    ) {
      return false;
    }

    if (
      typeof variant.sku !==
        "string" ||
      !/^(0|[1-9][0-9]{0,11})$/.test(
        variant.price_toman,
      )
    ) {
      return false;
    }

    if (
      !Array.isArray(
        variant.images,
      ) ||
      typeof variant.active !==
        "boolean"
    ) {
      return false;
    }
  }

  return true;
}

function save(
  space,
  old,
  body,
) {
  const id =
    old?.id ??
    randomUUID();

  const now =
    new Date().toISOString();

  const older =
    new Map(
      (
        old?.variants ?? []
      ).map(
        (variant) => [
          variant.id,
          variant,
        ],
      ),
    );

  const variants =
    body.variants.map(
      (variant) => {
        const previous =
          variant.id
            ? older.get(
                variant.id,
              )
            : null;

        return {
          ...variant,

          id:
            previous?.id ??
            randomUUID(),

          product_id: id,

          search_sku:
            variant.sku.toLowerCase(),

          created_at:
            previous?.created_at ??
            now,

          physical:
            previous?.physical ??
            "0",

          available:
            previous?.available ??
            "0",

          held:
            previous?.held ??
            "0",

          pending_dispatch:
            previous?.pending_dispatch ??
            "0",
        };
      },
    );

  for (
    const historic of
    old?.variants ?? []
  ) {
    if (
      !body.variants.some(
        (variant) =>
          variant.id ===
          historic.id,
      )
    ) {
      variants.push({
        ...historic,

        active: false,
      });
    }
  }

  return {
    id,

    name: body.name,

    search_name:
      body.name.toLowerCase(),

    description:
      body.description,

    category_id:
      body.category_id,

    brand_id:
      body.brand_id,

    status:
      body.status,

    attributes:
      body.attributes,

    images:
      body.images,

    created_at:
      old?.created_at ??
      now,

    updated_at:
      now,

    version:
      (old?.version ?? 0) +
      1,

    variants,
  };
}

async function handle(
  req,
  res,
) {
  const url = new URL(
    req.url ?? "/",

    `http://${HOST}:${PORT}`,
  );

  const path =
    url.pathname;

  // Health check

  if (
    req.method === "GET" &&
    path === "/__test__/health"
  ) {
    return json(
      res,
      200,
      {
        service:
          "products-e2e-mock",

        memoryOnly: true,
      },
    );
  }

  // Create isolated test data

  if (
    req.method === "POST" &&
    path === "/__test__/reset"
  ) {
    const data =
      await readBody(req);

    if (
      !TOKEN.test(
        data?.token ?? "",
      )
    ) {
      return fail(
        res,
        400,
        "INVALID_TOKEN",
        "Invalid test token",
      );
    }

    spaces.set(
      data.token,
      {
        authorized:
          data.authorized !==
          false,

        products:
          structuredClone(
            data.products ?? [],
          ),

        categories:
          structuredClone(
            data.categories ?? [],
          ),

        brands:
          structuredClone(
            data.brands ?? [],
          ),

        attributes:
          structuredClone(
            data.attributes ?? [],
          ),

        lots:
          structuredClone(
            data.lots ?? [],
          ),

        audit:
          structuredClone(
            data.audit ?? [],
          ),

        rules: [],

        calls: [],

        media:
          new Map(),
      },
    );

    return json(
      res,
      200,
      { ok: true },
    );
  }

  // Fault injection

  if (
    req.method === "POST" &&
    path === "/__test__/rule"
  ) {
    const rule =
      await readBody(req);

    const space =
      spaces.get(
        rule?.token,
      );

    if (!space) {
      return fail(
        res,
        404,
        "NO_FIXTURE",
        "Unknown fixture",
      );
    }

    if (
      !new Set([
        "GET",
        "POST",
        "PUT",
        "DELETE",
      ]).has(rule.method) ||
      typeof rule.path !==
        "string" ||
      !rule.path.startsWith(
        "/api/",
      )
    ) {
      return fail(
        res,
        400,
        "INVALID_RULE",
        "Unsafe rule",
      );
    }

    space.rules.push({
      ...rule,

      times:
        rule.times ?? 1,
    });

    return json(
      res,
      200,
      { ok: true },
    );
  }

  // Inspect test data and requests

  if (
    req.method === "GET" &&
    path === "/__test__/inspect"
  ) {
    const space =
      spaces.get(
        url.searchParams.get(
          "token",
        ),
      );

    if (!space) {
      return fail(
        res,
        404,
        "NO_FIXTURE",
        "Unknown fixture",
      );
    }

    const {
      media,
      ...snapshot
    } = space;

    return json(
      res,
      200,
      {
        ...snapshot,

        mediaCount:
          media.size,
      },
    );
  }

  // Authorization

  const raw =
    req.headers.authorization ??
    "";

  const token =
    raw.startsWith(
      "Bearer ",
    )
      ? raw.slice(7)
      : "";

  const space =
    TOKEN.test(token)
      ? spaces.get(token)
      : null;

  // Public media routes

  if (
    req.method === "GET" &&
    path ===
      "/api/media/placeholder.svg"
  ) {
    res.writeHead(
      200,
      {
        "content-type":
          "image/svg+xml",

        "cache-control":
          "no-store",
      },
    );

    res.end(
      '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#ddd"/></svg>',
    );

    return;
  }

  if (
    req.method === "GET" &&
    /^\/api\/media\/[a-f\d-]{36}$/i.test(
      path,
    )
  ) {
    res.writeHead(
      200,
      {
        "content-type":
          "image/png",

        "cache-control":
          "no-store",
      },
    );

    res.end(PNG);

    return;
  }

  if (
    !space ||
    !space.authorized
  ) {
    return fail(
      res,
      401,
      "UNAUTHORIZED",
      "Invalid admin session",
    );
  }

  const body =
    req.method === "GET"
      ? null
      : await readBody(req);

  record(
    space,
    req,
    url,
    body,
  );

  if (
    await applyFault(
      space,
      req,
      res,
      path,
    )
  ) {
    return;
  }

  // Authentication

  if (
    req.method === "GET" &&
    path ===
      "/api/auth/owner/me"
  ) {
    return json(
      res,
      200,
      {
        role:
          "shared-admin",
      },
    );
  }

  // Categories

  if (
    req.method === "GET" &&
    path ===
      "/api/admin/categories"
  ) {
    return json(
      res,
      200,
      space.categories,
    );
  }

  // Brands

  if (
    req.method === "GET" &&
    path ===
      "/api/admin/brands"
  ) {
    return json(
      res,
      200,
      space.brands,
    );
  }

  // Effective category attributes

  const attrs =
    path.match(
      /^\/api\/admin\/categories\/([a-f\d-]{36})\/attributes$/i,
    );

  if (
    req.method === "GET" &&
    attrs
  ) {
    return json(
      res,
      200,
      space.attributes.filter(
        (attribute) =>
          attribute.category_id ===
          attrs[1],
      ),
    );
  }

  // Product list

  if (
    req.method === "GET" &&
    path ===
      "/api/admin/products"
  ) {
    return json(
      res,
      200,

      list(
        space,
        url.searchParams,
      ),
    );
  }

  // Product creation

  if (
    req.method === "POST" &&
    path ===
      "/api/admin/products"
  ) {
    if (
      !validWrite(body)
    ) {
      return fail(
        res,
        400,
        "VALIDATION_ERROR",
        "Invalid create body",
      );
    }

    const duplicate =
      body.variants.some(
        (variant) =>
          space.products.some(
            (product) =>
              product.variants.some(
                (other) =>
                  other.sku.toLowerCase() ===
                  variant.sku.toLowerCase(),
              ),
          ),
      );

    if (duplicate) {
      return fail(
        res,
        409,
        "DUPLICATE",
        "Duplicate SKU",
      );
    }

    const product =
      save(
        space,
        null,
        body,
      );

    space.products.push(
      product,
    );

    event(
      space,
      product.id,
      "created",
      null,
      detail(product),
    );

    return json(
      res,
      201,
      detail(product),
    );
  }

  // Product detail, update and delete

  const match =
    path.match(
      /^\/api\/admin\/products\/([a-f\d-]{36})$/i,
    );

  if (match) {
    const current =
      space.products.find(
        (product) =>
          product.id ===
          match[1],
      );

    if (!current) {
      return fail(
        res,
        404,
        "NOT_FOUND",
        "Product not found",
      );
    }

    if (
      req.method === "GET"
    ) {
      return json(
        res,
        200,
        detail(current),
      );
    }

    if (
      req.method === "PUT"
    ) {
      if (
        !validWrite(
          body,
          true,
        )
      ) {
        return fail(
          res,
          400,
          "VALIDATION_ERROR",
          "Invalid update body",
        );
      }

      if (
        body.version !==
        current.version
      ) {
        return fail(
          res,
          409,
          "STALE_VERSION",
          "Reload product before editing",
        );
      }

      const before =
        detail(current);

      const next =
        save(
          space,
          current,
          body,
        );

      space.products[
        space.products.indexOf(
          current,
        )
      ] = next;

      event(
        space,
        next.id,
        "updated",
        before,
        detail(next),
      );

      return json(
        res,
        200,
        detail(next),
      );
    }

    if (
      req.method === "DELETE"
    ) {
      if (
        typeof body?.reason !==
          "string" ||
        !body.reason.trim()
      ) {
        return fail(
          res,
          400,
          "VALIDATION_ERROR",
          "Reason required",
        );
      }

      const attached =
        space.lots.some(
          (lot) =>
            current.variants.some(
              (variant) =>
                variant.id ===
                lot.variant_id,
            ),
        );

      if (attached) {
        const before =
          detail(current);

        current.status =
          "archived";

        current.version++;

        event(
          space,
          current.id,
          "archived",
          before,
          {
            status:
              "archived",
          },
          body.reason,
        );

        return json(
          res,
          200,
          {
            deleted: false,
            archived: true,
          },
        );
      }

      space.products.splice(
        space.products.indexOf(
          current,
        ),
        1,
      );

      event(
        space,
        current.id,
        "deleted",
        detail(current),
        null,
        body.reason,
      );

      return json(
        res,
        200,
        {
          deleted: true,
          archived: false,
        },
      );
    }
  }

  // Inventory lots

  if (
    req.method === "GET" &&
    path ===
      "/api/admin/inventory/lots"
  ) {
    const rows =
      space.lots.filter(
        (lot) =>
          lot.variant_id ===
          url.searchParams.get(
            "variant_id",
          ),
      );

    return json(
      res,
      200,
      pageOf(
        rows,
        url.searchParams,
      ),
    );
  }

  // Audit history

  if (
    req.method === "GET" &&
    path ===
      "/api/admin/audit"
  ) {
    const events =
      space.audit.filter(
        (event) =>
          event.entity ===
            url.searchParams.get(
              "entity",
            ) &&
          event.entity_id ===
            url.searchParams.get(
              "entity_id",
            ),
      );

    return json(
      res,
      200,
      pageOf(
        events,
        url.searchParams,
      ),
    );
  }

  // Media upload

  if (
    req.method === "POST" &&
    path === "/api/media"
  ) {
    if (
      ![
        "image/png",
        "image/jpeg",
        "image/webp",
      ].includes(
        body?.mime,
      ) ||
      typeof body?.base64 !==
        "string"
    ) {
      return fail(
        res,
        400,
        "VALIDATION_ERROR",
        "Invalid media",
      );
    }

    const data =
      Buffer.from(
        body.base64,
        "base64",
      );

    if (
      data.length < 24 ||
      data.length >
        5 * 1024 * 1024
    ) {
      return fail(
        res,
        400,
        "VALIDATION_ERROR",
        "Media size invalid",
      );
    }

    const hash =
      createHash("sha256")
        .update(data)
        .digest("hex");

    let stored =
      space.media.get(
        hash,
      );

    if (!stored) {
      stored = {
        id: randomUUID(),

        mime:
          body.mime,

        size:
          data.length,

        url: "",
      };

      stored.url =
        `/api/media/${stored.id}`;

      space.media.set(
        hash,
        stored,
      );
    }

    return json(
      res,
      201,
      stored,
    );
  }

  return fail(
    res,
    501,
    "UNMOCKED_ENDPOINT",
    `Unexpected route: ${req.method} ${path}`,
  );
}

createServer(
  (req, res) => {
    handle(
      req,
      res,
    ).catch(
      (error) => {
        if (
          !res.headersSent
        ) {
          fail(
            res,
            500,
            "MOCK_INTERNAL_ERROR",
            String(
              error?.message ??
              error,
            ),
          );
        } else {
          res.end();
        }
      },
    );
  },
).listen(
  PORT,
  HOST,
  () => {
    console.log(
      `Products-only mock ready on http://${HOST}:${PORT}`,
    );
  },
);