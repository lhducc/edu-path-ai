package app

import (
	"encoding/hex"
	"errors"
	"fmt"
	"net/netip"
	"net/url"
	"os"
	"strconv"
	"strings"
)

// StrongSecret matches the independently generated 32-byte hex secrets in setup.
func StrongSecret(value string) bool {
	b, err := hex.DecodeString(value)
	if err != nil || len(b) < 32 {
		return false
	}
	distinct := map[byte]bool{}
	for _, v := range b {
		distinct[v] = true
	}
	return len(distinct) >= 8
}

func LoadConfig() (Config, error) {
	c := Config{Addr: env("HTTP_ADDR", ":8080"), PublicURL: env("PUBLIC_URL", "http://localhost:8080"), JWTSecret: os.Getenv("JWT_SECRET"), DataDir: env("DATA_DIR", "./data"), WebDir: env("WEB_DIR", "../fe/dist"), DeepSeekKey: os.Getenv("DEEPSEEK_API_KEY"), DeepSeekModel: env("DEEPSEEK_MODEL", "deepseek-flash"), GeminiKey: os.Getenv("GEMINI_API_KEY"), EmbeddingModel: env("EMBEDDING_MODEL", "gemini-embedding-2"), Production: os.Getenv("APP_ENV") == "production"}
	if len(c.JWTSecret) < 32 || strings.Contains(strings.ToLower(c.JWTSecret), "replace-with") || (c.Production && !StrongSecret(c.JWTSecret)) {
		return c, errors.New("JWT_SECRET must be a private random secret; production requires at least 32 independent bytes encoded as hex")
	}
	for _, setting := range []struct {
		name               string
		target             *int64
		fallback, min, max int64
	}{
		{"AI_BUDGET_MICRO_USD", &c.Budget, 2500000, 0, 1000000000000},
		{"AI_INPUT_PRICE", &c.InputPrice, 300000, 1, 1000000000},
		{"AI_OUTPUT_PRICE", &c.OutputPrice, 1200000, 1, 1000000000},
		{"EMBEDDING_PRICE", &c.EmbeddingPrice, 200000, 1, 1000000000},
	} {
		value := setting.fallback
		if raw, present := os.LookupEnv(setting.name); present {
			parsed, err := strconv.ParseInt(raw, 10, 64)
			if err != nil {
				return c, fmt.Errorf("%s must be an integer", setting.name)
			}
			value = parsed
		}
		if value < setting.min || value > setting.max {
			return c, fmt.Errorf("%s is outside its supported range", setting.name)
		}
		*setting.target = value
	}
	origin, err := url.Parse(c.PublicURL)
	if err != nil || origin.Host == "" || origin.User != nil || origin.Path != "" || origin.RawQuery != "" || origin.Fragment != "" || (origin.Scheme != "http" && origin.Scheme != "https") || (c.Production && origin.Scheme != "https") {
		return c, errors.New("PUBLIC_URL must be an origin without path, credentials, query or fragment; production requires HTTPS")
	}
	for _, raw := range strings.Split(os.Getenv("TRUSTED_PROXY_CIDRS"), ",") {
		if raw == "" {
			continue
		}
		prefix, err := netip.ParsePrefix(strings.TrimSpace(raw))
		if err != nil || prefix.Bits() == 0 {
			return c, errors.New("TRUSTED_PROXY_CIDRS must contain explicit proxy CIDRs, never a wildcard")
		}
		c.TrustedProxyCIDRs = append(c.TrustedProxyCIDRs, prefix)
	}
	return c, nil
}
