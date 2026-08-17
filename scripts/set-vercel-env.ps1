# Vercel Environment Variables Setup Script

$envVars = @(
    @{ Key = "MONGODB_URI"; Value = "YOUR_MONGODB_URI" },
    @{ Key = "NEXTAUTH_SECRET"; Value = "YOUR_NEXTAUTH_SECRET" },
    @{ Key = "NEXTAUTH_URL"; Value = "YOUR_NEXTAUTH_URL" },
    @{ Key = "GOOGLE_CLIENT_ID"; Value = "YOUR_GOOGLE_CLIENT_ID" },
    @{ Key = "GOOGLE_CLIENT_SECRET"; Value = "YOUR_GOOGLE_CLIENT_SECRET" },
    @{ Key = "ANTHROPIC_API_KEY"; Value = "YOUR_ANTHROPIC_API_KEY" },
    @{ Key = "CLAUDE_MODEL"; Value = "claude-sonnet-4-6" },
    @{ Key = "WRITEHUMAN_API_KEY"; Value = "YOUR_WRITEHUMAN_API_KEY" },
    @{ Key = "NEXT_PUBLIC_DISABLE_PRO_GATE"; Value = "true" },
    @{ Key = "ENABLE_SEO_STEP"; Value = "true" },
    @{ Key = "NEXT_PUBLIC_ENABLE_SEO_STEP"; Value = "true" },
    @{ Key = "ENABLE_CITATION_VERIFICATION"; Value = "true" },
    @{ Key = "NEXT_PUBLIC_ENABLE_CITATION_VERIFICATION"; Value = "true" }
)

Write-Host "Setting Vercel environment variables..." -ForegroundColor Cyan

foreach ($env in $envVars) {
    $k = $env.Key
    $v = $env.Value
    Write-Host "Processing $k ..." -ForegroundColor Yellow

    # Remove existing (ignore errors)
    vercel env rm $k production --yes 2>$null | Out-Null

    # Add new value via stdin pipe
    $v | vercel env add $k production

    if ($LASTEXITCODE -eq 0) {
        Write-Host "OK: $k" -ForegroundColor Green
    } else {
        Write-Host "FAILED: $k" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "All done! Redeploying now..." -ForegroundColor Cyan
vercel --prod --yes
