#!/bin/bash

# HCT Tracker 推送腳本
# 使用方式：./push.sh

cd "$(dirname "$0")"

echo "================================"
echo "準備推送到 GitHub..."
echo "================================"
echo ""

# 顯示目前的 commits
echo "📝 最近的 commits:"
git log --oneline -3
echo ""

# 推送
echo "🚀 開始推送..."
git push -u origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "================================"
    echo "✅ 推送成功！"
    echo "================================"
    echo ""
    echo "查看您的 repository:"
    echo "https://github.com/ishchiu/hct-tracker2"
else
    echo ""
    echo "================================"
    echo "❌ 推送失敗"
    echo "================================"
    echo ""
    echo "可能的原因："
    echo "1. 需要設定 GitHub 認證"
    echo "2. 網路連線問題"
    echo "3. Repository 不存在"
    echo ""
    echo "建議："
    echo "1. 使用 SSH: git remote set-url origin git@github.com:ishchiu/hct-tracker2.git"
    echo "2. 或設定 Personal Access Token"
fi
