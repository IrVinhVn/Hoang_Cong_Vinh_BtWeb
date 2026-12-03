
-- Bài tập lớn Lập trình Web – Hoàng Công Vinh – K235480106100
CREATE DATABASE IF NOT EXISTS btl_web CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE btl_web;

CREATE TABLE IF NOT EXISTS sinh_vien_thuc_hien (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  ho_ten    VARCHAR(100) NOT NULL,
  mssv      VARCHAR(20)  NOT NULL,
  lop       VARCHAR(30)  NOT NULL,
  hoc_phan  VARCHAR(100) NOT NULL,
  tao_luc   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO sinh_vien_thuc_hien (ho_ten, mssv, lop, hoc_phan)
VALUES ('Hoàng Công Vinh', 'K235480106100', 'K59KTP.K01', 'Phát triển ứng dụng trên nền web');

CREATE TABLE IF NOT EXISTS chi_tieu_nhom (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  name   VARCHAR(50) NOT NULL,
  money  INT NOT NULL DEFAULT 0
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO chi_tieu_nhom (name, money) VALUES
  ('Cốp', 123000), ('David', 456000), ('Lan', 50000), ('Minh', 0), ('Hà', 271000), ('VinhIrB', 271000);
