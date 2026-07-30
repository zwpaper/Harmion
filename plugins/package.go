package plugins

import (
	"archive/zip"
	"errors"
	"fmt"
	"io"
)

const (
	// PackageExtension is the file extension for Harmion plugin packages.
	PackageExtension = ".hmp"

	// manifestFileName is the name of the manifest file inside the package.
	manifestFileName = "manifest.json"

	// wasmFileName is the name of the WebAssembly module inside the package.
	wasmFileName = "plugin.wasm"
)

// harmionPackage represents a loaded .hmp plugin package.
// It contains the manifest and wasm bytes read from the archive.
type harmionPackage struct {
	Manifest  *Manifest
	WasmBytes []byte
}

// openPackage opens an .hmp file and extracts the manifest and wasm bytes.
// The caller does not need to call Close() - all resources are read into memory.
func openPackage(packagePath string) (*harmionPackage, error) {
	// Open the zip archive
	zr, err := zip.OpenReader(packagePath)
	if err != nil {
		return nil, fmt.Errorf("opening package: %w", err)
	}
	defer zr.Close()

	var manifestBytes []byte
	var wasmBytes []byte

	for _, f := range zr.File {
		switch f.Name {
		case manifestFileName:
			manifestBytes, err = readZipFile(f)
			if err != nil {
				return nil, fmt.Errorf("reading manifest: %w", err)
			}
		case wasmFileName:
			wasmBytes, err = readZipFile(f)
			if err != nil {
				return nil, fmt.Errorf("reading wasm: %w", err)
			}
		}
	}

	if manifestBytes == nil {
		return nil, errors.New("package missing manifest.json")
	}
	if wasmBytes == nil {
		return nil, errors.New("package missing plugin.wasm")
	}

	// Parse and validate manifest
	manifest, err := ParseManifest(manifestBytes)
	if err != nil {
		return nil, fmt.Errorf("parsing manifest: %w", err)
	}

	return &harmionPackage{
		Manifest:  manifest,
		WasmBytes: wasmBytes,
	}, nil
}

// ReadManifest reads and validates the manifest from a .hmp file without loading
// the wasm bytes (it runs ParseManifest, so JSON-schema and cross-field
// validation are applied). Useful for quick plugin discovery and validation.
func ReadManifest(packagePath string) (*Manifest, error) {
	// Open the zip archive
	zr, err := zip.OpenReader(packagePath)
	if err != nil {
		return nil, fmt.Errorf("opening package: %w", err)
	}
	defer zr.Close()

	for _, f := range zr.File {
		if f.Name == manifestFileName {
			manifestBytes, err := readZipFile(f)
			if err != nil {
				return nil, fmt.Errorf("reading manifest: %w", err)
			}

			manifest, err := ParseManifest(manifestBytes)
			if err != nil {
				return nil, fmt.Errorf("parsing manifest: %w", err)
			}

			return manifest, nil
		}
	}

	return nil, errors.New("package missing manifest.json")
}

// readZipFile reads the contents of a file from a zip archive.
func readZipFile(f *zip.File) ([]byte, error) {
	rc, err := f.Open()
	if err != nil {
		return nil, err
	}
	defer rc.Close()
	return io.ReadAll(rc)
}
