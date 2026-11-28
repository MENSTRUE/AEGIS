# Installation

## Prerequisites
Windows 11, Git, Python 3.11, Node 22+ (CI uses 24), optional Ollama.

## Apply the final release patch
```powershell
cd D:\aegis\project
python path\to\AEGIS_FINAL_HACKATHON_RELEASE\installer\apply_release.py --project .
```
The installer validates project identity, verifies expected file hashes (line-ending tolerant), backs up every file it changes to `.aegis-backup\<timestamp>`, and refuses to overwrite files you modified. See `installer\README.txt`.

## Run
```powershell
.\scripts\setup.ps1
.\scripts\start-backend.ps1
.\scripts\start-frontend.ps1
```

## Verify
```powershell
npm test; npm run check
cd backend; python -m pytest tests -q; cd ..
$env:VITE_DEMO_MODE="true"; npm run build
```
