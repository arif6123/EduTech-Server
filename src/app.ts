import express, { Request, Response } from "express";
import { router } from "./app/routes";
import cors from "cors";
import cookieParser from "cookie-parser";
import { globalErrorHandler } from "./app/middlewares/globalErrorHandler";
import { notFound } from "./app/middlewares/notFound";

const app = express();

// app.set("trust proxy", 1);

app.use(cookieParser());

// Parse incoming JSON and preserve raw request buffer for Stripe Webhook signature check
app.use(
  express.json({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.set("trust proxy", 1);

app.use(
  cors({
    origin: [
      "https://edu-mart-client.vercel.app",
      "https://edu-tech-client-seven.vercel.app",
      "http://localhost:3000",
      "http://localhost:5173",
    ],
    credentials: true,
  })
);

// ---------- for react --------
// app.use(cors({
//     origin: "http://localhost:5173",
//     credentials: true
// }))
// app.use(cors({
//     origin: "https://edu-tech-client-one.vercel.app",
//     credentials: true
// }))
app.use("/api", router);
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    message: "Welcome to EduTech",
  });
});

app.use(globalErrorHandler);
app.use(notFound);

export default app;