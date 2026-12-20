# 🌍 AIRWISE AI

### Air Quality Intelligence and Smart Outdoor Activity Planning

**Breathe Smart. Live Better.**

AIRWISE AI is an intelligent air quality monitoring platform that helps people understand pollution levels, monitor air quality, and make healthier outdoor activity decisions using real-time environmental data.

## 🚀 Live Project

🌐 **[Open AIRWISE AI](https://sindhu-27-priya.github.io/AIRWISE-AI/)**

## ✨ Key Features

### 🌫️ Air Quality Monitoring

- Real-time city-based AQI monitoring
- Detailed pollutant analysis (PM2.5, PM10, and other pollutants)
- Interactive air quality map
- Hourly air quality forecast

### 📊 Smart Analytics

- Compare air quality between cities
- AQI history tracking
- Interactive forecast charts
- Downloadable AQI reports in PDF format

### ❤️ Personalized Features

- User registration and login
- Save and manage favorite cities
- AQI history for users
- Customizable air quality alert preferences
- Threshold-based AQI alerts

### 🧠 AI-Powered Health and Activity Guidance

- Smart Health Advisory for children, older adults, respiratory-sensitive people, and the general public
- Smart Outdoor Activity Planner
- Recommended outdoor activity time slots based on forecasted air quality
- Health-focused pollution awareness

## 🛠️ Technology Stack

| Component                 | Technologies                                |
| ------------------------- | ------------------------------------------- |
| Frontend                  | React, TypeScript, Vite                     |
| Styling                   | Tailwind CSS                                |
| Backend                   | Python, FastAPI                             |
| Database & Authentication | Supabase                                    |
| Air Quality Data          | Open-Meteo Air Quality API                  |
| Maps                      | Leaflet, OpenStreetMap                      |
| Charts                    | Recharts                                    |
| PDF Reports               | jsPDF                                       |
| Icons                     | Lucide React                                |
| AWS Integration           | AWS SAM, AWS Lambda, CloudFormation, Mangum |

## ☁️ AWS Integration

The project includes AWS SAM configuration to support serverless application builds and validation.

**AWS-related components:**

- AWS SAM configuration
- AWS Lambda-compatible FastAPI handler using Mangum
- AWS CloudFormation template

**Local validation commands:**

```bash
cd backend
sam build
sam validate --region ap-south-1
```

**Note:** AWS cloud deployment has not been performed. The AWS configuration is included for serverless deployment support.

## 🏗️ Project Architecture

```text
AIRWISE AI
    |
    |--- React + TypeScript Frontend
    |
    |--- FastAPI Backend
    |       |
    |       |--- Open-Meteo Air Quality API
    |       |
    |       |--- Supabase
    |
    |--- Leaflet + OpenStreetMap
    |
    |--- AWS SAM Configuration
```

## 💻 Run Locally

**1. Clone the repository**

```bash
git clone https://github.com/Sindhu-27-priya/AIRWISE-AI.git
```

**2. Navigate to the frontend**

```bash
cd AIRWISE-AI/frontend
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure environment variables**

Create a `.env` file inside the `frontend` folder:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

**5. Start the development server**

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## 🌐 Deployment

- **Frontend:** GitHub Pages
- **Backend API:** Render
- **Database & Authentication:** Supabase

## 🎥 Project Demo

▶️ **[Watch AIRWISE AI Demo on YouTube](https://youtu.be/4br1COvZGLM)**

## 🌱 Project Goal

Our goal is to make air quality information accessible and understandable, helping individuals make informed decisions about outdoor activities and protect their well-being.

---

**AIRWISE AI — Breathe Smart. Live Better.** 🌍
