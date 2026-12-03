<div align="center">
  <h3>TRƯỜNG ĐẠI HỌC KỸ THUẬT CÔNG NGHIỆP</h3>
  <h4>KHOA ĐIỆN TỬ – BỘ MÔN CÔNG NGHỆ THÔNG TIN</h4>
  <br><br>
  <h1>BÀI TẬP LỚN</h1>
  <h2>HỌC PHẦN: PHÁT TRIỂN ỨNG DỤNG TRÊN NỀN WEB</h2>
  <h3>Xây dựng hạ tầng Multi-domain Hosting với Docker<br>và tích hợp RESTful API Node-RED</h3>
  <br>
</div>

### SINH VIÊN THỰC HIỆN

| Hạng mục | Nội dung |
|---|---|
| **Họ và tên** | Hoàng Công Vinh |
| **Mã sinh viên** | K235480106100 |
| **Lớp** | K59KTP.K01 |
| **Học phần** | Phát triển ứng dụng trên nền web |
| **Thư mục gốc / Project** | `Hoang_Cong_Vinh_BtWeb` / `hoang_cong_vinh_btweb` |
| **Website 1** | https://vinhweb1.vinhirb.id.vn |
| **Website 2 (API)** | https://vinhweb2.vinhirb.id.vn |
| **Endpoint API** | https://vinhweb2.vinhirb.id.vn/api/chiatien |
| **Mã nguồn** | https://github.com/IrVinhVn/Hoang_Cong_Vinh_BtWeb |

<div style="page-break-after: always;"></div>

## MỤC LỤC

