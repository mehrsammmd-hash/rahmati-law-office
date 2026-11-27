const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));

app.use("/api/", rateLimit({
  windowMs: 60000,
  limit: 20
}));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/api/chat", async (req, res) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
    const message = req.body?.message;

    if (!apiKey) {
      return res.status(500).json({
        error: "کلید هوش مصنوعی ثبت نشده است."
      });
    }

    if (!message) {
      return res.status(400).json({
        error: "پیام خالی است."
      });
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content: "تو دستیار حقوقی فارسی زبان یک دفتر وکالت در ایران هستی. دقیق، مؤدب و مستند پاسخ بده. هیچ ماده قانونی یا رأی قضایی را جعل نکن."
            },
            {
              role: "user",
              content: message
            }
          ],
          temperature: 0.4,
          max_tokens: 1200
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "خطا در ارتباط با هوش مصنوعی"
      });
    }

    return res.json({
      reply: data.choices?.[0]?.message?.content || "پاسخی دریافت نشد."
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "خطای سرور"
    });
  }
});

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
