import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

if (
  process.env.ORDERS_INVENTORY_E2E_ONLY !== "1"
) {
  throw new Error(
    "This server is restricted to orders/inventory E2E tests.",
  );
}

const HOST = "127.0.0.1";
const PORT = 3199;

const states = new Map();

const uuid = () => randomUUID();

const now = () => new Date().toISOString();

function todayTehran() {
  const parts = new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    },
  ).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [
      part.type,
      part.value,
    ]),
  );

  return [
    values.year,
    values.month,
    values.day,
  ].join("-");
}

function futureDate(years) {
  const year =
    Number(todayTehran().slice(0, 4)) +
    years;

  return `${year}-12-20`;
}

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type":
      "application/json; charset=utf-8",

    "Cache-Control": "no-store",
  });

  res.end(JSON.stringify(data));
}

function fail(
  res,
  status,
  code,
  message,
) {
  return send(res, status, {
    code,
    message,
  });
}

async function readBody(req) {
  const chunks = [];

  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks)
    .toString("utf8");

  if (!raw.trim()) {
    return {};
  }

  return JSON.parse(raw);
}

function paginate(
  items,
  query,
) {
  const page = Math.max(
    1,
    Number(query.get("page") || 1),
  );

  const limit = Math.max(
    1,
    Math.min(
      100,
      Number(query.get("limit") || 20),
    ),
  );

  const total = items.length;

  return {
    items: items.slice(
      (page - 1) * limit,
      page * limit,
    ),

    total,
    page,
    limit,

    pages: Math.ceil(total / limit),
  };
}

function makeAudit(
  state,
  entity,
  entityId,
  action,
  beforeValue,
  afterValue,
  reason = null,
) {
  const event = {
    id: uuid(),

    actor:
      action === "order.created"
        ? "guest"
        : "shared-admin",

    action,
    entity,

    entity_id: entityId,

    before_value:
      beforeValue,

    after_value:
      afterValue,

    reason,

    created_at: now(),
  };

  state.audit.push(event);

  return event;
}

function movement(
  state,
  lotId,
  delta,
  reason,
  orderId = null,
  operationId = null,
) {
  const item = {
    id: uuid(),

    lot_id: lotId,

    delta,

    reason,

    order_id: orderId,

    operation_id: operationId,

    created_at: now(),
  };

  state.movements.push(item);

  return item;
}

function orderAllocations(
  state,
  lotId,
  allocationState,
) {
  let total = 0;

  for (const order of state.orders) {
    for (const allocation of order.allocations) {
      if (
        allocation.lot_id === lotId &&
        allocation.state === allocationState
      ) {
        total += allocation.quantity;
      }
    }
  }

  return total;
}

function lotBalance(state, lot) {
  const held = orderAllocations(
    state,
    lot.id,
    "held",
  );

  const committed = orderAllocations(
    state,
    lot.id,
    "committed",
  );

  const valid =
    lot.sellable &&
    lot.expires_on >= todayTehran();

  return {
    ...lot,

    held,
    committed,

    available: valid
      ? Math.max(
          0,
          lot.on_hand -
            held -
            committed,
        )
      : 0,

    sku: "TEST-CREAM-50",

    product_name: "کرم آزمایشی",
  };
}