- [Tổng quan hệ thống](#tổng-quan-hệ-thống)
- [BÀI TẬP 1 – Hạ tầng máy chủ và Multi-domain Hosting](#bài-tập-1--hạ-tầng-máy-chủ-và-multi-domain-hosting)
  - [1.1 Môi trường hệ điều hành Ubuntu](#11-môi-trường-hệ-điều-hành-ubuntu)
  - [1.2 Docker và Docker Compose](#12-docker-và-docker-compose)
  - [1.3 Cấu trúc dự án](#13-cấu-trúc-dự-án)
  - [1.4 Tạo Cloudflare Tunnel và tên miền phụ](#14-tạo-cloudflare-tunnel-và-tên-miền-phụ)
  - [1.5 Tệp docker-compose.yml](#15-tệp-docker-composeyml)
  - [1.6 Cấu hình Nginx cho 2 tên miền](#16-cấu-hình-nginx-cho-2-tên-miền)
  - [1.7 Khởi chạy hệ thống](#17-khởi-chạy-hệ-thống)
  - [1.8 Kết quả vận hành](#18-kết-quả-vận-hành)
  - [1.9 Tổng kết và bài học kinh nghiệm](#19-tổng-kết-và-bài-học-kinh-nghiệm)
- [BÀI TẬP 2 – Xây dựng và tích hợp dịch vụ API](#bài-tập-2--xây-dựng-và-tích-hợp-dịch-vụ-api)
  - [2.1 Thiết kế API và thuật toán](#21-thiết-kế-api-và-thuật-toán)
  - [2.2 Xây dựng flow Node-RED](#22-xây-dựng-flow-node-red)
  - [2.3 Định tuyến API qua Nginx](#23-định-tuyến-api-qua-nginx)
  - [2.4 Tích hợp Frontend bằng fetch API](#24-tích-hợp-frontend-bằng-fetch-api)
  - [2.5 Kiểm thử và kết quả](#25-kiểm-thử-và-kết-quả)
  - [2.6 Tổng kết và bài học kinh nghiệm](#26-tổng-kết-và-bài-học-kinh-nghiệm)
- [Phụ lục – Hướng dẫn chạy lại dự án](#phụ-lục--hướng-dẫn-chạy-lại-dự-án)


<div style="page-break-after: always;"></div>

## Tổng quan hệ thống

Toàn bộ hệ thống chạy trên một máy ảo Ubuntu, gồm 5 container được khởi chạy cùng lúc bằng một tệp `docker-compose.yml`. Người dùng truy cập qua tên miền thật; Cloudflare nhận kết nối HTTPS và chuyển vào máy Ubuntu qua Cloudflare Tunnel, nên không cần IP tĩnh hay mở cổng trên router.

```
                         Internet (HTTPS)
                                │
         vinhweb1.vinhirb.id.vn    │    vinhweb2.vinhirb.id.vn
                                ▼
                      ┌───────────────────┐
                      │  Cloudflare Edge  │
                      └─────────┬─────────┘
                                │ Cloudflare Tunnel (kết nối đi ra)
 ┌──────────────────────────────┼────── Ubuntu + Docker (mạng btl_net) ─┐
 │                              ▼                                       │
 │                      ┌──────────────┐                                │
 │                      │ cloudflared  │                                │
 │                      └──────┬───────┘                                │
 │                             │ http://nginx:80 (giữ nguyên Host)      │
 │                             ▼                                        │
 │   ┌────────────────────── nginx ─────────────────────────┐           │
 │   │ server_name vinhweb1.vinhirb.id.vn → /html/site1         │           │
 │   │ server_name vinhweb2.vinhirb.id.vn → /html/site2         │           │
 │   │ location /api/  ── proxy_pass ──┐                     │           │
 │   └─────────────────────────────────┼─────────────────────┘           │
 │                                     ▼                                 │
 │                            ┌────────────────┐                         │
 │                            │ nodered :1880  │  (API /api/chiatien)    │
 │                            └────────────────┘                         │
 │   ┌──────────────┐        ┌────────────────┐                          │
 │   │ mariadb:3306 │◄───────│ phpmyadmin :80 │ (127.0.0.1:8080)          │
 │   └──────────────┘        └────────────────┘                          │
 └──────────────────────────────────────────────────────────────────────┘
```

| Dịch vụ | Image | Vai trò | Truy cập |
|---|---|---|---|
| nginx | `nginx:stable-alpine` | Web server, 2 virtual host, reverse proxy API | qua tunnel; local cổng 80 |
| nodered | `nodered/node-red` | Backend RESTful API | editor tại `127.0.0.1:1880` |
| mariadb | `mariadb:11` | Cơ sở dữ liệu | chỉ trong mạng Docker |
| phpmyadmin | `phpmyadmin` | Quản trị CSDL | `127.0.0.1:8080` |
| cloudflared | `cloudflare/cloudflared` | Đưa nginx ra Internet bằng tên miền thật | – |

> **Ghi chú về ảnh minh chứng:** ảnh được chụp toàn màn hình máy thật (Windows) đang chạy máy ảo Ubuntu trên VMware Workstation, nên ngày giờ hệ thống được đối chiếu theo **thanh tác vụ Windows** ở góc dưới bên phải. Đồng hồ trên thanh trên cùng của Ubuntu bị lệch so với giờ thật (xem lỗi số 8 ở mục 1.9).


<div style="page-break-after: always;"></div>

# BÀI TẬP 1 – Hạ tầng máy chủ và Multi-domain Hosting

## 1.1 Môi trường hệ điều hành Ubuntu

Máy chủ là máy ảo **Ubuntu 26.04.1 LTS** (kernel 7.0, kiến trúc x86-64) chạy trên **VMware Workstation**, cấp 30 GB ổ đĩa và khoảng 3,3 GB RAM. Kiểm tra thông tin hệ điều hành và tài nguyên:

```bash
lsb_release -a
uname -r
hostnamectl
free -h && df -h /
```

![Thông tin hệ điều hành Ubuntu trên VMware](images/bt1-01-ubuntu.png)

## 1.2 Docker và Docker Compose

Cài đặt và kiểm tra **Docker Engine 29.1.3** cùng plugin **Docker Compose v5.5.1**. Dịch vụ Docker đang chạy (`active (running)`), được bật tự khởi động cùng hệ thống (`enabled`), và tài khoản `vinh` đã thuộc nhóm `docker` nên chạy lệnh không cần `sudo`:

```bash
docker compose version
docker --version
sudo systemctl status docker --no-pager
systemctl is-enabled docker
groups
```

Nếu tài khoản chưa thuộc nhóm `docker`:

```bash
sudo usermod -aG docker $USER
newgrp docker
```

![Kiểm tra Docker và Docker Compose](images/bt1-02-docker.png)

## 1.3 Cấu trúc dự án

Thư mục gốc đặt tại `~/Desktop/Hoang_Cong_Vinh_BtWeb`, tên thư mục chứa họ tên sinh viên theo quy định. Tên project Docker Compose (khai báo bằng `name:` trong `docker-compose.yml`) là **`hoang_cong_vinh_btweb`**, nên toàn bộ container đều mang tiền tố này (ví dụ `hoang_cong_vinh_btweb-nginx-1`).

```
Hoang_Cong_Vinh_BtWeb/
├── docker-compose.yml          # khai báo 5 dịch vụ
├── .env.example                # mẫu biến môi trường (token, mật khẩu) – .env thật không đưa lên GitHub
├── .gitignore
├── thongtin.env                # thông tin sinh viên
├── setup.sh                    # script điền thông tin, cấp quyền thư mục Node-RED
├── nginx/conf.d/
│   ├── 00-default.conf         # chặn Host lạ
│   ├── site1.conf              # Website 1 – vinhweb1.vinhirb.id.vn
│   └── site2.conf              # Website 2 – vinhweb2.vinhirb.id.vn + /api/
├── web/
│   ├── site1/                  # index.html, style.css
│   └── site2/                  # index.html, style.css, app.js
├── nodered/
│   ├── data/flows.json         # flow API Node-RED
│   └── function-chiatien.js    # mã function node (bản đọc được)
├── mariadb/init/01-init.sql    # tạo bảng khi khởi tạo lần đầu
├── images/                     # ảnh minh chứng
└── README.md                   # báo cáo
```

**Quản lý mã nguồn bằng Git và GitHub.** Tạo kho `Hoang_Cong_Vinh_BtWeb` ở chế độ **Public** trên GitHub, sau đó khởi tạo Git trong thư mục dự án và liên kết với kho:

```bash
git config --global user.name "IrVinhVn"
git config --global user.email "<email>"
cd ~/Desktop/Hoang_Cong_Vinh_BtWeb
git init
git branch -M main
git remote add origin https://github.com/IrVinhVn/Hoang_Cong_Vinh_BtWeb.git
git remote -v
```

Mỗi phần việc hoàn thành được commit và push riêng (khởi tạo → docker-compose → nginx → website → API → báo cáo), giúp lịch sử commit phản ánh tiến trình thực hiện.

![Tạo repository Public trên GitHub](images/bt1-03-github-repo.png)

![Khởi tạo Git và liên kết với GitHub](images/bt1-04-git-remote.png)

## 1.4 Tạo Cloudflare Tunnel và tên miền phụ

Tên miền `vinhirb.id.vn` đã được trỏ nameserver về Cloudflare. Các bước tạo tunnel:

1. Vào **Cloudflare → Networking → Tunnels** → **Create a Tunnel**, đặt tên tunnel là `Hoang_Cong_Vinh_BtWeb`.
2. Ở mục *Setup Environment*, chọn **Docker**, sao chép chuỗi token phía sau `--token` và dán vào biến `CF_TUNNEL_TOKEN` trong tệp `.env` (tệp này nằm trong `.gitignore`, không đưa lên GitHub).
3. Chạy `docker compose up -d`. Khi container `cloudflared` kết nối thành công, trạng thái *Connection Status* trên trang chuyển từ "Waiting for your Tunnel to connect..." sang **Connected**.
4. Thêm 2 **published application route** (mục *Add published application*), cả hai cùng trỏ về container nginx:

| Subdomain | Domain | Path | Service URL |
|---|---|---|---|
| `vinhweb1` | `vinhirb.id.vn` | (trống) | `http://nginx:80` |
| `vinhweb2` | `vinhirb.id.vn` | (trống) | `http://nginx:80` |

Cloudflare tự tạo bản ghi DNS cho 2 tên miền phụ. Service URL dùng `http://` (không phải `https://`) vì HTTPS đã được Cloudflare xử lý ở phía ngoài, nginx bên trong chỉ phục vụ HTTP. Địa chỉ là `nginx` (tên dịch vụ trong mạng Docker `btl_net`) chứ không phải `localhost`, vì `localhost` bên trong container cloudflared là chính nó. Header `Host` được giữ nguyên nên nginx phân biệt 2 website bằng `server_name`.

![Tạo Cloudflare Tunnel Hoang_Cong_Vinh_BtWeb (token đã được che)](images/bt1-05-tunnel.png)

![2 route vinhweb1 và vinhweb2 cùng trỏ tới http://nginx:80](images/bt1-06-routes.png)

## 1.5 Tệp docker-compose.yml

`docker-compose.yml`

```yaml
# ============================================================
#  BÀI TẬP LỚN – LẬP TRÌNH WEB
#  Sinh viên : Hoàng Công Vinh – K235480106100 – Lớp K59KTP.K01
#  Hệ thống  : nginx + nodered + mariadb + phpmyadmin + cloudflared
# ============================================================
name: hoang_cong_vinh_btweb

services:
  # ---------- Web server / Reverse proxy (2 virtual host) ----------
  nginx:
    image: nginx:stable-alpine
    restart: unless-stopped
    ports:
      - "${NGINX_PORT:-80}:80"
    volumes:
      - ./nginx/conf.d:/etc/nginx/conf.d:ro
      - ./web:/usr/share/nginx/html:ro
    environment:
      - TZ=Asia/Ho_Chi_Minh
    depends_on:
      - nodered
    networks:
      - btl_net

  # ---------- Backend API (Node-RED) ----------
  nodered:
    image: nodered/node-red:latest
    restart: unless-stopped
    ports:
      - "127.0.0.1:1880:1880"
    volumes:
      - ./nodered/data:/data
    environment:
      - TZ=Asia/Ho_Chi_Minh
    networks:
      - btl_net

  # ---------- Cơ sở dữ liệu ----------
  mariadb:
    image: mariadb:11
    restart: unless-stopped
    environment:
      MARIADB_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      MARIADB_DATABASE: ${DB_NAME:-btl_web}
      MARIADB_USER: ${DB_USER}
      MARIADB_PASSWORD: ${DB_PASSWORD}
      TZ: Asia/Ho_Chi_Minh
    volumes:
      - mariadb_data:/var/lib/mysql
      - ./mariadb/init:/docker-entrypoint-initdb.d:ro   # tạo bảng + dữ liệu mẫu lần đầu
    healthcheck:
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      interval: 10s
      timeout: 5s
      retries: 10
    networks:
      - btl_net

  # ---------- Quản trị CSDL ----------
  phpmyadmin:
    image: phpmyadmin:latest
    restart: unless-stopped
    ports:
      - "127.0.0.1:8080:80"
    environment:
      PMA_HOST: mariadb
      UPLOAD_LIMIT: 64M
    depends_on:
      mariadb:
        condition: service_healthy
    networks:
      - btl_net

  # ---------- Cloudflare Tunnel: đưa nginx ra Internet ----------
  cloudflared:
    image: cloudflare/cloudflared:latest
    restart: unless-stopped
    command: tunnel --no-autoupdate run
    environment:
      - TUNNEL_TOKEN=${CF_TUNNEL_TOKEN}
    depends_on:
      - nginx
    networks:
      - btl_net

networks:
  btl_net:
    driver: bridge

volumes:
  mariadb_data:
```

Một số điểm chính:

- Cả 5 dịch vụ dùng chung mạng `btl_net`, gọi nhau bằng tên dịch vụ (`nginx`, `nodered`, `mariadb`).
- Node-RED và phpMyAdmin chỉ mở cổng trên `127.0.0.1`, không lộ ra mạng ngoài; người dùng Internet chỉ đi vào qua nginx.
- MariaDB có `healthcheck`, phpMyAdmin chờ CSDL sẵn sàng (`condition: service_healthy`) rồi mới chạy.
- Token tunnel và mật khẩu CSDL đọc từ tệp `.env`, không ghi cứng trong mã nguồn.

## 1.6 Cấu hình Nginx cho 2 tên miền

Thư mục `nginx/conf.d` được gắn vào `/etc/nginx/conf.d` của container. Nginx chọn khối `server` theo header `Host` của yêu cầu.

**Server mặc định** – trả 404 cho tên miền không khai báo:

`nginx/conf.d/00-default.conf`

```nginx
server {
    listen 80 default_server;
    server_name _;
    default_type text/plain;
    return 404 "404 - Khong co website nao cho ten mien nay.\n";
}
```

**Website 1 – `vinhweb1.vinhirb.id.vn`:**

`nginx/conf.d/site1.conf`

```nginx
# ============================================================
#  WEBSITE 1 – Trang giới thiệu cá nhân
#  Tên miền: https://vinhweb1.vinhirb.id.vn
# ============================================================
server {
    listen 80;
    server_name vinhweb1.vinhirb.id.vn;

    root  /usr/share/nginx/html/site1;
    index index.html;
    charset utf-8;

    add_header X-Website "site1-K235480106100" always;

    location / {
        try_files $uri $uri/ =404;
    }

    location /api/ {
        proxy_pass         http://nodered:1880/api/;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
    }
}
```

**Website 2 – `vinhweb2.vinhirb.id.vn`:**

`nginx/conf.d/site2.conf`

```nginx
# ============================================================
#  WEBSITE 2 – Ứng dụng "Chia tiền nhóm" (gọi API Node-RED)
#  Tên miền: https://vinhweb2.vinhirb.id.vn
# ============================================================
server {
    listen 80;
    server_name vinhweb2.vinhirb.id.vn;

    root  /usr/share/nginx/html/site2;
    index index.html;
    charset utf-8;

    add_header X-Website "site2-K235480106100" always;

    location / {
        try_files $uri $uri/ =404;
    }

    # ---- BÀI TẬP 2: Reverse proxy tới Node-RED ----

    location /api/ {
        proxy_pass         http://nodered:1880/api/;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_read_timeout 30s;
    }
}
```

Mỗi website có thư mục gốc (`root`) riêng và header `X-Website` riêng để chứng minh 2 virtual host hoạt động độc lập. Cả hai trang đều hiển thị thông tin sinh viên:

```html
<div class="idcard">
  <div><small>Họ và tên</small><strong>Hoàng Công Vinh</strong></div>
  <div><small>Mã sinh viên</small><strong>K235480106100</strong></div>
  <div><small>Lớp</small><strong>K59KTP.K01</strong></div>
  <div><small>Học phần</small><strong>Phát triển ứng dụng trên nền web</strong></div>
</div>
```

## 1.7 Khởi chạy hệ thống

```bash
cd ~/Desktop/Hoang_Cong_Vinh_BtWeb
docker compose config --quiet && echo "compose hợp lệ"
docker compose up -d
docker compose ps
```

Ảnh dưới ghi lại quá trình khởi chạy thực tế: lần đầu `docker compose up` báo lỗi cổng 1880 bị chiếm do các container của bài làm trước (`nginx_btweb`, `nodered_btweb`, …) vẫn chạy; sau khi tắt các container cũ, chạy lại thì cả 5 dịch vụ được tạo. Ở lần chạy này `cloudflared` còn `Restarting (255)` do token chưa đúng (lỗi số 1 và số 2 ở mục 1.9).

![Khởi chạy 5 dịch vụ bằng docker compose](images/bt1-07-compose-up.png)

Kiểm tra cú pháp nginx và log kết nối của tunnel:

```bash
docker compose exec nginx nginx -t
docker compose logs cloudflared | grep -i "registered tunnel connection"
```


Kiểm tra virtual host ngay trên máy Ubuntu bằng cách giả lập header `Host`:

```bash
curl -sI -H "Host: vinhweb1.vinhirb.id.vn" http://localhost | grep X-Website
curl -sI -H "Host: vinhweb2.vinhirb.id.vn" http://localhost | grep X-Website
curl -s  -H "Host: abc.vinhirb.id.vn"      http://localhost
```


## 1.8 Kết quả vận hành

Sau khi sửa token, tunnel `Hoang_Cong_Vinh_BtWeb` có 1 replica kết nối và trạng thái **Healthy**:

![Tunnel Healthy](images/bt1-08-tunnel-healthy.png)

**Website 1** – https://vinhweb1.vinhirb.id.vn: trang giới thiệu cá nhân, hiển thị họ tên, mã sinh viên, lớp, học phần.

![Website 1 qua tên miền thật](images/bt1-09-website1.png)

**Website 2** – https://vinhweb2.vinhirb.id.vn: trang hiển thị đúng thông tin sinh viên, chứng tỏ nginx đã phục vụ 2 virtual host độc lập. Tại thời điểm chụp, flow API trong Node-RED chưa được tạo nên phần gọi API báo lỗi `Unexpected token '<'` – lỗi này được xử lý ở Bài tập 2 (mục 2.6).

![Website 2 qua tên miền thật, trước khi có API](images/bt1-10-website2.png)

Ngoài ra, phpMyAdmin chạy tại `http://127.0.0.1:8080` (đăng nhập `root`), CSDL `btl_web` được khởi tạo tự động từ `mariadb/init/01-init.sql` với bảng `sinh_vien_thuc_hien` và `chi_tieu_nhom`; Node-RED editor chạy tại `http://127.0.0.1:1880` (ảnh ở mục 2.2).

## 1.9 Tổng kết và bài học kinh nghiệm

**Kết quả đạt được:** dựng được hệ thống 5 container bằng một tệp `docker-compose.yml`; nginx phục vụ 2 website độc lập theo 2 tên miền phụ `vinhweb1.vinhirb.id.vn` và `vinhweb2.vinhirb.id.vn`; hệ thống được công khai ra Internet qua Cloudflare Tunnel với HTTPS mà không cần IP tĩnh hay mở cổng router. Mã nguồn được quản lý bằng Git và đẩy lên GitHub theo từng mốc công việc.

**Các lỗi đã gặp và cách khắc phục:**

| # | Lỗi / hiện tượng | Nguyên nhân | Cách khắc phục |
|---|---|---|---|
| 1 | `docker compose up` báo `Bind for 0.0.0.0:1880 failed: port is already allocated` | Các container của lần làm bài trước vẫn đang chạy và chiếm cổng 1880 | Liệt kê bằng `docker ps`, tắt container cũ bằng `docker stop`, đặt `docker update --restart=no` để chúng không tự chạy lại khi khởi động máy |
| 2 | Container `cloudflared` ở trạng thái `Restarting (255)`, tunnel báo "Waiting for your Tunnel to connect..." | Token trong `.env` chưa đúng với tunnel mới tạo | Sao chép lại đúng token của tunnel mới (chỉ phần sau `--token`, nằm trên 1 dòng), chạy `docker compose up -d --force-recreate cloudflared`, kiểm tra log có `Registered tunnel connection` |
| 3 | Các thư mục `nginx`, `web`, `nodered` hiện ổ khóa, không ghi được file | Chạy `docker compose up` trước khi tạo thư mục; Docker tự tạo thư mục bind mount bằng quyền `root` | `sudo chown -R $USER:$USER nginx web` và `sudo chown -R 1000:1000 nodered` (Node-RED chạy bằng uid 1000); rút kinh nghiệm luôn tạo thư mục trước khi chạy compose |
| 4 | Tệp `00-default.conf` có dòng lạ `cat > nginx/conf.d/00-default.conf <<'EOF'` ở đầu, nginx lỗi cú pháp | Dán lệnh tạo tệp (heredoc) hai lần nên dòng lệnh bị ghi vào nội dung tệp | Tạo lại tệp, kiểm tra bằng `head -1` và `docker compose exec nginx nginx -t` |
| 5 | Tunnel chuyển sang **DOWN** sau khi khởi động lại hệ thống | Dùng `docker compose down` nên container `cloudflared` bị dừng và xóa | Chạy lại `docker compose up -d`; khi chỉ cần nạp lại cấu hình thì dùng `docker compose restart` hoặc `nginx -s reload` |
| 6 | `git push` báo `Password authentication is not supported for Git operations` | GitHub không còn cho xác thực bằng mật khẩu tài khoản | Tạo Personal Access Token (quyền `repo`) và dùng token thay mật khẩu |
| 7 | Lịch sử GitHub có 2 commit trùng nội dung | Chạy `git commit` hai lần cho cùng một mốc | Gộp/làm lại lịch sử rồi `git push --force`; về sau dùng `git commit --amend` khi cần bổ sung vào commit vừa tạo |
| 8 | Commit trên GitHub hiển thị "14 hours ago" dù vừa tạo; đồng hồ trên thanh trên của Ubuntu khác giờ thật | Đồng hồ máy ảo Ubuntu bị lệch so với giờ thật (máy ảo không đồng bộ giờ với máy chủ) | Ngày giờ minh chứng được đối chiếu theo thanh tác vụ Windows của máy thật; có thể đồng bộ lại bằng `sudo timedatectl set-timezone Asia/Ho_Chi_Minh` và `sudo timedatectl set-ntp true` |

**Bài học rút ra:**

- Trong Docker, các container gọi nhau bằng **tên dịch vụ** trên cùng một network, không dùng `localhost`; vì vậy Service URL của tunnel là `http://nginx:80`.
- Nginx phân biệt website bằng header `Host` và `server_name`; nên có một `default_server` để không lộ website khi truy cập bằng tên miền lạ.
- Cloudflare Tunnel tạo kết nối đi ra từ máy chủ nên không cần mở cổng; HTTPS được Cloudflare xử lý ở phía ngoài, nginx bên trong chỉ cần HTTP.
- Bind mount phụ thuộc quyền sở hữu thư mục trên máy thật; cần tạo thư mục và cấp quyền đúng trước khi chạy container.
- Thông tin bí mật (token, mật khẩu) phải tách ra `.env` và đưa vào `.gitignore` trước khi đẩy lên GitHub công khai.
- Luôn kiểm tra cấu hình trước khi áp dụng (`docker compose config`, `nginx -t`) và đọc log (`docker compose logs`) để tìm nguyên nhân lỗi.


<div style="page-break-after: always;"></div>

# BÀI TẬP 2 – Xây dựng và tích hợp dịch vụ API

## 2.1 Thiết kế API và thuật toán

**Bài toán "Chia tiền nhóm":** một nhóm bạn đi chơi, mỗi người đã ứng ra một khoản (`money`). API tính mỗi người phải chịu bao nhiêu, ai được nhận lại, ai phải trả thêm, và đưa ra **danh sách chuyển khoản ít nhất có thể** để cả nhóm cân bằng.

| Phương thức | Endpoint | Đầu vào | Mô tả |
|---|---|---|---|
| `GET` | `/api/chiatien` | – | Tính với dữ liệu mẫu, sắp xếp giảm dần |
| `GET` | `/api/chiatien?sx=tang` | – | Như trên, sắp xếp tăng dần |
| `POST` | `/api/chiatien` | `{"dssv":[{"name":"A","money":100000}, ...]}` | Tính với dữ liệu người dùng gửi lên |

**Thuật toán (tự thiết kế):**

1. **Kiểm tra dữ liệu:** 2–50 người, tên không rỗng, `money` là số không âm. Sai thì trả `ok: 0`, HTTP 400.
2. **Chia phần bằng số nguyên:** `phan = floor(tong / n)`, phần dư `r = tong − phan·n` đồng được chia lần lượt cho `r` người (mỗi người thêm 1 đồng). Nhờ vậy tổng phần phải chịu **luôn bằng đúng** tổng chi, không có sai số làm tròn.
3. **Chênh lệch** của mỗi người = đã chi − phải chịu (`> 0`: được nhận lại, `< 0`: cần trả thêm). Tổng các chênh lệch luôn bằng 0.
4. **Ghép tham lam:** sắp xếp người nợ và người được nhận theo số tiền giảm dần, luôn ghép người **nợ nhiều nhất** với người **được nhận nhiều nhất**, chuyển số nhỏ hơn trong hai số. Mỗi lần ghép ít nhất một người về 0, nên số giao dịch **không vượt quá n − 1**.

Ví dụ với dữ liệu mẫu (6 người, tổng 1.171.000 đ). Phần chia đều là 1.171.000 / 6 = 195.166 đ dư 4 đồng, nên 4 người chi nhiều nhất chịu 195.167 đ và 2 người còn lại chịu 195.166 đ – tổng khớp tuyệt đối 1.171.000 đ:

| Hạng | Tên | Đã chi | Phải chịu | Chênh lệch | Trạng thái |
|---|---|---:|---:|---:|---|
| 1 | David | 456.000 | 195.167 | +260.833 | Được nhận lại |
| 2 | Hà | 271.000 | 195.167 | +75.833 | Được nhận lại |
| 3 | VinhIrB | 271.000 | 195.167 | +75.833 | Được nhận lại |
| 4 | Cốp | 123.000 | 195.167 | −72.167 | Cần trả thêm |
| 5 | Lan | 50.000 | 195.166 | −145.166 | Cần trả thêm |
| 6 | Minh | 0 | 195.166 | −195.166 | Cần trả thêm |

Danh sách chuyển khoản do thuật toán tạo ra (5 giao dịch = n − 1):

| # | Người trả | Người nhận | Số tiền |
|---|---|---|---:|
| 1 | Minh | David | 195.166 |
| 2 | Lan | David | 65.667 |
| 3 | Lan | Hà | 75.833 |
| 4 | Lan | VinhIrB | 3.666 |
| 5 | Cốp | VinhIrB | 72.167 |

**Định dạng JSON phản hồi** (giữ đúng các trường bắt buộc `ok`, `msg`, `dssv[].name`, `dssv[].money`, bổ sung thêm kết quả tính toán):

```json
{
  "ok": 1,
  "msg": "thành công",
  "dssv": [
    {"hang": 1, "name": "David", "money": 456000, "phaichiu": 195167, "chenhlech": 260833, "trangthai": "Được nhận lại"},
    {"hang": 6, "name": "Minh",  "money": 0,      "phaichiu": 195166, "chenhlech": -195166, "trangthai": "Cần trả thêm"}
  ],
  "thongke": {"songuoi": 6, "tong": 1171000, "trungbinh": 195167, "chinhieunhat": "David", "chiitnhat": "Minh", "sogiaodich": 5},
  "giaodich": [{"tu": "Minh", "den": "David", "sotien": 195166}],
  "nguon": "GET - dữ liệu mẫu",
  "thuchien": "Hoàng Công Vinh - K235480106100",
  "thoigian": "2026-12-04T01:00:00.000Z"
}
```

Khi dữ liệu sai:

```json
{ "ok": 0, "msg": "Số tiền của 'Lan' không hợp lệ", "dssv": [] }
```

## 2.2 Xây dựng flow Node-RED

Flow gồm các node: **http in** (GET), **http in** (POST) → **function** "Thuật toán chia tiền" → **http response** (+ **debug** để theo dõi).

![Flow Node-RED: http in (GET, POST) → function → http response + debug](images/bt2-01-flow.png)

| Node | Cấu hình |
|---|---|
| http in #1 | Method `GET`, URL `/api/chiatien` |
| http in #2 | Method `POST`, URL `/api/chiatien` (body JSON tự được parse vào `msg.payload`) |
| function | Mã bên dưới; đặt `msg.statusCode`, `msg.headers`, `msg.payload` |
| http response | Để trống Status code để dùng `msg.statusCode` từ function |

Mã nguồn function node:

`nodered/function-chiatien.js`

```javascript
const MAU = [
    { name: "Cốp",   money: 123000 },
    { name: "David", money: 456000 },
    { name: "Lan",   money: 50000 },
    { name: "Minh",  money: 0 },
    { name: "Hà",    money: 271000 },
    { name: "VinhIrB",    money: 271000 }
];

msg.headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
};

function loi(code, thongBao) {
    msg.statusCode = code;
    msg.payload = { ok: 0, msg: thongBao, dssv: [] };
    return msg;
}

// ---- 1. Lấy & kiểm tra dữ liệu vào ----
const laPost = msg.req && msg.req.method === "POST";
const ds = laPost ? (msg.payload && msg.payload.dssv) : MAU;

if (!Array.isArray(ds))  return loi(400, "Thiếu mảng 'dssv' trong body JSON");
if (ds.length < 2)       return loi(400, "Cần ít nhất 2 người để chia tiền");
if (ds.length > 50)      return loi(400, "Tối đa 50 người");

const nguoi = [];
for (let i = 0; i < ds.length; i++) {
    const sv = ds[i] || {};
    const name  = String(sv.name == null ? "" : sv.name).trim().slice(0, 50);
    const money = Number(sv.money);
    if (!name) return loi(400, "Người thứ " + (i + 1) + " chưa có tên");
    if (!Number.isFinite(money) || money < 0 || money > 1e12)
        return loi(400, "Số tiền của '" + name + "' không hợp lệ");
    nguoi.push({ name: name, money: Math.round(money) });
}

// ---- 2. Sắp xếp & tính phần phải chịu ----
const tang = laPost ? false : (msg.req.query && msg.req.query.sx === "tang");
nguoi.sort((a, b) => tang ? a.money - b.money : b.money - a.money);

const n    = nguoi.length;
const tong = nguoi.reduce((s, x) => s + x.money, 0);
const phan = Math.floor(tong / n);   // phần cơ bản mỗi người
let du     = tong - phan * n;        // số đồng lẻ còn dư (0..n-1)

// người chi nhiều hơn gánh thêm 1 đồng lẻ trước (chỉ là quy ước)
const theoTien = nguoi.slice().sort((a, b) => b.money - a.money);
const phaiChiu = new Map();
theoTien.forEach(x => { phaiChiu.set(x, phan + (du > 0 ? 1 : 0)); if (du > 0) du--; });

const dssv = nguoi.map((x, i) => {
    const cl = x.money - phaiChiu.get(x);
    return {
        hang: i + 1,
        name: x.name,
        money: x.money,
        phaichiu: phaiChiu.get(x),
        chenhlech: cl,
        trangthai: cl > 0 ? "Được nhận lại" : (cl < 0 ? "Cần trả thêm" : "Đã cân bằng")
    };
});

// ---- 3. Thuật toán tham lam tạo danh sách giao dịch ----
const nhan = dssv.filter(x => x.chenhlech > 0).map(x => ({ name: x.name, con: x.chenhlech }));
const tra  = dssv.filter(x => x.chenhlech < 0).map(x => ({ name: x.name, con: -x.chenhlech }));
nhan.sort((a, b) => b.con - a.con);
tra.sort((a, b) => b.con - a.con);

const giaodich = [];
let i = 0, j = 0;
while (i < tra.length && j < nhan.length) {
    const st = Math.min(tra[i].con, nhan[j].con);
    giaodich.push({ tu: tra[i].name, den: nhan[j].name, sotien: st });
    tra[i].con  -= st;
    nhan[j].con -= st;
    if (tra[i].con === 0)  i++;
    if (nhan[j].con === 0) j++;
}

// ---- 4. Trả kết quả ----
msg.statusCode = 200;
msg.payload = {
    ok: 1,
    msg: "thành công",
    dssv: dssv,
    thongke: {
        songuoi: n,
        tong: tong,
        trungbinh: Math.round(tong / n),
        chinhieunhat: theoTien[0].name,
        chiitnhat: theoTien[n - 1].name,
        sogiaodich: giaodich.length
    },
    giaodich: giaodich,
    nguon: laPost ? "POST - dữ liệu người dùng" : "GET - dữ liệu mẫu",
    thuchien: "Hoàng Công Vinh - K235480106100",
    thoigian: new Date().toISOString()
};
return msg;
```


Flow được tạo trực tiếp trên giao diện Node-RED (kéo thả, cấu hình từng node, nối dây và bấm **Deploy**), sau đó được lưu trong `nodered/data/flows.json` và được nạp tự động khi container Node-RED khởi động (thư mục này được gắn vào `/data`).

## 2.3 Định tuyến API qua Nginx

Trong `site2.conf` (và `site1.conf`), khối `location /api/` chuyển yêu cầu tới Node-RED trong mạng nội bộ Docker:

```nginx
location /api/ {
    proxy_pass         http://nodered:1880/api/;
    proxy_http_version 1.1;
    proxy_set_header   Host              $host;
    proxy_set_header   X-Real-IP         $remote_addr;
    proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_read_timeout 30s;
}
```

**Vì sao không lỗi CORS và Mixed Content:**

- **CORS** chỉ xảy ra khi trang web gọi sang một origin khác (khác giao thức, tên miền hoặc cổng). Ở đây trang `https://vinhweb2.vinhirb.id.vn` gọi `https://vinhweb2.vinhirb.id.vn/api/chiatien`, **cùng origin**, nên trình duyệt không chặn và không cần header `Access-Control-Allow-Origin`.
- **Mixed Content** xảy ra khi trang HTTPS gọi tài nguyên HTTP (ví dụ `http://IP:1880`). JavaScript chỉ dùng đường dẫn tương đối `/api/chiatien`, nên trình duyệt luôn gọi bằng HTTPS qua Cloudflare. Đoạn HTTP thuần `nginx → nodered:1880` nằm hoàn toàn bên trong máy chủ, trình duyệt không nhìn thấy.
- Node-RED không mở ra Internet (chỉ `127.0.0.1:1880`), nên người ngoài chỉ gọi được các endpoint `/api/` mà nginx cho phép, không vào được editor.

## 2.4 Tích hợp Frontend bằng fetch API

Website 2 có bảng nhập tên và số tiền, 3 nút: thêm người, tải dữ liệu mẫu (`GET`), tính chia tiền (`POST`). Kết quả hiển thị thành thẻ thống kê, bảng xếp hạng có màu theo trạng thái, danh sách chuyển khoản và JSON gốc. Toàn bộ mã JavaScript (`web/site2/app.js`):

`web/site2/app.js`

```javascript
// =============================================================
//  Website 2 – gọi API Node-RED bằng fetch()
//  Sinh viên: Hoàng Công Vinh – K235480106100
//  API dùng đường dẫn TƯƠNG ĐỐI "/api/chiatien" => cùng tên miền,
//  cùng HTTPS với trang web => không lỗi CORS, không Mixed Content.
// =============================================================
const API = '/api/chiatien';
const $ = (id) => document.getElementById(id);
const vnd = (n) => Number(n).toLocaleString('vi-VN') + ' đ';
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Đồng hồ ----------
function tick() { $('clock').textContent = new Date().toLocaleString('vi-VN', { hour12: false }); }
tick(); setInterval(tick, 1000);

// ---------- Bảng nhập liệu ----------
function addRow(name = '', money = '') {
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="idx"></td>
    <td><input type="text" class="name" placeholder="Tên" value="${esc(name)}"></td>
    <td><input type="number" class="money" min="0" step="1000" placeholder="0" value="${esc(money)}" style="text-align:right"></td>
    <td><button class="btn danger small" title="Xóa">✕</button></td>`;
  tr.querySelector('button').onclick = () => { tr.remove(); renumber(); };
  $('rows').appendChild(tr);
  renumber();
}
function renumber() { [...$('rows').rows].forEach((r, i) => r.querySelector('.idx').textContent = i + 1); }
function readRows() {
  return [...$('rows').rows].map(r => ({
    name: r.querySelector('.name').value.trim(),
    money: Number(r.querySelector('.money').value || 0)
  }));
}

// ---------- Gọi API ----------
async function callApi(method) {
  const opt = { method, headers: { 'Accept': 'application/json' } };
  if (method === 'POST') {
    opt.headers['Content-Type'] = 'application/json';
    opt.body = JSON.stringify({ dssv: readRows() });
  }
  setStatus(`Đang gửi ${method} ${API} ...`);
  const t0 = performance.now();
  try {
    const res = await fetch(API, opt);
    const data = await res.json();
    const ms = Math.round(performance.now() - t0);
    $('raw').textContent = JSON.stringify(data, null, 2);
    $('rawBox').classList.remove('hidden');

    if (data.ok !== 1) {                       // API báo lỗi nghiệp vụ
      setStatus(`HTTP ${res.status} · ${data.msg}`, true);
      $('result').classList.add('hidden');
      return null;
    }
    setStatus(`HTTP ${res.status} · ok=${data.ok} · msg="${data.msg}" · ${ms} ms`);
    render(data);
    return data;
  } catch (e) {                                // lỗi mạng / JSON
    setStatus('Không gọi được API: ' + e.message, true);
    return null;
  }
}
function setStatus(text, err = false) { $('status').textContent = text; $('status').className = 'status' + (err ? ' err' : ''); }

// ---------- Hiển thị kết quả ----------
function render(data) {
  const tk = data.thongke;
  $('stats').innerHTML = [
    ['Số người', tk.songuoi],
    ['Tổng chi', vnd(tk.tong)],
    ['Mỗi người chịu', vnd(tk.trungbinh)],
    ['Chi nhiều nhất', esc(tk.chinhieunhat)],
    ['Số giao dịch', tk.sogiaodich]
  ].map(([k, v]) => `<div class="stat"><small>${k}</small><b>${v}</b></div>`).join('');

  $('dssv').innerHTML = data.dssv.map(sv => {
    const cls = sv.chenhlech > 0 ? 'plus' : sv.chenhlech < 0 ? 'minus' : 'zero';
    const sign = sv.chenhlech > 0 ? '+' : '';
    return `<tr>
      <td>${sv.hang}</td><td>${esc(sv.name)}</td>
      <td class="num">${vnd(sv.money)}</td>
      <td class="num">${sign}${vnd(sv.chenhlech)}</td>
      <td><span class="tag ${cls}">${esc(sv.trangthai)}</span></td></tr>`;
  }).join('');

  $('giaodich').innerHTML = data.giaodich.length
    ? data.giaodich.map(g => `<li><span><b>${esc(g.tu)}</b> → <b>${esc(g.den)}</b></span><span>${vnd(g.sotien)}</span></li>`).join('')
    : '<li>Mọi người đã chi bằng nhau, không cần chuyển.</li>';

  $('result').classList.remove('hidden');
}

// ---------- Sự kiện ----------
$('btnAdd').onclick = () => addRow();
$('btnPost').onclick = () => callApi('POST');
$('btnGet').onclick = async () => {
  const data = await callApi('GET');
  if (data) { $('rows').innerHTML = ''; data.dssv.forEach(sv => addRow(sv.name, sv.money)); }
};

// Khi mở trang: tự tải dữ liệu mẫu từ API
$('btnGet').click();
```

Một số điểm xử lý:

- Dùng `async/await` với `fetch`, đo thời gian phản hồi bằng `performance.now()`.
- Phân biệt **lỗi nghiệp vụ** (`ok !== 1`, hiện `msg` từ API) với **lỗi mạng** (khối `catch`).
- Dữ liệu từ API được escape (`esc()`) trước khi chèn vào HTML để tránh XSS khi người dùng nhập tên có ký tự `<`, `>`.

## 2.5 Kiểm thử và kết quả

**Gọi API GET** – lần lượt gọi thẳng vào Node-RED (`http://127.0.0.1:1880/api/chiatien`) và qua tên miền thật (`https://vinhweb2.vinhirb.id.vn/api/chiatien`). Hai kết quả giống hệt nhau, chứng tỏ nginx đã chuyển tiếp đúng yêu cầu tới Node-RED qua Cloudflare Tunnel:

```bash
curl -s http://127.0.0.1:1880/api/chiatien | head -c 200; echo
curl -s https://vinhweb2.vinhirb.id.vn/api/chiatien | head -c 200; echo
```

![Gọi API trực tiếp và qua tên miền thật](images/bt2-02-api-curl.png)

**Gọi API POST bằng curl:**

```bash
curl -s -X POST https://vinhweb2.vinhirb.id.vn/api/chiatien \
  -H "Content-Type: application/json" \
  -d '{"dssv":[{"name":"An","money":300000},{"name":"Bình","money":0},{"name":"Chi","money":150000}]}'
```


**Gửi dữ liệu sai** (thiếu người hoặc số tiền âm) – API trả `ok: 0`, HTTP 400:

```bash
curl -s -i -X POST https://vinhweb2.vinhirb.id.vn/api/chiatien \
  -H "Content-Type: application/json" -d '{"dssv":[{"name":"An","money":-5}]}'
```


**Website 2 hiển thị kết quả** – https://vinhweb2.vinhirb.id.vn: trang tự tải dữ liệu mẫu bằng GET, sau đó bấm "Tính chia tiền (POST)" để gửi dữ liệu lên API. Trạng thái `HTTP 200 · ok=1 · msg="thành công"`, kết quả 6 người, tổng 1.171.000 đ, mỗi người chịu 195.167 đ, 5 giao dịch – khớp với ví dụ ở mục 2.1:

![Website 2 gọi API và hiển thị kết quả](images/bt2-03-web2-ketqua.png)

## 2.6 Tổng kết và bài học kinh nghiệm

**Kết quả đạt được:** xây dựng được RESTful API bằng Node-RED (GET và POST) với thuật toán chia tiền tự thiết kế; API được công khai qua nginx reverse proxy dưới cùng tên miền HTTPS với website; trang web gọi API bằng `fetch` và hiển thị kết quả trực quan, không gặp lỗi CORS hay Mixed Content.

**Các lỗi đã gặp và cách khắc phục:**

| # | Lỗi / hiện tượng | Nguyên nhân | Cách khắc phục |
|---|---|---|---|
| 1 | Nút "Tính chia tiền (POST)" không có kết quả, trong khi GET vẫn chạy | Khi tạo flow, cả hai node `http in` đều để Method `GET`, không có node nào nhận yêu cầu POST | Sửa node thứ hai thành Method `POST`, đặt tên `POST /api/chiatien`, bấm **Deploy** và kiểm tra lại bằng `curl -X POST` |
| 2 | Website 2 báo `Không gọi được API: Unexpected token '<', "<!DOCTYPE "... is not valid JSON` (ảnh mục 1.8) | nginx đã chuyển `/api/chiatien` tới Node-RED nhưng flow chưa được tạo, Node-RED trả về trang HTML 404 thay vì JSON | Tạo flow `http in → function → http response`, bấm Deploy; kiểm tra bằng `curl` trước khi tải lại trang (ảnh mục 2.5) |
| 3 | Sửa flow nhưng API chưa thay đổi; các node có chấm xanh ở góc | Chưa bấm **Deploy** nên thay đổi chưa được áp dụng | Bấm Deploy sau mỗi lần sửa, dùng node debug để theo dõi kết quả |

**Các vấn đề kỹ thuật đã xử lý trong thiết kế:**

| Vấn đề | Cách giải quyết |
|---|---|
| Trang HTTPS gọi API `http://IP:1880` sẽ bị trình duyệt chặn (**Mixed Content**) | Frontend chỉ dùng đường dẫn tương đối `/api/chiatien`; nginx `location /api/` chuyển tiếp nội bộ tới Node-RED |
| Gọi API khác tên miền sẽ gặp lỗi **CORS** | Đặt API cùng origin với trang web qua reverse proxy, không cần thêm header `Access-Control-Allow-Origin` |
| Chia tiền bằng số thực rồi làm tròn từng người có thể lệch vài đồng | Chia nguyên và phân bổ phần dư từng đồng, đảm bảo tổng phải chịu bằng đúng tổng đã chi |
| Body POST không được parse nếu thiếu header | Gửi `Content-Type: application/json` trong `fetch` và trong lệnh `curl` |
| Người dùng nhập tên có ký tự `<`, `>` có thể chèn mã HTML | Escape dữ liệu bằng hàm `esc()` trước khi chèn vào giao diện |

**Bài học rút ra:**

- Reverse proxy giúp đưa backend và frontend về cùng một origin, giải quyết CORS và Mixed Content mà không cần mở thêm cổng hay chứng chỉ riêng cho backend.
- Node-RED phù hợp để dựng nhanh API: `http in` nhận yêu cầu, `function` xử lý, `http response` trả kết quả; mã trạng thái và header được điều khiển qua `msg.statusCode` và `msg.headers`.
- Mỗi phương thức HTTP (GET, POST) cần một node `http in` riêng; nên kiểm thử từng phương thức bằng `curl` trước khi tích hợp vào giao diện.
- API cần kiểm tra dữ liệu đầu vào và trả mã lỗi rõ ràng; frontend cần xử lý riêng lỗi nghiệp vụ (`ok: 0`) và lỗi mạng.
- Khi xử lý tiền, nên tính bằng số nguyên để tránh sai số làm tròn.


<div style="page-break-after: always;"></div>

## Tổng kết chung và kết luận

Qua bài tập lớn, em đã xây dựng hoàn chỉnh một hệ thống web chạy thực tế trên Internet: máy ảo Ubuntu 26.04 trên VMware, 5 dịch vụ (nginx, nodered, mariadb, phpmyadmin, cloudflared) điều phối bằng một tệp `docker-compose.yml`, 2 website độc lập trên 2 tên miền phụ `vinhweb1.vinhirb.id.vn` và `vinhweb2.vinhirb.id.vn`, cùng RESTful API `/api/chiatien` viết bằng Node-RED được website gọi qua `fetch` thông qua nginx reverse proxy, công khai bằng Cloudflare Tunnel với HTTPS.

**Kiến thức và kỹ năng đúc kết được:**

1. **Container hóa với Docker Compose:** khai báo nhiều dịch vụ trong một tệp, mạng nội bộ `bridge` cho phép các container gọi nhau bằng tên dịch vụ; phân biệt cổng ánh xạ ra máy host với cổng bên trong container; bind mount, volume và quyền sở hữu thư mục.
2. **Nginx – Virtual Host và Reverse Proxy:** dùng `server_name` để vận hành nhiều website trên một máy chủ; dùng `location` và `proxy_pass` để đưa backend về cùng origin với frontend, loại bỏ lỗi CORS và Mixed Content.
3. **Cloudflare Tunnel:** xuất bản dịch vụ nội bộ ra Internet có HTTPS mà không cần IP tĩnh hay mở cổng router; quản lý token như thông tin bí mật.
4. **RESTful API với Node-RED:** thiết kế endpoint GET/POST, kiểm tra dữ liệu đầu vào, trả mã trạng thái HTTP và JSON đúng định dạng; tự thiết kế thuật toán chia tiền tối thiểu số giao dịch.
5. **Frontend JavaScript:** gọi API bất đồng bộ bằng `fetch` và `async/await`, xử lý lỗi bằng `try...catch`, cập nhật giao diện động và chống chèn mã HTML.
6. **Quy trình làm việc:** quản lý mã nguồn bằng Git/GitHub theo từng mốc, đọc log (`docker compose logs`) và kiểm tra cấu hình (`nginx -t`) để tìm và khắc phục lỗi một cách có hệ thống.

Hệ thống đã vận hành ổn định qua tên miền thật và đáp ứng các yêu cầu của học phần "Phát triển ứng dụng trên nền web".

## Phụ lục – Hướng dẫn chạy lại dự án

```bash
git clone https://github.com/IrVinhVn/Hoang_Cong_Vinh_BtWeb.git ~/Desktop/Hoang_Cong_Vinh_BtWeb
cd ~/Desktop/Hoang_Cong_Vinh_BtWeb
cp .env.example .env              # dán CF_TUNNEL_TOKEN, đặt mật khẩu CSDL
mkdir -p nodered/data && sudo chown -R 1000:1000 nodered
docker compose up -d
docker compose ps
```

Dừng hệ thống: `docker compose down` (thêm `-v` nếu muốn xóa luôn dữ liệu MariaDB).
