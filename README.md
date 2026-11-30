# Agnix POS — Desktop app (Windows)

A desktop window around https://pos.agnixglobal.com/app, made by Agnix Global Ltd.

What it adds over a browser tab:
- Receipts print straight to the chosen receipt printer (Printer menu), no print window
- "Print a test receipt" to check the printer
- Opens when the computer starts (Agnix POS menu), remembers window size, full screen with F11
- Stays signed in and keeps selling offline (uses the POS's own offline mode)
- WhatsApp receipts, Paystack and other links open in the normal browser
- Friendly "No internet" page with auto-retry on the very first start

## Develop
    npm install
    npm start

## Build the Windows installer (Linux, no Wine needed)
    npx electron-builder --win --x64 --dir          # makes dist/win-unpacked
    node scripts-seticon.mjs "dist/win-unpacked/Agnix POS.exe" build/icon.ico 1.0.0
    cd installer && makensis -DVERSION=1.0.0 agnix-pos.nsi   # makes dist/Agnix-POS-Setup-1.0.0.exe

On Windows you can just run: npx electron-builder --win --x64
