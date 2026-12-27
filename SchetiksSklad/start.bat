@echo off
cd /d "%~dp0"
title Модуль товаров — локальный сервер
rem В проект встроен портативный Node.js (папка node) — установка не нужна.
rem Если папку node удалили, используется установленный в систему Node.js.
if exist "node\node.exe" set "NODE=node\node.exe"
if not defined NODE (
  where node >nul 2>nul
  if not errorlevel 1 set "NODE=node"
)
if not defined NODE (
  echo.
  echo ВНИМАНИЕ: не найден Node.js — ни встроенный (папка node), ни установленный.
  echo Скачайте версию LTS с официального сайта: https://nodejs.org/
  echo Установите с настройками по умолчанию и запустите этот файл ещё раз.
  echo.
  pause
  exit /b 1
)
echo Запускаю локальный сервер модуля...
echo Откройте в браузере: http://localhost:4173
echo Остановка сервера: закрытие этого окна или Ctrl+C
"%NODE%" server.js
pause
