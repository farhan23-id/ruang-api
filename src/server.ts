import { env } from "./config/env.js";
import { app } from "./app.js";

console.log(env.CORS_ORIGINS);

app.listen(env.PORT, () => {
  console.log(`ruang-api berjalan di http://localhost:${env.PORT}`);
});
