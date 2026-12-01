FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Skips the git-hook install that `prepare` would otherwise attempt without a repository.
ENV HUSKY=0
COPY package.json package-lock.json ./
# The lockfile pins tarballs to regional npm mirrors that rate-limit build machines.
# Pointing them at the official registry is safe: every entry keeps its integrity hash,
# so a tarball that differs from the locked one fails the install.
RUN sed -i -E \
      -e 's#https://npm\.devneeds\.ir/repository/npm/#https://registry.npmjs.org/#g' \
      -e 's#https://mirror-npm\.runflare\.com/#https://registry.npmjs.org/#g' \
      package-lock.json \
 && npm ci
COPY . .
ENV NEXT_OUTPUT=standalone
RUN npm run build

FROM node:24-bookworm-slim
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3001
ENV HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3001
CMD ["node","server.js"]
