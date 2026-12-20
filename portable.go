// Optional local launcher for the prebuilt static edition. Run beside dist/.
package main

import (
	"fmt"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"runtime"
	"time"
)

const host = "127.0.0.1:17616"
const address = "http://" + host + "/"

func main() {
	executable, err := os.Executable()
	if err != nil {
		panic(err)
	}
	dir := filepath.Join(filepath.Dir(executable), "dist")
	if _, err := os.Stat(filepath.Join(dir, "index.html")); err != nil {
		fmt.Println("Please extract the entire ZIP, including dist. Press Enter to exit.")
		fmt.Scanln()
		return
	}
	listener, err := net.Listen("tcp4", host)
	if err != nil {
		fmt.Println("Local port 17616 unavailable. Close the other launcher first. Press Enter to exit.")
		fmt.Scanln()
		return
	}
	defer listener.Close()
	static := http.FileServer(http.Dir(dir))
	server := &http.Server{ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 30 * time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host || (r.Method != "GET" && r.Method != "HEAD") {
			http.NotFound(w, r)
			return
		}
		info, err := os.Stat(filepath.Join(dir, filepath.FromSlash(path.Clean("/"+r.URL.Path))))
		if err != nil || (info.IsDir() && r.URL.Path != "/") {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Cache-Control", "no-cache")
		switch filepath.Ext(r.URL.Path) {
		case ".js":
			w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		case ".css":
			w.Header().Set("Content-Type", "text/css; charset=utf-8")
		case ".wasm":
			w.Header().Set("Content-Type", "application/wasm")
		}
		static.ServeHTTP(w, r)
	})}
	fmt.Println("Windows 7 Desktop 2016 |", address, "\nKeep this window open. Press Ctrl+C to stop.")
	if runtime.GOOS == "windows" {
		go func() { _ = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", address).Run() }()
	}
	if err := server.Serve(listener); err != nil {
		fmt.Println(err)
	}
}
