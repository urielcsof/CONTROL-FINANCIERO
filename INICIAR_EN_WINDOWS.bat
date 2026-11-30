@echo off
title Caudal - Control Financiero Local
color 0B
echo ============================================================
echo   CAUDAL - Control Financiero para Emprendedores (Local)
echo ============================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [AVISO] No se encontro Node.js instalado en esta computadora.
  echo Por favor descarga e instala Node.js (version LTS) desde:
  echo https://nodejs.org
  echo Luego vuelve a dar doble clic a este archivo.
  echo.
  pause
  exit /b
)

if not exist "node_modules" (
  echo Preparando el programa por primera vez... Esto solo toma un minuto.
  call npm install
  if %errorlevel% neq 0 (
    echo Ocurrio un problema al preparar las librerias.
    pause
    exit /b
  )
)

echo Iniciando tu programa financiero local en http://localhost:3000 ...
echo Puedes minimizar esta ventana mientras trabajas (no la cierres).
start "" "http://localhost:3000"
call npm run dev
pause
