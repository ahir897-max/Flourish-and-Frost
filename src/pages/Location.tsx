export default function Location() {
  const hours = [
    { day: "Monday", time: "10:00 AM – 10:00 PM" },
    { day: "Tuesday", time: "10:00 AM – 10:00 PM" },
    { day: "Wednesday", time: "10:00 AM – 10:00 PM" },
    { day: "Thursday", time: "10:00 AM – 10:00 PM" },
    { day: "Friday", time: "10:00 AM – 10:00 PM" },
    { day: "Saturday", time: "10:00 AM – 10:00 PM" },
    { day: "Sunday", time: "10:00 AM – 10:00 PM" },
  ];

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });

  return (
    <div>
      {/* Header */}
      <section
        className="py-16 px-6 text-center"
        style={{ background: "linear-gradient(160deg, rgba(255,211,228,0.65) 0%, rgba(255,241,225,0.4) 80%)" }}
      >
        <h1
          className="text-5xl md:text-7xl font-bold mb-3"
          style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}
        >
          Find Us
        </h1>
        <p className="text-lg" style={{ color: "#7A5568" }}>
          Come say hello — Mochi might be supervising today 🐾
        </p>
      </section>

      <div className="max-w-4xl mx-auto px-6 py-12 flex flex-col gap-10">
        {/* Embedded map */}
        <div className="w-full rounded-3xl overflow-hidden shadow-md" style={{ border: "3px solid #D6336C", height: "320px" }}>
          <iframe
            title="Flourish & Frost location"
            src="https://maps.google.com/maps?q=40+Dolkhola+Road+Khulna+Bangladesh&output=embed&z=16"
            width="100%"
            height="100%"
            style={{ border: 0, display: "block" }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>


        {/* Address */}
        <div className="rounded-3xl p-8 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
          <h2 className="text-2xl font-bold mb-4" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
            📍 Our Address
          </h2>
          <p className="font-semibold mb-1" style={{ color: "#4A2E3B" }}>Flourish & Frost Home Bakery</p>
          <p style={{ color: "#7A5568" }}>40, Dolkhola Road</p>
          <p style={{ color: "#7A5568" }}>Khulna</p>
          <p style={{ color: "#7A5568" }}>Bangladesh</p>
          <div className="mt-4 pt-4 flex flex-col gap-1.5" style={{ borderTop: "1.5px solid #FFD3E4" }}>
            <p className="text-sm" style={{ color: "#7A5568" }}>📞 01923820214</p>
            <p className="text-sm" style={{ color: "#7A5568" }}>✉️ hello@flourishandfrost.com</p>
            <a
              href="https://www.facebook.com/profile.php?id=61557374674152"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-1 text-sm font-semibold transition-opacity hover:opacity-80"
              style={{ color: "#1877F2" }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#1877F2" xmlns="http://www.w3.org/2000/svg">
                <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.791-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>
              </svg>
              Flourish & Frost on Facebook
            </a>
          </div>
          <button
            onClick={() => window.open("https://maps.app.goo.gl/ELQbQD1TVUuxRiov8", "_blank")}
            className="mt-5 w-full py-3 rounded-2xl font-bold transition-all hover:scale-105 active:scale-95"
            style={{ background: "#D6336C", color: "#fff", fontFamily: "'Fredoka', sans-serif" }}
          >
            Get Directions →
          </button>
        </div>

        {/* Hours table */}
        <div className="rounded-3xl p-8 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
          <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
            🕐 Opening Hours
          </h2>
          <div className="flex flex-col gap-1">
            {hours.map((row) => {
              const isToday = row.day === today;
              return (
                <div
                  key={row.day}
                  className="flex justify-between items-center px-4 py-3 rounded-2xl"
                  style={{
                    background: isToday ? "#FFD3E4" : "transparent",
                    fontWeight: isToday ? 700 : 500,
                  }}
                >
                  <span style={{ color: "#4A2E3B" }}>{row.day} {isToday && "← today"}</span>
                  <span style={{ color: row.time === "Closed" ? "#D6336C" : "#4A2E3B" }}>
                    {row.time}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
