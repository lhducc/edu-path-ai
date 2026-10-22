package httpapi

import (
	"edupath/internal/app"
	"net"
	"net/http"
	"net/netip"
	"strings"
)

func (s Server) clientIP(r *http.Request) (string, error) {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return "", app.Fail(400, "INVALID_CLIENT_IP", "Nguồn kết nối không hợp lệ.")
	}
	peer, err := netip.ParseAddr(host)
	if err != nil {
		return "", app.Fail(400, "INVALID_CLIENT_IP", "Nguồn kết nối không hợp lệ.")
	}
	trusted := func(ip netip.Addr) bool {
		for _, p := range s.App.Config.TrustedProxyCIDRs {
			if p.Contains(ip.Unmap()) {
				return true
			}
		}
		return false
	}
	header := r.Header.Get("X-Forwarded-For")
	if !trusted(peer) {
		return peer.Unmap().String(), nil
	}
	if len(header) == 0 || len(header) > 512 {
		return "", app.Fail(400, "INVALID_CLIENT_IP", "Proxy chưa chuyển nguồn kết nối hợp lệ.")
	}
	chain := strings.Split(header, ",")
	if len(chain) > 8 {
		return "", app.Fail(400, "INVALID_CLIENT_IP", "Nguồn kết nối không hợp lệ.")
	}
	for i := len(chain) - 1; i >= 0; i-- {
		ip, e := netip.ParseAddr(strings.TrimSpace(chain[i]))
		if e != nil {
			return "", app.Fail(400, "INVALID_CLIENT_IP", "Nguồn kết nối không hợp lệ.")
		}
		peer = ip.Unmap()
		if !trusted(peer) {
			return peer.String(), nil
		}
	}
	return peer.String(), nil
}
