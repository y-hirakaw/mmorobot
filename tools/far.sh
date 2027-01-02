#!/bin/bash
# 本人の Mac mini の一時置き場で、push 済みの版のテストと強さの表を動かす。
# 使い方：Mac の上で  bash tools/far.sh [check|balance|all] [版]   （置き場は $HOME/work-mmo。無ければ作る）
# 本人の手元のフォルダ（mnt/mmorobot）は触らない。スリープ中は使えないので、そのときはこちらで動かす
set -eo pipefail
what=${1:-check}; ref=${2:-main}; at=$HOME/work-mmo
[ -d "$at" ] || git clone -q --depth 1 https://github.com/y-hirakaw/mmorobot.git "$at"
cd "$at"
git fetch -q --depth 1 origin "$ref"
git reset -q --hard FETCH_HEAD
cmp -s package-lock.json node_modules/.lock-used || { npm ci --no-audit --no-fund >/dev/null; cp package-lock.json node_modules/.lock-used; }
git log -1 --format='版 %h %s'
code=0
if [ "$what" != balance ]; then npm run check -- --all 2>&1 | grep -E "FAIL|Error|✗|×|passed|failed|通りました|遅い" | head -40 || code=1; fi
if [ "$what" != check ]; then npm run balance 2>&1 | tail -3; git diff --stat; fi
exit $code
