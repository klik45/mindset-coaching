@echo off
REM Lance MindSet Coaching sur ton PC (double-clic sur ce fichier)
REM Pour arreter : ferme cette fenetre noire.
cd /d "%~dp0"
echo.
echo  === MindSet Coaching ===
echo  Dossier : %cd%
echo.

REM On cherche Python : d'abord "py", sinon "python"
set PYCMD=
where py >nul 2>nul && set PYCMD=py
if not defined PYCMD (
  where python >nul 2>nul && set PYCMD=python
)
if not defined PYCMD (
  echo  ERREUR : Python est introuvable sur ce PC.
  echo  Copie ce message a Claude.
  echo.
  pause
  exit /b 1
)

echo  Python trouve : %PYCMD%
echo  L'app tourne sur http://localhost:8080
echo  Ferme cette fenetre pour arreter l'app.
echo.
start "" http://localhost:8080
%PYCMD% -m http.server 8080
echo.
echo  Le serveur s'est arrete. Copie le message ci-dessus a Claude.
pause
