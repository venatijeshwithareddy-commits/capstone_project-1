
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

// =====================================
// 1. CONFIGURATION
// =====================================

const PORT = 6000;

// MongoDB Atlas connection details
const MONGO_URI =
    "mongodb+srv://venatijeshwithareddy_db_user:1jlhKY5EfwbZe92i@cluster0.q3vf320.mongodb.net/MedicineReminderApp?retryWrites=true&w=majority";

// Create your own long, random secret.
const JWT_SECRET = "change_this_to_a_long_random_secret";

// =====================================
// 2. MIDDLEWARE
// =====================================

app.use(cors({
    origin: "http://localhost:3000",
    credentials: true
}));

app.use(express.json());

// =====================================
// 3. USER SCHEMA AND MODEL
// =====================================

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", userSchema);

// =====================================
// 4. MEDICINE SCHEMA AND MODEL
// =====================================

const medicineSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        medicineName: {
            type: String,
            required: true,
            trim: true
        },

        dosage: {
            type: String,
            required: true
        },

        date: {
            type: String,
            required: true
        },

        time: {
            type: String,
            required: true
        },

        notes: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: ["Pending", "Taken"],
            default: "Pending"
        }
    },
    {
        timestamps: true
    }
);

const Medicine = mongoose.model("Medicine", medicineSchema);

// =====================================
// 5. AUTHENTICATION MIDDLEWARE
// =====================================

const authenticateToken = (req, res, next) => {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Please login first."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);

        req.userId = decoded.userId;

        next();

    } catch (error) {
        return res.status(403).json({
            message: "Invalid or expired token."
        });
    }
};

// =====================================
// 6. HOME ROUTE
// =====================================

app.get("/", (req, res) => {
    res.send("Medicine Reminder App Backend is Running!");
});

// =====================================
// 7. USER REGISTRATION
// =====================================

app.post("/api/auth/register", async (req, res) => {

    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill in all fields."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters."
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name,
            email: normalizedEmail,
            password: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            message: "Registration successful!"
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            message: "Registration failed."
        });
    }
});

// =====================================
// 8. USER LOGIN
// =====================================

app.post("/api/auth/login", async (req, res) => {

    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password."
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed."
        });
    }
});

// =====================================
// 9. ADD MEDICINE
// =====================================

app.post("/api/medicines", authenticateToken, async (req, res) => {

    try {
        const {
            medicineName,
            dosage,
            date,
            time,
            notes
        } = req.body;

        if (!medicineName || !dosage || !date || !time) {
            return res.status(400).json({
                message: "Please fill in all required medicine details."
            });
        }

        const newMedicine = new Medicine({
            user: req.userId,
            medicineName,
            dosage,
            date,
            time,
            notes: notes || ""
        });

        await newMedicine.save();

        res.status(201).json({
            message: "Medicine added successfully!",
            medicine: newMedicine
        });

    } catch (error) {
        console.error("Add medicine error:", error);

        res.status(500).json({
            message: "Unable to add medicine."
        });
    }
});

// =====================================
// 10. VIEW MEDICINES
// =====================================

app.get("/api/medicines", authenticateToken, async (req, res) => {

    try {
        const medicines = await Medicine.find({
            user: req.userId
        }).sort({
            date: 1,
            time: 1
        });

        res.status(200).json({
            message: "Medicines retrieved successfully!",
            medicines
        });

    } catch (error) {
        console.error("View medicines error:", error);

        res.status(500).json({
            message: "Unable to retrieve medicines."
        });
    }
});

// =====================================
// 11. EDIT MEDICINE
// =====================================

app.put("/api/medicines/:id", authenticateToken, async (req, res) => {

    try {
        const {
            medicineName,
            dosage,
            date,
            time,
            notes
        } = req.body;

        const updatedMedicine = await Medicine.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.userId
            },
            {
                medicineName,
                dosage,
                date,
                time,
                notes
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedMedicine) {
            return res.status(404).json({
                message: "Medicine not found."
            });
        }

        res.status(200).json({
            message: "Medicine updated successfully!",
            medicine: updatedMedicine
        });

    } catch (error) {
        console.error("Edit medicine error:", error);

        res.status(500).json({
            message: "Unable to update medicine."
        });
    }
});

// =====================================
// 12. MARK MEDICINE AS TAKEN
// =====================================

app.patch("/api/medicines/:id/taken", authenticateToken, async (req, res) => {

    try {
        const medicine = await Medicine.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.userId
            },
            {
                status: "Taken"
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found."
            });
        }

        res.status(200).json({
            message: "Medicine marked as taken!",
            medicine
        });

    } catch (error) {
        console.error("Medicine status error:", error);

        res.status(500).json({
            message: "Unable to update medicine status."
        });
    }
});

// =====================================
// 13. DELETE MEDICINE
// =====================================

app.delete("/api/medicines/:id", authenticateToken, async (req, res) => {

    try {
        const deletedMedicine = await Medicine.findOneAndDelete({
            _id: req.params.id,
            user: req.userId
        });

        if (!deletedMedicine) {
            return res.status(404).json({
                message: "Medicine not found."
            });
        }

        res.status(200).json({
            message: "Medicine deleted successfully!"
        });

    } catch (error) {
        console.error("Delete medicine error:", error);

        res.status(500).json({
            message: "Unable to delete medicine."
        });
    }
});

// =====================================
// 14. CONNECT MONGODB AND START SERVER
// =====================================

const startServer = async () => {

    try {

        await mongoose.connect(MONGO_URI);

        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`http://localhost:${PORT}`);
        });

    } catch (error) {

        console.error("MongoDB connection failed:", error.message);

        process.exit(1);
    }
};

startServer();
