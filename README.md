# Meet Fusion

A meeting workspace built with **Spring Boot**, **React**, **Vite**, and **MySQL**, with private-by-default meetings, invite-based guest access, admin controls, realtime room signaling, calendar scheduling, and deployment scaffolding for Docker/Kubernetes.

## ✨ Features

- ✅ **User Authentication** - Register and login
- ✅ **Create & Schedule Meetings** - Plan meetings with custom details
- ✅ **Private Meetings by Default** - Rooms can be private or public, with private as the default
- ✅ **Invite-Based Access** - Personal invite links and reminder flows for private guest access
- ✅ **Join Meetings** - Access by unique code, full invite URL, or authorized account
- ✅ **Real-time Participant Management** - Track active participants
- ✅ **Meeting Status Tracking** - SCHEDULED, ONGOING, COMPLETED
- ✅ **Notification Delivery** - SMTP email delivery with Kafka audit hooks
- ✅ **Deployment Scaffolding** - Docker Compose, Kubernetes manifests, TURN/SFU deployment templates
- ✅ **Beautiful UI** - Professional design for landing page, dashboard, and meeting room
- ✅ **Responsive Design** - Works on desktop and mobile
- ✅ **RESTful API** - Complete backend REST API

## 🏗️ Architecture

```
meeting-application/
├── backend/          (Spring Boot)
│   ├── src/main/java/com/meetingapp/
│   │   ├── entity/          (Database entities)
│   │   ├── repository/       (Data access layer)
│   │   ├── service/          (Business logic)
│   │   ├── controller/       (REST API endpoints)
│   │   └── dto/              (Data transfer objects)
│   ├── pom.xml              (Maven dependencies)
│   └── application.properties (Configuration)
└── frontend/         (React + Vite)
    ├── src/
    │   ├── pages/           (React pages)
    │   ├── components/      (Reusable components)
    │   ├── api/             (API client)
    │   ├── App.jsx          (Main component)
    │   └── index.css        (Global styles)
    ├── package.json
    ├── vite.config.js
    └── tailwind.config.js
```

## 📋 Prerequisites

- **Java 17+** (for backend)
- **Node.js 16+** (for frontend)
- **MySQL 8.0+** (database)
- **Git** (for version control)

## Local Run

### 1️⃣ Database Setup

Create MySQL database with credentials:
- **Host**: localhost
- **Port**: 3306
- **Database**: meeting_app_db
- **Username**: root
- **Password**: wesly8143

```sql
CREATE DATABASE IF NOT EXISTS meeting_app_db;
USE meeting_app_db;
```

### 2️⃣ Backend Setup (Spring Boot)

**Windows:**

```powershell
cd backend

# Install dependencies (Maven auto-downloads)
mvn clean install

# Run the backend (port: 8080)
mvn spring-boot:run
```

**macOS/Linux:**

```bash
cd backend
mvn clean install
mvn spring-boot:run
```

The backend will start at: `http://localhost:8080/api`

### 3️⃣ Frontend Setup (React)

**All Platforms:**

```bash
cd frontend

# Install dependencies
npm install

# Run development server (port: 5173)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The frontend will start at: `http://localhost:3000`

## Deployment

### Docker Compose

The repository now includes a root `docker-compose.yml` for:
- `mysql`
- `kafka`
- `mailpit`
- `backend`
- `frontend`

Run:

```bash
docker compose up --build
```

### Kubernetes

Kubernetes manifests are under `deployment/k8s/`:
- `namespace.yaml`
- `configmap.yaml`
- `mysql.yaml`
- `kafka.yaml`
- `mailpit.yaml`
- `backend.yaml`
- `frontend.yaml`
- `ingress.yaml`

Apply:

```bash
kubectl apply -f deployment/k8s/
```

## 🔌 API Endpoints

### User Management
- `POST /api/users/register` - Register new user
- `GET /api/users/{id}` - Get user by ID
- `GET /api/users/email/{email}` - Get user by email
- `PUT /api/users/{id}` - Update user profile
- `DELETE /api/users/{id}` - Delete user

### Meeting Management
- `POST /api/meetings` - Create new meeting
- `GET /api/meetings/{id}` - Get meeting by ID
- `GET /api/meetings/code/{code}` - Get meeting by code
- `GET /api/meetings/creator/{creatorId}` - Get meetings by creator
- `GET /api/meetings/status/active` - Get active meetings
- `PATCH /api/meetings/{id}/status` - Update meeting status
- `DELETE /api/meetings/{id}` - Delete meeting

### Participant Management
- `POST /api/participants` - Add participant to meeting
- `GET /api/participants/meeting/{meetingId}/active` - Get active participants
- `GET /api/participants/meeting/{meetingId}` - Get all participants
- `PATCH /api/participants/{participantId}/remove` - Remove participant

## 📝 Usage Guide

### 1. **Register User**
```bash
curl -X POST "http://localhost:8080/api/users/register?email=john@example.com&password=pass123&fullName=John%20Doe"
```

