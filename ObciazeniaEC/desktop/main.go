//go:build windows

// ObciążeniaEC – okno programu (Windows 10/11, WebView2) z interfejsem HTML osadzonym w pliku .exe.
// Obsługa jak w BelkaŻB: okna dialogowe Windows do zapisu i odczytu plików (projekt .obc/.json, raport HTML i .odt,
// zestawienie CSV) – wywołanie window.hostRequest z interfejsu, autozapis bieżącego stanu do pliku
// %LOCALAPPDATA%\ObciazeniaEC\autosave.json (window.hostStore, przywracany przy starcie jako window.__AUTOSAVE),
// tytuł okna z nazwą pliku i znacznikiem zmian (window.hostTitle), rozmiar okna zależny od DPI, tryb awaryjny
// w przeglądarce, gdy brak składnika WebView2.
// Budowanie: zob. build-desktop.sh (Go ≥ 1.21, kompilacja krzyżowa z Linuksa/macOS).
package main

import (
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"unicode/utf16"
	"unsafe"

	webview2 "github.com/jchv/go-webview2"
)

//go:embed app.html
var appHTML []byte

const appTitle = "ObciążeniaEC – zestawienie obciążeń wg Eurokodów"

var (
	user32           = syscall.NewLazyDLL("user32.dll")
	comdlg32         = syscall.NewLazyDLL("comdlg32.dll")
	shell32          = syscall.NewLazyDLL("shell32.dll")
	pGetSystemMetric = user32.NewProc("GetSystemMetrics")
	pGetDpiForSystem = user32.NewProc("GetDpiForSystem")
	pMessageBoxW     = user32.NewProc("MessageBoxW")
	pGetSaveFileName = comdlg32.NewProc("GetSaveFileNameW")
	pGetOpenFileName = comdlg32.NewProc("GetOpenFileNameW")
	pCommDlgExtError = comdlg32.NewProc("CommDlgExtendedError")
	pShellExecuteW   = shell32.NewProc("ShellExecuteW")
)

type openFileName struct {
	lStructSize       uint32
	hwndOwner         uintptr
	hInstance         uintptr
	lpstrFilter       *uint16
	lpstrCustomFilter *uint16
	nMaxCustFilter    uint32
	nFilterIndex      uint32
	lpstrFile         *uint16
	nMaxFile          uint32
	lpstrFileTitle    *uint16
	nMaxFileTitle     uint32
	lpstrInitialDir   *uint16
	lpstrTitle        *uint16
	flags             uint32
	nFileOffset       uint16
	nFileExtension    uint16
	lpstrDefExt       *uint16
	lCustData         uintptr
	lpfnHook          uintptr
	lpTemplateName    *uint16
	pvReserved        unsafe.Pointer
	dwReserved        uint32
	flagsEx           uint32
}

const (
	ofnOverwritePrompt = 0x00000002
	ofnNoChangeDir     = 0x00000008
	ofnPathMustExist   = 0x00000800
	ofnFileMustExist   = 0x00001000
	ofnExplorer        = 0x00080000
)

// łańcuch UTF-16 z osadzonymi znakami NUL (filtry okien dialogowych)
func utf16z(s string) *uint16 {
	u := utf16.Encode([]rune(s))
	u = append(u, 0)
	return &u[0]
}

func ptr(s string) *uint16 { p, _ := syscall.UTF16PtrFromString(s); return p }

// filtr, domyślne rozszerzenie i tytuł okna dla rodzaju pliku
func filterFor(kind string, save bool) (string, string, string) {
	switch kind {
	case "html":
		return "Raport HTML (*.html)\x00*.html;*.htm\x00Wszystkie pliki (*.*)\x00*.*\x00", "html", "Zapisz raport HTML"
	case "odt":
		return "Dokument OpenDocument (*.odt)\x00*.odt\x00Wszystkie pliki (*.*)\x00*.*\x00", "odt", "Zapisz raport do edycji (OpenDocument .odt)"
	case "csv":
		return "Arkusz CSV (*.csv)\x00*.csv\x00Wszystkie pliki (*.*)\x00*.*\x00", "csv", "Zapisz zestawienie CSV"
	}
	t := "Otwórz projekt zestawienia obciążeń"
	if save {
		t = "Zapisz projekt zestawienia obciążeń"
	}
	return "Projekt ObciążeniaEC (*.obc)\x00*.obc\x00Plik JSON (*.json)\x00*.json\x00Projekt (*.obc, *.json)\x00*.obc;*.json\x00Wszystkie pliki (*.*)\x00*.*\x00", "obc", t
}

