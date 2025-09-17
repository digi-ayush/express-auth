const express = require("express");
const session = require("express-session");
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const path = require("path");
const User = require("./models/User");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/login_demo";

// Connect to MongoDB
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log("Connected to MongoDB"))
  .catch(err => console.error("MongoDB connection error:", err));

// View engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(session({
    secret: "change_this_secret_in_production",
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 1000 * 60 * 60 }
}));

function checkAuth(req, res, next) {
    if (req.session && req.session.user) return next();
    return res.redirect("/login");
}

app.get("/", (req, res) => {
    res.render("home", { title: "Home", user: req.session.user });
});

app.get("/about", (req, res) => {
    res.render("about", { title: "About", user: req.session.user });
});

app.get("/service", checkAuth, (req, res) => {
    res.render("service", { title: "Service", user: req.session.user });
});

// Register
app.get("/register", (req, res) => {
    res.render("register", { title: "Register", error: null });
});

app.post("/register", async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.render("register", { title: "Register", error: "All fields required" });
        }
        const exists = await User.findOne({ username });
        if (exists) {
            return res.render("register", { title: "Register", error: "Username already taken" });
        }
        await User.create({ username, password });
        return res.redirect("/login");
    } catch (err) {
        console.error(err);
        return res.render("register", { title: "Register", error: "Server error" });
    }
});

// Login
app.get("/login", (req, res) => {
    if (req.session.user) return res.redirect("/service");
    res.render("login", { title: "Login", error: null });
});

app.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });
        if (!user) {
            return res.render("login", { title: "Login", error: "Invalid username or password" });
        }
        const valid = await user.comparePassword(password);
        if (!valid) {
            return res.render("login", { title: "Login", error: "Invalid username or password" });
        }
        req.session.user = user.username;
        return res.redirect("/service");
    } catch (err) {
        console.error(err);
        return res.render("login", { title: "Login", error: "Server error" });
    }
});

app.get("/logout", (req, res) => {
    req.session.destroy(() => res.redirect("/"));
});

// 404
app.use((req, res) => res.status(404).send("404 - Not Found"));

app.listen(PORT, () => console.log(`Server running: http://localhost:${PORT}`));