### 2. **Create Meeting**
```bash
curl -X POST "http://localhost:8080/api/meetings?title=Team%20Meeting&description=Quarterly%20Review&creatorId=1&scheduledTime=2024-03-20T10:00:00&maxParticipants=50"
```

### 3. **Join Meeting**
- Open `http://localhost:5173`
- Login with your credentials
- Join an active meeting or create a new one

## 🖼️ Frontend UI Components

### Pages
1. **Login Page** - Authentication and registration
2. **Dashboard** - View and manage meetings
3. **Meeting Room** - Video conference interface

### Components
- **MeetingCard** - Display meeting information
- **CreateMeetingModal** - Create new meetings
- **Video/Audio Controls** - Mic and camera toggle
- **Participant List** - Show active participants

## 🎨 Tailwind CSS Features

- **Colors**: Blue gradients, slate dark theme
- **Typography**: Professional font sizing
- **Spacing**: Consistent padding/margin
- **Shadows**: Depth and dimension
- **Animations**: Fade-in, slide-in effects
- **Responsive**: Mobile-first design

## 🔧 Configuration

### Backend Configuration (`application.properties`)

```properties
server.port=8080
spring.datasource.url=jdbc:mysql://localhost:3306/meeting_app_db?useSSL=false
spring.datasource.username=root
spring.datasource.password=wesly8143
spring.jpa.hibernate.ddl-auto=update
```

### Frontend Configuration (`vite.config.js`)

```javascript
server: {
  port: 5173,
  proxy: {
    '/api': {
      target: 'http://localhost:8080'
    }
  }
}
```

## 🐛 Troubleshooting

### Backend Issues

**Issue**: MySQL Connection Failed
```
Solution: Ensure MySQL is running and credentials are correct in application.properties
```

**Issue**: Port 8080 Already in Use
```
Solution: Change port in application.properties or kill process using port 8080
```

**Issue**: Build Failures
```
Solution: Run 'mvn clean install' and ensure Java 17+ is installed
```

### Frontend Issues

**Issue**: Port 5173 Already in Use
```
Solution: Run 'npm run dev -- --port 5174' to use different port
```

**Issue**: API Not Connecting
```
Solution: Ensure backend is running on localhost:8080 and CORS is enabled
```

**Issue**: npm install Fails
```
Solution: Delete node_modules and package-lock.json, then run 'npm install' again
```

## 📊 Database Schema

### users table
```sql
- id (Primary Key)
- email (Unique)
- password
- fullName
- profilePicture
- isActive
- createdAt
- updatedAt
```

### meetings table
```sql
- id (Primary Key)
- title
- description
- meetingCode (Unique)
- creator_id (Foreign Key)
- scheduledTime
- startTime
- endTime
- isActive
- maxParticipants
- status (SCHEDULED/ONGOING/COMPLETED)
- createdAt
- updatedAt
```

### participants table
```sql
- id (Primary Key)
- meeting_id (Foreign Key)
- user_id (Foreign Key, nullable)
- participantName
- joinedTime
- leftTime
- role (PRESENTER/PARTICIPANT)
- isActive
- createdAt
```

## 🔐 Security Considerations

**Current Implementation:**
- ✅ CORS enabled for development
- ✅ Input validation on all endpoints
- ⚠️ Passwords stored in plain text (for demo)

**Production Recommendations:**
- Implement JWT authentication
- Hash passwords with BCrypt
- Enable HTTPS/SSL
- Implement role-based access control
- Add request rate limiting
- Validate and sanitize all inputs

## 📦 Dependencies

### Backend
- spring-boot-starter-web: 3.1.5
- spring-boot-starter-data-jpa: 3.1.5
- mysql-connector-java: 8.0.33
- lombok: Latest
- spring-boot-devtools: Latest

### Frontend
- react: 18.2.0
- react-dom: 18.2.0
- react-router-dom: 6.18.0
- axios: 1.6.0
- date-fns: 2.30.0
- vite: 5.0.0
- tailwindcss: 3.3.0

## 🚀 Deployment

### Backend Deployment
```bash
mvn clean package
java -jar target/meeting-application-1.0.0.jar
```

### Frontend Deployment
```bash
npm run build
# Deploy 'dist' folder to hosting service (Netlify, Vercel, etc.)
```

## 📞 Support & Contact

For issues or questions:
1. Check the Troubleshooting section
2. Review API endpoint documentation
3. Check browser console for errors
4. Verify backend is running with `http://localhost:8080/api`

## 📄 License

This project is provided as-is for educational and demonstration purposes.

## 🎉 Features Coming Soon

- 📹 WebRTC video integration
- 🎤 Audio processing
- 💬 Chat messaging
- 🎤 Screen sharing
- 📱 Mobile app
- 📊 Meeting recordings
- 🔔 Email notifications
- 👥 User profiles with avatars

---

**Created with ❤️ for professional video conferencing**
