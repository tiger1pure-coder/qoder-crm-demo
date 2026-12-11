# 重置示範倉庫到乾淨的 main 基線（課前排練後一鍵復原用）
param(
    [switch]$Force
)

Write-Host "[ApexCRM] 準備重置本地分支至 main 基線..." -ForegroundColor Cyan
git checkout main
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if ($Force) {
    git reset --hard origin/main
    git clean -fd -e .env
    $branches = git branch --format="%(refname:short)" | Where-Object { $_ -ne "main" }
    foreach ($b in $branches) {
        git branch -D $b
    }
    Write-Host "[ApexCRM] 已還原為乾淨 main 基線並清除本地功能分支。" -ForegroundColor Green
} else {
    Write-Host "安全提醒：加上 -Force 才會清除未提交變更與本地功能分支，例如：.\scripts\reset-demo.ps1 -Force" -ForegroundColor Yellow
}
