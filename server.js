import express from "express";

const app = express();
app.use(express.json());

// Serve your static website from the /public folder
app.use(express.static("public"));

// TaxJar proxy endpoint (keeps your API token secret)
app.post("/api/tax", async (req, res) => {
  try {
    const {
      subtotal,
      shipping,
      to_country,
      to_state,
      to_city,
      to_zip,
      to_street
    } = req.body || {};

    // Basic validation
    if (typeof subtotal !== "number" || !to_country || !to_state || !to_zip) {
      return res.status(400).json({ error: "Missing or invalid fields" });
    }

    const TAXJAR_TOKEN = process.env.TAXJAR_TOKEN;
    if (!TAXJAR_TOKEN) {
      return res.status(500).json({ error: "Missing TAXJAR_TOKEN environment variable" });
    }

    const payload = {
      amount: subtotal,
      shipping: typeof shipping === "number" ? shipping : 0,
      to_country,
      to_state,
      to_city,
      to_zip,
      to_street
    };

    const tjRes = await fetch("https://api.taxjar.com/v2/taxes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Token token="${TAXJAR_TOKEN}"`
      },
      body: JSON.stringify(payload)
    });

    const json = await tjRes.json();
    if (!tjRes.ok) {
      return res.status(tjRes.status).json({ error: "TaxJar error", details: json });
    }

    const taxToCollect = json?.tax?.amount_to_collect ?? 0;
    return res.json({ tax: taxToCollect });
  } catch (err) {
    console.error("Tax API error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`✅ Server running at http://localhost:${port}`);
});
