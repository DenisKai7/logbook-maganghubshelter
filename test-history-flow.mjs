// Test alur history kanban menggunakan mock DB localStorage
// Jalankan di browser dev console saat app berjalan dengan VITE_USE_MOCK=true

const API = {
  async call(action, data = {}) {
    const res = await fetch('http://localhost:5173/', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...data }),
    });
    return res.json();
  }
};

console.log('Gunakan script ini di browser console saat app mock aktif.');