func fileDialog(owner uintptr, save bool, kind, initial string) (string, bool) {
	filter, ext, title := filterFor(kind, save)
	buf := make([]uint16, 4096)
	if initial != "" {
		u := utf16.Encode([]rune(initial))
		if len(u) < len(buf)-1 {
			copy(buf, u)
		}
	}
	var ofn openFileName
	ofn.lStructSize = uint32(unsafe.Sizeof(ofn))
	ofn.hwndOwner = owner
	ofn.lpstrFilter = utf16z(filter)
	ofn.nFilterIndex = 1
	if !save && kind == "project" {
		ofn.nFilterIndex = 3 // przy otwieraniu: .obc i .json razem
	}
	ofn.lpstrFile = &buf[0]
	ofn.nMaxFile = uint32(len(buf))
	ofn.lpstrTitle = utf16z(title)
	ofn.lpstrDefExt = utf16z(ext)
	ofn.flags = ofnExplorer | ofnNoChangeDir | ofnPathMustExist
	proc := pGetOpenFileName
	if save {
		ofn.flags |= ofnOverwritePrompt
		proc = pGetSaveFileName
	} else {
		ofn.flags |= ofnFileMustExist
	}
	r, _, _ := proc.Call(uintptr(unsafe.Pointer(&ofn)))
	if r == 0 {
		return "", false
	}
	return syscall.UTF16ToString(buf), true
}

func messageBox(owner uintptr, text, caption string, flags uintptr) int {
	r, _, _ := pMessageBoxW.Call(owner, uintptr(unsafe.Pointer(ptr(text))), uintptr(unsafe.Pointer(ptr(caption))), flags)
	return int(r)
}

func shellOpen(path string) {
	pShellExecuteW.Call(0, uintptr(unsafe.Pointer(ptr("open"))), uintptr(unsafe.Pointer(ptr(path))), 0, 0, 1)
}

type hostReq struct {
	ID      int    `json:"id"`
	Op      string `json:"op"`
	Path    string `json:"path"`
	Name    string `json:"name"`
	Content string `json:"content"`
	Filter  string `json:"filter"`
	B64     bool   `json:"b64"`
}

type hostRes struct {
	OK      bool   `json:"ok"`
	Path    string `json:"path,omitempty"`
	Content string `json:"content,omitempty"`
	Err     string `json:"err,omitempty"`
}

func jsonStr(v interface{}) string { b, _ := json.Marshal(v); return string(b) }

func dataDir() string {
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		if b, err := os.UserConfigDir(); err == nil && b != "" {
			base = b
		} else {
			base = os.TempDir()
		}
	}
	d := filepath.Join(base, "ObciazeniaEC")
	_ = os.MkdirAll(d, 0o755)
	return d
}

func systemMetric(i uintptr) int { r, _, _ := pGetSystemMetric.Call(i); return int(r) }

func systemDPI() int {
	if pGetDpiForSystem.Find() == nil {
		if r, _, _ := pGetDpiForSystem.Call(); r > 0 {
			return int(r)
		}
	}
	return 96
}

// tryb awaryjny: brak środowiska WebView2 – program otwiera się w domyślnej przeglądarce
func fallback(page string) {
	if page == "" {
		page = filepath.Join(os.TempDir(), "ObciazeniaEC.html")
		if err := os.WriteFile(page, appHTML, 0o644); err != nil {
			messageBox(0, "Nie można uruchomić programu: "+err.Error(), "ObciążeniaEC", 0x10)
			return
		}
	}
	messageBox(0, "Nie znaleziono składnika Microsoft Edge WebView2 Runtime (standardowo obecny w Windows 10/11).\n\n"+
		"Program zostanie otwarty w domyślnej przeglądarce – obliczenia działają tak samo, a projekty zapisywane są do folderu Pobrane.\n\n"+
		"Aby korzystać z wersji okienkowej, zainstaluj WebView2 Runtime:\nhttps://developer.microsoft.com/microsoft-edge/webview2/", "ObciążeniaEC", 0x40)
	shellOpen(page)
}

