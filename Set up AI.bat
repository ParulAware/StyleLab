@echo off
title Set up AI try-on
cd /d "%~dp0"
echo This turns on realistic AI try-on.
echo.
echo 1. Your browser will open Hugging Face. Log in or create a free account.
echo 2. Create a new token and choose the type: Read
echo 3. Copy the token, come back here, right-click to paste it, and press Enter.
echo.
start "" "https://huggingface.co/settings/tokens"
set "TOKEN="
set /p "TOKEN=Paste your token here: "
if not defined TOKEN goto bad
set "TOKEN=%TOKEN: =%"
if not "%TOKEN:~0,3%"=="hf_" goto bad
> ".env.local" echo HF_TOKEN=%TOKEN%
>> ".env.local" echo AI_SPACE=black-forest-labs/FLUX.2-klein-4B
echo.
echo Done. The token is saved only on this computer. Never share it or upload .env.local.
echo Close StyleLab if it is open, then double-click Start StyleLab.
pause
exit /b 0

:bad
echo.
echo That does not look like a Hugging Face token. It should start with hf_
echo Nothing was changed. Open this file to try again.
pause
exit /b 1
