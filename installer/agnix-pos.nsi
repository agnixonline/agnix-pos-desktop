; Agnix POS — Windows installer (built with makensis, no Wine needed)
Unicode true
SetCompressor /SOLID lzma
RequestExecutionLevel user

!define APPNAME "Agnix POS"
!define COMPANY "Agnix Global Ltd"
!ifndef VERSION
  !define VERSION "1.0.0"
!endif
!define EXE "Agnix POS.exe"
!define UNINST_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\AgnixPOS"
!ifndef SRC
  !define SRC "..\dist\win-unpacked"
!endif
!ifndef OUT
  !define OUT "..\dist\Agnix-POS-Setup-${VERSION}.exe"
!endif

Name "${APPNAME}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Agnix POS"
InstallDirRegKey HKCU "Software\AgnixPOS" "InstallDir"
BrandingText "${COMPANY}"
Icon "..\build\icon.ico"
UninstallIcon "..\build\icon.ico"

VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "CompanyName" "${COMPANY}"
VIAddVersionKey "FileDescription" "${APPNAME} Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "© 2026 ${COMPANY}"

!include "MUI2.nsh"
!include "x64.nsh"
!define MUI_ICON "..\build\icon.ico"
!define MUI_UNICON "..\build\icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Install Agnix POS"
!define MUI_WELCOMEPAGE_TEXT "This will install Agnix POS on this computer.$\r$\n$\r$\nAgnix POS keeps selling when the light and network go off, prints receipts straight to your receipt printer, and stays signed in.$\r$\n$\r$\nClick Next to continue."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Open Agnix POS now"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Agnix POS needs 64-bit Windows 10 or 11.$\r$\nOn this computer, open https://pos.agnixglobal.com/app in Chrome or Edge instead."
    Abort
  ${EndIf}
FunctionEnd

Section "Install"
  ; close a running copy so files can be replaced on update
  nsExec::Exec 'taskkill /F /IM "${EXE}"'
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall Agnix POS.exe"

  CreateShortCut "$DESKTOP\Agnix POS.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  CreateShortCut "$SMPROGRAMS\Agnix POS.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0

  WriteRegStr HKCU "Software\AgnixPOS" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINST_KEY}" "Publisher" "${COMPANY}"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UNINST_KEY}" "URLInfoAbout" "https://pos.agnixglobal.com"
  WriteRegStr HKCU "${UNINST_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "UninstallString" '"$INSTDIR\Uninstall Agnix POS.exe"'
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM "${EXE}"'
  Delete "$DESKTOP\Agnix POS.lnk"
  Delete "$SMPROGRAMS\Agnix POS.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNINST_KEY}"
  DeleteRegKey HKCU "Software\AgnixPOS"
  ; sales waiting to sync and sign-in are kept in AppData, so reinstalling never loses them
SectionEnd
