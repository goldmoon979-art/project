const currentUser = JSON.parse(localStorage.getItem('clinic_user'));
let allDoctors = [];

// Уведомления («Сохранено», «Удалено», ошибки)
function showAlert(message, type = 'success') {
    const box = document.getElementById('alert-box');
    if (!box) return;
    box.textContent = message;
    box.className = `alert ${type}`;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}


const page = window.location.pathname.split('/').pop();
if ((page === 'indexx.html' || page === 'form.html' || page === '') && !currentUser) {
    window.location.href = 'login.html';
}


const registerForm = document.getElementById('register-form');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const full_name = document.getElementById('full_name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        const res = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ full_name, email, password })
        });
        const data = await res.json();

        if (res.ok) {
            showAlert('Регистрация прошла успешно! Переходим ко входу...', 'success');
            setTimeout(() => window.location.href = 'login.html', 1200);
        } else {
            showAlert(data.error, 'error');
        }
    });
}


const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (res.ok) {
            localStorage.setItem('clinic_user', JSON.stringify(data.user));
            window.location.href = 'indexx.html';
        } else {
            showAlert(data.error, 'error');
        }
    });
}


const doctorsGrid = document.getElementById('doctors-grid');
const appointmentsList = document.getElementById('appointments-list');

if (doctorsGrid && currentUser) {
    document.getElementById('user-greeting').textContent = `Пациент: ${currentUser.full_name}`;

    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('clinic_user');
        window.location.href = 'login.html';
    });

    loadDoctors();
    loadAppointments();
}

async function loadDoctors() {
    const res = await fetch('/api/doctors');
    allDoctors = await res.json();

   
    const filterSelect = document.getElementById('specialty-filter');
    const specialties = [...new Set(allDoctors.map(d => d.specialty))];
    specialties.forEach(spec => {
        const opt = document.createElement('option');
        opt.value = spec;
        opt.textContent = spec;
        filterSelect.appendChild(opt);
    });

    filterSelect.addEventListener('change', () => {
        const val = filterSelect.value;
        const filtered = val === 'all' ? allDoctors : allDoctors.filter(d => d.specialty === val);
        renderDoctors(filtered);
    });

    renderDoctors(allDoctors);
}

function renderDoctors(doctors) {
    doctorsGrid.innerHTML = doctors.map(doc => `
        <div class="doctor-card">
            <div>
                <div class="doc-top">
                    <div class="doc-avatar">${doc.avatar_initials}</div>
                    <div class="doc-info">
                        <h3>${doc.full_name}</h3>
                        <span class="doc-specialty">${doc.specialty}</span>
                    </div>
                </div>
                <div class="doc-meta">
                    <span>Стаж: <strong>${doc.experience_years} лет</strong></span>
                    <span><strong>${doc.cabinet}</strong></span>
                    <span>Рейтинг: <strong>★ ${doc.rating}</strong></span>
                </div>
            </div>
            <div class="doc-bottom">
                <div class="doc-price">
                    ${Number(doc.price).toLocaleString('ru-RU')} ₸
                    <small>Первичный приём</small>
                </div>
                <a href="form.html?doctor_id=${doc.id}" class="btn btn-primary">Выбрать врача →</a>
            </div>
        </div>
    `).join('');
}

async function loadAppointments() {
    const res = await fetch(`/api/appointments?user_id=${currentUser.id}`);
    const list = await res.json();

    if (list.length === 0) {
        appointmentsList.innerHTML = `
            <div class="empty-state">
                У вас пока нет активных записей. Выберите врача выше, чтобы записаться на приём!
            </div>
        `;
        return;
    }

    appointmentsList.innerHTML = list.map(item => {
        const dateFormatted = new Date(item.appointment_date).toLocaleDateString('ru-RU');
        return `
            <div class="ticket-card">
                <div class="ticket-header">
                    <span class="ticket-status">● ${item.status}</span>
                    <span class="ticket-datetime">${dateFormatted} в ${item.appointment_time}</span>
                </div>
                <h4>${item.doctor_name}</h4>
                <p class="ticket-spec">${item.specialty} • ${item.cabinet}</p>
                <div class="ticket-complaints">
                    <strong>Жалобы:</strong> ${item.complaints}
                </div>
                <div class="ticket-actions">
                    <a href="form.html?edit_id=${item.id}" class="btn btn-edit-outline">✎ Перенести</a>
                    <button onclick="deleteAppointment(${item.id})" class="btn btn-danger-outline">✕ Отменить запись</button>
                </div>
            </div>
        `;
    }).join('');
}

async function deleteAppointment(id) {
    if (!confirm('Вы уверены, что хотите отменить запись к врачу?')) return;

    const res = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
    const data = await res.json();

    if (res.ok) {
        showAlert(data.message, 'success');
        loadAppointments();
    } else {
        showAlert(data.error, 'error');
    }
}


const appointmentForm = document.getElementById('appointment-form');
if (appointmentForm && currentUser) {
    initBookingForm();
}

async function initBookingForm() {
    const params = new URLSearchParams(window.location.search);
    const preselectedDoctorId = params.get('doctor_id');
    const editId = params.get('edit_id');

    const doctorSelect = document.getElementById('doctor_id');
    const dateInput = document.getElementById('appointment_date');
    const timeInput = document.getElementById('appointment_time');
    const complaintsInput = document.getElementById('complaints');

  
    dateInput.min = new Date().toISOString().split('T')[0];

   
    const docRes = await fetch('/api/doctors');
    allDoctors = await docRes.json();

    doctorSelect.innerHTML = allDoctors.map(d =>
        `<option value="${d.id}">${d.full_name} — ${d.specialty} (${d.price} ₸)</option>`
    ).join('');

    
    function updateDoctorPreview() {
        const selected = allDoctors.find(d => d.id == doctorSelect.value);
        const preview = document.getElementById('selected-doctor-preview');
        if (selected && preview) {
            preview.classList.remove('hidden');
            preview.innerHTML = `
                <div class="doc-avatar">${selected.avatar_initials}</div>
                <div>
                    <strong>${selected.full_name}</strong>
                    <div style="font-size:0.86rem;color:#0284c7;">${selected.specialty} • ${selected.cabinet} • ${selected.price} ₸</div>
                </div>
            `;
        }
    }

    doctorSelect.addEventListener('change', updateDoctorPreview);

    document.querySelectorAll('.slot-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            timeInput.value = btn.dataset.time;
        });
    });

   
    if (preselectedDoctorId) {
        doctorSelect.value = preselectedDoctorId;
    }

    
    if (editId) {
        document.getElementById('form-title').textContent = 'Перенос / изменение записи';
        const res = await fetch(`/api/appointments/${editId}`);
        const appt = await res.json();

        doctorSelect.value = appt.doctor_id;
        dateInput.value = appt.appointment_date.split('T')[0];
        timeInput.value = appt.appointment_time;
        complaintsInput.value = appt.complaints;

        document.querySelectorAll('.slot-btn').forEach(b => {
            if (b.dataset.time === appt.appointment_time) b.classList.add('selected');
        });
    }

    updateDoctorPreview();

    // Отправка формы (POST или PUT)
    appointmentForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const payload = {
            user_id: currentUser.id,
            doctor_id: doctorSelect.value,
            appointment_date: dateInput.value,
            appointment_time: timeInput.value,
            complaints: complaintsInput.value
        };

        const url = editId ? `/api/appointments/${editId}` : '/api/appointments';
        const method = editId ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (res.ok) {
            showAlert(data.message, 'success');
            setTimeout(() => window.location.href = 'indexx.html', 1200);
        } else {
            showAlert(data.error, 'error');
        }
    });
}