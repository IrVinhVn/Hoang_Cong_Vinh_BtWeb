// =============================================================
//  Website 2 – gọi API Node-RED bằng fetch()
//  Sinh viên: Hoàng Công Vinh – K235480106100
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
