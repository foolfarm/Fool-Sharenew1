import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import express, { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual, createHash } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser, passwordSchema } from "@shared/schema";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import appleSignin from "apple-signin-auth";
import rateLimit from "express-rate-limit";

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Troppi tentativi. Riprova tra 15 minuti." },
  standardHeaders: true,
  legacyHeaders: false,
});

declare module 'express-session' {
  interface SessionData {
    appleOAuthState?: string;
    appleOAuthNonce?: string;
  }
}

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
  const PostgresSessionStore = connectPg(session);
  
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET environment variable is required. Set it before starting the application.");
  }
  
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 7 days
  
  const sessionSettings: session.SessionOptions = {
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    store: new PostgresSessionStore({
      pool,
      tableName: "sessions",
      createTableIfMissing: false,
      ttl: Math.floor(sessionTtl / 1000),
      pruneSessionInterval: 60 * 15,
    }),
    cookie: {
      maxAge: sessionTtl,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
  };

  app.set("trust proxy", 1);
  app.use(express.urlencoded({ extended: true }));
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(
      { usernameField: "email" },
      async (email, password, done) => {
        try {
          const user = await storage.getUserByEmail(email);
          if (!user || !user.password) {
            return done(null, false, { message: "Email o password non validi" });
          }
          const isValid = await comparePasswords(password, user.password);
          if (!isValid) {
            return done(null, false, { message: "Email o password non validi" });
          }
          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    const callbackURL = process.env.GOOGLE_CALLBACK_URL || "/api/auth/google/callback";
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL,
          scope: ["profile", "email"],
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const googleId = profile.id;
            const email = profile.emails?.[0]?.value;
            const firstName = profile.name?.givenName || null;
            const lastName = profile.name?.familyName || null;
            const profileImageUrl = profile.photos?.[0]?.value || null;

            let user = await storage.getUserByGoogleId(googleId);

            if (user) {
              return done(null, user);
            }

            if (email) {
              user = await storage.getUserByEmail(email);
              if (user) {
                const updatedUser = await storage.updateUser(user.id, {
                  googleId,
                  profileImageUrl: user.profileImageUrl || profileImageUrl,
                });
                return done(null, updatedUser || user);
              }
            }

            const newUser = await storage.createUser({
              email: email || null,
              googleId,
              firstName,
              lastName,
              profileImageUrl,
              password: null,
            });
            const welcomeEmail = email || '';
            if (welcomeEmail) {
              import("./sendgrid").then(({ sendWelcomeEmail }) => {
                sendWelcomeEmail(welcomeEmail, firstName || welcomeEmail.split('@')[0]).catch(() => {});
              });
            }
            return done(null, newUser);
          } catch (err) {
            return done(err as Error);
          }
        }
      )
    );
  }

  passport.serializeUser((user, done) => done(null, user.id));
  
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUserById(id);
      done(null, user || null);
    } catch (err) {
      done(err);
    }
  });
}

