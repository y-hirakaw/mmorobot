#!/bin/bash
# 本人の Mac mini の一時置き場（$HOME/work-mmo）で、テストと強さの表を動かす。
#   bash tools/far.sh [check|balance|all]          push 済みの main
#   bash tools/far.sh [check|balance|all] 名前     作りかけの作業場所。こちらで `npm run far -- 名前` が作った束を使う
# 束は、本人の手元のフォルダの dist-far/（Git が無視する所）を通して渡す（本人の了承、2027-01-02）。ほかのファイルは触らない。
# スリープ中は使えないので、そのときはこちらで動かす
set -eo pipefail
what=${1:-check}; name=$2; at=$HOME/work-mmo; git_=https://github.com/y-hirakaw/mmorobot.git
[ -d "$at" ] || git clone -q "$git_" "$at"
cd "$at"
[ -f .git/shallow ] && git fetch -q --unshallow origin main
git fetch -q origin main
if [ -n "$name" ]; then git fetch -q "$HOME/mnt/mmorobot/dist-far/$name.bundle" HEAD; fi
git checkout -q -f --detach FETCH_HEAD
cmp -s package-lock.json node_modules/.lock-used || { npm ci --no-audit --no-fund >/dev/null; cp package-lock.json node_modules/.lock-used; }
git log -1 --format='版 %h %s'
code=0
if [ "$what" != balance ]; then
  npm run check -- --all > /tmp/far.log 2>&1 || code=1
  grep -E "FAIL|Error|✗|×|passed|failed|通りました|error TS" /tmp/far.log | head -40 || true
fi
if [ "$what" != check ]; then npm run balance 2>&1 | tail -3; git diff --stat; fi
exit $code
