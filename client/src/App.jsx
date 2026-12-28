
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [page, setPage] = useState("login");
  const [isRegister, setIsRegister] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");

  const [medicines, setMedicines] = useState([]);
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Common API request function
  async function apiRequest(endpoint, method = "GET", body = null) {
    const response = await fetch(`${API}${endpoint}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || "Something went wrong");
    }

    return data;
  }

  // Login or register
  async function handleAuth(e) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";

      const body = isRegister
  ? { name: username, email, password }
  : { email, password };

      const data = await apiRequest(endpoint, "POST", body);

      if (isRegister) {
        setMessage("Registration successful! Please login.");
        setIsRegister(false);
      } else {
        const receivedToken =
          data.token || data.accessToken || data.data?.token;

        if (!receivedToken) {
          throw new Error("Login succeeded, but the server did not return a token.");
        }

        localStorage.setItem("token", receivedToken);
        setToken(receivedToken);
        setPage("dashboard");
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Load medicines from backend
  async function loadMedicines() {
    try {
      const data = await apiRequest("/medicines");
      const list = Array.isArray(data)
        ? data
        : data.medicines || data.data?.medicines || data.data || [];

      setMedicines(Array.isArray(list) ? list : []);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    if (token) {
      setPage("dashboard");
      loadMedicines();
    }
  }, [token]);

  // Add or update medicine
  async function handleMedicineSubmit(e) {
    e.preventDefault();
    setMessage("");

    const medicineData = {
  medicineName: name,
  dosage: dosage,
  date: date,
  time: time
};
    try {
      if (editingId) {
        await apiRequest(`/medicines/${editingId}`, "PUT", medicineData);
        setMessage("Medicine updated successfully!");
      } else {
        await apiRequest("/medicines", "POST", medicineData);
        setMessage("Medicine added successfully!");
      }

      clearForm();
      loadMedicines();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function clearForm() {
    setName("");
    setDosage("");
    setDate("");
    setTime("");
    setEditingId(null);
  }

  // Fill the form when Edit is clicked
  function editMedicine(medicine) {
    setEditingId(medicine._id || medicine.id);
    setName(medicine.name || medicine.medicineName || "");
    setDosage(medicine.dosage || "");
    setDate(medicine.date ? String(medicine.date).slice(0, 10) : "");
    setTime(medicine.time || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Mark medicine as taken
  async function markTaken(id) {
    try {
      await apiRequest(`/medicines/${id}/taken`, "PATCH", {});
      setMessage("Medicine marked as taken!");
      loadMedicines();
    } catch (error) {
      setMessage(error.message);
    }
  }

  // Delete medicine
  async function deleteMedicine(id) {
    if (!window.confirm("Are you sure you want to delete this medicine?")) {
      return;
    }

    try {
      await apiRequest(`/medicines/${id}`, "DELETE");
      setMessage("Medicine deleted successfully!");
      loadMedicines();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setMedicines([]);
    setPage("login");
    setMessage("");
  }

  const pending = medicines.filter(
    (medicine) => medicine.status?.toLowerCase() !== "taken"
  ).length;

  const taken = medicines.length - pending;

  // Login and Register screen
  if (!token || page !== "dashboard") {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="logo">💊</div>
          <h1>Medicine Reminder</h1>
          <p className="subtitle">
            Manage your medicines and never miss a dose.
          </p>

          <h2>{isRegister ? "Create Account" : "Welcome Back"}</h2>

          <form onSubmit={handleAuth}>
            {isRegister && (
              <input
                type="text"
                placeholder="Your Name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            )}

            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button className="primary-button" disabled={loading}>
              {loading
                ? "Please wait..."
                : isRegister
                ? "Register"
                : "Login"}
            </button>
          </form>

          {message && <p className="message">{message}</p>}

          <p className="switch-text">
            {isRegister
              ? "Already have an account?"
              : "Don't have an account?"}{" "}
            <button
              className="link-button"
              onClick={() => {
                setIsRegister(!isRegister);
                setMessage("");
              }}
            >
              {isRegister ? "Login" : "Register"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // Main dashboard
  return (
    <div className="app">
      <header className="topbar">
        <h1>💊 Medicine Reminder</h1>
        <button className="logout-button" onClick={logout}>
          Logout
        </button>
      </header>

      <main className="dashboard">
        <div className="welcome">
          <div>
            <h2>My Dashboard</h2>
            <p>Keep track of your daily medicines.</p>
          </div>
          <button className="refresh-button" onClick={loadMedicines}>
            ↻ Refresh
          </button>
        </div>

        {message && <div className="message dashboard-message">{message}</div>}

        <section className="stats">
          <div className="stat-card total">
            <span>Total Medicines</span>
            <strong>{medicines.length}</strong>
          </div>

          <div className="stat-card pending">
            <span>Pending</span>
            <strong>{pending}</strong>
          </div>

          <div className="stat-card taken">
            <span>Taken</span>
            <strong>{taken}</strong>
          </div>
        </section>

        <section className="panel">
          <h2>{editingId ? "Edit Medicine" : "Add Your Medicine"}</h2>

          <form className="medicine-form" onSubmit={handleMedicineSubmit}>
            <input
              type="text"
              placeholder="Medicine Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <input
              type="text"
              placeholder="Dosage (e.g. 500 mg)"
              value={dosage}
              onChange={(e) => setDosage(e.target.value)}
              required
            />

            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />

            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />

            <button className="primary-button" type="submit">
              {editingId ? "Update Medicine" : "+ Add Medicine"}
            </button>

            {editingId && (
              <button
                className="cancel-button"
                type="button"
                onClick={clearForm}
              >
                Cancel
              </button>
            )}
          </form>
        </section>

        <section className="panel">
          <div className="section-heading">
            <h2>My Medicines</h2>
            <span>{medicines.length} records</span>
          </div>

          {medicines.length === 0 ? (
            <div className="empty-state">
              <div>💊</div>
              <h3>No medicines added yet</h3>
              <p>Add your first medicine using the form above.</p>
            </div>
          ) : (
            <div className="medicine-list">
              {medicines.map((medicine) => {
                const id = medicine._id || medicine.id;
                const isTaken =
                  medicine.status?.toLowerCase() === "taken";

                return (
                  <div className="medicine-item" key={id}>
                    <div className="medicine-info">
                      <h3>{medicine.name || medicine.medicineName}</h3>
                      <p>Dosage: {medicine.dosage}</p>
                      <p>Date: {medicine.date ? String(medicine.date).slice(0, 10) : "—"}</p>
                      <p>Time: {medicine.time || "—"}</p>
                      <span className={isTaken ? "status taken-status" : "status pending-status"}>
                        {medicine.status || "Pending"}
                      </span>
                    </div>

                    <div className="medicine-actions">
                      <button
                        className="edit-button"
                        onClick={() => editMedicine(medicine)}
                      >
                        Edit
                      </button>

                      <button
                        className="taken-button"
                        onClick={() => markTaken(id)}
                        disabled={isTaken}
                      >
                        Mark as Taken
                      </button>

                      <button
                        className="delete-button"
                        onClick={() => deleteMedicine(id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        Medicine Reminder App | Take care of your health ❤️
      </footer>
    </div>
  );
}

export default App;
