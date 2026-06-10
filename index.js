const express = require("express");
const bodyParser = require("body-parser");

const app = express();
app.use(bodyParser.json());

// Utility: safely decode URL components
function safeDecode(value) {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

// Utility: re-encode JSON cookie values
function encodeIfJson(value) {
    try {
        const parsed = JSON.parse(value);
        return encodeURIComponent(JSON.stringify(parsed));
    } catch {
        return value;
    }
}

app.post("/decode", (req, res) => {
    try {
        const base64 = req.body.data;
        if (!base64) {
            return res.status(400).json({ error: "Missing Base64 input" });
        }

        // Step 1 — Base64 decode
        const decoded = Buffer.from(base64, "base64").toString("utf8");

        // Step 2 — Parse JSON
        let cookies = JSON.parse(decoded);

        // Step 3 — Clean each cookie for BAS
        const basCookies = cookies.map(c => {
            let v = safeDecode(c.value);
            v = encodeIfJson(v);

            return {
                domain: c.domain,
                expires: c.expirationDate,
                httpOnly: c.httpOnly,
                name: c.name,
                path: c.path,
                sameSite: c.sameSite,
                secure: c.secure,
                session: c.session,
                value: v
            };
        });

        // Step 4 — Build cookie header string
        const headerString = basCookies
            .map(c => `${c.name}=${c.value}`)
            .join("; ");

        return res.json({
            success: true,
            cleaned: basCookies,
            header: headerString
        });

    } catch (err) {
        return res.status(500).json({
            error: "Failed to process input",
            details: err.message
        });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API running on port ${PORT}`));
