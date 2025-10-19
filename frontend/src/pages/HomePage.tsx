import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";

function HomePage() {
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    axiosClient
      .get("/events")
      .then((res) => {
        console.log("✅ Data from API:", res.data);
        setEvents(res.data);
      })
      .catch((err) => {
        console.error("❌ Failed to fetch events:", err);
      });
  }, []);

  return (
    <div style={{ padding: "20px" }}>
      <h1>🎉 Event Management Frontend</h1>
      <h2>Danh sách sự kiện:</h2>
      <ul>
        {events.map((event, index) => (
          <li key={index}>{event.name}</li>
        ))}
      </ul>
    </div>
  );
}

export default HomePage;
