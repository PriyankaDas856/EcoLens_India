<div align="center">

# 🌱 EcoLens
### Your Life, Carbon-Translated

**A personal sustainability intelligence app built for Indian users —
track your carbon footprint, detect greenwashing, and make smarter everyday choices.**

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Gemini AI](https://img.shields.io/badge/Gemini_AI-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://deepmind.google/technologies/gemini/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

[🔴 Live Demo](#) · [🐛 Report Bug](https://github.com/PriyankaDas856/ecolens/issues) · [💡 Request Feature](https://github.com/PriyankaDas856/ecolens/issues)

</div>

---

## 🌍 Why EcoLens?

Most sustainability apps are built for the West.

They show CO₂ in kilograms — a number that means nothing to most people. They don't know what a BBMP blue bin is. They don't account for auto rickshaws, BMTC buses, or the Indian electricity grid.

**EcoLens is different.**

> *"Your electricity bill this month emitted the same CO₂ as 47 auto rides from MG Road to Indiranagar."*

Built for India. Built for real people.

---

## ✨ Features

| Feature | What it does |
|--------|-------------|
| 🔢 **Carbon Logger** | Log daily actions across Food, Transport, Shopping, Home — translated into relatable Indian units |
| 🕵️ **Greenwash Detector** | Paste any brand claim → Gemini AI returns Genuine / Partially True / Greenwashing verdict |
| ⚡ **Electricity Analyser** | Enter ur bill → get CO₂ emitted + comparison vs Indian average + AI saving tips |
| 🗑️ **Waste Guide** | City-specific disposal rules (BBMP/MCD/BMC/GCC/GHMC) + AI recycling tips |
| 🌫️ **City AQI Widget** | Live AQI + temperature anomaly vs 10-year historical average for ur city |
| 🏆 **Eco Score Card** | Weekly score 0-100 with badges: Seedling → Sapling → Tree → Forest Guardian |
| 📊 **Dashboard** | Weekly CO₂ chart, streak counter, Gemini-generated weekly insight |

---

## 🛠️ Tech Stack

- **Frontend** — React + Vite + Tailwind CSS + Framer Motion
- **AI** — Google Gemini API (gemini-1.5-flash)
- **Auth + DB** — Supabase (PostgreSQL + Row Level Security)
- **Charts** — Recharts
- **Live Data** — WAQI API (AQI) + OpenWeatherMap API
- **Deploy** — Vercel

---

## 🚀 Getting Started

```bash
# Clone the repo
git clone https://github.com/PriyankaDas856/ecolens.git
cd ecolens

# Install dependencies
npm install

# Set up env variables
cp .env.example .env
```

Add your keys to `.env`:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GEMINI_API_KEY=your_gemini_key
VITE_WAQI_KEY=your_waqi_key
VITE_OPENWEATHER_KEY=your_openweather_key
```

```bash
npm run dev
```

---

## 🗄️ Supabase Schema

Run in Supabase SQL Editor:

```sql
create table carbon_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  date date, category text, action text, co2_value float,
  created_at timestamp default now()
);
alter table carbon_logs enable row level security;
create policy "own data only" on carbon_logs for all using (auth.uid() = user_id);

create table energy_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  month text, bill_amount float, city text,
  people_count int, units_estimated float, co2_emitted float,
  created_at timestamp default now()
);
alter table energy_logs enable row level security;
create policy "own data only" on energy_logs for all using (auth.uid() = user_id);

create table waste_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  date date, city text, waste_type text,
  created_at timestamp default now()
);
alter table waste_logs enable row level security;
create policy "own data only" on waste_logs for all using (auth.uid() = user_id);
```

---

## 🗺️ Roadmap

- [ ] WhatsApp bot — log carbon via chat
- [ ] Community leaderboard — eco scores across friend groups
- [ ] Chrome extension — greenwash detector on any website
- [ ] Multilingual support — Hindi, Tamil, Bengali
- [ ] NGO partnerships — connect users to local green initiatives

---

## 👩‍💻 Developer

**Priyanka Das** — Final year CS & Business Systems, Jain University Bangalore

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/priyanka-das-619b58283/)
[![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/PriyankaDas856)

---

<div align="center">
Made with 🌱 for India · MIT License
</div>
