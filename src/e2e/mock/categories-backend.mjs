import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

// Test double only: binds loopback,
// has no database driver or forwarding code.

const HOST = '127.0.0.1';
const PORT = 3199;

const spaces = new Map();

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

function json(res, status, value) {
  if (res.destroyed || res.writableEnded) return;

  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-mock-backend': 'categories-attributes-e2e',
  });

  res.end(JSON.stringify(value));
}

function error(res, status, code, message, field) {
  json(res, status, {
    code,
    message,
    ...(field ? { field } : {}),
  });
}

async function bodyOf(req) {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return null;
  }

  let bytes = 0;

  const chunks = [];

  for await (const chunk of req) {
    bytes += chunk.length;

    if (bytes > 3_000_000) {
      throw new Error('Payload too large');
    }

    chunks.push(chunk);
  }

  if (!bytes) return null;

  return JSON.parse(
    Buffer.concat(chunks).toString('utf8'),
  );
}

function permittedToken(value) {
  return (
    typeof value === 'string' &&
    TOKEN.test(value)
  );
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function ancestorIds(space, id) {
  const found = new Set();
  const path = [];

  let current = id;

  while (current && !found.has(current)) {
    found.add(current);

    const category = space.categories.find(
      (item) => item.id === current,
    );

    if (!category) break;

    path.unshift(category.id);

    current = category.parent_id;
  }

  return path;
}

function related(space, first, second) {
  return (
    ancestorIds(space, first).includes(second) ||
    ancestorIds(space, second).includes(first)
  );
}

function event(
  space,
  entity,
  entityId,
  action,
  before,
  after,
  reason = null,
) {
  space.audit.unshift({
    id: randomUUID(),

    actor: 'e2e-admin',

    action,

    entity,

    entity_id: entityId,

    before_value: before,

    after_value: after,

    reason,

    created_at: new Date().toISOString(),
  });
}

function categoryConflict(space, item, selfId = null) {
  return space.categories.some(
    (other) =>
      other.id !== selfId &&
      other.parent_id === item.parent_id &&
      other.name.trim().toLocaleLowerCase() ===
        item.name.trim().toLocaleLowerCase(),
  );
}

function asCategory(
  item,
  id = randomUUID(),
  createdAt = new Date().toISOString(),
) {
  return {
    id,

    parent_id: item.parent_id ?? null,

    name: item.name,

    position: item.position,

    created_at: createdAt,
  };
}

function asAttribute(item, id = randomUUID()) {
  return {
    id,

    category_id: item.category_id,

    key: item.key,

    label: item.label,

    kind: item.kind,

    choices: item.choices,

    unit: item.unit,

    required: item.required,

    filterable: item.filterable,

    is_variant: item.is_variant,

    active: item.active,

    position: item.position,
  };
}

function record(space, req, path, body) {
  space.calls.push({
    method: req.method,

    path,

    body,

    at: new Date().toISOString(),
  });

  if (space.calls.length > 10_000) {
    space.calls.shift();
  }
}

async function applyFault(space, req, path, res) {
  const rule = space.rules.find(
    (candidate) =>
      candidate.remaining > 0 &&
      candidate.method === req.method &&
      candidate.path === path,
  );

  if (!rule) return false;

  rule.remaining -= 1;

  if (rule.delayMs) {
    await sleep(
      Math.min(rule.delayMs, 10_000),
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
        code: rule.code ?? 'TEST_ERROR',

        message:
          rule.message ?? 'Simulated failure',

        ...(rule.field
          ? { field: rule.field }
          : {}),
      },
    );

    return true;
  }

  return false;
}