func main() {
	dir := dataDir()
	autosavePath := filepath.Join(dir, "autosave.json")
	page := filepath.Join(dir, "app.html")
	if err := os.WriteFile(page, appHTML, 0o644); err != nil {
		page = ""
	}

	dpi := systemDPI()
	scale := float64(dpi) / 96.0
	sw, sh := systemMetric(0), systemMetric(1) // SM_CXSCREEN, SM_CYSCREEN
	w0, h0 := int(1500*scale), int(940*scale)
	if sw > 0 && w0 > sw-int(40*scale) {
		w0 = sw - int(40*scale)
	}
	if sh > 0 && h0 > sh-int(80*scale) {
		h0 = sh - int(80*scale)
	}
	if w0 < 800 {
		w0 = 800
	}
	if h0 < 560 {
		h0 = 560
	}

	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     os.Getenv("OEC_DEBUG") == "1",
		AutoFocus: true,
		DataPath:  filepath.Join(dir, "WebView2"),
		WindowOptions: webview2.WindowOptions{
			Title:  appTitle,
			Width:  uint(w0),
			Height: uint(h0),
			IconId: 1, // ikona z zasobu #1 (desktop/winres, rsrc_windows_amd64.syso)
			Center: sw > w0 && sh > h0,
		},
	})
	if w == nil {
		fallback(page)
		return
	}
	defer w.Destroy()
	w.SetSize(int(1000*scale), int(620*scale), webview2.HintMin)

	hwnd := uintptr(w.Window())

	handle := func(raw string) {
		var q hostReq
		res := hostRes{}
		if err := json.Unmarshal([]byte(raw), &q); err != nil {
			return
		}
		switch q.Op {
		case "save":
			path := q.Path
			if path == "" {
				p, ok := fileDialog(hwnd, true, q.Filter, q.Name)
				if !ok {
					if e, _, _ := pCommDlgExtError.Call(); e != 0 {
						res.Err = "błąd okna dialogowego"
					}
					break
				}
				path = p
			}
			data := []byte(q.Content)
			if q.B64 {
				b, err := base64.StdEncoding.DecodeString(q.Content)
				if err != nil {
					res.Err = err.Error()
					break
				}
				data = b
			}
			if err := os.WriteFile(path, data, 0o644); err != nil {
				res.Err = err.Error()
				break
			}
			res.OK, res.Path = true, path
		case "open":
			p, ok := fileDialog(hwnd, false, q.Filter, "")
			if !ok {
				break
			}
			b, err := os.ReadFile(p)
			if err != nil {
				res.Err = err.Error()
				break
			}
			res.OK, res.Path, res.Content = true, p, strings.TrimPrefix(string(b), "\ufeff")
		}
		w.Eval("window.__hostReply(" + jsonStr(q.ID) + "," + jsonStr(res) + ")")
	}

	// okna dialogowe uruchamiane poza obsługą komunikatu WebView2 (Dispatch)
	_ = w.Bind("hostRequest", func(raw string) {
		w.Dispatch(func() { handle(raw) })
	})
	_ = w.Bind("hostStore", func(data string) error {
		tmp := autosavePath + ".tmp"
		if err := os.WriteFile(tmp, []byte(data), 0o644); err != nil {
			return err
		}
		return os.Rename(tmp, autosavePath)
	})
	_ = w.Bind("hostTitle", func(t string) {
		w.Dispatch(func() { w.SetTitle(t) })
	})

	init := "window.__HOST='webview2';"
	if b, err := os.ReadFile(autosavePath); err == nil && json.Valid(b) {
		init += "window.__AUTOSAVE=" + string(b) + ";"
	}
	w.Init(init)
	if page != "" {
		u := url.URL{Scheme: "file", Path: "/" + strings.ReplaceAll(page, "\\", "/")}
		w.Navigate(u.String())
	} else {
		w.SetHtml(string(appHTML))
	}
	w.Run()
}
