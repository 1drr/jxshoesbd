#!/bin/bash
# audit-secrets.sh — scan the working tree AND every blob in git history for
# credential patterns (GitHub PAT, Cloudflare tokens, S3 keys, private keys,
# long hex/base64 secrets, .dev.vars presence).
set -u
cd "$(dirname "$0")/.."
FAIL=0

echo "── 1) working tree (tracked files) ──"
# -I to skip binary files; patterns are specific credential formats
git grep -IEn 'ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|cfat_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|sk-[A-Za-z0-9]{20,}|eyJhbGciOi[A-Za-z0-9_.-]{40,}' -- . ':(exclude)docs/agent/*' && FAIL=1 || echo "  clean ✓"
# any file named like env/keys
git ls-files | grep -E '\.dev\.vars|\.env$|\.pem$|\.key$|id_rsa|credentials' && FAIL=1 || echo "  no env/key files tracked ✓"

echo "── 2) full git history (every blob, all commits) ──"
LEAKS=0
for c in $(git rev-list --all); do
  for f in $(git ls-tree -r --name-only "$c" | grep -vE '\.(png|jpg|jpeg|webp|gif|ico|woff2?|ttf|mp4)$'); do
    if git show "$c:$f" 2>/dev/null | grep -qE 'ghp_[A-Za-z0-9]{20,}|cfat_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|sk-[A-Za-z0-9]{20,}'; then
      git show "$c:$f" | grep -InE 'ghp_[A-Za-z0-9]{20,}|cfat_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|sk-[A-Za-z0-9]{20,}' | sed "s|^|  $c $f:|"
      LEAKS=$((LEAKS+1))
    fi
  done
done
if [ "$LEAKS" -eq 0 ]; then echo "  history clean ✓"; else echo "  HISTORY LEAKS: $LEAKS ✗"; FAIL=1; fi

echo "── 3) .dev.vars / .admin-local-pw never committed ──"
git log --all --oneline -- .dev.vars .admin-local-pw .admin-prod-pw | head -3 | grep -q . && { echo "  FOUND in history ✗"; FAIL=1; } || echo "  never committed ✓"
git check-ignore .dev.vars >/dev/null 2>&1 && echo "  .dev.vars gitignored ✓"

echo "── 4) generic password/secret literals in CODE (excluding tests/docs/mocks) ──"
git grep -IEn '(password|secret|token|api[_-]?key)\s*[:=]\s*["'"'"'][^"'"'"']{6,}' -- 'app' 'components' 'lib' 'functions' 'data' 'scripts' | grep -viE 'placeholder|example|test|demo|mock|demo|input|label|aria|\.fill\(|LOCAL_ADMIN_PW|PROD_ADMIN_PW|process\.env|form\.|state|setPw|password\)' | head -10 && echo "(review the lines above)" || echo "  none ✓"

exit $FAIL