async function handle(req, res) {
  const url = new URL(
    req.url ?? '/',
    `http://${HOST}:${PORT}`,
  );

  const path = url.pathname;

  // --------------------------------------------------
  // Test control endpoints
  // --------------------------------------------------

  if (
    path === '/__test__/health' &&
    req.method === 'GET'
  ) {
    return json(res, 200, {
      service: 'categories-attributes-e2e-mock',

      memoryOnly: true,
    });
  }

  if (
    path === '/__test__/reset' &&
    req.method === 'POST'
  ) {
    const data = await bodyOf(req);

    if (!permittedToken(data?.token)) {
      return error(
        res,
        400,
        'INVALID_TOKEN',
        'Invalid test token',
      );
    }

    spaces.set(data.token, {
      categories: structuredClone(
        data.categories ?? [],
      ),

      attributes: structuredClone(
        data.attributes ?? [],
      ),

      audit: structuredClone(
        data.audit ?? [],
      ),

      authorized: data.authorized !== false,

      rules: [],

      calls: [],
    });

    return json(res, 200, {
      ok: true,
    });
  }

  if (
    path === '/__test__/rule' &&
    req.method === 'POST'
  ) {
    const rule = await bodyOf(req);

    const space = spaces.get(rule?.token);

    if (!space) {
      return error(
        res,
        404,
        'NO_FIXTURE',
        'Test fixture not found',
      );
    }

    if (
      !['GET', 'POST', 'PUT', 'DELETE'].includes(
        rule.method,
      ) ||
      typeof rule.path !== 'string' ||
      !rule.path.startsWith('/api/')
    ) {
      return error(
        res,
        400,
        'INVALID_RULE',
        'Invalid fault rule',
      );
    }

    space.rules.push({
      method: rule.method,

      path: rule.path,

      status: rule.status,

      code: rule.code,

      message: rule.message,

      field: rule.field,

      body: rule.body,

      delayMs: rule.delayMs ?? 0,

      drop: rule.drop ?? false,

      remaining: rule.times ?? 1,
    });

    return json(res, 200, {
      ok: true,
    });
  }

  if (
    path === '/__test__/inspect' &&
    req.method === 'GET'
  ) {
    const space = spaces.get(
      url.searchParams.get('token'),
    );

    if (!space) {
      return error(
        res,
        404,
        'NO_FIXTURE',
        'Test fixture not found',
      );
    }

    return json(res, 200, space);
  }

  // --------------------------------------------------
  // Authentication
  // --------------------------------------------------

  const authorization =
    req.headers.authorization ?? '';

  const token = authorization.startsWith('Bearer ')
    ? authorization.slice(7)
    : '';

  const space = permittedToken(token)
    ? spaces.get(token)
    : null;

  if (!space || !space.authorized) {
    return error(
      res,
      401,
      'UNAUTHORIZED',
      'Invalid session',
    );
  }

  let body = null;

  if (
    req.method !== 'GET' &&
    req.method !== 'HEAD'
  ) {
    body = await bodyOf(req);
  }

  record(
    space,
    req,
    path + url.search,
    body,
  );

  // Fault paths match pathname,
  // not search parameters.

  if (
    await applyFault(
      space,
      req,
      path,
      res,
    )
  ) {
    return;
  }

  if (
    path === '/api/auth/owner/me' &&
    req.method === 'GET'
  ) {
    return json(res, 200, {
      role: 'shared-admin',
    });
  }

  // --------------------------------------------------
  // Categories
  // --------------------------------------------------

  if (path === '/api/admin/categories') {
    if (req.method === 'GET') {
      return json(
        res,
        200,
        space.categories,
      );
    }

    if (req.method === 'POST') {
      if (
        !body ||
        typeof body.name !== 'string' ||
        !body.name.trim()
      ) {
        return error(
          res,
          400,
          'VALIDATION_ERROR',
          'Category name required',
          'name',
        );
      }

      if (
        body.parent_id &&
        !space.categories.some(
          (item) =>
            item.id === body.parent_id,
        )
      ) {
        return error(
          res,
          404,
          'NOT_FOUND',
          'Parent category not found',
        );
      }

      if (
        categoryConflict(
          space,
          body,
        )
      ) {
        return error(
          res,
          409,
          'DUPLICATE',
          'Duplicate category',
          'name',
        );
      }

      const created = asCategory(body);

      space.categories.push(created);

      event(
        space,
        'categories',
        created.id,
        'create',
        null,
        created,
      );

      return json(
        res,
        201,
        created,
      );
    }
  }

  // --------------------------------------------------
  // Effective category attributes
  // --------------------------------------------------

  const categoryAttrs = path.match(
    /^\/api\/admin\/categories\/([a-f\d-]+)\/attributes$/i,
  );

  if (
    categoryAttrs &&
    req.method === 'GET'
  ) {
    const ids = ancestorIds(
      space,
      categoryAttrs[1],
    );

    return json(
      res,
      200,
      space.attributes.filter(
        (item) =>
          ids.includes(
            item.category_id,
          ),
      ),
    );
  }

  // --------------------------------------------------
  // Update / Delete category
  // --------------------------------------------------

  const category = path.match(
    /^\/api\/admin\/categories\/([a-f\d-]+)$/i,
  );

  if (category) {
    const id = category[1];

    const current =
      space.categories.find(
        (item) => item.id === id,
      );

    if (!current) {
      return error(
        res,
        404,
        'NOT_FOUND',
        'Category not found',
      );
    }

    if (req.method === 'PUT') {
      if (
        !body ||
        typeof body.name !== 'string' ||
        !body.name.trim()
      ) {
        return error(
          res,
          400,
          'VALIDATION_ERROR',
          'Category name required',
          'name',
        );
      }

      if (
        body.parent_id &&
        !space.categories.some(
          (item) =>
            item.id === body.parent_id,
        )
      ) {
        return error(
          res,
          404,
          'NOT_FOUND',
          'Parent not found',
        );
      }

      if (
        body.parent_id === id ||
        (
          body.parent_id &&
          ancestorIds(
            space,
            body.parent_id,
          ).includes(id)
        )
      ) {
        return error(
          res,
          409,
          'CYCLE',
          'Category hierarchy cycle',
        );
      }

      if (
        categoryConflict(
          space,
          body,
          id,
        )
      ) {
        return error(
          res,
          409,
          'DUPLICATE',
          'Duplicate category',
          'name',
        );
      }

      const before =
        structuredClone(current);

      Object.assign(
        current,
        asCategory(
          body,
          id,
          current.created_at,
        ),
      );

      event(
        space,
        'categories',
        id,
        'update',
        before,
        current,
      );

      return json(
        res,
        200,
        current,
      );
    }

    if (req.method === 'DELETE') {
      if (
        !body ||
        typeof body.reason !== 'string' ||
        !body.reason.trim()
      ) {
        return error(
          res,
          400,
          'VALIDATION_ERROR',
          'Reason required',
          'reason',
        );
      }

      if (
        space.categories.some(
          (item) =>
            item.parent_id === id,
        ) ||
        space.attributes.some(
          (item) =>
            item.category_id === id,
        )
      ) {
        return error(
          res,
          409,
          'IN_USE',
          'Category is in use',
        );
      }

      space.categories =
        space.categories.filter(
          (item) =>
            item.id !== id,
        );

      event(
        space,
        'categories',
        id,
        'delete',
        current,
        null,
        body.reason,
      );

      return json(
        res,
        200,
        {
          deleted: true,
        },
      );
    }
  }

  // --------------------------------------------------
  // Attributes
  // --------------------------------------------------

  if (
    path === '/api/admin/attributes'
  ) {
    if (req.method === 'GET') {
      return json(
        res,
        200,
        space.attributes,
      );
    }

    if (req.method === 'POST') {
      if (
        !body ||
        !space.categories.some(
          (item) =>
            item.id === body.category_id,
        )
      ) {
        return error(
          res,
          404,
          'NOT_FOUND',
          'Category not found',
        );
      }

      if (
        space.attributes.some(
          (item) =>
            item.key === body.key &&
            related(
              space,
              item.category_id,
              body.category_id,
            ),
        )
      ) {
        return error(
          res,
          409,
          'DUPLICATE',
          'Attribute key already exists',
          'key',
        );
      }

      if (
        body.kind === 'multiselect' &&
        body.is_variant
      ) {
        return error(
          res,
          400,
          'VALIDATION_ERROR',
          'Invalid variant',
        );
      }

      const created =
        asAttribute(body);

      space.attributes.push(created);

      event(
        space,
        'attribute',
        created.id,
        'create',
        null,
        created,
      );

      return json(
        res,
        201,
        created,
      );
    }
  }

  // --------------------------------------------------
  // Update attribute
  // --------------------------------------------------

  const attribute = path.match(
    /^\/api\/admin\/attributes\/([a-f\d-]+)$/i,
  );

  if (
    attribute &&
    req.method === 'PUT'
  ) {
    const current =
      space.attributes.find(
        (item) =>
          item.id === attribute[1],
      );

    if (!current) {
      return error(
        res,
        404,
        'NOT_FOUND',
        'Attribute not found',
      );
    }

    if (
      body?.key !== current.key ||
      body?.category_id !==
        current.category_id
    ) {
      return error(
        res,
        409,
        'IMMUTABLE',
        'Key and category cannot change',
      );
    }

    const before =
      structuredClone(current);

    Object.assign(
      current,
      asAttribute(
        body,
        current.id,
      ),
    );

    event(
      space,
      'attribute',
      current.id,
      'update',
      before,
      current,
    );

    return json(
      res,
      200,
      current,
    );
  }

  // --------------------------------------------------
  // Audit history
  // --------------------------------------------------

  if (
    path === '/api/admin/audit' &&
    req.method === 'GET'
  ) {
    const entity =
      url.searchParams.get('entity');

    const id =
      url.searchParams.get('entity_id');

    const page = Math.max(
      1,
      Number(
        url.searchParams.get('page'),
      ) || 1,
    );

    const limit = Math.max(
      1,
      Math.min(
        100,
        Number(
          url.searchParams.get('limit'),
        ) || 20,
      ),
    );

    const matching =
      space.audit.filter(
        (item) =>
          item.entity === entity &&
          item.entity_id === id,
      );

    return json(
      res,
      200,
      {
        items: matching.slice(
          (page - 1) * limit,
          page * limit,
        ),

        total: matching.length,

        page,

        limit,

        pages: Math.max(
          1,
          Math.ceil(
            matching.length / limit,
          ),
        ),
      },
    );
  }

  // --------------------------------------------------
  // Unknown endpoint
  // --------------------------------------------------

  return error(
    res,
    501,
    'UNMOCKED_ENDPOINT',
    `No mock route: ${req.method} ${path}`,
  );
}

// --------------------------------------------------
// Start mock server
// --------------------------------------------------

createServer((req, res) => {
  handle(req, res).catch(
    (caught) => {
      if (!res.headersSent) {
        error(
          res,
          500,
          'MOCK_INTERNAL_ERROR',
          caught?.message ??
            'Mock failed',
        );
      } else {
        res.end();
      }
    },
  );
}).listen(
  PORT,
  HOST,
  () => {
    console.log(
      `In-memory E2E backend listening on http://${HOST}:${PORT}`,
    );
  },
);