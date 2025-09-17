# 🌿 AyurSutra - Advanced Panchakarma Management System

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.7-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=flat-square&logo=postgresql)](https://www.postgresql.org/)

> **Bridging Ancient Wisdom with Modern Technology**

AyurSutra is a comprehensive Panchakarma patient management and therapy scheduling system that revolutionizes Ayurvedic practice management through intelligent automation, real-time analytics, and immersive 3D visualizations.


## ✨ Features

### 🎯 Core Functionality
- **Smart Patient Management** - Comprehensive profiles with medical history and dosha analysis
- **AI-Powered Scheduling** - Intelligent appointment booking with conflict resolution
- **Multi-Role Authentication** - Admin, Therapist, Patient, and Receptionist access levels
- **Treatment Tracking** - Complete therapy session management with progress monitoring
- **Real-Time Notifications** - Automated reminders and multi-channel communication

### 🔬 Advanced Capabilities
- **Dosha Assessment System** - Digital Prakriti and Vikriti analysis with personalized recommendations
- **3D Body Visualization** - Interactive human body mapping for treatment areas
- **Analytics Dashboard** - Real-time insights with revenue tracking and performance metrics
- **Intelligent Workflows** - Automated pre/post treatment instructions and follow-ups
- **Resource Management** - Room allocation and therapist availability optimization

### 🎨 Modern UI/UX
- **Responsive Design** - Seamless experience across desktop, tablet, and mobile
- **Advanced Animations** - Smooth transitions and micro-interactions using Framer Motion
- **Glassmorphism Design** - Modern aesthetic with backdrop blur effects
- **Dark/Light Mode** - Adaptive theming for user preference
- **Accessibility First** - WCAG 2.1 AA compliant with screen reader support

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 15+
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/ayursutra.git
   cd ayursutra
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Configure your `.env.local`:
   ```env
   # Database
   DATABASE_URL="postgresql://username:password@localhost:5432/ayursutra_db"
   
   # Authentication
   NEXTAUTH_SECRET="your-secret-key"
   JWT_SECRET="your-jwt-secret"
   
   # Optional Services
   SMTP_HOST="smtp.gmail.com"
   SMTP_USER="your-email@gmail.com"
   SMTP_PASS="your-app-password"
   ```

4. **Initialize the database**
   ```bash
   npx prisma generate
   npx prisma db push
   npx prisma db seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Access the application**
   Open [http://localhost:3000](http://localhost:3000) in your browser

### 🎭 Demo Accounts

| Role | Email | Password | Access Level |
|------|-------|----------|-------------|
| Admin | admin@ayursutra.com | demo123 | Full system access |
| Therapist | dr.sharma@ayursutra.com | demo123 | Patient & session management |
| Therapist | dr.patel@ayursutra.com | demo123 | Consultation & therapy |
| Patient | john.doe@example.com | demo123 | Personal dashboard & booking |
| Patient | priya.singh@example.com | demo123 | Health tracking & appointments |

## 🏗️ Architecture

### Technology Stack

#### Frontend
- **[Next.js 14](https://nextjs.org/)** - React framework with App Router
- **[TypeScript](https://www.typescriptlang.org/)** - Type-safe development
- **[Tailwind CSS](https://tailwindcss.com/)** - Utility-first styling
- **[Framer Motion](https://www.framer.com/motion/)** - Advanced animations
- **[Three.js](https://threejs.org/)** - 3D graphics and visualizations
- **[Recharts](https://recharts.org/)** - Interactive data visualization
- **[React Hook Form](https://react-hook-form.com/)** + **[Zod](https://zod.dev/)** - Form validation

#### Backend
- **[Prisma ORM](https://www.prisma.io/)** - Type-safe database toolkit
- **[PostgreSQL](https://www.postgresql.org/)** - Robust relational database
- **[NextAuth.js](https://next-auth.js.org/)** - Authentication framework
- **[Nodemailer](https://nodemailer.com/)** - Email service integration
- **[Twilio](https://www.twilio.com/)** - SMS notifications

#### Development Tools
- **[ESLint](https://eslint.org/)** - Code linting and formatting
- **[Prettier](https://prettier.io/)** - Code formatting
- **[Husky](https://typicode.github.io/husky/)** - Git hooks
- **[Prisma Studio](https://www.prisma.io/studio)** - Database GUI

### Project Structure

```
src/
├── app/                    # Next.js 14 App Router
│   ├── api/               # Backend API routes
│   ├── dashboard/         # Dashboard pages
│   ├── sessions/          # Session management
│   ├── patients/          # Patient management
│   └── ...
├── components/            # React components
│   ├── Layout/           # Layout components
│   ├── Dashboard/        # Dashboard widgets
│   ├── Common/           # Reusable components
│   └── ...
├── contexts/             # React contexts
├── lib/                  # Utility functions
├── hooks/                # Custom React hooks
└── types/                # TypeScript definitions

prisma/
├── schema.prisma         # Database schema
└── seed.ts              # Sample data
```

## 🔧 Configuration

### Database Schema

The application uses a comprehensive PostgreSQL schema with 13+ models:

```prisma
// Key models
model User {
  id       String @id @default(cuid())
  email    String @unique
  name     String
  role     Role   @default(PATIENT)
  // ... additional fields
}

model Patient {
  id           String    @id @default(cuid())
  userId       String    @unique
  doshaType    DoshaType?
  constitution Json?     // Prakriti analysis
  currentState Json?     // Vikriti analysis
  // ... medical data
}

model TherapySession {
  id           String        @id @default(cuid())
  patientId    String
  therapistId  String
  scheduledAt  DateTime
  status       SessionStatus
  // ... session details
}
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | ✅ |
| `NEXTAUTH_SECRET` | NextAuth.js secret key | ✅ |
| `JWT_SECRET` | JWT token secret | ✅ |
| `SMTP_*` | Email service configuration | ❌ |
| `TWILIO_*` | SMS service configuration | ❌ |
| `CLOUDINARY_*` | File upload service | ❌ |

## 🚀 Deployment

### Vercel (Recommended)

1. **Connect your repository** to Vercel
2. **Configure environment variables** in the Vercel dashboard
3. **Set up PostgreSQL** database (Neon, Supabase, or PlanetScale)
4. **Deploy** automatically on git push

### Manual Deployment

```bash
# Build the application
npm run build

# Start production server
npm start
```

### Docker Support

```bash
# Build Docker image
docker build -t ayursutra .

# Run container
docker run -p 3000:3000 -e DATABASE_URL="..." ayursutra
```

## 🧪 Testing

```bash
# Run unit tests
npm test

# Run e2e tests
npm run test:e2e

# Run type checking
npm run type-check

# Run linting
npm run lint
```

## Database model

<img width="1628" height="3541" alt="image" src="https://github.com/user-attachments/assets/6259f6e8-d1ac-4846-ac90-345fcfaad7af" />


## 📋 Roadmap

### Phase 1 (Current) ✅
- [x] Core patient management system
- [x] Intelligent scheduling with AI recommendations
- [x] Real-time notifications and workflows
- [x] Analytics dashboard with insights
- [x] 3D visualizations and modern UI

### Phase 2 (Next)
- [ ] Mobile app (React Native)
- [ ] Telemedicine integration
- [ ] Advanced AI diagnosis assistance
- [ ] Multi-language support
- [ ] Inventory management system

### Phase 3 (Future)
- [ ] IoT device integration
- [ ] Blockchain for health records
- [ ] Machine learning for treatment optimization
- [ ] Integration with wearable devices
- [ ] Advanced reporting and compliance

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
---

<div align="center">

**Made with ❤️ for the Ayurvedic Healthcare Community**

[⭐ Star this repository](https://github.com/yourusername/ayursutra/stargazers) if you found it helpful!

</div>
