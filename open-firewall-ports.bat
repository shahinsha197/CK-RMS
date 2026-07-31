@echo off
echo ================================================
echo   CK RMS - Opening Firewall Ports for Phone Access
echo ================================================
echo.
echo Adding firewall rule for Frontend (Port 5173)...
netsh advfirewall firewall add rule name="CK RMS Frontend 5173" dir=in action=allow protocol=TCP localport=5173
echo.
echo Adding firewall rule for Backend (Port 8000)...
netsh advfirewall firewall add rule name="CK RMS Backend 8000" dir=in action=allow protocol=TCP localport=8000
echo.
echo ================================================
echo  DONE! Ports 5173 and 8000 are now open.
echo.
echo  Open on your PHONE (same WiFi):
echo  http://192.168.1.8:5173
echo ================================================
echo.
pause
