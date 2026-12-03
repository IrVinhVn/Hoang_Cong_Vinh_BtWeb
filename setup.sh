#!/usr/bin/env bash
# =============================================================
#  Cách dùng:  sửa thongtin.env  ->  bash setup.sh
# =============================================================
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"

source ./thongtin.env
for v in HOTEN TEN_KHONG_DAU MSSV LOP HOCPHAN DOMAIN SUB1 SUB2 GITHUB; do
  [ -n "${!v:-}" ] || { echo "❌ Thiếu $v trong thongtin.env"; exit 1; }
done

FOLDER="${THU_MUC:-BTL_Web_${TEN_KHONG_DAU}_${MSSV}}"
PROJECT=$(printf '%s' "$FOLDER" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9_-')

# escape ký tự đặc biệt cho sed (dùng | làm dấu phân cách)
e() { printf '%s' "$1" | sed -e 's/[\/&|]/\\&/g'; }

mapfile -t FILES < <(grep -rlE '__(HOTEN|MSSV|LOP|HOCPHAN|DOMAIN|SUB1|SUB2|PROJECT|FOLDER|GITHUB)__' \
  --exclude=setup.sh --exclude=thongtin.env --exclude-dir=.git . || true)

if [ ${#FILES[@]} -eq 0 ]; then
  echo "ℹ️  Không còn chỗ nào cần thay (setup đã chạy trước đó)."
else
  for f in "${FILES[@]}"; do
    sed -i \
      -e "s|__HOTEN__|$(e "$HOTEN")|g" \
      -e "s|__MSSV__|$(e "$MSSV")|g" \
      -e "s|__LOP__|$(e "$LOP")|g" \
      -e "s|__HOCPHAN__|$(e "$HOCPHAN")|g" \
      -e "s|__DOMAIN__|$(e "$DOMAIN")|g" \
      -e "s|__SUB1__|$(e "$SUB1")|g" \
      -e "s|__SUB2__|$(e "$SUB2")|g" \
      -e "s|__PROJECT__|$(e "$PROJECT")|g" \
      -e "s|__FOLDER__|$(e "$FOLDER")|g" \
      -e "s|__GITHUB__|$(e "$GITHUB")|g" \
      "$f"
    echo "  ✔ $f"
  done
fi

# File .env chứa token (không đẩy lên GitHub)
[ -f .env ] || { cp .env.example .env; echo "  ✔ Đã tạo .env – nhớ dán CF_TUNNEL_TOKEN vào"; }

# Node-RED trong container chạy bằng user uid 1000
mkdir -p nodered/data
if [ "$(stat -c %u nodered/data)" != "1000" ]; then
  echo "  → Cấp quyền thư mục nodered/data cho uid 1000 (cần sudo)"
  sudo chown -R 1000:1000 nodered/data
fi
chmod +x setup.sh

# Đổi tên thư mục gốc theo quy định (chứa họ tên + MSSV)
CUR=$(basename "$PWD")
if [ "$CUR" != "$FOLDER" ]; then
  if [ -e "../$FOLDER" ]; then
    echo "⚠️  ../$FOLDER đã tồn tại, giữ nguyên tên thư mục hiện tại."
  else
    mv "../$CUR" "../$FOLDER"
    echo "  ✔ Đổi tên thư mục: $CUR -> $FOLDER"
  fi
fi

echo
echo "✅ Xong. Tiếp theo:"
echo "   cd $(dirname "$PWD")/$FOLDER"
echo "   nano .env              # dán CF_TUNNEL_TOKEN"
echo "   docker compose up -d"
echo "   Website 1: https://$SUB1.$DOMAIN"
echo "   Website 2: https://$SUB2.$DOMAIN"
