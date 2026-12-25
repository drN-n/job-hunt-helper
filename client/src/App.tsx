import { useEffect, useState } from "react";
import { getHealth } from "./lib/api";

export default function App() {
  const [message, setMessage] = useState("Checking the server...");

  useEffect(() => {
    getHealth()
      .then((data) => setMessage(`Server status: ${data.status} (${data.app})`))
      .catch(() => setMessage("Cannot reach the server"));
  }, []);

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Job Hunt Helper</h1>
      <p className="mt-2">{message}</p>
    </main>
  );
}