function createOrder(
  state,
  number,
  quantity,
) {
  const id = uuid();

  const allocation = {
    id: uuid(),

    quantity,

    state: "committed",

    lot_id: state.ids.early,

    variant_id: state.ids.variant,

    batch_code: "TEST-EARLY",

    expires_on: futureDate(1),
  };

  const order = {
    id,

    number,

    cart_id: uuid(),

    idempotency_key: uuid(),

    quote_id: uuid(),

    buyer_phone: "09123456789",

    recipient: {
      full_name: "مشتری آزمایشی",

      phone: "09123456789",

      province: "تهران",

      city: "تهران",

      address:
        "خیابان آزمایش، پلاک ۱۲",

      postal_code: "1234567890",

      notes:
        "لطفاً قبل از ارسال تماس بگیرید.",
    },

    items: [
      {
        variant_id: state.ids.variant,

        product_id: state.ids.product,

        sku: "TEST-CREAM-50",

        name: "کرم آزمایشی",

        brand: null,

        options: {
          volume: "50ml",
        },

        attributes: {},

        attribute_labels: {},

        quantity,

        unit_price_toman: "150000",

        original_price_toman: "180000",

        image_urls: [],
      },
    ],

    total_toman:
      String(quantity * 150000),

    status: "pending",

    shipping_cost_included: false,

    tracking: null,

    reason: null,

    created_at: now(),

    updated_at: now(),

    allocations: [allocation],
  };

  state.orders.push(order);

  makeAudit(
    state,
    "order",
    id,
    "order.created",
    null,
    {
      number,
      status: "pending",
      total_toman: order.total_toman,
    },
  );

  return order;
}

function makeState(token) {
  const ids = {
    product: uuid(),

    variant: uuid(),

    early: uuid(),

    late: uuid(),
  };

  const state = {
    token,

    ids,

    orders: [],

    lots: [
      {
        id: ids.early,

        variant_id: ids.variant,

        batch_code: "TEST-EARLY",

        expires_on: futureDate(1),

        on_hand: 20,

        sellable: true,

        created_at: now(),
      },

      {
        id: ids.late,

        variant_id: ids.variant,

        batch_code: "TEST-LATE",

        expires_on: futureDate(2),

        on_hand: 30,

        sellable: true,

        created_at: now(),
      },
    ],

    movements: [],

    audit: [],

    adjustments: new Map(),

    faults: [],

    settings: {
      store_name: "فروشگاه تست",

      store_phone: "02112345678",

      expiry_warning_days: 30,

      reservation_minutes: 15,
    },
  };

  createOrder(
    state,
    "TEST-SHIP-001",
    2,
  );

  createOrder(
    state,
    "TEST-CANCEL-002",
    1,
  );

  createOrder(
    state,
    "TEST-REALLOCATE-003",
    2,
  );

  for (const lot of state.lots) {
    movement(
      state,
      lot.id,
      lot.on_hand,
      "Initial test inventory",
    );

    makeAudit(
      state,
      "lot",
      lot.id,
      "lot.created",
      null,
      lot,
      "Initial test inventory",
    );
  }

  return state;
}

function getOrder(
  state,
  id,
) {
  return state.orders.find(
    (order) => order.id === id,
  );
}

function getLot(
  state,
  id,
) {
  return state.lots.find(
    (lot) => lot.id === id,
  );
}

function orderSummary(order) {
  const {
    id,
    number,
    buyer_phone,
    recipient,
    total_toman,
    status,
    created_at,
    updated_at,
    tracking,
  } = order;

  return {
    id,
    number,
    buyer_phone,
    recipient,
    total_toman,
    status,
    created_at,
    updated_at,
    tracking,
  };
}

function shipOrder(state, order, body) {
  if (order.status === "shipped") {
    return {
      status: 200,

      data: {
        id: order.id,
        status: "shipped",
        replayed: true,
      },
    };
  }

  if (order.status !== "pending") {
    return {
      status: 409,

      data: {
        code: "INVALID_ORDER_STATUS",
        message:
          "Only pending orders may be shipped.",
      },
    };
  }

  const current = order.allocations.filter(
    (allocation) =>
      allocation.state === "committed",
  );

  for (const allocation of current) {
    const lot = getLot(
      state,
      allocation.lot_id,
    );

    if (
      !lot ||
      !lot.sellable ||
      lot.expires_on < todayTehran()
    ) {
      return {
        status: 409,

        data: {
          code: "REALLOCATION_REQUIRED",

          message:
            "A lot is no longer sellable.",
        },
      };
    }

    if (
      lot.on_hand <
      allocation.quantity
    ) {
      return {
        status: 409,

        data: {
          code: "INSUFFICIENT_STOCK",

          message:
            "Not enough physical stock.",
        },
      };
    }
  }

  for (const allocation of current) {
    const lot = getLot(
      state,
      allocation.lot_id,
    );

    lot.on_hand -= allocation.quantity;

    allocation.state = "shipped";

    movement(
      state,
      lot.id,
      -allocation.quantity,
      "dispatch",
      order.id,
    );
  }

  const before = {
    status: order.status,
  };

  order.status = "shipped";

  order.tracking =
    body.tracking || null;

  order.updated_at = now();

  makeAudit(
    state,
    "order",
    order.id,
    "order.shipped",
    before,
    {
      status: "shipped",
      tracking: order.tracking,
    },
    body.note || null,
  );

  return {
    status: 200,

    data: {
      id: order.id,
      status: "shipped",
      replayed: false,
    },
  };
}

