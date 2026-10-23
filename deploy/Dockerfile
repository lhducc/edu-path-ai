ARG NODE_IMAGE=node:22-bookworm-slim
ARG GO_IMAGE=golang:1.26.10-bookworm
FROM ${NODE_IMAGE} AS frontend
WORKDIR /web
COPY src/fe/package*.json ./
RUN npm ci
COPY src/fe/ ./
RUN npm run build

FROM ${GO_IMAGE} AS backend
WORKDIR /app
COPY src/be/go.mod src/be/go.sum ./
RUN go mod download
COPY src/be/ ./
RUN CGO_ENABLED=0 go build -trimpath -o /edupath ./cmd/edupath

FROM debian:bookworm-slim AS runtime
RUN apt-get update && apt-get upgrade -y --no-install-recommends && apt-get install -y --no-install-recommends ca-certificates poppler-utils && rm -rf /var/lib/apt/lists/* && useradd -u 10001 -m edupath && mkdir /data && chown edupath /data
WORKDIR /app
COPY --from=backend /edupath /app/edupath
COPY --from=frontend /web/dist /app/web
USER edupath
ENV DATA_DIR=/data WEB_DIR=/app/web HTTP_ADDR=:8080
EXPOSE 8080
ENTRYPOINT ["/app/edupath"]
CMD ["serve"]

ARG VCS_REF=unknown
ARG SOURCE_URL=unknown
LABEL org.opencontainers.image.title="EduPath AI" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.source="${SOURCE_URL}"