export function registerAuthRoutes(app: Express) {
  app.post("/api/register", authRateLimit, async (req, res, next) => {
    try {
      const { email, password, firstName, lastName, phone, referralCode, disclaimerAccepted } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email e password sono obbligatori" });
      }

      const passwordResult = passwordSchema.safeParse(password);
      if (!passwordResult.success) {
        return res.status(400).json({ message: passwordResult.error.issues[0]?.message || "Password non valida" });
      }

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email già registrata" });
      }

      const hashedPassword = await hashPassword(password);
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        firstName: firstName || null,
        lastName: lastName || null,
        phone: phone || null,
        ...(disclaimerAccepted ? { disclaimerAcceptedAt: new Date() } : {}),
      });

      if (referralCode) {
        try {
          const referrer = await storage.getUserByReferralCode(referralCode);
          if (referrer && referrer.id !== user.id) {
            await storage.createReferral(referrer.id, user.id);
            const currentMonths = parseInt(referrer.freeMonthsEarned || "0", 10);
            if (currentMonths < 6) {
              await storage.updateUser(referrer.id, {
                freeMonthsEarned: String(currentMonths + 1),
              });
            }
          }
        } catch (refErr) {
          console.error("Referral processing error:", refErr);
        }
      }

      import("./sendgrid").then(({ sendWelcomeEmail }) => {
        sendWelcomeEmail(email, firstName || email.split('@')[0]).catch(() => {});
      });

      req.login(user, (err) => {
        if (err) return next(err);
        const { password: _, ...userWithoutPassword } = user;
        res.status(201).json(userWithoutPassword);
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Errore durante la registrazione" });
    }
  });

  app.post("/api/login", authRateLimit, (req, res, next) => {
    passport.authenticate("local", (err: any, user: SelectUser | false, info: any) => {
      if (err) return next(err);
      if (!user) {
        return res.status(401).json({ message: info?.message || "Login fallito" });
      }
      req.login(user, (err) => {
        if (err) return next(err);
        const { password: _, ...userWithoutPassword } = user;
        res.json(userWithoutPassword);
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.json({ success: true });
    });
  });

  app.post("/api/forgot-password", authRateLimit, async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "Email è obbligatoria" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.json({ success: true });
      }

      const crypto = await import("crypto");
      const bytes = crypto.randomBytes(9);
      const newPassword = bytes.toString("base64url").slice(0, 12) + "a1";
      const hashedPassword = await hashPassword(newPassword);

      const { sendPasswordResetEmail } = await import("./sendgrid");
      const emailSent = await sendPasswordResetEmail(email, newPassword);

      if (!emailSent) {
        return res.status(500).json({ message: "Errore nell'invio dell'email. Riprova più tardi." });
      }

      await storage.updateUser(user.id, { password: hashedPassword });

      res.json({ success: true });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ message: "Errore durante il recupero password" });
    }
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({ message: "Non autenticato" });
    }
    const { password: _, ...userWithoutPassword } = req.user;
    res.json(userWithoutPassword);
  });

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    app.get("/api/auth/google", passport.authenticate("google", {
      scope: ["profile", "email"],
    }));

    app.get("/api/auth/google/callback",
      passport.authenticate("google", { failureRedirect: "/auth?error=google_failed" }),
      (req, res) => {
        res.redirect("/auth?oauth=success");
      }
    );
  }

  app.get("/api/auth/google/available", (_req, res) => {
    res.json({ available: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) });
  });

  app.get("/api/auth/apple/init", (req, res) => {
    if (!process.env.APPLE_CLIENT_ID) {
      return res.status(400).json({ message: "Apple Sign-In non configurato" });
    }
    const state = randomBytes(32).toString("hex");
    const nonce = randomBytes(32).toString("hex");
    req.session.appleOAuthState = state;
    req.session.appleOAuthNonce = nonce;
    req.session.save((err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to initialize Apple auth" });
      }
      res.json({ state, nonce });
    });
  });

  app.post("/api/auth/apple/callback", async (req, res) => {
    try {
      const { id_token, user: userInfo, state } = req.body;

      const savedState = req.session.appleOAuthState;
      const savedNonce = req.session.appleOAuthNonce;

      delete req.session.appleOAuthState;
      delete req.session.appleOAuthNonce;

      if (!state || !savedState || state !== savedState) {
        return res.redirect("/auth?error=apple_failed");
      }

      if (!id_token) {
        return res.redirect("/auth?error=apple_failed");
      }

      const appleClientId = process.env.APPLE_CLIENT_ID;
      if (!appleClientId) {
        return res.redirect("/auth?error=apple_not_configured");
      }

      const hashedNonce = savedNonce
        ? createHash("sha256").update(savedNonce).digest("hex")
        : undefined;

      const payload = await appleSignin.verifyIdToken(id_token, {
        audience: appleClientId,
        ignoreExpiration: false,
        nonce: hashedNonce,
      });

      const appleId = payload.sub;
      const email = payload.email || null;

      let parsedUserInfo: { firstName?: string; lastName?: string } = {};
      if (userInfo) {
        try {
          const parsed = typeof userInfo === "string" ? JSON.parse(userInfo) : userInfo;
          parsedUserInfo = {
            firstName: parsed?.name?.firstName,
            lastName: parsed?.name?.lastName,
          };
        } catch {}
      }

      let user = await storage.getUserByAppleId(appleId);

      if (user) {
        req.login(user, (err) => {
          if (err) return res.redirect("/auth?error=apple_failed");
          res.redirect("/auth?oauth=success");
        });
        return;
      }

      if (email) {
        user = await storage.getUserByEmail(email);
        if (user) {
          const updatedUser = await storage.updateUser(user.id, { appleId });
          const finalUser = updatedUser || user;
          req.login(finalUser, (err) => {
            if (err) return res.redirect("/auth?error=apple_failed");
            res.redirect("/auth?oauth=success");
          });
          return;
        }
      }

      const newUser = await storage.createUser({
        email,
        appleId,
        firstName: parsedUserInfo.firstName || null,
        lastName: parsedUserInfo.lastName || null,
        password: null,
      });

      if (email) {
        import("./sendgrid").then(({ sendWelcomeEmail }) => {
          sendWelcomeEmail(email, parsedUserInfo.firstName || email.split('@')[0]).catch(() => {});
        });
      }

      req.login(newUser, (err) => {
        if (err) return res.redirect("/auth?error=apple_failed");
        res.redirect("/auth?oauth=success");
      });
    } catch (error) {
      console.error("Apple Sign-In error:", error);
      res.redirect("/auth?error=apple_failed");
    }
  });

  app.get("/api/auth/apple/available", (_req, res) => {
    const clientId = process.env.APPLE_CLIENT_ID || null;
    res.json({ available: !!clientId, clientId });
  });
}

export function isAuthenticated(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Non autenticato" });
}