function cancelOrder(
  state,
  order,
  body,
) {
  if (order.status === "cancelled") {
    return {
      status: 200,

      data: {
        id: order.id,
        status: "cancelled",
        replayed: true,
      },
    };
  }

  if (order.status !== "pending") {
    return {
      status: 409,

      data: {
        code: "INVALID_ORDER_STATUS",

        message:
          "Shipped orders cannot be cancelled.",
      },
    };
  }

  if (
    typeof body.reason !== "string" ||
    !body.reason.trim()
  ) {
    return {
      status: 400,

      data: {
        code: "VALIDATION_ERROR",

        message:
          "Cancellation reason is required.",
      },
    };
  }

  for (const allocation of order.allocations) {
    if (allocation.state === "committed") {
      allocation.state = "released";
    }
  }

  order.status = "cancelled";

  order.reason = body.reason.trim();

  order.updated_at = now();

  makeAudit(
    state,
    "order",
    order.id,
    "order.cancelled",
    {
      status: "pending",
    },
    {
      status: "cancelled",
    },
    order.reason,
  );

  return {
    status: 200,

    data: {
      id: order.id,
      status: "cancelled",
      replayed: false,
    },
  };
}

function reallocateOrder(
  state,
  order,
  body,
) {
  if (order.status !== "pending") {
    return {
      status: 409,

      data: {
        code: "INVALID_ORDER_STATUS",

        message:
          "Only pending orders can be reallocated.",
      },
    };
  }

  if (
    typeof body.reason !== "string" ||
    !body.reason.trim()
  ) {
    return {
      status: 400,

      data: {
        code: "VALIDATION_ERROR",

        message:
          "Reason is required.",
      },
    };
  }

  const existing =
    order.allocations.filter(
      (allocation) =>
        allocation.state === "committed",
    );

  const snapshot = existing.map(
    (allocation) => ({
      lot_id: allocation.lot_id,

      quantity: allocation.quantity,
    }),
  );

  for (const allocation of existing) {
    allocation.state = "released";
  }

  const replacement = [];

  for (const item of order.items) {
    let remaining = item.quantity;

    const candidates = state.lots
      .filter(
        (lot) =>
          lot.variant_id === item.variant_id,
      )
      .map(
        (lot) => ({
          lot,
          balance: lotBalance(state, lot),
        }),
      )
      .filter(
        ({ balance }) =>
          balance.available > 0,
      )
      .sort(
        (a, b) =>
          a.lot.expires_on.localeCompare(
            b.lot.expires_on,
          ) ||
          a.lot.id.localeCompare(
            b.lot.id,
          ),
      );

    for (const candidate of candidates) {
      if (remaining === 0) {
        break;
      }

      const quantity = Math.min(
        remaining,
        candidate.balance.available,
      );

      if (quantity > 0) {
        replacement.push({
          id: uuid(),

          quantity,

          state: "committed",

          lot_id: candidate.lot.id,

          variant_id: item.variant_id,

          batch_code:
            candidate.lot.batch_code,

          expires_on:
            candidate.lot.expires_on,
        });

        remaining -= quantity;
      }
    }

    if (remaining > 0) {
      for (const allocation of existing) {
        allocation.state = "committed";
      }

      return {
        status: 409,

        data: {
          code: "INSUFFICIENT_STOCK",

          message:
            "Not enough stock for reallocation.",
        },
      };
    }
  }

  order.allocations.push(...replacement);

  order.updated_at = now();

  const allocations = replacement.map(
    (allocation) => ({
      lot_id: allocation.lot_id,

      quantity: allocation.quantity,
    }),
  );

  makeAudit(
    state,
    "order",
    order.id,
    "order.reallocated",
    snapshot,
    allocations,
    body.reason.trim(),
  );

  return {
    status: 200,

    data: {
      order_id: order.id,

      allocations,

      requires_physical_packing_review: true,
    },
  };
}

