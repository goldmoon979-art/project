require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'indexx.html'));
});

let db;

async function initDB() {
    db = await open({
        filename: process.env.DB_FILE || './doctor.sqlite',
        driver: sqlite3.Database
    });

    await db.exec(`
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS doctors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            specialty TEXT NOT NULL,
            experience_years INTEGER NOT NULL,
            cabinet TEXT NOT NULL,
            price INTEGER NOT NULL,
            rating REAL DEFAULT 4.9,
            avatar_initials TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            doctor_id INTEGER REFERENCES doctors(id) ON DELETE CASCADE,
            appointment_date TEXT NOT NULL,
            appointment_time TEXT NOT NULL,
            complaints TEXT NOT NULL,
            status TEXT DEFAULT 'Подтверждена',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    const docCount = await db.get('SELECT COUNT(*) AS count FROM doctors');
    if (docCount.count === 0) {
        await db.run(
            'INSERT INTO doctors (full_name, specialty, experience_years, cabinet, price, rating, avatar_initials) VALUES (?, ?, ?, ?, ?, ?, ?)',
            ['Ахметова Айгуль Сериковна', 'Терапевт высшей категории', 14, 'Каб. 104', 8000, 4.9, 'АА']
        );
        await db.run(
            'INSERT INTO doctors (full_name, specialty, experience_years, cabinet, price, rating, avatar_initials) VALUES (?, ?, ?, ?, ?, ?, ?)',
            ['Сатпаев Руслан Маратович', 'Кардиолог, к.м.н.', 18, 'Каб. 212', 12000, 5.0, 'СР']
        );
        await db.run(
            'INSERT INTO doctors (full_name, specialty, experience_years, cabinet, price, rating, avatar_initials) VALUES (?, ?, ?, ?, ?, ?, ?)',
            ['Ким Елена Викторовна', 'Невролог', 11, 'Каб. 305', 10000, 4.8, 'КЕ']
        );
        await db.run(
            'INSERT INTO doctors (full_name, specialty, experience_years, cabinet, price, rating, avatar_initials) VALUES (?, ?, ?, ?, ?, ?, ?)',
            ['Омаров Данияр Кайратович', 'Хирург-ортопед', 15, 'Каб. 118', 11000, 4.9, 'ОД']
        );
        await db.run(
            'INSERT INTO doctors (full_name, specialty, experience_years, cabinet, price, rating, avatar_initials) VALUES (?, ?, ?, ?, ?, ?, ?)',
            ['Ибрагимова Мадина Аскаровна', 'Офтальмолог', 9, 'Каб. 201', 9000, 4.8, 'ИМ']
        );
        await db.run(
            'INSERT INTO doctors (full_name, specialty, experience_years, cabinet, price, rating, avatar_initials) VALUES (?, ?, ?, ?, ?, ?, ?)',
            ['Нурланов Тимур Болатович', 'Эндокринолог', 12, 'Каб. 310', 10500, 4.9, 'НТ']
        );

        const defaultHash = await bcrypt.hash('123456', 10);
        await db.run(
            'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
            ['Алтынай Толстунова', 'patient@med.kz', defaultHash]
        );

        await db.run(
            'INSERT INTO appointments (user_id, doctor_id, appointment_date, appointment_time, complaints) VALUES (?, ?, ?, ?, ?)',
            [1, 1, '2026-12-05', '10:00', 'Плановый осмотр и расшифровка анализов крови']
        );
        await db.run(
            'INSERT INTO appointments (user_id, doctor_id, appointment_date, appointment_time, complaints) VALUES (?, ?, ?, ?, ?)',
            [1, 2, '2026-12-10', '14:30', 'Консультация по результатам ЭКГ']
        );
    }
}


app.post('/api/register', async (req, res) => {
    try {
        const { full_name, email, password } = req.body;
        if (!full_name || !email || !password) {
            return res.status(400).json({ error: 'Заполните все поля!' });
        }
        if (password.length < 4) {
            return res.status(400).json({ error: 'Пароль должен быть не менее 4 символов' });
        }

        const existing = await db.get('SELECT id FROM users WHERE email = ?', [email.trim().toLowerCase()]);
        if (existing) {
            return res.status(400).json({ error: 'Этот Email уже зарегистрирован' });
        }

        const hash = await bcrypt.hash(password, 10);
        const result = await db.run(
            'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
            [full_name.trim(), email.trim().toLowerCase(), hash]
        );
        res.status(201).json({
            message: 'Регистрация успешна!',
            user: { id: result.lastID, full_name: full_name.trim(), email: email.trim().toLowerCase() }
        });
    } catch (err) {
        res.status(500).json({ error: 'Ошибка сервера при регистрации' });
    }
});


app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Введите Email и пароль!' });
        }

        const user = await db.get('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
        if (!user) {
            return res.status(401).json({ error: 'Неверный Email или пароль' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Неверный Email или пароль' });
        }

        res.json({
            message: 'Вход выполнен',
            user: { id: user.id, full_name: user.full_name, email: user.email }
        });
    } catch (err) {
        res.status(500).json({ error: 'Ошибка сервера при входе' });
    }
});

app.get('/api/doctors', async (req, res) => {
    try {
        const doctors = await db.all('SELECT * FROM doctors ORDER BY id ASC');
        res.json(doctors);
    } catch (err) {
        res.status(500).json({ error: 'Не удалось загрузить список врачей' });
    }
});


app.get('/api/appointments', async (req, res) => {
    try {
        const { user_id } = req.query;
        if (!user_id) return res.status(400).json({ error: 'Не указан пользователь' });

        const rows = await db.all(`
            SELECT a.id, a.doctor_id, a.appointment_date, a.appointment_time, a.complaints, a.status,
                   d.full_name AS doctor_name, d.specialty, d.cabinet, d.price, d.avatar_initials
            FROM appointments a
            JOIN doctors d ON a.doctor_id = d.id
            WHERE a.user_id = ?
            ORDER BY a.appointment_date ASC, a.appointment_time ASC
        `, [user_id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Ошибка загрузки записей' });
    }
});

app.get('/api/appointments/:id', async (req, res) => {
    try {
        const row = await db.get('SELECT * FROM appointments WHERE id = ?', [req.params.id]);
        if (!row) return res.status(404).json({ error: 'Запись не найдена' });
        res.json(row);
    } catch (err) {
        res.status(500).json({ error: 'Ошибка получения записи' });
    }
});

app.post('/api/appointments', async (req, res) => {
    try {
        const { user_id, doctor_id, appointment_date, appointment_time, complaints } = req.body;
        if (!user_id || !doctor_id || !appointment_date || !appointment_time || !complaints || !complaints.trim()) {
            return res.status(400).json({ error: 'Заполните все поля, включая дату, время и жалобы!' });
        }

        const result = await db.run(
            'INSERT INTO appointments (user_id, doctor_id, appointment_date, appointment_time, complaints) VALUES (?, ?, ?, ?, ?)',
            [user_id, doctor_id, appointment_date, appointment_time, complaints.trim()]
        );
        res.status(201).json({ message: 'Сохранено! Вы успешно записаны к врачу.', id: result.lastID });
    } catch (err) {
        res.status(500).json({ error: 'Ошибка при сохранении записи' });
    }
});

app.put('/api/appointments/:id', async (req, res) => {
    try {
        const { doctor_id, appointment_date, appointment_time, complaints } = req.body;
        if (!doctor_id || !appointment_date || !appointment_time || !complaints || !complaints.trim()) {
            return res.status(400).json({ error: 'Все поля должны быть заполнены!' });
        }

        const result = await db.run(
            'UPDATE appointments SET doctor_id = ?, appointment_date = ?, appointment_time = ?, complaints = ? WHERE id = ?',
            [doctor_id, appointment_date, appointment_time, complaints.trim(), req.params.id]
        );
        if (result.changes === 0) return res.status(404).json({ error: 'Запись не найдена' });
        res.json({ message: 'Сохранено! Данные приёма обновлены.' });
    } catch (err) {
        res.status(500).json({ error: 'Ошибка при обновлении записи' });
    }
});

app.delete('/api/appointments/:id', async (req, res) => {
    try {
        const result = await db.run('DELETE FROM appointments WHERE id = ?', [req.params.id]);
        if (result.changes === 0) return res.status(404).json({ error: 'Запись не найдена' });
        res.json({ message: 'Удалено! Запись на приём отменена.' });
    } catch (err) {
        res.status(500).json({ error: 'Ошибка при удалении записи' });
    }
});

initDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Сервер MedClinic (SQLite) запущен: http://localhost:${PORT}`);
    });
});