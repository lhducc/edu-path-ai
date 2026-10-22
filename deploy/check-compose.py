"""Validate resolved production Compose on stdin without printing its secrets."""
import json
import sys
import re
import ipaddress
from urllib.parse import urlsplit


def strong_secret(value):
    if not isinstance(value, str) or not re.fullmatch(r"[a-fA-F0-9]{64,}", value):
        return False
    try:
        return len(set(bytes.fromhex(value))) >= 8
    except ValueError:
        return False


def validate(config):
    services = config["services"]
    for name in ("db", "api"):
        if services[name].get("ports"):
            raise ValueError(f"{name} must not publish a host port in production")
    for name in ("api", "worker"):
        service = services[name]
        if service.get("build"):
            raise ValueError("Production must run prebuilt images")
        if not service.get("read_only"):
            raise ValueError(f"{name} must use a read-only root filesystem")
        env = service["environment"]
        if env.get("APP_ENV") != "production":
            raise ValueError("APP_ENV must be production")
        domain = services["proxy"]["environment"]["DOMAIN"]
        if env.get("PUBLIC_URL") != f"https://{domain}":
            raise ValueError("PUBLIC_URL must match the HTTPS domain")
        if not strong_secret(env.get("JWT_SECRET")):
            raise ValueError("JWT_SECRET must be independently generated, never a placeholder")
        if any(env.get(key) for key in ("POSTGRES_PASSWORD", "POSTGRES_RUNTIME_PASSWORD", "MIGRATION_DATABASE_URL", "BOOTSTRAP_PASSWORD")):
            raise ValueError("Runtime must not receive administrative or bootstrap credentials")
        dsn = urlsplit(env.get("DATABASE_URL", ""))
        if dsn.username != "edupath_runtime" or not strong_secret(dsn.password):
            raise ValueError("Runtime must use its own strong database credential")
        if dsn.password == env["JWT_SECRET"]:
            raise ValueError("Database and JWT secrets must be independent")
        for key, minimum, maximum in (("AI_BUDGET_MICRO_USD", 0, 10**12), ("AI_INPUT_PRICE", 1, 10**9), ("AI_OUTPUT_PRICE", 1, 10**9), ("EMBEDDING_PRICE", 1, 10**9)):
            raw = str(env.get(key, ""))
            if not re.fullmatch(r"[0-9]+", raw) or not minimum <= int(raw) <= maximum:
                raise ValueError(f"Invalid financial setting: {key}")
        proxy_ip = services["proxy"]["networks"]["default"]["ipv4_address"]
        if env.get("TRUSTED_PROXY_CIDRS") != f"{proxy_ip}/32":
            raise ValueError("Trust only the configured proxy address")
    if "ai" not in services["worker"].get("profiles", []):
        raise ValueError("AI worker must be opt-in")
    if services["api"]["image"] != services["worker"]["image"]:
        raise ValueError("API and worker must use the same release")
    targets = {int(p["target"]) for p in services["proxy"].get("ports", [])}
    if targets != {80, 443}:
        raise ValueError("Proxy must expose HTTP and HTTPS")
    allocation = config["networks"]["default"]["ipam"]["config"][0]
    subnet = ipaddress.ip_network(allocation["subnet"])
    dynamic = ipaddress.ip_network(allocation["ip_range"])
    proxy = ipaddress.ip_address(services["proxy"]["networks"]["default"]["ipv4_address"])
    if not dynamic.subnet_of(subnet) or proxy not in subnet or proxy in dynamic or proxy in (subnet.network_address, subnet.broadcast_address, subnet.network_address + 1):
        raise ValueError("The proxy IP must be reserved outside the dynamic pool and gateway")
    admin = services["db"]["environment"]["POSTGRES_PASSWORD"]
    runtime = urlsplit(services["api"]["environment"]["DATABASE_URL"]).password
    if services["db"]["environment"].get("POSTGRES_RUNTIME_PASSWORD") != runtime:
        raise ValueError("Runtime provisioning credential must match the runtime connection")
    if not strong_secret(admin) or admin in (runtime, services["api"]["environment"]["JWT_SECRET"]):
        raise ValueError("Administrator database credential must be strong and independent")
    if services["migrate"].get("command") != ["migrate"] or "ops" not in services["migrate"].get("profiles", []):
        raise ValueError("Migration must use a separate opt-in operations service")
    if services["migrate"]["image"] != services["api"]["image"]:
        raise ValueError("Migration must use the same release digest")


if __name__ == "__main__":
    try:
        validate(json.load(sys.stdin))
    except (KeyError, ValueError, TypeError) as exc:
        print(f"Invalid production Compose: {exc}", file=sys.stderr)
        sys.exit(1)