function adjustLot(
  state,
  lot,
  body,
) {
  const {
    operation_id,
    delta,
    reason,
  } = body;

  if (
    typeof operation_id !== "string" ||
    !Number.isSafeInteger(delta) ||
    delta === 0 ||
    typeof reason !== "string" ||
    !reason.trim()
  ) {
    return {
      status: 400,

      data: {
        code: "VALIDATION_ERROR",
        message: "Invalid adjustment.",
      },
    };
  }

  const old = state.adjustments.get(
    operation_id,
  );

  if (old) {
    if (
      old.lotId !== lot.id ||
      old.delta !== delta ||
      old.reason !== reason
    ) {
      return {
        status: 409,

        data: {
          code: "OPERATION_CONFLICT",

          message:
            "Operation ID was used with different data.",
        },
      };
    }

    return {
      status: 200,

      data: {
        movement: old.movement,

        replayed: true,
      },
    };
  }

  const before = lotBalance(
    state,
    lot,
  );

  const next = lot.on_hand + delta;

  if (
    next < before.held + before.committed ||
    next > 1_000_000_000
  ) {
    return {
      status: 409,

      data: {
        code: "INSUFFICIENT_STOCK",

        message:
          "Adjustment conflicts with allocated stock.",
        },
      };
  }

  lot.on_hand = next;

  const entry = movement(
    state,
    lot.id,
    delta,
    reason,
    null,
    operation_id,
  );

  state.adjustments.set(
    operation_id,
    {
      lotId: lot.id,
      delta,
      reason,
      movement: entry,
    },
  );

  makeAudit(
    state,
    "lot",
    lot.id,
    "stock.adjusted",
    {
      on_hand: before.on_hand,
    },
    {
      on_hand: next,
    },
    reason,
  );

  return {
    status: 200,

    data: {
      movement: entry,

      replayed: false,
    },
  };
}

