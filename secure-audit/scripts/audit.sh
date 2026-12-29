#!/usr/bin/env bash
cd "$(dirname "$0")/.."
B=http://localhost:3000
fail=0
chk(){ code=$(curl -s -o /dev/null -w '%{http_code}' -b "$2" "$B$3"); if [ "$code" = "$1" ]; then echo "ok   $4 -> $code"; else echo "FAIL $4 -> $code (want $1)"; fail=1; fi; }
post(){ code=$(curl -s -o /dev/null -w '%{http_code}' -b "$1" -X POST -d "$3" "$B$2"); if [ "$code" = "302" ]; then echo "ok   POST $2 -> $code"; else echo "FAIL POST $2 -> $code (want 302)"; fail=1; fi; }
A=/tmp/sa-a.txt; G=/tmp/sa-g.txt; C=/tmp/sa-c.txt
curl -s -c $A -o /dev/null "$B/login/demo/admin"
curl -s -c $G -o /dev/null "$B/login/demo/agent"
curl -s -c $C -o /dev/null "$B/login/demo/client"
chk 200 /dev/null "/" "anon /"
chk 200 /dev/null "/login" "anon /login"
chk 200 /dev/null "/api/health" "anon /api/health"
chk 302 /dev/null "/app" "anon /app"
chk 302 /dev/null "/m/agent" "anon /m/agent"
chk 302 /dev/null "/m/client" "anon /m/client"
for p in /app /app/assets /app/scope /app/checks /app/findings /app/remediation /app/risk /app/reports /app/integrations /app/team /app/admin; do chk 200 $A "$p" "admin $p"; done
chk 200 $A "/app/assets?kind=%D8%AE%D8%A7%D8%AF%D9%85%20%D9%88%D9%8A%D8%A8&status=%D8%B3%D9%84%D9%8A%D9%85" "admin assets filter"
chk 200 $A "/app/findings?severity=%D8%AD%D8%B1%D8%AC&status=%D9%85%D9%81%D8%AA%D9%88%D8%AD" "admin findings filter"
chk 200 $G "/m/agent" "agent /m/agent"
chk 200 $C "/m/client" "client /m/client"
chk 302 $G "/app" "agent /app"
chk 302 $C "/app" "client /app"
chk 302 $A "/m/agent" "admin /m/agent"
chk 302 $A "/m/client" "admin /m/client"
post $A "/app/admin" 'brand_name=حصن&support_phone=0100&support_email=s@hisn.app&scan_window=12-5&remediation_target=90'
post $G "/m/agent/action" 'status=تم الإصلاح&note=اختبار'
post $C "/m/client/request" 'note=فحص إضافي لخادم جديد'
chk 200 $A "/app?msg=x" "admin flash"
chk 404 $A "/app/nope" "admin 404"
echo "---"; [ $fail -eq 0 ] && echo "ALL GREEN" || echo "FAILURES PRESENT"
