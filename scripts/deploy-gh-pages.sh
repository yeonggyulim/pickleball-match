#!/bin/sh
# 빌드 결과를 gh-pages 브랜치로 올려 GitHub Pages에 배포한다.
# 사용법: sh scripts/deploy-gh-pages.sh
set -e

cd "$(dirname "$0")/.."
npm run build

cd dist
if [ ! -d .git ]; then
  git init -b gh-pages
  git remote add origin https://github.com/yeonggyulim/pickleball-match.git
fi
git add -A
git commit -m "deploy: $(date '+%Y-%m-%d %H:%M')" || true
git push -f origin gh-pages
echo "배포 완료: https://yeonggyulim.github.io/pickleball-match/"