async function handler(req, res) {
  const url = new URL(
    req.url,
    `http://${HOST}:${PORT}`,
  );

  const route = url.pathname;

  if (
    req.method === "GET" &&
    route === "/__test__/health"
  ) {
    return send(res, 200, {
      ok: true,
    });
  }

  if (
    req.method === "POST" &&
    route === "/__test__/reset"
  ) {
    const body = await readBody(req);

    if (
      !/^[A-Za-z0-9_-]{43}$/.test(
        body.token || "",
      )
    ) {
      return fail(
        res,
        400,
        "INVALID_TOKEN",
        "Test token must contain 43 characters.",
      );
    }

    const state = makeState(
      body.token,
    );

    states.set(
      body.token,
      state,
    );

    return send(res, 200, {
      ids: state.ids,

      orders: state.orders.map(
        (order) => ({
          id: order.id,
          number: order.number,
        }),
      ),
    });
  }

  if (
    req.method === "GET" &&
    route === "/__test__/inspect"
  ) {
    const token = url.searchParams.get(
      "token",
    );

    const state = states.get(token);

    if (!state) {
      return fail(
        res,
        404,
        "NOT_FOUND",
        "Test fixture not found.",
      );
    }

    return send(res, 200, {
      ids: state.ids,

      lots: state.lots.map(
        (lot) => lotBalance(state, lot),
      ),

      orders: state.orders,

      movements: state.movements,

      audit: state.audit,
    });
  }

  if (
    req.method === "POST" &&
    route === "/__test__/force-lot"
  ) {
    const body = await readBody(req);

    const state = states.get(
      body.token,
    );

    if (!state) {
      return fail(
        res,
        404,
        "NOT_FOUND",
        "Fixture not found.",
      );
    }

    const lot = getLot(
      state,
      body.lot_id,
    );

    if (!lot) {
      return fail(
        res,
        404,
        "NOT_FOUND",
        "Lot not found.",
      );
    }

    lot.sellable = body.sellable;

    return send(
      res,
      200,
      lotBalance(state, lot),
    );
  }

  const auth = req.headers.authorization || "";

  const token = auth.startsWith("Bearer ")
    ? auth.slice(7)
    : "";

  const state = states.get(
    token,
  );

  if (!state) {
    return fail(
      res,
      401,
      "UNAUTHORIZED",
      "Invalid admin session.",
    );
  }

  if (
    req.method === "GET" &&
    route === "/api/auth/owner/me"
  ) {
    return send(res, 200, {
      role: "shared-admin",
    });
  }

  if (
    req.method === "GET" &&
    route === "/api/admin/settings"
  ) {
    return send(
      res,
      200,
      state.settings,
    );
  }

  if (
    req.method === "PUT" &&
    route === "/api/admin/settings"
  ) {
    const body = await readBody(req);

    state.settings = {
      ...body,
    };

    return send(
      res,
      200,
      state.settings,
    );
  }

  if (
    req.method === "GET" &&
    route === "/api/admin/orders"
  ) {
    let orders = [...state.orders];

    const statusFilter =
      url.searchParams.get("status");

    const q = (
      url.searchParams.get("q") || ""
    ).toLowerCase();

    if (statusFilter) {
      orders = orders.filter(
        (order) =>
          order.status === statusFilter,
      );
    }

    if (q) {
      orders = orders.filter(
        (order) =>
          [
            order.number,
            order.buyer_phone,
            order.recipient.full_name,
          ].some(
            (value) =>
              value.toLowerCase().includes(q),
          ),
      );
    }

    const sort =
      url.searchParams.get("sort");

    if (sort === "oldest") {
      orders.reverse();
    }

    return send(
      res,
      200,
      paginate(
        orders.map(orderSummary),
        url.searchParams,
      ),
    );
  }

  const orderRoute = route.match(
    /^\/api\/admin\/orders\/([^/]+)(?:\/(ship|cancel|reallocate))?$/,
  );

  if (orderRoute) {
    const id = orderRoute[1];

    const action = orderRoute[2];

    const order = getOrder(
      state,
      id,
    );

    if (!order) {
      return fail(
        res,
        404,
        "NOT_FOUND",
        "Order not found.",
      );
    }

    if (
      req.method === "GET" &&
      !action
    ) {
      return send(res, 200, order);
    }

    if (
      req.method === "POST" &&
      action
    ) {
      const body = await readBody(req);

      const result =
        action === "ship"
          ? shipOrder(state, order, body)
          : action === "cancel"
            ? cancelOrder(state, order, body)
            : reallocateOrder(state, order, body);

      return send(
        res,
        result.status,
        result.data,
      );
    }
  }

  if (
    req.method === "GET" &&
    route === "/api/admin/inventory/lots"
  ) {
    let lots = state.lots.map(
      (lot) =>
        lotBalance(state, lot),
    );

    const variantId =
      url.searchParams.get("variant_id");

    if (variantId) {
      lots = lots.filter(
        (lot) =>
          lot.variant_id === variantId,
      );
    }

    const expiry =
      url.searchParams.get("expiry");

    if (expiry === "expired") {
      lots = lots.filter(
        (lot) =>
          lot.on_hand > 0 &&
          lot.expires_on < todayTehran(),
      );
    }

    if (expiry === "near") {
      const threshold = new Date();

      threshold.setDate(
        threshold.getDate() +
        state.settings.expiry_warning_days,
      );

      const end = threshold
        .toISOString()
        .slice(0, 10);

      lots = lots.filter(
        (lot) =>
          lot.on_hand > 0 &&
          lot.expires_on >= todayTehran() &&
          lot.expires_on <= end,
      );
    }

    return send(
      res,
      200,
      paginate(
        lots,
        url.searchParams,
      ),
    );
  }

  if (
    req.method === "POST" &&
    route === "/api/admin/inventory/lots"
  ) {
    const body = await readBody(req);

    if (
      state.lots.some(
        (lot) =>
          lot.variant_id === body.variant_id &&
          lot.batch_code === body.batch_code,
      )
    ) {
      return fail(
        res,
        409,
        "DUPLICATE",
        "Lot batch already exists.",
      );
    }

    const lot = {
      id: uuid(),

      variant_id: body.variant_id,

      batch_code: body.batch_code,

      expires_on: body.expires_on,

      on_hand: body.quantity,

      sellable: body.sellable,

      created_at: now(),
    };

    state.lots.push(lot);

    movement(
      state,
      lot.id,
      body.quantity,
      body.reason,
    );

    makeAudit(
      state,
      "lot",
      lot.id,
      "lot.created",
      null,
      lot,
      body.reason,
    );

    return send(res, 201, lot);
  }

  const lotRoute = route.match(
    /^\/api\/admin\/inventory\/lots\/([^/]+)(?:\/adjust)?$/,
  );

  if (lotRoute) {
    const id = lotRoute[1];

    const lot = getLot(
      state,
      id,
    );

    if (!lot) {
      return fail(
        res,
        404,
        "NOT_FOUND",
        "Lot not found.",
      );
    }

    if (
      req.method === "PUT" &&
      !route.endsWith("/adjust")
    ) {
      const body = await readBody(req);

      const before = {
        ...lot,
      };

      lot.batch_code =
        body.batch_code;

      lot.expires_on =
        body.expires_on;

      lot.sellable =
        body.sellable;

      makeAudit(
        state,
        "lot",
        lot.id,
        "lot.updated",
        before,
        {
          ...lot,
        },
        body.reason,
      );

      return send(res, 200, lot);
    }

    if (
      req.method === "POST" &&
      route.endsWith("/adjust")
    ) {
      const body = await readBody(req);

      const result = adjustLot(
        state,
        lot,
        body,
      );

      return send(
        res,
        result.status,
        result.data,
      );
    }
  }

  if (
    req.method === "GET" &&
    route === "/api/admin/inventory/movements"
  ) {
    let items = [
      ...state.movements,
    ].reverse();

    const lotId =
      url.searchParams.get("lot_id");

    if (lotId) {
      items = items.filter(
        (item) =>
          item.lot_id === lotId,
      );
    }

    return send(
      res,
      200,
      paginate(
        items,
        url.searchParams,
      ),
    );
  }

  if (
    req.method === "GET" &&
    route === "/api/admin/audit"
  ) {
    let items = [
      ...state.audit,
    ].reverse();

    const entity =
      url.searchParams.get("entity");

    const entityId =
      url.searchParams.get("entity_id");

    if (entity) {
      items = items.filter(
        (item) =>
          item.entity === entity,
      );
    }

    if (entityId) {
      items = items.filter(
        (item) =>
          item.entity_id === entityId,
      );
    }

    return send(
      res,
      200,
      paginate(
        items,
        url.searchParams,
      ),
    );
  }

  return fail(
    res,
    404,
    "NOT_FOUND",
    `Unimplemented mock route: ${route}`,
  );
}

createServer((req, res) => {
  handler(req, res).catch(
    (error) => {
      console.error(error);

      fail(
        res,
        500,
        "MOCK_INTERNAL_ERROR",
        error.message,
      );
    },
  );
}).listen(
  PORT,
  HOST,
  () => {
    console.log(
      `Orders/inventory mock listening on ${HOST}:${PORT}`,
    );
  },
);