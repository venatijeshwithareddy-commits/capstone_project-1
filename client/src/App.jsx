

function App() {
  return (
    <div style={{ textAlign: "center", marginTop: "50px" }}>
      <h1 style={{ color: "green" }}>💊 Medicine Reminder App</h1>

      <h2>Add Your Medicine</h2>

      <form>
        <input type="text" placeholder="Medicine Name" />
        <br /><br />

        <input type="text" placeholder="Dosage" />
        <br /><br />

        <input type="date" />
        <br /><br />

        <input type="time" />
        <br /><br />

        <button type="submit">Add Medicine</button>
      </form>
    </div>
  );
}

export default App;
