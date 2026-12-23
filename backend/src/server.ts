import { createApp } from "./app.js";
import { readConfig } from "./config/env.js";
const config = readConfig();
if (!config.supabaseUrl || !config.supabaseKey) console.warn("Supabase not configured: health endpoint works, upstream routes return 503.");
createApp(config).listen(config.port, () => console.log("Consult backend listening on http://localhost:" + config.port));
