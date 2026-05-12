-- Create the database
CREATE DATABASE IF NOT EXISTS taskhub;
USE taskhub;

-- Drop existing tables to ensure clean schema update
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS jobs;
DROP TABLE IF EXISTS users;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('employer', 'worker', 'both') DEFAULT 'both',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Jobs Table
CREATE TABLE IF NOT EXISTS jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    poster_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) DEFAULT 'General',
    location VARCHAR(255) NOT NULL,
    lat DECIMAL(10, 8) NOT NULL,
    lng DECIMAL(11, 8) NOT NULL,
    budget DECIMAL(10, 2) NOT NULL,
    status ENUM('open', 'in_progress', 'completed', 'cancelled') DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (poster_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    reviewee_id INT NOT NULL,
    rating DECIMAL(2, 1) NOT NULL CHECK (rating >= 1.0 AND rating <= 5.0),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ==========================================
-- Insert Fake Users
-- ==========================================
INSERT INTO users (username, email, password_hash, role) VALUES
('Rohit Sharma', 'rohit@example.com', 'hashed123', 'both'),
('Amit Patel', 'amit@example.com', 'hashed123', 'worker'),
('Priya Singh', 'priya@example.com', 'hashed123', 'worker'),
('Rahul Verma', 'rahul@example.com', 'hashed123', 'worker'),
('Sneha Gupta', 'sneha@example.com', 'hashed123', 'worker'),
('Vikram Singh', 'vikram@example.com', 'hashed123', 'employer'),
('Neha Jain', 'neha@example.com', 'hashed123', 'both'),
('Karan Mehra', 'karan@example.com', 'hashed123', 'worker'),
('Anjali Tiwari', 'anjali@example.com', 'hashed123', 'worker'),
('Suresh Kumar', 'suresh@example.com', 'hashed123', 'worker'),
('Ramesh Yadav', 'ramesh@example.com', 'hashed123', 'worker'),
('Pooja Mishra', 'pooja@example.com', 'hashed123', 'worker');

-- ==========================================
-- Insert 10 Fake Gig Jobs
-- Rewa coordinates roughly span lat: 24.51 to 24.56, lng: 81.28 to 81.33
-- ==========================================
INSERT INTO jobs (poster_id, title, description, category, location, lat, lng, budget, status) VALUES
(6, 'Math Tutor for 10th Grade', 'Looking for an experienced math tutor for CBSE 10th board preparation. 3 days a week.', 'Education', 'Civil Lines, Rewa', 24.53830000, 81.30450000, 3000.00, 'open'),
(1, 'Need a personal driver for a day trip', 'Require an experienced driver with a valid license for a family trip to Maihar.', 'Transport', 'Saman, Rewa', 24.54270000, 81.31680000, 1500.00, 'open'),
(7, 'Emergency Plumber Needed', 'Bathroom pipe is leaking heavily. Need an urgent fix within the next 2 hours.', 'Home Help', 'Nehru Nagar, Rewa', 24.55000000, 81.31000000, 500.00, 'open'),
(6, 'Experienced Chef for Small Party', 'Need a cook who can prepare North Indian cuisine for a birthday party of 20 people.', 'Event Staff', 'Padra, Rewa', 24.52000000, 81.29000000, 2500.00, 'open'),
(1, 'Laptop RAM Upgrade & Cleaning', 'My laptop is overheating and needs a RAM upgrade. Need someone to do it at my home safely.', 'Tech & IT', 'University Road, Rewa', 24.56000000, 81.32000000, 800.00, 'open'),
(7, 'Deep Cleaning for 3BHK Apartment', 'Complete deep cleaning required before Diwali. Includes fans, windows, and kitchen cabinets.', 'Home Help', 'Bichhiya, Rewa', 24.51500000, 81.31000000, 2000.00, 'open'),
(6, 'Graphic Designer for Logo', 'Looking for a creative designer to make a modern logo for my new coffee shop in town.', 'Creative', 'Urrahat, Rewa', 24.52500000, 81.29500000, 1200.00, 'open'),
(1, 'Deliver important documents across town', 'Need a trustworthy person on a bike to deliver a sealed envelope to the court area ASAP.', 'Delivery', 'Sirmour Chowk, Rewa', 24.54000000, 81.29000000, 200.00, 'open'),
(7, 'AC Servicing & Gas Filling', 'Split AC is not cooling properly. Need standard servicing and gas top-up.', 'Home Help', 'Khutehi, Rewa', 24.53500000, 81.32500000, 1000.00, 'open'),
(6, 'Dog Walker needed for 1 week', 'Going out of town. Need someone to walk my Golden Retriever twice a day.', 'Pet Care', 'Rewa Fort Area, Rewa', 24.53100000, 81.29800000, 1400.00, 'open');
