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
