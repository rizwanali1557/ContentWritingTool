@echo off
REM Fix all Vercel env variables without \r\n using cmd set /p trick

echo Removing all existing variables...
call vercel env rm MONGODB_URI production --yes 2>nul
call vercel env rm NEXTAUTH_SECRET production --yes 2>nul
call vercel env rm NEXTAUTH_URL production --yes 2>nul
call vercel env rm GOOGLE_CLIENT_ID production --yes 2>nul
call vercel env rm GOOGLE_CLIENT_SECRET production --yes 2>nul
call vercel env rm ANTHROPIC_API_KEY production --yes 2>nul
call vercel env rm WRITEHUMAN_API_KEY production --yes 2>nul
call vercel env rm NEXT_PUBLIC_DISABLE_PRO_GATE production --yes 2>nul
call vercel env rm ENABLE_SEO_STEP production --yes 2>nul
call vercel env rm NEXT_PUBLIC_ENABLE_SEO_STEP production --yes 2>nul
call vercel env rm ENABLE_CITATION_VERIFICATION production --yes 2>nul
call vercel env rm NEXT_PUBLIC_ENABLE_CITATION_VERIFICATION production --yes 2>nul
call vercel env rm CLAUDE_MODEL production --yes 2>nul

echo.
echo Adding variables without trailing newline...

set /p DUMMY=YOUR_MONGODB_URI < nul | vercel env add MONGODB_URI production
echo OK: MONGODB_URI

set /p DUMMY=YOUR_NEXTAUTH_SECRET < nul | vercel env add NEXTAUTH_SECRET production
echo OK: NEXTAUTH_SECRET

set /p DUMMY=YOUR_NEXTAUTH_URL < nul | vercel env add NEXTAUTH_URL production
echo OK: NEXTAUTH_URL

set /p DUMMY=YOUR_GOOGLE_CLIENT_ID < nul | vercel env add GOOGLE_CLIENT_ID production
echo OK: GOOGLE_CLIENT_ID

set /p DUMMY=YOUR_GOOGLE_CLIENT_SECRET < nul | vercel env add GOOGLE_CLIENT_SECRET production
echo OK: GOOGLE_CLIENT_SECRET

set /p DUMMY=YOUR_ANTHROPIC_API_KEY < nul | vercel env add ANTHROPIC_API_KEY production
echo OK: ANTHROPIC_API_KEY

set /p DUMMY=claude-sonnet-4-6 < nul | vercel env add CLAUDE_MODEL production
echo OK: CLAUDE_MODEL

set /p DUMMY=YOUR_WRITEHUMAN_API_KEY < nul | vercel env add WRITEHUMAN_API_KEY production
echo OK: WRITEHUMAN_API_KEY

set /p DUMMY=true < nul | vercel env add NEXT_PUBLIC_DISABLE_PRO_GATE production
echo OK: NEXT_PUBLIC_DISABLE_PRO_GATE

set /p DUMMY=true < nul | vercel env add ENABLE_SEO_STEP production
echo OK: ENABLE_SEO_STEP

set /p DUMMY=true < nul | vercel env add NEXT_PUBLIC_ENABLE_SEO_STEP production
echo OK: NEXT_PUBLIC_ENABLE_SEO_STEP

set /p DUMMY=true < nul | vercel env add ENABLE_CITATION_VERIFICATION production
echo OK: ENABLE_CITATION_VERIFICATION

set /p DUMMY=true < nul | vercel env add NEXT_PUBLIC_ENABLE_CITATION_VERIFICATION production
echo OK: NEXT_PUBLIC_ENABLE_CITATION_VERIFICATION

echo.
echo All done! Redeploying...
call vercel --prod --yes
echo Deployment complete!
