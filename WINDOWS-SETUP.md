# 🪟 Windows Setup Guide

## Complete Step-by-Step Setup for Windows

### Step 1: Install Prerequisites

#### Java 17+ Installation
1. Download from: https://www.oracle.com/java/technologies/javase/jdk17-archive-downloads.html
2. Run installer (.msi)
3. Follow wizard (accept all defaults)
4. **Verify Installation:**
   ```powershell
   java -version
   javac -version
   ```

#### MySQL 8.0+ Installation
1. Download from: https://dev.mysql.com/downloads/mysql/
2. Run installer
3. Choose "Development Default"
4. Continue through wizard
5. Configure MySQL Server (port: 3306)
6. MySQL notarized (password for root)
7. **Keep password as:** `wesly8143`

#### Node.js 16+ Installation
1. Download from: https://nodejs.org/ (LTS version)
2. Run installer
3. Follow defaults
4. **Verify Installation:**
   ```powershell
   node --version
   npm --version
   ```

#### Git Installation (Optional but recommended)
1. Download from: https://git-scm.com/
2. Run installer with default settings

---

### Step 2: Prepare MySQL Database

**Open PowerShell as Administrator:**

```powershell
# Connect to MySQL
mysql -u root -p

# When prompted, enter password: wesly8143
```

**Then paste these commands:**

```sql
CREATE DATABASE IF NOT EXISTS meeting_app_db;
USE meeting_app_db;

-- Verify database created
SHOW DATABASES;

-- Exit
EXIT;
```

---

### Step 3: Backend Setup (Spring Boot)

**Open PowerShell and navigate to project:**

```powershell
# Navigate to backend folder
cd "d:\meeting applicastion\backend"

# Clean and build (first time takes 2-3 minutes)
mvn clean install

# Run the application
mvn spring-boot:run
```

**Expected Output:**
```
...
Started MeetingApplicationMain in X seconds (JVM running for Y)
```

**Backend is now running on:** `http://localhost:8080/api`

✅ **Keep this PowerShell window open!**

---

### Step 4: Frontend Setup (React)

**Open a NEW PowerShell window:**

```powershell
# Navigate to frontend folder
cd "d:\meeting applicastion\frontend"

# Install dependencies (first time takes 1-2 minutes)
npm install

# Start development server
npm run dev
```

**Expected Output:**
```
VITE v5.0.0  ready in X ms
Local:    http://localhost:5173/
```

**Frontend is now running on:** `http://localhost:5173`

✅ **Keep this PowerShell window open!**

---

### Step 5: Verify Everything Works

**Open Browser and navigate to:**
```
http://localhost:5173
```

You should see the **Login Page** ✅

**Test Features:**

1. **Register**
   - Email: test@example.com
   - Password: test123
   - Name: John Doe

2. **Create Meeting**
   - Click "+ New Meeting"
   - Title: Test Meeting
   - Date & Time: Tomorrow at 10:00 AM
   - Click "Create Meeting"

3. **Join Meeting**
   - Click on created meeting
   - Enter your name
   - Click "Join Meeting"

If you see the meeting room interface, **everything works!** 🎉

---

## Terminal Commands Summary

### Backend Terminal
```powershell
cd "d:\meeting applicastion\backend"
mvn clean install    # First time only
mvn spring-boot:run  # Every time you start
```

### Frontend Terminal
```powershell
cd "d:\meeting applicastion\frontend"
npm install          # First time only  
npm run dev          # Every time you start
```

### Build for Production
```powershell
# Backend
cd backend
mvn clean package
# JAR file created at: target/meeting-application-1.0.0.jar

# Frontend
cd ..\frontend
npm run build
# Build files created at: dist/
```

---

## Common Issues & Fixes

### ❌ "mvn is not recognized"
**Solution:**
1. Ensure Maven is installed (comes with Java)
2. Add Maven to PATH:
   - Search: "Environment Variables"
   - Add Maven bin folder to PATH
   - Restart PowerShell
3. Verify: `mvn --version`

### ❌ MySQL Connection Failed
**Solution:**
```powershell
# Start MySQL Service
Start-Service MySQL80  # Adjust version if needed

# Verify connection
mysql -u root -p  # Enter password: wesly8143
```

### ❌ Port 8080 Already in Use
**Solution:**
1. Find process using port:
   ```powershell
   netstat -ano | findstr :8080
   ```
2. Kill the process:
   ```powershell
   taskkill /PID [PID_NUMBER] /F
   ```
3. Or change backend port in:
   `backend/src/main/resources/application.properties`
   Change: `server.port=8080` to `server.port=9000`

### ❌ Port 5173 Already in Use
**Solution:**
```powershell
cd frontend
npm run dev -- --port 5174
```

### ❌ npm install Takes Too Long
**Solution:**
```powershell
npm install --legacy-peer-deps
```

### ❌ "Node modules not found"
**Solution:**
```powershell
cd frontend
rm -r node_modules
rm package-lock.json
npm install
```

---

## Database Management

### Access MySQL
```powershell
# Connect to database
mysql -u root -p meeting_app_db

# Show all tables
SHOW TABLES;

# Check users
SELECT * FROM users;

# Check meetings
SELECT * FROM meetings;

# Exit
EXIT;
```

### Reset Database
```powershell
mysql -u root -p

DROP DATABASE meeting_app_db;
CREATE DATABASE meeting_app_db;
EXIT;
```

---

## Development Workflow

### Daily Startup (3 steps to remember)

1. **Start MySQL**
   ```powershell
   # Usually auto-starts with Windows, but if not:
   Start-Service MySQL80
   ```

2. **Start Backend (Terminal 1)**
   ```powershell
   cd "d:\meeting applicastion\backend"
   mvn spring-boot:run
   # Wait for "Started" message
   ```

3. **Start Frontend (Terminal 2)**
   ```powershell
   cd "d:\meeting applicastion\frontend"
   npm run dev
   # Wait for "Local: http://localhost:5173/"
   ```

4. **Open Browser**
   ```
   http://localhost:5173
   ```

---

## Performance Optimization

### Faster Build Times
```powershell
# Backend parallel builds
mvn clean install -T 1C

# Skip tests during development
mvn spring-boot:run -DskipTests
```

### Frontend Hot Reload
Changes to React files automatically refresh the browser (already enabled with Vite)

---

## Visual Studio Code Integration (Optional)

### Install Extensions
1. Java Extension Pack
2. Spring Boot Extension Pack
3. REST Client
4. Thunder Client (for API testing)

### Debug Backend
1. Create `.vscode/launch.json`
2. Add Spring Boot debugger configuration
3. Press F5 to start debugging

---

## Asking for Help

If something doesn't work:

1. **Check logs in PowerShell windows**
   - Backend errors show in backend terminal
   - Frontend errors show in frontend terminal
   - Browser console (F12) shows frontend issues

2. **Verify services running:**
   ```powershell
   # MySQL running?
   tasklist | findstr mysql

   # Ports in use?
   netstat -ano | findstr :8080
   netstat -ano | findstr :5173
   netstat -ano | findstr :3306
   ```

3. **Test API directly:**
   ```powershell
   $headers = @{
       "Content-Type" = "application/json"
   }
   Invoke-WebRequest -Uri "http://localhost:8080/api/meetings" `
       -Method GET -Headers $headers
   ```

---

## Next Steps

After setup works:

1. **Create test data** - Make a few meetings
2. **Explore UI** - Check all features
3. **Read API docs** - See README.md for endpoints
4. **Join meetings** - Test meeting functionality
5. **Customize** - Modify colors in tailwind.config.js

---

**Happy coding! 🚀**
