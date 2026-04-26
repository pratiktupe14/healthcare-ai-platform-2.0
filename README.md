# 🏥 Rural Health AI Platform

A comprehensive telemedicine and healthcare management system designed to bridge the gap in rural healthcare access using AI and real-time communication.

## 🚀 Key Features

### 👨‍⚕️ Doctor Dashboard
- **Live Patient Queue**: Real-time updates for incoming appointments.
* **Video Consultation**: Secure WebRTC-powered 1-to-1 video calls with clinical notes and patient context.
- **Digital Prescriptions**: Generate and send prescriptions directly to patients and pharmacies.
- **Analytics**: Track daily revenue, patients handled, and active consultations.

### 👤 Patient Experience
- **AI Symptom Checker**: Instant disease prediction based on symptoms.
- **Real-time Notifications**: Alerts for appointment confirmations, doctor availability, and medicine reminders.
- **Health Records**: Secure storage and access to EHR and lab reports.
- **Pharmacy Integration**: Order medicines directly from local pharmacies.
- **Emergency Help**: One-click ambulance (108) assistance.

### 💬 Communication & Notifications
- **Real-time Messenger**: Direct chat between doctors and patients.
- **Global Notification System**: Instant bell alerts with unread badge tracking.

## 🛠️ Technology Stack

- **Frontend**: React.js, Vite, Lucide-React, Vanilla CSS
- **Backend/Database**: Supabase (PostgreSQL, Auth, Realtime)
- **Video/WebRTC**: PeerJS (Backend-less signaling)
- **Deployment**: Ready for Vercel/Netlify

## ⚙️ Setup Instructions

### 1. Prerequisites
- Node.js (v18+)
- Supabase Account

### 2. Environment Variables
Create a `.env` file in the root directory:
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Database Setup
Run the SQL migration scripts provided in the root folder in the following order:
1. `database_schema.sql`
2. `profile_setup.sql`
3. `telemedicine_upgrade.sql`
4. `notifications_setup.sql`

### 4. Installation
```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

## 📄 License
This project is licensed under the MIT License.
