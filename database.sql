
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE doctors (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    specialty VARCHAR(100) NOT NULL,
    experience_years INT NOT NULL,
    cabinet VARCHAR(20) NOT NULL,
    price INT NOT NULL,
    rating NUMERIC(2,1) DEFAULT 4.9,
    avatar_initials VARCHAR(5) NOT NULL
);

CREATE TABLE appointments (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    doctor_id INT REFERENCES doctors(id) ON DELETE CASCADE,
    appointment_date DATE NOT NULL,
    appointment_time VARCHAR(10) NOT NULL,
    complaints TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'Подтверждена',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


INSERT INTO doctors (full_name, specialty, experience_years, cabinet, price, rating, avatar_initials) VALUES
('Ахметова Айгуль Сериковна', 'Терапевт высшей категории', 14, 'Каб. 104', 8000, 4.9, 'АА'),
('Сатпаев Руслан Маратович', 'Кардиолог, к.м.н.', 18, 'Каб. 212', 12000, 5.0, 'СР'),
('Ким Елена Викторовна', 'Невролог', 11, 'Каб. 305', 10000, 4.8, 'КЕ'),
('Омаров Данияр Кайратович', 'Хирург-ортопед', 15, 'Каб. 118', 11000, 4.9, 'ОД'),
('Ибрагимова Мадина Аскаровна', 'Офтальмолог', 9, 'Каб. 201', 9000, 4.8, 'ИМ'),
('Нурланов Тимур Болатович', 'Эндокринолог', 12, 'Каб. 310', 10500, 4.9, 'НТ');


INSERT INTO users (full_name, email, password_hash) VALUES
('Алтынай Толстунова', 'patient@med.kz', '$2b$10$wT.7V9xZ0Z1K8M4X6P8U5eR9S2T1V3W4X5Y6Z7A8B9C0D1E2F3G4H');


INSERT INTO appointments (user_id, doctor_id, appointment_date, appointment_time, complaints) VALUES
(1, 1, '2026-12-05', '10:00', 'Плановый осмотр и расшифровка анализов крови'),
(1, 2, '2026-12-10', '14:30', 'Консультация по результатам ЭКГ');