const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');
const app = express();
const port = 3000;

// 1. Setup & Middleware
app.set('view engine', 'ejs'); // Using EJS for the Lecturer Dashboard
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));

// 2. Database Connection (Update password with yours)
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '@0311290248088MKp', 
    database: 'uni_portal'
});

// 3. Page Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/lecturers', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'lecturers.html'));
});

// 4. API for Lecturer Data (Used by the lecturers page)
app.get('/api/lecturers', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM lecturers');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Submit Application (Student Pitch)
app.post('/submit-interest', async (req, res) => {
    const { lecturer_id, student_name, student_email, topic_title, topic_description } = req.body;
    
    // Strict Backend Word Count Check
    const words = topic_description.trim().split(/\s+/).filter(w => w.length > 0);
    if (words.length > 500) {
        return res.status(400).send("Error: Topic description exceeds 500 words.");
    }

    try {
        await db.execute(
            'INSERT INTO applications (lecturer_id, student_name, student_email, topic_title, topic_description) VALUES (?, ?, ?, ?, ?)',
            [lecturer_id, student_name, student_email, topic_title, topic_description]
        );
        // Increment the public interest counter
        await db.execute('UPDATE lecturers SET interested_count = interested_count + 1 WHERE id = ?', [lecturer_id]);
        
        res.send('<script>alert("Application sent successfully!"); window.location.href="/lecturers";</script>');
    } catch (err) {
        res.status(500).send("Database error: " + err.message);
    }
});

// 6. Lecturer Dashboard (Reviewing stats and topics)
app.get('/dashboard/:id', async (req, res) => {
    try {
        const [lecturer] = await db.query('SELECT * FROM lecturers WHERE id = ?', [req.params.id]);
        const [apps] = await db.query('SELECT * FROM applications WHERE lecturer_id = ?', [req.params.id]);
        
        if (lecturer.length === 0) return res.status(404).send("Lecturer not found");

        res.render('dashboard', { lecturer: lecturer[0], applications: apps });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// 7. Start the Machine
app.listen(port, () => {
    console.log(`\n🚀 Server is running!`);
    console.log(`🔗 Welcome Page: http://localhost:${port}`);
    console.log(`🔗 Lecturer List: http://localhost:${port}/lecturers\n`);
});

// Show Login Page
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

// Handle Login Form Submission
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // Look for the lecturer by email AND password
        const [rows] = await db.query(
            'SELECT id FROM lecturers WHERE email = ? AND password = ?', 
            [email, password]
        );

        if (rows.length > 0) {
            // Success! Redirect to their specific dashboard ID
            res.redirect(`/dashboard/${rows[0].id}`);
        } else {
            // Failure
            res.send('<script>alert("Invalid Email or Password"); window.location.href="/login";</script>');
        }
    } catch (err) {
        res.status(500).send("Login error: " + err.message);
    }
});

// Route to Confirm a Student
app.post('/confirm-application', async (req, res) => {
    const { appId, lecturerId } = req.body;
    try {
        // 1. Update application status
        await db.execute('UPDATE applications SET status = "confirmed" WHERE id = ?', [appId]);
        
        // 2. Update lecturer stats: increment confirmed, decrement interested (optional logic)
        await db.execute('UPDATE lecturers SET confirmed_count = confirmed_count + 1 WHERE id = ?', [lecturerId]);
        
        res.redirect(`/dashboard/${lecturerId}`);
    } catch (err) {
        res.status(500).send("Error updating status: " + err.message);
    }
});

// Logout Route
app.get('/logout', (req, res) => {
    // If you add express-session later, you'd do req.session.destroy() here.
    res.redirect('/login'); 
});

// ... [Your existing routes] ...

// Route to Decline/Remove a Student Application
app.post('/decline-application', async (req, res) => {
    const { appId, lecturerId } = req.body;
    try {
        // 1. Delete the application
        await db.execute('DELETE FROM applications WHERE id = ?', [appId]);
        
        // 2. Decrement interested count (returning the spot to the pool)
        await db.execute('UPDATE lecturers SET interested_count = GREATEST(0, interested_count - 1) WHERE id = ?', [lecturerId]);
        
        res.redirect(`/dashboard/${lecturerId}`);
    } catch (err) {
        res.status(500).send("Error declining application: " + err.message);
    }
});


app.post('/submit-feedback', async (req, res) => {
    const { appId, lecturerId, feedbackText } = req.body;
    try {
        await db.execute('UPDATE applications SET feedback = ? WHERE id = ?', [feedbackText, appId]);
        res.redirect(`/dashboard/${lecturerId}`);
    } catch (err) {
        res.status(500).send("Error saving feedback: " + err.message);
    }
});