const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzyyvoq37HuWDJ_ntyYeIbpgfn7trCrO9sGBPxiQzqwxZlcyXHBoW_R_H463VLLLzp13w/exec";

const allowed = {
  rating: ["Excellent", "Good", "Fair", "Poor"],
  expectations: ["Yes", "Partially", "No"],
  recommend: ["Yes", "No", "Maybe"],
  revisit: ["Yes", "No", "Maybe"]
};

const sections = {
  welcome: ["Warm welcome and reception", "Staff friendliness and courtesy", "Check-in and check-out process", "Staff responsiveness", "Professionalism of staff"],
  food: ["Food quality and taste", "Food presentation", "Menu variety", "Timeliness of service", "Restaurant cleanliness", "Staff courtesy"],
  rooms: ["Room cleanliness", "Bed comfort and linen", "Bathroom cleanliness", "Room facilities and amenities", "Housekeeping services", "Overall room comfort"],
  conference: ["Conference room setup", "Cleanliness of conference room", "Audio-visual equipment", "Internet connectivity", "Conference refreshments and meals", "Staff support and coordination"]
};

function validate(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "Invalid submission.";
  if (data.website) return null;
  if (!["Accommodation", "Restaurant", "Conference", "Day visit", "Other"].includes(data.visitType)) return "Please select a valid visit type.";
  if (data.visitType === "Other" && !String(data.visitTypeOther || "").trim()) return "Please tell us what type of visit you had.";
  if (!allowed.rating.includes(data.overallRating)) return "Please provide an overall rating.";

  for (const field of ["expectations", "recommend", "revisit"]) {
    if (!allowed[field].includes(data[field])) return "Please complete the overall experience questions.";
  }

  const limits = { guestName: 120, company: 160, roomNumber: 40, visitTypeOther: 100, comments: 4000 };
  for (const [field, max] of Object.entries(limits)) {
    if (data[field] != null && (typeof data[field] !== "string" || data[field].length > max)) {
      return "One or more text fields are invalid or too long.";
    }
  }

  if (data.visitDate && (
    typeof data.visitDate !== "string" ||
    !/^\\d{4}-\\d{2}-\\d{2}$/.test(data.visitDate) ||
    Number.isNaN(Date.parse(data.visitDate))
  )) return "Please provide a valid visit date.";

  for (const [key, labels] of Object.entries(sections)) {
    const needed = key === "welcome" ||
      (key === "food" && ["Accommodation", "Restaurant"].includes(data.visitType)) ||
      (key === "rooms" && data.visitType === "Accommodation") ||
      (key === "conference" && data.visitType === "Conference");

    if (needed && labels.some(label => !allowed.rating.includes(data.ratings?.[key]?.[label]))) {
      return "Please complete all service ratings.";
    }
  }

  return null;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const data = req.body || {};

    // Quietly accept automated honeypot submissions without forwarding them.
    if (data.website) return res.status(200).json({ ok: true });

    const validationError = validate(data);
    if (validationError) return res.status(400).json({ error: validationError });

    // The browser calls this same-origin Vercel endpoint. Vercel then talks
    // server-to-server to Apps Script, avoiding browser CORS restrictions.
    const upstream = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(data),
      redirect: "follow"
    });

    const responseText = await upstream.text();
    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      console.error("Apps Script returned a non-JSON response:", responseText.slice(0, 500));
      return res.status(502).json({
        error: "The feedback service returned an unexpected response. Please try again."
      });
    }

    if (!upstream.ok || result.ok !== true || result.saved !== true) {
      console.error("Apps Script did not confirm the save:", result);
      return res.status(502).json({
        error: result.error || "Your feedback could not be confirmed as saved. Please try again."
      });
    }

    return res.status(200).json({
      ok: true,
      saved: true,
      emailSent: result.emailSent === true
    });
  } catch (error) {
    console.error("Feedback proxy error:", error);
    return res.status(502).json({
      error: "We could not reach the feedback service. Please try again shortly."
    });
  }
}
