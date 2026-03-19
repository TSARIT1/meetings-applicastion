# 🚀 QUICK START GUIDE

## 5-Minute Setup

### Prerequisites Check
```bash
java -version          # Should be 17+
node --version         # Should be 16+
npm --version
mysql --version        # Should be 8.0+
```

### Database Setup (1 minute)

1. **Start MySQL**
   - Windows: Services > MySQL → Start
   - Mac: `brew services start mysql`
   - Linux: `sudo systemctl start mysql`

2. **Create Database**
   ```bash
   mysql -u root -p
   # Then paste:
   CREATE DATABASE meeting_app_db;
   EXIT;
   ```

### Backend Setup (2 minutes)

```bash
cd backend
mvn clean install
mvn spring-boot:run
```

✅ Backend runs on `http://localhost:8080/api`

### Frontend Setup (2 minutes)

**In a new terminal:**
```bash
cd frontend
npm install
npm run dev
```

✅ Frontend runs on `http://localhost:5173`

### You're Done! 🎉

1. Open `http://localhost:5173`
2. Register: Email, Password, Name
3. Create a meeting
4. Share the meeting code
5. Join and start meeting!

---

## Common Issues Quick Fixes

### MySQL Connection Error
```bash
# Check if MySQL is running
mysql -u root -p -e "SELECT 1"

# If failed, restart MySQL
# Windows: Services > MySQL → Restart
# Mac: brew services restart mysql
```

### Port Already in Use
```bash
# Frontend on different port:
npm run dev -- --port 5174

# Backend on different port:
# Edit backend/src/main/resources/application.properties
# Change: server.port=9000
```

### npm install Fails
```bash
rm -rf node_modules package-lock.json
npm install
```

### Maven Build Fails
```bash
mvn clean install -DskipTests
```

---

## Test the Application

### 1. Register User
```bash
# Navigate to http://localhost:5173
# Click "Sign Up"
# Enter: email@test.com, password123, John Doe
```

### 2. Create Meeting
```bash
# Click "+ New Meeting"
# Title: Team Standup
# Scheduled Time: Tomorrow 10:00 AM
# Click "Create Meeting"
```

### 3. Join Meeting  
```bash
# Click on your meeting
# Click "Join Meeting"
# Your meeting room opens!
```

---

## Database Credentials

| Setting | Value |
|---------|-------|
| Host | localhost |
| Port | 3306 |
| Database | meeting_app_db |
| Username | root |
| Password | wesly8143 |

---

## File Structure

```
meeting-application/
├── backend/
│   ├── src/main/java/com/meetingapp/
│   │   ├── entity/       (User, Meeting, Participant)
│   │   ├── controller/   (REST endpoints)
│   │   ├── service/      (Business logic)
│   │   ├── repository/   (Database access)
│   │   └── MeetingApplicationMain.java
│   ├── pom.xml
│   └── application.properties
│
├── frontend/
│   ├── src/
│   │   ├── pages/        (Login, Dashboard, MeetingRoom)
│   │   ├── components/   (MeetingCard, Modal)
│   │   ├── api/          (apiClient)
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
│
└── README.md

```

---

For detailed setup, see [README.md](README.md)
