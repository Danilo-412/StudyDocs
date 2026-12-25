@echo off
setlocal
cd /d "%~dp0"
where dotnet >nul 2>nul || goto :missing
where npm.cmd >nul 2>nul || goto :missing
pushd frontend
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd ci --no-fund --no-audit
  if errorlevel 1 goto :frontfail
)
call npm.cmd run build
if errorlevel 1 goto :frontfail
popd
dotnet restore backend\StudyDocs.csproj --locked-mode
if errorlevel 1 goto :fail
set "StudyDocs__Port=5080"
set "Storage__LocalPath=%~dp0backend\data"
echo Open http://127.0.0.1:5080 after "Now listening on".
echo Press Ctrl+C in this window to stop.
dotnet run --no-launch-profile --no-restore --project backend\StudyDocs.csproj
if errorlevel 1 goto :fail
exit /b 0
:frontfail
popd
goto :fail
:missing
echo Source requires .NET 10 SDK x64 and Node.js 22.12+.
echo Use the self-contained Windows x64 release to run without installs.
:fail
echo StudyDocs could not start. See the error above.
pause
exit /b 1
