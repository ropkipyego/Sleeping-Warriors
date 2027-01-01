const recipients = ["info@sleepingwarriorcamp.com", "patrick@sleepingwarriorcamp.com"];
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
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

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
    if (data[field] != null && (typeof data[field] !== "string" || data[field].length > max)) return "One or more text fields are invalid or too long.";
  }
  if (data.visitDate) {
    if (typeof data.visitDate !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(data.visitDate) || Number.isNaN(Date.parse(data.visitDate))) return "Please provide a valid visit date.";
  }
  for (const [key, labels] of Object.entries(sections)) {
    const needed = key === "welcome" ||
      (key === "food" && ["Accommodation", "Restaurant"].includes(data.visitType)) ||
      (key === "rooms" && data.visitType === "Accommodation") ||
      (key === "conference" && data.visitType === "Conference");
    if (needed && labels.some(label => !allowed.rating.includes(data.ratings?.[key]?.[label]))) return "Please complete all service ratings.";
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  try {
    const data = req.body || {};
    if (data.website) return res.status(200).json({ ok: true });
    const error = validate(data);
    if (error) return res.status(400).json({ error });
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    if (!apiKey || !from) return res.status(503).json({ error: "Feedback delivery is not configured yet. Please try again later." });

    const details = [
      ["Guest", data.guestName || "Anonymous"],
      ["Company", data.company || "Not provided"],
      ["Visit date", data.visitDate || "Not provided"],
      ["Room", data.roomNumber || "Not provided"],
      ["Visit type", data.visitType + (data.visitTypeOther ? " — " + data.visitTypeOther : "")],
      ["Overall experience", data.overallRating],
      ["Expectations met", data.expectations],
      ["Would recommend", data.recommend],
      ["Would return", data.revisit]
    ];
    const detailRows = details.map(([k, v]) => `<tr><th style="padding:9px 12px;text-align:left;border-bottom:1px solid #e9e5dc;color:#766f64;font-size:12px;font-weight:500">${esc(k)}</th><td style="padding:9px 12px;border-bottom:1px solid #e9e5dc;font-size:13px">${esc(v)}</td></tr>`).join("");
    const ratingHtml = Object.entries(data.ratings || {}).map(([section, values]) =>
      `<h3 style="font-family:Georgia,serif;font-weight:normal;color:#8a251c;margin:24px 0 8px">${esc(section)}</h3><table style="width:100%;border-collapse:collapse">${Object.entries(values).map(([k, v]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e9e5dc;font-size:12px">${esc(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e9e5dc;font-size:12px;font-weight:bold">${esc(v)}</td></tr>`).join("")}</table>`
    ).join("");
    const plainRatings = Object.entries(data.ratings || {}).map(([section, values]) =>
      section.toUpperCase() + "\\n" + Object.entries(values).map(([k, v]) => `- ${k}: ${v}`).join("\\n")
    ).join("\\n\\n");
    const html = `<div style="max-width:680px;margin:auto;padding:24px;font-family:Arial,sans-serif;color:#20231f"><p style="color:#8a251c;letter-spacing:2px;font-size:10px">THE SLEEPING WARRIOR CAMP</p><h1 style="font:normal 30px Georgia,serif">New guest feedback received</h1><p style="color:#6c6a63;font-size:13px">A guest has submitted the digital feedback form.</p><table style="width:100%;border-collapse:collapse">${detailRows}</table><h2 style="font:normal 22px Georgia,serif;margin-top:28px">Service ratings</h2>${ratingHtml}<h2 style="font:normal 22px Georgia,serif;margin-top:28px">Comments & suggestions</h2><p style="white-space:pre-wrap;font-size:13px;line-height:1.7">${esc(data.comments || "No additional comments.")}</p><p style="font-size:10px;color:#8c887f;margin-top:32px">Submitted ${new Date().toISOString()}</p></div>`;
    const textBody = [
      "THE SLEEPING WARRIOR CAMP — NEW GUEST FEEDBACK",
      ...details.map(([k, v]) => `${k}: ${v}`),
      "",
      "SERVICE RATINGS",
      plainRatings || "No service ratings supplied.",
      "",
      "COMMENTS & SUGGESTIONS",
      data.comments || "No additional comments."
    ].join("\\n");
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: recipients,
        subject: `Guest feedback · ${data.visitType} · ${data.overallRating}`,
        html,
        text: textBody
      })
    });
    if (!result.ok) {
      console.error("Resend rejected feedback email", await result.text());
      return res.status(502).json({ error: "Your feedback could not be delivered right now. Please try again shortly." });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Feedback endpoint error", error);
    return res.status(500).json({ error: "Something went wrong while sending your feedback." });
  }
}
