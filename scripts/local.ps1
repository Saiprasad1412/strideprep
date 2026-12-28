$ErrorActionPreference='Stop'
if ($PWD.Path -ne 'D:\StridePrep') { throw 'Run from D:\StridePrep' }
New-Item -ItemType Directory -Force .local,.tmp | Out-Null
# Use the project .env even when the shell inherited another database.
$env:DATABASE_URL=$null
$env:TEMP=$env:TMP=$env:TMPDIR="$PWD\.tmp"
$env:HOME=$env:USERPROFILE=$env:LOCALAPPDATA=$env:APPDATA=$env:XDG_CACHE_HOME="$PWD\.local"
$env:npm_config_cache="$PWD\.npm-cache"
$env:npm_config_registry='https://registry.npmjs.org/'
$env:CHECKPOINT_DISABLE='1'
$env:PRISMA_HIDE_UPDATE_MESSAGE='1'
$env:APP_ORIGIN="http://127.0.0.1:5173"
$env:NODE_ENV=$null
