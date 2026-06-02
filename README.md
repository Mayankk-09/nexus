# Nexus: Secure Classroom Attendance & Student Portal

Nexus is a full-stack (MERN) responsive Web application designed to modernize classroom attendance and academic tracking. It features two custom, visually cohesive dashboards: a **Light-Theme Teacher Console** and a **Dark-Theme, Mobile-First Student Portal**. 

The platform features a secure, rolling QR-beacon system that prevents attendance fraud (buddy-signing), alongside comprehensive tools for timetable tracking, grade sheet publication, and administrative paperwork.

## 🚀 Key Features

### 🧑‍🏫 Teacher Console (Light Mode)
* **Auto-Detect Beacons:** Automatically inspects the current time against the weekly schedule to prep the active class slot, with a manual override dropdown.
* **Anti-Fraud Rolling QRs:** Streams a dynamic QR code that rotates every 5 seconds. Each frame uses a cryptographic SHA-256 hash chained to the previous one, changing border colors dynamically to guide visual validation.
* **Administrative Uploader:** Instantly publishes external form/survey links with custom deadlines.
* **Bulk Grade Sheets:** Allows teachers to upload grades for custom exam categories (`Quiz 1`, `Mid-term`, `End-term`) via an interactive spreadsheet-style grid.

### 🧑‍🎓 Student Portal (Dark Mode & Mobile-First)
* **Live Classroom Uplink Alarms:** Detects active class schedules and displays an alert banner ("UPLINK DETECTED") to prompt students to synchronize their attendance.
* **Dual QR Camera Sync:** Students scan two consecutive rotating QR codes to securely verify physical presence.
* **Centralized Marksheet Matrix:** Aggregates grades across multiple subjects and exam types into a dynamic compiled table with cumulative totals.
* **Urgent Action Forms:** Shows pending paperwork, flashing urgent notifications for forms due today, and marks them complete upon submission.

### 🔒 Core Utilities
* **OTP Email Verification:** Users register with nodemailer-backed 6-digit OTP verification with a console logging fallback for offline development.
* **Dynamic Time Matching:** Calculates schedules and slot overlaps based on real-time offsets.

## 🛠️ Tech Stack
* **Frontend:** React (Vite), Tailwind CSS v4 (Custom HSL theme system), Lucide React, Framer Motion, HTML5-QRcode.
* **Backend:** Node.js, Express.js, JSON Web Tokens (JWT), Nodemailer, Cryptographic chaining.
* **Database:** MongoDB (Mongoose), featuring dynamic schemas supporting custom section naming and custom exam categories.
